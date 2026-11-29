import { describe, it, afterEach, expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../../src/components/u-rich-table/URichTable';
import type { URichTable } from '../../src/components/u-rich-table/URichTable';

/**
 * 행 작업의 `disabled(row)` · `disabledReason(row)` — 행마다 막고 «왜» 를 초점 · 호버 · 보조기술에 전한다. 막힌 단추는
 * 격자 안에서 초점을 받고, 누르면 아무 이벤트도 내지 않는다.
 */
const ROWS = [
  { _id: 'a', name: 'Alpha', posted: false },
  { _id: 'b', name: 'Bravo', posted: true },
];
const REASON = 'Posted documents cannot be edited';

let el: URichTable;
afterEach(() => el?.remove());

const wait = (ms = 80) => new Promise((r) => setTimeout(r, ms));

async function mount(layout: 'table' | 'cards') {
  el = document.createElement('u-rich-table') as URichTable;
  el.layout = layout;
  el.columns = [{ key: 'name', label: 'Name' }];
  el.rowActions = [
    { event: 'row-edit', label: 'Edit', icon: 'E', disabled: (row) => row.posted === true, disabledReason: () => REASON },
    { event: 'row-copy', label: 'Copy', icon: 'C', disabled: (row) => row.posted === true },
  ];
  el.data = ROWS;
  document.body.appendChild(el);
  await el.updateComplete;
  await wait();
  return el;
}

const buttons = (label: string) => [...el.shadowRoot!.querySelectorAll<HTMLButtonElement>(`button.row-action[aria-label="${label}"]`)];

function listen() {
  const seen: string[] = [];
  for (const name of ['row-edit', 'row-copy', 'row-activate']) el.addEventListener(name, () => seen.push(name));
  return seen;
}

describe.each(['table', 'cards'] as const)('u-rich-table 행 작업 비활성 (%s)', (layout) => {
  it('🔴막힌 행의 단추만 aria-disabled 이고, 이유가 설명이 된다', async () => {
    await mount(layout);
    const [open, posted] = buttons('Edit');
    expect(open.hasAttribute('aria-disabled')).toBe(false);
    expect(posted.getAttribute('aria-disabled')).toBe('true');
    expect(posted.getAttribute('aria-description')).toBe(REASON);
    expect(posted.disabled, '초점은 받는다').toBe(false);
    expect(posted.hasAttribute('title'), '이유 도움말과 title 이 겹치지 않는다').toBe(false);
    expect(buttons('Copy')[1].getAttribute('aria-disabled')).toBe('true');
    expect(Number(getComputedStyle(posted).opacity)).toBeLessThan(1);
  });

  it('🔴막힌 단추는 눌러도 이벤트를 내지 않고, 막히지 않은 것은 낸다', async () => {
    await mount(layout);
    const seen = listen();
    await userEvent.click(buttons('Edit')[1], { force: true });
    await userEvent.click(buttons('Copy')[1], { force: true });
    buttons('Edit')[1].focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    await wait();
    expect(seen).toEqual([]);
    // the reason tooltip stays open while the focus does, above the row it covers — the click still reaches that row
    await userEvent.click(buttons('Edit')[0]);
    expect(seen).toEqual(['row-edit']);
  });

  it('🔴초점이 가면 이름과 이유가 보인다', async () => {
    await mount(layout);
    buttons('Edit')[1].focus();
    await wait(400);
    const tip = buttons('Edit')[1].parentElement!.querySelector<HTMLElement & { open: boolean }>('u-tooltip')!;
    expect(tip.open).toBe(true);
    expect(tip.textContent).toContain('Edit');
    expect(tip.textContent).toContain(REASON);
    // a non-interactive tooltip lets pointer events through — give it them back to hit-test whether it is clipped
    tip.style.pointerEvents = 'auto';
    const box = tip.getBoundingClientRect();
    const hit = el.shadowRoot!.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    expect(tip.contains(hit) || hit === tip, '표의 넘침에 잘리지 않는다').toBe(true);
  });
});

describe('u-rich-table 행 작업 비활성 — 격자 키보드', () => {
  it('🔴화살표가 막힌 단추에도 간다', async () => {
    await mount('table');
    buttons('Edit')[1].focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(el.shadowRoot!.activeElement).toBe(buttons('Copy')[1]);
    await userEvent.keyboard('{ArrowLeft}');
    expect(el.shadowRoot!.activeElement).toBe(buttons('Edit')[1]);
  });
});
