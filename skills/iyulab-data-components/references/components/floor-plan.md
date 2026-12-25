# u-floor-plan

```ts
import '@iyulab/data-components/dist/components/u-floor-plan/UFloorPlan.js';
```

**Tag:** `u-floor-plan`

The plan of a floor: units in rows with aisles between them, each a little grid of cells that shows how full it is. A
storage room, a car park, seed trays, lockers — anywhere it matters **where** a thing is as well as how much is in it.
Every unit keeps its place whatever the width. For values without a place, use `u-matrix` or a table.

```html
<u-floor-plan label="Level 2, floor plan" per-row="4" unit-rows="5" unit-columns="4" capacity="40" door="Door"></u-floor-plan>
```

```ts
import type { FloorCellRef } from '@iyulab/data-components';

const el = document.querySelector('u-floor-plan')!;
const counts = new Map<string, number>([['r2/4/2', 46]]);
const read = (at: FloorCellRef) => ({ value: counts.get(`${at.unit}/${at.row}/${at.column}`) ?? 0 });

el.units = Array.from({ length: 12 }, (_, i) => ({ id: `r${i + 1}`, label: `R-${i + 1}` }));
el.aisles = ['Aisle A', 'Aisle B']; // one between every two rows
el.cell = (at) => read(at);

el.addEventListener('cell-select', (e) => console.log(e.detail.unit, e.detail.row, e.detail.column));
```

**The app holds the values.** `cell` says what a cell holds. Give it a new function when the values changed — in a Lit
template an inline arrow function does. Rows of cells count from the floor up and columns from the start edge, both from 1.

**What a cell can show.** The fill grows with `value` against `capacity`; more than `capacity` is drawn in the warning
colour with its number. `value: null` is «not known»: hatched, and it cannot be picked. `mark: 'out'` and `mark: 'in'`
outline a cell something is planned to leave or to come to. A unit takes a `note` at the end of its heading («50%»),
`tone: 'warning'` to pick it out, and `vacant` for a place where nothing stands yet.

**Three densities.** With `density="auto"` the plan is drawn as closely as there is room for:

| `density` | What is drawn | What is pressed |
|-----------|---------------|-----------------|
| `detail` | Every cell with its number | Cells |
| `overview` | The shade of every cell | Whole units — `unit-select` |
| `mini` | The whole floor as a small map, one of its rows large below it | A row of the map, then a unit of the large row |

`density-change` tells which one it is, and `drawnDensity` holds it. Where units are pressed, show the cells of the unit
picked next to the plan — the same element with `bare` draws one unit from the front:

```html
<u-floor-plan bare per-row="1" label="R-7 from the front" unit-rows="5" unit-columns="4" capacity="40" style="--floor-plan-cell-size: 36px"></u-floor-plan>
```

**Asking where something goes.** While `picking` is set, cells that cannot take it fade, `suggested` is outlined, and a
press fires `cell-pick` instead of `cell-select` — with `available: false` for a faded cell, so the app can say why.
In `overview` the units with a cell that can take it are outlined.

```ts
const plan = document.querySelector('u-floor-plan')!;
plan.picking = { source: { unit: 'r2', row: 4, column: 2 }, suggested: { unit: 'r2', row: 4, column: 1 }, available: (at) => at.unit !== 'r5' };
plan.addEventListener('cell-pick', (e) => {
  if (!e.detail.available) return;
  plan.picking = null; // moved: give `cell` again with the new values
});
```

**Dragging.** `drag-label` («6 records») lets the selected cell be dragged with a mouse or a pen; a finger scrolls. Set `picking` in
`cell-drag-start`, and read `to` in `cell-drag-end` — `null` when it was let go elsewhere or `Escape` was pressed. Always
offer the other way too: a button that sets `picking`.

**The way there.** `route` takes the id of a unit and draws the way from the door along its aisle. The door opens on the
first aisle; without `door` there is none.

**Keyboard.** The plan is one Tab stop.

| Key | What happens |
|-----|--------------|
| Arrow keys | To the next cell, across units and aisles; from unit to unit where units are pressed. Selects as it goes — during `picking` it only moves |
| `Home` `End` | The ends of the row |
| `Enter` · `Space` | Presses the cell or the unit |

**Accessible names.** A cell is named `R-7 4-2: 46 / 40` by default. Give `cellLabel` for words in the reader's language —
«Rack R-7, shelf 4, sector 2: 46 of 40, over capacity». Colour alone never says a cell is over: say it there.

**Empty and loading.** `loading` draws placeholders in place of the units. For a floor where nothing stands yet, give
`vacant` units and put what to do in the `below` slot; pressing one fires `unit-select` without selecting it.

---

## Properties

| Property | Type | Default | Reflect | Description |
|----------|------|---------|---------|-------------|
| `label` | `string` | — | — | Accessible name of the plan |
| `units` | `FloorUnit[]` | `[]` | — | `{ id, label, note?, tone?, vacant? }` in reading order (property only) |
| `perRow` | `number` | `4` | — | Units in a row, the same at every width (attribute `per-row`) |
| `unitRows` | `number` | `5` | — | Rows of cells in a unit (attribute `unit-rows`) |
| `unitColumns` | `number` | `4` | — | Cells side by side in a unit (attribute `unit-columns`) |
| `capacity` | `number` | `100` | — | What a cell is meant to hold |
| `cell` | `(at) => FloorCell` | — | — | `{ value, mark? }` of a cell (property only) |
| `cellLabel` | `(at, cell) => string` | — | — | The accessible name of a cell (property only) |
| `aisles` | `string[]` | `[]` | — | Names of the aisles, one between every two rows (property only) |
| `door` | `string` | `''` | — | The word on the door. Empty: no door |
| `route` | `string` | — | — | The unit to draw the way to |
| `selected` | `FloorCellRef \| null` | `null` | — | The selected cell (property only) |
| `selectedUnit` | `string` | — | — | The selected unit where units are pressed (attribute `selected-unit`) |
| `picking` | `FloorPicking \| null` | `null` | — | `{ available, source?, suggested? }` — which cells can take what is being placed (property only) |
| `dragLabel` | `string` | `''` | — | What the pointer carries. Empty: no dragging (attribute `drag-label`) |
| `density` | `'auto' \| 'detail' \| 'overview' \| 'mini'` | `'auto'` | — | How closely the floor is drawn |
| `rowLabel` | `(row, units) => { label, hint? }` | — | — | Words over the enlarged row of `mini` (property only) |
| `bare` | `boolean` | `false` | ✓ | The units alone, without a room around them or headings |
| `loading` | `boolean` | `false` | ✓ | Placeholders in place of the units |
| `drawnDensity` | `FloorDensity` | — | — | How closely it is drawn now (read-only) |

## Methods

| Method | Description |
|--------|-------------|
| `focusCell(at)` | Moves focus to a cell — to its unit where units are pressed — and scrolls to it |

## Events

| Event | Detail | Description |
|-------|--------|-------------|
| `cell-select` | `{ unit, row, column, via }` | A cell was pressed or reached with an arrow key; `selected` already holds it. `via` is `'press'` or `'arrow'` |
| `cell-pick` | `{ unit, row, column, available }` | A cell was pressed during `picking` |
| `unit-select` | `{ unit, via }` | A unit was pressed or reached; `selectedUnit` already holds it, except for a vacant place |
| `cell-drag-start` | `{ unit, row, column }` | The selected cell is being dragged |
| `cell-drag-end` | `{ from, to }` | It was let go; `to` is a cell that can take it, or `null` |
| `density-change` | `{ density }` | The plan is drawn more or less closely than before |

## Slots

| Slot | Description |
|------|-------------|
| `below` | Under the room, before the enlarged row of `mini` |

## CSS Parts

| Part | Description |
|------|-------------|
| `room` | The outline of the room |
| `unit` | A unit |
| `unit-heading` | Its name and note |
| `cell` | A cell |
| `aisle` | An aisle |
| `door` | The door |
| `row-heading` | The words over the enlarged row of `mini` |

## CSS Custom Properties

| Property | Default | Description |
|----------|---------|-------------|
| `--floor-plan-bg-color` | `--u-panel-bg-color` | The floor |
| `--floor-plan-fill-color` | `--u-primary-color` | The colour that gets denser as a cell fills |
| `--floor-plan-over-color` | `--u-warning-color` | A cell that holds more than `capacity` |
| `--floor-plan-cell-size` | `24px` | Height of a cell in `detail` |
