# Changelog

## [Unreleased]

### Added

- **`u-card-board` — cards in columns, handed from one step to the next.** A card is dragged to another column, or grabbed
  with Space and carried with the arrow keys, with every column announced. A column's `limit` is drawn as places: the room
  that is left stands empty, and cards over it stand under a line. The board holds no work: `card-move` says what was asked
  and the app gives `cards` again. It can ask first, in the column itself (`question`), answered with a press or a number.
  Cards show what the app draws, carry one `action`, and keep focus when they change columns. Narrower than 600px one column
  shows at a time, with a bar to go to the others.
- **`u-matrix` — cells the app draws and opens.** A cell takes `content` (a string or a template, with `name` for a screen
  reader) in place of a choice's shape, and `cell-action="open"` fires `cell-open { row, column }` for a press, Enter and
  Space instead of opening the choices: people by days, with the details of a day beside the table. `stylesheets` styles the
  markup in a cell.
- `u-matrix` — a column takes a `width` of its own, `shaded` (a day off) and `now` (today); a cell or a row takes `faded`,
  for what does not match a filter.

### Changed

- `u-rich-table` — a group whose `groupRenderer` returns nothing (`nothing`, `null`, `undefined`, `''`) has no heading, in the
  table and in cards. It used to leave an empty row.
- `u-matrix` — `MatrixCell.value` is optional in the type, for a cell that only has `content`.

### Fixed

- **Stripes of `u-schedule-board`, `u-card-board` and `u-floor-plan` keep their shape in Firefox** when a theme gives their colours with
  `color-mix()` or `oklch()`; most stripes were missing.
- **`focus()` works on an element that was just added**, as it does on a native one (`u-matrix`, `u-card-board`, `u-floor-plan`, `u-schedule-board`). It waited for nothing and did nothing,
  without an error, until the first render had made the control inside. Needs `@iyulab/components` of the same release.

### Documentation

- The agent skill says to load the token sheet (`@iyulab/components/styles/tokens.css`) or to call `Theme.init()`.

## [0.66.0] - 2026-12-30

### Added

- **`u-matrix` — a table whose cells are what is edited.** Who may do what, which plan has which feature: rows and columns
  you name, and in every cell one of a few values, drawn as a shape. A cell is changed from a list of choices or with one
  key; the arrow keys go through cells, column headers and group headings, and the table is one Tab stop. A cell can show
  that its value is inherited, was edited and not saved, or blocks saving, and `notices` put a line across the table under
  a row. The header and the row names stay in view; `single-below` turns a wide table into a one-column list on a phone.
- **`u-floor-plan` — the plan of a floor, and how full it is.** Racks in a storage room, bays in a car park, lockers: units
  in rows with aisles between them, each a grid of cells filled as far as it is full, with cells over their limit picked
  out. Every unit keeps its place at every width: numbers where there is room, shades and whole units to press where there
  is not, and for many units on a phone a small map with one row large below it. `picking` asks where something should go
  and fades the cells that cannot take it; with `drag-label` the selected cell can be dragged there. `route` draws the way
  from the door. The plan is one Tab stop and the arrow keys go across it.
- **`u-period-chart` — lines and bars over one stretch of time, and a range picked from it.** Lanes stand under each other on
  one time axis with a scale of their own: a season so far against the last one with the weekly difference below, or the
  share that went out on time over the counts behind it. A line can end today in the middle of a week and go on as a
  dotted forecast; words are written at the end of a line, at a point and on the distance between two lines, in place of a
  legend. With `selectable`, dragging or the arrow keys pick a range of slots, and charts given the same `value` show the
  same range.
- **`u-schedule-board` — who does what and when, and moving it.** Rows are machines or people, columns are days, bars are
  pieces of work. A bar is dragged to another time or to a row that accepts it and stretched at its end; the keyboard grabs,
  moves and drops the same way and says each step. Closed time is passed over, two bars at one time are hatched, and links,
  deadlines and the present moment are drawn over the rows. Work from a list outside is dragged in with `carry()`. Narrower
  than 400px it shows one row at a time.
- **`@iyulab/data-components/working-time` — the arithmetic behind it.** `workingEnd`, `nextOpen`, `previousOpen`, `countOpen`
  and `closedSpans` turn «ten hours of work from here» into where it ends when nights and Sundays do not count. No DOM, so a
  server can use the same functions.
- **`u-rich-table` — a user can change column widths (`resizable-columns`, or `resizable` on a column).** Dragging a header's
  end edge changes that column only: the others keep their width and the table scrolls sideways when it no longer fits.
  Double-clicking the edge brings the first width back. On a cell of the column, `Alt` + `←`/`→` does the same from the
  keyboard (with `Shift`, a larger step), and `Delete` on the header cell goes back. `minWidth` and the new `maxWidth` are
  the limits. `column-resize` carries every width the user has set, and giving it back as `columnWidths` restores them.
- **`u-rich-table` — a row-number column (`show-row-numbers`).** Rows are numbered in the order shown: again from 1 after
  a sort, continuing from the pages before in both data modes. The number is left out of copying and of cards.

### Fixed

- **`u-simple-sheet` prints every row that has a value.** Paper got only the rows that fitted the sheet's height on
  screen, with nothing to say that others were left out. The sheet now runs on over as many pages as it needs, with its
  column headers on each, and leaves out the empty rows after the last value — a sheet with no values prints whole, as a
  blank form. One wider than the page is narrowed to it, and long values wrap.
- **`u-rich-table`: the toolbar's filled buttons stay readable under the pointer in the dark theme.** They took the text
  shade of their role as the hover background, which carries no white text there (3.5:1). They darken their own colour
  now, and their text follows `--u-primary-txt-color` / `--u-success-txt-color`, so a theme with a light primary is
  readable too.
- **`u-data-view`, `u-simple-sheet`, `u-histogram` and `u-rich-table` are laid out under a strict content security policy.**
  Column widths, alignment, badge colours and bar heights were written as `style` attributes, which `style-src 'self'`
  refuses; they are set as properties now. A page needs no `'unsafe-inline'` for these elements.

## [0.65.0] - 2026-12-16

### Changed — breaking

- **`@iyulab/components` 4 is required** (peer `^4.0.0`). This package imports components through the named subpaths that
  4.0 introduced, so 3.x no longer works with it; move both in the same install. The 4.0 changelog has the migration
  table for an app's own imports.

## [0.64.0] - 2026-12-11

### Added

- **`u-rich-table` — rows grouped by a column (`groupBy`).** A heading row before each group names the value (an option's
  label, a number with digit grouping) and counts its rows; cards get a heading item. In `data-mode="client"` the table
  brings each group's rows together after sorting and before paging, so a heading counts the whole group, and a row added
  later joins its group. `groupOrder` puts the groups where each value first appears (default) or by value. In server
  mode the host's order stands and a group starts where the value changes. `groupRenderer` draws a heading of your own —
  it gets the group's rows, for a subtotal — and `URichTableReact` takes a React node there. The heading is a row header
  the arrow keys pass over. Nothing changes without `groupBy`.

## [0.63.0] - 2026-12-10

### Added

- **`u-histogram` — a distribution over ordered bins, and a range picked from it.** For the shape of a result beside a
  list: the app gives bins in order (a label, counts by series, optionally the count before other criteria as a faint bar
  behind, axis text) and the element draws them stacked. With `selectable`, a mouse, a pen or a finger drags a range or
  presses one bin, Shift and a click stretch it without dragging, and the keyboard moves a cursor, stretches a range with Shift and picks it with Enter; Escape drops the range and
  is left alone when there is none. The plot is a list box of named bins to a screen reader, mirrors right to left, and
  reads role colours from the theme. `range-input` follows a drag, `range-change` says what was picked.
- **`u-source-facts` — a source text beside the facts read from it.** For checking what was pulled out of a document
  against the document: each passage carries its fact's number, a fact that needs a person is marked in the text and in
  its row (a mark and words, not colour alone) with the reason and a `resolve-<id>` slot for the app's controls, and
  pointing at or focusing a row outlines its passage. When the fact whose controls held focus is settled, focus moves to
  the next fact under review. In a narrow place the text goes above the facts.

## [0.62.1] - 2026-12-09

### Fixed

- **`u-rich-table` no longer fails its first render where `ResizeObserver` is missing** (a test DOM such as jsdom). It was an
  unhandled rejection, which ends a test run as failed although every assertion passes.

## [0.62.0] - 2026-12-07

### Added

- **`u-rich-table` names what a test, a walkthrough or a screen reader looks for.** The actions column header has an
  accessible name (the locale's «Actions») where it had none, and `actions-label` gives it visible text. Header, body and
  totals cells carry `data-col-key` (the column's `key`; `data-col` is a position that changes when columns fold).
  `rowAttributes: (row) => ({ 'data-status': row.status })` puts `data-*` attributes on a row and its card, to find a row
  by a value that is not its key; other names are ignored with a warning.
- **`unpaged` on `u-rich-table`**: a list that loads its whole set shows every row and, in place of the pager, only the
  count («40 in total») — no page buttons with a single page behind them.
- **`ColumnDef.cardLabel`**: a shorter label for a column's line in a card.

### Fixed

- **A card line whose `render` returns nothing (`nothing`, `null`, `undefined`, blank text) is left out**, as the type
  documentation said; it stood as a label with an empty value. An empty array is an empty value too.

- **In `u-rich-table` the row actions shown as text, the error messages and the hovered expand button; the error state
  of `u-data-view`; the error of the record picker dialog; and the coloured number formats of `u-simple-sheet` are
  readable in the dark theme.** They used the colour the theme makes for surfaces, which as text on the dark page
  reaches a contrast of 2.7 to 3.8; they now use the text step of the same role (`--u-<role>-color-strong`, 4.8 or
  more). In the light theme they are slightly darker.

## [0.61.0] - 2026-12-04

### Removed

- **Breaking — importing the package no longer replaces the `adoptedStyleSheets` setter of `ShadowRoot.prototype`, and the
  `@iyulab/data-components/init` entry that installed it early is gone.** The wrapper reached every shadow root on the page:
  emptying the sheets of an element of another library had no effect, in production too. It was written for a style injection
  the package no longer does, and no element here needs it. Migration: delete `import '@iyulab/data-components/init'`.

### Added

- **A totals row in `u-rich-table`.** A column's `aggregate` (`'sum'` · `'avg'` · `'count'` · `'min'` · `'max'`, or a function)
  summarizes every row that passes the filters in `data-mode="client"`; the table's `footerData` gives totals the server
  computed, and its text entry names the row (`{ title: 'Total', amount: 12300 }`). Same names as `@iyulab/flex-table`. The
  footer follows the column alignment, stays in view while the rows scroll, and is one line under the cards on a phone.
- **`ColumnDef.hideBelow`** folds a column away while the table is narrower than that many pixels. Its value stays
  reachable: the row gets an expander that lists the folded columns, and a folded column's total moves to a line of its own.
- **`RowAction.danger`** marks an action that is hard to take back. It takes the danger colour, and in the «⋯» menu it goes
  last, after a divider, in one group with the delete of `deletable` — which now takes the danger colour in the menu too.
- **`row-actions-menu`** folds all row actions into «⋯» in a table that has no `primary` action.
- **A row says which record it is.** Table rows and cards carry `data-row-key` (the row's `rowKey` value; a row without a key
  has none), row-action buttons and menu items carry `data-action` (the action's `event`; `row-delete` for the built-in
  delete), and the «⋯» button is `part="row-more"` — so a test, a script or a guided tour can point at them.

### Fixed

- **The new row puts each value under its own column.** With a column it takes no value for (`editable: false`) before others,
  the values shifted by one column and Tab submitted the row from the wrong field.
- **`layout="auto"` re-measures when the table's width changes without a redraw** — a web font that arrives late could leave
  the choice between table and cards on the old width.

## [0.60.0] - 2026-12-04

### Added

- **Row actions: one next step, the rest behind «⋯».** Mark an action `primary` and `u-rich-table` draws it as a text button
  while the other actions — and the delete of `deletable` — fold into a menu. `show(row)` leaves an action out of the rows
  it does not apply to. Tables without a `primary` action keep their side-by-side buttons.
- **`--dc-actions-width`** sets the width of the actions column of a table with primary actions (default `160px`).

### Changed

- **The actions column stays in view while a table scrolls sideways.** When the columns do not fit, the actions column is
  pinned to the end edge; a table that fits looks as before. Needs `@iyulab/components` 3.8.0 or later (`u-menu-button`).

## [0.59.1] - 2026-11-30

### Fixed

- **`u-record-picker` tells assistive technology when a search found nothing or failed.** The inline field's results list closes when nothing is found, and the failure line inside it only appeared — neither was read aloud. A status line that is always in the page (invisible, a one-pixel box) now says *No matching item* or *Search failed* and is empty again when the next search starts; the dialog's error line is likewise always in the page and announced. Nothing is added to what a sighted user sees.

## [0.59.0] - 2026-11-30

### Added

- **A row action can be disabled per row, and say why.** `RowAction.disabled(row)` keeps the button focusable
  (`aria-disabled`) while it emits nothing; `RowAction.disabledReason(row)` shows the name and the reason as a tooltip on
  hover and focus and makes the reason its accessible description.

### Changed

- **The default Korean loading message is «불러오는 중...»** (was «로딩 중...»), the wording the other packages use. Set
  `loadingMessage` to keep another one.

## [0.58.1] - 2026-11-28

### Fixed

- **Choosing a value in a `u-rich-table` `select` cell editor now changes the cell.** The editor confirmed with the value it
  was opened with, so picking another option closed it and the cell stayed as before, with no `row-update`. The chosen option is
  now the new value and `row-update` is sent once. Related, in the same editor: opening it no longer throws
  `TypeError: input?.select is not a function`; a value the validator rejects stays in the editor with its message (as in the text
  and date editors); a cell whose value matches no option starts with nothing chosen, so the first option can be picked too;
  moving focus away closes the editor; and an editor left untouched no longer reports a number or boolean cell as changed to text.
  A workaround that writes the editor's value from a `change` listener can be removed.
- `u-rich-table` no longer throws `SyntaxError ... must start with '--'` when rows are selected on Chrome and Edge 90–124, which
  refuse a plain custom-state name. `:state(selected)` is published through the new `setCustomState` helper of
  `@iyulab/components` (as `--selected` there), and Escape inside an open date-picker calendar is left to the calendar on those
  engines too (the open state is read through `hasCustomState`). Needs `@iyulab/components` 3.3.0 or later; behaviour on
  Chrome and Edge 125+, Firefox and Safari is unchanged.

## [0.58.0] - 2026-11-18

### Fixed

- **A `u-rich-table` no longer draws a second time when the width its columns need changes but the table-or-cards choice does not.**
  With `layout="auto"` the table measures after it is drawn whether its columns overflow, and kept that width as reactive state, so
  every change of the measured width drew the table again — and in a development build of Lit each one logged «scheduled an update
  after an update completed» in the console of the app (for example when a preview pane opened beside a list). The measured width now
  asks for another draw only when it flips the choice to cards.
- **A `u-rich-table` and a `u-simple-sheet` cell value keeps its own direction in a right-to-left page.** The text of a cell is data the app put there. A
  line of Latin letters in a right-to-left page (a company name, a part number) had the page as its paragraph direction, so its
  full stop and a leading sign jumped to the other end: «Blue Harbor Co.» read «.Blue Harbor Co». Each cell value — and each card
  value and title — is now isolated (`<bdi>`): it reads in its own direction and stands where the cell puts it (the start edge, as the
  alignment says). The `u-simple-sheet` cells are isolated the same way. A left-to-right page is drawn as before.
- **A number typed into a `u-rich-table` number cell editor or the new-row input of a number column keeps its sign in front in a
  right-to-left page.** The editor is the browser's number input, and the new-row input a text input that is read with `Number()`;
  both took the page as their paragraph direction in a right-to-left page: `-1234.5` read `1234.5-`. They are now left-to-right;
  the text still sits at the page's start edge. A left-to-right page is drawn as before, and the new-row input of any other column
  is not touched.

### Added

- **Development-mode warning for an unknown value of an enumerated attribute** (`mode`, `theme`). A template attribute string is not
  type-checked, and a value outside the list matches no style rule, so the element silently rendered as if the attribute were
  unset — nothing in the console. It now logs one `console.warn` per element, attribute and value in development builds,
  naming the values that are accepted; rendering is unchanged and production builds do nothing. Built on `UElement.enumerated`
  of `@iyulab/components`.
- **`custom-elements.json` — a Custom Elements Manifest for every element.** The package ships `dist/custom-elements.json`
  (`@iyulab/data-components/dist/custom-elements.json`, declared in the `customElements` field of `package.json`) so editors,
  documentation tools and AI agents can read each element's attributes, properties, events, slots and CSS parts without
  parsing the source. It is generated at build time (`npm run analyze`) and lists the events an element raises through
  `this.fire()` or `dispatchEvent()` with the type of their `detail`.
- **`u-simple-sheet` `enter-move` — where Enter moves the selection.** `down` (the default, unchanged) moves to the cell below;
  `next` moves to the next cell in reading order as Tab does (onto the start of the next row at the end of a row); `none` stays.
  It applies to Enter while editing (after the value is committed) and to Enter on a selected cell alike, Shift+Enter goes the other
  way, Ctrl+Enter still commits and stays, and the last cell stays selected. A value that is not one of the three reads as `down`.
  Property `enterMove`, attribute `enter-move` — the same setting `flex-table` has.

### Changed

- **Requires `@iyulab/components` ≥ 3.2.0** (the peer range was `>=3.1.0`). The enumerated-attribute lists above use
  `enumeratedValues` from that release; with an older components the module fails to load.
- **`u-rich-table` `dataMode="client"` orders text columns by the app locale.** Digit runs inside text already compared as
  numbers, but the locale was the browser's language, so one app put Hangul before Latin for one user and after it for
  another. It now uses `compareText` from `@iyulab/components` — the locale is `Locale.get()` (`<html lang>`, then the
  browser language, then `en`; `Locale.set('ko')` puts Hangul before Latin), the same order the other tables use. Needs
  `@iyulab/components` 3.1.0 or newer (the peer range moves with it).

## [0.57.0] - 2026-11-11

### Documentation

- `u-rich-table` *Narrow screens*: a table in one pane of a wide, two-pane screen can fall back to cards under `layout="auto"`, and
  cards have no cell grid (no arrow-key movement) — dense keyboard data entry should pin `layout="table"`.

### Fixed

- **`u-data-view` in table mode aligns its column headers to the start of the reading direction.** The header cells were
  `text-align: left`, so in a right-to-left page the header text sat at the far end of its column while the cells below it
  started at the right. Left-to-right rendering is unchanged.
- **`u-simple-sheet` mirrors in a right-to-left page.** Columns run from the right, the row-number column and the corner stay
  pinned to the right edge while the sheet scrolls, the column borders, resize handle, numeric alignment and the option
  dropdown follow the reading direction, and the keys follow the screen: the left arrow goes to the next column, Alt+Shift+left
  widens the selected columns, and dragging the resize handle toward the end edge (to the left) widens the column. Left-to-right
  rendering and keys are unchanged.
- **`u-rich-table` header text, sort mark and adjacent row-action buttons are spaced by the reading direction.** The header
  cells were `text-align: left`, the sort indicator and the gap between two row-action buttons used `margin-left`, so in a
  right-to-left page the header text stuck to the far end and the gaps fell on the wrong side. They now use the logical start
  side, and so does the indent of an expanded detail row (it sat on the left whichever way the page read).
  Left-to-right rendering is unchanged.
- **Horizontal arrow keys follow the screen in a right-to-left page.** In the card grid and list of `u-data-view`, in its layout
  toolbar, in the row-action buttons of `u-rich-table` and in its cell navigation, the left arrow now goes to the next record,
  button or column (the right arrow to the previous one), as in a native radio group; the columns already ran from the right.
  Vertical keys and left-to-right pages are unchanged.
- **Fill down / fill right (Ctrl+D / Ctrl+R) keep a `strict` column's rule.** Typing and pasting already refused a value outside
  the column's `options`, but the fill copied the source value into every cell, so with per-row options (`options(row, col)`) a value
  valid on one row landed on rows where it is not in the list. The fill now skips such a cell and leaves its value, as a paste does.

- **A click on a cell whose `render()` returns a node (an element, or a React node) opens the row again.** A real mouse
  press focuses the `td`, which redrew the table; the node the press landed on was moved into a new wrapper, left the
  document, and the browser did not send the `click`. Only strings and templates, which are updated in place, kept
  working. The returned node is now placed as it is (no wrapper made per draw), and the cell focus a pointer press causes
  is applied to the table's state after the press is released, so a node created fresh on every draw survives the press too.

- **Screen readers no longer announce «clickable» on every cell, row, card and header.** Measured with NVDA in browse
  mode, the cells and headers of `u-simple-sheet` and `u-rich-table`, `u-rich-table` cards, `u-data-view` items and
  the icon buttons of `u-record-picker` and the view toolbar were each announced as «clickable»: they carried a click
  or mousedown listener on the element. The handlers are now heard on the shadow root (`delegate` from
  `@iyulab/components`); what a press does is unchanged.

### Changed

- Requires `@iyulab/components` 2.39.0 or later: the click handlers above use its `delegate` directive.
- **A card leaves out the line of an empty value.** When `u-rich-table` draws its rows as cards, a column whose value is
  `null`, `undefined` or blank text no longer stands as a label with nothing after it — a list with many optional
  columns had cards half made of such lines and fit fewer rows on a phone. `0` and `false` are values and stay. A column
  with a `render` keeps its line (it decides what an empty value shows), and the new column role `card: 'always'`
  keeps it too.
- `u-simple-sheet` filters a cell's option list with the `@iyulab/components` search match, as the select and the table
  filters do — case and diacritics folded (`zoe` finds `Zoë`), Korean initials (`ㅂㅅ` finds `부산`), and a Korean syllable
  still being typed matched by its keystrokes, so the list does not empty half way through a word. It was a
  case-insensitive substring.

## [0.56.2] - 2026-10-31

### Fixed

- **`u-record-picker` decides its lookup table's narrow screen itself** (`layout="auto"` — cards on a phone, a row tap
  picks it). The app cannot reach that inner table, so the table's «choose for narrow screens» console note was one
  the app could not answer.

## [0.56.1] - 2026-10-31

0.56.0 was tagged but not published — its build failed against the published `@iyulab/components` (an `override` of a
member that version does not have). This release carries everything listed below.

### Added

- **`u-simple-sheet` column `format` takes a spreadsheet format code** (`'#,##0원'`, `'0.0%'`, `'#,##0;[Red](#,##0)'`) as well
  as `Intl.NumberFormatOptions` — the same number-format vocabulary as `@iyulab/flex-table` (components
  `applyNumberFormat`). A section color paints as the theme status tone; a code the engine does not support shows the
  value as is and warns once. Needs `@iyulab/components` 2.36.0 or later (the peer range now says so).
- **`u-record-picker` carries `:state(field)`** like the components controls that draw an input box, so a layout that
  stands fields on their bottom edge (`u-list-page` filters) finds it without naming the tag. The state needs
  `@iyulab/components` 2.37.0 or later; under an older one the picker simply does not carry it.
- **`u-rich-table` `filters` is public** — read the active filters, or set them to fill the filter row (a saved view,
  the filters a source holds) without firing `filter-change`. A model the filter row does not make (`number`
  conditions, a `starts` text search) is warned about and left out.
- **`u-rich-table` draws its rows as cards where a table does not suit** — `layout` (`auto` default · `table` · `cards`).
  Under `auto` a phone-width screen (below `card-breakpoint`, 600px by default) or a narrower place where the columns do
  not fit shows each row as a card: the first column (or `card: 'title'`) as its title, the other columns as label and
  value (`card: 'hidden'` leaves one out). Selection, `row-activate` (click or `Enter` on a card), row actions and the
  expanded detail work on cards. A table with editable columns stays a table. `renderCard` draws your own card. When
  `auto` falls back and the app has not set `layout`, the table notes it once in the console so the app can decide. In `URichTableReact`
  `renderCard` may return a React node (mounted per row, like `detailRenderer`).

### Changed

- **`u-rich-table` filters are models — the ones `@iyulab/flex-table` uses (breaking).** `filter-change.detail.filters`
  was `{ [column]: string }`; it is now `{ [column]: model }`: a text cell makes `{ type: 'text', mode: 'contains', value }`,
  a `select` cell `{ type: 'equals', value }`. The detail also carries `keys` (the filtered columns), as flex-table's does.
  A data source that takes flex-table's filters — `createODataSource().setFilters` — now takes this detail unchanged;
  before, the same name carried a different shape and the source dropped it. Read a value as `filters[key].value`.
  The type `FilterState` is replaced by `RichTableFilterModel` and `RichTableFilters`.

### Fixed

- **A `u-simple-sheet` number format no longer writes «-0».** A negative that rounds to zero under the column's
  options now reads `0`.

## [0.55.0] - 2026-10-25

### Added

- **`u-rich-table` `stylesheets` — style the markup a cell renders.** Cell `render` and `detailRenderer` output is
  drawn inside the table's shadow root, so page CSS — utility classes, a house theme's markers — came out unstyled
  there (a progress mark drew at size 0). Constructable stylesheets set on `stylesheets` are adopted into the shadow
  root next to the table's own styles; reassigning replaces the set. Same name and meaning as `flex-table`'s.
- **`u-data-view` and `u-record-picker` take `stylesheets` too.** `u-data-view` adopts them next to its own styles, so
  `renderCard` and `renderCell` markup can be styled; `u-record-picker` hands them to its lookup table, where a column's
  `render` output is drawn. The three elements that draw consumer markup in a shadow root now take sheets the same way.

## [0.54.0] - 2026-10-24

### Fixed

- **`u-record-picker`'s inline search field is announced as a combobox.** It had no role and no link to its
  suggestion list, so a screen reader heard a plain text field and nothing while ↑/↓ moved through the suggestions.
  It is now a combobox (WAI-ARIA APG editable combobox with list autocomplete) that controls the list, says whether
  the list is open and which suggestion is current (`aria-activedescendant`).

- **`u-rich-table` keeps its outline under a document-wide CSS reset.** In an app with Tailwind's preflight (or any
  `* { border: 0 }` reset) the table lost its border and rounded corners — a document rule beats the shadow root's
  `:host` rule. The box is now a new `base` part inside the shadow root (it carries the toolbar, table and pagination
  and passes a height given to the host on to the table area, as before). A border or padding you set on the host now
  adds outside it; style the box with `::part(base)`.
  A surface that draws its own border around the table (a card) drops the table's with `--dc-table-outline: none`
  and `--dc-table-radius: 0` — they inherit through the host, which `border` on the host no longer reaches.

## [0.53.1] - 2026-10-23

### Fixed

- **`u-rich-table`'s empty, error and loading messages sit in the visible part of a wide table.** When the columns add
  up to more than the table's width, the message was centred across all the columns — near the right edge of what
  shows, or past it with more columns, so an empty result looked like no response. The message now spans the visible
  width of the rows area and stays there while the table scrolls sideways. A table that fits looks as before.

## [0.53.0] - 2026-10-23

### Added

- **`rowKey` on `u-rich-table` and `u-data-view`** (attribute `row-key`) — the field that holds a row's key, or a
  function of the row; default `'_id'`. Selection, expansion, row errors and the `id` of `row-activate` and
  `selection-change` follow it, so records keep their own key (`Id`, a document number) instead of a copied `_id`. The
  same property, with the same meaning, as `flex-table`'s `rowKey`. `RowKey` is exported.
- `u-rich-table`: `selectable` also takes a function of the row — the shape a column's `editable` takes. A row it
  rejects (already shipped, locked) draws a disabled checkbox and is left out of select-all, Shift-range and the Space
  key; select-all's checked state counts only the rows that can be selected.
- `u-rich-table`: a column's `render` may return a Lit template — the same three results `detailRenderer` takes. A
  template used to be drawn as the cell's raw value. `URichTableReact` passes a template through instead of mounting
  it as a React node.

### Fixed

- `u-rich-table`: Shift-clicking a row checkbox selects the whole range, its last row included. The range was added and
  then the checkbox's own toggle removed the clicked row again. A row picked with its checkbox now also anchors the next
  Shift-range (only a cell click did).
- `URichTableReact` and `UDataViewReact`: rows without a key no longer share one React root per column. The wrappers
  keyed a cell's root by `_id`, so every keyless row's React cell mounted into the same root and only the last row
  showed it. They now read the element's `rowKey` and tell keyless rows apart by the row object.

## [0.52.0] - 2026-10-21

### Added

- **Column header descriptions in `u-rich-table`.** `ColumnDef.description` says what a column's values mean — the basis a label cannot carry. An info icon beside the header label opens it as a tooltip (pointer hover, a tap of the icon, or the keyboard reaching the header cell), and the header cell carries it as `aria-description`. The same field `flex-table` columns take.

### Changed

- Console diagnostics begin with `[@iyulab/data-components]`, so a message in a console shared by several packages says which one wrote it (several also say what to do next).

## [0.51.1] - 2026-10-14

### Fixed

- `u-rich-table` takes its font from `--u-font-base` (falling back to the previous `system-ui` stack). Its headers
  and cells were the one part of a themed page that kept the system font; the size still follows the density
  (`--dc-font-size`).

## [0.51.0] - 2026-10-14

### Added

- **`u-rich-table` `hide-toolbar`.** Draws neither the toolbar nor the selection bar below the rows — for a table inside
  a host that shows the selection and its actions itself (a `u-list-page` toolbar with a `u-action-bar`), where the
  table's own «1 selected» repeated the host's. Same convention as `u-data-view`'s `hide-toolbar`. Selection,
  `selection-change` and `:state(selected)` stay.

## [0.50.0] - 2026-10-14

### Added

- **`u-rich-table`: the toolbar and the selection can be styled from outside.** New parts `toolbar`, `selection-bar`
  (the bar below the rows), `selection-info` (the count) and `bulk-actions`, and a custom state `:state(selected)`
  while at least one row is selected — so a theme can draw the toolbar as a bulk-action bar
  (`u-rich-table:state(selected)::part(toolbar) { … }`). Before, the toolbar had only shadow classes and nothing
  outside could tell the selected toolbar from the idle one. The default look is unchanged.

## [0.49.0] - 2026-10-14

### Changed

- **`u-rich-table`: a table with nothing in its toolbar but the selection shows the count and `bulk-actions` below
  the rows.** 0.48.1 kept an empty toolbar row above the header while nothing was selected (so the first selection
  did not push the rows down); the empty band read as a broken header. The selection now appears in a bar between
  the rows and the pager — it still never moves a row — and nothing is drawn while nothing is selected. A table with
  toolbar content (`toolbar-end`, `addable`) shows the selection in that toolbar, as before.
- `u-rich-table`: the selection checkboxes read the selection role (`--u-selection-color`, from `@iyulab/components`),
  falling back to `--u-primary-color` as in 0.48.1.
- Requires `@iyulab/components` 2.24.0 or later (peer range `>=2.24.0`), the first release that defines the
  selection role.

## [0.48.1] - 2026-10-13

### Fixed

- **`u-rich-table`: the first selection no longer pushes the table down.** A `selectable` table with nothing else in its
  toolbar folded the toolbar row away until a row was selected; the first tick opened the «1 selected» row and moved the
  header and every row about 33px down, out from under the pointer — a quick second click selected a different row.
  The row now keeps its place while nothing is selected (no surface, the count and the `bulk-actions` slot hidden and
  out of the tab order) and fills in on the first selection. A table that is not `selectable` and has nothing in its
  toolbar still takes no row.
- **`u-rich-table`: the selection checkboxes use the role colour** (`--u-primary-color`, like `u-checkbox` and
  `@iyulab/flex-table`) instead of the browser's default blue.

## [0.48.0] - 2026-10-13

### Added

- **`u-rich-table`: a column's `editable` can decide per row** — `editable: (row, col) => boolean`, for cells that
  lock with their row's state (a shipped order's quantity). A cell for which it returns `false` opens no editor
  (double-click, Enter — Enter activates the row instead), is skipped by Tab while editing, and is `aria-readonly`.
  Until now the only per-row answer was a `validator` that refused the value after the editor had opened. The same
  form as `@iyulab/flex-table`'s column `editable`.

### Fixed

- **`u-rich-table`'s table-wide `editable` now does what it was documented to do**: `editable = false` locks every
  cell, columns marked `editable` included. The property was declared but never read — a column with
  `editable: true` edited whatever the table said. Its default is now `true` (it was `false` and did nothing), so a
  table whose columns opt in keeps editing as before; set `editable = false` for a read-only view.

## [0.47.2] - 2026-10-13

### Fixed

- `u-record-picker` does not search with a syllable still being composed with an IME (Korean, Japanese, Chinese). A
  pause longer than `debounce` in the middle of typing «서울» sent `search('ㅅ')`, `search('성')` and so on, and showed
  records that did not match what was being typed. Both search boxes now search when the composition ends.
- `u-rich-table` column filters apply when an IME composition ends, not on each composing syllable — the filter row
  used to hide every row at «ㅅ» and report each partial syllable through `filter-change`, which a server-mode table
  turns into a query.

### Changed

- `u-rich-table` client-mode column filters use the same search matching as `u-select` (`Locale.matchesSearch` in
  `@iyulab/components`): diacritics fold as well as case, and a query of Hangul consonants only matches initials
  (`ㅅㄴ` finds `성남`).
- Requires `@iyulab/components` 2.22.0 or later (peer), for its composition helper and search matching.

## [0.47.1] - 2026-10-09

### Changed

- Comments inside the components' `css` styles are no longer shipped. A tagged template's body is a string, so a
  consumer's bundler could not remove them; they were design notes, sent to every browser.

### Documentation

- Examples import `Locale`/`Theme`/`formatCurrency` from their own module in `@iyulab/components`
  (`dist/utilities/…`) — the components barrel registers every component even when one value is taken from it.

## [0.47.0] - 2026-10-08

### Added

- **`u-data-view` `hide-toolbar`.** In a list that switches between views and counts results itself (a table and a
  card view under one switch, with a pager bound to the same data source), the card view's own layout switcher and
  item count were a second switch and a second count. `hide-toolbar` leaves them out — the same convention as
  `u-rich-table`'s `hide-pagination`; `mode` still sets the layout.

- **`UDataViewReact`'s `renderCard` takes a React node** — the card view of a React screen whose table cells are JSX.
  The vanilla `renderCard` may return an element or text as well as a Lit template.

### Fixed

- **`URichTableReact` and `UDataViewReact` keep rows bound to the element.** In a list whose data source binds the
  table (`u-list-page`, `bindSource`), the screen passes no `data` — but the wrapper always passed it, as `undefined`,
  and `@lit/react` assigns every prop it receives on each render: any re-render of the screen emptied the table. Props
  the caller does not give are no longer passed on.
- **React cells live while they are drawn.** The roots of JSX cells (and expanded details) were released by comparing
  with the React `data` prop, so a bound table lost them; they are now released when the table's update no longer draws
  them (a row on another page, a removed column, a collapsed detail).
- **A hidden `u-rich-table` is hidden.** Its host's `display: flex` outranked the browser's `[hidden]` rule, so
  `hidden` did nothing — a list that switches between a table and a card view (which hides the view it is not
  showing) drew both.

## [0.46.1] - 2026-10-07

### Fixed

- **`u-data-view`'s layout switcher is one Tab stop.** Its three buttons were three stops before the records; now
  they are a named toolbar (`role="toolbar"`) that Tab enters once, at the selected layout, with ← / → (wrapping),
  Home and End between the buttons — the same rule as the records below it.

## [0.46.0] - 2026-10-07

### Changed (breaking)

- **`u-rich-table`'s pager is `u-pagination`** (`@iyulab/components` 2.16) — the same pager a list uses on its own,
  instead of a second implementation inside the table. It looks like the other controls of the size scale (buttons,
  a select for the size), wraps on a narrow host, and names its navigation after the table as before
  (*"Orders pagination"*); `pageInfoFormatter` still words the range. Its `page-change` stays the table's: one event per
  click, the same `{ page, pageSize }`.
- The pager's texts come from the `@iyulab/components` locale (`pagination` stays here). The data-components message
  keys `previousPage`, `nextPage`, `pageNumber`, `pageSize` and `rowsPerPage` are gone; register those texts with
  `Locale` of `@iyulab/components` instead.

### Added

- `pageSizes` (`page-sizes="20,50,100"`) — the sizes the pager offers (was fixed at 25 / 50 / 100); empty hides the
  choice.
- `hidePagination` (`hide-pagination`) — draws no pager, for a list that pages with its own `u-pagination` bound to
  the same data source; such a screen showed two pagers.

### Fixed

- The slicing example in the skill reference and `docs/URichTable.md` used one-based page arithmetic
  (`(page - 1) * pageSize`) although `page` is zero-based since 0.42.0.

## [0.45.1] - 2026-10-07

### Fixed

- The skill reference for `u-data-view` split its Properties table in two: the new Events section sat in the middle, so
  `mode`, `columns`, `gridMinWidth`, `gap`, `renderCard` and `renderCell` read as events. The table is whole again and
  the Events section follows it.
- `docs/UDataView.md` showed listeners for `select` and `mode-change`, which the element never fires; it now shows
  `row-activate`.

## [0.45.0] - 2026-10-07

### Added

- **`u-data-view` opens records the way the tables open rows**: a click on a card, list item or table row, or Enter on
  the focused one, fires `row-activate { row, id, via }` — the same event and detail as `u-rich-table` and
  `flex-table`. Before, a click did nothing and the keyboard could not reach a record, so switching a list from table to
  cards lost "open". `id` is the record's `_id` (`#<index>` without one); a click on a control a card renders is not an
  activation. The records are one Tab stop with arrow keys, Home and End between them. `DataViewEventMap` types the
  listener; `UDataViewReact` takes `onRowActivate`.

### Fixed

- `docs/UDataView.md` listed `select` and `mode-change` events the element never fired.

## [0.44.0] - 2026-10-07

### Changed (breaking)

- **`u-data-view` takes the two tables' view vocabulary**: records are `data` (was `items`), and it adds `totalCount`
  (what the toolbar's item count counts — a server-paged list passes the whole count, not one page), `loading` /
  `loadingMessage` (shown in place of the content), `error` (`{ message }`, shown as an alert — a failed load read as
  "no data") and `emptyMessage`. A data source's state can be handed over as is, so a list shows as cards with the same
  binding as a table.

### Migration

- `.items=${rows}` → `.data=${rows}` (`el.items = …` → `el.data = …`).

### Fixed

- The `u-data-view` examples in the README and `docs/UDataView.md` listened to a `select` event the element never
  fires; they no longer do.

## [0.43.2] - 2026-10-07

### Fixed

- **`u-rich-table` no longer opens a row when a control in its cell is pressed.** A click on a link, a button or a
  field a column's `render` draws (a Delete button, a mail link) also fired `row-activate`, so pressing «Delete» in a
  list that opens rows on click navigated away. Requires `@iyulab/components` 2.15.0.

## [0.43.1] - 2026-10-07

### Fixed

- **`u-rich-table` confirms an edit on the row it was started on.** The open cell editor remembered a position on the
  page, so a refresh that put a row above the one being edited moved the editor onto the new row and `row-update`
  named that row — the host saved the typed value into another record. The editor now follows its row (by `_id`),
  keeping the typed text and the focus; an edit whose row left the page is cancelled.
- Validation messages of the editor are kept per row, so they stay on their cell when the page reorders.

## [0.43.0] - 2026-10-07

### Added

- **`u-rich-table` `error`** property — the last load failure (`{ message }`; a data source's `error` goes in as is).
  While set and not loading, the body shows `error.message` in an alert row instead of rows or the empty state.

### Changed (breaking)

- **`noMatchMessage` is now `noMatchingMessage`** on `u-rich-table` and `u-simple-sheet` — the name `flex-table` uses
  for the same state. Migrate: rename the property.

## [0.42.0] - 2026-10-07

### Changed (breaking)

Sorting and paging on `u-rich-table` now have the shape of the data source in `@iyulab/flex-table/odata`
(`createODataSource`, `useODataSource`, `ODataSourceController`), so the event details go straight into it. Before,
the sort detail had another shape under the same event name, and wiring the source to the table silently did nothing.

- **`sort-change` detail is `{ criteria }`** — `[{ key, direction }]`, or `[]` when the sort is cleared. It was
  `{ field, direction }` with `direction: null` when cleared. Migrate: `e.detail.field` → `e.detail.criteria[0]?.key`,
  `e.detail.direction` → `e.detail.criteria[0]?.direction ?? null`.
- **`currentPage` (one-based) is now `page` (zero-based)**, and `page-change` reports a zero-based `page`. The pager
  still shows pages from 1. Migrate: `currentPage = n` → `page = n - 1`; in a `page-change` handler the value is
  already the new axis.
- The `SortState` type (`{ field, direction }`) is now `SortCriteria` (`{ key, direction }`).

### Added

- **`sortCriteria`** property — the sort the header shows. Pass a restored sort in server mode (a source's
  `sortCriteria`); header clicks update it.

## [0.41.0] - 2026-10-07

### Added

- **`u-rich-table` takes its accessible name from the host's `aria-label`** — like `flex-table`, whose host is the
  grid. Here the grid is the `<table>` inside the shadow root, which a host attribute does not reach, so it had no
  name and no way to get one. The name is forwarded to the grid and names the pagination landmark
  (`"Orders pagination"`, new locale key `paginationOf` — ko `"주문 페이지 이동"`); before, every table's pagination
  was a landmark named "Pagination", so two tables on one screen gave two identical landmarks (axe
  `landmark-unique`). An unnamed table keeps the plain "Pagination".

## [0.40.0] - 2026-10-07

### Changed

- **Requires `@iyulab/components` 2.8.0** (peer `>=2.8.0`) — for its locale change notification.

### Fixed

- **`u-rich-table` follows a runtime locale switch.** `Locale.set()`/`Locale.register()` re-render the table at once —
  header, menus, and the validation message of a cell being edited (now looked up when drawn, not stored as text).
  The table is a plain `LitElement`, so it did not get the re-render other components get, and kept the old language
  until something else redrew it. A table detached during the switch catches up when attached again.

## [0.39.3] - 2026-10-06

### Documentation

- The UDataGrid → flex-table migration guide taught an API flex-table does not have (`field`, `renderer`, a `source` prop, `useODataSource` `key`/`filter` options, and "no alignment"). It is now a mapping table onto the current API (`key`, `label`, `type`, `align: 'start' | 'center' | 'end'`, `render`, `fixedFilter`, `dataMode="server"`) with an example that type-checks, and points to the flex-table README for the rest.

## [0.39.2] - 2026-10-06

### Fixed

- **`u-rich-table`: Tab while editing leaves the table at its ends.** On the last editable cell `Tab` (on the first,
  `Shift+Tab`) re-opened the same cell, so a keyboard user could not get past the table without pressing `Escape`
  first (SC 2.1.2). It now commits and moves on, like `u-simple-sheet`; in the middle `Tab` still edits the next
  editable cell.

### Documentation

- `u-rich-table` keyboard: `Tab` on a cell leaves the table (the table is one Tab stop — a data grid); only while
  editing does `Tab` walk the cells. The skill reference still said the header's controls came before the body in
  Tab order, which stopped being true when the header and filter rows became grid rows (0.38.0).

## [0.39.1] - 2026-10-06

### Documentation

- README Quick Start looks the sheet up by its tag (`document.querySelector('u-simple-sheet')`), so the element
  is typed in TypeScript and its properties and `change` listener are checked — `getElementById` gives a plain
  `HTMLElement`.

## [0.39.0] - 2026-10-06

### Fixed

- **`u-simple-sheet` no longer traps the focus.** Tab on the last cell (Shift+Tab on the first) was
  swallowed, so keyboard focus could never leave the sheet (WCAG 2.1.2). It now leaves for the next
  (previous) control on the page; while editing, it commits first. Tab elsewhere still moves cell to cell.
- **`u-simple-sheet` tells assistive technology where the keyboard is.** The focused container had no
  role and no name and the active cell was a class only, so screen readers announced nothing as the
  arrow keys moved (WCAG 4.1.2). The container is now a named `role="grid"` whose
  `aria-activedescendant` points at the active cell; rows, row numbers, column headers and cells carry
  `row` / `rowheader` / `columnheader` / `gridcell` (with `aria-selected`, `aria-readonly`,
  `aria-invalid`).

### Added

- `u-simple-sheet` `label` — the sheet's accessible name (defaults to the localized "Spreadsheet").

## [0.38.0] - 2026-10-06

### Changed

- **`u-rich-table`'s header and filter rows are grid rows** (WAI-ARIA APG grid). The select-all box,
  the sort buttons and the filter inputs are no longer separate Tab stops — the whole table is one Tab
  stop, and ↑ from the first row moves to the filter row, then the header row. On a header cell, Enter
  or Space sorts (sortable column) or selects the page (selection column). On a filter cell, typing goes
  straight into the filter, and Enter or F2 enters it; inside a text filter ←/→ move the caret, ↑/↓ leave
  for the next row and Escape returns to the cell (a list filter keeps ↑/↓ for its value — leave with
  Escape). An empty table's Tab stop is the first header cell.

### Fixed

- Header cells show the keyboard focus ring the body cells already had.

## [0.37.5] - 2026-10-06

### Fixed

- **Typed listeners on `u-rich-table` and `u-simple-sheet`.** `RichTableEventMap` existed but only the
  React wrapper used it; `addEventListener('sort-change', (e) => e.detail.field)` on the element got a
  plain `Event`. Both elements now type their listeners with their maps (`SimpleSheetEventMap` is new),
  and every named event is dispatched through a helper keyed on the map, so a detail that drifts from
  it fails to compile. `row-expand`'s `row` is now always the row (it was looked up again, typed as
  possibly missing).
- **`USimpleSheetReact` exposes `onPasteRejected` and `onClipboardError`** — only `onChange` was mapped.

## [0.37.4] - 2026-10-06

### Fixed

- **Form controls inside the tables are named.** `u-rich-table`'s filter boxes were named only by
  their placeholder, so every column's filter read as "Filter…"; they are now "Filter {column}". Its
  cell editors (text, number, select, date) and the new-row inputs had no name; editors are named by
  the column header and new-row inputs as "New row: {column}". A text editor that fails validation
  carries `aria-invalid`. `u-simple-sheet`'s cell editor is named by its column header too. New
  message keys: `filterColumn`, `newRowColumn` (English and Korean built in).

## [0.37.3] - 2026-10-06

### Documentation

- **The README's Quick Start opens with a page that runs as written** — markup plus a module script
  that sets `columns` and `data` on a `u-simple-sheet`. The examples that followed are Lit template
  fragments (`.rows=${20}`) and cannot be pasted into a page; they stay, introduced as Lit usage.

## [0.37.2] - 2026-10-06

### Fixed

- **`u-rich-table`'s pager is named for assistive technology.** The previous and next buttons hold
  only `◀` and `▶`, so their accessible names were the symbols' names. They are now named
  "Previous page" and "Next page", each page button is named ("Page 2") and the current one carries
  `aria-current="page"`, the rows-per-page select has a name, and the pager is a navigation region.
  New message keys: `pagination`, `previousPage`, `nextPage`, `pageNumber`, `pageSize` (English and
  Korean built in).
- **`u-rich-table`'s row controls are grid cells, not Tab stops.** The documentation promised one
  Tab stop for the body, but with `selectable` every row checkbox was its own Tab stop — 27 presses
  to cross a 25-row page — and the arrows never reached the checkbox column; the expand button and
  the row-actions buttons were Tab stops too. The selection, expand and row-actions columns are now
  cells in the roving focus: ← from the first data cell reaches the selection cell, Enter on the
  expand cell toggles the detail row, and Enter on the row-actions cell moves into its buttons
  (← / → between them, Escape back to the cell). A clicked row checkbox keeps its own Space, and the
  arrows move on from its cell.

## [0.37.1] - 2026-10-06

### Fixed

- **`u-rich-table`'s keyboard works from the keyboard.** No cell ever held focus: clicking a cell set
  the focused cell while focus stayed on the page, so the arrows, Enter, Space, Delete and Ctrl/Cmd +
  A, C, V reached the table only while a control inside it (a row checkbox) had focus. The table is
  now a grid with a roving tabindex: one Tab stop, the focused cell holds focus, the arrows move it,
  and ending an edit with Enter or Escape returns focus to the cell. The focused cell's outline shows
  while the grid has keyboard focus (the old rule never matched).
- **Keys in a filter box, a row checkbox or a row button are that control's.** The table read them as
  cell keys: ←/→ in a filter box moved the focused cell instead of the caret, Space toggled a row
  instead of typing, **Delete emitted `row-delete` for the selected rows**, and Ctrl/Cmd + A selected
  every row instead of the text.

## [0.37.0] - 2026-10-06

### Changed

- 🔴**Breaking: `u-rich-table` reports a paste as `clipboard-paste`, not `paste`** (React:
  `onClipboardPaste`, not `onPaste`). The name was the native `paste` event's, which also bubbles out
  of a cell editor when someone pastes into it — a `paste` listener (or React `onPaste`) received those
  native events too, with no `detail`. Migration: rename the listener; `detail.rows` is unchanged.
- `u-rich-table` types `clipboard-error` in its event map and exposes it to React as
  `onClipboardError`.
- Requires `@iyulab/components` 2.2.0 or later.

### Fixed

- **Copy and paste keys work without clipboard permission** (`u-simple-sheet`, `u-rich-table`).
  Ctrl/Cmd + C and V went through the async Clipboard API alone, so a refused permission or a page
  outside a secure context lost them. They now use the browser's copy/paste event where it fires
  and the Clipboard API where it does not (Safari fires no copy event without a text selection);
  `clipboard-error` comes only when neither path works.
- **Ctrl+C in a `u-rich-table` cell editor copies the editor's text.** The table also wrote the
  selected rows to the clipboard a moment later, replacing what the person had just copied.

### Documentation

- `u-rich-table` keyboard table: the Space, Delete and Ctrl/Cmd + A, C, V rows sat after a paragraph
  and did not render as part of the table.

## [0.36.2] - 2026-10-06

`0.36.1` was tagged on the wrong commit and never published; this is the release it was meant to be.

### Fixed

- **`u-simple-sheet` keyboard docs match the sheet.** Both the guide and the skill reference said
  `Enter` starts editing; the sheet moves down on `Enter` (spreadsheet convention) and starts
  editing on `F2` or a typed character. The skill also said `PageUp`/`PageDown` jump a screenful —
  they move 10 rows. The keyboard table now lists `Shift+Enter`, `Ctrl+Home`/`Ctrl+End` and
  `Ctrl+Enter` as well, and a browser test presses each documented key and checks the result.

## [0.36.0] - 2026-10-06

### Added

- **`u-rich-table` columns take `minWidth` — a column that takes the rest of the width.** A column
  with `minWidth` and no `width` is flexible: the other columns keep their declared widths, it takes
  the space left over, and it never narrows below its floor — on a narrow screen the row area scrolls
  instead. Until now one column without a width put the whole table back in the browser's default
  sizing, where every declared width became a hint and, at phone width, a long item name wrapped one
  letter per line. Several flexible columns share the leftover space and each keeps its own floor;
  with `width` as well, the column is `max(width, minWidth)`. Same name and units as
  `@iyulab/flex-table`'s `minWidth`.

## [0.35.0] - 2026-10-05

### Changed

- **`u-rich-table` date cells edit with `u-date-picker`** from `@iyulab/components`. The native date
  input showed the browser's UI language (`10/02/2026` in an English browser) while the table shows
  the ISO value; the picker's text box reads and shows `YYYY-MM-DD` (and short forms such as
  `20261231`), with a calendar beside it — a day picked there is the new value. The committed value is
  still the ISO day string. Text that is not a date keeps the cell editing with the picker's message
  instead of committing an empty value. While the calendar is open, Escape closes the calendar; the
  next Escape cancels the edit. **Requires `@iyulab/components` 2.0.1** (peer `>=2.0.1`, was
  `>=2.0.0`) — the release in which pressing the calendar keeps focus in the picker.

### Fixed

- **Enter and Tab in a `u-rich-table` cell editor moved the wrong way round.** They decided where to
  go from the editing cell after confirming it — which is empty once a confirm succeeds — so a
  successful edit never moved down (Enter) or on (Tab), as the keyboard table says, and an edit that
  failed validation moved away from its error. They now move on only after a commit, and an edit
  that fails stays on its cell with the message.
- **Leaving an editor no longer commits a different cell.** The editor removed by moving on blurs;
  that blur confirmed whichever cell was being edited at that moment, which closed the next cell's
  editor as soon as it opened. A blur now confirms only its own cell.
- **Leaving an empty cell empty is not an edit** — it no longer emits `row-update` with `''` for a
  cell whose value was `null` or `undefined`.

## [0.34.0] - 2026-10-05

### Added

- **`u-simple-sheet` column menu — column width without dragging.** Right-click a column header
  (long-press on touch) for **Auto-fit width**, **Wider** and **Narrower** (16px a step; the menu stays
  open so they can be pressed repeatedly). When the selection spans several columns and the header is one
  of them, the menu applies to all of them. From the keyboard: the `ContextMenu` key or `Shift` + `F10`
  opens it for the selected columns; arrows move, `Escape` closes and returns focus to the sheet. Before,
  a width other than «fit to content» could only be set by dragging (WCAG 2.2 SC 2.5.7).

## [0.33.0] - 2026-10-05

### Added

- **Press targets follow `--u-target-size`** (`@iyulab/components` 2.0). When it is set, `u-rich-table`'s
  toolbar buttons, header cells and sort buttons, row checkboxes and row actions, `u-simple-sheet`'s cells,
  headers and edit-dropdown items, and `u-record-picker`'s field, clear icon and dialog search field are at
  least that size (cells keep their line height; icons keep their glyph size). Unset, nothing changes.
- **`URichTableReact`: `detailRenderer` takes a `ReactNode`.** Like `columns[].render`, the detail of an
  expanded row can be a React element; it is mounted in a React root per row while the row is
  expanded and unmounted when the row collapses or leaves `data` (effects clean up). The vanilla
  `detailRenderer` type now also states what Lit already renders: `TemplateResult | HTMLElement |
  string`.

### Changed

- 🔴**Requires `@iyulab/components` 2.0** (peer `>=2.0.0`). With 1.x, the internal buttons below draw in
  the wrong appearance.
- Internal buttons use `@iyulab/components` 2.0's `appearance` (`plain` for the former `ghost`) — the
  view switcher's selected button is `appearance="solid"`, the others `appearance="plain"`.
- `u-rich-table`'s row delete button (`deletable`) draws a trash can instead of `⋯`. The `⋯` glyph
  promised a "more" menu, but pressing it deleted the row at once. The event (`row-delete`) and the
  accessible name ("Delete row") are unchanged. The button's class in the shadow DOM is now
  `row-delete` (was `row-menu`) — not a public part, but a test that reached for it must follow.
- **`u-simple-sheet` columns keep the width they are given.** A long value no longer widens its
  column; it is cut with an ellipsis, as the sheet's styles always intended. Before, the table had no
  width of its own, so the browser ignored `table-layout: fixed`: columns grew to their longest value
  and could not be made narrower than that (nor below 80px). Give a column a `width`, or double-click
  its edge to fit it.

### Fixed

- **`u-simple-sheet` column widths can be changed without dragging.** `Alt` + `Shift` + `←` / `→`
  narrows or widens every column the selection spans, 16px a step (down to 30px); double-clicking a
  column's edge fits it to its widest value. Until now the 5px edge handle, drag only, was the one
  way to change a width — out of reach from the keyboard.

## [0.32.1] - 2026-10-03

### Changed

- **Transitions in `u-data-view` and `u-simple-sheet` follow the motion tokens**, so they stop for users
  who prefer reduced motion (`--u-duration-*` from `@iyulab/components` drops to zero under
  `prefers-reduced-motion: reduce`).

## [0.32.0] - 2026-10-02

### Fixed

- **`u-simple-sheet` reads a decimal comma.** Every comma was treated as a thousands separator,
  so `1,5` counted as 15 — a numeric `format` showed it as `15`, and the cell was styled as
  numeric. Numeric detection and the text a `format` reads now use `parseNumber` from
  `@iyulab/components` in the app's locale.
- **`u-rich-table` paste reads a decimal comma in `type: 'number'` columns.** Every comma was
  stripped (`1,5` pasted as 15) and a cell that was not a number became `0`. Number columns now read
  with `parseNumber` in the app's locale; an empty or non-numeric cell becomes `null`.

### Added

- `u-simple-sheet` `getNumbers(): (number | null)[][]` — every cell read as a number in the app's
  locale (`1,5` and `1.5` are both 1.5); `null` for empty or non-numeric cells, never a partial
  number. Requires `@iyulab/components` 1.54.0 (`parseNumber`).

### Changed

- Peer `@iyulab/components` is now `>=1.54.0` (was `>=1.52.0`) — the sheet and the table read numbers
  with its `parseNumber`.

## [0.31.0] - 2026-09-30

### Removed

- 🔴 **Breaking — `URichTable.revertRow()` is removed.** It had no body: calling it did nothing and
  raised no error. The table is controlled — an inline edit emits `row-update` and the table never
  changes `data` itself — so there is no uncommitted row state inside it to restore. To undo an edit,
  put the previous value back into `data` (the `row-update` detail carries `oldValue`).

### Changed

- The optional `@lit/react` peer is `^1.0.8` (was `^1.0.0`) — the version the React entry is tested
  with.

### Documentation

- README: the Accessibility section links the KWCAG 2.2 table in `@iyulab/components`.

## [0.30.2] - 2026-09-30

### Fixed

- **Copying from `u-simple-sheet` and `u-rich-table` quotes a cell that contains a line break, a tab or a
  double quote**, so it pastes into Excel or Google Sheets as one cell instead of splitting into rows, and
  pasting reads such a quoted cell back as one cell. Both use `encodeTsv` / `decodeTsv` from
  `@iyulab/components`.
- `u-rich-table`: pasting a row whose first cell is empty no longer shifts it one column to the left (the
  whole text was trimmed, removing the leading tab), and pasting text copied from the same table skips its
  header row instead of adding it as a data row.

### Changed

- Requires `@iyulab/components` 1.52.0 or later (peer).

## [0.30.1] - 2026-09-30

### Fixed

- **The Enter that finishes an IME composition no longer commits or moves.** While typing Korean (or
  another composed language), that Enter committed the `u-simple-sheet` and `u-rich-table` cell edit
  and moved down, added a `u-rich-table` new row, and opened the `u-record-picker` lookup dialog —
  before the last syllable was in. Requires `@iyulab/components` 1.51.0 or later.
- **`u-simple-sheet` number formats follow the app locale.** A column `format` (number format options)
  always used Korean separators, while the sheet's messages already followed `Locale`.

## [0.30.0] - 2026-09-29

### Changed

- Requires `@iyulab/components` 1.50.0 or later (peer).

### Fixed

- `u-record-picker` inside `<fieldset disabled>` is now disabled like with its own `disabled`
  attribute — its search field and find button no longer accept input. A native `form.reset()`
  returns it to its `value` attribute. Both come from the form control contract in
  `@iyulab/components` 1.50.0.

## [0.29.1] - 2026-09-28

### Fixed

- **Row selection checkboxes in `u-rich-table` have an accessible name.** Only the select-all box
  in the header had one, so a screen reader announced each row's box as an unnamed checkbox. They
  are now labelled "Select row" (Korean: "행 선택"), which reads together with the row's cells.

## [0.29.0] - 2026-09-28

### Changed

- 🔴 **Breaking — `align` takes logical values: `'start' | 'center' | 'end'`** (was
  `'left' | 'center' | 'right'`), the same words `@iyulab/flex-table` uses, so one column list reads
  the same in either table and right-to-left locales mirror. Migration: `'left'` → `'start'`,
  `'right'` → `'end'`.
- **`number` columns align to the end by default**, and **headers follow their cells**: a header's
  default alignment is its column's cell alignment. Before, a column without `align` was
  left-aligned even for numbers, and `align` was the only way to move the header.

### Added

- **`headerAlign`** on `ColumnDef` — set it only when the header should differ from its values.
- **`width` accepts a number of pixels** (`width: 120`), as in `flex-table`. A number counts as an
  absolute width for the fixed-layout rule. Before, a bare number produced invalid CSS and was
  dropped. `u-data-view`'s table columns (`DataColumn.width`) take a number the same way.

### Fixed

- **`u-data-view`'s view switcher no longer fetches icons from a CDN.** Its grid/list/table icons
  were Bootstrap Icons loaded from `cdn.jsdelivr.net`, so on a network without public internet
  access the three buttons were blank. The component now draws them itself.

## [0.28.0] - 2026-09-28

### Added

- **`data-mode="client"` reports what the filters left.** `filteredRowCount` (the same name as
  `flex-table`'s getter) and `filter-change`'s new `filteredCount` give the number of rows that
  pass the filters across all pages, so a screen can show "12 of 40". When `data` has rows but
  none pass, the table says so with `noMatchMessage` (locale string "No matching item") instead
  of the "no data" text — the two states ask the user for different things.

## [0.27.0] - 2026-09-28

### Added

- **`data-mode="client"` on `u-rich-table`** — when `data` is the whole list, the table applies
  the filter row, sorting and paging itself (text filters match case-insensitively, `select`
  filters match the value, `number`/`date` columns sort as numbers/dates, a new filter returns to
  page 1, the pager counts filtered rows). The default stays `server`: emit events and render
  `data` as given. The name and values match `flex-table`'s `dataMode`.

### Fixed

- **The filter row no longer adds a horizontal scrollbar.** Its inputs were 100% of the cell plus
  their own padding and border, so the last column's input ran past the table and every
  filterable table scrolled sideways by a few pixels, however much room it had.

### Changed

- **A column gets a filter cell only when it sets `filterable: true`** — the same opt-in as
  `sortable`, and what the documentation always said. Columns that did not set it used to get a
  text filter anyway (including number and currency columns). **Migration:** add
  `filterable: true` to each column you want filtered. When no column opts in, the filter row is
  not drawn at all.

## [0.26.0] - 2026-09-28

### Fixed

- **`u-record-picker`'s error text follows the theme.** It read a colour token under a name that
  does not exist, so it always drew its fallback red — the same in dark mode and under a re-brand.
- **A column's `align` now applies to its header too.** `align: 'right'` right-aligned the values
  and left the header on the left, so a number column's header and its figures sat on opposite
  edges. The header (including a sortable header's button) now follows the column.

### Changed

- **`u-rich-table`'s select-all checkbox is in the header, in the same column as the row
  checkboxes.** It used to sit alone in a toolbar strip above the header, offset from the row
  checkboxes, and without an accessible name; it now has one ("Select all rows on this page").
  The toolbar shows the selection count and `bulk-actions` once something is selected, and takes
  no space when it has nothing to show (no selection, no `addable`, nothing in `toolbar-end`).
- **The filter row uses the header's surface** instead of pale yellow — yellow stays the mark of
  a row being edited, so the two no longer share one colour.

## [0.25.0] - 2026-09-27

### Changed

- **`u-rich-table` draws the action column only when the table declares an action.** Without
  `rowActions`, every table rendered a "⋯" button on every row whose accessible name is "Delete
  row" — including read-only tables that never handle `row-delete`. The button was in the tab
  order, did nothing when pressed, and its column took width in narrow layouts. Now the column
  (header and rows) exists only with `deletable` or `rowActions`.
  **Migration:** if you listen for `row-delete`, add `deletable` (attribute or property). The
  `Delete` key on selected rows follows the same switch.

### Added

- **`deletable`** on `u-rich-table` — renders the built-in delete button and enables the `Delete`
  key. With `rowActions`, the delete button follows your actions.

## [0.24.2] - 2026-09-21

### Documentation

- **The record picker and rich table now list the CSS parts they expose.** Neither reference
  page had a `CSS Parts` section, so the picker's `field`, `container` and `popover`, and the
  table's `sort-button`, were styleable but undocumented.

## [0.24.1] - 2026-09-20

### Fixed

- **`u-rich-table`'s pagination row overflowed a narrow host.** The row was a single non-wrapping
  flex line whose only shrinkable child was the page-count text, so on a narrow host that text wrapped
  one letter per line while the button group ran past the edge of the table. The row and its button
  group now wrap, which keeps every control reachable and the count readable at any host width; on a
  wide host the layout is unchanged.

### Documentation

- **Printing a table or data view with a host height.** The height applies on print media too, so the
  scrolling area printed only what fit in it. `rich-table.md`, `data-view.md` and the README now say
  to give that height inside `@media screen` on screens that can be printed.

## [0.24.0] - 2026-09-15

### Added

- **`u-simple-sheet`: Shift+Space selects whole rows and Ctrl+Space whole columns** of the current
  selection — the spreadsheet convention, and the keyboard equivalents of clicking a row number or a
  column header (select-all already had Ctrl+A).

### Fixed

- **`u-rich-table` sorting, row expansion and row menus could not be used from the keyboard.** The
  sortable header, the expand toggle, the `⋯` row menu and the row-action icons were click-only
  elements. Sortable headers now hold a button that fills the cell (the pointer target is unchanged)
  and carry `aria-sort`; the expand toggle (with `aria-expanded`), row menu and row actions are
  buttons with accessible names and a 24×24 CSS px minimum. New locale keys: `deleteRow`,
  `expandRow`, `collapseRow`. The sort button is exposed as the `sort-button` part.
- **`u-simple-sheet`'s suggestion list was invisible to assistive technology.** While editing a cell
  with options, the input is now a `combobox` pointing at a `listbox` of `option`s, with the
  highlighted option as its active descendant.

## [0.23.1] - 2026-09-12

### Fixed

- **`u-record-picker`'s text field could fall under the 24px pointer-target minimum.** Its height
  came from the inherited font's line box — 24px with Windows fonts, 20px with the default Linux
  fonts — so the WCAG 2.2 SC 2.5.8 floor held on one platform and not the other. The field now
  declares `min-block-size: 24px`; on platforms where it already measured 24px nothing moves.

## [0.23.0] - 2026-09-10

### Changed

- **`@iyulab/components` moved from `dependencies` to `peerDependencies`.** It owns
  process-global state — the custom element registry and module-level singletons — and must
  resolve to a single copy; two in one install tree split that state silently. Consumers
  already installing `@iyulab/components` are unaffected.

### Fixed

- **`u-rich-table` now honours declared column widths when every column declares one.** Widths went
  into the header cells only, while the table itself sized columns from content — so with more
  columns than fit, the declarations lost. Measured at 600px wide with 17 columns declared `120px`
  each, they rendered at 71px: cells wrapped and right-aligned figures broke across lines. When
  every column carries an absolute width the table now uses those widths exactly and the row area
  scrolls sideways past the edge, with the toolbar, header row and pager staying where they are.
  - The condition is deliberate rather than incidental. Honouring partial declarations would
    collapse the undeclared columns to zero width, and percentage widths resolve against the
    component, so "wider than the container" cannot arise for them — both keep the previous
    behaviour. A width given as a bare number (`150`) has always been invalid CSS and still is;
    it needs a unit.
  - Tables that don't meet the condition, and tables whose widths already fit, are unchanged.

- **A fixed height on `u-data-view` now works in every mode.** Constraining the host is the
  documented way to keep a toolbar and a scrolling content area in one screen, and it did work in
  `mode="table"` — but in `grid` and `list` the cards and rows ran past the bottom of the component
  instead of scrolling inside it, overlapping whatever followed on the page, because the component
  does not clip. `grid` is the default mode, so the default use was the broken one. All three
  content areas are now scroll regions: the toolbar keeps its position and the content scrolls under
  it at any height. Leaving the height off is unchanged — the component is still content-sized with
  no inner scrollbar. One visual consequence of the fix: a card's hover lift and its shadow are
  clipped at the edges of the content area.

- **The record picker's lookup dialog search field had no accessible name** — no label,
  placeholder or `aria-label` — so assistive technology announced an unnamed text field
  (WCAG 4.1.2). It is now named by the new message `pickerSearch` ("Search"). The message is
  this package's own rather than `@iyulab/components`' newer `search`, so the name holds on every
  `@iyulab/components` release the peer range allows.

- **The record picker's clear button was a 16×16 pointer target** (WCAG 2.2 SC 2.5.8). It now
  takes the pointer across 24×24 while the glyph stays 16×16; the extra area comes from the gaps
  on either side, so it meets the text field and the find button without covering them, and
  nothing visible moves.

- **The record picker's clear button now clears.** With `clearable` set and a value selected,
  the "x" was drawn but had no click handler, no button role and no accessible name, so neither
  a pointer nor a keyboard could use it. It now clears the selection on click, Enter or Space,
  emits `change` the same way the other selection paths do, and returns focus to the input. Its
  name comes from the shared `clear` message in `@iyulab/components`, so it is localised with
  the other controls.

- **Column headers, row numbers, empty-state text and read-only cells now meet WCAG AA 4.5:1
  in the light theme.** They are drawn with `--u-txt-color-weak` over a raised header surface,
  where the previous value measured 4.41:1 (row numbers) and 4.23:1 (sheet column headers). The
  fix is in the shared token (`@iyulab/components` 1.40.0), so these follow it without any
  change on your side; the fallback literals used when that stylesheet is absent are updated to
  match. To tune them for one table only, set `--dc-header-color`, `--dc-empty-color` or
  `--dc-readonly-color` on the element itself (a `:root` declaration does not reach inside).

- **Two pointer targets in the rich table were below the 24×24 CSS px minimum** (WCAG 2.2
  SC 2.5.8): the toolbar button measured 77×22 and the row-selection checkboxes 13×13. A native
  checkbox cannot be resized without the browser scaling its check glyph too, so each is now
  wrapped in a label that carries the floor. What is visible is unchanged.

## [0.22.4] - 2026-09-07

### Fixed

- **`ColumnDefReact.render` rejected a return type the React wrapper already
  accepts at runtime.** `URichTableReact` routes a cell renderer's result
  through three branches — a string, an `HTMLElement`, or a React node — but
  the type only declared `React.ReactNode`. A column set written against the
  vanilla `ColumnDef` contract (the shape a Lit view and a React view share
  when they reuse one column definition) therefore failed to compile with
  `TS2322`, even though passing it worked. The declaration now names
  `React.ReactNode | HTMLElement`, matching what the implementation does. A
  compile-time assertion in the React cell-renderer suite keeps the two
  aligned; it runs under `npm run typecheck`, so `npm run build` gates it.

## [0.22.3] - 2026-09-03

### Docs

- **`u-rich-table` didn't say it renders one `<tr>` per row with no
  virtualization.** The README's component-selection table had this, but
  neither the skill reference an agent opens for `u-rich-table` nor the
  standalone docs page did — so an agent following only those two had no way
  to know binding a large in-memory result set straight to `data` freezes the
  tab, or that `@iyulab/flex-table` exists for that scale. Documented in
  `docs/URichTable.md`, the skill reference, and the skill's component-picker
  table, with a slice-yourself example.

## [0.22.2] - 2026-09-02

### Fixed

- **`docs/UDataView.md` referenced a `Column` type that doesn't exist** — the
  actually-exported type is `DataColumn` (`UDataView.ts`). The field list
  itself was accurate; only the name was wrong, so a consumer following the
  doc's `import type { Column } from '@iyulab/data-components'` pattern
  would get a "no exported member" error. Fixed in both the property table
  and the type reference heading.

## [0.22.1] - 2026-09-01

### Fixed

- **`UDataView` never localized its own text.** Unlike its sibling table
  components, it didn't import the package's message registry at all — the
  view-toggle button labels ("Grid"/"List"/"Table"), the item-count string
  ("N items"), and the empty state ("No data available") stayed English
  literals regardless of `Locale.set(...)`. Routed all three through
  `messages.text()`, reusing the existing `empty` key rather than adding a
  near-duplicate.

## [0.22.0] - 2026-09-01

### Added

- **`SheetColumn` gained `required` and `validator`.** `required` marks an
  empty cell with a visual indicator; `validator` runs a callback and returns
  a message string (or `null` to pass) — same shape as the existing `compute`
  callback (row index + the whole grid), not a row object like the sibling
  `URichTable.ColumnDef.validator`, since this component's data model is a
  plain 2D array. A failing cell gets an inset border and a `title` tooltip.
  `getValidationErrors()` reads every failing cell across the whole grid at
  once, which `URichTable` doesn't currently offer.

### Fixed

- **Paste bypassed `strict`+`options` validation.** Typing a value outside
  the option list into a `strict` column was rejected on commit, but pasting
  the same value wrote it straight through — the same column enforced
  different rules depending on how the value arrived. A pasted value outside
  the option list is now skipped (existing value kept), matching a rejected
  manual edit, and a new `paste-rejected` event reports which cells were
  skipped.

## [0.21.1] - 2026-09-01

### Fixed

- **A throwing `compute()` rendered its cell as plain editable input that
  silently reverted to empty on the next unrelated edit.** Recompute already
  blanks a computed cell on every pass per its documented error contract, but
  the "is this cell computed" check treated a thrown error the same as an
  explicit `undefined` return (the documented way to opt a row out of
  computation) — so a throwing row looked editable right up until the next
  edit anywhere in the sheet wiped it. A throw is no longer treated as
  opting out; the cell now renders read-only, consistent with what recompute
  actually does to it.

## [0.21.0] - 2026-09-01

### Added

- **`readonly` and `compute` now accept per-row control**, not just a
  whole-column flag. `readonly` accepts a `(rowIndex) => boolean` callback;
  `compute` may return `undefined` for a row to leave it as plain user
  input. This lets one column mix input rows and derived rows (e.g. a
  budgeting sheet where a subtotal row is computed but the rest are entered
  by hand) without giving up `readonly`/`compute` for the whole column.

### Fixed

- **Pasting into a `readonly` column overwrote it.** `Ctrl`/`Cmd`+`V` only
  checked whether a column was `compute`-derived, while clearing and
  fill-down/fill-right already respected a plain `readonly` flag — the same
  column enforced different rules depending on the operation.

## [0.20.0] - 2026-09-01

### Added

- **`URichTableReact`'s `columns[].render` can now return a `ReactNode`**, not just
  `string | HTMLElement`. Mount it into a cached React root keyed by (column key, row
  `_id`) so a component's local state survives across re-renders; roots are cleaned up
  when a row or column drops out. Vanilla `URichTable`'s `render` contract is unchanged.
- **`URichTable.rowActions`** — configure the action cell (row's trailing "⋯") with any
  number of custom buttons, each dispatching its own named event. Leaving it unset keeps
  the previous single "⋯" → `row-delete` behavior.

## [0.19.0] - 2026-08-31

### Fixed

- 🔴**`u-simple-sheet`: `Ctrl`/`Cmd` + `C` never copied anything.** Cell selection is internal
  state, not a real browser text selection (`Range`), so the native `copy` DOM event this
  component relied on never fired — every browser requires an actual selection for that event to
  exist. The copy logic itself (TSV serialization, `clipboardData.setData`) was fully implemented
  and correctly bound; it was simply unreachable from the keyboard. `Ctrl`/`Cmd` + `C`/`V` now
  detect the key combination explicitly and call the Clipboard API directly, matching the sibling
  `u-rich-table`'s existing pattern. The native `copy`/`paste` listeners stay as a fallback for an
  actual text-selection scenario.

### Added

- **`u-simple-sheet` and `u-rich-table` gained a `clipboard-error` event**
  (`{ action: 'copy' | 'paste', error }`) — a denied clipboard permission or an insecure context
  previously failed the operation silently (an unhandled promise rejection, no signal to the
  consumer). Both components now fire this event instead, matching `flex-table`'s existing
  pattern for the same case.

## [0.18.0] - 2026-08-19

### Added

- **`u-record-picker`** — a form control for picking one record from a remote-searched list.
  Typing filters an inline dropdown; Enter (with nothing highlighted) or a trailing find button
  opens a modal lookup dialog (search bar + `u-rich-table`). A single click on a dialog row only
  previews it — Confirm or a row double-click commits the pick, so a stray click in a long
  result list can't accidentally close the dialog.

## [0.17.0] - 2026-08-17

### Added

- **`u-simple-sheet` gained a `--dc-sheet-height` custom property**, defaulting to `400px` — the
  value the host was previously hardcoded to. Every other size axis on this component (row height,
  cell padding, font size) was already a consumer-adjustable custom property; the host's own height
  was the one dimension left as a literal, so a consumer embedding the sheet in a constrained layout
  (a form, a panel with a fixed footer) had no supported way to make it shorter or taller — only an
  external `height` override that fought the component's own `:host` rule on specificity. Unset,
  rendering is byte-identical to before. Like the other five tokens on this component, it does not
  derive from a role-layer token and is set with an element selector (`u-simple-sheet { … }`) rather
  than `:root`.

  This token sets an upper bound, not a natural height: `rows` governs the grid's minimum row
  *capacity*, not how many rows are visible, so lowering `--dc-sheet-height` does not shrink the
  number of rows rendered — it constrains the box and leaves the existing `overflow-y: auto` to
  reach the rest.

## [0.16.0] - 2026-08-16

### Added

- **`u-rich-table` gained a `--dc-font-size` custom property**, defaulting to
  `var(--u-density, 13px)` — the same LOB density switch `@iyulab/components`,
  `@iyulab/flex-table`, and `u-simple-sheet` already read. Setting `--u-density` on an
  ancestor now scales the table's header and body cell text (and the cell edit input, which
  intentionally shares the same token so entering edit mode never changes the font size)
  along with the rest of the UI. This component's other text (toolbar, pagination, filter
  row, badges, sort indicator, validation messages) keeps its own fixed sizes — it forms a
  four-step visual hierarchy (13/12/11/10px) that a single density switch would flatten, so
  only the primary content axis (header/body/edit) follows it. Unset, rendering is
  byte-identical to before. An explicit `u-rich-table { --dc-font-size: … }` override still
  wins over the switch.

## [0.15.0] - 2026-08-16

### Added

- **`u-simple-sheet`'s body font size now reads `var(--u-density, 13px)`.** `@iyulab/components`
  (`u-button`/`u-form`/`u-button-group`) and `@iyulab/flex-table` (`--ft-font-size`) already read
  this switch; setting `--u-density` on an ancestor now scales the sheet's body text along with
  them, instead of leaving it as the one stack that doesn't follow. Unset, rendering is
  byte-identical to before (same 13px default). The element-selector override
  (`u-simple-sheet { --dc-font-size: … }`) still wins over the switch, matching every other
  token on this component. `--dc-header-font-size` is unaffected — the header and body font
  sizes remain independent, as before.

## [0.14.0] - 2026-08-07

### Added

- **`u-rich-table` gained a `row-activate` event** — the most common grid interaction, "click a
  row to see its detail," had no way to reach the app. `selection-change` is checkbox-only and
  conflating it with "the row being viewed" breaks multi-select screens; `row-expand` announces
  that a detail row opened but gives the app no slot to render into. Clicking a cell now always
  fires `row-activate` (`editable` columns included — a single click never enters edit mode, only
  `dblclick` does), and so does `Enter` on a focused cell in a non-`editable` column (an
  `editable` column's `Enter` still starts editing, unchanged). `detail: { row, id, via: 'click' |
  'keyboard' }`. Purely additive — no existing behavior changes.

### Fixed

- 🔴**`u-rich-table`: giving the host a height made the pagination unreachable.** The component
  declared no vertical layout, so under a height constraint the content overflowed at its natural
  size while `:host` clipped with `overflow: hidden` — and because the pagination is the last child,
  it was the first thing to disappear. It stayed in the DOM; it was simply neither visible nor
  scrollable to. *The table rendered, but page 2 could not be reached.*

  That left consumers with two options, both of which cost something the grid is for: constrain the
  height and lose paging, or leave it unconstrained and let 50 rows become a 2,000px document whose
  header scrolls away.

  The host is now a column flex container: the toolbar and pagination hold their positions and only
  the row area scrolls. The header row is `sticky`, so column names stay put while rows scroll —
  the boundary line under it is drawn with an inset `box-shadow` rather than `border-bottom`,
  because under `border-collapse: collapse` cell borders belong to the table and do not follow a
  stuck header.

  **Unconstrained use is unchanged**: with no height, `flex: 1 1 auto` follows content height and
  `overflow: auto` adds no scrollbar. Verified in a real browser at both sizes.

- 🔴**`sideEffects` omitted this package's own entry barrel, so bundlers dropped every element
  registration.** The barrel that `exports["."]` resolves to exists solely to register the custom
  elements, but it was not in the `sideEffects` allowlist. A consumer writing
  `import '@iyulab/data-components'` — the form this package's own documentation recommends — had the module
  elided entirely in a production build. The failure is silent: the build succeeds with no warning,
  the tags remain in the DOM, and an unregistered custom element renders nothing.

  Registration modules were already listed correctly. That was not enough: a dropped barrel means
  they are never reached.

  The `./react` subpath entry had the same gap. This also explains a second symptom:
  `querySelector` still returns an element for an unregistered tag, so consumer code calling a
  component method on it fails with `is not a function` rather than returning null.

  Both the source-resolved and published-artifact forms of every affected entry point are now
  declared, so workspace consumers and installed consumers get the same guarantee.

## [0.13.0] - 2026-08-05

### Added

- **Agent skill pack ships with the package** (`skills/iyulab-data-components`).
  Until now the only way to learn the API was to read the emitted `.d.ts` files, which
  made the internal file layout a de-facto contract and left the *combinations* — server
  paging together with selection — undocumented. The reference for `u-rich-table` opens
  with the two things that actually bite: every row needs a unique `_id` (without it a
  single selection looks like "everything is selected"), and the app owns the query
  (`totalCount` is not `data.length`).

  ```bash
  npx skills add ./node_modules/@iyulab/data-components/skills/iyulab-data-components
  ```

- **The public types `u-rich-table` asks for are exported from the package root** —
  `ColumnDef`, `CellPosition`, `SortState`, `FilterState`, `RichTableEventMap`.
  `columns` requires `ColumnDef[]`, but that name could not be imported from the root, so
  consumers had to deep-import an internal path or hand-copy the shape (which then drifts
  silently when the upstream type changes).

  ```ts
  import type { ColumnDef, RichTableEventMap } from '@iyulab/data-components';
  ```

### Fixed

- **`u-data-view`: the layout toggle buttons did nothing.** Grid / list / table were
  rendered but never wired to a click handler, so `mode` could only be changed by setting
  the property — and the "selected" highlight was therefore stuck on `grid` forever.
  The buttons now switch the layout and expose their state via `aria-pressed`.

### Removed

- **`u-data-view`: unreachable selected-row styling.** The `.selected` rules were driven
  by an internal index that was never assigned, so they could not apply. Removed along
  with the dead state.

## [0.12.0] - 2026-08-04

### Fixed

- 🔴**`u-rich-table` 의 전체선택이 다른 페이지의 선택을 조용히 파괴했다.** 서버 페이징
  (`totalCount`/`currentPage`/`page-change`)에서 선택 상태는 페이지를 넘어 유지되는데,
  전체선택 체크박스만 그 사실을 모르고 있었다:
  - 체크 상태를 **«누적 선택 수 == 이 페이지 행 수»** 로 계산했다 ⇒ 1페이지를 전량 선택하고
    2페이지로 넘어가면 **아무것도 고르지 않았는데 켜져 보였다.**
  - 그 상태에서 체크박스를 끄면 선택 집합을 **통째로 비웠다** ⇒ 사용자에게는 *"이 페이지 해제"*
    로 보이는 조작이 1페이지의 선택을 말없이 지웠다.
  - 켜는 쪽도 합집합이 아니라 **치환**이었다 ⇒ 2페이지에서 전체선택하면 1페이지 선택분이 사라졌다.
    `Ctrl`/`Cmd` + `A` 도 같은 경로였다.

  ⇒ 전체선택/해제의 범위를 **현재 페이지**로 확정했다(합집합·차집합). 체크박스의 분자와 분모가
  모두 현재 페이지 기준이 되어, 다른 페이지의 선택분이 이 페이지의 표시로 새지 않는다.

  ⚠**단일 페이지 사용(`totalCount = 0`)에서는 동작이 종전과 완전히 같다** — 현재 페이지가
  곧 전체이므로 합집합·차집합이 치환·전역소거와 일치한다.

### Added

- **선택 집합을 읽고 쓸 수 있다** — 종전에는 선택 상태가 `private` 이라 소비앱이 «해제»와
  «다른 페이지에 있음»을 구분할 방법이 없었고, 그래서 추정할 수밖에 없었다.
  - **`selectedRowIds`** *(getter)* — 페이지를 가로질러 누적된 **모든** 선택 식별자.
    `getSelectedRows()` 는 현재 페이지의 행 객체만 주므로(갖고 있지 않은 행을 만들 수 없다)
    *"여러 페이지에 걸쳐 고른 뒤 일괄 처리"* 에는 이쪽이 필요하다. **스냅샷**이라 돌려받은
    집합을 고쳐도 내부 상태가 흔들리지 않는다.
  - **`setSelection(ids)`** — 선택을 통째로 대체한다. 현재 페이지에 없는 식별자도 받는다.
    ⚠**같은 집합이면 아무 일도 하지 않는다** — `selection-change` 를 받아 앱 상태를 갱신하고
    다시 이것을 부르는 배선이 자연스러운데, 무조건 발생시키면 그 자리가 무한 루프가 된다.
  - **`clearSelection()`** — 누적분까지 전부 비운다. 전체선택 체크박스가 «이 페이지» 범위가
    되면서 전역 소거의 자리가 없어졌고, 일괄 처리 후 앱이 상태를 되돌리는 경로가 여기다.
- **`selection-change` detail 에 `selectedIds: string[]` 추가** — `selectedRows`(현재 페이지)와
  나란히 누적 식별자를 싣는다. 두 필드의 길이가 다른 것이 서버 페이징에서는 정상이다.
- **`select-all` 이벤트** — 사용자가 전체선택 체크박스를 조작했다는 **의도**를 따로 알린다.
  `selection-change` 만으로는 *"세 행을 골랐다"* 와 *"전체선택을 눌렀다"* 가 구분되지 않는데,
  서버 페이징에서 후자는 앱이 *"조건에 맞는 N건 전부"* 를 제안할 자리다.
  ⚠**`scope: 'page' | 'all'` 필드는 두지 않았다** — 이 컴포넌트는 `'all'` 을 낼 수 없다.
  전역 전체선택은 식별자 목록이 아니라 **조회 조건**이라 컴포넌트가 표현할 수 있는 것이 아니고,
  값이 하나뿐인 유니온은 라이브러리가 모르는 개념을 아는 척하는 필드가 된다.

### Changed

- **선택 건수 라벨이 두 숫자를 구분해 알린다** — 선택이 페이지를 가로지르면
  `4 selected (1 on this page)` 처럼 누적과 이 페이지 몫을 함께 낸다. 한 페이지 안에 머무는
  동안에는 종전대로 `3 selected` 다. 두 숫자가 다르다는 사실 자체가 사용자에게 보여야 한다.
- **선택 건수·페이지 크기 문구가 로케일 레지스트리로 이주했다**(`selected` ·
  `selectedAcrossPages` · `rowsPerPage`). `0.11.0` 의 이주가 중첩 템플릿 안의 두 건을
  남겨 두어, 다른 문구가 전부 영어인 환경에서 이 둘만 한국어로 나왔다.

## [0.11.0] - 2026-08-04

### Fixed

- 🔴**`LICENSE` 파일이 없어 게시본에 MIT 원문이 빠져 있었다.** `package.json` 이
  `"license": "MIT"` 를 선언하고 `files` 에 `LICENSE` 를 나열했지만 파일 자체가 없었다
  ⇒ `0.10.0` 까지의 tarball 에 라이선스 원문이 들어 있지 않다. MIT 는 *"위 저작권 고지와
  이 허가 고지를 모든 사본에 포함시켜야 한다"* 는 조건부 허가이므로, 원문 누락은 그 조건을
  스스로 이행하지 못한 상태였다. ⚠`npm view … license` 가 `MIT` 를 보여 주는 것은
  `package.json` 필드를 읽은 것이지 **원문이 배포됐다는 뜻이 아니다.**

### Changed

- **`u-rich-table` 의 `_id` 부재 경고가 영어로 이주했다** — 개발자 대면 진단이므로 로케일
  레지스트리에 넣지 않는다(사용자가 읽는 문자열이 아니다).

- ⚠**표 문구가 «영어 기본 + 로케일 레지스트리»로 이주했다** — 기본값 7건이 한국어 리터럴이었다
  (`u-rich-table` 6 · `u-simple-sheet` 1).

  ```ts
  import { Locale } from '@iyulab/components';
  import { messages } from '@iyulab/data-components';

  Locale.set('ko');                                  // 검증 메시지와 함께 전환된다
  messages.register('ja', { empty: 'データなし' });   // 언어를 더하거나 문구를 덮는다
  ```

  ⚠**한국어 환경은 종전과 같은 문구를 본다**(내장 `ko` · `ko-KR` → `ko`).
  ⚠**소비자가 준 값은 여전히 이긴다** — `emptyMessage` 등 프로퍼티 계약은 그대로다.

  ★**기본값을 «비우고» 렌더에서 해석한다.** 프로퍼티 초기값에 문자열을 박으면 **생성 시점의
  로케일에 고정**돼 나중에 `Locale.set()` 을 불러도 이미 만들어진 표는 따라오지 않는다.
  ⚠**따라서 프로퍼티를 읽으면 기본 상태에서 `''` 가 나온다**(종전에는 한국어 리터럴).
  화면 문구는 렌더 결과가 계약이다.

  ★검증 메시지(`필수 항목입니다`)는 **`@iyulab/components` 의 키셋**을 쓴다
  (`Locale.getValue('valueMissing')` · 14로케일). 같은 문장을 두 곳에 두지 않는다.

### Requires

- `@iyulab/components >= 1.23.0` (`Locale.namespace`).

### Added

- **`u-simple-sheet` 의 행 높이·여백·글자 크기를 소비자가 정할 수 있다** — 조절점 6종.

  ```
  --dc-row-height           24px   셀 height · line-height (둘 다)
  --dc-cell-padding-block    0px   셀 · 편집 입력의 세로 여백 (행 높이에 가산)
  --dc-cell-padding-inline   6px   〃 가로 여백
  --dc-font-size            13px   본문 셀 · 편집 입력 · 드롭다운 항목
  --dc-header-font-size     12px   열 머리
  --dc-header-font-weight    600   〃
  ```

  종전에는 치수가 전부 리터럴이라, 한 화면에 표가 여럿일 때 **시트만 다른 높이로 남아도
  맞출 방법이 없었다**(공개 API 에 치수 노브 0건 · `part` 0건). 0.10.0 이 연 색 축과 같은
  자리이고, 색을 맞추고 나서야 높이 차이가 드러난 형태다.

  ⚠**행 높이와 `line-height` 는 한 토큰이 정한다.** 따로 열면 소비자가 한쪽만 바꿔 글자가
  세로로 어긋난다 — 그 묶임이 이 축의 유일한 제약이다.

  ⚠**색 축과 달리 역할 토큰에서 파생하지 않는다** — 역할 층에 치수 축이 없다. 그래서
  `:host` 리터럴 기본값이고, 소비자는 **요소 선택자**로 덮는다(`:root` 는 닿지 않는다).

  ⚠**기본 렌더는 변하지 않는다.** 선언하지 않으면 종전 값으로 그려진다.

  ⚠**선언값과 읽히는 행 높이는 1.5px 다르다** — `border-collapse` 로 접힌 테두리가 사용값에
  더해진다(`24px` 선언 → `25.5px` 로 읽힘). 32px 로 맞추려면 `30.5px` 를 선언한다.

  `tests/browser/simple-sheet-density.browser.test.ts` 가 **실제 크로미움 계산값으로** 효력을
  잰다 — 소스 대조는 «적혀 있음»만 증명하고, 문서 스코프 선언이 섀도의 `:host` 를 이기는지는
  캐스케이드 문제라 계산값으로만 갈린다.

## [0.10.0] - 2026-08-03

### Added

- **표의 보조 전경을 «표 안에서만» 조절할 수 있다** — 파생 토큰 5단.

  ```
  --dc-empty-color      빈 상태 안내문              data-view · simple-sheet · rich-table
  --dc-header-color     열 머리 · 행 머리           data-view · simple-sheet
  --dc-muted-color      보조 텍스트 · 라벨          data-view · rich-table
  --dc-icon-color       정렬 표시 · 확장 · 행 메뉴  rich-table
  --dc-readonly-color   읽기 전용 셀                simple-sheet
  ```

  종전에는 세 컴포넌트가 보조 전경을 전부 `--u-txt-color-weak` 로 **섀도 안에서 직독**해,
  문서 전체의 보조 텍스트를 바꾸지 않고는 표만 맞출 방법이 없었다(소비자 토큰 0 · `part` 0).

  ⚠**기본 렌더는 변하지 않는다.** 다섯 단이 전부 `--u-txt-color-weak` 에서 파생되고
  다크 대응도 그 역할 토큰이 이미 갖고 있다 — 다크 전용 선언을 더하지 않았다.

  ★**한 토큰으로 접지 않았다.** 전 컬럼이 읽기 전용인 시트에서는 데이터가 통째로 흐려
  보이는데, 단이 하나면 *"읽기 전용 셀만 진하게"* 가 원리적으로 불가능해진다.

  ⚠**컴포넌트가 «읽는» 단만 선언한다** — 다섯을 어디서나 선언하면 소비자가 바꿔도 아무 일이
  없는 자리가 생긴다. 어느 단이 어디에 있는지는 README 의 표가 정본이고,
  `tests/consumer-tokens.test.ts` 가 **선언과 사용을 양방향으로** 대조한다.

## [0.9.1] - 2026-08-03

### Fixed

- **포커스 테두리의 폴백 리터럴 2곳이 낡아 있었다** — `@iyulab/components` 시트가
  상태 테두리를 한 단 진하게 옮기면서(다크 대비 미달 해소) 여기 구워 둔 값이 어긋났다.
  ⚠**토큰 시트를 로드한 환경에서는 드러나지 않는다** — 폴백이 평가되지 않기 때문이다.
  깨지는 곳은 시트 없이 이 패키지를 쓰는 소비자의 화면이다.
- **검색 입력의 포커스 링이 팔레트에 없는 색이었다** — `rgba(59, 130, 246, .2)`
  (Tailwind blue-500)를 굽고 있어 브랜드를 덮어도 따라오지 않았고 다크에서도 같은 값이었다.
  역할 토큰에서 `color-mix()` 로 파생하도록 고쳤다.

## [0.9.0] - 2026-08-02

### Fixed

- ★**URichTable 의 다크 테마가 Firefox·Safari 에서 동작하지 않던 문제.**

  툴바·표 헤더·상세 행·페이지네이션의 다크 배경이 `:host-context([theme="dark"])` 로만
  선언돼 있었는데, 그 선택자는 **Firefox·Safari 에서 미지원**이다. 두 브라우저에서는
  그 색이 적용된 적이 없다 — 라이트용 밝은 회색이 다크 화면에 그대로 남았다.

  우회가 아니라 원인을 없앴다: `@iyulab/components` 1.18.0 의 **`--u-bg-color-raised`**
  가 그 면을 표현하므로 base 규칙 하나로 두 테마가 성립하고, **다크 전용 블록이 통째로
  사라졌다**(이 파일의 다크 규칙 3 → **0**). 토큰 층은 브라우저를 가리지 않는다.

- ★**`@iyulab/data-components/init` 이 게시본에 존재하지 않던 문제.**
  `exports['./init']` 이 선언돼 있고 `src/init.ts` 도 있는데, **빌드 진입점 목록에 없어서**
  `dist/init.js` 가 한 번도 생성되지 않았다(타입 선언 `dist/init.d.ts` 만 남아 더 눈에 띄지
  않았다). 이 서브패스를 임포트하는 소비자는 `ERR_MODULE_NOT_FOUND` 를 받는다.

  ⚠**이 리포 안에서는 아무 증상이 없다** — 로컬은 상대 경로로 소스를 직접 읽는다.
  게시본을 설치한 쪽에서만 드러나는 부류이며, 같은 성질의 결함이 과거에 네 번의 릴리스를
  지나 잠복한 적이 있다. 모노레포 `npm run doctor` 에 **게시 계약 스윕**을 추가해 12개
  패키지 전부를 대조하도록 했다.

### Changed

- ⚠**`@iyulab/components` 의존 범위를 `^1.18.0` 으로 올린다.** 이 버전은 1.18.0 이 신설한
  `--u-bg-color-raised` 를 쓴다. 1.15.0~1.17.0 과 짝지으면 토큰이 없어 폴백(`#FAFAFA`)이
  발동하는데, 그 값은 라이트 기준이라 **다크에서 툴바·헤더가 밝은 회색으로 칠해진다.**
  범위를 올리지 않으면 조용히 깨지는 조합이 생긴다.
- 다크 툴바·헤더·상세 행·페이지네이션이 `#1E1E1E` → **`#2A2A2A`** 로 한 단 밝아진다.
  기존 오버라이드가 해결하려던 증상(*"툴바·헤더가 배경에 묻힌다"*)에 대해 바탕 대비가
  1.15 → **1.42** 로 개선된다.
- 다크 페이지네이션 버튼이 `#2A2A2A` → **`#1E1E1E`** 로 한 단 안쪽이 된다. 크롬 면 위의
  **컨트롤**이므로 입력 계열 토큰(`--u-input-bg-color`)을 쓴다 — 면과 같은 단이면 묻힌다.
- 라이트 표 헤더가 `#F5F5F5` → **`#FAFAFA`** 로 툴바와 같은 단이 된다. 두 단의 실측 수요는
  라이트 한쪽뿐이었고, 헤더는 이미 2px 테두리로 분리돼 있다.

## [0.8.1] - 2026-08-02

### Fixed

- ★**토큰 폴백 리터럴 108곳이 정본 시트와 어긋나 있던 문제.** 세 부류가 섞여 있었다:

  1. **다른 팔레트가 박혀 있던 것** (~80곳) — `#3b82f6`·`#e2e8f0`·`#94a3b8`·`#0f172a`·
     `#ef4444`·`#10b981` 등. `@iyulab/components` 의 값이었던 적이 **한 번도 없다.**
     시트를 로드하지 않은 소비자에게는 이 패키지만 전혀 다른 색 체계로 보였다.
  2. ★★**다크 시트 값이 라이트 폴백으로 구워져 있던 것** (4곳) —
     `--u-neutral-200: #1E1E1E`·`--u-neutral-300: #2A2A2A`. 시트가 없는 **라이트 화면에
     다크 회색**이 칠해진다. 폴백 정본은 light 여야 한다.
  3. 1.16.0 의 역할 단 재매핑을 받지 못한 것 (~24곳).

  특히 `--u-txt-color-weak` 12곳은 `#94a3b8`(흰 배경 대비 **2.56**, AA 미달 — 시트 값 #757575 는 4.61)이었다 —
  업스트림이 1.15.0 에서 바로 이 토큰의 AA 미달을 고쳤는데, 이 패키지의 폴백은 그 수정을
  받은 적이 없었다.

  ⚠**이 결함은 개발 환경에서 절대 드러나지 않는다.** 토큰 시트가 있으면 폴백은 아예
  평가되지 않는다 — 깨지는 곳은 시트를 로드하지 않은 소비자의 화면이고, 우리가 보지
  못하는 자리다. 모노레포 루트의 `npm run tokens:sync` 가 이제 정본 시트와 대조한다.

## [0.8.0] - 2026-08-02

### Changed

- **UDataView 가 역할 토큰만 읽는다.** 다크 전용 규칙 92줄을 제거하고, 팔레트 참조
  4곳을 역할 토큰으로 옮겼다(`--u-blue-600` → `--u-primary-color`, `--u-blue-200` →
  `--u-primary-color-weakest`). **두 테마의 계산색은 그대로다** — 브라우저에서
  변경 전후 계산값 스냅샷을 대조해 확인했다.

  제거한 다크 블록의 24개 선언은 전부 base 규칙과 **같은 토큰**을 가리키고 있었다.
  역할 토큰(`--u-bg-color`, `--u-border-color`, `--u-txt-color-weak` …)은 두 테마에서
  서로 다른 팔레트 단에 매핑돼 있어(예: `--u-bg-color` = neutral-0 라이트 /
  neutral-100 다크) 테마 보정이 이미 토큰 층에 들어 있다. 따라서 그 블록은 토큰 시트가
  로드된 환경에서 계산값을 하나도 바꾸지 못했다.

- **USimpleSheet 의 다크 블록을 24개 선언 → 6개로 줄였다.** 지운 것은 base 와 같은 토큰을
  가리켜 계산값을 바꾸지 못하던 규칙들이다. **남긴 6개는 죽은 규칙이 아니다** — 유채색
  표면(계산 셀·선택된 열 헤더·강조된 드롭다운 항목)이며, 역할 층에 유채색 표면 토큰이
  없어서 손으로 메운 보정이다. 비활성화하면 실제로 색이 달라짐을 확인했다.
- **USimpleSheet 그림자 2곳이 `--u-shadow-color-*` 를 읽는다.** 종전에는 라이트/다크가
  각각 하드코딩된 `rgba(0,0,0,0.15)` / `0.5` 였다. 역할 토큰은 테마별로 불투명도가
  튜닝돼 있다(0.16/0.45, 0.12/0.35) — 다크에서 그림자가 아주 조금 옅어진다.
- **USimpleSheet 읽기전용 셀이 `--u-bg-color-disabled` 를 읽는다.** 이 토큰의 테마별
  매핑(neutral-50 라이트 / neutral-100 다크)이 종전 다크 블록이 손으로 쓴 단과 **정확히
  같다** — 그래서 해당 다크 규칙이 불필요해졌다. 계산색은 두 테마 모두 그대로다.

### Added

- **UI 문구를 프로퍼티로 열었다** — URichTable 의 `loadingMessage`·`filterPlaceholder`·
  `filterAllLabel`·`addRowLabel`·`pageInfoFormatter`, USimpleSheet 의 `noMatchMessage`.
  종전에는 `emptyMessage` 하나만 열려 있고 나머지는 한국어로 하드코딩돼 있었다.
  `pageInfoFormatter` 만 함수인 것은 **언어마다 어순이 달라** 템플릿 문자열로는 열 수
  없기 때문이다.

  ⚠로케일 레지스트리를 도입하지는 않았다 — 이 패키지에 없는 레이어를 새로 들이는
  일이고, 현재 수요가 그것을 요구할 만큼 모이지 않았다. 기존 `emptyMessage` 어법을
  따르는 순수 가산이다.

### Changed

- **업스트림 토큰 채택 (`@iyulab/components` 1.15.0).** 이 릴리스에서 소비 측 우회 둘이
  사라졌다:
  - **보조 텍스트 AA 우회 해제** — URichTable 4곳이 역할 토큰을 피해 고정값을 쓰고
    있었다(`--u-txt-color-weak` 가 라이트에서 2.68 로 AA 미달이었기 때문). 업스트림이
    neutral-600(4.61)으로 고쳐져 **역할 토큰으로 되돌렸다.** 그 넷을 위해 남겨 둔
    다크 규칙도 함께 사라졌다 — 이제 이 색은 테마 오버라이드를 따른다.
  - **유채색 표면 토큰 채택** — `--u-primary-bg-color`·`--u-success-bg-color`·
    `--u-danger-bg-color` 로 옮겼다. 이 토큰들은 두 테마가 **같은 세기**가 되도록
    짝지어져 있어(라이트 shade-0 ↔ 다크 shade-100), 손으로 쓰던 다크 보정 2개가
    불필요해졌다. **다크에서 선택된 행·계산 셀 틴트가 제 세기로 보인다** —
    종전에는 팔레트 유채색이 다크에서 짓눌려 절반 이하로 옅었다.

  ⇒ 다크 전용 규칙이 **8 → 3**, 팔레트 직접 참조가 **40 → 31** 로 줄었다.

### Fixed

- **URichTable 템플릿에 인라인으로 박혀 있던 색 3곳**(행 메뉴 `⋯`, 행 오류 줄, 새 행
  표시)을 클래스 + 역할 토큰으로 옮겼다. `style="…#94a3b8"` 형태라 **스타일 시트만
  훑는 정리에는 보이지 않는 자리**였다. 색이 조금 바뀐다 — 행 오류 줄 배경
  `#FEF2F2` → `#FFEBEE`, 행 메뉴 `#94A3B8` → `#9E9E9E`, 새 행 표시 `#86EFAC` →
  `#A5D6A7`. (이 셋은 계산색 스냅샷이 덮지 못한다 — 렌더 조건이 내부 상태다.)

- ★**URichTable 에서 `_id` 없는 행을 넘기면 한 행 선택이 전체 선택으로 번지던 문제.**
  선택·확장·행 오류 상태가 전부 `_id` 로 추적되는데 그 값을 **어디서도 부여하지 않아**,
  소비자가 넣지 않으면 모든 행이 `undefined` 로 같은 키를 갖게 됐다. 이제 `_id` 가 없으면
  **위치로 식별하고 개발 경고**를 낸다. 위치 기반 식별은 데이터가 재정렬·재페이징되면
  선택이 다른 행으로 옮겨가므로 안전망일 뿐이다 — 정렬·필터·페이지가 소비자 책임인
  컴포넌트이니 `_id` 를 주는 것이 옳다.

### Documentation

- **`docs/URichTable.md` 신설.** 종전에는 README 가 *"문서 작성 예정"* 이라며 `types.ts`
  를 가리키고 있었다. 타입만으로는 드러나지 않는 두 계약을 먼저 적었다 — ⑴ `data` 는
  그대로 렌더되며 **정렬·필터·페이지는 소비자 책임**이다(헤더 클릭은 이벤트만 낸다),
  ⑵ 각 행에 `_id` 가 필요하다. 속성·이벤트 9종·키보드/클립보드 표 포함.
- **README 의 Theming 절을 실제 동작에 맞게 고쳤다** — 토큰 시트가 필요하다는 것,
  없을 때의 폴백 규약, 브랜드 색 한 줄 변경, 그리고 알려진 제약 둘(AA 미달, Chromium
  한정 규칙)을 명시했다.

- **`--u-blue-50` 은 토큰 시트에 정의가 없다.** USimpleSheet 4곳(계산 셀·선택 셀·강조된
  드롭다운 항목)이 이 이름을 참조해 **두 테마 모두에서** 항상 리터럴 폴백으로 떨어지고
  있었다 — 즉 토큰 층과 무관하게 고정색이었다. 팔레트의 틴트 끝인 `--u-blue-0` 로
  고쳤다. **라이트에서 색이 바뀐다**: `#EFF6FF` → `#E3F2FD`. 다크는 종전과 동일하다.

- ★**URichTable 이 디자인 토큰을 읽기 시작한다 — 라이트 재도색.** 이 컴포넌트는 base
  레이어가 토큰을 **하나도** 쓰지 않고 고정 hex 를 박아 두었다. 즉 라이트에서 테마·브랜드
  설정에 전혀 반응하지 않았고, 다크는 그 위에 얹은 별도 재구현(57개 선언)이었다.
  base 를 역할 토큰으로 옮기면서 다크 블록은 **2개 규칙**만 남았다.

  **라이트에서 색이 바뀐다** — 주요 항목:

  | 자리 | 전 | 후 |
  |---|---|---|
  | 테두리 | `#E2E8F0` | `#E0E0E0` (`--u-border-color`) |
  | 입력 테두리 | `#D1D5DB` | `#E0E0E0` (`--u-input-border-color`) |
  | 툴바·페이지네이션 배경 | `#F8FAFC` | `#FAFAFA` |
  | 헤더 배경 | `#F1F5F9` | `#F5F5F5` |
  | 주 버튼 | `#3B82F6` | `#1E88E5` (`--u-primary-color`) |
  | 성공 버튼 | `#10B981` | `#43A047` (`--u-success-color`) |
  | 선택된 행 | `#EFF6FF` | `#E3F2FD` |
  | 편집·필터 행 | `#FEFCE8` | `#FFFDE7` |
  | 오류 행 | `#FEF2F2` | `#FFEBEE` |
  | 새 행 | `#F0FDF4` | `#E8F5E9` |

  ⇒ 이제 `:root { --u-primary-color: … }` 한 줄로 이 표의 버튼·강조색이 따라온다.

  **다크에서는 성공 버튼만 바뀐다**(green-500 → `--u-success-color`). 나머지가 종전
  값 그대로임을 계산색 스냅샷으로 확인했다 — 두 테마 × 14개 선택자(상태 틴트 포함:
  선택된 행·필터 줄·새 행). 스냅샷이 덮지 못한 자리는 `tbody tr.error`(내부 상태 필요)
  와 `.dropdown-item.highlighted` 두 곳이다.

  ⚠**`:host` 가 이제 글자색을 정한다.** 종전에는 base 에 `color` 선언이 없어 페이지에서
  **상속**받았고, 다크 블록만 그것을 덮었다. 이제 base 가 `--u-txt-color` 를 읽는다.
  토큰 시트를 쓰는 환경에서는 개선이지만, 시트 없이 페이지 글자색을 직접 지정하던
  소비자는 그 상속을 잃는다 — 필요하면 `--u-txt-color` 를 지정하세요.

  ⚠**Firefox/Safari 에서 다크가 동작하기 시작한다.** 종전에는 다크가 전부
  `:host-context()` 안에 있었고 그 선택자는 Chromium 전용이라, 다른 브라우저에서는
  **다크 모드가 아예 적용되지 않았다.** 이제 색의 대부분이 토큰 층에서 테마를 따르므로
  전 브라우저에서 동작한다. 남은 2개 규칙(표면 높이·보조 텍스트)만 Chromium 한정으로
  남는다.

### Removed

- **UDataView 의 `theme` 속성이 더 이상 색을 바꾸지 않는다.**
  토큰 시트를 로드한 환경에서는 원래부터 효과가 없었다(위 참조). 시트를 로드하지 않는
  환경에서는 요소에 `theme="dark"` 를 걸면 다크 고정값이 적용됐으나, 이제는 적용되지
  않는다 — 토큰 미공급 시 폴백은 라이트 기준 고정값이라는 규약을 따른다.
  **다크가 필요하면 토큰 시트를 로드할 것**(`@iyulab/components/styles/tokens.css`).
  문서 단위 다크(`<html theme="dark">`)는 종전과 동일하게 동작한다.

### Added

- 브라우저 테스트 프로젝트(playwright chromium). 계산색을 실제로 측정한다 —
  기존 유닛 테스트는 스타일 **문자열**에서 셀렉터를 세므로, 규칙이 적혀 있음은 보여도
  그 규칙이 무언가를 바꾸는지는 말하지 못한다. 위 24개 선언이 정확히 그 사각에 있었다.
  - `data-view-colors.browser.test.ts` — 두 테마 계산색 스냅샷 회귀망
  - `theme-resolution.browser.test.ts` — 역할 토큰의 테마별 매핑, 팔레트 틴트 비대칭

### Known issues

- **유채색에는 테마 보정 층이 없다.** 역할 토큰의 중립 계열 17종은 두 테마에서 다른
  팔레트 단에 매핑되지만, `--u-primary/success/danger/warning-*` 는 양 테마가 같은 단을
  가리킨다. 그런데 팔레트의 틴트 세기는 계열마다 비대칭이다 — 바탕 대비 델타 실측:
  중립은 다크가 라이트의 1.34~1.62배, 청색은 0.38~0.54배, 적색은 0.25~0.58배,
  황색은 4.2~6.1배. 그래서 유채색 표면을 쓰는 컴포넌트는 다크 보정을 손으로 써야 한다.
- **"주색 위의 글자" 역할 토큰이 없다.** 활성 뷰 버튼은 다크에서 대비 3.45 이며
  흰 글자였다면 6.09 다. 팔레트를 직접 바꾸면 게시된 시각이 움직이므로 보류했다.
- **UI 문자열이 한국어로 하드코딩돼 있다** — `URichTable` 의 `로딩 중...`·`필터...`·
  `전체`·`전체 N건 중 X-Y 표시`, `USimpleSheet` 의 `일치하는 항목 없음`. `emptyMessage`
  만 프로퍼티로 열려 있고 나머지는 소비자가 바꿀 수 없다. 이 패키지에는 로케일 레이어가
  없어 단순 프로퍼티 추가로 갈지 로케일 레지스트리를 도입할지가 설계 결정이다.
- ★**`--u-txt-color-weak` 의 라이트 매핑이 WCAG AA 에 미달한다** — neutral-500(#9E9E9E)
  = 흰 배경 대비 **2.68**(AA 기준 4.5). 다크는 neutral-700 = **5.43** 으로 정상이므로
  **라이트 한쪽만의 결함**이다. 그래서 URichTable 의 보조 텍스트 4곳은 역할 토큰으로
  옮기지 못했다(옮기면 4.76 → 2.68 로 후퇴). 업스트림에서 라이트 매핑을
  **neutral-600(4.61)** 으로 한 단 내리면 해소된다.

## [0.7.1] - 2026-08-01

### Documentation

- 체인지로그와 마이그레이션 가이드에서 **발견 정황 서술을 제거**했다. 결함이 무엇이고 어떤
  조건에서 재현되는지는 그대로이며, 라이브러리와 무관한 서술만 걷어냈다.
  코드 변경은 없다 — 게시본 문서를 정리하기 위한 패치 릴리스다.

## [0.7.0] - 2026-07-19

### Changed
- **이 패키지의 eslint 가 실제로 동작하기 시작했다.** `eslint.config.js` 의 두 결함 — (1) `files: ['src/**/*']` 가 ESLint 9 에서 universal 패턴이라 `.ts` 를 opt-in 하지 못함, (2) 배열 프리셋(`tseslint.configs.recommended`)을 객체 스프레드해 프리셋이 무력화됨 — 을 수정했다. `build` 스크립트의 `eslint &&` 게이트는 매칭 파일이 0개라 항상 통과하고 있었다. 복구 후 실측 결과 **error 0건** — 이 패키지의 소스는 이미 깨끗했다.
- `npm run lint` / `npm run lint:fix` 스크립트 추가.
- **`UDataView` 의 열린 타입 의도를 명시** — `items`/`renderCard`/`renderCell` 등에 흩어져 있던 `any` 8곳을 새 `DataItem`(`Record<string, any>`) 타입 한 곳으로 격리했다. 이 컴포넌트는 소비자 도메인 타입을 제한하지 않는 범용 뷰어이므로 열린 타입이 설계 의도이며, 이제 그 의도가 코드에 표현된다. `formatValue` 는 `unknown` 으로 좁혔다. 원시값 배열(`[1, 2, 3]`)을 `items` 로 넘기던 코드는 이제 타입 오류가 날 수 있다.

## [0.6.1] - 2026-07-08

### Fixed
- `UDataView`: fallback 이 없던 `var(--u-*)` 참조 24개에 컨텍스트별 fallback 을 부여 — `@iyulab/components` 테마 토큰이 정의되지 않은 환경에서 색상이 비어 렌더되던 문제.

## [0.6.0] - 2026-06-11

### Added
- `USimpleSheet`: `theme` 속성 1급 지원 (`'light' | 'dark'`, attribute 리플렉트) — per-element 테마 지정 가능, `:host-context` 미지원 브라우저(Firefox/Safari)에서도 동작
- `USimpleSheet`: 조상 `data-theme="dark"` 컨텍스트에서도 다크 모드 적용 — Theme 유틸 없이 `data-theme`만 설정하는 앱에서 도구별 다크 적용이 비일관하던 문제 해소

### Changed
- 다크 모드 CSS를 단일 소스에서 3가지 컨텍스트(`:host([theme="dark"])` / `:host-context([theme="dark"])` / `:host-context([data-theme="dark"])`) 개별 규칙으로 생성 — 셀렉터 리스트 결합 시 `:host-context` 미지원 브라우저가 리스트 전체를 무효화하는 문제 회피

## [0.5.0] - 2026-06-10

### Added
- React 일급 래퍼 서브패스 `@iyulab/data-components/react` (`@lit/react` createComponent 기반)
  - `USimpleSheetReact` / `UDataViewReact` / `URichTableReact`
  - rich property를 JSX props로 직접 전달, 커스텀 이벤트는 타입드 `onXxx` props로 노출
    (USimpleSheet `onChange`, URichTable은 `RichTableEventMap` 9종 전부)
  - `@lit/react`, `react`는 optional peerDependency — React 미사용 소비자에 영향 없음
- README에 React 사용법 및 TypeScript 직접 사용(HTMLElementTagNameMap) 안내 추가

### Fixed
- `sideEffects`가 dist 경로만 나열해 빌드 시 `shadowDomProtection` 자동 초기화 import가
  번들에서 제거되던 문제 수정 (src 경로 추가) — 0.4.x 배포본에서 Shadow DOM 스타일 보호가
  실제로 동작하지 않던 잠재 결함

## [0.4.1] - 2026-05-07

### Fixed
- eslint.config.js에서 제거된 React 플러그인 참조 삭제 (eslint-plugin-react-hooks, eslint-plugin-react-refresh)

## [0.4.0] - 2026-05-07

### BREAKING CHANGES
- `UDataGrid` 컴포넌트 제거 — DevExtreme 상용 라이선스 의존성 해소
  - `src/components/data-grid/UDataGrid.tsx`, `UDataGrid.types.ts` 삭제
  - `src/utilities/devExtremeCssInjection.ts`, `src/styles/devextreme-overrides.css` 삭제
  - `exports['./data-grid']` 제거
  - `dependencies`에서 `devextreme`, `devextreme-react`, `react`, `react-dom` 제거

### Migration
UDataGrid 대체: `@iyulab/flex-table` + `@iyulab/flex-table/odata` 조합 사용
→ [마이그레이션 가이드](./docs/migrating-from-datagrid.md)

## [0.3.2] - 2026-05-07

### Added
- `docs/migrating-from-datagrid.md`: UDataGrid(DevExtreme)에서 `@iyulab/flex-table`로 전환하는 마이그레이션 가이드 추가 (리스트 페이지 9개 전환 실증 기반)
- README에 UDataGrid 대안 섹션 및 마이그레이션 가이드 링크 추가
- `docs/UDataGrid.md` 상단에 마이그레이션 가이드 링크 추가

## [0.3.1] - 2026-04-01
### Changed
- 컴포넌트 파일 구조 리팩토링: `.component.ts` 파일을 기존 `.ts`로 병합 (UDataView, USimpleSheet, URichTable)
- UDataView: 다크모드 하드코딩 스타일 제거 — CSS 변수 기반으로 전환
- 의존성 업데이트: devextreme 25.2.5, vite 8.0.3, typescript-eslint 8.57.2 등

## [0.3.0] - 2026-03-26
### Added
- URichTable: 코어 컴포넌트 추가 — 렌더링, 정렬, 필터, 편집, 페이지네이션
- URichTable: 엑셀 스타일 클립보드(복사/붙여넣기) + 키보드 네비게이션
- URichTable: 다크모드 지원 (`:host-context([theme="dark"])`)
- USimpleSheet: `setSelection()`, `selectAll()` 공개 API 추가

## [0.1.8] - 2026-03-08
### Added
- USimpleSheet: `format` 속성 — Intl.NumberFormatOptions(통화, 퍼센트 등) 또는 콜백 함수로 표시 포맷 지정
- USimpleSheet: 셀 값 기반 자동 텍스트 정렬 (숫자 우측, 문자 좌측)

## [0.1.7] - 2026-03-08
### Added
- USimpleSheet: `compute` 콜백을 통한 열 단위 자동 계산 기능
  - 가로(같은 행) 및 세로(행 간) 계산 모두 지원
  - compute 열 자동 readonly 및 시각적 구분 (이탤릭 + 파란 배경)
  - 에러 발생 시 빈 문자열 표시
  - 붙여넣기/Fill 시 compute 열 건너뛰기

## [0.1.6] - 2026-03-08
### Added
- USimpleSheet: 드롭다운 셀렉터 기능 (`options`/`strict` 속성)
  - 드롭다운 상태 관리, 필터링, 키보드 네비게이션
  - 다크모드 지원
### Fixed
- USimpleSheet: 문자 입력 시 이중 입력 방지 (`preventDefault` 추가)
- USimpleSheet: strict 모드에서 `_isDropdownClick` 리셋 및 안전한 스크롤 처리

## [0.1.4] - 2026-03-07
### Changed
- UDataView, USimpleSheet: 다크모드 스타일 업데이트

## [0.1.3] - 2026-03-07
### Fixed
- Vite 빌드에 컴포넌트 엔트리 포인트 추가 (sub-path exports 수정)

## [0.1.2] - 2026-03-07
### Added
- 컴포넌트별 독립 임포트를 위한 sub-path exports 추가

## [0.1.1] - 2026-03-06
### Changed
- 재배포를 위한 버전 범프

## [0.1.0] - 2026-03-06
- 초기 라이브러리 릴리스
