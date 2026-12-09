import { html, nothing, type PropertyValues } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';

import { UElement } from '@iyulab/components/dist/components/UElement.js';
import { messages } from '../../utilities/messages.js';
import type { SourceFact, SourcePassage } from './types.js';
import { styles } from './styles.js';

const CHECK = html`<svg class="mark" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5"/></svg>`;
const ALERT = html`<svg class="mark" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.2 14.3 13H1.7L8 2.2Z"/><path d="M8 6.5v3.2M8 11.4v.1"/></svg>`;

/**
 * A source text beside the facts read from it — for checking what a person or a machine pulled out of a document
 * against the document itself. Each passage carries the number of its fact, a fact that needs a person is marked in the
 * text and in its row (a mark and words, not colour alone), and pointing at or focusing a row outlines its passage.
 *
 * The element owns the pairing, the marks, the narrow layout and where focus goes when a fact is settled. What settles a
 * fact is the app's: put its controls in the `resolve-<id>` slot of a fact under review and change `facts` when they are
 * used. When the fact whose controls held focus becomes settled, focus moves to the first control of the next fact under
 * review, or to the settled row when none is left — unless the app has already moved it.
 *
 * When the element is narrower than 560px the text goes above the facts and a row takes two lines.
 *
 * @slot - Shown in place of the list while `facts` is empty (not read yet, nothing found).
 * @slot source-footer - Under the source text — a link to the file it came from.
 * @slot resolve-<id> - Controls that settle the fact with that `id`; shown only while it is under review.
 *
 * @csspart base - Outer box
 * @csspart source - The source side
 * @csspart source-label - Its heading
 * @csspart text - The source text
 * @csspart passage - A passage a fact was read from — also `passage-review` on one whose fact needs a person
 * @csspart facts - The list of facts
 * @csspart fact - One fact — also `fact-settled` or `fact-review`
 * @csspart note - The words beside a fact's value
 * @csspart reason - Why a fact needs a person
 *
 * @cssprop --source-facts-source-width - Width of the source side (default 250px)
 * @cssprop --source-facts-label-width - Width of the label column (default 92px)
 */
@customElement('u-source-facts')
export class USourceFacts extends UElement {
  static styles = [super.styles, styles];

  /** The source text, in order — passages a fact was read from and the text between them. */
  @property({ attribute: false }) passages: SourcePassage[] = [];
  /** The facts read from it. A fact's number is its place in this list. */
  @property({ attribute: false }) facts: SourceFact[] = [];
  /** Heading of the source side; also its accessible name. */
  @property({ type: String, attribute: 'source-label' }) sourceLabel?: string;
  /** Accessible name of the list of facts. */
  @property({ type: String }) label?: string;

  /** The fact the pointer or focus is on. */
  @state() private pointed: string | null = null;
  /** The fact whose row last held focus — kept after its controls are gone, to know where focus was. */
  private held: string | null = null;

  protected updated(changed: PropertyValues<this>): void {
    if (!changed.has('facts') || this.held === null) return;
    const before = (changed.get('facts') as SourceFact[] | undefined)?.find((f) => f.id === this.held);
    const at = this.facts.findIndex((f) => f.id === this.held);
    if (before?.state !== 'review' || at < 0 || this.facts[at].state === 'review') return;
    // Its controls are leaving the slot in the same turn; look once they have.
    queueMicrotask(() => this.handFocusOn(at));
  }

  /** Focus was in a row whose fact has just been settled: give it to the next fact under review, or keep it on the row. */
  private handFocusOn(from: number) {
    let active: Element | null = document.activeElement;
    while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
    // Lost: nothing holds focus, or it is still on a control of the fact just settled (about to stop being rendered).
    const lost = !active || active === document.body || !active.isConnected
      || (this.contains(active) && active.closest('[slot]')?.getAttribute('slot') === `resolve-${this.facts[from]?.id}`);
    if (!lost) return;
    const order = [...this.facts.slice(from + 1), ...this.facts.slice(0, from)];
    for (const fact of order) {
      if (fact.state !== 'review') continue;
      const slot = this.renderRoot.querySelector<HTMLSlotElement>(`slot[name="resolve-${CSS.escape(fact.id)}"]`);
      for (const root of slot?.assignedElements({ flatten: true }) ?? []) {
        for (const el of [root, ...root.querySelectorAll<HTMLElement>('*')] as HTMLElement[]) {
          if (el.matches('[disabled], [hidden]') || typeof el.focus !== 'function') continue;
          el.focus();
          if (el.matches(':focus')) return;
        }
      }
    }
    this.renderRoot.querySelectorAll<HTMLElement>('.fact')[from]?.focus();
  }

  private renderPassage(p: SourcePassage) {
    const at = p.fact === undefined ? -1 : this.facts.findIndex((f) => f.id === p.fact);
    if (at < 0) return p.text;
    const review = this.facts[at].state === 'review';
    return html`<mark part="passage ${review ? 'passage-review' : ''}" ?data-review=${review} ?data-on=${this.pointed === p.fact}>${p.text}<sup>${at + 1}</sup></mark>`;
  }

  private renderFact(f: SourceFact, i: number) {
    const review = f.state === 'review';
    const note = f.note || (review ? messages.text('needsReview') : '');
    return html`
      <li class="fact" part="fact fact-${review ? 'review' : 'settled'}" ?data-review=${review} tabindex="-1"
        @pointerenter=${() => { this.pointed = f.id; }} @pointerleave=${() => { this.pointed = null; }}
        @focusin=${() => { this.pointed = f.id; this.held = f.id; }}
        @focusout=${(e: FocusEvent) => { this.pointed = null; if (e.relatedTarget) this.held = null; }}>
        <span class="no">${i + 1}</span>
        <span class="label">${f.label}</span>
        <span class="value">${f.value}</span>
        ${note ? html`<span class="note" part="note">${review ? ALERT : CHECK}${note}</span>` : nothing}
        ${review ? html`
          <div class="resolve">
            ${f.reason ? html`<span class="reason" part="reason">${f.reason}</span>` : nothing}
            <slot name="resolve-${f.id}"></slot>
          </div>` : nothing}
      </li>`;
  }

  protected render() {
    return html`
      <div class="base" part="base">
        <section class="source" part="source" aria-label=${ifDefined(this.sourceLabel)}>
          ${this.sourceLabel ? html`<div class="source-label" part="source-label" aria-hidden="true">${this.sourceLabel}</div>` : nothing}
          <p class="text" part="text">${this.passages.map((p) => this.renderPassage(p))}</p>
          <slot name="source-footer"></slot>
        </section>
        ${this.facts.length
          ? html`<ol class="facts" part="facts" aria-label=${ifDefined(this.label)}>${this.facts.map((f, i) => this.renderFact(f, i))}</ol>`
          : html`<div class="facts" part="facts"><slot></slot></div>`}
      </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'u-source-facts': USourceFacts;
  }
}
