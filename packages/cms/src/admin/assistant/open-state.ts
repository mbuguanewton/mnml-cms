import { useSearchParams } from 'next/navigation';

/** The URL says the panel is open: `?assistant=1`. A reload or a shared link opens it. */
export const OPEN_PARAM = 'assistant';

/**
 * Whether the editor wants the panel open, kept across the in-app navigations of this page load. The pages of the
 * admin remount when the address changes and links don't carry a query string, so the URL alone would close the panel
 * on every click. A reload resets this, and then the URL speaks for itself.
 */
let wanted = false;
export const isWanted = () => wanted;

/**
 * Opens or closes the panel by writing the URL. No navigation and no server round trip: Next follows `replaceState`,
 * but only when it is given no state of its own (`null`); with Next's state it takes the call for its own.
 */
export function writeOpen(open: boolean) {
  wanted = open;
  const url = new URL(window.location.href);
  if (open) url.searchParams.set(OPEN_PARAM, '1');
  else url.searchParams.delete(OPEN_PARAM);
  window.history.replaceState(null, '', url);
}

/** Whether the panel is open: in the address, or wanted earlier in this page load. */
export function useAssistantOpen() {
  const inUrl = useSearchParams().has(OPEN_PARAM);
  return { inUrl, open: inUrl || wanted };
}
