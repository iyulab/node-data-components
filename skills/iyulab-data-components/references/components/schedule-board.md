# u-schedule-board

```ts
import '@iyulab/data-components/dist/components/u-schedule-board/UScheduleBoard.js';
```

**Tag:** `u-schedule-board`

Who does what and when: rows are machines, benches or people, columns are days, bars are pieces of work. A bar is dragged
to another time or another row and stretched at its end; the keyboard does the same. Nights and Sundays are passed over,
so eight hours that begin on Friday afternoon reach into Monday.

```html
<u-schedule-board label="Machines" corner="Machine" day-length="16" stride="8" now-label="Now"></u-schedule-board>
```

```ts
import type { ScheduleItem } from '@iyulab/data-components';

const board = document.querySelector('u-schedule-board')!;
let items: ScheduleItem[] = [
  { id: 'j1', row: 'p1', start: 2, length: 6, label: 'Order 1041', sub: 'Acme', short: '1041', chain: '1041' },
  { id: 'j2', row: 'b1', start: 16, length: 4, label: 'Order 1041', sub: 'Acme', short: '1041', chain: '1041' },
];

board.days = ['Mon 12', 'Tue 13', 'Wed 14'].map((label, i) => ({ label, current: i === 0, parts: ['Day', 'Night'] }));
board.rows = [{ id: 'p1', label: 'Press 1', note: '75% today' }, { id: 'b1', label: 'Binder 1' }];
board.open = (row, unit) => row === 'p1' || unit % 16 < 8; // the binder has no night shift
board.accepts = (item, row) => row.id[0] === item.row[0];
board.now = 1.5;
board.items = items;

board.addEventListener('item-move', (e) => {
  const { id, row, start, length } = e.detail;
  items = items.map((i) => (i.id === id ? { ...i, row, start, length } : i));
  board.items = items; // the board shows what it is given
});
```

**Time is a number of units** from the start of the first day: hours, quarters, whatever `day-length` counts. Every day
shows the same number. The element knows no dates — `days` and `timeLabel` put the words. `length` is *work*: closed units
between start and end do not count.

**The app holds the schedule.** The board announces what the user did and shows the `items` it is given next. So undo, a
draft that is sent later, and a server that says no are the app's, and nothing has to be taken back from the board.

**What is wrong comes from the app too**, except one thing: two bars on one row at one time are hatched by the board.
A step before the one it needs or a missed deadline is `tone: 'danger'` or `late` on the item, a `links` entry with
`tone: 'danger'`, a `markers` entry on the row. `tip` gives the words that go with a bar on the move — where it would stand and what would be wrong
there — before it is let go.

**The same arithmetic everywhere.** Use the board's own functions to look for a gap, on the page or on a server (nothing
in them touches the DOM):

```ts
import { nextOpen, workingEnd } from '@iyulab/data-components/working-time';

const open = (unit: number) => unit % 16 < 8;
const start = nextOpen(open, 12);           // 16
const end = workingEnd(open, start, 10);    // 34: eight units today, two tomorrow
```

| Function | Returns |
|----------|---------|
| `nextOpen(open, at)` | The first open unit at or after `at` |
| `previousOpen(open, at, least?)` | The last open unit at or before `at`, not before `least` |
| `workingEnd(open, start, length)` | Where that much work ends |
| `countOpen(open, from, to)` | Open units between the two |
| `closedSpans(open, from, to)` | The closed stretches, each `[from, to]` |

**Moving a bar.** The board is one Tab stop.

| Input | What happens |
|-------|--------------|
| Drag a bar | Another time, or another row that `accepts` it. Rows that do not fade. Never before `now`; a start in closed time goes on to the next open unit. Near an edge the board scrolls |
| Drag its end | Longer or shorter. The only change a `running` item allows |
| `Escape` while dragging | Gives up |
| Click · `Enter` | Selects (`item-select`); the other items of its `chain` are picked out and their links drawn |
| `←` `→` `↑` `↓` | From bar to bar |
| `Space` | Grabs the bar. Then `←` `→` move it by one unit, with `Shift` by `stride`; `↑` `↓` to another row; `[` `]` change its length; `Space` drops it and `Escape` gives up. Each step is said aloud |
| `Delete` · `Backspace` | Asks to take it off (`item-remove`) |

A `done` item cannot be changed, nor anything while `readonly` (`Space` then selects); trying fires `item-locked`, so that
the app can say why.

**Work that has no place yet** stands in a list of the app's. Hand its `pointerdown` to the board and it can be dragged in:

```ts
card.addEventListener('pointerdown', (e) => board.carry(e, { id: 'j9', label: 'Order 1050', length: 5 }));
board.addEventListener('item-place', (e) => place(e.detail.id, e.detail.row, e.detail.start));
```

Give each entry a button as well, which puts it in the earliest gap — that is the way in for the keyboard and for a phone;
`grab(id)` then lets the user move it on from there.

**On a narrow screen** (the element narrower than 400px) one row is shown at a time: a small table of how full every row is
on the seven days from today, and the chosen row's work in order, day by day. Nothing is dragged there — open the
selected item in a sheet with buttons for a unit earlier and later. `agenda` on an item says how it reads in that list.

**Height.** Give the element a height: rows then share it (60–92px each, 50px with more than eight rows), and the head and
the row names stay in view while the rest scrolls. In the narrow view it is as high as its content.

---

## Properties

| Property | Type | Default | Reflect | Description |
|----------|------|---------|---------|-------------|
| `label` | `string` | — | — | Accessible name of the board |
| `corner` | `string` | `''` | — | The word over the row headings |
| `rows` | `ScheduleRow[]` | `[]` | — | `{ id, label, note?, tone?, group?, badge? }`, top to bottom (property only) |
| `days` | `ScheduleDay[]` | `[]` | — | `{ label, note?, name?, short?, parts?, current?, quiet? }` in order (property only) |
| `dayLength` | `number` | `24` | — | Units in a day (attribute `day-length`) |
| `unitWidth` | `number` | `8` | — | Pixels per unit: the zoom. The moment in view stays when it changes (attribute `unit-width`) |
| `items` | `ScheduleItem[]` | `[]` | — | The work that has a place (property only) — see below |
| `open` | `(row, unit) => boolean` | — | — | Whether a row works in the unit that begins there. Default: always (property only) |
| `accepts` | `(item, row) => boolean` | — | — | Whether a row can take an item. Default: every row (property only) |
| `links` | `ScheduleLink[]` | `[]` | — | `{ from, to, tone? }` — drawn while their chain is selected, with `'danger'` always (property only) |
| `markers` | `ScheduleMarker[]` | `[]` | — | `{ row, at, label, tone? }` — small marks: deadlines (property only) |
| `line` | `ScheduleLine \| null` | `null` | — | `{ at, label, tone? }` — one line through all rows: the deadline of what is selected (property only) |
| `now` | `number` | — | — | The present moment. Nothing is moved to before it |
| `nowLabel` | `string` | `''` | — | The words on its line (attribute `now-label`) |
| `stride` | `number` | `8` | — | How far `Shift` moves a grabbed bar |
| `selected` | `string \| null` | `null` | — | Id of the selected item |
| `row` | `string` | — | — | The row listed in the narrow view (default: the first) |
| `readonly` | `boolean` | `false` | ✓ | Bars are selected, not moved |
| `loading` | `boolean` | `false` | ✓ | Placeholders in place of the rows |
| `timeLabel` | `(unit, edge) => string` | — | — | A moment in words; `edge` is `'start'` or `'end'` — midnight as an end belongs to the day before (property only) |
| `tip` | `(spot) => { text, tone? } \| undefined` | — | — | The words that go with a bar on the move (property only) |
| `drawnView` | `'board' \| 'agenda'` (read-only) | — | — | What is shown now |

## Items

| Field | Description |
|-------|-------------|
| `id` · `row` · `start` · `length` | Where it stands; `length` in open units |
| `label` · `sub` · `short` | The words on the bar; `short` is what is left of them on a short one |
| `chain` | Items with the same value belong together: the steps of one order |
| `state` | `'done'` cannot be moved, `'running'` can only be made longer or shorter |
| `tone` · `late` · `changed` | Something is wrong with its place · it ends after its deadline · it was changed and not sent |
| `name` | Accessible name (default: label, sub, row and times) |
| `agenda` | `{ time?, note?, detail?, tone?, aside? }` — its row in the narrow view |

## Methods

| Method | Description |
|--------|-------------|
| `scrollToNow(options?)` | Scrolls to the present moment. `{ behavior }` as in `scrollTo` |
| `reveal(id)` | Brings an item into view — its bar, or its row in the narrow view. Resolves to `false` when it is not there |
| `focusItem(id)` | The same, and moves focus to it |
| `grab(id)` | Focuses an item and grabs it, as `Space` does. `false` when it cannot be moved |
| `carry(event, item)` | Starts dragging something that is not on the board, from its `pointerdown` |

## Events

| Event | Detail | Description |
|-------|--------|-------------|
| `item-select` | `{ id }` | A bar was pressed, or `Enter` on it |
| `item-move` | `ScheduleItemMoveDetail` | `{ id, row, start, length, from, kind: 'move' \| 'resize', via: 'pointer' \| 'keyboard' }` |
| `item-place` | `ScheduleItemPlaceDetail` | Something carried in was let go on a row that takes it |
| `item-remove` | `{ id }` | `Delete` on a bar that can be moved |
| `item-locked` | `{ id }` | A change was asked of a bar that cannot be changed that way |
| `row-select` | `{ row }` | Another row was chosen in the narrow view |
| `view-change` | `{ view }` | The board became narrow or wide |

## Slots

| Slot | Description |
|------|-------------|
| `empty` | Over the board while there are no items: what to do now |

## CSS Parts

| Part | Description |
|------|-------------|
| `board` | The scrolling board |
| `row-heading` | The name of a row and its note |
| `bar` | A piece of work |
| `now` | The line of the present moment |
| `table` | The small table of the narrow view |
| `agenda` | The list of the narrow view |

## CSS Custom Properties

| Property | Default | Description |
|----------|---------|-------------|
| `--schedule-board-bar-color` | `--u-txt-color` | Bars, links and marks |
| `--schedule-board-now-color` | `--u-info-color-strong` | The present moment, and the bar on the move |
