'use client';

// The questions and answers: each answer with the rules it stands on, whose numbers go to them.

import { useTranslations } from 'next-intl';
import { Fragment, type ReactNode } from 'react';
import { INLINE_REF_PATTERN } from '@/lib/rules-assistant';
import type { Turn } from './talk';

interface Props {
  turns: readonly Turn[];
  /** A rule's plain text, by its number. */
  texts: ReadonlyMap<string, string>;
  /** Words that lead to the organizer's Discord, where they have one. */
  link: (label: ReactNode) => ReactNode;
  onRule: (number: string) => void;
}

/** The answer, with every "[3.2]" that names a rule of this page made a way to it. */
function Answer({ text, texts, onRule }: { text: string } & Pick<Props, 'texts' | 'onRule'>) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE_REF_PATTERN)) {
    const number = match[1];
    parts.push(text.slice(last, match.index), texts.has(number)
      ? <button type="button" className="rl-ref" onClick={() => onRule(number)}>{number}</button> : number);
    last = match.index + match[0].length;
  }
  parts.push(text.slice(last));
  return <p>{parts.map((x, i) => <Fragment key={i}>{x}</Fragment>)}</p>;
}

function Reply({ turn, texts, link, onRule }: { turn: Turn } & Omit<Props, 'turns'>) {
  const t = useTranslations('rulesPage.ask');
  if (turn.state === 'thinking') return <p className="rl-think" role="status">{t('thinking')}<span aria-hidden><i /><i /><i /></span></p>;
  if (turn.state === 'off') return <div className="rl-a"><p>{t.rich('off', { discord: link })}</p></div>;
  if (turn.state === 'failed') return <div className="rl-a"><p>{turn.answer ?? t('failed')}</p></div>;
  return (
    <div className="rl-a">
      <Answer text={turn.answer ?? ''} texts={texts} onRule={onRule} />
      {!turn.covered && <p className="rl-warn">{t.rich('notCovered', { discord: link })}</p>}
      {turn.sources.length > 0 && (
        <ul>
          {turn.sources.map((s) => (
            <li key={s.number}><button type="button" disabled={!texts.has(s.number)} onClick={() => onRule(s.number)}><b>{s.number}</b><span>{texts.get(s.number) ?? s.quote}</span></button></li>
          ))}
        </ul>
      )}
    </div>
  );
}

export const Turns = ({ turns, ...rest }: Props) => turns.map((turn, i) => <div key={i} className="rl-turn"><p className="rl-q">{turn.question}</p><Reply turn={turn} {...rest} /></div>);
