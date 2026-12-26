// src/components/u-rich-table/styles.ts
import { css } from 'lit';
import { SPECIAL_COLUMN_PX } from './utils/column-layout.js';

export const richTableStyles = css`
  :host {
    /* ── 소비자 조절점 — 보조 전경 ──
       ★이 패키지 표 셋의 보조 전경이 전부 --u-txt-color-weak 직독이라 «표 안에서만»
       조절할 방법이 없었다(소비자 토큰 0 · part 0). 소비앱은 한 제품 안에 표를 넷 두는데,
       그중 업스트림 표만 조절되지 않으면 나머지에 맞출 수가 없다.
       ⚠**한 토큰으로 접지 않는다** — 실측상 역할이 갈리고, 접으면 "읽기 전용 셀만 진하게"
       같은 요청이 원리적으로 불가능해진다. 그것이 이 요청의 발단이었다.
       ⚠**이 컴포넌트가 «읽는» 단만 선언한다.** 다섯을 어디서나 선언하면 소비자가 바꿔도
       아무 일이 없는 자리가 생긴다 — 이 리포가 반복해서 본 «토큰 존재 ≠ 배선»이다.
       ⚠**다크 블록에 다시 선언하지 않는다.** --u-txt-color-weak 자체가 테마 변형이므로
       시트가 있으면 따라온다. 이 패키지의 다크 블록이 «비어 있는 것»이 목표 상태다.
       ⚠**폴백 리터럴은 라이트 시트 값의 복제다**(루트 tokens:sync 가 대조한다). */
    --dc-muted-color: var(--u-txt-color-weak, #616161);   /* 보조 텍스트 · 라벨 */
    --dc-icon-color:  var(--u-txt-color-weak, #616161);   /* 정렬 표시 · 확장 · 행 메뉴 */
    --dc-empty-color: var(--u-txt-color-weak, #616161);   /* 빈 상태 안내문 */
    /* ── 소비자 조절점 — 본문 타이포 ──
       ★USimpleSheet와 같은 이름 --dc-font-size 를 그대로 쓴다 — 이 패키지의 표 컴포넌트가
       공유하는 관용(위 색 축과 같은 이유: --dc-muted-color 도 세 컴포넌트가 공유한다).
       components/flex-table/USimpleSheet 이 이미 읽는 --u-density 밀도 스위치를 폴백
       원본으로 가져, 컨트롤·표·시트·이 그리드가 한 벌로 움직인다.
       ⚠**모든 font-size 선언이 아니라 이 하나만 연다.** 이 컴포넌트는 시각 위계가
       13(본문)·12(툴바/보조)·11(필터/페이지네이션)·10(장식적 표시자)px 넉 단으로
       이미 갈려 있다 — 전부를 하나의 스위치로 묶으면 위계가 무너진다. 여기서 여는 것은
       **헤더·본문 셀**(:host 상속 경로) + **편집 입력**뿐이다. 편집 입력은 반드시 이
       토큰을 같이 읽어야 한다 — 따로 두면 편집 진입 순간 글자 크기가 튄다(USimpleSheet
       가 "본문 셀 · 편집 입력 · 드롭다운 항목"을 한 토큰으로 묶은 것과 같은 이유).
       나머지 열한 곳(툴바·페이지네이션·필터행·배지·정렬 표시자·검증 오류)은 의도적으로
       남겨 둔다 — 장식·보조 텍스트라 D-17 이 아이콘/배지 크기를 뺀 것과 같은 경계다. */
    --dc-font-size: var(--u-density, 13px);
    /* ── 세로 레이아웃 ──
       🔴**높이 제약은 데이터 그리드의 기본 사용 형태다** — 「조회 조건 + 결과 목록」이 한 화면에
       들어가야 하고, 결과가 몇 건이든 조건 영역과 페이지 이동은 항상 같은 자리에 있어야 한다.
       종전에는 «display: block» 이라 호스트에 높이를 주면 내용이 자연 높이로 넘쳤고,
       «overflow: hidden» 때문에 **넘친 부분에 도달할 방법이 없었다.** 페이지네이션이 마지막
       자식이므로 **가장 먼저 사라진다** ⇒ *표는 그려지는데 2페이지로 갈 수 없었다.*
       ⚠**높이를 주지 않는 사용은 그대로다** — «flex: 1 1 auto» 는 제약이 없으면 내용 높이를
       따르고 «overflow: auto» 는 넘치지 않으면 스크롤바를 만들지 않는다. */
    display: flex;
    flex-direction: column;
    /* 글꼴은 글자 토큰을 따른다 — 하우스 화면에서 표만 system-ui 로 갈렸다. 크기는 밀도(--dc-font-size)를 따른다. */
    font-family: var(--u-font-base, system-ui, -apple-system, sans-serif);
    font-size: var(--dc-font-size);
    color: var(--u-txt-color, #212121);
  }
  /* 상자(테두리 · 둥근 모서리 · 면)는 섀도 안 .base 가 그린다 — 호스트에 두면 문서의 전역 리셋(Tailwind preflight 류)이 이긴다.
     세로 flex 사슬(호스트 높이 제약 → 표 영역)은 .base 가 잇는다. */
  .base {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    flex-direction: column;
    /* 외곽선 · 모서리 — 감싸는 면이 자기 테두리 안에 표를 넣을 때 --dc-table-outline: none · --dc-table-radius: 0 으로 걷는다. */
    border: var(--dc-table-outline, 1px solid var(--u-border-color, #E0E0E0));
    border-radius: var(--dc-table-radius, 8px);
    overflow: hidden;
  }

  /* 위의 display 가 [hidden] 의 UA 규칙을 이긴다 — 숨긴 표가 그려지지 않게(목록 골격이 보이지 않는 뷰에 hidden 을 건다). */
  :host([hidden]) {
    display: none !important;
  }

  /* 행 영역만 스크롤한다 — 툴바와 페이지네이션은 자리를 지킨다. */
  .table-wrap {
    flex: 1 1 auto;
    overflow: auto;
    min-height: 0;   /* ⚠flex 아이템의 기본 min-height:auto 는 «줄어들지 않음»이라 이것이 없으면 넘친다 */
  }

  .toolbar.empty {
    display: none;
  }

  .toolbar {
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    background: var(--u-bg-color-raised, #FAFAFA);
    border-bottom: 1px solid var(--u-border-color, #E0E0E0);
  }

  .toolbar .selection-info {
    font-size: 12px;
    color: var(--dc-muted-color);
  }

  /* 위 툴바의 선택 자리 — 선택이 없는 동안 자리만 지킨다(일괄 동작의 높이로 줄이 튀지 않게). */
  .toolbar .idle {
    visibility: hidden;
  }
  .toolbar .toolbar-space {
    flex: 1;
  }
  .bulk-actions {
    display: contents;
  }

  /* 선택 막대 — 툴바에 다른 내용이 없는 표의 건수·일괄 동작. 행 아래에 나타나 행을 밀지 않는다(URichTable._selectionBelow). */
  .selection-bar {
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    background: var(--u-bg-color-raised, #FAFAFA);
    border-top: 1px solid var(--u-border-color, #E0E0E0);
  }
  .selection-bar .selection-info {
    font-size: 12px;
    color: var(--dc-muted-color);
  }

  .toolbar .search-input {
    padding: 4px 10px;
    border: 1px solid var(--u-input-border-color, #E0E0E0);
    border-radius: 4px;
    font-size: 12px;
    outline: none;
  }

  .toolbar .search-input:focus {
    border-color: var(--u-input-border-color-focus, #1565C0);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--u-primary-color-strong, #1565C0) 20%, transparent);
  }

  .toolbar .btn {
    padding: 4px 10px;
    border: none;
    border-radius: 4px;
    font-size: 12px;
    cursor: pointer;
    /* WCAG 2.2 SC 2.5.8 — 실측 77x22 라 높이가 2px 모자랐다. 배경을 가진 «보이는» 버튼이라
       히트 영역만 넓히는 처방이 성립하지 않는다 ⇒ 버튼 자체를 하한까지 올린다(글자 크기·
       좌우 여백은 그대로). inline-flex 인 이유는 버튼의 세로 중앙 정렬이 브라우저마다
       갈리기 때문이다. */
    display: inline-flex;
    align-items: center;
    min-block-size: max(24px, var(--u-target-size, 0px));
  }

  /* 올렸을 때의 면은 제 색에서 한 단 어둡게 — 글자 단(-strong)은 다크에서 밝은 쪽이라 흰 글자를 받지 못한다. */
  .toolbar .btn-primary { background: var(--u-primary-color, #1976D2); color: var(--u-primary-txt-color, #FFFFFF); }
  .toolbar .btn-primary:hover { background: color-mix(in srgb, var(--u-primary-color, #1976D2) 88%, black); }
  .toolbar .btn-success { background: var(--u-success-color, #2E7D32); color: var(--u-success-txt-color, #FFFFFF); }
  .toolbar .btn-success:hover { background: color-mix(in srgb, var(--u-success-color, #2E7D32) 88%, black); }

  table {
    width: 100%;
    border-collapse: collapse;
  }

  /* 🔴**선언한 열 폭을 지키는 모드** — 모든 열이 절대 길이로 폭(또는 유연 열의 바닥 minWidth)을 알 때만 켜진다
     (판정은 utils/column-layout.ts 의 columnLayout, 이유도 거기 적혀 있다).

     기본 «auto» 모드에서 열 폭은 *모든 행의 내용*이 함께 정하므로 th 의 인라인 width 는
     힌트로 강등된다 — 그리고 이 컴포넌트의 td 안에는 필터 행의 input/select(둘 다
     width:100%)와 새 행의 input 이 함께 들어가 그 경쟁에 참여한다. 실측(600px · 17열 ·
     각 120px 선언): 열이 71px 로 눌렸다.

     ⚠**border-box 가 함께 있어야 한다.** fixed 만 켜면 th 의 padding 8px 두 쪽이 더해져
     120px 선언이 136px 로 렌더된다 — 그러면 «선언한 폭을 지킨다» 가 여전히 거짓이다. */
  table.fixed-cols {
    table-layout: fixed;
  }

  table.fixed-cols thead th,
  table.fixed-cols tbody td,
  table.fixed-cols tfoot :is(td, th) {
    box-sizing: border-box;
  }

  /* 사용자가 폭을 정한 표 — 표의 폭은 열의 합이다(자리를 넘으면 행 영역이 스크롤한다). 줄인 열의 긴 낱말은 이웃 칸 위로 넘지 않고 줄을 바꾼다. */
  table.sized-cols :is(th, td) {
    overflow-wrap: anywhere;
  }
  table.sized-cols :is(.row-number-cell, .actions-cell) {
    overflow-wrap: normal;
  }

  /* 열의 합이 자리보다 좁으면 끝의 빈 열이 남는 폭을 받는다 — 줄의 면이 자리 끝까지 이어진다. */
  table.sized-cols td.filler {
    padding: 0;
  }
  thead td.filler {
    background: var(--u-bg-color-raised, #FAFAFA);
    box-shadow: inset 0 -2px 0 var(--u-border-color, #E0E0E0);
    position: sticky;
    top: 0;
  }

  /* 열 폭 손잡이 — 머리 칸의 끝 가장자리. 보이는 것은 가는 선, 잡히는 것은 그보다 넓다. */
  .resize-handle {
    position: absolute;
    inset-block: 0;
    inset-inline-end: 0;
    inline-size: 8px;
    cursor: col-resize;
    touch-action: none;
  }
  .resize-handle::after {
    content: '';
    position: absolute;
    inset-block: 25%;
    inset-inline-end: 0;
    border-inline-end: 1px solid var(--u-border-color, #E0E0E0);
  }
  .resize-handle:hover::after,
  .resize-handle.dragging::after {
    inset-block: 0;
    border-inline-end: 2px solid var(--u-primary-color, #1976D2);
  }
  @media (pointer: coarse) {
    .resize-handle {
      inline-size: 24px;
    }
  }

  thead th {
    padding: 8px;
    background: var(--u-bg-color-raised, #FAFAFA);
    font-weight: 600;
    text-align: start;
    user-select: none;\n    /* 호스트 하한(--u-target-size) — 표 칸의 height 는 최소 높이로 작동한다. 미설정이면 auto(종전). */\n    height: var(--u-target-size, auto);

    /* ⚠**아래 경계선을 «border-bottom» 으로 그리지 않는다.** «border-collapse: collapse» 에서
       셀 테두리는 테이블이 소유하므로 **헤더만 sticky 로 띄우면 함께 따라오지 않는다** —
       스크롤하는 순간 구분선이 사라지고 행이 헤더 밑으로 비쳐 지나간다. «box-shadow» 는
       요소가 그리므로 sticky 를 따라온다. */
    box-shadow: inset 0 -2px 0 var(--u-border-color, #E0E0E0);

    /* 행 영역이 스크롤되는 동안 열 이름은 남는다 — 「어느 열이 무엇인지」가 이 컴포넌트의
       스크롤 모델에서 잃으면 안 되는 것이다. */
    position: sticky;
    top: 0;
    z-index: 1;
  }

  /* 정렬 머리 칸은 버튼이 칸 전체를 채운다 — 여백을 th 가 아니라 버튼이 가져 누를 면이 종전(칸 전체)과 같다. */
  thead th.sortable {
    padding: 0;
  }

  .sort-button {
    all: unset;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    inline-size: 100%;
    padding: 8px;
    min-block-size: var(--u-target-size, 0px);
    font: inherit;
    color: inherit;
    cursor: pointer;
  }

  .sort-button:focus-visible,
  .expand-button:focus-visible,
  .row-delete:focus-visible,
  .row-action:focus-visible {
    outline: 2px solid var(--u-primary-color, #1976D2);
    outline-offset: -2px;
  }

  thead th.sortable:hover {
    background: var(--u-bg-color-active, #EEEEEE);
  }

  /* 열 설명(description) 아이콘 — 라벨 옆. 모양은 폼의 힌트(u-field)와 같은 «원 안의 i». 포커스는 머리 칸(th)이 받으므로 아이콘은 탭 정지가 아니다. */
  .header-hint {
    display: inline-flex;
    align-items: center;
    vertical-align: middle;
    margin-inline-start: 4px;
    color: var(--dc-icon-color);
    cursor: help;
  }

  .sort-indicator {
    font-size: 10px;
    color: var(--dc-icon-color);
    margin-inline-start: 4px;
  }

  .filter-row td {
    padding: 4px;
    /* 필터 행은 머리글의 연장이다 — 머리글과 같은 면. 노랑은 «편집 중인 행» 의 표식이라 두 뜻을 한 색에 싣지 않는다. */
    background: var(--u-bg-color-raised, #FAFAFA);
    border-bottom: 1px solid var(--u-border-color, #E0E0E0);
  }

  .filter-row input,
  .filter-row select {
    /* 칸 폭 100% 에 안쪽 여백·테두리를 포함한다 — content-box 면 마지막 열이 표를 넘어 상시 가로 스크롤바가 생긴다. */
    box-sizing: border-box;
    width: 100%;
    padding: 2px 6px;
    border: 1px solid var(--u-input-border-color, #E0E0E0);
    border-radius: 3px;
    font-size: 11px;
    outline: none;
  }

  tbody tr {
    border-bottom: 1px solid var(--u-border-color-weak, #EEEEEE);
  }

  tbody tr:hover {
    background: var(--u-bg-color-hover, #F5F5F5);
  }

  tbody tr.selected {
    background: var(--u-primary-bg-color, #E3F2FD);
  }

  /* 카드 목록 — 좁은 폭의 행(layout cards 또는 좁은 auto). 카드 사이는 선 하나: 표와 같은 면 안의 목록이다. */
  .cards {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .card {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 12px;
    border-bottom: 1px solid var(--u-border-color, #E0E0E0);
    cursor: pointer;
  }
  .card:last-child {
    border-bottom: none;
  }
  .card:hover {
    background: var(--u-bg-color-hover, #F5F5F5);
  }
  .card.selected {
    background: var(--u-primary-bg-color, #E3F2FD);
  }
  .card:focus {
    outline: none;
  }
  .card:focus-visible {
    outline: 2px solid var(--u-primary-color, #1976D2);
    outline-offset: -2px;
  }
  .card-body {
    flex: 1 1 auto;
    min-width: 0;
  }
  .card-title {
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .card-fields {
    margin: 4px 0 0;
    display: grid;
    gap: 2px;
  }
  .card-field {
    display: flex;
    gap: 8px;
    min-width: 0;
  }
  .card-field dt {
    flex: 0 0 auto;
    max-width: 45%;
    color: var(--dc-muted-color);
  }
  .card-field dd {
    margin: 0;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .card-actions {
    display: flex;
    flex: 0 0 auto;
    gap: 4px;
  }
  .card-detail {
    margin-top: 8px;
  }

  /* 포커스된 셀 — 그리드가 키보드 포커스를 가질 때만(로빙 tabindex 의 그 셀). */
  thead th[data-cell]:focus,
  tbody td[data-cell]:focus {
    outline: none;
  }
  thead th[data-cell]:focus-visible,
  tbody td[data-cell]:focus-visible {
    outline: 2px solid var(--u-primary-color, #1976D2);
    outline-offset: -2px;
  }

  tbody tr.editing {
    background: var(--u-yellow-0, #FFFDE7);
    outline: 2px solid var(--u-warning-color-weak, #FFEB3B);
  }

  tbody tr.error {
    background: var(--u-danger-bg-color, #FFEBEE);
  }

  tbody td {
    padding: 8px;
  }

  tbody td .cell-edit-input {
    width: 100%;
    padding: 4px 6px;
    border: 1px solid var(--u-primary-color, #1976D2);
    border-radius: 3px;
    /* --dc-font-size 를 본문 셀과 공유한다 — 따로 두면 편집 진입 순간 글자가 튄다. */
    font-size: var(--dc-font-size);
    outline: none;
  }

  tbody td .cell-edit-input.invalid {
    border-color: var(--u-danger-color, #D32F2F);
  }

  /* 숫자 열의 편집기는 브라우저의 숫자 입력인데, 오른쪽에서 왼쪽으로 쓰는 페이지에서는 그것도 페이지의 문단 방향을 받아 부호가
     줄 끝으로 가 «-1234.5» 가 «1234.5-» 로 읽힌다. 입력은 왼쪽에서 오른쪽으로 두고 자리는 그대로 둔다 — 입력의 방향이 ltr 이면
     end 가 오른쪽(페이지의 시작 가장자리)이다. */
  :host(:dir(rtl)) tbody td .cell-edit-input[type="number"] {
    direction: ltr;
    text-align: end;
  }

  .validation-error {
    font-size: 10px;
    color: var(--u-danger-color-strong, #C62828);
    margin-top: 2px;
  }

  .checkbox-cell {
    width: ${SPECIAL_COLUMN_PX.checkbox}px;
    text-align: center;
  }

  /* 섀도 안 네이티브 체크박스는 UA 기본 파랑을 그린다 — u-checkbox · flex-table 과 같은 «선택 표시» 역할 색으로. */
  input[type='checkbox'] {
    accent-color: var(--u-selection-color, #1976D2);
  }

  /* 🔴포인터 타깃은 13x13 네이티브 입력이 아니라 «이 라벨»이다(WCAG 2.2 SC 2.5.8).
     라벨을 누르면 네이티브가 토글하므로 보이는 체크 글리프는 그대로다. */
  .checkbox-hit {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-inline-size: max(24px, var(--u-target-size, 0px));
    min-block-size: max(24px, var(--u-target-size, 0px));
    cursor: pointer;
  }

  /* 행 번호 — 데이터가 아니라 자리의 이름이라 약한 글자로, 자릿수가 서로 맞게. */
  .row-number-cell,
  thead th.row-number-cell {
    text-align: end;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  tbody .row-number-cell {
    color: var(--dc-muted-color);
  }

  .expand-cell {
    width: ${SPECIAL_COLUMN_PX.expand}px;
    text-align: center;
    color: var(--dc-icon-color);
  }

  /* 펼침 토글 — 글자 하나짜리라 버튼 상자에 24px 하한을 준다(WCAG 2.2 SC 2.5.8). */
  .expand-button,
  .row-delete,
  .row-action {
    all: unset;
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-inline-size: max(24px, var(--u-target-size, 0px));
    min-block-size: max(24px, var(--u-target-size, 0px));
    border-radius: 4px;
    cursor: pointer;
    color: var(--dc-icon-color);
  }

  .expand-button:hover {
    color: var(--u-primary-color-strong, #1565C0);
  }

  .actions-cell {
    width: ${SPECIAL_COLUMN_PX.actions}px;
    text-align: center;
  }

  /* 앞세운 글자 단추 + «⋯» — 한 줄에 둔다. */
  .actions-cell.with-primary {
    width: var(--dc-actions-width, ${SPECIAL_COLUMN_PX.actionsMenu}px);
    white-space: nowrap;
  }

  .new-row td {
    padding: 4px 8px;
    background: var(--u-success-bg-color, #E8F5E9);
    opacity: 0.8;
  }

  .new-row input {
    width: 100%;
    padding: 4px 6px;
    border: 1px dashed var(--u-success-color-weaker, #81C784);
    border-radius: 3px;
    background: transparent;
    font-size: 12px;
    color: var(--dc-muted-color);
    outline: none;
  }

  .new-row input:focus {
    border-color: var(--u-success-color, #2E7D32);
    background: var(--u-bg-color, #FFFFFF);
    opacity: 1;
  }

  /* 숫자 열의 새 행 입력(Enter 에서 Number() 로 읽는다)은 text 입력이라 오른쪽에서 왼쪽으로 쓰는 페이지의 문단 방향을 받으면 부호가
     줄 끝으로 가 «-1234.5» 가 «1234.5-» 로 읽힌다. 입력은 왼쪽에서 오른쪽으로 두고 자리는 그대로 둔다 — 입력의 방향이 ltr 이면
     end 가 오른쪽(페이지의 시작 가장자리)이다. 다른 열의 입력은 앱의 텍스트라 페이지를 따른다. */
  :host(:dir(rtl)) .new-row input.numeric {
    direction: ltr;
    text-align: end;
  }

  /* 합계 줄 — 머리글과 같은 면, 행 영역이 스크롤되는 동안 바닥에 남는다. 위 선은 box-shadow 다(머리글과 같은 이유). */
  tfoot {
    position: sticky;
    bottom: 0;
    z-index: 2;
  }
  tfoot :is(td, th) {
    padding: 8px;
    background: var(--u-bg-color-raised, #FAFAFA);
    font-weight: 600;
  }
  tfoot tr:first-child > * {
    box-shadow: inset 0 1px 0 var(--u-border-color, #E0E0E0);
  }
  .table-wrap.x-overflow tfoot .pinned-end {
    background: var(--u-bg-color-raised, #FAFAFA);
  }
  .footer-fields {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 16px;
    margin: 0;
  }
  tfoot .footer-fields {
    justify-content: flex-end;
  }
  .cards-footer {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 16px;
    padding: 12px;
    background: var(--u-bg-color-raised, #FAFAFA);
    border-top: 1px solid var(--u-border-color, #E0E0E0);
    font-weight: 600;
  }
  .card-fields.folded-fields {
    margin: 0;
  }

  /* 묶음 머리줄 — 행 전체를 덮는 머리 칸. 값은 굵게, 건수는 약하게. */
  tbody th.group-cell {
    padding: 6px 8px;
    background: var(--u-bg-color-raised, #FAFAFA);
    border-top: 1px solid var(--u-border-color, #E0E0E0);
    font-weight: 600;
    text-align: start;
  }
  .group-count {
    font-weight: 400;
    color: var(--dc-muted-color);
  }
  .group-heading {
    list-style: none;
    padding: 8px 4px 4px;
    font-weight: 600;
  }

  .detail-row td {
    padding-block: 8px;
    padding-inline: 70px 8px;
    background: var(--u-bg-color-raised, #FAFAFA);
    border-bottom: 2px solid var(--u-border-color, #E0E0E0);
  }

  .badge {
    display: inline-block;
    padding: 2px 8px;
    border-radius: 10px;
    font-size: 11px;
    font-weight: 500;
  }

  /* 페이저는 u-pagination 이다 — 버튼·선택·좁은 폭의 줄바꿈은 그 컴포넌트의 것이고, 여기서는 표 아래 띠(면 · 위 선 ·
     안쪽 여백)만 정한다. */
  /* 쪽을 나누지 않는 표(unpaged)의 건수 줄도 페이저와 같은 띠에 선다. */
  .pagination,
  .count-summary {
    flex: 0 0 auto;
    display: block;
    padding: 6px 12px;
    background: var(--u-bg-color-raised, #FAFAFA);
    border-top: 1px solid var(--u-border-color, #E0E0E0);
    color: var(--dc-muted-color);
  }

  /* 상태 문구(불러오는 중 · 오류 · 빈 상태) — 행 영역의 «보이는» 폭만큼 서서 가로 스크롤에도 왼쪽에 붙어 있다. 열 전체 폭(td)의
     가운데는 열이 넘치는 표에서 보이는 영역 밖이었다. 폭은 렌더가 잰 값(--_visible-inline-size), 없으면 종전처럼 td 폭. */
  tbody td.state-cell {
    padding: 0;
  }
  .loading-overlay,
  .empty-message,
  .error-message {
    position: sticky;
    inset-inline-start: 0;
    box-sizing: border-box;
    inline-size: var(--_visible-inline-size, auto);
  }

  .loading-overlay {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 40px;
    color: var(--dc-muted-color);
  }

  .empty-message,
  .error-message {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 40px;
    color: var(--dc-empty-color);
  }

  .error-message {
    color: var(--u-danger-color-strong, #C62828);
  }


  /* 종전에는 아래 셋이 템플릿 안에 style="…#94a3b8" 형태로 박혀 있었다.
     .styles.ts 만 훑는 정리로는 보이지 않는 자리다. */
  .row-action {
    padding: 0 3px;
  }

  .row-action + .row-action,
  .row-action + .action-slot,
  .action-slot + .row-action,
  .action-slot + .action-slot {
    margin-inline-start: 4px;
  }

  .action-slot {
    display: inline-flex;
  }

  .row-action.row-primary {
    padding: 0 8px;
    border: 1px solid var(--u-border-color, #E0E0E0);
    color: var(--u-primary-color-strong, #1565C0);
    white-space: nowrap;
  }

  .row-action.danger,
  u-menu-item.danger:not([disabled]) {
    color: var(--u-danger-color-strong, #C62828);
  }

  .row-primary + .row-primary,
  .row-primary + .action-slot,
  .row-primary + u-menu-button,
  .action-slot + u-menu-button {
    margin-inline-start: 4px;
  }

  /* 가로로 넘치는 표의 작업 열은 끝에 붙는다 — 밀려 나간 작업 단추는 누를 수 없다. 붙은 칸은 밑으로 지나가는 칸이
     비치지 않게 행의 상태마다 불투명한 면을 갖는다. 열린 메뉴 · 이유 도움말이 있는 칸은 이웃 줄의 붙은 칸과 머리 줄
     위로 올린다(붙은 칸은 저마다 쌓임 맥락이다). */
  .table-wrap.x-overflow thead th {
    z-index: 2;
  }
  .table-wrap.x-overflow .pinned-end {
    position: sticky;
    inset-inline-end: 0;
    z-index: 1;
    background: var(--u-bg-color, #FFFFFF);
    box-shadow: inset 1px 0 0 var(--u-border-color, #E0E0E0);
  }
  .table-wrap.x-overflow thead th.pinned-end {
    z-index: 3;
    background: var(--u-bg-color-raised, #FAFAFA);
    box-shadow: inset 0 -2px 0 var(--u-border-color, #E0E0E0), inset 1px 0 0 var(--u-border-color, #E0E0E0);
  }
  :host(:dir(rtl)) .table-wrap.x-overflow .pinned-end {
    box-shadow: inset -1px 0 0 var(--u-border-color, #E0E0E0);
  }
  :host(:dir(rtl)) .table-wrap.x-overflow thead th.pinned-end {
    box-shadow: inset 0 -2px 0 var(--u-border-color, #E0E0E0), inset -1px 0 0 var(--u-border-color, #E0E0E0);
  }
  /* 행 상태의 색은 바탕 위에 «겹친다» — 테마가 반투명 색을 줘도 칸은 불투명하다. */
  .table-wrap.x-overflow tbody tr:hover > td.pinned-end {
    background-image: linear-gradient(var(--u-bg-color-hover, #F5F5F5), var(--u-bg-color-hover, #F5F5F5));
  }
  .table-wrap.x-overflow tbody tr.selected > td.pinned-end {
    background-image: linear-gradient(var(--u-primary-bg-color, #E3F2FD), var(--u-primary-bg-color, #E3F2FD));
  }
  .table-wrap.x-overflow tbody tr.editing > td.pinned-end {
    background-image: linear-gradient(var(--u-yellow-0, #FFFDE7), var(--u-yellow-0, #FFFDE7));
  }
  .table-wrap.x-overflow tbody tr.error > td.pinned-end {
    background-image: linear-gradient(var(--u-danger-bg-color, #FFEBEE), var(--u-danger-bg-color, #FFEBEE));
  }
  .table-wrap.x-overflow tbody tr.filter-row > td.pinned-end {
    background-image: linear-gradient(var(--u-bg-color-raised, #FAFAFA), var(--u-bg-color-raised, #FAFAFA));
  }
  .table-wrap.x-overflow tbody tr.new-row > td.pinned-end {
    background-image: linear-gradient(var(--u-success-bg-color, #E8F5E9), var(--u-success-bg-color, #E8F5E9));
    opacity: 1;
  }
  .table-wrap.x-overflow tbody td.pinned-end:has(u-menu-button[open], u-tooltip[open]) {
    z-index: 4;
  }

  .row-action[aria-disabled='true'] {
    opacity: 0.5;
    cursor: not-allowed;
  }
  @media (forced-colors: active) {
    .row-action[aria-disabled='true'] {
      opacity: 1;
      color: GrayText;
    }
  }

  .row-error-cell {
    padding: 2px 8px;
    background: var(--u-danger-bg-color, #FFEBEE);
    color: var(--u-danger-color-strong, #C62828);
    font-size: 11px;
  }

  .new-row-marker {
    color: var(--u-success-color-weaker, #81C784);
  }

  /* ── 다크 보정 ──
     ★**이 블록은 비어 있다. 그것이 목표 상태다.**

     종전에는 여기 57개 선언이 있었고, base 레이어가 토큰을 전혀 쓰지 않아(하드코딩 hex)
     다크를 통째로 재구현할 수밖에 없었다. base 를 역할 토큰으로 옮기며 대부분이 사라졌고,
     마지막까지 남은 것은 **표면 높이 축의 부재** 하나였다 — 배경 역할 토큰이 상호작용
     상태 이름(-hover/-active/-disabled)뿐이라 "바탕보다 한 단 올라온 면"을 뜻할 수단이
     없었다. 라이트에서는 neutral-50/100 이 흰 바탕 위에서 읽히지만 다크에서는 그 단이
     #0A0A0A/#121212 로 거의 검정이라 툴바·헤더·페이지네이션이 배경에 묻혔다.

     @iyulab/components 1.18.0 이 --u-bg-color-raised 를 신설해 그 자리를 채웠고,
     base 규칙이 그것을 쓰므로 다크 전용 규칙이 필요 없다.

     ⇒ **부수 효과로 Firefox·Safari 의 다크가 완성된다.** :host-context 는 그 둘에서
     미지원이라 이 블록의 색은 애초에 적용된 적이 없었다. 토큰 층은 브라우저를 가리지 않는다. */
`;
