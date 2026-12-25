/** How something is drawn. The same names as the series of `u-histogram`, plus `strong` — the text colour. */
export type PeriodTone = 'strong' | 'neutral' | 'muted' | 'accent' | 'success' | 'warning' | 'danger';

/** One stretch of the time axis — a day, a week, a month. Every slot is as wide as the others. */
export interface PeriodSlot {
  id: string;
  /** Its name in words: the first line of the tip and of its accessible name. */
  label: string;
  /** Nothing to pick here (yet): the cursor and a drag stop before it. */
  disabled?: boolean;
}

/**
 * A place on the time axis, in slots: `0` is the start of the first slot, `1` its end, `2.5` the middle of the third.
 */
export type PeriodAt = number;

/** A point of a line. */
export interface PeriodPoint {
  at: PeriodAt;
  /** `null` breaks the line. */
  value: number | null;
  /** Draws a dot here. */
  dot?: boolean;
  /** Colour of the dot and its label, when they differ from the line's. */
  tone?: PeriodTone;
  /** Words written at the point. */
  label?: string;
  /** Where the words go (default `above`). `before` is above, ending at the point. */
  labelPlace?: 'above' | 'below' | 'before';
}

/** A line across the period. */
export interface PeriodLine {
  type: 'line';
  points: PeriodPoint[];
  tone?: PeriodTone;
  /** `strong` for the line the chart is about (default `regular`). */
  weight?: 'regular' | 'strong';
  /** Dotted — a forecast, a plan. */
  dashed?: boolean;
  /** Written after the line's last point, beside the plot — in place of a legend. */
  endLabel?: string | string[];
}

/** One bar, when it needs more than its number. */
export interface PeriodBar {
  value: number;
  tone?: PeriodTone;
  /** How much of the slot has passed, `0`–`1`: the bar of a running week is drawn that much narrower. */
  elapsed?: number;
}

/** One bar per slot, from the zero line up or down. Bars of a later series are drawn over the earlier ones. */
export interface PeriodBars {
  type: 'bar';
  /** One entry per slot, in order. */
  values: (number | PeriodBar | null)[];
  tone?: PeriodTone;
  /** Width of a bar as a share of its slot (default `0.9`). */
  width?: number;
}

export type PeriodSeries = PeriodLine | PeriodBars;

/** A band of the chart with its own scale. Lanes stand under each other and share the time axis. */
export interface PeriodLane {
  id: string;
  series: PeriodSeries[];
  /** Height in pixels (default 200). */
  height?: number;
  /** The scale. Defaults to the smallest and the largest value drawn, and always reaches zero for bars. */
  min?: number;
  max?: number;
  /** Horizontal lines with their words. */
  ticks?: { value: number; label?: string }[];
  /** Where the words of `ticks` go: on the lines, inside the plot, or in a column before it (default `inside`). */
  tickPlace?: 'inside' | 'before';
  /** A level to hold the values against — a target. Dashed, its words after the plot. */
  levels?: { value: number; label?: string }[];
  /** The distance between two values at one moment, drawn as an upright line with its words. */
  gaps?: { at: PeriodAt; from: number; to: number; label?: string; tone?: PeriodTone }[];
  /** What the lane shows, written after the plot. */
  note?: string | string[];
}

/** Words under the axis. */
export interface PeriodTick {
  at: PeriodAt;
  label: string;
  /** Drawn in the text colour, and kept when there is no room for all. */
  strong?: boolean;
  /** `start` begins at `at` beside a short line, `center` stands under it, `end` ends there (default `start`). */
  align?: 'start' | 'center' | 'end';
}

/** A moment on the time axis — "today". */
export interface PeriodMark {
  at: PeriodAt;
  label: string;
}

/** The picked slots: the ids of the first and the last. */
export type PeriodRange = [from: string, to: string];

export interface PeriodRangeDetail {
  value: PeriodRange | null;
  from: PeriodSlot | null;
  to: PeriodSlot | null;
}
