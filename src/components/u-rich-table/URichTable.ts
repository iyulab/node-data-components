import { Locale } from '@iyulab/components/utilities/locale';
import { messages } from '../../utilities/messages.js';
import { rowKeyOf, type RowKey } from '../../utilities/row-key.js';
// src/components/u-rich-table/URichTable.component.ts
import { html, svg, LitElement, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { property, state, customElement } from 'lit/decorators.js';
import { isTemplateResult } from 'lit/directive-helpers.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { richTableStyles } from './styles.js';
import type { ColumnDef, CellPosition, SortCriteria, RichTableFilters, RichTableFilterModel, RichTableGroup, RowAction, RichTableEventMap, RowActionEventDetail } from './types.js';
import { effectiveAlign } from './types.js';

import { columnLayout, cssLength, headerWidth, isAbsolute, MIN_RESIZE_PX, rowNumberWidth, usableWidth, type ColumnLayout } from './utils/column-layout.js';
import { computeAggregate } from './utils/aggregate.js';
import { parseTSV, toTSV } from './utils/clipboard.js';
import { applyFilters, groupKeyOf, groupRows, isEmptyFilter, isRichTableFilterModel, sortRows } from './utils/client-data.js';
import { isImeComposing } from '@iyulab/components/utilities/keyboard';
import { CompositionTracker, replayInput } from '@iyulab/components/utilities/composition';
import { copyFromKey, isTextEntry, pasteFromKey } from '@iyulab/components/utilities/clipboard';
import { isFromControl } from '@iyulab/components/utilities/elements';
import { hasCustomState, setCustomState } from '@iyulab/components/utilities/custom-state';
// The date cell editor (registers `u-date-picker`).
import '@iyulab/components/date-picker';
// The pager — the same `u-pagination` a list uses on its own, so a table's pager and a page's pager are one component.
import '@iyulab/components/pagination';
import '@iyulab/components/tooltip';
// The «⋯» menu of folded row actions.
import '@iyulab/components/menu-button';
import '@iyulab/components/menu-item';
import '@iyulab/components/divider';
import type { PageChangeDetail } from '@iyulab/components/pagination';
import { delegate } from '@iyulab/components/utilities/listen-in-shadow';
import { dataAttributes } from './utils/data-attributes.js';

/** 펼침 열의 셀 이동 번호 — 앞쪽 제어 열은 음수다(`_firstCol` 참조). 선택 열은 펼침 열이 있으면 그 앞(-2). */
const EXPAND_COL = -1;
/*
 * 머리 줄과 필터 줄도 셀 이동의 행이다 — 본문 행 번호(0..)는 그대로 두고(편집·선택·복사가 그 번호를 쓴다) 위로 음수.
 * APG Grid: 머리 칸의 위젯(정렬 버튼 · 전체 선택)과 필터 입력은 Tab 정지점이 아니라 셀 이동으로 닿는다.
 */
const HEADER_ROW = -2;
const FILTER_ROW = -1;
/** 열 폭 키(Alt + ←/→)의 한 걸음(px) · Shift 를 함께 누른 큰 걸음. */
const RESIZE_STEP = 20;
const RESIZE_BIG_STEP = 100;
/** 표가 스스로 그리는 열의 이름 — 열 키와 겹치지 않게 앞에 표식을 둔다. */
const SPECIAL = { select: '\u0000select', rowNumber: '\u0000row-number', expand: '\u0000expand', actions: '\u0000actions' } as const;
const ARROW_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

/**
 * 행 삭제 버튼의 휴지통 — 이 컴포넌트 자신의 크롬이라 직접 그린다(`u-data-view` 와 같은 이유).
 * 종전 기호 `⋯` 는 «더 보기 메뉴» 를 약속하는데 누르면 곧바로 `row-delete` 를 냈다.
 */
const DELETE_ICON = svg`<svg viewBox="0 0 16 16" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4h11M6.5 4V2.5h3V4M4 4l.7 9.5h6.6L12 4M6.8 6.5v4.5M9.2 6.5v4.5"/></svg>`;
const MORE_ICON = svg`<svg viewBox="0 0 16 16" width="1em" height="1em" fill="currentColor" aria-hidden="true"><circle cx="3" cy="8" r="1.4"/><circle cx="8" cy="8" r="1.4"/><circle cx="13" cy="8" r="1.4"/></svg>`;

/**
 * A table for small-to-medium datasets with row-level CRUD and a selection- and filter-focused interaction.
 */
@customElement('u-rich-table')
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- typed event listeners (the DOM's own `HTMLMediaElementEventMap` pattern): the merged addEventListener/removeEventListener overloads are implemented by EventTarget
export class URichTable extends LitElement {
  static styles = richTableStyles;

  // --- Properties ---
  /**
   * The table's accessible name, from the host's `aria-label` — like `flex-table`, whose host is the grid. Here the
   * grid is the `<table>` inside the shadow root, which a host attribute does not reach, so it is forwarded; it also
   * names the pagination landmark (`"<name> pagination"`), so two tables on one page have distinct landmarks.
   */
  @property({ attribute: 'aria-label' }) private hostLabel?: string;

  @property({ type: Array }) columns: ColumnDef[] = [];
  @property({ type: Array }) data: Record<string, unknown>[] = [];
  @property({ type: Number }) totalCount = 0;
  @property({ type: Number }) pageSize = 25;
  /**
   * 지금 페이지 — **0 기준**(`createODataSource`·`useODataSource` 의 `page` 와 같은 축). 페이저는 1부터 보인다.
   * `data-mode="server"` 에서는 호스트가 `page-change` 를 받아 이 값을 돌려준다.
   */
  @property({ type: Number }) page = 0;
  /**
   * Who applies the filter row, sorting and paging.
   * - `'server'` (default): the table emits `filter-change` / `sort-change` / `page-change` and
   *   shows `data` as given — the host runs the query and passes back one page and `totalCount`.
   * - `'client'`: `data` is the whole set; the table filters, sorts and pages it itself
   *   (`totalCount` is ignored, the events still fire). Use it when narrowing an already-loaded
   *   list is the whole interaction. Same name and values as `flex-table`'s `dataMode`.
   */
  @property({ attribute: 'data-mode' }) dataMode: 'client' | 'server' = 'server';
  @property({ type: Boolean }) loading = false;
  @property({ type: String }) emptyMessage = '';
  /** `data-mode="client"` 에서 걸러낸 결과가 비었을 때의 문구 — `data` 자체가 빈 것과 다른 상태다. */
  @property({ type: String }) noMatchingMessage = '';
  /**
   * The last load failure, or `null`. While set (and not `loading`), the body shows `error.message` in an alert row
   * instead of rows or the empty state — a failed query otherwise looks like "no data". Takes a data source's
   * `error` as is (`createODataSource`/`useODataSource` from `@iyulab/flex-table/odata`): any `{ message }`.
   */
  @property({ attribute: false }) error: { message: string } | null = null;
  /** 로딩 표시 문구 */
  @property({ type: String }) loadingMessage = '';
  /** 필터 입력 placeholder */
  @property({ type: String }) filterPlaceholder = '';
  /** 필터 select 의 "전체" 항목 문구 */
  @property({ type: String }) filterAllLabel = '';
  /** 새 행 추가 버튼 문구 */
  @property({ type: String }) addRowLabel = '';
  /**
   * The page sizes the pager offers («rows per page»). Empty hides that choice. Attribute: a comma list
   * (`page-sizes="20,50,100"`) — the same as `u-pagination`'s.
   */
  @property({
    attribute: 'page-sizes',
    converter: {
      fromAttribute: (v: string | null) => (v ?? '').split(',').map((s) => Number(s.trim())).filter((n) => Number.isFinite(n) && n > 0),
      toAttribute: (v: number[]) => v.join(','),
    },
  })
  pageSizes: number[] = [25, 50, 100];
  /**
   * Hides the built-in pager — for a list that pages with its own `u-pagination` (bound to the same data source), so
   * the screen does not show two pagers.
   */
  @property({ type: Boolean, attribute: 'hide-pagination' }) hidePagination = false;
  /**
   * Does not page: every row is on one page, and in place of the pager the table writes only the count («40 in
   * total»). For a list that loads its whole set at once. In `data-mode="client"` the table stops slicing by
   * `pageSize`; in `server` mode the source is expected to hand every row, and the count is `totalCount`.
   * `hide-pagination` still wins (no line at all).
   */
  @property({ type: Boolean }) unpaged = false;
  /**
   * The visible name of the row-actions column header. Without it the header shows no text but keeps an accessible
   * name (the locale's «Actions»), so a screen reader never meets a nameless column.
   */
  @property({ attribute: 'actions-label' }) actionsLabel = '';
  /**
   * Extra `data-*` attributes for a row's element (`tr`, or the card `li`) — for tests, walkthroughs and automation
   * that find a row by a business value the row key is not (a status, a code, a title). Names that do not start with
   * `data-` are ignored with a development warning; the table's own `data-row-key` and the cell attributes are not
   * overridable.
   */
  @property({ attribute: false }) rowAttributes?: (row: Record<string, unknown>) => Record<string, string>;
  /**
   * Hides the built-in toolbar and the selection bar below the rows — for a table inside a host that shows the selection
   * and its actions itself (a `u-list-page` toolbar with a `u-action-bar`), so the screen does not say «3 selected»
   * twice. Same convention as `u-data-view`'s `hide-toolbar`. `toolbar-end`, `bulk-actions` and the add-row button go
   * with it; selection, `selection-change` and `:state(selected)` stay.
   */
  @property({ type: Boolean, attribute: 'hide-toolbar' }) hideToolbar = false;
  /**
   * 페이지 정보 문구. (전체, 시작, 끝) 을 받아 문자열을 만든다.
   * 언어마다 어순이 달라 템플릿 문자열이 아니라 함수로 연다.
   */
  @property({ attribute: false })
  pageInfoFormatter: (total: number, start: number, end: number) => string =
    (total, start, end) =>
      messages.text('pageInfo', { total: total.toLocaleString(), start, end });
  /**
   * Draws the selection column. A function of the row decides it per row — the same shape a column's `editable` takes:
   * `selectable = (row) => row.status !== 'shipped'`. A row it rejects draws a disabled checkbox and is left out of
   * select-all, Shift-range and the Space key. `setSelection()` stays the app's to call with any ids.
   */
  @property({ type: Boolean }) selectable: boolean | ((row: Record<string, unknown>) => boolean) = false;
  /**
   * What names a row: the field whose value identifies it (default `'_id'`), or a function of the row — the same
   * contract as flex-table's `rowKey`. Selection, `row-activate` and `selection-change` ids, the open editor and expanded
   * rows follow this id, so a record's own key (`Id`, a document number) works without copying it into `_id`.
   * A row without a key (`undefined`, `null` or `''`) is tracked by position.
   */
  @property({ attribute: 'row-key' }) rowKey: RowKey = '_id';
  /**
   * Table-wide edit switch — `false` locks every cell (a read-only view of an editable list). Columns
   * still opt in with their own `editable`; this only ever takes editing away.
   */
  @property({ type: Boolean }) editable = true;
  @property({ type: Boolean }) addable = false;
  @property({ type: Boolean }) filterable = false;
  @property({ type: Boolean }) expandable = false;
  /**
   * Constructable stylesheets adopted into the shadow root, in addition to the table's own styles. Cell `render` output
   * and `detailRenderer` content are drawn inside the shadow root, so page CSS (utility classes, a house theme's markers)
   * does not reach them — pass the sheets they need here. Reassigning replaces the previous set. A property, not an
   * attribute. Same name and meaning as `flex-table`'s `stylesheets`.
   */
  @property({ attribute: false }) stylesheets: CSSStyleSheet[] = [];
  /** 표 자신의 시트 — 첫 그림 때 한 번 잡아 `stylesheets` 를 더해도 잃지 않게. */
  private _baseStyleSheets: CSSStyleSheet[] = [];

  /** 펼친 행의 상세 — Lit 템플릿, 요소 또는 문자열(Lit 이 그대로 그리는 셋). */
  @property({ attribute: false }) detailRenderer?: (row: Record<string, unknown>) => TemplateResult | HTMLElement | string;
  /**
   * 행 삭제를 다루는 표임을 선언한다. 켜면 행 끝에 삭제 버튼(휴지통, 접근 이름 「행 삭제」)을
   * 그리고, 선택된 행에서 Delete 키도 `row-delete` 를 쏜다. 기본은 꺼짐 — 삭제를 다루지
   * 않는 표가 동작하지 않는 삭제 버튼을 행마다 그리지 않게 한다.
   */
  @property({ type: Boolean }) deletable = false;
  /**
   * 액션 셀에 렌더할 커스텀 액션 목록. 각 액션이 자기 `event` 이름으로 커스텀 이벤트를 쏜다.
   * `deletable` 과 함께 주면 이 목록 뒤에 삭제 버튼이 붙는다.
   */
  @property({ type: Array }) rowActions?: RowAction[];
  /**
   * Folds every row action that is not `primary` — and the delete of `deletable` — into the «⋯» menu, even in a table
   * with no `primary` action. Without it, only a table that declares a `primary` action folds the rest.
   */
  @property({ type: Boolean, attribute: 'row-actions-menu' }) rowActionsMenu = false;

  /**
   * The footer row, keyed by column key: a string or a template shows as given, a **number** is written like a number
   * cell. Use it for totals the server computed; an entry wins over the column's `aggregate`. The first text entry names
   * the row (`{ title: 'Total', amount: 12300 }`). The footer is drawn under the rows — under the cards as one line — and
   * not while loading, after an error or with no rows. Same name and meaning as `flex-table`'s `footerData`.
   */
  @property({ attribute: false }) footerData: Record<string, string | number | TemplateResult> | null = null;

  /**
   * How rows are drawn. `auto` (the default) draws a table, and a list of cards where a table does not suit: on a
   * screen narrower than `cardBreakpoint` (a phone), or in a place narrower than that where the columns do not fit and
   * the table would scroll sideways (a narrow panel on a wide screen). A table that fits a narrow place — a picker
   * dialog sized to its content — stays a table on a wide screen. `table` and `cards` choose one and say the app has
   * decided; under `auto` the table warns once in the console when it falls back, so the app can pick. A table with
   * editable columns stays a table under `auto` — editing is a grid task.
   */
  @property({ reflect: true })
  get layout(): 'auto' | 'table' | 'cards' {
    return this._layoutMode;
  }
  set layout(value: 'auto' | 'table' | 'cards') {
    const old = this._layoutMode;
    this._layoutMode = value === 'table' || value === 'cards' ? value : 'auto';
    this._layoutChosen = true;
    this.requestUpdate('layout', old);
  }
  private _layoutMode: 'auto' | 'table' | 'cards' = 'auto';
  /** 앱이 `layout` 을 한 번이라도 정했는가 — 정했으면 `auto` 의 폴백 경고를 내지 않는다. */
  private _layoutChosen = false;
  /** Under `layout="auto"`, the screen width — and the width of a table whose columns do not fit — below which rows become cards (px). Default 600. */
  @property({ type: Number, attribute: 'card-breakpoint' }) cardBreakpoint = 600;
  /**
   * Draws one row's card in place of the default (title + label/value list) — the same shape as `u-data-view`'s
   * `renderCard`. Selection, activation and row actions stay the table's.
   */
  @property({ attribute: false }) renderCard?: (row: Record<string, unknown>, index: number) => TemplateResult | HTMLElement | string;

  /**
   * Groups the rows by this column's value: a heading row before each group names the value and counts its rows (a
   * heading item in cards). In `data-mode="client"` the table brings each group's rows together — in the order they
   * stand after the sort, groups ordered by `groupOrder` — before it pages, and a heading counts the whole group across
   * pages. In the default server mode the rows stay in the order the host gave: a group starts wherever the value
   * changes, and a heading counts the rows of this page in its run — order the query by the column to keep a group
   * together. Values are compared as text; empty values make one group.
   */
  @property({ attribute: 'group-by' }) groupBy?: string;
  /**
   * Order of the groups in `data-mode="client"`: `first` (default) — where each value first appears, so a table sorted
   * by the grouping column keeps that order; `value` — by the value, ascending, compared as the column sorts.
   */
  @property({ attribute: 'group-order' }) groupOrder: 'first' | 'value' = 'first';
  /**
   * Draws a group heading's content in place of the default (the value and the row count) — for a subtotal, use
   * `group.rows`. The heading spans the row and is not a cell the keyboard stops on. A group it returns nothing for
   * (`nothing`, `null`, `undefined`, `''`) has no heading: its rows follow the ones before.
   */
  @property({ attribute: false }) groupRenderer?: (group: RichTableGroup) => TemplateResult | HTMLElement | string | typeof nothing | null | undefined;
  /** 묶음이 시작하는 줄(`_view` 의 번호) → 그 묶음. 묶지 않으면 비어 있다. */
  private _groupStarts = new Map<number, RichTableGroup>();

  /**
   * Numbers the rows in the order they are shown, in a column before the data. Sorting numbers them again from 1, and a
   * page continues from the ones before it — in both data modes. The number is not data: it is left out of copying,
   * selection and the cards of a narrow screen.
   */
  @property({ type: Boolean, attribute: 'show-row-numbers' }) showRowNumbers = false;
  /**
   * Lets a user change column widths: dragging a header's end edge, or `Alt` + `←`/`→` on a cell of the column (with
   * `Shift`, a larger step). Only that column changes — the others keep the width they had, and the table scrolls sideways
   * when it no longer fits. Double-clicking the edge, or `Delete` on the header cell, brings back the width it started
   * with. A column's own `resizable` wins over this; its `minWidth` and `maxWidth` are the limits. Each change says so
   * with `column-resize`.
   */
  @property({ type: Boolean, attribute: 'resizable-columns' }) resizableColumns = false;
  /**
   * The widths a user has set — column key to pixels. The table updates it as columns are resized; give back what was
   * saved from `column-resize` to restore it. An empty object is the table's own layout. A key without a column is kept
   * and does nothing.
   */
  @property({ attribute: false }) columnWidths: Record<string, number> = {};

  // --- Internal State ---
  @state() private selectedIds = new Set<string>();
  /** 표 자신의 폭(px) — 호스트 크기 관찰. 재기 전에는 `undefined`(표로 그린다). */
  @state() private _hostWidth?: number;
  /** 창의 폭(px) — 휴대폰 판정. */
  @state() private _viewportWidth?: number;
  /**
   * 표가 마지막으로 그려졌을 때 가로로 넘쳤다면 그때 필요했던 폭 — 카드로 물러난 동안 «표로 돌아가도 들어가는가» 의 기준
   * (카드에서는 표의 넘침을 잴 수 없다). 넘치지 않았으면 `undefined`.
   *
   * 반응형 상태가 아니다 — 값이 바뀌어도 «카드로 그리는가»(`_cardsActive`)의 답이 그대로면 다시 그릴 이유가 없다.
   * 그 답이 뒤집힐 때만 `_measureTableNeed` 가 갱신을 요청한다(Lit 개발 모드의 «갱신 뒤 갱신» 경고도 그때만 남는다 —
   * 그 갱신은 그린 결과로만 정해지는 부수 효과라 경고가 스스로 적은 예외다).
   */
  private _tableNeed?: number;
  private _hostObserver?: ResizeObserver;
  /** 폴백 안내는 표마다 한 번. */
  private _warnedCards = false;

  /** 행을 카드로 그리는가. */
  private get _cardsActive(): boolean {
    if (this.layout === 'cards') return true;
    if (this.layout === 'table') return false;
    if (this.editable && this.columns.some(c => c.editable === true || typeof c.editable === 'function')) return false;
    const breakpoint = this.cardBreakpoint;
    if (this._viewportWidth !== undefined && this._viewportWidth < breakpoint) return true;
    if (this._hostWidth === undefined || this._hostWidth >= breakpoint) return false;
    return this._tableNeed !== undefined && this._tableNeed > this._hostWidth + 1;
  }

  /** 표로 그렸을 때 가로로 넘치는가를 재 둔다 — 넘치면 `auto` 가 카드로 물러날 근거. 카드에서는 재지 않는다(마지막 값을 지킨다). */
  private _measureTableNeed(): void {
    // 사용자가 넓힌 폭은 «열이 들어가지 않는다» 가 아니다 — 넓혔다고 카드로 바뀌면 안 된다.
    if (this.layout !== 'auto' || this._cardsActive || this._sized) return;
    const wrap = this.renderRoot.querySelector<HTMLElement>('.table-wrap');
    if (!wrap) return;
    const need = wrap.scrollWidth > wrap.clientWidth + 1 ? wrap.scrollWidth : undefined;
    if (need === this._tableNeed) return;
    this._tableNeed = need;
    // 넘침 값은 호스트가 `card-breakpoint` 보다 좁을 때만 판정에 든다 — 판정이 그대로면 그리지 않는다.
    if (this._cardsActive) this.requestUpdate();
  }

  /** `auto` 가 카드로 물러났고 앱이 `layout` 을 정하지 않았으면 표마다 한 번 알린다. */
  private _noteCardFallback(): void {
    if (this._layoutChosen || this._warnedCards || !this._cardsActive) return;
    this._warnedCards = true;
    const phone = this._viewportWidth !== undefined && this._viewportWidth < this.cardBreakpoint;
    console.warn(
      `[@iyulab/data-components] u-rich-table drew its rows as cards: ${phone
        ? `the screen is ${Math.round(this._viewportWidth!)}px wide`
        : `it is ${Math.round(this._hostWidth ?? 0)}px wide and its columns need ${Math.round(this._tableNeed ?? 0)}px`}, below card-breakpoint ${this.cardBreakpoint}px. ` +
      'Choose for narrow screens — layout="cards" (with column `card` roles or renderCard) or layout="table" — and this note goes away.',
    );
  }

  /**
   * `:state(selected)` 을 싣는 자리 — 선택이 하나라도 있는 동안. 툴바·선택 막대를 «일괄 동작 막대» 로 칠하는 바깥 시트가
   * `u-rich-table:state(selected)::part(toolbar)` 로 건다(`u-select:state(open)` 과 같은 관례 — 속성으로 반사하지 않는다).
   * ⚠생성자에서 한 번만 붙인다 — 같은 인스턴스에 두 번 부르면 `NotSupportedError` 다.
   */
  private readonly _internals: ElementInternals | undefined =
    typeof this.attachInternals === 'function' ? this.attachInternals() : undefined;
  @state() private focusedCell: CellPosition | null = null;
  @state() private editingCell: CellPosition | null = null;
  @state() private editValue = '';
  @state() private expandedIds = new Set<string>();
  /**
   * 정렬 — `[{ key, direction }]`(길이 0 또는 1). 헤더 클릭이 바꾸고 `sort-change` 로 알린다. 서버 모드에서 복원한
   * 정렬(소스의 `sortCriteria`)을 헤더에 보이려면 이것을 넘긴다.
   */
  @property({ attribute: false }) sortCriteria: SortCriteria[] = [];
  @state() private _filters: RichTableFilters = {};

  /**
   * The active filters, column key → model (`{ type: 'text', mode: 'contains', value }` · `{ type: 'equals', value }`) —
   * the shape `flex-table` and its data sources use. Setting it fills the filter row (restoring a saved view, or the
   * filters a source holds) and does not fire `filter-change`. A model of another kind, or for a column without a
   * filter cell of that kind, is warned about and left out.
   */
  get filters(): RichTableFilters {
    return { ...this._filters };
  }
  set filters(models: RichTableFilters) {
    const next: RichTableFilters = {};
    for (const [key, model] of Object.entries(models ?? {})) {
      if (isRichTableFilterModel(model) && !isEmptyFilter(model)) next[key] = model;
      else if (!isRichTableFilterModel(model)) {
        console.warn(`[@iyulab/data-components] u-rich-table: the filter for "${key}" is not a text (contains) or equals model — left out.`);
      }
    }
    this._filters = next;
    if (this.dataMode === 'client') this.page = 0;
  }

  /** 화면에 보이는 행 — server 모드는 `data` 그대로, client 모드는 걸러·정렬·페이지한 결과. */
  private _view: Record<string, unknown>[] = [];
  /** client 모드에서 걸러진 전체 건수(페이지 나누기 전). */
  private _viewTotal = 0;
  /** client 모드에서 키 없는 행의 위치는 `data` 안의 위치다 — 거르거나 정렬해도 선택이 그 행을 따라간다. */
  private _dataIndex = new Map<Record<string, unknown>, number>();

  /**
   * The number of rows that pass the filter row — in `data-mode="client"` the table's own count
   * across all pages; in the default server mode, `totalCount` (the host's answer). Same name as
   * `flex-table`'s getter; `filter-change` carries the same number as `filteredCount`.
   */
  get filteredRowCount(): number {
    return this.dataMode === 'client'
      ? applyFilters(this.data, this._filters).length
      : this.totalCount;
  }

  protected willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    this._foldColumns();
    this._checkMeasured((changed as PropertyValues).has('_hostWidth'));
    if (this.dataMode !== 'client') {
      this._view = this.data;
      this._dataIndex.clear();
      this._computeAggregates([]);
      this._computeGroupStarts();
      this._followEditingRow();
      return;
    }
    this._dataIndex = new Map(this.data.map((row, i) => [row, i]));
    const filtered = applyFilters(this.data, this._filters);
    const sort = this.sortCriteria[0];
    const sorted = sort ? sortRows(filtered, sort, this.columns) : filtered;
    // 묶음은 쪽을 나누기 전에 붙인다 — 한 묶음이 쪽 사이에 흩어지지 않고, 머리줄은 묶음 전체를 센다.
    const groups = this.groupBy ? groupRows(sorted, this.groupBy, this.groupOrder, this.columns) : undefined;
    const ordered = groups ? groups.flat() : sorted;
    this._viewTotal = ordered.length;
    this._computeAggregates(ordered);
    if (this.unpaged) {
      this._view = ordered;
    } else {
      const pages = Math.max(1, Math.ceil(ordered.length / this.pageSize));
      if (this.page > pages - 1) this.page = pages - 1;
      const start = this.page * this.pageSize;
      this._view = ordered.slice(start, start + this.pageSize);
    }
    this._computeGroupStarts(groups);
    this._followEditingRow();
  }

  /**
   * 보이는 줄에서 묶음이 시작하는 자리를 찾는다 — 앞 줄과 값이 다른 곳. client 모드는 묶음 전체(`groups`)를 싣고, server
   * 모드는 이 쪽에서 이어지는 줄만 싣는다.
   */
  private _computeGroupStarts(groups?: Record<string, unknown>[][]): void {
    this._groupStarts.clear();
    const key = this.groupBy;
    if (!key) return;
    const whole = new Map(groups?.map(g => [groupKeyOf(g[0][key]), g]));
    let start = -1;
    this._view.forEach((row, i) => {
      const k = groupKeyOf(row[key]);
      if (start >= 0 && k === groupKeyOf(this._view[start][key])) return;
      start = i;
      const rows = whole.get(k) ?? this._runFrom(i, key);
      this._groupStarts.set(i, { key, value: row[key], rows, count: rows.length });
    });
  }

  /** `i` 줄부터 같은 값이 이어지는 줄. */
  private _runFrom(i: number, key: string): Record<string, unknown>[] {
    const k = groupKeyOf(this._view[i][key]);
    let end = i + 1;
    while (end < this._view.length && groupKeyOf(this._view[end][key]) === k) end++;
    return this._view.slice(i, end);
  }

  /** 묶음 머리의 내용(빈 결과는 `nothing` — 머리 줄을 그리지 않는다) — `groupRenderer`, 없으면 값과 건수. 값은 열의 보기(선택지 라벨 · 수의 자릿점)로, `render` 는 줄의 칸을 그리므로 묻지 않는다. */
  private _groupContent(group: RichTableGroup): TemplateResult | HTMLElement | string | typeof nothing {
    if (this.groupRenderer) return this.groupRenderer(group) || nothing;
    const col = this.columns.find(c => c.key === group.key);
    const value = group.value;
    const text = value === undefined || value === null || value === '' ? '—'
      : col && (col.type === 'select' || col.type === 'badge') && col.options ? this._getOptionLabel(col, value)
      : col?.type === 'number' ? Number(value).toLocaleString()
      : String(value);
    return html`<span class="group-value"><bdi>${text}</bdi></span> <span class="group-count">${messages.text('groupCount', { count: group.count.toLocaleString() })}</span>`;
  }

  /** 표의 묶음 머리줄 — 행 전체를 덮는 머리 칸 하나. 키보드 그리드의 칸이 아니다(`data-cell` 없음). */
  private _renderGroupRow(rowIdx: number): TemplateResult | typeof nothing {
    const group = this._groupStarts.get(rowIdx);
    if (!group) return nothing;
    const heading = this._groupContent(group);
    if (heading === nothing) return nothing;
    return html`<tr class="group-row" part="group-row"><th class="group-cell" scope="rowgroup" colspan=${this._colSpan()}>${heading}</th></tr>`;
  }

  /**
   * 이 폭에서 접힌 열 — `this.columns` 의 번호. 열 번호는 접혀도 그대로다(편집 · 포커스 · 검증 오류가 그 번호로 열을
   * 가리킨다) — 그리기와 이동이 이 집합을 건너뛴다.
   */
  private _folded = new Set<number>();

  private _foldColumns(): void {
    const width = this._hostWidth;
    const next = new Set<number>();
    if (width !== undefined) {
      this.columns.forEach((col, i) => {
        if (col.hideBelow !== undefined && width < col.hideBelow && !this._mustShow(col)) next.add(i);
      });
      if (next.size === this.columns.length) next.delete(0);
    }
    this._folded = next;
    const f = this.focusedCell;
    if (!f || !next.has(f.colIndex)) return;
    // 초점이 있던 열이 접혔다 — 이웃 열로 옮기고, 표가 DOM 초점을 갖고 있었으면 함께 옮긴다.
    const order = this._colOrder;
    this._focusCellAfterUpdate ||= !!this.shadowRoot?.activeElement?.closest('[data-cell]');
    this.focusedCell = { rowIndex: f.rowIndex, colIndex: order.filter(c => c < f.colIndex).pop() ?? order[0] };
  }

  /** 접으면 할 수 없게 되는 것이 있는 열 — 편집 · 새 행 입력 · 걸린 필터를 푸는 자리. */
  private _mustShow(col: ColumnDef): boolean {
    if (this.editable && (col.editable === true || typeof col.editable === 'function')) return true;
    if (this.addable && col.editable !== false) return true;
    return this.filterable && !!col.filterable && col.key in this._filters;
  }

  /** 펼친 행이 라벨:값으로 싣는 접힌 열. */
  private get _foldedFields(): ColumnDef[] {
    return this.columns.filter((col, i) => this._folded.has(i) && col.card !== 'hidden');
  }

  /** 펼침 열 — 앱이 켰거나, 접힌 값을 볼 길이 필요할 때. */
  private get _hasExpandColumn(): boolean {
    return this.expandable || this._foldedFields.length > 0;
  }

  /** Column key → its `aggregate` over the filtered rows (client mode). */
  private _aggregates = new Map<string, unknown>();

  private _computeAggregates(rows: Record<string, unknown>[]): void {
    this._aggregates.clear();
    if (rows.length === 0) return;
    for (const col of this.columns) {
      if (!col.aggregate) continue;
      try {
        this._aggregates.set(col.key, computeAggregate(col.aggregate, col.key, rows));
      } catch (e) {
        // 소비자 함수의 예외가 표를 깨지 않게 — 그 칸만 비운다.
        console.warn(`[@iyulab/data-components] u-rich-table: the aggregate for column "${col.key}" threw:`, e);
      }
    }
  }

  /** A footer cell: the `footerData` entry, else the column's aggregate; `undefined` = nothing. A column's `render` draws a row's cell, so it is not asked. */
  private _footerContent(col: ColumnDef): string | TemplateResult | undefined {
    const value = this.footerData?.[col.key] ?? this._aggregates.get(col.key);
    if (value === undefined || value === null || value === '') return undefined;
    if (typeof value === 'number') return value.toLocaleString();
    return isTemplateResult(value) ? (value as TemplateResult) : String(value);
  }

  private get _hasFooter(): boolean {
    return !this.loading && !this.error && this._view.length > 0
      && this.columns.some(col => this._footerContent(col) !== undefined);
  }

  /** The column whose text entry names the footer («Total»). */
  private _footerLead(columns: ColumnDef[]): ColumnDef | undefined {
    return columns.find(col => {
      const given = this.footerData?.[col.key];
      return given !== undefined && given !== null && given !== '' && typeof given !== 'number';
    });
  }

  private _renderFooterFields(columns: ColumnDef[]): TemplateResult | typeof nothing {
    const fields = columns.filter(col => this._footerContent(col) !== undefined);
    return fields.length === 0 ? nothing : html`<dl class="footer-fields">
      ${fields.map(col => html`<div class="card-field"><dt>${col.label}</dt><dd><bdi>${this._footerContent(col)}</bdi></dd></div>`)}
    </dl>`;
  }

  private _renderFooter(): TemplateResult | typeof nothing {
    if (!this._hasFooter) return nothing;
    const shown = this.columns.filter((_, i) => !this._folded.has(i));
    const lead = this._footerLead(shown);
    // 접힌 열의 합계도 잃지 않는다 — 합계 줄 아래 한 줄로.
    const folded = this._renderFooterFields(this.columns.filter((_, i) => this._folded.has(i)));
    return html`<tfoot part="footer">
      <tr>
        ${this.selectable ? html`<td></td>` : ''}
        ${this.showRowNumbers ? html`<td></td>` : ''}
        ${this._hasExpandColumn ? html`<td></td>` : ''}
        ${shown.map(col => {
          const content = html`<bdi>${this._footerContent(col) ?? ''}</bdi>`;
          const align = `text-align: ${effectiveAlign(col)}`;
          return col === lead
            ? html`<th scope="row" data-col-key=${col.key} .style=${align}>${content}</th>`
            : html`<td data-col-key=${col.key} .style=${align}>${content}</td>`;
        })}
        ${this._hasActionsColumn ? html`<td class="pinned-end"></td>` : ''}
        ${this._filler()}
      </tr>
      ${folded === nothing ? nothing : html`<tr><td colspan=${this._colSpan()}>${folded}</td></tr>`}
    </tfoot>`;
  }

  /** 카드 목록의 합계 — 카드 아래 한 줄. 이름 칸(«합계»)은 열 라벨 없이 앞에 선다. */
  private _renderCardsFooter(visible: ColumnDef[]): TemplateResult | typeof nothing {
    if (!this._hasFooter) return nothing;
    const lead = this._footerLead(visible);
    return html`<div class="cards-footer" part="footer">
      ${lead ? html`<span><bdi>${this._footerContent(lead)}</bdi></span>` : nothing}
      ${this._renderFooterFields(visible.filter(col => col !== lead))}
    </div>`;
  }

  /**
   * An open editor belongs to the row it was started on (`_editingRowId`). When the page changes under it — a
   * refresh put rows above it, a sort moved it — the edit moves with the row; a row that left the page ends it.
   * Without this the confirm read `_view[rowIndex]`, and `row-update` named whatever row stood there.
   */
  private _followEditingRow(): void {
    const cell = this.editingCell;
    if (!cell || this._editingRowId === null) return;
    const at = this._view.findIndex((row, i) => this._rowId(row, i) === this._editingRowId);
    if (at < 0) {
      this.editingCell = null;
      this.editValue = '';
      this._editingRowId = null;
      return;
    }
    if (at === cell.rowIndex) return;
    this.editingCell = { rowIndex: at, colIndex: cell.colIndex };
    this.focusedCell = { rowIndex: at, colIndex: cell.colIndex };
    this._refocusEditor = true;
  }

  protected updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    if ((changed as PropertyValues).has('stylesheets')) this._syncStylesheets();
    this._syncOverflow();
    this._measureTableNeed();
    this._noteCardFallback();
    this._applySavedWidths();
    if ((changed as PropertyValues).has('selectedIds')) {
      setCustomState(this._internals, 'selected', this.selectedIds.size > 0);
    }
    // 다른 편집이 열렸으면(Enter/Tab 이 다음 셀을 편집) 그 편집기가 포커스를 갖는다.
    if (this._focusCellAfterUpdate && !this.editingCell) this._focusFocusedCell();
    this._focusCellAfterUpdate = false;
    // The editor was drawn again in its row's new place — it takes the focus back, the caret after the text.
    if (this._refocusEditor) {
      this._refocusEditor = false;
      const input = this.shadowRoot?.querySelector<HTMLInputElement>('input.cell-edit-input');
      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      } else {
        this.shadowRoot?.querySelector<HTMLElement>('.cell-edit-input')?.focus();
      }
    }
  }

  /** The row the open editor belongs to (`_rowId`) — see `_followEditingRow`. */
  private _editingRowId: string | null = null;
  private _refocusEditor = false;

  /** Validation messages are kept per row and column, so they stay on their cell when the page reorders. */
  private _errorKey(row: Record<string, unknown> | undefined, rowIdx: number, colIdx: number): string {
    return `${row ? this._rowId(row, rowIdx) : `#${rowIdx}`}\u0000${colIdx}`;
  }
  /** 편집 칸의 검증 오류 — 우리 문장은 «그릴 때 찾는» 함수로 둔다(런타임 로캘 전환에 따라오게), 소비자 `validator` 문장은 그대로. */
  @state() private validationErrors = new Map<string, string | (() => string)>();
  @state() private rowErrors = new Map<string, string>();

  // --- Public API ---
  setRowError(rowId: string, message: string): void {
    this.rowErrors = new Map(this.rowErrors).set(rowId, message);
  }

  clearRowError(rowId: string): void {
    const next = new Map(this.rowErrors);
    next.delete(rowId);
    this.rowErrors = next;
  }

  /**
   * 선택된 행의 **식별자 집합** — 페이지를 가로질러 누적된 전부.
   *
   * `getSelectedRows()` 는 현재 페이지의 행 객체만 돌려주므로(갖고 있지 않은 행을 만들 수 없다)
   * *"여러 페이지에 걸쳐 고른 뒤 일괄 처리"* 에는 이쪽이 필요하다.
   *
   * ⚠**스냅샷이다.** 내부 집합을 그대로 넘기면 `ReadonlySet` 이 타입 수준 약속일 뿐이라
   * JS 소비자가 `add` 로 내부 상태를 **갱신 신호 없이** 망가뜨릴 수 있다. 복제 비용은
   * 선택 크기에 비례하고 무시할 수준이다.
   */
  get selectedRowIds(): ReadonlySet<string> {
    return new Set(this.selectedIds);
  }

  /**
   * 선택을 **통째로 대체**한다 — 페이지를 가로지르는 누적분까지.
   *
   * 앱이 자기 상태를 정본으로 삼는 경우(외부 저장·복원, 필터 변경 시 정리)의 진입점이다.
   * 현재 페이지에 없는 식별자를 넣어도 된다 — 그 페이지로 이동하면 선택된 것으로 렌더된다.
   *
   * ⚠**같은 집합이면 아무 일도 하지 않는다.** 앱이 `selection-change` 를 받아 자기 상태를
   * 갱신하고 다시 이것을 부르는 것이 자연스러운 배선인데, 무조건 발생시키면 그 자리가
   * **무한 루프**가 된다.
   */
  setSelection(ids: Iterable<string>): void {
    const next = new Set(ids);
    if (next.size === this.selectedIds.size && [...next].every(id => this.selectedIds.has(id))) return;
    this.selectedIds = next;
    this._fireSelectionChange();
  }

  /**
   * 선택을 **전부** 비운다 — 페이지를 가로지르는 누적분까지.
   *
   * 전체선택 체크박스는 «이 페이지»만 다루므로 전역 소거의 자리가 없다. 일괄 처리를 끝낸 뒤
   * 앱이 상태를 되돌리는 경로가 여기다. `selection-change` 를 발생시킨다.
   */
  clearSelection(): void {
    this.setSelection([]);
  }

  /**
   * 행의 식별자. 선택·확장·행 오류 상태가 전부 이 값으로 추적된다.
   *
   * ⚠키(`rowKey` — 기본 `_id`)는 이 컴포넌트가 **부여하지 않는다.** 소비자가 넣어 주지 않으면 모든 행의
   * 키가 `undefined` 가 되고, Set 은 그 하나만 담으므로 **한 행을 고르면 전부
   * 골라진다.** 그래서 없을 때는 위치를 대신 쓴다 — 다만 위치 기반 식별은 데이터가
   * 재정렬·재페이징되면 **선택이 다른 행으로 옮겨간다.** 정렬/필터/페이지가 소비자
   * 책임인 컴포넌트이므로, 실제 사용에서는 레코드의 키를 `row-key` 로 가리키는 것이 옳다.
   */
  /**
   * Dispatches one of {@link RichTableEventMap}'s events — bubbling and composed. Every named event goes
   * through here, so a detail that drifts from the map fails to compile.
   */
  private _emit<K extends keyof RichTableEventMap>(type: K, detail: RichTableEventMap[K]['detail']): void {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
  }

  private _rowId(row: Record<string, unknown>, index: number): string {
    const id = rowKeyOf(row, this.rowKey);
    if (id !== undefined) return id;
    this._warnMissingRowId();
    return `#${this.dataMode === 'client' ? (this._dataIndex.get(row) ?? index) : index}`;
  }

  private _warnedMissingRowId = false;
  private _warnMissingRowId(): void {
    if (this._warnedMissingRowId) return;
    this._warnedMissingRowId = true;
    console.warn(
      '[@iyulab/data-components] u-rich-table: rows have no key (`_id`, or the field `row-key` names), so selection is tracked ' +
      'by **position**. Re-sorting or re-paging the data moves the selection to a different ' +
      'row. Give every row a unique key, or set `row-key` to the field that has one.',
    );
  }

  /**
   * **현재 페이지의** 선택된 행. 서버 페이징에서 다른 페이지의 선택분은 여기 없다 —
   * 이 컴포넌트가 갖고 있지 않은 행을 돌려줄 수는 없기 때문이다.
   * 페이지를 가로지르는 선택 집합이 필요하면 {@link selectedRowIds} 를 쓴다.
   */
  getSelectedRows(): Record<string, unknown>[] {
    return this._view.filter((row, i) => this.selectedIds.has(this._rowId(row, i)));
  }

  /** 이 행을 사용자가 고를 수 있는가 — `selectable` 이 행의 함수면 그 판정. */
  private _canSelect(row: Record<string, unknown> | undefined): boolean {
    if (!row) return false;
    return typeof this.selectable === 'function' ? !!this.selectable(row) : true;
  }

  /** 이 페이지에서 고를 수 있는 행들의 식별자. 전체선택/해제가 «이 페이지» 범위임을 정의하는 값이다. */
  private _pageRowIds(): string[] {
    return this._view.flatMap((row, i) => (this._canSelect(row) ? [this._rowId(row, i)] : []));
  }

  /** 현재 페이지에서 선택된(고를 수 있는) 행 수 — 전체선택 체크박스의 «분자». */
  private get _selectedOnPage(): number {
    return this._pageRowIds().reduce((n, id) => n + (this.selectedIds.has(id) ? 1 : 0), 0);
  }

  // --- Rendering ---

  /**
   * 선언된 열 폭을 **그대로 지킬 수 있는가** — `table-layout: fixed` 와, 유연 열이 있으면 표의 하한.
   * 판정 규칙과 근거는 `utils/column-layout.ts`(모든 열이 절대 `width` 또는 절대 `minWidth` 를 알 때만).
   *
   * 숫자 폭(`width: 150`)은 px 다 — flex-table 과 같은 어휘다. 종전에는 인라인 style 이
   * `width: 150` 이 되어 브라우저가 버렸다.
   *
   * 계약은 `tests/browser/rich-table-column-width.browser.test.ts` 가 고정한다.
   */
  private get _layout(): ColumnLayout {
    return columnLayout(this.columns.filter((_, i) => !this._folded.has(i)), {
      checkbox: !!this.selectable,
      rowNumbers: this.showRowNumbers ? this._rowNumberWidth : undefined,
      expand: this._hasExpandColumn,
      actions: this._hasActionsColumn && !this._hasPrimaryAction,
      actionsMenu: this._hasActionsColumn && this._hasPrimaryAction,
    });
  }

  // --- Row numbers ---

  /** 이 쪽 첫 행의 번호(1부터) — 앞쪽 쪽들에 이어진다. 표가 쪽을 나누지 않으면 1. */
  private get _firstRowNumber(): number {
    return (this.unpaged ? 0 : this.page * this.pageSize) + 1;
  }

  private get _rowNumberWidth(): string {
    const total = this.dataMode === 'client' ? this._viewTotal : this.totalCount;
    return rowNumberWidth(Math.max(total, this._firstRowNumber + this._view.length - 1));
  }

  // --- Column widths a user sets ---
  /*
   * 사용자가 한 열의 폭을 정하면 «그 열만» 바뀌어야 한다. 브라우저의 열 배치는 폭을 정하지 않은 열에 남는 폭을 나누므로,
   * 처음 폭을 정할 때 지금 그려진 모든 열의 폭을 재서 고정하고(`_measured`) 표의 폭을 그 합으로 둔다 — 합이 자리를 넘으면
   * 행 영역이 옆으로 스크롤하고, 모자라면 끝의 빈 열(`.filler`)이 남는 폭을 받는다. `columnWidths` 에는 사용자가 정한 열만 들고, 잰 폭은 저장할 것이 아니라 표 안에 남는다.
   */

  /** 사용자가 폭을 정하기 전의 배치에서 잰 열 폭(px) — `signature` 는 그 배치를 정한 열 선언이다. */
  private _measured?: { signature: string; px: Map<string, number> };
  /** 끌기 — 끝나거나 취소될 때까지. */
  private _drag?: { key: string; startX: number; start: number; width: number; moved: boolean; end: (commit: boolean) => void };
  /** 다시 재는 동안 지킬 행 영역의 스크롤 자리. */
  private _keepScroll?: { left: number; top: number };

  private get _hasUserWidths(): boolean {
    return this.columns.some((col, i) => !this._folded.has(i) && usableWidth(this.columnWidths, col.key) !== undefined);
  }

  /** 잰 폭으로 고정해 그리는 중인가. */
  private get _sized(): boolean {
    return !!this._measured && (this._hasUserWidths || !!this._drag);
  }

  private _isResizable(col: ColumnDef): boolean {
    return col.resizable ?? this.resizableColumns;
  }

  /** 그려지는 열의 이름 — 머리 줄의 순서. */
  private _columnIds(): string[] {
    const ids: string[] = [];
    if (this.selectable) ids.push(SPECIAL.select);
    if (this.showRowNumbers) ids.push(SPECIAL.rowNumber);
    if (this._hasExpandColumn) ids.push(SPECIAL.expand);
    this.columns.forEach((col, i) => { if (!this._folded.has(i)) ids.push(col.key); });
    if (this._hasActionsColumn) ids.push(SPECIAL.actions);
    return ids;
  }

  private _sizedWidth(id: string): string {
    if (id === SPECIAL.rowNumber) return this._rowNumberWidth;
    return `${usableWidth(this.columnWidths, id) ?? this._measured?.px.get(id) ?? 0}px`;
  }

  private _sizedTableWidth(): string {
    return this._sumWidth(id => this._sizedWidth(id));
  }

  /** 줄 끝의 빈 칸 — 줄의 면(머리글 · 고른 행 · 합계)이 자리 끝까지 이어진다. */
  private _filler(): TemplateResult | typeof nothing {
    return this._sized ? html`<td class="filler" aria-hidden="true"></td>` : nothing;
  }

  private _sumWidth(widthOf: (id: string) => string): string {
    return `max(100%, ${this._columnIds().map(widthOf).join(' + ')})`;
  }

  /** 처음 배치를 정하는 것 — 달라지면 잰 폭이 낡는다. */
  private _layoutSignature(): string {
    return JSON.stringify([
      this._columnIds(),
      this.columns.map(col => [col.key, col.width ?? null, col.minWidth ?? null]),
      this._hasPrimaryAction,
    ]);
  }

  /** 잰 폭이 낡았으면 버린다 — 이번 렌더는 처음 배치로 그리고, `updated` 가 다시 잰다(화면에 칠하기 전이다). */
  private _checkMeasured(resized: boolean): void {
    if (!this._measured || this._drag) return;
    if (this._hasUserWidths && !resized && this._measured.signature === this._layoutSignature()) return;
    const wrap = this._sized ? this.renderRoot.querySelector('.table-wrap') : null;
    if (wrap) this._keepScroll = { left: wrap.scrollLeft, top: wrap.scrollTop };
    this._measured = undefined;
  }

  /** 앱이 되살린 폭 — 행이 그려진 처음 배치를 재서 고정한다. 행이 오기 전의 배치는 열의 폭을 말해 주지 않는다. */
  private _applySavedWidths(): void {
    if (this._sized) {
      const keep = this._keepScroll;
      this._keepScroll = undefined;
      const wrap = keep && this.renderRoot.querySelector('.table-wrap');
      if (wrap) wrap.scrollTo({ left: keep.left, top: keep.top, behavior: 'instant' });
      return;
    }
    if (!this._hasUserWidths || this._cardsActive || this.loading || this._view.length === 0) return;
    if (this._measureColumns()) this.requestUpdate();
  }

  /** 지금 그려진 열 폭을 잰다. 배치가 없는 자리(숨은 표)에서는 재지 않는다. */
  private _measureColumns(): boolean {
    const table = this.renderRoot.querySelector<HTMLElement>('.table-wrap > table');
    if (!table?.offsetWidth) return false;
    // 여는 애니메이션으로 줄여 그린 대화상자 안에서도 배치 폭을 얻는다.
    const scale = table.getBoundingClientRect().width / table.offsetWidth;
    const by = Math.abs(scale - 1) > 0.01 ? scale : 1;
    const cells = [...table.querySelectorAll<HTMLElement>(':scope > thead > tr > th')];
    const px = new Map<string, number>();
    // 1/64px 로 내린다 — 합이 자리의 폭을 소수점만큼 넘어 스크롤바가 서지 않게.
    this._columnIds().forEach((id, i) => px.set(id, Math.floor((cells[i].getBoundingClientRect().width / by) * 64) / 64));
    this._measured = { signature: this._layoutSignature(), px };
    return true;
  }

  /** `minWidth` · `maxWidth` 를 px 로. 퍼센트처럼 자리에 기대는 길이는 한계로 쓰지 않는다. */
  private _limitPx(length: number | string | undefined): number | undefined {
    if (length === undefined || !isAbsolute(length)) return undefined;
    if (typeof length === 'number') return length;
    const probe = document.createElement('div');
    probe.style.cssText = `position: absolute; visibility: hidden; width: ${cssLength(length)}`;
    this.renderRoot.append(probe);
    const px = probe.getBoundingClientRect().width;
    probe.remove();
    return px;
  }

  private _clampWidth(col: ColumnDef, width: number): number {
    const min = this._limitPx(col.minWidth) ?? MIN_RESIZE_PX;
    const max = this._limitPx(col.maxWidth) ?? Infinity;
    return Math.round(Math.max(min, Math.min(max, width)));
  }

  private _setWidth(key: string, width: number | null): void {
    const next = { ...this.columnWidths };
    if (width === null) delete next[key];
    else next[key] = width;
    this.columnWidths = next;
    this._emit('column-resize', { key, width, columnWidths: { ...next } });
  }

  /** 처음 폭으로 — 사용자가 정한 폭이 없으면 할 일이 없다. */
  private _resetWidth(key: string): void {
    if (usableWidth(this.columnWidths, key) !== undefined) this._setWidth(key, null);
  }

  private _widthOf(key: string): number {
    return usableWidth(this.columnWidths, key) ?? this._measured?.px.get(key) ?? 0;
  }

  private _onResizeStart(e: PointerEvent, col: ColumnDef): void {
    if (e.button !== 0 || !e.isPrimary || this._drag) return;
    e.preventDefault();
    if (!this._sized && !this._measureColumns()) return;
    const handle = e.currentTarget as HTMLElement;
    const { pointerId } = e;
    const outward = this._isRtl() ? -1 : 1;
    const start = this._widthOf(col.key);
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId || !this._drag) return;
      const width = this._clampWidth(col, start + (ev.clientX - this._drag.startX) * outward);
      if (ev.clientX === this._drag.startX && !this._drag.moved) return;
      this._drag.moved = true;
      this._drag.width = width;
      this._paintDrag();
    };
    const up = (ev: PointerEvent) => { if (ev.pointerId === pointerId) this._drag?.end(true); };
    const cancel = (ev: PointerEvent) => { if (ev.pointerId === pointerId) this._drag?.end(false); };
    const key = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape') return;
      // 대화상자 안의 표 — 끌기를 그만두는 Escape 가 대화상자까지 닫지 않게.
      ev.preventDefault();
      ev.stopPropagation();
      this._drag?.end(false);
    };
    const end = (commit: boolean) => {
      const drag = this._drag;
      if (!drag) return;
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      handle.removeEventListener('pointercancel', cancel);
      document.removeEventListener('keydown', key, true);
      handle.classList.remove('dragging');
      if (handle.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId);
      if (!commit) { drag.width = drag.start; this._paintDrag(); }
      this._drag = undefined;
      if (commit && drag.moved && drag.width !== drag.start) this._setWidth(drag.key, drag.width);
      else this.requestUpdate();
    };
    this._drag = { key: col.key, startX: e.clientX, start, width: start, moved: false, end };
    handle.setPointerCapture(pointerId);
    handle.classList.add('dragging');
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', cancel);
    document.addEventListener('keydown', key, true);
    this.requestUpdate();
  }

  /** 끄는 동안은 열 하나와 표의 폭만 바꾼다 — 움직일 때마다 모든 행을 다시 그리지 않는다. */
  private _paintDrag(): void {
    const drag = this._drag;
    const table = this.renderRoot.querySelector<HTMLElement>('.table-wrap > table.sized-cols');
    if (!drag || !table) return;
    const ids = this._columnIds();
    const col = table.querySelectorAll<HTMLElement>(':scope > colgroup > col')[ids.indexOf(drag.key)];
    if (!col) return;
    col.style.width = `${drag.width}px`;
    table.style.width = this._sumWidth(id => (id === drag.key ? `${drag.width}px` : this._sizedWidth(id)));
  }

  /** 열 폭 키 — 칸에서 Alt + ←/→(화면 방향) · 머리 칸에서 Delete. 처리했으면 `true`. */
  private _onResizeKey(e: KeyboardEvent, origin: EventTarget, fromCell: boolean): boolean {
    const f = this.focusedCell;
    if (!f || this.editingCell) return false;
    if (!fromCell && !(origin instanceof HTMLElement && origin.closest('th[data-cell]'))) return false;
    const col = this.columns[f.colIndex];
    if (!col || !this._isResizable(col)) return false;
    if (e.key === 'Delete' && f.rowIndex === HEADER_ROW) {
      e.preventDefault();
      this._resetWidth(col.key);
      return true;
    }
    if (!e.altKey || e.ctrlKey || e.metaKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return false;
    e.preventDefault();
    if (!this._sized && !this._measureColumns()) return true;
    const outward = (e.key === 'ArrowRight') !== this._isRtl();
    const from = this._widthOf(col.key);
    const width = this._clampWidth(col, from + (outward ? 1 : -1) * (e.shiftKey ? RESIZE_BIG_STEP : RESIZE_STEP));
    if (width !== Math.round(from)) this._setWidth(col.key, width);
    return true;
  }

  render(): TemplateResult {
    // 행 영역(.table-wrap)은 두 모양이 함께 쓴다 — 그 요소를 관찰하는 폭 측정이 모양을 바꿔도 끊기지 않게.
    return html`<div class="base" part="base">
      ${this._renderToolbar()}
      <div class="table-wrap">
        ${this._cardsActive ? this._renderCards() : html`<table role="grid" aria-label=${this.hostLabel || nothing} class=${this._sized ? 'fixed-cols sized-cols' : this._layout.fixed ? 'fixed-cols' : ''}
          .style=${this._sized ? `width: ${this._sizedTableWidth()}` : this._layout.minTableWidth ? `min-width: ${this._layout.minTableWidth}` : ''}>
          ${this._sized ? html`<colgroup>${this._columnIds().map(id => html`<col data-id=${id} .style=${`width: ${this._sizedWidth(id)}`}>`)}<col></colgroup>` : nothing}
          ${this._renderHeader()}
          <tbody>
            ${this.filterable && this.columns.some(c => c.filterable) ? this._renderFilterRow() : ''}
            ${this._renderBody()}
            ${this.addable ? this._renderNewRow() : ''}
          </tbody>
          ${this._renderFooter()}
        </table>`}
      </div>
      ${this._renderSelectionBar()}
      ${this._renderPagination()}
    </div>`;
  }

  /**
   * ⚠**두 숫자를 섞지 않는다.** 체크박스는 «이 페이지»를 켜고 끄므로 그 상태도 페이지 기준이고,
   * 라벨의 건수는 페이지를 가로지르는 **누적**이다. 종전에는 분자만 누적이고 분모가 페이지라
   * 다른 페이지의 선택분이 이 페이지의 체크 상태로 새어 나왔다 — 페이지 1을 전량 선택하고
   * 넘어가면 페이지 2에서 아무것도 고르지 않았는데 체크박스가 켜져 보였고, 그것을 끄면
   * 페이지 1의 선택이 조용히 사라졌다.
   */
  /** 건수 + 일괄 동작 — 위 툴바(다른 내용이 있을 때) 또는 표 아래 선택 막대에 선다. */
  private _renderSelection(idle: boolean): TemplateResult {
    const total = this.selectedIds.size;
    const onPage = this._selectedOnPage;
    const crossesPages = total > onPage;
    return html`
      <div class="selection-info ${idle ? 'idle' : ''}" part="selection-info">
        <span>${crossesPages
          ? messages.text('selectedAcrossPages', { count: total, onPage })
          : messages.text('selected', { count: total })}</span>
      </div>
      <span class="bulk-actions ${idle ? 'idle' : ''}" part="bulk-actions"><slot name="bulk-actions"></slot></span>
    `;
  }

  private _renderToolbar(): TemplateResult | typeof nothing {
    if (this.hideToolbar) return nothing;
    const idle = this.selectedIds.size === 0;
    return html`
      <div class="toolbar ${this._toolbarIsEmpty ? 'empty' : ''}" part="toolbar">
        ${this.selectable && !this._selectionBelow ? this._renderSelection(idle) : ''}
        <div class="toolbar-space"></div>
        <slot name="toolbar-end" @slotchange=${this._onToolbarEndSlotChange}></slot>
        ${this.addable ? html`
          <button class="btn btn-success" @click=${this._onAddRowClick}>${this.addRowLabel || messages.text('addRow')}</button>
        ` : ''}
      </div>
    `;
  }

  /** `toolbar-end` 에 무엇이 꽂혀 있는가 — 비어 있으면 툴바 줄 자체를 접는다. */
  @state() private _hasToolbarEnd = false;

  private _onToolbarEndSlotChange = (e: Event) => {
    this._hasToolbarEnd = (e.target as HTMLSlotElement).assignedNodes({ flatten: true })
      .some((n) => n.nodeType === Node.ELEMENT_NODE || (n.textContent ?? '').trim() !== '');
  };

  /**
   * 보여 줄 것이 없는 툴바는 **빈 띠**가 된다 — 선택형 표에서는 종전에 전체 선택 체크박스 하나만 든 줄이 머리글 위에 떠
   * 행의 체크박스와 x 가 어긋났다. 그 체크박스는 이제 머리글 칸에 있다(아래).
   */
  private get _toolbarIsEmpty(): boolean {
    return !this.addable && !this._hasToolbarEnd;
  }

  /**
   * 🔴**선택 말고는 툴바에 둘 것이 없는 표는 건수·일괄 동작을 표 «아래»(페이저 위)에 낸다.** 위에 두면 첫 선택이 그 줄을 열어
   * 머리와 모든 행이 33px 아래로 밀렸고(누른 체크박스가 포인터 밑에서 빠져나가 연달아 누르면 다른 행을 고른다), 줄을 미리
   * 지켜 두면 0건 동안 머리 위에 빈 띠가 섰다. 아래에서는 나타나도 행이 움직이지 않는다. 툴바에 다른 내용이 있는 표는
   * 그 줄이 이미 있으므로 위에 둔다(첫 선택이 줄을 열지 않는다).
   */
  private get _selectionBelow(): boolean {
    return this.selectable && this._toolbarIsEmpty;
  }

  private _renderSelectionBar(): TemplateResult | typeof nothing {
    if (this.hideToolbar || !this._selectionBelow || this.selectedIds.size === 0) return nothing;
    return html`<div class="selection-bar" part="selection-bar">${this._renderSelection(false)}</div>`;
  }

  /** 머리글 정렬 = `headerAlign`, 없으면 셀의 실효 정렬 — 숫자 열은 머리글과 값이 같은 가장자리에 붙어야 훑어 읽힌다. */
  private _headerAlign(col: ColumnDef) {
    return col.headerAlign ?? effectiveAlign(col);
  }

  private _headerStyle(col: ColumnDef): string {
    const align = this._headerAlign(col);
    const width = headerWidth(col);
    return [width ? `width: ${width}` : '', align !== 'start' ? `text-align: ${align}` : '']
      .filter(Boolean).join('; ');
  }

  /** The info icon beside a header label that carries `ColumnDef.description` — a glyph; the text is the `<th>`'s `aria-description`. */
  private _renderHeaderHint(col: ColumnDef): TemplateResult | typeof nothing {
    // 이 아이콘의 click 은 요소에 둔다 — 정렬 버튼 «안» 에 있어 정렬보다 먼저 멈춰야 하고(섀도 루트에서 들으면 버튼의
    // 정렬이 먼저 돈다), aria-hidden 이라 스크린리더가 «클릭 가능» 으로 읽지도 않는다.
    if (!col.description) return nothing;
    return html`<span class="header-hint" part="header-hint" aria-hidden="true"
      @pointerdown=${(e: PointerEvent) => { this._hintPointerType = e.pointerType; }}
      @click=${(e: MouseEvent) => this._onHeaderHintClick(e, e.currentTarget as HTMLElement)}>
      <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" focusable="false">
        <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm.9 10.5H7.1V7h1.8v4.5ZM8 6a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"/>
      </svg>
      <u-tooltip placement="top-start" shift>${col.description}</u-tooltip>
    </span>`;
  }

  private _hintPointerType = '';
  /** The icon whose tooltip a tap pinned open — a hover's `pointerleave` would otherwise close it at once. */
  private _pinnedHint: HTMLElement | null = null;

  private static _tooltipOf(icon: Element | null): (HTMLElement & { show(t: Element): Promise<boolean>; hide(): Promise<boolean> }) | null {
    return icon?.querySelector('u-tooltip') ?? null;
  }

  /**
   * A tap has no hover: it opens the tooltip, a second tap or a tap elsewhere closes it. A mouse click
   * arrives with the tooltip already open from the hover and must not close it. The click never reaches
   * the header's sort.
   */
  private _onHeaderHintClick = (e: MouseEvent, icon: HTMLElement): void => {
    e.stopPropagation();
    if (this._hintPointerType !== 'touch' && this._hintPointerType !== 'pen') return;
    if (this._pinnedHint === icon) {
      this._unpinHint();
      void URichTable._tooltipOf(icon)?.hide();
      return;
    }
    this._unpinHint();
    this._pinnedHint = icon;
    document.addEventListener('pointerdown', this._onHintOutsidePointerDown, true);
    void URichTable._tooltipOf(icon)?.show(icon);
  };

  private _onHintOutsidePointerDown = (e: PointerEvent): void => {
    const icon = this._pinnedHint;
    if (icon && e.composedPath().includes(icon)) return; // the icon's own tap is the click's to sort out
    this._unpinHint();
    void URichTable._tooltipOf(icon)?.hide();
  };

  private _unpinHint(): void {
    this._pinnedHint = null;
    document.removeEventListener('pointerdown', this._onHintOutsidePointerDown, true);
  }

  /** The keyboard reaching a header cell with a description opens it; a pointer press (it has hover) and a programmatic focus do not. */
  private _onHeaderHintFocus(e: FocusEvent): void {
    const th = e.currentTarget as HTMLElement;
    if (e.target !== th || !th.matches(':focus-visible')) return;
    const icon = th.querySelector('.header-hint');
    if (icon) void URichTable._tooltipOf(icon)?.show(icon);
  }

  private _onHeaderHintBlur(e: FocusEvent): void {
    const th = e.currentTarget as HTMLElement;
    if (e.relatedTarget instanceof Node && th.contains(e.relatedTarget)) return;
    const icon = th.querySelector('.header-hint');
    if (icon && icon !== this._pinnedHint) void URichTable._tooltipOf(icon)?.hide();
  }

  private _renderHeader(): TemplateResult {
    const onPage = this._selectedOnPage;
    const selectablePage = this._pageRowIds().length;
    return html`
      <thead>
        <tr>
          ${this.selectable ? html`<th class="checkbox-cell" data-cell data-row=${HEADER_ROW} data-col=${this._selectCol} tabindex=${this._isTabStop(HEADER_ROW, this._selectCol) ? '0' : '-1'} @focusin=${() => this._onCellFocus(HEADER_ROW, this._selectCol)}>
            <!-- 전체 선택은 행 체크박스와 **같은 열**에 둔다 — 체크 상태는 «이 페이지» 기준이다(툴바 주석 참조). -->
            <label class="checkbox-hit">
              <input type="checkbox" tabindex="-1"
                aria-label=${messages.text('selectAllOnPage')}
                .checked=${selectablePage > 0 && onPage === selectablePage}
                .indeterminate=${onPage > 0 && onPage < selectablePage}
                ?disabled=${selectablePage === 0}
                @change=${this._onSelectAll} />
            </label>
          </th>` : ''}
          ${this.showRowNumbers ? html`<th class="row-number-cell" .style=${`width: ${this._rowNumberWidth}`} aria-label=${messages.text('rowNumber')} data-cell data-row=${HEADER_ROW} data-col=${this._rowNumberCol} tabindex=${this._isTabStop(HEADER_ROW, this._rowNumberCol) ? '0' : '-1'} @focusin=${() => this._onCellFocus(HEADER_ROW, this._rowNumberCol)}>#</th>` : ''}
          ${this._hasExpandColumn ? html`<th class="expand-cell" data-cell data-row=${HEADER_ROW} data-col=${EXPAND_COL} tabindex=${this._isTabStop(HEADER_ROW, EXPAND_COL) ? '0' : '-1'} @focusin=${() => this._onCellFocus(HEADER_ROW, EXPAND_COL)}></th>` : ''}
          ${this.columns.map((col, colIdx) => this._folded.has(colIdx) ? nothing : html`
            <th data-cell data-row=${HEADER_ROW} data-col=${colIdx} data-col-key=${col.key} tabindex=${this._isTabStop(HEADER_ROW, colIdx) ? '0' : '-1'} @focusin=${(e: FocusEvent) => { this._onCellFocus(HEADER_ROW, colIdx); this._onHeaderHintFocus(e); }}
              class=${col.sortable ? 'sortable' : ''}
              .style=${this._headerStyle(col)}
              aria-description=${col.description ?? nothing}
              aria-keyshortcuts=${this._isResizable(col) ? 'Alt+ArrowLeft Alt+ArrowRight Delete' : nothing}
              @focusout=${(e: FocusEvent) => this._onHeaderHintBlur(e)}
              aria-sort=${col.sortable
                ? (this.sortCriteria[0]?.key === col.key ? (this.sortCriteria[0].direction === 'asc' ? 'ascending' : 'descending') : 'none')
                : nothing}>
              ${col.sortable
                // 정렬은 머리 칸을 채우는 버튼이다 — 클릭만 받는 th 는 키보드로 닿지 않았다.
                ? html`<button type="button" class="sort-button" part="sort-button" tabindex="-1"
                    .style=${this._headerAlign(col) === 'end' ? 'justify-content: flex-end' : this._headerAlign(col) === 'center' ? 'justify-content: center' : ''}
                    @click=${() => this._onSortClick(col.key)}>
                    ${col.label}${this._renderHeaderHint(col)}
                    ${this.sortCriteria[0]?.key === col.key ? html`
                      <span class="sort-indicator">${this.sortCriteria[0].direction === 'asc' ? '▲' : '▼'}</span>
                    ` : ''}
                  </button>`
                : html`${col.label}${this._renderHeaderHint(col)}`}
              ${this._isResizable(col) ? html`<span class="resize-handle" part="resize-handle" aria-hidden="true"
                @pointerdown=${(e: PointerEvent) => this._onResizeStart(e, col)}
                @dblclick=${() => this._resetWidth(col.key)}></span>` : nothing}
            </th>
          `)}
          ${this._hasActionsColumn ? html`<th class="actions-cell pinned-end ${this._hasPrimaryAction ? 'with-primary' : ''}" data-cell data-row=${HEADER_ROW} data-col=${this._actionsCol} tabindex=${this._isTabStop(HEADER_ROW, this._actionsCol) ? '0' : '-1'} @focusin=${() => this._onCellFocus(HEADER_ROW, this._actionsCol)}
            aria-label=${this.actionsLabel ? nothing : messages.text('actions')}>${this.actionsLabel || nothing}</th>` : ''}
          ${this._filler()}
        </tr>
      </thead>
    `;
  }

  private _renderFilterRow(): TemplateResult {
    return html`
      <tr class="filter-row">
        ${this.selectable ? html`<td data-cell data-row=${FILTER_ROW} data-col=${this._selectCol} tabindex=${this._isTabStop(FILTER_ROW, this._selectCol) ? '0' : '-1'} @focusin=${() => this._onCellFocus(FILTER_ROW, this._selectCol)}></td>` : ''}
        ${this.showRowNumbers ? html`<td data-cell data-row=${FILTER_ROW} data-col=${this._rowNumberCol} tabindex=${this._isTabStop(FILTER_ROW, this._rowNumberCol) ? '0' : '-1'} @focusin=${() => this._onCellFocus(FILTER_ROW, this._rowNumberCol)}></td>` : ''}
        ${this._hasExpandColumn ? html`<td data-cell data-row=${FILTER_ROW} data-col=${EXPAND_COL} tabindex=${this._isTabStop(FILTER_ROW, EXPAND_COL) ? '0' : '-1'} @focusin=${() => this._onCellFocus(FILTER_ROW, EXPAND_COL)}></td>` : ''}
        ${this.columns.map((col, colIdx) => this._folded.has(colIdx) ? nothing : html`
          <td data-cell data-row=${FILTER_ROW} data-col=${colIdx} tabindex=${this._isTabStop(FILTER_ROW, colIdx) ? '0' : '-1'} @focusin=${() => this._onCellFocus(FILTER_ROW, colIdx)}>
            ${col.filterable ? (
              col.filterType === 'select' && col.options
                ? html`<select tabindex="-1" aria-label=${messages.text('filterColumn', { col: col.label })}
                    @keydown=${this._onFilterControlKeyDown}
                    @change=${(e: Event) => this._onFilterChange(col.key, (e.target as HTMLSelectElement).value, 'equals')}>
                    <option value="">${this.filterAllLabel || messages.text('filterAll')}</option>
                    ${col.options.map(o => html`<option value=${o.value} ?selected=${this._filterText(col.key) === String(o.value)}>${o.label}</option>`)}
                  </select>`
                : html`<input tabindex="-1"
                    aria-label=${messages.text('filterColumn', { col: col.label })}
                    @keydown=${this._onFilterControlKeyDown}
                    placeholder=${this.filterPlaceholder || messages.text('filterPlaceholder')}
                    .value=${this._filterText(col.key)}
                    @compositionstart=${this._filterIme}
                    @compositionupdate=${this._filterIme}
                    @compositionend=${this._filterIme}
                    @input=${(e: Event) => {
                      if (this._filterIme.composing) return;
                      this._onFilterChange(col.key, (e.target as HTMLInputElement).value, 'text');
                    }} />`
            ) : ''}
          </td>
        `)}
        ${this._hasActionsColumn ? html`<td class="pinned-end" data-cell data-row=${FILTER_ROW} data-col=${this._actionsCol} tabindex=${this._isTabStop(FILTER_ROW, this._actionsCol) ? '0' : '-1'} @focusin=${() => this._onCellFocus(FILTER_ROW, this._actionsCol)}></td>` : ''}
        ${this._filler()}
      </tr>
    `;
  }

  /**
   * 카드 목록 — 좁은 폭의 행. 제목 열(`card: 'title'`, 없으면 첫 열) + 나머지 열의 라벨:값(`card: 'hidden'` 은 뺀다 · 값이 빈 줄도 뺀다 — `cardFieldShown`).
   * 표의 계약은 그대로: 선택 체크박스 · 행 열기(카드 클릭 · 카드에서 Enter → `row-activate`) · 행 동작 · 펼침 상세.
   * 정렬 머리 · 필터 줄은 없다 — 질의는 소스(정렬 기준 · 필터 속성)로 그대로 선다.
   */
  private _renderCards(): TemplateResult {
    if (this.loading) return html`<div class="loading-overlay">${this.loadingMessage || messages.text('loading')}</div>`;
    if (this.error) return html`<div class="error-message" role="alert">${this.error.message}</div>`;
    if (this._view.length === 0) {
      const noMatch = this.dataMode === 'client' && this.data.length > 0;
      return html`<div class="empty-message">${noMatch ? (this.noMatchingMessage || messages.text('noMatch')) : (this.emptyMessage || messages.text('empty'))}</div>`;
    }
    const visible = this.columns.filter(c => c.card !== 'hidden');
    const title = visible.find(c => c.card === 'title') ?? visible[0];
    const rest = visible.filter(c => c !== title);
    return html`<ul class="cards" part="cards" aria-label=${this.hostLabel || nothing}>
      ${this._view.map((row, rowIdx) => {
        const rowId = this._rowId(row, rowIdx);
        const isSelected = this.selectedIds.has(rowId);
        const isExpanded = this.expandedIds.has(rowId);
        const custom = this.renderCard?.(row, rowIdx);
        const group = this._groupStarts.get(rowIdx);
        const heading = group ? this._groupContent(group) : nothing;
        return html`${heading === nothing ? nothing : html`<li class="group-heading" part="group-heading">${heading}</li>`}<li class="card ${isSelected ? 'selected' : ''}" part="card" tabindex="0"
            data-row-key=${ifDefined(rowKeyOf(row, this.rowKey))}
            ${dataAttributes(this._rowAttributesOf(row))}
            ${delegate<MouseEvent>('click', (e, card) => this._onCardClick(e, rowIdx, card))}
            @keydown=${(e: KeyboardEvent) => this._onCardKeyDown(e, rowIdx)}>
          ${this.selectable ? html`<label class="checkbox-hit card-check">
            <input type="checkbox" .checked=${isSelected} ?disabled=${!this._canSelect(row)}
              aria-label=${messages.text('selectRow')}
              @change=${() => this._onRowSelect(row, rowId, rowIdx)} />
          </label>` : nothing}
          <div class="card-body">
            ${custom !== undefined ? custom : html`
              ${title ? html`<div class="card-title" part="card-title"><bdi>${this._renderCellContent(title, row[title.key], row)}</bdi></div>` : nothing}
              ${rest.length ? html`<dl class="card-fields" part="card-fields">
                ${rest.map(col => {
                  const content = this._cardFieldContent(col, row);
                  return content === undefined ? nothing
                    : html`<div class="card-field"><dt>${col.cardLabel ?? col.label}</dt><dd><bdi>${content}</bdi></dd></div>`;
                })}
              </dl>` : nothing}`}
            ${isExpanded && this.detailRenderer ? html`<div class="card-detail">${this.detailRenderer(row)}</div>` : nothing}
            ${this.rowErrors.has(rowId) ? html`<div class="row-error-cell">${this.rowErrors.get(rowId)}</div>` : nothing}
          </div>
          ${this.expandable || this._hasActionsColumn ? html`<div class="card-actions">
            ${this.expandable ? html`<button type="button" class="expand-button" aria-expanded=${isExpanded ? 'true' : 'false'}
              aria-label=${messages.text(isExpanded ? 'collapseRow' : 'expandRow')}
              @click=${() => this._onExpandToggle(row, rowId)}>${isExpanded ? '▼' : '▶'}</button>` : nothing}
            ${this._renderRowActions(row)}
          </div>` : nothing}
        </li>`;
      })}
    </ul>${this._renderCardsFooter(visible)}`;
  }

  /** 카드 클릭 = 행 열기 — 카드 안의 컨트롤(체크박스 · 단추 · 링크)을 누른 것은 그 컨트롤의 일이다. */
  private _onCardClick(e: MouseEvent, rowIdx: number, card: HTMLElement): void {
    for (const el of e.composedPath()) {
      if (el === card) break;
      if (el instanceof HTMLElement && el.matches('a, button, input, select, textarea, label, [role="button"], u-menu-button')) return;
    }
    this._fireRowActivate(rowIdx, 'click');
  }

  private _onCardKeyDown(e: KeyboardEvent, rowIdx: number): void {
    if (e.target !== e.currentTarget || e.isComposing) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      this._fireRowActivate(rowIdx, 'keyboard');
    } else if (e.key === ' ' && this.selectable) {
      e.preventDefault();
      const row = this._view[rowIdx];
      if (row && this._canSelect(row)) this._onRowSelect(row, this._rowId(row, rowIdx), rowIdx);
    }
  }

  private _renderBody(): TemplateResult | TemplateResult[] {
    if (this.loading) {
      return html`<tr><td class="state-cell" colspan=${this._colSpan()}><div class="loading-overlay">${this.loadingMessage || messages.text('loading')}</div></td></tr>`;
    }
    if (this.error) {
      return html`<tr><td class="state-cell" colspan=${this._colSpan()}><div class="error-message" role="alert">${this.error.message}</div></td></tr>`;
    }
    if (this._view.length === 0) {
      // client 모드에서 데이터는 있는데 거른 결과가 비었으면 «일치 없음» — «데이터 없음» 과 다른 다음 행동(조건 완화)을 가리킨다.
      const noMatch = this.dataMode === 'client' && this.data.length > 0;
      const text = noMatch ? (this.noMatchingMessage || messages.text('noMatch')) : (this.emptyMessage || messages.text('empty'));
      return html`<tr><td class="state-cell" colspan=${this._colSpan()}><div class="empty-message">${text}</div></td></tr>`;
    }
    const foldedFields = this._foldedFields;
    return this._view.map((row, rowIdx) => {
      const rowId = this._rowId(row, rowIdx);
      const isSelected = this.selectedIds.has(rowId);
      const isExpanded = this.expandedIds.has(rowId);
      const hasError = this.rowErrors.has(rowId);

      return html`
        ${this._renderGroupRow(rowIdx)}
        <tr class="${isSelected ? 'selected' : ''} ${hasError ? 'error' : ''} ${this.editingCell?.rowIndex === rowIdx ? 'editing' : ''}"
          data-row-key=${ifDefined(rowKeyOf(row, this.rowKey))}
          ${dataAttributes(this._rowAttributesOf(row))}>
          ${this.selectable ? html`
            <td class="checkbox-cell ${this._isFocusedCell(rowIdx, this._selectCol) ? 'focused-cell' : ''}"
              data-cell data-row=${rowIdx} data-col=${this._selectCol}
              tabindex=${this._isTabStop(rowIdx, this._selectCol) ? '0' : '-1'}
              @focusin=${() => this._onCellFocus(rowIdx, this._selectCol)}>
              <!-- ⚠라벨은 «장식»이 아니라 포인터 타깃이다 — 네이티브 체크박스는 13x13 이라
                   WCAG 2.2 SC 2.5.8 의 24px 하한에 못 미치는데, 입력 자체에 치수를 주면
                   브라우저가 체크 글리프를 함께 키워 시각이 바뀐다. 라벨을 누르면 네이티브가
                   토글해 주므로 «보이는 것은 그대로, 잡히는 영역만 24px» 이 된다.
                   ⚠체크박스는 Tab 정지점이 아니다(tabindex=-1) — 그리드는 하나의 Tab 정지점이고 이 셀은 화살표로 닿는다. -->
              <label class="checkbox-hit">
                <input type="checkbox" tabindex="-1" .checked=${isSelected}
                  ?disabled=${!this._canSelect(row)}
                  aria-label=${messages.text('selectRow')}
                  @change=${() => this._onRowSelect(row, rowId, rowIdx)}
                  @click=${(e: MouseEvent) => this._onRowBoxClick(e, rowIdx)} />
              </label>
            </td>
          ` : ''}
          ${this.showRowNumbers ? html`
            <td class="row-number-cell ${this._isFocusedCell(rowIdx, this._rowNumberCol) ? 'focused-cell' : ''}" part="row-number"
              data-cell data-row=${rowIdx} data-col=${this._rowNumberCol}
              tabindex=${this._isTabStop(rowIdx, this._rowNumberCol) ? '0' : '-1'}
              @focusin=${() => this._onCellFocus(rowIdx, this._rowNumberCol)}
              ${delegate<MouseEvent>('click', (e, cell) => this._onCellClick(e, rowIdx, this._rowNumberCol, cell))}>${this._firstRowNumber + rowIdx}</td>
          ` : ''}
          ${this._hasExpandColumn ? html`
            <td class="expand-cell ${this._isFocusedCell(rowIdx, EXPAND_COL) ? 'focused-cell' : ''}"
              data-cell data-row=${rowIdx} data-col=${EXPAND_COL}
              tabindex=${this._isTabStop(rowIdx, EXPAND_COL) ? '0' : '-1'}
              @focusin=${() => this._onCellFocus(rowIdx, EXPAND_COL)}>
              <button type="button" class="expand-button" tabindex="-1" aria-expanded=${isExpanded ? 'true' : 'false'}
                aria-label=${messages.text(isExpanded ? 'collapseRow' : 'expandRow')}
                @click=${() => this._onExpandToggle(row, rowId)}>${isExpanded ? '▼' : '▶'}</button>
            </td>
          ` : ''}
          ${this.columns.map((col, colIdx) => this._folded.has(colIdx) ? nothing : this._renderCell(row, rowIdx, col, colIdx))}
          ${this._hasActionsColumn ? html`<td class="actions-cell pinned-end ${this._hasPrimaryAction ? 'with-primary' : ''} ${this._isFocusedCell(rowIdx, this._actionsCol) ? 'focused-cell' : ''}"
            data-cell data-row=${rowIdx} data-col=${this._actionsCol}
            tabindex=${this._isTabStop(rowIdx, this._actionsCol) ? '0' : '-1'}
            @focusin=${() => this._onCellFocus(rowIdx, this._actionsCol)}
            @keydown=${this._actionsKeys}>
            ${this._renderRowActions(row, '-1')}
          </td>` : ''}
          ${this._filler()}
        </tr>
        ${isExpanded && (foldedFields.length > 0 || (this.expandable && this.detailRenderer)) ? html`
          <tr class="detail-row">
            <td colspan=${this._colSpan()}>
              ${foldedFields.length > 0 ? html`<dl class="card-fields folded-fields" part="folded-fields">
                ${foldedFields.map(col => html`<div class="card-field"><dt>${col.label}</dt><dd><bdi>${this._renderCellContent(col, row[col.key], row)}</bdi></dd></div>`)}
              </dl>` : nothing}
              ${this.expandable && this.detailRenderer ? this.detailRenderer(row) : nothing}
            </td>
          </tr>
        ` : ''}
        ${hasError ? html`
          <tr><td colspan=${this._colSpan()} class="row-error-cell">
            ${this.rowErrors.get(rowId)}
          </td></tr>
        ` : ''}
      `;
    });
  }

  /** 글자 단추가 서는 표인가 — 작업 열의 폭이 갈린다. */
  private get _hasPrimaryAction(): boolean {
    return this.rowActions?.some(a => a.primary) ?? false;
  }

  /** 어느 동작이 `primary` 를 선언했거나 `rowActionsMenu` 면 나머지는 «⋯» 로 접는다. */
  private get _foldsActions(): boolean {
    return this.rowActionsMenu || this._hasPrimaryAction;
  }

  /** 한 행의 작업 — 그 행에 있는 것(`show`)만. 접는 표는 앞세운 글자 단추 뒤에 «⋯» 메뉴(나머지 · 삭제), 접을 것이 없으면 «⋯» 도 없다. */
  private _renderRowActions(row: Record<string, unknown>, tabindex?: string) {
    const shown = (this.rowActions ?? []).filter(a => a.show?.(row) ?? true);
    if (!this._foldsActions) {
      return html`${shown.map(action => this._renderRowAction(action, row, tabindex))}
        ${this.deletable ? html`<button type="button" class="row-delete" data-action="row-delete" tabindex=${ifDefined(tabindex)} aria-label=${messages.text('deleteRow')}
          title=${messages.text('deleteRow')} @click=${() => this._onRowDelete(row)}>${DELETE_ICON}</button>` : nothing}`;
    }
    const rest = shown.filter(a => !a.primary);
    const plain = rest.filter(a => !a.danger);
    const folded = [...plain, ...rest.filter(a => a.danger)];
    return html`${shown.filter(a => a.primary).map(action => this._renderRowAction(action, row, tabindex))}
      ${folded.length || this.deletable ? html`<u-menu-button placement="bottom-end"
          @pick=${(e: CustomEvent<{ value: string }>) => this._onRowMenuPick(e, row, folded)}>
        <button type="button" slot="trigger" class="row-action row-more" part="row-more" tabindex=${ifDefined(tabindex)}
          aria-label=${messages.text('moreActions')} title=${messages.text('moreActions')}>${MORE_ICON}</button>
        ${folded.map((action, i) => {
          const disabled = action.disabled?.(row) ?? false;
          return html`${i > 0 && i === plain.length ? html`<u-divider></u-divider>` : nothing}<u-menu-item value=${String(i)}
            class=${ifDefined(action.danger ? 'danger' : undefined)} data-action=${action.event} ?disabled=${disabled}
            disabled-reason=${ifDefined(disabled ? action.disabledReason?.(row) || undefined : undefined)}>
            ${action.icon ? html`<span slot="prefix" aria-hidden="true">${action.icon}</span>` : nothing}${action.label}
          </u-menu-item>`;
        })}
        ${this.deletable ? html`${plain.length && plain.length === folded.length ? html`<u-divider></u-divider>` : nothing}
          <u-menu-item value="delete" class="danger" data-action="row-delete">${messages.text('deleteRow')}</u-menu-item>` : nothing}
      </u-menu-button>` : nothing}`;
  }

  /** 접은 동작의 고름 — 메뉴의 `pick` 은 표의 것이 아니다. 밖에는 그 동작의 이벤트만 낸다. */
  private _onRowMenuPick(e: CustomEvent<{ value: string }>, row: Record<string, unknown>, folded: RowAction[]): void {
    e.stopPropagation();
    if (e.detail.value === 'delete') {
      this._onRowDelete(row);
      return;
    }
    const action = folded[Number(e.detail.value)];
    if (action) this._onRowAction(action, row);
  }

  /**
   * 행 작업 단추 하나. 막힌 동작은 네이티브 `disabled` 가 아니라 `aria-disabled` — 격자의 화살표 이동과 이유 도움말이
   * 닿아야 한다. 이유가 있으면 단추를 감싼 상자에 도움말(이름 + 이유)을 건다.
   */
  private _renderRowAction(action: RowAction, row: Record<string, unknown>, tabindex?: string): TemplateResult {
    const disabled = action.disabled?.(row) ?? false;
    const reason = disabled ? action.disabledReason?.(row) || undefined : undefined;
    const text = this._foldsActions;
    const button = html`<button type="button" class="row-action${text ? ' row-primary' : ''}${action.danger ? ' danger' : ''}"
      data-action=${action.event} tabindex=${ifDefined(tabindex)}
      title=${ifDefined(reason || text ? undefined : action.label)} aria-label=${action.label}
      aria-disabled=${ifDefined(disabled ? 'true' : undefined)} aria-description=${ifDefined(reason)}
      @click=${() => this._onRowAction(action, row)}>${text ? action.label : action.icon ?? action.label.charAt(0)}</button>`;
    return reason
      ? html`<span class="action-slot">${button}<u-tooltip strategy="fixed" placement="top" shift><div>${action.label}</div><div>${reason}</div></u-tooltip></span>`
      : button;
  }

  private _renderCell(
    row: Record<string, unknown>,
    rowIdx: number,
    col: ColumnDef,
    colIdx: number
  ): TemplateResult {
    const isEditing = this.editingCell?.rowIndex === rowIdx && this.editingCell?.colIndex === colIdx;
    const isFocused = this.focusedCell?.rowIndex === rowIdx && this.focusedCell?.colIndex === colIdx;
    const value = row[col.key];

    if (isEditing && this._isCellEditable(col, row)) {
      const stored = this.validationErrors.get(this._errorKey(row, rowIdx, colIdx));
      const validationError = typeof stored === 'function' ? stored() : stored;
      if (col.type === 'select' && col.options) {
        const shown = String(value ?? '');
        return html`
          <td data-col-key=${col.key}>
            <select class="cell-edit-input ${validationError ? 'invalid' : ''}" aria-label=${col.label}
              aria-invalid=${validationError ? 'true' : nothing}
              @change=${this._onSelectEditorChange}
              @keydown=${this._onEditKeyDown}
              @blur=${() => this._onEditorBlur(rowIdx, colIdx)}>
              <!-- A value no option holds shows nothing chosen: otherwise the first option looks chosen and picking it is no change. -->
              ${col.options.some(o => o.value === shown) ? nothing : html`<option value=${shown} selected disabled hidden></option>`}
              ${col.options.map(o => html`<option value=${o.value} ?selected=${o.value === shown}>${o.label}</option>`)}
            </select>
            ${validationError ? html`<div class="validation-error">${validationError}</div>` : ''}
          </td>
        `;
      }
      if (col.type === 'date') {
        // `u-date-picker`, not the native date input: that one shows the browser's UI language
        // (`10/02/2026` in an English browser). The picker's text box reads and shows `YYYY-MM-DD`
        // with a calendar beside it; its value is the same ISO day string the native input gave.
        return html`
          <td data-col-key=${col.key}>
            <u-date-picker class="cell-edit-input ${validationError ? 'invalid' : ''}" size="sm" aria-label=${col.label}
              .value=${/^\d{4}-\d{2}-\d{2}$/.test(this.editValue) ? this.editValue : ''}
              @change=${this._onDateEditorChange}
              @keydown=${this._onEditKeyDown}
              @blur=${() => this._onEditorBlur(rowIdx, colIdx)}></u-date-picker>
            ${validationError ? html`<div class="validation-error">${validationError}</div>` : ''}
          </td>
        `;
      }
      return html`
        <td data-col-key=${col.key}>
          <!-- 편집기의 이름은 그 열의 머리글이다(그리드 셀의 이름이 그것이듯) — 이름이 없으면 «편집 상자» 만 들린다. -->
          <input class="cell-edit-input ${validationError ? 'invalid' : ''}" aria-label=${col.label}
            aria-invalid=${validationError ? 'true' : nothing}
            type=${col.type === 'number' ? 'number' : 'text'}
            .value=${this.editValue}
            @input=${(e: Event) => this.editValue = (e.target as HTMLInputElement).value}
            @keydown=${this._onEditKeyDown}
            @blur=${() => this._onEditorBlur(rowIdx, colIdx)} />
          ${validationError ? html`<div class="validation-error">${validationError}</div>` : ''}
        </td>
      `;
    }

    return html`
      <td class=${isFocused ? 'focused-cell' : ''}
        data-col-key=${col.key}
        data-cell
        data-row=${rowIdx}
        data-col=${colIdx}
        tabindex=${this._isTabStop(rowIdx, colIdx) ? '0' : '-1'}
        .style=${effectiveAlign(col) !== 'start' ? `text-align: ${effectiveAlign(col)}` : ''}
        @focus=${() => this._onCellFocus(rowIdx, colIdx)}
        ${delegate<MouseEvent>('click', (e, td) => this._onCellClick(e, rowIdx, colIdx, td))}
        aria-readonly=${this._isCellEditable(col, row) ? nothing : 'true'}
        @dblclick=${() => this._isCellEditable(col, row) && this._onCellDblClick(rowIdx, colIdx, value)}>
        <bdi>${this._renderCellContent(col, value, row)}</bdi>
      </td>
    `;
  }

  private _renderCellContent(col: ColumnDef, value: unknown, row: Record<string, unknown>): TemplateResult | string {
    if (col.render) {
      const result = col.render(value, row);
      if (typeof result === 'string') return result;
      // HTMLElement — ref 디렉티브로 삽입
      // 그 노드를 그대로 자식 자리에 둔다. 감싸개를 매번 새로 만들면 같은 노드가 다시 그릴 때마다 새 감싸개로 옮겨져 눌린 대상이
      // 문서에서 떼어지고 브라우저가 그 `click` 을 내지 않는다(React 래퍼의 뿌리 컨테이너도 이 길이다).
      if (result instanceof HTMLElement) return html`${result}`;
      if (isTemplateResult(result)) return result;
      if (result === nothing || result === null || result === undefined) return '';
      return String(value ?? '');
    }
    if (col.type === 'badge' && col.badgeColors) {
      const color = col.badgeColors[String(value)] ?? '#f3f4f6';
      return html`<span class="badge" .style=${`background:${color}`}>${this._getOptionLabel(col, value)}</span>`;
    }
    if (col.type === 'select' && col.options) {
      return this._getOptionLabel(col, value);
    }
    if (col.type === 'number' && value != null) {
      return Number(value).toLocaleString();
    }
    return String(value ?? '');
  }

  private _renderNewRow(): TemplateResult {
    return html`
      <tr class="new-row">
        ${this.selectable ? html`<td class="checkbox-cell"><span class="new-row-marker">+</span></td>` : ''}
        ${this.showRowNumbers ? html`<td></td>` : ''}
        ${this._hasExpandColumn ? html`<td></td>` : ''}
        ${this.columns.map((col, colIdx) => this._folded.has(colIdx) ? nothing : html`
          <td>
            ${col.editable !== false ? html`
              <input class=${col.type === 'number' ? 'numeric' : nothing} placeholder=${col.label} aria-label=${messages.text('newRowColumn', { col: col.label })}
                data-new-col=${colIdx}
                @keydown=${this._onNewRowKeyDown}
                @focus=${this._onNewRowFocus} />
            ` : html`<span></span>`}
          </td>
        `)}
        ${this._hasActionsColumn ? html`<td class="pinned-end"></td>` : ''}
        ${this._filler()}
      </tr>
    `;
  }

  private _rowAttributesOf(row: Record<string, unknown>): Record<string, string> | undefined {
    if (!this.rowAttributes) return undefined;
    let given: Record<string, string>;
    try {
      given = this.rowAttributes(row) ?? {};
    } catch (e) {
      console.warn('[@iyulab/data-components] u-rich-table: rowAttributes threw:', e);
      return undefined;
    }
    const out: Record<string, string> = {};
    for (const [name, value] of Object.entries(given)) {
      if (!/^data-[a-z0-9-]+$/.test(name) || name === 'data-row-key' || RESERVED_CELL_ATTRIBUTES.has(name)) {
        warnRowAttribute(name);
        continue;
      }
      if (value !== undefined && value !== null) out[name] = String(value);
    }
    return out;
  }

  /**
   * A card line's content, or `undefined` when the line is left out: `card: 'always'` keeps it; a column with a
   * `render` is empty when the render returns nothing (`nothing` · `null` · `undefined` · blank text); otherwise the
   * value is empty when it is `null` · `undefined` · blank text · an empty array.
   */
  private _cardFieldContent(col: ColumnDef, row: Record<string, unknown>): TemplateResult | string | HTMLElement | undefined {
    const value = row[col.key];
    const always = col.card === 'always';
    if (col.render) {
      const result = col.render(value, row);
      if (!always && isEmptyCardValue(result)) return undefined;
      if (result instanceof HTMLElement) return result;
      if (typeof result === 'string' || isTemplateResult(result)) return result;
      return '';
    }
    if (!always && isEmptyCardValue(value)) return undefined;
    return this._renderCellContent(col, value, row);
  }

  private _renderPagination(): TemplateResult | typeof nothing {
    if (this.hidePagination) return nothing;
    const total = this.dataMode === 'client' ? this._viewTotal : this.totalCount;
    if (total <= 0) return nothing;
    if (this.unpaged) {
      return html`<div class="count-summary" part="count-summary">${messages.text('totalCount', { total: total.toLocaleString() })}</div>`;
    }
    // 이름은 표의 것 — 한 화면의 표 둘이 서로 다른 랜드마크가 되게(«<이름> pagination»).
    const label = this.hostLabel ? messages.text('paginationOf', { name: this.hostLabel }) : messages.text('pagination');
    return html`
      <u-pagination class="pagination" size="sm"
        .page=${this.page} .pageSize=${this.pageSize} .totalCount=${total} .pageSizes=${this.pageSizes}
        .label=${label}
        .formatRange=${(start: number, end: number, all: number) => this.pageInfoFormatter(all, start, end)}
        @page-change=${this._onPagerChange}></u-pagination>
    `;
  }

  /**
   * 안쪽 페이저의 `page-change` 는 이 표의 것으로 바꿔 낸다 — 안쪽 것은 섀도를 넘어 호스트에서 한 번 더 보이면 안 되고
   * (같은 이름 둘), 페이지 상태의 주인은 표다(클라이언트 모드는 스스로, 서버 모드는 소비자가 `page` 를 준다).
   */
  private _onPagerChange = (e: CustomEvent<PageChangeDetail>) => {
    e.stopPropagation();
    e.preventDefault();
    const { page, pageSize } = e.detail;
    if (pageSize !== this.pageSize) this._onPageSizeChange(pageSize);
    else this._onPageChange(page);
  };

  // --- Event Handlers ---
  /**
   * 전체선택 체크박스 — 범위는 **현재 페이지**다(합집합/차집합, 치환이 아니다).
   * 종전에는 켤 때 `new Set(현재 페이지)` 로 **치환**하고 끌 때 `new Set()` 으로 **전역 소거**해서,
   * 어느 쪽이든 다른 페이지의 선택분이 함께 날아갔다. 전역 소거가 필요하면 {@link clearSelection}.
   *
   * ## 왜 `select-all` 을 따로 내보내는가
   *
   * `selection-change` 만으로는 *"사용자가 세 행을 골랐다"* 와 *"사용자가 전체선택을 눌렀다"* 가
   * 구분되지 않는다. 서버 페이징에서 그 구분은 앱에 필요하다 — 전체선택을 누른 순간이
   * *"이 조건에 맞는 N건 전부"* 를 제안할 자리이기 때문이다.
   *
   * ⚠**`scope: 'page' | 'all'` 필드는 두지 않았다.** 이 컴포넌트는 `'all'` 을 **낼 수 없다** —
   * 다른 페이지의 행을 갖고 있지 않고, 서버 페이징에서 «전역 전체선택»은 id 목록이 아니라
   * **조회 조건**이라 컴포넌트가 표현할 수 있는 것이 아니다. 값이 하나뿐인 유니온은
   * *"라이브러리가 모르는 개념을 아는 척하는"* 필드가 된다. ⇒ 컴포넌트는 **의도만** 알리고
   * 전역 해석은 앱이 한다.
   */
  private _onSelectAll(e: Event): void {
    const checked = (e.target as HTMLInputElement).checked;
    const pageIds = this._pageRowIds();
    const next = new Set(this.selectedIds);
    for (const id of pageIds) {
      if (checked) next.add(id);
      else next.delete(id);
    }
    this.selectedIds = next;
    this._fireSelectionChange();
    // 의도를 따로 알린다 — 아래 주석 참조.
    this._emit('select-all', { checked, pageRowIds: pageIds });
  }

  private _onRowSelect(row: Record<string, unknown> | undefined, rowId: string, rowIdx?: number): void {
    if (!this._canSelect(row)) return;
    if (rowIdx !== undefined) this._lastSelectedIndex = rowIdx;
    const next = new Set(this.selectedIds);
    if (next.has(rowId)) next.delete(rowId);
    else next.add(rowId);
    this.selectedIds = next;
    this._fireSelectionChange();
  }

  private _lastSelectedIndex = -1;

  /**
   * 행 체크박스의 Shift 클릭은 «여기까지 범위» 다 — 범위를 담고 체크박스의 기본 토글을 막는다. 막지 않으면 클릭 뒤에 오는
   * `change` 가 방금 범위에 담긴 그 행을 다시 해제해, 범위의 끝 행이 늘 빠졌다. 기준점이 없으면 평소의 토글이다.
   */
  private _onRowBoxClick(e: MouseEvent, rowIdx: number): void {
    if (!e.shiftKey || this._lastSelectedIndex < 0) return;
    e.preventDefault();
    this._onShiftSelect(rowIdx);
  }

  private _onShiftSelect(rowIdx: number): void {
    if (this._lastSelectedIndex < 0) return;
    const start = Math.min(this._lastSelectedIndex, rowIdx);
    const end = Math.max(this._lastSelectedIndex, rowIdx);
    const next = new Set(this.selectedIds);
    for (let i = start; i <= end; i++) {
      if (this._canSelect(this._view[i])) next.add(this._rowId(this._view[i], i));
    }
    this.selectedIds = next;
    this._fireSelectionChange();
  }

  private _onSortClick(field: string): void {
    // 오름 → 내림 → 없음. detail 은 소스(`setSort`)가 그대로 받는 `criteria` 다.
    const current = this.sortCriteria[0];
    this.sortCriteria = current?.key !== field
      ? [{ key: field, direction: 'asc' }]
      : current.direction === 'asc' ? [{ key: field, direction: 'desc' }] : [];
    this._emit('sort-change', { criteria: this.sortCriteria });
  }

  /**
   * 열 필터 칸의 IME 조합. 조합 중인 음절(«서울» 의 가는 길 «ㅅ» · «성»)로 거르면 찾는 행을 숨기고, 그 조건이
   * `filter-change` 로 바깥(서버 모드의 질의)에 나간다 — 거르기는 조합이 끝날 때 확정 글자로 한다.
   */
  private readonly _filterIme = new CompositionTracker(replayInput);

  /** 필터 칸이 보일 글자 — 모델의 값(없으면 빈 칸). */
  private _filterText(field: string): string {
    const value = this._filters[field]?.value;
    return value === undefined || value === null ? '' : String(value);
  }

  private _onFilterChange(field: string, value: string, kind: 'text' | 'equals'): void {
    const { [field]: _, ...rest } = this._filters;
    const model: RichTableFilterModel = kind === 'text' ? { type: 'text', mode: 'contains', value } : { type: 'equals', value };
    this._filters = value ? { ...rest, [field]: model } : rest;
    // 새 조건은 첫 페이지부터 — 결과가 줄었는데 4쪽에 남는 것이 이 자리의 흔한 버그다.
    if (this.dataMode === 'client') this.page = 0;
    const detail = { keys: Object.keys(this._filters), filters: this.filters };
    this._emit('filter-change', this.dataMode === 'client' ? { ...detail, filteredCount: this.filteredRowCount } : detail);
  }

  /**
   * Roving tabindex (WAI-ARIA APG grid): the grid is one Tab stop — the focused cell, or the first
   * cell before any — and arrow keys move DOM focus between cells, so the keyboard model below is
   * reachable from the keyboard and not only from a control inside the table.
   */
  private _isTabStop(rowIdx: number, colIdx: number): boolean {
    const f = this.focusedCell;
    const inView = f && f.rowIndex >= this._topRow && f.rowIndex < this._view.length
      && f.colIndex >= this._firstCol && f.colIndex <= this._lastCol && !this._folded.has(f.colIndex);
    if (inView) return f.rowIndex === rowIdx && f.colIndex === colIdx;
    // 처음 들어올 때: 본문 첫 행 첫 데이터 칸(종전 그대로) — 본문이 비면 머리 줄 첫 칸이 그리드의 Tab 정지점이다.
    return this._view.length > 0 ? rowIdx === 0 && colIdx === this._firstDataCol : rowIdx === HEADER_ROW && colIdx === (this._firstCol < 0 ? this._firstCol : this._firstDataCol);
  }

  /** 셀 이동이 닿는 가장 위 행 — 머리 줄. 필터 줄은 그려질 때만 그 아래 행이다. */
  private get _topRow(): number { return HEADER_ROW; }
  private get _hasFilterRow(): boolean { return this.filterable && this.columns.some(c => c.filterable); }

  /**
   * 필터 입력 안의 키 — ←/→ · 글자 · Space 는 입력의 것이다. Escape 는 칸으로 나오고, 글자 입력 칸의 ↑/↓ 는 줄을 옮긴다
   * (select 의 ↑/↓ 는 값을 바꾸는 네이티브 키라 두고, Escape 로 나온다).
   */
  private _onFilterControlKeyDown = (e: KeyboardEvent): void => {
    const control = e.currentTarget as HTMLElement;
    const cell = control.closest<HTMLElement>('td[data-cell]');
    if (!cell) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      cell.focus();
    } else if (control instanceof HTMLInputElement && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      e.stopPropagation();
      this._moveFocus(0, e.key === 'ArrowDown' ? 1 : -1);
    }
  };

  private _isFocusedCell(rowIdx: number, colIdx: number): boolean {
    return this.focusedCell?.rowIndex === rowIdx && this.focusedCell.colIndex === colIdx;
  }

  /*
   * 셀 이동이 닿는 열 — 데이터 열은 `0..columns.length-1` 그대로 두고(편집·복사·검증이 그 번호를 쓴다),
   * 앞쪽 제어 열(선택 · 펼침)은 음수, 행 동작 열은 `columns.length` 다. APG Grid: 셀 안의 위젯은 Tab 정지점이
   * 아니라 셀 이동으로 닿는다 — 선택 체크박스가 행마다 Tab 정지점이면 25행 표 하나를 지나는 데 Tab 이 27번 든다.
   */
  private get _firstCol(): number { return -((this.selectable ? 1 : 0) + (this.showRowNumbers ? 1 : 0) + (this._hasExpandColumn ? 1 : 0)); }
  /** 행 번호 열 — 펼침 열(`EXPAND_COL`) 앞, 선택 열 뒤. */
  private get _rowNumberCol(): number { return this._hasExpandColumn ? EXPAND_COL - 1 : -1; }
  /** 접히지 않은 첫 데이터 열. */
  private get _firstDataCol(): number {
    let i = 0;
    while (this._folded.has(i)) i++;
    return i;
  }
  /** 셀 이동이 닿는 열 번호 — 읽는 순서, 접힌 열은 뺀다. */
  private get _colOrder(): number[] {
    const out: number[] = [];
    for (let c = this._firstCol; c <= this._lastCol; c++) if (!this._folded.has(c)) out.push(c);
    return out;
  }
  private get _selectCol(): number { return this._firstCol; }
  private get _actionsCol(): number { return this.columns.length; }
  private get _lastCol(): number { return this.columns.length - 1 + (this._hasActionsColumn ? 1 : 0); }

  /**
   * 행 동작 셀 안: ←/→ 는 버튼 사이, ↑/↓ 는 위아래 행의 같은 셀, Escape 는 셀로. 셀 자체에서의 Enter 는
   * 첫 버튼으로 들어간다(`_onGlobalKeyDown`). 버튼의 Enter/Space 는 버튼 자신의 것이다.
   */
  /**
   * 작업 칸의 키는 칸이 먼저 받는다(capture) — «⋯» 단추의 ↑↓ 는 다른 단추와 같이 격자의 행 이동이고, 메뉴 단추가
   * 같은 키로 메뉴까지 열지 않는다(여는 것은 Enter · Space).
   */
  private readonly _actionsKeys = { capture: true, handleEvent: (e: KeyboardEvent) => this._onActionsKeyDown(e) };

  private _onActionsKeyDown = (e: KeyboardEvent): void => {
    const origin = e.composedPath()[0];
    if (!(origin instanceof HTMLButtonElement)) return;
    const cell = origin.closest('td')!;
    const buttons = [...cell.querySelectorAll<HTMLButtonElement>('button')];
    const i = buttons.indexOf(origin);
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      // 화면 방향 — RTL 은 왼쪽 키가 다음 단추.
      const forward = (e.key === 'ArrowRight') !== this._isRtl();
      buttons[Math.max(0, Math.min(buttons.length - 1, i + (forward ? 1 : -1)))]?.focus();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      e.stopPropagation();
      this._moveFocus(0, e.key === 'ArrowDown' ? 1 : -1);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cell.focus();
    }
  };

  /** Tab or a click put DOM focus on a cell — it is the focused cell. */
  private _onCellFocus(rowIdx: number, colIdx: number): void {
    if (this.focusedCell?.rowIndex === rowIdx && this.focusedCell.colIndex === colIdx) return;
    // 포인터가 눌려 있는 동안의 포커스(누른 자리의 `td` 가 받는다)는 떼고 난 뒤에 상태로 옮긴다 — 지금 다시 그리면 셀이 돌려준
    // 노드가 새로 만들어져 눌린 대상이 문서에서 떼어지고 브라우저가 `click` 을 내지 않는다(클릭이 행을 열지 못한다).
    if (this._pointerDown) {
      this._pendingFocus = { rowIndex: rowIdx, colIndex: colIdx };
      return;
    }
    this.focusedCell = { rowIndex: rowIdx, colIndex: colIdx };
  }

  /** 포인터가 눌려 있는가(표 안에서 누르기 시작해 아직 떼지 않았다) · 그 사이 받은 셀 포커스. */
  private _pointerDown = false;
  private _pendingFocus: { rowIndex: number; colIndex: number } | null = null;

  private _onPointerDown = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    this._pointerDown = true;
  };

  /** 뗀 뒤: `click` 은 같은 입력의 뒤에 오므로 한 틱 미루고, 그때까지 `click` 이 정하지 못한 포커스를 상태로 옮긴다. */
  private _onPointerEnd = (): void => {
    if (!this._pointerDown) return;
    this._pointerDown = false;
    setTimeout(() => {
      const pending = this._pendingFocus;
      this._pendingFocus = null;
      if (pending && !this._pointerDown) this.focusedCell = pending;
    }, 0);
  };

  /** After the next render, move DOM focus to the focused cell (a key moved it, or an edit ended by key). */
  private _focusCellAfterUpdate = false;

  private _focusFocusedCell(): void {
    const f = this.focusedCell;
    if (!f) return;
    this.shadowRoot?.querySelector<HTMLElement>(`[data-cell][data-row="${f.rowIndex}"][data-col="${f.colIndex}"]`)?.focus();
  }

  private _onCellClick(e: MouseEvent, rowIdx: number, colIdx: number, cell: HTMLElement): void {
    this.focusedCell = { rowIndex: rowIdx, colIndex: colIdx };
    this._lastSelectedIndex = rowIdx;
    // A control the cell renders (a link, a Delete button, a field) owns its own click — not "open this row".
    if (isFromControl(e, cell)) return;
    this._fireRowActivate(rowIdx, 'click');
  }

  /**
   * 「선택」(체크박스)과 별개로 「보고 있는 행」을 앱에 알린다. 셀 단일 클릭은
   * `editable` 열에서도 편집에 들어가지 않으므로(dblclick만 진입) 항상 안전하게 낼 수 있다.
   * 키보드 경로(Enter)는 `editable` 열에서 이미 편집 진입 신호이므로 그 경우는 내지 않는다.
   */
  private _fireRowActivate(rowIdx: number, via: 'click' | 'keyboard'): void {
    const row = this._view[rowIdx];
    if (!row) return;
    this._emit('row-activate', { row, id: this._rowId(row, rowIdx), via });
  }

  private _onCellDblClick(rowIdx: number, colIdx: number, value: unknown): void {
    this.editingCell = { rowIndex: rowIdx, colIndex: colIdx };
    const editedRow = this._view[rowIdx];
    this._editingRowId = editedRow ? this._rowId(editedRow, rowIdx) : null;
    this.focusedCell = { rowIndex: rowIdx, colIndex: colIdx };
    this.editValue = String(value ?? '');
    this.requestUpdate();
    requestAnimationFrame(async () => {
      const input = this.shadowRoot?.querySelector('.cell-edit-input') as HTMLInputElement | null;
      if (input?.localName === 'u-date-picker') {
        // 커스텀 엘리먼트는 자기 갱신 뒤에야 텍스트 상자가 있다 — 그다음 초점·전체 선택(입력한 키가 값을 바꾸게).
        const picker = input as unknown as HTMLElement & { updateComplete: Promise<unknown> };
        await picker.updateComplete;
        picker.focus();
        picker.shadowRoot?.querySelector<HTMLInputElement>('[part~="input"]')?.select();
        return;
      }
      input?.focus();
      // `<select>` 편집기에는 전체 선택이 없다.
      if (input instanceof HTMLInputElement) input.select();
    });
  }

  /**
   * 날짜 편집기의 `change` — 값을 받아 두고, 달력에서 고른 것이면 확정한다.
   *
   * 확정을 «다음 틱» 으로 미루는 이유: 텍스트 상자의 Enter 도 피커 안에서 먼저 `change` 를 낸 뒤
   * 이 셀의 keydown(확정 + 아래 행으로 이동)에 닿는다. 그 경우 미룬 확정이 돌 때는 편집 셀이 이미
   * 바뀌어 있으므로(새 객체) 아무것도 하지 않는다 — 남는 것은 키 없이 난 변경(달력에서 날짜 고르기)뿐이다.
   */
  private _onDateEditorChange = (e: Event): void => {
    this.editValue = (e.target as HTMLElement & { value?: string }).value ?? '';
    const cell = this.editingCell;
    setTimeout(() => {
      if (this.editingCell === cell) this._onCellEditConfirm();
    });
  };

  /** The select editor's `change` — the chosen option becomes the edited value, then the edit is confirmed. */
  private _onSelectEditorChange = (e: Event): void => {
    this.editValue = (e.target as HTMLSelectElement).value;
    this._onCellEditConfirm();
  };

  private _onEditKeyDown(e: KeyboardEvent): void {
    // IME 조합 중인 키(한국어 등)는 입력기의 것이다 — 조합을 확정하는 Enter 로 확정·이동·제출하지 않는다.
    if (isImeComposing(e)) return;
    // 날짜 편집기의 달력은 자기 키를 갖는다 — 달력 안의 Enter 는 고르기, 달력이 열린 동안의 Escape 는
    // 달력 닫기다(문서 수준 오버레이 층이 닫는다). 고른 날짜는 `change` 로 확정된다.
    const editor = e.currentTarget as Element | null;
    if (editor?.localName === 'u-date-picker') {
      const inCalendar = e.composedPath().some(n => n instanceof Element && n.part?.contains('popover'));
      if (inCalendar || (e.key === 'Escape' && calendarOpen(editor))) return;
    }
    if (e.key === 'Enter' || e.key === 'Tab') {
      // 이동의 기준은 «확정 전» 셀이다 — 확정이 성공하면 편집 셀이 비고, 검증에 걸리면 그대로 남아
      // 그 셀에서 오류를 고치게 한다(이동하지 않는다).
      const from = this.editingCell;
      // 편집할 다음 칸이 없는 Tab(마지막 칸의 Tab · 첫 칸의 Shift+Tab)은 표를 떠난다 — 기본 동작을 막지 않는다.
      // 편집 중인 칸은 Tab 정지점이 아니므로 브라우저가 표 밖의 이웃으로 옮기고, 편집기의 blur 가 확정한다
      // (SC 2.1.2 · 형제 그리드와 같은 모델). ⚠여기서 확정하면 안 된다 — 다시 그리기(마이크로태스크)가 브라우저의
      // 기본 동작보다 먼저 돌아 그 칸이 Tab 정지점으로 돌아오고, Tab 이 그 칸에 떨어진다(실측).
      // 종전에는 같은 칸을 다시 열어, Escape 를 먼저 누르지 않으면 벗어날 수 없었다.
      if (e.key === 'Tab' && from && !this._nextEditableCell(from, e.shiftKey)) return;
      e.preventDefault();
      this._onCellEditConfirm();
      if (!from || this.editingCell) return;
      // The editor leaves the DOM with focus in it — the cell takes focus back unless another edit opens.
      this._focusCellAfterUpdate = true;
      if (e.key === 'Tab') {
        this._moveToNextEditableCell(from, e.shiftKey);
      } else if (from.rowIndex < this._view.length - 1) {
        // 다음 행으로 이동
        const nextRow = from.rowIndex + 1;
        this._onCellDblClick(nextRow, from.colIndex, this._view[nextRow][this.columns[from.colIndex].key]);
      }
    } else if (e.key === 'Escape') {
      this.editingCell = null;
      this.editValue = '';
      this._focusCellAfterUpdate = true;
    }
  }

  /**
   * 편집기를 떠나면 확정한다 — 단 «그 편집기의 셀» 이 아직 편집 중일 때만. Enter/Tab 으로 다음 셀로
   * 옮기면 앞 편집기가 DOM 에서 빠지며 blur 를 내는데, 그것이 이미 열린 다음 셀의 편집을 확정해 닫으면 안 된다.
   */
  private _onEditorBlur(rowIdx: number, colIdx: number): void {
    if (this.editingCell?.rowIndex !== rowIdx || this.editingCell.colIndex !== colIdx) return;
    this._onCellEditConfirm();
  }

  private _onCellEditConfirm(): void {
    if (!this.editingCell) return;
    const { rowIndex, colIndex } = this.editingCell;
    const col = this.columns[colIndex];
    const row = this._view[rowIndex];
    const oldValue = row[col.key];
    let newValue: unknown = this.editValue;

    if (col.type === 'number') newValue = Number(newValue);

    // 날짜가 아닌 텍스트 — 피커는 값을 비우고 badInput 을 알린다. 비운 값으로 덮어쓰지 않고 편집을 잇는다.
    if (col.type === 'date') {
      const picker = this.shadowRoot?.querySelector('u-date-picker.cell-edit-input') as
        (HTMLElement & { validity?: ValidityState; validationMessage?: string }) | null;
      if (picker?.validity?.badInput) {
        this.validationErrors = new Map(this.validationErrors)
          .set(this._errorKey(row, rowIndex, colIndex), () => picker.validationMessage || Locale.getValue('valueMissing'));
        return;
      }
    }

    // 빈 칸을 빈 채로 두고 나간 것은 변경이 아니다(`null`/`undefined` 셀의 편집 상자는 '' 로 시작한다).
    // select 편집기의 값은 글자다 — 처음 값의 글자 그대로면 고른 것이 없는 것이다(숫자·불리언 셀을 글자로 바꿔 알리지 않는다).
    const untouched = col.type === 'select' && newValue === String(oldValue ?? '');
    if (untouched || (newValue === '' && (oldValue == null || oldValue === ''))) {
      this.editingCell = null;
      this.editValue = '';
      return;
    }

    // Validation
    if (col.required && !newValue && newValue !== 0) {
      this.validationErrors = new Map(this.validationErrors).set(this._errorKey(row, rowIndex, colIndex), () => Locale.getValue('valueMissing'));
      return;
    }
    if (col.validator) {
      const error = col.validator(newValue, row);
      if (error) {
        this.validationErrors = new Map(this.validationErrors).set(this._errorKey(row, rowIndex, colIndex), error);
        return;
      }
    }

    // Clear validation
    const nextErrors = new Map(this.validationErrors);
    nextErrors.delete(this._errorKey(row, rowIndex, colIndex));
    this.validationErrors = nextErrors;

    if (newValue !== oldValue) {
      this._emit('row-update', { row, field: col.key, value: newValue, oldValue });
    }

    this.editingCell = null;
    this.editValue = '';
  }

  private _onExpandToggle(row: Record<string, unknown>, rowId: string): void {
    const next = new Set(this.expandedIds);
    const expanded = !next.has(rowId);
    if (expanded) next.add(rowId);
    else next.delete(rowId);
    this.expandedIds = next;
    this._emit('row-expand', { row, expanded });
  }

  private _onAddRowClick(): void {
    // 새 행 입력란으로 포커스
    const input = this.shadowRoot?.querySelector('.new-row input') as HTMLInputElement;
    input?.focus();
  }

  private _onNewRowFocus(): void {
    // 새 행 활성화 표시
  }

  private _onNewRowKeyDown(e: KeyboardEvent): void {
    // IME 조합 중인 키(한국어 등)는 입력기의 것이다 — 조합을 확정하는 Enter 로 확정·이동·제출하지 않는다.
    if (isImeComposing(e)) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      const inputs = Array.from(this.shadowRoot?.querySelectorAll('.new-row input') ?? []) as HTMLInputElement[];
      const newRow: Record<string, unknown> = {};
      // 입력의 열은 자기가 안다(`data-new-col`) — 값을 받지 않는 열은 입력이 없어 순서가 열 번호와 어긋난다.
      for (const input of inputs) {
        const col = this.columns[Number(input.dataset.newCol)];
        newRow[col.key] = col.type === 'number' ? Number(input.value) : input.value;
      }

      this._emit('row-create', { row: newRow });

      // 입력 초기화
      inputs.forEach(input => input.value = '');
      inputs[0]?.focus();
    } else if (e.key === 'Tab' && !e.shiftKey) {
      // 마지막 입력이면 Enter와 동일
      if (e.target === [...this.renderRoot.querySelectorAll('.new-row input')].pop()) {
        e.preventDefault();
        this._onNewRowKeyDown(new KeyboardEvent('keydown', { key: 'Enter' }));
      }
    }
  }

  private _onRowDelete(row: Record<string, unknown>): void {
    this._emit('row-delete', { row });
  }

  private _onRowAction(action: RowAction, row: Record<string, unknown>): void {
    if (action.disabled?.(row)) return;
    // 이름을 소비자가 정한다(`RowAction.event`) — 맵 밖이라 `_emit` 이 아니다. detail 은 `RowActionEventDetail`.
    this.dispatchEvent(new CustomEvent<RowActionEventDetail>(action.event, { detail: { row }, bubbles: true, composed: true }));
  }

  private _onPageChange(page: number): void {
    if (this.dataMode === 'client') this.page = page;
    this._emit('page-change', { page, pageSize: this.pageSize });
  }

  private _onPageSizeChange(pageSize: number): void {
    if (this.dataMode === 'client') {
      this.pageSize = pageSize;
      this.page = 0;
    }
    this._emit('page-change', { page: 0, pageSize });
  }

  // --- Helpers ---
  /** 칸이 바뀔 수 있는가 — 표 전체 `editable` 이 먼저, 그다음 열이 정한다(함수면 행마다). */
  private _isCellEditable(col: ColumnDef, row: Record<string, unknown> | undefined): boolean {
    if (!this.editable) return false;
    if (typeof col.editable === 'function') return row != null && col.editable(row, col);
    return col.editable === true;
  }

  /** 행 동작 칸은 소비자가 동작을 선언했을 때만 존재한다(삭제 또는 커스텀 액션). */
  private get _hasActionsColumn(): boolean {
    return this.deletable || (this.rowActions?.length ?? 0) > 0;
  }

  private _colSpan(): number {
    let span = this.columns.length - this._folded.size;
    if (this._hasActionsColumn) span++;
    if (this.selectable) span++;
    if (this.showRowNumbers) span++;
    if (this._hasExpandColumn) span++;
    if (this._sized) span++; // 끝의 빈 열
    return span;
  }

  private _getOptionLabel(col: ColumnDef, value: unknown): string {
    return col.options?.find(o => o.value === String(value))?.label ?? String(value ?? '');
  }

  /** Tab 이 편집을 옮길 다음(`reverse` 면 이전) 편집 가능 칸 — 행을 넘어 이어지고, 양 끝에서는 없다(`null`). */
  private _nextEditableCell(from: CellPosition, reverse: boolean): CellPosition | null {
    // 읽는 순서로 칸을 하나씩 걷는다 — 행이 잠근 칸(`editable` 함수가 거짓)은 건너뛴다.
    const width = this.columns.length;
    const step = reverse ? -1 : 1;
    for (let i = from.rowIndex * width + from.colIndex + step; i >= 0 && i < this._view.length * width; i += step) {
      const rowIndex = Math.floor(i / width);
      const colIndex = i % width;
      if (this._isCellEditable(this.columns[colIndex], this._view[rowIndex])) return { rowIndex, colIndex };
    }
    return null;
  }

  private _moveToNextEditableCell(from: CellPosition, reverse: boolean): void {
    const next = this._nextEditableCell(from, reverse);
    if (!next) return;
    const value = this._view[next.rowIndex]?.[this.columns[next.colIndex]?.key];
    this._onCellDblClick(next.rowIndex, next.colIndex, value);
  }

  /**
   * ⚠**두 필드가 서로 다른 것을 센다.** `selectedRows` 는 **현재 페이지의 행 객체**이고
   * `selectedIds` 는 페이지를 가로지르는 **누적 식별자**다. 서버 페이징에서 둘의 길이가
   * 다른 것이 정상이며, 그 차이를 감출 방법은 없다 — 컴포넌트가 다른 페이지의 행을
   * 갖고 있지 않기 때문이다.
   */
  private _fireSelectionChange(): void {
    this._emit('selection-change', { selectedRows: this.getSelectedRows(), selectedIds: [...this.selectedIds] });
  }

  // --- Lifecycle ---
  /** 런타임 로캘 전환 — `UElement` 계열은 기반 클래스가 구독하지만 이 표는 `LitElement` 를 직접 잇는다. */
  private unsubscribeLocale?: () => void;
  private detachedLocaleRevision?: number;

  connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) {
      this._observeWrap();
      this._observeHost();
    }
    this.addEventListener('keydown', this._onGlobalKeyDown);
    this.addEventListener('pointerdown', this._onPointerDown, true);
    document.addEventListener('pointerup', this._onPointerEnd, true);
    document.addEventListener('pointercancel', this._onPointerEnd, true);
    this.unsubscribeLocale = Locale.subscribe(() => this.requestUpdate());
    if (this.detachedLocaleRevision !== undefined && this.detachedLocaleRevision !== Locale.revision) this.requestUpdate();
    this.detachedLocaleRevision = undefined;
  }

  /**
   * 행 영역의 보이는 폭 — 상태 문구(불러오는 중 · 오류 · 빈 상태)는 열 전체 폭(`td colspan`)이 아니라 이 폭의 가운데에 선다.
   * 열 합계가 표보다 넓으면 전체 폭의 가운데는 보이는 영역의 오른쪽 끝이나 그 밖이었다. 크기 containment(`cqi`)는 쓰지 않는다
   * — 행 영역의 고유 폭이 0 이 되어 폭을 주지 않은 표가 접힌다.
   */
  private _wrapObserver?: ResizeObserver;

  protected firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    // 생성 시트를 지원하지 않는 환경(Lit 의 <style> 폴백)은 이 배열이 없다 — 가정하지 않고 확인한다.
    if (this.shadowRoot && Array.isArray(this.shadowRoot.adoptedStyleSheets)) {
      this._baseStyleSheets = [...this.shadowRoot.adoptedStyleSheets];
    }
    this._observeWrap();
    this._observeHost();
  }

  private _syncStylesheets(): void {
    if (!this.shadowRoot || !Array.isArray(this.shadowRoot.adoptedStyleSheets)) return;
    this.shadowRoot.adoptedStyleSheets = [...this._baseStyleSheets, ...this.stylesheets];
  }

  /** 호스트 폭 관찰 — `layout="auto"` 의 문턱. 폴백이 처음 일어나면(앱이 `layout` 을 정하지 않았으면) 한 번 알린다. */
  private _observeHost() {
    if (this._hostObserver || typeof ResizeObserver === 'undefined') return;
    this._hostObserver = new ResizeObserver(entries => {
      const width = entries[entries.length - 1]?.contentRect.width;
      if (width === undefined || width === 0) return;
      this._hostWidth = width;
      this._viewportWidth = window.innerWidth;
    });
    this._hostObserver.observe(this);
    window.addEventListener('resize', this._onWindowResize);
  }

  private readonly _onWindowResize = (): void => {
    this._viewportWidth = window.innerWidth;
  };

  private _observeWrap() {
    const wrap = this.renderRoot.querySelector<HTMLElement>('.table-wrap');
    // 관찰자가 없으면(레이아웃이 없는 시험 환경 — jsdom) 잴 폭도 없다.
    if (!wrap || this._wrapObserver || typeof ResizeObserver === 'undefined') return;
    this._wrapObserver = new ResizeObserver(() => {
      wrap.style.setProperty('--_visible-inline-size', `${wrap.clientWidth}px`);
      this._syncOverflow();
      // 표의 폭은 다시 그리지 않아도 바뀐다(늦게 온 웹 글꼴 · 이미지) — 카드 판정의 근거도 그때 다시 잰다.
      this._measureTableNeed();
    });
    this._wrapObserver.observe(wrap);
    this._syncOverflow();
  }

  /**
   * 행 영역이 가로로 넘치는가를 클래스로 싣는다 — 넘치는 동안만 작업 열이 끝에 붙고 면을 칠한다(들어가는 표의 모습은
   * 그대로다). 표의 폭은 셀 안 요소가 그려진 뒤에도 바뀌므로 표도 함께 관찰한다.
   */
  private _syncOverflow(): void {
    const wrap = this.renderRoot.querySelector<HTMLElement>('.table-wrap');
    if (!wrap) return;
    const table = wrap.querySelector(':scope > table');
    if (table) this._wrapObserver?.observe(table);
    wrap.classList.toggle('x-overflow', wrap.scrollWidth > wrap.clientWidth + 1);
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._drag?.end(false);
    this._wrapObserver?.disconnect();
    this._wrapObserver = undefined;
    this._hostObserver?.disconnect();
    this._hostObserver = undefined;
    window.removeEventListener('resize', this._onWindowResize);
    this._unpinHint();
    this.removeEventListener('keydown', this._onGlobalKeyDown);
    this.removeEventListener('pointerdown', this._onPointerDown, true);
    document.removeEventListener('pointerup', this._onPointerEnd, true);
    document.removeEventListener('pointercancel', this._onPointerEnd, true);
    this.unsubscribeLocale?.();
    this.unsubscribeLocale = undefined;
    this.detachedLocaleRevision = Locale.revision;
  }

  // --- Clipboard & Keyboard ---
  private _onGlobalKeyDown = (e: KeyboardEvent): void => {
    const origin = e.composedPath()[0];
    if (e.ctrlKey || e.metaKey) {
      if (e.key === 'c') this._handleCopy(e);
      else if (e.key === 'v') this._handlePaste(e);
      else if (e.key === 'a' && !this.editingCell && !isTextEntry(origin)) {
        e.preventDefault();
        this._selectAll();
      }
    }
    // 셀 키보드 모델은 셀에서 온 키만 — 필터 입력·행 체크박스·행 동작 버튼의 키는 그 컨트롤의 것이다
    // (←/→ 는 캐럿을, Space 는 글자·체크를, Delete 는 글자를). 호스트 자체에 보낸 키는 그대로 받는다.
    const fromCell = origin === this || (origin instanceof HTMLElement && origin.hasAttribute('data-cell'));
    if (this._onResizeKey(e, origin, fromCell)) return;
    // 선택·펼침 셀의 컨트롤(클릭으로 포커스가 들어간 체크박스·버튼)에서는 화살표만 셀 이동이다 —
    // Space·Enter 는 그 컨트롤의 것(체크·펼침)이라 여기서 다시 처리하면 두 번 토글된다.
    if (!fromCell && !this.editingCell && this.focusedCell && ARROW_KEYS.has(e.key)
      && origin instanceof HTMLElement && origin.closest('td.checkbox-cell, td.expand-cell, th[data-cell]')) {
      e.preventDefault();
      this._moveByArrow(e.key);
      return;
    }
    if (!fromCell) return;
    if (!this.editingCell && this.focusedCell && this.focusedCell.rowIndex < 0) {
      this._onHeadCellKeyDown(e, origin as HTMLElement);
      return;
    }
    // 제어 열 셀에서의 Enter — 펼침 셀은 펼치기/접기, 행 동작 셀은 첫 버튼으로 들어간다.
    if (!this.editingCell && this.focusedCell && e.key === 'Enter' && !isImeComposing(e)
      && (this.focusedCell.colIndex < 0 || this.focusedCell.colIndex >= this.columns.length)) {
      const { rowIndex, colIndex } = this.focusedCell;
      const r = this._view[rowIndex];
      if (colIndex === EXPAND_COL && this._hasExpandColumn && r) {
        e.preventDefault();
        this._onExpandToggle(r, this._rowId(r, rowIndex));
      } else if (this.showRowNumbers && colIndex === this._rowNumberCol) {
        this._fireRowActivate(rowIndex, 'keyboard');
      } else if (colIndex === this._actionsCol) {
        e.preventDefault();
        (origin as HTMLElement).querySelector?.<HTMLButtonElement>('button')?.focus();
      }
      return;
    }
    // Arrow key navigation (비편집 모드)
    if (!this.editingCell && this.focusedCell) {
      if (ARROW_KEYS.has(e.key)) { e.preventDefault(); this._moveByArrow(e.key); }
      if (e.key === 'Enter' && !isImeComposing(e)) {
        const col = this.columns[this.focusedCell.colIndex];
        if (col && this._isCellEditable(col, this._view[this.focusedCell.rowIndex])) {
          const value = this._view[this.focusedCell.rowIndex]?.[col.key];
          this._onCellDblClick(this.focusedCell.rowIndex, this.focusedCell.colIndex, value);
        } else {
          this._fireRowActivate(this.focusedCell.rowIndex, 'keyboard');
        }
      }
      if (e.key === ' ' && this.selectable) {
        e.preventDefault();
        const r = this._view[this.focusedCell.rowIndex];
        const rowId = r ? this._rowId(r, this.focusedCell.rowIndex) : undefined;
        if (rowId) this._onRowSelect(r, rowId);
      }
      if (e.key === 'Delete' && this.deletable && this.selectedIds.size > 0) {
        // 선택된 행 삭제 (개별 이벤트)
        for (const row of this.getSelectedRows()) {
          this._emit('row-delete', { row });
        }
      }
    }
  };

  /**
   * Ctrl/Cmd + C · V on the table. The key is not prevented: `copyFromKey`/`pasteFromKey` take the
   * browser's clipboard event where it fires and the Clipboard API where it does not (Safari fires no
   * copy event without a text selection). A text field — the cell editor, a filter input — keeps its
   * own clipboard.
   */
  private _handleCopy(e: KeyboardEvent): void {
    if (this.editingCell || isTextEntry(e.composedPath()[0])) return;
    const rows = this.getSelectedRows();
    if (rows.length === 0) return;
    void copyFromKey(toTSV(rows, this.columns)).then((ok) => {
      if (!ok) this._clipboardError('copy', new Error('The clipboard did not take the copied text'));
    });
  }

  private _handlePaste(e: KeyboardEvent): void {
    if (this.editingCell || isTextEntry(e.composedPath()[0])) return;
    pasteFromKey().then((text) => {
      if (!text.trim()) return;
      const parsedRows = parseTSV(text, this.columns);
      if (parsedRows.length === 0) return;
      this._emit('clipboard-paste', { rows: parsedRows });
    }, (error) => this._clipboardError('paste', error));
  }

  private _clipboardError(action: 'copy' | 'paste', error: unknown): void {
    this._emit('clipboard-error', { action, error });
  }

  /**
   * 머리·필터 줄 칸의 키. 화살표는 셀 이동. 머리 칸: Enter/Space 가 그 칸의 위젯(정렬 · 전체 선택)을 누른다.
   * 필터 칸: Enter/F2 는 입력으로 들어가고, 글자 하나는 입력으로 들어가 그대로 쓰인다(포커스를 먼저 옮기면 브라우저가
   * 그 글자를 새 포커스에 준다).
   */
  private _onHeadCellKeyDown(e: KeyboardEvent, cell: HTMLElement): void {
    if (ARROW_KEYS.has(e.key)) {
      e.preventDefault();
      this._moveByArrow(e.key);
      return;
    }
    const control = cell.querySelector<HTMLElement>('input, select, button');
    if (!control) return;
    if (this.focusedCell!.rowIndex === HEADER_ROW) {
      if ((e.key === 'Enter' || e.key === ' ') && !isImeComposing(e)) {
        e.preventDefault();
        control.click();
      }
      return;
    }
    const printable = e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && e.key !== ' ';
    if (e.key === 'Enter' || e.key === 'F2' || (printable && control instanceof HTMLInputElement)) {
      if (!printable) e.preventDefault();
      control.focus();
    }
  }

  /** 읽는 방향이 오른쪽→왼쪽인가 — 가로 화살표 키를 열 이동으로 바꿀 때 읽는다(화면 방향). */
  private _isRtl(): boolean {
    return getComputedStyle(this).direction === 'rtl';
  }

  private _moveByArrow(key: string): void {
    if (key === 'ArrowUp') this._moveFocus(0, -1);
    else if (key === 'ArrowDown') this._moveFocus(0, 1);
    // 열은 읽는 방향으로 놓인다 — RTL 은 왼쪽 키가 다음 열(화면 방향).
    else if (key === 'ArrowLeft') this._moveFocus(this._isRtl() ? 1 : -1, 0);
    else if (key === 'ArrowRight') this._moveFocus(this._isRtl() ? -1 : 1, 0);
  }

  private _moveFocus(dx: number, dy: number): void {
    if (!this.focusedCell) return;
    const order = this._colOrder;
    const at = Math.max(0, order.indexOf(this.focusedCell.colIndex));
    const newCol = order[Math.max(0, Math.min(order.length - 1, at + dx))];
    let newRow = this.focusedCell.rowIndex + dy;
    // 그려지지 않은 필터 줄은 건너뛴다.
    if (newRow === FILTER_ROW && !this._hasFilterRow) newRow += dy < 0 ? -1 : 1;
    const bottom = this._view.length > 0 ? this._view.length - 1 : (this._hasFilterRow ? FILTER_ROW : HEADER_ROW);
    newRow = Math.max(this._topRow, Math.min(bottom, newRow));
    this.focusedCell = { rowIndex: newRow, colIndex: newCol };
    this._focusCellAfterUpdate = true;
  }

  /** `Ctrl`/`Cmd` + `A` — 전체선택 체크박스와 같은 범위(현재 페이지 합집합)여야 한다. */
  private _selectAll(): void {
    const next = new Set(this.selectedIds);
    for (const id of this._pageRowIds()) next.add(id);
    this.selectedIds = next;
    this._fireSelectionChange();
  }

  // define helper (follows existing pattern)
  static define(tagName: string = 'u-rich-table'): void {
    if (!customElements.get(tagName)) {
      customElements.define(tagName, this);
    }
  }
}

/** `u-date-picker` publishes its calendar state as `:state(open)` (`--open` on Chromium below 125). Engines without states say no. */
function calendarOpen(picker: Element): boolean {
  return hasCustomState(picker, 'open');
}

/**
 * Typed listeners for {@link RichTableEventMap} — the DOM's own pattern (`HTMLMediaElement` with
 * `HTMLMediaElementEventMap`). Element-scoped: several names are generic and would collide on the
 * global event map. `RowAction.event` names are the consumer's own and stay untyped.
 */
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- typed event listeners (the DOM's own `HTMLMediaElementEventMap` pattern): the merged addEventListener/removeEventListener overloads are implemented by EventTarget
export interface URichTable {
  addEventListener<K extends keyof RichTableEventMap>(type: K, listener: (this: URichTable, ev: RichTableEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
  addEventListener<K extends keyof HTMLElementEventMap>(type: K, listener: (this: URichTable, ev: HTMLElementEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
  addEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions): void;
  removeEventListener<K extends keyof RichTableEventMap>(type: K, listener: (this: URichTable, ev: RichTableEventMap[K]) => unknown, options?: boolean | EventListenerOptions): void;
  removeEventListener<K extends keyof HTMLElementEventMap>(type: K, listener: (this: URichTable, ev: HTMLElementEventMap[K]) => unknown, options?: boolean | EventListenerOptions): void;
  removeEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions): void;
}

declare global {
  interface HTMLElementTagNameMap {
    'u-rich-table': URichTable;
  }
}

/** 표가 스스로 다는 칸 · 줄 속성 — `rowAttributes` 가 덮지 못한다. */
const RESERVED_CELL_ATTRIBUTES = new Set(['data-cell', 'data-row', 'data-col', 'data-col-key']);
const warnedRowAttributes = new Set<string>();
function warnRowAttribute(name: string): void {
  if (warnedRowAttributes.has(name)) return;
  warnedRowAttributes.add(name);
  console.warn(`[@iyulab/data-components] u-rich-table: rowAttributes "${name}" is ignored — only data-* names the table does not set itself.`);
}

/** 카드에서 «빈» 것 — `null` · `undefined` · `nothing` · 공백뿐인 글자 · 빈 배열. */
function isEmptyCardValue(value: unknown): boolean {
  return value === null || value === undefined || value === nothing
    || (typeof value === 'string' && value.trim() === '')
    || (Array.isArray(value) && value.length === 0);
}
