import { css, unsafeCSS } from 'lit';

const baseStyles = css`
  :host {

    /* ── 소비자 조절점 — 보조 전경 5단 ──
       ★이 셋의 보조 전경이 전부 --u-txt-color-weak 직독이라 «표 안에서만» 조절할 방법이
       없었다(소비자 토큰 0 · part 0). 소비앱은 한 제품 안에 표를 넷 두는데, 그중 업스트림
       표만 조절되지 않으면 나머지에 맞출 수가 없다.
       ⚠**한 토큰으로 접지 않는다** — 실측상 16곳의 역할이 갈리고, 접으면 "읽기 전용 셀만
       진하게" 같은 요청이 원리적으로 불가능해진다. 그것이 이 요청의 발단이었다.
       ⚠**다크 블록에 다시 선언하지 않는다.** --u-txt-color-weak 자체가 테마 변형이므로
       시트가 있으면 따라온다. 이 패키지의 다크 블록이 «비어 있는 것»이 목표 상태다.
       ⚠**폴백 리터럴은 라이트 시트 값의 복제다**(루트 tokens:sync 가 대조한다).
       ⚠**이 컴포넌트가 «읽는» 단만 선언한다.** 다섯을 어디서나 선언하면 소비자가
       바꿔도 아무 일이 없는 자리가 생긴다 — 이 리포가 반복해서 본 «토큰 존재 ≠ 배선»
       이다. 어느 단이 어디에 있는지는 README 의 표가 정본이다. */
    --dc-header-color:   var(--u-txt-color-weak, #616161);   /* 열 머리 · 행 머리 */
    --dc-empty-color:    var(--u-txt-color-weak, #616161);   /* 빈 상태 안내문 */
    --dc-readonly-color: var(--u-txt-color-weak, #616161);   /* 읽기 전용 셀 */

    /* ── 소비자 조절점 — 밀도·타이포 ──
       ★색 축(위)과 같은 이유로 열었다. 한 제품 안에 표가 여럿일 때 «어느 높이가 옳은가»는
       소비자가 정할 일인데, 이 컴포넌트는 치수가 전부 리터럴이라 정할 방법이 없었다.
       ⚠**행 높이와 line-height 는 한 토큰이 정한다.** 따로 열면 소비자가 한쪽만 바꿔
       글자가 세로로 어긋난다 — 그 묶임이 이 축의 유일한 제약이다.
       ⚠**여백 축은 «가산»이다**: 실제 행 높이 = --dc-row-height + 2×--dc-cell-padding-block.
       기본값이 0 이라 선언하지 않으면 종전과 같다.
       ⚠**색 축과 달리 역할 토큰에서 파생하지 않는다** — 역할 층에 치수 축이 없다.
       그래서 폴백이 아니라 :host 리터럴 기본값이고, 소비자는 **요소 선택자**로 덮는다
       (:host 선언은 상속값을 이기므로 :root 로는 닿지 않는다).
       ⚠**이 컴포넌트가 «읽는» 단만 선언한다** — 색 축과 같은 규칙이다.
       ★**단 하나의 예외 — --dc-font-size 는 --u-density 를 폴백 원본으로 갖는다.**
       components(UButton/UForm/UButtonGroup)와 flex-table(--ft-font-size)이
       이미 같은 형태로 이 스위치를 읽는다 — 컨트롤과 표가 «한 벌»로 움직이려면 이
       스택도 같은 원천을 봐야 한다. **--dc-header-font-size 는 여기 포함되지 않는다** —
       본문과 머리행이 서로 독립이라는 이 컴포넌트의 기존 계약(아래 회귀 테스트가
       고정)을 이 변경이 깨지 않는다. --u-density 미설정 시 렌더는 종전과 바이트
       단위로 동일하다(기본값이 같은 13px). */
    --dc-row-height:          24px;   /* 셀 height · line-height (묶임) */
    --dc-cell-padding-block:   0px;   /* 셀 · 편집 입력의 세로 여백 (가산) */
    --dc-cell-padding-inline:  6px;   /* 〃 가로 여백 */
    --dc-font-size:           var(--u-density, 13px);   /* 본문 셀 · 편집 입력 · 드롭다운 항목 */
    --dc-header-font-size:    12px;   /* 열 머리 — --u-density 와 무관(독립 계약 유지) */
    --dc-header-font-weight:   600;   /* 〃 */

    /* ── 소비자 조절점 — 호스트 높이 ──
       ★위 다섯과 같은 이유로 열렸지만 축이 다르다 — 저것들은 "셀 하나"의 치수이고
       이것은 "시트 전체(:host)"의 치수다. 종전에는 여기만 리터럴이라, 셀 치수는 전부
       조절되는데 그 합인 호스트 크기만 조절 불가능한 비대칭이 있었다.
       ⚠**역할 토큰에서 파생하지 않는다** — --dc-font-size 와 달리 대응하는 --u- 층
       스위치가 없다(호스트 크기는 밀도 개념이 아니다). 그래서 var() 폴백이 아니라
       이 리터럴 기본값 자체가 정본이다.
       ⚠**rows 를 낮춰도 이 값은 안 줄어든다 — 그리고 그것이 의도다.** rows 는 표시
       개수가 아니라 데이터 격자의 최소 용량이라, 자연 높이로 접으면 빈 행 개수만큼
       상자가 늘어나는 별개 결함이 생긴다. 이 토큰이 여는 것은 "소비자가 상한을
       명시하고 그 안에서 overflow-y:auto 로 스크롤"이지 "내용에 맞춰 줄어든다"가
       아니다 — 후자가 필요하면 별도 옵트인으로 낸다. */
    --dc-sheet-height:       400px;

    display: block;
    width: 100%;
    height: var(--dc-sheet-height);
  }

  .sheet-container {
    width: 100%;
    height: 100%;
    overflow: hidden;
    outline: none;
    border: 1px solid var(--u-border-color, #E0E0E0);
    border-radius: 4px;
    background: var(--u-bg-color, #FFFFFF);
  }

  .sheet-container:focus-within {
    border-color: var(--u-blue-500, #2196F3);
    box-shadow: 0 0 0 2px var(--u-blue-100, #BBDEFB);
  }

  .sheet-scroll {
    width: 100%;
    height: 100%;
    overflow: auto;
  }

  .sheet-table {
    border-collapse: collapse;
    table-layout: fixed;
    user-select: none;
    font-family: inherit;
  }

  /* Corner cell (top-left) */
  .corner {
    position: sticky;
    inset-inline-start: 0;
    top: 0;
    z-index: 4;
    width: 48px;
    min-width: 48px;
    /* 호스트 하한(--u-target-size) — 표 칸의 height 는 최소 높이로 작동한다. 미설정이면 auto(종전). */
    height: var(--u-target-size, auto);
    background: var(--u-neutral-100, #F5F5F5);
    border-inline-end: 1px solid var(--u-border-color, #E0E0E0);
    border-bottom: 2px solid var(--u-border-color, #E0E0E0);
    cursor: pointer;
    user-select: none;
  }

  .corner:hover {
    background: var(--u-neutral-200, #EEEEEE);
  }

  /* Column headers (A, B, C...) */
  .col-header {
    position: sticky;
    top: 0;
    z-index: 2;
    background: var(--u-neutral-100, #F5F5F5);
    padding: 4px 8px;
    height: var(--u-target-size, auto);
    text-align: center;
    font-size: var(--dc-header-font-size);
    font-weight: var(--dc-header-font-weight);
    color: var(--dc-header-color);
    border-inline-end: 1px solid var(--u-border-color, #E0E0E0);
    border-bottom: 2px solid var(--u-border-color, #E0E0E0);
    white-space: nowrap;
    /* 너비는 열마다 인라인으로 준다(기본 80px · 하한 30px) — 여기 min-width 를 두면 그 하한을 덮어 좁힐 수 없다. */
    cursor: pointer;
    letter-spacing: 0.05em;
    user-select: none;
  }

  .col-header.col-selected {
    background: var(--u-blue-200, #90CAF9);
    color: var(--u-blue-800, #1565C0);
  }

  .resize-handle {
    position: absolute;
    inset-inline-end: 0;
    top: 0;
    bottom: 0;
    width: 5px;
    cursor: col-resize;
    z-index: 1;
  }

  .resize-handle::after {
    content: '';
    position: absolute;
    inset-inline-end: 1px;
    top: 20%;
    bottom: 20%;
    width: 2px;
    background: transparent;
    border-radius: 1px;
    transition: background var(--u-duration-fast, 140ms);
  }

  .resize-handle:hover::after {
    background: var(--u-blue-500, #2196F3);
  }

  .sheet-container.is-resizing {
    cursor: col-resize;
    user-select: none;
  }

  .sheet-container.is-resizing * {
    cursor: col-resize !important;
  }

  /* Row number cells */
  .row-num {
    position: sticky;
    inset-inline-start: 0;
    z-index: 1;
    width: 48px;
    min-width: 48px;
    height: var(--u-target-size, auto);
    text-align: end;
    padding: 0 6px;
    font-size: 11px;
    color: var(--dc-header-color);
    /* 예외 — 표면 높이 축이 없다. 행번호 여백은 "비활성"이 아니라 시트 바탕보다
       한 단 내려간 면이다. --u-bg-color-disabled 를 쓰면 다크에서 바탕(neutral-100)과
       같은 값이 되어 여백 구분이 사라진다 — 스냅샷이 그것을 잡았다. */
    background: var(--u-neutral-50, #FAFAFA);
    border-inline-end: 1px solid var(--u-border-color, #E0E0E0);
    border-bottom: 1px solid var(--u-border-color-weak, #EEEEEE);
    cursor: pointer;
    user-select: none;
    vertical-align: middle;
  }

  .row-num.row-selected {
    background: var(--u-blue-100, #BBDEFB);
    color: var(--u-blue-800, #1565C0);
    font-weight: 600;
  }

  /* Data cells */
  .cell {
    padding: var(--dc-cell-padding-block) var(--dc-cell-padding-inline);
    border-inline-end: 1px solid var(--u-border-color-weak, #EEEEEE);
    border-bottom: 1px solid var(--u-border-color-weak, #EEEEEE);
    font-size: var(--dc-font-size);
    color: var(--u-txt-color, #212121);
    overflow: hidden;
    text-overflow: ellipsis; /* ellipsis-ok: the column menu auto-fits or widens the column; the editor shows the value */
    white-space: nowrap;
    cursor: cell;
    /* ⚠height 는 «빈 셀»을 정한다 — 내용이 있는 셀의 높이는 line-height 가 만든다.
       둘 중 하나만 배선하면 데이터 행과 빈 행의 높이가 갈린다(네거티브 컨트롤이 잡은 자리). */
    /* 호스트 하한(--u-target-size)이 있으면 셀은 그 높이 이상 — 글자 줄(line-height)은 그대로. */
    height: max(var(--dc-row-height), var(--u-target-size, 0px));
    line-height: var(--dc-row-height);
    vertical-align: middle;
    position: relative;
    box-sizing: border-box;
  }

  .cell.selected {
    background: var(--u-primary-bg-color, #E3F2FD);
  }

  /* The anchor cell (top-left of selection) */
  .cell.anchor {
    background: var(--u-bg-color, #FFFFFF);
    outline: 2px solid var(--u-blue-500, #2196F3);
    outline-offset: -2px;
    overflow: visible;
    z-index: 1;
  }

  /* Editing cell */
  .cell.editing {
    overflow: visible;
    z-index: 2;
    padding: 0;
  }

  .cell-input {
    position: absolute;
    inset: -1px;
    width: calc(100% + 2px);
    min-width: 100%;
    height: calc(100% + 2px);
    border: none;
    outline: 2px solid var(--u-blue-500, #2196F3);
    outline-offset: -1px;
    /* ⚠셀과 «같은 값»이어야 한다 — 어긋나면 편집 진입 순간 글자가 튄다. */
    padding: var(--dc-cell-padding-block) var(--dc-cell-padding-inline);
    font-size: var(--dc-font-size);
    font-family: inherit;
    color: var(--u-txt-color, #212121);
    background: var(--u-bg-color, #FFFFFF);
    box-sizing: border-box;
    z-index: 10;
    box-shadow: 0 2px 8px var(--u-shadow-color-strong, rgba(0, 0, 0, 0.16));
  }

  /* Dropdown overlay */
  .cell-dropdown {
    position: absolute;
    top: 100%;
    inset-inline-start: -1px;
    width: calc(100% + 2px);
    min-width: 120px;
    max-height: 200px;
    overflow-y: auto;
    background: var(--u-bg-color, #FFFFFF);
    border: 1px solid var(--u-border-color, #E0E0E0);
    border-top: none;
    border-radius: 0 0 4px 4px;
    box-shadow: 0 4px 12px var(--u-shadow-color-normal, rgba(0, 0, 0, 0.12));
    z-index: 20;
  }

  .dropdown-item {
    padding: 4px 8px;
    /* 호스트 하한(--u-target-size) — 한 줄 높이(1lh)를 뺀 나머지를 위아래 여백으로. 미설정이면 4px(종전). */
    padding-block: max(4px, calc((var(--u-target-size, 0px) - 1lh) / 2));
    /* 셀 값의 후보를 보이는 자리다 — 본문 글자 축을 따른다. */
    font-size: var(--dc-font-size);
    color: var(--u-txt-color, #212121);
    cursor: pointer;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis; /* ellipsis-ok: the list follows the column width; widen the column to read it */
  }

  /* 열 머리 메뉴 — 열 너비의 단일 포인터 경로. 시트의 셀 드롭다운과 같은 면·글자 축. */
  .col-menu {
    position: fixed;
    z-index: var(--u-layer-floating, 1000);
    min-width: 160px;
    display: flex;
    flex-direction: column;
    padding-block: 4px;
    background: var(--u-bg-color, #FFFFFF);
    border: 1px solid var(--u-border-color, #E0E0E0);
    border-radius: 4px;
    box-shadow: 0 4px 12px var(--u-shadow-color-normal, rgba(0, 0, 0, 0.12));
  }

  .col-menu-item {
    all: unset;
    box-sizing: border-box;
    display: block;
    min-block-size: max(28px, var(--u-target-size, 0px));
    padding: 6px 12px;
    font-size: var(--dc-font-size);
    color: var(--u-txt-color, #212121);
    white-space: nowrap;
    cursor: pointer;
  }

  .col-menu-item:hover,
  .col-menu-item:focus-visible {
    background: var(--u-primary-bg-color, #E3F2FD);
  }

  .dropdown-item:hover {
    background: var(--u-neutral-100, #F5F5F5);
  }

  .dropdown-item.highlighted {
    background: var(--u-primary-bg-color, #E3F2FD);
    color: var(--u-blue-800, #1565C0);
  }

  .dropdown-empty {
    padding: 6px 8px;
    font-size: 12px;
    color: var(--dc-empty-color);
    font-style: italic;
  }

  /* Numeric cell (end-aligned like Excel — the right edge in LTR, mirrored in RTL) */
  .format-tone[data-tone='danger'] { color: var(--u-danger-color-strong, #C62828); }
  .format-tone[data-tone='success'] { color: var(--u-success-color-strong, #1B5E20); }
  .format-tone[data-tone='info'] { color: var(--u-info-color-strong, #1565C0); }
  .format-tone[data-tone='warning'] { color: var(--u-warning-color-strong, #8A4A00); }

  .cell.cell-numeric {
    text-align: end;
  }

  /* Readonly column/cell */
  .cell.cell-readonly {
    background: var(--u-bg-color-disabled, #FAFAFA);
    color: var(--dc-readonly-color);
    cursor: default;
  }

  .cell.cell-readonly.selected {
    background: var(--u-neutral-100, #F5F5F5);
  }

  .cell.cell-readonly.anchor {
    background: var(--u-bg-color-disabled, #FAFAFA);
  }

  /* Computed column/cell */
  .cell.cell-computed {
    background: var(--u-primary-bg-color, #E3F2FD);
    color: var(--u-txt-color, #212121);
    font-style: italic;
    cursor: default;
  }

  .cell.cell-computed.selected {
    background: var(--u-blue-100, #BBDEFB);
  }

  .cell.cell-computed.anchor {
    background: var(--u-primary-bg-color, #E3F2FD);
  }

  /* Invalid cell (required column is empty, or validator returned a message) —
     inset box-shadow instead of border so it doesn't disturb the cell's own
     border-right/border-bottom layout (box-shadow never affects box size). */
  .cell.cell-invalid {
    box-shadow: inset 0 0 0 1.5px var(--u-danger-color, #D32F2F);
  }

  /* Readonly mode (whole sheet) */
  :host([readonly]) .cell {
    cursor: default;
  }

  /* 종이는 스크롤할 수 없다 — 값이 있는 마지막 행까지 펼치고, 쪽보다 넓은 표는 열 비율을 지키며 쪽 너비로 줄인다.
     줄어든 열의 값은 말줄임 대신 줄을 바꾼다. 호스트 높이는 소비자가 정한 것(요소 선택자 · 인라인)까지 이겨야 해서
     !important 다. 열 머리는 쪽마다 되풀이된다. */
  @media print {
    :host {
      height: auto !important;
    }

    .sheet-container,
    .sheet-scroll {
      height: auto;
      overflow: visible;
    }

    .sheet-container:focus-within {
      border-color: var(--u-border-color, #E0E0E0);
      box-shadow: none;
    }

    .sheet-table {
      width: min(var(--_print-width), 100%) !important;
    }

    .sheet-table thead,
    .sheet-table tr {
      break-inside: avoid;
    }

    .corner,
    .col-header,
    .row-num {
      position: static;
    }

    .col-header {
      width: var(--_print-width) !important;
      min-width: 0 !important;
      white-space: normal;
      overflow-wrap: anywhere;
    }

    .cell {
      white-space: normal;
      overflow-wrap: anywhere;
      line-height: 1.35;
    }

    .cell.anchor {
      outline: none;
    }

    .sheet-table tr[data-unprinted],
    .resize-handle,
    .cell-dropdown,
    .col-menu {
      display: none;
    }
  }

`;

/* ── 다크 보정 ──
   ⚠**여기 남은 규칙은 "다크 테마 구현"이 아니다.** 역할 토큰의 중립 계열은 두 테마에서
   서로 다른 팔레트 단에 매핑돼 있어(--u-bg-color = neutral-0 라이트 / neutral-100 다크)
   테마 보정이 토큰 층에 이미 들어 있다. 그래서 중립 색을 쓰는 규칙은 base 하나로 족하고,
   실제로 이 블록에 있던 24개 선언 중 대부분이 base 와 **같은 토큰**을 가리켜 계산값을
   전혀 바꾸지 못하고 있었다(브라우저 스냅샷으로 실증 — tests/browser/).

   남은 것은 **유채색 표면**뿐이다. 역할 층에는 유채색 표면 토큰이 없고(0종), 팔레트의
   유채색 틴트는 다크에서 짓눌린다 — 바탕 대비 델타의 다크/라이트 비가 중립은 1.34~1.62배인
   반면 청색은 0.38~0.54배다. 즉 같은 단을 두 테마에 그대로 쓰면 다크에서 절반 이하로
   옅게 읽힌다. 아래 6개는 그 어긋남을 손으로 메운 것이고, 지우면 실제로 색이 달라진다.

   ⇒ 업스트림에 유채색 표면 토큰이 생기면 이 블록은 통째로 사라져야 한다.

   다크 규칙은 아래 3가지 컨텍스트에서 동일하게 적용된다:
   - :host([theme="dark"])              — 1급 theme 속성 (전 브라우저)
   - :host-context([theme="dark"])      — 조상 theme 속성, Theme 유틸 호환 (Chromium)
   - :host-context([data-theme="dark"]) — 조상 data-theme 속성만 쓰는 앱 (Chromium)

   셀렉터 리스트로 결합하면 :host-context 미지원 브라우저(Firefox/Safari)가
   리스트 전체를 무효화하므로, 프리픽스별 개별 규칙으로 생성한다. */
const DARK_PREFIXES = [
  ':host([theme="dark"])',
  ':host-context([theme="dark"])',
  ':host-context([data-theme="dark"])',
];

const darkRules = (host: string) => `
  ${host} .col-header.col-selected {
    background: var(--u-blue-100, #BBDEFB);
  }

  ${host} .cell.cell-readonly.selected {
    background: var(--u-neutral-200, #EEEEEE);
  }


  ${host} .cell.cell-computed.selected {
    background: var(--u-blue-200, #90CAF9);
  }

  ${host} .cell.cell-computed.anchor {
    background: var(--u-blue-100, #BBDEFB);
  }

`;

export const styles = [
  baseStyles,
  unsafeCSS(DARK_PREFIXES.map(darkRules).join('\n')),
];
