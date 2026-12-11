import { describe, it, afterEach, expect } from 'vitest';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { URichTableReact } from '../../src/react';
import type { URichTable } from '../../src/components/u-rich-table/URichTable';
import type { RichTableGroup } from '../../src/components/u-rich-table/types';

/**
 * `URichTableReact` `groupRenderer` — a heading may be a React node. It is mounted in the heading row, follows the group
 * when a row joins it, and is gone when the table stops grouping. Runs in the browser project for the reason the cell
 * renderer test gives (`@lit/react` resolves to its SSR build under Node).
 */

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLElement | null = null;
let root: Root | null = null;

afterEach(async () => {
  if (root) {
    await act(async () => { root!.unmount(); });
    root = null;
  }
  container?.remove();
  container = null;
});

const columns = [{ key: 'title', label: 'Title' }, { key: 'kind', label: 'Kind' }];
const ROWS = [
  { _id: '1', title: 'Alpha', kind: 'ref' },
  { _id: '2', title: 'Bravo', kind: 'gen' },
];
const heading = (g: RichTableGroup) => React.createElement('strong', { className: 'react-heading' }, `${String(g.value)} · ${g.count}`);

const render = async (props: Record<string, unknown>) => {
  await act(async () => {
    root!.render(React.createElement(URichTableReact, { layout: 'table', dataMode: 'client', columns, groupRenderer: heading, ...props }));
  });
  const el = container!.querySelector('u-rich-table') as URichTable;
  await el.updateComplete;
  await act(async () => { await new Promise((r) => setTimeout(r, 30)); });
  return el;
};
const headings = (el: URichTable) =>
  [...el.shadowRoot!.querySelectorAll('tr.group-row strong.react-heading')].map((n) => n.textContent);

describe('URichTableReact — groupRenderer', () => {
  it('mounts a React heading per group, follows a row added to a group, and leaves when grouping stops', async () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    let el = await render({ groupBy: 'kind', data: ROWS });
    expect(headings(el)).toEqual(['ref · 1', 'gen · 1']);

    el = await render({ groupBy: 'kind', data: [...ROWS, { _id: '3', title: 'Charlie', kind: 'ref' }] });
    expect(headings(el)).toEqual(['ref · 2', 'gen · 1']);

    el = await render({ groupBy: undefined, data: ROWS });
    expect(headings(el)).toEqual([]);
    expect(el.shadowRoot!.querySelectorAll('tr.group-row').length).toBe(0);
  });
});
