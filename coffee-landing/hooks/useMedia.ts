import { useSyncExternalStore } from 'react';

export function useMedia(query: string, server: boolean) {
  return useSyncExternalStore(
    (notify) => {
      const m = matchMedia(query);
      m.addEventListener('change', notify);
      return () => m.removeEventListener('change', notify);
    },
    () => matchMedia(query).matches,
    () => server,
  );
}

export const usePrefersReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)', false);
/** Viewport wider than 920 px: nav links visible. */
export const useWide = () => useMedia('(min-width: 921px)', true);
/** Viewport narrower than 734 px: mobile frame set and static shared-head layout. */
export const useMobile = () => useMedia('(max-width: 733px)', false);
