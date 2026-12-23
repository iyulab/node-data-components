import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { cdp, page, userEvent } from 'vitest/browser';
import '../../src/components/u-rich-table/URichTable';
import type { URichTable } from '../../src/components/u-rich-table/URichTable';
import type { ColumnDef } from '../../src/components/u-rich-table/types';

/**
 * Column widths a user sets (`resizableColumns` · `columnWidths` · `column-resize`).
 *
 * What is measured is the result of the browser's column layout — «only that column changes» is a claim about every
 * other column's box — so it runs in a browser, with a real pointer path (pointerdown → move → up on the handle).
 */
let host: HTMLDivElement;
beforeEach(async () => {
  await page.viewport(1000, 700);
  window.scrollTo(0, 0);
  host = document.createElement('div');
  host.style.width = '800px';
  document.body.append(host);
});
afterEach(() => { host.remove(); document.documentElement.dir = ''; });

const COLUMNS: ColumnDef[] = [
  { key: 'no', label: 'No' },
  { key: 'title', label: 'Title', sortable: true },
  { key: 'owner', label: 'Owner' },
  { key: 'date', label: 'Date' },
];
const rows = (n = 5) => Array.from({ length: n }, (_, i) => ({
  _id: String(i), no: `D-${i}`, title: `A document title that is fairly long ${i}`, owner: 'Someone', date: '2026-01-02',
}));

const settle = async (el: URichTable) => {
  for (let i = 0; i < 3; i++) {
    await el.updateComplete;
    await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
  }
};
async function mount(props: Partial<URichTable> = {}): Promise<URichTable> {
  const el = document.createElement('u-rich-table');
  Object.assign(el, { columns: COLUMNS, data: rows(), resizableColumns: true, ...props });
  host.append(el);
  await settle(el);
  return el;
}
const th = (el: URichTable, key: string) => el.shadowRoot!.querySelector<HTMLElement>(`thead th[data-col-key="${key}"]`)!;
const handle = (el: URichTable, key: string) => th(el, key).querySelector<HTMLElement>('.resize-handle')!;
const widths = (el: URichTable) => Object.fromEntries(el.columns.filter(c => th(el, c.key)).map(c => [c.key, th(el, c.key).getBoundingClientRect().width]));
const wrap = (el: URichTable) => el.shadowRoot!.querySelector<HTMLElement>('.table-wrap')!;
const events = (el: URichTable) => {
  const seen: { key: string; width: number | null; columnWidths: Record<string, number> }[] = [];
  el.addEventListener('column-resize', e => seen.push(e.detail));
  return seen;
};

/** A pointer that really is down: capture works on a trusted pointer only, so the synthetic one stubs it. */
function pointer(target: HTMLElement) {
  target.setPointerCapture = () => {};
  target.hasPointerCapture = () => false;
  const r = target.getBoundingClientRect();
  const at = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  const fire = (type: string, x: number) => target.dispatchEvent(new PointerEvent(type, {
    bubbles: true, composed: true, cancelable: true, pointerId: 1, isPrimary: true, button: 0, clientX: x, clientY: at.y,
  }));
  return { down: () => fire('pointerdown', at.x), move: (dx: number) => fire('pointermove', at.x + dx), up: (dx: number) => fire('pointerup', at.x + dx), cancel: () => fire('pointercancel', at.x) };
}
/** The browser's own mouse — hit testing, capture and `click`/`dblclick` included. The handle has no accessible name to locate it by. */
async function mouse(steps: [type: 'mousePressed' | 'mouseMoved' | 'mouseReleased', x: number, y: number, clicks?: number][]) {
  const session = cdp() as unknown as { send(method: string, params: unknown): Promise<unknown> };
  const frame = window.frameElement!.getBoundingClientRect();
  const scale = frame.width / window.innerWidth;
  for (const [type, x, y, clickCount = 1] of steps) {
    await session.send('Input.dispatchMouseEvent', { type, x: frame.left + x * scale, y: frame.top + y * scale, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount });
  }
}
const middle = (el: Element): [number, number] => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
const click = async (el: Element) => { const [x, y] = middle(el); await mouse([['mousePressed', x, y], ['mouseReleased', x, y]]); };
const doubleClick = async (el: Element) => {
  const [x, y] = middle(el);
  await mouse([['mousePressed', x, y], ['mouseReleased', x, y], ['mousePressed', x, y, 2], ['mouseReleased', x, y, 2]]);
};
async function drag(el: URichTable, key: string, dx: number) {
  const p = pointer(handle(el, key));
  p.down(); await settle(el);
  p.move(dx / 2); p.move(dx); p.up(dx);
  await settle(el);
}
const others = (w: Record<string, number>, key: string) => Object.entries(w).filter(([k]) => k !== key).map(([, v]) => v);
const expectSame = (a: number[], b: number[]) => a.forEach((v, i) => expect(Math.abs(v - b[i]), `${a} vs ${b}`).toBeLessThan(0.6));

describe('u-rich-table — a user changes a column width', () => {
  it('a drag widens that column only, and the table scrolls sideways', async () => {
    const el = await mount();
    const seen = events(el);
    const before = widths(el);
    expect(wrap(el).scrollWidth).toBe(wrap(el).clientWidth);
    await drag(el, 'title', 150);
    const after = widths(el);
    expect(Math.abs(after.title - before.title - 150)).toBeLessThan(1.1);
    expectSame(others(after, 'title'), others(before, 'title'));
    expect(wrap(el).scrollWidth - wrap(el).clientWidth).toBeGreaterThan(140);
    expect(seen).toEqual([{ key: 'title', width: Math.round(after.title), columnWidths: { title: Math.round(after.title) } }]);
    expect(el.columnWidths).toEqual(seen[0].columnWidths);
  });

  it('a drag narrows that column only — the space it leaves is not given to the others', async () => {
    const el = await mount();
    const before = widths(el);
    await drag(el, 'title', -120);
    const after = widths(el);
    expect(Math.abs(before.title - after.title - 120)).toBeLessThan(1.1);
    // The header's surface still reaches the end of the place.
    const filler = el.shadowRoot!.querySelector('thead .filler')!.getBoundingClientRect();
    expect(Math.abs(filler.width - 120)).toBeLessThan(1.1);
    expect(wrap(el).scrollWidth).toBe(wrap(el).clientWidth);
    expectSame(others(after, 'title'), others(before, 'title'));
  });

  it('starting a drag moves nothing, and a press without moving says nothing', async () => {
    const el = await mount({ selectable: true, showRowNumbers: true, rowActions: [{ event: 'row-edit', label: 'Edit', primary: true }] });
    const seen = events(el);
    const before = widths(el);
    const p = pointer(handle(el, 'title'));
    p.down(); await settle(el);
    expectSame(Object.values(widths(el)), Object.values(before));
    p.up(0); await settle(el);
    expectSame(Object.values(widths(el)), Object.values(before));
    expect(seen).toEqual([]);
    expect(el.columnWidths).toEqual({});
    expect(el.shadowRoot!.querySelector('colgroup')).toBeNull();
  });

  it('does not sort when the handle is pressed', async () => {
    const el = await mount();
    let sorts = 0;
    el.addEventListener('sort-change', () => sorts++);
    await click(handle(el, 'title'));
    await settle(el);
    expect(sorts).toBe(0);
    await click(th(el, 'title').querySelector('.sort-button')!);
    expect(sorts).toBe(1);
  });

  it('a real pointer drags it (captured, so it may leave the handle)', async () => {
    const el = await mount();
    const seen = events(el);
    const before = widths(el);
    const [x, y] = middle(handle(el, 'no'));
    await mouse([['mousePressed', x, y], ['mouseMoved', x + 40, y], ['mouseMoved', x + 90, y + 200], ['mouseReleased', x + 90, y + 200]]);
    await settle(el);
    expect(seen.length).toBe(1);
    expect(Math.abs(widths(el).no - before.no - 90)).toBeLessThan(2);
    expectSame(others(widths(el), 'no'), others(before, 'no'));
  });

  it('Escape during a drag gives it up, and does not reach the page', async () => {
    const el = await mount();
    const seen = events(el);
    const before = widths(el);
    let escaped = 0;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') escaped++; };
    document.body.addEventListener('keydown', onKey);
    const p = pointer(handle(el, 'title'));
    p.down(); await settle(el); p.move(100);
    expect(widths(el).title).toBeGreaterThan(before.title + 90);
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await settle(el);
    document.body.removeEventListener('keydown', onKey);
    expect(escaped).toBe(0);
    expectSame(Object.values(widths(el)), Object.values(before));
    expect(seen).toEqual([]);
  });

  it('a double click brings the first width back — one of two, then the table\'s own layout', async () => {
    const el = await mount();
    const before = widths(el);
    await drag(el, 'title', 150);
    await drag(el, 'owner', 60);
    const seen = events(el);
    await doubleClick(handle(el, 'title'));
    await settle(el);
    expect(Math.abs(widths(el).title - before.title)).toBeLessThan(0.6);
    expect(Math.abs(widths(el).owner - before.owner - 60)).toBeLessThan(1.1);
    expect(seen.map(s => [s.key, s.width])).toEqual([['title', null]]);
    expect(Object.keys(seen[0].columnWidths)).toEqual(['owner']);
    await doubleClick(handle(el, 'owner'));
    await settle(el);
    expect(el.columnWidths).toEqual({});
    expect(el.shadowRoot!.querySelector('colgroup')).toBeNull();
    expectSame(Object.values(widths(el)), Object.values(before));
  });

  it('stays between minWidth and maxWidth — CSS lengths too — and 40px without a minimum', async () => {
    const columns: ColumnDef[] = [{ ...COLUMNS[0], maxWidth: 200 }, { ...COLUMNS[1], minWidth: '10rem' }, COLUMNS[2], COLUMNS[3]];
    const el = await mount({ columns });
    await drag(el, 'no', 500);
    expect(widths(el).no).toBe(200);
    await drag(el, 'title', -700);
    expect(widths(el).title).toBe(160);
    await drag(el, 'owner', -700);
    expect(widths(el).owner).toBe(40);
  });

  it('right to left, dragging to the left widens', async () => {
    document.documentElement.dir = 'rtl';
    const el = await mount();
    const before = widths(el);
    const h = handle(el, 'title').getBoundingClientRect();
    expect(Math.abs(h.left - th(el, 'title').getBoundingClientRect().left)).toBeLessThan(1);
    await drag(el, 'title', -80);
    expect(Math.abs(widths(el).title - before.title - 80)).toBeLessThan(1.1);
  });

  it('a column says for itself whether it can be resized', async () => {
    const off = await mount({ columns: [{ ...COLUMNS[0], resizable: false }, ...COLUMNS.slice(1)] });
    expect(handle(off, 'no')).toBeNull();
    expect(handle(off, 'title')).not.toBeNull();
    const on = await mount({ resizableColumns: false, columns: [{ ...COLUMNS[0], resizable: true }, ...COLUMNS.slice(1)] });
    expect(handle(on, 'no')).not.toBeNull();
    expect(handle(on, 'title')).toBeNull();
  });

  it('the header stays in view while a widened table scrolls down', async () => {
    const el = await mount({ data: rows(40), unpaged: true, layout: 'table' });
    el.style.height = '300px';
    await drag(el, 'title', 300);
    wrap(el).scrollTo(200, 300);
    await settle(el);
    expect(Math.abs(th(el, 'title').getBoundingClientRect().top - wrap(el).getBoundingClientRect().top)).toBeLessThan(1);
    expect(wrap(el).scrollLeft).toBe(200);
  });
});

describe('u-rich-table — column widths from the keyboard', () => {
  it('Alt + arrows on a cell of the column, Shift for a larger step, Delete on the header to go back', async () => {
    const el = await mount();
    const seen = events(el);
    const before = widths(el);
    th(el, 'title').focus();
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
    await settle(el);
    expect(Math.abs(widths(el).title - before.title - 20)).toBeLessThan(1.1);
    expectSame(others(widths(el), 'title'), others(before, 'title'));
    expect(el.shadowRoot!.activeElement).toBe(th(el, 'title'));
    await userEvent.keyboard('{Alt>}{Shift>}{ArrowLeft}{/Shift}{/Alt}');
    await settle(el);
    expect(Math.abs(before.title - widths(el).title - 80)).toBeLessThan(1.1);
    await userEvent.keyboard('{Delete}');
    await settle(el);
    expectSame(Object.values(widths(el)), Object.values(before));
    expect(seen.map(s => s.width === null)).toEqual([false, false, true]);
    // A body cell of the column works the same; without Alt the arrow moves the cell.
    await userEvent.keyboard('{ArrowDown}{Alt>}{ArrowRight}{/Alt}');
    await settle(el);
    expect(seen.at(-1)!.key).toBe('title');
    await userEvent.keyboard('{ArrowRight}');
    await settle(el);
    expect(el.shadowRoot!.activeElement?.getAttribute('data-col')).toBe('2');
    expect(seen.length).toBe(4);
  });

  it('follows the screen direction right to left, and says its keys', async () => {
    document.documentElement.dir = 'rtl';
    const el = await mount();
    const before = widths(el);
    th(el, 'title').focus();
    await userEvent.keyboard('{Alt>}{ArrowLeft}{/Alt}');
    await settle(el);
    expect(widths(el).title).toBeGreaterThan(before.title + 18);
    expect(th(el, 'title').getAttribute('aria-keyshortcuts')).toBe('Alt+ArrowLeft Alt+ArrowRight Delete');
  });

  it('leaves the arrows alone when the column cannot be resized', async () => {
    const el = await mount({ resizableColumns: false });
    const seen = events(el);
    th(el, 'title').focus();
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
    await settle(el);
    expect(el.shadowRoot!.activeElement).toBe(th(el, 'owner'));
    expect(seen).toEqual([]);
    expect(th(el, 'title').hasAttribute('aria-keyshortcuts')).toBe(false);
  });
});

describe('u-rich-table — saved widths put back', () => {
  it('one saved width gives the layout the user left, whether it comes before the rows or after', async () => {
    const first = await mount();
    await drag(first, 'title', 130);
    const left = widths(first);
    const saved = JSON.parse(JSON.stringify(first.columnWidths));
    first.remove();

    const early = await mount({ columnWidths: saved, data: [], loading: true });
    early.data = rows(); early.loading = false;
    await settle(early);
    expectSame(Object.values(widths(early)), Object.values(left));
    early.remove();

    const late = await mount();
    late.columnWidths = saved;
    await settle(late);
    expectSame(Object.values(widths(late)), Object.values(left));
  });

  it('ignores what storage should not have held, and keeps a key without a column', async () => {
    const el = await mount();
    const before = widths(el);
    el.columnWidths = { title: NaN, owner: -5, date: 'x' as unknown as number, gone: 90 };
    await settle(el);
    expectSame(Object.values(widths(el)), Object.values(before));
    await drag(el, 'no', 30);
    expect(el.columnWidths.gone).toBe(90);
  });

  it('the other columns take a new measure when the place changes width; the user\'s width stays', async () => {
    const el = await mount({ layout: 'table' });
    await drag(el, 'title', 100);
    const { title, no } = widths(el);
    host.style.width = '960px';
    await settle(el);
    expect(widths(el).title).toBe(Math.round(title));
    expect(widths(el).no).toBeGreaterThan(no);
  });

  it('a column the user widened does not turn the table into cards', async () => {
    host.style.width = '560px';
    const el = await mount({ columns: COLUMNS.slice(0, 2).map(c => ({ ...c, width: 200 })) });
    expect(el.shadowRoot!.querySelector('table')).not.toBeNull();
    await drag(el, 'title', 400);
    expect(wrap(el).scrollWidth).toBeGreaterThan(wrap(el).clientWidth);
    expect(el.shadowRoot!.querySelector('table')).not.toBeNull();
  });

  it('every row still has the same number of cells', async () => {
    const el = await mount({
      columnWidths: { title: 90 }, dataMode: 'client', selectable: true, showRowNumbers: true, addable: true, filterable: true, expandable: true, deletable: true,
      groupBy: 'owner', footerData: { title: 'Total' }, detailRenderer: () => 'detail', columns: COLUMNS.map(c => ({ ...c, filterable: true })),
    });
    el.shadowRoot!.querySelector<HTMLElement>('.expand-button')!.click();
    await settle(el);
    const spans = [...el.shadowRoot!.querySelectorAll('tr')].map(tr => [...tr.children].reduce((n, c) => n + (c as HTMLTableCellElement).colSpan, 0));
    expect(new Set(spans)).toEqual(new Set([9]));
    expect(el.shadowRoot!.querySelectorAll('col').length).toBe(9);
  });

  it('hidden and shown columns: a column that comes back has a width', async () => {
    const columns = COLUMNS.map(c => (c.key === 'date' ? { ...c, hideBelow: 700 } : c));
    const el = await mount({ columns, layout: 'table' });
    await drag(el, 'title', 50);
    host.style.width = '650px'; await settle(el);
    expect(th(el, 'date')).toBeNull();
    host.style.width = '800px'; await settle(el);
    expect(widths(el).date).toBeGreaterThan(40);
    expect(el.shadowRoot!.querySelectorAll('col').length).toBe(el.shadowRoot!.querySelectorAll('thead tr > *').length);
  });
});
