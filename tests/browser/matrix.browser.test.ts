/// <reference types="@vitest/browser-playwright" />
import { describe, it, expect, afterEach, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import type { UMatrix } from '../../src/components/u-matrix/UMatrix';
import { at, cell, COLUMNS, menu, mount, press, root, ROWS, settle } from './matrix-mount';
import { pressTab } from './tab';

/**
 * `u-matrix` — a table whose cells are what is edited. Where focus goes, and what is on top of what while the table scrolls,
 * are read from real keys and hit tests (what a screen reader is told: `matrix-accessibility-tree`).
 * NEGATIVE: the value already there fires nothing; a read-only table opens nothing; a letter that is no choice's key and
 * a letter with Ctrl are left alone; a table of two columns is never cut down to one.
 */
afterEach(async () => {
  document.body.replaceChildren();
  document.documentElement.removeAttribute('dir');
  await page.viewport(1000, 700);
});

describe('u-matrix — the keyboard', () => {
  it('is one Tab stop, and the arrows go through cells, group headings and column headers', async () => {
    const { el } = await mount({ selectableColumns: true });
    document.getElementById('before')!.focus();
    await pressTab();
    expect(at(el)).toBe('view|admin');
    await press('{ArrowRight}{ArrowRight}');
    expect(at(el)).toBe('view|guest');
    await press('{ArrowDown}');
    expect(at(el)).toBe('edit|guest');
    await press('{ArrowDown}');
    expect(at(el)).toContain('Storage');
    await press('{ArrowDown}');
    expect(at(el), 'the column is kept across a heading').toBe('map|guest');
    await press('{Control>}{Home}{/Control}{ArrowRight}');
    expect(at(el)).toContain('Clerk');
    await press('{End}');
    expect(at(el)).toContain('Auditor');
    await press('{Control>}{End}{/Control}');
    expect(at(el)).toBe('move|auditor');
    await press('{ArrowDown}{ArrowRight}');
    expect(at(el), 'the edges hold').toBe('move|auditor');
    await pressTab();
    expect(document.activeElement?.id).toBe('after');
    await pressTab({ shift: true });
    expect(at(el), 'coming back finds the same cell').toBe('move|auditor');
  });

  it('goes the other way right to left', async () => {
    document.documentElement.dir = 'rtl';
    const { el } = await mount();
    await el.focusCell('view', 'clerk');
    await press('{ArrowLeft}');
    expect(at(el)).toBe('view|guest');
  });

  it('sets a cell with a choice’s key, keeps focus there and says the new value', async () => {
    const { el, seen } = await mount();
    await el.focusCell('view', 'admin');
    await press('d');
    expect(seen).toEqual([{ row: 'view', column: 'admin', value: 'no' }]);
    expect(at(el)).toBe('view|admin');
    expect(root(el).querySelector('.live')!.textContent).toBe('Admin, View records: Denied, in draft');
    await press('d');
    expect(seen, 'the value already there').toHaveLength(1);
    await press('x');
    await press('{Control>}p{/Control}');
    await press('i');
    expect(seen, 'no choice of this cell').toHaveLength(1);
    await el.focusCell('edit', 'clerk');
    await press('{Delete}');
    expect(seen.at(-1)).toEqual({ row: 'edit', column: 'clerk', value: 'inherit' });
  });

  it('can set on the cell what it only inherits', async () => {
    const { el, seen } = await mount();
    await el.focusCell('view', 'clerk');
    await press('i');
    expect(seen).toHaveLength(0);
    await press('a');
    expect(seen).toEqual([{ row: 'view', column: 'clerk', value: 'yes' }]);
  });
});

describe('u-matrix — the list of choices', () => {
  it('opens on the choice in force, and a pick closes it, changes the cell and gives focus back', async () => {
    const { el, seen } = await mount();
    await el.focusCell('view', 'clerk');
    await press('{Enter}');
    const items = [...menu(el)!.querySelectorAll('button')];
    expect(items.map((i) => i.ariaLabel)).toEqual(['Allowed', 'With approval, A second person approves', 'Denied', 'Inherit from Guest']);
    expect(at(el), 'the picked one, not the value it gives').toContain('Inherit from Guest');
    expect(cell(el, 'view', 'clerk').getAttribute('aria-expanded')).toBe('true');
    await press('{ArrowDown}{ArrowDown}');
    expect(at(el)).toContain('With approval');
    await press('{Enter}');
    expect(menu(el)).toBeNull();
    expect(seen).toEqual([{ row: 'view', column: 'clerk', value: 'ask' }]);
    expect(at(el)).toBe('view|clerk');
  });

  it('is left with Escape, a press on its cell or a press outside, changing nothing', async () => {
    const { el, seen } = await mount();
    const target = cell(el, 'edit', 'guest');
    await userEvent.click(target);
    await expect.poll(() => at(el)).toContain('Denied');
    await press('{Escape}');
    expect(menu(el)).toBeNull();
    expect(at(el)).toBe('edit|guest');
    await userEvent.click(target);
    await expect.poll(() => at(el)).toContain('Denied');
    await userEvent.click(target);
    await settle();
    expect(menu(el)).toBeNull();
    await userEvent.click(target);
    await expect.poll(() => at(el)).toContain('Denied');
    await userEvent.click(document.getElementById('after')!);
    await settle();
    expect(menu(el)).toBeNull();
    expect(at(el), 'focus is not pulled back from where the press was').toBeNull();
    expect(seen).toHaveLength(0);
  });

  it('goes from one cell to the next with one press', async () => {
    const { el } = await mount();
    await userEvent.click(cell(el, 'view', 'admin'));
    await expect.poll(() => menu(el)?.ariaLabel).toBe('Admin · View records');
    // The list lies over the cells under its own; the one beside it is free.
    await userEvent.click(cell(el, 'view', 'auditor'));
    await expect.poll(() => menu(el)?.ariaLabel).toBe('Auditor · View records');
    await expect.poll(() => at(el)).toContain('Allowed');
  });

  it('rises from the bottom edge on a phone', async () => {
    const { el } = await mount({ singleBelow: 600, selectedColumn: 'clerk' }, 380);
    await page.viewport(390, 700);
    await settle();
    await userEvent.click(cell(el, 'view', 'clerk'));
    await expect.poll(() => menu(el)?.getBoundingClientRect().bottom ?? 0).toBeCloseTo(692, 0);
    const box = menu(el)!.getBoundingClientRect();
    expect([box.left, box.right]).toEqual([8, 382]);
    expect(root(el).elementFromPoint(195, box.bottom - 30)?.closest('.choices')).not.toBeNull();
  });

  it('does not open in a read-only table, whose cells can still be read with the arrows', async () => {
    const { el, seen } = await mount({ readonly: true });
    await el.focusCell('view', 'admin');
    await press('{Enter}');
    await press('d');
    expect(menu(el)).toBeNull();
    expect(seen).toHaveLength(0);
    await press('{ArrowRight}');
    expect(at(el)).toBe('view|clerk');
  });
});

describe('u-matrix — groups, columns and lines', () => {
  it('folds a group, and focusCell unfolds it again', async () => {
    const { el } = await mount();
    const toggled = vi.fn();
    el.addEventListener('group-toggle', (e) => toggled(e.detail));
    await el.focusCell('map', 'admin');
    await press('{ArrowUp}{Enter}');
    expect(el.collapsed).toEqual(['Storage']);
    expect(cell(el, 'map', 'admin')).toBeNull();
    expect(at(el), 'focus stays on the heading').toContain('Storage');
    expect(await el.focusCell('move', 'guest')).toBe(true);
    expect(at(el)).toBe('move|guest');
    expect(toggled.mock.calls.map(([d]) => d)).toEqual([{ group: 'Storage', open: false }, { group: 'Storage', open: true }]);
    expect(await el.focusCell('gone', 'guest')).toBe(false);
  });

  it('selects a column from its header and names it once', async () => {
    const { el } = await mount({ selectableColumns: true });
    const picked = vi.fn();
    el.addEventListener('column-select', (e) => picked(e.detail.column));
    const header = root(el).querySelectorAll<HTMLElement>('button.colhead')[1];
    await userEvent.click(header);
    await userEvent.click(header);
    expect(picked.mock.calls).toEqual([['clerk']]);
    expect(el.selectedColumn).toBe('clerk');
    expect(header.ariaPressed).toBe('true');
    expect(cell(el, 'map', 'clerk').parentElement!.hasAttribute('data-current')).toBe(true);
  });

  it('puts a line under its row, while the row is shown', async () => {
    const { el } = await mount({ notices: [{ id: 'lock', row: 'edit', tone: 'danger' }] });
    const line = document.createElement('p');
    line.slot = 'notice-lock';
    line.textContent = 'Nobody could undo this';
    el.append(line);
    await settle();
    expect(line.getBoundingClientRect().top).toBeGreaterThan(cell(el, 'edit', 'admin').getBoundingClientRect().bottom);
    expect(line.getBoundingClientRect().bottom).toBeLessThan(cell(el, 'map', 'admin').getBoundingClientRect().top);
    el.rows = ROWS.filter((r) => r.id !== 'edit');
    await settle();
    expect(line.getBoundingClientRect().height).toBe(0);
  });

  it('writes the value out when there are two columns, with a last column of words', async () => {
    const { el } = await mount({ columns: COLUMNS.slice(0, 2), endColumn: { label: 'Difference', text: (r) => (r.id === 'view' ? { text: 'Same', muted: true } : 'Wider') } });
    expect(cell(el, 'view', 'admin').textContent).toBe('Allowed');
    expect([...root(el).querySelectorAll('.end')].map((e) => e.textContent)).toEqual(['Same', 'Wider', 'Wider', 'Wider']);
  });

  it('keeps the notes under a heading that is the only one, however narrow the table', async () => {
    const { el } = await mount({ columns: COLUMNS.slice(0, 1), singleBelow: 600 }, 480);
    const note = root(el).querySelector<HTMLElement>('.colhead small')!;
    expect(note.textContent).toBe('3 people');
    expect(note.getBoundingClientRect().height).toBeGreaterThan(0);
  });

  it('shows one column where there is no room, and never cuts two to one', async () => {
    const { el } = await mount({ singleBelow: 600, selectedColumn: 'guest' }, 380);
    const cells = () => [...root(el).querySelectorAll<HTMLElement>('.cell')];
    expect(new Set(cells().map((c) => c.dataset.column))).toEqual(new Set(['guest']));
    expect(cell(el, 'edit', 'guest').textContent).toBe('Denied');
    expect(cell(el, 'edit', 'guest').offsetHeight).toBeGreaterThanOrEqual(44);
    expect(root(el).querySelector<HTMLElement>('.base')!.scrollWidth).toBeLessThanOrEqual(380);
    el.selectedColumn = 'admin';
    await settle();
    expect(cells()[0].dataset.column).toBe('admin');
    el.columns = COLUMNS.slice(0, 2);
    await settle();
    expect(new Set(cells().map((c) => c.dataset.column))).toEqual(new Set(['admin', 'clerk']));
    el.endColumn = { label: 'Difference', text: () => 'Same' };
    await settle();
    expect(root(el).querySelector('.end'), 'no room for words beside them').toBeNull();
    expect(root(el).querySelector<HTMLElement>('.base')!.scrollWidth).toBeLessThanOrEqual(380);
    expect(cells()[1].offsetWidth).toBeGreaterThanOrEqual(44);
    expect(root(el).querySelector<HTMLElement>('.rowhead')!.offsetWidth).toBeGreaterThan(200);
  });
});

describe('u-matrix — a table larger than its box', () => {
  const many = {
    columns: Array.from({ length: 14 }, (_, i) => ({ id: `c${i}`, label: `Role ${i}` })),
    rows: Array.from({ length: 60 }, (_, i) => ({ id: `r${i}`, label: `Thing ${i}`, group: `Group ${Math.floor(i / 20)}` })),
  };
  const onTop = (el: UMatrix, target: HTMLElement) => {
    const r = target.getBoundingClientRect();
    return root(el).elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('.cell') === target;
  };

  it('keeps the header and the row names over what scrolls under them, and the focused cell clear of both', async () => {
    const { el } = await mount(many, 800, 400);
    const base = root(el).querySelector<HTMLElement>('.base')!;
    const top = base.getBoundingClientRect();
    await el.focusCell('r45', 'c12');
    expect(base.scrollTop).toBeGreaterThan(500);
    expect(base.scrollLeft).toBeGreaterThan(300);
    expect(onTop(el, cell(el, 'r45', 'c12'))).toBe(true);
    const corner = root(el).elementFromPoint(top.left + 30, top.top + 20);
    expect(corner?.closest('.corner') ?? corner).toBe(root(el).querySelector('.corner'));
    // Going up and back brings cells out from under the header and the names, not beneath them.
    for (let i = 0; i < 9; i++) await userEvent.keyboard('{ArrowUp}{ArrowLeft}');
    await settle();
    expect(at(el)).toBe('r37|c4'); // one of the nine steps lands on a group's heading, where Left has nowhere to go
    expect(onTop(el, cell(el, 'r37', 'c4'))).toBe(true);
  });

  it('does not widen the page', async () => {
    await mount(many, 800, 400);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(1000);
  });
});
