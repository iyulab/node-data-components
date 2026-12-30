import { afterEach, describe, expect, it } from 'vitest';
import { UElement } from '@iyulab/components/base';
import '../../src/components/u-card-board/UCardBoard';
import '../../src/components/u-matrix/UMatrix';
import '../../src/components/u-floor-plan/UFloorPlan';
import '../../src/components/u-schedule-board/UScheduleBoard';
import { CARDS, COLUMNS } from './card-board-mount';
import * as matrix from './matrix-mount';
import { units } from './floor-plan-mount';
import { ITEMS } from './schedule-board-mount';

/** `focus()` on an element added a line ago reaches the control inside it, as on a native element. */
/** The base class that finishes the pending render came after components 4.2.0. TODO: drop the condition once the range starts above it. */
const waits = !('renderForFocus' in UElement.prototype);
const now = () => new Promise((r) => setTimeout(r, 60));
afterEach(() => { document.body.replaceChildren(); });

const SCHEDULE = {
  label: 'Machines', dayLength: 10, rows: ['a', 'b', 'c'].map((id) => ({ id, label: id })), days: ['Mon', 'Tue', 'Wed'].map((label) => ({ label })), items: ITEMS,
};

describe.skipIf(waits)('focus() before the first render', () => {
  const cases: [string, Record<string, unknown>][] = [
    ['u-card-board', { label: 'Workshop', columns: COLUMNS, cards: CARDS }],
    ['u-matrix', { label: 'Permissions', columns: matrix.COLUMNS, rows: matrix.ROWS, choices: matrix.CHOICES, cell: () => ({ value: 'yes' }) }],
    ['u-floor-plan', { label: 'Level 2', units: units(4), capacity: 40, cell: () => ({ value: 20 }) }],
    ['u-schedule-board', SCHEDULE],
  ];
  for (const [name, props] of cases) {
    it(name, async () => {
      const el = Object.assign(document.createElement(name), props);
      el.style.cssText = 'width:900px;height:420px';
      document.body.append(el);
      el.focus();
      expect(document.activeElement, 'at once').toBe(el);
      await now();
      expect(document.activeElement, 'after the render').toBe(el);
    });
  }
});
