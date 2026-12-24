'use client';

import { useEffect, useRef, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { LoaderCircleIcon, Trash2Icon } from 'lucide-react';
import { Button } from '../ui/button.js';
import { MenuItem } from './action-menu.js';
import { useAdmin } from './context.js';

export type DeleteActionProps = {
  /** The confirmation's question, e.g. `Delete “Hello”?`. */
  title: string;
  description?: React.ReactNode;
  /** The CMS route to post to (`delete`, `media/delete`, `tokens/revoke`) and what to send it. */
  route: string;
  body: unknown;
  /** The trigger's text. Default 'Delete'. */
  label?: string;
  /** The confirm button's text and the trigger's while it runs. Default 'Deleting…'. */
  pendingLabel?: string;
  /** The confirm button's text. Default: `label`. */
  confirmLabel?: string;
  /** Where to go after it worked, unless the response has a `redirect`. Without either the page just refreshes. */
  redirect?: string;
  /** The toast after it worked. Default 'Deleted'. */
  success?: string;
  /** A row in an ActionMenu, a small danger button, or an icon-only one (give it a `label`: it becomes the aria-label). */
  variant?: 'menu' | 'button' | 'icon';
  className?: string;
};

/**
 * Every delete in the admin: a trigger, a confirmation that stays open with a spinner while the request runs (and the
 * page changes, when it redirects), an error in the dialog if it fails, and a toast when it worked.
 */
export function DeleteAction({
  title,
  description,
  route,
  body,
  label = 'Delete',
  pendingLabel = 'Deleting…',
  confirmLabel,
  redirect,
  success = 'Deleted',
  variant = 'button',
  className,
}: DeleteActionProps) {
  const { post, confirm, toast } = useAdmin();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // The dialog waits for the transition, so it covers the navigation too, not only the request.
  const finished = useRef<((error?: string) => void) | null>(null);
  const failure = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!pending) finished.current?.(failure.current);
  }, [pending]);

  const run = () =>
    new Promise<string | void>((resolve) => {
      failure.current = undefined;
      finished.current = (error) => {
        finished.current = null;
        resolve(error);
      };
      startTransition(async () => {
        try {
          const r = await post<{ ok: boolean; redirect?: string; message?: string }>(route, body);
          if (!r.ok) {
            failure.current = r.message ?? 'Something went wrong.';
            return;
          }
          toast({ title: success, tone: 'success' });
          const to = r.redirect ?? redirect;
          if (to) router.push(to);
          router.refresh();
        } catch (e) {
          failure.current = (e as Error).message;
        }
      });
    });

  const ask = () => void confirm({ title, description, confirmLabel: confirmLabel ?? label, pendingLabel, danger: true, onConfirm: run });
  const icon = pending ? <LoaderCircleIcon className="animate-spin" aria-hidden /> : <Trash2Icon aria-hidden />;

  if (variant === 'menu')
    return (
      <MenuItem danger disabled={pending} className={className} onClick={ask}>
        {icon} {pending ? pendingLabel : label}
      </MenuItem>
    );
  if (variant === 'icon')
    return (
      <Button type="button" variant="danger" size="icon-sm" aria-label={label} disabled={pending} className={className} onClick={ask}>
        {icon}
      </Button>
    );
  return (
    <Button type="button" variant="danger" size="sm" className={`px-2 ${className ?? ''}`} disabled={pending} onClick={ask}>
      {icon} {pending ? pendingLabel : label}
    </Button>
  );
}
