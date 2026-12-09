/// <reference types="@vitest/browser-playwright" />
import { describe, it, expect, afterEach, vi } from 'vitest';
import { userEvent, cdp } from 'vitest/browser';
import '../../src/components/u-histogram/UHistogram';
import type { UHistogram } from '../../src/components/u-histogram/UHistogram';
import type { HistogramBin, HistogramRangeDetail } from '../../src/components/u-histogram/types';
import { axTree } from './ax';
import { forcedColors, expectPaintMode } from './forced-colors';

/**
 * `u-histogram` — a distribution over ordered bins and a range picked from it. What is drawn (heights, the band, what
 * is dimmed), where a pointer lands and what a screen reader is told are all things only a browser computes, so they
 * are read from layout, real input and the accessibility tree.
 * NEGATIVE: without `selectable` nothing is picked and the plot is not a Tab stop; Escape with nothing to drop is not
 * consumed; picking the range already picked fires nothing.
 */
afterEach(() => { document.body.replaceChildren(); document.documentElement.removeAttribute('dir'); });

const SERIES = [
  { id: 'in', label: 'Stored', tone: 'neutral' as const },
  { id: 'out', label: 'Checked out', tone: 'accent' as const },
  { id: 'late', label: 'Overdue', tone: 'warning' as const },
];
/** Ten days; day 3 is the tallest (10 of a total 20). */
const BINS: HistogramBin[] = Array.from({ length: 10 }, (_, i) => ({
  id: `d${i}`,
  label: `Oct ${i + 1}`,
  counts: { in: i === 3 ? 6 : 2, out: i === 3 ? 4 : 1, late: i === 7 ? 1 : 0 },
  total: i === 3 ? 20 : 5,
  tick: i % 5 === 0 ? `10/${i + 1}` : undefined,
}));

async function mount(over: Partial<UHistogram> = {}, width = 400): Promise<UHistogram> {
  const before = document.createElement('button');
  before.id = 'before';
  before.textContent = 'before';
  const el = document.createElement('u-histogram') as UHistogram;
  el.style.cssText = `display:block;width:${width}px;margin:60px 20px`;
  el.label = 'Created';
  el.series = SERIES;
  el.bins = BINS;
  el.selectable = true;
  Object.assign(el, over);
  const after = document.createElement('button');
  after.id = 'after';
  after.textContent = 'after';
  document.body.append(before, el, after);
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 60));
  return el;
}

const plot = (el: UHistogram) => el.shadowRoot!.querySelector<HTMLElement>('.plot')!;
const bin = (el: UHistogram, i: number) => el.shadowRoot!.querySelector<HTMLElement>(`#bin-${i}`)!;
const band = (el: UHistogram) => el.shadowRoot!.querySelector<HTMLElement>('.band');
const tip = (el: UHistogram) => el.shadowRoot!.querySelector<HTMLElement>('.tip')?.textContent ?? null;
const settle = () => new Promise((r) => setTimeout(r, 40));

function changes(el: UHistogram): HistogramRangeDetail[] {
  const seen: HistogramRangeDetail[] = [];
  el.addEventListener('range-change', (e) => seen.push(e.detail));
  return seen;
}

/** A real mouse event at the middle of a bin (or at a fraction of the plot's width). */
async function mouse(type: 'mouseMoved' | 'mousePressed' | 'mouseReleased', target: Element): Promise<void> {
  const r = target.getBoundingClientRect();
  const frame = window.frameElement as HTMLElement | null;
  const f = frame?.getBoundingClientRect();
  const scale = f ? f.width / window.innerWidth : 1;
  await cdp().send('Input.dispatchMouseEvent', {
    type,
    x: (f?.left ?? 0) + (r.left + r.width / 2) * scale,
    y: (f?.top ?? 0) + (r.top + r.height / 2) * scale,
    button: type === 'mouseMoved' ? 'none' : 'left',
    buttons: type === 'mouseReleased' || type === 'mouseMoved' && !mouse.down ? 0 : 1,
    clickCount: type === 'mouseMoved' ? 0 : 1,
  });
  if (type === 'mousePressed') mouse.down = true;
  if (type === 'mouseReleased') mouse.down = false;
}
mouse.down = false;

async function focusPlot(): Promise<void> {
  document.getElementById('before')!.focus();
  await userEvent.tab();
  await settle();
}

describe('u-histogram — what is drawn', () => {
  it('a bin stands as tall as its count against the tallest total, parts stacked from the floor in series order', async () => {
    const el = await mount();
    const area = plot(el).getBoundingClientRect().height - 1 - 4; // floor line, head room
    const parts = [...bin(el, 3).querySelectorAll<HTMLElement>('.part')].map((p) => p.getBoundingClientRect());
    expect(parts).toHaveLength(2);
    expect(parts[0].height).toBeCloseTo(area * 6 / 20, 0);
    expect(parts[1].height).toBeCloseTo(area * 4 / 20, 0);
    expect(parts[0].bottom).toBeCloseTo(bin(el, 3).getBoundingClientRect().bottom, 0);
    expect(parts[1].bottom).toBeCloseTo(parts[0].top, 0);
    const total = bin(el, 3).querySelector<HTMLElement>('.total')!.getBoundingClientRect();
    expect(total.height).toBeCloseTo(area, 0);
    expect(total.bottom).toBeCloseTo(parts[0].bottom, 0);
  });

  it('axis text that would run into the one before it is dropped, the earlier one kept', async () => {
    const wide = await mount();
    expect([...wide.shadowRoot!.querySelectorAll('.tick:not([data-dropped])')].map((t) => t.textContent)).toEqual(['10/1', '10/6']);
    document.body.replaceChildren();
    const narrow = await mount({ bins: BINS.map((b, i) => ({ ...b, tick: `10/${i + 1}` })) }, 120);
    const shown = [...narrow.shadowRoot!.querySelectorAll<HTMLElement>('.tick:not([data-dropped])')];
    expect(shown[0].textContent).toBe('10/1');
    expect(shown.length).toBeLessThan(10);
    for (let i = 1; i < shown.length; i++) expect(shown[i].getBoundingClientRect().left).toBeGreaterThanOrEqual(shown[i - 1].getBoundingClientRect().right);
  });

  it('with no bins the empty slot stands in for the plot', async () => {
    const el = await mount({ bins: [] });
    expect(plot(el)).toBeNull();
    expect(el.shadowRoot!.querySelector('slot[name="empty"]')).not.toBeNull();
  });
});

describe('u-histogram — picking with a mouse', () => {
  it('a drag across bins picks them: the band follows, the rest dims, and the range is told once on release', async () => {
    const el = await mount();
    const seen = changes(el);
    const inputs: (string[] | null)[] = [];
    el.addEventListener('range-input', (e) => inputs.push(e.detail.value));
    await mouse('mouseMoved', bin(el, 2));
    await mouse('mousePressed', bin(el, 2));
    await mouse('mouseMoved', bin(el, 4));
    await mouse('mouseMoved', bin(el, 5));
    await settle();
    expect(seen).toHaveLength(0);
    expect(inputs.at(-1)).toEqual(['d2', 'd5']);
    expect(tip(el)).toBe('Oct 3 – Oct 6: 19');
    const b = band(el)!.getBoundingClientRect();
    expect(b.left).toBeCloseTo(bin(el, 2).getBoundingClientRect().left, 0);
    expect(b.right).toBeCloseTo(bin(el, 5).getBoundingClientRect().right, 0);
    await mouse('mouseReleased', bin(el, 5));
    await settle();
    expect(seen).toHaveLength(1);
    expect(seen[0].value).toEqual(['d2', 'd5']);
    expect(seen[0].count).toBe(19);
    expect(el.value).toEqual(['d2', 'd5']);
    expect(getComputedStyle(bin(el, 1).querySelector('.part')!).opacity).toBe('0.28');
    expect(getComputedStyle(bin(el, 3).querySelector('.part')!).opacity).toBe('1');
  });

  it('a drag to the left picks the same range in order, and a click picks one bin', async () => {
    const el = await mount();
    const seen = changes(el);
    await mouse('mouseMoved', bin(el, 6));
    await mouse('mousePressed', bin(el, 6));
    await mouse('mouseMoved', bin(el, 4));
    await mouse('mouseReleased', bin(el, 4));
    await settle();
    expect(seen.at(-1)!.value).toEqual(['d4', 'd6']);
    await mouse('mouseMoved', bin(el, 8));
    await mouse('mousePressed', bin(el, 8));
    await mouse('mouseReleased', bin(el, 8));
    await settle();
    expect(seen.at(-1)!.value).toEqual(['d8', 'd8']);
  });

  it('picking the range already picked says nothing', async () => {
    const el = await mount({ value: ['d8', 'd8'] });
    const seen = changes(el);
    await mouse('mouseMoved', bin(el, 8));
    await mouse('mousePressed', bin(el, 8));
    await mouse('mouseReleased', bin(el, 8));
    await settle();
    expect(seen).toHaveLength(0);
  });

  it('pointing at a bin says what it is', async () => {
    const el = await mount();
    await mouse('mouseMoved', bin(el, 7));
    await settle();
    expect(tip(el)).toBe('Oct 8: 4');
  });

  it('right to left, the first bin is on the right and a pointer lands on the bin under it', async () => {
    document.documentElement.setAttribute('dir', 'rtl');
    const el = await mount();
    const seen = changes(el);
    expect(bin(el, 0).getBoundingClientRect().left).toBeGreaterThan(bin(el, 9).getBoundingClientRect().left);
    await mouse('mouseMoved', bin(el, 1));
    await mouse('mousePressed', bin(el, 1));
    await mouse('mouseMoved', bin(el, 3));
    await mouse('mouseReleased', bin(el, 3));
    await settle();
    expect(seen.at(-1)!.value).toEqual(['d1', 'd3']);
    const b = band(el)!.getBoundingClientRect();
    expect(b.right).toBeCloseTo(bin(el, 1).getBoundingClientRect().right, 0);
    expect(b.left).toBeCloseTo(bin(el, 3).getBoundingClientRect().left, 0);
  });

  it('without selectable a drag picks nothing', async () => {
    const el = await mount({ selectable: false });
    const seen = changes(el);
    await mouse('mouseMoved', bin(el, 2));
    await mouse('mousePressed', bin(el, 2));
    await mouse('mouseMoved', bin(el, 5));
    await mouse('mouseReleased', bin(el, 5));
    await settle();
    expect(seen).toHaveLength(0);
    expect(band(el)).toBeNull();
    expect(tip(el)).toBe('Oct 6: 3');
  });
});

describe('u-histogram — picking from the keyboard', () => {
  it('is one Tab stop; the cursor starts on the last bin and the arrows move it', async () => {
    const el = await mount();
    await focusPlot();
    expect(el.shadowRoot!.activeElement).toBe(plot(el));
    expect(plot(el).getAttribute('aria-activedescendant')).toBe('bin-9');
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(plot(el).getAttribute('aria-activedescendant')).toBe('bin-7');
    expect(tip(el)).toBe('Oct 8: 4');
    await userEvent.keyboard('{Home}');
    expect(plot(el).getAttribute('aria-activedescendant')).toBe('bin-0');
    await userEvent.keyboard('{ArrowLeft}');
    expect(plot(el).getAttribute('aria-activedescendant')).toBe('bin-0');
    await userEvent.tab();
    expect(document.activeElement).toBe(document.getElementById('after'));
  });

  it('Shift with the arrows stretches a range, Enter picks it, Escape clears it and is then left alone', async () => {
    const el = await mount();
    const seen = changes(el);
    const escapes: boolean[] = [];
    document.body.addEventListener('keydown', (e) => { if (e.key === 'Escape') escapes.push(true); });
    await focusPlot();
    await userEvent.keyboard('{Home}{ArrowRight}{Shift>}{ArrowRight}{ArrowRight}{/Shift}');
    await settle();
    expect(seen).toHaveLength(0);
    expect(tip(el)).toBe('Oct 2 – Oct 4: 16');
    expect(el.shadowRoot!.querySelector('.live')!.textContent).toBe('Oct 2 – Oct 4: 16');
    await userEvent.keyboard('{Enter}');
    expect(seen.at(-1)!.value).toEqual(['d1', 'd3']);
    expect(el.shadowRoot!.activeElement).toBe(plot(el));
    await userEvent.keyboard('{Escape}');
    expect(seen.at(-1)!.value).toBeNull();
    expect(el.value).toBeNull();
    expect(escapes).toHaveLength(0);
    await userEvent.keyboard('{Escape}');
    expect(escapes).toHaveLength(1);
  });

  it('Escape drops a range being stretched before it touches the picked one; Space picks the bin under the cursor', async () => {
    const el = await mount({ value: ['d0', 'd1'] });
    const seen = changes(el);
    await focusPlot();
    expect(plot(el).getAttribute('aria-activedescendant')).toBe('bin-1');
    await userEvent.keyboard('{Shift>}{ArrowRight}{ArrowRight}{/Shift}{Escape}');
    expect(seen).toHaveLength(0);
    expect(el.value).toEqual(['d0', 'd1']);
    await userEvent.keyboard(' ');
    expect(seen.at(-1)!.value).toEqual(['d3', 'd3']);
  });

  it('right to left, the left arrow goes to the next bin', async () => {
    document.documentElement.setAttribute('dir', 'rtl');
    const el = await mount();
    await focusPlot();
    await userEvent.keyboard('{Home}{ArrowLeft}');
    expect(plot(el).getAttribute('aria-activedescendant')).toBe('bin-1');
  });

  it('without selectable the plot is not a Tab stop', async () => {
    await mount({ selectable: false });
    await focusPlot();
    expect(document.activeElement).toBe(document.getElementById('after'));
  });
});

describe('u-histogram — what a screen reader is told', () => {
  it('selectable: a named list box whose options say the bin, its count and its parts, and which are picked', async () => {
    await mount({ value: ['d3', 'd4'] });
    const tree = (await axTree()).filter((n) => !n.ignored);
    const box = tree.find((n) => n.role?.value === 'listbox')!;
    expect(box.name?.value).toBe('Created');
    const options = tree.filter((n) => n.role?.value === 'option');
    expect(options).toHaveLength(10);
    expect(options[3].name?.value).toBe('Oct 4: 10 (Stored 6, Checked out 4)');
    expect(options[7].name?.value).toBe('Oct 8: 4 (Stored 2, Checked out 1, Overdue 1)');
    const picked = options.map((o) => o.properties?.find((p) => p.name === 'selected')?.value.value);
    expect(picked).toEqual([false, false, false, true, true, false, false, false, false, false]);
  });

  it('read only: a named list of the bins', async () => {
    await mount({ selectable: false, series: [], bins: BINS.map((b) => ({ ...b, counts: 3 })) });
    const tree = (await axTree()).filter((n) => !n.ignored);
    expect(tree.find((n) => n.role?.value === 'list')!.name?.value).toBe('Created');
    expect(tree.filter((n) => n.role?.value === 'listitem').map((n) => n.name?.value)[2]).toBe('Oct 3: 3');
    expect(tree.some((n) => n.role?.value === 'listbox')).toBe(false);
  });

  it('describe replaces the words', async () => {
    const el = await mount({ describe: (from, to, n) => `${from.label}${from === to ? '' : `..${to.label}`} = ${n} records` });
    await mouse('mouseMoved', bin(el, 0));
    await settle();
    expect(tip(el)).toBe('Oct 1 = 3 records');
    expect(bin(el, 0).getAttribute('aria-label')).toBe('Oct 1 = 3 records (Stored 2, Checked out 1)');
  });
});

describe('u-histogram — bins that change', () => {
  it('keeps the picked range by id when the bins are replaced, and draws nothing picked when its bins are gone', async () => {
    const warn = vi.spyOn(console, 'warn');
    const el = await mount({ value: ['d2', 'd4'] });
    el.bins = BINS.slice(1);
    await el.updateComplete;
    await settle();
    expect(band(el)!.getBoundingClientRect().left).toBeCloseTo(bin(el, 1).getBoundingClientRect().left, 0);
    el.bins = BINS.slice(6);
    await el.updateComplete;
    expect(band(el)).toBeNull();
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

/** A synthetic pointer event on the plot, at the middle of a bin — for touch and for what the browser alone can send (`pointercancel`). */
function pointer(el: UHistogram, type: string, at: number, pointerType = 'touch', pointerId = 7): void {
  const r = bin(el, at).getBoundingClientRect();
  plot(el).dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, pointerId, pointerType, button: 0, isPrimary: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }));
}

describe('u-histogram — a range survives the host drawing again', () => {
  it('a drag goes on when the app gives the same bins as a new array on every range-input', async () => {
    const el = await mount();
    const seen = changes(el);
    el.addEventListener('range-input', () => { el.bins = BINS.map((b) => ({ ...b })); });
    await mouse('mouseMoved', bin(el, 2));
    await mouse('mousePressed', bin(el, 2));
    await mouse('mouseMoved', bin(el, 3));
    await el.updateComplete;
    await mouse('mouseMoved', bin(el, 5));
    await el.updateComplete;
    expect(band(el)).not.toBeNull();
    await mouse('mouseReleased', bin(el, 5));
    await settle();
    expect(seen.map((d) => d.value)).toEqual([['d2', 'd5']]);
  });

  it('a range stretched from the keyboard goes on the same way, and the cursor stays on its bin', async () => {
    const el = await mount();
    const seen = changes(el);
    el.addEventListener('range-input', () => { el.bins = BINS.map((b) => ({ ...b })); });
    await focusPlot();
    await userEvent.keyboard('{Home}{Shift>}{ArrowRight}{ArrowRight}{/Shift}');
    await el.updateComplete;
    await userEvent.keyboard('{Enter}');
    expect(seen.map((d) => d.value)).toEqual([['d0', 'd2']]);
  });

  it('when a bin of the range is gone the range is dropped and said so; the cursor follows its bin', async () => {
    const el = await mount();
    const inputs: unknown[] = [];
    el.addEventListener('range-input', (e) => inputs.push(e.detail.value));
    await focusPlot();
    await userEvent.keyboard('{Home}{ArrowRight}{ArrowRight}{Shift>}{ArrowRight}{/Shift}');
    el.bins = BINS.slice(1);
    await el.updateComplete;
    expect(plot(el).getAttribute('aria-activedescendant')).toBe('bin-2'); // d3, now third
    expect(band(el)).not.toBeNull();
    el.bins = BINS.slice(4);
    await el.updateComplete;
    expect(band(el)).toBeNull();
    expect(inputs.at(-1)).toBeNull();
  });
});

describe('u-histogram — a range without dragging, and gestures given up', () => {
  it('Shift and a click stretch the range from where the last one started', async () => {
    const el = await mount();
    const seen = changes(el);
    await mouse('mouseMoved', bin(el, 2));
    await mouse('mousePressed', bin(el, 2));
    await mouse('mouseReleased', bin(el, 2));
    await settle();
    await userEvent.keyboard('{Shift>}');
    await mouse('mouseMoved', bin(el, 6));
    await cdp().send('Input.dispatchMouseEvent', { type: 'mousePressed', ...(await point(bin(el, 6))), button: 'left', buttons: 1, clickCount: 1, modifiers: 8 });
    await cdp().send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...(await point(bin(el, 6))), button: 'left', buttons: 0, clickCount: 1, modifiers: 8 });
    await userEvent.keyboard('{/Shift}');
    await settle();
    expect(seen.at(-1)!.value).toEqual(['d2', 'd6']);
  });

  it('Escape during a drag gives it up: nothing is picked on release', async () => {
    const el = await mount({ value: ['d0', 'd0'] });
    const seen = changes(el);
    await mouse('mouseMoved', bin(el, 2));
    await mouse('mousePressed', bin(el, 2));
    await mouse('mouseMoved', bin(el, 5));
    await userEvent.keyboard('{Escape}');
    await mouse('mouseReleased', bin(el, 5));
    await settle();
    expect(seen).toHaveLength(0);
    expect(el.value).toEqual(['d0', 'd0']);
  });

  it('a gesture the browser takes (pointercancel) picks nothing', async () => {
    const el = await mount();
    const seen = changes(el);
    const inputs: unknown[] = [];
    el.addEventListener('range-input', (e) => inputs.push(e.detail.value));
    pointer(el, 'pointerdown', 3);
    pointer(el, 'pointermove', 4);
    pointer(el, 'pointercancel', 4);
    pointer(el, 'pointerup', 4);
    await el.updateComplete;
    expect(seen).toHaveLength(0);
    expect(inputs.at(-1)).toBeNull();
    expect(band(el)).toBeNull();
  });

  it('a finger taps one bin or drags across several; the plot leaves vertical panning to the page', async () => {
    const el = await mount();
    const seen = changes(el);
    expect(getComputedStyle(plot(el)).touchAction).toBe('pan-y');
    pointer(el, 'pointerdown', 4);
    pointer(el, 'pointerup', 4);
    expect(seen.at(-1)!.value).toEqual(['d4', 'd4']);
    pointer(el, 'pointerdown', 1);
    pointer(el, 'pointermove', 3);
    pointer(el, 'pointerup', 3);
    expect(seen.at(-1)!.value).toEqual(['d1', 'd3']);
  });
});

describe('u-histogram — forced colours', () => {
  it('bars are drawn in the text colour and the picked range keeps its edges', async () => {
    await forcedColors(true);
    try {
      const el = await mount({ value: ['d2', 'd4'] });
      expectPaintMode(true);
      const text = getComputedStyle(el).color;
      expect(getComputedStyle(bin(el, 3).querySelector('.part')!).backgroundColor).toBe(text);
      expect(getComputedStyle(bin(el, 0).querySelector('.part')!).backgroundColor).not.toBe(text);
      const b = getComputedStyle(band(el)!);
      expect(parseFloat(b.borderInlineStartWidth)).toBeGreaterThanOrEqual(1);
      expect(b.backgroundColor).toMatch(/, 0\)$/); // no fill: the edges alone say where the range is
      expect(b.borderInlineStartColor).not.toBe(getComputedStyle(document.body).backgroundColor);
    } finally {
      await forcedColors(false);
    }
  });
});

/** Where a real mouse event must go to land on the middle of `target`. */
async function point(target: Element): Promise<{ x: number; y: number }> {
  const r = target.getBoundingClientRect();
  const frame = window.frameElement as HTMLElement | null;
  const f = frame?.getBoundingClientRect();
  const scale = f ? f.width / window.innerWidth : 1;
  return { x: (f?.left ?? 0) + (r.left + r.width / 2) * scale, y: (f?.top ?? 0) + (r.top + r.height / 2) * scale };
}
