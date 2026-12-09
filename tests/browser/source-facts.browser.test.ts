/// <reference types="@vitest/browser-playwright" />
import { describe, it, expect, afterEach } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../../src/components/u-source-facts/USourceFacts';
import type { USourceFacts } from '../../src/components/u-source-facts/USourceFacts';
import type { SourceFact } from '../../src/components/u-source-facts/types';
import { Locale } from '@iyulab/components/dist/utilities/Locale.js';
import { axTree } from './ax';

/**
 * `u-source-facts` — a source text beside the facts read from it. The element owns the pairing (numbers, the outline
 * on the passage of the row pointed at), the marks of a fact under review, the narrow layout and where focus goes when
 * a fact is settled. The app owns the controls: they sit in `resolve-<id>` and change `facts`.
 * NEGATIVE: a settled fact shows no reason and no slot; focus the app has placed is left alone.
 */
afterEach(() => { document.body.replaceChildren(); Locale.set('en'); });

const FACTS: SourceFact[] = [
  { id: 'to', label: 'Ship to', value: 'Mireu Garage, 2 places', note: 'address on file' },
  { id: 'foil', label: 'Foil', value: 'Silver (standard)', state: 'review', reason: 'Read as standard silver.' },
  { id: 'due', label: 'Due', value: 'by 10/24', note: 'same as the order' },
  { id: 'file', label: 'Artwork', value: 'logo 2026 foil.pdf', state: 'review', reason: 'The file name says 2026.' },
];

async function mount(width = 760, facts: SourceFact[] = FACTS): Promise<USourceFacts> {
  const el = document.createElement('u-source-facts') as USourceFacts;
  el.style.width = `${width}px`;
  el.sourceLabel = 'As written';
  el.label = 'Facts';
  el.passages = [
    { text: 'Mireu Garage', fact: 'to' }, { text: ' / ' }, { text: '(both sides silver)', fact: 'foil' }, { text: ' / ' },
    { text: 'by 10/24', fact: 'due' }, { text: ' / phone later / ' }, { text: 'logo 2026 foil.pdf', fact: 'file' },
    { text: ' / ' }, { text: 'not a fact we know', fact: 'gone' },
  ];
  el.facts = facts.map((f) => ({ ...f }));
  el.innerHTML = `
    <span slot="resolve-foil"><button id="foil-a">Standard is right</button><button id="foil-b">Two-sided</button></span>
    <span slot="resolve-file"><input id="file-in" aria-label="File"><button id="file-ok">Use it</button></span>
    <span slot="resolve-to"><button id="to-x">never shown</button></span>
    <a slot="source-footer" href="#scan">order-scan.pdf</a>`;
  const before = document.createElement('button');
  before.id = 'before';
  before.textContent = 'before';
  document.body.append(before, el);
  await el.updateComplete;
  return el;
}

const rows = (el: USourceFacts) => [...el.shadowRoot!.querySelectorAll<HTMLElement>('.fact')];
const marks = (el: USourceFacts) => [...el.shadowRoot!.querySelectorAll<HTMLElement>('mark')];
/** Settle a fact the way an app does: a new array, and the controls of that fact taken out. */
async function settle(el: USourceFacts, id: string) {
  el.facts = el.facts.map((f) => (f.id === id ? { ...f, state: 'settled' as const, note: 'confirmed' } : f));
  el.querySelector(`[slot="resolve-${id}"]`)?.remove();
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 30));
}

describe('u-source-facts', () => {
  it('numbers each passage by its fact, leaves unpaired text plain, and marks a fact under review on both sides', async () => {
    const el = await mount();
    expect(marks(el).map((m) => m.querySelector('sup')!.textContent)).toEqual(['1', '2', '3', '4']);
    expect(el.shadowRoot!.querySelector('.text')!.textContent).toContain('not a fact we know');
    expect(rows(el).map((r) => r.querySelector('.no')!.textContent)).toEqual(['1', '2', '3', '4']);

    // Under review: the row says so in words with a mark, gives the reason, and shows the app's controls.
    const [settled, review] = rows(el);
    expect(review.querySelector('.note')!.textContent).toBe('Needs review');
    expect(review.querySelector('.note svg')).not.toBeNull();
    expect(review.querySelector('.reason')!.textContent).toBe('Read as standard silver.');
    expect(el.querySelector<HTMLElement>('#foil-a')!.getBoundingClientRect().width).toBeGreaterThan(0);
    // The passage is underlined as well as tinted — not colour alone.
    const underline = (m: HTMLElement) => getComputedStyle(m).borderBlockEndColor;
    expect(underline(marks(el)[1])).not.toBe(underline(marks(el)[0]));
    // NEGATIVE — a settled fact has no reason and its controls are not rendered.
    expect(settled.querySelector('.reason')).toBeNull();
    expect(settled.querySelector('.note')!.textContent).toBe('address on file');
    expect(el.querySelector<HTMLElement>('#to-x')!.getBoundingClientRect().width).toBe(0);
  });

  it('the words of a fact under review follow the locale', async () => {
    Locale.set('ko');
    const el = await mount();
    expect(rows(el)[1].querySelector('.note')!.textContent).toBe('확인 필요');
  });

  it('outlines the passage of the row under the pointer or holding focus, and only that one', async () => {
    const el = await mount();
    const on = () => marks(el).map((m) => m.hasAttribute('data-on'));
    await userEvent.hover(rows(el)[2]);
    await el.updateComplete;
    expect(on()).toEqual([false, false, true, false]);
    await userEvent.unhover(rows(el)[2]);
    await el.updateComplete;
    expect(on()).toEqual([false, false, false, false]);
    // Keyboard: Tab from outside lands on the first control, and its row's passage is outlined.
    document.getElementById('before')!.focus();
    await userEvent.tab();
    await userEvent.tab();
    expect(document.activeElement?.id).toBe('foil-a');
    await el.updateComplete;
    expect(on()).toEqual([false, true, false, false]);
    expect(getComputedStyle(marks(el)[1]).outlineStyle).toBe('solid');
  });

  it('when the fact whose control was clicked is settled, focus goes to the next fact under review', async () => {
    const el = await mount();
    await userEvent.click(el.querySelector('#foil-a')!);
    expect(document.activeElement?.id).toBe('foil-a');
    await settle(el, 'foil');
    expect(document.activeElement?.id).toBe('file-in');
    // The last one: nothing is left to review, so focus stays on the row that was settled.
    await userEvent.click(el.querySelector('#file-ok')!);
    await settle(el, 'file');
    expect(el.shadowRoot!.activeElement).toBe(rows(el)[3]);
  });

  it('wraps round: settling the last fact under review hands focus to an earlier one', async () => {
    const el = await mount();
    await userEvent.click(el.querySelector('#file-ok')!);
    await settle(el, 'file');
    expect(document.activeElement?.id).toBe('foil-a');
  });

  it('NEGATIVE — focus the app has placed is left alone, and a fact settled from elsewhere moves nothing', async () => {
    const el = await mount();
    await userEvent.click(el.querySelector('#foil-a')!);
    document.getElementById('before')!.focus();
    await settle(el, 'foil');
    expect(document.activeElement?.id).toBe('before');

    const other = await mount();
    document.getElementById('before')!.focus();
    await settle(other, 'foil');
    expect(document.activeElement?.id).toBe('before');
  });

  it('narrower than 560px, the text goes above the facts and a fact takes two lines', async () => {
    const wide = await mount();
    const box = (el: USourceFacts, sel: string) => el.shadowRoot!.querySelector(sel)!.getBoundingClientRect();
    expect(box(wide, '.facts').left).toBeGreaterThanOrEqual(box(wide, '.source').right - 1);
    const row = rows(wide)[0];
    expect(Math.abs(row.querySelector('.label')!.getBoundingClientRect().top - row.querySelector('.value')!.getBoundingClientRect().top)).toBeLessThan(4);

    const narrow = await mount(360);
    expect(box(narrow, '.facts').top).toBeGreaterThanOrEqual(box(narrow, '.source').bottom - 1);
    const r = rows(narrow)[0];
    expect(r.querySelector('.value')!.getBoundingClientRect().top).toBeGreaterThanOrEqual(r.querySelector('.label')!.getBoundingClientRect().bottom - 1);
    // Nothing runs past the element.
    expect(narrow.scrollWidth).toBeLessThanOrEqual(narrow.clientWidth + 1);
  });

  it('with no facts the default slot stands in the list’s place', async () => {
    const el = await mount(760, []);
    const empty = document.createElement('p');
    empty.textContent = 'Not read yet';
    el.append(empty);
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('ol')).toBeNull();
    expect(empty.getBoundingClientRect().width).toBeGreaterThan(0);
    expect(marks(el).length).toBe(0);
  });

  it('what assistive technology gets: a named region for the source and a named list of four items', async () => {
    await mount();
    const nodes = (await axTree()).filter((n) => !n.ignored);
    expect(nodes.some((n) => n.role?.value === 'region' && n.name?.value === 'As written')).toBe(true);
    expect(nodes.some((n) => n.role?.value === 'list' && n.name?.value === 'Facts')).toBe(true);
    expect(nodes.filter((n) => n.role?.value === 'listitem').length).toBe(4);
  });
});
