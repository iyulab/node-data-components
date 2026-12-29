# @iyulab/data-components

데이터 표시 및 입력을 위한 웹 컴포넌트 라이브러리.

**[Live Demo](https://iyulab.github.io/node-data-components/)**

- **USimpleSheet** — 엑셀 호환 스프레드시트 입력 컴포넌트 (Lit, compute 자동 계산 지원)
- **UDataView** — Grid / List / Table 뷰 전환 컴포넌트 (Lit)
- **URichTable** — 정렬/필터/편집/페이지네이션 지원 테이블 (Lit)

> **UDataGrid (DevExtreme)는 v0.4.0에서 제거되었습니다.**
> → [마이그레이션 가이드](./docs/migrating-from-datagrid.md)

**`URichTable`과 `@iyulab/flex-table` 중 무엇을 쓸지**는 OData 연동 여부가 아니라 데이터
규모와 상호작용 축으로 가릅니다 — 둘 다 OData 등 외부 데이터 소스를 소비할 수 있습니다.

- **`URichTable`** — 중소 규모 데이터, 행 단위 CRUD, selection/필터 UX 중심의 목록·상세 화면
- **`@iyulab/flex-table`** — 대량 데이터, 셀 단위 편집, 엑셀급 상호작용이 필요한 화면

## Installation

```bash
npm install @iyulab/data-components
```

## 🤖 Skills Usage

이 패키지는 AI 코딩 에이전트가 라이브러리를 이해하고 사용하도록 돕는
[Agent Skill](https://agentskills.io/)을 포함합니다.

**GitHub 경유 (권장):**

```bash
npx skills add iyulab/node-data-components
```

**로컬 `node_modules` 경유:**

```bash
npx skills add ./node_modules/@iyulab/data-components/skills/iyulab-data-components
```

## Quick Start

```html
<u-simple-sheet style="height: 300px;"></u-simple-sheet>

<script type="module">
  import '@iyulab/data-components';

  const sheet = document.querySelector('u-simple-sheet'); // the tag gives the element its type
  sheet.columns = [
    { key: 'name',  label: 'Name',  width: 150 },
    { key: 'email', label: 'Email', width: 220 },
  ];
  sheet.data = [
    ['Hong Gildong', 'hong@example.com'],
    ['Kim Cheolsu', 'kim@example.com'],
  ];
  sheet.addEventListener('change', () => console.log(sheet.getDataAsObjects()));
</script>
```

아래는 Lit 템플릿 안에서 쓰는 형태입니다(`.prop=${…}` 바인딩).

### USimpleSheet

```html
<u-simple-sheet
  style="height: 300px;"
  .rows=${20}
  .cols=${8}
  @change=${(e) => console.log(e.detail.data)}
></u-simple-sheet>
```

컬럼 정의 + 초기 데이터:

```html
<u-simple-sheet
  style="height: 400px;"
  .columns=${[
    { key: 'name',  label: '이름',   width: 150 },
    { key: 'email', label: '이메일', width: 220 },
  ]}
  .data=${[
    ['홍길동', 'hong@example.com'],
    ['김철수', 'kim@example.com'],
  ]}
  @change=${(e) => console.log(e.target.getDataAsObjects())}
></u-simple-sheet>
```

자동 계산 열 (compute):

```html
<u-simple-sheet
  .columns=${[
    { key: 'item',  label: '품목', width: 150 },
    { key: 'qty',   label: '수량', width: 80 },
    { key: 'price', label: '단가', width: 100 },
    { key: 'total', label: '합계', width: 100,
      compute: (r, data) => {
        const qty = Number(data[r][1]) || 0;
        const price = Number(data[r][2]) || 0;
        return String(qty * price);
      }
    },
  ]}
></u-simple-sheet>
```

### UDataView

```html
<u-data-view
  .data=${myData}
  mode="grid"
></u-data-view>
```

`data` · `totalCount` · `loading` · `error` · `emptyMessage` 은 두 표와 같은 이름이라, 데이터 소스의 상태를 그대로 넘기면 같은 목록을
카드로 그립니다:

```html
<u-data-view .data=${s.data} .totalCount=${s.totalCount} .loading=${s.loading} .error=${s.error}></u-data-view>
```

**크기 (`0.23.0~`)**: 기본은 **내용 크기**입니다 — 높이를 주지 않으면 항목 수에 따라 늘어나고 페이지가 스크롤됩니다.
호스트에 높이를 주면 **콘텐츠 영역만** 스크롤하고 툴바는 자리를 지킵니다 — `grid`·`list`·`table` **세 모드 모두 동일**합니다.

```css
u-data-view { height: calc(100vh - 280px); }
```

⚠콘텐츠 영역이 스크롤 컨테이너이므로 카드의 호버 들림·그림자는 그 컨테이너 가장자리에서 잘립니다 — 높이를 준 경우 내용을 닿을 수 있게 유지하는 대가입니다.

⚠**인쇄에는 스크롤이 없습니다** — 호스트에 준 높이는 인쇄에서도 적용돼 콘텐츠 영역이 그 높이만큼만 찍힙니다(실측: 300px 표가 행 영역 2067px 중 283px). 인쇄할 수 있는 화면이면 높이를 `@media screen { … }` 안에서 주십시오 — 인쇄에서는 내용 높이로 나옵니다. `u-rich-table` 도 같습니다.
`u-rich-table` 도 같은 계약이라 레이아웃이 그대로 옮겨집니다.

## React

`@lit/react` 기반 일급 래퍼를 `/react` 서브패스로 제공합니다. rich property(`data`, `columns` 등)를
JSX props로 직접 전달할 수 있고, 커스텀 이벤트는 `onXxx` props로 받습니다 — ref + `useEffect`
브리지가 필요 없습니다.

```bash
npm install @iyulab/data-components @lit/react react
```

```tsx
import { USimpleSheetReact, type SheetColumn } from '@iyulab/data-components/react';

const columns: SheetColumn[] = [
  { key: 'name',  label: '이름',   width: 150 },
  { key: 'email', label: '이메일', width: 220 },
];

export function MySheet() {
  return (
    <USimpleSheetReact
      style={{ height: 400 }}
      columns={columns}
      data={[['홍길동', 'hong@example.com']]}
      rows={25}
      onChange={(e) => console.log(e.detail.data)}
    />
  );
}
```

`URichTableReact`는 `RichTableEventMap`의 모든 이벤트(`onRowUpdate`, `onSortChange`,
`onSelectionChange` 등)를 타입드 props로 노출합니다. `UDataViewReact`도 동일하게 제공됩니다.

### React 셀 렌더러 (`URichTableReact` 전용, `0.20.0~`)

vanilla `URichTable`의 `ColumnDef.render`는 `string | HTMLElement`만 반환할 수 있지만,
`URichTableReact`는 `ReactNode`도 받습니다 — React 컴포넌트를 그대로 셀 콘텐츠로 넘기면
내부적으로 React root에 마운트해 줍니다(같은 셀은 재렌더 사이에 root를 재사용하므로 로컬
상태가 유지됩니다).

```tsx
import { URichTableReact, type ColumnDefReact } from '@iyulab/data-components/react';

const columns: ColumnDefReact[] = [
  { key: 'name', label: 'Name' },
  {
    key: 'actions',
    label: '',
    render: (_v, row) => (
      <button onClick={() => editRow(row)}>Edit</button>
    ),
  },
];

<URichTableReact columns={columns} data={rows} />
```

vanilla `URichTable`(`import { URichTable } from '@iyulab/data-components'`)은 이 계약에
영향받지 않습니다 — `render`는 여전히 `string | HTMLElement`만 반환해야 합니다.

`UDataViewReact`의 `renderCard`도 `ReactNode`를 받습니다 — 표의 셀이 JSX인 화면이 카드 보기도 JSX로 씁니다.
셀·카드의 React root는 **그 셀(카드)이 그려지는 동안** 살고, 행이 데이터에서 빠지면(다른 페이지 · 접힌 상세) 놓입니다.

데이터 소스가 요소에 행을 묶는 목록(`u-list-page` · `bindSource`)에서는 `data`를 넘기지 않습니다 — 두 래퍼는
넘기지 않은 prop을 요소에 전하지 않으므로, 화면이 다시 그려져도 묶인 행이 지워지지 않습니다.

```tsx
<UDataViewReact slot="view" view-name="cards" hideToolbar renderCard={(order) => <OrderCard order={order} />} />
```

펼친 행의 상세(`detailRenderer`)도 같습니다 — `URichTableReact` 에서는 `ReactNode` 를 돌려줄 수
있고, 행마다 React root 에 마운트됩니다. **그 root 는 행이 펼쳐져 있는 동안만 삽니다**: 접거나
행이 `data` 에서 사라지면 언마운트되므로(effect 정리가 돈다), 상세의 로컬 상태는 다시 펼칠 때
처음부터 시작합니다. 넘긴 `onRowExpand` 는 그대로 불립니다.

```tsx
<URichTableReact
  expandable
  columns={columns}
  data={rows}
  detailRenderer={(row) => <DiffTable rowId={row._id as string} />}
/>
```

타입스크립트만 필요하다면 래퍼 없이도 엘리먼트 클래스와 `HTMLElementTagNameMap` 증강이
메인 엔트리에서 제공됩니다:

```typescript
import type { USimpleSheet } from '@iyulab/data-components';

const sheet = document.querySelector('u-simple-sheet'); // USimpleSheet | null 로 추론
```

## Accessibility

기준판은 **WCAG 2.2** 입니다. 아래는 이 패키지가 **테스트로 확인하는 것**이고, 그 밖의
성공 기준까지 포함한 전체 준수 선언이 아닙니다.

| 성공 기준 | 확인한 것 | 어디서 재는가 |
|---|---|---|
| SC 2.5.8 타깃 크기(최소) | 등록된 모든 컴포넌트의 포인터 타깃(정렬 헤더·선택 체크박스·셀 등 격자 안의 타깃 포함)이 24×24 CSS px 이상이거나 간격 예외(중심 간 24px)를 충족하고, 그 좌표에서 실제로 눌린다 | `tests/browser/target-size.browser.test.ts`(실제 크로미움) |
| SC 2.1.1 키보드(포인터 커서 검사) | 포인터 커서를 보이면서 상호작용 요소가 아닌 것이 없다 — `u-rich-table` 의 정렬 헤더·펼침·행 메뉴·행 동작은 버튼이고, `u-simple-sheet` 의 후보 목록은 입력이 가리키는 `listbox`/`option` 이다. 시트의 행 번호·열 머리·모서리는 포인터 단축으로 남기고 격자 키로 같은 선택을 한다: **Shift+Space**(행) · **Ctrl+Space**(열) · **Ctrl+A**(전체) | `tests/browser/target-size.browser.test.ts` · `tests/u-simple-sheet-keyboard-select.test.ts` |

명암비는 이 패키지가 쓰는 `@iyulab/components` 토큰을 따릅니다 — 그 패키지의 Accessibility 절을 참고하세요.

**KWCAG 2.2**(한국형 웹 콘텐츠 접근성 지침) 33개 검사항목의 대응은 `@iyulab/components` README 의 [KWCAG 2.2 대응표](https://github.com/iyulab/node-components#kwcag-22-대응표)에 형제 패키지까지 모아 두었습니다.

## Documentation

- [USimpleSheet](./docs/USimpleSheet.md)
- [UDataView](./docs/UDataView.md)
- [URichTable](./docs/URichTable.md)
- [UDataGrid 마이그레이션 가이드](./docs/migrating-from-datagrid.md)

## Theming

`@iyulab/components`의 디자인 토큰을 읽습니다. **토큰 시트가 문서에 있어야 테마가 동작합니다.**

```typescript
import { Theme } from '@iyulab/components/utilities/theme'; // the barrel would register every component

Theme.init({ default: 'system' });
Theme.set('dark'); // 'light' | 'dark' | 'system'
```

`Theme.init()`을 쓰지 않는다면 정적 진입점을 대신 임포트하세요:

```typescript
import '@iyulab/components/styles/tokens.css';
```

### 토큰 시트가 없으면

컴포넌트는 렌더되지만 **라이트 기준 고정값**으로 그려지며, 다크 테마와 테마 변수
오버라이드가 적용되지 않습니다. 이는 의도된 폴백 규약입니다.

### 브랜드 색 바꾸기

색은 역할 토큰을 통해 읽으므로, 주색 한 줄로 버튼·선택 강조·포커스가 함께 따라옵니다:

```ts
import { Theme } from '@iyulab/components';
Theme.accent('#7B1FA2');
```

CSS 로만 쓸 때는 두 단을 함께 정합니다 — `--u-primary-color`(면)와 `--u-primary-color-strong`(바탕 위의 글자·링크·포커스).

### 보조 전경 조절 (0.10.0~)

표의 **보조 전경**(빈 상태 안내문·열 머리·읽기 전용 셀 등)은 역할 토큰
`--u-txt-color-weak` 에서 파생된 단으로 그려집니다. 그 단을 **표 안에서만** 조절할 수
있습니다 — 문서 전체의 보조 텍스트를 건드리지 않고 표만 맞출 때 씁니다.

| 토큰 | 무엇을 칠하나 | `u-data-view` | `u-simple-sheet` | `u-rich-table` |
|---|---|:---:|:---:|:---:|
| `--dc-empty-color` | 빈 상태 안내문 | ● | ● | ● |
| `--dc-header-color` | 열 머리 · 행 머리 | ● | ● | |
| `--dc-muted-color` | 보조 텍스트 · 라벨 | ● | | ● |
| `--dc-icon-color` | 정렬 표시 · 확장 · 행 메뉴 | | | ● |
| `--dc-readonly-color` | 읽기 전용 셀 | | ● | |

⚠**빈 칸은 그 컴포넌트가 그 단을 «읽지 않는다»는 뜻**입니다. 값을 줘도 아무 일이
일어나지 않습니다 — 읽지 않는 토큰을 선언해 두지 않는 것이 이 패키지의 방침입니다.

커스텀 프로퍼티는 상속되므로 **범위는 선택자로 정합니다**:

```css
/* 세 표를 한꺼번에 */
:root { --dc-empty-color: #9AA0A6; }

/* 한 컴포넌트만 */
u-rich-table { --dc-icon-color: #B0B0B0; }
```

★**한 토큰으로 접지 않은 이유**: 전 컬럼이 읽기 전용인 시트에서는 데이터가 통째로
흐려 보이는데, 단이 하나면 *"읽기 전용 셀만 진하게"* 가 원리적으로 불가능합니다.

⚠**`0.10.0` 은 조절점만 엽니다 — 기본 렌더는 변하지 않습니다.** 다섯 단이 전부
`--u-txt-color-weak` 에서 파생되며, 다크 대응도 그 역할 토큰이 이미 갖고 있습니다.

### 시트 밀도·타이포 조절 (`u-simple-sheet` · 0.11.0~)

한 화면에 표가 여럿일 때 **행 높이를 서로 맞추기 위한** 조절점입니다. 색 축(위)과 같은
이유로 열렸습니다 — 어느 높이가 옳은지는 소비자가 정할 일인데, 종전에는 치수가 전부
리터럴이라 정할 방법이 없었습니다.

| 토큰 | 기본값 | 무엇을 정하나 |
|---|---|---|
| `--dc-row-height` | `24px` | 셀 `height` 와 `line-height` **둘 다** |
| `--dc-cell-padding-block` | `0px` | 셀·편집 입력의 세로 여백 (행 높이에 **가산**) |
| `--dc-cell-padding-inline` | `6px` | 〃 가로 여백 |
| `--dc-font-size` | `13px`(`var(--u-density, 13px)`) | 본문 셀 · 편집 입력 · 드롭다운 항목 |
| `--dc-header-font-size` | `12px` | 열 머리 — `--u-density` 와 무관(본문과 독립) |
| `--dc-header-font-weight` | `600` | 〃 |
| `--dc-sheet-height` | `400px` | `:host` 전체 높이 (0.17.0~) |

⚠**`--dc-sheet-height` 는 "자연 높이로 준다"가 아니라 "상한을 정한다"입니다.** `rows` 는
표시 개수가 아니라 데이터 격자의 **최소 용량**이라, 이 값을 낮춰도 `rows` 만큼의 빈 행이
줄지는 않습니다 — 그 안에서 내장 `overflow-y: auto` 로 스크롤해 접근하십시오. 콘텐츠
분량에 맞춰 자동으로 줄어드는 옵트인은 별도 스코프입니다. **인쇄에서는 이 높이를 쓰지 않습니다** —
값이 있는 마지막 행까지 모두 찍고, 쪽보다 넓은 표는 쪽 너비로 줄입니다.

⚠**`--dc-font-size` 만 예외입니다 — `@iyulab/components`/`@iyulab/flex-table` 의 밀도
스위치(`--u-density`)를 폴백 원본으로 갖습니다**(0.15.0~). 조상에 `--u-density` 를 걸면
본문 글자가 컨트롤·표와 함께 움직입니다. 이 요소에 `--dc-font-size` 를 직접 선언하면
그 값이 여전히 이깁니다 — 다른 다섯 토큰과 같은 규칙입니다. 머리행은 이 스위치의
영향을 받지 않습니다.

```css
/* ⚠요소 선택자로 겨눕니다 — :root 는 닿지 않습니다(아래 참조) */
u-simple-sheet {
  --dc-row-height: 30.5px;   /* 읽히는 행 높이 32px */
}
```

⚠**`:root` 로는 닿지 않습니다.** 커스텀 프로퍼티 상속값은 섀도 루트의 `:host` 선언에
집니다. 색 축과 달리 이 여섯은(`--dc-font-size` 도 포함 — 역할 토큰이 아니라 `--u-density`
스위치를 참조할 뿐, 역할 층에서 파생하는 것은 아닙니다) `:host` 에 기본값을 갖고 있으므로
**요소 선택자**(`u-simple-sheet { … }`)로 선언하십시오.

⚠**선언값과 «읽히는» 행 높이는 1.5px 다릅니다.** `border-collapse` 로 접힌 테두리가
사용값에 더해집니다 — 기본 `24px` 선언이 `25.5px` 로 읽힙니다. 32px 로 맞추려면
`30.5px` 를 선언하십시오. (같은 이유로 **빈 행은 데이터 행보다 1.5px 낮습니다** —
`0.11.0` 이전부터 그랬고, 교정하면 기본 렌더가 바뀌므로 이 릴리스에서는 두었습니다.)

⚠**조절점만 엽니다** — 선언하지 않으면 종전과 같은 값으로 그려집니다.
`--dc-row-height`·`--dc-cell-padding-block`·`--dc-cell-padding-inline`·
`--dc-header-font-size`·`--dc-header-font-weight`·`--dc-sheet-height` 여섯은
`u-simple-sheet` 전용입니다(`u-data-view`·`u-rich-table` 은 읽지 않습니다).
`--dc-font-size` 만 예외입니다 — 바로 아래 `u-rich-table` 절 참조.

### 그리드 밀도 조절 (`u-rich-table` · 0.16.0~)

시트 밀도 축(위)과 같은 이유로, `u-rich-table` 도 `--dc-font-size` 를 갖습니다 —
`--u-density` 를 폴백 원본으로 삼는 것도 `u-simple-sheet` 와 동일합니다.

| 토큰 | 기본값 | 무엇을 정하나 |
|---|---|---|
| `--dc-font-size` | `13px`(`var(--u-density, 13px)`) | 열 머리 · 본문 셀 · 편집 입력 |

⚠**이 컴포넌트는 시각 위계가 넉 단(13/12/11/10px)이고, 이 하나만 밀도를 따릅니다.**
툴바·페이지네이션·필터 행·배지·정렬 표시자·검증 오류 메시지는 의도적으로 남습니다 —
전부를 한 스위치에 묶으면 그 위계가 무너집니다. 편집 입력은 본문 셀과 **같은 토큰**을
공유합니다 — 따로 두면 편집 진입 순간 글자가 튑니다.

```css
/* 조상에 걸면 헤더·본문·편집 입력이 함께 움직입니다 */
.app-shell { --u-density: 15px; }

/* 이 그리드만 다르게 */
u-rich-table { --dc-font-size: 15px; }
```

⚠**미설정 시 렌더는 종전(`13px`)과 바이트 단위로 동일합니다.**

### 알려진 제약

- **표면 높이를 뜻하는 토큰이 없습니다** — 배경 역할 토큰은 상호작용 상태 이름
  (`-hover`/`-active`/`-disabled`)뿐이라 "바탕보다 한 단 올라온 면"을 표현할 수 없습니다.
  라이트에서는 팔레트 음영이 흰 바탕 위에서 충분히 읽히지만 다크에서는 거의 검정이라,
  툴바·표 헤더 등 몇 자리는 `:host-context()`로 보정합니다. **이 선택자는
  Firefox/Safari에서 동작하지 않습니다** — 해당 브라우저에서 그 면들이 배경에 묻힙니다.
  그 밖의 색은 전 브라우저에서 테마를 따릅니다.
- **경고(노랑) 표면에는 역할 토큰이 없습니다** — 라이트 황색 틴트가 거의 보이지 않아
  두 테마의 세기를 맞출 단 짝이 없습니다(업스트림 미해결). 필터 줄·편집 중 행은
  팔레트를 직접 읽습니다.

> `--u-txt-color-weak`의 WCAG AA 미달(2.68)은 `@iyulab/components` 1.15.0에서
> 해소됐습니다(4.61). 이 패키지가 쓰던 우회도 함께 제거됐습니다.

## License

MIT
