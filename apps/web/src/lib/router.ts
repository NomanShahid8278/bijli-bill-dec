import { useEffect, useState } from 'react';

/** Hash-based routes (no server-side routing needed when the API serves the built app). */
export type AppRoute =
  | { name: 'home' }
  | { name: 'bill'; billId: string }
  | { name: 'compare'; firstBillId?: string; secondBillId?: string }
  | { name: 'batch' };

function parseRoute(hash: string): AppRoute {
  const [, page, first, second] = hash.replace(/^#/, '').split('/');
  if (page === 'bill' && first) return { name: 'bill', billId: first };
  if (page === 'compare') return { name: 'compare', firstBillId: first || undefined, secondBillId: second || undefined };
  if (page === 'batch') return { name: 'batch' };
  return { name: 'home' };
}

export const routes = {
  home: () => '/',
  bill: (billId: string) => `/bill/${billId}`,
  compare: (firstBillId?: string, secondBillId?: string) => `/compare/${firstBillId ?? ''}${secondBillId ? `/${secondBillId}` : ''}`,
  batch: () => '/batch',
};

export function navigate(path: string) {
  window.location.hash = path;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

export function useHashRoute(): AppRoute {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash));
  useEffect(() => {
    const onHashChange = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);
  return route;
}
