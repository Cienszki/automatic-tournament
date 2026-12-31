'use client';

// The selector of a team, or of a player, on the stats pages (the owner's second round): a low band of
// slanted stripes, the family of Drużyny's. The chosen team's stripe is open; for a page about a person its
// five stand in it with their positions. The stripes lie one over another, so opening only slides them.

import React, { useState } from 'react';
import type { PlayerX, TeamX } from '@/features/stats/domain/model';
import { ROLES } from '@/features/stats/domain/season';
import { cn } from '@/lib/utils';
import { mist } from '../../mist';
import { useBox } from '../../pieces/basics';
import { RoleIcon } from '../../pieces/teamParts';
import { Big, Crest, Crests, Face, ROLE_LABEL, useHub, useTeamColor } from './parts';

const DEG = 14;
const TAN = Math.tan((DEG * Math.PI) / 180);
const GAP = 3;

export function Fan({ teams, on, pick, H = 104, people, person, pickPerson, value, share, className }: {
  teams: TeamX[]; on?: string; pick: (id: string) => void; H?: number; people?: PlayerX[]; person?: string; pickPerson?: (id: string) => void;
  /** A number under a closed stripe's crest, and beside the open one's name. */
  value?: (t: TeamX) => string; share?: number; className?: string;
}) {
  const color = useTeamColor();
  const [ref, box] = useBox<HTMLDivElement>();
  const lean = TAN * H;
  const n = teams.length;
  const room = box.w - lean;
  const wide = n < 2 ? room : Math.min(people ? 940 : 560, Math.max(people ? 600 : 330, room * (share ?? (people ? 0.5 : 0.3))));
  const narrow = n < 2 ? 0 : (room - wide - GAP * (n - 1)) / (n - 1);
  const at = Math.max(0, teams.findIndex((t) => t.id === on));
  const crest = Math.min(H * 0.52, narrow - 10);
  return (
    <div ref={ref} data-keep="" className={cn('fan', className)} style={{ height: H }}>
      {box.w > 0 && (
        <div className="fan-row" style={{ left: lean / 2, width: room, transform: `skewX(-${DEG}deg)` }}>
          {teams.map((t, k) => {
            const open = k === at;
            const mid = lean / 2;
            const inside = (
              <span className="fan-in" style={{ left: -lean / 2, width: wide + lean, transform: `skewX(${DEG}deg)` }}>
                <span className="fan-fold absolute inset-y-0 flex flex-col items-center justify-center gap-1.5" data-off={open ? '' : undefined} style={{ left: mid, width: narrow }}>
                  <Crest x={t} size={crest} />
                  <span className="block w-full px-1 text-center"><Big text={value ? value(t) : t.tag || t.name} max={value ? 17 : 12.5} min={7} style={{ color: '#fff' }} /></span>
                </span>
                <span className="fan-fold absolute inset-y-0 flex items-center gap-4" data-off={open ? undefined : ''} style={{ left: mid + 18, right: mid + 14 }}>
                  <Crest x={t} size={H * 0.62} />
                  <span className="min-w-0" style={{ width: people ? '21%' : undefined, flex: people ? undefined : 1 }}>
                    <Big text={t.name} max={people ? 21 : value ? 23 : 27} min={11} lines={2} style={{ color: '#fff' }} />
                  </span>
                  {value && <b className="shrink-0 font-logik-extended-bold tabular-nums text-[30px] leading-none text-white">{value(t)}</b>}
                  {open && people && <span className="flex-1 min-w-0 h-full grid items-stretch" style={{ gridTemplateColumns: `repeat(${people.length}, minmax(0, 1fr))` }}>
                    {people.map((p) => (
                      <button key={p.id} type="button" className="fan-man" aria-pressed={p.id === person} onClick={() => { if (p.id !== person) mist(() => pickPerson?.(p.id)); }} title={p.role ? ROLE_LABEL[p.role] : undefined}>
                        <span className="relative block"><Face p={p} size={H * 0.44} ring={p.id === person ? '#fff' : 'transparent'} /><span className="fan-role"><RoleIcon role={p.role ?? null} plain className="!w-3.5 !h-3.5" /></span></span>
                        <span className="block w-full px-1 mt-1.5 text-center"><Big text={p.name} max={13.5} min={7} style={{ color: '#fff' }} /></span>
                      </button>
                    ))}
                  </span>}
                </span>
              </span>
            );
            const style = { width: wide, zIndex: k, transform: `translateX(${k * (narrow + GAP) + (k > at ? wide - narrow : 0)}px)`, ['--c' as string]: color(t.id) };
            return open ? <div key={t.id} className="fan-stripe" data-on="" style={style}>{inside}</div>
              : <button key={t.id} type="button" className="fan-stripe" style={style} aria-label={t.name} title={t.name} onClick={() => mist(() => pick(t.id))}>{inside}</button>;
          })}
        </div>
      )}
    </div>
  );
}

/** A team's five in the order of positions, then anybody else who played. */
const fiveOf = (all: PlayerX[], team: string | undefined) => all.filter((x) => x.team?.id === team && x.games).sort((a, b) => rank(a) - rank(b) || b.games - a.games).slice(0, 6);
const rank = (p: PlayerX) => { const i = ROLES.indexOf(p.role as (typeof ROLES)[number]); return i < 0 ? 9 : i; };

/** Any player of the tournament: their team's stripe, and in it the player. */
export function PersonPick({ p, pick, phone, H, className }: { p: PlayerX; pick: (id: string) => void; phone?: boolean; H?: number; className?: string }) {
  const hub = useHub();
  const [team, setTeam] = useState(p.team?.id);
  React.useEffect(() => setTeam(p.team?.id), [p]);
  const teams = hub.model.teams.filter((x) => x.games.length);
  const five = fiveOf(hub.model.players, team);
  // Another team opens on the player of the same position.
  const change = (id: string) => { const next = fiveOf(hub.model.players, id); const same = next.find((x) => x.role === p.role) ?? next[0]; setTeam(id); if (same) pick(same.id); };
  if (phone) return (
    <div className="flex flex-col gap-1">
      <Crests on={team} pick={change} size={32} className="!flex-nowrap overflow-x-auto nav-noscroll [&>*]:shrink-0" />
      <div className="grid grid-cols-5 gap-1" data-keep="">{five.slice(0, 5).map((x) => <button key={x.id} type="button" aria-pressed={x.id === p.id} onClick={() => mist(() => pick(x.id))} className="min-w-0 flex flex-col items-center gap-1 pt-1.5 pb-1" style={{ borderBottom: `3px solid ${x.id === p.id ? 'var(--accent)' : 'transparent'}`, opacity: x.id === p.id ? 1 : 0.65 }}><Face p={x} size={40} /><span className="block w-full text-center"><Big text={x.name} max={12.5} min={7} style={{ color: 'var(--ink)' }} /></span><RoleIcon role={x.role ?? null} plain className="!w-3.5 !h-3.5" /></button>)}</div>
    </div>
  );
  return <Fan teams={teams} on={team} pick={change} people={five} person={p.id} pickPerson={pick} H={H} className={className} />;
}

/** A team, by its stripe. */
export function TeamPick({ on, pick, phone, H, value, teams, className }: { on?: string; pick: (id: string) => void; phone?: boolean; H?: number; value?: (t: TeamX) => string; teams?: TeamX[]; className?: string }) {
  const hub = useHub();
  const list = teams ?? hub.model.teams.filter((x) => x.games.length);
  if (phone) return <Crests on={on} pick={pick} teams={list} size={34} className={cn('!flex-nowrap overflow-x-auto nav-noscroll [&>*]:shrink-0', className)} />;
  return <Fan teams={list} on={on} pick={pick} H={H} value={value} className={className} />;
}
