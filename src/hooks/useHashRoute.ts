import { useEffect, useState } from 'react';

/** Returns the current hash route (without '#'), e.g. '/ee307/dc-meters'.
 * Hash routing works both on GitHub Pages (no server rewrites) and when the
 * app is opened directly from file:// on a lab PC. */
export function useHashRoute(): string {
  const [route, setRoute] = useState(parse());
  useEffect(() => {
    const onChange = () => setRoute(parse());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

function parse(): string {
  const h = window.location.hash.replace(/^#/, '');
  return h === '' ? '/' : h;
}

export function navigate(route: string): void {
  window.location.hash = route;
}
