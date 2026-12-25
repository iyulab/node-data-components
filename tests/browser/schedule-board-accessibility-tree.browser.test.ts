/// <reference types="@vitest/browser-playwright" />
import { afterEach, describe, expect, it } from 'vitest';
import { axActive, axTree } from './ax';
import { expectPaintMode, forcedColors } from './forced-colors';
import { ITEMS, bar, mount, root } from './schedule-board-mount';

/** `u-schedule-board` — what a screen reader is told (Chromium's accessibility tree) and what is left without colour. */
afterEach(() => { document.body.replaceChildren(); });

describe('u-schedule-board — what is told and seen', () => {
  it('names every piece of work, row by row in time, in a named group', async () => {
    const { el } = await mount({ selected: 'one' });
    const tree = (await axTree()).filter((n) => !n.ignored);
    expect(tree.filter((n) => n.role?.value === 'group').map((n) => n.name?.value)).toContain('Machines');
    const bars = tree.filter((n) => /button/i.test(n.role?.value ?? '') && n.name?.value !== 'before');
    expect(bars.map((n) => n.name?.value)).toEqual([
      'Done, Press A, Mon 0 – Mon 2', 'Running, Press A, Mon 2 – Tue 1', 'One, Acme, Press A, Tue 2 – Wed 1', 'Two, Press B, Wed 0 – Wed 3', 'Cut, Bench C, Wed 0 – Wed 3',
    ]);
    await el.focusItem('one');
    const now = await axActive();
    expect(now?.name).toContain('One');
    expect(String(now?.props.pressed)).toBe('true');
  });

  it('says how full a day is in the narrow view', async () => {
    await mount({ items: ITEMS.map((i) => (i.id === 'cut' ? { ...i, late: true } : i)) }, 360);
    const names = (await axTree()).filter((n) => !n.ignored && n.role?.value === 'button').map((n) => n.name?.value);
    expect(names).toContain('Press A Mon, 100% full');
    expect(names).toContain('Bench C Wed, 60% full, has a problem');
  });

  it('keeps problems, the selection and the present apart in forced colours', async () => {
    await forcedColors(true);
    try {
      const { el } = await mount({ selected: 'two', items: ITEMS.map((i) => (i.id === 'one' ? { ...i, tone: 'danger' as const } : i)) });
      expectPaintMode(true);
      const css = (id: string) => getComputedStyle(bar(el, id));
      expect(css('one').borderTopStyle).toBe('dashed');
      expect(css('cut').borderTopStyle).toBe('solid');
      expect(css('two').backgroundColor).not.toBe(css('cut').backgroundColor);
      expect(getComputedStyle(root(el).querySelector('.now')!).backgroundColor).not.toBe(getComputedStyle(root(el).querySelector('.scroll')!).backgroundColor);
    } finally {
      await forcedColors(false);
    }
  });
});
