'use client';

// The small parts of match preparation: a panel under its button, a player's name, how much is known
// about them, a hero with its note, and the two colours of the page, ours and theirs.

import { RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from 'react';
import { heroName } from '@/features/stats';
import { Fit, HeroWide, vars } from '@/features/stats/view';
import { DATA_LABEL, WINDOW_LABEL, dataLevel, roleLabel, type PlanStep, type PlayerModel, type Window } from '@/lib/draft-prep/engine';
import { roleIcon } from '@/ui/role-icons';
import { gamesWith, say } from '../domain/advice';
import type { Slot } from '../domain/lineup';
import type { SideKey } from './prep-state';

export const usePrepWords = () => useTranslations('matchPrep');

export const COLOR: Record<SideKey, string> = { us: 'var(--us)', them: 'var(--them)' };
export const sideColor = (us: boolean): string => COLOR[us ? 'us' : 'them'];
export const percent = (v: number): string => (v > 0 && v < 0.005 ? '<1%' : `${Math.round(v * 100)}%`);

/** What the pointer reads over something: a name, and lines under it. */
export const note = (title: string, ...lines: (string | null | undefined | false)[]) => ({ 'data-tip-title': title, 'data-tip': lines.filter(Boolean).join('\n') || undefined });

export function RoleGlyph({ role, named = true, className = '' }: { role: string | null | undefined; /** Its word is a note over the icon. */ named?: boolean; className?: string }) {
  const Icon = roleIcon(role);
  if (!Icon) return <span className={`pp-role ${className}`} />;
  return <span className={`pp-role ${className}`} data-tip-title={named ? role ?? undefined : undefined}><Icon aria-hidden />{named && <span className="sr-only">{role}</span>}</span>;
}

/** The nick, to the player's Dotabuff. */
export function Nick({ slot, max, min = 9, style, className = '' }: { slot: Slot; max: number | string; min?: number; style?: CSSProperties; className?: string }) {
  return <a href={`https://www.dotabuff.com/players/${slot.sid32}`} target="_blank" rel="noopener noreferrer" className={`pp-nick ${className}`}><Fit text={slot.name} max={max} min={min} style={style} /></a>;
}

/** How much is known about a player, and why: a coloured dot, with the words beside it where there is room. */
export function DataDot({ pm, words }: { pm: PlayerModel; words?: boolean }) {
  const t = usePrepWords();
  const level = dataLevel(pm.p);
  return (
    <span className="pp-data" {...note(`${pm.p.name}: ${DATA_LABEL[level]}`, pm.p.why.join(' '), (level === 'none' || level === 'low') && t('player.careful'))}>
      <i data-level={level} />{words ? t(`level.${level}`) : <span className="sr-only">{t(`level.${level}`)}</span>}
    </span>
  );
}

/** What is known about a player on a hero. */
export function useHeroNote() {
  const t = usePrepWords();
  return (pm: PlayerModel, hero: number, window: Window = 'all') => {
    const known = pm.p.heroes.get(hero);
    const { games, wins } = gamesWith(pm, hero, window);
    const count = games ? t('player.record', { n: games, wins: percent(wins / games) }) : t('hero.games', { n: 0 });
    const positions = known?.pos.map((n, i) => (n ? `${i + 1} (${n})` : '')).filter(Boolean).join(', ');
    return note(heroName(hero), known ? `${window === 'all' ? '' : `${WINDOW_LABEL[window]}: `}${count}` : t('hero.never'), positions && t('hero.positions', { list: positions }), t('hero.chance', { p: percent(pm.like.get(hero) ?? 0) }));
  };
}

/** What the plan expects at a step, and why. */
export function usePlanNote() {
  const t = usePrepWords();
  return (x: PlanStep) => note(
    t('plan.note', { n: x.i + 1, pick: String(x.pick), us: String(x.us), hero: heroName(x.hero) }),
    `${say(x.reason)}${x.p != null && !x.reason.includes('%') ? ` (${percent(x.p)})` : ''}`,
    !x.pick && x.us && x.player && x.when != null && t('plan.tooLate', { p: percent(x.when), name: x.player.p.name }),
  );
}

/** A hero's wide portrait; a banned one is grey with a line through it. */
export function HeroPic({ hero, width = '100%', ban, className = '' }: { hero: number; width?: number | string; ban?: boolean; className?: string }) {
  return <span className={`pp-pic ${className}`} data-ban={ban ? '' : undefined} style={vars({ '--w': typeof width === 'number' ? `${width}px` : width })}><HeroWide hero={hero} />{ban && <i />}</span>;
}

/** Text as large as its box and its own size allow, never cut; in the page's font. */
export const Plain = ({ text, max, min = 7.5, lines, muted }: { text: string; max: number; min?: number; lines?: 1 | 2; muted?: boolean }) =>
  <Fit text={text} max={max} min={min} lines={lines} font="text" style={{ color: muted ? 'var(--ink-muted)' : 'var(--ink)' }} />;

export const Quiet = ({ className = '', children, ...rest }: ComponentPropsWithoutRef<'button'>) => <button type="button" className={`st-quiet pp-quiet ${className}`} {...rest}>{children}</button>;
export const Restore = ({ children, onClick }: { children: ReactNode; onClick: () => void }) => <Quiet onClick={onClick}><RefreshCw aria-hidden />{children}</Quiet>;
export const positionOf = (slot: Slot): string => roleLabel(slot.role ?? undefined);
