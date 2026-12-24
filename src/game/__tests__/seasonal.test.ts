import { describe, expect, test } from 'bun:test';

import { isHolidaySeason } from '../seasonal';

describe('holiday season window', () => {
  test('starts on Dec 1 and stays on through Dec 31', () => {
    expect(isHolidaySeason(new Date(2026, 11, 1, 0, 0))).toBe(true);
    expect(isHolidaySeason(new Date(2026, 11, 24, 12, 0))).toBe(true);
    expect(isHolidaySeason(new Date(2026, 11, 31, 23, 59))).toBe(true);
  });

  test('is on Jan 1 through Jan 6 and off from Jan 7', () => {
    expect(isHolidaySeason(new Date(2027, 0, 1, 0, 0))).toBe(true);
    expect(isHolidaySeason(new Date(2027, 0, 6, 23, 59))).toBe(true);
    expect(isHolidaySeason(new Date(2027, 0, 7, 0, 0))).toBe(false);
  });

  test('is off on Nov 30 just before the window', () => {
    expect(isHolidaySeason(new Date(2026, 10, 30, 23, 59))).toBe(false);
  });

  test('covers the Dec→Jan rollover and rejects the rest of the year', () => {
    expect(isHolidaySeason(new Date(2026, 11, 25))).toBe(true);
    expect(isHolidaySeason(new Date(2027, 0, 3))).toBe(true);
    for (let month = 1; month <= 10; month++) {
      expect(isHolidaySeason(new Date(2026, month, 15))).toBe(false);
    }
  });

  test('returns false for an invalid date', () => {
    expect(isHolidaySeason(new Date('not a date'))).toBe(false);
  });
});
