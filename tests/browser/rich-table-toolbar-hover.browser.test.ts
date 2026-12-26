import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import lightCss from '@iyulab/components/styles/light.css?raw';
import darkCss from '@iyulab/components/styles/dark.css?raw';
import '../../src/components/u-rich-table/URichTable';

/** 도구 줄의 채운 단추는 올려 둔 동안에도 글자가 읽힌다(4.5:1). 다크의 글자 단(-strong)은 밝아서 면으로 쓰면 안 된다. */
beforeAll(() => {
  const s = document.createElement('style');
  s.textContent = `${lightCss}\n${darkCss}`;
  document.head.appendChild(s);
});
afterEach(() => { document.body.replaceChildren(); document.documentElement.removeAttribute('theme'); });

function rgb(color: string): number[] {
  const c = document.createElement('canvas').getContext('2d')!;
  c.fillStyle = color; c.fillRect(0, 0, 1, 1);
  return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3);
}
const lum = (p: number[]) => { const [r, g, b] = p.map((v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a: string, b: string) => { const [x, y] = [lum(rgb(a)), lum(rgb(b))]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

describe('u-rich-table toolbar buttons under the pointer', () => {
  for (const theme of ['light', 'dark']) {
    it(`keeps its text readable in the ${theme} theme`, async () => {
      document.documentElement.setAttribute('theme', theme);
      const el = document.createElement('u-rich-table');
      Object.assign(el, { columns: [{ key: 'a', label: 'A', editable: true }], data: [{ a: 1 }], totalCount: 1, addable: true, editable: true });
      document.body.appendChild(el);
      await el.updateComplete;
      const buttons = [...el.shadowRoot!.querySelectorAll<HTMLElement>('.toolbar :is(.btn-primary, .btn-success)')];
      expect(buttons.length).toBeGreaterThan(0);
      for (const b of buttons) {
        const rest = getComputedStyle(b).backgroundColor;
        await userEvent.hover(b);
        await expect.poll(() => getComputedStyle(b).backgroundColor).not.toBe(rest);
        const { color, backgroundColor } = getComputedStyle(b);
        expect(contrast(color, backgroundColor), `${b.className} ${color} on ${backgroundColor}`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});
