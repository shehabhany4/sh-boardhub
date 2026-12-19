import { useEffect, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { AlertTriangle, ArrowLeft, CheckCircle2, Layers, UserX, type LucideIcon } from 'lucide-react';
import { getStatsRequest } from '@/api/boards';
import { POLL_MS, USE_POLLING } from '@/lib/realtime';
import { getSocket } from '@/lib/socket';

const PRIORITY = [
  { key: 'low', color: '#34d399' },
  { key: 'medium', color: '#fbbf24' },
  { key: 'high', color: '#f87171' },
] as const;

const tooltipStyle = {
  backgroundColor: '#0f172a',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: 12,
  color: '#e2e8f0',
  fontSize: 12,
};
const axisTick = { fill: '#94a3b8', fontSize: 12 };
const cursor = { fill: 'rgba(255,255,255,0.04)' };

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <h3 className="mb-4 text-sm font-bold text-white">{title}</h3>
      {children}
    </section>
  );
}

function StatCard({
  label, value, icon: Icon, tone,
}: { label: string; value: number | string; icon: LucideIcon; tone: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{label}</p>
        <Icon className={`h-4 w-4 ${tone}`} />
      </div>
      <p className="mt-2 text-3xl font-bold text-white">{value}</p>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="py-10 text-center text-sm text-slate-500">{text}</p>;
}

export default function BoardStatsPage() {
  const { t, i18n } = useTranslation();
  const { boardId = '' } = useParams();
  const qc = useQueryClient();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['stats', boardId],
    queryFn: () => getStatsRequest(boardId),
    refetchInterval: USE_POLLING ? POLL_MS * 2 : false,
  });

  // تحديث لحظي: أي تعديل على الـ board يعمل refetch للإحصائيات
  useEffect(() => {
    const socket = getSocket();
    const join = () => socket.emit('board:join', boardId);
    const onUpdated = () => qc.invalidateQueries({ queryKey: ['stats', boardId] });

    join();
    socket.on('connect', join);
    socket.on('board:updated', onUpdated);
    return () => {
      socket.emit('board:leave', boardId);
      socket.off('connect', join);
      socket.off('board:updated', onUpdated);
    };
  }, [boardId, qc]);

  if (isLoading) return <div className="h-64 animate-pulse rounded-2xl bg-white/5" />;
  if (isError || !data) return <p className="text-red-400">{t('stats.loadError')}</p>;

  const { totals, byList, byPriority, workload, activity } = data;
  const completion = totals.cards ? Math.round((totals.completed / totals.cards) * 100) : 0;
  const noData = t('stats.noData');

  const pieData = PRIORITY.map((p) => ({
    name: t(`priority.${p.key}`),
    value: byPriority[p.key],
    color: p.color,
  })).filter((p) => p.value > 0);

  const activityData = activity.map((a) => ({
    ...a,
    label: new Date(`${a.date}T00:00:00Z`).toLocaleDateString(i18n.language, {
      weekday: 'short',
      timeZone: 'UTC',
    }),
  }));

  return (
    <div className="space-y-6">
      <div>
        <Link
          to={`/b/${boardId}`}
          className="mb-3 inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {t('stats.back')}
        </Link>
        <h1 className="text-3xl font-extrabold text-white">
          {data.board.title} <span className="text-brand-gradient">{t('stats.analytics')}</span>
        </h1>
      </div>

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={t('stats.totalCards')} value={totals.cards} icon={Layers} tone="text-indigo-400" />
        <StatCard label={t('stats.completed')} value={totals.completed} icon={CheckCircle2} tone="text-emerald-400" />
        <StatCard label={t('stats.overdue')} value={totals.overdue} icon={AlertTriangle} tone="text-red-400" />
        <StatCard label={t('stats.unassigned')} value={totals.unassigned} icon={UserX} tone="text-amber-400" />
      </div>

      {/* Completion */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-semibold text-white">{t('stats.completion')}</span>
          <span className="text-slate-400">{completion}%</span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-brand-gradient transition-all" style={{ width: `${completion}%` }} />
        </div>
        <p className="mt-2 text-xs text-slate-500">{t('stats.completionHint')}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2" dir="ltr">
        {/* الرسوم بتفضل LTR عشان المحاور تفضل مقروءة */}
        <Panel title={t('stats.cardsPerList')}>
          {totals.cards === 0 ? <Empty text={noData} /> : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={byList}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="title" tick={axisTick} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={cursor} />
                <Bar dataKey="count" name={t('stats.cards')} radius={[8, 8, 0, 0]}>
                  {byList.map((l) => (
                    <Cell key={l.id} fill={l.done ? '#34d399' : '#6366f1'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Panel>

        <Panel title={t('stats.priorityBreakdown')}>
          {pieData.length === 0 ? <Empty text={noData} /> : (
            <div className="flex flex-col items-center">
              <div className="relative h-[200px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={90} paddingAngle={3} stroke="none">
                      {pieData.map((p) => <Cell key={p.name} fill={p.color} />)}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold text-white">{totals.cards}</span>
                  <span className="text-xs text-slate-500">{t('stats.cards')}</span>
                </div>
              </div>
              <div className="mt-3 flex gap-5">
                {PRIORITY.map((p) => (
                  <span key={p.key} className="flex items-center gap-1.5 text-xs text-slate-400">
                    <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
                    {t(`priority.${p.key}`)} ({byPriority[p.key]})
                  </span>
                ))}
              </div>
            </div>
          )}
        </Panel>

        <Panel title={t('stats.workload')}>
          {workload.length === 0 ? <Empty text={noData} /> : (
            <ResponsiveContainer width="100%" height={Math.max(160, workload.length * 44)}>
              <BarChart data={workload} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={90} tick={axisTick} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={cursor} />
                <Bar dataKey="count" name={t('stats.assignedCards')} fill="#8b5cf6" radius={[0, 8, 8, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Panel>

        <Panel title={t('stats.activity7')}>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={activityData}>
              <defs>
                <linearGradient id="act" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Area type="monotone" dataKey="count" name={t('stats.actions')} stroke="#22d3ee" strokeWidth={2} fill="url(#act)" />
            </AreaChart>
          </ResponsiveContainer>
        </Panel>
      </div>
    </div>
  );
}