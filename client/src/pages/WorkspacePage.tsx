import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { ArrowLeft, KanbanSquare, Plus, Trash2, UserPlus, Crown } from 'lucide-react';
import {
  addMemberRequest,
  createBoardRequest,
  deleteBoardRequest,
  getBoardsRequest,
  getWorkspaceRequest,
} from '@/api/workspaces';
import { getErrorMessage } from '@/api/client';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { Modal } from '@/components/ui/Modal';

export default function WorkspacePage() {
  const { t, i18n } = useTranslation();
  const { workspaceId = '' } = useParams();
  const qc = useQueryClient();
  const [boardOpen, setBoardOpen] = useState(false);
  const [memberOpen, setMemberOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [email, setEmail] = useState('');

  const wsQuery = useQuery({
    queryKey: ['workspace', workspaceId],
    queryFn: () => getWorkspaceRequest(workspaceId),
  });
  const boardsQuery = useQuery({
    queryKey: ['boards', workspaceId],
    queryFn: () => getBoardsRequest(workspaceId),
  });

  const createBoard = useMutation({
    mutationFn: () => createBoardRequest(workspaceId, title.trim()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['boards', workspaceId] });
      toast.success(t('workspace.boardCreated'));
      setBoardOpen(false);
      setTitle('');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const deleteBoard = useMutation({
    mutationFn: (boardId: string) => deleteBoardRequest(workspaceId, boardId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['boards', workspaceId] });
      toast.success(t('workspace.boardDeleted'));
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const addMember = useMutation({
    mutationFn: () => addMemberRequest(workspaceId, email.trim()),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['workspace', workspaceId] });
      toast.success(t('workspace.memberAdded'));
      setMemberOpen(false);
      setEmail('');
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  if (wsQuery.isLoading) return <div className="h-40 animate-pulse rounded-2xl bg-white/5" />;
  if (wsQuery.isError || !wsQuery.data)
    return <p className="text-red-400">{t('workspace.notFound')}</p>;

  const { workspace, role } = wsQuery.data;
  const isOwner = role === 'owner';

  return (
    <div className="space-y-8">
      <div>
        <Link to="/" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white">
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {t('workspace.all')}
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-white">{workspace.name}</h1>
            <p className="mt-1 text-slate-400">{workspace.description || t('common.noDescription')}</p>
          </div>
          <Button onClick={() => setBoardOpen(true)}>
            <Plus className="h-4 w-4" /> {t('workspace.newBoard')}
          </Button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_280px]">
        {/* Boards */}
        <section>
          <h2 className="mb-4 text-lg font-bold text-white">{t('workspace.boards')}</h2>
          {boardsQuery.isLoading && <div className="h-28 animate-pulse rounded-2xl bg-white/5" />}
          {boardsQuery.data?.length === 0 && (
            <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center text-slate-400">
              {t('workspace.noBoards')}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {boardsQuery.data?.map((b) => (
              <div
                key={b._id}
                className="group relative rounded-2xl border border-white/10 bg-white/[0.03] transition
                           hover:-translate-y-0.5 hover:border-indigo-500/40"
              >
                <Link to={`/b/${b._id}`} className="block p-5">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-gradient">
                    <KanbanSquare className="h-5 w-5 text-white" />
                  </div>
                  <p className="font-semibold text-white">{b.title}</p>
                  <p className="text-xs text-slate-500">
                    {t('workspace.createdOn', {
                      date: new Date(b.createdAt).toLocaleDateString(i18n.language),
                    })}
                  </p>
                </Link>
                {isOwner && (
                  <button
                    onClick={() =>
                      confirm(t('workspace.deleteConfirm', { title: b.title })) && deleteBoard.mutate(b._id)
                    }
                    className="absolute end-3 top-3 rounded-lg p-1.5 text-slate-500 opacity-0 transition
                               hover:bg-red-500/10 hover:text-red-400 group-hover:opacity-100"
                    title={t('workspace.deleteBoard')}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Members */}
        <aside>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">{t('workspace.members')}</h2>
            {isOwner && (
              <button
                onClick={() => setMemberOpen(true)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                title={t('workspace.addMember')}
              >
                <UserPlus className="h-5 w-5" />
              </button>
            )}
          </div>
          <ul className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
            {workspace.members.map((m) => (
              <li key={m.user._id} className="flex items-center gap-3 rounded-xl p-2">
                <Avatar name={m.user.name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">{m.user.name}</p>
                  <p className="truncate text-xs text-slate-500" dir="ltr">
                    {m.user.email}
                  </p>
                </div>
                {m.role === 'owner' && <Crown className="h-4 w-4 text-amber-400" />}
              </li>
            ))}
          </ul>
        </aside>
      </div>

      <Modal open={boardOpen} onClose={() => setBoardOpen(false)} title={t('workspace.createBoardTitle')}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (title.trim()) createBoard.mutate();
          }}
          className="space-y-4"
        >
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t('workspace.boardPlaceholder')}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white
                       placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setBoardOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" loading={createBoard.isPending}>
              {t('common.create')}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={memberOpen} onClose={() => setMemberOpen(false)} title={t('workspace.addMember')}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (email.trim()) addMember.mutate();
          }}
          className="space-y-4"
        >
          <p className="text-sm text-slate-400">{t('workspace.mustHaveAccount')}</p>
          <input
            autoFocus
            type="email"
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t('workspace.emailPlaceholder')}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white
                       placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setMemberOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" loading={addMember.isPending}>
              {t('common.add')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}