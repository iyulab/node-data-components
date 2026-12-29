import { messages } from '../../utilities/messages.js';
import { html, nothing, type TemplateResult } from 'lit';
import { property, state, customElement } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { ref } from 'lit/directives/ref.js';

import { Locale } from '@iyulab/components/utilities/locale';
import { parseNumber } from '@iyulab/components/utilities/format';
import { applyNumberFormat, type FormattedNumber, type NumberFormat } from '@iyulab/components/utilities/number-format';
import { UElement } from '@iyulab/components/base';
import { styles } from './USimpleSheet.styles.js';

const warnedFormats = new Set<string>();
/** 열의 서식 코드가 지원 밖이면(조건 · 지수 · 분수) 한 번만 알린다 — 칸은 값을 그대로 보인다. */
function warnUnsupported(code: string): void {
  if (warnedFormats.has(code)) return;
  warnedFormats.add(code);
  console.warn(`[@iyulab/data-components] number format "${code}" uses syntax the sheet does not support (conditions, [Color N], scientific, fractions, or more than 21 integer / 100 fraction digits) — showing values unformatted.`);
}
import { isImeComposing } from '@iyulab/components/utilities/keyboard';
import { encodeTsv, decodeTsv } from '@iyulab/components/utilities/tsv';
import { copyFromKey, pasteFromKey } from '@iyulab/components/utilities/clipboard';
import { delegate } from '@iyulab/components/utilities/listen-in-shadow';
import { enumeratedValues } from "@iyulab/components/utilities/enumerated";

export interface SheetColumn {
  /** 데이터 키 (getDataAsObjects() 반환시 객체 키로 사용) */
  key?: string;
  /** 헤더 표시 레이블 */
  label?: string;
  /** 열 너비 (px) */
  width?: number;
  /** 읽기 전용 열. 행별로 다르게 지정하려면 `(rowIndex) => boolean` 콜백을 전달. */
  readonly?: boolean | ((rowIndex: number) => boolean);
  /** 선택 가능한 옵션 목록 (정적 배열 또는 동적 콜백) */
  options?: string[] | ((row: number, col: number) => string[]);
  /** true이면 목록에 있는 값만 입력 가능 (기본: false = 자유 입력 허용) */
  strict?: boolean;
  /**
   * 자동 계산 함수. 결과를 반환한 셀은 자동 readonly로 계산값을 표시한다.
   * `undefined`를 반환하면 그 행은 계산 대상이 아니라는 뜻이며, 셀은 그대로 사용자 입력으로
   * 남는다 — 같은 열 안에 원천 입력 행과 계산 행이 섞인 레이아웃을 표현할 때 쓴다.
   * 열 순서(좌→우), 행 순서(위→아래)로 계산.
   */
  compute?: (rowIndex: number, data: string[][]) => string | undefined;
  /**
   * 표시 포맷 — 숫자 서식(`NumberFormat`: 서식 코드 `'#,##0;[Red](#,##0)'` 또는 `Intl.NumberFormatOptions` —
   * 표 · 위젯과 같은 어휘, components `applyNumberFormat`) 또는 커스텀 콜백. 원본 데이터는 유지.
   */
  format?: NumberFormat | ((value: string, rowIndex: number) => string);
  /** 필수 입력 열. 값이 비어 있으면 셀에 시각적 표시(테두리)가 붙는다. */
  required?: boolean;
  /**
   * 셀 값 검증 콜백. `compute`와 같은 시그니처(`rowIndex`, 전체 `data`)를 받아
   * 문제가 있으면 표시할 메시지 문자열을, 통과하면 `null`을 반환한다.
   * (형제 컴포넌트 `URichTable.ColumnDef.validator`는 행을 객체로 받지만, 이
   * 컴포넌트의 내부 데이터 모델 자체가 2D 배열이라 `compute`와 동일한 형태를
   * 그대로 따른다 — 두 콜백을 나란히 쓰는 소비자가 배울 것은 "행 접근 방식이
   * 하나"라는 점이다.)
   */
  validator?: (value: string, rowIndex: number, data: string[][]) => string | null;
}

interface CellPos {
  row: number;
  col: number;
}

interface SelectionRange {
  anchor: CellPos;
  focus: CellPos;
}

function normalizeRange(sel: SelectionRange) {
  return {
    minRow: Math.min(sel.anchor.row, sel.focus.row),
    maxRow: Math.max(sel.anchor.row, sel.focus.row),
    minCol: Math.min(sel.anchor.col, sel.focus.col),
    maxCol: Math.max(sel.anchor.col, sel.focus.col),
  };
}

/**
 * Every event `<u-simple-sheet>` dispatches, by name. All bubble and are composed. The element dispatches
 * through a helper keyed on this map, and `addEventListener` on a `USimpleSheet` uses it.
 */
export interface SimpleSheetEventMap {
  /** The grid's values changed (edit, paste, fill, undo/redo, clear). */
  'change': CustomEvent<{ data: string[][] }>;
  /** Some pasted cells failed the column's validation and were left as they were. */
  'paste-rejected': CustomEvent<{ cells: Array<{ row: number; col: number }> }>;
  /** Copy could not put the text on the clipboard, or paste could not read it. */
  'clipboard-error': CustomEvent<{ action: 'copy' | 'paste'; error: unknown }>;
}

/**
 * USimpleSheet - 심플 스프레드시트 컴포넌트
 *
 * 편집 편의 기능:
 * - Undo/Redo: Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z
 * - Ctrl+Enter: 편집 확정 후 현재 셀 유지
 * - Shift+Enter: 위로 이동(`enter-move` 가 `next` 면 이전 칸 · `none` 이면 제자리)
 * - Home/End: 행 처음/끝 (Ctrl+Home/End: 시트 처음/끝)
 * - Page Up/Down: 10행 단위 이동
 * - Ctrl+A: 전체 선택
 * - Shift+Space / Ctrl+Space: 현재 선택이 걸친 행 / 열 전체 선택(행 번호·열 머리 클릭의 키보드 등가)
 * - Tab 사이클: 마지막 열 → 다음 행 첫 열
 * - Ctrl+D: Fill Down (선택 영역 첫 행 값 아래로 채우기)
 * - Ctrl+R: Fill Right (선택 영역 첫 열 값 오른쪽으로 채우기)
 * - 행/열 헤더 클릭: 전체 행/열 선택
 * - 엑셀 호환 Ctrl+C/V (TSV), Delete/Backspace
 * - 다중 셀 선택: Shift+클릭, Shift+Arrow, 마우스 드래그
 * - columns 미설정시 A, B, C... 자동 헤더
 */
@customElement('u-simple-sheet')
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- typed event listeners (the DOM's own `HTMLMediaElementEventMap` pattern): the merged addEventListener/removeEventListener overloads are implemented by EventTarget
export class USimpleSheet extends UElement {
  /** 목록 밖의 값은 어떤 규칙에도 안 걸려 조용히 기본 모양이 된다 — 개발 모드에서 한 번 알린다(`UElement.enumerated`). */
  static override enumerated = {
    ...super.enumerated,
    theme: enumeratedValues<'light' | 'dark'>()(['light', 'dark']),
  };

  static styles = [super.styles, styles];

  /** 초기 데이터 (2D 문자열 배열) */
  @property({ type: Array }) data: string[][] = [];

  /** 열 정의 (미설정시 A, B, C... 자동 헤더) */
  @property({ type: Array }) columns?: SheetColumn[];

  /** 초기 행 수 */
  @property({ type: Number }) rows = 20;

  /** 초기 열 수 (columns 미설정시 사용) */
  @property({ type: Number }) cols = 10;

  /** 읽기 전용 모드 */
  @property({ type: Boolean }) readonly = false;

  /**
   * Enter 가 선택을 어디로 옮기는가: `down`(기본 — 아래 칸, 스프레드시트 관례) · `next`(읽는 순서의 다음 칸 — Tab 과 같다: 줄 끝에서는
   * 다음 줄 첫 칸) · `none`(제자리). Shift+Enter 는 반대 방향, Ctrl+Enter(편집 중)는 항상 제자리. 마지막 칸에서는 멈춘다.
   * 이 밖의 값은 `down` 으로 읽는다. 편집 중의 Enter(확정)와 편집 중이 아닌 Enter 가 같은 방향을 쓴다.
   */
  @property({ attribute: 'enter-move' }) enterMove: 'down' | 'next' | 'none' = 'down';

  /** 시트(그리드)의 접근성 이름. 비우면 로캘 기본값(«Spreadsheet» · «스프레드시트»). */
  @property({ type: String }) label = '';
  /** 드롭다운에 일치 항목이 없을 때 문구 */
  @property({ type: String }) noMatchingMessage = '';

  /**
   * 명시 테마. 'dark'이면 다크 스타일을 적용합니다.
   * 미설정 시 조상 컨텍스트의 theme/data-theme 속성에 따릅니다 (:host-context, Chromium 한정).
   */
  @property({ type: String, reflect: true }) theme?: 'light' | 'dark';

  @state() private _sel: SelectionRange | null = null;
  @state() private _editing: CellPos | null = null;
  @state() private _editVal = '';
  @state() private _replaceOnEdit = false;
  @state() private _dropdownItems: string[] = [];
  @state() private _dropdownIndex = -1;
  /** 열 머리 메뉴 — 열 너비의 단일 포인터 경로(SC 2.5.7). `cols` 는 메뉴가 바꿀 열 범위(양 끝 포함). */
  @state() private _colMenu: { cols: [number, number]; x: number; y: number } | null = null;

  private _isDropdownClick = false;

  /** Enter(Shift 면 반대 방향)가 옮기는 칸 — `enterMove` 가 정한다. 끝에서는 멈춘다. */
  private _enterTarget(from: { row: number; col: number }, backwards: boolean): { row: number; col: number } {
    const { row, col } = from;
    if (this.enterMove === 'none') return { row, col };
    if (this.enterMove === 'next') {
      if (!backwards) {
        if (col < this._colCount - 1) return { row, col: col + 1 };
        return row < this._rowCount - 1 ? { row: row + 1, col: 0 } : { row, col };
      }
      if (col > 0) return { row, col: col - 1 };
      return row > 0 ? { row: row - 1, col: this._colCount - 1 } : { row, col };
    }
    return backwards ? { row: Math.max(0, row - 1), col } : { row: Math.min(this._rowCount - 1, row + 1), col };
  }

  // @state() 없음 — 직접 requestUpdate() 호출
  private _data: string[][] = [];
  private _colWidths: number[] = [];
  private _isMouseSelecting = false;
  private _containerEl: HTMLElement | null = null;

  // 열 너비 조절
  private _resizing: { col: number; startX: number; startWidth: number; current: number } | null = null;
  private static readonly MIN_COL_WIDTH = 30;
  private static readonly DEFAULT_COL_WIDTH = 80;
  /** 모서리(행 번호) 칸의 너비 — 스타일의 `.corner` 와 같은 값이어야 한다. */
  private static readonly CORNER_WIDTH = 48;
  /** 키보드로 열 너비를 바꿀 때 한 번에 움직이는 양(px). */
  private static readonly COL_RESIZE_STEP = 16;

  // Undo/Redo 히스토리
  private _history: string[][][] = [];
  private _historyIndex = -1;
  private static readonly HISTORY_LIMIT = 100;

  connectedCallback() {
    super.connectedCallback();
    this._syncData();
    document.addEventListener('mouseup', this._onDocMouseUp);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('mouseup', this._onDocMouseUp);
    document.removeEventListener('mousemove', this._onResizeMove);
    document.removeEventListener('mouseup', this._onResizeEnd);
    document.removeEventListener('mousedown', this._onDocMouseDownForMenu, true);
  }

  protected willUpdate(changed: Map<string, unknown>) {
    const dataRelated = ['data', 'rows', 'cols', 'columns'].some(k => changed.has(k));
    if (dataRelated) {
      this._syncDataFromProps();
    }
  }

  // ──────────────────────────────────────────
  // 데이터 동기화
  // ──────────────────────────────────────────

  private _syncDataFromProps() {
    const rowCount = Math.max(this.rows, this.data?.length ?? 0);
    const colCount = Math.max(
      this.columns?.length ?? this.cols,
      ...(this.data?.map(r => r?.length ?? 0) ?? [0])
    );

    const newData: string[][] = [];
    for (let r = 0; r < rowCount; r++) {
      const row: string[] = [];
      for (let c = 0; c < colCount; c++) {
        row.push(this.data?.[r]?.[c] ?? '');
      }
      newData.push(row);
    }
    this._data = newData;
    this._recompute();
    // 외부 데이터 변경 시 히스토리 초기화
    this._history = [this._data.map(r => [...r])];
    this._historyIndex = 0;
    // 열 너비 초기화 (columns.width 우선, 기존 사용자 조절값 유지, 없으면 기본값)
    const prevWidths = this._colWidths;
    this._colWidths = Array.from({ length: colCount }, (_, c) =>
      this.columns?.[c]?.width ?? prevWidths[c] ?? USimpleSheet.DEFAULT_COL_WIDTH
    );
  }

  private _syncData() {
    this._syncDataFromProps();
  }

  private get _rowCount() {
    return this._data.length;
  }

  private get _colCount() {
    return this._data[0]?.length ?? (this.columns?.length ?? this.cols);
  }

  // ──────────────────────────────────────────
  // Undo/Redo
  // ──────────────────────────────────────────

  private _pushHistory() {
    // 현재 인덱스 이후 히스토리 제거 (redo 분기 삭제)
    this._history.splice(this._historyIndex + 1);
    this._history.push(this._data.map(r => [...r]));
    if (this._history.length > USimpleSheet.HISTORY_LIMIT) {
      this._history.shift();
    } else {
      this._historyIndex++;
    }
  }

  private _undo() {
    if (this._historyIndex <= 0) return;
    this._historyIndex--;
    this._data = this._history[this._historyIndex].map(r => [...r]);
    this._recompute();
    this._emitChange();
    this.requestUpdate();
  }

  private _redo() {
    if (this._historyIndex >= this._history.length - 1) return;
    this._historyIndex++;
    this._data = this._history[this._historyIndex].map(r => [...r]);
    this._recompute();
    this._emitChange();
    this.requestUpdate();
  }

  // ──────────────────────────────────────────
  // 헤더 유틸리티
  // ──────────────────────────────────────────

  /** 열 인덱스를 A, B, ..., Z, AA, AB, ... 형태로 변환 */
  private _colLabel(c: number): string {
    if (this.columns?.[c]?.label) return this.columns[c].label!;
    let label = '';
    let n = c;
    do {
      label = String.fromCharCode(65 + (n % 26)) + label;
      n = Math.floor(n / 26) - 1;
    } while (n >= 0);
    return label;
  }

  private _colWidthStyle(c: number): string {
    const w = this._colWidths[c] ?? USimpleSheet.DEFAULT_COL_WIDTH;
    // 종이에서는 표가 쪽 너비로 줄 수 있다 — 그때 열이 가질 몫(스타일의 @media print 가 읽는다).
    return `width:${w}px;min-width:${w}px;--_print-width:${(w / this._tableWidth()) * 100}%;`;
  }

  /**
   * 종이에 찍을 마지막 행 — 그 뒤의 빈 행은 화면에서 적을 자리일 뿐이다. 계산 열은 빈 행에도 값을 낼 수 있어 세지 않는다.
   * 적은 값이 하나도 없으면 빈 양식을 찍는 것이므로 모든 행을 남긴다.
   */
  private _lastPrintedRow(): number {
    for (let r = this._rowCount - 1; r >= 0; r--) {
      if (this._data[r].some((value, c) => value !== '' && !this.columns?.[c]?.compute)) return r;
    }
    return this._rowCount - 1;
  }

  /**
   * 표의 너비 = 모서리 칸 + 열 너비의 합. 🔴이것이 있어야 `table-layout: fixed` 가 실제로 적용된다 — 너비가 `auto` 인
   * 표는 자동 레이아웃으로 떨어져, 긴 값이 열을 멋대로 넓히고 열을 좁힐 수 없었다(셀의 말줄임도 한 번도 보이지 않았다).
   * `override` 는 드래그 중인 열의 임시 너비다.
   */
  private _tableWidth(override?: { col: number; width: number }): number {
    let sum = USimpleSheet.CORNER_WIDTH;
    for (let c = 0; c < this._colCount; c++) {
      sum += override?.col === c ? override.width : (this._colWidths[c] ?? USimpleSheet.DEFAULT_COL_WIDTH);
    }
    return sum;
  }

  // ──────────────────────────────────────────
  // 선택 유틸리티
  // ──────────────────────────────────────────

  private _inSel(r: number, c: number): boolean {
    if (!this._sel) return false;
    const { minRow, maxRow, minCol, maxCol } = normalizeRange(this._sel);
    return r >= minRow && r <= maxRow && c >= minCol && c <= maxCol;
  }

  private _isAnchor(r: number, c: number): boolean {
    return this._sel?.anchor.row === r && this._sel?.anchor.col === c;
  }

  private _isColSelected(c: number): boolean {
    if (!this._sel) return false;
    const { minCol, maxCol } = normalizeRange(this._sel);
    return c >= minCol && c <= maxCol;
  }

  private _isRowSelected(r: number): boolean {
    if (!this._sel) return false;
    const { minRow, maxRow } = normalizeRange(this._sel);
    return r >= minRow && r <= maxRow;
  }

  // ──────────────────────────────────────────
  // 렌더링
  // ──────────────────────────────────────────

  render() {
    return html`${this._renderSheet()}${this._renderColMenu()}`;
  }

  private _renderSheet() {
    const lastPrinted = this._lastPrintedRow();
    return html`
      <!-- 포커스는 이 그리드가 쥐고, 활성 셀은 aria-activedescendant 로 가리킨다 — 보조기기가 이동마다 셀을 읽는다
           (편집 중에는 입력이 포커스를 쥔다). 표는 구조만 주고(presentation) 행·셀 역할은 직접 단다. -->
      <div
        class="sheet-container${this._resizing ? ' is-resizing' : ''}"
        tabindex="0"
        role="grid"
        aria-label=${this.label || messages.text('sheet')}
        aria-multiselectable="true"
        aria-readonly=${this.readonly ? 'true' : nothing}
        aria-activedescendant=${this._sel && !this._editing ? `sheet-cell-${this._sel.anchor.row}-${this._sel.anchor.col}` : nothing}
        ${ref(this._refContainer)}
        @keydown=${this._onContainerKeyDown}
        @focus=${this._onContainerFocus}
      >
        <div class="sheet-scroll">
          <table
            role="presentation"
            class="sheet-table"
            .style=${`width:${this._tableWidth()}px;--_print-width:${this._tableWidth()}px`}
            ${delegate('mousedown', this._onTableMouseDown)}
            @mouseover=${this._onTableMouseOver}
            @dblclick=${this._onTableDblClick}
          >
            <thead role="presentation">
              <tr role="row">
                <th class="corner" role="columnheader" ${delegate('click', this._onSelectAll)}></th>
                ${Array.from({ length: this._colCount }, (_, c) => html`
                  <th
                    role="columnheader"
                    class="col-header ${this._isColSelected(c) ? 'col-selected' : ''}"
                    .style=${this._colWidthStyle(c)}
                    ${delegate('mousedown', (e: MouseEvent) => this._onColHeaderMouseDown(e, c))}
                    @contextmenu=${(e: MouseEvent) => this._onColHeaderContextMenu(e, c)}
                  >
                    ${this._colLabel(c)}
                    <span
                      class="resize-handle"
                      ${delegate('mousedown', (e: MouseEvent) => this._onResizeStart(e, c))}
                      @dblclick=${(e: MouseEvent) => this._onResizeAutofit(e, c)}
                    ></span>
                  </th>
                `)}
              </tr>
            </thead>
            <tbody role="presentation">
              ${Array.from({ length: this._rowCount }, (_, r) => html`
                <tr role="row" ?data-unprinted=${r > lastPrinted}>
                  <td
                    role="rowheader"
                    class="row-num ${this._isRowSelected(r) ? 'row-selected' : ''}"
                    ${delegate('mousedown', (e: MouseEvent) => this._onRowHeaderMouseDown(e, r))}
                  >${r + 1}</td>
                  ${Array.from({ length: this._colCount }, (_, c) => this._renderCell(r, c))}
                </tr>
              `)}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  private _renderCell(r: number, c: number): TemplateResult {
    const isEditing = this._editing?.row === r && this._editing?.col === c;
    const isSelected = this._inSel(r, c);
    const isAnchor = this._isAnchor(r, c);
    const value = this._data[r]?.[c] ?? '';

    const isColReadonly = this._isColReadonly(r, c);
    const isComputed = this._isColComputed(r, c);
    const hasNumberFormat = this.columns?.[c]?.format && typeof this.columns[c].format !== 'function';
    const isNumeric = hasNumberFormat || this._isNumeric(value);
    const validationError = this._cellValidationError(r, c);
    const classes = [
      'cell',
      isSelected ? 'selected' : '',
      isAnchor ? 'anchor' : '',
      isEditing ? 'editing' : '',
      isColReadonly ? 'cell-readonly' : '',
      isComputed ? 'cell-computed' : '',
      isNumeric ? 'cell-numeric' : '',
      validationError ? 'cell-invalid' : '',
    ].filter(Boolean).join(' ');

    const hasOptions = isEditing && this._getColOptions(r, c) !== null;
    const showDropdown = isEditing && this._dropdownItems.length > 0;
    const isStrict = this.columns?.[c]?.strict ?? false;
    const noMatch = isEditing && hasOptions && this._dropdownItems.length === 0 && this._editVal !== '';

    return html`
      <td
        id="sheet-cell-${r}-${c}"
        role="gridcell"
        aria-selected=${isSelected ? 'true' : 'false'}
        aria-readonly=${isColReadonly ? 'true' : nothing}
        aria-invalid=${validationError ? 'true' : nothing}
        class=${classes}
        data-row=${r}
        data-col=${c}
        title=${ifDefined(validationError ?? undefined)}
      >
        ${isEditing ? html`
          <!-- 후보 목록은 입력에서 ↑↓·Enter 로 고른다 — 그 관계를 콤보박스 역할로 드러낸다
               (포커스는 입력에 남고 강조된 후보를 aria-activedescendant 가 가리킨다). -->
          <input
            class="cell-input"
            aria-label=${this._colLabel(c)}
            role=${showDropdown ? 'combobox' : nothing}
            aria-expanded=${showDropdown ? 'true' : nothing}
            aria-controls=${showDropdown ? 'cell-dropdown' : nothing}
            aria-autocomplete=${showDropdown ? 'list' : nothing}
            aria-activedescendant=${showDropdown && this._dropdownIndex >= 0 ? `cell-option-${this._dropdownIndex}` : nothing}
            .value=${this._editVal}
            @input=${this._onInputChange}
            @compositionend=${this._onInputChange}
            @keydown=${this._onInputKeyDown}
            @blur=${this._onInputBlur}
          />
          ${showDropdown ? html`
            <div class="cell-dropdown" id="cell-dropdown" role="listbox">
              ${this._dropdownItems.map((item, i) => html`
                <div
                  id="cell-option-${i}"
                  role="option"
                  aria-selected=${i === this._dropdownIndex ? 'true' : 'false'}
                  class="dropdown-item ${i === this._dropdownIndex ? 'highlighted' : ''}"
                  ${delegate('mousedown', (e: MouseEvent) => this._onDropdownItemMouseDown(e, item))}
                >${item}</div>
              `)}
            </div>
          ` : noMatch && isStrict ? html`
            <div class="cell-dropdown">
              <div class="dropdown-empty">${this.noMatchingMessage || messages.text('noMatch')}</div>
            </div>
          ` : ''}
        ` : html`<bdi>${this._renderFormatted(this._formatValue(value, c, r))}</bdi>`}
      </td>
    `;
  }

  // ──────────────────────────────────────────
  // ref 콜백
  // ──────────────────────────────────────────

  private _refContainer = (el: Element | undefined) => {
    this._containerEl = (el as HTMLElement) ?? null;
  };

  // ──────────────────────────────────────────
  // 컨테이너 이벤트
  // ──────────────────────────────────────────

  /** Tab 이 시트를 떠나는 자리 — 마지막 셀의 Tab · 첫 셀의 Shift+Tab. */
  private _isTabEdge(pos: { row: number; col: number }, back: boolean): boolean {
    return back
      ? pos.row === 0 && pos.col === 0
      : pos.row === this._rowCount - 1 && pos.col === this._colCount - 1;
  }

  private _onContainerFocus = () => {
    if (!this._sel) {
      this._select(0, 0);
    }
  };

  private _onContainerKeyDown = (e: KeyboardEvent) => {
    if (this._editing) return; // 편집 중이면 input이 처리

    const anchor = this._sel?.anchor ?? { row: 0, col: 0 };

    // ── ContextMenu 키 · Shift+F10: 선택한 열의 머리 메뉴 — 우클릭의 키보드 등가 ──
    if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
      e.preventDefault();
      const focus = this._sel?.focus ?? anchor;
      const lo = Math.min(anchor.col, focus.col);
      const th = this.renderRoot.querySelector<HTMLElement>(`th.col-header:nth-child(${lo + 2})`);
      const box = th?.getBoundingClientRect();
      this._openColMenu([lo, Math.max(anchor.col, focus.col)], box?.left ?? 0, box?.bottom ?? 0);
      return;
    }

    // ── Shift+Space: 행 선택 · Ctrl+Space: 열 선택 ──
    // 스프레드시트 관례(Excel·Google Sheets)이자 행 번호·열 머리 클릭의 키보드 등가다 — 그 머리들은 포인터로만 눌렸다.
    // 현재 선택이 걸친 행/열 전체로 넓힌다. (모서리의 «전체 선택» 등가는 아래 Ctrl+A.)
    if (e.key === ' ' && (e.shiftKey || e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      const focus = this._sel?.focus ?? anchor;
      if (e.shiftKey && !e.ctrlKey && !e.metaKey) {
        this._sel = { anchor: { row: anchor.row, col: 0 }, focus: { row: focus.row, col: this._colCount - 1 } };
      } else {
        this._sel = { anchor: { row: 0, col: anchor.col }, focus: { row: this._rowCount - 1, col: focus.col } };
      }
      this.requestUpdate();
      return;
    }

    // ── Undo/Redo ──
    if (e.ctrlKey || e.metaKey) {
      if (e.key === 'z' || e.key === 'Z') {
        e.preventDefault();
        if (!this.readonly) {
          if (e.shiftKey) this._redo();
          else this._undo();
        }
        return;
      }
      if (e.key === 'y' || e.key === 'Y') {
        e.preventDefault();
        if (!this.readonly) this._redo();
        return;
      }
      // Ctrl+A: 전체 선택
      if (e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        this._sel = {
          anchor: { row: 0, col: 0 },
          focus: { row: this._rowCount - 1, col: this._colCount - 1 },
        };
        this.requestUpdate();
        return;
      }
      // Ctrl+D: Fill Down
      if (e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        if (!this.readonly && this._sel) this._fillDown();
        return;
      }
      // Ctrl+R: Fill Right
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        if (!this.readonly && this._sel) this._fillRight();
        return;
      }
      // Ctrl+C / Ctrl+V: 키는 막지 않는다 — 브라우저가 copy/paste 이벤트를 내면 그것으로(권한 불필요),
      // 내지 않으면(Safari 는 텍스트 선택이 없으면 copy 를 내지 않는다) Clipboard API 로.
      if (e.key === 'c' || e.key === 'C') {
        if (this._sel) {
          void copyFromKey(this._selectionToTSV()).then((ok) => {
            if (!ok) this._emit('clipboard-error', { action: 'copy', error: new Error('The clipboard did not take the copied text') });
          });
        }
        return;
      }
      if (e.key === 'v' || e.key === 'V') {
        if (!this.readonly && this._sel) {
          pasteFromKey().then(
            (text) => this._pasteFromText(text),
            (error) => this._emit('clipboard-error', { action: 'paste', error }),
          );
        }
        return;
      }
    }

    // ── 삭제 ──
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      if (!this.readonly) this._clearSelection();
      return;
    }

    // ── 편집 시작 (F2) ──
    if (e.key === 'F2') {
      e.preventDefault();
      if (!this.readonly && !this._isColReadonly(anchor.row, anchor.col)) {
        this._startEdit(anchor.row, anchor.col);
      }
      return;
    }

    // ── Enter: 아래 이동 / Shift+Enter: 위 이동 ──
    if (e.key === 'Enter' && !isImeComposing(e)) {
      e.preventDefault();
      const to = this._enterTarget(anchor, e.shiftKey);
      this._select(to.row, to.col);
      return;
    }

    // ── Tab: 사이클 이동 · 양 끝에서는 시트를 떠난다 ──
    // 0.38 까지는 마지막 셀의 Tab(첫 셀의 Shift+Tab)도 막아, 키보드로는 시트를 벗어날 수 없었다(SC 2.1.2).
    if (e.key === 'Tab') {
      if (this._isTabEdge(anchor, e.shiftKey)) return;
      e.preventDefault();
      if (e.shiftKey) {
        // Shift+Tab: 왼쪽, 첫 열에서 이전 행 마지막 열로
        if (anchor.col === 0 && anchor.row > 0) {
          this._select(anchor.row - 1, this._colCount - 1);
        } else {
          this._select(anchor.row, Math.max(0, anchor.col - 1));
        }
      } else {
        // Tab: 오른쪽, 마지막 열에서 다음 행 첫 열로
        if (anchor.col === this._colCount - 1) {
          if (anchor.row < this._rowCount - 1) {
            this._select(anchor.row + 1, 0);
          }
        } else {
          this._select(anchor.row, anchor.col + 1);
        }
      }
      return;
    }

    // ── Alt+Shift+←/→: 선택이 걸친 열의 너비 ──
    // 열 너비 핸들은 드래그 전용이라 키보드로는 너비를 바꿀 길이 없었다(SC 2.1.1). 선택(열 머리 클릭 · Ctrl+Space)과
    // 같은 단위로 동작한다 — 선택한 열 전부가 같은 양만큼 바뀐다.
    if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      const focus = this._sel?.focus ?? anchor;
      // 화면 방향 — «바깥쪽(끝 가장자리) 화살표» 가 넓힌다: LTR 은 오른쪽 · RTL 은 왼쪽(열 너비 끌기와 같은 방향).
      const outward = (e.key === 'ArrowRight') !== this._isRtl();
      const delta = outward ? USimpleSheet.COL_RESIZE_STEP : -USimpleSheet.COL_RESIZE_STEP;
      for (let c = Math.min(anchor.col, focus.col); c <= Math.max(anchor.col, focus.col); c++) {
        this._setColWidth(c, (this._colWidths[c] ?? USimpleSheet.DEFAULT_COL_WIDTH) + delta);
      }
      return;
    }

    // ── 방향키 이동 ──
    const arrowMoves: Record<string, [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      // 화면 방향 키 — 열은 읽는 방향으로 흐르므로 RTL 에서 왼쪽 키가 «다음 열» 이다(네이티브 라디오 · APG 와 같다).
      ArrowLeft: [0, this._isRtl() ? 1 : -1],
      ArrowRight: [0, this._isRtl() ? -1 : 1],
    };

    if (arrowMoves[e.key]) {
      e.preventDefault();
      const [dr, dc] = arrowMoves[e.key];

      if (e.shiftKey && this._sel) {
        // Shift+Arrow: 선택 범위 확장
        const curFocus = this._sel.focus;
        const nextFocus = {
          row: Math.max(0, Math.min(this._rowCount - 1, curFocus.row + dr)),
          col: Math.max(0, Math.min(this._colCount - 1, curFocus.col + dc)),
        };
        this._sel = { anchor: this._sel.anchor, focus: nextFocus };
        this.requestUpdate();
      } else {
        const newRow = Math.max(0, Math.min(this._rowCount - 1, anchor.row + dr));
        const newCol = Math.max(0, Math.min(this._colCount - 1, anchor.col + dc));
        this._select(newRow, newCol);
      }
      return;
    }

    // ── Home/End ──
    if (e.key === 'Home') {
      e.preventDefault();
      if (e.ctrlKey) this._select(0, 0);
      else this._select(anchor.row, 0);
      return;
    }
    if (e.key === 'End') {
      e.preventDefault();
      if (e.ctrlKey) this._select(this._rowCount - 1, this._colCount - 1);
      else this._select(anchor.row, this._colCount - 1);
      return;
    }

    // ── Page Up/Down ──
    if (e.key === 'PageUp') {
      e.preventDefault();
      this._select(Math.max(0, anchor.row - 10), anchor.col);
      return;
    }
    if (e.key === 'PageDown') {
      e.preventDefault();
      this._select(Math.min(this._rowCount - 1, anchor.row + 10), anchor.col);
      return;
    }

    // ── 일반 문자 입력 → 편집 시작 ──
    if (!this.readonly && !this._isColReadonly(anchor.row, anchor.col)
        && e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      this._startEdit(anchor.row, anchor.col, e.key);
    }
  };

  // ──────────────────────────────────────────
  // 입력 이벤트
  // ──────────────────────────────────────────

  /** 조합 중 `input` 은 마지막 음절을 자모 앞부분으로 견주고(치는 도중의 «성» 이 «서울» 을 남긴다), 조합이 끝나면
   *  (`compositionend` — 그 뒤에는 `input` 이 오지 않는다) 확정 글자로 다시 거른다. */
  private _onInputChange = (e: Event) => {
    this._editVal = (e.target as HTMLInputElement).value;
    if (this._editing) {
      const options = this._getColOptions(this._editing.row, this._editing.col);
      if (options) {
        const filtered = this._filterOptions(options, this._editVal, !!(e as InputEvent).isComposing);
        this._dropdownItems = filtered;
        this._dropdownIndex = filtered.length > 0 ? 0 : -1;
      }
    }
  };

  private _onInputKeyDown = (e: KeyboardEvent) => {
    // IME 조합 중인 키(한국어 등)는 입력기의 것이다 — 조합을 확정하는 Enter 로 확정·이동·제출하지 않는다.
    if (isImeComposing(e)) return;
    e.stopPropagation();
    const hasDropdown = this._dropdownItems.length > 0;

    if (e.key === 'Escape') {
      e.preventDefault();
      this._cancelEdit();
      return;
    }

    // 드롭다운 탐색
    if (hasDropdown && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      const len = this._dropdownItems.length;
      if (e.key === 'ArrowDown') {
        this._dropdownIndex = (this._dropdownIndex + 1) % len;
      } else {
        this._dropdownIndex = (this._dropdownIndex - 1 + len) % len;
      }
      // 하이라이트 항목 스크롤 (상위 요소 스크롤 방지)
      this.updateComplete.then(() => {
        const dropdown = this.renderRoot.querySelector('.cell-dropdown');
        const highlighted = this.renderRoot.querySelector('.dropdown-item.highlighted');
        if (dropdown && highlighted) {
          const dRect = dropdown.getBoundingClientRect();
          const hRect = highlighted.getBoundingClientRect();
          if (hRect.bottom > dRect.bottom) dropdown.scrollTop += hRect.bottom - dRect.bottom;
          else if (hRect.top < dRect.top) dropdown.scrollTop -= dRect.top - hRect.top;
        }
      });
      return;
    }

    // Enter/Tab 시 하이라이트 항목 반영
    if (hasDropdown && this._dropdownIndex >= 0
        && (e.key === 'Enter' || e.key === 'Tab')) {
      this._editVal = this._dropdownItems[this._dropdownIndex];
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      const pos = this._editing!;
      this._commitEdit();
      const to = e.ctrlKey ? pos : this._enterTarget(pos, e.shiftKey);
      this._select(to.row, to.col);
      return;
    }

    if (e.key === 'Tab') {
      const pos = this._editing!;
      // 마지막 셀의 Tab(첫 셀의 Shift+Tab)은 확정하고 시트를 떠난다 — 기본 동작을 막지 않는다(SC 2.1.2).
      if (this._isTabEdge(pos, e.shiftKey)) {
        this._commitEdit();
        return;
      }
      e.preventDefault();
      this._commitEdit();
      if (e.shiftKey) {
        if (pos.col === 0 && pos.row > 0) {
          this._select(pos.row - 1, this._colCount - 1);
        } else {
          this._select(pos.row, Math.max(0, pos.col - 1));
        }
      } else {
        if (pos.col === this._colCount - 1) {
          if (pos.row < this._rowCount - 1) {
            this._select(pos.row + 1, 0);
          } else {
            this._select(pos.row, pos.col);
          }
        } else {
          this._select(pos.row, pos.col + 1);
        }
      }
      return;
    }

    // ArrowUp/Down (드롭다운 없을 때): 기존 동작
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const pos = this._editing!;
      this._commitEdit();
      this._select(Math.max(0, pos.row - 1), pos.col);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const pos = this._editing!;
      this._commitEdit();
      this._select(Math.min(this._rowCount - 1, pos.row + 1), pos.col);
      return;
    }
  };

  private _onInputBlur = () => {
    if (this._isDropdownClick) {
      this._isDropdownClick = false;
      return;
    }
    if (this._editing) {
      this._commitEdit();
    }
  };

  private _onDropdownItemMouseDown = (e: MouseEvent, value: string) => {
    e.preventDefault();
    this._isDropdownClick = true;
    this._editVal = value;
    this._commitEdit();
  };

  // ──────────────────────────────────────────
  // 마우스 이벤트
  // ──────────────────────────────────────────

  private _onTableMouseDown = (e: MouseEvent) => {
    const cell = this._getCellFromEvent(e);
    if (!cell) return;

    e.preventDefault();

    if (this._editing) {
      this._commitEdit();
    }

    const { row, col } = cell;

    if (e.shiftKey && this._sel) {
      this._sel = { anchor: this._sel.anchor, focus: { row, col } };
      this.requestUpdate();
    } else {
      this._select(row, col);
    }

    this._isMouseSelecting = true;
    this._containerEl?.focus();
  };

  private _onTableMouseOver = (e: MouseEvent) => {
    if (!this._isMouseSelecting || !this._sel) return;
    const cell = this._getCellFromEvent(e);
    if (!cell) return;
    this._sel = { anchor: this._sel.anchor, focus: cell };
    this.requestUpdate();
  };

  private _onTableDblClick = (e: MouseEvent) => {
    const cell = this._getCellFromEvent(e);
    if (!cell || this.readonly || this._isColReadonly(cell.row, cell.col)) return;
    this._startEdit(cell.row, cell.col);
  };

  private _onDocMouseUp = () => {
    this._isMouseSelecting = false;
  };

  /** 읽는 방향이 오른쪽→왼쪽인가 — 화면 방향을 쓰는 가로 키 · 끌기가 읽는다(`UElement.isRtl` 는 components 하한 때문에 못 쓴다 — `u-data-view` 와 같은 자기 계산). */
  private _isRtl(): boolean {
    return getComputedStyle(this).direction === 'rtl';
  }

  /** 열 너비 조절 시작 */
  private _onResizeStart = (e: MouseEvent, col: number) => {
    e.preventDefault();
    e.stopPropagation(); // 열 선택 이벤트 차단
    this._resizing = {
      col,
      startX: e.clientX,
      startWidth: this._colWidths[col] ?? USimpleSheet.DEFAULT_COL_WIDTH,
      current: this._colWidths[col] ?? USimpleSheet.DEFAULT_COL_WIDTH,
    };
    document.addEventListener('mousemove', this._onResizeMove);
    document.addEventListener('mouseup', this._onResizeEnd);
  };

  private _onResizeMove = (e: MouseEvent) => {
    if (!this._resizing) return;
    // 손잡이는 열의 «끝 가장자리» 에 있다 — 끝 쪽으로 끌면 넓어진다(RTL 에서는 왼쪽으로 끌면 넓어진다).
    const dx = (e.clientX - this._resizing.startX) * (this._isRtl() ? -1 : 1);
    const newWidth = Math.max(USimpleSheet.MIN_COL_WIDTH, this._resizing.startWidth + dx);
    this._resizing.current = newWidth;
    // 직접 DOM 업데이트로 부드러운 드래그 구현
    const th = this.renderRoot.querySelector(
      `th.col-header:nth-child(${this._resizing.col + 2})`
    ) as HTMLElement | null;
    if (th) {
      th.style.width = `${newWidth}px`;
      th.style.minWidth = `${newWidth}px`;
    }
    // 고정 레이아웃의 표는 자기 너비 안에서 열을 나눈다 — 표 너비도 함께 바꿔야 이 열만 바뀐다.
    const table = this.renderRoot.querySelector('.sheet-table') as HTMLElement | null;
    if (table) table.style.width = `${this._tableWidth({ col: this._resizing.col, width: newWidth })}px`;
  };

  private _onResizeEnd = () => {
    if (this._resizing) {
      const { col, current } = this._resizing;
      this._resizing = null;
      this._setColWidth(col, current); // 상태 커밋 후 재렌더
    }
    document.removeEventListener('mousemove', this._onResizeMove);
    document.removeEventListener('mouseup', this._onResizeEnd);
  };

  /** 열 너비를 바꾸는 단 하나의 경로 — 드래그 · 키보드 · 자동 맞춤이 모두 여기로 온다. */
  private _setColWidth(col: number, width: number) {
    this._colWidths[col] = Math.max(USimpleSheet.MIN_COL_WIDTH, Math.round(width));
    this.requestUpdate();
  }

  /** 핸들 더블클릭 → 그 열을 내용에 맞춘다. */
  private _onResizeAutofit = (e: MouseEvent, col: number) => {
    e.preventDefault();
    e.stopPropagation();
    this._autofitCol(col);
  };

  /**
   * 열을 내용에 맞춘다(머리 글자와 셀 값 중 가장 넓은 것). 셀은 `nowrap` + 말줄임이라 상자 폭이 아니라 글자 범위로 잰다.
   */
  private _autofitCol(col: number) {
    const cells = [
      this.renderRoot.querySelector(`th.col-header:nth-child(${col + 2})`),
      ...this.renderRoot.querySelectorAll(`td.cell[data-col="${col}"]`),
    ].filter((el): el is HTMLElement => el instanceof HTMLElement);
    const range = document.createRange();
    let widest = 0;
    for (const cell of cells) {
      range.selectNodeContents(cell);
      const style = getComputedStyle(cell);
      const chrome = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)
        + parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth);
      widest = Math.max(widest, Math.ceil(range.getBoundingClientRect().width + chrome));
    }
    if (widest > 0) this._setColWidth(col, widest);
  }

  // ──────────────────────────────────────────
  // 열 머리 메뉴 — 열 너비의 단일 포인터 경로
  // ──────────────────────────────────────────
  //
  // 너비 핸들은 드래그 전용이고, 핸들 더블클릭(내용에 맞춤)은 «원하는 너비» 를 줄 수 없다 — SC 2.5.7 은 드래그로
  // 하는 일을 드래그 없이 한 포인터로 할 수 있기를 요구한다. 스프레드시트 관례(Excel·Google Sheets)대로 열 머리의
  // 우클릭 메뉴가 그 길이다(터치에서는 길게 누르기). 키보드는 ContextMenu 키 · Shift+F10.
  // 선택이 여러 열에 걸쳐 있고 그 안의 머리를 누르면 선택한 열 전부에 적용한다(Alt+Shift+←/→ 와 같은 단위).

  private _onColHeaderContextMenu = (e: MouseEvent, col: number) => {
    e.preventDefault();
    const a = this._sel?.anchor.col ?? col;
    const f = this._sel?.focus.col ?? col;
    const [lo, hi] = [Math.min(a, f), Math.max(a, f)];
    const inSelection = col >= lo && col <= hi && this._isColSelected(col);
    this._openColMenu(inSelection ? [lo, hi] : [col, col], e.clientX, e.clientY);
  };

  private _openColMenu(cols: [number, number], x: number, y: number) {
    this._colMenu = { cols, x, y };
    document.addEventListener('mousedown', this._onDocMouseDownForMenu, true);
    void this.updateComplete.then(() => {
      const menu = this.renderRoot.querySelector<HTMLElement>('.col-menu');
      if (!menu) return;
      // 화면 밖으로 나가지 않게 — 실제 크기를 안 뒤에 되민다.
      const r = menu.getBoundingClientRect();
      if (r.right > innerWidth) menu.style.left = `${Math.max(0, innerWidth - r.width - 4)}px`;
      if (r.bottom > innerHeight) menu.style.top = `${Math.max(0, innerHeight - r.height - 4)}px`;
      // 포인터로 연 메뉴도 첫 항목에 초점을 둔다 — 메뉴 패턴(WAI-ARIA)이고, 이어서 화살표로 고를 수 있다.
      menu.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    });
  }

  private _closeColMenu(returnFocus: boolean) {
    if (!this._colMenu) return;
    this._colMenu = null;
    document.removeEventListener('mousedown', this._onDocMouseDownForMenu, true);
    if (returnFocus) this._containerEl?.focus();
  }

  /** 메뉴 밖을 누르면 닫는다 — 캡처 단계에서, 섀도 경계를 넘어 경로로 판정한다. */
  private _onDocMouseDownForMenu = (e: MouseEvent) => {
    const menu = this.renderRoot.querySelector('.col-menu');
    if (menu && e.composedPath().includes(menu)) return;
    this._closeColMenu(false);
  };

  private _forMenuCols(run: (col: number) => void) {
    if (!this._colMenu) return;
    const [lo, hi] = this._colMenu.cols;
    for (let c = lo; c <= hi; c++) run(c);
  }

  private _onColMenuKeyDown = (e: KeyboardEvent) => {
    const items = [...this.renderRoot.querySelectorAll<HTMLElement>('.col-menu [role="menuitem"]')];
    const current = items.indexOf(e.target as HTMLElement);
    let next: number;
    switch (e.key) {
      case 'ArrowDown': next = (current + 1) % items.length; break;
      case 'ArrowUp': next = current <= 0 ? items.length - 1 : current - 1; break;
      case 'Home': next = 0; break;
      case 'End': next = items.length - 1; break;
      case 'Escape':
        e.preventDefault();
        e.stopPropagation();
        this._closeColMenu(true);
        return;
      case 'Tab':
        e.preventDefault();
        this._closeColMenu(true);
        return;
      default:
        return;
    }
    e.preventDefault();
    items[next]?.focus();
  };

  private _renderColMenu() {
    if (!this._colMenu) return nothing;
    const { cols: [lo, hi], x, y } = this._colMenu;
    const label = lo === hi ? this._colLabel(lo) : `${this._colLabel(lo)}–${this._colLabel(hi)}`;
    // 폭 조절 둘은 연달아 누르도록 메뉴를 열어 둔다(형제 flex-table 의 열 메뉴와 같은 동작).
    const item = (action: string, text: string, run: () => void, keepOpen: boolean) => html`
      <button type="button" role="menuitem" class="col-menu-item" data-action=${action}
        ${delegate('click', () => { run(); if (!keepOpen) this._closeColMenu(true); })}>${text}</button>
    `;
    return html`
      <div class="col-menu" role="menu" aria-label=${messages.text('columnMenu', { col: label })}
        .style=${`left:${x}px;top:${y}px`}
        @keydown=${this._onColMenuKeyDown}>
        ${item('autofit', messages.text('autoFitWidth'), () => this._forMenuCols(c => this._autofitCol(c)), false)}
        ${item('wider', messages.text('wider'), () => this._forMenuCols(c => this._setColWidth(c, (this._colWidths[c] ?? USimpleSheet.DEFAULT_COL_WIDTH) + USimpleSheet.COL_RESIZE_STEP)), true)}
        ${item('narrower', messages.text('narrower'), () => this._forMenuCols(c => this._setColWidth(c, (this._colWidths[c] ?? USimpleSheet.DEFAULT_COL_WIDTH) - USimpleSheet.COL_RESIZE_STEP)), true)}
      </div>
    `;
  }

  /** 코너 클릭 → 전체 선택 */
  private _onSelectAll = (e: MouseEvent) => {
    e.preventDefault();
    this._sel = {
      anchor: { row: 0, col: 0 },
      focus: { row: this._rowCount - 1, col: this._colCount - 1 },
    };
    this.requestUpdate();
    this._containerEl?.focus();
  };

  /** 열 헤더 클릭 → 전체 열 선택 */
  private _onColHeaderMouseDown = (e: MouseEvent, col: number) => {
    e.preventDefault();
    if (this._editing) this._commitEdit();
    if (e.shiftKey && this._sel) {
      this._sel = {
        anchor: { row: 0, col: this._sel.anchor.col },
        focus: { row: this._rowCount - 1, col },
      };
    } else {
      this._sel = {
        anchor: { row: 0, col },
        focus: { row: this._rowCount - 1, col },
      };
    }
    this.requestUpdate();
    this._containerEl?.focus();
  };

  /** 행 헤더 클릭 → 전체 행 선택 */
  private _onRowHeaderMouseDown = (e: MouseEvent, row: number) => {
    e.preventDefault();
    if (this._editing) this._commitEdit();
    if (e.shiftKey && this._sel) {
      this._sel = {
        anchor: { row: this._sel.anchor.row, col: 0 },
        focus: { row, col: this._colCount - 1 },
      };
    } else {
      this._sel = {
        anchor: { row, col: 0 },
        focus: { row, col: this._colCount - 1 },
      };
    }
    this.requestUpdate();
    this._containerEl?.focus();
  };

  // ──────────────────────────────────────────
  // 클립보드 (copy/paste)
  // ──────────────────────────────────────────

  private _selectionToTSV(): string {
    if (!this._sel) return '';
    const { minRow, maxRow, minCol, maxCol } = normalizeRange(this._sel);
    const rows: string[][] = [];
    for (let r = minRow; r <= maxRow; r++) {
      const cells: string[] = [];
      for (let c = minCol; c <= maxCol; c++) {
        cells.push(this._data[r]?.[c] ?? '');
      }
      rows.push(cells);
    }
    // 줄바꿈·탭·따옴표가 든 셀은 인용된다 — 스프레드시트에 한 셀로 붙는다.
    return encodeTsv(rows);
  }

  private _pasteFromText(text: string) {
    if (!this._sel) return;
    const { anchor } = this._sel;

    // 스프레드시트 클립보드 형식(인용된 여러 줄 셀 · CRLF · 끝 줄바꿈 하나)을 읽는다.
    const pasteRows = decodeTsv(text);
    if (pasteRows.length === 0) return;

    const newData = this._data.map(r => [...r]);

    // 그리드 확장 (필요시, columns 정의 시 열 수 제한)
    const neededRows = anchor.row + pasteRows.length;
    const rawNeededCols = anchor.col + Math.max(...pasteRows.map(r => r.length));
    const neededCols = this.columns?.length
      ? Math.min(rawNeededCols, this.columns.length)
      : rawNeededCols;

    while (newData.length < neededRows) {
      newData.push(Array(newData[0]?.length ?? this._colCount).fill(''));
    }
    for (let r = 0; r < newData.length; r++) {
      while (newData[r].length < neededCols) {
        newData[r].push('');
      }
    }

    // strict+options 컬럼은 옵션에 없는 값이 붙여넣기로 들어오면 해당 셀만
    // 건너뛴다(기존 값 유지) — 수동 편집에서 옵션에 없는 값을 입력하면 커밋이
    // 거부되어 기존 값이 남는 것과 같은 시맨틱(`_isValidCellValue`
    // 참조). 어떤 셀이 건너뛰어졌는지는 `paste-rejected`로 알린다.
    const rejectedCells: Array<{ row: number; col: number }> = [];
    for (let ri = 0; ri < pasteRows.length; ri++) {
      for (let ci = 0; ci < pasteRows[ri].length; ci++) {
        const r = anchor.row + ri;
        const c = anchor.col + ci;
        if (r < newData.length && c < (newData[r]?.length ?? 0) && !this._isColReadonly(r, c)) {
          const val = pasteRows[ri][ci];
          if (this._isValidCellValue(r, c, val)) {
            newData[r][c] = val;
          } else {
            rejectedCells.push({ row: r, col: c });
          }
        }
      }
    }

    this._data = newData;
    this._recompute();
    this._pushHistory();
    this._emitChange();
    if (rejectedCells.length > 0) {
      this._emit('paste-rejected', { cells: rejectedCells });
    }
    this.requestUpdate();
  }

  // ──────────────────────────────────────────
  // Fill 기능
  // ──────────────────────────────────────────

  /** Ctrl+D: 선택 영역 첫 행 값을 아래로 채우기 — `strict`+`options` 열에서는 그 행의 옵션에 없는 값을 채우지 않고 기존 값을 둔다(붙여넣기와 같은 시맨틱). */
  private _fillDown() {
    if (!this._sel) return;
    const { minRow, maxRow, minCol, maxCol } = normalizeRange(this._sel);
    if (minRow === maxRow) return;
    const newData = this._data.map(r => [...r]);
    for (let c = minCol; c <= maxCol; c++) {
      const fillVal = newData[minRow]?.[c] ?? '';
      for (let r = minRow + 1; r <= maxRow; r++) {
        if (newData[r] && c < newData[r].length && !this._isColReadonly(r, c) && this._isValidCellValue(r, c, fillVal)) {
          newData[r][c] = fillVal;
        }
      }
    }
    this._data = newData;
    this._recompute();
    this._pushHistory();
    this._emitChange();
    this.requestUpdate();
  }

  /** Ctrl+R: 선택 영역 첫 열 값을 오른쪽으로 채우기 — Ctrl+D 와 같은 `strict` 규칙. */
  private _fillRight() {
    if (!this._sel) return;
    const { minRow, maxRow, minCol, maxCol } = normalizeRange(this._sel);
    if (minCol === maxCol) return;
    const newData = this._data.map(r => [...r]);
    for (let r = minRow; r <= maxRow; r++) {
      const fillVal = newData[r]?.[minCol] ?? '';
      for (let c = minCol + 1; c <= maxCol; c++) {
        if (newData[r] && c < newData[r].length && !this._isColReadonly(r, c) && this._isValidCellValue(r, c, fillVal)) {
          newData[r][c] = fillVal;
        }
      }
    }
    this._data = newData;
    this._recompute();
    this._pushHistory();
    this._emitChange();
    this.requestUpdate();
  }

  // ──────────────────────────────────────────
  // 셀 편집
  // ──────────────────────────────────────────

  /**
   * @param typedChar - 타이핑으로 시작할 경우 첫 글자. 미제공시 기존 값 유지.
   */
  private _startEdit(row: number, col: number, typedChar?: string) {
    this._replaceOnEdit = typedChar !== undefined;
    this._editVal = typedChar !== undefined ? typedChar : (this._data[row]?.[col] ?? '');
    this._editing = { row, col };
    this._select(row, col);

    // 드롭다운 초기화
    const options = this._getColOptions(row, col);
    if (options) {
      const filtered = this._filterOptions(options, this._editVal);
      this._dropdownItems = filtered;
      this._dropdownIndex = filtered.length > 0 ? 0 : -1;
    } else {
      this._dropdownItems = [];
      this._dropdownIndex = -1;
    }

    // 렌더 완료 후 input에 포커스 (shadow DOM 내 비동기 렌더링 대응)
    this.updateComplete.then(() => {
      const input = this.renderRoot.querySelector('.cell-input') as HTMLInputElement | null;
      if (input) {
        input.focus();
        if (this._replaceOnEdit) {
          const len = input.value.length;
          input.setSelectionRange(len, len);
        } else {
          input.select();
        }
      }
    });
  }

  /**
   * strict+options 컬럼의 셀 쓰기 검증 — 수동 편집(`_commitEdit`)과 붙여넣기
   * (`_pasteFromText`) 양쪽이 같은 규칙을 따르게 하는 공용 관문(소비자 실측:
   * 붙여넣기가 이 검증을 우회해 "타이핑하면 막히고 붙여넣으면 그냥 들어가는"
   * 비대칭이 있었다). 빈 문자열은 strict 컬럼에서도 항상 허용(기존 계약 유지).
   */
  private _isValidCellValue(row: number, col: number, value: string): boolean {
    const colDef = this.columns?.[col];
    if (!colDef?.strict || !colDef?.options || value === '') return true;
    const allOptions = this._getColOptions(row, col) ?? [];
    return allOptions.includes(value);
  }

  private _commitEdit() {
    if (!this._editing) return;
    const { row, col } = this._editing;

    // strict 모드 검증: 옵션 목록에 없고 빈 문자열이 아니면 커밋 무시
    if (!this._isValidCellValue(row, col, this._editVal)) {
      this._editing = null;
      this._dropdownItems = [];
      this._dropdownIndex = -1;
      this._isDropdownClick = false;
      this.requestUpdate();
      this._containerEl?.focus();
      return;
    }

    const prevVal = this._data[row]?.[col] ?? '';
    const newData = this._data.map(r => [...r]);
    newData[row][col] = this._editVal;
    this._data = newData;
    this._editing = null;
    this._dropdownItems = [];
    this._dropdownIndex = -1;
    if (this._editVal !== prevVal) {
      this._recompute();
      this._pushHistory();
      this._emitChange();
    }
    this.requestUpdate();
    this._containerEl?.focus();
  }

  private _cancelEdit() {
    this._editing = null;
    this._dropdownItems = [];
    this._dropdownIndex = -1;
    this.requestUpdate();
    this._containerEl?.focus();
  }

  private _clearSelection() {
    if (!this._sel) return;
    const { minRow, maxRow, minCol, maxCol } = normalizeRange(this._sel);
    const newData = this._data.map(r => [...r]);
    for (let r = minRow; r <= maxRow; r++) {
      for (let c = minCol; c <= maxCol; c++) {
        if (!this._isColReadonly(r, c)) newData[r][c] = '';
      }
    }
    this._data = newData;
    this._recompute();
    this._pushHistory();
    this._emitChange();
    this.requestUpdate();
  }

  // ──────────────────────────────────────────
  // 유틸리티
  // ──────────────────────────────────────────

  private _select(row: number, col: number) {
    this._sel = { anchor: { row, col }, focus: { row, col } };
    this.requestUpdate();
    this._scrollCellIntoView(row, col);
  }

  private _scrollCellIntoView(row: number, col: number) {
    this.updateComplete.then(() => {
      const td = this.renderRoot.querySelector(
        `td[data-row="${row}"][data-col="${col}"]`
      ) as HTMLElement | null;
      td?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  }

  private _getCellFromEvent(e: MouseEvent): CellPos | null {
    const target = (e.target as HTMLElement).closest('td[data-row]') as HTMLElement | null;
    if (!target) return null;
    const row = parseInt(target.dataset.row ?? '-1');
    const col = parseInt(target.dataset.col ?? '-1');
    if (row < 0 || col < 0) return null;
    return { row, col };
  }

  private _isColReadonly(row: number, col: number): boolean {
    const ro = this.columns?.[col]?.readonly;
    const readonly = typeof ro === 'function' ? ro(row) : (ro ?? false);
    return readonly || this._isColComputed(row, col);
  }

  /**
   * compute가 이 (row, col)에 대해 실제로 계산값을 내는지 — undefined 반환만 "계산 대상
   * 아님"이다. 예외는 다르게 취급한다: _recompute()는 예외가 나도 그 셀을 ''로 계속 덮어
   * 쓰므로(문서화된 계약), 여기서도 readonly/computed로 판정해야 편집 가능처럼 보이는데
   * 다음 재계산에서 조용히 지워지는 불일치가 생기지 않는다.
   */
  private _isColComputed(row: number, col: number): boolean {
    const fn = this.columns?.[col]?.compute;
    if (typeof fn !== 'function') return false;
    try {
      return fn(row, this._data) !== undefined;
    } catch {
      return true;
    }
  }

  /**
   * `required`/`validator` 검증 — `_isColComputed`와 같은 이유로 렌더마다 계산하고
   * 별도 캐시 상태를 두지 않는다(사용자 콜백이라 예외 가능성도 같은 방식으로 가드).
   * 통과하면 `null`, 실패하면 표시할 메시지를 반환한다.
   */
  private _cellValidationError(row: number, col: number): string | null {
    const colDef = this.columns?.[col];
    if (!colDef) return null;
    const value = this._data[row]?.[col] ?? '';
    if (colDef.required && value === '') {
      return Locale.getValue('valueMissing');
    }
    if (colDef.validator) {
      try {
        return colDef.validator(value, row, this._data);
      } catch {
        // `_isColComputed`와 같은 방향의 선택 — 예외를 "통과"로 삼키면 소비자의
        // 검증 콜백 버그가 조용히 숨는다. 렌더는 깨지면 안 되므로 잡되, 실패
        // 쪽으로 fail-safe한다(무해 보다 가시성).
        return 'Validator threw an error';
      }
    }
    return null;
  }

  /** 숫자인가 — 앱 로케일로 읽는다(`parseNumber`). 종전에는 쉼표를 전부 묶음으로 지워 `1,5` 를 15 로 셌다. */
  private _isNumeric(value: string): boolean {
    if (!value || !value.trim()) return false;
    return parseNumber(value) !== null;
  }

  /** 서식 코드의 섹션 색은 테마 상태 색으로 칠한다(표와 같은 톤 — 글자색 그 자체가 아니다). */
  private _renderFormatted(f: FormattedNumber): TemplateResult | string {
    return f.tone ? html`<span class="format-tone" data-tone=${f.tone}>${f.text}</span>` : f.text;
  }

  /** 열의 format 설정에 따라 표시값을 반환. format 미설정 시 원본 반환. */
  private _formatValue(value: string, col: number, row: number): FormattedNumber {
    const fmt = this.columns?.[col]?.format;
    if (!fmt || !value) return { text: value };
    try {
      if (typeof fmt === 'function') {
        return { text: fmt(value, row) };
      }
      // 셀 글자는 앱 로케일로 읽는다(`1,5` 는 1.5, `1.234,5` 는 1234.5) — 숫자가 아니면 서식 코드의 텍스트 섹션으로.
      const num = parseNumber(value);
      // 구분자·소수점은 앱 로케일을 따른다(같은 파일의 문구가 `Locale` 을 따르듯).
      const out = applyNumberFormat(num ?? value, fmt);
      if (out) return out;
      warnUnsupported(fmt as string);
      return { text: value };
    } catch {
      return { text: value };
    }
  }

  /** compute 열을 재계산 (열 순서 좌→우, 행 순서 위→아래) */
  private _recompute() {
    if (!this.columns?.some(c => c.compute)) return;
    for (let c = 0; c < this._colCount; c++) {
      const fn = this.columns?.[c]?.compute;
      if (!fn) continue;
      for (let r = 0; r < this._rowCount; r++) {
        try {
          const result = fn(r, this._data);
          if (result !== undefined) this._data[r][c] = result;
        } catch {
          this._data[r][c] = '';
        }
      }
    }
  }

  private _getColOptions(row: number, col: number): string[] | null {
    const colDef = this.columns?.[col];
    if (!colDef?.options) return null;
    return typeof colDef.options === 'function'
      ? colDef.options(row, col)
      : colDef.options;
  }

  /** 선택지 거르기 — components 의 검색 일치(대소문자 · 발음 기호 접기 · 한글 초성 · 조합 중 음절), 선택기 · 표 필터와 같다. */
  private _filterOptions(options: string[], query: string, composing = false): string[] {
    if (!query) return options;
    return options.filter(o => Locale.matchesSearch(o, query, { composing }));
  }

  private _emitChange() {
    this._emit('change', { data: this._data });
  }

  /** Dispatches one of {@link SimpleSheetEventMap}'s events — a detail that drifts from the map fails to compile. */
  private _emit<K extends keyof SimpleSheetEventMap>(type: K, detail: SimpleSheetEventMap[K]['detail']): void {
    this.fire(type, { detail });
  }

  // ──────────────────────────────────────────
  // 공개 API
  // ──────────────────────────────────────────

  /** 현재 데이터를 2D 배열로 반환 */
  getData(): string[][] {
    return this._data.map(r => [...r]);
  }

  /**
   * The data read as numbers in the app's locale (`parseNumber` from `@iyulab/components`):
   * `1,5` and `1.5` are both 1.5, `1.234,5` and `1,234.5` are both 1234.5. A cell that is empty or
   * not a number is `null` — never a partial number — so a consumer can tell "skip" from "zero".
   */
  getNumbers(): (number | null)[][] {
    return this._data.map(r => r.map(v => (v && v.trim() ? parseNumber(v) : null)));
  }

  /**
   * 정의된 columns의 key를 기준으로 객체 배열로 반환.
   * columns 미설정시 A, B, C... 키를 사용.
   */
  getDataAsObjects(): Record<string, string>[] {
    if (!this.columns?.length) {
      return this._data.map(row =>
        Object.fromEntries(row.map((v, i) => [this._colLabel(i), v]))
      );
    }
    return this._data.map(row =>
      Object.fromEntries(
        this.columns!.map((col, i) => [col.key ?? this._colLabel(i), row[i] ?? ''])
      )
    );
  }

  /** 데이터를 직접 설정하고 재렌더링 */
  setData(data: string[][]) {
    this.data = data;
    this._syncData();
    this.requestUpdate();
  }

  /** 특정 셀 값 설정 */
  setCell(row: number, col: number, value: string) {
    if (row >= 0 && row < this._data.length && col >= 0 && col < this._colCount) {
      const newData = this._data.map(r => [...r]);
      newData[row][col] = value;
      this._data = newData;
      this._recompute();
      this._pushHistory();
      this._emitChange();
      this.requestUpdate();
    }
  }

  /** 현재 선택 영역 반환 */
  getSelection(): { minRow: number; maxRow: number; minCol: number; maxCol: number } | null {
    if (!this._sel) return null;
    return normalizeRange(this._sel);
  }

  /** 선택 영역을 프로그래밍 방식으로 설정 */
  setSelection(range: { minRow: number; maxRow: number; minCol: number; maxCol: number }) {
    const minRow = Math.max(0, Math.min(range.minRow, this._rowCount - 1));
    const maxRow = Math.max(0, Math.min(range.maxRow, this._rowCount - 1));
    const minCol = Math.max(0, Math.min(range.minCol, this._colCount - 1));
    const maxCol = Math.max(0, Math.min(range.maxCol, this._colCount - 1));
    this._sel = {
      anchor: { row: minRow, col: minCol },
      focus: { row: maxRow, col: maxCol },
    };
    this.requestUpdate();
  }

  /** 전체 셀 선택 */
  selectAll() {
    this._sel = {
      anchor: { row: 0, col: 0 },
      focus: { row: this._rowCount - 1, col: this._colCount - 1 },
    };
    this.requestUpdate();
  }

  /**
   * 현재 데이터 전체를 `required`/`validator`로 검사해 실패한 셀 목록을 반환한다.
   * (형제 컴포넌트 `URichTable`은 편집 커밋 시점에만 내부 상태로 검증하고 공개
   * 조회 수단이 없다 — `USimpleSheet`는 붙여넣기·채우기로 여러 셀이 한 번에
   * 바뀌므로 "지금 시트 전체가 유효한가"를 한 번에 물을 수 있는 공개 메서드가
   * 필요하다.)
   */
  getValidationErrors(): { row: number; col: number; message: string }[] {
    const errors: { row: number; col: number; message: string }[] = [];
    for (let r = 0; r < this._data.length; r++) {
      for (let c = 0; c < (this._data[r]?.length ?? 0); c++) {
        const message = this._cellValidationError(r, c);
        if (message) errors.push({ row: r, col: c, message });
      }
    }
    return errors;
  }

  /** Undo 가능 여부 */
  get canUndo(): boolean { return this._historyIndex > 0; }

  /** Redo 가능 여부 */
  get canRedo(): boolean { return this._historyIndex < this._history.length - 1; }
}

/** Typed listeners for {@link SimpleSheetEventMap} — element-scoped (`change` is also a native event name). */
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- typed event listeners (the DOM's own `HTMLMediaElementEventMap` pattern): the merged addEventListener/removeEventListener overloads are implemented by EventTarget
export interface USimpleSheet {
  addEventListener<K extends keyof SimpleSheetEventMap>(type: K, listener: (this: USimpleSheet, ev: SimpleSheetEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
  addEventListener<K extends keyof HTMLElementEventMap>(type: K, listener: (this: USimpleSheet, ev: HTMLElementEventMap[K]) => unknown, options?: boolean | AddEventListenerOptions): void;
  addEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions): void;
  removeEventListener<K extends keyof SimpleSheetEventMap>(type: K, listener: (this: USimpleSheet, ev: SimpleSheetEventMap[K]) => unknown, options?: boolean | EventListenerOptions): void;
  removeEventListener<K extends keyof HTMLElementEventMap>(type: K, listener: (this: USimpleSheet, ev: HTMLElementEventMap[K]) => unknown, options?: boolean | EventListenerOptions): void;
  removeEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions): void;
}

declare global {
  interface HTMLElementTagNameMap {
    'u-simple-sheet': USimpleSheet;
  }
}