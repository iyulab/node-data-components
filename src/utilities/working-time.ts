/**
 * Working time — turning «eight hours of work, from Friday afternoon» into where it ends when nights and Sundays do not
 * count. Time is counted in whole units (an hour, a quarter) from the start of a plan; `open` says whether work goes on
 * in the unit that begins there. Nothing here touches the page, so a server can use the same arithmetic as the screen.
 */
export type OpenTest = (unit: number) => boolean;

/** Units looked through before giving up on a place that never opens again. */
const FAR = 2000;

/** The first open unit at or after `at` — `at` itself (rounded) when nothing opens again. */
export function nextOpen(open: OpenTest, at: number): number {
  const from = Math.round(at);
  for (let t = from; t < from + FAR; t++) if (open(t)) return t;
  return from;
}

/** The last open unit at or before `at`, not before `least` — `least` when there is none. */
export function previousOpen(open: OpenTest, at: number, least = 0): number {
  for (let t = Math.round(at); t > least; t--) if (open(t)) return t;
  return least;
}

/** Where `length` open units of work that begin at `start` end. Closed units in between are passed over. */
export function workingEnd(open: OpenTest, start: number, length: number): number {
  let left = length, idle = 0, t = start, end = start;
  while (left > 0 && idle < FAR) {
    if (open(t)) { left--; idle = 0; end = t + 1; } else idle++;
    t++;
  }
  // Nothing opens any more: count the rest as if it did, so that the work keeps a length.
  return left > 0 ? end + left : end;
}

/** How many units between `from` and `to` are open. */
export function countOpen(open: OpenTest, from: number, to: number): number {
  let n = 0;
  for (let t = from; t < to; t++) if (open(t)) n++;
  return n;
}

/** The stretches between `from` and `to` in which nothing is open, each `[from, to]`. */
export function closedSpans(open: OpenTest, from: number, to: number): [number, number][] {
  const spans: [number, number][] = [];
  for (let t = from; t < to; t++) {
    if (open(t)) continue;
    let end = t + 1;
    while (end < to && !open(end)) end++;
    spans.push([t, end]);
    t = end;
  }
  return spans;
}
