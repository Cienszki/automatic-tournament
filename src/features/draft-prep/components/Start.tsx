'use client';

// Nothing is chosen until the captain says so: their next match in one press, or any two teams.

import { Crest, Fit, mist, Slim, StatsPage, useChoice, vars, Wide } from '@/features/stats/view';
import type { PrepTeam } from '../domain/context';
import { Back } from './Head';
import { COLOR, usePrepWords } from './pieces';
import { usePrepSeason, type SideKey } from './prep-state';
import './prep.css';

/** The two teams chosen so far, in the address; with both, their preparation opens. */
function usePair() {
  const { teams, team, nextOf, captain, openPair } = usePrepSeason();
  const known = (slug: string) => teams.some((x) => x.slug === slug);
  const [us, setUs] = useChoice<string>('team', '', known);
  const [them, setThem] = useChoice<string>('rival', '', known);
  const of = (slug: string) => teams.find((x) => x.slug === slug) ?? null;
  const [ours, theirs] = [of(us), of(them)];
  const next = ours && nextOf(ours.id);
  return {
    us: ours, them: theirs,
    /** The rival in our nearest match. */
    near: next && team(next.a === ours.id ? next.b : next.a),
    mine: captain?.team ?? null,
    pick: (side: SideKey, x: PrepTeam) => {
      const [a, b] = side === 'us' ? [x, theirs] : [ours, x];
      if (a && b) openPair(a, b);
      else mist(() => (side === 'us' ? setUs(x.slug) : setThem(x.slug)));
    },
  };
}
type Pair = ReturnType<typeof usePair>;

function Band({ side, pair }: { side: SideKey; pair: Pair }) {
  const t = usePrepWords();
  const { teams } = usePrepSeason();
  const [value, other] = side === 'us' ? [pair.us, pair.them] : [pair.them, pair.us];
  const noteOf = (x: PrepTeam) => (side === 'us' ? (x.id === pair.mine?.id ? t('yours') : null) : x.id === pair.near?.id ? t('nearest') : null);
  return (
    <section className="pp-band" aria-label={t(side === 'us' ? 'mine' : 'rival')}>
      <p><b style={{ color: COLOR[side] }}>{t(side === 'us' ? 'mine' : 'rival')}</b><span className="font-logik-extended-bold">{value?.name}</span></p>
      <div className="pp-band-room" style={vars({ '--n': teams.length })}>
        <div className="pp-pick" data-some={value ? '' : undefined}>
          {teams.map((x) => (
            <button key={x.id} type="button" title={x.name} aria-label={x.name} aria-pressed={x.id === value?.id} disabled={x.id === other?.id} style={vars({ '--c': x.color })} onClick={() => pair.pick(side, x)}>
              <span>
                <Crest club={x} size="min(76px, 100cqw / var(--n) * .56, 42cqh)" />
                <span className="pp-named"><span className="pp-full"><Fit text={x.name} max={16} min={8} lines={2} style={{ color: '#fff' }} /></span><span className="pp-tag"><Fit text={x.tag || x.name} max={16} min={8} style={{ color: '#fff' }} /></span></span>
                <span className="text-[13px] tabular-nums text-white/75">{noteOf(x) ? <b className="text-white">{noteOf(x)}</b> : x.elo}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

/** A captain's next match, in the two teams' colours. */
function Next() {
  const t = usePrepWords();
  const { captain, openPair } = usePrepSeason();
  if (!captain?.rival || !captain.next) return null;
  const { team, rival, next } = captain;
  return (
    <button type="button" className="pp-own" style={vars({ '--a': team.color, '--b': rival.color })} onClick={() => openPair(team, rival)}>
      <Crest club={team} size={46} /><b className="font-logik-extended-bold">{team.name}</b>
      <span className="flex-1 text-center"><b className="block text-[16px]">{t('nextMatch')}</b><span className="text-white/80">{next.when ?? t('noTime')}, {t('bestOf', { n: next.bestOf })}</span></span>
      <b className="font-logik-extended-bold">{rival.name}</b><Crest club={rival} size={46} />
    </button>
  );
}

function Lists({ pair }: { pair: Pair }) {
  const t = usePrepWords();
  const { teams, captain, openPair } = usePrepSeason();
  return (
    <div className="flex flex-col gap-6">
      {captain?.rival && <button type="button" className="stat-button !min-h-[64px]" onClick={() => openPair(captain.team, captain.rival!)}><Crest club={captain.rival} size={32} />{t('nextMatchWith', { team: captain.rival.name })}</button>}
      {(['us', 'them'] as const).map((side) => (
        <section key={side} aria-label={t(side === 'us' ? 'mine' : 'rival')}>
          <b style={{ color: COLOR[side] }}>{t(side === 'us' ? 'mine' : 'rival')}</b>
          {teams.map((x) => <button key={x.id} type="button" className="pp-opt" disabled={x.id === (side === 'us' ? pair.them : pair.us)?.id} aria-pressed={x.id === (side === 'us' ? pair.us : pair.them)?.id} onClick={() => pair.pick(side, x)}><Crest club={x} size={28} /><span className="flex-1">{x.name}</span><span className="tabular-nums stat-muted">{x.elo}</span></button>)}
        </section>
      ))}
    </div>
  );
}

export function Start() {
  const t = usePrepWords();
  const { teams, signedIn } = usePrepSeason();
  const pair = usePair();
  if (!teams.length) return <StatsPage className="pp pp-colors"><p className="grid flex-1 place-items-center min-h-[40svh] text-center text-[18px] stat-muted">{t('noTeams')}</p></StatsPage>;
  return (
    <StatsPage className="pp pp-colors">
      <Wide>
        <div className="pp-start">
          <header><Back /><h1 className="font-logik-extended-bold">{t('title')}</h1>{!signedIn && <span className="ml-auto stat-muted">{t('signIn')}</span>}</header>
          <Next />
          <Band side="us" pair={pair} /><Band side="them" pair={pair} />
        </div>
      </Wide>
      <Slim><Lists pair={pair} /></Slim>
    </StatsPage>
  );
}
