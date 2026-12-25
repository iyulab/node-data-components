/// <reference types="@vitest/browser-playwright" />
import { afterEach, describe, expect, it } from 'vitest';
import { axTree } from './ax';
import { expectPaintMode, forcedColors } from './forced-colors';
import { at, cell, mount } from './floor-plan-mount';

/** `u-floor-plan` — what a screen reader is told (Chromium's accessibility tree) and what is left without colour. */
afterEach(() => { document.body.replaceChildren(); });

describe('u-floor-plan — what is told and seen', () => {
  it('is a named group of units with named, pressed or unavailable cells', async () => {
    const { el } = await mount({ selected: at('r2', 4, 2) });
    el.picking = { source: at('r2', 4, 2), available: (c) => c.column === 1 };
    await el.updateComplete;
    const tree = await axTree();
    const names = (role: string) => tree.filter((n) => n.role?.value === role).map((n) => n.name?.value);
    expect(names('group')).toContain('Level 2');
    expect(names('group')).toContain('R-2, 50%');
    const button = (name: string) => tree.find((n) => n.role?.value === 'button' && n.name?.value === name)!;
    const prop = (name: string, p: string) => button(name).properties?.find((x) => x.name === p)?.value.value;
    expect(prop('R-2 4-2: 46 / 40', 'pressed')).toBe('true');
    expect(prop('R-2 4-3: 20 / 40', 'disabled')).toBe(true);
    expect(prop('R-2 4-1: 20 / 40', 'disabled')).toBeFalsy();
  });

  it('keeps the edges of cells and of the selected one in forced colours', async () => {
    await forcedColors(true);
    try {
      const { el } = await mount({ selected: at('r2', 4, 2) });
      expectPaintMode(true);
      expect(getComputedStyle(cell(el, 'r1', 5, 1)).borderTopStyle).toBe('solid');
      expect(getComputedStyle(cell(el, 'r2', 4, 2)).outlineStyle).toBe('solid');
    } finally {
      await forcedColors(false);
    }
  });
});
