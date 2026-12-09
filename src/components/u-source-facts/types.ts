/** A stretch of the source text. With `fact` it is the passage that fact was read from; without, it is text between passages. */
export interface SourcePassage {
  text: string;
  /** `id` of the fact read from this passage. */
  fact?: string;
}

/**
 * One fact read from the source.
 * - `settled` (default) — it agrees with what is known, or someone has confirmed it
 * - `review` — it needs a person: the row is marked, says why (`reason`) and shows the `resolve-<id>` slot
 */
export interface SourceFact {
  id: string;
  /** What kind of fact — «Ship to», «Due». */
  label: string;
  /** The value read. */
  value: string;
  state?: 'settled' | 'review';
  /** A few words beside the value: how it was settled («matches the order»). A fact under review without one says «Needs review». */
  note?: string;
  /** Why it needs a person — shown on a fact under review, above its controls. */
  reason?: string;
}
