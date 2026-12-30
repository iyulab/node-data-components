/// <reference types="@vitest/browser-playwright" />
import { describe, it, expect, afterEach } from 'vitest';
import { html } from 'lit';
import { page, userEvent } from 'vitest/browser';
import type { UMatrix } from '../../src/components/u-matrix/UMatrix';
import type { MatrixCellOpenDetail } from '../../src/components/u-matrix/types';
import { at, cell, COLUMNS, menu, mount, press, root, settle } from './matrix-mount';

/**
 * `u-matrix` whose cells are drawn and opened by the app — people by days, where a cell sums up a few facts.
 * NEGATIVE: with `cell-action="open"` nothing opens a list and no choice's key sets anything; without it a cell with
 * `content` still opens its choices; a table without widths of its own keeps its columns equal.
 */
afterEach(async () => {
  document.body.replaceChildren();
  await page.viewport(1000, 700);
});

const opened = (el: UMatrix) => {
  const seen: MatrixCellOpenDetail[] = [];
  el.addEventListener('cell-open', (e) => seen.push(e.detail));
  return seen;
};

describe('u-matrix — cells the app opens', () => {
  it('fires cell-open for a press, Enter and Space, and brings focus back with focusCell', async () => {
    const { el, seen } = await mount({ cellAction: 'open' });
    const opens = opened(el);
    await userEvent.click(cell(el, 'edit', 'clerk'));
    await press('{ArrowRight}{Enter}');
    await press(' ');
    expect(opens).toEqual([{ row: 'edit', column: 'clerk' }, { row: 'edit', column: 'guest' }, { row: 'edit', column: 'guest' }]);
    expect(menu(el), 'no list of choices').toBeNull();
    await press('d');
    expect(seen, 'a choice’s key sets nothing').toHaveLength(0);
    document.getElementById('after')!.focus();
    expect(await el.focusCell('edit', 'guest')).toBe(true);
    expect(at(el)).toBe('edit|guest');
  });

  it('opens in a read-only table too, and promises no menu', async () => {
    const { el } = await mount({ cellAction: 'open', readonly: true });
    const opens = opened(el), button = cell(el, 'view', 'admin');
    await userEvent.click(button);
    expect(opens).toHaveLength(1);
    expect([button.ariaHasPopup, button.ariaExpanded, button.ariaDisabled]).toEqual([null, null, null]);
  });

  it('closes an open list when the table turns to cell-open', async () => {
    const { el } = await mount();
    await userEvent.click(cell(el, 'view', 'admin'));
    await settle();
    expect(menu(el)).not.toBeNull();
    el.cellAction = 'open';
    await settle();
    expect(menu(el)).toBeNull();
  });
});

describe('u-matrix — cells the app draws', () => {
  it('shows content in place of the shape, on as many lines as it has, and names the cell with it', async () => {
    const { el } = await mount({
      cell: (_, column) => (column.id === 'admin' ? { content: '09:02\n18:10', note: 'late' }
        : column.id === 'clerk' ? { content: html`<b class="leave">Leave</b>`, name: 'On leave' }
        : column.id === 'guest' ? {} : { value: 'yes' }),
    });
    const text = cell(el, 'view', 'admin').querySelector<HTMLElement>('.content')!;
    expect(text.getBoundingClientRect().height, 'two lines').toBeGreaterThanOrEqual(32);
    expect(cell(el, 'view', 'admin').ariaLabel).toBe('Admin, View records: 09:02\n18:10, late');
    expect(cell(el, 'view', 'clerk').ariaLabel).toBe('Clerk, View records: On leave');
    expect(cell(el, 'view', 'clerk').querySelector('.glyph')).toBeNull();
    expect(cell(el, 'view', 'guest').ariaLabel, 'nothing to say').toBe('Guest, View records');
    expect(cell(el, 'view', 'auditor').querySelector('.glyph'), 'a shape still').not.toBeNull();
    await userEvent.click(cell(el, 'view', 'admin'));
    await settle();
    expect(menu(el), 'its choices still open').not.toBeNull();
  });

  it('styles content with the app’s sheets, and keeps its own', async () => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync('.leave { color: rgb(1, 2, 3); }');
    const { el } = await mount({ cell: () => ({ content: html`<b class="leave">Leave</b>`, name: 'On leave' }), stylesheets: [sheet] });
    const leave = () => getComputedStyle(cell(el, 'view', 'admin').querySelector('.leave')!).color;
    expect(leave()).toBe('rgb(1, 2, 3)');
    expect(getComputedStyle(cell(el, 'view', 'admin')).position).toBe('relative');
    el.stylesheets = [];
    await el.updateComplete;
    expect(leave()).not.toBe('rgb(1, 2, 3)');
    expect(getComputedStyle(cell(el, 'view', 'admin')).position).toBe('relative');
  });

  it('fades a cell or a whole row, and shows the one in focus in full', async () => {
    const rows = [{ id: 'a', label: 'Ada' }, { id: 'b', label: 'Ben', faded: true }];
    const { el } = await mount({ rows, cell: (row, column) => ({ value: 'yes', faded: row.id === 'a' && column.id === 'clerk' }) });
    await userEvent.hover(document.getElementById('before')!);
    const strength = (r: string, c: string) => getComputedStyle(cell(el, r, c)).opacity;
    expect([strength('a', 'admin'), strength('a', 'clerk'), strength('b', 'admin')]).toEqual(['1', '0.65', '0.65']);
    await el.focusCell('b', 'admin');
    await press('{ArrowRight}');
    expect(strength('b', 'clerk')).toBe('1');
  });
});

describe('u-matrix — columns that differ', () => {
  const days = Array.from({ length: 31 }, (_, i) => ({ id: `d${i + 1}`, label: String(i + 1), ...(i % 7 > 4 ? { width: '24px', shaded: true } : {}), ...(i === 9 ? { now: true } : {}) }));
  const width = (el: UMatrix, i: number) => root(el).querySelectorAll<HTMLElement>('thead th')[i + 1].getBoundingClientRect().width;

  it('gives a column its own width, and the table scrolls no further than the widths add up to', async () => {
    const { el } = await mount({ columns: days });
    expect(width(el, 5)).toBe(24);
    expect(width(el, 0)).toBe(92);
    const own = days.filter((d) => d.width).length;
    expect(root(el).querySelector('table')!.offsetWidth).toBe(220 + own * 24 + (31 - own) * 92);
  });

  it('keeps columns equal without widths, and drops a width where one column is shown', async () => {
    const { el } = await mount();
    expect(new Set(COLUMNS.map((_, i) => width(el, i))).size).toBe(1);
    el.remove();
    const narrow = (await mount({ columns: days, singleBelow: 600 }, 390)).el;
    expect(cell(narrow, 'view', 'd1').getBoundingClientRect().width).toBeGreaterThan(100);
  });

  it('shades a column and marks the one for now, to the eye and to a screen reader', async () => {
    const { el } = await mount({ columns: days });
    const heads = [...root(el).querySelectorAll('thead th')].slice(1);
    expect(heads.map((h) => h.getAttribute('aria-current')).filter(Boolean)).toEqual(['true']);
    expect(heads[9].getAttribute('aria-current')).toBe('true');
    const face = (d: string) => getComputedStyle(cell(el, 'view', d).closest('td')!).backgroundColor;
    expect(face('d6')).not.toBe(face('d1'));
  });
});
