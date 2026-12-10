import { describe, it, expect, afterEach } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../../src/components/u-rich-table/URichTable';
import { axTree } from './ax';

/**
 * `groupBy` in a real browser: the heading rows sit between data rows, but the grid's keyboard model walks data cells
 * only — ArrowDown from the last row of a group lands on the first row of the next — and the accessibility tree names
 * each heading as a row header spanning the row.
 */

type Table = HTMLElement & {
  columns: Record<string, unknown>[];
  data: Record<string, unknown>[];
  dataMode: 'client' | 'server';
  groupBy?: string;
  layout: 'auto' | 'table' | 'cards';
  updateComplete: Promise<unknown>;
};

let table: Table;
afterEach(() => document.body.replaceChildren());

async function mount() {
  const before = document.createElement('button');
  before.textContent = 'before';
  table = document.createElement('u-rich-table') as unknown as Table;
  table.setAttribute('aria-label', 'Loans');
  table.layout = 'table';
  table.dataMode = 'client';
  table.groupBy = 'kind';
  table.columns = [
    { key: 'title', label: 'Title' },
    { key: 'kind', label: 'Kind' },
  ];
  table.data = [
    { _id: '1', title: 'Alpha', kind: 'Reference' },
    { _id: '2', title: 'Bravo', kind: 'General' },
    { _id: '3', title: 'Charlie', kind: 'Reference' },
  ];
  document.body.append(before, table);
  await table.updateComplete;
  return before;
}

const settle = async () => {
  await table.updateComplete;
  await new Promise((r) => setTimeout(r, 30));
};
const focusedTitle = () => {
  const el = table.shadowRoot!.activeElement as HTMLElement | null;
  if (!el?.hasAttribute('data-cell')) return el?.localName ?? null;
  return el.closest('tr')!.querySelector('[data-cell][data-col="0"]')!.textContent!.trim();
};

describe('u-rich-table groupBy — keyboard and accessibility', () => {
  it('ArrowDown crosses a group heading to the next group\'s first row', async () => {
    const before = await mount();
    before.focus();
    await userEvent.tab();
    await settle();
    expect(focusedTitle()).toBe('Alpha');
    await userEvent.keyboard('{ArrowDown}');
    await settle();
    expect(focusedTitle()).toBe('Charlie');
    await userEvent.keyboard('{ArrowDown}');
    await settle();
    expect(focusedTitle(), 'past the «General» heading').toBe('Bravo');
    await userEvent.keyboard('{ArrowUp}');
    await settle();
    expect(focusedTitle()).toBe('Charlie');
  });

  it('each heading is a row header named by its value and count', async () => {
    await mount();
    const headers = (await axTree())
      .filter((n) => !n.ignored && n.role?.value === 'rowheader')
      .map((n) => n.name?.value);
    expect(headers).toEqual(['Reference (2)', 'General (1)']);
  });
});
