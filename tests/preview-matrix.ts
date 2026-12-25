import { LitElement, css, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { matrixGlyph, type MatrixChoice, type MatrixColumn, type MatrixRow } from '../src';
import { previewStyles } from './preview-styles.js';

const choices: MatrixChoice[] = [
  { value: 'yes', label: 'Allowed', glyph: 'check', key: 'A' },
  { value: 'ask', label: 'With approval', glyph: 'half', key: 'P', hint: 'A second person approves each time' },
  { value: 'no', label: 'Denied', glyph: 'dash', key: 'D' },
];
const columns: MatrixColumn[] = [
  { id: 'owner', label: 'Owner', notes: ['2 people'] },
  { id: 'editor', label: 'Editor', notes: ['8 people'] },
  { id: 'member', label: 'Member', notes: ['31 people'] },
  { id: 'guest', label: 'Guest', notes: ['12 people'] },
];
const rows: MatrixRow[] = [
  { id: 'view', label: 'View documents', group: 'Documents' },
  { id: 'edit', label: 'Edit documents', group: 'Documents', hint: 'Also creates them' },
  { id: 'delete', label: 'Delete documents', group: 'Documents' },
  { id: 'invite', label: 'Invite people', group: 'Workspace' },
  { id: 'billing', label: 'Change the plan', group: 'Workspace' },
];
/** One letter per column: yes, ask (`p`), no. */
const saved: Record<string, string> = { view: 'yyyy', edit: 'yypn', delete: 'ypnn', invite: 'yypn', billing: 'ynnn' };
const words: Record<string, string> = { y: 'yes', p: 'ask', n: 'no' };

@customElement('preview-matrix')
export class PreviewMatrix extends LitElement {
  @state() private draft = new Map<string, string>();
  @state() private column = 'editor';

  private savedValue(row: string, column: string) {
    return words[saved[row][columns.findIndex((c) => c.id === column)]];
  }

  private change(row: string, column: string, value: string) {
    const draft = new Map(this.draft);
    if (value === this.savedValue(row, column)) draft.delete(`${row}|${column}`);
    else draft.set(`${row}|${column}`, value);
    this.draft = draft;
  }

  render() {
    return html`
      <h1>u-matrix</h1>
      <p>A table whose cells are what is edited. Move with the arrow keys and press A, P or D, or press a cell to choose.
        Edits are outlined until they are discarded.</p>
      <div class="bar">
        ${choices.map((c) => html`<span class="key">${matrixGlyph(c.glyph)} ${c.label}</span>`)}
        <button ?disabled=${!this.draft.size} @click=${() => { this.draft = new Map(); }}>Discard edits (${this.draft.size})</button>
      </div>
      <label class="pick">Role
        <select @change=${(e: Event) => { this.column = (e.target as HTMLSelectElement).value; }}>
          ${columns.map((c) => html`<option value=${c.id} ?selected=${c.id === this.column}>${c.label}</option>`)}
        </select>
      </label>
      <u-matrix
        label="Permissions by role" corner="Permission" selectable-columns single-below="600"
        .choices=${choices} .columns=${columns} .rows=${rows}
        .selectedColumn=${this.column}
        .cell=${(row: MatrixRow, column: MatrixColumn) => {
          const before = this.savedValue(row.id, column.id);
          const value = this.draft.get(`${row.id}|${column.id}`);
          return value ? { value, was: before, mark: 'changed' as const, note: 'edited' } : { value: before };
        }}
        @cell-change=${(e: CustomEvent) => this.change(e.detail.row, e.detail.column, e.detail.value)}
        @column-select=${(e: CustomEvent) => { this.column = e.detail.column; }}
      ></u-matrix>
    `;
  }

  static styles = [previewStyles, css`
    .key { display: inline-flex; align-items: center; gap: 0.35rem; }
    .pick { display: none; margin-bottom: 1rem; }
    @media (max-width: 660px) { .pick { display: block; } }
  `];
}
