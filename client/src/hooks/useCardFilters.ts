import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { isOverdue } from '@/lib/date';
import type { Card } from '@/types';

export type Priority = Card['priority'];

export interface CardFilters {
  q: string;
  priority: Priority | '';
  assignee: string; // '' = الكل، 'unassigned'، أو id عضو
  overdue: boolean;
}

const read = (p: URLSearchParams): CardFilters => {
  const priority = p.get('priority');
  return {
    q: p.get('q') ?? '',
    priority: priority === 'low' || priority === 'medium' || priority === 'high' ? priority : '',
    assignee: p.get('assignee') ?? '',
    overdue: p.get('overdue') === '1',
  };
};

export function useCardFilters() {
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => read(params), [params]);

  const update = useCallback(
    (patch: Partial<CardFilters>) => {
      setParams(
        (prev) => {
          const merged = { ...read(prev), ...patch };
          const next = new URLSearchParams(prev);
          const setOrDelete = (k: string, v: string) => (v ? next.set(k, v) : next.delete(k));
          setOrDelete('q', merged.q.trim());
          setOrDelete('priority', merged.priority);
          setOrDelete('assignee', merged.assignee);
          setOrDelete('overdue', merged.overdue ? '1' : '');
          return next;
        },
        { replace: true } // من غير ما نملا الـ history
      );
    },
    [setParams]
  );

  const clear = useCallback(() => setParams({}, { replace: true }), [setParams]);

  const activeCount =
    (filters.q ? 1 : 0) +
    (filters.priority ? 1 : 0) +
    (filters.assignee ? 1 : 0) +
    (filters.overdue ? 1 : 0);

  const matches = useCallback(
    (card: Card) => {
      if (filters.q) {
        const q = filters.q.toLowerCase();
        const hay = `${card.title} ${card.description ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filters.priority && card.priority !== filters.priority) return false;
      if (filters.assignee === 'unassigned') {
        if (card.assignees.length > 0) return false;
      } else if (filters.assignee) {
        if (!card.assignees.some((a) => a._id === filters.assignee)) return false;
      }
      if (filters.overdue && !isOverdue(card.dueDate)) return false;
      return true;
    },
    [filters]
  );

  return { filters, update, clear, activeCount, matches };
}