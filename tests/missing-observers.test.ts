// @vitest-environment happy-dom
import { describe, it, expect, afterEach, vi } from 'vitest';
import '../src/components/u-rich-table/URichTable';

type Table = HTMLElement & { columns: unknown[]; data: Record<string, unknown>[]; updateComplete: Promise<unknown> };

/** A test DOM such as jsdom has no `ResizeObserver` — the table still renders, without an unhandled rejection. */
describe('where ResizeObserver is missing', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  it('u-rich-table renders its rows, and detaches', async () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const table = document.createElement('u-rich-table') as Table;
    table.columns = [{ key: 'name', label: 'Name' }];
    table.data = [{ _id: 1, name: 'Bolt' }];
    document.body.appendChild(table);
    await expect(table.updateComplete).resolves.toBeDefined();
    expect(table.shadowRoot!.textContent).toContain('Bolt');
    expect(() => table.remove()).not.toThrow();
  });
});
