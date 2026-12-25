import { describe, expect, it } from 'vitest';
import { closedSpans, countOpen, nextOpen, previousOpen, workingEnd } from '../src/utilities/working-time';

/** Days of ten units; the second half of every day is closed, and so is the whole of the third day (20–29). */
const open = (t: number) => t % 10 < 5 && !(t >= 20 && t < 30);

describe('working time', () => {
  it('ends work after closed time has been passed over', () => {
    expect(workingEnd(open, 1, 3)).toBe(4);
    expect(workingEnd(open, 1, 4)).toBe(5); // ends with the shift, not at the start of the next one
    expect(workingEnd(open, 3, 4)).toBe(12);
    expect(workingEnd(open, 13, 3)).toBe(31); // over a whole closed day
  });
  it('finds open time on either side', () => {
    expect(nextOpen(open, 3)).toBe(3);
    expect(nextOpen(open, 6)).toBe(10);
    expect(nextOpen(open, 17)).toBe(30);
    expect(previousOpen(open, 28)).toBe(14);
    expect(previousOpen(open, 8, 6)).toBe(6);
  });
  it('counts and lists', () => {
    expect(countOpen(open, 3, 12)).toBe(4);
    expect(closedSpans(open, 3, 32)).toEqual([[5, 10], [15, 30]]);
    expect(closedSpans(open, 0, 5)).toEqual([]);
  });
  it('gives up on a row that never opens, and keeps a length', () => {
    expect(nextOpen(() => false, 4)).toBe(4);
    expect(workingEnd(() => false, 4, 3)).toBe(7);
    expect(workingEnd((t) => t < 6, 4, 3)).toBe(7);
  });
});
