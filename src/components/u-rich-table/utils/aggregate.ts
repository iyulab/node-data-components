/**
 * How a column summarizes the rows of a `data-mode="client"` table. `sum` · `avg` · `min` · `max` read numbers (a numeric
 * string counts, an empty cell does not); `count` counts non-empty cells. A function gets the column's values and rows.
 * The same names and reading as `@iyulab/flex-table`'s `ColumnAggregate`.
 */
export type ColumnAggregate =
  | 'sum'
  | 'avg'
  | 'count'
  | 'min'
  | 'max'
  | ((values: unknown[], rows: Record<string, unknown>[]) => unknown);

function toNumber(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/** The summary of `rows`' `key` cells. `undefined` = nothing to show — `avg` · `min` · `max` of no numbers; `sum` of none is 0. */
export function computeAggregate(kind: ColumnAggregate, key: string, rows: Record<string, unknown>[]): unknown {
  const values = rows.map((row) => row[key]);
  if (typeof kind === 'function') return kind(values, rows);
  if (kind === 'count') return values.filter((v) => v != null && v !== '').length;
  const nums = values.map(toNumber).filter((n): n is number => n !== null);
  if (kind === 'sum') return nums.reduce((a, b) => a + b, 0);
  if (nums.length === 0) return undefined;
  if (kind === 'avg') return nums.reduce((a, b) => a + b, 0) / nums.length;
  // reduce, not spread — a spread of a large set overflows the call stack.
  return nums.reduce((a, b) => (kind === 'min' ? Math.min(a, b) : Math.max(a, b)));
}
