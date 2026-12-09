# u-histogram

```ts
import '@iyulab/data-components/dist/components/u-histogram/UHistogram.js';
```

**Tag:** `u-histogram`

A distribution over ordered bins — and, with `selectable`, a range of bins picked from it. For the «shape of the
result» beside a list: how many rows fall on each day, week or price band, and a drag (or the arrow keys) that narrows
the list to a stretch of them.

```html
<u-histogram label="Created" selectable legend></u-histogram>
```

```ts
const el = document.querySelector('u-histogram')!;
el.series = [
  { id: 'stored', label: 'Stored' },
  { id: 'out', label: 'Checked out', tone: 'accent' },
  { id: 'overdue', label: 'Overdue', tone: 'warning' },
];
el.bins = [
  { id: '2026-10-05', label: 'Oct 5', counts: { stored: 12, out: 3 }, total: 21, tick: '10/5' },
  { id: '2026-10-06', label: 'Oct 6', counts: { stored: 9, out: 1, overdue: 2 }, total: 14 },
  { id: '2026-10-07', label: 'Oct 7', counts: { stored: 4 }, total: 4 },
];
el.addEventListener('range-change', (e) => {
  // e.detail.value is ['2026-10-05', '2026-10-06'] — the ids of the first and last bin — or null when cleared.
  narrowTheList(e.detail.value);
});
```

**The app makes the bins.** The element knows no calendar and no number line. Which day, week or band a bin is, its
counts and its axis text arrive from the app, and the bins are drawn in the order given. Use ids the app can read back
(an ISO day, the lower edge of a band): the picked range is the ids of its first and last bin.

**Counts and `total`.** `counts` holds a number per series id; the parts stack from the floor in the order of `series`.
With no `series`, `counts` is one number. `total` is the bin's count before the page's other criteria and is drawn as a
faint bar behind — so the reader sees what the criteria took away. The convention that works for a page of several
criteria: count each bin with every criterion applied except the one this histogram sets, and give the unfiltered count
as `total`.

**Picking.** With `selectable` the plot is one Tab stop.

| Input | What happens |
|-------|--------------|
| Drag — mouse, pen or finger | A range follows the pointer (`range-input`) and is picked on release (`range-change`). A finger moving up or down scrolls the page as usual, and that picks nothing |
| Click or tap | Picks that one bin |
| `Shift` + click | Stretches the range from where the last one started — a range without dragging |
| `←` `→` · `Home` `End` | Move the cursor (mirrored right to left) |
| `Shift` + `←` `→` `Home` `End` | Stretch a range from the cursor |
| `Enter` · `Space` | Pick the stretched range, or the bin under the cursor |
| `Escape` | Drops a range being dragged or stretched, then the picked one. With neither, the key is left to whatever holds the plot |

`value` is set by the element when a range is picked or cleared, and `range-change` fires after. Set `value` yourself
to show a range that came from elsewhere (the address, a date field) — no event fires for that. `clear()` drops the
picked range. A `value` whose bins are not among `bins` draws nothing picked and is kept.

**Drawing again while a range is dragged.** Giving `bins` as a new array — as an app does when it draws again on
`range-input` to show a live count — does not disturb the drag: the cursor and the range follow their bins by `id`. The
range is let go (`range-input` with `value: null`) only when one of its bins is gone.

**Where a pointer is too coarse.** On a narrow screen a bin can be a few pixels wide, and a drag is the only pointer
way to an exact stretch. Where exact ends matter, give the same criterion a field as well (a date range, two number
inputs) and set `value` from it.

**Words.** A bin says `"<label>: <count>"` and a range `"<from label> – <to label>: <count>"` — in the line over the
plot, as each bin's accessible name (with its parts when there is more than one series) and, while a range is stretched
from the keyboard, to a screen reader. Give `describe` to write them yourself (a unit, another language):

```ts
el.describe = (from, to, count) =>
  `${from === to ? from.label : `${from.label} – ${to.label}`}: ${count.toLocaleString()} record${count === 1 ? '' : 's'}`;
```

**Axis.** A bin's `tick` is written under it. Ticks that would run into the one before are dropped (the earlier one
stays), so give one per bin where it makes sense and let the width decide; `tickStrong` sets one stronger (a year among
months).

**Colour.** A series takes a role colour by `tone` and the bars read the theme's tokens, so dark mode and a house theme
need nothing. Series are not told apart by colour alone: each bin's name lists its parts. In forced colours the bars
are drawn in the text colour and the picked range keeps its edges.

**Empty and loading.** With no bins the `empty` slot stands in for the plot. A loading state is the app's (a skeleton
in place of the element).

---

## Properties

| Property | Type | Default | Reflect | Description |
|----------|------|---------|---------|-------------|
| `bins` | `HistogramBin[]` | `[]` | — | `{ id, label, counts, total?, tick?, tickStrong? }` in drawing order (property only) |
| `series` | `HistogramSeries[]` | `[]` | — | `{ id, label, tone? }` from the floor up (property only). `tone` is `'neutral'` (default), `'muted'`, `'accent'`, `'success'`, `'warning'` or `'danger'` |
| `label` | `string` | — | — | Accessible name of the plot |
| `value` | `HistogramRange \| null` | `null` | — | `[fromId, toId]` (property only) |
| `selectable` | `boolean` | `false` | ✓ | A range of bins can be picked |
| `legend` | `boolean` | `false` | ✓ | Shows the series with their colours under the axis (two or more series) |
| `describe` | `(from, to, count) => string` | — | — | The words for a bin or a range (property only) |

## Methods

| Method | Description |
|--------|-------------|
| `clear()` | Drops the picked range and fires `range-change` with `value: null` (nothing when none is picked) |

## Events

| Event | Detail | Description |
|-------|--------|-------------|
| `range-input` | `HistogramRangeDetail` | A range is being dragged or stretched and is not picked yet. `value` is `null` when it was abandoned (Escape, focus left, the browser took the gesture) |
| `range-change` | `HistogramRangeDetail` | The picked range changed — `{ value, from, to, count }`, with `value: null` when cleared |

## Slots

| Slot | Description |
|------|-------------|
| `empty` | Shown in place of the plot while `bins` is empty |

## CSS Parts

| Part | Description |
|------|-------------|
| `base` | Outer box |
| `legend` | The series and their colours |
| `plot` | The bars |
| `bin` | One bin's column |
| `band` | The picked (or dragged) range |
| `tip` | The line over the plot |
| `axis` | The axis text |

## CSS Custom Properties

| Property | Default | Description |
|----------|---------|-------------|
| `--histogram-height` | `100px` | Height of the bars' area |
