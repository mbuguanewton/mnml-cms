'use client';

import { useEffect, useState } from 'react';
import { ArrowUpRightIcon, ExternalLinkIcon, FilePenLineIcon } from 'lucide-react';
import type { EntryStatusResponse } from '../../api.js';
import { buttonVariants } from '../ui/button-variants.js';
import { useAdmin } from '../shell/context.js';
import { StatusDot, dotLabels, type DotState } from '../entry/status-dot.js';
import type { SavedNote } from './use-assistant-chat.js';

type Now = { state: DotState; path?: string };

/**
 * A draft the assistant saved: where it is, the tools that made it, and where it stands now (it may have been published
 * since). Looks again when the window gets focus, so a Publish in another tab shows up, and then adds "View entry".
 */
export function SavedCard({ n }: { n: SavedNote }) {
  const { adminPath, apiPath } = useAdmin();
  const [now, setNow] = useState<Now | null>(null);
  const where = `${n.key}${n.slug ? `/${n.slug}` : ''}`;

  useEffect(() => {
    let current = true;
    const look = async () => {
      try {
        const res = await fetch(`${apiPath}/entry-status?${new URLSearchParams({ key: n.key, slug: n.slug })}`);
        const json = (await res.json()) as EntryStatusResponse;
        // Deleted or unreadable: say nothing rather than something wrong.
        if (current) setNow(json.ok ? { state: json.status, path: json.path } : null);
      } catch {
        if (current) setNow(null);
      }
    };
    void look();
    window.addEventListener('focus', look);
    return () => {
      current = false;
      window.removeEventListener('focus', look);
    };
  }, [apiPath, n.key, n.slug]);

  return (
    <div className="flex flex-col gap-2.5 rounded-[8px] border border-mnml-line bg-mnml-panel p-3 text-xs">
      <div className="flex items-center gap-2.5">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-mnml-surface [&_svg]:size-3.5">
          <FilePenLineIcon aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-medium">{n.created ? 'Draft created' : 'Draft saved'}</p>
          <p className="truncate text-mnml-text-mute">{where}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {now && (
          <span className="mr-auto flex items-center gap-1.5 text-mnml-text-soft">
            <StatusDot state={now.state} />
            {dotLabels[now.state]}
          </span>
        )}
        <a className={buttonVariants({ variant: 'outline', size: 'sm', className: 'ml-auto no-underline' })} href={`${adminPath}/${where}`}>
          View draft
          <ArrowUpRightIcon aria-hidden />
        </a>
        {now?.path && (
          <a className={buttonVariants({ size: 'sm', className: 'no-underline' })} href={now.path} target="_blank" rel="noreferrer">
            View entry
            <ExternalLinkIcon aria-hidden />
          </a>
        )}
      </div>
      {n.tools.length > 0 && (
        <ul aria-label="Tools used" className="flex flex-wrap gap-1.5">
          {[...new Set(n.tools)].map((t) => (
            <li key={t} className="rounded-full bg-mnml-surface px-2 py-0.5 font-mono text-[11px] text-mnml-text-soft">
              {t}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
