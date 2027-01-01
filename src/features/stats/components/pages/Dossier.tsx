'use client';

// Dossier gracza ("Plakat"): the player as a poster, their numbers among the players of their position,
// and their latest games under them.

import { showAvg } from '../../domain/metrics';
import type { Dossier as Data, DossierView, PlayedGame } from '../../domain/views/dossier';
import { useNumbers, useStatistic, useStats, useWords, vars } from '../stats-context';
import { usePerson } from '../use-choice';
import { PersonPick } from '../kit/Fan';
import { StatsPage, useFormOf } from '../kit/form';
import { Crest, Face, Fit, HeroWide, Muted, Num, Stand, To, usePlaces } from '../kit/parts';
import './dossier.css';

export function Dossier({ view }: { view: DossierView }) {
  const [person, pick] = usePerson(view.first);
  const data = view.people[person.id];
  return (
    <StatsPage>
      <div className="doss-pick"><PersonPick person={person} pick={pick} /></div>
      {data && <Poster key={person.id} id={person.id} data={data} />}
    </StatsPage>
  );
}

/** What a player is, in one line: their team and position. */
export function useAbout(): (id: string) => string {
  const { person, clubOf } = useStats();
  const s = useStatistic();
  return (id) => { const role = person(id)?.role; return [clubOf(id)?.name, role && s(`role.${role.toLowerCase().replace(' ', '_') as 'carry'}`)].filter(Boolean).join(', '); };
}

function Poster({ id, data }: { id: string; data: Data }) {
  const t = useWords();
  const s = useStatistic();
  const { one } = useNumbers();
  const { person, clubOf } = useStats();
  const about = useAbout();
  const p = person(id);
  return (
    <div className="doss">
      <span className="doss-hero"><Stand hero={p?.hero ?? 0} h="100%" big /></span>
      <div className="doss-who">
        <div className="doss-name">
          <Face person={p} size="var(--face)" large />
          <span className="flex-1 min-w-0"><span className="doss-big"><Fit text={p?.name ?? ''} max="1em" min={18} /></span><span className="doss-team"><Crest club={clubOf(id)} size={24} />{about(id)}</span></span>
        </div>
        <div className="doss-nums">
          <Num v={<span className="stat-mark">{data.score === null ? '–' : one(data.score)}</span>} label={t('perGameShort')} max="var(--num)" />
          <Num v={`${data.wins}:${data.losses}`} label={t('gamesWord')} max="var(--num)" />
          <Num v={data.heroes} label={t('heroesOf', { n: data.heroes })} max="var(--num)" />
        </div>
        <ul className="doss-list">
          {data.standing.map((x) => (
            <li key={x.key}>
              <span className="flex-1">{s(`name.${x.key}`)}</span>
              <b className="font-logik-extended-bold">{showAvg(x.key, x.value)}</b>
              <span className={`doss-place ${x.place <= 3 ? 'stat-mark' : 'stat-muted'}`}>{t('placeOf', { place: x.place, of: x.of })}</span>
              <span aria-hidden className="stat-bar" style={{ width: `${Math.max(3, x.share * 100)}%` }} />
            </li>
          ))}
        </ul>
      </div>
      <Games list={data.games} />
    </div>
  );
}

/** How many games fit in the strip: one for every 150 px. The style sheet cuts the rest before that is known. */
function Games({ list }: { list: readonly PlayedGame[] }) {
  const at = usePlaces();
  const { club } = useStats();
  const { one } = useNumbers();
  const { phone, w } = useFormOf();
  const n = phone ? 12 : w === null ? list.length : Math.max(6, Math.floor(w / 150));
  return (
    <div className="doss-games">
      {list.slice(0, n).map((g, i) => (
        <To key={i} to={at.match(g.match)} className="doss-game">
          <HeroWide hero={g.hero} className="doss-art" style={vars({ '--c': g.win ? 'var(--win)' : 'var(--loss)' })} />
          <span className="doss-kda"><b>{g.kda}</b>{g.score !== null && <Muted>{one(g.score)}</Muted>}</span>
          <Fit text={club(g.rival)?.name ?? ''} max={13} min={8} font="text" className="stat-muted" />
        </To>
      ))}
    </div>
  );
}
