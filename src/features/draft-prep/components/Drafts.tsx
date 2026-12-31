'use client';

// What the rival does again and again, and its last drafts step by step, beside each other in time.

import { heroName } from '@/features/stats';
import { Crest, Fit, useRoom } from '@/features/stats/view';
import { formatDay } from '@/platform/format';
import type { PastDraft, PastMove } from '../domain/advice';
import { usePastDrafts } from './advice-hooks';
import { HeroPic, note, usePrepWords } from './pieces';
import { usePrep, usePrepSeason } from './prep-state';

/** Heroes with how many times each. */
export function Tally({ title, heroes, width }: { title: string; heroes: readonly [number, number][]; width: number }) {
  return (
    <div>
      <span className="text-[12.5px] stat-muted">{title}</span>
      <span className="flex gap-1.5 mt-1.5">{heroes.length ? heroes.map(([hero, n]) => <span key={hero} className="block text-center" {...note(`${heroName(hero)}: ${n}×`)}><HeroPic hero={hero} width={width} /><span className="block text-[13px] tabular-nums mt-0.5">{n}×</span></span>) : '–'}</span>
    </div>
  );
}

/** A window this narrow (in the page's pixels) shows a draft in two rows of twelve. */
const TWO_ROWS = 1400;
const HEAD = 118;
const FOOT = 26;

function Moves({ moves, from, draft, stagger }: { moves: PastMove[]; from: number; draft: PastDraft; stagger: boolean }) {
  const t = usePrepWords();
  const { them } = usePrep();
  const { team } = usePrepSeason();
  return (
    <span className="flex items-center gap-[3px]">
      {moves.map((m, i) => {
        const who = m.theirs ? them.team.name : team(draft.opponent)?.name ?? t('drafts.opponent');
        return (
          <span key={i} className="pp-move" data-pick={m.pick ? '' : undefined} data-theirs={m.theirs ? '' : undefined} data-stagger={stagger ? '' : undefined} {...note(t('drafts.move', { n: from + i + 1, pick: String(m.pick), hero: heroName(m.hero) }), m.who ? `${who}, ${m.who}` : who)}>
            <HeroPic hero={m.hero} ban={!m.pick} />
          </span>
        );
      })}
    </span>
  );
}

function Game({ draft, height, two, w }: { draft: PastDraft; height: number; two: boolean; w: number }) {
  const t = usePrepWords();
  const { team, dates } = usePrepSeason();
  const opponent = team(draft.opponent) ?? undefined;
  return (
    <div className="pp-row flex items-center gap-4" style={{ height }}>
      <span className="flex items-center gap-3 shrink-0" style={{ width: Math.min(210, w * 0.17) }}>
        <Crest club={opponent} size={34} />
        <span className="flex-1 min-w-0">
          <Fit text={opponent?.name ?? '?'} max={16} style={{ color: 'var(--ink)' }} />
          <span className="block text-[12.5px] stat-muted"><b style={{ color: draft.won ? 'var(--win)' : 'var(--loss)' }}>{t(draft.won ? 'drafts.won' : 'drafts.lost')}</b>, {t(draft.began ? 'drafts.startedIt' : 'drafts.second')}, {formatDay(draft.start * 1000, 'short', dates)}</span>
        </span>
      </span>
      <span className="flex-1 min-w-0 flex flex-col gap-1.5" style={{ maxWidth: two ? ((height / 2 - 14) * 1.78 * 16) / 1.5 : undefined }}>
        {two ? <><Moves moves={draft.moves.slice(0, 12)} from={0} draft={draft} stagger={false} /><Moves moves={draft.moves.slice(12)} from={12} draft={draft} stagger={false} /></> : <Moves moves={draft.moves} from={0} draft={draft} stagger />}
      </span>
    </div>
  );
}

export function TheirDrafts() {
  const t = usePrepWords();
  const { them } = usePrep();
  const [box, room] = useRoom<HTMLDivElement>();
  const past = usePastDrafts();
  if (past && !past.drafts.length) return <p className="pt-8 text-[16px] max-w-[60ch] stat-muted">{t('drafts.none', { team: them.team.name })}</p>;
  const { w, h } = room ?? { w: 0, h: 0 };
  const two = w < TWO_ROWS;
  const free = h - HEAD - FOOT;
  const fit = Math.max(1, Math.min(6, Math.floor(free / (two ? 104 : 62))));
  const height = Math.min(two ? 150 : 104, free / fit);
  const picture = Math.min(82, (w - 320) / 16 - 7);
  return (
    <div ref={box} className="h-full overflow-hidden">
      {past && room && <>
        <div className="flex items-start justify-between gap-6" style={{ height: HEAD }}>
          <span className="shrink-0"><span className="block font-logik-extended-bold tabular-nums text-[34px] leading-none">{past.wins}:{past.drafts.length - past.wins}</span><span className="block mt-1.5 text-[13px] stat-muted">{t('drafts.began', { n: past.began, all: past.drafts.length })}</span></span>
          <Tally title={t('drafts.bans')} heroes={past.bans} width={picture} /><Tally title={t('drafts.picks')} heroes={past.picks} width={picture} /><Tally title={t('drafts.first')} heroes={past.first} width={picture} />
        </div>
        {past.drafts.slice(0, fit).map((d) => <Game key={d.id} draft={d} height={height} two={two} w={w} />)}
        {past.drafts.length > fit && <p className="pt-1.5 text-[13px] stat-muted">{t('drafts.older', { n: past.drafts.length - fit })}</p>}
      </>}
    </div>
  );
}
