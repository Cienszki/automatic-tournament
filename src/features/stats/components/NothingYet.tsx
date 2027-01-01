'use client';

// A page of Statystyki before the first game: the one line, and what the visitor can do meanwhile. Who is
// looking and what time it is are the browser's; the first paint has what the tournament's status says.

import { Trophy, Tv, Users, Youtube, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useEffect, useState, type ReactNode } from 'react';
import { DiscordMark } from '@/components/auth/BrandMarks';
import { CHAMFER_CLIP } from '@/components/ui/chamfer';
import type { Place } from '@/features/site';
import { useAhead, useFrame, useLive } from '@/features/site/frame';
import { To } from './kit/parts';
import './nothing-yet.css';

/** What the tournament asks of this visitor: to sign up, the match that is on, their team, the next match. */
function useAsked(signUps: boolean): { to: Place | 'register'; word: 'register' | 'live' | 'myTeam' | 'next' | 'schedule'; Icon: LucideIcon } {
  const { team } = useFrame().visitor.places;
  const { closes, matches: [next] } = useAhead();
  const [live] = useLive().matches;
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);
  const open = signUps && !(closes !== null && now !== null && now >= closes);
  if (open && !team) return { to: 'register', word: 'register', Icon: Users };
  if (live) return { to: { kind: 'match', id: live.id }, word: 'live', Icon: Tv };
  if (team) return { to: { kind: 'team', id: team.slug }, word: 'myTeam', Icon: Trophy };
  return next ? { to: { kind: 'match', id: next.id }, word: 'next', Icon: Trophy } : { to: { kind: 'schedule' }, word: 'schedule', Icon: Trophy };
}

function Out({ href, color, children }: { href: string; color: string; children: ReactNode }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className="stat-door font-logik-extended-bold" style={{ color, borderColor: `color-mix(in srgb, ${color} 50%, transparent)`, clipPath: CHAMFER_CLIP }}>{children}</a>;
}

/** `signUps`: the organizer has them open. */
export function NothingYet({ signUps, discord, trailer }: { signUps: boolean; discord: string | null; trailer: string | null }) {
  const t = useTranslations('statsPages');
  const { data } = useFrame();
  const { to, word, Icon } = useAsked(signUps);
  const inside = <><Icon aria-hidden size={16} />{t(`doors.${word}`)}</>;
  const look = { className: 'stat-door stat-door-main font-logik-extended-bold', style: { clipPath: CHAMFER_CLIP } };
  return (
    <div className="stat-nothing">
      <p>{t('none')}</p>
      <div className="stat-doors">
        {to === 'register' ? <Link href={`${data.base}/register`} prefetch={false} {...look}>{inside}</Link> : <To to={to} {...look}>{inside}</To>}
        {discord && <Out href={discord} color="#5865F2"><DiscordMark size={18} />Discord</Out>}
        {trailer && <Out href={trailer} color="#e5342b"><Youtube aria-hidden size={16} />{t('doors.trailer')}</Out>}
      </div>
    </div>
  );
}
