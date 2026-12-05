import { describe, expect, it } from 'vitest';
import { isOverdue, timeAgo } from './date';

const daysFromNow = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();

describe('isOverdue', () => {
  it('is false for no date', () => expect(isOverdue(null)).toBe(false));
  it('is true for past dates', () => expect(isOverdue(daysFromNow(-2))).toBe(true));
  it('is false for future dates', () => expect(isOverdue(daysFromNow(2))).toBe(false));
  it('is false for today', () => expect(isOverdue(new Date().toISOString())).toBe(false));
});

describe('timeAgo', () => {
  it('says "just now" for recent times', () => {
    expect(timeAgo(new Date().toISOString())).toBe('just now');
  });
  it('formats minutes and hours', () => {
    expect(timeAgo(new Date(Date.now() - 5 * 60_000).toISOString())).toBe('5m ago');
    expect(timeAgo(new Date(Date.now() - 3 * 3_600_000).toISOString())).toBe('3h ago');
  });
  it('formats days', () => {
    expect(timeAgo(new Date(Date.now() - 2 * 86_400_000).toISOString())).toBe('2d ago');
  });
});