import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../../src/components/u-rich-table/URichTable.js';
import type { URichTable } from '../../src/components/u-rich-table/URichTable.js';
import type { RowAction } from '../../src/components/u-rich-table/types.js';

/** A row and its actions can be pointed at from outside: `data-row-key` · `data-action`; and `danger` · `row-actions-menu`. */

const ACTIONS: RowAction[] = [
  { event: 'row-remove', label: 'Remove', danger: true, show: row => row.stage === 'draft' },
  { event: 'row-edit', label: 'Edit' },
  { event: 'row-copy', label: 'Copy' },
];
const DATA = [{ code: 'A-1', stage: 'draft' }, { code: 'A-2', stage: 'sent' }];

const mount = async (props: Partial<URichTable>): Promise<URichTable> => {
  const el = document.createElement('u-rich-table') as URichTable;
  Object.assign(el, {
    columns: [{ key: 'code', label: 'Code' }, { key: 'stage', label: 'Stage' }],
    data: DATA, rowKey: 'code', layout: 'table',
  }, props);
  document.body.append(el);
  await el.updateComplete;
  return el;
};
const all = (root: ParentNode, selector: string) => [...root.querySelectorAll<HTMLElement>(selector)];
const menu = (el: URichTable, key: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[data-row-key="${key}"] u-menu-button`)!;
/** The menu as a reader meets it: labels, and `—` for a divider. */
const entries = (m: HTMLElement) =>
  all(m, 'u-menu-item, u-divider').map(n => (n.localName === 'u-divider' ? '—' : n.textContent!.trim()));

afterEach(() => { document.body.replaceChildren(); });

describe('u-rich-table row identity', () => {
  it('names each row and card by its key, and a keyless row not at all', async () => {
    const el = await mount({});
    const keys = () => all(el.shadowRoot!, '[data-row-key]').map(n => `${n.localName}:${n.dataset.rowKey}`);
    expect(keys()).toEqual(['tr:A-1', 'tr:A-2']);
    el.layout = 'cards';
    await el.updateComplete;
    expect(keys()).toEqual(['li:A-1', 'li:A-2']);
    el.rowKey = 'nothing';
    await el.updateComplete;
    expect(keys()).toEqual([]);
  });

  it('names each action by its event, as a button and as a menu item', async () => {
    const el = await mount({ rowActions: ACTIONS, deletable: true });
    const names = (key: string) =>
      all(el.shadowRoot!, `[data-row-key="${key}"] [data-action]`).map(n => n.dataset.action);
    expect(names('A-1')).toEqual(['row-remove', 'row-edit', 'row-copy', 'row-delete']);
    expect(all(el.shadowRoot!, 'u-menu-button')).toHaveLength(0);
    el.rowActionsMenu = true;
    await el.updateComplete;
    expect(names('A-1')).toEqual(['row-edit', 'row-copy', 'row-remove', 'row-delete']);
    expect(menu(el, 'A-1').querySelector('[part="row-more"]')).not.toBeNull();
  });

  it('puts dangerous actions last behind one divider, with the built-in delete', async () => {
    const el = await mount({ rowActions: ACTIONS, deletable: true, rowActionsMenu: true });
    const builtIn = entries(menu(el, 'A-1')).at(-1)!;
    expect(entries(menu(el, 'A-1'))).toEqual(['Edit', 'Copy', '—', 'Remove', builtIn]);
    expect(entries(menu(el, 'A-2'))).toEqual(['Edit', 'Copy', '—', builtIn]);
    el.deletable = false;
    await el.updateComplete;
    expect(entries(menu(el, 'A-2'))).toEqual(['Edit', 'Copy']);
    el.rowActions = [ACTIONS[0]];
    await el.updateComplete;
    expect(entries(menu(el, 'A-1'))).toEqual(['Remove']);
  });

  it('runs the action that was picked, though the menu shows another order', async () => {
    const el = await mount({ rowActions: ACTIONS, rowActionsMenu: true });
    const seen: string[] = [];
    for (const { event } of ACTIONS) {
      el.addEventListener(event, e => seen.push(`${event}:${(e as CustomEvent).detail.row.code}`));
    }
    for (const action of ['row-remove', 'row-edit']) {
      const m = menu(el, 'A-1');
      await userEvent.click(m.querySelector('.row-more')!);
      await userEvent.click(m.querySelector(`[data-action="${action}"]`)!);
    }
    expect(seen).toEqual(['row-remove:A-1', 'row-edit:A-1']);
  });

  it('draws a dangerous action in the danger colour, as a text button and in the menu', async () => {
    const el = await mount({
      rowActions: [{ ...ACTIONS[0], primary: true, show: undefined }, ACTIONS[1], { ...ACTIONS[2], danger: true }],
    });
    el.style.setProperty('--u-danger-color-strong', 'rgb(1, 2, 3)');
    const color = (action: string) =>
      getComputedStyle(el.shadowRoot!.querySelector(`[data-action="${action}"]`)!).color;
    expect(color('row-remove')).toBe('rgb(1, 2, 3)');
    expect(color('row-copy')).toBe('rgb(1, 2, 3)');
    expect(color('row-edit')).not.toBe('rgb(1, 2, 3)');
  });
});
