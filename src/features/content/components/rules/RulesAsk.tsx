'use client';

// "Zapytaj o regulamin": a question about the rules, answered from them, with the rules it stands on.
// The conversation stays while the visitor reads, and a cited rule lights up in the text beside it.

import { ArrowUp, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DiscordMark, GoogleMark } from '@/components/auth/BrandMarks';
import { useAuth } from '@/context/AuthContext';
import { useFrame } from '@/features/site/frame';
import { MAX_QUESTION_CHARS } from '@/lib/rules-assistant';
import type { ExampleQuestion } from '../../domain/examples';
import { excerpt, type RulebookSection } from '../../domain/rulebook';
import { Turns } from './Turns';
import { useTalk } from './use-talk';

interface Props { book: RulebookSection[]; examples: ExampleQuestion[]; discord: string | null; onRule: (number: string) => void }

function SignIn({ question, onChange }: { question: string; onChange: () => void }) {
  const t = useTranslations('rulesPage.ask');
  const { signInWithDiscord, signInGoogleDirect, discordLogin, prepareSignIn } = useAuth();
  useEffect(prepareSignIn, [prepareSignIn]);
  return (
    <div className="rl-wait ct-in">
      <p className="rl-q">{question}</p>
      <p>{t('signInAnswer')}</p>
      {discordLogin !== false && (
        <button type="button" className="site-brand site-brand-discord" onClick={() => void signInWithDiscord()}><DiscordMark size={20} />{t('discord')}</button>
      )}
      <button type="button" className="site-brand site-brand-google" onClick={() => void signInGoogleDirect()}><GoogleMark size={18} />{t('google')}</button>
      <button type="button" className="rl-change" onClick={onChange}>{t('changeQuestion')}</button>
    </div>
  );
}

export function RulesAsk({ book, examples, discord, onRule }: Props) {
  const t = useTranslations('rulesPage.ask');
  const { talk, visitor, ask, clear, takeBack } = useTalk(useFrame().data.tournamentId);
  const [text, setText] = useState('');
  // On a phone only the field stands over the rules; the examples come once it is touched.
  const [touched, setTouched] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const texts = useMemo(() => new Map(book.flatMap((s) => s.rules.map((r) => [r.number, excerpt(r.body)] as const))), [book]);
  const link = (label: ReactNode) => (discord ? <a href={discord} target="_blank" rel="noopener noreferrer">{label}</a> : label);
  const thinking = talk.turns.some((x) => x.state === 'thinking');
  const waiting = visitor === 'guest' && talk.waiting;
  const none = talk.left === 0;
  const submit = () => { if (thinking || !text.trim()) return; void ask(text); setText(''); };

  useEffect(() => { const el = list.current; el?.scrollTo?.({ top: el.scrollHeight, behavior: 'smooth' }); }, [talk.turns]);
  // The field is as tall as what is written in it.
  useEffect(() => { const el = field.current; if (el) { el.style.height = 'auto'; if (text) el.style.height = `${el.scrollHeight}px`; } }, [text]);

  return (
    <section className="rl-ask" data-on={touched || talk.turns.length > 0 || waiting ? '' : undefined} aria-label={t('title')}>
      <div className="rl-askhead">
        <h2 className="font-logik-extended-bold">{t('title')}</h2>
        {talk.turns.length > 0 && !thinking && (
          <button type="button" className="rl-again" aria-label={t('newTalk')} data-tip={t('newTalk')} onClick={() => { clear(); field.current?.focus(); }}><RotateCcw className="h-4 w-4" aria-hidden /></button>
        )}
      </div>
      {talk.turns.length > 0 && <div ref={list} className="rl-talk" aria-live="polite"><Turns turns={talk.turns} texts={texts} link={link} onRule={onRule} /></div>}
      {waiting ? <SignIn question={waiting} onChange={() => setText(takeBack())} /> : (
        <>
          <form className="rl-field" onSubmit={(e) => { e.preventDefault(); submit(); }}>
            <textarea ref={field} rows={1} value={text} maxLength={MAX_QUESTION_CHARS} disabled={none} aria-label={t('title')}
              placeholder={none ? t('noneLeft') : talk.turns.length ? t('followUp') : ' '}
              onFocus={() => setTouched(true)} onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } }} />
            {!none && talk.turns.length === 0 && !text && <span aria-hidden className="rl-hint"><span>{t('placeholder')}</span><span>{t('title')}</span></span>}
            <button type="submit" aria-label={t('submit')} disabled={!text.trim() || thinking}><ArrowUp className="h-5 w-5" aria-hidden /></button>
          </form>
          {talk.turns.length === 0 && examples.length > 0 && (
            <ul className="rl-examples">{examples.map((key) => <li key={key}><button type="button" onClick={() => void ask(t(`examples.${key}`))}>{t(`examples.${key}`)}</button></li>)}</ul>
          )}
          <p className="rl-note">
            {talk.left !== null ? <span>{t('left', { n: talk.left })}</span> : <span data-unknown={visitor === 'guest' ? undefined : ''}>{t('needsAccount')}</span>}
            <span>{t.rich('mistakes', { discord: link })}</span>
          </p>
        </>
      )}
    </section>
  );
}
