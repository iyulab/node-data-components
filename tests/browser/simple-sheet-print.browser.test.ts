/// <reference types="@vitest/browser-playwright" />
import { describe, it, expect, afterEach } from 'vitest';
import { cdp } from 'vitest/browser';
import '../../src/components/simple-sheet/USimpleSheet';
import type { SheetColumn } from '../../src/components/simple-sheet/USimpleSheet';

/** Paper does not scroll: a sheet prints every row that has a value, and all of its columns. */
type Sheet = HTMLElement & { data: string[][]; rows: number; cols: number; columns?: SheetColumn[]; updateComplete: Promise<unknown> };
const setMedia = async (media: 'print' | '') => {
  await cdp().send('Emulation.setEmulatedMedia', { media });
};
const mount = async (props: Partial<Sheet>, width = 700) => {
  const box = document.createElement('div');
  box.style.width = `${width}px`;
  const el = document.createElement('u-simple-sheet') as Sheet;
  Object.assign(el, props);
  box.append(el);
  document.body.append(box);
  await el.updateComplete;
  return el;
};
const rowsShown = (el: Sheet) => [...el.shadowRoot!.querySelectorAll('tbody tr')].filter((tr) => tr.getClientRects().length > 0).length;
const values = (n: number, cols = 2) => Array.from({ length: n }, (_, r) => Array.from({ length: cols }, (_, c) => `r${r + 1}c${c + 1}`));

afterEach(async () => { await setMedia(''); document.body.replaceChildren(); });

describe('a printed sheet', () => {
  it('is as tall as its values, whatever height the page gave it on screen', async () => {
    const el = await mount({ data: values(20), rows: 40, cols: 2 });
    el.style.height = '200px';
    expect(el.getBoundingClientRect().height).toBe(200);
    await setMedia('print');
    expect(rowsShown(el)).toBe(20);
    const last = el.shadowRoot!.querySelectorAll('tbody tr')[19]!.getBoundingClientRect();
    expect(last.bottom).toBeLessThanOrEqual(el.getBoundingClientRect().bottom + 0.5);
    await setMedia('');
    expect(rowsShown(el)).toBe(40);
  });

  it('keeps an empty row between values, and does not count what a computed column writes in empty rows', async () => {
    const el = await mount({ data: [['a'], [''], ['b']], rows: 10, columns: [{ label: 'n' }, { label: 'sum', compute: () => '0' }] });
    await setMedia('print');
    expect(rowsShown(el)).toBe(3);
  });

  it('with no values is a blank form', async () => {
    const el = await mount({ data: [], rows: 12, cols: 3 });
    await setMedia('print');
    expect(rowsShown(el)).toBe(12);
  });

  it('wider than the page takes the width of the page, its columns in their proportions', async () => {
    const el = await mount({ data: values(3, 14), cols: 14, columns: values(1, 14)[0]!.map((label, i) => ({ label, width: i === 0 ? 160 : 80 })) });
    await setMedia('print');
    const table = el.shadowRoot!.querySelector('table')!.getBoundingClientRect();
    expect(table.width).toBeLessThanOrEqual(700);
    const [first, second] = [...el.shadowRoot!.querySelectorAll('th.col-header')].map((th) => th.getBoundingClientRect().width);
    expect(first! / second!).toBeCloseTo(2, 1);
  });

  it('narrower than the page keeps its own width', async () => {
    const el = await mount({ data: values(3), cols: 2 });
    const width = () => el.shadowRoot!.querySelector('table')!.getBoundingClientRect().width;
    const onScreen = width();
    await setMedia('print');
    expect(Math.abs(width() - onScreen)).toBeLessThanOrEqual(1);
  });
});
