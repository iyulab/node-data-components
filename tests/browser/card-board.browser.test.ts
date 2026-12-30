import { html } from 'lit';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { BoardCard } from '../../src/components/u-card-board/types';
import { CARDS, COLUMNS, card, column, drag, focused, hit, middle, mount, of, put, root, send, settle } from './card-board-mount';
import { pressTab } from './tab';

afterEach(() => { document.body.replaceChildren(); document.documentElement.dir = ''; });

const places = (el: Parameters<typeof column>[0], id: string) => [...column(el, id).querySelectorAll('.place')].map((p) => p.textContent!.trim());
const box = (el: Element) => el.getBoundingClientRect();

describe('u-card-board — what is drawn', () => {
  it('draws the room a column has left, as high as a card', async () => {
    const { el } = await mount();
    expect(places(el, 'wait')).toEqual([]);
    expect(places(el, 'print')).toEqual([]);
    expect(places(el, 'bind')).toEqual(['Free', 'Free']);
    expect(places(el, 'check')).toEqual(['Free']);
    expect(box(column(el, 'bind').querySelector('.place')!).height).toBe(box(card(el, 'e')).height);
    expect([...root(el).querySelectorAll('.count')].map((c) => c.textContent!.trim())).toEqual(['2', '2 / 2', '1 / 3', '0 / 1']);
  });

  it('puts the cards over a limit under a line', async () => {
    const { el } = await mount({ cards: put(put(CARDS, 'a', 'print'), 'b', 'print') });
    const line = column(el, 'print').querySelector('.limit')!;
    expect(line.textContent).toBe('Limit 2');
    expect(box(line).top).toBeGreaterThanOrEqual(box(card(el, 'd')).bottom);
    expect(box(line).bottom).toBeLessThanOrEqual(box(card(el, 'a')).top);
    expect(places(el, 'print')).toEqual([]);
  });

  it('puts a heading over the cards of a group', async () => {
    const cards = ['x', 'y', 'z'].map((id, i): BoardCard => ({ id, column: 'wait', label: id, group: i < 2 ? 'Late 2' : 'Later 1' }));
    const { el } = await mount({ cards });
    expect([...column(el, 'wait').querySelectorAll('.group, .hit')].map((n) => n.textContent!.trim() || n.getAttribute('aria-label'))).toEqual(['Late 2', 'x', 'y', 'Later 1', 'z']);
  });

  it('draws what the app gives it, styled by the sheets it is given', async () => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync('.due { color: rgb(1, 2, 3) }');
    const { el } = await mount({
      stylesheets: [sheet],
      columns: [{ id: 'wait', label: 'Waiting', count: '7 boxes', note: html`<em>1 done</em>`, lead: 'lead', tail: 'tail', compact: true }, ...COLUMNS.slice(1)],
      cards: [{ id: 'a', column: 'wait', label: 'Atlas', content: html`<b class="due">D-1</b>`, footer: 'left' }],
    });
    const wait = column(el, 'wait');
    expect(getComputedStyle(wait.querySelector('.due')!).color).toBe('rgb(1, 2, 3)');
    for (const words of ['7 boxes', '1 done', 'lead', 'tail', 'left']) expect(wait.textContent).toContain(words);
    expect(box(card(el, 'a')).height).toBeLessThan(80);
  });

  it('shows placeholders while loading: as many as there is room for', async () => {
    const { el } = await mount({ loading: true });
    expect(root(el).querySelectorAll('.card').length).toBe(0);
    expect([...root(el).querySelectorAll('.stack')].map((s) => s.querySelectorAll('u-skeleton').length)).toEqual([5, 2, 3, 1]);
    expect(root(el).querySelectorAll('[aria-busy=true]').length).toBe(4);
  });

  it('scrolls in its columns, not the page, and sideways only when columns do not fit', async () => {
    const many = Array.from({ length: 30 }, (_, i): BoardCard => ({ id: `n${i}`, column: 'wait', label: `N ${i}` }));
    const { el } = await mount({ cards: many });
    const track = root(el).querySelector('.columns')!, stack = column(el, 'wait').querySelector('.stack')!;
    expect(box(track).height).toBe(420);
    expect(stack.scrollHeight).toBeGreaterThan(stack.clientHeight + 1000);
    expect(track.scrollWidth).toBe(track.clientWidth);
    el.style.width = '640px';
    await settle();
    expect(track.scrollWidth).toBeGreaterThan(track.clientWidth);
    expect(box(column(el, 'wait')).width).toBeCloseTo(176, 0);
  });
});

describe('u-card-board — dragging', () => {
  it('announces another column and leaves the cards alone', async () => {
    const { el, seen } = await mount();
    await drag(el, 'a', middle(column(el, 'bind')), { hold: true });
    expect(places(el, 'bind')).toEqual(['Put it here', 'Free']);
    expect(column(el, 'bind').dataset.aim).toBe('neutral');
    expect(card(el, 'a').hasAttribute('data-lifted')).toBe(true);
    const ghost = root(el).querySelector<HTMLElement>('.ghost')!;
    expect(ghost.matches(':popover-open')).toBe(true);
    expect(Math.abs(middle(ghost).x - middle(column(el, 'bind')).x)).toBeLessThan(3);
    send(window, 'pointerup', middle(column(el, 'bind')));
    await settle();
    expect(of(seen, 'card-move')).toEqual([{ id: 'a', column: 'bind', from: 'wait', via: 'pointer' }]);
    expect(of(seen, 'card-select')).toEqual([]);
    expect(el.cards).toBe(CARDS);
    expect(root(el).querySelector('.ghost')).toBeNull();
  });

  it('says a full column is full, and still announces the move', async () => {
    const { el, seen } = await mount();
    await drag(el, 'a', middle(column(el, 'print')), { hold: true });
    expect(places(el, 'print')).toEqual(['No room']);
    expect(column(el, 'print').dataset.aim).toBe('warning');
    send(window, 'pointerup', middle(column(el, 'print')));
    await settle();
    expect(of(seen, 'card-move')).toMatchObject([{ column: 'print' }]);
  });

  it('takes the words of the app and passes over a column that does not take the card', async () => {
    const { el, seen } = await mount({ tip: (c, col) => ({ text: `${c.label} > ${col.label}` }), accepts: (_c, col) => col.id !== 'check' });
    await drag(el, 'e', middle(column(el, 'wait')), { hold: true });
    expect(places(el, 'wait')).toEqual(['Essays > Waiting']);
    send(window, 'pointermove', middle(column(el, 'check')));
    await settle();
    expect(root(el).querySelector('[data-aim]')).toBeNull();
    send(window, 'pointerup', middle(column(el, 'check')));
    await settle();
    expect(of(seen, 'card-move')).toEqual([]);
  });

  it('is a press under five pixels, and Escape gives a drag up', async () => {
    const { el, seen } = await mount();
    const at = middle(hit(el, 'a'));
    await drag(el, 'a', { x: at.x + 3, y: at.y }, { hold: true });
    expect(root(el).querySelector('.ghost')).toBeNull();
    send(window, 'pointerup', at);
    await drag(el, 'a', middle(column(el, 'bind')), { hold: true });
    await userEvent.keyboard('{Escape}');
    await settle();
    expect(root(el).querySelector('.ghost')).toBeNull();
    send(window, 'pointerup', middle(column(el, 'bind')));
    expect(of(seen, 'card-move')).toEqual([]);
  });

  it('leaves fingers to scrolling, and does not drag what is fixed', async () => {
    const { el, seen } = await mount({ cards: CARDS.map((c) => (c.id === 'b' ? { ...c, fixed: true } : c)) });
    await drag(el, 'a', middle(column(el, 'bind')), { pointerType: 'touch' });
    await drag(el, 'b', middle(column(el, 'bind')));
    el.readonly = true;
    await el.updateComplete;
    await drag(el, 'a', middle(column(el, 'bind')));
    expect(of(seen, 'card-move')).toEqual([]);
  });

  it('scrolls a board that is wider than its box towards the edge', async () => {
    const { el } = await mount({}, { width: 640 });
    const track = root(el).querySelector('.columns')!, r = box(track);
    await drag(el, 'a', { x: r.right - 10, y: r.top + 100 }, { hold: true });
    await vi.waitFor(() => expect(track.scrollLeft).toBeGreaterThan(50));
    expect(root(el).querySelector('.column[data-aim]')).toBe(column(el, 'check'));
    send(window, 'pointercancel', { x: 0, y: 0 });
  });
});

describe('u-card-board — keyboard and focus', () => {
  it('is one Tab stop, with the action of the card after it', async () => {
    const { el } = await mount();
    document.getElementById('before')!.focus();
    await pressTab();
    expect(focused(el)).toBe('a');
    await userEvent.keyboard('{ArrowDown}');
    expect(focused(el)).toBe('b');
    await userEvent.keyboard('{ArrowRight}');
    expect(focused(el)).toBe('d');
    await userEvent.keyboard('{Home}');
    expect(focused(el)).toBe('c');
    expect(el.current).toBe('c');
    await pressTab();
    expect((root(el).activeElement as HTMLElement).className).toBe('action');
    await pressTab();
    expect(document.activeElement!.id).toBe('after');
  });

  it('carries a card to another column and focus goes with it', async () => {
    const { el, seen } = await mount({}, { obey: true });
    await el.focusCard('a');
    await userEvent.keyboard(' ');
    expect(root(el).querySelector('.said')!.textContent).toContain('Atlas grabbed');
    await userEvent.keyboard('{ArrowRight}');
    expect(root(el).querySelector('.said')!.textContent).toBe('Print. No room');
    await userEvent.keyboard('{ArrowRight}');
    expect(root(el).querySelector('.said')!.textContent).toBe('Bind. Put it here');
    expect(places(el, 'bind')).toEqual(['Put it here', 'Free']);
    await userEvent.keyboard(' ');
    await settle();
    expect(of(seen, 'card-move')).toEqual([{ id: 'a', column: 'bind', from: 'wait', via: 'keyboard' }]);
    expect(focused(el)).toBe('a');
    expect(column(el, 'bind').contains(card(el, 'a'))).toBe(true);
  });

  it('gives a grabbed card up on Escape and when focus leaves', async () => {
    const { el, seen } = await mount();
    await el.grab('a');
    await userEvent.keyboard('{ArrowRight}{Escape}');
    expect(root(el).querySelector('[data-grabbed]')).toBeNull();
    expect(focused(el)).toBe('a');
    await el.grab('a');
    await userEvent.keyboard('{ArrowRight}');
    document.getElementById('before')!.focus();
    await el.updateComplete;
    expect(root(el).querySelector('[data-grabbed]')).toBeNull();
    expect(of(seen, 'card-move')).toEqual([]);
  });

  it('says so when a card cannot be moved', async () => {
    const { el, seen } = await mount({ cards: CARDS.map((c) => ({ ...c, fixed: c.id === 'a' })) });
    await el.focusCard('a');
    await userEvent.keyboard(' ');
    expect(of(seen, 'card-locked')).toEqual([{ id: 'a' }]);
    expect(await el.grab('a')).toBe(false);
  });

  it('selects on Enter and on a press, and fires the action on its button', async () => {
    const { el, seen } = await mount();
    await el.focusCard('d');
    await userEvent.keyboard('{Enter}');
    expect(el.selected).toBe('d');
    await userEvent.click(hit(el, 'e'));
    expect(of(seen, 'card-select')).toEqual([{ id: 'd' }, { id: 'e' }]);
    await userEvent.click(card(el, 'c').querySelector('.action')!);
    expect(of(seen, 'card-action')).toEqual([{ id: 'c' }]);
    expect(of(seen, 'card-select').length).toBe(2);
  });

  it('goes to the card that took the place of one that is gone', async () => {
    const { el } = await mount();
    await el.focusCard('c');
    el.cards = CARDS.filter((c) => c.id !== 'c');
    await settle();
    expect(focused(el)).toBe('d');
  });

  it('does not take focus from the page when cards change', async () => {
    const { el } = await mount();
    document.getElementById('before')!.focus();
    el.cards = put(CARDS, 'a', 'bind');
    await settle();
    expect(document.activeElement!.id).toBe('before');
  });

  it('mirrors right to left', async () => {
    document.documentElement.dir = 'rtl';
    const { el } = await mount();
    expect(box(column(el, 'wait')).left).toBeGreaterThan(box(column(el, 'print')).left);
    await el.focusCard('a');
    await userEvent.keyboard('{ArrowLeft}');
    expect(focused(el)).toBe('c');
    await drag(el, 'a', middle(column(el, 'bind')), { hold: true });
    expect(root(el).querySelector('.column[data-aim]')).toBe(column(el, 'bind'));
    send(window, 'pointercancel', { x: 0, y: 0 });
  });
});

describe('u-card-board — a question', () => {
  const question = { column: 'print', card: 'a', title: 'Print is full', text: 'Two at most.', choices: [{ id: 'over', label: 'Put it in all the same' }, { id: 'swap', label: 'Take one out' }] };

  it('is asked in its column, takes focus and is answered with a number', async () => {
    const { el, seen } = await mount();
    await el.focusCard('a');
    el.question = question;
    await settle();
    const asked = column(el, 'print').querySelector('[role=alertdialog]')!;
    expect(root(el).activeElement).toBe(asked.querySelector('button'));
    expect([...asked.querySelectorAll('button')].map((b) => b.textContent!.trim())).toEqual(['1Put it in all the same', '2Take one out', '3Leave it as it was']);
    await userEvent.keyboard('2');
    await userEvent.keyboard('3');
    await userEvent.keyboard('9');
    await userEvent.keyboard('{Escape}');
    await userEvent.click(asked.querySelector('button')!);
    expect(of(seen, 'question-answer')).toEqual([{ choice: 'swap' }, { choice: null }, { choice: null }, { choice: 'over' }]);
  });

  it('gives focus back to its card, where the card is now', async () => {
    const { el } = await mount({ question });
    el.addEventListener('question-answer', () => { el.question = null; el.cards = put(el.cards, 'a', 'print'); });
    await userEvent.keyboard('1');
    await settle();
    expect(focused(el)).toBe('a');
    expect(column(el, 'print').contains(card(el, 'a'))).toBe(true);
  });
});

describe('u-card-board — one column at a time', () => {
  const inView = (el: Parameters<typeof column>[0]) => Math.round(root(el).querySelector('.columns')!.scrollLeft / box(column(el, 'wait')).width);

  it('starts at the column it is given and shows a little of the next', async () => {
    const { el } = await mount({ column: 'bind' }, { width: 390 });
    expect(el.drawnView).toBe('single');
    await vi.waitFor(() => expect(inView(el)).toBe(2));
    const bind = box(column(el, 'bind')), host = box(el);
    expect(bind.left).toBeCloseTo(host.left, 0);
    expect(bind.width).toBeCloseTo(390 * 0.86, 0);
    expect([...root(el).querySelectorAll('.tab')].map((t) => t.textContent!.replace(/\s+/g, ' ').trim())).toEqual(['Waiting 2', 'Print 2 / 2', 'Bind 1 / 3', 'Check 0 / 1']);
    expect(root(el).querySelector('.tab[aria-pressed=true]')!.textContent).toContain('Bind');
  });

  it('goes to a column from the bar, and says which one a scroll brought into view', async () => {
    const { el, seen } = await mount({}, { width: 390 });
    await userEvent.click(root(el).querySelector('[data-tab=check]')!);
    await vi.waitFor(() => expect(inView(el)).toBe(3));
    await settle();
    expect(of(seen, 'column-change')).toEqual([{ column: 'check' }]);
    const track = root(el).querySelector('.columns')!;
    track.dispatchEvent(new WheelEvent('wheel'));
    track.scrollTo({ left: box(column(el, 'wait')).width, behavior: 'instant' });
    await vi.waitFor(() => expect(el.column).toBe('print'));
    expect(of(seen, 'column-change').at(-1)).toEqual({ column: 'print' });
  });

  it('takes a question to the reader, and a grabbed card along', async () => {
    const { el } = await mount({}, { width: 390, obey: true });
    el.question = { column: 'check', title: 'Sure?', choices: [] };
    await vi.waitFor(() => expect(inView(el)).toBe(3));
    el.question = null;
    await el.grab('a');
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    await vi.waitFor(() => expect(inView(el)).toBe(2));
    await userEvent.keyboard(' ');
    await settle();
    expect(focused(el)).toBe('a');
    expect(el.cards.find((c) => c.id === 'a')!.column).toBe('bind');
  });

  it('changes view with its own width', async () => {
    const { el, seen } = await mount();
    el.style.width = '500px';
    await vi.waitFor(() => expect(of(seen, 'view-change')).toEqual([{ view: 'single' }]));
    el.style.width = '700px';
    await vi.waitFor(() => expect(of(seen, 'view-change').at(-1)).toEqual({ view: 'columns' }));
    expect(root(el).querySelector('.bar')).toBeNull();
  });
});
