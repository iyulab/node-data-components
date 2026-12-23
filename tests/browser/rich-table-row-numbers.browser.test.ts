import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import '../../src/components/u-rich-table/URichTable';
import type { URichTable } from '../../src/components/u-rich-table/URichTable';

/** The row-number column (`showRowNumbers`): the order shown, across pages, and a place in the grid like its neighbours. */
let host: HTMLDivElement;
beforeEach(async () => {
  await page.viewport(1000, 700);
  host = document.createElement('div');
  host.style.width = '800px';
  document.body.append(host);
});
afterEach(() => host.remove());

const rows = (n: number, from = 0) => Array.from({ length: n }, (_, i) => ({ _id: String(from + i), name: `N${String(from + i).padStart(3, '0')}`, qty: i }));
async function mount(props: Partial<URichTable>): Promise<URichTable> {
  const el = document.createElement('u-rich-table');
  Object.assign(el, { columns: [{ key: 'name', label: 'Name', sortable: true }, { key: 'qty', label: 'Qty', type: 'number' }], showRowNumbers: true, ...props });
  host.append(el);
  await el.updateComplete;
  return el;
}
const numbers = (el: URichTable) => [...el.shadowRoot!.querySelectorAll('td.row-number-cell')].map(td => td.textContent);
const names = (el: URichTable) => [...el.shadowRoot!.querySelectorAll('td[data-col="0"]:not(.filter-row td)')].map(td => td.textContent!.trim());

describe('u-rich-table — row numbers', () => {
  it('numbers the order shown: sorting starts again from 1', async () => {
    const el = await mount({ dataMode: 'client', data: rows(4) });
    expect(numbers(el)).toEqual(['1', '2', '3', '4']);
    el.sortCriteria = [{ key: 'name', direction: 'desc' }];
    await el.updateComplete;
    expect(names(el)[0]).toBe('N003');
    expect(numbers(el)).toEqual(['1', '2', '3', '4']);
  });

  it('continues from the pages before, in both data modes; an unpaged table starts at 1', async () => {
    const client = await mount({ dataMode: 'client', data: rows(12), pageSize: 5, page: 2 });
    expect(numbers(client)).toEqual(['11', '12']);
    const server = await mount({ data: rows(3, 50), totalCount: 53, pageSize: 25, page: 2 });
    expect(numbers(server)).toEqual(['51', '52', '53']);
    const unpaged = await mount({ dataMode: 'client', data: rows(3), pageSize: 2, page: 1, unpaged: true });
    expect(numbers(unpaged)).toEqual(['1', '2', '3']);
  });

  it('every row of the table has the same number of cells', async () => {
    const el = await mount({
      dataMode: 'client', data: rows(4), selectable: true, filterable: true, addable: true, expandable: true, deletable: true, groupBy: 'name',
      detailRenderer: () => 'detail', footerData: { name: 'Total' },
      columns: [{ key: 'name', label: 'Name', filterable: true }, { key: 'qty', label: 'Qty', type: 'number', aggregate: 'sum' }],
    });
    el.shadowRoot!.querySelector<HTMLElement>('.expand-button')!.click();
    await el.updateComplete;
    const spans = [...el.shadowRoot!.querySelectorAll('tr')].map(tr => [...tr.children].reduce((n, c) => n + (c as HTMLTableCellElement).colSpan, 0));
    expect(spans.length).toBeGreaterThan(9);
    expect(new Set(spans)).toEqual(new Set([6]));
  });

  it('is a cell the arrows reach, between the check box and the expander; Enter and a click open the row', async () => {
    const el = await mount({ data: rows(2), selectable: true, expandable: true, detailRenderer: () => 'detail', columns: [{ key: 'name', label: 'Name', editable: true }] });
    const via: string[] = [];
    el.addEventListener('row-activate', e => via.push(`${e.detail.id}:${e.detail.via}`));
    el.shadowRoot!.querySelector<HTMLElement>('td[data-col="0"]')!.focus();
    const reached: string[] = [];
    for (let i = 0; i < 3; i++) {
      await userEvent.keyboard('{ArrowLeft}');
      await el.updateComplete;
      reached.push((el.shadowRoot!.activeElement as HTMLElement).className.split(' ')[0]);
    }
    expect(reached).toEqual(['expand-cell', 'row-number-cell', 'checkbox-cell']);
    await userEvent.keyboard('{ArrowRight}{Enter}');
    await userEvent.click(el.shadowRoot!.querySelectorAll<HTMLElement>('td.row-number-cell')[1]);
    expect(via).toEqual(['0:keyboard', '1:click']);
    expect(el.selectedRowIds.size).toBe(0);
  });

  it('has a name in the header, and room for the largest number whatever the page', async () => {
    const el = await mount({ data: rows(2), totalCount: 1234567, pageSize: 2, columns: [{ key: 'name', label: 'Name', minWidth: 100 }] });
    const th = el.shadowRoot!.querySelector<HTMLElement>('th.row-number-cell')!;
    expect(th.getAttribute('aria-label')).toBe('Row number');
    const first = th.getBoundingClientRect().width;
    el.page = 617282;
    await el.updateComplete;
    expect(numbers(el)[0]).toBe('1234565');
    const td = el.shadowRoot!.querySelector<HTMLElement>('td.row-number-cell')!;
    expect(td.scrollWidth).toBeLessThanOrEqual(td.clientWidth);
    expect(th.getBoundingClientRect().width).toBe(first);
  });

  it('is not there unless asked for', async () => {
    const el = await mount({ data: rows(2), showRowNumbers: false });
    expect(el.shadowRoot!.querySelector('.row-number-cell')).toBeNull();
  });
});
