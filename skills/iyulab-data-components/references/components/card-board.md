# u-card-board

```ts
import '@iyulab/data-components/dist/components/u-card-board/UCardBoard.js';
```

**Tag:** `u-card-board`

Cards in columns: work that goes through steps, and someone who hands it on — orders through a workshop, tickets through a
team, applicants through interviews. For work that needs a place in **time**, use `u-schedule-board`.

```html
<u-card-board label="Production" style="block-size: 600px"></u-card-board>
```

```ts
import type { BoardCard } from '@iyulab/data-components';

const board = document.querySelector('u-card-board')!;
let cards: BoardCard[] = [
  { id: '1041', column: 'print', label: 'Atlas, 200 copies, due tomorrow, printed', content: 'Atlas', footer: 'Printed', action: { label: 'Hand Atlas on to binding', content: '→' } },
  { id: '1042', column: 'bind', label: 'Cookbook, 80 copies, due Friday, 40 minutes left', content: 'Cookbook', footer: '40 min left' },
];
board.columns = [
  { id: 'wait', label: 'Waiting' },
  { id: 'print', label: 'Print', limit: 4 },
  { id: 'bind', label: 'Bind', limit: 5 },
];
board.cards = cards;

const move = (id: string, column: string) => {
  cards = cards.map((c) => (c.id === id ? { ...c, column } : c));
  board.cards = cards;
};
board.addEventListener('card-move', (e) => move(e.detail.id, e.detail.column));
board.addEventListener('card-action', (e) => move(e.detail.id, 'bind'));
```

**The app holds the work.** The board announces what the user did and shows the `cards` it is given: a card stays where it
is until `cards` says otherwise. Cards stand in a column in the order they are given; the board does not sort them, and a
card is not dropped between two others.

**Give it a height.** Each column scrolls by itself inside it. Without one the board is as tall as its longest column.
Columns share the width down to `--card-board-column-min-width`, then the board scrolls sideways.

**A limit is drawn.** With `limit` a column shows the room it has left as empty places, and the cards over it under a line
that says the limit. The board never refuses a card for want of room: what a full column means is the app's to say — ask.

**A column asks.** Where a move needs an answer, do not move the card: set `question`. It stands in the column the card was
let go on and takes focus. The number keys pick an answer, `Escape` and the last answer give up (`choice` is `null`).
Focus goes back to `card`, wherever that is by then.

```ts
let asked: { id: string; column: string } | null = null;
board.addEventListener('card-move', ({ detail }) => {
  const { limit, label } = board.columns.find((c) => c.id === detail.column)!;
  if (limit === undefined || cards.filter((c) => c.column === detail.column).length < limit) return;
  asked = detail;
  board.question = {
    column: detail.column, card: detail.id, title: `${label} is full`, text: `${limit} at a time.`,
    choices: [{ id: 'over', label: 'Put it in all the same' }],
  };
});
board.addEventListener('question-answer', ({ detail }) => {
  board.question = null;
  if (detail.choice === 'over' && asked) board.cards = cards.map((c) => (c.id === asked!.id ? { ...c, column: asked!.column } : c));
});
```

**What a card shows.** `content` and `footer` are strings or Lit templates, drawn in the shadow root: hand `stylesheets` the
sheets they need. The whole card is a button, so put no controls in them — `action` is the one button a card carries, for
the thing done most (hand it on). A screen reader is told `label` and not the drawing: put everything that counts in it.
`tone: 'danger'` is for a card that is stuck, `highlighted` for the one to look at first, and `faded` for those that do not
match a filter — they keep their place, so that a full column does not look empty. Cards with the same `group`, given next
to each other, stand under a heading.

**What a column shows.** `note` is a line under the name, `lead` a picture over the cards and `tail` a line under them («12
more», what stands here when there is nothing). `count` replaces the count beside the name. `compact` makes low cards, for a
long queue. The board draws every card it is given — give a column of hundreds its first few dozen and say the rest in
`tail`.

**Keyboard.** The board is one Tab stop; the next Tab reaches the card's action.

| Key | What happens |
|-----|--------------|
| Arrow keys, `Home` `End` | Move between cards, columns without cards passed over |
| `Enter` | Selects the card |
| `Space` | Grabs the card. Then `←` `→` pick a column, `Space` or `Enter` drops it, `Escape` gives up |
| Number keys, `Escape` | Answer a question |

A key of the app's own goes on the board; `current` is the card it is about:

```ts
board.addEventListener('keydown', (e) => {
  if (e.key === 'n' && board.current) move(board.current, 'bind');
});
```

**On a phone.** Narrower than 600px the board shows one column at a time and a little of the next, with a bar of columns
over it; `column` is the one in view. Set it to open where the work is. Fingers scroll the board and never drag a card, at
any width: give cards an `action`, and a way to pick a column where a card is opened.

**Loading and out of date.** `loading` puts placeholders in the columns, as many as their limit. `readonly` keeps cards
selectable and stops moves and actions, for a board that may be out of date.

---

## Properties

| Property | Type | Default | Reflect | Description |
|----------|------|---------|---------|-------------|
| `label` | `string` | — | — | Accessible name of the board |
| `columns` | `BoardColumn[]` | `[]` | — | `{ id, label, note?, limit?, count?, lead?, tail?, compact? }` (property only) |
| `cards` | `BoardCard[]` | `[]` | — | `{ id, column, label, content?, footer?, action?, group?, tone?, faded?, highlighted?, fixed? }` (property only) |
| `accepts` | `(card, column) => boolean` | — | — | Whether a column takes a card at all; one that does not is passed over (property only) |
| `tip` | `(card, column) => BoardTip` | — | — | The words where a card would stand, `{ text, tone? }`. Default: «Put it here» or «No room» (property only) |
| `question` | `BoardQuestion \| null` | `null` | — | `{ column, card?, title, text?, choices, cancelLabel? }` — what a column asks (property only) |
| `selected` | `string \| null` | `null` | — | The selected card |
| `column` | `string` | — | — | The column in view in the narrow view; the first one until it is set |
| `readonly` | `boolean` | `false` | ✓ | Cards are selected, not moved |
| `level` | `number` | `2` | — | Heading level of the column names (`2`–`5`); groups in a column are one deeper |
| `loading` | `boolean` | `false` | ✓ | Placeholders in place of the cards |
| `stylesheets` | `CSSStyleSheet[]` | `[]` | — | Constructable sheets adopted into the shadow root, for the markup in cards and columns (property only) |
| `drawnView` | `'columns' \| 'single'` | — | — | (read-only) What is shown now |
| `current` | `string \| null` | — | — | (read-only) The card Tab reaches: the one the reader was on last |

## Methods

| Method | Description |
|--------|-------------|
| `focusCard(id)` | Brings a card into view and moves focus to it. Resolves to `false` when it is not on the board |
| `grab(id)` | Moves focus to a card and grabs it, as `Space` does. Resolves to `false` when it cannot be moved |

## Events

| Event | Detail | Description |
|-------|--------|-------------|
| `card-select` | `{ id }` | A card was pressed, or `Enter` on it; `selected` already holds it |
| `card-move` | `{ id, column, from, via }` | A card was let go on another column; `via` is `'pointer'` or `'keyboard'` |
| `card-action` | `{ id }` | The action of a card was pressed |
| `card-locked` | `{ id }` | `Space` on a card that cannot be moved |
| `question-answer` | `{ choice }` | The `id` of an answer, or `null` when the question was given up |
| `column-change` | `{ column }` | Another column came into view in the narrow view; `column` already holds it |
| `view-change` | `{ view }` | The board became narrow or wide |

## CSS Parts

| Part | Description |
|------|-------------|
| `columns` | The row of columns |
| `column` | A column |
| `heading` | The name of a column, its count and its note |
| `card` | A card |
| `action` | The action of a card |
| `place` | Room for a card |
| `question` | The question of a column |
| `bar` | The bar of the narrow view |

## CSS Custom Properties

| Property | Default | Description |
|----------|---------|-------------|
| `--card-board-card-height` | `88px` | Height of a place, and the least of a card |
| `--card-board-column-min-width` | `176px` | Narrowest a column gets before the board scrolls sideways |
