// @vitest-environment happy-dom
import { describe, it, expect, afterEach } from 'vitest';
import '../src/components/u-rich-table/URichTable';

/** The new row takes a value only for editable columns, so an input's position among the inputs is not its column's. */
afterEach(() => document.body.replaceChildren());

async function newRow() {
  const el = document.createElement('u-rich-table');
  el.addable = true;
  el.columns = [
    { key: 'id', label: 'No.', editable: false },
    { key: 'name', label: 'Name' },
    { key: 'qty', label: 'Qty', type: 'number' },
  ];
  document.body.append(el);
  await el.updateComplete;
  const created: Record<string, unknown>[] = [];
  el.addEventListener('row-create', (e) => created.push(e.detail.row));
  const inputs = [...el.shadowRoot!.querySelectorAll<HTMLInputElement>('.new-row input')];
  inputs[0].value = 'Bolt';
  inputs[1].value = '3';
  const press = (i: number, key: string) => inputs[i].dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  return { created, press };
}

describe('u-rich-table — the new row with a column it takes no value for', () => {
  it('Enter puts each value under its own column', async () => {
    const { created, press } = await newRow();
    press(0, 'Enter');
    expect(created).toEqual([{ name: 'Bolt', qty: 3 }]);
  });

  it('Tab submits from the last input only', async () => {
    const { created, press } = await newRow();
    press(0, 'Tab');
    expect(created).toEqual([]);
    press(1, 'Tab');
    expect(created).toEqual([{ name: 'Bolt', qty: 3 }]);
  });
});
