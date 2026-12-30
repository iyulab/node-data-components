# u-matrix

```ts
import '@iyulab/data-components/dist/components/u-matrix/UMatrix.js';
```

**Tag:** `u-matrix`

A table whose cells are the things being edited — not its rows. Who may do what, which plan has which feature, which
shift covers which day: rows and columns are both names, and every cell holds one of a few values, drawn as a shape. For a
list of records with fields, use `u-rich-table`.

```html
<u-matrix label="Permissions by role" corner="Capability" selectable-columns></u-matrix>
```

```ts
import type { MatrixCell } from '@iyulab/data-components';

const el = document.querySelector('u-matrix')!;
const values = new Map<string, string>([['edit|guest', 'no']]);
const cellOf = (row: string, column: string): MatrixCell => ({ value: values.get(`${row}|${column}`) ?? 'yes' });

el.choices = [
  { value: 'yes', label: 'Allowed', glyph: 'check', key: 'A' },
  { value: 'ask', label: 'With approval', glyph: 'half', key: 'P', hint: 'A second person approves each time' },
  { value: 'no', label: 'Denied', glyph: 'dash', key: 'D' },
];
el.columns = [
  { id: 'clerk', label: 'Clerk', notes: ['5 people'] },
  { id: 'guest', label: 'Guest', notes: ['38 people'] },
];
el.rows = [
  { id: 'view', label: 'View records', group: 'Records' },
  { id: 'edit', label: 'Edit records', group: 'Records', hint: 'Also creates them' },
];
el.cell = (row, column) => cellOf(row.id, column.id);

el.addEventListener('cell-change', (e) => {
  values.set(`${e.detail.row}|${e.detail.column}`, e.detail.value);
  el.cell = (row, column) => cellOf(row.id, column.id); // a new function: draw again
});
```

**The app holds the values.** `cell` says what a cell shows; `cell-change` says what was picked, and the cell looks the
same until `cell` says otherwise. So a change can wait in a draft, be refused, or change other cells too (a parent whose
children inherit). Give `cell` a new function when the values changed — in a Lit template an inline arrow function does.

**What a cell can show**

| Field | How it looks | For |
|-------|--------------|-----|
| `value` | The shape of that choice | The value in force |
| `inherited` | Paler, without the corner dot | A value that comes from a parent or a default |
| `picked` | The tick in the list of choices | A cell set to «inherit»: `value` is what it gets, `picked` is `'inherit'` |
| `mark: 'changed'` | An outline | Edited and not saved |
| `mark: 'blocked'` | A red outline and fill | An edit that cannot be saved as it is |
| `mark: 'conflict'` | An amber outline and fill | It changed elsewhere meanwhile |
| `was` | A small shape in the corner, when it differs from `value` | The value before the edit |
| `content` | What the app draws, in place of the shape | A summary of a few facts — see «Cells the app draws and opens» |
| `faded` | Fainter; in full under the pointer or focus | It does not match the reader's filter. A row takes `faded` too |
| `note` | — | More words for the accessible name: «inherited from Guest», «in draft, was Denied» |

A cell is named `"<column>, <row>: <value>, <note>"` (`name`, or a string `content`, in place of the value). The marks are drawn, not spoken — say in `note` what they mean.

**Choices only some cells have** come from `moreChoices` and stand after `choices`:

```ts
el.moreChoices = (row, column) => column.id === 'clerk'
  ? [{ value: 'inherit', label: 'Inherit from Guest', glyph: 'dash', key: ['I', 'Delete'], hint: 'Currently denied there' }]
  : [];
```

**Keyboard.** The table is one Tab stop.

| Key | What happens |
|-----|--------------|
| Arrow keys | Move between cells, group headings and (with `selectable-columns`) column headers. A heading keeps the column |
| `Home` `End` | The ends of the row; with `Ctrl` or `Cmd`, the first and last row |
| `Enter` · `Space` | Opens the choices of a cell (or fires `cell-open`), folds a group, selects a column |
| A choice's `key` | Sets the cell without opening the choices. The value already there does nothing |
| `Escape` | Closes the choices. Focus goes back to the cell |

**Groups.** Rows with the same `group` stand under one heading with their count, which folds them. `collapsed` holds the
folded names. When the reader filters, give the matching `rows` and an empty `collapsed`, so that nothing found stays
hidden. `groupNote` adds words to a heading («4 in draft»).

**Cells the app draws and opens.** People by days, bays by hours: a cell sums up a few facts, and pressing it opens the
app's own panel. Give `content`, and set `cell-action="open"`:

```ts
import { html } from 'lit';

const board = document.querySelector('u-matrix')!;
board.cellAction = 'open';
board.columns = [
  { id: '2026-12-04', label: '4', notes: ['Fri'], now: true },
  { id: '2026-12-05', label: '5', notes: ['Sat'], width: '44px', shaded: true },
];
board.rows = [{ id: 'kim', label: 'Kim' }, { id: 'lee', label: 'Lee', faded: true }];
board.cell = (row, column) => row.id === 'kim' && column.id === '2026-12-04'
  ? { content: html`<span>09:02</span><br><b class="late">18:40</b>`, name: 'in 09:02, out 18:40', note: 'over hours' }
  : {};

board.addEventListener('cell-open', ({ detail }) => {
  // open your panel for detail.row and detail.column; when it closes:
  void board.focusCell(detail.row, detail.column);
});
```

- `content` is a string (line breaks are kept) or a Lit template. The cell is a button, so put no controls in it. A template
  needs `name`, the words a screen reader says.
- A template is drawn in the shadow root: the page's CSS does not reach it. Hand `stylesheets` the sheets it needs.
- With `cell-action="open"` a press, `Enter` and `Space` fire `cell-open` — in a `readonly` table too. `choices` and their
  keys are not used. Without it a cell with `content` opens its choices as before.
- A column takes a `width` of its own, `shaded` (a day off) and `now` (today).

**A line under a row.** `notices` puts a line across the table and its content is a slot, so it can carry a button:

```html
<u-matrix>
  <p slot="notice-lock"><b>Nobody could undo this.</b> <button>Undo this change</button></p>
</u-matrix>
```

```ts
document.querySelector('u-matrix')!.notices = [{ id: 'lock', row: 'edit', tone: 'danger' }];
```

**The same shapes elsewhere.** `matrixGlyph(glyph, size?)` returns the shape as a Lit template, for a legend or a list of
what changed. It takes the text colour; put the word beside it.

```ts
import { matrixGlyph } from '@iyulab/data-components';
import { html } from 'lit';

const legend = html`<span>${matrixGlyph('half')} With approval</span>`;
```

**Size.** Give the element a height and the table scrolls inside it, with the header and the row names in view; without
one it is as tall as its rows. Columns share the width down to `--matrix-column-min-width`, then the table scrolls
sideways. With two columns or fewer the cells carry the value in words, which suits a comparison — `endColumn` adds a last
column of words («Wider for Clerk»).

**On a phone.** `single-below="600"` shows one column when the element is narrower than that — `selectedColumn`, or the
first — as a list with the values in words. The headers are not shown then: put a picker for the column above the table and
set `selected-column` from it. A table of two columns keeps
both, as shapes alone and without `endColumn`. On a screen up to 600px wide the choices rise
from the bottom edge; `--matrix-sheet-inset` keeps them clear of a bar that is fixed there.

**Empty and loading.** With no rows the `empty` slot stands under the header. A loading state is the app's (a skeleton in
place of the element).

---

## Properties

| Property | Type | Default | Reflect | Description |
|----------|------|---------|---------|-------------|
| `label` | `string` | — | — | Accessible name of the table |
| `corner` | `string` | `''` | — | What stands over the row names |
| `columns` | `MatrixColumn[]` | `[]` | — | `{ id, label, notes?, width?, shaded?, now? }` — `notes` are lines under the name, `width` a CSS length (property only) |
| `rows` | `MatrixRow[]` | `[]` | — | `{ id, label, hint?, group?, faded? }` (property only) |
| `choices` | `MatrixChoice[]` | `[]` | — | `{ value, label, glyph, hint?, key? }` — `glyph` is `'check'`, `'half'`, `'dash'` or `'ring'`; `key` may be a list, the first is shown (property only) |
| `moreChoices` | `(row, column) => MatrixChoice[]` | — | — | Choices only some cells have (property only) |
| `cell` | `(row, column) => MatrixCell` | — | — | What a cell shows (property only) |
| `cellAction` | `'choices' \| 'open'` | `'choices'` | — | What pressing a cell does: opens its choices, or fires `cell-open` (attribute `cell-action`) |
| `stylesheets` | `CSSStyleSheet[]` | `[]` | — | Constructable sheets adopted into the shadow root, for the markup in `content` (property only) |
| `notices` | `MatrixNotice[]` | `[]` | — | `{ id, row, tone? }` — lines across the table; `tone` is `'neutral'`, `'warning'` or `'danger'` (property only) |
| `endColumn` | `MatrixEndColumn` | — | — | `{ label, text(row) }` — a last column of words; `text` returns a string or `{ text, muted }` (property only) |
| `groupNote` | `(group, rows) => string` | — | — | Words beside a group's count (property only) |
| `collapsed` | `string[]` | `[]` | — | The folded groups (property only) |
| `selectedColumn` | `string` | — | — | The column picked out, by id (attribute `selected-column`) |
| `selectableColumns` | `boolean` | `false` | ✓ | Column headers select their column (attribute `selectable-columns`) |
| `readonly` | `boolean` | `false` | ✓ | Cells are read and moved between, not changed |
| `singleBelow` | `number` | `0` | — | Narrower than this (px), show one column of several (attribute `single-below`) |

## Methods

| Method | Description |
|--------|-------------|
| `focusCell(row, column)` | Moves focus to a cell, unfolding its group and scrolling to it. Resolves to `false` when the cell is not shown |

## Events

| Event | Detail | Description |
|-------|--------|-------------|
| `cell-change` | `{ row, column, value }` | A choice was picked for a cell |
| `cell-open` | `{ row, column }` | A cell was pressed, with `cell-action="open"` |
| `column-select` | `{ column }` | A column header was pressed; `selectedColumn` already holds it |
| `group-toggle` | `{ group, open }` | A group was folded or unfolded; `collapsed` already holds it |

## Slots

| Slot | Description |
|------|-------------|
| `corner` | What stands over the row names, in place of the `corner` text |
| `empty` | Shown under the header while `rows` is empty |
| `notice-{id}` | The content of a line in `notices` |

## CSS Parts

| Part | Description |
|------|-------------|
| `base` | The scrolling box |
| `table` | The table |
| `column-header` | A column's header |
| `row-header` | A row's name |
| `group` | A group's heading |
| `cell` | A cell |
| `notice` | A line across the table |
| `choices` | The list of choices |

## CSS Custom Properties

| Property | Default | Description |
|----------|---------|-------------|
| `--matrix-bg-color` | `--u-panel-bg-color` | The table's surface |
| `--matrix-head-width` | `220px` | Width of the row names |
| `--matrix-column-min-width` | `92px` | Narrowest a column gets before the table scrolls sideways |
| `--matrix-word-column-width` | `150px` | Width of a column whose cells carry words |
| `--matrix-tight-column-width` | `76px` | Width of each of two columns on a narrow table |
| `--matrix-end-width` | `190px` | Width of the end column |
| `--matrix-sheet-inset` | `0px` | Room kept under the choices on a phone |
