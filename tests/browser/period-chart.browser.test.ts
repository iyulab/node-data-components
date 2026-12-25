/// <reference types="@vitest/browser-playwright" />
import { afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import '../../src/components/u-period-chart/UPeriodChart';
import type { UPeriodChart } from '../../src/components/u-period-chart/UPeriodChart';
import type { PeriodLane, PeriodRangeDetail, PeriodSlot } from '../../src/components/u-period-chart/types';

/**
 * `u-period-chart` — where things land on a shared time axis, and a range picked from it. Read from the drawing's own
 * boxes and from real input.
 * NEGATIVE: without `selectable` nothing is picked and there is no Tab stop; a disabled slot is never picked; Escape
 * with nothing to drop is not consumed; setting `value` fires nothing.
 */
afterEach(() => { document.body.replaceChildren(); document.documentElement.removeAttribute('dir'); });

/** Ten weeks, seven of them here; today is in the middle of the seventh. */
const SLOTS: PeriodSlot[] = Array.from({ length: 10 }, (_, i) => ({ id: `w${i}`, label: `Week ${i + 1}`, disabled: i > 6 }));
const LANES: PeriodLane[] = [
  {
    id: 'total', height: 100, min: 0, max: 100, ticks: [{ value: 50, label: '50' }],
    series: [
      { type: 'line', tone: 'neutral', points: Array.from({ length: 11 }, (_, at) => ({ at, value: at * 10 })), endLabel: ['Last', '100'] },
      { type: 'line', weight: 'strong', points: [{ at: 0, value: 0 }, { at: 6.5, value: 40, dot: true, label: 'Now 40', labelPlace: 'before' }], endLabel: 'Now' },
    ],
    gaps: [{ at: 6.5, from: 40, to: 65, label: '−25', tone: 'danger' }],
  },
  { id: 'diff', height: 40, series: [{ type: 'bar', values: [5, -5, null, 5, 5, 5, { value: 5, elapsed: 0.5 }] }], note: 'Each week' },
];

async function mount(over: Partial<UPeriodChart> = {}, width = 600) {
  const before = document.createElement('button');
  before.id = 'before';
  before.textContent = 'before';
  const el = document.createElement('u-period-chart') as UPeriodChart;
  el.style.cssText = `display:block;width:${width}px;margin:60px 20px`;
  Object.assign(el, { label: 'Sales', slots: SLOTS, lanes: LANES, selectable: true, ticks: [{ at: 0, label: 'Aug' }, { at: 5, label: 'Sep' }], marks: [{ at: 6.5, label: 'Today' }], ...over });
  const log: [string, PeriodRangeDetail['value']][] = [];
  for (const type of ['range-input', 'range-change'] as const) el.addEventListener(type, (e) => log.push([type, e.detail.value]));
  document.body.append(before, el);
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 60));
  await el.updateComplete;
  return { el, log, picked: () => log.filter(([t]) => t === 'range-change').map(([, v]) => v) };
}
const $ = (el: UPeriodChart, sel: string) => [...el.renderRoot.querySelectorAll<SVGElement & HTMLElement>(sel)];
const box = (e: Element) => e.getBoundingClientRect();
const plot = (el: UPeriodChart) => $(el, '.plot')[0];
/** The middle of a slot, on the page. */
const mid = (el: UPeriodChart, i: number) => { const r = box($(el, '.slot')[i]); return { x: r.left + r.width / 2, y: r.top + 60 }; };
const pointer = (el: UPeriodChart, type: string, i: number, init: PointerEventInit = {}) => {
  const { x, y } = mid(el, i);
  plot(el).dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, clientX: x, clientY: y, pointerId: 7, pointerType: 'mouse', button: 0, ...init }));
};

describe('u-period-chart — the drawing', () => {
  it('puts every lane on one axis: a bar stands on its slot, and a line ends where its last point is', async () => {
    const { el } = await mount();
    const slot = box($(el, '.slot')[3]), bar = box($(el, '.bar')[2]);
    expect(bar.left).toBeGreaterThanOrEqual(slot.left - 0.5);
    expect(bar.right).toBeLessThanOrEqual(slot.right + 0.5);
    const now = box($(el, '.line[data-weight="strong"]')[0]);
    const seventh = box($(el, '.slot')[6]);
    expect(Math.abs(now.right - (seventh.left + seventh.width / 2))).toBeLessThan(2);
  });

  it('draws bars up and down from one zero line, and the running week narrower', async () => {
    const { el } = await mount();
    const bars = $(el, '.bar').map(box);
    expect(bars).toHaveLength(6);
    expect(Math.abs(bars[0].bottom - bars[1].top)).toBeLessThan(0.6);
    expect(bars[5].width / bars[0].width).toBeCloseTo(0.5, 1);
  });

  it('keeps the words inside the element, and two line ends apart', async () => {
    const { el } = await mount({}, 420);
    const host = box(el);
    for (const t of $(el, 'text')) {
      expect(box(t).right, t.textContent!).toBeLessThanOrEqual(host.right + 1);
      expect(box(t).left, t.textContent!).toBeGreaterThanOrEqual(host.left - 1);
    }
    const close = await mount({ lanes: [{ id: 'l', height: 100, min: 0, max: 100, series: [50, 52].map((v) => ({ type: 'line' as const, points: [{ at: 0, value: 0 }, { at: 10, value: v }], endLabel: [`end ${v}`, 'x'] })) }] });
    const [a, , b] = $(close.el, 'text').filter((t) => /end|x/.test(t.textContent!)).map(box);
    expect(Math.abs(a.top - b.top)).toBeGreaterThanOrEqual(28);
  });

  it('keeps words below a low point clear of the lane under it', async () => {
    const { el } = await mount({ lanes: [
      { id: 'rate', height: 60, min: 0, max: 100, series: [{ type: 'line', points: [{ at: 0.5, value: 90 }, { at: 1.5, value: 0, dot: true, label: '0%', labelPlace: 'below' }] }] },
      { id: 'count', height: 40, series: [{ type: 'bar', values: [1, 1] }] },
    ] });
    const word = box($(el, 'text').find((t) => t.textContent === '0%')!), bar = box($(el, '.bar')[1]);
    expect(word.bottom).toBeLessThanOrEqual(bar.top);
  });

  it('leaves out axis words that would run into another, the strong ones last', async () => {
    const ticks = SLOTS.map((_, i) => ({ at: i + 0.5, label: `Week ${i + 1}`, align: 'center' as const, strong: i === 9 }));
    const { el } = await mount({ ticks }, 320);
    const shown = $(el, 'text').filter((t) => /^Week/.test(t.textContent!));
    expect(shown.length).toBeLessThan(10);
    expect(shown.at(-1)!.textContent).toBe('Week 10');
    const boxes = shown.map(box);
    for (let i = 1; i < boxes.length; i++) expect(boxes[i].left).toBeGreaterThan(boxes[i - 1].right);
  });

  it('draws again at a new width', async () => {
    const { el } = await mount();
    el.style.width = '300px';
    await expect.poll(() => $(el, 'svg')[0].getAttribute('width')).toBe('300');
  });

  it('mirrors right to left', async () => {
    document.documentElement.dir = 'rtl';
    const { el } = await mount();
    const [first, second] = $(el, '.slot').map(box);
    expect(first.left).toBeGreaterThan(second.left);
    const bar = box($(el, '.bar')[0]);
    expect(bar.left).toBeGreaterThanOrEqual(first.left - 0.5);
    expect(bar.right).toBeLessThanOrEqual(first.right + 0.5);
  });

  it('survives values it cannot scale: none, all alike, a broken line', async () => {
    const { el } = await mount({ lanes: [
      { id: 'a', height: 40, series: [] },
      { id: 'b', height: 40, series: [{ type: 'line', points: [{ at: 0, value: 5 }, { at: 1, value: null }, { at: 2, value: 5 }] }] },
    ] });
    expect(el.shadowRoot!.innerHTML).not.toContain('NaN');
    expect($(el, '.line')[0].getAttribute('d')!.match(/M/g)).toHaveLength(2);
  });
});

describe('u-period-chart — picking with a pointer', () => {
  it('drags a range, in either direction', async () => {
    const { el, log, picked } = await mount();
    pointer(el, 'pointerdown', 4);
    pointer(el, 'pointermove', 2);
    await el.updateComplete;
    const band = box($(el, '.band')[0]), a = box($(el, '.slot')[2]), b = box($(el, '.slot')[4]);
    expect(Math.abs(band.left - a.left)).toBeLessThan(1);
    expect(Math.abs(band.right - b.right)).toBeLessThan(1);
    expect(picked()).toEqual([]);
    pointer(el, 'pointerup', 2);
    expect(log).toEqual([['range-input', ['w4', 'w4']], ['range-input', ['w2', 'w4']], ['range-change', ['w2', 'w4']]]);
    expect(el.value).toEqual(['w2', 'w4']);
  });

  it('stops before a slot that has not come', async () => {
    const { el, picked } = await mount();
    const r = box(plot(el));
    pointer(el, 'pointerdown', 5);
    pointer(el, 'pointermove', 5, { clientX: r.right });
    pointer(el, 'pointerup', 5);
    expect(picked()).toEqual([['w5', 'w6']]);
  });

  it('a real click picks one slot, and again drops it; Shift and a press stretch', async () => {
    const { el, picked } = await mount();
    const press = async (i: number, init?: PointerEventInit) => { pointer(el, 'pointerdown', i, init); pointer(el, 'pointerup', i, init); await el.updateComplete; };
    await userEvent.click(plot(el));
    expect(picked()).toHaveLength(1);
    // Which slot is in the middle depends on how wide the words are drawn: start again from no range.
    el.value = null;
    await el.updateComplete;
    await press(3);
    await press(3);
    expect(picked().slice(1)).toEqual([['w3', 'w3'], null]);
    await press(1);
    await press(4, { shiftKey: true });
    expect(el.value).toEqual(['w1', 'w4']);
  });

  it('picks nothing when the browser takes the gesture', async () => {
    const { el, log, picked } = await mount();
    pointer(el, 'pointerdown', 1, { pointerType: 'touch' });
    pointer(el, 'pointercancel', 1, { pointerType: 'touch' });
    expect(picked()).toEqual([]);
    expect(log.at(-1)).toEqual(['range-input', null]);
  });

  it('says what is under the pointer, inside the chart', async () => {
    const { el } = await mount({ describe: (a, b) => [a === b ? a.label : `${a.label}…${b.label}`, 'Sales 40 against 60 last season'] });
    for (const i of [0, 6]) {
      pointer(el, 'pointermove', i);
      await el.updateComplete;
      const tip = $(el, '.tip')[0];
      expect(tip.querySelector('b')!.textContent).toBe(`Week ${i + 1}`);
      expect(box(tip).left).toBeGreaterThanOrEqual(box(el).left - 0.5);
      expect(box(tip).right).toBeLessThanOrEqual(box(el).right + 0.5);
    }
    pointer(el, 'pointerleave', 6);
    await el.updateComplete;
    expect($(el, '.tip')).toHaveLength(0);
  });
});

describe('u-period-chart — picking from the keyboard', () => {
  const start = async (over: Partial<UPeriodChart> = {}) => {
    const m = await mount(over);
    plot(m.el).focus();
    await m.el.updateComplete;
    return m;
  };

  it('starts on the last slot that has come, and stretches until Shift is let go', async () => {
    const { el, picked } = await start();
    expect(plot(el).getAttribute('aria-activedescendant')).toBe('slot-6');
    await userEvent.keyboard('{ArrowLeft}{Shift>}{ArrowLeft}{ArrowLeft}');
    expect(picked()).toEqual([]);
    await userEvent.keyboard('{/Shift}');
    expect(picked()).toEqual([['w3', 'w5']]);
    // The next stretch goes on from the same start.
    await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}');
    expect(el.value).toEqual(['w2', 'w5']);
  });

  it('Enter picks and drops, Home and End go to the ends, Escape drops', async () => {
    const { el } = await start();
    await userEvent.keyboard('{Home}{Enter}');
    expect(el.value).toEqual(['w0', 'w0']);
    await userEvent.keyboard('{Enter}');
    expect(el.value).toBeNull();
    await userEvent.keyboard('{End}{ArrowRight}{Enter}');
    expect(el.value).toEqual(['w6', 'w6']);
    let outer = 0;
    document.body.addEventListener('keydown', () => { outer++; }, { once: true });
    await userEvent.keyboard('{Escape}');
    expect(el.value).toBeNull();
    expect(outer).toBe(0);
    await userEvent.keyboard('{Escape}');
    expect(outer).toBe(1);
  });

  it('a stretch that comes back to the picked slot keeps it', async () => {
    const { el } = await start({ value: ['w6', 'w6'] });
    await userEvent.keyboard('{Shift>}{ArrowLeft}{ArrowRight}{/Shift}');
    expect(el.value).toEqual(['w6', 'w6']);
  });

  it('leaving in the middle of a stretch picks nothing', async () => {
    const { el, picked } = await start();
    await userEvent.keyboard('{Shift>}{ArrowLeft}');
    document.querySelector<HTMLElement>('#before')!.focus();
    await userEvent.keyboard('{/Shift}');
    expect(picked()).toEqual([]);
    expect(el.value).toBeNull();
  });

  it('says the range while it is stretched', async () => {
    const { el } = await start();
    await userEvent.keyboard('{Shift>}{ArrowLeft}');
    await el.updateComplete;
    expect($(el, '.live')[0].textContent).toBe('Week 6 – Week 7');
    await userEvent.keyboard('{/Shift}');
  });
});

describe('u-period-chart — what it leaves alone', () => {
  it('without selectable: no Tab stop, no picking, still named', async () => {
    const { el, log } = await mount({ selectable: false });
    pointer(el, 'pointerdown', 2);
    pointer(el, 'pointerup', 2);
    expect(log).toEqual([]);
    expect(plot(el).hasAttribute('tabindex')).toBe(false);
    await expect.element(page.getByRole('list', { name: 'Sales' })).toBeInTheDocument();
    expect(page.getByRole('listitem').elements()).toHaveLength(7);
  });

  it('a range set from outside is drawn and fires nothing; the same slots as a new array keep a drag', async () => {
    const { el, log, picked } = await mount();
    el.value = ['w1', 'w2'];
    await el.updateComplete;
    expect($(el, '.band')).toHaveLength(1);
    expect($(el, '.bar[data-out]').length).toBeGreaterThan(0);
    expect(log).toEqual([]);
    pointer(el, 'pointerdown', 3);
    el.slots = SLOTS.map((s) => ({ ...s }));
    await el.updateComplete;
    pointer(el, 'pointermove', 5);
    pointer(el, 'pointerup', 5);
    expect(picked()).toEqual([['w3', 'w5']]);
  });
});
