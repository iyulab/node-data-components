import { html, nothing, type PropertyValues } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { styleMap } from 'lit/directives/style-map.js';

import { UElement } from '@iyulab/components/dist/components/UElement.js';
import type { HistogramBin, HistogramRange, HistogramRangeDetail, HistogramSeries } from './types.js';
import { styles } from './styles.js';

/** The events `<u-histogram>` fires, by name. */
export interface HistogramEventMap {
  'range-input': CustomEvent<HistogramRangeDetail>;
  'range-change': CustomEvent<HistogramRangeDetail>;
}

const NO_SERIES: HistogramSeries[] = [{ id: '', label: '', tone: 'neutral' }];

/**
 * A distribution over ordered bins — and, with `selectable`, a range of bins picked from it. For the "shape of the
 * result" beside a list: how many rows fall on each day, week or price band, and a drag (or the arrow keys) that
 * narrows the list to a stretch of them.
 *
 * The element draws what it is given and owns the picking. It knows no calendar and no number line: the app makes the
 * bins (which day or band each one is, its counts, its axis text) and narrows its own data when the range changes.
 * A bin can carry a `total` — the count before the page's other criteria — drawn as a faint bar behind the stacked
 * parts.
 *
 * With `selectable` the plot is one Tab stop and a list box of the bins: Left and Right move a cursor, Shift with them
 * stretches a range from it, Home and End go to the ends, Enter or Space picks the range (or the bin under the
 * cursor), Escape drops a range being stretched and then the picked one — and is left alone when there is neither.
 * A mouse, a pen or a finger drags across the bins or presses one; Shift and a click stretch the range from where the
 * last one started; a finger moving up or down scrolls the page as usual. Without `selectable` the plot is a list that
 * is read, not operated.
 *
 * @fires range-input - A range is being dragged or stretched and is not picked yet (`detail.value` is `null` when it
 *   was abandoned).
 * @fires range-change - The picked range changed: a new one, or `null` when it was cleared. `value` already holds it.
 *
 * @slot empty - Shown in place of the plot while `bins` is empty.
 *
 * @csspart base - Outer box
 * @csspart legend - The series and their colours
 * @csspart plot - The bars
 * @csspart bin - One bin's column
 * @csspart band - The picked (or dragged) range
 * @csspart tip - The line over the plot that says what the pointer, the cursor or the drag is on
 * @csspart axis - The axis text
 *
 * @cssprop --histogram-height - Height of the bars' area (default 100px)
 */
@customElement('u-histogram')
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- typed event listeners (the DOM's own `HTMLMediaElementEventMap` pattern): the interface below adds overloads, no members
export class UHistogram extends UElement {
  static styles = [super.styles, styles];

  /** The bars, in drawing order. */
  @property({ attribute: false }) bins: HistogramBin[] = [];
  /** The stacked parts of every bin, from the floor up. Leave empty for plain bars (`counts` is then a number). */
  @property({ attribute: false }) series: HistogramSeries[] = [];
  /** Accessible name of the plot. */
  @property({ type: String }) label?: string;
  /** The picked range — the ids of its first and last bin — or `null`. */
  @property({ attribute: false }) value: HistogramRange | null = null;
  /** A range of bins can be picked. */
  @property({ type: Boolean, reflect: true }) selectable = false;
  /** Shows the series with their colours under the axis. */
  @property({ type: Boolean, reflect: true }) legend = false;
  /**
   * The words for a bin or a range: its accessible name and the line over the plot. `from` and `to` are the same bin
   * for a single one. Defaults to `"<label>: <count>"`, and `"<from label> – <to label>: <count>"` for a range.
   */
  @property({ attribute: false }) describe?: (from: HistogramBin, to: HistogramBin, count: number) => string;

  @state() private cursor: number | null = null;
  /** A range being dragged or stretched: where it started and where it is now. */
  @state() private pending: { a: number; b: number } | null = null;
  @state() private hover: number | null = null;
  @state() private focused = false;
  /** Said to a screen reader while a range is stretched from the keyboard. */
  @state() private said = '';

  private dragPointer: number | null = null;
  /** Where the last range started — Shift and a click stretch from here. */
  private anchor: number | null = null;
  private resize?: ResizeObserver;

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
  }

  protected willUpdate(changed: PropertyValues<this>): void {
    if (!changed.has('bins')) return;
    // The app often gives the same bins as a new array (it draws again on `range-input`): what the reader holds —
    // the cursor, a range being dragged — follows its bins by id, and is let go only when they are gone.
    const before = (changed.get('bins') as HistogramBin[] | undefined) ?? [];
    const last = this.bins.length - 1;
    const follow = (i: number | null): number | null => {
      if (i === null || !before[i]) return null;
      const at = this.bins[i]?.id === before[i].id ? i : this.bins.findIndex((b) => b.id === before[i].id);
      return at < 0 ? null : at;
    };
    if (this.cursor !== null) this.cursor = follow(this.cursor) ?? (last < 0 ? null : Math.min(this.cursor, last));
    this.anchor = follow(this.anchor);
    if (this.hover !== null && this.hover > last) this.hover = null;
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

  protected updated(changed: PropertyValues<this>): void {
    if (changed.has('bins')) this.measure();
  }

  private countOf(bin: HistogramBin): number {
    if (typeof bin.counts === 'number') return bin.counts;
    let n = 0;
    for (const s of this.series) n += bin.counts[s.id] ?? 0;
    return n;
  }

  private countIn(a: number, b: number): number {
    let n = 0;
    for (let i = a; i <= b; i++) n += this.countOf(this.bins[i]);
    return n;
  }

  private words(a: number, b: number): string {
    const from = this.bins[a], to = this.bins[b], count = this.countIn(a, b);
    if (this.describe) return this.describe(from, to, count);
    const n = count.toLocaleString();
    return a === b ? `${from.label}: ${n}` : `${from.label} – ${to.label}: ${n}`;
  }

  /** A bin's accessible name: its words, then its parts when there is more than one series. */
  private nameOf(i: number): string {
    const bin = this.bins[i];
    const base = this.words(i, i);
    if (typeof bin.counts === 'number' || this.series.length < 2) return base;
    const counts = bin.counts;
    const parts = this.series.filter((s) => counts[s.id]).map((s) => `${s.label} ${counts[s.id].toLocaleString()}`);
    return parts.length > 1 ? `${base} (${parts.join(', ')})` : base;
  }

  /** The range drawn as picked: the one being dragged, else `value`. First and last index, in order. */
  private shown(): [number, number] | null {
    if (this.pending) return [Math.min(this.pending.a, this.pending.b), Math.max(this.pending.a, this.pending.b)];
    if (!this.value) return null;
    const a = this.bins.findIndex((b) => b.id === this.value![0]);
    const b = this.bins.findIndex((b) => b.id === this.value![1]);
    if (a < 0 || b < 0) return null;
    return [Math.min(a, b), Math.max(a, b)];
  }

  private detail(a: number | null, b: number | null): HistogramRangeDetail {
    if (a === null || b === null) return { value: null, from: null, to: null, count: 0 };
    const lo = Math.min(a, b), hi = Math.max(a, b);
    return { value: [this.bins[lo].id, this.bins[hi].id], from: this.bins[lo], to: this.bins[hi], count: this.countIn(lo, hi) };
  }

  private pick(a: number, b: number): void {
    const detail = this.detail(a, b);
    this.anchor = a;
    this.pending = null;
    this.said = '';
    const same = this.value?.[0] === detail.value![0] && this.value?.[1] === detail.value![1];
    this.value = detail.value;
    if (!same) this.fire<HistogramRangeDetail>('range-change', { detail });
  }

  /** Clears the picked range. */
  clear(): void {
    this.pending = null;
    this.said = '';
    if (!this.value) return;
    this.value = null;
    this.fire<HistogramRangeDetail>('range-change', { detail: this.detail(null, null) });
  }

  private abandon(): void {
    if (!this.pending) return;
    this.pending = null;
    this.said = '';
    this.fire<HistogramRangeDetail>('range-input', { detail: this.detail(null, null) });
  }

  private rtl(): boolean {
    return getComputedStyle(this).direction === 'rtl';
  }

  private at(e: PointerEvent): number {
    const plot = e.currentTarget as HTMLElement;
    const r = plot.getBoundingClientRect();
    const f = r.width ? (e.clientX - r.left) / r.width : 0;
    const k = Math.floor((this.rtl() ? 1 - f : f) * this.bins.length);
    return Math.max(0, Math.min(this.bins.length - 1, k));
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (!this.selectable || !this.bins.length) return;
    if (e.button !== 0) return;
    const k = this.at(e);
    // Shift stretches from where the last range started — a range without dragging.
    const a = e.shiftKey ? this.anchor ?? this.cursor ?? k : k;
    this.pending = { a, b: k };
    this.cursor = k;
    this.dragPointer = e.pointerId;
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // A pointer the browser does not know (already released) cannot be captured; the drag still ends on pointerup.
    }
    this.fire<HistogramRangeDetail>('range-input', { detail: this.detail(a, k) });
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.bins.length) return;
    const k = this.at(e);
    if (this.dragPointer === e.pointerId && this.pending) {
      if (this.pending.b === k) return;
      this.pending = { a: this.pending.a, b: k };
      this.cursor = k;
      this.fire<HistogramRangeDetail>('range-input', { detail: this.detail(this.pending.a, k) });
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
    if (this.cursor === null && this.bins.length) this.cursor = this.shown()?.[1] ?? this.bins.length - 1;
  };

  private onBlur = (): void => {
    this.focused = false;
    if (this.dragPointer === null) this.abandon();
  };

  private onKeydown = (e: KeyboardEvent): void => {
    const last = this.bins.length - 1;
    if (!this.selectable || last < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
    const cursor = this.cursor ?? last;
    let to: number | null = null;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') to = cursor + ((e.key === 'ArrowLeft') !== this.rtl() ? -1 : 1);
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = last;

    if (to !== null) {
      to = Math.max(0, Math.min(last, to));
      e.preventDefault();
      if (e.shiftKey) {
        this.pending = { a: this.pending?.a ?? cursor, b: to };
        this.said = this.words(Math.min(this.pending.a, to), Math.max(this.pending.a, to));
        this.fire<HistogramRangeDetail>('range-input', { detail: this.detail(this.pending.a, to) });
      } else {
        this.abandon();
        this.anchor = null;
      }
      this.cursor = to;
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (this.pending) this.pick(this.pending.a, this.pending.b);
      else this.pick(cursor, cursor);
      return;
    }
    if (e.key === 'Escape') {
      // Only when there is something to drop — otherwise the key belongs to whatever holds the plot (a dialog, a sheet).
      if (this.pending) this.abandon();
      else if (this.value) this.clear();
      else return;
      e.preventDefault();
      e.stopPropagation();
    }
  };

  /** Bins narrower than a few pixels lose their gaps; axis text that would run into the one before it is dropped. */
  private measure(): void {
    const plot = this.renderRoot.querySelector<HTMLElement>('.plot');
    if (!plot || !this.bins.length) return;
    plot.toggleAttribute('data-tight', plot.clientWidth / this.bins.length <= 6);
    const rtl = this.rtl();
    let edge = -Infinity;
    for (const tick of this.renderRoot.querySelectorAll<HTMLElement>('.tick')) {
      tick.removeAttribute('data-dropped');
      const r = tick.getBoundingClientRect();
      const start = rtl ? -r.right : r.left;
      if (start < edge + 8) tick.setAttribute('data-dropped', '');
      else edge = start + r.width;
    }
  }

  render() {
    const n = this.bins.length;
    if (!n) return html`<div class="base" part="base"><slot name="empty"></slot></div>`;
    const series = this.series.length ? this.series : NO_SERIES;
    let max = 1;
    for (const b of this.bins) max = Math.max(max, b.total ?? 0, this.countOf(b));
    const sel = this.shown();
    const pick = this.selectable;
    const tipAt = this.pending ? this.pending.b : this.focused && pick ? this.cursor : this.hover;
    const tip = tipAt === null || tipAt >= n ? null
      : this.pending && sel ? this.words(sel[0], sel[1]) : this.words(tipAt, tipAt);
    const edge = tipAt === null ? undefined : tipAt / n < 0.16 ? 'start' : tipAt / n > 0.84 ? 'end' : undefined;

    return html`
      <div class="base" part="base" style=${styleMap({ '--_n': String(n) })}>
        <div class="plot" part="plot"
          role=${pick ? 'listbox' : 'list'}
          aria-label=${ifDefined(this.label)}
          aria-multiselectable=${pick ? 'true' : nothing}
          aria-orientation=${pick ? 'horizontal' : nothing}
          aria-activedescendant=${pick && this.focused && this.cursor !== null ? `bin-${this.cursor}` : nothing}
          tabindex=${pick ? '0' : nothing}
          ?data-pick=${pick}
          @pointerdown=${this.onPointerDown}
          @pointermove=${this.onPointerMove}
          @pointerup=${this.onPointerUp}
          @pointercancel=${this.onPointerCancel}
          @pointerleave=${this.onPointerLeave}
          @focus=${this.onFocus}
          @blur=${this.onBlur}
          @keydown=${this.onKeydown}>
          ${sel ? html`<div class="band" part="band" style=${styleMap({ '--_a': String(sel[0]), '--_span': String(sel[1] - sel[0] + 1) })}></div>` : nothing}
          ${this.bins.map((b, i) => html`
            <div class="bin" part="bin" id="bin-${i}"
              role=${pick ? 'option' : 'listitem'}
              aria-label=${this.nameOf(i)}
              aria-selected=${pick ? String(!!sel && i >= sel[0] && i <= sel[1]) : nothing}
              ?data-out=${!!sel && (i < sel[0] || i > sel[1])}
              ?data-cursor=${pick && this.cursor === i}>
              ${b.total ? html`<span class="total" style=${styleMap({ '--_h': String(b.total / max) })}></span>` : nothing}
              ${series.map((s) => {
                const c = typeof b.counts === 'number' ? b.counts : b.counts[s.id] ?? 0;
                return c ? html`<span class="part" data-tone=${s.tone ?? 'neutral'} style=${styleMap({ '--_h': String(c / max) })}></span>` : nothing;
              })}
            </div>`)}
          ${tip === null ? nothing : html`<div class="tip" part="tip" aria-hidden="true" data-edge=${ifDefined(edge)} style=${styleMap({ '--_at': String(tipAt) })}>${tip}</div>`}
        </div>
        <div class="axis" part="axis" aria-hidden="true">
          ${this.bins.map((b, i) => b.tick
            ? html`<span class="tick" ?data-strong=${b.tickStrong} style=${styleMap({ '--_i': String(i) })}>${b.tick}</span>`
            : nothing)}
        </div>
        ${this.legend && this.series.length > 1 ? html`
          <ul class="legend" part="legend" aria-hidden="true">
            ${this.series.map((s) => html`<li><span class="swatch" data-tone=${s.tone ?? 'neutral'}></span>${s.label}</li>`)}
          </ul>` : nothing}
        <div class="live" aria-live="polite">${this.said}</div>
      </div>`;
  }
}

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- typed event listeners (the DOM's own `HTMLMediaElementEventMap` pattern): the merged addEventListener/removeEventListener overloads add no runtime members
export interface UHistogram {
  addEventListener<K extends keyof HistogramEventMap>(type: K, listener: (this: UHistogram, ev: HistogramEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
  addEventListener<K extends keyof HTMLElementEventMap>(type: K, listener: (this: UHistogram, ev: HTMLElementEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
  addEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions): void;
  removeEventListener<K extends keyof HistogramEventMap>(type: K, listener: (this: UHistogram, ev: HistogramEventMap[K]) => unknown, options?: boolean | EventListenerOptions): void;
  removeEventListener<K extends keyof HTMLElementEventMap>(type: K, listener: (this: UHistogram, ev: HTMLElementEventMap[K]) => unknown, options?: boolean | EventListenerOptions): void;
  removeEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions): void;
}

declare global {
  interface HTMLElementTagNameMap {
    'u-histogram': UHistogram;
  }
}
