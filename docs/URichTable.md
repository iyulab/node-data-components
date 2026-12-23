# URichTable

정렬·필터·인라인 편집·페이지네이션·엑셀식 클립보드를 지원하는 표 컴포넌트.

## 설치 및 등록

```typescript
import '@iyulab/data-components';
```

## 가장 먼저 알아야 할 두 가지

### 1. 데이터는 그대로 그려진다 — 정렬·필터·페이지는 소비자 책임

이 컴포넌트는 `data`를 **손대지 않고 그대로** 렌더합니다. 헤더를 클릭하면 정렬하는 것이
아니라 `sort-change` 이벤트를 **발생시킬 뿐**이며, 실제로 정렬된 데이터를 다시 넣어 주는
것은 소비자입니다. 필터·페이지도 같습니다.

서버 페이징·서버 정렬에 그대로 맞는 구조이며, 클라이언트에서 처리하고 싶다면 이벤트를
받아 직접 정렬한 배열을 `data`에 넣으세요.

```typescript
table.addEventListener('sort-change', (e) => {
  const [sort] = e.detail.criteria;        // [{ key, direction: 'asc' | 'desc' }] — 해제하면 []
  table.data = sort ? mySort(rows, sort.key, sort.direction) : rows;
});
```

정렬(`criteria`)과 페이지(0 기준 `page`)는 `@iyulab/flex-table/odata` 의 데이터 소스(`createODataSource` ·
Lit 은 `ODataSourceController`)와 **같은 모양**입니다 — 이벤트 detail 을 그대로 넘기면 됩니다:

```typescript
const s = this.orders.state;               // ODataSourceController
html`<u-rich-table .data=${s.data} .totalCount=${s.totalCount} .loading=${s.loading} .error=${s.error}
  .page=${s.page} .sortCriteria=${s.sortCriteria}
  @page-change=${(e) => this.orders.source.setPage(e.detail.page)}
  @sort-change=${(e) => this.orders.source.setSort(e.detail.criteria)}></u-rich-table>`;
```

`totalCount`는 **전체 건수**입니다(현재 페이지 길이가 아닙니다). 이 값이 `0`이면
페이지네이션 영역이 렌더되지 않습니다.

⚠**가상 스크롤이 없습니다 — `data`에 넣은 행 수만큼 그대로 `<tr>`을 만듭니다.**
이미 전체 데이터를 메모리에 갖고 있어도 `data`에는 한 페이지 분량만 넣고 나머지는
클라이언트에서 직접 자르세요:

```typescript
table.data = allRows.slice(page * pageSize, (page + 1) * pageSize); // page 는 0 기준
table.totalCount = allRows.length;
```

수만 행을 그대로 `data`에 넣으면 그만큼의 `<tr>`을 한 번에 만드는 동안 브라우저 탭이
멈춥니다. 페이지 전환 없이 수만~수십만 행을 스크롤로 훑어보는 화면이 필요하다면 이
컴포넌트가 아니라 **`@iyulab/flex-table`**을 쓰세요 — 가상 스크롤로 10만 행 이상을
지원합니다. `URichTable`은 중소 규모 CRUD 목록·상세 화면을 대상으로 합니다([README
비교](../README.md) 참조).

### 2. 각 행에 `_id`를 주세요

선택·확장·행 오류 상태가 전부 `_id`로 추적됩니다.

```typescript
table.data = rows.map(r => ({ ...r, _id: r.userId }));
```

`_id`가 없으면 **위치(행 번호)로 대체**하고 콘솔에 경고를 냅니다. 동작은 하지만, 데이터가
재정렬되면 선택 상태가 다른 행으로 옮겨갑니다 — 위 1번 때문에 재정렬은 흔한 일이므로
안전망으로만 여기세요.

🔴**`selectable` 과 서버 페이징을 함께 쓴다면 `_id`는 안전망이 아니라 전제조건입니다.**
위치 기반 대체는 페이지가 바뀌어도 같은 키를 만듭니다 — 1페이지의 `#0`과 2페이지의 `#0`이
**같은 값**입니다. 그래서 1페이지에서 첫 행을 고르면 2페이지의 첫 행도 선택된 것으로
렌더됩니다. 선택이 옮겨가는 것이 아니라 **충돌하는** 것이라 경고만으로는 막을 수 없습니다.

## 기본 사용

```html
<u-rich-table
  .columns=${columns}
  .data=${rows}
  .totalCount=${total}
  selectable
  editable
  filterable
  @row-update=${onUpdate}
></u-rich-table>
```

## 속성 (Properties)

| 속성 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `columns` | `ColumnDef[]` | `[]` | 컬럼 정의 |
| `data` | `Record<string, unknown>[]` | `[]` | 현재 페이지에 표시할 행. 정렬·필터가 **이미 적용된** 상태여야 합니다 |
| `totalCount` | `number` | `0` | 전체 건수. `0`이면 페이지네이션 미표시 |
| `pageSize` | `number` | `25` | 페이지당 행 수 |
| `pageSizes` | `number[]` | `[25, 50, 100]` | 페이저가 고르게 하는 크기 — 비우면 선택을 그리지 않는다. 속성: `page-sizes="20,50,100"` |
| `hidePagination` | `boolean` | `false` | 페이저를 그리지 않는다 — 같은 소스에 묶은 `u-pagination` 을 따로 쓰는 목록(페이저가 둘 그려지지 않게) |
| `unpaged` | `boolean` | `false` | 쪽을 나누지 않는다 — 모든 행을 한 쪽에 두고 페이저 대신 건수만 적는다(«전체 40건»). 한 번에 다 받는 목록용. `hidePagination` 이 이긴다(`0.62.0~`) |
| `actionsLabel` | `string` | `''` | 작업 열 머리 칸의 보이는 글자(속성 `actions-label`). 없으면 글자 없이 접근 가능한 이름(로케일 «작업»)만 둔다(`0.62.0~`) |
| `rowAttributes` | `(row) => Record<string, string>` | — | 행(`tr`) · 카드(`li`)에 붙일 `data-*` 속성 — 키가 아닌 업무 값으로 줄을 찾을 때. 다른 이름과 표가 스스로 다는 이름은 경고와 함께 무시한다(`0.62.0~`) |
| `page` | `number` | `0` | 현재 페이지 (**0 기준** — 페이저는 1부터 보인다) |
| `showRowNumbers` | `boolean` | `false` | 행 번호 열(속성 `show-row-numbers`) |
| `resizableColumns` | `boolean` | `false` | 사용자가 열 폭을 바꿀 수 있게 한다(속성 `resizable-columns`) |
| `columnWidths` | `Record<string, number>` | `{}` | 사용자가 정한 열 폭 — 열 key → px. 저장해 둔 값을 주면 되살아난다 |
| `sortCriteria` | `SortCriteria[]` | `[]` | 정렬 `[{ key, direction }]`(길이 0·1) — 헤더 표시. 서버 모드에서 복원한 정렬을 넘긴다 |
| `dataMode` | `'client' \| 'server'` | `'server'` | 필터 행·정렬·페이지를 누가 적용하는가 — `'client'` 면 `data` 전체를 표가 직접 거르고 정렬하고 나눈다(`totalCount` 무시, 이벤트는 그대로). 속성명 `data-mode` |
| `loading` | `boolean` | `false` | 로딩 표시 |
| `error` | `{ message: string } \| null` | `null` | 마지막 적재 실패 — 있으면 행·빈 상태 대신 `error.message` 를 경고 줄로 그린다(로딩 중이면 로딩). 데이터 소스의 `error` 를 그대로 넘긴다 |
| `emptyMessage` | `string` | `'데이터가 없습니다'` | 빈 상태 문구 |
| `selectable` | `boolean` | `false` | 체크박스 선택 열 |
| `editable` | `boolean` | `true` | 표 전체 편집 스위치 — `false` 면 모든 칸을 잠근다(속성으로 — 불리언 속성은 `false` 를 표현하지 못한다). 열은 여전히 자기 `editable` 로 편집을 연다 |
| `addable` | `boolean` | `false` | 새 행 입력 줄 |
| `filterable` | `boolean` | `false` | 헤더 아래 필터 입력 줄 |
| `expandable` | `boolean` | `false` | 행 펼치기 (`detailRenderer` 필요) |
| `detailRenderer` | `(row) => TemplateResult` | `undefined` | 펼친 행의 내용 |
| `deletable` | `boolean` | `false` | 행 삭제를 다루는 표 — 행 끝 휴지통 삭제 버튼 + `Delete` 키 (`0.25.0~` · 휴지통은 `0.33.0~`, 그 전에는 "⋯") |
| `rowActions` | `RowAction[]` | `undefined` | 액션 셀의 버튼 구성 (`0.20.0~`, 아래 참조) |
| `rowActionsMenu` | `boolean` | `false` | 앞세운(`primary`) 동작이 없는 표에서도 모든 행 작업을 «⋯» 메뉴로 접는다(속성 `row-actions-menu`) |
| `footerData` | `Record<string, string \| number \| TemplateResult> \| null` | `null` | 합계 줄 — 열 key → 값. 숫자는 숫자 칸처럼 적고, 첫 글자 값이 줄의 이름이 된다(`{ title: '합계', amount: 12300 }`). 열의 `aggregate` 보다 앞선다 |
| `layout` | `'auto' \| 'table' \| 'cards'` | `'auto'` | 행을 표로 그릴지 카드로 그릴지 — 아래 «좁은 화면» |
| `cardBreakpoint` | `number` | `600` | `auto` 의 문턱(px) — 속성명 `card-breakpoint` |
| `renderCard` | `(row, index) => TemplateResult \| HTMLElement \| string` | `undefined` | 카드 하나를 직접 그린다(`u-data-view` 와 같은 모양) |

### UI 문구

| 속성 | 타입 | 기본값 |
|------|------|--------|
| `emptyMessage` | `string` | `'데이터가 없습니다'` |
| `noMatchingMessage` | `string` | `'일치하는 항목 없음'` — `data-mode="client"` 에서 데이터는 있는데 걸러낸 결과가 빌 때 |
| `loadingMessage` | `string` | `'불러오는 중...'` |
| `filterPlaceholder` | `string` | `'필터...'` |
| `filterAllLabel` | `string` | `'전체'` |
| `addRowLabel` | `string` | `'+ 새 행'` |
| `pageInfoFormatter` | `(total, start, end) => string` | `전체 N건 중 X-Y 표시` |

`pageInfoFormatter`만 함수입니다 — 언어마다 어순이 달라 템플릿 문자열로는 열 수 없습니다.

```typescript
table.pageInfoFormatter = (total, start, end) => `${start}–${end} of ${total}`;
```

## 메서드

| 메서드 | 반환 | 설명 |
|------|------|------|
| `getSelectedRows()` | `Record<string, unknown>[]` | **현재 페이지의** 선택된 행 (아래 참조) |
| `selectedRowIds` *(getter)* | `ReadonlySet<string>` | 선택된 **모든** 행의 `_id` — 페이지를 가로질러 누적된 전부 |
| `setSelection(ids)` | `void` | 선택을 통째로 대체합니다. 현재 페이지에 없는 `_id`도 받습니다 |
| `clearSelection()` | `void` | 선택을 전부 비웁니다 — 다른 페이지의 누적분까지 |

### 선택은 페이지를 넘어 유지됩니다

`data`를 바꿔도 선택은 초기화되지 않습니다. 서버 페이징에서 *"여러 페이지에 걸쳐 고른 뒤
한꺼번에 처리"* 가 성립하도록 한 설계입니다.

- **전체선택 체크박스는 «현재 페이지» 범위**입니다. 켜면 이 페이지 행이 선택에 더해지고,
  끄면 이 페이지 행만 빠집니다 — 다른 페이지의 선택분은 그대로입니다.
- **`getSelectedRows()`는 현재 페이지만 돌려줍니다.** 컴포넌트가 갖고 있지 않은 행을
  돌려줄 수는 없기 때문입니다. 페이지를 가로지르는 선택 전부가 필요하면 **`selectedRowIds`**
  를 쓰세요. 선택 건수 라벨은 누적을 세므로, 선택이 페이지를 가로지르면
  `4 selected (1 on this page)` 처럼 두 숫자를 함께 보여 줍니다.
- 일괄 처리를 끝낸 뒤 상태를 되돌리려면 **`clearSelection()`**, 앱이 선택을 정본으로 들고
  있다면 **`setSelection(ids)`** 를 쓰세요.

```typescript
table.addEventListener('selection-change', (e) => {
  e.detail.selectedIds;   // 누적 식별자 — 일괄 처리 대상
  e.detail.selectedRows;  // 현재 페이지의 행 객체 (길이가 다른 것이 정상입니다)
});

// 처리 후 정리
await bulkApprove(table.selectedRowIds);
table.clearSelection();
```

⚠**`setSelection()`은 같은 집합이면 아무 일도 하지 않습니다.** `selection-change`를 받아
앱 상태를 갱신하고 그것을 다시 `setSelection()`으로 돌려주는 배선이 자연스러운데, 무조건
이벤트를 내면 그 자리가 무한 루프가 되기 때문입니다.

### `select-all` — 「전체선택을 눌렀다」는 의도

`selection-change`만으로는 *"세 행을 골랐다"*와 *"전체선택을 눌렀다"*가 구분되지 않습니다.
서버 페이징에서 후자는 앱이 *"조건에 맞는 N건 전부를 선택하시겠습니까?"*를 제안할 자리입니다.

```typescript
table.addEventListener('select-all', (e) => {
  e.detail.checked;      // 켰는가 껐는가
  e.detail.pageRowIds;   // 이번 조작이 더하거나 뺀 현재 페이지 식별자
});
```

⚠**`scope: 'page' | 'all'` 같은 필드는 없습니다.** 이 컴포넌트는 `'all'`을 낼 수 없습니다 —
다른 페이지의 행을 갖고 있지 않고, 서버 페이징에서 *전역 전체선택*은 식별자 목록이 아니라
**조회 조건**이라 컴포넌트가 표현할 수 있는 것이 아닙니다. 컴포넌트는 의도만 알리고,
그것을 *"전체 N건"*으로 해석할지는 앱이 정합니다.

### 좁은 화면 — 카드 목록

표는 휴대폰에 맞지 않는다 — 열이 눌리거나 옆으로 스크롤한다. 그래서 `layout="auto"`(기본)는 그런 자리에서 행을 **카드**로 그린다:
첫 열(또는 `card: 'title'` 인 열)이 제목, 나머지 열은 «라벨: 값» 줄(`card: 'hidden'` 은 뺀다).

- **언제**: 창이 `card-breakpoint`(기본 600px)보다 좁을 때(휴대폰), 또는 넓은 창의 그보다 좁은 자리에서 열이 들어가지 않아 옆으로 스크롤할 때. 넓은 창에서 내용에 맞춰 좁은 자리(조회 대화상자)에 들어간 표는 표로 남는다.
- **편집 열이 있는 표는 표로 남는다** — 편집은 그리드의 일이다.
- **카드에서도 같은 계약**: 선택 체크박스 · 카드를 누르거나 카드에서 `Enter` → `row-activate`(`via`) · 카드에서 `Space` → 선택 · 행 동작 · 펼침 상세. 정렬 머리와 필터 줄은 없다 — 질의는 `sortCriteria` · `filters` 로 그대로 선다.
- **앱이 정한다**: `layout="table"` · `layout="cards"` 를 주면 그대로 그리고, `renderCard` 로 카드를 직접 그린다. 앱이 정하지 않은 채 `auto` 가 카드로 물러나면 콘솔에 한 번 알린다(`[@iyulab/data-components] … drew its rows as cards`) — 좁은 화면을 앱이 정하라는 신호다.

### 중간 폭 — 열 접기 (`hideBelow`)

`hideBelow: 1100` 은 **표 자신의 폭**이 1100px 보다 좁은 동안 그 열을 접는다(사이드바를 펴도 맞다). 값은 사라지지 않는다 —
접힌 열이 있으면 행에 펼침 단추가 생기고, 펼친 행이 접힌 열을 «라벨: 값» 으로 싣는다(`detailRenderer` 의 내용은 그 아래).
`card: 'hidden'` 인 열은 그 목록에서도 뺀다.

- 편집할 수 있는 열, `addable` 표에서 새 행이 값을 받는 열, 필터가 걸린 열은 접지 않는다.
- 카드로 그릴 때는 `hideBelow` 를 보지 않는다. 복사(`Ctrl`+`C`)에는 접힌 열도 들어간다.
- 내용에 맞춰 폭이 정해지는 자리(`width: max-content`)에서는 열이 접히면 표도 좁아진다 — 표가 자리의 폭을 채우는 곳에 쓴다.

### 합계 줄 — `aggregate` · `footerData`

```typescript
// data-mode="client" — 거른 행 전체(모든 페이지)의 합
table.columns = [{ key: 'title', label: '제목' }, { key: 'amount', label: '금액', type: 'number', aggregate: 'sum' }];
table.footerData = { title: '합계' };

// 서버 모드(기본) — 표는 한 페이지만 가지므로 서버가 계산한 합을 준다
table.footerData = { title: '합계', amount: 12_300_000 };
```

불러오는 중 · 오류 · 행이 없을 때는 그리지 않는다. 접힌 열의 합계는 합계 줄 아래 한 줄로, 카드에서는 카드 아래 한 줄로 선다.

### 행 번호 — `show-row-numbers`

보이는 순서대로 번호를 매기는 열입니다. 정렬하면 1부터 다시 매기고, 쪽을 넘기면 앞쪽에 이어집니다(두 데이터 모드 모두).
번호는 데이터가 아니라서 복사와 카드에는 들어가지 않습니다.

### 열 폭 조절 — `resizable-columns`

```typescript
table.resizableColumns = true;                 // 열마다 정하려면 ColumnDef.resizable
table.columnWidths = 저장해_둔_폭 ?? {};
table.addEventListener('column-resize', (e) => 저장(e.detail.columnWidths));
```

- 머리 칸의 끝 가장자리를 끌면 **그 열만** 바뀝니다. 다른 열은 그대로이고, 자리를 넘으면 표가 옆으로 스크롤합니다.
- 가장자리를 두 번 누르면 처음 폭으로 돌아갑니다. 끄는 중의 `Escape` 는 끌기를 그만둡니다.
- 키보드: 그 열의 칸에서 `Alt`+`←`/`→`(20px, `Shift` 를 함께 누르면 100px), 머리 칸에서 `Delete` 는 처음 폭으로.
- 한계는 `minWidth`(없으면 40px)와 `maxWidth` 입니다. `columnWidths` 에는 사용자가 바꾼 열만 들어 있고, 어디에 저장할지는 앱이 정합니다.

## ColumnDef

```typescript
interface ColumnDef {
  key:      string;                       // 데이터 객체의 키
  label:    string;                       // 헤더 표시 텍스트
  width?:   number | string;              // 열 너비 — 숫자는 px(flex-table 과 같다), 문자열은 CSS 길이
  minWidth?: number | string;             // 바닥 — width 없이 주면 «유연 열»: 남는 폭을 받고 바닥 아래로 눌리지 않는다
  maxWidth?: number | string;             // 사용자가 넓힐 수 있는 끝 — 폭 조절에만 쓴다
  resizable?: boolean;                    // 이 열의 폭을 사용자가 바꿀 수 있는가 — 기본값: 표의 resizableColumns
  align?:   'start' | 'center' | 'end';   // 셀 정렬 — 기본값: number 열은 end, 그 밖은 start
  headerAlign?: 'start' | 'center' | 'end'; // 머리글 정렬 — 기본값: 셀 정렬
  description?: string;               // 열 값의 뜻 — 라벨 옆 정보 아이콘이 툴팁으로 연다(호버 · 아이콘 탭 · 키보드가 머리 칸에 닿을 때)
  type?:    'text' | 'number' | 'date' | 'select' | 'badge';

  sortable?:   boolean;                   // 헤더 클릭 시 sort-change 발생
  editable?:   boolean | ((row, col) => boolean); // 이 열만 편집 허용 (표의 editable 이 켜져 있을 때). 함수면 행마다 — 행 상태로 잠기는 칸
  filterable?: boolean;                   // 이 열만 필터 칸을 받는다 (표의 filterable과 함께 필요)
  filterType?: 'text' | 'select';
  card?:       'title' | 'hidden' | 'always'; // 카드로 그릴 때(좁은 화면) — title 이 카드 제목(없으면 첫 열), hidden 은 뺀다, 값이 빈 줄(빈 배열 포함)은 빠진다 — render 가 있으면 render 가 아무것도 돌려주지 않을 때 빠진다, always 면 남는다
  cardLabel?:  string;                    // 카드에서 쓸 짧은 라벨(없으면 label)
  hideBelow?:  number;                    // 표의 폭이 이 px 보다 좁으면 접는다 — 값은 펼친 행에 남는다
  aggregate?:  'sum' | 'avg' | 'count' | 'min' | 'max' | ((values, rows) => unknown); // 합계 줄 — data-mode="client"
  required?:   boolean;

  options?:     { value: string; label: string }[];   // type: 'select'
  badgeColors?: Record<string, string>;               // type: 'badge' — 값 → 색

  render?:    (value: unknown, row: Record<string, unknown>) => string | HTMLElement;
  validator?: (value: unknown, row: Record<string, unknown>) => string | null;

  clipboardParse?:  (text: string) => unknown;        // 붙여넣기 시 문자열 → 값
  clipboardFormat?: (value: unknown) => string;       // 복사 시 값 → 문자열
}
```

`validator`는 **오류 문구를 반환**하고, 통과하면 `null`을 반환합니다.

## 액션 셀 · `deletable` · `rowActions`

각 행 우측 끝의 액션 셀은 **동작을 선언했을 때만** 있습니다(`0.25.0~`). 아무것도 선언하지
않은 표에는 머리글·행 모두 그 칸이 없습니다.

- **`deletable`** — 삭제를 다루는 표. 행 끝에 휴지통 버튼(접근 이름 「행 삭제」)을 그리고,
  클릭하면 `row-delete`를 냅니다. 선택 행의 `Delete` 키도 이때만 동작합니다.
- **`rowActions`** — 삭제 외의 액션(수정 등). `deletable`과 함께 주면 목록 뒤에 삭제 버튼이 붙습니다.

⚠`0.24.x`까지는 `rowActions`가 없으면 "⋯"가 **무조건** 그려졌습니다 — 삭제를 다루지 않는 표에도
동작하지 않는 「행 삭제」 버튼이 행마다 탭 순서에 있었습니다. `row-delete`를 쓰고 있었다면
`deletable`을 더하세요.

```typescript
interface RowAction {
  event: string;   // 클릭 시 dispatch할 커스텀 이벤트 이름
  label: string;   // 버튼 라벨(접근 가능한 이름으로도 쓰입니다)
  icon?: string;   // 버튼에 표시할 아이콘/기호. 생략하면 label의 첫 글자
  show?: (row) => boolean;                      // 거짓이면 그 행에 그리지 않는다
  primary?: boolean;                            // 글자 단추로 앞세운다 — 나머지는 «⋯» 메뉴로
  danger?: boolean;                             // 되돌리기 어려운 동작 — 위험 색, 메뉴에서는 구분선 뒤 끝 무리
  disabled?: (row) => boolean;                  // 이 행에서 이 동작을 막는다
  disabledReason?: (row) => string | undefined; // 막은 이유 — disabled 가 참인 행에서만 읽는다
}
```

```typescript
table.rowActions = [
  { event: 'row-edit', label: 'Edit', icon: '✎' },
  { event: 'row-archive', label: 'Archive', icon: '🗄' },
];
table.addEventListener('row-edit', (e) => editRow(e.detail.row));
table.addEventListener('row-archive', (e) => archiveRow(e.detail.row));
```

막힌 단추는 `aria-disabled` 라 격자의 화살표 이동이 닿고, 눌러도 이벤트를 내지 않습니다. `disabledReason` 을 주면 호버 ·
초점에 이름과 이유가 도움말로 보이고 접근성 설명이 됩니다:

```typescript
table.rowActions = [
  { event: 'row-edit', label: 'Edit', icon: '✎',
    disabled: (row) => row.posted, disabledReason: () => 'Posted documents cannot be edited' },
];
```

각 액션은 `{ detail: { row } }`(bubbles·composed)로 자기 `event` 이름의 커스텀 이벤트만
냅니다 — `row-delete`로 새지 않습니다. 삭제도 필요하면 `deletable`을 함께 켜세요.

### 앞세움과 접음 — `primary` · `show`

어느 동작이든 `primary` 를 선언하면 앞세운 동작은 **글자 단추**(`label`)로 서고, 나머지 동작과 `deletable` 의 삭제는
«⋯» 메뉴로 접힙니다. 선언이 없으면 위와 같이 아이콘 단추를 나란히 그립니다. 행의 상태에 따라 앞세울 동작이 바뀌면 `show` 로
갈라진 `primary` 동작을 여럿 둡니다. 그 행에 접을 것이 없으면 «⋯» 도 그리지 않습니다.

```typescript
table.rowActions = [
  { event: 'row-quote', label: 'Quote', primary: true, show: (row) => row.stage === 'new' },
  { event: 'row-win', label: 'Win', primary: true, show: (row) => row.stage === 'quoted' },
  { event: 'row-edit', label: 'Edit', show: (row) => row.stage !== 'won' },
  { event: 'row-lose', label: 'Lose', disabled: (row) => row.stage === 'new', disabledReason: () => 'No quote yet' },
];
table.deletable = true; // 삭제는 메뉴의 마지막 항목
```

`show` 는 «이 행에 뜻이 없는 동작», `disabled` 는 «지금은 못 하는 동작» 입니다 — 앞은 감추고 뒤는 이유와 함께 남깁니다.
메뉴에서 고른 동작도 같은 `event` 이름의 이벤트를 냅니다(메뉴의 `pick` 은 표 밖으로 나가지 않습니다). 격자에서 ↑ · ↓ 는
«⋯» 단추에서도 행 이동이고, 메뉴는 `Enter` · `Space` · 누름으로 엽니다.

`danger` 를 선언한 동작은 위험 색이고, 메뉴에서는 선언한 순서와 상관없이 구분선 뒤 끝 무리(`deletable` 의 삭제와 같은 무리)에
섭니다. 앞세운 동작이 하나도 없는 표에서 모두 접으려면 `row-actions-menu` 를 켭니다.

### 행과 작업을 밖에서 가리키기

시험 · 자동화 · 화면 안내가 «이 레코드의 줄» 을 찾도록 표의 행(`tr`)과 카드(`li`)는 `data-row-key`(`rowKey` 의 값)를, 작업
단추와 메뉴 항목은 `data-action`(그 동작의 `event`, 내장 삭제는 `row-delete`)을 갖습니다. «⋯» 단추는 `part="row-more"` 입니다.
키가 없는 행에는 `data-row-key` 가 없습니다. 머리 · 본문 · 합계 칸은 `data-col-key`(열의 `key` — `data-col` 은 열을 접으면 바뀌는
위치)를 갖습니다. 키가 아닌 업무 값(상태 · 코드 · 제목)으로 줄을 찾아야 하면 `rowAttributes` 로 `data-*` 속성을 붙입니다.
작업 열 머리 칸은 보이는 글자 없이 접근 가능한 이름(«작업»)을 갖고, `actions-label` 을 주면 그 글자가 보입니다.

```typescript
const row = table.shadowRoot.querySelector('[data-row-key="SO-1042"]');
row.querySelector('[data-action="row-edit"]');
```

### 작업 열 붙박이

표가 가로로 넘치는 동안 작업 열은 **끝에 붙습니다** — 스크롤해도 작업 단추가 화면 밖으로 밀리지 않습니다. 들어가는 표의
모습은 그대로입니다. 붙은 칸의 면은 `--u-bg-color` 와 행 상태의 색입니다. 글자 단추를 앞세우는 표의 작업 열 폭은
`--dc-actions-width`(기본 `160px`)로 넓힙니다.

## 이벤트

전부 `bubbles: true, composed: true` 입니다.

| 이벤트 | `detail` |
|------|------|
| `selection-change` | `{ selectedRows, selectedIds }` — 앞은 **현재 페이지의 행**, 뒤는 **누적 식별자** |
| `select-all` | `{ checked, pageRowIds }` — 전체선택 체크박스 조작. `selection-change`와 함께 발생 |
| `row-create` | `{ row }` |
| `row-update` | `{ row, field, value, oldValue }` |
| `row-delete` | `{ row }` — `deletable`일 때 액션 셀 휴지통 클릭 또는 `Delete` 키 |
| `row-expand` | `{ row, expanded }` |
| `row-activate` | `{ row, id, via }` — 행을 클릭했거나, 편집할 수 없는 셀에 포커스를 둔 채 `Enter` 를 눌렀다(`via` 는 `'click'` · `'keyboard'`). 셀이 그린 컨트롤(링크 · 버튼)을 누른 것은 그 컨트롤의 클릭이라 활성이 아니다. `selectable` 과 무관하다 — 선택은 «무엇에 작업할지», 활성은 «무엇을 볼지» |
| `sort-change` | `{ criteria: SortCriteria[] }` — 해제하면 `[]` |
| `filter-change` | `{ keys, filters, filteredCount? }` — `filters` 는 열 키 → 모델(`{ type: 'text', mode: 'contains', value }` · `{ type: 'equals', value }` — flex-table 의 필터 모델), `keys` 는 그 열들. `filteredCount` 는 `data-mode="client"` 에서만. 표의 `filters` 로 읽고 줄 수 있다(주면 필터 줄이 채워지고 이벤트는 없다) |
| `page-change` | `{ page, pageSize }` — `page` 는 0 기준 |
| `column-resize` | `{ key, width, columnWidths }` — 열 폭을 바꿨다(끌기는 끝날 때 한 번, 키는 누를 때마다). `width` 는 px, 처음 폭으로 돌아갔으면 `null`. `columnWidths` 는 저장할 전체 |
| `clipboard-paste` | `{ rows }` — `Ctrl`/`Cmd` + `V` 로 붙인 TSV 를 행으로 읽은 것(편집기 밖). 네이티브 `paste` 와 이름을 갈랐다 — 셀 편집기 안의 붙여넣기도 `paste` 로 버블되어 나온다 |
| `clipboard-error` | `{ action: 'copy' \| 'paste', error }` — 브라우저의 클립보드 이벤트도 Clipboard API 도 텍스트를 받지/주지 못했다 |

React에서는 `URichTableReact`가 이들을 `onSelectionChange` 형태로 노출합니다 — 목록이 표와
어긋나면 **컴파일 에러**가 납니다(`src/react.ts`의 완전성 단언).

## 키보드 · 클립보드

표는 Tab 정지점이 하나인 데이터 그리드입니다(WAI-ARIA APG Grid) — 포커스된 셀(아직 없으면 본문 첫 셀, 본문이 비면 머리 줄 첫 칸).
셀 사이는 화살표로 옮기고, **셀에서 누른 `Tab` 은 표를 떠납니다**(편집 중에만 `Tab` 이 셀을 걷습니다 — 아래 표). 칸마다
`Tab` 이 다음 칸으로 가는 스프레드시트 모델은 형제 `u-simple-sheet` 의 것입니다. 셀을
누르거나 화살표로 옮기면 그 셀이 키보드 포커스를 갖고, 아래 키는 셀에서 누른 키에만 적용됩니다. 행 체크박스 ·
행 버튼의 키는 그 컨트롤의 것입니다. Enter·Escape 로 편집을 끝내면 포커스가 셀로 돌아옵니다.

**머리 줄과 필터 줄도 그리드의 행입니다**(WAI-ARIA APG Grid) — 첫 행에서 `↑` 하면 필터 줄, 한 번 더 하면 머리
줄로 갑니다. 그 안의 위젯(전체 선택 · 정렬 버튼 · 필터 입력)은 Tab 정지점이 아닙니다.

| 칸 | 키 |
|---|---|
| 머리 칸 | `Enter` · `Space` — 정렬(정렬 가능한 열) · 전체 선택(선택 열) |
| 머리 칸 (폭을 바꿀 수 있는 열) | `Delete` — 처음 폭으로 |
| 필터 칸 | 글자를 치면 그대로 필터 입력에 들어갑니다 · `Enter`/`F2` 로 입력에 들어가기 |
| 필터 입력 안 | `←` `→` 캐럿 · `↑` `↓` 위아래 행으로 · `Escape` 칸으로 나오기 (목록형 필터는 `↑` `↓` 가 값을 바꾸므로 `Escape` 로 나옵니다) |

| 키 | 동작 |
|---|---|
| `↑` `↓` `←` `→` | 셀 포커스 이동 |
| `Alt` + `←` `→` | 그 열의 폭 20px 조절(`Shift` 를 함께 누르면 100px) — 폭을 바꿀 수 있는 열 |
| `Enter` | 편집할 수 있는 셀: 편집 시작 / 확정 후 아래 셀로 · 편집할 수 없는 셀: `row-activate` |
| `Tab` / `Shift+Tab` | 셀에서: 표를 떠남 · 편집 중: 확정하고 다음/이전 편집 칸을 편집(행을 넘어 이어짐) — 마지막 편집 칸의 `Tab`(첫 칸의 `Shift+Tab`)은 확정하고 표를 떠남 |
| `Escape` | 편집 취소 |
| `Space` | 포커스된 행 선택 토글 (`selectable`) |
| `Delete` | **현재 페이지의** 선택된 행마다 `row-delete` 발생 (`deletable`) |
| `Ctrl`/`Cmd` + `C` | 선택 영역을 TSV로 복사 |
| `Ctrl`/`Cmd` + `V` | TSV 붙여넣기 → `clipboard-paste` 발생 |
| `Ctrl`/`Cmd` + `A` | **현재 페이지** 전체 선택 (전체선택 체크박스와 같은 범위) |

복사·붙여넣기는 TSV(탭 구분)라 스프레드시트와 그대로 오갑니다. 값 변환이 필요하면
`clipboardParse` / `clipboardFormat`을 쓰세요.

복사·붙여넣기 키는 브라우저의 copy/paste 이벤트로 처리합니다(권한·보안 컨텍스트 불필요). 이벤트가 오지
않는 브라우저(Safari 는 텍스트 선택이 없으면 copy 를 내지 않는다)에서는 Clipboard API 로 대신합니다.
셀 편집기 안에서는 편집기의 복사·붙여넣기가 그대로 동작합니다.

## 테마

색은 `@iyulab/components`의 디자인 토큰을 통해 읽습니다. 브랜드 색 한 줄로 버튼과
강조색이 함께 따라옵니다:

```ts
import { Theme } from '@iyulab/components';
Theme.accent('#7B1FA2');
```

CSS 로만 쓸 때는 두 단을 함께 정합니다 — `--u-primary-color`(면)와 `--u-primary-color-strong`(바탕 위의 글자·링크·포커스).

제약 사항은 [README의 Theming 절](../README.md#theming)을 참고하세요.
