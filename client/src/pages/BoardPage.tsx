import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  DragDropContext,
  Draggable,
  Droppable,
  type DropResult,
} from "@hello-pangea/dnd";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  BarChart3,
  Calendar,
  History,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  createCardRequest,
  createListRequest,
  deleteListRequest,
  getBoardRequest,
  moveCardRequest,
  type BoardData,
} from "@/api/boards";
import { getWorkspaceRequest } from "@/api/workspaces";
import { getErrorMessage } from "@/api/client";
import { ActivityDrawer } from "@/components/ActivityDrawer";
import { BoardFilters } from "@/components/BoardFilters";
import { CardModal } from "@/components/CardModal";
import { Avatar } from "@/components/ui/Avatar";
import { useCardFilters } from "@/hooks/useCardFilters";
import { isOverdue } from "@/lib/date";
import { getSocket } from "@/lib/socket";
import type { Card } from "@/types";
import { POLL_MS, USE_POLLING } from '@/lib/realtime';

const priorityColor: Record<Card["priority"], string> = {
  low: "bg-emerald-400",
  medium: "bg-amber-400",
  high: "bg-red-400",
};

export default function BoardPage() {
  const { boardId = "" } = useParams();
  const qc = useQueryClient();
  const key = ["board", boardId];
  const [newList, setNewList] = useState("");
  const [addingList, setAddingList] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activityOpen, setActivityOpen] = useState(false);
  const { filters, update, clear, activeCount, matches } = useCardFilters();

  const { data, isLoading, isError } = useQuery({
  queryKey: key,
  queryFn: () => getBoardRequest(boardId),
  refetchInterval: USE_POLLING ? POLL_MS : false,
});

  const workspaceId = data?.board.workspace;
  const { data: wsData } = useQuery({
    queryKey: ["workspace", workspaceId],
    queryFn: () => getWorkspaceRequest(workspaceId!),
    enabled: !!workspaceId,
  });

  const selectedCard = data?.cards.find((c) => c._id === selectedId) ?? null;

  const refresh = () => {
    qc.invalidateQueries({ queryKey: key });
    qc.invalidateQueries({ queryKey: ["activity", boardId] });
  };

  // ---------- Real-time (Socket.io) ----------
  useEffect(() => {
    const socket = getSocket();
    const join = () => socket.emit("board:join", boardId);
    const onUpdated = () => {
      qc.invalidateQueries({ queryKey: ["board", boardId] });
      qc.invalidateQueries({ queryKey: ["activity", boardId] });
    };

    join();
    socket.on("connect", join);
    socket.on("board:updated", onUpdated);

    return () => {
      socket.emit("board:leave", boardId);
      socket.off("connect", join);
      socket.off("board:updated", onUpdated);
    };
  }, [boardId, qc]);

  const createList = useMutation({
    mutationFn: (title: string) => createListRequest(boardId, title),
    onSuccess: () => {
      refresh();
      setNewList("");
      setAddingList(false);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const deleteList = useMutation({
    mutationFn: (listId: string) => deleteListRequest(boardId, listId),
    onSuccess: refresh,
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const createCard = useMutation({
    mutationFn: ({ listId, title }: { listId: string; title: string }) =>
      createCardRequest(boardId, listId, title),
    onSuccess: refresh,
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  // ---------- Optimistic move ----------
  const moveCard = useMutation({
    mutationFn: (v: {
      cardId: string;
      listId: string;
      prevCardId: string | null;
      nextCardId: string | null;
      position: number;
    }) =>
      moveCardRequest(boardId, v.cardId, {
        listId: v.listId,
        prevCardId: v.prevCardId,
        nextCardId: v.nextCardId,
      }),
    onMutate: async (v) => {
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<BoardData>(key);
      qc.setQueryData<BoardData>(key, (old) =>
        old
          ? {
              ...old,
              cards: old.cards.map((c) =>
                c._id === v.cardId
                  ? { ...c, list: v.listId, position: v.position }
                  : c,
              ),
            }
          : old,
      );
      return { previous };
    },
    onError: (e, _v, ctx) => {
      if (ctx?.previous) qc.setQueryData(key, ctx.previous);
      toast.error(getErrorMessage(e));
    },
    onSettled: refresh,
  });

  // كل الكروت في العمود (من غير فلترة) / الكروت الظاهرة بس
  const cardsOf = (listId: string) =>
    (data?.cards ?? [])
      .filter((c) => c.list === listId)
      .sort((a, b) => a.position - b.position);
  const visibleCardsOf = (listId: string) => cardsOf(listId).filter(matches);

  const onDragEnd = (result: DropResult) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;
    if (
      source.droppableId === destination.droppableId &&
      source.index === destination.index
    )
      return;

    // destination.index بيتحسب على الكروت الظاهرة بس، فبنترجمه للقايمة الكاملة
    const visible = visibleCardsOf(destination.droppableId).filter(
      (c) => c._id !== draggableId,
    );
    const full = cardsOf(destination.droppableId).filter(
      (c) => c._id !== draggableId,
    );

    const anchor = visible[destination.index - 1] ?? null; // آخر كارت ظاهر قبل مكان الإفلات
    const anchorIdx = anchor ? full.findIndex((c) => c._id === anchor._id) : -1;
    const prev: Card | null = anchorIdx >= 0 ? full[anchorIdx] : null;
    const next: Card | null = full[anchorIdx + 1] ?? null; // لو مفيش anchor يبقى أول كارت

    // نفس معادلة الباك إند
    const GAP = 1000;
    const position =
      prev && next
        ? (prev.position + next.position) / 2
        : prev
          ? prev.position + GAP
          : next
            ? next.position - GAP
            : GAP;

    moveCard.mutate({
      cardId: draggableId,
      listId: destination.droppableId,
      prevCardId: prev?._id ?? null,
      nextCardId: next?._id ?? null,
      position,
    });
  };

  if (isLoading)
    return <div className="h-64 animate-pulse rounded-2xl bg-white/5" />;
  if (isError || !data)
    return <p className="text-red-400">Board not found or no access.</p>;

  const shownCount = data.cards.filter(matches).length;

  return (
    <div>
      <Link
        to={`/w/${data.board.workspace}`}
        className="mb-3 inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> Back to workspace
      </Link>

      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-3xl font-extrabold text-white">
          {data.board.title}
        </h1>
        <div className="flex gap-2">
          <Link
            to={`/b/${boardId}/stats`}
            className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-300 transition hover:bg-white/5"
          >
            <BarChart3 className="h-4 w-4" /> Analytics
          </Link>
          <button
            onClick={() => setActivityOpen(true)}
            className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-300 transition hover:bg-white/5"
          >
            <History className="h-4 w-4" /> Activity
          </button>
        </div>
      </div>

      <BoardFilters
        filters={filters}
        members={wsData?.workspace.members ?? []}
        activeCount={activeCount}
        shown={shownCount}
        total={data.cards.length}
        onChange={update}
        onClear={clear}
      />

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex items-start gap-4 overflow-x-auto pb-6">
          {data.lists.map((list) => {
            const visible = visibleCardsOf(list._id);
            const total = cardsOf(list._id).length;

            return (
              <div
                key={list._id}
                className="w-72 shrink-0 rounded-2xl border border-white/10 bg-white/[0.04] p-3"
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <h3 className="text-sm font-bold text-white">
                    {list.title}{" "}
                    <span className="ml-1 text-xs font-medium text-slate-500">
                      {activeCount > 0 ? `${visible.length}/${total}` : total}
                    </span>
                  </h3>
                  <button
                    onClick={() =>
                      confirm(`Delete list "${list.title}" and its cards?`) &&
                      deleteList.mutate(list._id)
                    }
                    className="rounded p-1 text-slate-500 hover:bg-red-500/10 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <Droppable droppableId={list._id}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`min-h-10 space-y-2 rounded-xl transition ${
                        snapshot.isDraggingOver ? "bg-indigo-500/10" : ""
                      }`}
                    >
                      {visible.map((card, index) => (
                        <Draggable
                          key={card._id}
                          draggableId={card._id}
                          index={index}
                        >
                          {(p, s) => (
                            <div
                              ref={p.innerRef}
                              {...p.draggableProps}
                              {...p.dragHandleProps}
                              onClick={() => setSelectedId(card._id)}
                              className={`group cursor-pointer rounded-xl border bg-slate-900 p-3 text-sm text-slate-200 ${
                                s.isDragging
                                  ? "border-indigo-400 shadow-xl shadow-indigo-500/20"
                                  : "border-white/10 hover:border-white/25"
                              }`}
                            >
                              <p className="font-medium">{card.title}</p>

                              <div className="mt-2.5 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`h-1.5 w-8 rounded-full ${priorityColor[card.priority]}`}
                                  />
                                  {card.dueDate && (
                                    <span
                                      className={`flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs ${
                                        isOverdue(card.dueDate)
                                          ? "bg-red-500/15 text-red-400"
                                          : "bg-white/5 text-slate-400"
                                      }`}
                                    >
                                      <Calendar className="h-3 w-3" />
                                      {new Date(
                                        card.dueDate,
                                      ).toLocaleDateString(undefined, {
                                        month: "short",
                                        day: "numeric",
                                      })}
                                    </span>
                                  )}
                                </div>
                                <div className="flex -space-x-1.5">
                                  {card.assignees.slice(0, 3).map((a) => (
                                    <div
                                      key={a._id}
                                      className="rounded-full ring-2 ring-slate-900"
                                      title={a.name}
                                    >
                                      <Avatar name={a.name} size={22} />
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}

                      {activeCount > 0 && visible.length === 0 && total > 0 && (
                        <p className="px-2 py-3 text-center text-xs text-slate-600">
                          No matching cards
                        </p>
                      )}
                    </div>
                  )}
                </Droppable>

                <AddCard
                  onAdd={(title) =>
                    createCard.mutate({ listId: list._id, title })
                  }
                />
              </div>
            );
          })}

          {/* Add list */}
          <div className="w-72 shrink-0">
            {addingList ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (newList.trim()) createList.mutate(newList.trim());
                }}
                className="rounded-2xl border border-white/10 bg-white/[0.04] p-3"
              >
                <input
                  autoFocus
                  value={newList}
                  onChange={(e) => setNewList(e.target.value)}
                  placeholder="List title"
                  className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
                />
                <div className="mt-2 flex gap-2">
                  <button className="rounded-lg bg-brand-gradient px-3 py-1.5 text-sm font-semibold text-white">
                    Add list
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddingList(false)}
                    className="px-2 text-slate-400 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </form>
            ) : (
              <button
                onClick={() => setAddingList(true)}
                className="flex w-full items-center gap-2 rounded-2xl border border-dashed border-white/15 p-4 text-sm text-slate-400 transition hover:border-indigo-500/40 hover:text-white"
              >
                <Plus className="h-4 w-4" /> Add another list
              </button>
            )}
          </div>
        </div>
      </DragDropContext>

      <CardModal
        card={selectedCard}
        boardId={boardId}
        members={wsData?.workspace.members ?? []}
        onClose={() => setSelectedId(null)}
      />

      <ActivityDrawer
        boardId={boardId}
        open={activityOpen}
        onClose={() => setActivityOpen(false)}
      />
    </div>
  );
}

function AddCard({ onAdd }: { onAdd: (title: string) => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");

  if (!open)
    return (
      <button
        onClick={() => setOpen(true)}
        className="mt-2 flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-slate-400 hover:bg-white/5 hover:text-white"
      >
        <Plus className="h-4 w-4" /> Add card
      </button>
    );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) return;
        onAdd(title.trim());
        setTitle("");
      }}
      className="mt-2 space-y-2"
    >
      <textarea
        autoFocus
        rows={2}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            e.currentTarget.form?.requestSubmit();
          }
        }}
        placeholder="Card title..."
        className="w-full resize-none rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
      />
      <div className="flex items-center gap-2">
        <button className="rounded-lg bg-brand-gradient px-3 py-1.5 text-sm font-semibold text-white">
          Add
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-slate-400 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}
