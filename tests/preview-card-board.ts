import { LitElement, html } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import type { BoardCard, BoardColumn, BoardQuestion } from '../src';
import { previewStyles } from './preview-styles.js';

const columns: BoardColumn[] = [
  { id: 'todo', label: 'To do', compact: true }, { id: 'edit', label: 'Editing', limit: 3 }, { id: 'proof', label: 'Proofs', limit: 2 }, { id: 'done', label: 'Printed' },
];
const work = (id: string, column: string, title: string, note: string): BoardCard => ({ id, column, label: `${title}, ${note}`, content: html`<b>${title}</b>`, footer: note });
const first: BoardCard[] = [
  work('1', 'todo', 'Atlas', 'Monday'), work('2', 'todo', 'Botany', 'Tuesday'), work('3', 'edit', 'Cookbook', 'two chapters left'),
  work('4', 'edit', 'Diary', 'done'), work('5', 'proof', 'Essays', 'out since Friday'), work('6', 'proof', 'Fables', 'back today'),
];

@customElement('preview-card-board')
export class PreviewCardBoard extends LitElement {
  @state() private cards = first;
  @state() private question: BoardQuestion | null = null;
  @state() private pending: { id: string; column: string } | null = null;

  private move(id: string, to: string, sure = false) {
    const column = columns.find((c) => c.id === to)!, used = this.cards.filter((c) => c.column === to).length;
    if (!sure && column.limit !== undefined && used >= column.limit) {
      this.pending = { id, column: to };
      this.question = { column: to, card: id, title: `${column.label} is full`, text: `${column.limit} at a time.`, choices: [{ id: 'over', label: 'Put it in all the same' }] };
      return;
    }
    this.question = null;
    this.cards = [...this.cards.filter((c) => c.id !== id), { ...this.cards.find((c) => c.id === id)!, column: to }];
  }

  render() {
    const next = (c: BoardCard) => columns[columns.findIndex((x) => x.id === c.column) + 1];
    return html`
      <h1>u-card-board</h1>
      <p>Drag a card, or Space and the arrow keys. A full column asks.</p>
      <u-card-board style="block-size:480px" label="Books" .columns=${columns} .question=${this.question}
        .cards=${this.cards.map((c) => { const to = next(c); return to ? { ...c, action: { label: `${c.label}: to ${to.label}`, content: '→' } } : c; })}
        @card-move=${(e: CustomEvent) => this.move(e.detail.id, e.detail.column)}
        @card-action=${(e: CustomEvent) => { const c = this.cards.find((x) => x.id === e.detail.id)!; this.move(c.id, next(c).id); }}
        @question-answer=${(e: CustomEvent) => { this.question = null; if (e.detail.choice && this.pending) this.move(this.pending.id, this.pending.column, true); }}></u-card-board>`;
  }

  static styles = [previewStyles];
}
