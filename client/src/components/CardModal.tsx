import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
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

const priorities: { value: Card['priority']; label: string; dot: string }[] = [
  { value: 'low', label: 'Low', dot: 'bg-emerald-400' },
  { value: 'medium', label: 'Medium', dot: 'bg-amber-400' },
  { value: 'high', label: 'High', dot: 'bg-red-400' },
];

// بيحوّل ISO لصيغة input type=date
const toDateInput = (iso: string | null) => (iso ? iso.slice(0, 10) : '');

export function CardModal({ card, boardId, members, onClose }: Props) {
  const qc = useQueryClient();
  const key = ['board', boardId];

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Card['priority']>('medium');
  const [dueDate, setDueDate] = useState('');
  const [assignees, setAssignees] = useState<string[]>([]);

  // نملا الفورم لما يتغير الكارت المفتوح
  useEffect(() => {
    if (!card) return;
    setTitle(card.title);
    setDescription(card.description ?? '');
    setPriority(card.priority);
    setDueDate(toDateInput(card.dueDate));
    setAssignees(card.assignees.map((a) => a._id));
  }, [card]);

  const save = useMutation({
    mutationFn: () =>
      updateCardRequest(boardId, card!._id, {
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
      toast.success('Card updated');
      onClose();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const remove = useMutation({
    mutationFn: () => deleteCardRequest(boardId, card!._id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: key });
      qc.invalidateQueries({ queryKey: ['activity', boardId] });
      toast.success('Card deleted');
      onClose();
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const toggleAssignee = (id: string) =>
    setAssignees((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  if (!card) return null;

  return (
    <Modal open={!!card} onClose={onClose} title="Card details">
      <div className="space-y-5">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
          className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-base font-semibold text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
        />

        <div>
          <p className="mb-1.5 flex items-center gap-2 text-sm font-medium text-slate-300">
            <AlignLeft className="h-4 w-4 text-slate-500" /> Description
          </p>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={2000}
            placeholder="Add a more detailed description..."
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
          />
        </div>

        <div>
          <p className="mb-1.5 flex items-center gap-2 text-sm font-medium text-slate-300">
            <Flag className="h-4 w-4 text-slate-500" /> Priority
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
                <span className={`h-2 w-2 rounded-full ${p.dot}`} /> {p.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1.5 flex items-center gap-2 text-sm font-medium text-slate-300">
            <Calendar className="h-4 w-4 text-slate-500" /> Due date
          </p>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white [color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
          />
        </div>

        <div>
          <p className="mb-1.5 flex items-center gap-2 text-sm font-medium text-slate-300">
            <Users className="h-4 w-4 text-slate-500" /> Assignees
          </p>
          <ul className="max-h-40 space-y-1 overflow-y-auto">
            {members.map((m) => {
              const selected = assignees.includes(m.user._id);
              return (
                <li key={m.user._id}>
                  <button
                    type="button"
                    onClick={() => toggleAssignee(m.user._id)}
                    className={`flex w-full items-center gap-3 rounded-xl border p-2 text-left transition ${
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
            onClick={() => confirm('Delete this card?') && remove.mutate()}
            loading={remove.isPending}
          >
            <Trash2 className="h-4 w-4" /> Delete
          </Button>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button
              type="button"
              onClick={() => title.trim() && save.mutate()}
              loading={save.isPending}
            >
              Save
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}