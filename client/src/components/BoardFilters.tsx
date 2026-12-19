import { useEffect, useState } from 'react';
import { AlarmClock, Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useDebounce } from '@/hooks/useDebounce';
import type { CardFilters, Priority } from '@/hooks/useCardFilters';
import type { PopulatedMember } from '@/types';

interface Props {
  filters: CardFilters;
  members: PopulatedMember[];
  activeCount: number;
  shown: number;
  total: number;
  onChange: (patch: Partial<CardFilters>) => void;
  onClear: () => void;
}

const priorities: { value: Priority; dot: string }[] = [
  { value: 'low', dot: 'bg-emerald-400' },
  { value: 'medium', dot: 'bg-amber-400' },
  { value: 'high', dot: 'bg-red-400' },
];

export function BoardFilters({ filters, members, activeCount, shown, total, onChange, onClear }: Props) {
  const { t } = useTranslation();
  // نص البحث محلي، والـ URL بيتحدّث بعد ما المستخدم يوقف كتابة
  const [text, setText] = useState(filters.q);
  const debounced = useDebounce(text, 300);

  useEffect(() => {
    if (debounced.trim() !== filters.q) onChange({ q: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const handleClear = () => {
    setText('');
    onClear();
  };

  return (
    <div className="mb-5 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t('filters.search')}
            className="w-full rounded-xl border border-white/10 bg-white/5 py-2 ps-9 pe-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
          />
        </div>

        {/* Priority */}
        <div className="flex gap-1.5">
          {priorities.map((p) => {
            const active = filters.priority === p.value;
            return (
              <button
                key={p.value}
                onClick={() => onChange({ priority: active ? '' : p.value })}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm transition ${
                  active
                    ? 'border-indigo-400 bg-indigo-500/10 text-white'
                    : 'border-white/10 text-slate-400 hover:bg-white/5'
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${p.dot}`} /> {t(`priority.${p.value}`)}
              </button>
            );
          })}
        </div>

        {/* Assignee */}
        <select
          value={filters.assignee}
          onChange={(e) => onChange({ assignee: e.target.value })}
          className="rounded-xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
        >
          <option value="">{t('filters.allMembers')}</option>
          <option value="unassigned">{t('filters.unassigned')}</option>
          {members.map((m) => (
            <option key={m.user._id} value={m.user._id}>
              {m.user.name}
            </option>
          ))}
        </select>

        {/* Overdue */}
        <button
          onClick={() => onChange({ overdue: !filters.overdue })}
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm transition ${
            filters.overdue
              ? 'border-red-400/50 bg-red-500/10 text-red-300'
              : 'border-white/10 text-slate-400 hover:bg-white/5'
          }`}
        >
          <AlarmClock className="h-4 w-4" /> {t('filters.overdue')}
        </button>

        {activeCount > 0 && (
          <button
            onClick={handleClear}
            className="flex items-center gap-1 rounded-xl px-2 py-2 text-sm text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" /> {t('filters.clear')}
          </button>
        )}
      </div>

      {activeCount > 0 && <p className="text-xs text-slate-500">{t('filters.showing', { shown, total })}</p>}
    </div>
  );
}