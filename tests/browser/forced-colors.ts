/// <reference types="@vitest/browser-playwright" />
import { expect } from 'vitest';
import { cdp, page } from 'vitest/browser';

/**
 * 강제 색 모드의 픽셀을 재는 도우미.
 *
 * ⚠**전체 페이지 스크린샷(`page.screenshot()` — `element` 없이)을 쓰지 않는다** — 그 호출은 색 모드 에뮬레이션을 풀어, 강제
 * 색을 쟀다고 말하면서 보통 화면을 재게 된다. 요소 스크린샷은 에뮬레이션을 유지한다. 모드는 대상을 «그리기 전» 에 켠다 —
 * 그린 뒤에 켜면 그 요소들이 다시 칠해지지 않을 수 있다.
 */
export async function forcedColors(active: boolean): Promise<void> {
  await cdp().send('Emulation.setEmulatedMedia', {
    features: [{ name: 'forced-colors', value: active ? 'active' : 'none' }],
  });
  await new Promise((r) => setTimeout(r, 50));
}

export type Shot = { data: Uint8ClampedArray; width: number; scale: number; left: number; top: number };

/** `target` 상자의 스크린샷. 좌표는 `pixelIndex` 로 뷰포트 CSS px 에서 바꾼다. */
export async function shot(target: Element): Promise<Shot> {
  const box = target.getBoundingClientRect();
  const raw = (await page.screenshot({ element: target, save: false, base64: true } as never)) as unknown as { base64: string } | string;
  const base64 = typeof raw === 'string' ? raw : raw.base64;
  const img = new Image();
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = reject;
    img.src = `data:image/png;base64,${base64}`;
  });
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0);
  return { data: ctx.getImageData(0, 0, img.width, img.height).data, width: img.width, scale: img.width / box.width, left: box.left, top: box.top };
}

/** 자기 점검 — 지금 문서에 강제 색이 «실제로» 걸려 있는지(미디어 질의가 아니라 칠할 색으로) 단언한다. */
export function expectPaintMode(forced: boolean): void {
  const probe = document.createElement('div');
  probe.style.backgroundColor = 'rgb(1, 2, 3)';
  document.body.append(probe);
  const painted = getComputedStyle(probe).backgroundColor;
  probe.remove();
  expect(painted !== 'rgb(1, 2, 3)', `강제 색 ${forced ? '켜짐' : '꺼짐'} 을 기대 — 그려질 배경색 ${painted}`).toBe(forced);
}
