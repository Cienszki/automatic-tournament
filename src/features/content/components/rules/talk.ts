// The conversation with the rules assistant: the questions and answers of this visit, and the call
// to its route (src/app/api/rules-assistant, which holds the AI, the sign-in check and the daily
// limit). The conversation is kept for each tournament while the site is open; a guest's question
// also survives the round trip to Discord's sign-in page.

import { MAX_HISTORY_MESSAGES, MAX_QUESTION_CHARS, type ChatTurn, type RulesAnswer } from '@/lib/rules-assistant';

export interface Turn {
  question: string;
  /** Null while it is being looked up. */
  answer: string | null;
  /** The rules it stands on, by the number the page shows, with the words the answer took from each. */
  sources: { number: string; quote: string }[];
  covered: boolean;
  /** `failed`: no answer came, and `answer` holds the reason if the route gave one. */
  state: 'thinking' | 'answered' | 'off' | 'failed';
}

export interface Talk {
  turns: Turn[];
  /** Questions left today; null until the first answer says. */
  left: number | null;
  /** A guest's question, asked once they are signed in. */
  waiting: string | null;
}

const ROUTE = '/api/rules-assistant';
const talks = new Map<string, Talk>();
const waitingKey = (tournamentId: string) => `rules-question:${tournamentId}`;

/** Storage can be blocked by the browser; the question is then only kept while the page is open. */
function stored(action: () => string | null | void): string | null {
  try { return action() ?? null; } catch { return null; }
}

export const emptyTalk = (): Talk => ({ turns: [], left: null, waiting: null });

export const savedTalk = (tournamentId: string): Talk =>
  talks.get(tournamentId) ?? { ...emptyTalk(), waiting: stored(() => sessionStorage.getItem(waitingKey(tournamentId))) };

export function saveTalk(tournamentId: string, talk: Talk): void {
  talks.set(tournamentId, talk);
  stored(() => (talk.waiting ? sessionStorage.setItem(waitingKey(tournamentId), talk.waiting) : sessionStorage.removeItem(waitingKey(tournamentId))));
}

export const cleanQuestion = (text: string): string => text.trim().slice(0, MAX_QUESTION_CHARS);

/** What the assistant is told of the conversation so far. */
export const historyOf = (turns: readonly Turn[]): ChatTurn[] =>
  turns.filter((t) => t.state === 'answered').flatMap((t): ChatTurn[] => [{ role: 'user', text: t.question }, { role: 'assistant', text: t.answer ?? '' }]).slice(-MAX_HISTORY_MESSAGES);

type Reply = Pick<Turn, 'answer' | 'sources' | 'covered' | 'state'> & { left?: number };
const without = (state: 'off' | 'failed', answer: string | null = null): Reply => ({ answer, sources: [], covered: true, state });

let enabled: boolean | null = null;
/** Whether the assistant has its key here. Asked when somebody turns to it, until it answers: a failed request says nothing, so it throws. */
export async function assistantEnabled(): Promise<boolean> {
  if (enabled !== null) return enabled;
  const response = await fetch(ROUTE);
  const data = (response.ok ? await response.json() : null) as { enabled?: unknown } | null;
  if (typeof data?.enabled !== 'boolean') throw new Error('The assistant did not say whether it is on');
  enabled = data.enabled;
  return enabled;
}

export async function askAssistant(input: { tournamentId: string; question: string; turns: readonly Turn[]; token: () => Promise<string> }): Promise<Reply> {
  try {
    if (!(await assistantEnabled())) return without('off');
    const response = await fetch(ROUTE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await input.token()}` },
      body: JSON.stringify({ tournamentId: input.tournamentId, question: input.question, history: historyOf(input.turns) }),
    });
    const data = await response.json().catch(() => ({})) as Partial<RulesAnswer> & { error?: string; reason?: string; remainingToday?: number };
    if (!response.ok || typeof data.answer !== 'string') {
      return { ...without('failed', data.error ?? null), ...(data.reason === 'user_day' ? { left: 0 } : {}) };
    }
    return {
      answer: data.answer, covered: data.covered !== false, state: 'answered',
      sources: (data.citations ?? []).map((c) => ({ number: c.ref, quote: c.quote })),
      ...(typeof data.remainingToday === 'number' ? { left: data.remainingToday } : {}),
    };
  } catch {
    return without('failed');
  }
}
