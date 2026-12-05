import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { useCardFilters } from './useCardFilters';
import type { Card } from '@/types';

const card = (over: Partial<Card> = {}): Card => ({
  _id: '1',
  title: 'Fix login bug',
  description: '',
  list: 'l1',
  board: 'b1',
  position: 1000,
  priority: 'medium',
  dueDate: null,
  assignees: [],
  ...over,
});

const setup = (url: string) =>
  renderHook(() => useCardFilters(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>
    ),
  });

describe('useCardFilters', () => {
  it('reads filters from the URL', () => {
    const { result } = setup('/?q=login&priority=high&overdue=1');
    expect(result.current.filters).toEqual({
      q: 'login',
      priority: 'high',
      assignee: '',
      overdue: true,
    });
    expect(result.current.activeCount).toBe(3);
  });

  it('ignores invalid priority values', () => {
    const { result } = setup('/?priority=urgent');
    expect(result.current.filters.priority).toBe('');
  });

  it('matches by search text (case-insensitive)', () => {
    const { result } = setup('/?q=LOGIN');
    expect(result.current.matches(card())).toBe(true);
    expect(result.current.matches(card({ title: 'Design homepage' }))).toBe(false);
  });

  it('matches by priority', () => {
    const { result } = setup('/?priority=high');
    expect(result.current.matches(card({ priority: 'high' }))).toBe(true);
    expect(result.current.matches(card({ priority: 'low' }))).toBe(false);
  });

  it('matches unassigned cards', () => {
    const { result } = setup('/?assignee=unassigned');
    expect(result.current.matches(card())).toBe(true);
    expect(
      result.current.matches(card({ assignees: [{ _id: 'u1', name: 'A', email: 'a@a.com' }] }))
    ).toBe(false);
  });

  it('matches everything when no filters are set', () => {
    const { result } = setup('/');
    expect(result.current.activeCount).toBe(0);
    expect(result.current.matches(card())).toBe(true);
  });
});