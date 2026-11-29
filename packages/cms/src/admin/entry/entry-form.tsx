'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { EyeIcon, FileXIcon, HistoryIcon, Undo2Icon } from 'lucide-react';
import { isVisible, slugify, type Collection, type Fields, type Singleton } from '../../schema/define.js';
import type { AutosaveResult, EntryInput, EntryStatus, SaveAction, SaveResult } from '../../api.js';
import { ActionMenu, MenuItem } from '../shell/action-menu.js';
import { Button } from '../ui/button.js';
import { Input } from '../ui/input.js';
import { Tooltip } from '../ui/tooltip.js';
import { useAdmin } from '../shell/context.js';
import { FieldRenderer, RefOptionsProvider, RowErrorsContext, type RefOptions } from './fields.js';
import { remapRowErrors } from './sortable.js';
import { MismatchBanner, MismatchContext } from './mismatch-panel.js';
import { fieldLabelAt, setIn, type Mismatch } from '../../schema/fit.js';
import { EntryContext } from './entry-context.js';
import { useAssistantTarget } from '../assistant/assistant-context.js';
import { LivePreview } from './live-preview.js';
import { ActivityDialog } from './activity-dialog.js';
import { AdminHeader, type Crumb } from '../shell/header.js';
import { StatusDot, dotLabels } from './status-dot.js';
import { bodyClass, labelClass } from '../ui/styles.js';

type Props = {
  schemaKey: string;
  /** The singleton or collection definition (plain data, passed from the server). */
  schema: Singleton | Collection;
  initial: Record<string, unknown>;
  /** Collections only. Absent on create; locked once the entry exists. */
  slug?: string;
  notice?: string;
  crumbs: Crumb[];
  /** Collections only: the saved status of an existing entry. */
  status?: EntryStatus;
  /** The entry has autosaved changes that aren't live yet. */
  hasPending?: boolean;
  /** Fingerprint of the stored entry, sent with every autosave so a change made elsewhere is noticed. */
  rev?: string;
  /** Read-only derived values (already formatted), shown after the field named in `after`, else at the end. */
  derived?: { key: string; label: string; after?: string; value: string }[];
  /** Entries the `reference` fields can pick from, by collection key. */
  refOptions?: RefOptions;
  /** Extra items for the header's "more" menu (use MenuItem / menuItemClass). */
  actions?: React.ReactNode;
  /** Shown under the header, e.g. an agent's request waiting for approval. */
  banner?: React.ReactNode;
  /** Stored values that don't fit their field (the config changed): set aside, and settled by the editor before saving. */
  mismatches?: Mismatch[];
  /** Which version they are in, for the banner: 'draft' or 'published version'. */
  mismatchVersion?: string;
};

export function EntryForm({
  schemaKey,
  schema: def,
  initial,
  slug: existingSlug,
  notice,
  crumbs,
  status: savedStatus,
  hasPending = false,
  rev: initialRev = '',
  derived = [],
  refOptions = {},
  actions,
  banner,
  mismatches = [],
  mismatchVersion = 'entry',
}: Props) {
  const { post, confirm, toast } = useAdmin();
  const router = useRouter();
  const fields: Fields = def.fields;
  const mode: 'create' | 'update' = def.kind === 'collection' && !existingSlug ? 'create' : 'update';
  const isCollection = def.kind === 'collection';
  const [status, setStatus] = useState<EntryStatus>(savedStatus ?? 'draft');
  const [changes, setChanges] = useState(hasPending);
  const [data, setData] = useState(initial);
  const [slug, setSlug] = useState(existingSlug ?? '');
  const [slugEdited, setSlugEdited] = useState(false);
  const [result, setResult] = useState<SaveResult | null>(null);
  // Stored values that don't fit their field are shown as cards until each is settled. The form holds the field's empty
  // value meanwhile, so nothing is saved over them: autosave and Publish wait.
  const [unsettled, setUnsettled] = useState(() => Object.fromEntries(mismatches.map((m) => [m.path, m])));
  const [settled, setSettled] = useState(0);
  const blocked = Object.keys(unsettled).length;
  const resolve = (path: string, use?: { value: unknown }) => {
    if (use) setData((d) => setIn(d, path, use.value) as typeof d);
    setUnsettled(({ [path]: _gone, ...rest }) => rest);
    setSettled((n) => n + 1);
  };
  // A notice from the page (e.g. "Created" after the redirect) shows once.
  const noticed = useRef(false);
  useEffect(() => {
    if (!notice || noticed.current) return;
    noticed.current = true;
    toast({ title: notice, tone: 'success' });
  }, [notice, toast]);
  const [pending, startTransition] = useTransition();
  const errors = result && !result.ok ? result.errors : {};
  // Errors are keyed by row index: when a list's rows move or go, they move with them.
  const rowsChanged = (prefix: string, map: (i: number) => number | null) => {
    setResult((r) => (r && !r.ok ? { ...r, errors: remapRowErrors(r.errors, prefix, map) } : r));
    // The cards of unsettled values follow their rows, and go with a row that is removed.
    setUnsettled((u) => Object.fromEntries(Object.entries(remapRowErrors(u, prefix, map)).map(([path, m]) => [path, { ...m, path }])));
  };

  // Like Sanity's field groups: an "All fields" tab, plus one tab per `group` field that shows only
  // that group. Fields outside any group are under "General". No tab bar without a group.
  const groupKeys = Object.entries(fields)
    .filter(([, f]) => f.type === 'group' && isVisible(f, data))
    .map(([k]) => k);
  const hasLoose = Object.values(fields).some((f) => f.type !== 'group' && isVisible(f, data));
  const tabs =
    groupKeys.length === 0
      ? []
      : [
          { id: ALL, label: 'All fields' },
          ...(hasLoose ? [{ id: GENERAL, label: 'General' }] : []),
          ...groupKeys.map((k) => ({ id: k, label: fields[k].label })),
        ];
  const [pickedTab, setTab] = useState(ALL);
  // The picked tab can vanish when its group is hidden by a showIf.
  const tab = tabs.some((t) => t.id === pickedTab) ? pickedTab : ALL;
  // The tab an error lives in, so a hidden one can be flagged and opened.
  const tabOf = (errorPath: string) => {
    const top = errorPath.split('.')[0];
    return groupKeys.includes(top) ? top : GENERAL;
  };
  const errorTabs = new Set(Object.keys(errors).map(tabOf));
  const inTab = (key: string) => tab === ALL || (fields[key].type === 'group' ? tab === key : tab === GENERAL);

  const set = (key: string, value: unknown) => {
    setData((d) => ({ ...d, [key]: value }));
    // Derive the slug from the title until the editor types their own.
    if (mode === 'create' && def.kind === 'collection' && key === def.titleField && !slugEdited) setSlug(slugify(String(value)));
  };

  // Dirty = differs from what was last loaded or saved. Save stays disabled until then.
  const snapshot = () => JSON.stringify([data, slug, settled]);
  const [baseline, setBaseline] = useState(snapshot);
  const dirty = snapshot() !== baseline;

  // The assistant reads this form and can fill it. `apply` returns what the fields held before, for its Undo. A filled
  // field is remounted (its key changes), because editors like the rich text one only read their value when they mount.
  const [filled, setFilled] = useState<Record<string, number>>({});
  // The values as they stand after the fills so far, even before React has re-rendered: a second fill in the same
  // answer must see the first one's values as its `before`.
  const latest = useRef(data as Record<string, unknown>);
  useEffect(() => {
    latest.current = data as Record<string, unknown>;
  });
  useAssistantTarget(
    {
      key: schemaKey,
      slug: existingSlug,
      values: data,
      apply: (values) => {
        const before = Object.fromEntries(Object.keys(values).map((k) => [k, latest.current[k]]));
        latest.current = { ...latest.current, ...values };
        for (const [k, v] of Object.entries(values)) set(k, v);
        setFilled((f) => ({ ...f, ...Object.fromEntries(Object.keys(values).map((k) => [k, (f[k] ?? 0) + 1])) }));
        return before;
      },
    },
    existingSlug ? `${def.label}: ${existingSlug}` : def.label,
  );

  // Collections autosave once they exist, and so do singletons that opt in with `drafts`. Publish makes the draft live.
  const draftable = isCollection || (def.kind === 'singleton' && !!def.drafts);
  const autosave = draftable && mode === 'update';
  const [rev, setRev] = useState(initialRev);
  type Auto = { kind: 'idle' | 'saving' | 'saved' } | { kind: 'paused' | 'conflict' | 'error'; message: string };
  const [auto, setAuto] = useState<Auto>({ kind: 'idle' });
  // Bumped after each autosave, so the live preview reloads.
  const [version, setVersion] = useState(0);
  // The form state that last failed to save; not retried until it changes.
  const failed = useRef<string | null>(null);
  const current = snapshot();
  const unsaved = autosave && current !== baseline;

  useEffect(() => {
    if (!autosave || blocked > 0 || auto.kind === 'saving' || auto.kind === 'conflict' || current === baseline || current === failed.current) return;
    const t = setTimeout(async () => {
      setAuto({ kind: 'saving' });
      try {
        const r = await post<AutosaveResult>('autosave', { ...input(), rev });
        if (r.ok) {
          failed.current = null;
          setBaseline(current);
          setRev(r.rev);
          setChanges(r.changes);
          setVersion((n) => n + 1);
          setAuto({ kind: 'saved' });
        } else if (r.conflict) {
          setAuto({ kind: 'conflict', message: r.message });
          toast({ title: 'Not saved', description: r.message, tone: 'danger', duration: 0 });
        } else {
          // Incomplete or invalid: keep editing, nothing is saved until it is valid.
          failed.current = current;
          const [path, msg] = Object.entries(r.errors)[0] ?? [];
          setAuto({ kind: 'paused', message: path ? `${path.startsWith('$') ? path.slice(1) : fieldLabelAt(fields, path, data)}: ${msg}` : r.message });
        }
      } catch (e) {
        failed.current = current;
        setAuto({ kind: 'error', message: `Couldn't save: ${(e as Error).message}` });
        toast({ title: "Couldn't save", description: (e as Error).message, tone: 'danger' });
      }
    }, AUTOSAVE_MS);
    return () => clearTimeout(t);
    // `input` and `post` are recreated every render; the edit itself (`current`) is what should restart the timer.
    // oxlint-disable-next-line react/exhaustive-deps
  }, [autosave, blocked, auto.kind, current, baseline, rev]);

  // Edits that aren't saved yet are lost on leaving.
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsaved]);

  const input = (): EntryInput => ({ key: schemaKey, slug: def.kind === 'collection' ? slug : undefined, mode, data });
  const [activityOpen, setActivityOpen] = useState(false);
  const canPreview = def.preview !== undefined && def.preview !== false;
  const [previewHidden, setPreviewHidden] = useState(false);
  const [areaRef, room] = useWidth<HTMLDivElement>();
  const wide = room >= PREVIEW_ROOM;
  const showPreview = canPreview && wide && !previewHidden;

  // A singleton is always live; a collection entry is once it has been published.
  const published = isCollection ? mode === 'update' && status === 'published' : true;
  // Existing entries autosave, so Publish makes the form the live version and Unpublish takes it down.
  // A new entry has nothing to autosave into yet: Create draft stores it off the site. A singleton without
  // `drafts` just saves (publishes).
  const save = (action: SaveAction) => {
    if (blocked > 0) return;
    const sent = snapshot();
    startTransition(async () => {
      const r = await post<SaveResult>('save', { ...input(), action: isCollection ? action : undefined });
      if (r.ok && r.redirect) {
        router.push(r.redirect);
        return;
      }
      setResult(r);
      toast({ title: r.message, tone: r.ok ? 'success' : 'danger' });
      if (!r.ok && tab !== ALL) {
        // Don't leave the editor on a tab that hides the problem.
        const bad = Object.keys(r.errors).map(tabOf);
        if (!bad.includes(tab)) setTab(bad[0] ?? ALL);
      }
      if (r.ok) {
        setBaseline(sent);
        failed.current = null;
        setAuto({ kind: 'idle' });
        if (r.rev) setRev(r.rev);
        if (action === 'publish') {
          setStatus('published');
          setChanges(false);
        } else if (action === 'unpublish') {
          setStatus('draft');
          setChanges(false);
        } else if (published) setChanges(true);
        router.refresh();
      }
    });
  };
  const dotState = status === 'draft' ? 'draft' : changes ? 'changes' : 'published';
  // Publish appears once there is something to publish; a saved draft can always be published.
  const showPublish = draftable && (!published || dirty || changes);
  const canPublish = dirty || changes || (isCollection && mode === 'update' && status === 'draft');
  const discard = async () => {
    const ok = await confirm({
      title: 'Discard changes?',
      description: 'The unpublished changes are deleted and the live version comes back.',
      confirmLabel: 'Discard',
      danger: true,
    });
    if (!ok) return;
    const r = await post<{ ok: boolean }>('discard', { key: schemaKey, slug: def.kind === 'collection' ? slug : undefined });
    if (r.ok) window.location.reload();
  };
  // Autosave progress in the header. Manual saves, conflicts and errors are toasts; the reason a save is paused
  // stays here (in full on wide screens) since it lasts until the form is fixed.
  const waiting = `Resolve ${blocked === 1 ? '1 field' : `${blocked} fields`} first`;
  const note =
    blocked > 0
      ? { ok: false, short: 'Resolve fields', text: waiting }
      : !autosave
        ? null
        : 'message' in auto
          ? { ok: false, short: 'Not saved', text: auto.kind === 'paused' ? `Not saved: ${auto.message}` : 'Not saved' }
          : auto.kind === 'idle'
            ? null
            : { ok: true, short: auto.kind === 'saving' ? 'Saving…' : 'Saved', text: auto.kind === 'saving' ? 'Saving…' : 'Saved' };
  // For the fullscreen editor's header: the entry's title and save state.
  const statusText = note?.short ?? (isCollection && mode === 'update' ? dotLabels[dotState] : null);
  const entryInfo = {
    title: def.kind === 'collection' ? (typeof data[def.titleField] === 'string' ? (data[def.titleField] as string) : '') : def.label,
    status: (
      <span role="status" className={`flex shrink-0 items-center gap-1.5 text-sm ${note && !note.ok ? 'text-mnml-danger' : 'text-mnml-text-soft'}`}>
        {isCollection && mode === 'update' && <StatusDot state={dotState} />}
        {statusText}
      </span>
    ),
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pending || blocked > 0) return;
    if (showPublish ? canPublish : dirty) save(showPublish || !isCollection ? 'publish' : 'draft');
  };

  const slugField = def.kind === 'collection' && (
    <div className="flex flex-col gap-1.5">
      <label htmlFor="f-slug" className={labelClass}>
        Slug
      </label>
      <p className="-mt-1 text-mnml-text-mute">
        {mode === 'update' ? 'The URL is fixed once an entry is created.' : 'Used in the URL. Filled in from the title.'}
      </p>
      <Input
        id="f-slug"
        className="[font-family:ui-monospace,monospace] text-xs read-only:bg-mnml-panel read-only:text-mnml-text-soft"
        invalid={!!errors.$slug}
        value={slug}
        readOnly={mode === 'update'}
        onChange={(v) => {
          setSlugEdited(true);
          setSlug(v);
        }}
      />
      {errors.$slug && <p className="text-mnml-danger">{errors.$slug}</p>}
    </div>
  );

  return (
    <RefOptionsProvider value={refOptions}>
      <RowErrorsContext value={rowsChanged}>
        <MismatchContext value={{ open: unsettled, resolve }}>
          <EntryContext value={entryInfo}>
            <form onSubmit={submit} className="flex flex-1 flex-col">
              <AdminHeader crumbs={crumbs}>
                {isCollection && mode === 'update' && (
                  <Tooltip content={dotLabels[dotState]} side="bottom">
                    <StatusDot state={dotState} focusable className="mx-1" />
                  </Tooltip>
                )}
                <span role="status" className={`min-w-0 truncate text-sm ${note?.ok ? 'text-mnml-text-soft' : 'text-mnml-danger'}`}>
                  {note && (
                    <>
                      <span className="sm:hidden">{note.short}</span>
                      <span className="max-sm:hidden">{note.text}</span>
                    </>
                  )}
                </span>
                {canPreview && (
                  <Button
                    type="button"
                    variant={showPreview ? 'secondary' : 'outline'}
                    aria-pressed={showPreview}
                    className="max-lg:hidden"
                    onClick={() => setPreviewHidden(showPreview)}
                  >
                    <EyeIcon /> Preview
                  </Button>
                )}
                {draftable ? (
                  <>
                    {!autosave && (
                      <Button type="button" variant="outline" disabled={pending || blocked > 0 || !dirty} onClick={() => save('draft')}>
                        Create draft
                      </Button>
                    )}
                    {showPublish && (
                      <Button type="submit" disabled={pending || blocked > 0 || auto.kind === 'saving' || !canPublish} className="px-4">
                        {pending ? 'Saving…' : 'Publish'}
                      </Button>
                    )}
                  </>
                ) : (
                  <Button type="submit" disabled={pending || blocked > 0 || !dirty} className="px-4">
                    {pending ? 'Saving…' : 'Save'}
                  </Button>
                )}
                {(mode === 'update' || (autosave && published && changes) || actions) && (
                  <ActionMenu>
                    {autosave && published && changes && (
                      <MenuItem disabled={pending} onClick={discard}>
                        <Undo2Icon /> Discard changes
                      </MenuItem>
                    )}
                    {isCollection && published && (
                      <MenuItem disabled={pending} onClick={() => save('unpublish')}>
                        <FileXIcon /> Unpublish
                      </MenuItem>
                    )}
                    {mode === 'update' && (
                      <MenuItem onClick={() => setActivityOpen(true)}>
                        <HistoryIcon /> Activity
                      </MenuItem>
                    )}
                    {actions}
                  </ActionMenu>
                )}
              </AdminHeader>
              {banner}
              {activityOpen && <ActivityDialog schemaKey={schemaKey} slug={existingSlug} onClose={() => setActivityOpen(false)} />}
              <MismatchBanner items={Object.values(unsettled)} version={mismatchVersion} />
              <div ref={areaRef} className="flex flex-1">
                <div className={showPreview ? 'w-[min(36rem,45%)] shrink-0' : 'w-full'}>
                  <div className={`${bodyClass} flex flex-col gap-6`}>
                    {tabs.length > 0 && (
                      <div className="sticky top-14 z-10 -mx-6 border-b border-mnml-line bg-mnml-bg/90 px-6 py-3 backdrop-blur">
                        <div
                          role="tablist"
                          aria-label="Field groups"
                          className="flex gap-1 overflow-x-auto"
                          onKeyDown={(e) => {
                            const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
                            if (!step) return;
                            e.preventDefault();
                            const next = tabs[(tabs.findIndex((t) => t.id === tab) + step + tabs.length) % tabs.length];
                            setTab(next.id);
                            e.currentTarget.querySelector<HTMLElement>(`[data-tab="${CSS.escape(next.id)}"]`)?.focus();
                          }}
                        >
                          {tabs.map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              role="tab"
                              data-tab={t.id}
                              aria-selected={tab === t.id}
                              tabIndex={tab === t.id ? 0 : -1}
                              onClick={() => setTab(t.id)}
                              className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-mnml-primary/40 ${
                                tab === t.id ? 'bg-mnml-primary text-mnml-on-primary' : 'mnml-state text-mnml-text-soft'
                              }`}
                            >
                              {t.label}
                              {errorTabs.has(t.id) && (
                                <span role="img" aria-label="Has errors" className="size-1.5 rounded-full bg-mnml-danger ring-2 ring-mnml-bg/60" />
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {Object.entries(fields)
                      .filter(([k]) => inTab(k))
                      .map(([k, f]) => (
                        <div key={`${k}:${filled[k] ?? 0}`} className="contents">
                          <FieldRenderer field={f} value={data[k]} onChange={(v) => set(k, v)} path={k} errors={errors} siblings={data} />
                          {def.kind === 'collection' && k === def.titleField && slugField}
                          {derived
                            .filter((d) => d.after === k)
                            .map((d) => (
                              <DerivedRow key={d.key} label={d.label} value={d.value} />
                            ))}
                        </div>
                      ))}
                    {(tab === ALL || tab === GENERAL) &&
                      derived.filter((d) => !d.after || !(d.after in fields)).map((d) => <DerivedRow key={d.key} label={d.label} value={d.value} />)}
                  </div>
                </div>
                {showPreview && (
                  <div className="sticky top-14 flex h-[calc(100dvh-3.5rem)] min-w-0 flex-1">
                    <LivePreview
                      input={input()}
                      onClose={() => setPreviewHidden(true)}
                      autosaveVersion={autosave ? version : undefined}
                      pausedMessage={autosave && auto.kind === 'paused' ? auto.message : undefined}
                    />
                  </div>
                )}
              </div>
            </form>
          </EntryContext>
        </MismatchContext>
      </RowErrorsContext>
    </RefOptionsProvider>
  );
}

const ALL = '$all';
// How long to wait after the last edit before autosaving.
const AUTOSAVE_MS = 1500;
const GENERAL = '$general';

/** A computed value, in the same place and shape as a field but not editable. */
function DerivedRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className={labelClass}>
        {label}
        <span className="ml-2 rounded-full bg-mnml-surface px-2 py-0.5 text-xs font-normal text-mnml-text-mute">Computed</span>
      </span>
      <output className="rounded-[6px] border border-dashed border-mnml-line bg-mnml-panel px-3 py-1.5 text-mnml-text-soft">{value}</output>
    </div>
  );
}

// The preview pane needs room beside the form: measured on the area it shares with the form (the window minus the
// sidebar and the assistant's panel), not on the window. Below this it is never mounted.
const PREVIEW_ROOM = 760;

/** A ref for an element and its current width (0 until it is measured in the browser). */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}
