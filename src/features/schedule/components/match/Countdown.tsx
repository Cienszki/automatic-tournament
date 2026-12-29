'use client';

// How long until the match starts. The server cannot know (its page is stored), so it leaves the
// room and the browser fills it: nothing beside it moves.

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { untilStart } from '../../domain/until';

export function Countdown({ at, locale }: { at: number; locale: string }) {
  const t = useTranslations('match');
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  if (now === null) return <span aria-hidden className="mx-until invisible">{t('in', { time: '00:00:00' })}</span>;
  const until = untilStart(at, now, locale);
  if (!until) return null;
  return <span className="mx-until">{until.kind === 'clock' ? <span role="timer">{t('in', { time: until.text })}</span> : until.text}</span>;
}
