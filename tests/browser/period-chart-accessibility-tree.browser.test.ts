/// <reference types="@vitest/browser-playwright" />
import { afterEach, describe, expect, it } from 'vitest';
import '../../src/components/u-period-chart/UPeriodChart';
import type { UPeriodChart } from '../../src/components/u-period-chart/UPeriodChart';
import { axTree } from './ax';
import { expectPaintMode, forcedColors } from './forced-colors';

/** `u-period-chart` — what a screen reader is told (Chromium's accessibility tree) and what is left without colour. */
afterEach(() => { document.body.replaceChildren(); });

async function mount() {
  const el = document.createElement('u-period-chart') as UPeriodChart;
  el.style.cssText = 'display:block;width:400px';
  Object.assign(el, {
    label: 'On time', selectable: true, value: ['b', 'b'],
    slots: ['a', 'b', 'c'].map((id) => ({ id, label: `Week ${id}`, disabled: id === 'c' })),
    describe: (s: { label: string }) => [s.label, '90%'],
    lanes: [{ id: 'l', height: 60, series: [{ type: 'bar', tone: 'muted', values: [3, 4] }, { type: 'line', points: [{ at: 0.5, value: 1 }, { at: 1.5, value: 2 }] }] }],
  });
  document.body.append(el);
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 60));
  return el;
}

describe('u-period-chart — what is told and seen', () => {
  it('is a named list box of the slots that can be picked, with their words', async () => {
    await mount();
    const tree = await axTree();
    expect(tree.filter((n) => n.role?.value === 'listbox').map((n) => n.name?.value)).toEqual(['On time']);
    const options = tree.filter((n) => n.role?.value === 'option');
    expect(options.map((n) => n.name?.value)).toEqual(['Week a, 90%', 'Week b, 90%']);
    expect(options.map((n) => n.properties?.find((p) => p.name === 'selected')?.value.value)).toEqual([false, true]);
  });

  it('keeps lines, bars and the edges of the range in forced colours', async () => {
    await forcedColors(true);
    try {
      const el = await mount();
      expectPaintMode(true);
      const css = (sel: string) => getComputedStyle(el.renderRoot.querySelector(sel)!);
      expect(css('.line').stroke).not.toBe(css('.bar').fill);
      expect(css('.edge').stroke).not.toBe(css('.line').stroke);
      expect(css('.band').fill).toBe('none');
    } finally {
      await forcedColors(false);
    }
  });
});
