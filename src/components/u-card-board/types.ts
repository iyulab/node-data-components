import type { TemplateResult } from 'lit';

/** What the app draws: words, or a Lit template. A template is drawn in the shadow root — style it with `stylesheets`. */
export type BoardContent = TemplateResult | string;

/** A step the work goes through. */
export interface BoardColumn {
  id: string;
  label: string;
  /** A line under the name: what is done and waits, what is stuck. */
  note?: BoardContent;
  /** How many cards it has room for. The room that is left is drawn, and so are the cards over it. */
  limit?: number;
  /** In place of the count of cards beside the name: «33 / 60 boxes». */
  count?: BoardContent;
  /** Over the cards: a picture of what the column holds. */
  lead?: BoardContent;
  /** Under the cards: how many more there are, what stands here when there are none. */
  tail?: BoardContent;
  /** Low cards, one line each. */
  compact?: boolean;
}

/** A piece of work. */
export interface BoardCard {
  id: string;
  /** The column it is in. */
  column: string;
  /** Everything a screen reader is to say of it: the drawn content is not read. */
  label: string;
  /** What is drawn on it. Put no controls in it: the card is one. */
  content?: BoardContent;
  /** The last line, beside the action. */
  footer?: BoardContent;
  /** The one thing to do with it without opening it: hand it on to the next column. `label` names the button. */
  action?: { label: string; content: BoardContent };
  /** A heading over the cards that share it. Cards of a group stand together in `cards`. */
  group?: string;
  /** `danger`: stuck. The words for it belong in `label` and `footer`. */
  tone?: 'neutral' | 'danger';
  /** Does not match the reader's filter. It keeps its place, in full under the pointer or focus. */
  faded?: boolean;
  /** The card to look at first. */
  highlighted?: boolean;
  /** Cannot be moved. */
  fixed?: boolean;
}

/** Something the app has to know before a card stands in a column. It is asked in that column. */
export interface BoardQuestion {
  /** The column that asks. */
  column: string;
  /** The card it is about: focus goes back to it. */
  card?: string;
  title: string;
  text?: string;
  /** The answers, in order. The number keys pick them. */
  choices: { id: string; label: string }[];
  /** The words of the last answer, which changes nothing. */
  cancelLabel?: string;
}

/** What to say where a card would stand. */
export interface BoardTip {
  text: string;
  tone?: 'neutral' | 'warning';
}

/** `columns`: side by side. `single`: one at a time, with a bar to change it. */
export type BoardView = 'columns' | 'single';

export interface BoardCardRefDetail {
  id: string;
}
export interface BoardCardMoveDetail {
  id: string;
  /** Where it was let go. */
  column: string;
  from: string;
  via: 'pointer' | 'keyboard';
}
export interface BoardColumnChangeDetail {
  column: string;
}
export interface BoardQuestionAnswerDetail {
  /** The `id` of the answer, `null` when the question was given up. */
  choice: string | null;
}
export interface BoardViewChangeDetail {
  view: BoardView;
}
