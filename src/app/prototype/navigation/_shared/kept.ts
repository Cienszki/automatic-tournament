'use client';

import { useEffect, useState } from 'react';

/** State kept in this browser; read after mounting, so the server and the first paint agree. */
export function useKept<T>(key: string, first: T): [T, (v: T) => void] {
  const [value, setValue] = useState(first);
  useEffect(() => { try { const raw = localStorage.getItem(key); if (raw) setValue(JSON.parse(raw) as T); } catch { /* no storage */ } }, [key]);
  return [value, (v) => { setValue(v); try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* no storage */ } }];
}
