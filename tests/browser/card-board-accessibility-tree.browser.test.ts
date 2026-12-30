/// <reference types="@vitest/browser-playwright" />
import { html } from 'lit';
import { afterEach, describe, expect, it } from 'vitest';
import { axActive, axTree } from './ax';
import { CARDS, card, column, mount, root } from './card-board-mount';
import { expectPaintMode, forcedColors } from './forced-colors';

/** `u-card-board` — what a screen reader is told (Chromium's accessibility tree) and what is left without colour. */
afterEach(async () => { await forcedColors(false); document.body.replaceChildren(); });

describe('u-card-board — what is told and seen', () => {
  it('names the board, its columns with their counts, and every card in a list', async () => {
    const { el } = await mount({ cards: CARDS.map((c) => ({ ...c, content: html`<b>drawn ${c.id}</b>` })) });
    const tree = (await axTree()).filter((n) => !n.ignored);
    const groups = tree.filter((n) => n.role?.value === 'group').map((n) => n.name?.value);
    expect(groups).toEqual(['Workshop', 'Waiting 2', 'Print 2 / 2', 'Bind 1 / 3', 'Check 0 / 1']);
    expect(tree.filter((n) => n.role?.value === 'listitem').length).toBe(5);
    const buttons = tree.filter((n) => /button/i.test(n.role?.value ?? '')).map((n) => n.name?.value).filter((n) => n !== 'before' && n !== 'after');
    expect(buttons).toEqual(['Atlas', 'Botany', 'Cookbook', 'Cookbook to Bind', 'Diary', 'Essays']);
    // The drawing is not read on top of the name.
    expect(tree.some((n) => String(n.name?.value).includes('drawn'))).toBe(false);
    await el.focusCard('e');
    expect((await axActive())?.name).toBe('Essays');
  });

  it('puts column names under the heading of the page, and groups under theirs', async () => {
    const levels = async () => (await axTree()).filter((n) => !n.ignored && n.role?.value === 'heading')
      .map((n) => [String(n.name?.value).split(' ')[0], n.properties?.find((p) => p.name === 'level')?.value.value]);
    const { el } = await mount({ cards: CARDS.map((c) => ({ ...c, group: c.column === 'wait' ? 'Late' : undefined })) });
    expect(await levels()).toEqual([['Waiting', 2], ['Late', 3], ['Print', 2], ['Bind', 2], ['Check', 2]]);
    el.level = 3;
    await el.updateComplete;
    expect((await levels()).slice(0, 2)).toEqual([['Waiting', 3], ['Late', 4]]);
  });

  it('is a dialog with its title and text while it asks', async () => {
    await mount({ question: { column: 'print', title: 'Print is full', text: 'Two at most.', choices: [{ id: 'x', label: 'All the same' }] } });
    const dialog = (await axTree()).find((n) => n.role?.value === 'alertdialog');
    expect(dialog?.name?.value).toBe('Print is full');
    expect((await axActive())?.name).toBe('All the same');
  });

  it('keeps cards, places and the card to look at apart in forced colours', async () => {
    await forcedColors(true);
    const { el } = await mount({ cards: CARDS.map((c) => ({ ...c, highlighted: c.id === 'c' })) });
    expectPaintMode(true);
    expect(getComputedStyle(card(el, 'c')).outlineStyle).toBe('solid');
    expect(getComputedStyle(card(el, 'd')).outlineStyle).toBe('none');
    expect(getComputedStyle(column(el, 'bind').querySelector('.place')!).borderTopStyle).toBe('dashed');
    expect(root(el).querySelectorAll('.card').length).toBe(5);
  });
});
