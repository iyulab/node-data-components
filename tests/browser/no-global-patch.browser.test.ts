import { expect, test } from 'vitest';

/**
 * Importing the package must leave the platform alone. The `adoptedStyleSheets` setter belongs to every shadow root on
 * the page, so a wrapper installed here would change what an assignment means for elements of other libraries too.
 */
test('importing the package leaves ShadowRoot.adoptedStyleSheets native', async () => {
  const own = () => Object.getOwnPropertyDescriptor(ShadowRoot.prototype, 'adoptedStyleSheets');
  const before = own();
  await import('../../src/index');
  await import('../../src/react');
  expect(own()?.set).toBe(before?.set);

  const root = document.createElement('div').attachShadow({ mode: 'open' });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(':host { color: red; }');
  root.adoptedStyleSheets = [sheet];
  root.adoptedStyleSheets = [];
  expect(root.adoptedStyleSheets).toHaveLength(0);
});
