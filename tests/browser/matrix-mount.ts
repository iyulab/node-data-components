import { page, userEvent } from 'vitest/browser';
import '../../src/components/u-matrix/UMatrix';
import type { UMatrix } from '../../src/components/u-matrix/UMatrix';
import type { MatrixCell, MatrixCellChangeDetail } from '../../src/components/u-matrix/types';

export const CHOICES = [
  { value: 'yes', label: 'Allowed', glyph: 'check' as const, key: 'A' },
  { value: 'ask', label: 'With approval', glyph: 'half' as const, key: 'P', hint: 'A second person approves' },
  { value: 'no', label: 'Denied', glyph: 'dash' as const, key: 'D' },
];
export const COLUMNS = ['Admin', 'Clerk', 'Guest', 'Auditor'].map((label) => ({ id: label.toLowerCase(), label, notes: ['3 people'] }));
export const ROWS = [
  { id: 'view', label: 'View records', group: 'Records' },
  { id: 'edit', label: 'Edit records', group: 'Records', hint: 'Also creates them' },
  { id: 'map', label: 'View the map', group: 'Storage' },
  { id: 'move', label: 'Move boxes', group: 'Storage' },
];

export interface Host { el: UMatrix; values: Record<string, MatrixCell>; seen: MatrixCellChangeDetail[] }

/** A small app around the table: it holds the values and gives `cell` again on every change. */
export async function mount(over: Partial<UMatrix> = {}, width = 900, height?: number): Promise<Host> {
  await page.viewport(1000, 700);
  const before = document.createElement('button');
  before.id = 'before';
  before.textContent = 'before';
  const after = before.cloneNode(true) as HTMLElement;
  after.id = 'after';
  const el = document.createElement('u-matrix');
  el.style.width = `${width}px`;
  if (height) el.style.height = `${height}px`;
  const values: Host['values'] = { 'edit|guest': { value: 'no' }, 'view|clerk': { value: 'yes', inherited: true, picked: 'inherit', note: 'inherited from Guest' } };
  const give = () => { el.cell = (row, column) => values[`${row.id}|${column.id}`] ?? { value: 'yes' }; };
  const seen: MatrixCellChangeDetail[] = [];
  el.label = 'Permissions';
  el.corner = 'Capability';
  el.columns = COLUMNS;
  el.rows = ROWS;
  el.choices = CHOICES;
  el.moreChoices = (_, column) => (column.id === 'clerk' ? [{ value: 'inherit', label: 'Inherit from Guest', glyph: 'check', key: ['I', 'Delete'] }] : []);
  give();
  el.addEventListener('cell-change', (e) => {
    seen.push(e.detail);
    values[`${e.detail.row}|${e.detail.column}`] = { value: e.detail.value === 'inherit' ? 'yes' : e.detail.value, mark: 'changed', was: 'yes', note: 'in draft' };
    give();
  });
  Object.assign(el, over);
  document.body.append(before, el, after);
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 60));
  return { el, values, seen };
}

export const root = (el: UMatrix) => el.shadowRoot!;
export const cell = (el: UMatrix, row: string, column: string) => root(el).querySelector<HTMLElement>(`.cell[data-row="${row}"][data-column="${column}"]`)!;
export const at = (el: UMatrix) => {
  const a = root(el).activeElement as HTMLElement | null;
  return a?.dataset.row ? `${a.dataset.row}|${a.dataset.column}` : a?.textContent?.trim() ?? null;
};
export const settle = () => new Promise((r) => setTimeout(r, 60));
export const press = async (keys: string) => { await userEvent.keyboard(keys); await settle(); };
export const menu = (el: UMatrix) => root(el).querySelector<HTMLElement>('.choices');
