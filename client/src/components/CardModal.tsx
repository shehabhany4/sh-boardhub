import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { Calendar, Check, Flag, Trash2, Users, AlignLeft } from 'lucide-react';
import { deleteCardRequest, updateCardRequest, type BoardData } from '@/api/boards';
import { getErrorMessage } from '@/api/client';
import { Modal } from '@/components/ui/Modal';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import type { Card, PopulatedMember } from '@/types';

interface Props {
  card: Card | null;
  boardId: string;
  members: PopulatedMember[];
  onClose: () => void;
}

const priorities: { value: Card['priority']; dot: string }[] = [
  { value: 'low', dot: 'bg-emerald-400' },
  { value: 'medium', dot: 'bg-amber-400' },
  { value: 'high', dot: 'bg-red-400' },
];

// بيحوّل ISO لصيغة input type=date
const toDateInput = (iso: string | null) => (iso ? iso.slice(0, 10) : '');

export function CardModal({ card, boardId, members, onClose }: Props) {
  const { t } = useTranslation();
  if (!card) return null;

  return (
    <Modal open onClose={onClose} title={t('card.title')}>
      {/* key بيعمل الفورم من جديد لكل كارت */}
      <CardForm key={card._id} card={card} boardId={boardId} members={members} onClose={onClose} />
    </Modal>
  );
}

function CardForm({
  card,
  boardId,
  members,
  onClose,
}: {
  card: Card;
  boardId: string;
  members: PopulatedMember[];
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const key = ['board', boardId];

  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description ?? '');
  const [priority, setPriority] = useState<Card['priority']>(card.priority);
  const [dueDate, setDueDate] = useState(toDateInput(card.dueDate));
  const [assignees, setAssignees] = useState<string[]>(card.assignees.map((a) => a._id));

  const save = useMutation({
    mutationFn: () =>
      updateCardRequest(boardId, card._id, {
        title: title.trim(),
        description,
        priority,
        dueDate: dueDate ? new Date(dueDate).toISOString() : null,
        assignees,
      }),
    onSuccess: (updated) => {
      qc.setQueryData<BoardData>(key, (old) =>
        old ? { ...old, cards: old.cards.map((c) => (c._id === updated._id ? updated : c)) } : old
      );
      qc.invalidateQueries({ queryKey: ['activity', boardId] });
      toast.success(t('card.updated'));
      onClose();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const remove = useMutation({
    mutationFn: () => deleteCardRequest(boardId, card._id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: key });
      qc.invalidateQueries({ queryKey: ['activity', boardId] });
      toast.success(t('card.deleted'));
      onClose();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const toggleAssignee = (id: string) =>
    setAssignees((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <div className="space-y-5">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        maxLength={120}
        className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-base font-semibold text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
      />

      <div>
        <p className="mb-1.5 flex items-center gap-2 text-sm font-medium text-slate-300">
          <AlignLeft className="h-4 w-4 text-slate-500" /> {t('card.description')}
        </p>
        <textarea
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={2000}
          placeholder={t('card.descPlaceholder')}
          className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
        />
      </div>

      <div>
        <p className="mb-1.5 flex items-center gap-2 text-sm font-medium text-slate-300">
          <Flag className="h-4 w-4 text-slate-500" /> {t('card.priority')}
        </p>
        <div className="flex gap-2">
          {priorities.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => setPriority(p.value)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm transition ${
                priority === p.value
                  ? 'border-indigo-400 bg-indigo-500/10 text-white'
                  : 'border-white/10 text-slate-400 hover:bg-white/5'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${p.dot}`} /> {t(`priority.${p.value}`)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-1.5 flex items-center gap-2 text-sm font-medium text-slate-300">
          <Calendar className="h-4 w-4 text-slate-500" /> {t('card.dueDate')}
        </p>
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
        />
      </div>

      <div>
        <p className="mb-1.5 flex items-center gap-2 text-sm font-medium text-slate-300">
          <Users className="h-4 w-4 text-slate-500" /> {t('card.assignees')}
        </p>
        <ul className="max-h-40 space-y-1 overflow-y-auto">
          {members.map((m) => {
            const selected = assignees.includes(m.user._id);
            return (
              <li key={m.user._id}>
                <button
                  type="button"
                  onClick={() => toggleAssignee(m.user._id)}
                  className={`flex w-full items-center gap-3 rounded-xl border p-2 text-start transition ${
                    selected ? 'border-indigo-400/50 bg-indigo-500/10' : 'border-transparent hover:bg-white/5'
                  }`}
                >
                  <Avatar name={m.user.name} size={28} />
                  <span className="flex-1 truncate text-sm text-white">{m.user.name}</span>
                  {selected && <Check className="h-4 w-4 text-indigo-400" />}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex items-center justify-between border-t border-white/10 pt-4">
        <Button
          type="button"
          variant="danger"
          onClick={() => confirm(t('card.deleteConfirm')) && remove.mutate()}
          loading={remove.isPending}
        >
          <Trash2 className="h-4 w-4" /> {t('common.delete')}
        </Button>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="button" onClick={() => title.trim() && save.mutate()} loading={save.isPending}>
            {t('common.save')}
          </Button>
        </div>
      </div>
    </div>
  );
}