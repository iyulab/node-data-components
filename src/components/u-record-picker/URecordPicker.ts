import { html, PropertyValues } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { live } from 'lit/directives/live.js';

import '@iyulab/components/dist/components/field/UField.js';
import '@iyulab/components/dist/components/icon/UIcon.js';
import '@iyulab/components/dist/components/button/UButton.js';
import '@iyulab/components/dist/components/spinner/USpinner.js';
import '@iyulab/components/dist/components/popover/UPopover.js';
import '@iyulab/components/dist/components/option/UOption.js';
import '@iyulab/components/dist/components/dialog/UDialog.js';
import '../u-rich-table/URichTable.js';

import { UFormControlElement } from '@iyulab/components/dist/components/UFormControlElement.js';
import { Locale } from '@iyulab/components/dist/utilities/Locale.js';
import type { UPopover } from '@iyulab/components/dist/components/popover/UPopover.js';
import type { UDialog } from '@iyulab/components/dist/components/dialog/UDialog.js';
import type { URichTable } from '../u-rich-table/URichTable.js';
import type { ColumnDef } from '../u-rich-table/types.js';
import { messages } from '../../utilities/messages.js';
import type { PickerItem } from './types.js';
import { styles } from './styles.js';
import { isImeComposing } from '@iyulab/components/dist/utilities/keyboard.js';
import { CompositionTracker, replayInput } from '@iyulab/components/dist/utilities/composition.js';
import { delegate } from '@iyulab/components/dist/utilities/listenInShadow.js';

let pickerId = 0;

/**
 * Form control that picks one record from a remote-searched list. Typing filters an inline
 * dropdown; Enter (with nothing highlighted) or the trailing find button opens a modal lookup
 * dialog backed by `u-rich-table`.
 *
 * @slot header - Extra content above the dialog's search bar.
 * @slot footer - Replaces the dialog's default Cancel/Confirm buttons.
 *
 * @event change - Fired when the selected record changes (bubbles, composed, non-cancelable —
 *   same contract as `USelect`/`UInput`). Read `.value` (id) and `.selectedItem` (full record)
 *   from the target.
 */
@customElement('u-record-picker')
export class URecordPicker extends UFormControlElement<string> {
  static styles = [super.styles, styles];
  protected static fieldBox = true;

  /** Async lookup — shared by the inline dropdown and the dialog's search bar. */
  @property({ attribute: false }) search!: (query: string) => Promise<PickerItem[]>;
  /** Column definitions for the lookup dialog's `u-rich-table` (same shape as `u-rich-table`). */
  @property({ type: Array }) columns: ColumnDef[] = [];
  /**
   * Stylesheets for the lookup dialog's table — handed to its `u-rich-table` as `stylesheets`, so markup a column's
   * `render` returns can be styled there (page CSS does not reach inside the table). A property, not an attribute.
   */
  @property({ attribute: false }) stylesheets: CSSStyleSheet[] = [];
  /** Lookup dialog header title. Defaults to a localized "Select a record". */
  @property({ type: String, attribute: 'dialog-title' }) dialogTitle?: string;
  /** Placeholder text for the main input. */
  @property({ type: String }) placeholder?: string;
  /** Show a clear ("x") button when a value is selected. */
  @property({ type: Boolean, reflect: true }) clearable = false;
  /** Inline-dropdown search debounce, in ms. */
  @property({ type: Number }) debounce = 250;

  @query('.container', true) containerEl?: HTMLElement;
  @query('input.main-input', true) inputEl?: HTMLInputElement;
  @query('u-popover', true) popoverEl?: UPopover;
  @query('u-dialog', true) dialogEl?: UDialog;
  @query('u-rich-table', true) tableEl?: URichTable;

  /** Typed text — distinct from `.value` (the committed id). */
  @state() private query = '';
  @state() private items: PickerItem[] = [];
  @state() private loading = false;
  @state() private activeIndex = -1;
  /** 인라인 결과 목록이 열려 있는가 — 콤보박스의 `aria-expanded`. */
  @state() private listOpen = false;
  private readonly listId = `u-record-picker-list-${++pickerId}`;
  @state() private error = false;
  /** 마지막 검색이 끝났는데 결과가 없다 — 목록이 닫혀 화면에는 아무것도 뜨지 않으니 보조기술에만 알린다. */
  @state() private noResults = false;

  private inlineDebounceTimer?: number;
  private inlineSearchSeq = 0;

  private dialogDebounceTimer?: number;
  private dialogSearchSeq = 0;

  @state() private dialogQuery = '';
  @state() private dialogItems: PickerItem[] = [];
  @state() private dialogLoading = false;
  @state() private pendingId: string | null = null;
  @state() private dialogError = false;

  private _selectedItem: PickerItem | null = null;
  /** The full record behind `.value`, or `null` before any selection. */
  get selectedItem(): PickerItem | null {
    return this._selectedItem;
  }

  /**
   * 지우기 버튼. `reset()` 은 폼 리셋 경로라 이벤트를 내지 않으므로, 사용자 동작인 여기서는
   * 선택을 확정하는 경로와 같은 `change` 를 낸다. 형태는 `u-input` 의 지우기 버튼을 따른다.
   */
  private handleClearClick = (e: Event): void => {
    e.stopImmediatePropagation();
    const hadValue = !!this.value;
    window.clearTimeout(this.inlineDebounceTimer);
    this.items = [];
    this.popoverEl?.hide();
    this.reset();
    if (hadValue) this.emitChange();
    // 지우면 이 버튼이 숨는다 — 포커스를 입력칸으로 옮기지 않으면 문서 맨 앞으로 떨어진다.
    this.inputEl?.focus();
  };

  private handleClearKeydown = (e: KeyboardEvent): void => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    this.handleClearClick(e);
  };

  render() {
    return html`
      <u-field part="field"
        ?required=${this.required}
        ?disabled=${this.effectivelyDisabled}
        ?invalid=${this.invalid}
        .label=${this.label}
        .description=${this.description}
        .validationMessage=${this.validationMessage}
      >
        <div class="container" part="container">
          <!-- 인라인 검색 칸은 콤보박스다(APG editable combobox with list autocomplete) — 결과 목록을 가리키고, ↑↓ 로
               옮긴 후보를 aria-activedescendant 로 알린다(목록은 같은 섀도 안이라 IDREF 가 닿는다). -->
          <input class="main-input" type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-haspopup="listbox"
            aria-expanded=${this.listOpen ? 'true' : 'false'}
            aria-controls=${this.listId}
            aria-activedescendant=${ifDefined(this.listOpen && this.activeIndex >= 0 ? `${this.listId}-${this.activeIndex}` : undefined)}
            aria-label=${ifDefined(this.label)}
            ?disabled=${this.effectivelyDisabled}
            ?readonly=${this.readonly}
            placeholder=${ifDefined(this.placeholder)}
            .value=${live(this.query)}
            @compositionstart=${this.inlineIme}
            @compositionupdate=${this.inlineIme}
            @compositionend=${this.inlineIme}
            @input=${this.handleInlineInput}
            @keydown=${this.handleInlineKeydown}
          />
          <u-icon class="suffix-item clear-btn"
            ?hidden=${!this.clearable || !this.value || this.effectivelyDisabled || this.readonly}
            role="button"
            tabindex="0"
            aria-label=${Locale.getValue('clear')}
            lib="internal" name="x"
            ${delegate('click', this.handleClearClick)}
            @keydown=${this.handleClearKeydown}
          ></u-icon>
          <u-button class="suffix-item find-btn" appearance="plain"
            ?disabled=${this.effectivelyDisabled}
            aria-label=${messages.text('pickerFind')}
            ${delegate('click', this.openDialog)}
          >
            <u-icon lib="internal" name="search"></u-icon>
          </u-button>
        </div>
      </u-field>

      <!-- 검색 상태 알림 — 목록(팝오버) 안의 글은 «나타나는» 것이라 낭독되지 않는다. 지속하는 live region 이 알린다(u-select 의 상태 줄과 같다). 눈에는 아무것도 더하지 않는다. -->
      <div class="status" role="status">${this.loading ? '' : this.error ? messages.text('pickerSearchError') : this.noResults ? messages.text('noMatch') : ''}</div>

      <u-popover part="popover" role="listbox" id=${this.listId} for=".container" trigger="manual"
        strategy="fixed" placement="bottom-start" offset="1"
        @show=${() => { this.listOpen = true; }}
        @hide=${() => { this.listOpen = false; }}
      >
        ${this.loading
          ? html`<div class="popover-loading"><u-spinner></u-spinner></div>`
          : this.error
            ? html`<div class="no-results">${messages.text('pickerSearchError')}</div>`
            : this.items.length === 0
              ? html`<div class="no-results">${messages.text('noMatch')}</div>`
              : this.items.map((item, i) => html`
                <u-option id=${`${this.listId}-${i}`} .value=${item.id} ?selected=${i === this.activeIndex}
                  ${delegate('click', () => this.commitInline(item))}
                >${item.label}</u-option>
              `)}
      </u-popover>

      <u-dialog placement="center" @hide=${this.handleDialogHide}>
        <span slot="header">${this.dialogTitle ?? messages.text('pickerDialogTitle')}</span>
        <slot name="header"></slot>
        <div class="dialog-search">
          <input type="text" .value=${live(this.dialogQuery)}
            aria-label=${messages.text('pickerSearch')}
            @compositionstart=${this.dialogIme}
            @compositionupdate=${this.dialogIme}
            @compositionend=${this.dialogIme}
            @input=${this.handleDialogSearchInput}
          />
        </div>
        <div class="dialog-error" role="status">${this.dialogError ? messages.text('pickerSearchError') : ''}</div>
        <div class="dialog-table-wrap">
          <!-- 조회 표의 좁은 화면은 이 컴포넌트가 정한다 — 앱은 안쪽 표에 닿지 못한다: 휴대폰에서는 카드(행 열기 = 고르기). -->
          <u-rich-table
            layout="auto"
            .columns=${this.columns}
            .stylesheets=${this.stylesheets}
            row-key="id"
            .data=${this.dialogItems}
            .loading=${this.dialogLoading}
            @row-activate=${this.handleRowActivate}
            @dblclick=${this.handleRowDblClick}
          ></u-rich-table>
        </div>
        <slot name="footer">
          <div class="dialog-footer">
            <u-button appearance="plain" ${delegate('click', () => this.dialogEl?.hide())}
            >${messages.text('pickerCancel')}</u-button>
            <u-button color="primary" ?disabled=${!this.pendingId}
              ${delegate('click', this.confirmDialogSelection)}
            >${messages.text('pickerConfirm')}</u-button>
          </div>
        </slot>
      </u-dialog>
    `;
  }

  /**
   * 두 검색칸의 IME 조합. 조합 중인 음절(«서울» 의 가는 길 «ㅅ» · «성» · «서우»)은 «진행 중» 이라 서버에 묻지 않는다 —
   * 그 질의는 찾는 레코드를 빼고 «결과 없음» 을 보인다. 글자는 담고, 검색은 조합이 끝날 때 확정 글자로 한다.
   */
  private readonly inlineIme = new CompositionTracker(replayInput);
  private readonly dialogIme = new CompositionTracker(replayInput);

  private handleInlineInput = (e: InputEvent) => {
    this.query = (e.target as HTMLInputElement).value;
    this.activeIndex = -1;
    window.clearTimeout(this.inlineDebounceTimer);
    if (this.inlineIme.composing) return;

    if (!this.query) {
      this.inlineSearchSeq++;
      this.items = [];
      this.popoverEl?.hide();
      return;
    }

    this.inlineDebounceTimer = window.setTimeout(() => {
      this.runInlineSearch(this.query);
    }, this.debounce);
  };

  private async runInlineSearch(query: string): Promise<void> {
    const seq = ++this.inlineSearchSeq;
    this.loading = true;
    this.error = false;
    this.noResults = false;
    this.popoverEl?.show(this.containerEl!);
    try {
      const results = await this.search(query);
      if (seq !== this.inlineSearchSeq) return; // superseded by a newer keystroke
      this.items = results;
      this.noResults = results.length === 0;
      await this.updateComplete;
      if (results.length > 0) {
        this.popoverEl?.show(this.containerEl!);
      } else {
        this.popoverEl?.hide();
      }
    } catch {
      if (seq !== this.inlineSearchSeq) return;
      this.items = [];
      this.error = true;
      await this.updateComplete;
      this.popoverEl?.show(this.containerEl!);
    } finally {
      if (seq === this.inlineSearchSeq) this.loading = false;
    }
  }

  private commitInline(item: PickerItem): void {
    this._selectedItem = item;
    this.query = item.label;
    const changed = this.value !== item.id;
    this.value = item.id;
    this.items = [];
    this.noResults = false;
    this.popoverEl?.hide();
    if (changed) this.emitChange();
  }

  private handleInlineKeydown = (e: KeyboardEvent) => {
    // IME 조합 중인 키(한국어 등)는 입력기의 것이다 — 조합을 확정하는 Enter 로 확정·이동·제출하지 않는다.
    if (isImeComposing(e)) return;
    if (e.key === 'Enter' && this.items.length === 0) {
      e.preventDefault();
      this.openDialog();
      return;
    }
    if (this.items.length === 0) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        this.activeIndex = (this.activeIndex + 1) % this.items.length;
        break;
      case 'ArrowUp':
        e.preventDefault();
        this.activeIndex = (this.activeIndex - 1 + this.items.length) % this.items.length;
        break;
      case 'Enter':
        e.preventDefault();
        if (this.activeIndex >= 0) {
          this.commitInline(this.items[this.activeIndex]);
        } else {
          this.openDialog();
        }
        break;
      case 'Escape':
        e.preventDefault();
        this.items = [];
        this.popoverEl?.hide();
        break;
    }
  };

  private openDialog = async (): Promise<void> => {
    this.dialogQuery = this.query;
    this.pendingId = null;
    this.popoverEl?.hide();
    await this.dialogEl?.show();
    this.runDialogSearch(this.dialogQuery);
  };

  private handleDialogSearchInput = (e: InputEvent) => {
    this.dialogQuery = (e.target as HTMLInputElement).value;
    window.clearTimeout(this.dialogDebounceTimer);
    if (this.dialogIme.composing) return;
    this.dialogDebounceTimer = window.setTimeout(() => {
      this.runDialogSearch(this.dialogQuery);
    }, this.debounce);
  };

  private async runDialogSearch(query: string): Promise<void> {
    const seq = ++this.dialogSearchSeq;
    this.dialogLoading = true;
    this.dialogError = false;
    try {
      const results = await this.search(query);
      if (seq !== this.dialogSearchSeq) return;
      this.dialogItems = results;
    } catch {
      if (seq !== this.dialogSearchSeq) return;
      this.dialogItems = [];
      this.dialogError = true;
    } finally {
      if (seq === this.dialogSearchSeq) this.dialogLoading = false;
    }
  }

  /** Single click / focused-row Enter on a non-editable cell — preview only, never closes. */
  private handleRowActivate = (e: CustomEvent<{ id: string }>) => {
    this.pendingId = e.detail.id;
  };

  private handleRowDblClick = (e: MouseEvent) => {
    const path = e.composedPath();
    const tr = path.find(
      (node): node is HTMLElement => node instanceof HTMLElement && node.tagName === 'TR'
    );
    if (!tr) return;
    const rows = Array.from(this.tableEl!.shadowRoot!.querySelectorAll('tbody tr'));
    const index = rows.indexOf(tr);
    const item = this.dialogItems[index];
    if (item) this.commitFromDialog(item);
  };

  private confirmDialogSelection = (): void => {
    const item = this.dialogItems.find((i) => i.id === this.pendingId);
    if (item) this.commitFromDialog(item);
  };

  private commitFromDialog(item: PickerItem): void {
    this._selectedItem = item;
    this.query = item.label;
    const changed = this.value !== item.id;
    this.value = item.id;
    this.dialogEl?.hide();
    if (changed) this.emitChange();
  }

  private handleDialogHide = (): void => {
    this.pendingId = null;
  };

  private emitChange(): void {
    if (!this.novalidate) this.validate();
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }

  protected updated(changedProperties: PropertyValues): void {
    super.updated(changedProperties);
    if (changedProperties.has('value')) {
      this.internals?.setFormValue(this.value ?? '');
    }
  }

  protected setValidity(): void {
    let flags: ValidityStateFlags = {};
    let message = '';
    if (this.required && !this.value) {
      flags = { valueMissing: true };
      message = Locale.getValue('valueMissing');
    }
    this.commit(flags, message, this.containerEl ?? undefined);
  }

  public reset(): void {
    this.value = undefined;
    this.query = '';
    this._selectedItem = null;
    this.invalid = false;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'u-record-picker': URecordPicker;
  }
}
