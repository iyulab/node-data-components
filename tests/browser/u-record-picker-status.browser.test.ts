import { describe, it, expect, beforeEach } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../../src/components/u-record-picker/URecordPicker';
import { axTree } from './ax.js';

/**
 * 검색 상태(결과 없음 · 검색 실패)는 보조기술에 전해져야 한다. 목록(팝오버) 안의 글은 «나타나는» 것이라 낭독되지 않고,
 * 결과가 없으면 목록이 아예 닫힌다 — 그래서 지속하는 live region 이 알린다. «지속» 이 계약이다: 글이 들어오는 순간에
 * 이미 문서에 있던 요소여야 낭독된다(그 요소를 새로 만들어 끼우면 읽히지 않는다).
 */
type Picker = HTMLElement & {
  search: (q: string) => Promise<{ id: string; label: string }[]>;
  columns: { key: string; label: string }[];
  updateComplete: Promise<unknown>;
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function mount(search: Picker['search']) {
  const p = document.createElement('u-record-picker') as Picker;
  p.setAttribute('label', 'Customer');
  p.style.width = '260px';
  p.search = search;
  p.columns = [{ key: 'label', label: 'Name' }];
  document.body.appendChild(p);
  await p.updateComplete;
  await sleep(60);
  return p;
}
const field = (p: Picker) => p.shadowRoot!.querySelector<HTMLInputElement>('input.main-input')!;
const statusLine = (p: Picker) => p.shadowRoot!.querySelector<HTMLElement>('.status[role="status"]')!;
const typeQuery = async (p: Picker) => {
  await userEvent.click(field(p));
  await userEvent.keyboard('zz');
  await sleep(600);
};

describe('u-record-picker — search status is announced', () => {
  beforeEach(() => { document.body.innerHTML = ''; });

  it('says nothing was found through a status line that was already in the document', async () => {
    const p = await mount(async () => []);
    const line = statusLine(p);
    expect(line, 'the status line exists before any search').toBeTruthy();
    expect(line.textContent).toBe('');
    await typeQuery(p);
    expect(statusLine(p)).toBe(line);
    expect(line.textContent).toBe('No matching item');
    // 눈에는 아무것도 더하지 않는다 — 한 픽셀 상자다.
    const box = line.getBoundingClientRect();
    expect([box.width, box.height]).toEqual([1, 1]);
  });

  it('says the search failed, and says nothing again once the next search succeeds', async () => {
    let fail = true;
    const p = await mount(async (q) => {
      if (fail) throw new Error('down');
      return [{ id: '1', label: `Acme ${q}` }];
    });
    await typeQuery(p);
    expect(statusLine(p).textContent).toBe('Search failed. Try again.');
    fail = false;
    await userEvent.keyboard('z');
    await sleep(600);
    expect(statusLine(p).textContent).toBe('');
  });

  it('is in the accessibility tree as a status', async () => {
    const p = await mount(async () => []);
    await typeQuery(p);
    const nodes = (await axTree()).filter((n) => !n.ignored && n.role?.value === 'status');
    expect(nodes.length, 'a status node').toBeGreaterThan(0);
  });

  it('keeps the dialog\'s error line in the document before and after a failed search', async () => {
    const p = await mount(async () => { throw new Error('down'); });
    const line = p.shadowRoot!.querySelector<HTMLElement>('.dialog-error')!;
    expect(line.getAttribute('role')).toBe('status');
    expect(line.textContent).toBe('');
    (p.shadowRoot!.querySelector('.find-btn') as HTMLElement).click();
    await sleep(300);
    expect(p.shadowRoot!.querySelector('.dialog-error')).toBe(line);
    expect(line.textContent).toContain('Search failed');
  });
});
