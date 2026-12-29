'use client';

// The conversation of one tournament's rules and how a question is asked: a guest's waits until they
// have signed in, then it is asked at once.

import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { askAssistant, cleanQuestion, emptyTalk, saveTalk, savedTalk, type Talk } from './talk';

export type Visitor = 'unknown' | 'guest' | 'signed-in';

export function useTalk(tournamentId: string) {
  const { user, loading } = useAuth();
  const visitor: Visitor = loading ? 'unknown' : user ? 'signed-in' : 'guest';
  const [talk, setTalk] = useState<Talk>(emptyTalk);
  const latest = useRef(talk);
  const change = useCallback((next: (talk: Talk) => Talk) => {
    latest.current = next(latest.current);
    saveTalk(tournamentId, latest.current);
    setTalk(latest.current);
  }, [tournamentId]);

  // After the first paint, so that the page is the same as its HTML. An answer that was on its way
  // when the page was left is asked for again by the visitor, not by itself: it would cost a question.
  useEffect(() => change(() => {
    const saved = savedTalk(tournamentId);
    return { ...saved, turns: saved.turns.filter((t) => t.state !== 'thinking') };
  }), [change, tournamentId]);

  const ask = useCallback(async (text: string): Promise<void> => {
    const question = cleanQuestion(text);
    const { turns, left } = latest.current;
    if (!question || left === 0 || turns.some((t) => t.state === 'thinking')) return;
    if (!user) { change((x) => ({ ...x, waiting: question })); return; }
    change((x) => ({ ...x, waiting: null, turns: [...x.turns, { question, answer: null, sources: [], covered: true, state: 'thinking' }] }));
    const { left: now, ...reply } = await askAssistant({ tournamentId, question, turns, token: () => user.getIdToken() });
    change((x) => ({ ...x, left: now ?? x.left, turns: x.turns.map((t) => (t.state === 'thinking' ? { ...t, ...reply } : t)) }));
  }, [change, tournamentId, user]);

  useEffect(() => { if (user && latest.current.waiting) void ask(latest.current.waiting); }, [ask, user, talk.waiting]);

  return {
    talk, visitor, ask,
    clear: () => change((x) => ({ ...x, turns: [] })),
    /** Takes the waiting question back into the field. */
    takeBack: () => { const text = latest.current.waiting ?? ''; change((x) => ({ ...x, waiting: null })); return text; },
  };
}
