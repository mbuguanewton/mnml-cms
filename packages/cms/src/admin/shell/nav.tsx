'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  ChevronUpIcon,
  ExternalLinkIcon,
  HouseIcon,
  LogOutIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  ShieldOffIcon,
  SlidersHorizontalIcon,
} from 'lucide-react';
import { menuItemClass } from './action-menu.js';
import { useHasSlot } from '../ui/context.js';
import { useAdmin } from './context.js';
import { Brand } from './brand.js';
import { useNavCompact } from './nav-collapse.js';
import { useAssistantOpen } from '../assistant/open-state.js';
import { PreferencesDialog } from './preferences-dialog.js';
import { ThemeToggle, useHasThemeToggle } from './theme-toggle.js';
import type { ResolvedLogo } from '../../server/admin/brand.js';

export type NavItem = { href: string; label: string; icon: React.ReactNode };
export type NavGroup = { title: string; items: NavItem[] };

const itemClass = 'flex shrink-0 items-center gap-2.5 rounded-[6px] px-2.5 py-1.5 no-underline [&_svg]:size-4';

export function AdminNav({
  brand,
  logo,
  groups,
  signOutEverywhere,
  assistant,
}: {
  brand: string;
  logo: ResolvedLogo | null;
  groups: NavGroup[];
  signOutEverywhere?: boolean;
  /** The assistant is on: on a tight window the sidebar gives way to its panel. */
  assistant?: boolean;
}) {
  const pathname = usePathname();
  const { adminPath, apiPath } = useAdmin();
  const { open } = useAssistantOpen();
  // Icons only from the md breakpoint up (the narrow layout is a strip along the top): by the editor's choice, else
  // while the assistant takes room on a tight window.
  const [compact, toggle] = useNavCompact(!!assistant && open);
  const themed = useHasThemeToggle();
  const ownToggle = useHasSlot('ThemeToggle');
  const [preferences, setPreferences] = useState(false);
  // The label goes; the icon keeps its place, and the name stays for screen readers and as a tooltip.
  const label = compact ? 'md:hidden' : '';
  const item = ({ href, label: text, icon }: NavItem, active: boolean) => (
    <Link
      key={href}
      href={href}
      title={text}
      aria-label={text}
      aria-current={active ? 'page' : undefined}
      className={`${itemClass} ${compact ? 'md:justify-center' : ''} ${active ? 'bg-mnml-surface font-medium text-mnml-text' : 'mnml-state text-mnml-text-soft'}`}
    >
      {icon}
      <span className={label}>{text}</span>
    </Link>
  );

  return (
    <aside
      className={`flex shrink-0 flex-col border-mnml-line bg-mnml-panel md:sticky md:top-0 md:h-dvh md:border-r max-md:border-b ${compact ? 'md:w-14' : 'md:w-60'}`}
    >
      <div className={`flex h-14 shrink-0 items-center gap-2 border-b border-mnml-line ${compact ? 'md:justify-center md:px-0' : ''} px-4`}>
        <Brand name={brand} logo={logo} size="nav" iconOnly={compact} />
      </div>
      <nav className="flex gap-0.5 p-2 max-md:overflow-x-auto md:flex-1 md:flex-col">
        {item({ href: adminPath, label: 'Dashboard', icon: <HouseIcon /> }, pathname === adminPath)}
        {groups.map((g) => (
          <div key={g.title} className="flex gap-0.5 md:flex-col">
            <div className={`px-2.5 pb-1 pt-4 text-xs font-medium text-mnml-text-mute max-md:hidden ${compact ? 'md:hidden' : ''}`}>{g.title}</div>
            {compact && <div aria-hidden className="mx-2 my-1.5 border-t border-mnml-line max-md:hidden" />}
            {g.items.map((i) => item(i, pathname === i.href || pathname.startsWith(`${i.href}/`)))}
          </div>
        ))}
        <div className="flex gap-0.5 md:mt-auto md:flex-col md:border-t md:border-mnml-line md:pt-2">
          {themed && (
            <>
              {/* A site's own toggle looks like the other rows; the built-in tabs only need placing. */}
              <ThemeToggle
                className={
                  ownToggle
                    ? `${itemClass} mnml-state cursor-pointer text-mnml-text-soft ${compact ? 'md:justify-center' : ''}`
                    : `max-md:self-center ${compact ? '' : 'md:mb-1'}`
                }
                labelClassName={label}
                compact={compact}
              />
              <button
                type="button"
                onClick={() => setPreferences(true)}
                title="Preferences"
                aria-label="Preferences"
                className={`${itemClass} mnml-state cursor-pointer text-mnml-text-soft ${compact ? 'md:justify-center' : ''}`}
              >
                <SlidersHorizontalIcon /> <span className={label}>Preferences</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={toggle}
            title={compact ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`${itemClass} mnml-state cursor-pointer text-mnml-text-soft max-md:hidden ${compact ? 'justify-center' : ''}`}
          >
            {compact ? <PanelLeftOpenIcon /> : <PanelLeftCloseIcon />}
            <span className={label}>Collapse</span>
          </button>
          <Link
            href="/"
            target="_blank"
            title="View site"
            aria-label="View site"
            className={`${itemClass} ${compact ? 'md:justify-center' : ''} mnml-state text-mnml-text-soft`}
          >
            <ExternalLinkIcon /> <span className={label}>View site</span>
          </Link>
          <SignOut apiPath={apiPath} everywhere={!!signOutEverywhere} compact={compact} />
        </div>
      </nav>
      {preferences && <PreferencesDialog onClose={() => setPreferences(false)} />}
    </aside>
  );
}

/** Sign out, as a split button: the main part signs out here; the arrow offers "Sign out everywhere". */
function SignOut({ apiPath, everywhere, compact }: { apiPath: string; everywhere: boolean; compact: boolean }) {
  const { confirm } = useAdmin();
  const root = useRef<HTMLDivElement>(null);
  // `fixed`, measured from the arrow, so the menu isn't clipped by the sidebar (a scrolling strip on narrow screens).
  const [menu, setMenu] = useState<{ left: number; top?: number; bottom?: number } | null>(null);

  useEffect(() => {
    if (!menu) return;
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setMenu(null);
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(null);
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', key);
    };
  }, [menu]);

  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (menu) return setMenu(null);
    const r = e.currentTarget.getBoundingClientRect();
    const left = Math.max(8, Math.min(r.right - 224, window.innerWidth - 232));
    // Open upward from the sidebar's footer, or downward when the button is near the top (narrow screens).
    setMenu(r.top > window.innerHeight / 2 ? { left, bottom: window.innerHeight - r.top + 4 } : { left, top: r.bottom + 4 });
  };

  return (
    <div ref={root} className="flex shrink-0">
      <form action={`${apiPath}/logout`} method="post" className="flex-1">
        <button
          type="submit"
          title="Sign out"
          aria-label="Sign out"
          className={`${itemClass} mnml-state w-full cursor-pointer text-mnml-text-soft ${compact ? 'md:justify-center' : ''}`}
        >
          <LogOutIcon /> <span className={compact ? 'md:hidden' : ''}>Sign out</span>
        </button>
      </form>
      {everywhere && (
        <div className={compact ? 'contents md:hidden' : 'contents'}>
          <button
            type="button"
            aria-label="More sign out options"
            aria-haspopup="menu"
            aria-expanded={!!menu}
            onClick={toggle}
            className="mnml-state flex shrink-0 cursor-pointer items-center rounded-[6px] px-1.5 text-mnml-text-soft [&_svg]:size-4"
          >
            <ChevronUpIcon />
          </button>
          <div
            role="menu"
            hidden={!menu}
            className="z-30 rounded-[8px] border border-mnml-line bg-mnml-bg p-1 shadow-lg"
            style={{ position: 'fixed', width: 224, ...menu }}
          >
            <form
              action={`${apiPath}/logout-all`}
              method="post"
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget;
                setMenu(null);
                const ok = await confirm({
                  title: 'Sign out everywhere?',
                  description: 'Every signed-in device, including this one, will need to sign in again.',
                  confirmLabel: 'Sign out everywhere',
                  danger: true,
                });
                if (ok) form.submit(); // submit() skips this handler
              }}
            >
              <button type="submit" role="menuitem" className={menuItemClass}>
                <ShieldOffIcon /> Sign out everywhere
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
