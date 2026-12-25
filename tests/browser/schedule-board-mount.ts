import { page } from 'vitest/browser';
import '../../src/components/u-schedule-board/UScheduleBoard';
import type { UScheduleBoard } from '../../src/components/u-schedule-board/UScheduleBoard';
import type { ScheduleItem } from '../../src/components/u-schedule-board/types';

/**
 * Five days of ten units, the last five of each closed. Presses run on A and B, C is a bench that takes no print work.
 * Now is 3.5. `done` is over, `run` is running, `one` and `two` can be moved, `cut` is on the bench.
 */
export const ITEMS: ScheduleItem[] = [
  { id: 'done', row: 'a', start: 0, length: 2, label: 'Done', state: 'done' },
  { id: 'run', row: 'a', start: 2, length: 4, label: 'Running', state: 'running' },
  { id: 'one', row: 'a', start: 12, length: 4, label: 'One', sub: 'Acme', chain: 'x' },
  { id: 'two', row: 'b', start: 20, length: 3, label: 'Two', chain: 'x' },
  { id: 'cut', row: 'c', start: 20, length: 3, label: 'Cut', chain: 'y' },
];
export interface Host { el: UScheduleBoard; seen: [string, Record<string, unknown>][] }

export async function mount(over: Partial<UScheduleBoard> = {}, width = 900): Promise<Host> {
  await page.viewport(1000, 700);
  const before = document.createElement('button');
  before.id = 'before';
  before.textContent = 'before';
  const el = document.createElement('u-schedule-board');
  el.style.cssText = `width:${width}px;${width < 400 ? '' : 'height:360px'}`;
  const seen: Host['seen'] = [];
  for (const type of ['item-select', 'item-move', 'item-place', 'item-remove', 'item-locked', 'row-select', 'view-change']) {
    el.addEventListener(type, (e) => seen.push([type, (e as CustomEvent).detail]));
  }
  Object.assign(el, {
    label: 'Machines', corner: 'Machine', dayLength: 10, unitWidth: 14, stride: 5, now: 3.5, nowLabel: 'Now',
    rows: [{ id: 'a', label: 'Press A', note: '80%' }, { id: 'b', label: 'Press B' }, { id: 'c', label: 'Bench C' }],
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((label, i) => ({ label, current: i === 0 })),
    open: (_row: string, t: number) => t % 10 < 5,
    accepts: (item: ScheduleItem, row: { id: string }) => (row.id === 'c') === (item.id === 'cut'),
    items: ITEMS,
  }, over);
  document.body.append(before, el);
  await el.updateComplete;
  await settle();
  return { el, seen };
}

export const settle = () => new Promise((r) => setTimeout(r, 80));
export const root = (el: UScheduleBoard) => el.shadowRoot!;
export const bar = (el: UScheduleBoard, id: string) => root(el).querySelector<HTMLElement>(`[data-item="${id}"]`)!;
export const focused = (el: UScheduleBoard) => (root(el).activeElement as HTMLElement | null)?.dataset.item ?? null;
export const boxOf = (el: Element) => el.getBoundingClientRect();
const send = (target: EventTarget, type: string, x: number, y: number) =>
  target.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, button: 0, pointerType: 'mouse', bubbles: true, composed: true, cancelable: true }));
/** Presses at a point of `from`, goes by `dx`, `dy` in steps, and lets go unless `hold`. */
export async function drag(from: Element, at: { x: number; y: number }, dx: number, dy: number, hold = false) {
  send(from, 'pointerdown', at.x, at.y);
  for (const part of [0.3, 0.7, 1]) send(window, 'pointermove', at.x + dx * part, at.y + dy * part);
  await settle();
  if (hold) return;
  send(window, 'pointerup', at.x + dx, at.y + dy);
  await settle();
}
export const drop = async (x: number, y: number) => { send(window, 'pointerup', x, y); await settle(); };
export const middle = (el: Element) => { const r = boxOf(el); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
