import type { TemplateResult, nothing } from 'lit';
import type { ColumnAggregate } from './utils/aggregate.js';
// src/components/u-rich-table/types.ts

/** Logical horizontal alignment — `start`/`end` follow the writing direction. */
export type ColumnAlign = 'start' | 'center' | 'end';

/** The alignment a column's cells render with: `align`, or `end` for `number` columns, else `start`. */
export function effectiveAlign(col: { align?: ColumnAlign; type?: ColumnDef['type'] }): ColumnAlign {
  if (col.align) return col.align;
  return col.type === 'number' ? 'end' : 'start';
}

export interface ColumnDef {
  key: string;
  label: string;
  /** Column width — a number is pixels (as in `@iyulab/flex-table`), a string is any CSS length (`'8rem'`). */
  width?: number | string;
  /**
   * Floor for the column, same units as `width`. A column with `minWidth` and no `width` is
   * **flexible**: it takes the space the other columns leave and never narrows below the floor —
   * on a narrow screen the table scrolls instead. With `width`, the column is `max(width, minWidth)`.
   * Declared widths are kept only when every column has an absolute `width` or `minWidth`.
   */
  minWidth?: number | string;
  /**
   * How far a user can widen the column (`resizableColumns`), same units as `width`. It limits the resizing only —
   * the width the table starts with is `width` and `minWidth`.
   */
  maxWidth?: number | string;
  /** Whether a user can resize this column. Defaults to the table's `resizableColumns`. */
  resizable?: boolean;
  sortable?: boolean;
  /**
   * Whether the column's cells can be edited — opt-in, and only while the table's `editable` is on.
   * A function decides per row, for cells that lock with the row's state:
   * `editable: (row) => row.status !== 'shipped'`. A cell that is not editable opens no editor
   * (double-click, Enter), is skipped by Tab while editing, and is `aria-readonly`. This answers
   * «may the cell change»; `validator` answers «is this value acceptable».
   */
  editable?: boolean | ((row: Record<string, unknown>, col: ColumnDef) => boolean);
  required?: boolean;
  type?: 'text' | 'number' | 'date' | 'select' | 'badge';
  options?: { value: string; label: string }[];
  badgeColors?: Record<string, string>;
  /**
   * Draws the cell's content: a string, an element, or a Lit template — the same three the expanded row's
   * `detailRenderer` takes. `URichTableReact` also takes a React node. Returning nothing (`nothing`, `null`,
   * `undefined`) leaves the cell empty and, in a card, leaves the line out.
   */
  render?: (value: unknown, row: Record<string, unknown>) => string | HTMLElement | TemplateResult | typeof nothing | null | undefined;
  /** Cell alignment. Logical values, so right-to-left locales mirror. Default: `end` for `number`, else `start`. */
  align?: ColumnAlign;
  /** Header alignment. Default: the cell alignment — a header sits over its values. */
  headerAlign?: ColumnAlign;
  /**
   * What the column's values mean — the basis a header label cannot carry. An info icon beside the label
   * opens it as a tooltip on pointer hover, on a tap of the icon, and when the keyboard reaches the header
   * cell; it is also the header's `aria-description`. Plain text.
   */
  description?: string;
  /** Opt-in, like `sortable`: the column gets a filter cell only when this is `true` (and the table is `filterable`). */
  filterable?: boolean;
  /**
   * The column's place in a card, when the table draws its rows as cards (`layout="cards"`, or a narrow `auto`):
   * `title` heads the card (the first column does when none says so), `hidden` leaves the column out of the card.
   * Other columns are written under the title as label and value — a line is left out when the value is empty
   * (`null`, `undefined`, blank text, an empty array), or, for a column with a `render`, when the render returns nothing
   * (`nothing`, `null`, `undefined`, blank text). `always` keeps the line in either case.
   */
  card?: 'title' | 'hidden' | 'always';
  /** The label of the column's line in a card, when the header text is too long for a narrow card. Defaults to `label`. */
  cardLabel?: string;
  /** The filter cell: `text` (a «contains» search — a `text` model) or `select` (one of `options` — an `equals` model). */
  filterType?: 'text' | 'select';
  /**
   * Folds the column away while the **table** is narrower than this many pixels — its own width, so opening a sidebar
   * counts. The value is not lost: a row with folded columns can be expanded, and the expanded row lists them as label and
   * value (before the `detailRenderer`'s content). A column with `card: 'hidden'` is left out of that list too, as it is
   * out of the card. Cards ignore `hideBelow`. These stay whatever the width: a column whose cells can be edited (and, in
   * an `addable` table, one the new row takes a value for) and one whose filter cell holds a filter.
   */
  hideBelow?: number;
  /**
   * Summarizes the column in the footer row: `'sum'` · `'avg'` · `'count'` · `'min'` · `'max'`, or
   * `(values, rows) => value`. It covers every row that passes the filter row, across pages — so it needs
   * `data-mode="client"`. In the default server mode the table holds one page and does not compute it: give the total the
   * server computed as the table's `footerData`, whose entry for a column also wins over this.
   */
  aggregate?: ColumnAggregate;
  validator?: (value: unknown, row: Record<string, unknown>) => string | null;
  clipboardParse?: (text: string) => unknown;
  clipboardFormat?: (value: unknown) => string;
}

/**
 * 액션 셀(행 끝)에 렌더할 커스텀 액션 하나. `URichTable.rowActions` 로 배열을 주면 이 목록이 행 끝에 그려진다
 * (`deletable` 이면 그 뒤에 삭제). 어느 동작이든 `primary` 를 선언하면 앞세운 동작은 글자 단추로, 나머지와 삭제는
 * «⋯» 메뉴로 접힌다 — 선언이 없으면 단추를 나란히 그린다. 표가 가로로 넘치면 이 열은 끝에 붙는다.
 */
export interface RowAction {
  /** 클릭 시 dispatch할 커스텀 이벤트 이름(예: 'row-edit', 'row-archive') */
  event: string;
  /** 버튼 라벨(접근 가능한 이름으로도 쓰인다 — title/aria-label) */
  label: string;
  /** 버튼에 표시할 아이콘/기호. 생략하면 label의 첫 글자를 쓴다 */
  icon?: string;
  /** 이 행에 이 동작이 있는가. 거짓이면 그리지 않는다 — 뜻이 없는 동작은 감추고, 지금 못 하는 동작은 `disabled` 로 둔다 */
  show?: (row: Record<string, unknown>) => boolean;
  /**
   * 앞세울 동작 — 글자 단추(`label`)로 밖에 둔다. 행의 상태에 따라 앞세울 동작이 바뀌면 같은 자리에 `show` 로 갈라진
   * `primary` 동작 여럿을 둔다
   */
  primary?: boolean;
  /**
   * 되돌리기 어려운 동작(삭제 · 취소 · 반려). 위험 색으로 그리고, «⋯» 메뉴에서는 선언 순서와 상관없이 구분선 뒤 끝 무리에
   * 둔다 — `deletable` 의 삭제와 같은 무리다
   */
  danger?: boolean;
  /** 이 행에서 이 동작을 막는다. 막힌 단추는 `aria-disabled` 라 초점은 받고, 눌러도 이벤트를 내지 않는다 */
  disabled?: (row: Record<string, unknown>) => boolean;
  /** 막은 이유 — `disabled` 가 참인 행에서만 읽는다. 호버 · 초점에 도움말로 보이고 접근성 설명이 된다 */
  disabledReason?: (row: Record<string, unknown>) => string | undefined;
}

/** One group of rows, when the table groups them by a column (`groupBy`). */
export interface RichTableGroup {
  /** The grouping column's key. */
  key: string;
  /** The value the group's rows share. */
  value: unknown;
  /**
   * The group's rows. In `data-mode="client"`, the whole group — every row that passes the filter row, across pages — so
   * a heading can sum them. In the default server mode, the rows of this page in this run.
   */
  rows: Record<string, unknown>[];
  /** `rows.length`. */
  count: number;
}

export interface CellPosition {
  rowIndex: number;
  colIndex: number;
}

/** `RowAction.event` 로 지정한 이벤트가 실제로 dispatch될 때의 detail 형태 */
export interface RowActionEventDetail {
  row: Record<string, unknown>;
}

/**
 * 정렬 기준 하나 — `flex-table`·`createODataSource` 와 같은 모양이다(`{ key, direction }`). `u-rich-table` 은 한 열로
 * 정렬하므로 길이는 0 또는 1 이다.
 */
export interface SortCriteria {
  key: string;
  direction: 'asc' | 'desc';
}

/**
 * One column's filter — the same shape as `@iyulab/flex-table`'s `FilterModel` (the kinds this table's filter row makes),
 * so a data source that takes flex-table's filters (`createODataSource().setFilters`) takes these unchanged.
 * A text cell makes `{ type: 'text', mode: 'contains' }`; a select cell makes `{ type: 'equals' }`.
 */
export type RichTableFilterModel =
  | { type: 'text'; mode: 'contains'; value: string }
  | { type: 'equals'; value: string | number | boolean | null };

/** Column key → its filter. `filter-change.detail.filters` and the table's `filters` are this shape. */
export type RichTableFilters = Record<string, RichTableFilterModel>;

export interface RichTableEventMap {
  /**
   * ⚠두 필드가 서로 다른 것을 센다 — `selectedRows` 는 **현재 페이지의 행 객체**,
   * `selectedIds` 는 페이지를 가로지르는 **누적 식별자**다. 서버 페이징에서 길이가 다른 것이 정상이다.
   */
  'selection-change': CustomEvent<{
    selectedRows: Record<string, unknown>[];
    selectedIds: string[];
  }>;
  /**
   * 사용자가 **전체선택 체크박스**를 조작했다. `selection-change` 와 함께 발생한다.
   *
   * 이 이벤트가 따로 있는 이유는 *"세 행을 골랐다"* 와 *"전체선택을 눌렀다"* 를 가르기 위해서다 —
   * 서버 페이징에서 후자는 앱이 *"조건에 맞는 전체 N건"* 을 제안할 자리다.
   * `pageRowIds` 는 이번 조작이 더하거나 뺀 **현재 페이지의** 식별자다.
   */
  'select-all': CustomEvent<{ checked: boolean; pageRowIds: string[] }>;
  'row-create': CustomEvent<{ row: Record<string, unknown> }>;
  'row-update': CustomEvent<{
    row: Record<string, unknown>;
    field: string;
    value: unknown;
    oldValue: unknown;
  }>;
  'row-delete': CustomEvent<{ row: Record<string, unknown> }>;
  'row-expand': CustomEvent<{ row: Record<string, unknown>; expanded: boolean }>;
  /**
   * 사용자가 행을 "열었다" — 셀 클릭 또는 포커스된 행에서의 `Enter`. `selectable` 과 무관하다:
   * 선택은 "무엇을 처리할까", 활성화는 "무엇을 볼까"이다. `editable` 열에서 `Enter` 는 이미
   * 셀 편집 진입 신호이므로 그 경우는 내지 않는다(`via: 'keyboard'` 는 비-editable 열에서만 발생).
   */
  'row-activate': CustomEvent<{ row: Record<string, unknown>; id: string; via: 'click' | 'keyboard' }>;
  'sort-change': CustomEvent<{ criteria: SortCriteria[] }>;
  /**
   * The filter row changed. `filters` is every active filter, `keys` their columns — the same detail as `flex-table`'s.
   * `filteredCount` is present in `data-mode="client"`: how many rows pass the filters, across all pages.
   */
  'filter-change': CustomEvent<{ keys: string[]; filters: RichTableFilters; filteredCount?: number }>;
  /**
   * A user finished changing a column's width: a drag once, when it ends; a key press each time. `width` is in pixels, or
   * `null` when the column went back to the width it started with. `columnWidths` is every width the user has set — save
   * it, and give it back as the table's `columnWidths`.
   */
  'column-resize': CustomEvent<{ key: string; width: number | null; columnWidths: Record<string, number> }>;
  'page-change': CustomEvent<{ page: number; pageSize: number }>;
  /**
   * TSV pasted onto the table (Ctrl/Cmd + V, not in an editor), parsed into rows for the app to insert.
   * Named apart from the native `paste`, which also bubbles out of the cell editors.
   */
  'clipboard-paste': CustomEvent<{ rows: Record<string, unknown>[] }>;
  /** Copy could not put the text on the clipboard, or paste could not read it. */
  'clipboard-error': CustomEvent<{ action: 'copy' | 'paste'; error: unknown }>;
}
