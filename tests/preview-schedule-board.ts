import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { nextOpen, type ScheduleDay, type ScheduleItem, type ScheduleRow, type ScheduleSpot } from '../src';
import { previewStyles } from './preview-styles.js';

const DAY = 16;
const days: ScheduleDay[] = ['Mon 12', 'Tue 13', 'Wed 14', 'Thu 15', 'Fri 16', 'Sat 17', 'Sun 18'].map((label, i) => ({
  label, short: label.slice(0, 3), parts: i === 6 ? undefined : ['Early', 'Late'], current: i === 0, quiet: i === 6,
}));
const rows: ScheduleRow[] = [
  { id: 'press-1', label: 'Press 1', group: 'Printing' },
  { id: 'press-2', label: 'Press 2', group: 'Printing' },
  { id: 'binder-1', label: 'Binder 1', group: 'Binding', note: 'Early shift only' },
];
/** Nobody works on Sunday and the binder has no late shift. */
const open = (row: string, unit: number) => Math.floor(unit / DAY) !== 6 && (row !== 'binder-1' || unit % DAY < 8);
const first: ScheduleItem[] = [
  { id: 'a1', row: 'press-1', start: 0, length: 6, label: 'Order 1041', sub: 'Atlas', short: '1041', chain: '1041', state: 'running' },
  { id: 'a2', row: 'binder-1', start: 16, length: 5, label: 'Order 1041', sub: 'Atlas', short: '1041', chain: '1041' },
  { id: 'b1', row: 'press-2', start: 3, length: 12, label: 'Order 1042', sub: 'Garden guide', short: '1042', chain: '1042' },
  { id: 'b2', row: 'binder-1', start: 21, length: 10, label: 'Order 1042', sub: 'Garden guide', short: '1042', chain: '1042' },
  { id: 'c1', row: 'press-1', start: 18, length: 20, label: 'Order 1043', sub: 'Cookbook', short: '1043', chain: '1043' },
];

@customElement('preview-schedule-board')
export class PreviewScheduleBoard extends LitElement {
  @state() private items = first;
  @state() private selected: string | null = null;
  @state() private row = 'press-1';
  @state() private said = '';

  private timeLabel = (unit: number, edge: 'start' | 'end') => {
    const day = Math.floor((edge === 'end' && unit > 0 ? unit - 1 : unit) / DAY);
    return `${days[day]?.label ?? 'later'}, ${String(6 + unit - day * DAY).padStart(2, '0')}:00`;
  };

  private tip = (spot: ScheduleSpot) => spot.overlaps.length
    ? { text: `Overlaps ${spot.overlaps[0].label}`, tone: 'danger' as const }
    : { text: `${this.timeLabel(spot.start, 'start')} – ${this.timeLabel(spot.end, 'end')}` };

  private shift(by: number) {
    this.items = this.items.map((i) => i.id === this.selected
      ? { ...i, start: by > 0 ? nextOpen((u) => open(i.row, u), i.start + by) : Math.max(1, i.start + by), changed: true } : i);
  }

  render() {
    const item = this.items.find((i) => i.id === this.selected);
    const fixed = !item || item.state === 'running';
    return html`
      <h1>u-schedule-board</h1>
      <p>Who does what and when. Drag a bar, or press Space on one and move it with the arrow keys. Closed hours are passed
        over: the binder has no late shift and nobody works on Sunday. On a narrow screen one machine is listed at a time.</p>
      <div class="bar">
        <button ?disabled=${fixed} @click=${() => this.shift(-1)}>One hour earlier</button>
        <button ?disabled=${fixed} @click=${() => this.shift(1)}>One hour later</button>
        <button @click=${() => { this.items = first; this.said = ''; }}>Start over</button>
      </div>
      <u-schedule-board
        label="Machines" corner="Machine" day-length=${DAY} stride="8" now="2" now-label="Now"
        .days=${days} .rows=${rows} .items=${this.items} .open=${open} .selected=${this.selected} .row=${this.row}
        .links=${[{ from: 'a1', to: 'a2' }, { from: 'b1', to: 'b2' }]}
        .accepts=${(i: ScheduleItem, row: ScheduleRow) => i.row.split('-')[0] === row.id.split('-')[0]}
        .timeLabel=${this.timeLabel} .tip=${this.tip}
        @item-select=${(e: CustomEvent) => { this.selected = e.detail.id; }}
        @row-select=${(e: CustomEvent) => { this.row = e.detail.row; }}
        @item-move=${(e: CustomEvent) => {
          const { id, row, start, length } = e.detail;
          this.items = this.items.map((i) => (i.id === id ? { ...i, row, start, length, changed: true } : i));
          this.said = `Moved to ${this.timeLabel(start, 'start')}.`;
        }}
        @item-locked=${() => { this.said = 'This one has begun: only its length can change.'; }}
      ></u-schedule-board>
      <p class="said" role="status">${this.said}</p>
    `;
  }

  static styles = [previewStyles, css`
    u-schedule-board { height: 380px; }
  `];
}
