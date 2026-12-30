---
name: iyulab-data-components
description: Data-oriented web components built on Lit — a server-paged rich table with inline editing and cross-page selection, a spreadsheet-like grid, a multi-layout data viewer, and a remote-search record picker. Use when working with @iyulab/data-components package.
license: MIT
metadata:
  author: iyulab
---

# @iyulab/data-components

Four custom elements for displaying and editing tabular data. Built on
[Lit](https://lit.dev/); usable from any framework or plain HTML.

## Install

```bash
npm install @iyulab/data-components
```

## Which component do I use?

| Tag | Use it when | Reference |
|---|---|---|
| `u-rich-table` | The rows come from a **server** — paging, sorting and filtering are the app's job, and you need selection, inline editing or expandable detail rows. Small-to-medium result sets only — it doesn't virtualize, so it isn't for rendering tens of thousands of rows at once (use `@iyulab/flex-table` for that scale). On a phone it draws rows as cards (`layout`) | [rich-table.md](references/components/rich-table.md) |
| `u-simple-sheet` | The data is a **free-form grid** of cells the user types into, spreadsheet-style (fill handle, ranges, clipboard) | [simple-sheet.md](references/components/simple-sheet.md) |
| `u-data-view` | You are **displaying** records and want to switch between grid / list / table layouts without rebuilding markup | [data-view.md](references/components/data-view.md) |
| `u-record-picker` | The user needs to **pick one record** from a remote-searched list — an inline typeahead dropdown or a modal lookup dialog, sharing one `search` callback | [record-picker.md](references/components/record-picker.md) |
| `u-source-facts` | Someone has to **check values read from a document against the document** — the source text beside the facts, the ones that need a person marked on both sides | [source-facts.md](references/components/source-facts.md) |
| `u-histogram` | A list has a **shape worth seeing** — how many rows fall on each day, week or price band — and the reader narrows the list by **dragging across a stretch of it** (or with the arrow keys). The app makes the bins; the element draws them, stacked by series, and owns the picking. Read-only without `selectable` | [histogram.md](references/components/histogram.md) |
| `u-matrix` | The **cells** are what is edited, not the rows — a permission table, features by plan, cover by shift. Every cell holds one of a few values, set from a list or with one key; inherited, edited-and-unsaved and blocking cells look different. The app holds the values | [matrix.md](references/components/matrix.md) |
| `u-floor-plan` | **Where** a thing is matters as much as how much is there — racks in a storage room, bays, lockers. Units stand in rows with aisles between them and show how full every cell is; picking a destination, dragging to it and the way from the door are built in. Redraws itself for a phone | [floor-plan.md](references/components/floor-plan.md) |
| `u-period-chart` | A report turns on **how something went over time** — this season against the last, what was on time week by week with the counts underneath — and the reader narrows the page to a **stretch of that time** by dragging or with the arrow keys. Words stand on the picture instead of a legend. For the shape of a list use `u-histogram`; for a dashboard of many small charts, a chart library | [period-chart.md](references/components/period-chart.md) |
| `u-schedule-board` | Work has to be **placed in time on something that does one thing at a time** — jobs on machines, visits per person, bookings per room — and the user moves it about. Bars over days with closed time passed over; dragging, keyboard, one row at a time on a phone. Not for reading a timeline only | [schedule-board.md](references/components/schedule-board.md) |
| `u-card-board` | Work goes through **steps**, and someone hands it from one to the next — orders through a workshop, tickets, applicants. Cards in columns, moved by dragging, keyboard or a button on the card; a column's limit is drawn as places, and a column can ask before it takes a card. One column at a time on a phone. The app holds the cards | [card-board.md](references/components/card-board.md) |

`u-rich-table` and `u-simple-sheet` overlap only superficially. The table is
**record-oriented** (a row is an object with named columns, and the app owns the
query); the sheet is **cell-oriented** (a row is an array of strings, and the
component owns the grid).

## Importing

Import the barrel to register every element, and the token sheet once in the app (or call `Theme.init()` from
`@iyulab/components/utilities/theme`) — colours, borders and type come from it:

```ts
import '@iyulab/components/styles/tokens.css';
import '@iyulab/data-components';
```

…or import one element to keep the bundle small:

```ts
import '@iyulab/data-components/dist/components/u-rich-table/URichTable.js';
```

Registration is a **module side effect** (`@customElement`), so the import must
not be elided — do not mark this package as side-effect-free in a bundler
config, or the elements silently never register.

## Types

Every type the public API asks for is exported from the package root:

```ts
import type {
  ColumnDef, CellPosition, SortCriteria, RichTableFilterModel, RichTableFilters, RichTableEventMap,
} from '@iyulab/data-components';
```

Do **not** deep-import from `dist/components/...` for types. The subpath exists,
but it turns the internal layout into a contract you depend on.

## Theming

Colors come from the `@iyulab/components` design tokens (`--u-*`) and follow the
active theme automatically. Per-component knobs are listed in each reference
document under *CSS Custom Properties*.

## Machine-readable reference

The element surface is also published as a Custom Elements Manifest: the file named by the `customElements` field of this package's `package.json` (`dist/custom-elements.json`). It lists every element's attributes, properties, events (with the type of their `detail`), slots, CSS parts and CSS custom properties, generated from the source at build time. Read it instead of parsing the source when you need the exact surface of an element.
