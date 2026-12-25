/** One thing that stands on the floor and holds cells: a rack, a cabinet, a bench. */
export interface FloorUnit {
  id: string;
  label: string;
  /** A few words at the end of its heading: how full it is. */
  note?: string;
  /** `'warning'` picks its heading out. */
  tone?: 'neutral' | 'warning';
  /** A place that was measured for a unit where none stands yet: an outline that can be pressed. */
  vacant?: boolean;
}

/** A cell of a unit. Rows count from the floor up, columns from the start edge; both begin at 1. */
export interface FloorCellRef {
  unit: string;
  row: number;
  column: number;
}

export interface FloorCell {
  /** How much it holds. `null` — not known: the cell is hatched and cannot be picked. */
  value: number | null;
  /** Something is planned to leave it (`'out'`) or to come to it (`'in'`). */
  mark?: 'out' | 'in';
}

/** While a place is being looked for: which cells can take it. */
export interface FloorPicking {
  available: (cell: FloorCellRef) => boolean;
  /** The cell it comes from. */
  source?: FloorCellRef;
  /** The cell to propose. */
  suggested?: FloorCellRef;
}

/**
 * How closely the floor is drawn: every number (`detail`), the shade of every cell and whole units to press
 * (`overview`), or the whole floor as a small map with one of its rows large below it (`mini`).
 */
export type FloorDensity = 'detail' | 'overview' | 'mini';

export interface FloorCellSelectDetail extends FloorCellRef {
  /** Pressed (or Enter), or reached with an arrow key. */
  via: 'press' | 'arrow';
}
export interface FloorCellPickDetail extends FloorCellRef {
  /** What `picking.available` says of the cell. */
  available: boolean;
}
export interface FloorUnitSelectDetail {
  unit: string;
  via: 'press' | 'arrow';
}
export interface FloorCellDragEndDetail {
  from: FloorCellRef;
  /** The cell it was let go over, when that cell can take it. */
  to: FloorCellRef | null;
}
export interface FloorDensityChangeDetail {
  density: FloorDensity;
}
