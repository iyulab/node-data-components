/** The role colour a series is drawn in. */
export type HistogramTone = 'neutral' | 'muted' | 'accent' | 'success' | 'warning' | 'danger';

/** One stacked part of every bin — a status, a kind. Parts stack from the floor in the order given. */
export interface HistogramSeries {
  id: string;
  /** Its name in the legend and in a bin's accessible name. */
  label: string;
  tone?: HistogramTone;
}

/**
 * One bar. The element knows no calendar and no number line: what a bin covers arrives as its `label`, and the bins
 * are drawn in the order given.
 */
export interface HistogramBin {
  id: string;
  /** What the bin covers, in words (a day, a week, a price band) — its accessible name and its line over the plot. */
  label: string;
  /** Counts by series id — or one number when there are no series. */
  counts: Record<string, number> | number;
  /** The count before the page's other criteria: a faint bar behind, so the reader sees what the criteria took away. */
  total?: number;
  /** Text under the bin on the axis. Ticks that would run into each other are dropped, the earlier one kept. */
  tick?: string;
  /** A tick that opens a larger period (a year among months) — set stronger. */
  tickStrong?: boolean;
}

/** A picked range: the ids of its first and last bin, in drawing order. */
export type HistogramRange = [from: string, to: string];

/** Detail of `range-input` and `range-change`. */
export interface HistogramRangeDetail {
  /** `null`: nothing is picked (the range was cleared, or a drag was abandoned). */
  value: HistogramRange | null;
  from: HistogramBin | null;
  to: HistogramBin | null;
  /** Sum of the counts in the range. */
  count: number;
}
