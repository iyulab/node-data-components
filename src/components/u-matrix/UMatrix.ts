import { html, nothing, type PropertyValues } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { repeat } from 'lit/directives/repeat.js';

import '@iyulab/components/popover';
import { UElement } from '@iyulab/components/base';
import { enumeratedValues } from '@iyulab/components/utilities/enumerated';
import type { UPopover } from '@iyulab/components/popover';
import type {
  MatrixCell, MatrixCellChangeDetail, MatrixCellOpenDetail, MatrixChoice, MatrixColumn, MatrixColumnSelectDetail, MatrixEndColumn,
  MatrixGroupToggleDetail, MatrixNotice, MatrixRow,
} from './types.js';
import { matrixGlyph } from './glyph.js';
import { styles } from './styles.js';

/** The events `<u-matrix>` fires, by name. */
export interface MatrixEventMap {
  'cell-change': CustomEvent<MatrixCellChangeDetail>;
  'cell-open': CustomEvent<MatrixCellOpenDetail>;
  'column-select': CustomEvent<MatrixColumnSelectDetail>;
  'group-toggle': CustomEvent<MatrixGroupToggleDetail>;
}

const keysOf = (choice: MatrixChoice): string[] => (choice.key === undefined ? [] : Array.isArray(choice.key) ? choice.key : [choice.key]);

/** A place the arrow keys go to: a column header, a group's heading or a cell. */
interface Stop {
  key: string;
  /** The column it stands in; `null` for a group's heading, which spans them all. */
  column: number | null;
}
const HEAD = 'h', GROUP = 'g', CELL = 'c';
const keyOf = (kind: string, ...ids: string[]) => JSON.stringify([kind, ...ids]);

/**
 * A table whose cells are the things being edited — not its rows: who may do what, which plan has which feature, which
 * shift covers which day. Every cell holds one of a few values, drawn as a shape, and is changed in place from a list of
 * choices or with one key.
 *
 * The element draws and owns the keyboard, the list of choices and the folding of groups. It holds no values: `cell`
 * says what a cell shows, `cell-change` says what was picked, and the app gives `cell` again. Inheritance, a draft that
 * is saved later, a cell that blocks saving — the app works those out and the cell shows them (`inherited`, `mark`,
 * `was`, `note`).
 *
 * A cell can also hold what the app draws (`content`) and open the app's own panel (`cell-action="open"`): people by
 * days, bays by hours, where a cell sums up a few facts and the rest stands beside the table.
 *
 * The table is one Tab stop. Arrow keys move between cells, column headers and group headings; Home and End go to the
 * ends of a row, with Ctrl (or Cmd) to the first and last row. Enter or Space opens the choices of a cell, and a
 * choice's own key sets it without opening them.
 *
 * @fires cell-change - A choice was picked for a cell, from its list or by its key. The element shows nothing new until
 *   `cell` says so.
 * @fires cell-open - A cell was pressed, by pointer, Enter or Space (with `cell-action="open"`). `focusCell` brings focus
 *   back to it once the app's panel is closed.
 * @fires column-select - A column header was pressed (with `selectable-columns`). `selectedColumn` already holds it.
 * @fires group-toggle - A group was folded or unfolded. `collapsed` already holds it.
 *
 * @slot corner - What stands over the row names, in place of `corner`
 * @slot empty - Shown under the header while `rows` is empty
 * @slot notice-{id} - The content of a line in `notices`
 *
 * @csspart base - The scrolling box. The header row and the row names stay put inside it
 * @csspart table - The table
 * @csspart column-header - A column's header
 * @csspart row-header - A row's name
 * @csspart group - A group's heading
 * @csspart cell - A cell
 * @csspart notice - A line across the table
 * @csspart choices - The list of choices
 *
 * @cssprop --matrix-bg-color - The table's surface (default `--u-panel-bg-color`)
 * @cssprop --matrix-head-width - Width of the row names (default 220px)
 * @cssprop --matrix-column-min-width - Narrowest a column gets before the table scrolls sideways (default 92px)
 * @cssprop --matrix-word-column-width - Width of a column whose cells carry words (default 150px)
 * @cssprop --matrix-tight-column-width - Width of each of two columns on a table narrower than `single-below` (default 76px)
 * @cssprop --matrix-end-width - Width of the end column (default 190px)
 * @cssprop --matrix-sheet-inset - Room kept under the choices on a phone, for a bar fixed to the bottom edge (default 0px)
 */
@customElement('u-matrix')
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- typed event listeners (the DOM's own `HTMLMediaElementEventMap` pattern): the interface below adds overloads, no members
export class UMatrix extends UElement {
  static styles = [super.styles, styles];
  static enumerated = { cellAction: enumeratedValues<UMatrix['cellAction']>()(['choices', 'open']) };

  /** Accessible name of the table. */
  @property({ type: String }) label?: string;
  /** What stands over the row names. */
  @property({ type: String }) corner = '';
  @property({ attribute: false }) columns: MatrixColumn[] = [];
  @property({ attribute: false }) rows: MatrixRow[] = [];
  /** The values a cell can have. */
  @property({ attribute: false }) choices: MatrixChoice[] = [];
  /**
   * Choices that only some cells have, listed after `choices` — "inherit from the parent", with the value it would give.
   */
  @property({ attribute: false }) moreChoices?: (row: MatrixRow, column: MatrixColumn) => MatrixChoice[];
  /** What a cell shows. Give a new function when the values changed. */
  @property({ attribute: false }) cell?: (row: MatrixRow, column: MatrixColumn) => MatrixCell;
  /**
   * What pressing a cell does: `choices` opens the list of choices; `open` fires `cell-open` and leaves the rest to the
   * app — the choices and their keys are not used, and `readonly` does not stop it.
   */
  @property({ type: String, attribute: 'cell-action' }) cellAction: 'choices' | 'open' = 'choices';
  /**
   * Constructable stylesheets adopted into the shadow root, in addition to the table's own styles — for the markup in a
   * cell's `content`. Same name and meaning as `u-rich-table`'s `stylesheets`.
   */
  @property({ attribute: false }) stylesheets: CSSStyleSheet[] = [];
  /** Lines across the table, each under a row. */
  @property({ attribute: false }) notices: MatrixNotice[] = [];
  /** A last column of words about each row. */
  @property({ attribute: false }) endColumn?: MatrixEndColumn;
  /** Words beside a group's count of rows — how many of its cells were edited. */
  @property({ attribute: false }) groupNote?: (group: string, rows: MatrixRow[]) => string;
  /** The groups that are folded. */
  @property({ attribute: false }) collapsed: string[] = [];
  /** The column that is picked out, by id. */
  @property({ type: String, attribute: 'selected-column' }) selectedColumn?: string;
  /** Column headers can be pressed to select their column. */
  @property({ type: Boolean, reflect: true, attribute: 'selectable-columns' }) selectableColumns = false;
  /** Cells are read and moved between, not changed. */
  @property({ type: Boolean, reflect: true }) readonly = false;
  /**
   * Narrower than this (px), a table of more than two columns shows only `selectedColumn` (or the first), as a list with
   * the values in words. Give the reader a way to pick the column there — the headers are not shown. Two columns stay two,
   * as shapes alone and without the end column.
   */
  @property({ type: Number, attribute: 'single-below' }) singleBelow = 0;

  @state() private narrow = false;
  /** The one place in the table that Tab reaches. */
  @state() private current: string | null = null;
  /** The cell whose choices are open. */
  @state() private open: { row: string; column: string } | null = null;
  @state() private said = '';

  @query('.base') private base!: HTMLElement;
  @query('u-popover') private panel!: UPopover;

  private ownSheets: CSSStyleSheet[] = [];
  private resize?: ResizeObserver;
  /** The cell that was just changed: its new name is said once the app has given it. */
  private changed: { row: string; column: string } | null = null;

  connectedCallback(): void {
    super.connectedCallback();
    if (typeof ResizeObserver !== 'undefined') {
      this.resize = new ResizeObserver(() => this.measure());
      this.resize.observe(this);
    }
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.resize?.disconnect();
    this.resize = undefined;
    this.open = null;
  }

  private measure(): void {
    this.narrow = this.singleBelow > 0 && this.clientWidth > 0 && this.clientWidth < this.singleBelow;
    if (!this.base) return;
    // Cells keep clear of the header row and the row names when they are scrolled to.
    const head = this.renderRoot.querySelector<HTMLElement>('thead');
    const name = this.renderRoot.querySelector<HTMLElement>('.rowhead');
    const over = name && getComputedStyle(name).position === 'sticky' ? name.offsetWidth : 0;
    this.base.style.setProperty('--_top', `${(head?.offsetHeight ?? 0) + 4}px`);
    this.base.style.setProperty('--_start', `${over + 4}px`);
  }

  protected willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('singleBelow')) this.measure();
    const stops = this.stops().flat();
    if (!this.current || !stops.some((s) => s.key === this.current)) {
      const cell = stops.find((s) => s.key.startsWith(`["${CELL}"`)) ?? stops[0];
      this.current = cell?.key ?? null;
    }
    if (this.open && (this.cellAction === 'open' || !this.find(this.open))) this.open = null;
    if (this.changed && changed.has('cell')) {
      const at = this.find(this.changed);
      if (at) this.said = this.nameOf(at.row, at.column);
      this.changed = null;
    }
  }

  protected firstUpdated(): void {
    this.ownSheets = [...((this.renderRoot as ShadowRoot).adoptedStyleSheets ?? [])];
  }

  protected updated(changed: PropertyValues<this>): void {
    const root = this.renderRoot as ShadowRoot;
    if (changed.has('stylesheets') && root.adoptedStyleSheets) root.adoptedStyleSheets = [...this.ownSheets, ...this.stylesheets];
    this.measure();
  }

  private find(at: { row: string; column: string }): { row: MatrixRow; column: MatrixColumn } | null {
    const row = this.rows.find((r) => r.id === at.row), column = this.columns.find((c) => c.id === at.column);
    return row && column ? { row, column } : null;
  }

  /** One column of several, because there is no room for them. */
  private get single(): boolean {
    return this.narrow && this.columns.length > 2;
  }

  /** Room for the names and the shapes of one or two columns, and nothing beside them. */
  private get tight(): boolean {
    return this.narrow && this.shown.length <= 2;
  }

  private get shown(): MatrixColumn[] {
    if (!this.single) return this.columns;
    return [this.columns.find((c) => c.id === this.selectedColumn) ?? this.columns[0]];
  }

  private groups(): { name: string | undefined; rows: MatrixRow[] }[] {
    const by = new Map<string | undefined, MatrixRow[]>();
    for (const row of this.rows) {
      const list = by.get(row.group);
      if (list) list.push(row);
      else by.set(row.group, [row]);
    }
    return [...by].map(([name, rows]) => ({ name, rows }));
  }

  private isOpen(group: string | undefined): boolean {
    return group === undefined || !this.collapsed.includes(group);
  }

  /** The lines the arrow keys go through, top to bottom. */
  private stops(): Stop[][] {
    const lines: Stop[][] = [], columns = this.columns.length ? this.shown : [];
    if (this.selectableColumns && !this.single && columns.length) {
      lines.push(columns.map((c, column) => ({ key: keyOf(HEAD, c.id), column })));
    }
    for (const group of this.groups()) {
      if (group.name !== undefined) lines.push([{ key: keyOf(GROUP, group.name), column: null }]);
      if (!this.isOpen(group.name) || !columns.length) continue;
      for (const row of group.rows) lines.push(columns.map((c, column) => ({ key: keyOf(CELL, row.id, c.id), column })));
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

  /**
   * Moves focus to a cell, unfolding its group and scrolling to it. Returns `false` when the cell is not in the table.
   */
  async focusCell(row: string, column: string): Promise<boolean> {
    await this.updateComplete;
    const at = this.find({ row, column });
    if (!at || !this.shown.includes(at.column)) return false;
    if (!this.isOpen(at.row.group)) this.toggle(at.row.group!);
    await this.go(keyOf(CELL, row, column));
    return true;
  }

  /** Moves focus to the place Tab would reach. */
  override focus(options?: FocusOptions): void {
    super.focus(options); // Finishes a pending render — the element may have been added a moment ago.
    this.stopElement(this.current)?.focus(options);
  }

  private choicesOf(row: MatrixRow, column: MatrixColumn): MatrixChoice[] {
    return this.moreChoices ? [...this.choices, ...this.moreChoices(row, column)] : this.choices;
  }

  private nameOf(row: MatrixRow, column: MatrixColumn, cell = this.cell?.(row, column)): string {
    const value = cell?.name ?? (typeof cell?.content === 'string' ? cell.content : undefined)
      ?? this.choices.find((c) => c.value === cell?.value)?.label ?? cell?.value;
    const said = [value, cell?.note].filter(Boolean).join(', ');
    return `${column.label}, ${row.label}${said ? `: ${said}` : ''}`;
  }

  private set(at: { row: string; column: string }, value: string): void {
    const found = this.find(at);
    if (!found || this.readonly) return;
    const cell = this.cell?.(found.row, found.column);
    if (value === (cell?.picked ?? cell?.value)) return;
    this.changed = at;
    this.fire<MatrixCellChangeDetail>('cell-change', { detail: { ...at, value } });
  }

  private toggle(group: string): void {
    const open = !this.isOpen(group);
    this.collapsed = open ? this.collapsed.filter((g) => g !== group) : [...this.collapsed, group];
    this.fire<MatrixGroupToggleDetail>('group-toggle', { detail: { group, open } });
  }

  private selectColumn(id: string): void {
    this.current = keyOf(HEAD, id);
    if (this.selectedColumn === id) return;
    this.selectedColumn = id;
    this.fire<MatrixColumnSelectDetail>('column-select', { detail: { column: id } });
  }

  // ── keyboard ──
  private onKeydown = (e: KeyboardEvent): void => {
    const target = (e.target as Element).closest<HTMLElement>('[data-stop]');
    if (!target || e.altKey) return;
    const key = target.dataset.stop!;
    const jump = e.ctrlKey || e.metaKey;
    const lines = this.stops();
    const y = lines.findIndex((l) => l.some((s) => s.key === key));
    if (y < 0) return;
    const x = lines[y].findIndex((s) => s.key === key);
    const rtl = getComputedStyle(this).direction === 'rtl';
    // A group's heading spans the columns: passing over it keeps the column.
    const column = lines[y][x].column ?? this.lastColumn;
    let to: Stop | undefined;
    if (!jump && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) to = lines[y][x + ((e.key === 'ArrowLeft') !== rtl ? -1 : 1)] ?? lines[y][x];
    else if (!jump && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      const line = lines[y + (e.key === 'ArrowUp' ? -1 : 1)] ?? lines[y];
      to = line[Math.min(column, line.length - 1)];
    } else if (e.key === 'Home' || e.key === 'End') {
      const line = jump ? lines[e.key === 'Home' ? 0 : lines.length - 1] : lines[y];
      to = line[e.key === 'Home' ? 0 : line.length - 1];
    }
    if (to) {
      e.preventDefault();
      this.lastColumn = to.column ?? column;
      void this.go(to.key);
      return;
    }
    if (jump || this.readonly || this.cellAction === 'open' || target.dataset.row === undefined) return;
    const at = { row: target.dataset.row, column: target.dataset.column! }, found = this.find(at);
    const choice = found && this.keyed(this.choicesOf(found.row, found.column), e.key);
    if (!choice) return;
    e.preventDefault();
    this.set(at, choice.value);
  };
  /** The column to come back to after a group's heading. */
  private lastColumn = 0;

  private keyed(choices: MatrixChoice[], key: string): MatrixChoice | undefined {
    return choices.find((c) => keysOf(c).some((k) => k.toLowerCase() === key.toLowerCase()));
  }

  private onFocusin = (e: FocusEvent): void => {
    const stop = (e.target as Element).closest<HTMLElement>('[data-stop]')?.dataset.stop;
    if (stop) this.current = stop;
  };

  // ── the list of choices ──
  private press(row: string, column: string): void {
    if (this.cellAction === 'open') {
      this.current = keyOf(CELL, row, column);
      this.fire<MatrixCellOpenDetail>('cell-open', { detail: { row, column } });
    } else void this.openChoices(row, column);
  }

  private async openChoices(row: string, column: string): Promise<void> {
    if (this.readonly) return;
    if (this.open?.row === row && this.open.column === column) {
      this.close(true);
      return;
    }
    this.current = keyOf(CELL, row, column);
    this.open = { row, column };
    await this.updateComplete;
    const cell = this.stopElement(this.current);
    if (!cell || !this.open) return;
    this.panel.anchors = [cell];
    await this.panel.show(cell);
    await this.panel.updateComplete;
    if (!this.open) return;
    const items = this.items();
    (items.find((i) => i.ariaChecked === 'true') ?? items[0])?.focus({ preventScroll: true });
  }

  private items(): HTMLElement[] {
    return [...this.renderRoot.querySelectorAll<HTMLElement>('.choices button')];
  }

  /** Focus goes back to the cell before the list is gone, so that it never falls to the page. */
  private close(back: boolean): void {
    if (!this.open) return;
    const { row, column } = this.open;
    if (back) this.stopElement(keyOf(CELL, row, column))?.focus({ preventScroll: true });
    this.open = null;
    void this.panel.hide();
  }

  /** The popover closed itself: Escape, or a press outside. */
  private onHide = (): void => {
    if (!this.open) return;
    this.close(!!this.renderRoot.querySelector('.choices :focus'));
  };

  private pick(value: string): void {
    const at = this.open;
    if (!at) return;
    this.close(true);
    this.set(at, value);
  }

  private onChoicesKeydown = (e: KeyboardEvent): void => {
    // Escape is the popover's: it closes the topmost layer only. Every other plain key stays in the list — the page may
    // have shortcuts of its own on the same letters.
    if (e.key === 'Escape' || e.ctrlKey || e.metaKey || e.altKey || !this.open) return;
    e.stopPropagation();
    const items = this.items(), i = items.indexOf((this.renderRoot as ShadowRoot).activeElement as HTMLElement);
    let to: number | null = null;
    if (e.key === 'ArrowDown') to = (i + 1) % items.length;
    else if (e.key === 'ArrowUp') to = (i - 1 + items.length) % items.length;
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = items.length - 1;
    if (to !== null) {
      e.preventDefault();
      items[to]?.focus();
      return;
    }
    if (e.key === 'Tab') {
      // The list is left by Tab as if it were pressed on the cell.
      this.close(true);
      return;
    }
    const at = this.find(this.open);
    const choice = at && this.keyed(this.choicesOf(at.row, at.column), e.key);
    if (choice) {
      e.preventDefault();
      this.pick(choice.value);
    }
  };

  // ── drawing ──
  private renderCell(row: MatrixRow, column: MatrixColumn, words: boolean) {
    const cell = this.cell?.(row, column);
    const drawn = this.choices.find((c) => c.value === cell?.value);
    const was = cell?.was !== undefined && cell.was !== cell.value ? this.choices.find((c) => c.value === cell.was) : undefined;
    const key = keyOf(CELL, row.id, column.id);
    const current = !this.single && column.id === this.selectedColumn;
    const choosing = this.cellAction !== 'open', fixed = choosing && this.readonly;
    const content = cell?.content;
    return html`<td ?data-current=${current} ?data-shaded=${!!column.shaded} ?data-now=${!!column.now}><button type="button" class="cell" part="cell"
      data-stop=${key} data-row=${row.id} data-column=${column.id}
      tabindex=${this.current === key ? 0 : -1}
      aria-label=${this.nameOf(row, column, cell)}
      aria-haspopup=${choosing && !fixed ? 'menu' : nothing}
      aria-expanded=${!choosing || fixed ? nothing : String(this.open?.row === row.id && this.open.column === column.id)}
      aria-disabled=${fixed ? 'true' : nothing}
      ?data-readonly=${fixed}
      ?data-faded=${!!(cell?.faded || row.faded)}
      ?data-inherited=${!!cell?.inherited}
      data-mark=${ifDefined(cell?.mark)}
      @click=${() => this.press(row.id, column.id)}
    >${was ? html`<span class="was">${matrixGlyph(was.glyph, 10)}</span>` : nothing}${content !== undefined ? html`<span class="content" ?data-text=${typeof content === 'string'}>${content}</span>` : nothing}${drawn && content === undefined ? html`<span class="glyph">${matrixGlyph(drawn.glyph)}</span>` : nothing}${words && content === undefined ? html`<span class="word">${drawn?.label ?? cell?.value}</span>` : nothing}</button></td>`;
  }

  private renderRow(row: MatrixRow, columns: MatrixColumn[], span: number, words: boolean) {
    const end = this.endColumn && !this.tight ? this.endColumn.text(row) : undefined;
    const said = typeof end === 'string' ? { text: end, muted: false } : end;
    return html`
      <tr>
        <th class="rowhead" ?data-faded=${!!row.faded} part="row-header" scope="row">${row.label}${row.hint ? html`<small>${row.hint}</small>` : nothing}</th>
        ${columns.map((c) => this.renderCell(row, c, words))}
        ${said ? html`<td class="end" ?data-muted=${!!said.muted}>${said.text}</td>` : nothing}
      </tr>
      ${this.notices.filter((n) => n.row === row.id).map((n) => html`
        <tr><td class="notice" part="notice" colspan=${span} data-tone=${n.tone ?? 'neutral'}><slot name=${`notice-${n.id}`}></slot></td></tr>`)}`;
  }

  private renderGroup(name: string, rows: MatrixRow[], span: number) {
    const key = keyOf(GROUP, name), note = this.groupNote?.(name, rows);
    return html`<tr><th class="group" part="group" colspan=${span} scope="colgroup"><button type="button"
      data-stop=${key} tabindex=${this.current === key ? 0 : -1} aria-expanded=${String(this.isOpen(name))}
      @click=${() => this.toggle(name)}
    ><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"></path></svg>${name}<span class="count">${rows.length}</span>${note ? html`<em>${note}</em>` : nothing}</button></th></tr>`;
  }

  private renderColumnHeader(column: MatrixColumn) {
    const key = keyOf(HEAD, column.id), current = column.id === this.selectedColumn;
    const body = html`${column.label}${column.notes?.map((n) => html`<small>${n}</small>`)}`;
    return html`<th scope="col" ?data-current=${current} ?data-shaded=${!!column.shaded} ?data-now=${!!column.now}
      aria-current=${column.now ? 'true' : nothing}>${this.selectableColumns
      ? html`<button type="button" class="colhead" part="column-header" data-stop=${key}
          tabindex=${this.current === key ? 0 : -1} aria-pressed=${String(column.id === this.selectedColumn)}
          @click=${() => this.selectColumn(column.id)}>${body}</button>`
      : html`<div class="colhead" part="column-header">${body}</div>`}</th>`;
  }

  private renderChoices() {
    const at = this.open && this.find(this.open);
    if (!at) return nothing;
    const cell = this.cell?.(at.row, at.column), picked = cell?.picked ?? cell?.value;
    const title = `${at.column.label} · ${at.row.label}`;
    return html`<div class="choices" part="choices" role="menu" aria-label=${title} @keydown=${this.onChoicesKeydown}>
      <p aria-hidden="true">${title}</p>
      ${this.choicesOf(at.row, at.column).map((c) => {
        const [key] = keysOf(c);
        return html`<button type="button" role="menuitemradio" tabindex="-1" aria-checked=${String(c.value === picked)}
          aria-label=${c.hint ? `${c.label}, ${c.hint}` : c.label} aria-keyshortcuts=${ifDefined(key)}
          @click=${() => this.pick(c.value)}>${matrixGlyph(c.glyph)}<span>${c.label}${c.hint ? html`<small>${c.hint}</small>` : nothing}</span>${key ? html`<kbd aria-hidden="true">${key}</kbd>` : nothing}</button>`;
      })}
    </div>`;
  }

  render() {
    if (!this.columns.length) return html`<div class="base" part="base"><slot name="empty"></slot></div>`;
    const columns = this.shown, single = this.single;
    // Two columns or fewer have the room to say the value; two on a narrow table do not.
    const words = columns.length <= 2 && (single || columns.length === 1 || !this.narrow);
    const end = this.endColumn && !this.tight ? this.endColumn : undefined;
    const span = columns.length + 1 + (end ? 1 : 0);
    // Widths of their own hold where columns stand beside each other with room to scroll; a list and a tight pair have none.
    const widths = columns.map((c) => (single || this.tight ? undefined : c.width));
    const own = widths.filter((w) => w !== undefined);
    return html`
      <div class="base" part="base">
        <table part="table" role="grid" aria-label=${ifDefined(this.label)} aria-readonly=${this.readonly || this.cellAction === 'open' ? 'true' : nothing}
          ?data-words=${words} ?data-single=${single} ?data-tight=${this.tight} .style=${`--_n: ${columns.length - own.length}; --_own: ${own.length ? `calc(${own.join(' + ')})` : '0px'}`}
          @keydown=${this.onKeydown} @focusin=${this.onFocusin}>
          <colgroup><col class="w-head">${widths.map((w) => html`<col class="w-cell" .style=${w === undefined ? '' : `inline-size: ${w}`}>`)}${end ? html`<col class="w-end">` : nothing}</colgroup>
          <thead><tr>
            <th class="corner" scope="col"><slot name="corner">${this.corner}</slot></th>
            ${columns.map((c) => this.renderColumnHeader(c))}
            ${end ? html`<th class="endhead" scope="col">${end.label}</th>` : nothing}
          </tr></thead>
          <tbody>
            ${this.rows.length
              ? repeat(this.groups(), (g) => g.name ?? '', (g) => html`
                  ${g.name === undefined ? nothing : this.renderGroup(g.name, g.rows, span)}
                  ${this.isOpen(g.name) ? repeat(g.rows, (r) => r.id, (r) => this.renderRow(r, columns, span, words)) : nothing}`)
              : html`<tr><td colspan=${span}><slot name="empty"></slot></td></tr>`}
          </tbody>
        </table>
        <u-popover trigger="manual" dismiss="click,escape" strategy="fixed" offset="4" placement="bottom" shift @hide=${this.onHide}>${this.renderChoices()}</u-popover>
        <div class="live" aria-live="polite">${this.said}</div>
      </div>`;
  }
}

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- typed event listeners (the DOM's own `HTMLMediaElementEventMap` pattern): the merged addEventListener/removeEventListener overloads add no runtime members
export interface UMatrix {
  addEventListener<K extends keyof MatrixEventMap>(type: K, listener: (this: UMatrix, ev: MatrixEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
  addEventListener<K extends keyof HTMLElementEventMap>(type: K, listener: (this: UMatrix, ev: HTMLElementEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
  addEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions): void;
  removeEventListener<K extends keyof MatrixEventMap>(type: K, listener: (this: UMatrix, ev: MatrixEventMap[K]) => unknown, options?: boolean | EventListenerOptions): void;
  removeEventListener<K extends keyof HTMLElementEventMap>(type: K, listener: (this: UMatrix, ev: HTMLElementEventMap[K]) => unknown, options?: boolean | EventListenerOptions): void;
  removeEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions): void;
}

declare global {
  interface HTMLElementTagNameMap {
    'u-matrix': UMatrix;
  }
}
