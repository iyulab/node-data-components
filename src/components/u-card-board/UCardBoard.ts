import { html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { repeat } from 'lit/directives/repeat.js';

import '@iyulab/components/skeleton';
import { UElement } from '@iyulab/components/base';
import { messages } from '../../utilities/messages';
import type {
  BoardCard, BoardCardMoveDetail, BoardCardRefDetail, BoardColumn, BoardColumnChangeDetail, BoardQuestion, BoardQuestionAnswerDetail,
  BoardTip, BoardView, BoardViewChangeDetail,
} from './types.js';
import { styles } from './styles.js';

/** The events `<u-card-board>` fires, by name. */
export interface CardBoardEventMap {
  'card-select': CustomEvent<BoardCardRefDetail>;
  'card-move': CustomEvent<BoardCardMoveDetail>;
  'card-action': CustomEvent<BoardCardRefDetail>;
  'card-locked': CustomEvent<BoardCardRefDetail>;
  'question-answer': CustomEvent<BoardQuestionAnswerDetail>;
  'column-change': CustomEvent<BoardColumnChangeDetail>;
  'view-change': CustomEvent<BoardViewChangeDetail>;
}

/** Past this many pixels a press is a drag. */
const DRAG = 5;
/** Narrower than this, one column at a time. */
const NARROW = 600;
/** This close to an edge, a drag scrolls the board. */
const EDGE = 48;
/** Placeholders in a column that has no limit. */
const WAITING = 5;

type Drag = { card: BoardCard; x: number; y: number; box: DOMRect; on: boolean; at: { x: number; y: number } };

/**
 * Cards in columns: orders through a workshop, tickets through a team, applicants through interviews. A card is dragged
 * to another column, or grabbed with the keyboard and carried there.
 *
 * A column with a `limit` draws it: the room that is left as empty places, and the cards that are over it under a line.
 * So whether there is somewhere to put a card is seen where it is put.
 *
 * The board holds no work. A move is announced (`card-move`) and the app gives `cards` again — or first asks something in
 * the column the card was let go on (`question`), and gives them once it is answered. Nothing is refused for being full:
 * what a full column means is the app's to say.
 *
 * The board is one Tab stop; the next Tab reaches the `action` of the card. Arrow keys go from card to card, Enter
 * selects, Space grabs: then the arrow keys pick a column, Space drops the card and Escape gives up. Focus stays with a
 * card that the app puts in another column.
 *
 * Narrower than 600px it shows one column at a time, with a bar to go to the others. Fingers scroll the board, they do
 * not drag cards: give cards an `action`, and a way to pick a column where the card is opened.
 *
 * @fires card-select - A card was pressed, or Enter on it. `selected` already holds it.
 * @fires card-move - A card was let go on another column.
 * @fires card-action - The action of a card was pressed.
 * @fires card-locked - A move was asked of a card that cannot be moved: it is `fixed`, or the board is `readonly`.
 * @fires question-answer - The question was answered, or given up (`choice` is `null`).
 * @fires column-change - Another column came into view in the narrow view. `column` already holds it.
 * @fires view-change - The board became narrow or wide.
 *
 * @csspart columns - The row of columns
 * @csspart column - A column
 * @csspart heading - The name of a column, its count and its note
 * @csspart card - A card
 * @csspart action - The action of a card
 * @csspart place - Room for a card
 * @csspart question - The question of a column
 * @csspart bar - The bar of the narrow view
 *
 * @cssprop --card-board-card-height - Height of a place, and the least of a card (default `88px`)
 * @cssprop --card-board-column-min-width - Narrowest a column gets before the board scrolls sideways (default `176px`)
 */
@customElement('u-card-board')
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- typed event listeners (the DOM's own `HTMLMediaElementEventMap` pattern): the interface below adds overloads, no members
export class UCardBoard extends UElement {
  static styles = [super.styles, styles];

  /** Accessible name of the board. */
  @property({ type: String }) label?: string;
  /**
   * Heading level of the column names in the document outline (`2`–`5`); the groups in a column are one deeper. `2` is for
   * a board right under the page's `h1`. The names look the same at every level.
   */
  @property({ type: Number }) level = 2;
  /** The steps, in order. */
  @property({ attribute: false }) columns: BoardColumn[] = [];
  /** The work. Cards stand in a column in the order they are given. */
  @property({ attribute: false }) cards: BoardCard[] = [];
  /** Whether a column takes a card at all. Default: every column takes every card. */
  @property({ attribute: false }) accepts?: (card: BoardCard, column: BoardColumn) => boolean;
  /** The words where a card would stand. Default: «Put it here», or that the column is full. */
  @property({ attribute: false }) tip?: (card: BoardCard, column: BoardColumn) => BoardTip | undefined;
  /** What a column asks. It takes focus. */
  @property({ attribute: false }) question: BoardQuestion | null = null;
  /** The selected card. */
  @property({ type: String }) selected: string | null = null;
  /** The column in view in the narrow view. */
  @property({ type: String }) column?: string;
  /** Cards are selected, not moved. */
  @property({ type: Boolean, reflect: true }) readonly = false;
  /** Placeholders in place of the cards. */
  @property({ type: Boolean, reflect: true }) loading = false;
  /**
   * Constructable stylesheets adopted into the shadow root, in addition to the board's own styles — for the markup in
   * `content` and its siblings. Same name and meaning as `u-rich-table`'s `stylesheets`.
   */
  @property({ attribute: false }) stylesheets: CSSStyleSheet[] = [];

  @state() private view: BoardView = 'columns';
  /** The column a card on the move is over. */
  @state() private aim: string | null = null;
  @state() private grabbed: string | null = null;
  /** The card that follows the pointer. */
  @state() private carried: BoardCard | null = null;
  @state() private reached: string | null = null;
  @state() private said = '';

  @query('.columns') private track?: HTMLElement;
  @query('.ghost') private ghost?: HTMLElement;

  private resize?: ResizeObserver;
  private frame = 0;
  private scrolling = 0;
  private drag?: Drag;
  private dropped = false;
  /** The column the board is scrolling itself to. */
  private heading: string | null = null;
  private placed = false;
  private held: string | null = null;
  private ownSheets: CSSStyleSheet[] = [];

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
    this.release();
  }

  /** What is shown now: the columns side by side, or one at a time. */
  get drawnView(): BoardView {
    return this.view;
  }
  /** The card Tab reaches: the one the reader was on last. For a key of the app's own on the board. */
  get current(): string | null {
    return this.reached;
  }

  private measure(): void {
    const width = this.clientWidth;
    if (!width) return;
    const view: BoardView = width < NARROW ? 'single' : 'columns';
    if (view === this.view) return;
    this.endDrag(false);
    this.view = view;
    this.placed = false;
    this.fire<BoardViewChangeDetail>('view-change', { detail: { view } });
  }

  // ── the work ──
  private card(id: string | null): BoardCard | undefined {
    return id === null ? undefined : this.cards.find((c) => c.id === id);
  }
  private columnOf(id: string | null | undefined): BoardColumn | undefined {
    return this.columns.find((c) => c.id === id);
  }
  private inside(column: string, cards = this.cards): BoardCard[] {
    return cards.filter((c) => c.column === column);
  }
  private takes(card: BoardCard, column: BoardColumn): boolean {
    return column.id === card.column || (this.accepts?.(card, column) ?? true);
  }
  private free(card: BoardCard): boolean {
    return !this.readonly && !card.fixed;
  }
  private words(card: BoardCard, column: BoardColumn): BoardTip {
    if (column.id === card.column) return { text: messages.text('cardHome') };
    const own = this.tip?.(card, column);
    if (own) return own;
    const full = column.limit !== undefined && this.inside(column.id).length >= column.limit;
    return full ? { text: messages.text('cardFull'), tone: 'warning' } : { text: messages.text('cardHere') };
  }

  protected firstUpdated(): void {
    this.ownSheets = [...((this.renderRoot as ShadowRoot).adoptedStyleSheets ?? [])];
    this.measure();
  }

  protected willUpdate(changed: PropertyValues<this>): void {
    this.held = this.focusedIn();
    if (this.grabbed && !this.card(this.grabbed)) this.release();
    if (this.drag && !this.card(this.drag.card.id)) this.endDrag(false);
    if (!this.columnOf(this.column)) this.column = this.columns[0]?.id;
    if (changed.has('question') && this.question?.card && this.card(this.question.card)) this.reached = this.question.card;
    if (!this.card(this.reached)) {
      // The card is gone: the one that took its place, not the start of the board.
      const before = changed.get('cards') as BoardCard[] | undefined, was = before?.find((c) => c.id === this.reached), now = was ? this.inside(was.column) : [];
      const near = was ? now[Math.min(this.inside(was.column, before).indexOf(was), now.length - 1)] : undefined;
      this.reached = (near ?? this.cards.find((c) => c.highlighted) ?? this.cards[0])?.id ?? null;
    }
  }

  protected updated(changed: PropertyValues<this>): void {
    const root = this.renderRoot as ShadowRoot;
    if (changed.has('stylesheets') && root.adoptedStyleSheets) root.adoptedStyleSheets = [...this.ownSheets, ...this.stylesheets];
    if (this.ghost) {
      if (!this.ghost.matches(':popover-open')) this.ghost.showPopover?.();
      this.float();
    }
    if (this.view === 'single' && !this.placed && this.column && this.track?.clientWidth && this.track.hasAttribute('data-single')) { this.placed = true; this.bring(this.column, 'instant'); }
    else if (changed.has('column') && this.view === 'single' && this.column !== this.inView()) this.bring(this.column!);
    if (changed.has('question') && this.question) {
      this.bring(this.question.column);
      root.querySelector<HTMLElement>('.question button')?.focus();
    } else if (this.held !== null && this.focusedIn() === null) {
      // Focus was on something that is no longer there: a card that changed columns, a question that was answered.
      this.at(this.reached)?.focus();
    }
    if (this.aim !== null) this.show(root.querySelector<HTMLElement>('.place[data-aim]'));
  }

  // ── reaching things ──
  private get rtl(): boolean {
    return getComputedStyle(this).direction === 'rtl';
  }
  private at(id: string | null): HTMLElement | null {
    return [...this.renderRoot.querySelectorAll<HTMLElement>('.hit')].find((el) => el.dataset.card === id) ?? null;
  }
  /** Where focus is: a card, `''` for the question, `null` for neither. */
  private focusedIn(): string | null {
    const el = (this.renderRoot as ShadowRoot | undefined)?.activeElement;
    return el?.closest('.question') ? '' : el?.closest<HTMLElement>('.card')?.dataset.id ?? null;
  }
  private box(column: string): HTMLElement | null {
    return [...this.renderRoot.querySelectorAll<HTMLElement>('.column')].find((el) => el.dataset.column === column) ?? null;
  }
  /** Scrolls a list by as much as it takes to see something in it. */
  private show(el: HTMLElement | null): void {
    const list = el?.closest<HTMLElement>('.stack');
    if (!el || !list) return;
    const a = el.getBoundingClientRect(), b = list.getBoundingClientRect();
    if (a.top < b.top) list.scrollTop += a.top - b.top - 8;
    else if (a.bottom > b.bottom) list.scrollTop += a.bottom - b.bottom + 8;
  }
  private bring(column: string, behavior: ScrollBehavior = 'smooth'): void {
    const track = this.track, box = this.box(column);
    if (!track || !box) return;
    const a = box.getBoundingClientRect(), b = track.getBoundingClientRect(), start = this.rtl ? a.right - b.right : a.left - b.left, end = this.rtl ? a.left - b.left : a.right - b.right;
    const by = this.view === 'single' ? start : (this.rtl ? start > 0 : start < 0) ? start : (this.rtl ? end < 0 : end > 0) ? end : 0;
    if (Math.abs(by) < 1) return;
    if (this.view === 'single') this.heading = column;
    track.scrollBy({ left: by, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : behavior });
  }
  private inView(): string | undefined {
    const track = this.track, first = track?.querySelector<HTMLElement>('.column');
    if (!track || !first?.offsetWidth) return this.column;
    return this.columns[Math.min(this.columns.length - 1, Math.round(Math.abs(track.scrollLeft) / first.offsetWidth))]?.id;
  }
  private onScroll = (): void => {
    if (this.view !== 'single') return;
    const now = this.inView();
    if (this.heading !== null) { if (now === this.heading) this.heading = null; this.keepTab(this.heading ?? now); return; }
    this.turn(now);
  };
  /** The reader took over: what is in view counts again. */
  private onTakeover = (): void => { this.heading = null; };
  private turn(column?: string): void {
    if (column === undefined || column === this.column) return;
    this.column = column;
    this.keepTab(column);
    this.fire<BoardColumnChangeDetail>('column-change', { detail: { column } });
  }
  private keepTab(column?: string): void {
    const tab = [...this.renderRoot.querySelectorAll<HTMLElement>('.tab')].find((t) => t.dataset.tab === column), bar = tab?.parentElement;
    if (!tab || !bar) return;
    const a = tab.getBoundingClientRect(), b = bar.getBoundingClientRect();
    if (a.left < b.left + 14) bar.scrollLeft += a.left - b.left - 14;
    else if (a.right > b.right - 14) bar.scrollLeft += a.right - b.right + 14;
  }

  /** Brings a card into view and moves focus to it. `false` when it is not on the board. */
  async focusCard(id: string): Promise<boolean> {
    await this.updateComplete;
    const card = this.card(id);
    if (!card || !this.at(id)) return false;
    this.reached = id;
    await this.updateComplete;
    this.bring(card.column, 'instant');
    this.at(id)?.focus();
    return true;
  }
  /** Moves focus to a card and grabs it, as Space does. `false` when it cannot be moved. */
  async grab(id: string): Promise<boolean> {
    const card = this.card(id);
    if (!card || this.loading || !this.free(card) || !(await this.focusCard(id))) return false;
    this.take(card);
    return true;
  }
  /** Moves focus to the card Tab would reach. */
  override focus(options?: FocusOptions): void {
    super.focus(options); // Finishes a pending render — the element may have been added a moment ago.
    this.at(this.reached)?.focus(options);
  }

  private choose(id: string): void {
    this.reached = id;
    this.selected = id;
    this.fire<BoardCardRefDetail>('card-select', { detail: { id } });
  }
  private refuse(id: string): void {
    this.fire<BoardCardRefDetail>('card-locked', { detail: { id } });
  }
  private settle(card: BoardCard, column: string, via: 'pointer' | 'keyboard'): void {
    if (column === card.column) return;
    this.reached = card.id;
    this.fire<BoardCardMoveDetail>('card-move', { detail: { id: card.id, column, from: card.column, via } });
  }

  // ── keyboard ──
  private take(card: BoardCard): void {
    this.grabbed = card.id;
    this.aim = card.column;
    this.said = messages.text('cardGrabbed', { name: card.label });
  }
  private release(): void {
    this.grabbed = null;
    this.aim = null;
  }

  private onKeydown = (e: KeyboardEvent): void => {
    const id = (e.target as Element).closest<HTMLElement>('.hit')?.dataset.card, card = this.card(id ?? null);
    if (!card || e.altKey || e.ctrlKey || e.metaKey) return;
    const sideways = e.key === 'ArrowLeft' || e.key === 'ArrowRight', by = (e.key === 'ArrowRight') !== this.rtl ? 1 : -1;
    if (this.grabbed === card.id) { this.steer(e, card, sideways ? by : 0); return; }
    const line = this.inside(card.column), i = line.indexOf(card);
    let to: BoardCard | undefined;
    if (e.key === 'ArrowUp') to = line[i - 1];
    else if (e.key === 'ArrowDown') to = line[i + 1];
    else if (e.key === 'Home') to = line[0];
    else if (e.key === 'End') to = line.at(-1);
    else if (sideways) {
      for (let c = this.columns.findIndex((x) => x.id === card.column) + by; this.columns[c] && !to; c += by) {
        const other = this.inside(this.columns[c].id);
        to = other[Math.min(i, other.length - 1)];
      }
    } else if (e.key === 'Enter' || (e.key === ' ' && this.readonly)) this.choose(card.id);
    else if (e.key === ' ') { if (this.free(card)) this.take(card); else this.refuse(card.id); }
    else return;
    e.preventDefault();
    if (to && to !== card) void this.focusCard(to.id);
  };

  /** A key while a card is grabbed. */
  private steer(e: KeyboardEvent, card: BoardCard, by: number): void {
    if (by) {
      let i = this.columns.findIndex((c) => c.id === this.aim) + by;
      while (this.columns[i] && !this.takes(card, this.columns[i])) i += by;
      const column = this.columns[i];
      if (column) {
        this.aim = column.id;
        this.bring(column.id);
      }
      const here = this.columnOf(this.aim)!;
      this.said = messages.text('cardOver', { column: here.label, place: this.words(card, here).text });
    } else if (e.key === ' ' || e.key === 'Enter') {
      const column = this.columnOf(this.aim)!;
      this.release();
      this.said = messages.text('cardDropped', { column: column.label });
      this.settle(card, column.id, 'keyboard');
    } else if (e.key === 'Escape') {
      this.release();
      this.bring(card.column);
      this.said = messages.text('cardCancelled');
    } else if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
  }

  private onFocusin = (e: FocusEvent): void => {
    const id = (e.target as Element).closest<HTMLElement>('.card')?.dataset.id;
    if (id !== undefined) this.reached = id;
  };
  private onFocusout = (e: FocusEvent): void => {
    if (!this.grabbed || (e.target as HTMLElement).dataset?.card !== this.grabbed) return;
    this.release();
    this.said = messages.text('cardCancelled');
  };

  // ── pointer ──
  private onPointerdown = (e: PointerEvent, card: BoardCard): void => {
    this.dropped = false;
    if (e.button !== 0 || e.pointerType === 'touch' || this.view === 'single' || !this.free(card)) return;
    this.release();
    const box = (e.currentTarget as HTMLElement).closest('.card')!.getBoundingClientRect();
    this.drag = { card, x: e.clientX, y: e.clientY, box, on: false, at: { x: e.clientX, y: e.clientY } };
    window.addEventListener('pointermove', this.onPointermove);
    window.addEventListener('pointerup', this.onPointerup);
    window.addEventListener('pointercancel', this.onPointercancel);
    window.addEventListener('keydown', this.onDragKey, true);
  };

  private onPointermove = (e: PointerEvent): void => {
    const drag = this.drag;
    if (!drag) return;
    drag.at = { x: e.clientX, y: e.clientY };
    if (!drag.on) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < DRAG) return;
      drag.on = true;
      this.carried = drag.card;
      this.scrolling = requestAnimationFrame(this.creep);
    }
    this.follow();
  };
  private follow(): void {
    const { card, at } = this.drag!, box = this.track!.getBoundingClientRect();
    this.float();
    const over = at.y < box.top || at.y > box.bottom || at.x < box.left || at.x > box.right ? undefined
      : this.columns.find((c) => { const r = this.box(c.id)!.getBoundingClientRect(); return at.x >= r.left && at.x < r.right; });
    this.aim = over && this.takes(card, over) ? over.id : card.column;
  }
  private float(): void {
    const drag = this.drag;
    if (drag && this.ghost) this.ghost.style.translate = `${drag.at.x - drag.x}px ${drag.at.y - drag.y}px`;
  }
  /** Scrolls while a card is held near an edge, towards the edge it was moved to. */
  private creep = (): void => {
    const drag = this.drag, track = this.track;
    if (!drag?.on || !track) return;
    const r = track.getBoundingClientRect(), { x } = drag.at, by = x < r.left + EDGE && x < drag.x ? -10 : x > r.right - EDGE && x > drag.x ? 10 : 0, was = track.scrollLeft;
    if (by) track.scrollBy({ left: by, behavior: 'instant' });
    if (track.scrollLeft !== was) this.follow();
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
    const drag = this.drag, column = this.aim;
    this.drag = undefined;
    if (!drag?.on) return;
    this.carried = null;
    this.aim = null;
    // The click that follows letting go is not a press.
    this.dropped = true;
    setTimeout(() => { this.dropped = false; });
    if (keep && column !== null) this.settle(drag.card, column, 'pointer');
  }

  // ── the question ──
  private answer(choice: string | null): void {
    this.fire<BoardQuestionAnswerDetail>('question-answer', { detail: { choice } });
  }
  private onQuestionKey = (e: KeyboardEvent): void => {
    const q = this.question;
    if (!q || e.altKey || e.ctrlKey || e.metaKey) return;
    const n = Number(e.key);
    if (e.key === 'Escape') this.answer(null);
    else if (Number.isInteger(n) && n >= 1 && n <= q.choices.length + 1) this.answer(q.choices[n - 1]?.id ?? null);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  private renderQuestion(q: BoardQuestion): TemplateResult {
    return html`<div class="question" part="question" role="alertdialog" aria-labelledby="ask-title" aria-describedby=${q.text ? 'ask-text' : nothing} @keydown=${this.onQuestionKey}>
      <b id="ask-title">${q.title}</b>${q.text ? html`<p id="ask-text">${q.text}</p>` : nothing}
      ${[...q.choices, { id: null, label: q.cancelLabel ?? messages.text('cardKeep') }].map((c, i) => html`<button type="button" class="choice" @click=${() => this.answer(c.id)}><kbd aria-hidden="true">${i + 1}</kbd><span>${c.label}</span></button>`)}
    </div>`;
  }

  // ── drawing ──
  private renderCard(card: BoardCard): TemplateResult {
    const lifted = this.grabbed === card.id || this.carried?.id === card.id;
    return html`<li class="card" part="card" data-id=${card.id} data-tone=${ifDefined(card.tone)} ?data-faded=${card.faded} ?data-highlighted=${card.highlighted}
      ?data-grabbed=${this.grabbed === card.id} ?data-lifted=${lifted} ?data-selected=${this.selected === card.id} ?data-still=${!this.free(card)}>
      <button type="button" class="hit" data-card=${card.id} tabindex=${this.reached === card.id ? 0 : -1} aria-label=${card.label} aria-pressed=${String(this.selected === card.id)}
        @pointerdown=${(e: PointerEvent) => this.onPointerdown(e, card)}
        @click=${(e: MouseEvent) => { if (this.dropped) return; (e.currentTarget as HTMLElement).focus({ preventScroll: true }); this.choose(card.id); }}></button>
      ${this.renderFace(card, false)}
    </li>`;
  }
  private renderFace(card: BoardCard, copy: boolean): TemplateResult {
    const { action } = card;
    return html`<div class="content" aria-hidden="true">${card.content ?? card.label}</div>
      ${card.footer !== undefined || action ? html`<div class="foot"><div class="footer" aria-hidden="true">${card.footer ?? nothing}</div>
        ${!action ? nothing : copy ? html`<span class="action">${action.content}</span>` : html`<button type="button" class="action" part="action" aria-label=${action.label} title=${action.label}
          tabindex=${this.reached === card.id ? 0 : -1} ?disabled=${this.readonly} @click=${() => { this.reached = card.id; this.fire<BoardCardRefDetail>('card-action', { detail: { id: card.id } }); }}>${action.content}</button>`}</div>` : nothing}`;
  }

  private count(column: BoardColumn, used: number): BoardColumn['count'] {
    return column.count ?? (column.limit === undefined ? String(used) : html`${used}<small> / ${column.limit}</small>`);
  }

  private renderColumn(column: BoardColumn, index: number): TemplateResult {
    const cards = this.inside(column.id), { limit } = column, moving = this.carried ?? this.card(this.grabbed);
    const aim = moving && this.aim === column.id && moving.column !== column.id ? this.words(moving, column) : undefined;
    const room = limit === undefined ? 0 : Math.max(0, limit - cards.length);
    const place = (tip?: BoardTip) => html`<div class="place" part="place" ?data-aim=${!!tip} data-tone=${ifDefined(tip?.tone)} aria-hidden="true">${tip?.text ?? messages.text('cardFree')}</div>`;
    // Lists: one per group, and one for the cards over the limit.
    const lists: { key: string; over: boolean; group?: string; cards: BoardCard[] }[] = [];
    cards.forEach((card, i) => {
      const over = limit !== undefined && i >= limit, last = lists.at(-1);
      if (last && last.over === over && last.group === card.group) last.cards.push(card);
      else lists.push({ key: `${over}|${card.group ?? ''}|${lists.length}`, over, group: card.group, cards: [card] });
    });
    return html`<div class="column" part="column" role="group" aria-labelledby=${`column-${index}`} data-column=${column.id} ?data-compact=${column.compact} data-aim=${ifDefined(aim ? aim.tone ?? 'neutral' : undefined)}>
      <div class="heading" part="heading"><h3 id=${`column-${index}`} aria-level=${this.level}><span>${column.label}</span>${this.loading ? nothing : html` <span class="count">${this.count(column, cards.length)}</span>`}</h3>
        <div class="note">${this.loading ? html`<u-skeleton class="w-note"></u-skeleton>` : column.note ?? nothing}</div></div>
      ${column.lead !== undefined && !this.loading ? html`<div class="lead">${column.lead}</div>` : nothing}
      ${this.question?.column === column.id && !this.loading ? this.renderQuestion(this.question) : nothing}
      <div class="stack" aria-busy=${this.loading ? 'true' : nothing}>
        ${this.loading ? Array.from({ length: limit ?? WAITING }, () => html`<u-skeleton class="w-card"></u-skeleton>`) : html`
        ${aim && limit === undefined ? place(aim) : nothing}
        ${repeat(lists, (l) => l.key, (l, i) => html`
          ${l.over && !lists[i - 1]?.over ? html`<p class="limit"><span>${messages.text('cardLimit', { count: limit! })}</span></p>` : nothing}
          ${l.group !== undefined ? html`<h4 class="group" aria-level=${this.level + 1}>${l.group}</h4>` : nothing}
          <ul>${repeat(l.cards, (c) => c.id, (c) => this.renderCard(c))}</ul>`)}
        ${Array.from({ length: room }, (_, i) => place(i === 0 ? aim : undefined))}
        ${aim && limit !== undefined && !room ? place(aim) : nothing}
        ${column.tail !== undefined ? html`<div class="tail">${column.tail}</div>` : nothing}`}
      </div>
    </div>`;
  }

  private renderBar(): TemplateResult {
    return html`<div class="bar" part="bar" role="group" aria-label=${messages.text('cardColumns')}>${this.columns.map((c) => {
      const used = this.inside(c.id).length;
      return html`<button type="button" class="tab" data-tab=${c.id} aria-pressed=${String(c.id === this.column)} ?data-full=${c.limit !== undefined && used >= c.limit}
        @click=${() => { this.turn(c.id); this.bring(c.id); }}>${c.label}${this.loading ? nothing : html` <b>${this.count(c, used)}</b>`}</button>`;
    })}</div>`;
  }

  render() {
    const box = this.drag?.box;
    return html`${this.view === 'single' ? this.renderBar() : nothing}
      <div class="columns" part="columns" role="group" aria-label=${ifDefined(this.label)} ?data-single=${this.view === 'single'}
        @keydown=${this.onKeydown} @focusin=${this.onFocusin} @focusout=${this.onFocusout} @scroll=${this.onScroll} @pointerdown=${this.onTakeover} @wheel=${{ handleEvent: this.onTakeover, passive: true }}>
        ${this.columns.map((c, i) => this.renderColumn(c, i))}
      </div>
      ${this.carried && box ? html`<div class="ghost card" popover="manual" aria-hidden="true" data-tone=${ifDefined(this.carried.tone)}
        .style=${`left:${box.left}px;top:${box.top}px;inline-size:${box.width}px;block-size:${box.height}px`}>${this.renderFace(this.carried, true)}</div>` : nothing}
      <p class="said" aria-live="assertive">${this.said}</p>`;
  }
}

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- see above
export interface UCardBoard {
  addEventListener<K extends keyof CardBoardEventMap>(type: K, listener: (this: UCardBoard, ev: CardBoardEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
  addEventListener<K extends keyof HTMLElementEventMap>(type: K, listener: (this: UCardBoard, ev: HTMLElementEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
  addEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions): void;
  removeEventListener<K extends keyof CardBoardEventMap>(type: K, listener: (this: UCardBoard, ev: CardBoardEventMap[K]) => unknown, options?: boolean | EventListenerOptions): void;
  removeEventListener<K extends keyof HTMLElementEventMap>(type: K, listener: (this: UCardBoard, ev: HTMLElementEventMap[K]) => unknown, options?: boolean | EventListenerOptions): void;
  removeEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions): void;
}

declare global {
  interface HTMLElementTagNameMap {
    'u-card-board': UCardBoard;
  }
}
