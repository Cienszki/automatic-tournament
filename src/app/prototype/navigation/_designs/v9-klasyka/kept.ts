'use client';

// State kept in this browser and shared by every component that reads the same key: a captain's
// task marked done in Moja drużyna takes the dot off the word in the header at once.

import { useCallback, useSyncExternalStore } from 'react';

const listeners = new Map<string, Set<() => void>>();
const values = new Map<string, string | null>();

function read(key: string): string | null {
  if (!values.has(key)) { try { values.set(key, localStorage.getItem(key)); } catch { values.set(key, null); } }
  return values.get(key) ?? null;
}

export function useSharedKept<T>(key: string, first: T): [T, (v: T) => void] {
  const subscribe = useCallback((on: () => void) => {
    const set = listeners.get(key) ?? new Set();
    set.add(on);
    listeners.set(key, set);
    return () => { set.delete(on); };
  }, [key]);
  const raw = useSyncExternalStore(subscribe, () => read(key), () => null);
  let value = first;
  if (raw !== null) { try { value = JSON.parse(raw) as T; } catch { /* a value from another version */ } }
  const write = useCallback((v: T) => {
    const text = JSON.stringify(v);
    values.set(key, text);
    try { localStorage.setItem(key, text); } catch { /* no storage */ }
    listeners.get(key)?.forEach((on) => on());
  }, [key]);
  return [value, write];
}
