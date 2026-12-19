import { useRef, useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Bot, Check, Send, Sparkles, X, AlertTriangle } from 'lucide-react';
import { applyRequest, planRequest, type Plan, type StepResult } from '@/api/assistant';
import { getErrorMessage } from '@/api/client';
import type { TFunction } from 'i18next';

type Msg =
  | { id: number; role: 'user'; text: string }
  | { id: number; role: 'bot'; text: string; plan?: Plan; state?: 'pending' | 'applying' | 'done' | 'cancelled'; results?: StepResult[] }
  | { id: number; role: 'error'; text: string };

let nextId = 1;

function describeStep(s: Plan['steps'][number], t: TFunction) {  switch (s.type) {
    case 'createWorkspace': return t('assistant.steps.createWorkspace', { name: s.name });
    case 'createBoard': return t('assistant.steps.createBoard', { title: s.title });
    case 'createList': return t('assistant.steps.createList', { title: s.title });
    case 'createCard': return t('assistant.steps.createCard', { title: s.title });
    case 'addMember': return t('assistant.steps.addMember', { email: s.email });
  }
}

export function AssistantChat() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [msgs, open]);

  const patch = (id: number, p: Partial<Extract<Msg, { role: 'bot' }>>) =>
    setMsgs((m) => m.map((x) => (x.id === id && x.role === 'bot' ? { ...x, ...p } : x)));

  const send = async () => {
    const text = input.trim();
    if (!text || busy) return;
    setInput('');
    setBusy(true);
    setMsgs((m) => [...m, { id: nextId++, role: 'user', text }]);
    try {
      const plan = await planRequest(text);
      setMsgs((m) => [
        ...m,
        { id: nextId++, role: 'bot', text: plan.reply, plan: plan.steps.length ? plan : undefined, state: plan.steps.length ? 'pending' : undefined },
      ]);
    } catch (e) {
      setMsgs((m) => [...m, { id: nextId++, role: 'error', text: getErrorMessage(e) }]);
    } finally {
      setBusy(false);
    }
  };

  const apply = async (msg: Extract<Msg, { role: 'bot' }>) => {
    if (!msg.plan) return;
    patch(msg.id, { state: 'applying' });
    try {
      const results = await applyRequest(msg.plan.steps);
      patch(msg.id, { state: 'done', results });
      qc.invalidateQueries({ queryKey: ['workspaces'] });
      qc.invalidateQueries({ queryKey: ['workspace'] });
      qc.invalidateQueries({ queryKey: ['boards'] });
      qc.invalidateQueries({ queryKey: ['board'] });
    } catch (e) {
      patch(msg.id, { state: 'pending' });
      setMsgs((m) => [...m, { id: nextId++, role: 'error', text: getErrorMessage(e) }]);
    }
  };

  const errorLabel = (r: StepResult) =>
    r.error === 'not_registered' ? t('assistant.notRegistered') : r.error;

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-5 end-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-brand-gradient text-white shadow-xl shadow-indigo-500/30 transition hover:scale-105"
        title={t('assistant.title')}
      >
        {open ? <X className="h-6 w-6" /> : <Sparkles className="h-6 w-6" />}
      </button>

      {open && (
        <div className="fixed bottom-24 end-5 z-40 flex h-[32rem] w-[calc(100vw-2.5rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-900 shadow-2xl">
          <div className="flex items-center gap-2 border-b border-white/10 p-4">
            <Bot className="h-5 w-5 text-indigo-400" />
            <h2 className="font-bold text-white">{t('assistant.title')}</h2>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {msgs.length === 0 && (
              <div className="space-y-2 text-sm text-slate-400">
                <p>{t('assistant.intro')}</p>
                <p className="rounded-xl bg-white/5 p-3 text-slate-300">{t('assistant.example')}</p>
              </div>
            )}

            {msgs.map((m) => {
              if (m.role === 'user')
                return (
                  <div key={m.id} className="flex justify-end">
                    <p className="max-w-[85%] rounded-2xl bg-brand-gradient px-3.5 py-2 text-sm text-white">{m.text}</p>
                  </div>
                );
              if (m.role === 'error')
                return (
                  <p key={m.id} className="flex items-start gap-2 rounded-xl bg-red-500/10 p-3 text-sm text-red-400">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {m.text}
                  </p>
                );
              return (
                <div key={m.id} className="space-y-2">
                  <p className="max-w-[90%] rounded-2xl bg-white/5 px-3.5 py-2 text-sm text-slate-200">{m.text}</p>

                  {m.plan && m.state !== 'done' && m.state !== 'cancelled' && (
                    <div className="rounded-xl border border-white/10 p-3">
                      <p className="mb-2 text-xs font-semibold uppercase text-slate-500">{t('assistant.plan')}</p>
                      <ul className="space-y-1 text-sm text-slate-300">
                        {m.plan.steps.map((s, i) => (
                          <li key={i} className="flex gap-2">
                            <span className="text-indigo-400">•</span> {describeStep(s, t)}
                          </li>
                        ))}
                      </ul>
                      <div className="mt-3 flex gap-2">
                        <button
                          onClick={() => apply(m)}
                          disabled={m.state === 'applying'}
                          className="flex-1 rounded-lg bg-brand-gradient py-2 text-sm font-semibold text-white disabled:opacity-50"
                        >
                          {m.state === 'applying' ? t('assistant.applying') : t('assistant.apply')}
                        </button>
                        <button
                          onClick={() => patch(m.id, { state: 'cancelled' })}
                          disabled={m.state === 'applying'}
                          className="rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-400 hover:bg-white/5"
                        >
                          {t('common.cancel')}
                        </button>
                      </div>
                    </div>
                  )}

                  {m.state === 'cancelled' && <p className="text-xs text-slate-500">{t('assistant.cancelled')}</p>}

                  {m.results && (
                    <ul className="space-y-1 rounded-xl border border-white/10 p-3 text-sm">
                      {m.results.map((r, i) => (
                        <li key={i} className={`flex items-start gap-2 ${r.ok ? 'text-emerald-400' : 'text-amber-400'}`}>
                          {r.ok ? <Check className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
                          <span>
                            {r.label}
                            {!r.ok && <span className="text-slate-400"> — {errorLabel(r)}</span>}
                            {r.note === 'already_member' && <span className="text-slate-400"> — {t('assistant.alreadyMember')}</span>}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
            {busy && <p className="text-sm text-slate-500">{t('assistant.thinking')}</p>}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="flex gap-2 border-t border-white/10 p-3"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={2000}
              placeholder={t('assistant.placeholder')}
              className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/60"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-gradient text-white disabled:opacity-50"
            >
              <Send className="h-4 w-4 rtl:rotate-180" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}