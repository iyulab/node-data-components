import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import type { PeriodLane, PeriodRange, PeriodSlot } from '../src';
import { previewStyles } from './preview-styles.js';

const slots: PeriodSlot[] = Array.from({ length: 8 }, (_, i) => ({ id: `w${i + 1}`, label: `Week ${i + 1}`, disabled: i > 4 }));
/** Sales of each week, in thousands. The fifth week is running. */
const last = [10, 12, 14, 16, 18, 16, 12, 7];
const now = [9, 11, 18, 19, 14];
const running = (values: number[]) => values.reduce<number[]>((sums, v) => [...sums, sums[sums.length - 1] + v], [0]);
const TODAY = 4.6;
const sums = running(now);

const lanes = (narrow: boolean): PeriodLane[] => [
  {
    id: 'total', height: 220, min: 0,
    ticks: [{ value: 0 }, { value: 50, label: '$50k' }, { value: 100, label: '$100k' }],
    series: [
      { type: 'line', tone: 'neutral', points: running(last).map((value, at) => ({ at, value })), endLabel: narrow ? ['Last', '$105k'] : ['Last season', '$105k'] },
      {
        type: 'line', weight: 'strong',
        points: [...sums.slice(0, 5).map((value, at) => ({ at, value })), { at: TODAY, value: sums[5], dot: true, label: `$${sums[5]}k`, labelPlace: 'before' }],
      },
    ],
  },
  {
    id: 'weeks', height: 56, note: narrow ? [] : ['Each week', 'against last season'],
    series: [{
      type: 'bar',
      values: now.map((v, i) => {
        const value = i === 4 ? v - Math.round(last[i] * 0.6) : v - last[i];
        return { value, ...(value < 0 ? { tone: 'danger' as const } : {}), ...(i === 4 ? { elapsed: 0.6 } : {}) };
      }),
    }],
  },
];

@customElement('preview-period-chart')
export class PreviewPeriodChart extends LitElement {
  @state() private value: PeriodRange | null = null;
  @state() private narrow = false;
  private query = matchMedia('(max-width: 600px)');
  private follow = () => { this.narrow = this.query.matches; };

  connectedCallback() {
    super.connectedCallback();
    this.query.addEventListener('change', this.follow);
    this.follow();
  }
  disconnectedCallback() {
    this.query.removeEventListener('change', this.follow);
    super.disconnectedCallback();
  }

  private sum(values: number[], from: string, to: string) {
    return values.slice(slots.findIndex((s) => s.id === from), slots.findIndex((s) => s.id === to) + 1).reduce((a, b) => a + b, 0);
  }

  private words = (from: PeriodSlot, to: PeriodSlot) => [
    from.id === to.id ? from.label : `${from.label} – ${to.label}`,
    `$${this.sum(now, from.id, to.id)}k`,
  ];

  render() {
    const [from, to] = this.value ?? ['w1', 'w5'];
    return html`
      <h1>u-period-chart</h1>
      <p>This season against the last one. Drag over the weeks, or use the arrow keys with Shift, to pick some of them.</p>
      <div class="bar">
        <strong role="status">${this.words(slots.find((s) => s.id === from)!, slots.find((s) => s.id === to)!).join(': ')}</strong>
        <button ?disabled=${!this.value} @click=${() => { this.value = null; }}>All weeks</button>
      </div>
      <u-period-chart
        label="Sales so far" selectable
        .slots=${slots} .lanes=${lanes(this.narrow)} .value=${this.value} .describe=${this.words}
        .marks=${[{ at: TODAY, label: 'Today' }]}
        .ticks=${slots.map((s, at) => ({ at: at + 0.5, label: this.narrow ? String(at + 1) : s.label, align: 'center' as const }))}
        @range-change=${(e: CustomEvent) => { this.value = e.detail.value; }}
      ></u-period-chart>
      <section>
        <h2>The same numbers</h2>
        <table>
          <thead><tr><th>Week</th><th>This season</th><th>Last season</th></tr></thead>
          <tbody>${slots.map((s, i) => html`<tr><th>${s.label}</th><td>${i in now ? `$${now[i]}k` : '–'}</td><td>$${last[i]}k</td></tr>`)}</tbody>
        </table>
      </section>
    `;
  }

  static styles = [previewStyles, css`
    table { border-collapse: collapse; font-variant-numeric: tabular-nums; }
    th, td { padding: 0.35rem 1.5rem 0.35rem 0; text-align: start; }
    tbody th { font-weight: 400; }
  `];
}
