'use client';

// Historie ("Scena"): one story at a time fills the page; it moves on by itself, by a click, and by the
// two words under it.

import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { HeroFigure } from '@/ui/hero-figure';
import type { Story } from '../../domain/views/stories';
import { mist } from '../mist';
import { useStatistic, useStats, useWords } from '../stats-context';
import { StatsPage } from '../kit/form';
import { Crest, Face, Fit, Muted } from '../kit/parts';
import './stories.css';

/** How long a story stays, in ms; stories.css draws the same time. */
const STAY = 6000;

/** A story's three lines of words. */
function useTold(): (story: Story) => { kicker: string; title: string; sub: string } {
  const t = useWords();
  const s = useStatistic();
  const { person, club, hero } = useStats();
  return ({ id, player, team, args }) => {
    const [kind, about] = id.startsWith('rec-') ? ['record', id.slice(4)] : id.startsWith('roast-') ? ['roast', id.slice(6)] : [id, ''];
    const name = person(player)?.name ?? club(team)?.name ?? '';
    const words = {
      ...args, name, statistic: kind === 'record' ? s(`name.${about}`) : '', hero: hero(Number(args.hero ?? 0)), other: hero(Number(args.other ?? 0)),
      team: club(String(args.team ?? ''))?.name ?? '', rival: club(String(args.rival ?? ''))?.name ?? '',
    };
    if (kind === 'roast') return { kicker: t('story.roast', { what: t(`story.roasts.${about}.label`) }), title: name, sub: t(`story.roasts.${about}.told`, words) };
    const line = (part: string) => (t.has(`story.${kind}.${part}`) ? t(`story.${kind}.${part}`, words) : '');
    return { kicker: line('kicker'), title: line('title') || name, sub: line('sub') };
  };
}

export function Stories({ view }: { view: Story[] }) {
  const t = useWords();
  const told = useTold();
  const [i, setI] = useState(0);
  const [held, setHeld] = useState(false);
  const n = view.length;
  useEffect(() => {
    // With reduced motion nothing moves by itself.
    if (held || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setTimeout(() => setI((x) => (x + 1) % n), STAY);
    return () => window.clearTimeout(timer);
  }, [i, held, n]);
  const story = view[i];
  const { kicker, title, sub } = told(story);
  const go = (to: number) => mist(() => setI((to + n) % n));
  return (
    <StatsPage>
      <div className="tale">
        <div className="tale-bars">
          {view.map((x, k) => (
            <button key={x.id} type="button" aria-label={told(x).kicker} aria-current={k === i ? 'true' : undefined} onClick={() => go(k)}>
              <span data-past={k < i ? '' : undefined}>{k === i && <i key={`${i}${held}`} data-held={held ? '' : undefined} />}</span>
            </button>
          ))}
          <button type="button" className="stat-quiet tale-hold" aria-label={t(held ? 'resume' : 'pause')} onClick={() => setHeld(!held)}>{held ? <Play aria-hidden /> : <Pause aria-hidden />}</button>
        </div>
        <button type="button" key={story.id} onClick={() => go(i + 1)} className="tale-page">
          {story.hero ? <span className="tale-hero"><span className="stat-floor" /><HeroFigure heroId={story.hero} width={1080} lead shadow /></span>
            : <span className="tale-hero tale-crest"><Who story={story} size="var(--alone)" /></span>}
          <span className="tale-words stat-up">
            <span className="tale-kicker"><Fit text={kicker} max="1em" min={13} className="!text-[color:var(--ink-heading)]" /></span>
            <span className="tale-big"><Fit text={story.big} max="1em" className="!text-[color:var(--mark)] !leading-none" /></span>
            <span className="tale-who"><Who story={story} size="var(--who)" /><span className="flex-1 min-w-0"><span className="tale-title"><Fit text={title} max="1em" min={15} lines={2} /></span>{sub && <Muted className="tale-sub">{sub}</Muted>}</span></span>
          </span>
        </button>
        <div data-keep="" className="tale-turns">
          <Turn label={t('previousStory')} onClick={() => go(i - 1)}><ChevronLeft aria-hidden /><Neighbour word={t('previousOne')} name={told(view[(i + n - 1) % n]).kicker} /></Turn>
          <span className="tale-at font-logik-extended-bold">{t.rich('at', { n: i + 1, all: n, muted: (x) => <Muted>{x}</Muted> })}</span>
          <Turn label={t('nextStory')} onClick={() => go(i + 1)}><Neighbour word={t('nextOne')} name={told(view[(i + 1) % n]).kicker} /><ChevronRight aria-hidden /></Turn>
        </div>
      </div>
    </StatsPage>
  );
}

function Who({ story, size }: { story: Story; size: string }) {
  const { person, club } = useStats();
  return story.player ? <Face person={person(story.player)} size={size} large /> : story.team ? <Crest club={club(story.team)} size={size} /> : null;
}

const Turn = ({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) => <button type="button" className="tale-turn" aria-label={label} onClick={onClick}>{children}</button>;
const Neighbour = ({ word, name }: { word: string; name: string }) => <span className="tale-neighbour"><Muted className="block text-[13px]">{word}</Muted><b>{name}</b></span>;
