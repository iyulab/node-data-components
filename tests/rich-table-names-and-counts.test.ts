// @vitest-environment happy-dom
import { describe, it, afterEach, expect, vi } from 'vitest';
import { html, nothing } from 'lit';
import '../src/components/u-rich-table/URichTable';
import type { URichTable } from '../src/components/u-rich-table/URichTable';
import type { ColumnDef } from '../src/components/u-rich-table/types';

/**
 * What a test, a walkthrough or an assistive technology reads off the table: the name of the actions column, the column
 * key of each cell, app attributes on a row, the count of a list that does not page, and which card lines stand.
 */

const mount = async (props: Partial<URichTable>) => {
  const el = document.createElement('u-rich-table') as URichTable;
  Object.assign(el, props);
  document.body.appendChild(el);
  await el.updateComplete;
  return el;
};

const rows = (n: number) => Array.from({ length: n }, (_, i) => ({ _id: `r${i}`, name: `n${i}`, amount: i, status: i % 2 ? 'open' : 'done' }));
const columns: ColumnDef[] = [{ key: 'name', label: 'Name' }, { key: 'amount', label: 'Amount', aggregate: 'sum' }];

afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('u-rich-table — the actions column header has a name', () => {
  it('without actions-label: no text, an accessible name from the locale', async () => {
    const el = await mount({ columns, data: rows(1), deletable: true });
    const th = el.shadowRoot!.querySelector('thead th.actions-cell')!;
    expect(th.textContent!.trim()).toBe('');
    expect(th.getAttribute('aria-label')).toBe('Actions');
  });

  it('with actions-label: the text shows and is the name', async () => {
    const el = await mount({ columns, data: rows(1), deletable: true, actionsLabel: 'Manage' });
    const th = el.shadowRoot!.querySelector('thead th.actions-cell')!;
    expect(th.textContent!.trim()).toBe('Manage');
    expect(th.hasAttribute('aria-label')).toBe(false);
  });
});

describe('u-rich-table — cells name their column key', () => {
  it('header, body and footer cells carry data-col-key; the selection and action cells do not', async () => {
    const el = await mount({ columns, data: rows(2), dataMode: 'client', selectable: true, deletable: true });
    const root = el.shadowRoot!;
    expect([...root.querySelectorAll('thead th[data-col-key]')].map(th => th.getAttribute('data-col-key'))).toEqual(['name', 'amount']);
    expect([...root.querySelectorAll('tbody tr')[1].querySelectorAll('td[data-col-key]')].map(td => td.getAttribute('data-col-key'))).toEqual(['name', 'amount']);
    expect(root.querySelector('tfoot [data-col-key="amount"]')!.textContent!.trim()).toBe('1');
    expect(root.querySelector('.checkbox-cell[data-col-key], .actions-cell[data-col-key]')).toBeNull();
  });
});

describe('u-rich-table — rowAttributes', () => {
  it('puts data-* attributes on the row and follows the row when it changes', async () => {
    const data = rows(2);
    const el = await mount({ columns, data, rowAttributes: (row) => ({ 'data-status': String(row.status) }) });
    const tr = () => el.shadowRoot!.querySelectorAll('tbody tr')[0];
    expect(tr().getAttribute('data-status')).toBe('done');

    el.rowAttributes = (row) => ({ 'data-name': String(row.name) });
    await el.updateComplete;
    expect(tr().hasAttribute('data-status')).toBe(false);
    expect(tr().getAttribute('data-name')).toBe('n0');
  });

  it('ignores names that are not data-* or that the table sets itself, with a warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const el = await mount({
      columns, data: rows(1),
      rowAttributes: () => ({ class: 'x', 'aria-label': 'x', 'data-row-key': 'x', 'data-col': '9', 'data-code': 'A1' }),
    });
    const tr = el.shadowRoot!.querySelector('tbody tr')!;
    expect(tr.getAttribute('data-code')).toBe('A1');
    expect(tr.getAttribute('data-row-key')).toBe('r0');
    expect(tr.hasAttribute('aria-label')).toBe(false);
    expect(tr.hasAttribute('data-col')).toBe(false);
    expect(tr.className).not.toContain('x');
    expect(warn).toHaveBeenCalled();
  });

  it('puts them on the card too', async () => {
    const el = await mount({ columns, data: rows(1), layout: 'cards', rowAttributes: () => ({ 'data-code': 'A1' }) });
    expect(el.shadowRoot!.querySelector('li.card')!.getAttribute('data-code')).toBe('A1');
  });
});

describe('u-rich-table — unpaged', () => {
  it('shows every row and only the count, without page buttons', async () => {
    const el = await mount({ columns, data: rows(30), dataMode: 'client', pageSize: 25, unpaged: true });
    const root = el.shadowRoot!;
    expect(root.querySelectorAll('tbody tr').length).toBe(30);
    expect(root.querySelector('u-pagination')).toBeNull();
    expect(root.querySelector('[part="count-summary"]')!.textContent!.trim()).toBe('30 in total');
  });

  it('counts the filtered rows; hide-pagination still draws no line', async () => {
    const el = await mount({ columns, data: rows(30), dataMode: 'client', unpaged: true, hidePagination: true });
    expect(el.shadowRoot!.querySelector('[part="count-summary"]')).toBeNull();
  });

  it('paged tables keep the pager', async () => {
    const el = await mount({ columns, data: rows(30), dataMode: 'client', pageSize: 25 });
    expect(el.shadowRoot!.querySelectorAll('tbody tr').length).toBe(25);
    expect(el.shadowRoot!.querySelector('u-pagination')).not.toBeNull();
  });
});

describe('u-rich-table — card lines', () => {
  const labels = (el: URichTable) => [...el.shadowRoot!.querySelectorAll('li.card')[0].querySelectorAll('.card-field dt')].map(dt => dt.textContent);

  it('a render that returns nothing leaves its line out; card: always keeps it', async () => {
    const el = await mount({
      layout: 'cards',
      data: [{ _id: 'a', name: 'x', flags: [], note: null }],
      columns: [
        { key: 'name', label: 'Name' },
        { key: 'flags', label: 'Flags', render: (v) => (Array.isArray(v) && v.length ? html`<b>${v.length}</b>` : nothing) },
        { key: 'note', label: 'Note', render: (v) => (v ? String(v) : '') },
        { key: 'kept', label: 'Kept', card: 'always', render: () => nothing },
      ],
    });
    expect(labels(el)).toEqual(['Kept']);
  });

  it('an empty array is an empty value', async () => {
    const el = await mount({ layout: 'cards', data: [{ _id: 'a', name: 'x', tags: [] }], columns: [{ key: 'name', label: 'Name' }, { key: 'tags', label: 'Tags' }] });
    expect(labels(el)).toEqual([]);
  });

  it('cardLabel names the line in a card; the header keeps label', async () => {
    const el = await mount({
      layout: 'cards',
      data: [{ _id: 'a', name: 'x', km: 12 }],
      columns: [{ key: 'name', label: 'Name' }, { key: 'km', label: 'Before departure → after arrival km', cardLabel: 'km' }],
    });
    expect(labels(el)).toEqual(['km']);
  });
});
