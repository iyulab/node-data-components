import { html, nothing, svg, type PropertyValues, type TemplateResult } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { repeat } from 'lit/directives/repeat.js';

import '@iyulab/components/option';
import '@iyulab/components/select';
import '@iyulab/components/skeleton';
import { UElement } from '@iyulab/components/base';
import { messages } from '../../utilities/messages';
import { closedSpans, countOpen, nextOpen, previousOpen, workingEnd } from '../../utilities/working-time';
import type {
  ScheduleDay, ScheduleItem, ScheduleItemMoveDetail, ScheduleItemPlaceDetail, ScheduleItemRefDetail, ScheduleItemSelectDetail,
  ScheduleLine, ScheduleLink, ScheduleMarker, ScheduleRow, ScheduleRowSelectDetail, ScheduleSpot, ScheduleView, ScheduleViewChangeDetail,
} from './types.js';
import { styles } from './styles.js';

/** The events `<u-schedule-board>` fires, by name. */
export interface ScheduleBoardEventMap {
  'item-select': CustomEvent<ScheduleItemSelectDetail>;
  'item-move': CustomEvent<ScheduleItemMoveDetail>;
  'item-place': CustomEvent<ScheduleItemPlaceDetail>;
  'item-remove': CustomEvent<ScheduleItemRefDetail>;
  'item-locked': CustomEvent<ScheduleItemRefDetail>;
  'row-select': CustomEvent<ScheduleRowSelectDetail>;
  'view-change': CustomEvent<ScheduleViewChangeDetail>;
}

/** Heights and widths (px) shared with the styles. */
const HEAD = 52, SIDE = 164, GROUP = 31, SHORT_ROW = 50, LOW_ROW = 60, HIGH_ROW = 92;
/** Past this many pixels a press is a drag. */
const DRAG = 4;
/** Narrower than this, one row at a time is listed instead of the board. */
const NARROW = 400;
/** How far from the row heads a moment is put when the board scrolls to it. */
const AHEAD = 150;
/** This close to an edge, a drag scrolls the board. */
const EDGE = 36;

type Drag = { item: ScheduleItem; kind: ScheduleSpot['kind']; x: number; y: number; grip: number; on: boolean; at: { x: number; y: number } };

/**
 * Who does what and when: rows are machines, benches or people, columns are days, bars are pieces of work. Bars are
 * dragged to another time or another row and stretched at their end; the keyboard does the same.
 *
 * Time is counted in units (hours, say) from the start of the first day, and every day shows `dayLength` of them. `open`
 * says in which units a row works: a bar passes over closed time, so eight hours that begin on Friday afternoon reach
 * into Monday. The same arithmetic is exported as functions (`@iyulab/data-components/working-time`).
 *
 * The board holds no schedule. A move is announced (`item-move`) and the app gives `items` again; what is wrong with a
 * place, how things follow each other and when they are due come from the app as `tone`, `links`, `markers` and `line`.
 * Two bars on one row at one time are hatched by the board itself.
 *
 * The board is one Tab stop. Arrow keys go from bar to bar, Enter selects, Space grabs: then the arrow keys move the bar
 * (Shift by `stride`), `[` and `]` change its length, Space drops it and Escape gives up. Delete asks to take it off.
 *
 * Narrower than 400px it shows one row at a time: how full every row is on seven days, and the work of the chosen row in
 * order. Nothing is dragged there.
 *
 * @fires item-select - A bar was pressed, or Enter on it. `selected` already holds it.
 * @fires item-move - A bar was let go somewhere else, or made longer or shorter.
 * @fires item-place - Something carried in with `carry()` was let go on a row that takes it.
 * @fires item-remove - Delete or Backspace on a bar that can be moved.
 * @fires item-locked - A change was asked of a bar that cannot be changed that way: it is done, running, or the board is `readonly`.
 * @fires row-select - Another row was chosen in the narrow view. `row` already holds it.
 * @fires view-change - The board became narrow or wide.
 *
 * @slot empty - Over the board while there are no items: what to do now
 *
 * @csspart board - The scrolling board
 * @csspart row-heading - The name of a row and its note
 * @csspart bar - A piece of work
 * @csspart now - The line of the present moment
 * @csspart table - The small table of the narrow view
 * @csspart agenda - The list of the narrow view
 *
 * @cssprop --schedule-board-bar-color - What bars, links and marks are drawn in (default `--u-txt-color`)
 * @cssprop --schedule-board-now-color - The present moment, the grabbed bar (default `--u-info-color-strong`)
 */
@customElement('u-schedule-board')
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- typed event listeners (the DOM's own `HTMLMediaElementEventMap` pattern): the interface below adds overloads, no members
export class UScheduleBoard extends UElement {
  static styles = [super.styles, styles];

  /** Accessible name of the board. */
  @property({ type: String }) label?: string;
  /** The word over the row headings. */
  @property({ type: String }) corner = '';
  /** What the work is done on, top to bottom. */
  @property({ attribute: false }) rows: ScheduleRow[] = [];
  /** The days, in order. */
  @property({ attribute: false }) days: ScheduleDay[] = [];
  /** Units in a day. */
  @property({ type: Number, attribute: 'day-length' }) dayLength = 24;
  /** Width of a unit in pixels: the zoom. The moment in view stays where it is when this changes. */
  @property({ type: Number, attribute: 'unit-width' }) unitWidth = 8;
  /** The work that has a place. */
  @property({ attribute: false }) items: ScheduleItem[] = [];
  /** Whether a row works in the unit that begins at `unit`. Default: always. */
  @property({ attribute: false }) open?: (row: string, unit: number) => boolean;
  /** Whether a row can take an item. Default: every row takes every item. */
  @property({ attribute: false }) accepts?: (item: ScheduleItem, row: ScheduleRow) => boolean;
  /** What comes after what. */
  @property({ attribute: false }) links: ScheduleLink[] = [];
  /** Small marks on rows. */
  @property({ attribute: false }) markers: ScheduleMarker[] = [];
  /** A line through all rows: the deadline of what is selected. */
  @property({ attribute: false }) line: ScheduleLine | null = null;
  /** The present moment, in units. Nothing is moved to before it. */
  @property({ type: Number }) now?: number;
  /** The words on the line of the present moment. */
  @property({ type: String, attribute: 'now-label' }) nowLabel = '';
  /** How far Shift moves a grabbed bar: a shift. */
  @property({ type: Number }) stride = 8;
  /** The selected item. */
  @property({ type: String }) selected: string | null = null;
  /** The row that is listed in the narrow view. */
  @property({ type: String }) row?: string;
  /** Read only: bars are selected, not moved. */
  @property({ type: Boolean, reflect: true }) readonly = false;
  /** Placeholders in place of the rows. */
  @property({ type: Boolean, reflect: true }) loading = false;
  /** A moment in words. `edge` is `'end'` where something ends then: midnight belongs to the day before. */
  @property({ attribute: false }) timeLabel?: (unit: number, edge: 'start' | 'end') => string;
  /** The words that go with something on the move: where it would stand and what is wrong there. */
  @property({ attribute: false }) tip?: (spot: ScheduleSpot) => { text: string; tone?: 'neutral' | 'danger' } | undefined;

  @state() private view: ScheduleView = 'board';
  @state() private rowHeight = LOW_ROW;
  /** What is on the move, where it would stand now. */
  @state() private draft: ScheduleSpot | null = null;
  @state() private pointer: { x: number; y: number } | null = null;
  @state() private grabbed: string | null = null;
  /** The bar Tab reaches. */
  @state() private current: string | null = null;
  @state() private said = '';
  @state() private group?: string;

  @query('.scroll') private scroller?: HTMLElement;
  @query('.plane') private plane?: HTMLElement;

  private resize?: ResizeObserver;
  private frame = 0;
  private scrolling = 0;
  private drag?: Drag;
  private dropped = false;
  private placed = false;
  private ends = new Map<string, number>();
  private loads = new Map<string, number[]>();
  private clashes: { row: string; from: number; to: number }[] = [];

  connectedCallback(): void {
    super.connectedCallback();
    if (typeof ResizeObserver !== 'undefined') {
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
    this.endDrag(false);
    this.grabbed = null;
    this.draft = null;
  }

  /** What is shown now: the board, or one row at a time. */
  get drawnView(): ScheduleView {
    return this.view;
  }

  private measure(): void {
    const width = this.clientWidth;
    if (!width) return;
    const view: ScheduleView = width < NARROW ? 'agenda' : 'board';
    const n = this.rows.length, room = (this.scroller?.clientHeight ?? 0) - HEAD - 2;
    this.rowHeight = n > 8 ? SHORT_ROW : Math.max(LOW_ROW, Math.min(HIGH_ROW, Math.floor(room / Math.max(1, n)) - 1));
    if (view === this.view) return;
    this.endDrag(false);
    this.view = view;
    this.placed = false;
    this.fire<ScheduleViewChangeDetail>('view-change', { detail: { view } });
  }

  // ── the schedule, worked out once per change ──
  private opens(row: string): (unit: number) => boolean {
    return (unit) => this.open?.(row, unit) ?? true;
  }
  private get horizon(): number {
    return this.days.length * this.dayLength;
  }
  private item(id: string | null): ScheduleItem | undefined {
    return id === null ? undefined : this.items.find((i) => i.id === id);
  }
  private rowOf(id: string): ScheduleRow | undefined {
    return this.rows.find((r) => r.id === id);
  }
  private endOf(item: ScheduleItem): number {
    return this.ends.get(item.id) ?? item.start + item.length;
  }
  private on(row: string): ScheduleItem[] {
    return this.items.filter((i) => i.row === row).sort((a, b) => a.start - b.start);
  }

  protected willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('items') || changed.has('open') || changed.has('rows') || changed.has('days') || changed.has('dayLength')) this.reckon();
    if (changed.has('unitWidth') && changed.get('unitWidth') && this.scroller) this.hold = (Math.abs(this.scroller.scrollLeft) + AHEAD) / (changed.get('unitWidth') as number);
    if (changed.has('rows')) this.measure();
    if (changed.has('selected') && this.item(this.selected)) this.current = this.selected;
    if (!this.item(this.current)) this.current = (this.items.find((i) => i.state !== 'done') ?? this.items[0])?.id ?? null;
    if (this.grabbed && !this.item(this.grabbed)) { this.grabbed = null; this.draft = null; }
    if (!this.rowOf(this.row ?? '')) this.row = this.rows[0]?.id;
  }
  /** The moment to keep in place through a change of zoom. */
  private hold?: number;

  protected updated(): void {
    const box = this.scroller;
    if (!box) return;
    if (this.hold !== undefined) { this.slide(this.hold * this.unitWidth - AHEAD, 'instant'); this.hold = undefined; }
    if (!this.placed && !this.loading && this.days.length && box.clientWidth) { this.placed = true; this.measure(); this.scrollToNow({ behavior: 'instant' }); }
  }

  private reckon(): void {
    this.ends.clear();
    this.loads.clear();
    this.clashes = [];
    for (const row of this.rows) {
      const open = this.opens(row.id), mine = this.on(row.id), used = this.days.map(() => 0);
      for (const item of mine) {
        const end = workingEnd(open, item.start, item.length);
        this.ends.set(item.id, end);
        for (let t = item.start; t < end; t++) if (open(t) && used[Math.floor(t / this.dayLength)] !== undefined) used[Math.floor(t / this.dayLength)]++;
      }
      this.loads.set(row.id, used.map((n, d) => { const all = countOpen(open, d * this.dayLength, (d + 1) * this.dayLength); return all ? n / all : 0; }));
      mine.forEach((a, i) => mine.slice(i + 1).forEach((b) => {
        const from = Math.max(a.start, b.start), to = Math.min(this.endOf(a), this.endOf(b));
        if (to > from) this.clashes.push({ row: row.id, from, to });
      }));
    }
  }

  // ── where a move would lead ──
  private get earliest(): number {
    return Math.max(0, Math.ceil(this.now ?? 0));
  }
  private takes(item: ScheduleItem, row: ScheduleRow): boolean {
    return this.accepts?.(item, row) ?? true;
  }
  private spot(item: ScheduleItem, kind: ScheduleSpot['kind'], row: string, start: number, length: number, accepted = true): ScheduleSpot {
    const open = this.opens(row), at = kind === 'resize' ? start : nextOpen(open, Math.max(this.earliest, start)), long = Math.max(1, length), end = workingEnd(open, at, long);
    const overlaps = this.items.filter((i) => i.row === row && i.id !== item.id && i.start < end && this.endOf(i) > at);
    return { id: item.id, row, start: at, length: long, end, overlaps, accepted, kind };
  }
  private time(unit: number, edge: 'start' | 'end'): string {
    if (this.timeLabel) return this.timeLabel(unit, edge);
    const d = Math.floor((edge === 'end' ? unit - 1 : unit) / this.dayLength);
    return `${this.days[d]?.label ?? ''} ${unit - d * this.dayLength}`.trim();
  }
  private words(spot: ScheduleSpot): { text: string; tone?: 'neutral' | 'danger' } {
    const own = this.tip?.(spot);
    if (own) return own;
    const row = this.rowOf(spot.row)?.label ?? '';
    if (!spot.accepted) return { text: messages.text('scheduleRefused', { row }), tone: 'danger' };
    const where = [row, `${this.time(spot.start, 'start')} → ${this.time(spot.end, 'end')}`];
    if (spot.overlaps.length) where.push(messages.text('scheduleOverlaps', { name: spot.overlaps[0].label }));
    return { text: where.join(' · '), tone: spot.overlaps.length ? 'danger' : 'neutral' };
  }

  // ── reaching things ──
  private get rtl(): boolean {
    return getComputedStyle(this).direction === 'rtl';
  }
  private slide(left: number, behavior: ScrollBehavior): void {
    const box = this.scroller;
    if (!box) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    box.scrollTo({ left: Math.max(0, left) * (this.rtl ? -1 : 1), behavior: calm ? 'instant' : behavior });
  }
  /** Scrolls the board to the present moment. */
  scrollToNow(options: { behavior?: ScrollBehavior } = {}): void {
    this.slide((this.now ?? 0) * this.unitWidth - AHEAD, options.behavior ?? 'smooth');
  }

  private bar(id: string): HTMLElement | null {
    return [...this.renderRoot.querySelectorAll<HTMLElement>('[data-item]')].find((el) => el.dataset.item === id) ?? null;
  }
  /** Brings an item into view: its bar on the board, its row in the narrow view. `false` when it is not there. */
  async reveal(id: string): Promise<boolean> {
    await this.updateComplete;
    const item = this.item(id);
    if (!item) return false;
    if (this.view === 'agenda') {
      this.row = item.row;
      this.group = undefined;
      await this.updateComplete;
      this.bar(id)?.scrollIntoView({ block: 'nearest' });
      return true;
    }
    const box = this.scroller, bar = this.bar(id);
    if (!box || !bar) return false;
    const x = item.start * this.unitWidth, from = Math.abs(box.scrollLeft), wide = box.clientWidth - SIDE;
    if (x < from + 20 || (this.endOf(item) * this.unitWidth) > from + wide - 20) this.slide(x - 120, 'instant');
    const top = this.tops().get(item.row)!;
    if (top < box.scrollTop + HEAD || top + this.rowHeight > box.scrollTop + box.clientHeight) box.scrollTop = top - 120;
    return true;
  }
  /** Brings an item into view and moves focus to it. */
  async focusItem(id: string): Promise<boolean> {
    if (!(await this.reveal(id))) return false;
    this.current = id;
    await this.updateComplete;
    this.bar(id)?.focus({ preventScroll: true });
    return true;
  }
  /** Moves focus to an item and grabs it, as Space does. `false` when it cannot be moved. */
  async grab(id: string): Promise<boolean> {
    const item = this.item(id);
    if (!item || this.view === 'agenda' || !this.free(item) || !(await this.focusItem(id))) return false;
    this.take(item);
    return true;
  }
  /** Moves focus to the bar Tab would reach. */
  override focus(options?: FocusOptions): void {
    super.focus(options); // Finishes a pending render — the element may have been added a moment ago.
    if (this.current) this.bar(this.current)?.focus(options);
  }

  private free(item: ScheduleItem): boolean {
    return !this.readonly && !item.state;
  }
  private choose(id: string): void {
    this.current = id;
    this.selected = id;
    this.fire<ScheduleItemSelectDetail>('item-select', { detail: { id } });
  }
  private refuse(id: string): void {
    this.fire<ScheduleItemRefDetail>('item-locked', { detail: { id } });
  }
  private settle(item: ScheduleItem, spot: ScheduleSpot, via: 'pointer' | 'keyboard'): void {
    if (spot.row === item.row && spot.start === item.start && spot.length === item.length) return;
    this.current = item.id;
    this.fire<ScheduleItemMoveDetail>('item-move', { detail: {
      id: item.id, row: spot.row, start: spot.start, length: spot.length, from: { row: item.row, start: item.start, length: item.length },
      kind: spot.kind === 'resize' ? 'resize' : 'move', via,
    } });
  }

  // ── keyboard ──
  private take(item: ScheduleItem): void {
    this.grabbed = item.id;
    this.draft = { ...this.spot(item, 'move', item.row, item.start, item.length), start: item.start, end: this.endOf(item) };
    this.said = messages.text('scheduleGrabbed', { name: item.label });
  }
  private release(): void {
    this.grabbed = null;
    this.draft = null;
  }

  private onKeydown = (e: KeyboardEvent): void => {
    const id = (e.target as Element).closest<HTMLElement>('.bar')?.dataset.item, item = this.item(id ?? null);
    if (!item || e.altKey || e.ctrlKey || e.metaKey) return;
    const sideways = e.key === 'ArrowLeft' || e.key === 'ArrowRight', forward = (e.key === 'ArrowRight') !== this.rtl;
    if (this.grabbed === item.id && this.draft) this.steer(e, item, this.draft, sideways, forward);
    else if (sideways) {
      const line = this.on(item.row), next = line[line.findIndex((i) => i.id === item.id) + (forward ? 1 : -1)];
      e.preventDefault();
      if (next) void this.focusItem(next.id);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const by = e.key === 'ArrowUp' ? -1 : 1;
      for (let r = this.rows.findIndex((x) => x.id === item.row) + by; this.rows[r]; r += by) {
        const line = this.on(this.rows[r].id);
        if (!line.length) continue;
        void this.focusItem(line.reduce((a, b) => (Math.abs(b.start - item.start) < Math.abs(a.start - item.start) ? b : a)).id);
        break;
      }
    } else if (e.key === 'Enter' || (e.key === ' ' && this.readonly)) {
      e.preventDefault();
      this.choose(item.id);
    } else if (e.key === ' ') {
      e.preventDefault();
      if (this.free(item)) this.take(item);
      else this.refuse(item.id);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      if (this.free(item)) this.fire<ScheduleItemRefDetail>('item-remove', { detail: { id: item.id } });
      else this.refuse(item.id);
    }
  };

  /** A key while a bar is grabbed. */
  private steer(e: KeyboardEvent, item: ScheduleItem, at: ScheduleSpot, sideways: boolean, forward: boolean): void {
    let next: ScheduleSpot | undefined;
    if (sideways) {
      const by = e.shiftKey ? this.stride : 1;
      next = this.spot(item, 'move', at.row, forward ? at.start + by : previousOpen(this.opens(at.row), at.start - by, this.earliest), at.length);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const rows = this.rows.filter((r) => r.id === at.row || this.takes(item, r)), row = rows[rows.findIndex((r) => r.id === at.row) + (e.key === 'ArrowUp' ? -1 : 1)];
      if (row) next = this.spot(item, 'move', row.id, at.start, at.length);
      else this.said = messages.text('scheduleNoRow');
    } else if (e.key === '[' || e.key === ']') next = this.spot(item, 'move', at.row, at.start, at.length + (e.key === ']' ? 1 : -1));
    else if (e.key === ' ' || e.key === 'Enter') {
      this.release();
      this.said = messages.text('scheduleDropped', { place: this.words(at).text });
      this.settle(item, { ...at, kind: at.length !== item.length && at.start === item.start && at.row === item.row ? 'resize' : 'move' }, 'keyboard');
    } else if (e.key === 'Escape') {
      this.release();
      this.said = messages.text('scheduleCancelled');
    } else return;
    e.preventDefault();
    e.stopPropagation();
    if (next) {
      this.draft = next;
      this.said = this.words(next).text;
      this.follow(next);
    }
  }
  /** Keeps a bar that is moved with the keyboard in view. */
  private follow(spot: ScheduleSpot): void {
    const box = this.scroller;
    if (!box) return;
    const from = Math.abs(box.scrollLeft), x = spot.start * this.unitWidth, wide = box.clientWidth - SIDE;
    if (x < from + 20 || x > from + wide - 60) this.slide(x - wide / 2, 'instant');
    const top = this.tops().get(spot.row)!;
    if (top < box.scrollTop + HEAD || top + this.rowHeight > box.scrollTop + box.clientHeight) box.scrollTop = top - 120;
  }

  private onFocusin = (e: FocusEvent): void => {
    const id = (e.target as Element).closest<HTMLElement>('.bar')?.dataset.item;
    if (id !== undefined) this.current = id;
  };
  private onFocusout = (e: FocusEvent): void => {
    if (!this.grabbed || (e.target as HTMLElement).dataset?.item !== this.grabbed) return;
    this.release();
    this.said = messages.text('scheduleCancelled');
  };

  // ── pointer ──
  private onPointerdown = (e: PointerEvent, item: ScheduleItem): void => {
    this.dropped = false;
    if (e.button !== 0 || this.readonly || item.state === 'done') return;
    const end = !!(e.target as Element).closest('.end');
    if (item.state === 'running' && !end) return;
    this.release();
    const at = this.where(e.clientX, e.clientY);
    this.start({ item, kind: end ? 'resize' : 'move', x: e.clientX, y: e.clientY, grip: at.unit - (end ? this.endOf(item) : item.start), on: false, at: { x: e.clientX, y: e.clientY } });
  };

  /**
   * Carries something that is not on the board yet: call it from the `pointerdown` of a row in a list. The board follows
   * the pointer, shows where it would stand and fires `item-place` when it is let go on a row that takes it. Does nothing
   * in the narrow view or while `readonly`.
   */
  carry(event: PointerEvent, item: Omit<ScheduleItem, 'row' | 'start'>): void {
    if (event.button !== 0 || this.readonly || this.view === 'agenda' || this.loading) return;
    this.release();
    this.start({ item: { ...item, row: '', start: 0 }, kind: 'place', x: event.clientX, y: event.clientY, grip: 0, on: false, at: { x: event.clientX, y: event.clientY } });
  }

  private start(drag: Drag): void {
    this.drag = drag;
    window.addEventListener('pointermove', this.onPointermove);
    window.addEventListener('pointerup', this.onPointerup);
    window.addEventListener('pointercancel', this.onPointercancel);
    window.addEventListener('keydown', this.onDragKey, true);
  }

  /** The row and the moment under a point of the page. */
  private where(x: number, y: number): { row?: ScheduleRow; unit: number; inside: boolean } {
    const plane = this.plane!.getBoundingClientRect(), box = this.scroller!.getBoundingClientRect(), rtl = this.rtl;
    const across = (rtl ? plane.right - x : x - plane.left) - SIDE, down = y - plane.top, tops = this.tops();
    const row = this.rows.find((r) => down >= tops.get(r.id)! && down < tops.get(r.id)! + this.rowHeight + 1);
    const inside = y > box.top + HEAD && y < box.bottom && (rtl ? x < box.right - SIDE && x > box.left : x > box.left + SIDE && x < box.right);
    return { row, unit: across / this.unitWidth, inside };
  }

  private onPointermove = (e: PointerEvent): void => {
    const drag = this.drag;
    if (!drag) return;
    drag.at = { x: e.clientX, y: e.clientY };
    if (!drag.on) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) <= DRAG) return;
      drag.on = true;
      this.scrolling = requestAnimationFrame(this.creep);
    }
    this.track();
  };
  private track(): void {
    const { item, kind, grip, at } = this.drag!, under = this.where(at.x, at.y);
    this.pointer = at;
    if (kind === 'resize') {
      const end = Math.max(item.start + 1, Math.round(under.unit - grip));
      this.draft = this.spot(item, kind, item.row, item.start, countOpen(this.opens(item.row), item.start, end));
      return;
    }
    const start = Math.round(under.unit - grip), fits = !!under.row && this.takes(item, under.row);
    if (kind === 'move') this.draft = this.spot(item, kind, fits ? under.row!.id : (this.draft?.row ?? item.row), start, item.length);
    else this.draft = under.inside && under.row ? this.spot(item, kind, under.row.id, start, item.length, fits) : null;
  }
  /** Scrolls while something is held near an edge. */
  private creep = (): void => {
    const drag = this.drag, box = this.scroller;
    if (!drag?.on || !box) return;
    const r = box.getBoundingClientRect(), { x, y } = drag.at, head = this.rtl ? r.left : r.left + SIDE, tail = this.rtl ? r.right - SIDE : r.right;
    if (y > r.top && y < r.bottom && x > r.left && x < r.right) {
      // …and only towards the edge it was moved to: a bar grabbed next to an edge stays put until it goes that way.
      const dx = x < head + EDGE && x > head && x < drag.x ? -10 : x > tail - EDGE && x < tail && x > drag.x ? 10 : 0;
      const dy = y > r.bottom - EDGE && y > drag.y ? 6 : y > r.top + HEAD && y < r.top + HEAD + EDGE / 2 && y < drag.y ? -6 : 0;
      const was = [box.scrollLeft, box.scrollTop];
      if (dx || dy) box.scrollBy({ left: dx, top: dy, behavior: 'instant' });
      if (box.scrollLeft !== was[0] || box.scrollTop !== was[1]) this.track();
    }
    this.scrolling = requestAnimationFrame(this.creep);
  };

  private onPointerup = (): void => this.endDrag(true);
  private onPointercancel = (): void => this.endDrag(false);
  private onDragKey = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape' || !this.drag?.on) return;
    e.preventDefault();
    e.stopPropagation();
    this.endDrag(false);
  };
  private endDrag(keep: boolean): void {
    window.removeEventListener('pointermove', this.onPointermove);
    window.removeEventListener('pointerup', this.onPointerup);
    window.removeEventListener('pointercancel', this.onPointercancel);
    window.removeEventListener('keydown', this.onDragKey, true);
    cancelAnimationFrame(this.scrolling);
    const drag = this.drag, spot = this.draft;
    this.drag = undefined;
    this.pointer = null;
    if (!drag?.on) return;
    this.draft = null;
    // The click that follows letting go is not a press.
    this.dropped = true;
    setTimeout(() => { this.dropped = false; });
    if (!keep || !spot) return;
    if (drag.kind !== 'place') this.settle(drag.item, spot, 'pointer');
    else if (spot.accepted) this.fire<ScheduleItemPlaceDetail>('item-place', { detail: { id: spot.id, row: spot.row, start: spot.start } });
  }

  // ── drawing the board ──
  /** Top of every row on the plane. */
  private tops(): Map<string, number> {
    const tops = new Map<string, number>();
    let y = HEAD, last: string | undefined;
    for (const row of this.rows) {
      if (row.group && row.group !== last) y += GROUP;
      last = row.group;
      tops.set(row.id, y);
      y += this.rowHeight + 1;
    }
    return tops;
  }

  private renderHead(day: ScheduleDay, i: number): TemplateResult {
    const w = this.dayLength * this.unitWidth;
    return html`<div class="day" ?data-quiet=${day.quiet} ?data-current=${day.current} .style=${`inset-inline-start:${i * w}px;inline-size:${w}px`}>
      <b>${day.label}</b>${day.note ? html` <span>${day.note}</span>` : nothing}
      ${day.parts?.length ? html`<span class="parts" ?data-many=${day.parts.length > 3}>${day.parts.map((p) => html`<i>${p}</i>`)}</span>` : nothing}</div>`;
  }

  private renderRow(row: ScheduleRow, first: boolean): TemplateResult {
    const w = this.unitWidth, day = this.dayLength * w, load = this.loads.get(row.id) ?? [], drag = this.drag;
    const picking = drag?.on && drag.kind !== 'resize' ? (this.takes(drag.item, row) ? 'yes' : 'no') : undefined;
    return html`
      ${first ? html`<div class="group"><span>${row.group} <i>${this.rows.filter((r) => r.group === row.group).length}</i></span></div>` : nothing}
      <div class="row" data-row=${row.id} data-pick=${ifDefined(picking)}>
        <div class="heading" part="row-heading" ?data-badge=${!!row.badge}><b title=${row.label}>${row.label}${row.badge ? html` <em>${row.badge}</em>` : nothing}</b>${row.note ? html`<span data-tone=${ifDefined(row.tone)}>${row.note}</span>` : nothing}</div>
        <div class="lane">
          ${closedSpans(this.opens(row.id), 0, this.horizon).map(([from, to]) => html`<i class="closed" .style=${`inset-inline-start:${from * w}px;inline-size:${(to - from) * w}px`}></i>`)}
          ${this.days.map((_, d) => html`<i class="rule" .style=${`inset-inline-start:${d * day}px`}></i>${load[d] ? html`<i class="load" ?data-over=${load[d] > 1} .style=${`inset-inline-start:${d * day + 2}px;inline-size:${Math.min(1, load[d]) * (day - 4)}px`}></i>` : nothing}`)}
          ${this.clashes.filter((c) => c.row === row.id).map((c) => html`<i class="clash" .style=${`inset-inline-start:${c.from * w}px;inline-size:${(c.to - c.from) * w}px`}></i>`)}
          ${this.markers.filter((m) => m.row === row.id).map((m) => html`<i class="marker" title=${m.label} data-tone=${ifDefined(m.tone)} .style=${`inset-inline-start:${m.at * w}px`}></i>`)}
        </div>
      </div>`;
  }

  private nameOf(item: ScheduleItem): string {
    return item.name ?? [item.label, item.sub, this.rowOf(item.row)?.label, `${this.time(item.start, 'start')} – ${this.time(this.endOf(item), 'end')}`].filter(Boolean).join(', ');
  }

  private renderBar(item: ScheduleItem, tops: Map<string, number>, chain?: string): TemplateResult | typeof nothing {
    const moved = this.draft?.id === item.id ? this.draft : null, row = moved?.row ?? item.row, start = moved?.start ?? item.start, end = moved?.end ?? this.endOf(item);
    const top = tops.get(row), w = this.unitWidth, wide = (end - start) * w;
    if (top === undefined) return nothing;
    const held = moved && (this.grabbed === item.id || this.drag?.on), bad = moved ? moved.overlaps.length > 0 : item.tone === 'danger';
    const done = item.state === 'running' && this.now !== undefined ? Math.round(Math.min(1, Math.max(0, (this.now - start) / (end - start))) * 100) : 0;
    return html`<button type="button" class="bar" part="bar" data-item=${item.id} tabindex=${this.current === item.id ? 0 : -1}
      aria-label=${this.nameOf(item)} title=${held ? nothing : this.nameOf(item)} aria-pressed=${String(this.selected === item.id)}
      data-state=${ifDefined(item.state)} ?data-bad=${bad} ?data-late=${item.late} ?data-changed=${!!item.changed && wide > 108}
      ?data-kin=${chain !== undefined && item.chain === chain} ?data-held=${!!held} ?data-narrow=${wide <= 82}
      .style=${`inset-block-start:${top + 8}px;inset-inline-start:${SIDE + start * w}px;inline-size:${Math.max(10, wide - 2)}px;--_done:${done}%`}
      @pointerdown=${(e: PointerEvent) => this.onPointerdown(e, item)}
      @click=${(e: MouseEvent) => { if (this.dropped) return; (e.currentTarget as HTMLElement).focus({ preventScroll: true }); this.choose(item.id); }}>
      ${closedSpans(this.opens(row), start, end).map(([a, b]) => html`<i class="pause" .style=${`inset-inline-start:${(a - start) * w - 1.5}px;inline-size:${(b - a) * w}px`}></i>`)}
      ${wide > 82 ? html`<span class="text">${item.label}${item.sub ? html` <small>${item.sub}</small>` : nothing}</span>` : wide > 40 && item.short ? html`<span class="text">${item.short}</span>` : nothing}
      ${item.state === 'done' || this.readonly ? nothing : html`<i class="end"></i>`}
    </button>`;
  }

  private renderLinks(tops: Map<string, number>, width: number, height: number, chain?: string): TemplateResult {
    const half = this.rowHeight / 2, x = (unit: number) => SIDE + unit * this.unitWidth;
    const drawn = this.links.map((link) => {
      const a = this.item(link.from), b = this.item(link.to), bad = link.tone === 'danger';
      if (!a || !b || !tops.has(a.row) || !tops.has(b.row) || (!bad && (chain === undefined || a.chain !== chain))) return nothing;
      const x1 = x(this.endOf(a)), x2 = x(b.start), y1 = tops.get(a.row)! + half, y2 = tops.get(b.row)! + half, turn = y1 + (y2 >= y1 ? 1 : -1) * (half + 1);
      const way = x2 >= x1 + 14 ? `M${x1} ${y1}h7V${y2}H${x2 - 5}` : `M${x1} ${y1}h7V${turn}H${x2 - 12}V${y2}h7`;
      return svg`<path data-tone=${ifDefined(link.tone)} d=${way}></path><path class="tip-end" data-tone=${ifDefined(link.tone)} d=${`M${x2 - 6} ${y2 - 4.5}l6 4.5-6 4.5z`}></path>`;
    });
    return html`<svg class="links" width=${width} height=${height} aria-hidden="true">${drawn}</svg>`;
  }

  private renderBoard(): TemplateResult {
    if (this.loading) {
      return html`<div class="scroll" part="board" aria-busy="true">${Array.from({ length: 7 }, (_, i) => html`<div class="wait"><u-skeleton class="w-name"></u-skeleton>
        <u-skeleton class="w-bar" .style=${`inline-size:${12 + ((i * 29) % 30)}%;margin-inline-start:${(i * 13) % 20}%`}></u-skeleton><u-skeleton class="w-bar" .style=${`inline-size:${10 + ((i * 17) % 22)}%`}></u-skeleton></div>`)}</div>`;
    }
    const tops = this.tops(), lane = this.horizon * this.unitWidth, width = SIDE + lane, chain = this.item(this.selected)?.chain;
    const height = this.rows.length ? tops.get(this.rows.at(-1)!.id)! + this.rowHeight + 1 : HEAD;
    const order = new Map(this.rows.map((r, i) => [r.id, i]));
    const items = [...this.items].sort((a, b) => (order.get(a.row) ?? 0) - (order.get(b.row) ?? 0) || a.start - b.start);
    const x = (unit: number) => SIDE + unit * this.unitWidth;
    return html`<div class="scroll" part="board">
      <div class="plane" role="group" aria-label=${ifDefined(this.label)} ?data-picked=${chain !== undefined} ?data-tall=${this.rowHeight > LOW_ROW}
        .style=${`inline-size:${width}px;block-size:${height}px;--_row:${this.rowHeight}px;--_names:${SIDE}px`}
        @keydown=${this.onKeydown} @focusin=${this.onFocusin} @focusout=${this.onFocusout}>
        <div class="head"><div class="corner">${this.corner}</div><div class="days" .style=${`inline-size:${lane}px`}>${this.days.map((d, i) => this.renderHead(d, i))}</div></div>
        ${this.rows.map((r, i) => this.renderRow(r, !!r.group && r.group !== this.rows[i - 1]?.group))}
        ${repeat(items, (i) => i.id, (i) => this.renderBar(i, tops, chain))}
        ${this.now === undefined ? nothing : html`<i class="past" .style=${`inline-size:${this.now * this.unitWidth}px`}></i>
          <div class="now" part="now" .style=${`inset-inline-start:${x(this.now) - 1}px`}>${this.nowLabel ? html`<b>${this.nowLabel}</b>` : nothing}</div>`}
        ${this.line ? html`<div class="line" data-tone=${ifDefined(this.line.tone)} .style=${`inset-inline-start:${x(this.line.at)}px`}><b>${this.line.label}</b></div>` : nothing}
        ${this.renderLinks(tops, width, height, chain)}
      </div>
      ${this.items.length ? nothing : html`<div class="empty"><slot name="empty"></slot></div>`}
    </div>`;
  }

  // ── drawing one row at a time ──
  private get today(): number {
    return Math.max(0, this.days.findIndex((d) => d.current));
  }
  private pickRow(row: string, day?: number): void {
    const changed = row !== this.row;
    this.row = row;
    if (changed) this.fire<ScheduleRowSelectDetail>('row-select', { detail: { row } });
    if (day === undefined) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    void this.updateComplete.then(() => this.renderRoot.querySelector(`[data-day="${day}"]`)?.scrollIntoView({ block: 'start', behavior: calm ? 'instant' : 'smooth' }));
  }

  private renderTable(rows: ScheduleRow[], days: number[]): TemplateResult {
    return html`<div class="table" part="table" role="group" aria-label=${ifDefined(this.label)} .style=${`--_days:${days.length}`}>
      <span></span>${days.map((d) => html`<span class="col" ?data-current=${this.days[d].current}>${this.days[d].short ?? this.days[d].label}</span>`)}
      ${rows.map((row) => html`<button type="button" class="name" title=${row.label} aria-pressed=${String(row.id === this.row)} @click=${() => this.pickRow(row.id)}>${row.label}</button>${days.map((d) => {
        const load = this.loads.get(row.id)?.[d] ?? 0, from = d * this.dayLength, to = from + this.dayLength, closed = !!this.days[d].quiet;
        const bad = this.items.some((i) => i.row === row.id && (i.tone === 'danger' || i.late) && i.start < to && this.endOf(i) > from);
        const words = [`${row.label} ${this.days[d].label}`, closed ? messages.text('scheduleClosed') : messages.text('scheduleFull', { percent: Math.round(load * 100) }), bad ? messages.text('scheduleProblem') : ''];
        return html`<button type="button" class="cell" ?data-closed=${closed} ?data-bad=${bad} aria-label=${words.filter(Boolean).join(', ')} .style=${`--_load:${Math.round(Math.min(1, load) * 62)}%`} @click=${() => this.pickRow(row.id, d)}></button>`;
      })}`)}</div>`;
  }

  private renderAgenda(): TemplateResult {
    if (this.loading) return html`<div class="table" part="table" aria-busy="true"><u-skeleton class="w-table"></u-skeleton></div><div class="agenda" part="agenda">${[0, 1, 2, 3, 4].map(() => html`<u-skeleton class="w-line"></u-skeleton>`)}</div>`;
    const today = this.today, days = this.days.map((_, d) => d).slice(today, today + 7), groups = [...new Set(this.rows.map((r) => r.group).filter((g) => g !== undefined))];
    const chosen = this.rowOf(this.row ?? ''), group = this.group ?? chosen?.group, rows = groups.length > 1 ? this.rows.filter((r) => r.group === group) : this.rows;
    const mine = chosen ? this.on(chosen.id).filter((i) => this.endOf(i) > today * this.dayLength) : [], load = this.loads.get(chosen?.id ?? '') ?? [];
    let last = -1;
    return html`<div class="panel">
        ${groups.length > 1 ? html`<u-select class="groups" .label=${messages.text('scheduleGroup')} .value=${group} @change=${(e: Event) => this.pickGroup((e.target as unknown as { value: string }).value)}>${groups.map((g) => html`<u-option value=${g}>${g}</u-option>`)}</u-select>` : nothing}
        ${this.renderTable(rows, days)}</div>
      <div class="agenda" part="agenda">
        ${this.items.length ? nothing : html`<slot name="empty"></slot>`}
        ${chosen ? html`<div class="title"><h2>${chosen.label}</h2>${chosen.note ? html`<span data-tone=${ifDefined(chosen.tone)}>${chosen.note}</span>` : nothing}</div>` : nothing}
        ${mine.map((item) => {
          const d = Math.max(0, Math.floor(item.start / this.dayLength)), day = this.days[d], a = item.agenda, tone = a?.tone ?? item.tone, fresh = d !== last;
          last = d;
          return html`${fresh && day ? html`<div class="date" data-day=${d} ?data-current=${day.current}>${day.name ?? day.label} · ${messages.text('scheduleFull', { percent: Math.round((load[d] ?? 0) * 100) })}</div>` : nothing}
            <button type="button" class="entry" data-item=${item.id} aria-pressed=${String(this.selected === item.id)} data-state=${ifDefined(item.state)} data-tone=${ifDefined(tone)} @click=${() => this.choose(item.id)}>
              <span class="time">${a?.time ?? this.time(item.start, 'start')}${a?.note ? html`<small>${a.note}</small>` : nothing}</span>
              <span class="what"><b>${item.label}</b> ${item.sub ?? ''}${a?.detail ? html`<small>${a.detail}</small>` : nothing}</span>${a?.aside ? html`<small class="aside">${a.aside}</small>` : nothing}</button>`;
        })}
        ${mine.length ? nothing : html`<p class="none">${messages.text('scheduleNothing')}</p>`}
      </div>`;
  }
  private pickGroup(group: string): void {
    this.group = group;
    const row = this.rows.find((r) => r.group === group);
    if (row) this.pickRow(row.id);
  }

  render() {
    const drag = this.drag, tip = this.pointer && this.draft ? this.words(this.draft) : undefined;
    const right = this.pointer && this.pointer.x > window.innerWidth - 340;
    return html`${this.view === 'agenda' ? this.renderAgenda() : this.renderBoard()}
      ${drag?.on && drag.kind === 'place' && this.pointer ? html`<span class="carried" aria-hidden="true" .style=${`left:${this.pointer.x - 12}px;top:${this.pointer.y - 19}px;min-inline-size:${Math.max(90, drag.item.length * this.unitWidth)}px`}>${drag.item.label}${drag.item.sub ? html` <small>${drag.item.sub}</small>` : nothing}</span>` : nothing}
      ${tip && this.pointer ? html`<span class="tip" aria-hidden="true" data-tone=${ifDefined(tip.tone)} ?data-before=${!!right} .style=${`left:${this.pointer.x}px;top:${this.pointer.y - 38}px`}>${tip.text}</span>` : nothing}
      <p class="said" aria-live="assertive">${this.said}</p>`;
  }
}

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- see above
export interface UScheduleBoard {
  addEventListener<K extends keyof ScheduleBoardEventMap>(type: K, listener: (this: UScheduleBoard, ev: ScheduleBoardEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
  addEventListener<K extends keyof HTMLElementEventMap>(type: K, listener: (this: UScheduleBoard, ev: HTMLElementEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
  addEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions): void;
  removeEventListener<K extends keyof ScheduleBoardEventMap>(type: K, listener: (this: UScheduleBoard, ev: ScheduleBoardEventMap[K]) => unknown, options?: boolean | EventListenerOptions): void;
  removeEventListener<K extends keyof HTMLElementEventMap>(type: K, listener: (this: UScheduleBoard, ev: HTMLElementEventMap[K]) => unknown, options?: boolean | EventListenerOptions): void;
  removeEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions): void;
}

declare global {
  interface HTMLElementTagNameMap {
    'u-schedule-board': UScheduleBoard;
  }
}
