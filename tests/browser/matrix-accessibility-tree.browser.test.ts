/// <reference types="@vitest/browser-playwright" />
import { describe, it, expect, afterEach } from 'vitest';
import { userEvent } from 'vitest/browser';
import { axTree } from './ax';
import { forcedColors, expectPaintMode } from './forced-colors';
import { cell, mount, settle } from './matrix-mount';

/** `u-matrix` — what a screen reader is told (Chromium's accessibility tree) and what is left without colour. */
afterEach(() => { document.body.replaceChildren(); });

describe('u-matrix — what is told and seen', () => {
  it('is a grid of named buttons to a screen reader', async () => {
    const { el } = await mount({ selectableColumns: true, selectedColumn: 'clerk' });
    const tree = await axTree();
    const named = (role: string) => tree.filter((n) => n.role?.value === role).map((n) => n.name?.value);
    expect(named('grid')).toEqual(['Permissions']);
    expect(named('button')).toContain('Clerk, View records: Allowed, inherited from Guest');
    expect(named('rowheader').some((n) => n?.startsWith('View records'))).toBe(true);
    expect(named('columnheader')).toContain('Capability');
    await userEvent.click(cell(el, 'view', 'clerk'));
    await expect.poll(async () => (await axTree()).filter((n) => n.role?.value === 'menuitemradio').length).toBe(4);
  });

  it('tells a value set here, one that is inherited and an edited one apart without colour', async () => {
    const { el, values } = await mount();
    values['map|admin'] = { value: 'no', was: 'yes', mark: 'changed' };
    values['map|clerk'] = { value: 'yes', was: 'yes', mark: 'blocked' };
    el.cell = (row, column) => values[`${row.id}|${column.id}`] ?? { value: 'yes' };
    await settle();
    const dot = (c: HTMLElement) => getComputedStyle(c.querySelector('.glyph')!, '::after').content;
    expect(dot(cell(el, 'view', 'admin'))).toBe('""');
    expect(dot(cell(el, 'view', 'clerk'))).toBe('none');
    expect(cell(el, 'map', 'admin').querySelector('.was')).not.toBeNull();
    expect(cell(el, 'map', 'clerk').querySelector('.was'), 'the same value as before').toBeNull();
    expect(getComputedStyle(cell(el, 'map', 'admin')).boxShadow).not.toBe('none');
  });

  it('keeps an edited cell’s edge in forced colours', async () => {
    await forcedColors(true);
    try {
      const { el, values } = await mount();
      expectPaintMode(true);
      values['map|admin'] = { value: 'no', mark: 'changed' };
      el.cell = (row, column) => values[`${row.id}|${column.id}`] ?? { value: 'yes' };
      await settle();
      expect(getComputedStyle(cell(el, 'map', 'admin')).borderTopWidth).toBe('2px');
    } finally {
      await forcedColors(false);
    }
  });
});
