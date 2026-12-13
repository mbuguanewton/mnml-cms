'use client';

import { useState } from 'react';
import { isVisible, type Fields } from '../../schema/define.js';

export const ALL = '$all';
export const GENERAL = '$general';

/**
 * Like Sanity's field groups: an "All fields" tab, plus one tab per `group` field that shows only that group.
 * Fields outside any group are under "General". No tabs without a group.
 */
export function useFieldTabs(fields: Fields, data: unknown, errors: Record<string, unknown>) {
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
  return { tabs, tab, setTab, tabOf, errorTabs, inTab };
}

/** The tab bar. `className` places it (the form's is sticky under its header). */
export function FieldTabs({
  tabs,
  tab,
  setTab,
  errorTabs,
  className = '',
}: Pick<ReturnType<typeof useFieldTabs>, 'tabs' | 'tab' | 'setTab' | 'errorTabs'> & { className?: string }) {
  return (
    <div className={className}>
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
            {errorTabs.has(t.id) && <span role="img" aria-label="Has errors" className="size-1.5 rounded-full bg-mnml-danger ring-2 ring-mnml-bg/60" />}
          </button>
        ))}
      </div>
    </div>
  );
}
