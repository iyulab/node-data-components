# u-source-facts

```ts
import '@iyulab/data-components/dist/components/u-source-facts/USourceFacts.js';
```

**Tag:** `u-source-facts`

A source text beside the facts read from it — for checking what a person or a machine pulled out of a document (a
scanned order, a contract, an e-mail, an import file) against the document itself. Each passage carries the number of
its fact. A fact that needs a person is marked in the text (an underline) and in its row (a warning mark and words), says
why, and shows the app's controls; a settled one shows a check and a few words. Pointing at or focusing a row outlines
its passage.

```html
<u-source-facts source-label="As written on the order" label="Facts read from the order"></u-source-facts>
```

```ts
const el = document.querySelector('u-source-facts')!;
el.passages = [
  { text: 'Mireu Garage', fact: 'to' }, { text: ' / ' },
  { text: 'desk calendar, foil, 380', fact: 'item' }, { text: ' / ' },
  { text: '(both sides silver)', fact: 'foil' },
];
el.facts = [
  { id: 'to', label: 'Ship to', value: 'Mireu Garage, 2 places', note: 'address on file' },
  { id: 'item', label: 'Item', value: 'Desk calendar · foil × 380', note: 'matches the order lines' },
  { id: 'foil', label: 'Foil', value: 'Silver (standard)', state: 'review',
    reason: '«both sides silver» was read as standard silver. Two-sided foil changes the route and the price.' },
];
```

What settles a fact is the app's. Put its controls in the `resolve-<id>` slot — buttons, or a field and a button — and
change `facts` when they are used (`state: 'settled'`, a new `value` or `note`); the slot shows only while the fact is
under review. Undo, validation and the count in the section heading are the app's too.

```html
<u-source-facts>
  <span slot="resolve-foil">
    <u-button size="sm">Standard silver is right</u-button>
    <u-button size="sm">Change to two-sided</u-button>
  </span>
  <a slot="source-footer" href="/files/order-scan.pdf">order-scan.pdf</a>
</u-source-facts>
```

**Focus.** The controls of a fact leave when it is settled, and focus would be lost with them. When the fact whose row
held focus becomes settled, the element moves focus to the first control of the next fact under review (in order,
wrapping round), or to the settled row itself when none is left. If the app has already put focus somewhere, it stays
there.

**Shape of the data.** Text between passages is a passage without `fact`. A fact need not have a passage, and a passage
whose `fact` is not in `facts` is drawn as plain text. A fact's number is its place in `facts`.

**Narrow.** When the element itself is narrower than 560px, the text goes above the facts and a fact takes two lines
(label over value, the note at the end).

**Empty.** While `facts` is empty the default slot is shown in the list's place — «not read yet» with a button, or
«nothing found». A loading state is the app's (a skeleton in place of the element).

---

## Properties

| Property | Type | Default | Reflect | Description |
|----------|------|---------|---------|-------------|
| `passages` | `SourcePassage[]` | `[]` | — | `{ text, fact? }` in reading order (property only) |
| `facts` | `SourceFact[]` | `[]` | — | `{ id, label, value, state?, note?, reason? }` (property only). `state` is `'settled'` (default) or `'review'` |
| `sourceLabel` | `string` | — | — | Attribute `source-label`. Heading of the source side; also its accessible name |
| `label` | `string` | — | — | Accessible name of the list of facts |

A fact under review without a `note` says «Needs review» (`needsReview` in the package's messages, localized).

## Slots

| Slot | Description |
|------|-------------|
| (default) | Shown in place of the list while `facts` is empty |
| `source-footer` | Under the source text — a link to the file |
| `resolve-<id>` | Controls that settle the fact with that `id`; shown only while it is under review |

## CSS Parts

| Part | Description |
|------|-------------|
| `base` | Outer box |
| `source` | The source side |
| `source-label` | Its heading |
| `text` | The source text |
| `passage` | A passage a fact was read from — also `passage-review` |
| `facts` | The list of facts |
| `fact` | One fact — also `fact-settled` or `fact-review` |
| `note` | The words beside a fact's value |
| `reason` | Why a fact needs a person |

## CSS Custom Properties

| Property | Description |
|----------|-------------|
| `--source-facts-source-width` | Width of the source side (default 250px) |
| `--source-facts-label-width` | Width of the label column (default 92px) |
