/** Something that does one thing at a time: a machine, a bench, a room, a person. */
export interface ScheduleRow {
  id: string;
  label: string;
  /** A few words under its name: how full it is today. */
  note?: string;
  /** `'danger'` picks the note out. */
  tone?: 'neutral' | 'danger';
  /** Rows of one group stand together under its name. */
  group?: string;
  /** A short mark after the name: «Yours». */
  badge?: string;
}

/** A day of the board. Every day is `dayLength` units long. */
export interface ScheduleDay {
  label: string;
  /** A word after the label: «today», «closed». */
  note?: string;
  /** The label in the list of one row on a narrow screen (default `label`). */
  name?: string;
  /** The label over a column of the small table on a narrow screen (default `label`). */
  short?: string;
  /** Words under the label, spread evenly over the day: shifts, hours. */
  parts?: string[];
  /** Today. */
  current?: boolean;
  /** Nobody works. */
  quiet?: boolean;
}

/** A piece of work on a row. `start` and `length` are in units; `length` counts open units only. */
export interface ScheduleItem {
  id: string;
  row: string;
  start: number;
  length: number;
  label: string;
  /** Second line, or after the label where there is one line. */
  sub?: string;
  /** What is left of the label on a short bar. */
  short?: string;
  /** Items of one chain are picked out together when one of them is selected: the steps of one order. */
  chain?: string;
  /** `'done'` cannot be moved; `'running'` can only be made longer or shorter. */
  state?: 'done' | 'running';
  /** Something is wrong with where it stands. */
  tone?: 'neutral' | 'danger';
  /** It ends after its deadline. */
  late?: boolean;
  /** It was changed and not sent yet. */
  changed?: boolean;
  /** Accessible name (default: label, sub, row and times). */
  name?: string;
  /** How it reads in the list of one row on a narrow screen. */
  agenda?: { time?: string; note?: string; detail?: string; tone?: 'neutral' | 'warning' | 'danger'; aside?: string };
}

/** «`to` comes after `from`» — drawn while the chain is selected, and always with `tone: 'danger'`. */
export interface ScheduleLink {
  from: string;
  to: string;
  tone?: 'neutral' | 'danger';
}

/** A small mark on a row: a deadline. */
export interface ScheduleMarker {
  row: string;
  at: number;
  label: string;
  tone?: 'neutral' | 'danger';
}

/** A line through all rows. */
export interface ScheduleLine {
  at: number;
  label: string;
  tone?: 'neutral' | 'danger';
}

/** Where something would come to stand if it were let go now. */
export interface ScheduleSpot {
  id: string;
  row: string;
  start: number;
  length: number;
  /** Where it ends, closed time passed over. */
  end: number;
  /** Items on the row it would overlap. */
  overlaps: ScheduleItem[];
  /** `false`: the row under the pointer does not take it. */
  accepted: boolean;
  kind: 'move' | 'resize' | 'place';
}

export type ScheduleView = 'board' | 'agenda';

export interface ScheduleItemSelectDetail {
  id: string;
}
export interface ScheduleItemMoveDetail {
  id: string;
  row: string;
  start: number;
  length: number;
  /** Where it stood. */
  from: { row: string; start: number; length: number };
  kind: 'move' | 'resize';
  via: 'pointer' | 'keyboard';
}
export interface ScheduleItemPlaceDetail {
  id: string;
  row: string;
  start: number;
}
export interface ScheduleItemRefDetail {
  id: string;
}
export interface ScheduleRowSelectDetail {
  row: string;
}
export interface ScheduleViewChangeDetail {
  view: ScheduleView;
}
