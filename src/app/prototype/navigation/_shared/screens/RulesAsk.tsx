'use client';

// "Zapytaj o regulamin": a question about the rules, answered from them, with the rules it stands on.
// The conversation stays while the visitor reads, and a cited rule lights up in the text beside it.
// A guest writes the question, signs in and gets the answer. Answers are canned (fixtures/rulesAnswers.ts).

import { ArrowUp, RotateCcw } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { usePersona, useSeason } from '../context';
import { ANSWERS, QUESTIONS_A_DAY } from '../fixtures/rulesAnswers';
import { useSocialLinks } from '../pieces/links';
import { answer, numbered } from '../season/rules';
import { fold } from '../season/slugs';
import type { World } from '../season/world';
import { t } from '../text';
import { SignInButtons } from './AccountScreens';

interface Turn { question: string; /** Null while it is being looked up. */ text: string | null; rules: string[]; covered: boolean }
interface Talk { turns: Turn[]; left: number; /** A guest's question, asked once they are signed in. */ waiting: string | null }

/** The conversation of each tournament, kept while the page is open. */
const talks = new Map<string, Talk>();

function look(world: World, question: string): Turn {
  const words = fold(question).split(' ');
  const canned = ANSWERS[world.slug] ?? [];
  const hit = canned.map((c) => ({ c, n: c.words.filter((s) => words.some((w) => w.startsWith(s))).length })).sort((a, b) => b.n - a.n)[0];
  if (hit?.n) return { question, text: hit.c.text, rules: hit.c.rules, covered: true };
  // Only a telling word finds a rule; "czy mogę", "mecz" and "drużyna" do not.
  const telling = words.filter((w) => w.length > 4 && !/^(mog|moz|druzyn|mecz|gra|turniej|kiedy|jesli|zosta|bedzi|powin|musi|dotyc)/.test(w)).join(' ');
  const found = answer(world.bundle.rules, telling, 2);
  if (found[0] && found[0].sure > 3) {
    const plain = found[0].hit.p.body.replace(/\*\*|\[([^\]]+)\]\([^)]+\)/g, '$1');
    const cut = plain.length > 260 ? `${plain.slice(0, plain.lastIndexOf(' ', 250))}…` : plain;
    return { question, text: cut, rules: found.map((f) => f.hit.number), covered: true };
  }
  return { question, text: t('rules.notCovered'), rules: [], covered: false };
}

export function RulesAsk({ onRule }: { onRule: (number: string) => void }) {
  const { world } = useSeason();
  const guest = usePersona().key === 'guest';
  const discord = useSocialLinks().find((l) => l.key === 'discord');
  const [talk, setTalk] = useState<Talk>(() => talks.get(world.slug) ?? { turns: [], left: QUESTIONS_A_DAY, waiting: null });
  const [text, setText] = useState('');
  const list = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const timer = useRef(0);
  const change = (next: (x: Talk) => Talk) => setTalk((x) => { const y = next(x); talks.set(world.slug, y); return y; });
  const bodies = useMemo(() => new Map(world.bundle.rules.flatMap((s, i) => numbered(s, i + 1).map((r) => [r.number, r.p.body.replace(/\*\*|\[([^\]]+)\]\([^)]+\)/g, '$1')] as const))), [world]);
  const thinking = talk.turns.some((x) => x.text === null);
  const examples = (ANSWERS[world.slug] ?? []).slice(0, 4).map((x) => x.ask);

  const ask = (question: string) => {
    const q = question.trim().slice(0, 300);
    if (!q || thinking || talk.left === 0) return;
    if (guest) { change((x) => ({ ...x, waiting: q })); return; }
    setText('');
    change((x) => ({ turns: [...x.turns, { question: q, text: null, rules: [], covered: true }], left: x.left - 1, waiting: null }));
    timer.current = window.setTimeout(() => change((x) => ({ ...x, turns: x.turns.map((y) => (y.text === null ? look(world, y.question) : y)) })), 1300);
  };
  // Signed in with a question waiting: it is asked at once. A page left while it was thinking finds its answer.
  useEffect(() => {
    if (!guest && talk.waiting) ask(talk.waiting);
    else if (thinking && !timer.current) change((x) => ({ ...x, turns: x.turns.map((y) => (y.text === null ? look(world, y.question) : y)) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guest]);
  useEffect(() => { const el = list.current; if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }); }, [talk.turns]);

  const discordLink = (label: string) => (discord ? <a href={discord.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 decoration-1 hover:text-[color:var(--ink)]">{label}</a> : label);
  const waiting = guest && talk.waiting;
  return (
    <section className="rl-ask" aria-label={t('rules.askTitle')}>
      <div className="flex items-center gap-3">
        <h2 className="font-logik-extended-bold text-[19px] leading-tight" style={{ color: 'var(--ink-heading)' }}>{t('rules.askTitle')}</h2>
        {talk.turns.length > 0 && !thinking && (
          <button type="button" aria-label={t('rules.newTalk')} title={t('rules.newTalk')} onClick={() => { change((x) => ({ ...x, turns: [] })); field.current?.focus(); }} className="ml-auto p-2 -my-2 hover:text-[color:var(--ink)]" style={{ color: 'var(--ink-muted)' }}><RotateCcw className="w-4 h-4" /></button>
        )}
      </div>

      {talk.turns.length > 0 && (
        <div ref={list} className="rl-talk nav-scroll" aria-live="polite">
          {talk.turns.map((turn, i) => (
            <div key={i} className="rl-turn">
              <p className="rl-q">{turn.question}</p>
              {turn.text === null ? <p className="rl-think" role="status">{t('rules.thinking')}<span aria-hidden><i /><i /><i /></span></p> : (
                <div className="rl-a">
                  <p>{turn.text}{!turn.covered && <> {discordLink(t('rules.askDiscord'))}.</>}</p>
                  {turn.rules.length > 0 && (
                    <ul>
                      {turn.rules.map((n) => (
                        <li key={n}><button type="button" onClick={() => onRule(n)}><b>{n}</b><span>{bodies.get(n)}</span></button></li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {waiting ? (
        <div className="mt-5 nav-in">
          <p className="rl-q">{talk.waiting}</p>
          <p className="mt-2 mb-4 text-[15px]" style={{ color: 'var(--ink)' }}>{t('rules.signInAnswer')}</p>
          <SignInButtons className="rl-signin" />
          <button type="button" onClick={() => { setText(talk.waiting ?? ''); change((x) => ({ ...x, waiting: null })); }} className="mt-3 py-2 text-[14px] hover:underline underline-offset-4" style={{ color: 'var(--ink-muted)' }}>{t('rules.changeQuestion')}</button>
        </div>
      ) : (
        <>
          <form className="rl-field" data-off={talk.left === 0 ? '' : undefined} onSubmit={(e) => { e.preventDefault(); ask(text); }}>
            <textarea ref={field} rows={1} value={text} maxLength={300} disabled={talk.left === 0} aria-label={t('rules.askTitle')}
              placeholder={talk.left === 0 ? t('rules.noneLeft') : talk.turns.length ? t('rules.followUp') : t('rules.placeholder')}
              onChange={(e) => { setText(e.target.value); e.target.style.height = 'auto'; e.target.style.height = `${e.target.scrollHeight}px`; }}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(text); (e.target as HTMLTextAreaElement).style.height = 'auto'; } }} />
            <button type="submit" aria-label={t('rules.ask')} disabled={!text.trim() || thinking}><ArrowUp className="w-5 h-5" /></button>
          </form>
          {talk.turns.length === 0 && examples.length > 0 && (
            <ul className="rl-examples">{examples.map((q) => <li key={q}><button type="button" onClick={() => ask(q)}>{q}</button></li>)}</ul>
          )}
        </>
      )}

      <p className="rl-note">
        {guest ? (!waiting && t('rules.needsAccount')) : t('rules.left', { n: talk.left })}
        {!waiting && <span className="block mt-1">{t('rules.mayErr')} {discordLink(t('rules.onDiscordShort'))}.</span>}
      </p>
    </section>
  );
}
