import { LitElement, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import type { FloorCellRef, FloorUnit } from '../src';
import { previewStyles } from './preview-styles.js';

const CAPACITY = 40;
const units: FloorUnit[] = Array.from({ length: 12 }, (_, i) => ({ id: `r${i + 1}`, label: `R-${i + 1}` }));
const keyOf = (at: FloorCellRef) => `${at.unit}/${at.row}/${at.column}`;
const nameOf = (at: FloorCellRef) => `${at.unit.toUpperCase().replace('R', 'R-')}, shelf ${at.row}, sector ${at.column}`;

/** The same numbers on every visit. */
const start = () => {
  const counts = new Map<string, number>();
  units.forEach(({ id: unit }, u) => {
    for (let row = 1; row <= 5; row++) {
      for (let column = 1; column <= 4; column++) counts.set(keyOf({ unit, row, column }), (u * 17 + row * 11 + column * 7) % 39);
    }
  });
  counts.set('r2/4/2', 46);
  return counts;
};

@customElement('preview-floor-plan')
export class PreviewFloorPlan extends LitElement {
  @state() private counts = start();
  @state() private selected: FloorCellRef | null = null;
  @state() private unit?: string;
  @state() private moving = false;
  @state() private said = '';

  private room = (at: FloorCellRef) => CAPACITY - (this.counts.get(keyOf(at)) ?? 0);

  private move(to: FloorCellRef) {
    const from = this.selected!;
    const counts = new Map(this.counts);
    counts.set(keyOf(from), counts.get(keyOf(from))! - 6);
    counts.set(keyOf(to), counts.get(keyOf(to))! + 6);
    this.counts = counts;
    this.moving = false;
    this.said = `Moved 6 boxes to ${nameOf(to)}.`;
  }

  private select(at: FloorCellRef) {
    this.selected = { unit: at.unit, row: at.row, column: at.column };
    this.unit = at.unit;
    this.said = `${nameOf(at)}: ${this.counts.get(keyOf(at))} of ${CAPACITY}.`;
  }

  render() {
    const picking = this.moving
      ? { source: this.selected!, available: (at: FloorCellRef) => keyOf(at) !== keyOf(this.selected!) && this.room(at) >= 6 }
      : null;
    const cell = (at: FloorCellRef) => ({ value: this.counts.get(keyOf(at)) ?? 0 });
    const label = (at: FloorCellRef) => `${nameOf(at)}: ${this.counts.get(keyOf(at))} of ${CAPACITY}`;
    const canMove = !!this.selected && this.counts.get(keyOf(this.selected))! >= 6;
    const pick = (e: CustomEvent) => {
      if (e.detail.available) this.move(e.detail);
      else this.said = 'There is no room for 6 boxes there.';
    };
    return html`
      <h1>u-floor-plan</h1>
      <p>Where things are and how full each place is. One cell in R-2 holds more than it should. The plan is drawn more
        coarsely when there is less room; then whole racks are pressed and the rack picked is shown from the front.</p>
      <div class="bar">
        <button ?disabled=${!canMove} @click=${() => { this.moving = !this.moving; this.said = this.moving ? 'Press the cell they go to.' : ''; }}>
          ${this.moving ? 'Cancel' : 'Move 6 boxes'}
        </button>
        <button @click=${() => { this.counts = start(); this.moving = false; this.said = ''; }}>Start over</button>
      </div>
      <u-floor-plan
        label="Storage room, floor plan" per-row="4" unit-rows="5" unit-columns="4" capacity=${CAPACITY} door="Door"
        .units=${units} .aisles=${['Aisle A', 'Aisle B']} .cell=${cell} .cellLabel=${label}
        .selected=${this.selected} .selectedUnit=${this.unit} .picking=${picking}
        @cell-select=${(e: CustomEvent) => this.select(e.detail)}
        @cell-pick=${pick}
        @unit-select=${(e: CustomEvent) => { this.unit = e.detail.unit; }}
      ></u-floor-plan>
      <p class="said" role="status">${this.said}</p>
      ${this.unit ? html`
        <section>
          <h2>${this.unit.toUpperCase().replace('R', 'R-')} from the front</h2>
          <u-floor-plan
            bare per-row="1" unit-rows="5" unit-columns="4" capacity=${CAPACITY} density="detail"
            label="${this.unit} from the front" style="--floor-plan-cell-size: 36px"
            .units=${units.filter((u) => u.id === this.unit)} .cell=${cell} .cellLabel=${label}
            .selected=${this.selected} .picking=${picking}
            @cell-select=${(e: CustomEvent) => this.select(e.detail)}
            @cell-pick=${pick}
          ></u-floor-plan>
        </section>` : ''}
    `;
  }

  static styles = previewStyles;
}
