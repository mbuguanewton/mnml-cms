'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowUpIcon, HistoryIcon, PaperclipIcon, PlusIcon, SparklesIcon, SquareIcon, Trash2Icon, Undo2Icon, XIcon } from 'lucide-react';
import { Button } from '../ui/button.js';
import { buttonVariants } from '../ui/button-variants.js';
import { Menu } from '../ui/menu.js';
import { useAdmin } from '../shell/context.js';
import { useAssistant } from './assistant-context.js';
import { Markdown } from './markdown.js';
import { isWanted, useAssistantOpen, writeOpen } from './open-state.js';
import { useAssistantChat, type ChatMessage, type HistorySource } from './use-assistant-chat.js';

const ENTRY_STARTERS = ['Summarize this entry', 'Suggest a better title', 'Fill in the empty fields'];
const SITE_STARTERS = ['What does the site say about…?', 'Which entries are about…?'];

/**
 * The FAB and the chat panel on the right. Mounted by the admin only when `ai` is set. Open or closed comes from the
 * URL. It is one conversation for the whole admin: moving to another page keeps it, and the open entry is an optional
 * attachment to the questions.
 */
export function Assistant({ name = 'Assistant', history = 'browser' }: { name?: string; history?: HistorySource }) {
  const a = useAssistant();
  const { inUrl, open } = useAssistantOpen();
  // Another page, or a link that dropped the query: put it back in the address.
  useEffect(() => {
    if (isWanted() && !inUrl) writeOpen(true);
  }, [inUrl]);
  return a ? <Panel a={a} name={name} history={history} open={open} setOpen={writeOpen} /> : null;
}

type PanelProps = {
  a: NonNullable<ReturnType<typeof useAssistant>>;
  name: string;
  history: HistorySource;
  open: boolean;
  setOpen: (open: boolean) => void;
};

function Panel({ a, name, history, open, setOpen }: PanelProps) {
  const { apiPath } = useAdmin();
  const panelId = useId();
  const fab = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const chat = useAssistantChat(apiPath, a.target, history);
  const [draft, setDraft] = useState('');
  // The open entry goes along with a question while it is attached. Opening another entry attaches that one.
  const [attached, setAttached] = useState(true);
  const pageId = a.page?.id ?? null;
  const [seen, setSeen] = useState(pageId);
  if (seen !== pageId) {
    setSeen(pageId);
    setAttached(true);
  }
  const attach = !!a.page && attached;

  // Focus the box on open, and give focus back to the FAB on close.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open) input.current?.focus();
    else if (wasOpen.current) fab.current?.focus();
    wasOpen.current = open;
  }, [open]);

  // Keep the newest words in view.
  useEffect(() => {
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chat.messages]);

  const starters = attach ? ENTRY_STARTERS : SITE_STARTERS;

  const submit = (text = draft) => {
    if (!text.trim() || chat.busy) return;
    setDraft('');
    void chat.send(text, attach);
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <>
      {!open && (
        <button
          ref={fab}
          type="button"
          aria-label={`Open ${name}`}
          aria-expanded={false}
          aria-controls={panelId}
          onClick={() => setOpen(true)}
          className="mnml-state fixed right-4 bottom-4 z-40 flex size-12 cursor-pointer items-center justify-center rounded-full bg-mnml-primary text-mnml-on-primary shadow-lg outline-none focus-visible:ring-2 focus-visible:ring-mnml-primary focus-visible:ring-offset-2 print:hidden [&_svg]:size-5"
        >
          <SparklesIcon aria-hidden />
        </button>
      )}
      <aside
        id={panelId}
        aria-label={name}
        hidden={!open}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
        // A column of the admin layout, beside the page, so opening it pushes the page over. On a phone there is no room to
        // share: it covers the page.
        className="mnml-root flex flex-col border-l border-mnml-line bg-mnml-panel text-sm text-mnml-text [font-family:ui-sans-serif,system-ui,sans-serif] max-md:fixed max-md:inset-0 max-md:z-40 md:sticky md:top-0 md:h-dvh md:w-[26rem] md:shrink-0 print:hidden"
      >
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-mnml-line px-4">
          <SparklesIcon aria-hidden className="size-4 text-mnml-text-mute" />
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-medium">{name}</h2>
            <p className="truncate text-xs text-mnml-text-mute">{attach ? `Looking at ${a.page?.label}` : 'Looking at the whole site'}</p>
          </div>
          {chat.chats.length > 0 && (
            <Menu
              label="Earlier chats"
              className={buttonVariants({ variant: 'ghost', size: 'sm' })}
              trigger={
                <>
                  <HistoryIcon aria-hidden />
                  History
                </>
              }
              items={[
                ...chat.chats.map((c) => ({ id: c.id, label: c.title, checked: c.id === chat.chatId, onSelect: () => chat.open(c.id) })),
                ...(chat.canDelete && chat.chats.some((c) => c.id === chat.chatId)
                  ? [{ id: 'delete-chat', label: 'Delete this chat', icon: <Trash2Icon aria-hidden />, danger: true, onSelect: () => chat.remove(chat.chatId) }]
                  : []),
              ]}
            />
          )}
          <Button variant="ghost" size="icon-sm" aria-label={`Close ${name}`} onClick={() => setOpen(false)}>
            <XIcon aria-hidden />
          </Button>
        </header>

        <div ref={log} role="log" aria-live="polite" aria-label="Conversation" className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4">
          {chat.messages.length === 0 ? (
            <div className="flex flex-col gap-3 text-mnml-text-soft">
              <p>
                Ask about your content, or ask me to write it.{' '}
                {attach
                  ? 'What I write goes into the form as an unsaved edit, so you can review it. Nothing is published.'
                  : a.page
                    ? 'The open entry is not attached, so I answer from the whole site.'
                    : 'Open an entry to have me fill it in.'}
              </p>
              <div className="flex flex-wrap gap-2">
                {starters.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className="mnml-state cursor-pointer rounded-full border border-mnml-line px-3 py-1 text-xs text-mnml-text-soft hover:bg-mnml-surface"
                    onClick={() => (s.endsWith('…?') ? (setDraft(s.replace('…?', ' ')), input.current?.focus()) : submit(s))}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            chat.messages.map((m) => <Message key={m.id} m={m} busy={chat.busy} onUndo={(fillId) => chat.undo(m.id, fillId)} />)
          )}
        </div>

        <form
          className="p-3"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div className="flex flex-col rounded-[22px] border border-mnml-line bg-mnml-bg transition-colors focus-within:border-mnml-primary">
            {a.page && (
              <div className="flex px-3 pt-3">
                <button
                  type="button"
                  aria-pressed={attach}
                  aria-label={attach ? `Detach ${a.page.label}` : `Attach ${a.page.label}`}
                  onClick={() => setAttached(!attach)}
                  className={`mnml-state flex max-w-full cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs outline-none focus-visible:ring-2 focus-visible:ring-mnml-primary [&_svg]:size-3.5 ${
                    attach ? 'border-mnml-line bg-mnml-surface text-mnml-text' : 'border-dashed border-mnml-line text-mnml-text-mute'
                  }`}
                >
                  <PaperclipIcon aria-hidden />
                  <span className="truncate">{a.page.label}</span>
                  {attach && <XIcon aria-hidden className="shrink-0" />}
                </button>
              </div>
            )}
            <textarea
              ref={input}
              value={draft}
              rows={3}
              aria-label={`Message ${name}`}
              placeholder="Ask or write something…"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onKey}
              className="max-h-48 min-h-20 w-full resize-none bg-transparent px-4 pt-3.5 pb-1 text-sm outline-none placeholder:text-mnml-text-mute"
            />
            <div className="flex items-center justify-between gap-2 px-2.5 pb-2.5">
              <button
                type="button"
                disabled={chat.messages.length === 0}
                onClick={chat.clear}
                className="mnml-state flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-mnml-line bg-mnml-bg px-3.5 text-xs text-mnml-text outline-none hover:bg-mnml-surface focus-visible:ring-2 focus-visible:ring-mnml-primary disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4"
              >
                <PlusIcon aria-hidden />
                New chat
              </button>
              {chat.busy ? (
                <button
                  type="button"
                  aria-label="Stop"
                  onClick={chat.stop}
                  className="mnml-state flex size-9 cursor-pointer items-center justify-center rounded-full bg-mnml-primary text-mnml-on-primary outline-none focus-visible:ring-2 focus-visible:ring-mnml-primary focus-visible:ring-offset-2 [&_svg]:size-3.5 [&_svg]:fill-current"
                >
                  <SquareIcon aria-hidden />
                </button>
              ) : (
                <button
                  type="submit"
                  aria-label="Send"
                  disabled={!draft.trim()}
                  className="mnml-state flex size-9 cursor-pointer items-center justify-center rounded-full bg-mnml-primary text-mnml-on-primary outline-none focus-visible:ring-2 focus-visible:ring-mnml-primary focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4"
                >
                  <ArrowUpIcon aria-hidden />
                </button>
              )}
            </div>
          </div>
        </form>
      </aside>
    </>
  );
}

function Message({ m, busy, onUndo }: { m: ChatMessage; busy: boolean; onUndo: (fillId: number) => void }) {
  const { adminPath } = useAdmin();
  if (m.role === 'user') {
    return <p className="ml-8 self-end rounded-[8px] bg-mnml-surface px-3 py-2 whitespace-pre-wrap">{m.text}</p>;
  }
  return (
    <div className="flex flex-col gap-2">
      {m.text && <Markdown text={m.text} />}
      {m.status && <p className="text-xs text-mnml-text-mute">{m.status}</p>}
      {!m.text && !m.status && !m.error && busy && m.fills.length === 0 && !m.saved?.length && <p className="text-xs text-mnml-text-mute">Thinking…</p>}
      {m.saved?.map((n, i) => (
        <p key={i} className="rounded-[6px] border border-mnml-line px-3 py-2 text-xs">
          {n.created ? 'Draft created' : 'Draft saved'}:{' '}
          <a className="font-medium underline" href={`${adminPath}/${n.key}${n.slug ? `/${n.slug}` : ''}`}>
            {n.key}
            {n.slug ? `/${n.slug}` : ''}
          </a>
        </p>
      ))}
      {m.fills.map((f) => (
        <div key={f.id} className="flex flex-col gap-1 rounded-[6px] border border-mnml-line px-3 py-2 text-xs">
          <div className={`flex items-center gap-2 ${f.keys.length === 0 ? 'hidden' : ''}`}>
            <p className="min-w-0 flex-1">
              {f.undone ? 'Put back' : 'Filled'}: <span className="font-medium">{f.keys.join(', ')}</span>
              {!f.undone && f.before && <span className="text-mnml-text-mute"> (unsaved in the form)</span>}
            </p>
            {!f.undone && f.before && (
              <Button variant="ghost" size="sm" onClick={() => onUndo(f.id)}>
                <Undo2Icon aria-hidden />
                Undo
              </Button>
            )}
          </div>
          {Object.keys(f.dropped).length > 0 && (
            <p className="text-mnml-text-mute">
              Left out:{' '}
              {Object.entries(f.dropped)
                .map(([k, why]) => `${k} (${why})`)
                .join('; ')}
            </p>
          )}
        </div>
      ))}
      {m.error && (
        <p role="alert" className="text-xs text-mnml-danger">
          {m.error}
        </p>
      )}
    </div>
  );
}
