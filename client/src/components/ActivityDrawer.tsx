import { useInfiniteQuery } from '@tanstack/react-query';
import {
  ArrowRightLeft, Layers, Pencil, PlusCircle, Trash2, X, type LucideIcon,
} from 'lucide-react';
import { getActivityRequest } from '@/api/boards';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { timeAgo } from '@/lib/date';
import { POLL_MS, USE_POLLING } from '@/lib/realtime';
import type { Activity } from '@/types';

const icons: Record<Activity['action'], { icon: LucideIcon; color: string }> = {
  'list.created': { icon: Layers, color: 'text-cyan-400' },
  'list.renamed': { icon: Pencil, color: 'text-amber-400' },
  'list.deleted': { icon: Trash2, color: 'text-red-400' },
  'card.created': { icon: PlusCircle, color: 'text-emerald-400' },
  'card.updated': { icon: Pencil, color: 'text-amber-400' },
  'card.moved': { icon: ArrowRightLeft, color: 'text-indigo-400' },
  'card.deleted': { icon: Trash2, color: 'text-red-400' },
};

const describe = (a: Activity) => {
  const t = <b className="font-semibold text-white">{a.meta.title}</b>;
  switch (a.action) {
    case 'list.created': return <>created list {t}</>;
    case 'list.renamed': return <>renamed a list to {t}</>;
    case 'list.deleted': return <>deleted list {t}</>;
    case 'card.created': return <>added {t} to <b>{a.meta.list}</b></>;
    case 'card.updated': return <>updated {t}</>;
    case 'card.moved': return <>moved {t} from <b>{a.meta.from}</b> to <b>{a.meta.to}</b></>;
    case 'card.deleted': return <>deleted card {t}</>;
  }
};

interface Props {
  boardId: string;
  open: boolean;
  onClose: () => void;
}

export function ActivityDrawer({ boardId, open, onClose }: Props) {
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ['activity', boardId],
    queryFn: ({ pageParam }) => getActivityRequest(boardId, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: open,
    refetchInterval: USE_POLLING && open ? POLL_MS : false,
  });

  const items = data?.pages.flatMap((p) => p.activities) ?? [];

  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-black/40" onClick={onClose} />}
      <aside
        className={`fixed right-0 top-0 z-50 flex h-full w-full max-w-sm flex-col border-l border-white/10
          bg-slate-950 shadow-2xl transition-transform duration-300 ${open ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="flex items-center justify-between border-b border-white/10 p-4">
          <h2 className="text-lg font-bold text-white">Activity</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {isLoading && <div className="h-24 animate-pulse rounded-xl bg-white/5" />}
          {!isLoading && items.length === 0 && (
            <p className="py-10 text-center text-sm text-slate-500">No activity yet.</p>
          )}

          <ul className="space-y-4">
            {items.map((a) => {
              const { icon: Icon, color } = icons[a.action];
              return (
                <li key={a._id} className="flex gap-3">
                  <Avatar name={a.user?.name ?? '?'} size={30} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-300">
                      <span className="font-semibold text-white">{a.user?.name ?? 'Someone'}</span>{' '}
                      {describe(a)}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                      <Icon className={`h-3 w-3 ${color}`} /> {timeAgo(a.createdAt)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>

          {hasNextPage && (
            <Button
              variant="secondary"
              className="mt-5 w-full"
              loading={isFetchingNextPage}
              onClick={() => fetchNextPage()}
            >
              Load more
            </Button>
          )}
        </div>
      </aside>
    </>
  );
}