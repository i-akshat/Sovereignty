import { useEffect, useState } from 'react';

/** Returns true when the user setting or the operating system asks for less motion. */
export function useReducedMotion(userPreference: boolean): boolean {
  const [systemPreference, setSystemPreference] = useState(() =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = (event: MediaQueryListEvent) => setSystemPreference(event.matches);
    setSystemPreference(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  return userPreference || systemPreference;
}
