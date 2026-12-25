import { page } from 'vitest/browser';
import '../../src/components/u-floor-plan/UFloorPlan';
import type { UFloorPlan } from '../../src/components/u-floor-plan/UFloorPlan';
import type { FloorCell, FloorCellRef } from '../../src/components/u-floor-plan/types';

export const units = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `r${i + 1}`, label: `R-${i + 1}`, note: '50%' }));
export const at = (unit: string, row: number, column: number): FloorCellRef => ({ unit, row, column });
export const idOf = (c: FloorCellRef) => `${c.unit}/${c.row}/${c.column}`;

export interface Host { el: UFloorPlan; values: Record<string, FloorCell>; seen: [string, unknown][] }

export async function mount(over: Partial<UFloorPlan> = {}, width = 700): Promise<Host> {
  await page.viewport(1000, 800);
  const before = document.createElement('button');
  before.id = 'before';
  before.textContent = 'before';
  const el = document.createElement('u-floor-plan');
  el.style.width = `${width}px`;
  const values: Host['values'] = { 'r2/4/2': { value: 46 }, 'r1/1/1': { value: 0 }, 'r3/5/1': { value: null } };
  const seen: Host['seen'] = [];
  for (const type of ['cell-select', 'cell-pick', 'unit-select', 'cell-drag-start', 'cell-drag-end', 'density-change']) {
    el.addEventListener(type, (e) => seen.push([type, (e as CustomEvent).detail]));
  }
  Object.assign(el, { label: 'Level 2', units: units(12), capacity: 40, aisles: ['Aisle A', 'Aisle B'], door: 'Door', cell: (c: FloorCellRef) => values[idOf(c)] ?? { value: 20 } }, over);
  document.body.append(before, el);
  await el.updateComplete;
  await settle();
  return { el, values, seen };
}

export const settle = () => new Promise((r) => setTimeout(r, 80));
export const root = (el: UFloorPlan) => el.shadowRoot!;
export const stop = (el: UFloorPlan, key: string) => [...root(el).querySelectorAll<HTMLElement>('[data-stop]')].find((s) => s.dataset.stop === key)!;
export const cell = (el: UFloorPlan, unit: string, row: number, column: number) => stop(el, JSON.stringify([unit, row, column]));
export const focused = (el: UFloorPlan) => (root(el).activeElement as HTMLElement | null)?.dataset.stop ?? null;
