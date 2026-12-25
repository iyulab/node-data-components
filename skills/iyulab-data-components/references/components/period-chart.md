# u-period-chart

```ts
import '@iyulab/data-components/dist/components/u-period-chart/UPeriodChart.js';
```

**Tag:** `u-period-chart`

Lines and bars over one stretch of time — and, with `selectable`, a range of it picked by dragging or with the arrow
keys. For the figure a report turns on: this season against the last one, what went out on time week by week, with the
counts behind the rate in a lane underneath.

```html
<u-period-chart label="Sales so far" selectable></u-period-chart>
```

```ts
import type { PeriodSlot } from '@iyulab/data-components';

const chart = document.querySelector('u-period-chart')!;
const weeks: PeriodSlot[] = Array.from({ length: 8 }, (_, i) => ({ id: `w${i}`, label: `Week ${i + 1}`, disabled: i > 4 }));
const last = [0, 10, 22, 36, 52, 70, 86, 98, 105];
const now = [0, 9, 20, 38, 57];

chart.slots = weeks;
chart.marks = [{ at: 4.6, label: 'Today' }];
chart.ticks = [{ at: 0, label: 'Aug' }, { at: 4, label: 'Sep' }];
chart.lanes = [
  {
    id: 'total', height: 180, min: 0,
    ticks: [{ value: 0 }, { value: 50, label: '$50k' }, { value: 100, label: '$100k' }],
    series: [
      { type: 'line', tone: 'neutral', points: last.map((value, at) => ({ at, value })), endLabel: ['Last season', '$105k'] },
      { type: 'line', weight: 'strong', points: [...now.map((value, at) => ({ at, value })), { at: 4.6, value: 68, dot: true, label: '$68k', labelPlace: 'before' }] },
      { type: 'line', dashed: true, points: [{ at: 4.6, value: 68 }, { at: 8, value: 112 }], endLabel: ['At this pace', '$112k'] },
    ],
    gaps: [{ at: 4.6, from: 68, to: 63, label: '+8%' }],
  },
  {
    id: 'difference', height: 44, note: ['Each week', 'against last season'],
    series: [{ type: 'bar', values: [-1, -1, 4, 3, { value: 1, elapsed: 0.6 }].map((v) => typeof v === 'number' && v < 0 ? { value: v, tone: 'danger' as const } : v) }],
  },
];
chart.describe = (from, to) => from === to ? [from.label, 'Sales $…'] : `${from.label} – ${to.label}`;
chart.addEventListener('range-change', (e) => {
  // e.detail.value is ['w1', 'w3'] — the ids of the first and last slot — or null when dropped.
  narrowTheReport(e.detail.value);
});
```

**The time axis is a row of equal slots.** A slot is a day, a week or a month — the element knows no calendar. Every
place on the axis is a number of slots: `0` is the start of the first, `1` its end, `2.5` the middle of the third. So a
running total has its points on the edges (`0, 1, 2 …`), a value *per* slot has them in the middle (`0.5, 1.5 …`), and
today is wherever it is (`4.6`). A slot that has not come yet is `disabled`: it is drawn but cannot be picked.

**Lanes.** Each lane has its own scale and all share the axis. Put what the reader compares in one lane and what
explains it in the next — a rate over the counts it was made from, because 80 % of five and 80 % of fifty are not the
same week. A lane with bars always reaches zero; a lane of lines starts where the values start unless `min` says
otherwise. Bars of a later series are drawn over the earlier ones, so a part goes on top of its whole.

**Words instead of a legend.** `endLabel` stands after a line's last point (two lines that end close together are moved
apart), a point's `label` stands at the point, a `gaps` entry draws the distance between two values with its words, a
level (a target) has its words after the plot, and `note` says what a lane is. The room beside the plot is as wide as
the longest of them; on a narrow screen give fewer or shorter ones. `ticks` that would run into another are left out —
the `strong` ones are kept first.

**Colour.** Two series that are "now" and "what it is held against" are better told apart by strength than by hue:
`strong` (the text colour) with `weight: 'strong'` against `neutral`. Keep `danger` for what is wrong. Everything reads
the theme's tokens, so dark mode and a house theme need nothing.

**Picking.** With `selectable` the plot is one Tab stop.

| Input | What happens |
|-------|--------------|
| Drag — mouse, pen or finger | A range follows the pointer (`range-input`) and is picked on release (`range-change`). A finger moving up or down scrolls the page as usual, and that picks nothing |
| Click or tap | Picks that one slot. On the slot that is already the whole range: drops it |
| `Shift` + click | Stretches the range from where the last one started |
| `←` `→` · `Home` `End` | Move the cursor (mirrored right to left) |
| `Shift` + `←` `→` `Home` `End` | Stretch a range; letting go of `Shift` picks it |
| `Enter` · `Space` | Pick the slot under the cursor, or drop it when it is the whole range |
| `Escape` | Drops a range being stretched, then the picked one. With neither, the key is left to whatever holds the plot |

`value` is set by the element when a range is picked or dropped, and `range-change` fires after. Set `value` yourself to
show a range that came from elsewhere — another chart, a "last four weeks" button, the address — and no event fires. Give
the same `value` to every chart of the page and they all show it.

**A table next to it.** The picture is not read out: a screen reader gets the slots by name, with the words of
`describe`. Give the same numbers as a table near the chart as well — for everyone who wants to check a value.

**Empty and loading.** With no slots nothing is drawn. An empty or loading state is the app's.

---

## Properties

| Property | Type | Default | Reflect | Description |
|----------|------|---------|---------|-------------|
| `slots` | `PeriodSlot[]` | `[]` | — | `{ id, label, disabled? }` in order (property only) |
| `lanes` | `PeriodLane[]` | `[]` | — | From the top down (property only) — see below |
| `ticks` | `PeriodTick[]` | `[]` | — | `{ at, label, strong?, align? }` under the axis (property only). `align` is `'start'` (default), `'center'` or `'end'` |
| `marks` | `PeriodMark[]` | `[]` | — | `{ at, label }` — moments drawn across the first lane (property only) |
| `label` | `string` | — | — | Accessible name of the plot |
| `value` | `PeriodRange \| null` | `null` | — | `[fromId, toId]` (property only) |
| `selectable` | `boolean` | `false` | ✓ | A range of slots can be picked |
| `describe` | `(from, to) => string \| string[]` | — | — | The words for a slot or a range: its accessible name and the lines of the tip, the first one strong (property only) |

## Lanes and points

A lane is `{ id, series, height?, min?, max?, ticks?, tickPlace?, levels?, gaps?, note? }`

| Field | Description |
|-------|-------------|
| `series` | Lines `{ type: 'line', points, tone?, weight?, dashed?, endLabel? }` and bars `{ type: 'bar', values, tone?, width? }` |
| `height` | Pixels (default 200) |
| `min` · `max` | The scale (default: what is drawn) |
| `ticks` | `{ value, label? }` — horizontal lines with their words. `tickPlace` puts the words `'inside'` on the lines (default) or `'before'` the plot |
| `levels` | `{ value, label? }` — dashed lines to hold the values against |
| `gaps` | `{ at, from, to, label?, tone? }` — the distance between two values at one moment |
| `note` | A word or lines after the plot |

A point is `{ at, value, dot?, tone?, label?, labelPlace? }` (`value: null` breaks the line; `labelPlace` is `'above'`,
`'below'` or `'before'`). A bar is a number, `null`, or `{ value, tone?, elapsed? }` — `elapsed: 0.6` draws the bar of a
running week that much narrower. A `tone` is `'strong'`, `'neutral'`, `'muted'`, `'accent'`, `'success'`, `'warning'` or
`'danger'`.

## Methods

| Method | Description |
|--------|-------------|
| `clear()` | Drops the picked range and fires `range-change` with `value: null` (nothing when none is picked) |

## Events

| Event | Detail | Description |
|-------|--------|-------------|
| `range-input` | `PeriodRangeDetail` | A range is being dragged or stretched and is not picked yet. `value` is `null` when it was let go of (Escape, focus left, the browser took the gesture) |
| `range-change` | `PeriodRangeDetail` | The picked range changed — `{ value, from, to }`, all `null` when dropped |

## CSS Parts

| Part | Description |
|------|-------------|
| `base` | Outer box |
| `plot` | The drawing, and the Tab stop with `selectable` |
| `tip` | The words about the slot under the pointer or the cursor |
