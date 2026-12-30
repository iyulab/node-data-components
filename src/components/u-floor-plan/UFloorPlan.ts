import { html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';

import '@iyulab/components/skeleton';
import { UElement } from '@iyulab/components/base';
import type {
  FloorCell, FloorCellDragEndDetail, FloorCellPickDetail, FloorCellRef, FloorCellSelectDetail, FloorDensity,
  FloorDensityChangeDetail, FloorPicking, FloorUnit, FloorUnitSelectDetail,
} from './types.js';
import { styles } from './styles.js';

/** The events `<u-floor-plan>` fires, by name. */
export interface FloorPlanEventMap {
  'cell-select': CustomEvent<FloorCellSelectDetail>;
  'cell-pick': CustomEvent<FloorCellPickDetail>;
  'unit-select': CustomEvent<FloorUnitSelectDetail>;
  'cell-drag-start': CustomEvent<FloorCellRef>;
  'cell-drag-end': CustomEvent<FloorCellDragEndDetail>;
  'density-change': CustomEvent<FloorDensityChangeDetail>;
}

const keyOf = (at: FloorCellRef) => JSON.stringify([at.unit, at.row, at.column]);
const same = (a?: FloorCellRef | null, b?: FloorCellRef | null) => !!a && !!b && keyOf(a) === keyOf(b);
const range = (n: number) => Array.from({ length: Math.max(0, n) }, (_, i) => i);

/** Room around the units (px) and between them, per density — the same numbers as in the styles. */
const ROOM = 50, GAP = 14, GAP_SMALL = 8;
/** A cell narrower than this is too small to read and to press; a unit narrower than this is too small to press. */
const NUMBER = 24, PRESS = 30;
/** Past this many pixels a press on the selected cell is a drag. */
const DRAG = 5;

/**
 * The plan of a floor: units in rows with aisles between them, each a little grid of cells that shows how full it is.
 * A storage room, a car park, seed trays, lockers — where a thing is matters as much as how much is in it, so every unit
 * keeps its place whatever the width.
 *
 * The same plan is drawn as closely as there is room for (`density`): every cell with its number; the shade of the cells
 * and units to press; or, for many units on a narrow screen, the whole floor as a small map with one of its rows large
 * below it. `density-change` says which one it is.
 *
 * The element holds no values. `cell` says what a cell holds; the app gives it again when that changed. With `picking`
 * the plan asks where something should go: cells that cannot take it fade, and `cell-pick` says which one was chosen.
 * With `drag-label` the selected cell can also be dragged there.
 *
 * The plan is one Tab stop. Arrow keys go from cell to cell across the units (from unit to unit where cells carry no
 * number), Home and End to the ends of the row, and Enter or Space picks.
 *
 * @fires cell-select - A cell was pressed or reached with an arrow key, outside `picking`. `selected` already holds it.
 * @fires cell-pick - A cell was pressed during `picking`, whether it can take the thing or not.
 * @fires unit-select - A unit was pressed or reached with an arrow key where cells are too small, or a vacant place was
 *   pressed. `selectedUnit` already holds it, except for a vacant place.
 * @fires cell-drag-start - The selected cell is being dragged. Set `picking` now, so that the cells that can take it show.
 * @fires cell-drag-end - It was let go: `to` is the cell, or `null` when it was let go elsewhere or given up.
 * @fires density-change - The plan is drawn more or less closely than before.
 *
 * @slot below - Under the room, before the enlarged row of `mini`: what needs attention, what to do on an empty floor
 *
 * @csspart room - The outline of the room
 * @csspart unit - A unit
 * @csspart unit-heading - Its name and note
 * @csspart cell - A cell
 * @csspart aisle - An aisle
 * @csspart door - The door
 * @csspart row-heading - The words over the enlarged row of `mini`
 *
 * @cssprop --floor-plan-bg-color - The floor (default `--u-panel-bg-color`)
 * @cssprop --floor-plan-fill-color - The colour that gets denser as a cell fills (default `--u-primary-color`)
 * @cssprop --floor-plan-over-color - A cell that holds more than `capacity` (default `--u-warning-color`)
 * @cssprop --floor-plan-cell-size - Height of a cell in `detail` (default 24px)
 */
@customElement('u-floor-plan')
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- typed event listeners (the DOM's own `HTMLMediaElementEventMap` pattern): the interface below adds overloads, no members
export class UFloorPlan extends UElement {
  static styles = [super.styles, styles];

  /** Accessible name of the plan. */
  @property({ type: String }) label?: string;
  /** What stands on the floor, in reading order: along the first row, then the next. */
  @property({ attribute: false }) units: FloorUnit[] = [];
  /** How many units stand in a row. The same at every width. */
  @property({ type: Number, attribute: 'per-row' }) perRow = 4;
  /** Rows of cells in a unit, counted from the floor up. */
  @property({ type: Number, attribute: 'unit-rows' }) unitRows = 5;
  /** Cells side by side in a unit. */
  @property({ type: Number, attribute: 'unit-columns' }) unitColumns = 4;
  /** How much a cell is meant to hold. More than this is drawn as over. */
  @property({ type: Number }) capacity = 100;
  /** What a cell holds. Give a new function when the values changed. */
  @property({ attribute: false }) cell?: (at: FloorCellRef) => FloorCell;
  /** The accessible name of a cell. By default `R-007 4-2: 46 / 40`. */
  @property({ attribute: false }) cellLabel?: (at: FloorCellRef, cell: FloorCell) => string;
  /** The names of the aisles, one between every two rows of units. */
  @property({ attribute: false }) aisles: string[] = [];
  /** The word on the door, which opens on the first aisle. Empty: no door. */
  @property({ type: String }) door = '';
  /** The unit to draw the way to, from the door. */
  @property({ type: String }) route?: string;
  /** The selected cell. */
  @property({ attribute: false }) selected: FloorCellRef | null = null;
  /** The selected unit, where whole units are pressed. */
  @property({ type: String, attribute: 'selected-unit' }) selectedUnit?: string;
  /** A place is being looked for: which cells can take it. */
  @property({ attribute: false }) picking: FloorPicking | null = null;
  /** What the pointer carries when the selected cell is dragged («6 records»). Empty: it cannot be dragged. */
  @property({ type: String, attribute: 'drag-label' }) dragLabel = '';
  /** How closely the floor is drawn. `auto` takes the closest one there is room for. */
  @property({ type: String }) density: FloorDensity | 'auto' = 'auto';
  /** The words over the enlarged row of `mini` and the name of that row on the small map. */
  @property({ attribute: false }) rowLabel?: (row: number, units: FloorUnit[]) => { label: string; hint?: string };
  /** The plan alone: no room around it, no headings. For one unit seen from the front. */
  @property({ type: Boolean, reflect: true }) bare = false;
  /** Placeholders in place of the units. */
  @property({ type: Boolean, reflect: true }) loading = false;

  @state() private drawn: FloorDensity = 'detail';
  /** The one place in the plan that Tab reaches. */
  @state() private current: string | null = null;
  /** The row that is large in `mini`, when the reader chose one. */
  @state() private row: number | null = null;
  @state() private carried: { x: number; y: number } | null = null;

  private resize?: ResizeObserver;
  private frame = 0;
  private drag?: { from: FloorCellRef; x: number; y: number; on: boolean };
  private dropped = false;

  connectedCallback(): void {
    super.connectedCallback();
    if (typeof ResizeObserver !== 'undefined') {
      // A frame later: drawing the plan anew changes its height, which must not happen while sizes are being reported.
      this.resize = new ResizeObserver(() => {
        cancelAnimationFrame(this.frame);
        this.frame = requestAnimationFrame(() => this.measure());
      });
      this.resize.observe(this);
    }
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.resize?.disconnect();
    this.resize = undefined;
    cancelAnimationFrame(this.frame);
    this.endDrag(null);
  }

  /** How closely the floor is drawn now. */
  get drawnDensity(): FloorDensity {
    return this.drawn;
  }

  private measure(): void {
    let to: FloorDensity = this.density === 'auto' ? this.drawn : this.density;
    const width = this.clientWidth;
    if (this.density === 'auto' && this.bare) to = 'detail';
    else if (this.density === 'auto' && width > 0) {
      const unit = (gap: number) => (width - ROOM - gap * (this.perRow - 1)) / this.perRow;
      // An app that asks for larger targets gets units to press sooner, not cells that are too small.
      const asked = getComputedStyle(this).getPropertyValue('--u-target-size').trim();
      const least = asked.endsWith('px') ? parseFloat(asked) : asked.endsWith('rem') ? parseFloat(asked) * parseFloat(getComputedStyle(document.documentElement).fontSize) : 0;
      to = unit(GAP) / this.unitColumns - 2 >= Math.max(NUMBER, least) ? 'detail' : unit(GAP_SMALL) >= Math.max(PRESS, least) ? 'overview' : 'mini';
    }
    if (to === this.drawn) return;
    this.drawn = to;
    this.fire<FloorDensityChangeDetail>('density-change', { detail: { density: to } });
  }

  protected willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('density') || changed.has('perRow') || changed.has('unitColumns') || changed.has('bare')) this.measure();
    if (changed.has('units') || changed.has('selected') || changed.has('selectedUnit')) this.row = null;
    const stops = this.stops().flat();
    const chosen = this.drawn === 'detail' ? this.selected && keyOf(this.selected) : this.selectedUnit;
    if (chosen && (changed.has('selected') || changed.has('selectedUnit')) && stops.includes(chosen)) this.current = chosen;
    else if (!this.current || !stops.includes(this.current)) this.current = chosen && stops.includes(chosen) ? chosen : stops[0] ?? null;
  }

  // ── where things are ──
  private get rowCount(): number {
    return Math.ceil(this.units.length / this.perRow);
  }
  private unitsIn(row: number): FloorUnit[] {
    return this.units.slice(row * this.perRow, (row + 1) * this.perRow);
  }
  /** The aisle a row of units is reached from: the one in front of it, the one behind it for the last row. */
  private aisleOf(row: number): number {
    return Math.min(row, Math.max(0, this.rowCount - 2));
  }
  /** The row of units that is large in `mini`. */
  private get enlarged(): number {
    const of = (id?: string) => { const i = this.units.findIndex((u) => u.id === id); return i < 0 ? null : Math.floor(i / this.perRow); };
    const warned = this.units.find((u) => u.tone === 'warning');
    return Math.min(this.row ?? of(this.selectedUnit) ?? of(this.route) ?? of(warned?.id) ?? 0, Math.max(0, this.rowCount - 1));
  }

  /** The lines the arrow keys go through, top to bottom: keys of cells in `detail`, ids of units elsewhere. */
  private stops(): string[][] {
    if (this.loading) return [];
    const lines: string[][] = [];
    const rows = this.drawn === 'mini' ? [this.enlarged] : range(this.rowCount);
    for (const r of rows) {
      const units = this.unitsIn(r);
      if (this.drawn !== 'detail' || units.every((u) => u.vacant)) { lines.push(units.map((u) => u.id)); continue; }
      for (let row = this.unitRows; row >= 1; row--) {
        lines.push(units.flatMap((u) => (u.vacant ? [u.id] : range(this.unitColumns).map((c) => keyOf({ unit: u.id, row, column: c + 1 })))));
      }
    }
    return lines;
  }

  private stopElement(key: string | null): HTMLElement | null {
    return [...this.renderRoot.querySelectorAll<HTMLElement>('[data-stop]')].find((el) => el.dataset.stop === key) ?? null;
  }

  private async go(key: string): Promise<void> {
    this.current = key;
    await this.updateComplete;
    const el = this.stopElement(key);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  /** Moves focus to a cell (to its unit where cells are too small) and scrolls to it. `false` when it is not on the plan. */
  async focusCell(at: FloorCellRef): Promise<boolean> {
    await this.updateComplete;
    const index = this.units.findIndex((u) => u.id === at.unit);
    if (index < 0) return false;
    if (this.drawn === 'mini') { this.row = Math.floor(index / this.perRow); await this.updateComplete; }
    const key = this.drawn === 'detail' ? keyOf(at) : at.unit;
    if (!this.stops().flat().includes(key)) return false;
    await this.go(key);
    return true;
  }

  /** Moves focus to the place Tab would reach. */
  override focus(options?: FocusOptions): void {
    super.focus(options); // Finishes a pending render — the element may have been added a moment ago.
    this.stopElement(this.current)?.focus(options);
  }

  // ── choosing ──
  private read(at: FloorCellRef): FloorCell {
    return this.cell?.(at) ?? { value: null };
  }

  private pressCell(at: FloorCellRef, via: 'press' | 'arrow'): void {
    if (this.read(at).value === null) return;
    if (this.picking) {
      if (via === 'press') this.fire<FloorCellPickDetail>('cell-pick', { detail: { ...at, available: this.takes(at) } });
      return;
    }
    this.selected = at;
    this.fire<FloorCellSelectDetail>('cell-select', { detail: { ...at, via } });
  }

  private pressUnit(unit: FloorUnit, via: 'press' | 'arrow'): void {
    if (unit.vacant && via === 'arrow') return;
    if (!unit.vacant) this.selectedUnit = unit.id;
    this.fire<FloorUnitSelectDetail>('unit-select', { detail: { unit: unit.id, via } });
  }

  private takes(at: FloorCellRef): boolean {
    return !!this.picking && !same(at, this.picking.source) && this.picking.available(at);
  }

  private cellsOf(unit: FloorUnit): FloorCellRef[] {
    return range(this.unitRows).flatMap((r) => range(this.unitColumns).map((c) => ({ unit: unit.id, row: this.unitRows - r, column: c + 1 })));
  }

  // ── keyboard ──
  private onKeydown = (e: KeyboardEvent): void => {
    const key = (e.target as Element).closest<HTMLElement>('[data-stop]')?.dataset.stop;
    if (key === undefined || e.altKey) return;
    const jump = e.ctrlKey || e.metaKey, lines = this.stops();
    let y = lines.findIndex((l) => l.includes(key));
    if (y < 0) return;
    // A vacant place spans the rows of a line of units: keep the row it was entered from.
    if (lines[y].includes(key) && this.lastLine >= 0 && lines[this.lastLine]?.includes(key)) y = this.lastLine;
    const x = lines[y].indexOf(key), rtl = getComputedStyle(this).direction === 'rtl';
    let line = y, to: string | undefined;
    if (!jump && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) to = lines[y][x + ((e.key === 'ArrowLeft') !== rtl ? -1 : 1)] ?? key;
    else if (!jump && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      const by = e.key === 'ArrowUp' ? -1 : 1;
      line = y + by;
      while (lines[line]?.[Math.min(x, lines[line].length - 1)] === key) line += by;
      if (!lines[line]) line = y;
      to = lines[line][Math.min(x, lines[line].length - 1)];
    } else if (e.key === 'Home' || e.key === 'End') {
      if (jump) line = e.key === 'Home' ? 0 : lines.length - 1;
      to = lines[line][e.key === 'Home' ? 0 : lines[line].length - 1];
    }
    if (to === undefined) return;
    e.preventDefault();
    this.lastLine = line;
    if (to === key) return;
    void this.go(to);
    const unit = this.units.find((u) => u.id === to);
    if (unit) this.pressUnit(unit, 'arrow');
    else {
      const [id, row, column] = JSON.parse(to) as [string, number, number];
      this.pressCell({ unit: id, row, column }, 'arrow');
    }
  };
  private lastLine = -1;

  private onFocusin = (e: FocusEvent): void => {
    const stop = (e.target as Element).closest<HTMLElement>('[data-stop]')?.dataset.stop;
    if (stop !== undefined) this.current = stop;
  };

  // ── dragging the selected cell ──
  private onPointerdown = (e: PointerEvent, at: FloorCellRef): void => {
    this.dropped = false;
    if (!this.dragLabel || this.picking || e.button !== 0 || e.pointerType === 'touch' || !same(at, this.selected)) return;
    this.drag = { from: at, x: e.clientX, y: e.clientY, on: false };
    window.addEventListener('pointermove', this.onPointermove);
    window.addEventListener('pointerup', this.onPointerup);
    window.addEventListener('pointercancel', this.onPointercancel);
    window.addEventListener('keydown', this.onDragKey, true);
  };

  private onPointermove = (e: PointerEvent): void => {
    if (!this.drag) return;
    if (!this.drag.on) {
      if (Math.hypot(e.clientX - this.drag.x, e.clientY - this.drag.y) <= DRAG) return;
      this.drag.on = true;
      this.fire<FloorCellRef>('cell-drag-start', { detail: this.drag.from });
    }
    this.carried = { x: e.clientX, y: e.clientY };
  };

  private onPointerup = (e: PointerEvent): void => {
    const under = (this.renderRoot as ShadowRoot).elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('.c[data-stop]');
    const [unit, row, column] = under ? (JSON.parse(under.dataset.stop!) as [string, number, number]) : [];
    const at = unit === undefined ? null : { unit, row: row!, column: column! };
    // The click that follows letting go is not a press.
    if (this.drag?.on) { this.dropped = true; setTimeout(() => { this.dropped = false; }); }
    this.endDrag(at && this.takes(at) ? at : null);
  };
  private onPointercancel = (): void => this.endDrag(null);
  private onDragKey = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape' || !this.drag?.on) return;
    e.preventDefault();
    e.stopPropagation();
    this.endDrag(null);
  };

  private endDrag(to: FloorCellRef | null): void {
    window.removeEventListener('pointermove', this.onPointermove);
    window.removeEventListener('pointerup', this.onPointerup);
    window.removeEventListener('pointercancel', this.onPointercancel);
    window.removeEventListener('keydown', this.onDragKey, true);
    const was = this.drag;
    this.drag = undefined;
    this.carried = null;
    if (was?.on) this.fire<FloorCellDragEndDetail>('cell-drag-end', { detail: { from: was.from, to } });
  }

  // ── drawing ──
  private renderCell(at: FloorCellRef, unit: FloorUnit, live: boolean): TemplateResult {
    const cell = this.read(at), value = cell.value ?? 0, over = value > this.capacity;
    const full = this.capacity > 0 ? Math.min(1, Math.max(0, value) / this.capacity) : 0;
    const look = `--_f:${Math.round(full * 1000) / 10}%;--_t:${full ? Math.round(14 + full * 40) : 0}%`;
    const picking = !!this.picking, source = picking && same(at, this.picking!.source);
    const can = picking && !source && this.takes(at);
    if (!live) return html`<i class="c" ?data-over=${over} ?data-unknown=${cell.value === null} data-mark=${ifDefined(cell.mark)}
      data-pick=${ifDefined(can && same(at, this.picking!.suggested) ? 'suggested' : undefined)} .style=${look}></i>`;
    const key = keyOf(at), name = this.cellLabel?.(at, cell) ?? `${unit.label} ${at.row}-${at.column}: ${cell.value ?? '?'} / ${this.capacity}`;
    return html`<button type="button" class="c" part="cell" data-stop=${key} tabindex=${this.current === key ? 0 : -1}
      aria-label=${name} aria-pressed=${String(same(at, this.selected))} aria-disabled=${ifDefined(cell.value === null || (picking && !can) ? 'true' : undefined)}
      ?data-over=${over} ?data-unknown=${cell.value === null} ?data-empty=${cell.value === 0} data-mark=${ifDefined(cell.mark)}
      data-pick=${ifDefined(picking ? (source ? 'source' : !can ? 'no' : same(at, this.picking!.suggested) ? 'suggested' : 'yes') : undefined)}
      ?data-drag=${!!this.dragLabel && !picking && same(at, this.selected)} .style=${look}
      @pointerdown=${(e: PointerEvent) => this.onPointerdown(e, at)}
      @click=${() => { if (!this.dropped) this.pressCell(at, 'press'); }}>${cell.value === null ? nothing : cell.value}</button>`;
  }

  /** `live`: cells are pressed. `press`: the unit is. Neither: a picture inside something that is pressed. */
  private renderUnit(unit: FloorUnit, how: 'live' | 'press' | 'still'): TemplateResult {
    const chosen = this.selectedUnit === unit.id;
    if (unit.vacant) {
      return how === 'still' ? html`<span class="unit vacant"></span>` : html`<button type="button" class="unit vacant" part="unit" data-stop=${unit.id}
        tabindex=${this.current === unit.id ? 0 : -1} @click=${() => this.pressUnit(unit, 'press')}>${unit.label}</button>`;
    }
    const cells = html`<span class="cells">${this.cellsOf(unit).map((at) => this.renderCell(at, unit, how === 'live'))}</span>`;
    const heading = html`<span class="heading" part="unit-heading" ?data-warning=${unit.tone === 'warning'}><b>${unit.label}</b>${unit.note ? html`<span>${unit.note}</span>` : nothing}</span>`;
    const name = unit.note ? `${unit.label}, ${unit.note}` : unit.label;
    if (how === 'live') {
      return html`<div class="unit" part="unit" role="group" aria-label=${name} ?data-hit=${this.route === unit.id}>${this.bare ? nothing : heading}${cells}</div>`;
    }
    const can = !!this.picking && this.cellsOf(unit).some((at) => this.takes(at));
    const pick = this.picking ? (can ? 'yes' : 'no') : undefined;
    if (how === 'still') return html`<span class="unit" ?data-hit=${this.route === unit.id} data-pick=${ifDefined(pick)}>${cells}</span>`;
    return html`<button type="button" class="unit" part="unit" data-stop=${unit.id} tabindex=${this.current === unit.id ? 0 : -1}
      aria-label=${name} aria-pressed=${String(chosen)} ?data-hit=${this.route === unit.id} data-pick=${ifDefined(pick)}
      @click=${() => this.pressUnit(unit, 'press')}>${heading}${cells}</button>`;
  }

  private renderRow(row: number): TemplateResult {
    const units = this.unitsIn(row), mini = this.drawn === 'mini', live = this.drawn === 'detail';
    const drawn = units.map((u) => this.renderUnit(u, live ? 'live' : mini ? 'still' : 'press'));
    if (mini) {
      return html`<button type="button" class="row" aria-pressed=${String(row === this.enlarged)}
        aria-label=${this.rowLabel?.(row, units).label ?? `${units[0].label} – ${units.at(-1)!.label}`}
        @click=${() => { this.row = row; }}>${drawn}</button>`;
    }
    return html`<div class="row">${live && !units.every((u) => u.vacant)
      ? html`<span class="numbers" aria-hidden="true">${range(this.unitRows).map((i) => html`<span>${this.unitRows - i}</span>`)}</span>` : nothing}${drawn}</div>`;
  }

  private renderAisle(row: number): TemplateResult {
    const index = this.units.findIndex((u) => u.id === this.route), to = Math.floor(index / this.perRow);
    const here = index >= 0 && this.aisleOf(to) === row;
    return html`<div class="aisle" part="aisle">${row === 0 && this.door ? html`<span class="door" part="door">${this.door}</span>` : nothing}
      <span class="name">${this.aisles[row] ?? ''}</span>${here
      ? html`<i class="way" data-to=${to <= row ? 'up' : 'down'} .style=${`--_c:${((index % this.perRow) + 0.5) / this.perRow}`}></i>` : nothing}</div>${here && row > 0
      ? html`<i class="wall" .style=${`grid-row:2 / ${2 * row + 3}`}></i>` : nothing}`;
  }

  private renderLoading(): TemplateResult {
    const rows = Math.max(1, this.rowCount || 3);
    return html`<div class="room" part="room" aria-busy="true">${range(rows).map((r) => html`<div class="row">${range(this.perRow).map(() => html`<div class="unit"><u-skeleton class="sk-head"></u-skeleton><u-skeleton class="sk-cells"></u-skeleton></div>`)}</div>${r < rows - 1 ? html`<div class="aisle"></div>` : nothing}`)}</div>`;
  }

  render() {
    const rows = this.rowCount, row = this.enlarged, words = this.drawn === 'mini' && rows ? this.rowLabel?.(row, this.unitsIn(row)) : undefined;
    return html`
      <div class="base" data-density=${this.drawn} ?data-picking=${!!this.picking} role="group" aria-label=${ifDefined(this.label)}
        .style=${`--_per:${this.perRow};--_rows:${this.unitRows};--_across:${this.unitColumns}`}
        @keydown=${this.onKeydown} @focusin=${this.onFocusin}>
        ${this.loading ? this.renderLoading() : html`
          <div class="room" part="room">${range(rows).map((r) => html`${this.renderRow(r)}${r < rows - 1 ? this.renderAisle(r) : nothing}`)}</div>
          <slot name="below"></slot>
          ${this.drawn === 'mini' && rows ? html`
            <div class="large">${words ? html`<div class="words" part="row-heading"><b>${words.label}</b>${words.hint ? html`<span>${words.hint}</span>` : nothing}</div>` : nothing}
              <div class="room" part="room"><div class="row">${this.unitsIn(row).map((u) => this.renderUnit(u, 'press'))}</div></div>
            </div>` : nothing}`}
      </div>
      ${this.carried ? html`<span class="carried" aria-hidden="true" .style=${`left:${this.carried.x}px;top:${this.carried.y}px`}>${this.dragLabel}</span>` : nothing}`;
  }
}

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- see above
export interface UFloorPlan {
  addEventListener<K extends keyof FloorPlanEventMap>(type: K, listener: (this: UFloorPlan, ev: FloorPlanEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
  addEventListener<K extends keyof HTMLElementEventMap>(type: K, listener: (this: UFloorPlan, ev: HTMLElementEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
  addEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions): void;
  removeEventListener<K extends keyof FloorPlanEventMap>(type: K, listener: (this: UFloorPlan, ev: FloorPlanEventMap[K]) => unknown, options?: boolean | EventListenerOptions): void;
  removeEventListener<K extends keyof HTMLElementEventMap>(type: K, listener: (this: UFloorPlan, ev: HTMLElementEventMap[K]) => unknown, options?: boolean | EventListenerOptions): void;
  removeEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions): void;
}

declare global {
  interface HTMLElementTagNameMap {
    'u-floor-plan': UFloorPlan;
  }
}
