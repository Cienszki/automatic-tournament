'use client';

// The selector of a team, or of a player, on the pages of Statystyki: a low band of slanted stripes, the
// family of Drużyny's. The chosen team's stripe is open; on a page about a person its five stand in it
// with their positions. The stripes lie one over another, so opening only slides them. On a phone: a row
// of crests, and under it the team's five.

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { roleIcon } from '@/ui/role-icons';
import type { StatsClub, StatsPerson } from '../../domain/views/directory';
import { mist } from '../mist';
import { useStatistic, useStats, vars } from '../stats-context';
import { Slim, Wide } from './form';
import { Crest, Face, Fit } from './parts';

export const ROLES = ['Carry', 'Mid', 'Offlane', 'Soft Support', 'Hard Support'];
/** The positions as words, in their order. */
export const roleKey = (role: string) => role.toLowerCase().replace(' ', '_') as 'carry';

function RoleGlyph({ role }: { role: string | null }) {
  const Icon = roleIcon(role);
  return Icon ? <Icon aria-hidden /> : null;
}

/** A row of crests; on a phone it scrolls, and the chosen one comes into sight. */
export function Crests({ on, pick, size = 38, clubs, off, className = '' }: { on?: string; pick: (id: string) => void; size?: number; clubs?: readonly StatsClub[]; off?: string; className?: string }) {
  const all = useStats().clubs;
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = row.current;
    const chosen = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (el && chosen && el.scrollWidth > el.clientWidth) el.scrollLeft += chosen.getBoundingClientRect().left - el.getBoundingClientRect().left - el.clientWidth / 2 + chosen.offsetWidth / 2;
  }, [on]);
  return (
    <div ref={row} data-keep="" className={`stat-crests ${className}`}>
      {(clubs ?? all).map((c) => (
        <button key={c.id} type="button" data-tip-title={c.name} aria-label={c.name} aria-pressed={c.id === on} disabled={c.id === off} onClick={() => { if (c.id !== on) mist(() => pick(c.id)); }}>
          <Crest club={c} size={size} />
        </button>
      ))}
    </div>
  );
}

interface FanProps {
  clubs: readonly StatsClub[];
  on?: string;
  pick: (id: string) => void;
  /** The band's height: pixels, or a length of the style sheet. */
  h?: number | string;
  people?: readonly StatsPerson[];
  person?: string;
  pickPerson?: (id: string) => void;
  /** A number under a closed stripe's crest, and beside the open one's name. */
  value?: (id: string) => string;
  /** The open stripe's part of the band. */
  share?: number;
}

/** The stripes slide when another opens, not into place while the page comes: only after they were painted once. */
function usePainted(): boolean {
  const [painted, setPainted] = useState(false);
  useEffect(() => {
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => setPainted(true)); });
    return () => cancelAnimationFrame(frame);
  }, []);
  return painted;
}

function Fan({ clubs, on, pick, h = 104, people, person, pickPerson, value, share }: FanProps) {
  const painted = usePainted();
  const at = Math.max(0, clubs.findIndex((c) => c.id === on));
  const style = vars({ '--fan-h': typeof h === 'number' ? `${h}px` : h, '--n': clubs.length, '--share': share ?? (people ? 0.5 : 0.3), '--least': people ? '600px' : '330px', '--most': people ? '940px' : '560px' });
  return (
    <div data-keep="" className="fan" data-one={clubs.length < 2 ? '' : undefined} data-painted={painted ? '' : undefined} style={style}>
      <div className="fan-row">
        {clubs.map((club, k) => {
          const open = k === at;
          const own: CSSProperties = { zIndex: k, ...vars({ '--k': k, '--past': k > at ? 1 : 0, '--c': club.color }) };
          const inside = <Inside {...{ club, open, people, person, pickPerson, value }} />;
          return open ? <div key={club.id} className="fan-stripe" data-on="" style={own}>{inside}</div>
            : <button key={club.id} type="button" className="fan-stripe" style={own} aria-label={club.name} data-tip-title={club.name} onClick={() => mist(() => pick(club.id))}>{inside}</button>;
        })}
      </div>
    </div>
  );
}

function Inside({ club, open, people, person, pickPerson, value }: { club: StatsClub; open: boolean } & Pick<FanProps, 'people' | 'person' | 'pickPerson' | 'value'>) {
  return (
    <span className="fan-in">
      <span className="fan-fold fan-shut" data-off={open ? '' : undefined}>
        <Crest club={club} size="var(--fan-crest)" />
        <span className="fan-word"><Fit text={value ? value(club.id) : club.tag || club.name} max={value ? 17 : 12.5} min={7} className="!text-white" /></span>
      </span>
      <span className="fan-fold fan-open" data-off={open ? undefined : ''}>
        <Crest club={club} size="calc(var(--fan-h) * .62)" />
        <span className={people ? 'fan-name-short' : 'fan-name'}><Fit text={club.name} max={people ? 21 : value ? 23 : 27} min={11} lines={2} className="!text-white" /></span>
        {value && <b className="fan-value font-logik-extended-bold">{value(club.id)}</b>}
        {open && people && <Five {...{ people, person, pickPerson }} />}
      </span>
    </span>
  );
}

function Five({ people, person, pickPerson }: { people: readonly StatsPerson[]; person?: string; pickPerson?: (id: string) => void }) {
  const t = useStatistic();
  return (
    <span className="fan-five" style={vars({ '--n': people.length })}>
      {people.map((p) => (
        <button key={p.id} type="button" className="fan-man" aria-pressed={p.id === person} data-tip-title={p.role ? t(`role.${roleKey(p.role)}`) : undefined} onClick={() => { if (p.id !== person) mist(() => pickPerson?.(p.id)); }}>
          <span className="fan-face"><Face person={p} size="calc(var(--fan-h) * .44)" ring={p.id === person ? '#fff' : 'transparent'} /><span className="fan-role"><RoleGlyph role={p.role} /></span></span>
          <span className="fan-word"><Fit text={p.name} max={13.5} min={7} className="!text-white" /></span>
        </button>
      ))}
    </span>
  );
}

const rank = (p: StatsPerson) => { const i = ROLES.indexOf(p.role ?? ''); return i < 0 ? 9 : i; };
/** A team's five in the order of positions, then anybody else who played. */
const fiveOf = (all: readonly StatsPerson[], team: string | null) => all.filter((x) => x.team === team).sort((a, b) => rank(a) - rank(b) || b.games - a.games).slice(0, 6);

/** Any player of the tournament: their team's stripe, and in it the player. */
export function PersonPick({ person, pick, h }: { person: StatsPerson; pick: (id: string) => void; h?: number }) {
  const { people, clubs } = useStats();
  const [team, setTeam] = useState(person.team);
  useEffect(() => setTeam(person.team), [person]);
  const five = fiveOf(people, team);
  // Another team opens on the player of the same position.
  const change = (id: string) => {
    const next = fiveOf(people, id);
    const same = next.find((x) => x.role === person.role) ?? next[0];
    setTeam(id);
    if (same) pick(same.id);
  };
  return (
    <>
      <Wide><Fan clubs={clubs} on={team ?? undefined} pick={change} people={five} person={person.id} pickPerson={pick} h={h} /></Wide>
      <Slim>
        <div className="stat-pick">
          <Crests on={team ?? undefined} pick={change} size={32} />
          <div className="stat-pick-five" data-keep="">
            {five.slice(0, 5).map((x) => (
              <button key={x.id} type="button" aria-pressed={x.id === person.id} onClick={() => mist(() => pick(x.id))}>
                <Face person={x} size={40} /><Fit text={x.name} max={12.5} min={7} className="!text-[color:var(--ink)] text-center" /><RoleGlyph role={x.role} />
              </button>
            ))}
          </div>
        </div>
      </Slim>
    </>
  );
}

/** A team, by its stripe. */
export function TeamPick({ on, pick, h, value, clubs, share }: { on?: string; pick: (id: string) => void; h?: number | string; value?: (id: string) => string; clubs?: readonly StatsClub[]; share?: number }) {
  const all = useStats().clubs;
  const list = clubs ?? all;
  return (
    <>
      <Wide><Fan clubs={list} on={on} pick={pick} h={h} value={value} share={share} /></Wide>
      <Slim><Crests on={on} pick={pick} clubs={list} size={34} /></Slim>
    </>
  );
}
