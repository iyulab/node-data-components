import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { at, cell, focused, mount, root, settle, stop, units } from './floor-plan-mount';

afterEach(() => { document.body.replaceChildren(); });
const key = (unit: string, row: number, column: number) => JSON.stringify([unit, row, column]);
const box = (el: Element) => el.getBoundingClientRect();

describe('u-floor-plan — the picture', () => {
  it('keeps every unit in its place: rows, aisles between them, the top row of cells first', async () => {
    const { el } = await mount();
    expect(el.drawnDensity).toBe('detail');
    expect(root(el).querySelectorAll('.unit').length).toBe(12);
    expect([...root(el).querySelectorAll('.aisle .name')].map((n) => n.textContent)).toEqual(['Aisle A', 'Aisle B']);
    expect(box(cell(el, 'r1', 5, 1)).top).toBeLessThan(box(cell(el, 'r1', 1, 1)).top);
    expect(box(cell(el, 'r5', 5, 1)).top).toBeGreaterThan(box(cell(el, 'r4', 1, 1)).bottom);
    expect(box(cell(el, 'r5', 5, 1)).left).toBe(box(cell(el, 'r1', 5, 1)).left);
  });

  it('writes what a cell holds, names it, and tells over, empty and unknown apart', async () => {
    const { el } = await mount();
    expect(cell(el, 'r2', 4, 2).textContent).toBe('46');
    expect(cell(el, 'r2', 4, 2).getAttribute('aria-label')).toBe('R-2 4-2: 46 / 40');
    expect(cell(el, 'r2', 4, 2).hasAttribute('data-over')).toBe(true);
    expect(cell(el, 'r1', 5, 1).hasAttribute('data-over')).toBe(false);
    expect(cell(el, 'r3', 5, 1).textContent).toBe('');
    expect(cell(el, 'r3', 5, 1).getAttribute('aria-disabled')).toBe('true');
    el.cellLabel = (c, v) => `shelf ${c.row}, ${v.value}`;
    await settle();
    expect(cell(el, 'r2', 4, 2).getAttribute('aria-label')).toBe('shelf 4, 46');
  });

  it('presses units sooner when the app asks for larger targets', async () => {
    const { el } = await mount({}, 700);
    expect(el.drawnDensity).toBe('detail');
    el.style.setProperty('--u-target-size', '44px');
    el.style.width = '690px';
    await expect.poll(() => el.drawnDensity).toBe('overview');
  });

  it('still shows what is planned and where to put it when cells are too small for numbers', async () => {
    const { el } = await mount({ density: 'overview', cell: (c) => ({ value: 20, mark: c.unit === 'r2' && c.row === 4 ? 'out' : undefined }) });
    const ringed = () => [...root(el).querySelectorAll('i.c')].filter((c) => getComputedStyle(c).boxShadow !== 'none').length;
    expect(ringed()).toBe(4);
    el.picking = { available: () => true, suggested: at('r7', 1, 1) };
    await settle();
    expect(ringed()).toBe(5);
  });

  it('is drawn as closely as there is room for, and says when that changes', async () => {
    const { el, seen } = await mount({}, 700);
    el.style.width = '360px';
    await expect.poll(() => el.drawnDensity).toBe('overview');
    await settle();
    expect(box(stop(el, 'r1')).width).toBeGreaterThan(44);
    expect(box(stop(el, 'r1')).height).toBeGreaterThan(44);
    expect(box(stop(el, 'r5')).left).toBe(box(stop(el, 'r1')).left);
    el.units = units(96);
    el.perRow = 12;
    await expect.poll(() => el.drawnDensity).toBe('mini');
    el.style.width = '700px';
    await expect.poll(() => el.drawnDensity).toBe('overview');
    expect(seen.filter(([t]) => t === 'density-change').map(([, d]) => (d as { density: string }).density)).toEqual(['overview', 'mini', 'overview']);
    expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth);
  });

  it('draws the way from the door along the wall and up the aisle to the unit', async () => {
    const { el } = await mount({ route: 'r11' });
    const door = box(root(el).querySelector('.door')!), wall = box(root(el).querySelector('.wall')!), way = box(root(el).querySelector('.way')!);
    const unit = box(root(el).querySelector('.unit[data-hit]')!);
    expect(Math.abs(wall.top - (door.top + door.height / 2))).toBeLessThan(3);
    expect(Math.abs(wall.bottom - (way.top + way.height / 2))).toBeLessThan(3);
    expect(Math.abs(way.left - wall.left)).toBeLessThan(2);
    expect(Math.abs(way.right - (unit.left + unit.width / 2))).toBeLessThan(8);
    expect(root(el).querySelector<HTMLElement>('.way')!.dataset.to).toBe('down');
    el.route = 'r2';
    await settle();
    expect(root(el).querySelector('.wall')).toBeNull();
    expect(root(el).querySelector<HTMLElement>('.way')!.dataset.to).toBe('up');
  });

  it('holds the places of a floor where nothing stands yet, and of one that is loading', async () => {
    const { el, seen } = await mount({ units: units(12).map((u) => ({ ...u, vacant: true })) });
    expect(root(el).querySelectorAll('button.vacant').length).toBe(12);
    await userEvent.click(stop(el, 'r3'));
    expect(seen.at(-1)).toEqual(['unit-select', { unit: 'r3', via: 'press' }]);
    expect(el.selectedUnit).toBeUndefined();
    el.loading = true;
    await settle();
    expect(root(el).querySelectorAll('u-skeleton').length).toBe(24);
    expect(root(el).querySelectorAll('button').length).toBe(0);
  });
});

describe('u-floor-plan — choosing', () => {
  it('is one Tab stop; the arrows go across units and rows of units, and the selection follows', async () => {
    const { el, seen } = await mount({ selected: at('r1', 5, 4) });
    document.getElementById('before')!.focus();
    await userEvent.keyboard('{Tab}');
    if (!focused(el)) el.focus(); // Safari on macOS leaves buttons out of Tab
    expect(focused(el)).toBe(key('r1', 5, 4));
    await userEvent.keyboard('{ArrowRight}');
    await settle();
    expect(focused(el)).toBe(key('r2', 5, 1));
    expect(el.selected).toEqual(at('r2', 5, 1));
    expect(seen.at(-1)).toEqual(['cell-select', { unit: 'r2', row: 5, column: 1, via: 'arrow' }]);
    for (let i = 0; i < 5; i++) await userEvent.keyboard('{ArrowDown}');
    await settle();
    expect(focused(el)).toBe(key('r6', 5, 1));
    await userEvent.keyboard('{End}');
    await settle();
    expect(focused(el)).toBe(key('r8', 5, 4));
    await userEvent.keyboard('{ArrowRight}');
    await settle();
    expect(focused(el)).toBe(key('r8', 5, 4));
    await userEvent.keyboard('{Control>}{Home}{/Control}');
    await settle();
    expect(focused(el)).toBe(key('r1', 5, 1));
    expect(root(el).querySelectorAll('[tabindex="0"]').length).toBe(1);
  });

  it('goes the other way right to left', async () => {
    const { el } = await mount({ selected: at('r1', 5, 1) });
    el.dir = 'rtl';
    await el.focusCell(at('r1', 5, 1));
    await userEvent.keyboard('{ArrowLeft}');
    await settle();
    expect(focused(el)).toBe(key('r1', 5, 2));
    expect(box(cell(el, 'r1', 5, 2)).left).toBeLessThan(box(cell(el, 'r1', 5, 1)).left);
  });

  it('asks where something goes: the arrows only look, Enter picks, and what cannot take it says so', async () => {
    const { el, seen } = await mount({ selected: at('r2', 4, 2) });
    el.picking = { source: at('r2', 4, 2), suggested: at('r2', 4, 1), available: (c) => c.column === 1 };
    await settle();
    expect(cell(el, 'r2', 4, 2).dataset.pick).toBe('source');
    expect(cell(el, 'r2', 4, 1).dataset.pick).toBe('suggested');
    expect(cell(el, 'r2', 4, 3).dataset.pick).toBe('no');
    expect(cell(el, 'r2', 4, 3).getAttribute('aria-disabled')).toBe('true');
    await el.focusCell(at('r2', 4, 2));
    seen.length = 0;
    await userEvent.keyboard('{ArrowLeft}');
    await settle();
    expect(seen).toEqual([]);
    expect(el.selected).toEqual(at('r2', 4, 2));
    await userEvent.keyboard('{Enter}');
    expect(seen).toEqual([['cell-pick', { unit: 'r2', row: 4, column: 1, available: true }]]);
    await userEvent.click(cell(el, 'r2', 4, 3), { force: true });
    expect(seen.at(-1)).toEqual(['cell-pick', { unit: 'r2', row: 4, column: 3, available: false }]);
  });

  it('presses whole units where cells are too small, and shows the row that was picked on the small map', async () => {
    const { el, seen } = await mount({ units: units(96), perRow: 12, rowLabel: (r) => ({ label: `Row ${r + 1} of 8` }) }, 360);
    const rows = () => [...root(el).querySelectorAll<HTMLElement>('button.row')];
    expect(rows().length).toBe(8);
    expect(rows()[1].getAttribute('aria-label')).toBe('Row 2 of 8');
    await userEvent.click(rows()[1]);
    await settle();
    expect(rows()[1].getAttribute('aria-pressed')).toBe('true');
    expect(root(el).querySelector('.words')!.textContent).toBe('Row 2 of 8');
    const large = [...root(el).querySelectorAll<HTMLElement>('.large [data-stop]')];
    expect(large.map((u) => u.dataset.stop)).toEqual(Array.from({ length: 12 }, (_, i) => `r${i + 13}`));
    expect(box(large[0]).width).toBeGreaterThan(44);
    await userEvent.click(large[3]);
    await settle();
    expect(seen.at(-1)).toEqual(['unit-select', { unit: 'r16', via: 'press' }]);
    expect(el.selectedUnit).toBe('r16');
    await userEvent.keyboard('{ArrowRight}');
    await settle();
    expect(el.selectedUnit).toBe('r17');
    expect(rows()[1].getAttribute('aria-pressed')).toBe('true');
  });

  it('drops the selected cell on one that can take it, and gives up elsewhere', async () => {
    const { el, seen } = await mount({ selected: at('r2', 4, 2), dragLabel: '6 records' });
    el.addEventListener('cell-drag-start', () => { el.picking = { source: el.selected!, available: (c) => c.column === 1 }; });
    el.addEventListener('cell-drag-end', () => { el.picking = null; });
    const middle = (e: Element) => ({ clientX: box(e).left + box(e).width / 2, clientY: box(e).top + box(e).height / 2 });
    const carry = async (to: Element) => {
      const from = cell(el, 'r2', 4, 2), start = middle(from), end = middle(to);
      const send = (target: EventTarget, type: string, p: object) => target.dispatchEvent(new PointerEvent(type, { ...p, button: 0, pointerType: 'mouse', bubbles: true, composed: true }));
      send(from, 'pointerdown', start);
      send(window, 'pointermove', { clientX: start.clientX + 3, clientY: start.clientY });
      await settle();
      expect(root(el).querySelector('.carried')).toBeNull();
      send(window, 'pointermove', end);
      await settle();
      expect(root(el).querySelector('.carried')!.textContent).toBe('6 records');
      send(window, 'pointerup', end);
      await settle();
      expect(root(el).querySelector('.carried')).toBeNull();
    };
    await carry(cell(el, 'r3', 3, 1));
    expect(seen.map(([t]) => t)).toEqual(['cell-drag-start', 'cell-drag-end']);
    expect(seen.at(-1)![1]).toEqual({ from: at('r2', 4, 2), to: at('r3', 3, 1) });
    await carry(cell(el, 'r3', 3, 2));
    expect(seen.at(-1)![1]).toEqual({ from: at('r2', 4, 2), to: null });
    await carry(document.getElementById('before')!);
    expect(seen.at(-1)![1]).toEqual({ from: at('r2', 4, 2), to: null });
  });

  it('finds a cell whatever the density, and says when there is none', async () => {
    const { el } = await mount({ units: units(96), perRow: 12 }, 360);
    expect(await el.focusCell(at('r50', 1, 1))).toBe(true);
    expect(focused(el)).toBe('r50');
    expect(await el.focusCell(at('nowhere', 1, 1))).toBe(false);
  });

  it('shows one unit from the front', async () => {
    const { el } = await mount({ bare: true, units: units(1), perRow: 1, door: '' }, 300);
    expect(el.drawnDensity).toBe('detail');
    expect(root(el).querySelector('.heading')).toBeNull();
    expect([...root(el).querySelectorAll('.numbers span')].map((n) => n.textContent)).toEqual(['5', '4', '3', '2', '1']);
    expect(getComputedStyle(root(el).querySelector('.room')!).borderTopWidth).toBe('0px');
  });
});
