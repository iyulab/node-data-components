// @vitest-environment happy-dom
import { describe, it, afterEach, expect } from 'vitest';
import { nothing } from 'lit';
import '../src/components/u-rich-table/URichTable';
import { groupRows } from '../src/components/u-rich-table/utils/client-data';
import type { RichTableGroup } from '../src/components/u-rich-table/types';

/**
 * `groupBy` — rows grouped by one column's value, a heading row before each group (value and row count).
 * Client mode brings a group's rows together before paging and counts the whole group; server mode keeps the host's
 * order and starts a group wherever the value changes. Without `groupBy` nothing changes (NEGATIVE).
 */

type Table = HTMLElement & {
  columns: Record<string, unknown>[];
  data: Record<string, unknown>[];
  dataMode: 'client' | 'server';
  pageSize: number;
  page: number;
  groupBy?: string;
  groupOrder: 'first' | 'value';
  groupRenderer?: (group: RichTableGroup) => string | null | undefined | typeof nothing;
  sortCriteria: { key: string; direction: 'asc' | 'desc' }[];
  layout: 'auto' | 'table' | 'cards';
  updateComplete: Promise<unknown>;
};

const COLUMNS = [
  { key: 'title', label: 'Title' },
  {
    key: 'kind', label: 'Kind', type: 'select',
    options: [{ value: 'gen', label: 'General' }, { value: 'ref', label: 'Reference' }, { value: 'mag', label: 'Magazine' }],
  },
  { key: 'qty', label: 'Qty', type: 'number' },
];
/** Scanned one by one — the kinds interleave, as a barcode loop adds them. */
const ROWS = [
  { _id: '1', title: 'Alpha', kind: 'ref', qty: 1 },
  { _id: '2', title: 'Bravo', kind: 'gen', qty: 2 },
  { _id: '3', title: 'Charlie', kind: 'ref', qty: 3 },
  { _id: '4', title: 'Delta', kind: 'mag', qty: 4 },
  { _id: '5', title: 'Echo', kind: 'gen', qty: 5 },
];

afterEach(() => { document.body.replaceChildren(); });

const mount = async (props: Partial<Table> = {}) => {
  const el = document.createElement('u-rich-table') as unknown as Table;
  el.layout = 'table';
  el.columns = COLUMNS;
  el.data = ROWS;
  Object.assign(el, props);
  document.body.appendChild(el);
  await el.updateComplete;
  return el;
};

/** The body read top to bottom: `# heading` for a group row, the title for a data row. */
const body = (el: Table) => [...el.shadowRoot!.querySelectorAll('tbody tr')].map(tr =>
  tr.classList.contains('group-row')
    ? `# ${tr.textContent!.replace(/\s+/g, ' ').trim()}`
    : tr.querySelector('[data-cell][data-col="0"]')!.textContent!.trim());

describe('groupRows (client mode)', () => {
  const titles = (groups: Record<string, unknown>[][]) => groups.map(g => g.map(r => r.title));

  it('brings rows of one value together, groups in order of first appearance', () => {
    expect(titles(groupRows(ROWS, 'kind', 'first', COLUMNS as never))).toEqual([['Alpha', 'Charlie'], ['Bravo', 'Echo'], ['Delta']]);
  });

  it('orders groups by value with `value`, empty values last', () => {
    const rows = [...ROWS, { _id: '6', title: 'Foxtrot', kind: null }];
    expect(titles(groupRows(rows, 'kind', 'value', COLUMNS as never))).toEqual([['Bravo', 'Echo'], ['Delta'], ['Alpha', 'Charlie'], ['Foxtrot']]);
  });

  it('orders numbers as numbers with `value`', () => {
    const rows = [{ n: 10 }, { n: 9 }, { n: 100 }];
    expect(groupRows(rows, 'n', 'value', [{ key: 'n', label: 'N', type: 'number' }]).map(g => g[0].n)).toEqual([9, 10, 100]);
  });
});

describe('u-rich-table groupBy', () => {
  it('without groupBy draws no heading rows (NEGATIVE)', async () => {
    const el = await mount({ dataMode: 'client' });
    expect(body(el)).toEqual(['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo']);
  });

  it('client mode: a heading before each group names the option label and counts the rows', async () => {
    const el = await mount({ dataMode: 'client', groupBy: 'kind' });
    expect(body(el)).toEqual(['# Reference (2)', 'Alpha', 'Charlie', '# General (2)', 'Bravo', 'Echo', '# Magazine (1)', 'Delta']);
  });

  it('client mode: a row added later joins its group and the count follows', async () => {
    const el = await mount({ dataMode: 'client', groupBy: 'kind' });
    el.data = [...ROWS, { _id: '6', title: 'Foxtrot', kind: 'mag', qty: 6 }];
    await el.updateComplete;
    expect(body(el)).toEqual(['# Reference (2)', 'Alpha', 'Charlie', '# General (2)', 'Bravo', 'Echo', '# Magazine (2)', 'Delta', 'Foxtrot']);
  });

  it('client mode: groups follow the sort when ordered by first appearance; rows inside keep the sort', async () => {
    const el = await mount({ dataMode: 'client', groupBy: 'kind', sortCriteria: [{ key: 'qty', direction: 'desc' }] });
    expect(body(el)).toEqual(['# General (2)', 'Echo', 'Bravo', '# Magazine (1)', 'Delta', '# Reference (2)', 'Charlie', 'Alpha']);
  });

  it('client mode: groupOrder="value" orders the groups by value', async () => {
    const el = await mount({ dataMode: 'client', groupBy: 'kind', groupOrder: 'value' });
    expect(body(el)).toEqual(['# General (2)', 'Bravo', 'Echo', '# Magazine (1)', 'Delta', '# Reference (2)', 'Alpha', 'Charlie']);
  });

  it('client mode: grouping happens before paging and a heading counts the whole group', async () => {
    const el = await mount({ dataMode: 'client', groupBy: 'kind', pageSize: 3, page: 1 });
    expect(body(el)).toEqual(['# General (2)', 'Echo', '# Magazine (1)', 'Delta']);
  });

  it('server mode: rows stay in the given order and a group starts where the value changes', async () => {
    const el = await mount({ groupBy: 'kind' });
    expect(body(el)).toEqual([
      '# Reference (1)', 'Alpha', '# General (1)', 'Bravo', '# Reference (1)', 'Charlie', '# Magazine (1)', 'Delta', '# General (1)', 'Echo',
    ]);
  });

  it('groupRenderer draws the heading — it gets the group\'s value, rows and count', async () => {
    const seen: RichTableGroup[] = [];
    const el = await mount({
      dataMode: 'client', groupBy: 'kind',
      groupRenderer: (g) => { seen.push(g); return `${String(g.value)}: ${g.rows.reduce((n, r) => n + Number(r.qty), 0)}`; },
    });
    expect(body(el)).toEqual(['# ref: 4', 'Alpha', 'Charlie', '# gen: 7', 'Bravo', 'Echo', '# mag: 4', 'Delta']);
    expect(seen.map(g => [g.key, g.value, g.count])).toEqual([['kind', 'ref', 2], ['kind', 'gen', 2], ['kind', 'mag', 1]]);
  });

  it.each([['nothing', nothing], ['null', null], ['undefined', undefined], ['an empty string', '']])(
    'a group whose groupRenderer returns %s has no heading, in the table and in cards', async (_, empty) => {
      for (const layout of ['table', 'cards'] as const) {
        const t = document.createElement('u-rich-table') as unknown as Table;
        t.layout = layout;
        t.columns = COLUMNS;
        t.data = ROWS;
        t.groupBy = 'kind';
        t.groupRenderer = (g) => (g.value === 'gen' ? 'a gap' : (empty as typeof nothing | null));
        document.body.append(t);
        await t.updateComplete;
        const headings = [...t.shadowRoot!.querySelectorAll('.group-row, .group-heading')];
        expect(headings.map((h) => h.textContent!.trim()), layout).toEqual(['a gap', 'a gap']);
        expect(t.shadowRoot!.querySelectorAll(layout === 'table' ? 'tbody tr:not(.group-row)' : '.card').length).toBe(ROWS.length);
      }
    });

  it('the heading spans the whole row and is not a keyboard cell', async () => {
    const el = await mount({ dataMode: 'client', groupBy: 'kind' });
    const th = el.shadowRoot!.querySelector('tr.group-row > th')!;
    const dataCells = el.shadowRoot!.querySelector('tbody tr:not(.group-row)')!.children.length;
    expect(th.getAttribute('colspan')).toBe(String(dataCells));
    expect(th.hasAttribute('data-cell')).toBe(false);
    expect(th.getAttribute('scope')).toBe('rowgroup');
  });

  it('cards: a heading item before each group', async () => {
    const el = await mount({ dataMode: 'client', groupBy: 'kind', layout: 'cards' });
    const items = [...el.shadowRoot!.querySelectorAll('ul.cards > li')].map(li =>
      li.classList.contains('group-heading') ? `# ${li.textContent!.replace(/\s+/g, ' ').trim()}` : li.querySelector('.card-title')!.textContent!.trim());
    expect(items).toEqual(['# Reference (2)', 'Alpha', 'Charlie', '# General (2)', 'Bravo', 'Echo', '# Magazine (1)', 'Delta']);
  });
});
