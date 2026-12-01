import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FolderKanban, Plus, Users, AlertCircle } from 'lucide-react';
import { createWorkspaceRequest, getWorkspacesRequest } from '@/api/workspaces';
import { getErrorMessage } from '@/api/client';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';

const gradients = [
  'from-indigo-500 to-violet-500',
  'from-cyan-500 to-blue-500',
  'from-emerald-500 to-teal-500',
  'from-fuchsia-500 to-pink-500',
  'from-amber-500 to-orange-500',
];
const pickGradient = (s: string) =>
  gradients[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % gradients.length];

const schema = z.object({
  name: z.string().min(2, 'Name is too short').max(60),
  description: z.string().max(300).optional(),
});
type FormData = z.infer<typeof schema>;

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data: workspaces, isLoading, isError, refetch } = useQuery({
    queryKey: ['workspaces'],
    queryFn: getWorkspacesRequest,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const createMutation = useMutation({
    mutationFn: createWorkspaceRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      toast.success('Workspace created');
      setOpen(false);
      reset();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const totalMembers = workspaces?.reduce((sum, w) => sum + w.members.length, 0) ?? 0;
  const ownedCount =
    workspaces?.filter((w) => w.members.some((m) => m.user === user?.id && m.role === 'owner'))
      .length ?? 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white">
            Hello, <span className="text-brand-gradient">{user?.name?.split(' ')[0]}</span> 👋
          </h1>
          <p className="mt-1 text-slate-400">Here's what's happening across your workspaces.</p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> New workspace
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Workspaces', value: workspaces?.length ?? 0, icon: FolderKanban },
          { label: 'Owned by you', value: ownedCount, icon: FolderKanban },
          { label: 'Total members', value: totalMembers, icon: Users },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">{label}</p>
              <Icon className="h-4 w-4 text-indigo-400" />
            </div>
            <p className="mt-2 text-3xl font-bold text-white">{isLoading ? '–' : value}</p>
          </div>
        ))}
      </div>

      {/* Content */}
      <section>
        <h2 className="mb-4 text-lg font-bold text-white">Your workspaces</h2>

        {isLoading && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-36 animate-pulse rounded-2xl bg-white/5" />
            ))}
          </div>
        )}

        {isError && (
          <div className="flex flex-col items-center rounded-2xl border border-red-500/20 bg-red-500/5 p-10 text-center">
            <AlertCircle className="h-8 w-8 text-red-400" />
            <p className="mt-3 font-semibold text-white">Couldn't load your workspaces</p>
            <p className="text-sm text-slate-400">Check your connection and try again.</p>
            <Button variant="secondary" className="mt-4" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        )}

        {workspaces && workspaces.length === 0 && (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-white/15 p-14 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-gradient">
              <FolderKanban className="h-7 w-7 text-white" />
            </div>
            <p className="mt-4 text-lg font-bold text-white">No workspaces yet</p>
            <p className="text-sm text-slate-400">Create your first workspace to start organizing work.</p>
            <Button className="mt-5" onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" /> Create workspace
            </Button>
          </div>
        )}

        {workspaces && workspaces.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {workspaces.map((w) => (
              <Link
                key={w._id}
                to={`/w/${w._id}`}
                className="group rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition
                           hover:-translate-y-0.5 hover:border-indigo-500/40 hover:bg-white/[0.06]"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br
                                text-lg font-bold text-white ${pickGradient(w.name)}`}
                  >
                    {w.name[0].toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-white">{w.name}</p>
                    <p className="flex items-center gap-1 text-xs text-slate-500">
                      <Users className="h-3 w-3" /> {w.members.length} member
                      {w.members.length !== 1 && 's'}
                    </p>
                  </div>
                </div>
                <p className="mt-4 line-clamp-2 min-h-10 text-sm text-slate-400">
                  {w.description || 'No description'}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Create modal */}
      <Modal open={open} onClose={() => setOpen(false)} title="Create workspace">
        <form onSubmit={handleSubmit((d) => createMutation.mutate(d))} className="space-y-4">
          <Input label="Name" placeholder="e.g. Marketing Team" {...register('name')} error={errors.name?.message} />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-300">Description (optional)</label>
            <textarea
              rows={3}
              {...register('description')}
              placeholder="What is this workspace for?"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white
                         placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createMutation.isPending}>
              Create
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}