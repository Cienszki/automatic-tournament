'use client';

// The details of one match, read when its dialog opens (/api/v1/matches/detail).

import { useCallback, useEffect, useState } from 'react';
import type { MatchDetail } from '../domain/match-detail';

type State = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; detail: MatchDetail };

export function useMatchDetail(tournamentId: string, matchId: string): State & { retry: () => void } {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    const query = new URLSearchParams({ tournamentId, matchId });
    fetch(`/api/v1/matches/detail?${query.toString()}`, { signal: abort.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`match detail: ${res.status}`);
        setState({ status: 'ready', detail: (await res.json()) as MatchDetail });
      })
      // Shown to the visitor with a way to try again; the server reports its own failures.
      .catch(() => {
        if (!abort.signal.aborted) setState({ status: 'failed' });
      });
    return () => abort.abort();
  }, [tournamentId, matchId, attempt]);
  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);
  return { ...state, retry };
}
