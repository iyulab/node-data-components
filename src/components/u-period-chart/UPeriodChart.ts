import { html, nothing, svg, type PropertyValues, type SVGTemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';

import { UElement } from '@iyulab/components/base';
import type { PeriodBar, PeriodLane, PeriodLine, PeriodMark, PeriodRange, PeriodRangeDetail, PeriodSlot, PeriodTick } from './types.js';
import { styles } from './styles.js';

/** The events `<u-period-chart>` fires, by name. */
export interface PeriodChartEventMap {
  'range-input': CustomEvent<PeriodRangeDetail>;
  'range-change': CustomEvent<PeriodRangeDetail>;
}

const LANE_GAP = 10;
const AXIS = 24;
const HEAD = 26;
const LINE = 14;
/** From a point to the baseline of the words below it. */
const BELOW = 19;

const words = (w: string | string[] | undefined): string[] => (w === undefined ? [] : Array.isArray(w) ? w : [w]);
const barOf = (b: number | PeriodBar | null | undefined): PeriodBar | null => (b === null || b === undefined ? null : typeof b === 'number' ? { value: b } : b);

/** One lane, measured: where its values land. */
interface Placed {
  lane: PeriodLane;
  top: number;
  height: number;
  y: (value: number) => number;
}

/**
 * Lines and bars over one stretch of time — and, with `selectable`, a range of it picked by dragging or with the arrow
 * keys. For the figure a report turns on: this season against the last one, what is on time week by week, with the
 * counts behind the rate in a lane underneath.
 *
 * The time axis is a row of equal `slots` (days, weeks, months) and everything is placed on it in slots, so a line can
 * end today in the middle of a week and go on as a dotted forecast. `lanes` stand under each other with a scale of
 * their own. Instead of a legend, words are written where the eye already is: at the end of a line, at a point, on
 * the distance between two lines.
 *
 * The element draws what it is given and owns the picking; it knows no calendar and no money. The app gives the
 * words, and narrows its own data when the range changes — several charts given the same `value` show the same range.
 *
 * With `selectable` the plot is one Tab stop and a list box of the slots: Left and Right move a cursor, Shift with
 * them stretches a range that is picked when Shift is let go, Home and End go to the ends, Enter or Space picks the
 * slot under the cursor, Escape drops the range — and is left alone when there is none. A pointer drags across slots
 * or presses one; pressing the slot that is already the whole range drops it; Shift and a press stretch the range. A
 * finger moving up or down scrolls the page as usual. Without `selectable` the slots are a list that can be read.
 *
 * Put the same numbers in a table near the chart: the picture says where to look, the table says how much.
 *
 * @event range-input - While a range is dragged or stretched. `detail` as in `range-change`; `value` is `null` when it is let go of without picking.
 * @event range-change - A range was picked or dropped. `detail.value` is `[first id, last id]` or `null`; `from` and `to` are the slots.
 *
 * @csspart base - Outer box
 * @csspart plot - The drawing, and the Tab stop with `selectable`
 * @csspart tip - The words about the slot under the pointer or the cursor
 */
@customElement('u-period-chart')
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- typed event listeners (the DOM's own `HTMLMediaElementEventMap` pattern): the interface below adds overloads, no members
export class UPeriodChart extends UElement {
  static styles = [super.styles, styles];

  /** The time axis, in order. */
  @property({ attribute: false }) slots: PeriodSlot[] = [];
  /** What is drawn, from the top down. */
  @property({ attribute: false }) lanes: PeriodLane[] = [];
  /** Words under the axis. The ones that would run into another are left out, `strong` ones last. */
  @property({ attribute: false }) ticks: PeriodTick[] = [];
  /** Moments drawn across the first lane, their words above it. */
  @property({ attribute: false }) marks: PeriodMark[] = [];
  /** Accessible name of the plot. */
  @property({ type: String }) label?: string;
  /** The picked range — the ids of its first and last slot — or `null`. */
  @property({ attribute: false }) value: PeriodRange | null = null;
  /** A range of slots can be picked. */
  @property({ type: Boolean, reflect: true }) selectable = false;
  /**
   * The words for a slot or a range: its accessible name, and the lines of the tip. `from` and `to` are the same slot
   * for a single one. Defaults to the labels.
   */
  @property({ attribute: false }) describe?: (from: PeriodSlot, to: PeriodSlot) => string | string[];

  @state() private cursor: number | null = null;
  /** A range being dragged or stretched: where it started and where it is now. */
  @state() private pending: { a: number; b: number } | null = null;
  @state() private hover: number | null = null;
  @state() private focused = false;
  @state() private said = '';
  @state() private width = 0;

  private dragPointer: number | null = null;
  /** Where the last range started — Shift stretches from here. */
  private anchor: number | null = null;
  private resize?: ResizeObserver;
  private pen?: CanvasRenderingContext2D | null;

  connectedCallback(): void {
    super.connectedCallback();
    if (typeof ResizeObserver !== 'undefined') {
      this.resize = new ResizeObserver(() => { this.width = this.clientWidth; });
      this.resize.observe(this);
    }
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.resize?.disconnect();
    this.resize = undefined;
  }

  protected willUpdate(changed: PropertyValues<this>): void {
    if (!this.width) this.width = this.clientWidth;
    if (!changed.has('slots')) return;
    // The app often gives the same slots as a new array: what the reader holds follows its slot by id.
    const before = (changed.get('slots') as PeriodSlot[] | undefined) ?? [];
    const follow = (i: number | null): number | null => {
      if (i === null || !before[i]) return null;
      const at = this.slots.findIndex((s) => s.id === before[i].id);
      return at < 0 ? null : at;
    };
    this.cursor = follow(this.cursor);
    this.anchor = follow(this.anchor);
    this.hover = follow(this.hover);
    if (this.pending) {
      const a = follow(this.pending.a), b = follow(this.pending.b);
      if (a === null || b === null) {
        this.dragPointer = null;
        this.abandon();
      } else {
        this.pending = { a, b };
      }
    }
  }

  // ── picking ───────────────────────────────────────────────────────────

  /** First and last slot that can be picked. */
  private ends(): [number, number] | null {
    const a = this.slots.findIndex((s) => !s.disabled);
    if (a < 0) return null;
    let b = a;
    this.slots.forEach((s, i) => { if (!s.disabled) b = i; });
    return [a, b];
  }

  private clamp(i: number): number {
    const [a, b] = this.ends() ?? [0, 0];
    return Math.max(a, Math.min(b, i));
  }

  private linesOf(a: number, b: number): string[] {
    const from = this.slots[a], to = this.slots[b];
    if (this.describe) return words(this.describe(from, to));
    return [a === b ? from.label : `${from.label} – ${to.label}`];
  }

  /** The range drawn as picked: the one being dragged, else `value`. */
  private shown(): [number, number] | null {
    if (this.pending) return [Math.min(this.pending.a, this.pending.b), Math.max(this.pending.a, this.pending.b)];
    if (!this.value) return null;
    const a = this.slots.findIndex((s) => s.id === this.value![0]);
    const b = this.slots.findIndex((s) => s.id === this.value![1]);
    return a < 0 || b < 0 ? null : [Math.min(a, b), Math.max(a, b)];
  }

  private detail(a: number | null, b: number | null): PeriodRangeDetail {
    if (a === null || b === null) return { value: null, from: null, to: null };
    const from = this.slots[Math.min(a, b)], to = this.slots[Math.max(a, b)];
    return { value: [from.id, to.id], from, to };
  }

  /** `press` — one slot was pressed, not a range drawn: pressing the slot that is the whole range lets it go. */
  private pick(a: number, b: number, press = a === b): void {
    const { value } = this.detail(a, b);
    const same = this.value?.[0] === value![0] && this.value?.[1] === value![1];
    this.anchor = a;
    this.pending = null;
    this.said = '';
    if (same) {
      if (press) this.clear();
      return;
    }
    this.value = value;
    this.fire<PeriodRangeDetail>('range-change', { detail: this.detail(a, b) });
  }

  /** Drops the picked range. */
  clear(): void {
    this.pending = null;
    this.said = '';
    if (!this.value) return;
    this.value = null;
    this.fire<PeriodRangeDetail>('range-change', { detail: this.detail(null, null) });
  }

  private abandon(): void {
    if (!this.pending) return;
    this.pending = null;
    this.said = '';
    this.fire<PeriodRangeDetail>('range-input', { detail: this.detail(null, null) });
  }

  private rtl(): boolean {
    return getComputedStyle(this).direction === 'rtl';
  }

  private at(e: PointerEvent): number {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const { start, across } = this.gutters();
    const x = this.rtl() ? r.right - e.clientX : e.clientX - r.left;
    return this.clamp(Math.floor(((x - start) / across) * this.slots.length));
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (!this.selectable || !this.ends() || e.button !== 0) return;
    const k = this.at(e);
    const a = e.shiftKey ? this.anchor ?? this.shown()?.[0] ?? this.cursor ?? k : k;
    this.pending = { a, b: k };
    this.cursor = k;
    this.dragPointer = e.pointerId;
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // A pointer the browser does not know (already released) cannot be captured; the drag still ends on pointerup.
    }
    this.fire<PeriodRangeDetail>('range-input', { detail: this.detail(a, k) });
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.ends()) return;
    const k = this.at(e);
    if (this.dragPointer === e.pointerId && this.pending) {
      if (this.pending.b === k) return;
      this.pending = { a: this.pending.a, b: k };
      this.cursor = k;
      this.fire<PeriodRangeDetail>('range-input', { detail: this.detail(this.pending.a, k) });
    } else if (e.pointerType !== 'touch') {
      this.hover = k;
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (this.dragPointer !== e.pointerId) return;
    this.dragPointer = null;
    if (this.pending) this.pick(this.pending.a, this.pending.b);
  };

  /** The browser took the gesture (a scroll, a system dialog): nothing is picked. */
  private onPointerCancel = (e: PointerEvent): void => {
    if (this.dragPointer !== e.pointerId) return;
    this.dragPointer = null;
    this.abandon();
  };

  private onPointerLeave = (): void => {
    this.hover = null;
  };

  private onFocus = (): void => {
    this.focused = true;
    if (this.cursor === null) this.cursor = this.shown()?.[1] ?? this.ends()?.[1] ?? null;
  };

  private onBlur = (): void => {
    this.focused = false;
    if (this.dragPointer === null) this.abandon();
  };

  private onKeydown = (e: KeyboardEvent): void => {
    const ends = this.ends();
    if (!this.selectable || !ends || e.altKey || e.ctrlKey || e.metaKey || this.dragPointer !== null) return;
    const cursor = this.cursor ?? ends[1];
    let to: number | null = null;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') to = cursor + ((e.key === 'ArrowLeft') !== this.rtl() ? -1 : 1);
    else if (e.key === 'Home') to = ends[0];
    else if (e.key === 'End') to = ends[1];

    if (to !== null) {
      to = this.clamp(to);
      e.preventDefault();
      if (e.shiftKey) {
        const a = this.pending?.a ?? this.anchor ?? cursor;
        this.pending = { a, b: to };
        this.said = this.linesOf(Math.min(a, to), Math.max(a, to)).join(', ');
        this.fire<PeriodRangeDetail>('range-input', { detail: this.detail(a, to) });
      } else {
        this.abandon();
        this.anchor = null;
      }
      this.cursor = to;
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (this.pending) this.pick(this.pending.a, this.pending.b, false);
      else this.pick(cursor, cursor);
      return;
    }
    if (e.key === 'Escape') {
      // Only when there is something to drop — otherwise the key belongs to whatever holds the plot.
      if (this.pending) this.abandon();
      else if (this.value) this.clear();
      else return;
      this.anchor = null;
      e.preventDefault();
      e.stopPropagation();
    }
  };

  /** Letting go of Shift ends the stretch, as letting go of the button ends a drag. */
  private onKeyup = (e: KeyboardEvent): void => {
    if (e.key === 'Shift' && this.pending && this.dragPointer === null) this.pick(this.pending.a, this.pending.b, false);
  };

  // ── measuring ─────────────────────────────────────────────────────────

  private textWidth(text: string, lead = false): number {
    if (this.pen === undefined) this.pen = document.createElement('canvas').getContext('2d');
    if (!this.pen) return text.length * 7;
    this.pen.font = `${lead ? '600 12px' : '500 11px'} ${getComputedStyle(this).fontFamily || 'sans-serif'}`;
    return this.pen.measureText(text).width;
  }

  /** Room before and after the plot, as wide as the words that stand there. */
  private gutters(): { start: number; across: number } {
    let start = 0, end = 0;
    for (const lane of this.lanes) {
      if (lane.tickPlace === 'before') for (const t of lane.ticks ?? []) start = Math.max(start, this.textWidth(t.label ?? '') + 8);
      for (const w of words(lane.note)) end = Math.max(end, this.textWidth(w) + 8);
      for (const l of lane.levels ?? []) if (l.label) end = Math.max(end, this.textWidth(l.label, true) + 8);
      for (const s of lane.series) if (s.type === 'line') for (const w of words(s.endLabel)) end = Math.max(end, this.textWidth(w, true) + 8);
    }
    start = Math.ceil(start);
    return { start, across: Math.max(1, this.width - start - Math.ceil(end)) };
  }

  private place(): Placed[] {
    let top = this.marks.length ? HEAD : 10;
    return this.lanes.map((lane) => {
      const height = lane.height ?? 200;
      const all: number[] = [];
      let bars = false;
      for (const s of lane.series) {
        if (s.type === 'bar') {
          bars = true;
          for (const b of s.values) all.push(barOf(b)?.value ?? 0);
        } else {
          for (const p of s.points) if (p.value !== null) all.push(p.value);
        }
      }
      for (const l of lane.levels ?? []) all.push(l.value);
      if (bars) all.push(0);
      const min = lane.min ?? Math.min(...all, Infinity), max = lane.max ?? Math.max(...all, -Infinity);
      const lo = Number.isFinite(min) ? min : 0, span = Number.isFinite(max) && max > lo ? max - lo : 1;
      const at = top, y = (v: number) => at + (1 - (v - lo) / span) * height;
      // Words written below a point near the floor push the next lane down.
      const low = lane.series.flatMap((s) => s.type === 'line' ? s.points.filter((p) => p.label && p.labelPlace === 'below' && p.value !== null).map((p) => y(p.value!) + BELOW + 4) : []);
      top = Math.max(at + height, ...low) + LANE_GAP;
      return { lane, top: at, height, y };
    });
  }

  // ── drawing ───────────────────────────────────────────────────────────

  private draw(sel: [number, number] | null, tipAt: number | null): { picture: SVGTemplateResult; height: number; tip: { x: number; y: number } } {
    const n = this.slots.length, W = this.width, rtl = this.rtl();
    const { start, across } = this.gutters();
    const lanes = this.place();
    const bottom = lanes.length ? lanes[lanes.length - 1].top + lanes[lanes.length - 1].height : 0;
    const height = bottom + (this.ticks.length ? AXIS : 2);
    const flip = (x: number) => (rtl ? W - x : x);
    const X = (at: number) => flip(start + (at / n) * across);
    /** `dx` runs with the reading direction. */
    const anchor = (a: 'start' | 'middle' | 'end') => (a === 'middle' || !rtl ? a : a === 'start' ? 'end' : 'start');
    const on = (x: number, dx: number) => (rtl ? x - dx : x + dx);
    const text = (x: number, y: number, t: string, a: 'start' | 'middle' | 'end', cls = '', tone?: string) =>
      svg`<text class=${cls} x=${x} y=${y} text-anchor=${anchor(a)} data-tone=${ifDefined(tone)}>${t}</text>`;
    const after = flip(start + across + 8);
    const right = X(n), left = X(0);

    const band = sel ? svg`
      <rect class="band" x=${Math.min(X(sel[0]), X(sel[1] + 1))} width=${Math.abs(X(sel[1] + 1) - X(sel[0]))} y=${(lanes[0]?.top ?? 0) - 6} height=${Math.max(0, bottom - (lanes[0]?.top ?? 0) + 6)}></rect>
      ${[sel[0], sel[1] + 1].map((k) => svg`<line class="edge" x1=${X(k)} x2=${X(k)} y1=${(lanes[0]?.top ?? 0) - 6} y2=${bottom}></line>`)}` : nothing;

    /** The points the cross-hair stands on: each line's last point in the slot — not a forecast's. */
    const near = (line: PeriodLine) => tipAt === null || line.dashed ? undefined
      : line.points.filter((p) => p.value !== null && p.at > tipAt && p.at <= tipAt + 1).pop();
    let crossAt: number | null = null;
    let tipTop = lanes[0]?.top ?? 0;

    const drawn = lanes.map(({ lane, top, height: h, y }, i) => {
      const floor = top + h;
      const bars = lane.series.filter((s) => s.type === 'bar');
      const lines = lane.series.filter((s) => s.type === 'line');
      const zero = bars.length ? y(0) : floor;

      // Words after the plot: moved apart when two lines end close to each other.
      const ends = lines.flatMap((s) => {
        const last = s.points.filter((p) => p.value !== null).pop(), w = words(s.endLabel);
        return last && w.length ? [{ w, y: y(last.value!) + 4, lead: (s.tone ?? 'strong') === 'strong' }] : [];
      }).sort((a, b) => a.y - b.y);
      for (let k = 1; k < ends.length; k++) {
        const need = ends[k - 1].w.length * LINE + 4, short = need - (ends[k].y - ends[k - 1].y);
        if (short > 0) {
          if (k === 1) ends[0].y -= short / 2;
          ends[k].y = ends[k - 1].y + need;
        }
      }

      const crossed = i === 0 || crossAt === null ? lines.map(near).find(Boolean) : undefined;
      if (crossed) {
        crossAt = crossed.at;
        tipTop = Math.min(...lines.map(near).filter((p) => p !== undefined).map((p) => y(p.value!)));
      }

      return svg`
        ${(lane.ticks ?? []).map((t) => svg`
          <line class="grid" x1=${left} x2=${right} y1=${y(t.value)} y2=${y(t.value)}></line>
          ${t.label ? lane.tickPlace === 'before'
            ? text(on(left, -8), y(t.value) + 4, t.label, 'end')
            : text(left, y(t.value) - 5, t.label, 'start') : nothing}`)}
        ${bars.map((s) => s.values.slice(0, n).map((raw, k) => {
          const b = barOf(raw);
          if (!b?.value) return nothing;
          const share = s.width ?? 0.9, w = Math.max(2, (across / n) * share * (b.elapsed ?? 1));
          const x0 = X(k) + (rtl ? -1 : 1) * (across / n) * (1 - share) / 2;
          const size = Math.max(1, Math.abs(y(b.value) - zero));
          return svg`<rect class="bar" data-tone=${b.tone ?? s.tone ?? 'strong'} ?data-out=${!!sel && (k < sel[0] || k > sel[1])}
            x=${rtl ? x0 - w : x0} y=${b.value > 0 ? zero - size : zero} width=${w} height=${size}></rect>`;
        }))}
        ${bars.length || lane.min !== undefined ? svg`<line class="floor" x1=${left} x2=${right} y1=${zero} y2=${zero}></line>` : nothing}
        ${(lane.levels ?? []).map((l) => svg`
          <line class="level" x1=${left} x2=${right} y1=${y(l.value)} y2=${y(l.value)}></line>
          ${l.label ? text(after, y(l.value) + 4, l.label, 'start', 'lead') : nothing}`)}
        ${lines.map((s) => svg`<path class="line" data-tone=${s.tone ?? 'strong'} data-weight=${s.weight ?? 'regular'} ?data-dashed=${s.dashed}
          d=${this.path(s, X, y)}></path>`)}
        ${i === 0 ? this.marks.map((m) => svg`
          <line class="mark" x1=${X(m.at)} x2=${X(m.at)} y1=${top - 8} y2=${floor}></line>
          ${text(X(m.at), top - 13, m.label, 'middle', 'lead')}`) : nothing}
        ${(lane.gaps ?? []).map((g) => svg`
          <line class="gap" data-tone=${g.tone ?? 'strong'} x1=${X(g.at)} x2=${X(g.at)} y1=${y(g.from)} y2=${y(g.to)}></line>
          ${g.label ? text(on(X(g.at), 9), (y(g.from) + y(g.to)) / 2 + 4, g.label, 'start', 'lead', g.tone) : nothing}`)}
        ${lines.map((s) => s.points.map((p) => {
          if (p.value === null) return nothing;
          const tone = p.tone ?? s.tone ?? 'strong', py = y(p.value), hollow = tone === 'neutral' || tone === 'muted';
          // Words above a point stand clear of a gap that starts there.
          const over = Math.min(py, ...(lane.gaps ?? []).filter((g) => g.at === p.at).flatMap((g) => [y(g.from), y(g.to)]));
          const place = p.labelPlace ?? 'above';
          return svg`
            ${p.dot ? svg`<circle class="dot" data-tone=${tone} ?data-hollow=${hollow} cx=${X(p.at)} cy=${py} r=${p.label && !hollow ? 5 : 4}></circle>` : nothing}
            ${p.label ? text(place === 'before' ? on(X(p.at), -9) : X(p.at), place === 'below' ? py + BELOW : over - 10, p.label, place === 'before' ? 'end' : 'middle', 'lead', tone) : nothing}`;
        }))}
        ${ends.map((e) => e.w.map((w, k) => text(after, e.y + k * LINE, w, 'start', e.lead ? 'lead' : 'word')))}
        ${words(lane.note).map((w, k, a) => text(after, (top + floor) / 2 + 4 + (k - (a.length - 1) / 2) * 13, w, 'start', k ? '' : 'word'))}
        ${lines.map(near).map((p, k) => p && p.value !== null && !p.dot
          ? svg`<circle class="dot" data-tone=${lines[k].tone ?? 'strong'} cx=${X(p.at)} cy=${y(p.value)} r="4"></circle>` : nothing)}`;
    });

    const cross = crossAt === null || !lanes.length ? nothing
      : svg`<line class="cross" x1=${X(crossAt)} x2=${X(crossAt)} y1=${lanes[0].top} y2=${lanes[0].top + lanes[0].height}></line>`;

    // The short line of a tick runs up through the lanes under the first, so a bar there can be placed in time.
    const ruled = lanes.length > 1 ? lanes[0].top + lanes[0].height : bottom;
    const axis = this.axisTicks(start, across).map((t) => {
      const align = t.align ?? 'start';
      return svg`
        ${align === 'start' ? svg`<line class="grid" x1=${X(t.at)} x2=${X(t.at)} y1=${ruled} y2=${bottom + 6}></line>` : nothing}
        ${text(align === 'start' && t.at > 0 ? on(X(t.at), 5) : X(t.at), height - 5, t.label, align === 'center' ? 'middle' : align, t.strong ? 'lead' : '')}`;
    });

    const inline = tipAt === null ? 0 : start + ((crossAt ?? tipAt + 0.5) / n) * across;
    return {
      picture: svg`<svg aria-hidden="true" width=${W} height=${height} viewBox="0 0 ${W} ${height}">${axis}${band}${drawn}${cross}</svg>`,
      height,
      tip: { x: inline, y: tipTop },
    };
  }

  private path(line: PeriodLine, X: (at: number) => number, y: (v: number) => number): string {
    let d = '', pen = false;
    for (const p of line.points) {
      if (p.value === null) {
        pen = false;
        continue;
      }
      d += `${pen ? 'L' : 'M'}${X(p.at).toFixed(1)} ${y(p.value).toFixed(1)}`;
      pen = true;
    }
    return d;
  }

  /** The ticks there is room for: the strong ones first, then the others from the start. */
  private axisTicks(start: number, across: number): PeriodTick[] {
    const kept: { t: PeriodTick; a: number; b: number }[] = [];
    for (const t of [...this.ticks.filter((k) => k.strong), ...this.ticks.filter((k) => !k.strong)]) {
      const w = this.textWidth(t.label, t.strong), x = start + (t.at / this.slots.length) * across;
      const a = t.align === 'center' ? x - w / 2 : t.align === 'end' ? x - w : x + (t.at > 0 ? 5 : 0);
      if (kept.every((k) => a >= k.b + 8 || a + w <= k.a - 8)) kept.push({ t, a, b: a + w });
    }
    return kept.sort((p, q) => p.a - q.a).map((k) => k.t);
  }

  protected updated(): void {
    // The tip stays inside the chart: moved after it is measured, before the browser paints.
    const tip = this.renderRoot.querySelector<HTMLElement>('.tip');
    if (!tip) return;
    const x = parseFloat(tip.dataset.x ?? '0'), y = parseFloat(tip.dataset.y ?? '0');
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.setProperty('--_x', `${Math.max(0, Math.min(this.width - w, x + 14 + w <= this.width ? x + 14 : x - 14 - w))}px`);
    tip.style.setProperty('--_y', `${y - h - 6}px`);
  }

  render() {
    const n = this.slots.length;
    if (!n || !this.width) return html`<div class="base" part="base"></div>`;
    const pick = this.selectable, sel = this.shown();
    const tipAt = this.pending ? this.pending.b : this.hover ?? (this.focused && pick ? this.cursor : null);
    const { picture, height, tip } = this.draw(sel, tipAt);
    const said = tipAt === null ? [] : this.pending && sel ? this.linesOf(sel[0], sel[1]) : this.linesOf(tipAt, tipAt);
    const { start, across } = this.gutters();
    return html`
      <div class="base" part="base">
        <div class="plot" part="plot"
          role=${pick ? 'listbox' : 'list'}
          aria-label=${ifDefined(this.label)}
          aria-multiselectable=${pick ? 'true' : nothing}
          aria-orientation=${pick ? 'horizontal' : nothing}
          aria-activedescendant=${pick && this.focused && this.cursor !== null ? `slot-${this.cursor}` : nothing}
          tabindex=${pick ? '0' : nothing}
          ?data-pick=${pick}
          .style=${`block-size: ${height}px`}
          @pointerdown=${this.onPointerDown}
          @pointermove=${this.onPointerMove}
          @pointerup=${this.onPointerUp}
          @pointercancel=${this.onPointerCancel}
          @pointerleave=${this.onPointerLeave}
          @focus=${this.onFocus}
          @blur=${this.onBlur}
          @keydown=${this.onKeydown}
          @keyup=${this.onKeyup}>
          ${picture}
          <div class="slots" role="presentation">
            ${this.slots.map((s, i) => s.disabled ? nothing : html`
              <div class="slot" id="slot-${i}"
                role=${pick ? 'option' : 'listitem'}
                aria-label=${this.linesOf(i, i).join(', ')}
                aria-selected=${pick ? String(!!sel && i >= sel[0] && i <= sel[1]) : nothing}
                .style=${`--_x: ${start + (i / n) * across}px; --_w: ${across / n}px`}></div>`)}
          </div>
          ${said.length ? html`<div class="tip" part="tip" aria-hidden="true" data-x=${tip.x} data-y=${tip.y}><b>${said[0]}</b>${said.slice(1).map((l) => html`<span>${l}</span>`)}</div>` : nothing}
        </div>
        <div class="live" aria-live="polite">${this.said}</div>
      </div>`;
  }
}

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- typed event listeners (the DOM's own `HTMLMediaElementEventMap` pattern): the merged addEventListener/removeEventListener overloads add no runtime members
export interface UPeriodChart {
  addEventListener<K extends keyof PeriodChartEventMap>(type: K, listener: (this: UPeriodChart, ev: PeriodChartEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
  addEventListener<K extends keyof HTMLElementEventMap>(type: K, listener: (this: UPeriodChart, ev: HTMLElementEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
  addEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions): void;
  removeEventListener<K extends keyof PeriodChartEventMap>(type: K, listener: (this: UPeriodChart, ev: PeriodChartEventMap[K]) => unknown, options?: boolean | EventListenerOptions): void;
  removeEventListener<K extends keyof HTMLElementEventMap>(type: K, listener: (this: UPeriodChart, ev: HTMLElementEventMap[K]) => unknown, options?: boolean | EventListenerOptions): void;
  removeEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions): void;
}

declare global {
  interface HTMLElementTagNameMap {
    'u-period-chart': UPeriodChart;
  }
}
