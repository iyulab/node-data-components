import { describe, it, expect, beforeEach, beforeAll } from 'vitest';

/**
 * **WCAG 2.2 SC 2.5.8 Target Size (Minimum) — 24×24 CSS px** 게이트.
 *
 * `@iyulab/components` 의 같은 이름 파일에서 `chat-components`를
 * 거쳐 이식했다. 판정 규칙·간격 예외 모델링·형제 태그 걸러내기는 **같은 형태**이고, 다른 것은
 * 이 패키지의 구성뿐이다. 근거는 `components` 쪽 파일 머리말이 정본이므로 되풀이하지 않는다.
 *
 * ## ⚠ 이 패키지의 타깃은 «격자 안»에 있다
 *
 * 네 컴포넌트 중 둘은 데이터 격자(`u-rich-table`·`u-simple-sheet`)이고, 재야 할 것은 정렬
 * 헤더·선택 체크박스·셀처럼 **서로 붙어 있는** 타깃이다. 나머지 둘은 조작부를 형제
 * `u-button` 으로 놓을 뿐이라 대상이 아니다.
 */

const MIN = 24;

interface Measured {
  w: number;
  h: number;
  cx: number;
  cy: number;
}

function measure(el: Element): Measured {
  const r = el.getBoundingClientRect();
  return { w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
}

/** SC 2.5.8 «간격 예외» — 중심 간 거리가 24px 이상이면 24px 원이 겹치지 않는다. */
function spacingSatisfied(target: Measured, others: Measured[]): boolean {
  return others.every((o) => Math.hypot(target.cx - o.cx, target.cy - o.cy) >= MIN);
}

type Verdict = 'meets-size' | 'exempt-by-spacing' | 'undersized';

function judge(target: Measured, others: Measured[]): Verdict {
  if (target.w >= MIN && target.h >= MIN) return 'meets-size';
  return spacingSatisfied(target, others) ? 'exempt-by-spacing' : 'undersized';
}

/**
 * 섀도 DOM 안쪽에서 셀렉터로 고른다.
 *
 * ⚠`components` 쪽 게이트는 `part` 로 고르는 헬퍼를 따로 두지만 **여기서는 쓰지 않는다** —
 * 이 패키지의 타깃은 대부분 `part` 가 붙지 않은 내부 컨트롤(`button.nav-button` ·
 * `a.caption` · `th`)이라 셀렉터 하나로 충분하다. 쓰지 않는 헬퍼를 «나중에 쓸지도»로
 * 남겨 두면 그것이 곧 고아 코드다.
 */
function inShadow(host: Element, sel: string): Element[] {
  const root = (host as HTMLElement & { shadowRoot?: ShadowRoot }).shadowRoot;
  return root ? Array.from(root.querySelectorAll(sel)) : [];
}

/**
 * 🔴**hit-test 축**(세 게이트 공통) — 타깃의 중심과 1px 안쪽 네 가장자리를 실제로 누르면 그 타깃이 받는가.
 *
 * `getBoundingClientRect` 는 조상의 `overflow` 가 자른 부분도, 닫혀서 보이지 않는 요소의 박스도 그대로 보고한다 — 크기만
 * 재면 ***보이지도 눌리지도 않는 타깃이 통과한다.*** 실제로 그랬다: components 게이트의 `u-input` 접미 아이콘(좁은 필드에서
 * 밖으로 밀려나 잘렸다)과, 닫힌 채 띄운 대화상자 픽스처(닫기 버튼 중심을 누르면 `body` 가 받았다).
 *
 * - **사용자가 스크롤로 닿을 수 있으면 닿는 것이다** — 점마다, 그 점이 보이도록 `overflow: auto|scroll` 조상과 창만 스크롤한
 *   뒤 잰다(표·시트·블록이 러너의 좁은 뷰포트를 넘어 `elementFromPoint` 가 `null` 을 돌려줬고, 뷰포트보다 넓은
 *   타깃은 양 끝을 한 화면에 담을 수 없다). `overflow: hidden|clip` 조상은 사용자가 움직일 수 없으므로 **건드리지 않는다** —
 *   `scrollIntoView` 는 그것까지 스크롤해 잘린 타깃을 통과시킨다. 움직인 스크롤은 점마다 돌려놓는다.
 * - 판정은 타깃이 속한 트리(`getRootNode()`)에서 한다. 그 트리로 retarget 되어 **호스트**가 돌아오면, 그 점이 타깃 안
 *   `<slot>` 에 꽂힌 라이트 DOM 내용 위일 때 타깃이 받은 것으로 센다(링크 안에 꽂힌 글자 등).
 * - ⚠**이웃 타깃이 받은 것은 봐주지 않는다.** 붙어 있는 격자 셀의 경계선 때문에 가장자리를 이웃에 양보하는 면제를
 *   시험해 봤지만, 네거티브 컨트롤로 끄자 **어떤 픽스처도 빨개지지 않았다** — 셀 가장자리의 불일치는 경계선이
 *   아니라 뷰포트 밖이었다. 쓰이지 않는 면제는 조용한 미탐이라 걷어냈다. 필요해지면 그 픽스처가 빨강으로 알린다.
 *
 * ⚠이 헬퍼는 세 게이트(components · chat-components · data-components)에 **같은 코드로** 한 벌씩 있다 — 고치면 셋 다.
 */
type HitPoint = readonly [name: string, fx: number, fy: number, ox: number, oy: number];

const HIT_POINTS: HitPoint[] = [
  ['중심', 0.5, 0.5, 0, 0],
  ['왼', 0, 0.5, 1, 0],
  ['오른', 1, 0.5, -1, 0],
  ['위', 0.5, 0, 0, 1],
  ['아래', 0.5, 1, 0, -1],
];

function describeEl(el: Element | null): string {
  if (!el) return 'null';
  const cls = el.getAttribute('class');
  return `${el.localName}${cls ? `.${cls.split(' ')[0]}` : ''}`;
}

function unreachablePoints(el: Element): Array<{ point: string; hit: string }> {
  const root = el.getRootNode() as Document | ShadowRoot;
  const host = root instanceof ShadowRoot ? root.host : null;
  const at = (p: HitPoint): [number, number] => {
    const r = el.getBoundingClientRect();
    return [r.left + r.width * p[1] + p[3], r.top + r.height * p[2] + p[4]];
  };
  const misses: Array<{ point: string; hit: string }> = [];
  for (const p of HIT_POINTS) {
    const restore = revealPoint(el, () => at(p));
    try {
      const [x, y] = at(p);
      const hit = root.elementFromPoint(x, y);
      const ok = !!hit && (hit === el || el.contains(hit) || (hit === host && slottedContentAt(el, x, y)));
      if (!ok) misses.push({ point: p[0], hit: describeEl(hit) });
    } finally {
      restore();
    }
  }
  return misses;
}

/** 평탄 트리의 부모 — 슬롯에 꽂혔으면 그 슬롯, 섀도 루트면 그 호스트. */
function flatParent(node: Node): Element | null {
  const slot = (node as Element).assignedSlot;
  if (slot) return slot;
  const parent = node.parentNode;
  if (parent instanceof ShadowRoot) return parent.host;
  return parent instanceof Element ? parent : null;
}

/** 그 점이 보이도록 사용자가 스크롤할 수 있는 조상과 창을 움직인다. 돌려놓는 함수를 돌려준다. */
function revealPoint(el: Element, point: () => [number, number]): () => void {
  const moved: Array<[Element, number, number]> = [];
  for (let a = flatParent(el); a && a !== document.documentElement && a !== document.body; a = flatParent(a)) {
    const cs = getComputedStyle(a);
    const canX = /auto|scroll/.test(cs.overflowX) && a.scrollWidth > a.clientWidth;
    const canY = /auto|scroll/.test(cs.overflowY) && a.scrollHeight > a.clientHeight;
    if (!canX && !canY) continue;
    const [x, y] = point();
    const box = a.getBoundingClientRect();
    const left = box.left + a.clientLeft;
    const top = box.top + a.clientTop;
    const before: [Element, number, number] = [a, a.scrollLeft, a.scrollTop];
    if (canX && (x < left || x >= left + a.clientWidth)) a.scrollLeft += x - (left + a.clientWidth / 2);
    if (canY && (y < top || y >= top + a.clientHeight)) a.scrollTop += y - (top + a.clientHeight / 2);
    if (a.scrollLeft !== before[1] || a.scrollTop !== before[2]) moved.push(before);
  }
  const wx = window.scrollX;
  const wy = window.scrollY;
  const [x, y] = point();
  const vw = document.documentElement.clientWidth;
  const vh = document.documentElement.clientHeight;
  const dx = x < 0 || x >= vw ? x - vw / 2 : 0;
  const dy = y < 0 || y >= vh ? y - vh / 2 : 0;
  if (dx || dy) window.scrollBy(dx, dy);
  return () => {
    window.scrollTo(wx, wy);
    for (const [a, l, t] of moved.reverse()) {
      a.scrollLeft = l;
      a.scrollTop = t;
    }
  };
}

/**
 * 🔴**포인터 고아** — 포인터 커서를 보이는데 상호작용 요소가 아닌 것(클릭 핸들러만 가진 `div` 따위). 이 게이트의 대상 도출은
 * 픽스처의 `targets` 선택자에 기대므로 **선택자 밖의 클릭 대상은 크기 판정 전에 시야에서 사라진다** — 그리고 그런 요소는 대개
 * 키보드로도 닿지 않는다(SC 2.1.1). u-widgets e2e 게이트가 인용 링크 `div` 로 실측한 부류다.
 *
 * - 가장 바깥 요소만 센다(자식은 커서를 상속한다). 섀도 루트 안까지 내려간다. `display: none` 인 가지는 건너뛴다 —
 *   숨긴 요소도 계산된 커서를 돌려주므로, 거르지 않으면 보이지 않는 라벨에 발화한다(`u-radio` 의 빈 필드 머리 실측).
 * - **상호작용으로 치는 것**: 네이티브 컨트롤 · 링크 · `summary` · `tabindex` 를 가진 것(로빙 그룹의 `-1` 조각 포함) · 위젯 역할 ·
 *   `label`(누르면 컨트롤을 활성화·포커스하는 대리자 — 키보드는 컨트롤 자신으로 간다) ·
 *   **섀도 안에(몇 겹이든) 상호작용 요소를 가진 커스텀 엘리먼트 호스트** · **컨트롤을 품은 래퍼**(누를 면 확장).
 * - 🔴**면제는 컨트롤 «안쪽» 으로만 물려준다** — `tabindex` 만 가진 컨테이너(격자 호스트)는 자기만 면제되고 자손은 따로 잰다.
 * - ⚠원리적 한계 둘: 키 처리가 실제로 있는지는 재지 못한다(역할·탭인덱스의 «존재» 만 본다) · 컨트롤을 품었지만 **다른 동작**을
 *   하는 래퍼(정렬하는 머리 칸이 메뉴 버튼을 품는 경우)는 래퍼 면제에 가려진다.
 * - 지목됐지만 아직 고치지 않은 것은 게이트마다 `POINTER_ORPHAN_PINS` 에 이유와 함께 둔다(크기 핀과 같은 규율).
 */
const POINTER_INTERACTIVE =
  'button, a[href], input, select, textarea, summary, [tabindex], [contenteditable=""], [contenteditable="true"], ' +
  '[role="button"], [role="link"], [role="checkbox"], [role="radio"], [role="switch"], [role="tab"], ' +
  '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="option"], [role="slider"], ' +
  '[role="treeitem"], [role="gridcell"], [role="spinbutton"], [role="combobox"]';

function pointerOrphans(root: Element): string[] {
  const found = new Set<string>();
  // 섀도 안의 섀도까지 본다 — 링크를 감싼 래퍼(`<u-sidebar-link>` → `<u-link>` → `<a>`)는 컨트롤이 두 겹 아래에 있다.
  const interactiveHost = (el: Element): boolean => {
    const sr = (el as HTMLElement & { shadowRoot?: ShadowRoot }).shadowRoot;
    if (!sr) return false;
    if (sr.querySelector(POINTER_INTERACTIVE)) return true;
    return Array.from(sr.querySelectorAll('*')).some((d) => d.localName.includes('-') && interactiveHost(d));
  };
  const visit = (el: Element, parentPointer: boolean, insideInteractive: boolean): void => {
    const style = getComputedStyle(el);
    if (style.display === 'none') return;
    const pointer = style.cursor === 'pointer';
    const control = el.matches(POINTER_INTERACTIVE.replace('[tabindex], ', '')) || el.localName === 'label';
    // 컨트롤을 품은 «누를 면 확장» 래퍼(별점 기호 줄 · 슬라이더 트랙)는 고아가 아니다 — 키보드는 안의 컨트롤로 간다.
    //   ⚠그래서 «컨트롤을 품었지만 다른 동작을 하는» 래퍼(머리 칸이 정렬하면서 메뉴 버튼을 품는 경우)는 원리적으로 못 잡는다.
    const wrapsControl = !!el.querySelector(POINTER_INTERACTIVE);
    const interactive = insideInteractive || control || el.matches('[tabindex]') || interactiveHost(el) || wrapsControl;
    if (pointer && !parentPointer && !interactive) found.add(describeEl(el));
    // 🔴면제는 «컨트롤 안쪽» 에만 물려준다 — 포커스를 받는 «컨테이너»(`tabindex` 를 가진 격자 호스트 따위) 아래를 통째로
    //   면제하면 그 안의 클릭 전용 조각이 전부 가려진다(flex-table 정렬 헤더가 호스트의 `tabindex=0` 뒤에 숨었다).
    const sr = (el as HTMLElement & { shadowRoot?: ShadowRoot }).shadowRoot;
    for (const child of Array.from(sr ? [...sr.children, ...el.children] : el.children)) {
      visit(child, pointer, insideInteractive || control);
    }
  };
  visit(root, false, false);
  return [...found].sort();
}

/** 타깃 안 `<slot>` 에 꽂힌 라이트 DOM 내용 중 그 점을 덮는 것이 있는가. */
function slottedContentAt(el: Element, x: number, y: number): boolean {
  for (const slot of Array.from(el.querySelectorAll('slot'))) {
    for (const n of slot.assignedNodes({ flatten: true })) {
      let rects: DOMRect[];
      if (n instanceof Element) {
        rects = [n.getBoundingClientRect()];
      } else {
        const range = document.createRange();
        range.selectNodeContents(n);
        rects = Array.from(range.getClientRects());
      }
      if (rects.some((q) => x >= q.left && x <= q.right && y >= q.top && y <= q.bottom)) return true;
    }
  }
  return false;
}

/**
 * 🔴**체크박스·라디오의 포인터 타깃은 입력 자체가 아니라 «활성화 라벨»이다.** 라벨을 누르면
 * 토글되므로 SC 2.5.8 이 재는 「포인터 동작을 받는 영역」은 라벨 전체다(네이티브 입력은
 * 13×13 이지만 라벨은 그보다 크게 만들 수 있다 — 입력에 치수를 주면 브라우저가 체크 글리프를
 * 함께 키워 시각이 바뀐다).
 *
 * ⚠**규칙이라 손으로 쓴다** — 어떤 라벨이 «활성화»하는지는 도출이 아니라 우리 지식이다.
 * ⚠**체크박스·라디오에만** 적용한다: 텍스트 입력의 라벨까지 넓히면 정당한 미달을 숨기는
 * 쪽으로만 작용한다. `u-widgets` 게이트가 같은 규칙을 같은 이유로 쓴다.
 */
function resolveTarget(el: Element): Element {
  const input = el as HTMLInputElement;
  const usesLabel = el.tagName === 'INPUT' && (input.type === 'checkbox' || input.type === 'radio');
  return (usesLabel && input.labels?.[0]) || el;
}

// ---------------------------------------------------------------------------
// 규칙 — 손으로 쓴다 (도출할 수 없는 우리 지식)
// ---------------------------------------------------------------------------

/**
 * 포인터 타깃이 아닌 것 — 대화 스트림에 그려지는 **표시물**과 레이아웃 컨테이너.
 * 사용자가 «활성화»하는 영역이 아니므로 자를 대면 정당한 블록 전건에 발화한다.
 */
const NOT_A_TARGET = new Set<string>([
  // 🔴**타깃이 «형제 컴포넌트»인 것 — 그 크기는 `@iyulab/components` 의 계약이다.**
  //   `u-data-view` 는 모드 전환 `u-button` 들을 «놓을» 뿐 치수를 정하지 않는다. 여기서 또 재면
  //   판정이 두 곳으로 갈려 드리프트하고, 우리가 고칠 수 없는 미달이 이 스위트를 빨갛게 만든다.
  //   🔴(정정) `u-record-picker` 는 여기 있었으나 **틀렸다** — 입력칸·지우기(역할·
  //   핸들러를 준 우리 타깃)·대화상자 검색칸을 스스로 가진다. `FIXTURES` 로 옮겼다.
  'u-data-view',
  // `u-source-facts` 는 누를 것을 스스로 그리지 않는다 — 고칠 자리의 컨트롤은 앱이 슬롯에 놓고, 줄은 초점을 «받아 둘» 뿐이다.
  'u-source-facts',
]);

/**
 * 타깃을 «갖고 있지만» 아직 대표 픽스처를 쓰지 않은 것.
 * ⚠**이 목록은 「통과」가 아니라 「미판정」이다.**
 */
const NEEDS_FIXTURE = new Set<string>([]);

/**
 * 🔴**측정 결과 미달인데 «치수를 올리는 것이 시각적 공개 계약 변경»이라 사람 판단이 필요한 것.**
 * 여기 있는 동안 이 파일은 그것을 **미달로 단언**하므로 스위트는 초록이고, 치수를 올리면
 * 빨개진다 — 그때 이 집합에서 빼는 것이 완료 신호다.
 */
const UNDERSIZED_PINS = new Set<string>([]);

/**
 * 🔴**SC 2.5.8 「인라인」 예외** — *"타깃이 문장 안에 있거나, 그 크기가 타깃 아닌 텍스트의
 * `line-height` 에 의해 제약되는 경우"* 는 규격이 명시적으로 면제한다.
 *
 * `u-ref-tag` 는 답변 본문 **문장 안에** 삽입되는 인용 배지다(마크다운 렌더가 `ref` 자리
 * 표시자를 이 태그로 바꾼다). 실측 **10×15** 인데, 이것을 24px 로 키우면 ***줄 높이를 밀어
 * 본문 조판이 깨진다*** — 규격이 이 예외를 둔 이유가 정확히 그것이다.
 *
 * ⚠**면제는 이름으로 좁게 준다** — 「인라인처럼 보이는 것」을 자동 판정하려면 문맥을 읽어야
 * 하고, 넓은 면제는 조용한 미탐이 된다(`u-widgets` 게이트가 같은 규칙을 같은 이유로 쓴다).
 * ⚠**면제해도 재기는 한다** — 픽스처를 유지하므로 실측값이 테스트 이름과 함께 보고된다.
 */
const INLINE_PROSE = new Set<string>([]);

/**
 * 🔴**포인터 고아 핀** — `pointerOrphans` 가 지목했지만 아직 고치지 않은 것(`요소.첫클래스`). 여기 있는 동안 실측 단언이 그것을 건너뛴다.
 * 고치면 빼는 것이 완료 신호다. 새로 넣을 때는 왜 지금 고치지 않는지를 함께 적는다.
 *
 * ⚠이 패키지에는 «고치지 않은 것» 이 아니라 **«키보드 등가가 따로 있는 포인터 단축»** 이 남아 있다 — 스프레드시트의 행 번호·열
 * 머리·모서리는 셀 격자(포커스를 받는 컨테이너)의 키로 같은 선택을 한다. 요소 자체를 버튼으로 만들면 탭 정지가 행·열 수만큼
 * 늘어 격자 키보드 모델을 해친다. 등가 키는 컴포넌트 테스트가 잰다(아래 파일명). 해소된 것: rich-table 정렬 헤더·행 메뉴(버튼) ·
 * 시트 후보 목록(`role=option`, 입력이 combobox).
 */
const POINTER_ORPHAN_PINS = new Set<string>([
  'td.row-num', //    u-simple-sheet 행 번호 → 등가 Shift+Space (tests/u-simple-sheet-keyboard-select.test.ts)
  'th.col-header', // u-simple-sheet 열 머리 → 등가 Ctrl+Space (같은 파일)
  'th.corner', //     u-simple-sheet 모서리 → 등가 Ctrl+A(기존)
]);

interface Fixture {
  html: string;
  /**
   * 🔴**상태 이름** — 한 태그가 «열린 상태에서만 렌더되는 타깃» 을 가지면 상태마다 픽스처를 둔다
   * (`FIXTURES` 값이 배열). `components`·`chat-components` 게이트와 같은 형태다.
   */
  state?: string;
  /**
   * 재기 전에 **사용자 경로로** 상태를 연다(더블클릭·입력 등). 여는 데 실패하면 **던진다** —
   * 닫힌 채 숨은 타깃을 재고 초록이 되는 것이 이 부류의 조용한 미탐이다.
   */
  prepare?: (host: Element) => Promise<void>;
  /** 이 픽스처 안의 «타깃»들. 생략하면 태그 자신. */
  targets?: (tag: string) => Element[];
  /**
   * 🔴**이 컴포넌트가 «타깃들 사이의 간격»을 스스로 소유하는가.** 기본값은 «간격 예외를
   * 쓰지 않는다»(크기로만 판정) — 고립 픽스처에 예외를 적용하면 무엇이든 통과한다.
   */
  spacingIsOurs?: true;
  /**
   * 판정하지 않지만 **간격 계산에는 넣는** 이웃 타깃. 간격 예외는 같은 상태의 타깃끼리만 재므로, 같은 픽스처에 함께 그려지는
   * 다른 상태의 타깃(열린 목록 바로 위의 툴바 단추 등)이 보이지 않으면 미달 타깃이 «간격 예외» 로 통과한다.
   */
  spacingNeighbors?: (tag: string) => Element[];
  /** 렌더가 비동기인 블록(마크다운 파싱·이미지 로드 등)을 위한 추가 대기(ms). */
  settle?: number;
}

/** 실제로 재는 것 — 대표 픽스처와 그 안의 타깃. 상태가 여럿이면 배열. */
const FIXTURES: Record<string, Fixture | Fixture[]> = {
  'u-rich-table': {
    // ⚠`addable`·`selectable`·`deletable` 을 켜야 «추가» 버튼·선택 체크박스·행 삭제 버튼이 렌더된다 — 끄면 그
    //   타깃들이 아예 없고, 그것을 «통과»로 읽으면 미탐이다.
    html: `<u-rich-table addable selectable deletable style="width:520px"
      columns='[{"key":"a","label":"A","sortable":true},{"key":"b","label":"B"}]'
      data='[{"a":"1","b":"2"},{"a":"3","b":"4"}]'></u-rich-table>`,
    targets: () => {
      const t = document.querySelector('u-rich-table')!;
      return [
        ...inShadow(t, 'button.btn'),
        ...inShadow(t, 'th'),
        ...inShadow(t, 'th .sort-button'),
        ...inShadow(t, 'button.row-delete'),
        ...inShadow(t, 'input[type=checkbox]'),
      ];
    },
    settle: 200,
  },
  'u-simple-sheet': [
    {
      state: '기본',
      // 시트의 셀·헤더는 서로 **붙어 있어** 크기로만 재면 정당한 격자에 발화한다 ⇒ 간격
      // 예외를 켠다(그 예외가 실제로 일하는 자리다).
      html: `<u-simple-sheet style="width:420px" rows="3"
        data='[["1","2"],["3","4"]]'></u-simple-sheet>`,
      targets: () => {
        const sheet = document.querySelector('u-simple-sheet')!;
        return [...inShadow(sheet, 'th'), ...inShadow(sheet, 'td')];
      },
      spacingIsOurs: true,
      // 머리 칸 오른쪽 끝의 열 너비 핸들(5px)은 머리 칸과 같은 픽스처에 붙어 그려진다 — 간격 계산에 넣는다.
      // ⚠핸들 자신은 판정하지 않는다: 드래그 전용이라 대체 수단이 생기기 전에는 크기 판정이 아니라 그 결손이 먼저다.
      spacingNeighbors: () => inShadow(document.querySelector('u-simple-sheet')!, '.resize-handle'),
      settle: 200,
    },
    {
      state: '드롭다운',
      // `options` 가 있는 열의 셀을 편집(더블클릭)하면 셀 아래에 선택 목록(`.dropdown-item` — 자체 `mousedown`)이 뜬다.
      // ⚠편집 시작 값으로 옵션을 **거른다**(`_startEdit` → `_filterOptions`) — 셀이 비어 있어야 옵션 전부가 보인다.
      // ⚠`columns` 는 속성이 아니라 **프로퍼티**로 준다 — 함수형 `options` 도 받는 자리라 JSON 속성에 기대지 않는다.
      // 항목은 편집 중에만 렌더된다 ⇒ «항목이 나타날 때까지» 가 열림 신호다 — 안 나타나면 던진다.
      // 목록은 이 컴포넌트가 배치하지만 항목끼리는 붙어 있지 않다 — 크기로만 판정한다.
      html: `<u-simple-sheet style="width:420px" rows="3"
        data='[["","x"],["","y"]]'></u-simple-sheet>`,
      prepare: async (host) => {
        const sheet = host as HTMLElement & { columns: unknown; updateComplete: Promise<boolean> };
        sheet.columns = [{ options: ['Apple', 'Banana', 'Cherry'] }, {}];
        await sheet.updateComplete;
        const cell = sheet.shadowRoot!.querySelector('td[data-row="0"][data-col="0"]') as HTMLElement | null;
        if (!cell) throw new Error('편집할 셀(0,0)을 찾지 못했다');
        cell.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, composed: true }));
        for (let i = 0; i < 50 && inShadow(sheet, '.dropdown-item').length === 0; i++) {
          await new Promise((r) => setTimeout(r, 20));
        }
        if (inShadow(sheet, '.dropdown-item').length === 0) throw new Error('셀 편집 드롭다운이 열리지 않았다 — 닫힌 채 재면 미탐이다');
      },
      targets: () => inShadow(document.querySelector('u-simple-sheet')!, '.dropdown-item'),
      settle: 200,
    },
  ],
  'u-record-picker': [
    {
      state: '값 있음',
      // 우리 타깃: 입력칸(`.main-input`)과 지우기(`.clear-btn` — 이 컴포넌트가 역할·핸들러·치수를 준다).
      // 찾기(`.find-btn`)와 제안 항목(`u-option`)은 형제 컴포넌트라 재지 않는다. 지우기는 값이 있을 때만 보인다.
      html: '<u-record-picker clearable style="width:260px"></u-record-picker>',
      prepare: async (host) => {
        const p = host as HTMLElement & { search: unknown; columns: unknown; value?: string; updateComplete: Promise<unknown> };
        p.search = async () => [{ id: '1', label: 'Acme Corp' }];
        p.columns = [{ key: 'label', label: 'Name' }];
        p.value = '1';
        await p.updateComplete;
        const clear = p.shadowRoot!.querySelector('.clear-btn') as HTMLElement | null;
        if (!clear || clear.hidden) throw new Error('값이 있는데 지우기 버튼이 보이지 않는다 — 없는 타깃을 통과로 세면 미탐이다');
      },
      targets: () => inShadow(document.querySelector('u-record-picker')!, '.main-input, .clear-btn'),
    },
    {
      state: '대화상자',
      // 조회 대화상자의 검색칸(`.dialog-search input`)은 우리 타깃이다. 행은 `u-rich-table` 의, 하단 버튼은 형제 `u-button` 의 계약이다.
      html: '<u-record-picker style="width:260px"></u-record-picker>',
      prepare: async (host) => {
        const p = host as HTMLElement & { search: unknown; columns: unknown; updateComplete: Promise<unknown> };
        p.search = async () => [{ id: '1', label: 'Acme Corp' }];
        p.columns = [{ key: 'label', label: 'Name' }];
        await p.updateComplete;
        (p.shadowRoot!.querySelector('.find-btn') as HTMLElement).click();
        const dialog = p.shadowRoot!.querySelector('u-dialog')!;
        for (let i = 0; i < 50 && !dialog.hasAttribute('open'); i++) await new Promise((r) => setTimeout(r, 20));
        if (!dialog.hasAttribute('open')) throw new Error('조회 대화상자가 열리지 않았다');
      },
      targets: () => inShadow(document.querySelector('u-record-picker')!, '.dialog-search input'),
      settle: 100,
    },
  ],
  'u-histogram': {
    state: '고르기',
    // 타깃은 그림 전체(Tab 한 번 · 끌기)다. 칸은 그 안의 «자리» 라 따로 재지 않는다 — 슬라이더의 눈금과 같다(위치가 곧 값).
    // 칸이 몇 px 인 폭에서 정확한 끝이 필요하면 같은 기준에 입력란을 함께 두라고 문서가 말한다(요소가 혼자 채우지 못하는 자리).
    html: '<u-histogram selectable label="Created" style="width:320px"></u-histogram>',
    prepare: async (host) => {
      const h = host as HTMLElement & { bins: unknown; updateComplete: Promise<unknown> };
      h.bins = Array.from({ length: 30 }, (_, i) => ({ id: `b${i}`, label: `Bin ${i}`, counts: i % 7 }));
      await h.updateComplete;
    },
    targets: () => inShadow(document.querySelector('u-histogram')!, '.plot'),
  },
  'u-period-chart': {
    state: '기간 고르기',
    html: '<u-period-chart selectable label="Sales" style="width:400px"></u-period-chart>',
    prepare: async (host) => {
      const c = host as HTMLElement & { slots: unknown; lanes: unknown; updateComplete: Promise<unknown> };
      c.slots = ['a', 'b', 'c'].map((id) => ({ id, label: id }));
      c.lanes = [{ id: 'l', height: 80, series: [{ type: 'bar', values: [1, 2, 3] }] }];
      await c.updateComplete;
    },
    targets: () => inShadow(document.querySelector('u-period-chart')!, '.plot'),
  },
  'u-floor-plan': [['칸', 'detail'], ['랙', 'overview'], ['작은 지도', 'mini']].map(([state, density]) => ({
    state,
    html: `<u-floor-plan label="Level 2" per-row="3" density="${density}" style="width:${density === 'detail' ? 640 : 340}px"></u-floor-plan>`,
    prepare: async (host: Element) => {
      const f = host as HTMLElement & Record<string, unknown> & { updateComplete: Promise<unknown> };
      f.units = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, label: id }));
      f.cell = () => ({ value: 5 });
      await f.updateComplete;
    },
    targets: () => inShadow(document.querySelector('u-floor-plan')!, 'button'),
  })),
  'u-schedule-board': [['일정판', 700], ['한 행씩', 360]].map(([state, width]) => ({
    state: String(state),
    // 막대의 «폭» 은 일하는 시간이라 짧은 작업은 좁다 — 같은 일을 자판 · 옆 칸 · 넓힌 보기로 한다. 여기서는 읽을 수 있는 길이의 막대를 잰다.
    html: `<u-schedule-board label="Machines" day-length="10" unit-width="10" style="width:${width}px;height:300px"></u-schedule-board>`,
    prepare: async (host: Element) => {
      const b = host as HTMLElement & Record<string, unknown> & { updateComplete: Promise<unknown> };
      b.rows = [{ id: 'a', label: 'Press A' }, { id: 'b', label: 'Press B' }];
      b.days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label) => ({ label }));
      b.items = [{ id: 'x', row: 'a', start: 2, length: 6, label: 'X' }];
      await b.updateComplete;
      await new Promise((r) => setTimeout(r, 60));
    },
    // 한 행씩 볼 때 일곱 날의 칸은 폭이 화면의 1/7 이다 — 행 이름과 목록이 같은 곳으로 가는 큰 타깃이고, 칸의 24px 은 요소 시험이 잰다.
    targets: () => inShadow(document.querySelector('u-schedule-board')!, width === 360 ? '.name, .entry' : 'button'),
  })),
  'u-card-board': [['칸 나란히', 900], ['한 칸씩', 390]].map(([state, width]) => ({
    state: String(state),
    html: `<u-card-board label="Work" style="width:${width}px;height:360px"></u-card-board>`,
    prepare: async (host: Element) => {
      const b = host as HTMLElement & Record<string, unknown> & { updateComplete: Promise<unknown> };
      b.columns = [{ id: 'a', label: 'A', limit: 2 }, { id: 'b', label: 'B', compact: true }];
      b.cards = [{ id: 'x', column: 'a', label: 'X', action: { label: 'X to B', content: '>' } }, { id: 'y', column: 'b', label: 'Y' }];
      b.question = { column: 'b', title: 'Sure?', choices: [{ id: 'yes', label: 'Yes' }] };
      await b.updateComplete;
      await new Promise((r) => setTimeout(r, 60));
    },
    // 카드를 덮는 단추의 가운데 아래는 동작 단추가 위에 선다 — 카드는 88px 이고 남는 자리가 훨씬 크다. 동작이 없는 카드로 잰다.
    targets: () => inShadow(document.querySelector('u-card-board')!, '.action, .choice, .tab, [data-card=y]'),
  })),
  'u-matrix': {
    state: '묶음 · 열 고르기',
    html: '<u-matrix selectable-columns label="Permissions"></u-matrix>',
    prepare: async (host) => {
      const m = host as HTMLElement & Record<string, unknown> & { updateComplete: Promise<unknown> };
      m.choices = [{ value: 'y', label: 'Yes', glyph: 'check' }];
      m.columns = ['a', 'b', 'c'].map((id) => ({ id, label: id }));
      m.rows = ['r', 's'].map((id) => ({ id, label: id, group: 'Group' }));
      m.cell = () => ({ value: 'y' });
      await m.updateComplete;
    },
    targets: () => inShadow(document.querySelector('u-matrix')!, '[data-stop]'),
  },
};

async function mount(html: string, settle = 0): Promise<void> {
  document.body.innerHTML = `<div style="padding:40px;width:600px">${html}</div>`;
  await new Promise((r) => setTimeout(r, 80 + settle));
}

/**
 * 두 엔트리가 등록한 태그 중 **이 패키지가 소유한 것**만 — 손으로 열거하지 않는다.
 *
 * 🔴**형제 `@iyulab/components` 의 태그를 걸러야 한다.** 우리 배럴을 임포트하면 그쪽 컴포넌트
 * (`u-button`·`u-icon`·`u-copy-button` 등 실측 8개)도 부수효과로 함께 등록되는데, 그것들은
 * ***그 패키지의 계약이고 거기 같은 게이트가 이미 있다.*** 여기서 또 재면 ⑴판정이 두 곳으로
 * 갈려 드리프트하고 ⑵우리가 고칠 수 없는 미달이 이 스위트를 빨갛게 만든다.
 *
 * ⚠**그 목록을 손으로 쓰지 않는다** — 형제를 «먼저» 임포트해 그때 등록된 것을 걷어내면,
 * 남는 것이 곧 우리 것이다(같은 태그는 두 번 등록되지 않는다). 형제가 컴포넌트를 더하거나
 * 빼도 이 판정은 따라온다.
 */
const registered: string[] = [];

// 배럴(형제 + 자기)을 처음 불러오는 훅이다 — 변환이 이 시간 안에 든다. 가장 무거운 배럴(monaco)은 단독으로도 20초 가까이
// 걸려 기본 30초는 부하 아래에서 넘쳤다. 이 제한은 느림이 아니라 멈춤을 잡는다.
const BARREL_LOAD_TIMEOUT = 120_000;

beforeAll(async () => {
  const original = customElements.define.bind(customElements);
  customElements.define = ((name: string, ctor: CustomElementConstructor, opts?: ElementDefinitionOptions) => {
    registered.push(name);
    return original(name, ctor, opts);
  }) as typeof customElements.define;

  await import('@iyulab/components');
  const foreign = registered.length;
  registered.length = 0;

  await import('../../src/index.js');
  customElements.define = original;

  // 형제가 실제로 무언가를 등록했는지 확인한다 — 0 이면 위 «걸러내기»가 아무 일도 하지 않은
  // 것이고, 그러면 아래 분류표에 남의 태그가 섞여 들어와도 알 방법이 없다.
  if (foreign === 0) throw new Error('형제 배럴이 아무 태그도 등록하지 않았다 — 소유 판정이 무의미하다');
}, BARREL_LOAD_TIMEOUT);

describe('WCAG 2.2 SC 2.5.8 — 타깃 크기(최소) 게이트', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  describe('규칙 자체 — 간격 예외 모델링', () => {
    it('24×24 이상이면 간격과 무관하게 통과한다', () => {
      expect(judge({ w: 24, h: 24, cx: 0, cy: 0 }, [{ w: 24, h: 24, cx: 1, cy: 0 }])).toBe('meets-size');
    });

    it('🔴미달이어도 중심 간 24px 이상이면 «간격 예외»로 통과한다', () => {
      expect(judge({ w: 16, h: 16, cx: 0, cy: 0 }, [{ w: 16, h: 16, cx: 24, cy: 0 }]))
        .toBe('exempt-by-spacing');
    });

    it('🔴미달이고 중심 간 24px 미만이면 위반이다', () => {
      expect(judge({ w: 16, h: 16, cx: 0, cy: 0 }, [{ w: 16, h: 16, cx: 23.9, cy: 0 }]))
        .toBe('undersized');
    });

    it('⚪NEGATIVE — 이웃이 없으면 미달이어도 «간격 예외»다 (혼자 있는 타깃)', () => {
      expect(judge({ w: 10, h: 10, cx: 0, cy: 0 }, [])).toBe('exempt-by-spacing');
    });

    it('⚪NEGATIVE — 대각선 거리도 유클리드로 잰다 (축별로 재면 틀린다)', () => {
      expect(judge({ w: 16, h: 16, cx: 0, cy: 0 }, [{ w: 16, h: 16, cx: 17, cy: 17 }]))
        .toBe('exempt-by-spacing');
    });
  });

  describe('규칙 자체 — hit-test 축', () => {
    const pointsOf = (el: Element) => unreachablePoints(el).map((m) => m.point);
    const ALL = ['중심', '왼', '오른', '위', '아래'];

    it('보이는 버튼은 다섯 점 모두 닿는다 — 자손(글자·아이콘)이 받아도 그 버튼이 받은 것이다', async () => {
      await mount('<button style="width:60px;height:30px"><span style="display:block">OK</span></button>');
      expect(pointsOf(document.querySelector('button')!)).toEqual([]);
    });

    it('🔴조상 overflow 에 통째로 잘린 버튼은 다섯 점 모두 닿지 않는다 — 박스는 그대로 보고되는데도', async () => {
      await mount('<div style="width:40px;height:30px;overflow:hidden;position:relative">' +
        '<button style="position:absolute;left:50px;width:30px;height:30px">x</button></div>');
      const button = document.querySelector('button')!;
      expect(Math.round(button.getBoundingClientRect().width), '크기만 보면 통과처럼 보인다').toBe(30);
      expect(pointsOf(button)).toEqual(ALL);
    });

    it('🔴반쯤 잘린 버튼은 잘린 쪽 가장자리만 닿지 않는다 (중심만 재면 놓친다)', async () => {
      await mount('<div style="width:40px;height:30px;overflow:hidden;position:relative">' +
        '<button style="position:absolute;left:20px;width:30px;height:30px">x</button></div>');
      expect(pointsOf(document.querySelector('button')!)).toEqual(['오른']);
    });

    it('🔴다른 요소에 덮인 버튼은 닿지 않는다', async () => {
      await mount('<div style="position:relative"><button style="width:30px;height:30px">x</button>' +
        '<div style="position:absolute;inset:0;width:30px;height:30px"></div></div>');
      expect(pointsOf(document.querySelector('button')!)).toEqual(ALL);
    });

    it('뷰포트 밖이어도 창을 스크롤해 닿으면 닿는다 — 그리고 스크롤은 돌려놓는다', async () => {
      await mount('<div style="width:3000px"><button style="margin-left:2600px;width:30px;height:30px">x</button></div>');
      expect(pointsOf(document.querySelector('button')!)).toEqual([]);
      expect(window.scrollX).toBe(0);
    });

    it('🔴뷰포트보다 넓은 타깃도 양 끝이 닿는다 — 점마다 드러낸다', async () => {
      await mount('<button style="width:2500px;height:30px">wide</button>');
      expect(pointsOf(document.querySelector('button')!)).toEqual([]);
    });

    it('사용자 스크롤 컨테이너(overflow:auto) 밖에 있는 타깃은 그 컨테이너를 스크롤해 닿는다', async () => {
      // ⚠높이는 가로 스크롤바가 생겨도 버튼(30)이 들어갈 만큼 — 40 이면 스크롤바가 위아래 끝을 가려 픽스처가 틀린다.
      await mount('<div id="sc" style="width:100px;height:60px;overflow:auto"><div style="width:600px">' +
        '<button style="margin-left:500px;width:30px;height:30px">x</button></div></div>');
      expect(pointsOf(document.querySelector('button')!)).toEqual([]);
      expect(document.getElementById('sc')!.scrollLeft).toBe(0);
    });

    it('🔴overflow:hidden 컨테이너는 스크롤하지 않는다 — 잘린 타깃은 잘린 채로 남는다(scrollIntoView 는 이것을 드러낸다)', async () => {
      await mount('<div style="width:100px;height:40px;overflow:hidden"><div style="width:600px">' +
        '<button style="margin-left:500px;width:30px;height:30px">x</button></div></div>');
      expect(pointsOf(document.querySelector('button')!)).toEqual(ALL);
    });

    it('섀도 안 링크에 슬롯으로 꽂힌 글자 위의 점도 그 링크가 받은 것으로 센다(retarget 보정)', async () => {
      const name = 'zz-hit-slot-link';
      if (!customElements.get(name)) {
        customElements.define(name, class extends HTMLElement {
          constructor() {
            super();
            this.attachShadow({ mode: 'open' }).innerHTML =
              '<a href="#x" style="display:inline-block;padding:4px"><slot></slot></a>';
          }
        });
      }
      await mount(`<${name}>Linked text</${name}>`);
      expect(pointsOf(document.querySelector(name)!.shadowRoot!.querySelector('a')!)).toEqual([]);
    });

    it('⚪NEGATIVE — 이웃 타깃이 가장자리를 덮어도 봐주지 않는다 (이웃에 양보하는 면제는 없다)', async () => {
      await mount('<div style="display:flex"><button id="a" style="width:40px;height:30px;margin-right:-3px">a</button>' +
        '<button id="b" style="width:40px;height:30px;position:relative">b</button></div>');
      expect(pointsOf(document.getElementById('a')!)).toEqual(['오른']);
    });

    it('🔴포인터 고아 — 클릭만 되는 div 는 가장 바깥 한 번만 지목된다', async () => {
      await mount('<div class="card" style="cursor:pointer"><span>inherits</span></div>');
      expect(pointerOrphans(document.body)).toEqual(['div.card']);
    });

    it('⚪NEGATIVE — 포인터 고아: 버튼·탭인덱스·라벨·숨긴 요소·섀도에 컨트롤을 가진 호스트는 고아가 아니다', async () => {
      const name = 'zz-orphan-host';
      if (!customElements.get(name)) {
        customElements.define(name, class extends HTMLElement {
          constructor() {
            super();
            this.attachShadow({ mode: 'open' }).innerHTML = '<button>in</button>';
          }
        });
      }
      await mount('<button style="cursor:pointer">b</button>' +
        '<div tabindex="-1" style="cursor:pointer">roving</div>' +
        '<label style="cursor:pointer">name</label>' +
        '<div style="display:none;cursor:pointer">hidden</div>' +
        `<${name} style="cursor:pointer;display:block"></${name}>`);
      expect(pointerOrphans(document.body)).toEqual([]);
    });

    it('🔴포인터 고아 — 포커스를 받는 컨테이너 안의 클릭 전용 조각은 가려지지 않는다', async () => {
      await mount('<div tabindex="0"><div class="cell"><div class="sort" style="cursor:pointer">A</div></div></div>');
      expect(pointerOrphans(document.body)).toEqual(['div.sort']);
    });
  });

  describe('🔴 대상 도출 — 등록된 태그가 규칙 표를 벗어나지 않는다', () => {
    it('배럴이 태그를 실제로 등록한다 (도출이 0건이면 아래 단언이 전부 공허해진다)', () => {
      // ⚠이 패키지가 소유한 태그는 넷뿐이다 — 형제 것을 걸러낸 뒤의 수다.
      expect(registered.length).toBeGreaterThan(3);
    });

    it('등록된 모든 태그가 세 집합 중 정확히 하나에 분류돼 있다', () => {
      const unclassified = registered.filter(
        (t) => !NOT_A_TARGET.has(t) && !NEEDS_FIXTURE.has(t) && !(t in FIXTURES),
      );
      expect(unclassified,
        `분류되지 않은 태그가 있다 — 새 컴포넌트라면 규칙 표에 넣을 것: ${unclassified.join(' ')}`,
      ).toEqual([]);
    });

    it('📌커버리지를 보고한다 — 「미판정」은 통과가 아니다', () => {
      const unjudged = [...NEEDS_FIXTURE].sort();
      // 🔴상태 수를 함께 센다 — 태그만 세면 한 태그의 열린 상태를 빠뜨려도 이 줄이 변하지 않는다.
      const states = Object.values(FIXTURES).flat().length;
      // ⚠이 단언은 «미판정이 늘지 않았는가»를 지킨다. 픽스처를 쓰면 이 수가 줄고 그때 이
      //   줄을 함께 고치는 것이 그 작업의 완료 신호다. 숫자를 문자열로 고정하는 이유는
      //   `components` 쪽과 같다 — 분류를 바꾸면 반드시 여기도 손대게 만든다.
      expect(
        `판정 ${Object.keys(FIXTURES).length}(${states}상태) · 미판정 ${unjudged.length}(${unjudged.join(' ')})` +
        ` · 대상아님 ${NOT_A_TARGET.size} · 인라인예외 ${INLINE_PROSE.size}`,
      ).toBe('판정 9(15상태) · 미판정 0() · 대상아님 2 · 인라인예외 0');
    });

    it('규칙 표에 «등록되지 않은» 이름이 남아 있지 않다 (표가 낡지 않게)', () => {
      const known = new Set(registered);
      const stale = [...NOT_A_TARGET, ...NEEDS_FIXTURE, ...Object.keys(FIXTURES)]
        .filter((t) => !known.has(t));
      expect(stale, `등록되지 않은 이름: ${stale.join(' ')}`).toEqual([]);
    });
  });

  describe('실측 — 픽스처를 가진 모든 타깃', () => {
    const CASES = Object.entries(FIXTURES).flatMap(([tag, entry]) =>
      (Array.isArray(entry) ? entry : [entry]).map((fixture) => ({ tag, fixture })));
    for (const { tag, fixture } of CASES) {
      const pinned = UNDERSIZED_PINS.has(tag);
      const inline = INLINE_PROSE.has(tag);
      const label = pinned
        ? '📌미달로 «핀»돼 있다 (사람 판단 대기)'
        : inline
          ? '「인라인」 예외 — 크기 하한을 적용하지 않되 실측은 보고한다'
          : 'SC 2.5.8 을 만족한다';
      const name = `${tag}${fixture.state ? ` [${fixture.state}]` : ''}`;
      it(`${name}: ${label}`, async () => {
        await mount(fixture.html, fixture.settle);
        if (fixture.prepare) await fixture.prepare(document.querySelector(tag)!);
        const els = (fixture.targets ? fixture.targets(tag) : [document.querySelector(tag)!]).map(resolveTarget);
        const targets = els.map(measure);
        expect(targets.length, '타깃을 하나도 못 찾으면 이 판정은 무의미하다').toBeGreaterThan(0);

        // 🔴크기보다 먼저 — 그 타깃이 실제로 눌리는가. 잘렸거나 가려졌거나 닫혀 있으면 크기 판정은 의미가 없다.
        //   (세 게이트 공통 · 인라인 예외도 «눌린다» 는 전제는 면제하지 않는다.)
        const orphans = pointerOrphans(document.body).filter((o) => !POINTER_ORPHAN_PINS.has(o));
        expect(orphans.join(' · '), '포인터 커서인데 상호작용 요소가 아니다 — 키보드로 닿지 않는 클릭 대상').toBe('');
        const unreachable = els
          .map((el) => ({ el, misses: unreachablePoints(el) }))
          .filter(({ misses }) => misses.length > 0)
          .map(({ el, misses }) => `${describeEl(el)} — ${misses.map((m) => `${m.point}→${m.hit}`).join(' · ')}`);
        expect(unreachable, '누르면 다른 요소가 받는 타깃 — 잘렸거나 가려졌거나 닫혀 있다').toEqual([]);

        const neighborEls = fixture.spacingNeighbors ? fixture.spacingNeighbors(tag) : [];
        // 이웃 셀렉터가 아무것도 못 찾으면 선언이 조용히 무력해진다(간격 예외가 종전처럼 일한다) — 선언했으면 찾아야 한다.
        if (fixture.spacingNeighbors) expect(neighborEls.length, '간격 이웃을 하나도 못 찾았다').toBeGreaterThan(0);
        const neighbors = neighborEls.map(measure);
        const verdicts = targets.map((t, i) =>
          fixture.spacingIsOurs ? judge(t, [...targets.filter((_, j) => j !== i), ...neighbors]) : judge(t, [t]),
        );
        const detail = `실측 ${targets.map((t) => `${Math.round(t.w)}x${Math.round(t.h)}`).join(' ')} · 판정 ${verdicts.join(' ')}`;

        if (pinned) {
          expect(verdicts.some((v) => v === 'undersized'), detail).toBe(true);
        } else if (inline) {
          /* 크기 하한은 적용하지 않는다. 대신 **예외의 전제**를 잰다 — 이 컴포넌트가 실제로
             문장 안을 «인라인으로 흐르는가». 블록이 되면 더 이상 문장 안의 타깃이 아니고
             면제 근거가 사라진다 ⇒ 면제가 조용히 넓어지는 것을 막는 자리다.
             ⚠재는 것은 **호스트**다 — 섀도 안쪽 `a` 는 `display: block` 이어도 무방하다
             (문장의 흐름을 정하는 것은 호스트의 display 다). */
          const host = document.querySelector(tag)!;
          expect(getComputedStyle(host).display, `${detail} · 인라인이 아니면 면제 근거가 없다`)
            .toMatch(/^inline/);
        } else {
          expect(verdicts.every((v) => v !== 'undersized'), detail).toBe(true);
        }
      });
    }
  });

  /**
   * 🔴**호스트 하한 `--u-target-size`** — 호스트가 «모든 타깃 ≥ N» 을 한 곳에서 정하면 위와 **같은 픽스처의
   * 같은 타깃**이 전부 그 값 이상인가. 글자 크기(`--u-density`)와 독립된 축이라, 글자를 키우지 않고 터치 하한만 올린다.
   *
   * ⚠간격 예외를 쓰지 않는다 — 호스트가 하한을 요구한 것은 «타깃 자체가 그만큼 크다» 이지 «이웃과 떨어져 있다» 가 아니다
   * (WCAG 2.5.5 AAA 44px 도 간격 예외가 없다). 타깃을 고르는 규칙은 위 게이트를 그대로 쓴다 — 두 번 쓰면 둘이 갈린다.
   * ⚠미설정(기본값)이 기하를 바꾸지 않는다는 것은 위 게이트와 각 컴포넌트 시험이 이미 재는 값으로 지킨다(폴백 `0px`).
   */
  describe('호스트 하한 --u-target-size — 같은 타깃이 전부 그 값 이상이다', () => {
    const FLOOR = 44;
    /**
     * 하한을 따르지 않는 것이 옳은 타깃 — **이름(상태 포함) → 사유**. WCAG 2.5.5 의 예외 중 이 패키지가 쓰는 것만 적는다
     * (인라인: 문장 속 타깃은 주변 글줄이 크기를 정한다 · 등가: 같은 동작을 하는 하한 이상의 다른 타깃이 있다).
     * 면제된 타깃도 «눌린다» 는 그대로 잰다.
     */
    const EXEMPT: Record<string, string> = {};
    const CASES = Object.entries(FIXTURES).flatMap(([tag, entry]) =>
      (Array.isArray(entry) ? entry : [entry]).map((fixture) => ({ tag, fixture })));
    for (const { tag, fixture } of CASES) {
      const name = `${tag}${fixture.state ? ` [${fixture.state}]` : ''}`;
      const exempt = EXEMPT[name];
      it(`${name}: ${exempt ? `하한 면제 — ${exempt}` : `--u-target-size: ${FLOOR}px 를 따른다`}`, async () => {
        document.documentElement.style.setProperty('--u-target-size', `${FLOOR}px`);
        try {
          await mount(fixture.html, fixture.settle);
          if (fixture.prepare) await fixture.prepare(document.querySelector(tag)!);
          const els = (fixture.targets ? fixture.targets(tag) : [document.querySelector(tag)!]).map(resolveTarget);
          // 여는 전환(대화상자의 scale 등) 도중에 재면 커진 상자가 작게 잡힌다 — 두 프레임 연속 같을 때까지 기다린다.
          //   (섀도 트리 안의 전환은 document.getAnimations() 에 잡히지 않아 «상자가 멈췄는가» 로 잰다.)
          const frame = () => new Promise((r) => requestAnimationFrame(() => r(undefined)));
          //   ⚠전환은 몇 프레임 뒤에야 시작할 수 있다 — 바로 연속 두 프레임을 보면 «시작 전» 에 멈춘다(실측). 전환 시간만큼 먼저 둔다.
          await new Promise((r) => setTimeout(r, 300));
          for (let i = 0, prev = ''; i < 60; i++) {
            const now = JSON.stringify(els.map(measure));
            if (now === prev) break;
            prev = now;
            await frame();
          }
          const targets = els.map(measure);
          expect(targets.length, '타깃을 하나도 못 찾으면 이 판정은 무의미하다').toBeGreaterThan(0);
          // 반올림 오차(장치 픽셀 스냅)를 0.5px 까지 받는다.
          const under = els
            .map((el, i) => ({ el, t: targets[i] }))
            .filter(({ t }) => t.w < FLOOR - 0.5 || t.h < FLOOR - 0.5)
            .map(({ el, t }) => `${describeEl(el)} ${Math.round(t.w)}x${Math.round(t.h)}`);
          if (!exempt) expect(under, `${FLOOR}px 미만 타깃`).toEqual([]);
          const unreachable = els
            .map((el) => ({ el, misses: unreachablePoints(el) }))
            .filter(({ misses }) => misses.length > 0)
            .map(({ el, misses }) => `${describeEl(el)} — ${misses.map((m) => `${m.point}→${m.hit}`).join(' · ')}`);
          expect(unreachable, '커진 타깃이 실제로 눌린다').toEqual([]);
        } finally {
          document.documentElement.style.removeProperty('--u-target-size');
        }
      });
    }
  });

});
