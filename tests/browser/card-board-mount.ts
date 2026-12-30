import { page } from 'vitest/browser';
import '../../src/components/u-card-board/UCardBoard';
import type { UCardBoard } from '../../src/components/u-card-board/UCardBoard';
import type { BoardCard, BoardColumn } from '../../src/components/u-card-board/types';

/** Four steps. `Print` holds two and is full, `Bind` holds three and has one, `Check` holds one and is empty, `Out` has no limit. */
export const COLUMNS: BoardColumn[] = [
  { id: 'wait', label: 'Waiting' }, { id: 'print', label: 'Print', limit: 2 }, { id: 'bind', label: 'Bind', limit: 3 }, { id: 'check', label: 'Check', limit: 1 },
];
export const CARDS: BoardCard[] = [
  { id: 'a', column: 'wait', label: 'Atlas' }, { id: 'b', column: 'wait', label: 'Botany' },
  { id: 'c', column: 'print', label: 'Cookbook', action: { label: 'Cookbook to Bind', content: 'Next' } }, { id: 'd', column: 'print', label: 'Diary' },
  { id: 'e', column: 'bind', label: 'Essays' },
];
export interface Host { el: UCardBoard; seen: [string, Record<string, unknown>][] }

/** With `obey`, moves happen: the page gives the cards again, as an app does. */
export async function mount(over: Partial<UCardBoard> = {}, { width = 900, height = 420, obey = false } = {}): Promise<Host> {
  await page.viewport(1000, 700);
  const before = document.createElement('button');
  before.id = 'before';
  before.textContent = 'before';
  const el = document.createElement('u-card-board');
  el.style.cssText = `width:${width}px;height:${height}px`;
  const seen: Host['seen'] = [];
  for (const type of ['card-select', 'card-move', 'card-action', 'card-locked', 'question-answer', 'column-change', 'view-change']) {
    el.addEventListener(type, (e) => seen.push([type, (e as CustomEvent).detail]));
  }
  if (obey) el.addEventListener('card-move', ({ detail }) => { el.cards = put(el.cards, detail.id, detail.column); });
  Object.assign(el, { label: 'Workshop', columns: COLUMNS, cards: CARDS }, over);
  const after = document.createElement('button');
  after.id = 'after';
  after.textContent = 'after';
  document.body.append(before, el, after);
  await el.updateComplete;
  await settle();
  return { el, seen };
}
/** The cards with one of them at the end of another column. */
export const put = (cards: BoardCard[], id: string, column: string) => [...cards.filter((c) => c.id !== id), { ...cards.find((c) => c.id === id)!, column }];
export const settle = () => new Promise((r) => setTimeout(r, 80));
export const root = (el: UCardBoard) => el.shadowRoot!;
export const card = (el: UCardBoard, id: string) => root(el).querySelector<HTMLElement>(`.card[data-id="${id}"]`)!;
export const hit = (el: UCardBoard, id: string) => card(el, id).querySelector<HTMLElement>('.hit')!;
export const column = (el: UCardBoard, id: string) => root(el).querySelector<HTMLElement>(`[data-column="${id}"]`)!;
export const focused = (el: UCardBoard) => (root(el).activeElement as HTMLElement | null)?.dataset.card ?? null;
export const of = (seen: Host['seen'], type: string) => seen.filter(([t]) => t === type).map(([, d]) => d);
export const middle = (el: Element) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
export const send = (target: EventTarget, type: string, at: { x: number; y: number }, pointerType = 'mouse') =>
  target.dispatchEvent(new PointerEvent(type, { clientX: at.x, clientY: at.y, button: 0, pointerType, bubbles: true, composed: true, cancelable: true }));
/** Drags from the middle of a card to a point, and lets go unless `hold`. */
export async function drag(el: UCardBoard, id: string, to: { x: number; y: number }, { hold = false, pointerType = 'mouse' } = {}) {
  const from = middle(hit(el, id));
  send(hit(el, id), 'pointerdown', from, pointerType);
  for (const part of [0.4, 0.8, 1]) send(window, 'pointermove', { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part }, pointerType);
  await settle();
  if (hold) return;
  send(window, 'pointerup', to, pointerType);
  await settle();
}
