import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import { page } from 'vitest/browser';
import '../../src/components/data-view/UDataView';
import '../../src/components/simple-sheet/USimpleSheet';
import '../../src/components/u-histogram/UHistogram';
import '../../src/components/u-floor-plan/UFloorPlan';
import '../../src/components/u-matrix/UMatrix';
import '../../src/components/u-period-chart/UPeriodChart';
import '../../src/components/u-rich-table/URichTable';
import '../../src/components/u-card-board/UCardBoard';
import '../../src/components/u-schedule-board/UScheduleBoard';

/**
 * A page whose policy refuses inline style attributes (`style-src 'self'`) still gets the tables, the sheet and the histogram laid out: moving values are
 * set as the `style` property (`.style=${…}` in a template), since a `style=` attribute is refused. The policy is added by a
 * `<meta>` for attributes only, because the test runner itself adds `<style>` elements.
 */
const violations: string[] = [];
const settle = () => new Promise((r) => setTimeout(r, 150));

beforeAll(async () => {
  await page.viewport(1000, 700); // wide enough for the rich table to be a table, not cards
  const meta = document.createElement('meta');
  meta.httpEquiv = 'Content-Security-Policy';
  meta.content = "style-src-attr 'none'";
  document.head.append(meta);
  document.addEventListener('securitypolicyviolation', (e) => violations.push(`${e.effectiveDirective} ${e.sample}`));
});
afterEach(() => { document.body.replaceChildren(); violations.length = 0; });

async function mount(tag: string, props: Record<string, unknown>): Promise<ShadowRoot> {
  const el = document.createElement(tag);
  el.style.cssText = 'display: block; width: 800px';
  Object.assign(el, props);
  document.body.append(el);
  await settle();
  return el.shadowRoot!;
}
const find = (root: ShadowRoot, selector: string) => {
  const el = root.querySelector<HTMLElement>(selector);
  if (!el) throw new Error(`no ${selector}`);
  return el;
};

describe('no element writes an inline style attribute', () => {
  it('⚪the policy is on: a style attribute is refused and reported', async () => {
    document.body.innerHTML = '<p style="color: red">x</p>';
    await settle();
    expect(violations.length).toBe(1);
  });

  for (const mode of ['grid', 'list', 'table']) {
    it(`u-data-view ${mode}`, async () => {
      const root = await mount('u-data-view', { mode, gap: '7px', gridMinWidth: '150px', columns: [{ key: 'a', label: 'A', width: 220 }, { key: 'b', label: 'B' }], data: [{ _id: '1', a: 'x', b: 'y' }] });
      expect(violations).toEqual([]);
      if (mode === 'table') expect(find(root, 'th').style.width).toBe('220px');
      else expect(find(root, `.${mode}`).style.getPropertyValue('--gap')).toBe('7px');
    });
  }

  it('u-simple-sheet', async () => {
    const root = await mount('u-simple-sheet', { rows: 3, cols: 3, data: [['a', 'b', 'c']] });
    expect(violations).toEqual([]);
    expect(find(root, 'table').style.width).toMatch(/^\d+px$/);
  });

  it('u-histogram', async () => {
    const root = await mount('u-histogram', {
      label: 'Created', selectable: true, value: ['b', 'c'],
      series: [{ id: 'n', label: 'New', tone: 'accent' }],
      bins: ['a', 'b', 'c', 'd'].map((id, i) => ({ id, label: id, counts: { n: i + 1 }, total: 5, tick: id })),
    });
    expect(violations).toEqual([]);
    expect(find(root, '.base').style.getPropertyValue('--_n')).toBe('4');
    const parts = [...root.querySelectorAll<HTMLElement>('.part')].map((p) => p.getBoundingClientRect().height);
    expect(parts[3]).toBeGreaterThan(parts[0] * 3);
  });

  it('u-floor-plan', async () => {
    const root = await mount('u-floor-plan', {
      label: 'Level 2', perRow: 2, capacity: 10, door: 'Door', route: 'b', density: 'detail', aisles: ['Aisle A'],
      units: ['a', 'b', 'c', 'd'].map((id) => ({ id, label: id })), cell: () => ({ value: 5 }),
    });
    expect(violations).toEqual([]);
    expect(find(root, '.c').style.getPropertyValue('--_f')).toBe('50%');
  });

  it('u-period-chart', async () => {
    const root = await mount('u-period-chart', {
      label: 'Sales', slots: ['a', 'b'].map((id) => ({ id, label: id })), value: ['a', 'a'],
      lanes: [{ id: 'l', height: 80, series: [{ type: 'bar', values: [1, 2] }] }],
    });
    expect(violations).toEqual([]);
    expect(find(root, '.slot').style.getPropertyValue('--_w')).toMatch(/px$/);
    expect(find(root, '.plot').getBoundingClientRect().height).toBeGreaterThan(80);
  });

  it('u-card-board', async () => {
    const root = await mount('u-card-board', { label: 'Work', columns: [{ id: 'a', label: 'A', limit: 2 }], cards: [{ id: 'x', column: 'a', label: 'X' }] });
    expect(violations).toEqual([]);
    expect(find(root, '.card').getBoundingClientRect().height).toBe(88);
  });

  it('u-schedule-board', async () => {
    const root = await mount('u-schedule-board', {
      label: 'Machines', dayLength: 10, days: [{ label: 'Mon' }, { label: 'Tue' }], rows: [{ id: 'a', label: 'A' }], now: 1, unitWidth: 10,
      items: [{ id: 'x', row: 'a', start: 2, length: 9, label: 'X' }],
    });
    expect(violations).toEqual([]);
    expect(find(root, '.bar').getBoundingClientRect().width).toBeCloseTo(88, 0);
  });

  it('u-matrix', async () => {
    const root = await mount('u-matrix', {
      label: 'Permissions', choices: [{ value: 'y', label: 'Yes', glyph: 'check' }], cell: () => ({ value: 'y' }),
      columns: ['a', 'b', 'c'].map((id) => ({ id, label: id })), rows: [{ id: 'r', label: 'Row' }],
    });
    expect(violations).toEqual([]);
    expect(find(root, 'table').style.getPropertyValue('--_n')).toBe('3');
  });

  it('u-rich-table', async () => {
    const root = await mount('u-rich-table', {
      resizableColumns: true, showRowNumbers: true, selectable: true, columnWidths: { t: 180 },
      columns: [
        { key: 't', label: 'Title', sortable: true },
        { key: 'n', label: 'Count', type: 'number' },
        { key: 's', label: 'State', type: 'badge', badgeColors: { on: 'rgb(1, 2, 3)' } },
      ],
      data: [{ _id: '1', t: 'x', n: 3, s: 'on' }],
    });
    expect(violations).toEqual([]);
    expect(find(root, 'thead th[data-col-key="t"]').getBoundingClientRect().width).toBeCloseTo(180, 0);
    expect(find(root, 'tbody td[data-col-key="n"], tbody td:nth-of-type(4)').style.textAlign).not.toBe('');
    expect(getComputedStyle(find(root, '.badge')).backgroundColor).toBe('rgb(1, 2, 3)');
  });
});
