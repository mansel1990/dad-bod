import { useEffect, useState } from 'react';

/** A tiny "local data changed" signal so screens reload after saves and syncs. */
const listeners = new Set<() => void>();
let version = 0;

export function notifyChanged(): void {
  version += 1;
  listeners.forEach((fn) => fn());
}

export function useDataVersion(): number {
  const [v, setV] = useState(version);
  useEffect(() => {
    const fn = () => setV(version);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return v;
}
