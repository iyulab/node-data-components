import { describe, it, afterEach, beforeEach, expect, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { html } from 'lit';
import '../../src/components/u-rich-table/URichTable';
import type { URichTable } from '../../src/components/u-rich-table/URichTable';
import type { ColumnDef } from '../../src/components/u-rich-table/types';
import { axTree } from './ax';

/**
 * The totals row (`aggregate` · `footerData`) and folding columns by the table's own width (`hideBelow`). Widths, stickiness
 * and focus are results of layout, so they are measured in a browser — with `layout="table"`, because the test window is
 * narrower than `card-breakpoint` and `auto` would draw cards (no cells at all).
 */

const COLUMNS: ColumnDef[] = [
  { key: 'title', label: 'Title' },
  { key: 'owner', label: 'Owner', hideBelow: 380 },
  { key: 'amount', label: 'Amount', type: 'number', aggregate: 'sum' },
];
const ROWS = [
  { _id: 'a', title: 'Alpha', owner: 'Aster', amount: 1000 },
  { _id: 'b', title: 'Beta', owner: 'Birch', amount: 250 },
  { _id: 'c', title: 'Gamma', owner: 'Cedar', amount: 34 },
];

const settle = async (el: URichTable) => {
  for (let i = 0; i < 3; i++) {
    await el.updateComplete;
    await new Promise((r) => setTimeout(r, 40));
  }
};

async function mount(props: Partial<URichTable> = {}, width = 400): Promise<URichTable> {
  const el = document.createElement('u-rich-table');
  el.style.width = `${width}px`;
  Object.assign(el, { layout: 'table', dataMode: 'client', columns: COLUMNS, data: ROWS, ...props });
  document.body.append(el);
  await settle(el);
  return el;
}
const resize = async (el: URichTable, width: number) => {
  el.style.width = `${width}px`;
  await settle(el);
};
const $$ = (el: URichTable, s: string) => [...el.shadowRoot!.querySelectorAll<HTMLElement>(s)];
const text = (n: Element | undefined | null) => (n?.textContent ?? '').replace(/\s+/g, ' ').trim();
const heads = (el: URichTable) => $$(el, 'thead th').map(text).filter(Boolean);
const foot = (el: URichTable) => $$(el, 'tfoot tr:first-child > *').map(text);

beforeEach(async () => { await page.viewport(414, 896); });
afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe('u-rich-table — totals row', () => {
  it('sums every filtered row across pages, under its column', async () => {
    const el = await mount({ pageSize: 2 });
    expect($$(el, 'tbody tr')).toHaveLength(2);
    expect(foot(el)).toEqual(['', '', '1,284']);
    const cell = $$(el, 'tfoot td').at(-1)!;
    expect(getComputedStyle(cell).textAlign).toBe('end');
    el.filters = { title: { type: 'text', mode: 'contains', value: 'alpha' } };
    await settle(el);
    expect(foot(el)).toEqual(['', '', '1,000']);
  });

  it('reads avg, count, min, max and a function; a function that throws blanks only its cell', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const col = (aggregate: ColumnDef['aggregate']): ColumnDef => ({ key: 'amount', label: 'A', type: 'number', aggregate });
    const el = await mount({
      columns: [col('avg')], data: [{ _id: 1, amount: 10 }, { _id: 2, amount: '20' }, { _id: 3, amount: null }],
    });
    expect(foot(el)).toEqual(['15']);
    for (const [kind, shown] of [['count', '2'], ['min', '10'], ['max', '20'], [(v: unknown[]) => `${v.length} rows`, '3 rows']] as const) {
      el.columns = [col(kind)];
      await settle(el);
      expect(foot(el)).toEqual([shown]);
    }
    el.columns = [col(() => { throw new Error('x'); }), { key: '_id', label: 'B', aggregate: 'count' }];
    await settle(el);
    expect(foot(el)).toEqual(['', '3']);
    expect(warn.mock.calls.flat().join(' ')).toContain('"amount"');
  });

  it('server mode shows footerData and does not sum one page; the entry wins; the text entry is the row header', async () => {
    const el = await mount({ dataMode: 'server', totalCount: 90 });
    expect($$(el, 'tfoot')).toHaveLength(0);
    el.footerData = { title: 'Total', amount: 98765 };
    await settle(el);
    expect(foot(el)).toEqual(['Total', '', '98,765']);
    el.dataMode = 'client';
    el.footerData = { title: html`<b>All</b>`, amount: 5 };
    await settle(el);
    expect(foot(el)).toEqual(['All', '', '5']);
    expect((await axTree()).some((n) => !n.ignored && n.role?.value === 'rowheader' && n.name?.value === 'All')).toBe(true);
  });

  it('is not drawn while loading, after an error or with no rows', async () => {
    const el = await mount({ footerData: { title: 'Total' } });
    expect($$(el, 'tfoot')).toHaveLength(1);
    for (const props of [{ loading: true }, { loading: false, error: { message: 'no' } }, { error: null, data: [] }]) {
      Object.assign(el, props);
      await settle(el);
      expect($$(el, 'tfoot')).toHaveLength(0);
    }
  });

  it('lines up with the control columns and stays in view while the rows scroll', async () => {
    const el = await mount({
      selectable: true, deletable: true, pageSize: 100, hidePagination: true,
      data: Array.from({ length: 40 }, (_, i) => ({ _id: i, title: `T${i}`, owner: 'O', amount: 1 })),
    });
    el.style.height = '300px';
    await settle(el);
    const amountHead = $$(el, 'thead th')[3].getBoundingClientRect();
    const amountFoot = $$(el, 'tfoot tr:first-child > *')[3].getBoundingClientRect();
    expect(Math.abs(amountHead.right - amountFoot.right)).toBeLessThan(1);
    const bottom = $$(el, '.table-wrap')[0].getBoundingClientRect().bottom;
    expect(Math.abs(amountFoot.bottom - bottom)).toBeLessThan(2);
  });

  it('is one line under the cards', async () => {
    const el = await mount({ layout: 'cards', footerData: { title: 'Total' } });
    expect($$(el, 'tfoot')).toHaveLength(0);
    expect(text($$(el, '.cards-footer')[0])).toBe('Total Amount1,284');
  });
});

describe('u-rich-table — hideBelow', () => {
  it('folds by the table width, and the value stays reachable from the expanded row', async () => {
    const el = await mount();
    expect(heads(el)).toEqual(['Title', 'Owner', 'Amount']);
    expect($$(el, '.expand-button')).toHaveLength(0);
    await resize(el, 360);
    expect(heads(el)).toEqual(['Title', 'Amount']);
    await userEvent.click($$(el, '.expand-button')[1]);
    await settle(el);
    expect(text($$(el, '.folded-fields')[0])).toBe('OwnerBirch');
    const detail = $$(el, '.detail-row td')[0] as HTMLTableCellElement;
    expect(detail.colSpan).toBe($$(el, 'thead th').length);
    await resize(el, 400);
    expect(heads(el)).toEqual(['Title', 'Owner', 'Amount']);
    expect($$(el, '.detail-row')).toHaveLength(0);
  });

  it("lists folded columns above the app's own detail; `card: 'hidden'` leaves one out", async () => {
    const el = await mount({ expandable: true, detailRenderer: (r) => `detail ${r.title}` }, 360);
    await userEvent.click($$(el, '.expand-button')[0]);
    await settle(el);
    expect(text($$(el, '.detail-row')[0])).toBe('OwnerAster detail Alpha');
    el.columns = COLUMNS.map((c) => (c.key === 'owner' ? { ...c, card: 'hidden' } : c));
    await settle(el);
    expect(text($$(el, '.detail-row')[0])).toBe('detail Alpha');
    el.expandable = false;
    await settle(el);
    expect($$(el, '.expand-button')).toHaveLength(0);
  });

  it('keeps a column that folding would make unusable — editable, taken by the new row, or filtered', async () => {
    const owner = (extra: Partial<ColumnDef>) => COLUMNS.map((c) => (c.key === 'owner' ? { ...c, ...extra } : c));
    const el = await mount({ columns: owner({ editable: true }) }, 360);
    expect(heads(el)).toContain('Owner');
    el.editable = false;
    await settle(el);
    expect(heads(el)).not.toContain('Owner');
    el.addable = true;
    await settle(el);
    expect(heads(el)).toContain('Owner');
    el.addable = false;
    el.filterable = true;
    el.columns = owner({ filterable: true });
    await settle(el);
    expect(heads(el)).not.toContain('Owner');
    el.filters = { owner: { type: 'text', mode: 'contains', value: 'a' } };
    await settle(el);
    expect(heads(el)).toContain('Owner');
  });

  it('arrow keys step over a folded column, and focus moves off a column that folds', async () => {
    const el = await mount();
    const at = () => (el.shadowRoot!.activeElement as HTMLElement | null)?.dataset.col;
    await userEvent.click($$(el, 'tbody td[data-col="1"]')[0]);
    expect(at()).toBe('1');
    await resize(el, 360);
    expect(at()).toBe('0');
    await userEvent.keyboard('{ArrowRight}');
    await settle(el);
    expect(at()).toBe('2');
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    await settle(el);
    expect(at()).toBe('-1');
    await userEvent.keyboard('{Enter}');
    await settle(el);
    expect(text($$(el, '.folded-fields')[0])).toBe('OwnerAster');
    expect($$(el, '[data-cell][tabindex="0"]')).toHaveLength(1);
  });

  it('has a Tab stop when the first column is the folded one', async () => {
    const el = await mount({ columns: COLUMNS.map((c, i) => (i === 0 ? { ...c, hideBelow: 380 } : { ...c, hideBelow: undefined })) }, 360);
    expect($$(el, '[data-cell][tabindex="0"]').map((c) => c.dataset.col)).toEqual(['1']);
  });

  it("a folded column's declared width no longer holds the table open, and its total moves to its own line", async () => {
    const columns: ColumnDef[] = [
      { key: 'title', label: 'Title', minWidth: 100 },
      { key: 'amount', label: 'Amount', type: 'number', width: 300, hideBelow: 380, aggregate: 'sum' },
    ];
    const el = await mount({ columns, footerData: { title: 'Total' } }, 360);
    const wrap = $$(el, '.table-wrap')[0];
    expect(wrap.scrollWidth).toBeLessThanOrEqual(wrap.clientWidth);
    expect($$(el, 'tfoot tr').map(text)).toEqual(['Total', 'Amount1,284']);
  });

  it('cards ignore it, and a place sized to its content settles', async () => {
    const el = await mount({ layout: 'cards' }, 360);
    expect(text($$(el, '.card')[0])).toContain('Owner');
    document.body.replaceChildren();
    const box = document.createElement('div');
    box.style.cssText = 'width: max-content';
    document.body.append(box);
    const inner = document.createElement('u-rich-table');
    Object.assign(inner, { layout: 'table', columns: COLUMNS, data: ROWS });
    box.append(inner);
    await settle(inner);
    const seen = new Set<string>();
    for (let i = 0; i < 5; i++) {
      seen.add(heads(inner).join());
      await new Promise((r) => requestAnimationFrame(() => r(null)));
    }
    expect([...seen]).toEqual(['Title,Amount']);
  });
});
