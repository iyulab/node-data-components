import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { userEvent } from 'vitest/browser';
import { Locale } from '@iyulab/components/dist/utilities/Locale.js';
import '../../src/components/u-rich-table/URichTable';
import type { ColumnDef } from '../../src/components/u-rich-table/types';

/**
 * A `select` column edits with the browser's `<select>`. The chosen option is the cell's new value:
 * choosing one confirms the edit and reports it once through `row-update`, a value the validator
 * rejects keeps the editor open and says why, and a cell whose value matches no option starts with
 * nothing chosen — so that every option, the first one included, can be picked.
 */
type Table = HTMLElement & {
  columns: ColumnDef[];
  data: Record<string, unknown>[];
  updateComplete: Promise<unknown>;
};

let table: Table;
const updates: { field: string; value: unknown; oldValue: unknown }[] = [];
const options = [{ value: '1', label: 'Yes' }, { value: '0', label: 'No' }];

beforeEach(() => {
  Locale.set('en');
  updates.length = 0;
});
afterEach(() => document.body.replaceChildren());

const settle = async () => {
  await table.updateComplete;
  await new Promise((r) => setTimeout(r, 60));
};
const cell = (r: number) => table.shadowRoot!.querySelector<HTMLElement>(`td[data-cell][data-row="${r}"][data-col="0"]`)!;
const editor = () => table.shadowRoot!.querySelector<HTMLSelectElement>('select.cell-edit-input');
const error = () => table.shadowRoot!.querySelector('.validation-error')?.textContent?.trim();

async function editing(value: unknown, column: Partial<ColumnDef> = {}) {
  table = document.createElement('u-rich-table') as Table;
  table.setAttribute('layout', 'table'); // the test window (414px) is phone-wide: `auto` would draw cards
  table.columns = [{ key: 'on', label: 'On', type: 'select', editable: true, options, ...column }];
  table.data = [{ _id: 'r0', on: value }, { _id: 'r1', on: '1' }];
  table.addEventListener('row-update', (e) => updates.push((e as CustomEvent).detail));
  const outside = document.createElement('button');
  outside.textContent = 'outside';
  document.body.append(table, outside);
  await table.updateComplete;
  // Dispatched on the cell itself: an empty cell has no content for a locator-driven click to aim at.
  cell(0).dispatchEvent(new MouseEvent('dblclick', { bubbles: true, composed: true }));
  await settle();
  expect(editor(), 'select editor').not.toBeNull();
}

describe('URichTable — select cell editor', () => {
  it('reports the chosen option once and closes the editor', async () => {
    await editing('1');
    expect(editor()!.value).toBe('1');
    await userEvent.selectOptions(editor()!, '0');
    await settle();
    expect(updates).toEqual([expect.objectContaining({ field: 'on', value: '0', oldValue: '1' })]);
    expect(editor(), 'editor closed').toBeNull();
  });

  it('keeps a rejected choice in the editor with the reason, and Enter checks that choice again', async () => {
    await editing('1', { validator: (v: unknown) => (v === '0' ? 'No is not allowed' : null) });
    await userEvent.selectOptions(editor()!, '0');
    await settle();
    expect(updates).toEqual([]);
    expect(editor()?.value, 'the choice is still shown').toBe('0');
    expect(error()).toBe('No is not allowed');
    expect(editor()!.getAttribute('aria-invalid')).toBe('true');
    editor()!.focus();
    await userEvent.keyboard('{Enter}');
    await settle();
    expect(updates).toEqual([]);
    expect(error()).toBe('No is not allowed');
  });

  it('starts with nothing chosen on an empty cell, so the first option can be picked', async () => {
    await editing(null);
    expect(editor()!.value).toBe('');
    await userEvent.selectOptions(editor()!, '1');
    await settle();
    expect(updates).toEqual([expect.objectContaining({ field: 'on', value: '1', oldValue: null })]);
  });

  it('closes the editor when focus leaves it without a choice', async () => {
    await editing('1');
    await userEvent.click(document.querySelector('button')!);
    await settle();
    expect(editor(), 'editor closed').toBeNull();
    expect(updates).toEqual([]);
  });

  it('NEGATIVE Enter or leaving an untouched editor on an empty cell changes nothing', async () => {
    await editing(null);
    editor()!.focus();
    await userEvent.keyboard('{Enter}');
    await settle();
    await userEvent.click(document.querySelector('button')!);
    await settle();
    expect(updates).toEqual([]);
  });

  it('NEGATIVE leaving an untouched editor on a number cell does not rewrite it as text', async () => {
    await editing(0);
    expect(editor()!.value).toBe('0');
    editor()!.focus();
    await userEvent.keyboard('{Enter}');
    await settle();
    await userEvent.click(document.querySelector('button')!);
    await settle();
    expect(updates).toEqual([]);
  });

  it('NEGATIVE Escape cancels without reporting', async () => {
    await editing('1');
    editor()!.focus();
    await userEvent.keyboard('{Escape}');
    await settle();
    expect(editor()).toBeNull();
    expect(updates).toEqual([]);
  });
});
