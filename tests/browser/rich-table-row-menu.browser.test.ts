import { describe, it, afterEach, expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import '../../src/components/u-rich-table/URichTable';
import type { URichTable } from '../../src/components/u-rich-table/URichTable';
import type { RowAction } from '../../src/components/u-rich-table/types';

/**
 * 행 작업의 밀도 — 앞세울 작업(`primary`)은 글자 단추, 나머지는 ⋯ 메뉴. 그 행에 뜻이 없는 작업(`show`)은 그리지 않는다.
 * 가로로 넘치는 표의 작업 열은 끝에 붙고, 열린 메뉴는 이웃 줄의 붙은 칸과 머리 줄 위에 선다.
 */
const ROWS = [
  { _id: 'a', name: 'Alpha', stage: 'new' },
  { _id: 'b', name: 'Bravo', stage: 'quoted' },
  { _id: 'c', name: 'Charlie', stage: 'won' },
];

const ACTIONS: RowAction[] = [
  { event: 'row-quote', label: 'Quote', primary: true, show: (r) => r.stage === 'new' },
  { event: 'row-win', label: 'Win', primary: true, show: (r) => r.stage === 'quoted' },
  { event: 'row-edit', label: 'Edit', show: (r) => r.stage !== 'won' },
  { event: 'row-lose', label: 'Lose', show: (r) => r.stage !== 'won', disabled: (r) => r.stage === 'new', disabledReason: () => 'No quote yet' },
];
const EVENTS = ['row-quote', 'row-win', 'row-edit', 'row-lose', 'row-delete', 'row-activate'];

type MenuButton = HTMLElement & { open: boolean };

let el: URichTable;
afterEach(async () => { document.body.replaceChildren(); await page.viewport(414, 896); });

const settle = async () => {
  await el.updateComplete;
  for (const m of el.shadowRoot!.querySelectorAll<HTMLElement & { updateComplete: Promise<unknown> }>('u-menu-button, u-menu-item')) {
    await m.updateComplete;
  }
  await new Promise((r) => setTimeout(r, 100));
};

async function mount(setup: (t: URichTable) => void = () => {}) {
  el = document.createElement('u-rich-table') as URichTable;
  el.layout = 'table';
  el.columns = [{ key: 'name', label: 'Name' }];
  el.rowActions = ACTIONS;
  el.data = ROWS;
  setup(el);
  const before = document.createElement('button');
  before.id = 'before';
  document.body.append(before, el);
  await settle();
}

const cells = () => [...el.shadowRoot!.querySelectorAll<HTMLElement>('tbody td.actions-cell')];
const cards = () => [...el.shadowRoot!.querySelectorAll<HTMLElement>('.card-actions')];
const texts = (box: HTMLElement) => [...box.querySelectorAll<HTMLElement>(':scope > button.row-action, :scope > .action-slot > button')].map((b) => b.textContent!.trim());
const menu = (box: HTMLElement) => box.querySelector<MenuButton>('u-menu-button');
const more = (box: HTMLElement) => box.querySelector<HTMLButtonElement>('button.row-more')!;
const items = (box: HTMLElement) => [...box.querySelectorAll<HTMLElement>('u-menu-item')];
const label = (item: HTMLElement) => item.textContent!.trim();
const focused = () => el.shadowRoot!.activeElement as HTMLElement | null;

function listen() {
  const seen: string[] = [];
  for (const name of EVENTS) {
    el.addEventListener(name, (e) => seen.push(`${name}:${(e as CustomEvent<{ row?: { _id: string } }>).detail.row?._id}`));
  }
  const leaked: string[] = [];
  document.body.addEventListener('pick', () => leaked.push('pick'));
  return { seen, leaked };
}

describe.each(['table', 'cards'] as const)('u-rich-table 행 작업 — 앞세움과 접음 (%s)', (layout) => {
  const boxes = () => (layout === 'table' ? cells() : cards());

  it('🔴the primary action is a text button, the others fold into the menu, and each row shows only what applies', async () => {
    await mount((t) => { t.layout = layout; });
    const [fresh, quoted, won] = boxes();
    expect(texts(fresh)).toEqual(['Quote']);
    expect(items(fresh).map(label)).toEqual(['Edit', 'Lose']);
    expect(texts(quoted)).toEqual(['Win']);
    expect(texts(won)).toEqual([]);
    expect(menu(won), 'nothing to fold — no ⋯').toBeNull();
    expect(more(fresh).getAttribute('aria-label')).toBe('More actions');
  });

  it('🔴a pick emits the action once with its row, opens nothing else and keeps `pick` inside the table', async () => {
    await mount((t) => { t.layout = layout; });
    const { seen, leaked } = listen();
    const box = boxes()[1];
    await userEvent.click(more(box));
    await settle();
    await userEvent.click(items(box)[0]);
    await settle();
    expect(seen).toEqual(['row-edit:b']);
    expect(leaked).toEqual([]);
    expect(menu(box)!.open).toBe(false);
    expect(focused()).toBe(more(box));
  });

  it('🔴a disabled action in the menu says why and emits nothing', async () => {
    await mount((t) => { t.layout = layout; });
    const { seen } = listen();
    const box = boxes()[0];
    await userEvent.click(more(box));
    await settle();
    const lose = items(box)[1];
    expect(lose.getAttribute('disabled-reason')).toBe('No quote yet');
    await userEvent.click(lose, { force: true });
    await settle();
    expect(seen).toEqual([]);
  });

  it('with deletable, delete is the last menu entry and emits row-delete', async () => {
    await mount((t) => { t.layout = layout; t.deletable = true; });
    const { seen } = listen();
    const won = boxes()[2];
    expect(won.querySelector('button.row-delete')).toBeNull();
    await userEvent.click(more(won));
    await settle();
    expect(items(won).map(label)).toEqual(['Delete row']);
    await userEvent.click(items(won)[0]);
    await settle();
    expect(seen).toEqual(['row-delete:c']);
  });

  it('without a primary action the buttons stay side by side — `show` still applies', async () => {
    await mount((t) => { t.layout = layout; t.rowActions = ACTIONS.map(({ primary: _, ...a }) => ({ ...a, icon: a.label[0] })); });
    const [fresh, , won] = boxes();
    expect(el.shadowRoot!.querySelector('u-menu-button')).toBeNull();
    expect([...fresh.querySelectorAll('button.row-action')].map((b) => b.getAttribute('aria-label'))).toEqual(['Quote', 'Edit', 'Lose']);
    expect(won.querySelectorAll('button.row-action')).toHaveLength(0);
  });
});

describe('u-rich-table 행 작업 메뉴 — 격자 키보드', () => {
  it('🔴Enter enters the cell, arrows left/right walk its buttons, up/down stay grid keys, Enter opens, Escape returns', async () => {
    await mount();
    cells()[0].focus();
    await userEvent.keyboard('{Enter}');
    await settle();
    expect(focused()!.textContent!.trim()).toBe('Quote');
    await userEvent.keyboard('{ArrowRight}');
    expect(focused()).toBe(more(cells()[0]));
    await userEvent.keyboard('{ArrowDown}');
    await settle();
    expect(menu(cells()[0])!.open, 'the arrow moves the grid, it does not also open the menu').toBe(false);
    expect(focused()).toBe(cells()[1]);
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('{ArrowRight}');
    await userEvent.keyboard('{Enter}');
    await settle();
    expect(menu(cells()[1])!.open).toBe(true);
    expect(label(focused()!)).toBe('Edit');
    await userEvent.keyboard('{ArrowDown}');
    await settle();
    expect(label(focused()!)).toBe('Lose');
    expect(menu(cells()[1])!.open).toBe(true);
    await userEvent.keyboard('{Escape}');
    await settle();
    expect(menu(cells()[1])!.open).toBe(false);
    expect(focused()).toBe(more(cells()[1]));
  });
});

describe('u-rich-table 작업 열 — 가로 스크롤', () => {
  const wide = (t: URichTable) => {
    t.columns = ['name', 'a', 'b', 'c'].map((key) => ({ key, label: key, width: 260 }));
    t.data = ROWS.map((r) => ({ ...r, a: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', b: 'bbbb', c: 'cccc' }));
    t.style.width = '380px';
  };
  const wrap = () => el.shadowRoot!.querySelector<HTMLElement>('.table-wrap')!;
  const inside = (node: Element) => {
    const r = node.getBoundingClientRect();
    const w = wrap().getBoundingClientRect();
    return r.left >= w.left - 1 && r.right <= w.right + 1;
  };
  const topAt = (node: Element) => {
    const r = node.getBoundingClientRect();
    return el.shadowRoot!.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  };

  it('🔴the actions stay in view while the table scrolls, with the text button inside its column', async () => {
    await mount(wide);
    expect(wrap().scrollWidth).toBeGreaterThan(wrap().clientWidth);
    for (const x of [0, 200]) {
      wrap().scrollLeft = x;
      await settle();
      const cell = cells()[0];
      expect(inside(cell), `scrollLeft ${x}`).toBe(true);
      const c = cell.getBoundingClientRect();
      const b = more(cell).getBoundingClientRect();
      expect(b.right).toBeLessThanOrEqual(c.right + 1);
      expect(cell.querySelector('button.row-action')!.getBoundingClientRect().left).toBeGreaterThanOrEqual(c.left - 1);
    }
    const bg = getComputedStyle(cells()[0]).backgroundColor;
    expect(bg, 'cells scrolling underneath must not show through').not.toBe('rgba(0, 0, 0, 0)');
  });

  it('a translucent row color from a theme is laid over an opaque face', async () => {
    await mount((t) => { wide(t); t.style.setProperty('--u-bg-color-hover', 'rgba(0, 0, 0, 0.04)'); });
    await userEvent.hover(cells()[0]);
    await settle();
    const style = getComputedStyle(cells()[0]);
    expect(style.backgroundColor).toMatch(/^rgb\(/);
    expect(style.backgroundImage).toContain('rgba(0, 0, 0, 0.04)');
  });

  it('right to left, the column is pinned at the left edge', async () => {
    await mount((t) => { wide(t); t.dir = 'rtl'; });
    for (const x of [0, -200]) {
      wrap().scrollLeft = x;
      await settle();
      expect(Math.abs(cells()[0].getBoundingClientRect().left - wrap().getBoundingClientRect().left), `scrollLeft ${x}`).toBeLessThanOrEqual(1);
    }
  });

  it('🔴an open menu paints over the pinned cells of the rows below', async () => {
    await page.viewport(900, 700);
    await mount(wide);
    await userEvent.click(more(cells()[0]));
    await settle();
    const last = items(cells()[0])[1];
    const below = cells()[1].getBoundingClientRect();
    const r = last.getBoundingClientRect();
    expect(r.bottom, 'the menu reaches past its own row').toBeGreaterThan(below.top);
    expect(topAt(last)?.closest('u-menu-item')).toBe(last);
  });

  it('a table that fits is untouched — the actions cell is neither pinned nor painted', async () => {
    await page.viewport(900, 700);
    await mount();
    const style = getComputedStyle(cells()[0]);
    expect(style.position).toBe('static');
    expect(style.backgroundColor).toBe('rgba(0, 0, 0, 0)');
  });

  it('🔴a table that starts to overflow pins the column, and lets go when it fits again', async () => {
    await page.viewport(900, 700);
    await mount();
    el.columns = ['name', 'a'].map((key) => ({ key, label: key, width: 600 }));
    await settle();
    expect(getComputedStyle(cells()[0]).position).toBe('sticky');
    el.columns = [{ key: 'name', label: 'Name' }];
    await settle();
    expect(getComputedStyle(cells()[0]).position).toBe('static');
  });
});
