import type { TemplateResult } from 'lit';

/** The shape a choice is drawn with: a filled circle with a check, a half-filled circle, a bar, an empty circle. */
export type MatrixGlyph = 'check' | 'half' | 'dash' | 'ring';

/** One thing a cell can be set to. */
export interface MatrixChoice {
  value: string;
  /** Its name, in the list of choices and in a cell's accessible name. */
  label: string;
  glyph: MatrixGlyph;
  /** A second line in the list of choices. */
  hint?: string;
  /** The key that sets it from a cell (`'A'`, `'Delete'`). The first of several is the one shown in the list. */
  key?: string | string[];
}

export interface MatrixColumn {
  id: string;
  label: string;
  /** Lines under the name — a count, where the column gets its values from. */
  notes?: string[];
  /** Its width as a CSS length (`'44px'`, `'3rem'`), for a column that needs less room than the others, or more. */
  width?: string;
  /** Shaded all the way down — a day off, a column out of use. Say why in `notes`. */
  shaded?: boolean;
  /** The column that stands for now: today in a row of days. */
  now?: boolean;
}

export interface MatrixRow {
  id: string;
  label: string;
  /** A second line under the name. */
  hint?: string;
  /** The heading the row stands under. Rows of one group are drawn together, where the group's first row stands. */
  group?: string;
  /** Drawn faded, with all its cells — it does not match what the reader asked for. */
  faded?: boolean;
}

/**
 * Why a cell stands out: `changed` — edited and not saved yet; `blocked` — an edit that cannot be saved as it is;
 * `conflict` — an edit of something that changed elsewhere meanwhile.
 */
export type MatrixMark = 'changed' | 'blocked' | 'conflict';

/** What one cell shows. */
export interface MatrixCell {
  /** The `value` of the choice in force. Leave it out of a cell that has `content` and no choices. */
  value?: string;
  /**
   * What the cell shows in place of the choice's shape: a few short lines, no controls (the cell is a button). A template
   * is drawn in the shadow root — style it with inline custom properties or `stylesheets`.
   */
  content?: TemplateResult | string;
  /** The words for `content` in the accessible name. A string `content` is its own. */
  name?: string;
  /** Drawn faded: it does not match what the reader asked for. */
  faded?: boolean;
  /** The value comes from elsewhere (a parent, a default) and is not set on this cell: drawn paler, without the dot. */
  inherited?: boolean;
  /** The choice ticked in the list, when it is not `value` — a cell set to «inherit» shows the value it gets. */
  picked?: string;
  mark?: MatrixMark;
  /** The value before the edit — a small shape in the corner, when it differs from `value`. */
  was?: string;
  /** More words for the accessible name: where the value comes from, what the mark means. */
  note?: string;
}

/** A line across the table under a row. Its content is the slot `notice-<id>`. */
export interface MatrixNotice {
  id: string;
  /** The row it stands under. It is shown while that row is. */
  row: string;
  tone?: 'neutral' | 'warning' | 'danger';
}

/** A last column of words about each row — a difference, a total. */
export interface MatrixEndColumn {
  label: string;
  text: (row: MatrixRow) => string | { text: string; muted?: boolean };
}

/** Detail of `cell-change`. */
export interface MatrixCellChangeDetail {
  row: string;
  column: string;
  /** The choice that was picked. */
  value: string;
}

/** Detail of `cell-open`. */
export interface MatrixCellOpenDetail {
  row: string;
  column: string;
}

/** Detail of `column-select`. */
export interface MatrixColumnSelectDetail {
  column: string;
}

/** Detail of `group-toggle`. */
export interface MatrixGroupToggleDetail {
  group: string;
  open: boolean;
}
