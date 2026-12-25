/// <reference types="@vitest/browser-playwright" />
import { afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { ITEMS, bar, boxOf, drag, drop, focused, middle, mount, root, settle } from './schedule-board-mount';

/**
 * `u-schedule-board` — where work stands, and moving it. Read from the drawing's own boxes and from real input.
 * NEGATIVE: work that is done does not move; a row that does not take a piece never gets it; Escape and a drop outside
 * change nothing; a press without a move only selects; the board never changes `items` itself.
 */
afterEach(() => { document.body.replaceChildren(); document.documentElement.removeAttribute('dir'); });
const U = 14;
const of = (seen: [string, unknown][], type: string) => seen.filter(([t]) => t === type).map(([, d]) => d);
const said = (el: Element) => el.shadowRoot!.querySelector('.said')!.textContent;

describe('u-schedule-board — the drawing', () => {
  it('stretches a bar over closed time and leaves the head and the row names in view', async () => {
    const { el } = await mount();
    // One: 12–15 open, 15–20 closed, 20 open → 9 units long.
    expect(boxOf(bar(el, 'one')).width).toBeCloseTo(9 * U - 2, 0);
    expect(boxOf(bar(el, 'two')).width).toBeCloseTo(3 * U - 2, 0);
    const pause = boxOf(bar(el, 'one').querySelector('.pause')!);
    expect(pause.width).toBeCloseTo(5 * U, 0);
    const scroll = root(el).querySelector('.scroll')!;
    scroll.scrollLeft = 120;
    await settle();
    expect(boxOf(root(el).querySelector('.heading')!).left).toBeCloseTo(boxOf(el).left, 0);
    expect(boxOf(root(el).querySelector('.head')!).top).toBeCloseTo(boxOf(el).top, 0);
  });

  it('hatches where two bars of one row meet, and only there', async () => {
    const { el } = await mount();
    expect(root(el).querySelectorAll('.clash').length).toBe(0);
    el.items = ITEMS.map((i) => (i.id === 'two' ? { ...i, row: 'a' } : i));
    await el.updateComplete;
    const [clash, ...rest] = root(el).querySelectorAll('.clash');
    expect(rest).toEqual([]);
    expect(boxOf(clash).width).toBeCloseTo(U, 0); // 20–21
    expect(boxOf(clash).left).toBeCloseTo(boxOf(bar(el, 'two')).left, 0);
  });

  it('draws a wrong link always and the others while their chain is selected', async () => {
    const links = [{ from: 'one', to: 'two' }, { from: 'run', to: 'cut', tone: 'danger' as const }];
    const { el } = await mount({ links });
    const paths = () => root(el).querySelectorAll('.links path:not(.tip-end)').length;
    expect(paths()).toBe(1);
    el.selected = 'one';
    await el.updateComplete;
    expect(paths()).toBe(2);
    expect(bar(el, 'two').hasAttribute('data-kin')).toBe(true);
    expect(bar(el, 'cut').hasAttribute('data-kin')).toBe(false);
  });

  it('keeps the moment in view through a change of zoom', async () => {
    const { el } = await mount({ days: Array.from({ length: 14 }, (_, i) => ({ label: `D${i}` })) }, 600);
    const scroll = root(el).querySelector('.scroll')!;
    scroll.scrollLeft = 50 * U - 150;
    await settle();
    el.unitWidth = 30;
    await el.updateComplete;
    await settle();
    expect((scroll.scrollLeft + 150) / 30).toBeCloseTo(50, 0);
  });

  it('opens at the present moment and goes back to it', async () => {
    const { el } = await mount({ days: Array.from({ length: 14 }, (_, i) => ({ label: `D${i}` })), now: 60 }, 600);
    const at = () => boxOf(root(el).querySelector('.now')!).left - boxOf(el).left;
    expect(at()).toBeCloseTo(164 + 150, -1);
    root(el).querySelector('.scroll')!.scrollLeft = 0;
    el.scrollToNow({ behavior: 'instant' });
    await settle();
    expect(at()).toBeCloseTo(164 + 150, -1);
  });

  it('puts groups between rows, placeholders while loading and the slot while empty', async () => {
    const { el } = await mount({ rows: [{ id: 'a', label: 'A', group: 'Print' }, { id: 'b', label: 'B', group: 'Print' }, { id: 'c', label: 'C', group: 'Cut' }] });
    expect([...root(el).querySelectorAll('.group')].map((g) => g.textContent!.trim())).toEqual(['Print 2', 'Cut 1']);
    expect(boxOf(bar(el, 'cut')).top).toBeGreaterThan(boxOf(root(el).querySelectorAll('.group')[1]).bottom);
    el.items = [];
    await el.updateComplete;
    expect(root(el).querySelector('slot[name=empty]')).not.toBeNull();
    el.loading = true;
    await el.updateComplete;
    expect(root(el).querySelector('[aria-busy=true]')).not.toBeNull();
    expect(root(el).querySelectorAll('[data-item]').length).toBe(0);
  });

  it('mirrors right to left', async () => {
    document.documentElement.dir = 'rtl';
    const { el, seen } = await mount();
    const one = boxOf(bar(el, 'one')), run = boxOf(bar(el, 'run'));
    expect(one.right).toBeLessThan(run.left);
    expect(boxOf(root(el).querySelector('.heading')!).right).toBeCloseTo(boxOf(el).right, 0);
    await drag(bar(el, 'two'), middle(bar(el, 'two')), -10 * U, 0);
    expect(of(seen, 'item-move')).toMatchObject([{ id: 'two', start: 30 }]);
    await el.focusItem('two');
    await userEvent.keyboard(' {ArrowLeft} ');
    expect(of(seen, 'item-move')[1]).toMatchObject({ start: 21 });
  });
});

describe('u-schedule-board — dragging', () => {
  it('announces another time, in whole units, and leaves the items alone', async () => {
    const { el, seen } = await mount();
    const from = middle(bar(el, 'two')), left = boxOf(bar(el, 'two')).left;
    await drag(bar(el, 'two'), from, 2 * U + 4, 0, true);
    expect(boxOf(bar(el, 'two')).left - left).toBeCloseTo(2 * U, 0);
    expect(root(el).querySelector('.tip')!.textContent).toBe('Press B · Wed 2 → Wed 5');
    expect(root(el).querySelector('[data-row=c]')!.getAttribute('data-pick')).toBe('no');
    await drop(from.x + 2 * U + 4, from.y);
    expect(of(seen, 'item-move')).toEqual([{ id: 'two', row: 'b', start: 22, length: 3, from: { row: 'b', start: 20, length: 3 }, kind: 'move', via: 'pointer' }]);
    expect(of(seen, 'item-select')).toEqual([]);
    expect(el.items).toBe(ITEMS);
    expect(root(el).querySelector('.tip')).toBeNull();
  });

  it('goes to another row that takes it, and says what it would overlap', async () => {
    const { el, seen } = await mount();
    const down = boxOf(bar(el, 'one')).top - boxOf(bar(el, 'two')).top, from = middle(bar(el, 'two'));
    await drag(bar(el, 'two'), from, 0, down, true);
    const tip = root(el).querySelector<HTMLElement>('.tip')!;
    expect(tip.dataset.tone).toBe('danger');
    expect(tip.textContent).toContain('overlaps One');
    await drop(from.x, from.y + down);
    expect(of(seen, 'item-move')).toMatchObject([{ row: 'a', start: 20 }]);
  });

  it('stays on its row over one that does not take it', async () => {
    const { el, seen } = await mount();
    const down = boxOf(bar(el, 'cut')).top - boxOf(bar(el, 'two')).top;
    await drag(bar(el, 'two'), middle(bar(el, 'two')), U, down);
    expect(of(seen, 'item-move')).toMatchObject([{ row: 'b', start: 21 }]);
  });

  it('moves on to open time, and never before the present', async () => {
    const { el, seen } = await mount();
    await drag(bar(el, 'two'), middle(bar(el, 'two')), 6 * U, 0);
    await drag(bar(el, 'two'), middle(bar(el, 'two')), -19 * U, 0);
    expect(of(seen, 'item-move')).toMatchObject([{ start: 30 }, { start: 4 }]);
  });

  it('stretches at the end, in open units', async () => {
    const { el, seen } = await mount();
    const end = bar(el, 'one').querySelector('.end')!;
    await drag(end, middle(end), 2 * U, 0);
    const run = bar(el, 'run').querySelector('.end')!;
    await drag(run, middle(run), U, 0);
    expect(of(seen, 'item-move')).toMatchObject([{ id: 'one', kind: 'resize', start: 12, length: 6 }, { id: 'run', kind: 'resize', start: 2, length: 5 }]);
  });

  it('scrolls near an edge — only towards it', async () => {
    const { el, seen } = await mount({ days: Array.from({ length: 14 }, (_, i) => ({ label: `D${i}` })), now: 0, items: ITEMS.map((i) => (i.id === 'two' ? { ...i, start: 40 } : i)) }, 600);
    const scroll = root(el).querySelector('.scroll')!, right = boxOf(el).right;
    scroll.scrollLeft += boxOf(bar(el, 'two')).right - right + 12; // its end stands 12px from the edge
    await settle();
    const was = scroll.scrollLeft, end = bar(el, 'two').querySelector('.end')!;
    await drag(end, middle(end), -U, 0);
    expect(scroll.scrollLeft).toBe(was);
    expect(of(seen, 'item-move')).toMatchObject([{ length: 2 }]);
    const from = middle(end);
    await drag(end, from, 8, 0, true);
    expect(scroll.scrollLeft).toBeGreaterThan(was);
    await drop(from.x + 8, from.y);
  });

  it('does not move what is done or running, nor anything while readonly', async () => {
    const { el, seen } = await mount();
    for (const id of ['done', 'run']) await drag(bar(el, id), middle(bar(el, id)), 5 * U, 0);
    el.readonly = true;
    await el.updateComplete;
    await drag(bar(el, 'one'), middle(bar(el, 'one')), 5 * U, 0);
    expect(of(seen, 'item-move')).toEqual([]);
    expect(root(el).querySelector('.end')).toBeNull();
  });

  it('gives up with Escape', async () => {
    const { el, seen } = await mount();
    const from = middle(bar(el, 'two')), left = boxOf(bar(el, 'two')).left;
    await drag(bar(el, 'two'), from, 3 * U, 0, true);
    await userEvent.keyboard('{Escape}');
    await drop(from.x + 3 * U, from.y);
    expect(of(seen, 'item-move')).toEqual([]);
    await expect.poll(() => Math.abs(boxOf(bar(el, 'two')).left - left)).toBeLessThan(0.5); // it glides back
  });

  it('selects with a real click', async () => {
    const { el, seen } = await mount();
    await userEvent.click(bar(el, 'one'));
    expect(seen).toEqual([['item-select', { id: 'one' }]]);
    expect(el.selected).toBe('one');
    expect(focused(el)).toBe('one');
  });

  it('takes in something carried from outside — only on a row that takes it', async () => {
    const { el, seen } = await mount();
    const card = document.createElement('div');
    card.textContent = 'New';
    card.style.cssText = 'position:fixed;left:20px;top:500px;width:80px;height:30px';
    card.addEventListener('pointerdown', (e) => el.carry(e, { id: 'new', label: 'New', length: 2 }));
    document.body.append(card);
    const from = middle(card), to = (id: string, unit: number) => ({ x: boxOf(bar(el, 'two')).left + (unit - 20) * U, y: middle(bar(el, id)).y });
    const go = async (p: { x: number; y: number }) => drag(card, from, p.x - from.x, p.y - from.y);
    await go(to('cut', 30));
    await go({ x: 700, y: 600 });
    expect(of(seen, 'item-place')).toEqual([]);
    await go(to('two', 30));
    expect(of(seen, 'item-place')).toMatchObject([{ id: 'new', row: 'b', start: 30 }]);
  });
});

describe('u-schedule-board — the keyboard', () => {
  it('is one Tab stop; the arrow keys go from bar to bar', async () => {
    const { el } = await mount();
    expect(root(el).querySelectorAll('.bar[tabindex="0"]').length).toBe(1);
    await el.focusItem('run');
    await userEvent.keyboard('{ArrowRight}');
    expect(focused(el)).toBe('one');
    await userEvent.keyboard('{ArrowDown}');
    expect(focused(el)).toBe('two');
    await userEvent.keyboard('{ArrowDown}');
    expect(focused(el)).toBe('cut');
    await userEvent.keyboard('{ArrowUp}{ArrowUp}');
    expect(focused(el)).toBe('one');
  });

  it('grabs, moves, changes length and drops', async () => {
    const { el, seen } = await mount();
    await el.focusItem('two');
    await userEvent.keyboard(' ');
    expect(said(el)).toContain('Two grabbed');
    await userEvent.keyboard('{ArrowRight}');
    expect(said(el)).toBe('Press B · Wed 1 → Wed 4');
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}]{ArrowUp}');
    expect(said(el)).toContain('Press A');
    expect(of(seen, 'item-move')).toEqual([]);
    await userEvent.keyboard(' ');
    // 21 + 5 falls in closed time and goes on to 30.
    expect(of(seen, 'item-move')).toMatchObject([{ id: 'two', row: 'a', start: 30, length: 4, kind: 'move', via: 'keyboard' }]);
    expect(focused(el)).toBe('two');
  });

  it('goes back over closed time, and gives up with Escape or when focus leaves', async () => {
    const { el, seen } = await mount();
    await el.focusItem('two');
    await userEvent.keyboard(' {ArrowLeft}');
    expect(said(el)).toBe('Press B · Tue 4 → Wed 2');
    await userEvent.keyboard('{Escape}');
    expect(said(el)).toBe('Move cancelled');
    await userEvent.keyboard(' {ArrowRight}');
    document.querySelector<HTMLElement>('#before')!.focus();
    await settle();
    expect(of(seen, 'item-move')).toEqual([]);
    expect(root(el).querySelector('[data-held]')).toBeNull();
  });

  it('asks to take off, and says when a bar is locked', async () => {
    const { el, seen } = await mount();
    await el.focusItem('one');
    await userEvent.keyboard('{Delete}');
    await el.focusItem('run');
    await userEvent.keyboard(' {Delete}{Enter}');
    expect(seen).toEqual([['item-remove', { id: 'one' }], ['item-locked', { id: 'run' }], ['item-locked', { id: 'run' }], ['item-select', { id: 'run' }]]);
    expect(await el.grab('run')).toBe(false);
    expect(await el.grab('one')).toBe(true);
    expect(bar(el, 'one').hasAttribute('data-held')).toBe(true);
  });

  it('selects with Space while readonly, and removes nothing', async () => {
    const { el, seen } = await mount({ readonly: true });
    await el.focusItem('one');
    await userEvent.keyboard(' {Delete}');
    expect(seen).toEqual([['item-select', { id: 'one' }], ['item-locked', { id: 'one' }]]);
  });

  it('brings a far bar into view and keeps focus through new items', async () => {
    const { el } = await mount({ days: Array.from({ length: 20 }, (_, i) => ({ label: `D${i}` })), items: [...ITEMS, { id: 'far', row: 'b', start: 160, length: 2, label: 'Far' }] }, 600);
    expect(await el.focusItem('far')).toBe(true);
    const r = boxOf(bar(el, 'far')), host = boxOf(el);
    expect(r.left).toBeGreaterThan(host.left + 164);
    expect(r.right).toBeLessThan(host.right);
    el.items = el.items.map((i) => (i.id === 'far' ? { ...i, row: 'a', start: 150 } : i));
    await el.updateComplete;
    expect(focused(el)).toBe('far');
    expect(await el.focusItem('nobody')).toBe(false);
  });
});

describe('u-schedule-board — one row at a time', () => {
  it('lists the chosen row, day by day, and drags nothing', async () => {
    const { el, seen } = await mount({ items: ITEMS.map((i) => (i.id === 'one' ? { ...i, tone: 'danger' as const } : i)) }, 360);
    expect(el.drawnView).toBe('agenda');
    expect(of(seen, 'view-change')).toEqual([{ view: 'agenda' }]);
    expect([...root(el).querySelectorAll('.entry b')].map((b) => b.textContent)).toEqual(['Done', 'Running', 'One']);
    expect(root(el).querySelectorAll('.cell[data-bad]').length).toBe(2); // One runs from Tuesday into Wednesday
    await userEvent.click(page.elementLocator(root(el).querySelectorAll('.name')[1]));
    expect(of(seen, 'row-select')).toEqual([{ row: 'b' }]);
    expect([...root(el).querySelectorAll('.entry b')].map((b) => b.textContent)).toEqual(['Two']);
    await userEvent.click(bar(el, 'two'));
    expect(of(seen, 'item-select')).toEqual([{ id: 'two' }]);
    expect(await el.grab('two')).toBe(false);
    expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth);
    el.style.width = '290px';
    await settle();
    for (const c of root(el).querySelectorAll('.cell')) expect(boxOf(c).width).toBeGreaterThanOrEqual(24);
  });

  it('chooses among groups and reveals an item of another row', async () => {
    const { el } = await mount({ rows: [{ id: 'a', label: 'A', group: 'Print' }, { id: 'b', label: 'B', group: 'Print' }, { id: 'c', label: 'C', group: 'Cut' }] }, 360);
    expect([...root(el).querySelectorAll('.name')].map((n) => n.textContent)).toEqual(['A', 'B']);
    expect(await el.reveal('cut')).toBe(true);
    expect([...root(el).querySelectorAll('.name')].map((n) => n.textContent)).toEqual(['C']);
    expect(el.row).toBe('c');
  });
});
