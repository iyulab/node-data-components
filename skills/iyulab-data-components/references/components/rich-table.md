# u-rich-table

```ts
import '@iyulab/data-components/dist/components/u-rich-table/URichTable.js';
```

**Tag:** `u-rich-table`

Record-oriented table for **server-paged** data: selection that survives paging,
inline editing with validation, column filters, expandable detail rows and
TSV clipboard paste.

```html
<u-rich-table selectable editable filterable></u-rich-table>
```

```ts
const table = document.querySelector('u-rich-table')!;
table.columns = [
  { key: 'name',  label: 'Name',  sortable: true, editable: true, required: true },
  { key: 'state', label: 'State', type: 'badge', badgeColors: { open: 'green' } },
];
table.data = rows;          // the CURRENT page only
table.totalCount = 1240;    // the total the query matches
table.page = 0;             // zero-based
table.pageSize = 25;
```

---

## Read this first: name each row's key

The component does **not** assign row identity. Selection, expansion, row
errors and the `id` of `row-activate` / `selection-change` all follow the row's
key — the field `row-key` names (default `_id`), or a function of the row. Point
it at the key your records already carry instead of copying it (`0.53.0~`):

```html
<u-rich-table row-key="Id"></u-rich-table>
```

```ts
table.rowKey = (row) => `${row.Region}/${row.DocumentNo}`; // a composite key
```

The same property, with the same meaning, is on `u-data-view` and `flex-table`.

If the key is missing, every row's identity is `undefined`, a `Set` holds exactly
one of those — so **selecting one row appears to select all of them**. The
component falls back to the row's *position* and warns once on the console, but
position-based identity moves the selection to a different row as soon as the
data is re-sorted or re-paged.

## Read this second: the app owns the query — unless you hand the table the whole set

By default (`data-mode="server"`) `u-rich-table` never fetches, sorts, filters or
slices. It renders the page you give it and tells you what the user asked for:

```ts
table.addEventListener('page-change',   e => load({ page: e.detail.page, size: e.detail.pageSize }));
table.addEventListener('sort-change',   e => load({ sort: e.detail.criteria })); // [{ key, direction }] or []
table.addEventListener('filter-change', e => load({ filters: e.detail.filters }));
```

Sort (`criteria`), page (zero-based) and filters have the same shape as the data source in `@iyulab/flex-table/odata`
(`createODataSource`, or `ODataSourceController` in a Lit element), so the event details go straight in:

```ts
const s = this.orders.state; // ODataSourceController
html`<u-rich-table .data=${s.data} .totalCount=${s.totalCount} .loading=${s.loading} .error=${s.error}
  .page=${s.page} .sortCriteria=${s.sortCriteria} .filters=${s.filters}
  @page-change=${(e) => this.orders.source.setPage(e.detail.page)}
  @sort-change=${(e) => this.orders.source.setSort(e.detail.criteria)}
  @filter-change=${(e) => this.orders.source.setFilters(e.detail.filters)}></u-rich-table>`;
```

A filter is a model, the one `flex-table` uses: a text cell makes `{ type: 'text', mode: 'contains', value }`, a
`select` cell `{ type: 'equals', value }`. `filters` (column key → model) is readable and settable — setting it fills
the filter row without firing `filter-change`; a model of another kind (`number` conditions, `starts`) is warned about
and left out.

`totalCount` is what the pager counts — not `data.length`. Setting `data` alone
produces a table that believes it holds every matching record.

The component doesn't virtualize, either — it puts one `<tr>` in the DOM per
entry in `data`. If you already hold the full result set in memory, slice it
yourself before assigning `data`:

```ts
table.data = allRows.slice(page * pageSize, (page + 1) * pageSize); // page is zero-based
table.totalCount = allRows.length;
```

When the whole list is already loaded and narrowing it is the entire interaction,
set `data-mode="client"` instead and skip the wiring above: `data` is the full set,
and the table applies the filter row (`filterType: 'select'` matches the value, text
matches case-insensitively as a substring), sorting (`type: 'number'` / `'date'`
columns compare as numbers / dates) and paging itself. `totalCount` is ignored and
the pager counts the filtered rows; a new filter returns to page 1. The events still
fire. Rows without an `_id` keep their selection through filtering and sorting,
because the position used is the row's place in `data`.

```html
<u-rich-table data-mode="client" filterable .columns=${columns} .data=${allRows}></u-rich-table>
```

Binding tens of thousands of rows straight to `data` renders that many `<tr>`s
in one pass and freezes the tab while it does. If the screen actually needs to
scroll through that many rows without paging clicks, `u-rich-table` is the
wrong component — use `@iyulab/flex-table`, which virtualizes rendering for
100,000+ rows.

## Sizing: give the host a height

The component manages its own vertical layout. Constrain the host and the row
area is what scrolls — the toolbar and the pager keep their positions, and the
header row stays visible while rows move under it:

```css
u-rich-table { height: calc(100vh - 280px); }
```

That is the shape a query screen wants: filters above, the pager always in the
same place, and column names readable no matter how far down you are.

Leave the height off and the table grows to its content instead — no inner
scrollbar, the page scrolls. Both are supported; pick per screen. What you
should **not** do is wrap it in your own `overflow: auto` container, which puts
the header and toolbar back inside the scrolling region.

**Printing.** Paper has no scroll: a height you give the host still applies on
print media, so the row area prints only what fits in it (measured: a 300px
table printed 283px of a 2067px row area). Scope the height to the screen when
the screen can be printed — the table then prints at its content height:

```css
@media screen {
  u-rich-table { height: calc(100vh - 280px); }
}
```

The same applies to `u-data-view`.

## Column widths

Give **every** column an absolute width and each one is honoured exactly; when they add up to more
than the component, the row area scrolls sideways and the toolbar, header and pager stay put:

```ts
columns = [
  { key: 'id',     label: 'Order',   width: '120px' },
  { key: 'status', label: 'Status',  width: '140px' },
  { key: 'total',  label: 'Total',   width: '120px' },
];
```

**It has to be every column, and the units have to be absolute** (`px`, `rem`, `em`, `ch`, …).
That is not a style preference — it is what makes the guarantee possible:

- Leave one column without a width and the table stays in its default sizing mode, where widths are
  hints that compete with cell content. Measured at 600px wide with 17 columns declared `120px`
  each, the columns render at **71px** in that mode — the declaration loses.
- Percentages are resolved against the component, so "the widths add up to more than the container"
  can never be true for them. They keep the default mode too.
- A number (`width: 150`) is pixels, so it counts as absolute.

Nothing changes for tables that don't meet the condition, and nothing changes for a table whose
declared widths already fit — there the columns share the leftover space as before.

### A column that takes the rest — `minWidth`

The usual line-of-business table has one column that should take whatever space is left (customer,
item, note) but must not be squeezed to nothing on a phone. Give it a floor instead of a width:

```ts
columns = [
  { key: 'id',    label: 'Order', width: 100 },
  { key: 'item',  label: 'Item',  minWidth: 200 },   // flexible: the rest, never below 200px
  { key: 'qty',   label: 'Qty',   width: 80 },
];
```

- A column with `minWidth` and no `width` counts as "known" for the rule above, so the table keeps
  its declared widths: the fixed columns stay exact and the flexible one takes the leftover space.
- When the container is narrower than the fixed widths plus the floors, the row area scrolls — the
  flexible column does not wrap its text letter by letter.
- Several flexible columns share the leftover space equally, and none goes below its own floor.
- With `width` as well, the column is `max(width, minWidth)`.
- A column with neither still puts the whole table in the default mode.

### Widths the user sets — `resizable-columns`

```ts
table.resizableColumns = true;                             // or per column: { key: 'title', label: 'Title', resizable: true }
table.columnWidths = JSON.parse(localStorage.getItem('docs-widths') ?? '{}');
table.addEventListener('column-resize', e => {
  localStorage.setItem('docs-widths', JSON.stringify(e.detail.columnWidths));
});
```

- Dragging a header's end edge changes **that column only**. The others keep the width they had; the table scrolls sideways
  when the columns no longer fit, and leaves the rest empty when they are narrower than its place.
- Double-clicking the edge brings back the width the column started with. With no width of the user's left, the table is
  laid out as it would be without the feature.
- From the keyboard: `Alt` + `←`/`→` on a cell of the column (screen direction, 20px; with `Shift` 100px), `Delete` on the header cell to
  go back. `Escape` gives up a drag.
- `minWidth` (40px when there is none) and `maxWidth` are the limits. `maxWidth` limits the resizing only.
- `columnWidths` holds only the columns the user changed, in pixels — where to keep it is the app's choice. The rest are
  measured when rows are drawn, and measured again when the table's place changes width.
- Cards ignore all of this, and a widened column does not make an `auto` table fall back to cards.

## Row numbers: `show-row-numbers`

A column of numbers in the order shown: sorting numbers the rows again from 1, and a page continues from the pages before it
(`page × pageSize`), in both data modes. It stands after the check box. The number is not data — it is not copied, and
cards leave it out. A click on it, or `Enter`, opens the row like a click on any other cell.

## Selection across pages

Two facts are deliberately separate, because in server paging they differ:

| What you want | Where to read it |
|---|---|
| The selected **row objects on this page** | `getSelectedRows()` / `event.detail.selectedRows` |
| Every selected **identifier**, across all pages visited | `selectedRowIds` / `event.detail.selectedIds` |

The component cannot return row objects it was never given, so a bulk action
spanning pages must work from the identifiers:

```ts
table.addEventListener('selection-change', e => {
  bulkBar.count = e.detail.selectedIds.length;   // accumulated
  preview.rows  = e.detail.selectedRows;         // this page
});

await deleteAll([...table.selectedRowIds]);
table.clearSelection();
```

The header checkbox is scoped to the **current page** — that is what makes it
truthful when the other pages are not loaded. `select-all` fires alongside
`selection-change` so the app can distinguish *"the user ticked three rows"*
from *"the user asked for everything"* and offer a "select all N matching"
affordance of its own:

```ts
table.addEventListener('select-all', e => {
  offerSelectEntireQuery.hidden = !e.detail.checked;   // e.detail.pageRowIds = this page's ids
});
```

`setSelection(ids)` replaces the accumulated set (identifiers not on the current
page are allowed). It is a no-op when the set is unchanged — without that, the
natural wiring of *listen to `selection-change` → store → write back* would loop
forever.

---

## Totals row: `aggregate` and `footerData`

```ts
// data-mode="client": the total of every row that passes the filters, across pages
table.columns = [{ key: 'title', label: 'Title' }, { key: 'amount', label: 'Amount', type: 'number', aggregate: 'sum' }];
table.footerData = { title: 'Total' };

// server mode (the default): the table holds one page — give the total the server computed
table.footerData = { title: 'Total', amount: 12300000 };
```

A `footerData` entry wins over the column's `aggregate`. A number is written like a number cell, a string or a template as
given, and the first text entry is the row's header. A column's `render` is not asked — it draws a row's cell — so give a
formatted string (or an `aggregate` function that returns one) for a currency. The footer is not drawn while loading, after an
error or with no rows; under cards it is one line. The names are `flex-table`'s.

---

## Grouping rows: `groupBy`

```ts
table.dataMode = 'client';
table.groupBy = 'kind';            // attribute group-by — a column key
table.groupOrder = 'first';        // or 'value'
// optional — a heading of your own, e.g. a subtotal
table.groupRenderer = (g) => `${g.value} · ${g.count} · ${g.rows.reduce((n, r) => n + Number(r.qty), 0)}`;
```

A heading row stands before each group: by default the value (a `select`/`badge` column's option label, a number with digit
grouping) and the row count. In `data-mode="client"` the table brings each group's rows together after sorting and before
paging — rows inside a group keep the sort, and a heading counts the whole group across pages; when `data` changes (a row
added), the groups are computed again. `groupOrder`: `first` (default) puts the groups where each value first appears, so a
table sorted by the grouping column keeps that order; `value` orders them by the value. In the default server mode the
table keeps the host's order: a group starts wherever the value changes and its heading counts the rows of that run on this
page — order the query by the grouping column. Values compare as text; empty values make one group (`—`).

The heading spans the row as a row header (`th scope="rowgroup"`, part `group-row`) and is not a grid cell: the arrow keys go
from the last row of a group to the first of the next. Cards draw it as an item before the group's cards (part
`group-heading`). `groupRenderer` gets `{ key, value, rows, count }` (`RichTableGroup`) — `rows` is the whole group in client
mode, this page's run in server mode; a column's `render` is not asked for the heading. A group it returns nothing for
(`nothing`, `null`, `undefined`, `''`) has no heading, so a line can stand only where something is to be said — a gap in the
numbers, «new from here». Groups do not fold.

---

## Middle widths: folding columns (`hideBelow`)

`hideBelow: 1100` folds a column away while the **table itself** is narrower than 1100px, so opening a sidebar counts. The value
stays reachable: rows get an expander (with or without `expandable`) and the expanded row lists the folded columns as label and
value, above the `detailRenderer`'s content. `card: 'hidden'` leaves a column out of that list. A folded column's total is
written on its own line of the footer.

- These never fold: a column whose cells can be edited, one an `addable` table's new row takes a value for, and one whose
  filter cell holds a filter.
- Cards ignore `hideBelow`. Copying rows includes folded columns.
- Use it where the table fills its place. In a place sized to its content the table narrows as columns fold.

---

## Narrow screens: cards

A table does not suit a phone — columns are squeezed or scroll sideways. Under `layout="auto"` (the default) the table
draws its rows as **cards** there: the first column (or the one with `card: 'title'`) heads each card, the other columns
follow as label and value (`card: 'hidden'` leaves one out). A line whose value is empty (`null`, `undefined`, blank text,
an empty array) is left out — a card says what a row has, not what it lacks; for a column with a `render`, the line is
left out when the render returns nothing (`nothing`, `null`, `undefined`, blank text). `card: 'always'` keeps it, and
`cardLabel` gives a column a shorter label in the card.

- **When**: the screen is narrower than `card-breakpoint` (600px by default), or the table sits in a narrower place on a
  wide screen and its columns do not fit. A table that fits a narrow place — a lookup dialog sized to its content —
  stays a table on a wide screen. A table with editable columns stays a table: editing is a grid task.
- **Same contract on cards**: the selection checkbox, a click on the card or `Enter` on it → `row-activate` (`via`),
  `Space` → selection, row actions, the expanded detail. There is no sort header or filter row — the query stands on
  `sortCriteria` and `filters`.
- **Decide for narrow screens**: `layout="table"` or `layout="cards"` draws that, and `renderCard` draws your own card.
  When `auto` falls back and the app has not chosen, the table says so once in the console
  (`[@iyulab/data-components] u-rich-table drew its rows as cards …`).
- **Dense desktop screens usually pin `layout="table"`**: a table in one pane of a two-pane screen can be narrower than
  `card-breakpoint` on a wide monitor, with columns that do not fit, so `auto` draws cards there. Cards are a list (Tab,
  `Enter`, `Space` per card) — there is no grid, so the arrow keys that move between cells do not exist on them. Where the
  user does keyboard-driven data entry, choose `table` (a sideways scroll is the cost) rather than rely on `auto`.

```html
<u-rich-table layout="cards" .columns=${[
  { key: 'customer', label: 'Customer', card: 'title' },
  { key: 'status', label: 'Status' },
  { key: 'internalId', label: 'ID', card: 'hidden' },
]}></u-rich-table>
```

## Properties

| Property | Type | Default | Reflect | Description |
|----------|------|---------|---------|-------------|
| `aria-label` (attribute) | `string` | — | | The table's accessible name — forwarded to the grid inside the shadow root, and used for the pagination landmark (*"Orders pagination"*), so two tables on one screen have distinct landmarks. Name every table a screen has more than one of |
| `columns` | `ColumnDef[]` | `[]` | | Column definitions — see *ColumnDef* below |
| `data` | `Record<string, unknown>[]` | `[]` | | Rows of the **current page**. Give each a unique `_id` |
| `totalCount` | `number` | `0` | | Total rows the query matches, across all pages |
| `pageSize` | `number` | `25` | | Rows per page |
| `pageSizes` | `number[]` | `[25, 50, 100]` | | The sizes the pager offers; empty hides that choice. Attribute: `page-sizes="20,50,100"` |
| `hidePagination` | `boolean` | `false` | | Draws no pager — for a list that pages with its own `u-pagination` bound to the same source, so the screen does not show two |
| `unpaged` | `boolean` | `false` | | Does not page: every row is on one page and, in place of the pager, the table writes only the count («40 in total») — for a list that loads its whole set. `hidePagination` still wins (`0.62.0~`) |
| `actionsLabel` | `string` | `''` | | Visible text of the actions column header (attribute `actions-label`). Without it the header has no text but keeps an accessible name, the locale's «Actions» (`0.62.0~`) |
| `rowAttributes` | `(row) => Record<string, string>` | — | | Extra `data-*` attributes on a row's `tr` or card `li` — to find a row by a business value that is not its key. Other names, and the ones the table sets itself, are ignored with a warning (`0.62.0~`) |
| `hideToolbar` | `boolean` | `false` | | Draws no toolbar and no selection bar — for a table in a host that shows the selection and its actions itself (a `u-list-page` toolbar with a `u-action-bar`), so the screen does not say "3 selected" twice. `toolbar-end`, `bulk-actions` and the add-row button go with it; selection, `selection-change` and `:state(selected)` stay (`0.51.0~`) |
| `showRowNumbers` | `boolean` | `false` | | Numbers the rows in the order shown, continuing across pages (attribute `show-row-numbers`) — see *Row numbers* |
| `resizableColumns` | `boolean` | `false` | | Lets a user change column widths (attribute `resizable-columns`); a column's own `resizable` wins — see *Widths the user sets* |
| `columnWidths` | `Record<string, number>` | `{}` | | The widths a user has set, column key → pixels. The table updates it; give back what was saved to restore it |
| `page` | `number` | `0` | | Zero-based page (the pager shows it from 1) |
| `sortCriteria` | `SortCriteria[]` | `[]` | | Sort shown in the header, `[{ key, direction }]` (0 or 1 entries). Pass a restored sort in server mode |
| `dataMode` | `'client' \| 'server'` | `'server'` | | Who applies the filter row, sorting and paging (attribute `data-mode`) — `'client'`: the table does, over `data` as the whole set (`0.27.0~`) |
| `loading` | `boolean` | `false` | | Shows the loading message instead of rows |
| `error` | `{ message: string } \| null` | `null` | | Load failure: `error.message` in an alert row instead of rows / the empty state (loading wins). Pass a data source's `error` as is |
| `emptyMessage` | `string` | `''` | | Text shown when there are no rows (falls back to the locale string) |
| `noMatchingMessage` | `string` | `''` | | `data-mode="client"`: text shown when `data` has rows but none pass the filters — a different state from "no data" (falls back to the locale string) |
| `loadingMessage` | `string` | `''` | | Text shown while `loading` |
| `filterPlaceholder` | `string` | `''` | | Placeholder of the column filter inputs |
| `filterAllLabel` | `string` | `''` | | Label of the "all" option in `select` filters |
| `addRowLabel` | `string` | `''` | | Label of the add-row button |
| `pageInfoFormatter` | `(total, start, end) => string` | locale string | | Builds the pager caption. A function rather than a template, because word order differs per language |

The pager is `u-pagination` (`@iyulab/components`) — the same pager a list uses on its own. Its button names, the current page (`aria-current`) and the page-size choice are that component's; the table names the navigation after itself (`aria-label` → *"Orders pagination"*).
| `selectable` | `boolean \| (row) => boolean` | `false` | | Renders the selection column. A function of the row decides per row — the shape a column's `editable` takes: a row it rejects draws a disabled checkbox and is left out of select-all, Shift-range and Space (`0.53.0~`). `setSelection()` is not filtered |
| `rowKey` | `string \| (row) => unknown` | `'_id'` | | What names a row: the field holding its key, or a function of the row (attribute `row-key`). Selection, expansion, row errors and event ids follow it; a row without a key (`undefined`, `null`, `''`) is tracked by position (`0.53.0~`) |
| `editable` | `boolean` | `true` | | Table-wide edit switch: `false` locks every cell (a property — a boolean attribute cannot express `false`). Columns still opt in with their own `editable` |
| `addable` | `boolean` | `false` | | Renders the add-row control |
| `filterable` | `boolean` | `false` | | Renders the filter row for columns marked `filterable` |
| `expandable` | `boolean` | `false` | | Renders the expander column; pair with `detailRenderer` |
| `detailRenderer` | `(row) => TemplateResult \| HTMLElement \| string` | — | | Renders the expanded detail row. In `URichTableReact` it may also return a `ReactNode`, mounted per row while the row is expanded and unmounted when it collapses or leaves `data` |
| `stylesheets` | `CSSStyleSheet[]` | `[]` | | Constructable sheets adopted into the shadow root — cell `render` and `detailRenderer` markup is drawn there, so page CSS (utility classes, house markers such as `.hs-due`) does not reach it; pass the sheets it needs. Reassigning replaces the set. Same as `flex-table`'s `stylesheets` |
| `deletable` | `boolean` | `false` | | Declares a table that handles row deletion: renders a trash-can delete button (accessible name "Delete row"; a "⋯" before `0.33.0`) and enables the `Delete` key (`0.25.0~`) |
| `rowActions` | `RowAction[]` | — | | Configures the action-cell buttons (`0.20.0~`) — see *RowAction* below |
| `rowActionsMenu` | `boolean` | `false` | | Folds every row action into the «⋯» menu even when no action is `primary` (attribute `row-actions-menu`) |
| `footerData` | `Record<string, string \| number \| TemplateResult> \| null` | `null` | | The totals row, keyed by column key — see *Totals row*. An entry wins over the column's `aggregate` |
| `layout` | `'auto'\|'table'\|'cards'` | `'auto'` | | How rows are drawn — `auto` draws cards where a table does not suit (see *Narrow screens*); `table` · `cards` say the app has decided |
| `cardBreakpoint` | `number` | `600` | | Under `auto`, the screen width — and the width of a table whose columns do not fit — below which rows become cards (attribute `card-breakpoint`) |
| `renderCard` | `(row, index) => TemplateResult \| HTMLElement \| string` | — | | Draws one row's card in place of the default (the shape `u-data-view` takes). In `URichTableReact` it may also return a `ReactNode`, mounted per row while the row is drawn as a card |
| `groupBy` | `string` | — | | Groups the rows by this column's value, a heading row before each group (attribute `group-by`) — see *Grouping rows* |
| `groupOrder` | `'first'\|'value'` | `'first'` | | Order of the groups in client mode: where each value first appears, or by value (attribute `group-order`) |
| `groupRenderer` | `(group: RichTableGroup) => TemplateResult \| HTMLElement \| string \| nothing \| null \| undefined` | — | | Draws a group heading in place of the value and count; an empty result draws none. In `URichTableReact` it may also return a `ReactNode` |

## CSS Parts

| Part | Description |
|------|-------------|
| `base` | The table box (border, rounded corners) around toolbar, table and pagination — style the box here, not on the host |
| `sort-button` | A column header's sort toggle |
| `resize-handle` | The edge of a column header that a user drags (`resizableColumns`) |
| `row-number` | A row's number cell (`showRowNumbers`) |
| `header-hint` | The info icon beside a column header label whose `description` is set |
| `toolbar` | The row above the table — the selection count and bulk actions (when it has other content), `toolbar-end`, the add-row button |
| `selection-bar` | The bar below the rows that carries the count and bulk actions when the toolbar has nothing else |
| `selection-info` | The selection count ("3 selected") |
| `bulk-actions` | The box around the `bulk-actions` slot |
| `row-more` | The «⋯» button that opens the menu of row actions |
| `count-summary` | The count line an `unpaged` table writes in place of the pager |
| `cards` | The list of cards that replaces the table on narrow screens (`layout`) |
| `card` | One row's card |
| `card-title` | The card's title (the `card: 'title'` column, or the first) |
| `card-fields` | The label/value list under the title |
| `footer` | The totals row (the `tfoot`, or the line under the cards) |
| `folded-fields` | The label/value list of folded columns in an expanded row |
| `group-row` | A group heading row (`groupBy`) |
| `group-heading` | A group heading item between cards (`groupBy`) |

### Custom state

`:state(selected)` is set while at least one row is selected — style the toolbar as a bulk-action bar from outside:

```css
u-rich-table:state(selected)::part(toolbar),
u-rich-table:state(selected)::part(selection-bar) {
  background: var(--u-primary-bg-color);
}
```

Engines without `:state()` ignore the rule; the table looks as it does by default.

## Methods

| Method | Description |
|---|---|
| `getSelectedRows(): Record<string, unknown>[]` | Selected rows **on the current page** |
| `setSelection(ids: Iterable<string>): void` | Replace the accumulated selection; no-op if unchanged |
| `clearSelection(): void` | Clear it entirely, across pages |
| `setRowError(rowId, message): void` | Mark a row as failed (e.g. the server rejected a save) |
| `clearRowError(rowId): void` | Remove that mark |

## Getters

| Getter | Description |
|---|---|
| `selectedRowIds: ReadonlySet<string>` | Snapshot of every selected identifier, across pages |
| `filters: RichTableFilters` | The active filters, column key → model — also settable (fills the filter row, no event) |
| `filteredRowCount: number` | Rows that pass the filter row — the table's own count across pages in `data-mode="client"`, `totalCount` otherwise |

## Events

All events bubble and cross shadow boundaries. `RichTableEventMap` types every
`detail`:

```ts
import type { RichTableEventMap } from '@iyulab/data-components';
type SelectionChange = RichTableEventMap['selection-change'];
```

| Event | `detail` | Fired when |
|---|---|---|
| `selection-change` | `{ selectedRows, selectedIds }` | Selection changed by any route |
| `select-all` | `{ checked, pageRowIds }` | The header checkbox was toggled |
| `sort-change` | `{ criteria }` | A sortable header was clicked: `[{ key, direction }]`, or `[]` when cleared |
| `filter-change` | `{ keys, filters, filteredCount? }` | A column filter changed. `filters` is every active filter as a model (`{ type: 'text', mode: 'contains', value }` · `{ type: 'equals', value }`), `keys` their columns — `flex-table`'s detail. `filteredCount` is present in `data-mode="client"` |
| `page-change` | `{ page, pageSize }` | The pager or page-size selector moved (`page` zero-based) |
| `column-resize` | `{ key, width, columnWidths }` | A user changed a column's width — a drag once, when it ends; a key press each time. `width` is pixels, or `null` when the column went back to its first width; `columnWidths` is the whole set to save |
| `row-update` | `{ row, field, value, oldValue }` | An inline edit was committed |
| `row-create` | `{ row }` | The add-row control produced a row |
| `row-delete` | `{ row }` | The trash-can delete button was clicked, or `Delete` was pressed on selected rows (only when `deletable`) |
| `row-expand` | `{ row, expanded }` | A detail row was opened or closed |
| `row-activate` | `{ row, id, via }` | A row was clicked, or `Enter` was pressed on a focused non-editable cell (`via` is `'click'` or `'keyboard'`). A click on a control the cell renders (a link, a button) is that control's, not an activation. Independent of `selectable` — selection is "what to act on", activation is "what to view" |
| `clipboard-paste` | `{ rows }` | `Ctrl`/`Cmd` + `V` outside an editor: the pasted TSV, parsed into rows for the app to insert. Named apart from the native `paste`, which also bubbles out of the cell editors |
| `clipboard-error` | `{ action: 'copy' \| 'paste', error }` | Neither the browser's clipboard event nor the Clipboard API took (or gave) the text |

## ColumnDef

| Field | Type | Description |
|---|---|---|
| `key` | `string` | Property read from the row object |
| `label` | `string` | Header text |
| `width` | `number\|string` | A number is pixels (as in `@iyulab/flex-table`); a string is a CSS length (`'120px'`, `'8rem'`). See [Column widths](#column-widths) for when it is honoured exactly |
| `minWidth` | `number\|string` | Floor for the column, same units as `width`. Without `width` the column is flexible — it takes the leftover space and never narrows below the floor. See [A column that takes the rest](#a-column-that-takes-the-rest--minwidth) |
| `maxWidth` | `number\|string` | How far a user can widen the column. It limits resizing only |
| `resizable` | `boolean` | Whether a user can resize this column. Defaults to the table's `resizableColumns` |
| `type` | `'text'\|'number'\|'date'\|'select'\|'badge'` | Cell renderer and editor |
| `options` | `{ value, label }[]` | Choices for `type: 'select'` |
| `badgeColors` | `Record<string, string>` | Value → color for `type: 'badge'` |
| `align` | `'start'\|'center'\|'end'` | Cell alignment — logical, so right-to-left locales mirror. Default: `'end'` for `type: 'number'`, otherwise `'start'` |
| `headerAlign` | `'start'\|'center'\|'end'` | Header alignment. Default: the cell alignment, so a header sits over its values |
| `description` | `string` | What the column's values mean — the basis a label cannot carry. An info icon beside the header label opens it as a tooltip on hover, on a tap of the icon, and when the keyboard reaches the header cell; it is also the header's `aria-description`. Plain text |
| `sortable` | `boolean` | Header emits `sort-change` |
| `editable` | `boolean \| ((row, col) => boolean)` | Opt-in, while the table is `editable`. A function decides per row — for cells that lock with the row's state (`(row) => row.status !== 'shipped'`). A non-editable cell opens no editor, is skipped by `Tab` while editing, and is `aria-readonly` |
| `required` | `boolean` | Empty value fails validation |
| `filterable` | `boolean` | Column appears in the filter row |
| `filterType` | `'text'\|'select'` | Filter control — `text` makes a `contains` model, `select` an `equals` model |
| `card` | `'title'\|'hidden'\|'always'` | The column's place in a card: `title` heads it (the first column does otherwise), `hidden` leaves it out, `always` keeps the line when the value is empty |
| `cardLabel` | `string` | The label of the column's line in a card, when the header text is too long for a narrow card. Defaults to `label` (`0.62.0~`) |
| `hideBelow` | `number` | Folds the column away while the table is narrower than this many pixels; its value stays in the expanded row — see *Middle widths* |
| `aggregate` | `'sum'\|'avg'\|'count'\|'min'\|'max'\|(values, rows) => unknown` | The column's entry in the totals row, over the filtered rows — needs `data-mode="client"` |
| `validator` | `(value, row) => string \| null` | Returns an error message, or `null` when valid |
| `render` | `(value, row) => string \| HTMLElement \| TemplateResult` | Custom cell rendering — a string, an element or a Lit template, the same three `detailRenderer` takes (template `0.53.0~`). In `URichTableReact` it may also return a `ReactNode` |
| `clipboardParse` | `(text) => unknown` | Parses a pasted cell |
| `clipboardFormat` | `(value) => string` | Formats a copied cell |

## RowAction

Configures the action cell (right edge of each row). The action cell exists only when the table
declares an action (`0.25.0~`): `deletable`, `rowActions`, or both. With neither, there is no
action column at all — header and rows.

⚠ Up to `0.24.x`, a table without `rowActions` always rendered a "⋯" delete button, so read-only
tables put a non-working "Delete row" button in the tab order on every row. If you handle
`row-delete`, add `deletable`.

Set `rowActions` for your own buttons:

| Field | Type | Description |
|---|---|---|
| `event` | `string` | Custom event name dispatched on click (`{ detail: { row } }`, bubbles + composed) |
| `label` | `string` | Button label, also used as the accessible name |
| `icon` | `string` | Symbol shown on the button — defaults to `label`'s first character |
| `show` | `(row) => boolean` | `false` leaves the action out of that row |
| `primary` | `boolean` | Draw it as a text button; the other actions and delete fold into a «⋯» menu |
| `danger` | `boolean` | Hard to take back: the danger colour, and last in the «⋯» menu after a divider, with the built-in delete |
| `disabled` | `(row) => boolean` | Blocks the action in that row; it stays reachable and emits nothing |
| `disabledReason` | `(row) => string \| undefined` | Why — a tooltip and accessible description on the blocked action |

```ts
table.rowActions = [
  { event: 'row-edit', label: 'Edit', icon: '✎' },
  { event: 'row-archive', label: 'Archive', icon: '🗄' },
];
table.addEventListener('row-edit', (e) => editRow(e.detail.row));
```

Each action fires only its own `event` — none of them fall back to `row-delete`. Add
`deletable` if you also want the built-in delete button; it goes after your actions.

Once any action is `primary`, primary actions show as text buttons and the rest — delete last — move into a «⋯» menu;
a row with nothing to fold gets no «⋯». Use several `primary` actions split by `show` when the next step depends on the
row's state. In the grid `ArrowUp`/`ArrowDown` still move between rows from the «⋯» button; `Enter`, `Space` or a click
open it.

```ts
table.rowActions = [
  { event: 'row-quote', label: 'Quote', primary: true, show: (row) => row.stage === 'new' },
  { event: 'row-win', label: 'Win', primary: true, show: (row) => row.stage === 'quoted' },
  { event: 'row-edit', label: 'Edit' },
];
```

To point at a record from a test, a script or a guided tour: rows (`tr`) and cards (`li`) carry `data-row-key` (the
`rowKey` value — absent on a row without a key), action buttons and menu items carry `data-action` (the action's `event`;
`row-delete` for the built-in delete), and the «⋯» button is `part="row-more"`. Header, body and totals cells carry
`data-col-key` (the column's `key` — `data-col` is a position that changes when columns fold). To find a row by a business
value that is not its key (a status, a code, a title), give `rowAttributes` — `(row) => ({ 'data-status': row.status })`;
only `data-*` names the table does not set itself are taken (`0.62.0~`).

The actions column header has an accessible name (the locale's «Actions») and no visible text; `actions-label` gives it
visible text.

While a table scrolls sideways its actions column stays pinned to the end edge.

## Slots

| Name | Description |
|------|-------------|
| `bulk-actions` | Shown with the selection count while rows are selected — in the toolbar when it has other content (`toolbar-end`, `addable`), otherwise in a bar below the rows, so the first selection never pushes the rows down |
| `toolbar-end` | Trailing toolbar area, always shown |

## CSS Custom Properties

| Property | Description |
|----------|-------------|
| `--dc-font-size` | Body cell / edit input font size, shared with the edit control so the size doesn't jump on entering edit mode (default `--u-density`, `13px`) |
| `--dc-muted-color` | Secondary text — pager caption, disabled affordances (default `--u-txt-color-weak`) |
| `--dc-table-outline` | The `base` box's border — `none` when a surface that draws its own border holds the table (default `1px solid` `--u-border-color`) |
| `--dc-table-radius` | The `base` box's corner radius (default `8px`) |
| `--dc-actions-width` | Width of the actions column when a row action is `primary` (default `160px`) |
| `--dc-icon-color` | Sort indicator, expander, row-menu icon color (default `--u-txt-color-weak`) |
| `--dc-empty-color` | Empty-state message color (default `--u-txt-color-weak`) |

## Keyboard

The table is a data grid with one Tab stop (WAI-ARIA APG Grid): the focused cell — the first data cell
before any, or the first header cell when the body is empty. Clicking a cell or moving with the arrows
puts keyboard focus on that cell, and the keys below apply to keys pressed on a cell. **`Tab` on a cell
leaves the table**; only while editing does `Tab` walk the cells. (The spreadsheet model, where `Tab`
always moves to the next cell, is `u-simple-sheet`'s.)

The header row and the filter row are rows of the grid: ↑ from the first data row reaches the filter
row, then the header row. Their widgets — select all, sort, filter boxes — are not Tab stops. On a
header cell `Enter`/`Space` sorts (or toggles select-all); on a filter cell typing goes into the filter
box, `Enter`/`F2` enters it, and `Escape` returns to the cell.

The row checkbox, the expand button and the row-actions buttons sit in cells of their own and are
reached with the arrows, not Tab: ← from the first data cell lands on the selection cell (Space
toggles the row), Enter on the expand cell opens or closes the detail row, and Enter on the
row-actions cell moves into its buttons (← / → between them, Enter presses one, Escape returns to the
cell). In a filter box keys are the box's own (arrows move the caret, Space types, Delete deletes
text, `Ctrl`/`Cmd` + `A` selects the text). Ending an edit with Enter or Escape returns focus to the
cell.

| Keys | Action |
|---|---|
| Arrow keys | Move the focused cell |
| `Alt` + `←`/`→` | Change the column's width by 20px, with `Shift` 100px (a resizable column); `Delete` on its header cell goes back to the first width |
| `Enter` | Editable cell: start editing / commit and move down. Non-editable cell: emit `row-activate` |
| `Escape` | Cancel editing (in a date editor with its calendar open: close the calendar) |
| `Tab` / `Shift` + `Tab` | On a cell: leave the table. While editing: commit and edit the next / previous editable cell (a cell its row locks is skipped), wrapping across rows — on the last editable cell (`Shift` + `Tab`: the first) commit and leave the table |
| `Space` | Toggle selection of the focused row (when `selectable`) |
| `Delete` | Emit `row-delete` for every selected row (when `deletable`) |
| `Ctrl`/`Cmd` + `A` | Select every row **on this page** — same scope as the header checkbox |
| `Ctrl`/`Cmd` + `C` | Copy the selection as TSV |
| `Ctrl`/`Cmd` + `V` | Paste TSV (emits `clipboard-paste`) |

An edit that fails validation (`required`, `validator`, or text that is not a date) stays on its
cell with the message; Enter and Tab move on only after a commit.

A `type: 'date'` column edits with `u-date-picker` from `@iyulab/components`: a text box that shows
and reads `YYYY-MM-DD` in every browser language (it also reads short forms such as `20261231` and
`10-02`), with a calendar beside it — a day picked there is the new value. The committed value is
the ISO day string, as before. Leaving an empty cell empty is not an edit (no `row-update`).

## Localization

`emptyMessage`, `noMatchingMessage`, `loadingMessage`, `filterPlaceholder`, `filterAllLabel` and
`addRowLabel` default to `''` and fall back to the package's locale strings —
set them only to override the translation for a specific table.
