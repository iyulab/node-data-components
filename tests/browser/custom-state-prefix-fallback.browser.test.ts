import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import '../../src/components/u-rich-table/URichTable';

/**
 * Chromium 90–124 의 `CustomStateSet` 은 `--` 로 시작하지 않는 이름을 `SyntaxError` 로 거부한다. 그런 엔진을 이 창에서
 * 흉내 낸다 — `add`/`delete` 가 접두 없는 이름에 던지게 고친다(지금 Chromium 은 접두 있는 이름도 같은 집합에 담으므로
 * «`--이름` 이 섰는가» 를 `:state(--이름)` 으로 읽는다). `u-rich-table` 이 `selected` 를 싣고 끌 때 던지던 예외를 지킨다.
 */
type Table = HTMLElement & {
  columns: { key: string; label: string }[];
  data: Record<string, unknown>[];
  updateComplete: Promise<unknown>;
  setSelection(ids: Iterable<string>): void;
  clearSelection(): void;
};

describe('u-rich-table `selected` on an engine that only takes `--`-prefixed names (Chromium 90–124)', () => {
  const originalAdd = CustomStateSet.prototype.add;
  const originalDelete = CustomStateSet.prototype.delete;
  let errors: unknown[] = [];
  const onError = (e: ErrorEvent) => { errors.push(e.error ?? e.message); e.preventDefault(); };

  function reject(name: unknown): void {
    if (typeof name === 'string' && !name.startsWith('--')) {
      throw new DOMException(`Failed to execute 'add' on 'CustomStateSet': The specified value '${name}' must start with '--'.`, 'SyntaxError');
    }
  }

  beforeEach(() => {
    document.body.innerHTML = '';
    errors = [];
    window.addEventListener('error', onError);
    CustomStateSet.prototype.add = function (this: CustomStateSet, value: string) { reject(value); return originalAdd.call(this, value); };
    CustomStateSet.prototype.delete = function (this: CustomStateSet, value: string) { reject(value); return originalDelete.call(this, value); };
  });

  afterEach(() => {
    CustomStateSet.prototype.add = originalAdd;
    CustomStateSet.prototype.delete = originalDelete;
    window.removeEventListener('error', onError);
    document.body.innerHTML = '';
  });

  it('publishes `selected` while rows are selected, without throwing', async () => {
    const el = document.createElement('u-rich-table') as Table;
    el.setAttribute('selectable', '');
    el.columns = [{ key: 'name', label: 'Name' }];
    el.data = [{ _id: 'a', name: 'A' }, { _id: 'b', name: 'B' }];
    document.body.appendChild(el);
    await el.updateComplete;

    el.setSelection(['a']);
    await el.updateComplete;
    await el.updateComplete;
    expect(errors).toEqual([]);
    expect(el.matches(':state(--selected)')).toBe(true);

    el.clearSelection();
    await el.updateComplete;
    await el.updateComplete;
    expect(errors).toEqual([]);
    expect(el.matches(':state(--selected)')).toBe(false);
  });
});
