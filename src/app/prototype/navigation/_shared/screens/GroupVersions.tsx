'use client';

// Five versions of the groups' tables for the owner to choose from: "Grupy" with the place, the logo,
// the name, matches and points only; and a tab for each group with every number and who played whom.
// 1 Obok siebie, 2 Jedna tabela, 3 Paski, 4 Strefy, 5 Drużyna. A throwaway.

import React, { useState } from 'react';
import { useSeason } from '../context';
import { PlaceLink } from '../nav';
import { useVariant } from '../picker';
import { TeamCrest } from '../pieces/basics';
import { dash, groupColor, TableHeading } from '../pieces/GroupTable';
import type { Season, SeasonMatch, Table, TableRow } from '../season/season';
import { tableLines, tiesOf } from '../season/tables';
import { words } from '../season/time';
import type { Team } from '../season/world';
import { t } from '../text';
import './groups.css';

const NAMES = ['Obok siebie', 'Jedna tabela', 'Paski punktów', 'Strefy', 'Wybrana drużyna'];
export const useGroupVersion = () => useVariant('tables', 'Tabele grup', NAMES, 4);

interface Zone { label: string | null; tone: 'in' | 'step' | 'out'; rows: TableRow[] }

/** The table cut where the teams' roads part; each part with what waits for it. */
function zonesOf(season: Season, table: Table): Zone[] {
  const zones: Zone[] = [];
  let from = 0;
  let rest: string | null = season.has.divisions ? null : t('standings.out');
  for (const line of tableLines(season, table)) {
    zones.push({ label: line.tone === 'out' ? null : line.label, tone: line.tone === 'out' ? 'step' : line.tone, rows: table.rows.slice(from, line.after) });
    if (line.tone === 'out') rest = line.label;
    from = line.after;
  }
  zones.push({ label: zones.length ? rest : null, tone: 'out', rows: table.rows.slice(from) });
  return zones.filter((z) => z.rows.length);
}

const Name = ({ team, size = 34 }: { team: Team; size?: number }) => <PlaceLink to={team.place} className="gv-team"><TeamCrest team={team} size={size} /><span>{team.name}</span></PlaceLink>;
const Label = ({ zone, span }: { zone: Zone; span: number }) => (zone.label ? <tr className="gv-line" data-tone={zone.tone}><td colSpan={span}><div><span>{zone.label}</span></div></td></tr> : null);

// -- "Grupy": the simple tables -------------------------------------------------------------------

function Simple({ table, v }: { table: Table; v: number }) {
  const season = useSeason();
  const zones = zonesOf(season, table);
  const most = Math.max(1, ...table.rows.map((r) => r.points));
  const side = v === 2;
  const span = side ? 6 : 5;
  return (
    <section className="gv-one">
      <TableHeading name={table.group.name} to={table.group.place} color={groupColor(table.group, season.has.divisions)} medal={table.group.medalUrl} />
      <table className="gv gv-simple">
        <thead><tr>{side && <th />}<th /><th /><th>{t('standings.played')}</th><th>{t('standings.pts')}</th></tr></thead>
        {zones.map((z, k) => (
          <tbody key={k} data-tone={z.tone} data-zone={k}>
            {v === 4 && <Label zone={z} span={span} />}
            {z.rows.map((r, i) => (
              <tr key={r.team.id} className="gv-row" style={{ '--part': `${(100 * r.points) / most}%` } as React.CSSProperties}>
                {side && i === 0 && <td rowSpan={z.rows.length} className="gv-side" data-tone={z.tone}><span>{z.label}</span></td>}
                <td className="gv-place">{r.place}</td><td className="gv-name"><Name team={r.team} size={v === 5 && k === 0 ? 48 : v === 5 && z.tone === 'out' ? 26 : 34} /></td><td className="gv-num">{r.played}</td><td className="gv-pts">{r.points}</td>
              </tr>
            ))}
            {!side && v !== 4 && <Label zone={z} span={span} />}
          </tbody>
        ))}
      </table>
    </section>
  );
}

export function GroupsOverview() {
  const season = useSeason();
  const v = useGroupVersion();
  const n = season.tables.length;
  return <div className="gv-page gv-all" data-v={v} data-n={n === 4 ? 2 : Math.min(n, 3)}>{season.tables.map((x) => <Simple key={x.group.id} table={x} v={v} />)}</div>;
}

// -- One group ------------------------------------------------------------------------------------

function useMeeting(table: Table) {
  const season = useSeason();
  return (a: string, b: string) => season.h2h(a, b).find((m) => m.groupId === table.group.id && m.kind !== 'tiebreak');
}

const ofRow = (m: SeasonMatch, id: string): [number, number] => (m.a === id ? [m.scoreA ?? 0, m.scoreB ?? 0] : [m.scoreB ?? 0, m.scoreA ?? 0]);
const toneOf = (m: SeasonMatch, id: string) => (m.status === 'live' ? 'live' : m.status !== 'done' ? 'next' : m.winnerId === null ? 'draw' : m.winnerId === id ? 'won' : 'lost');

function Cell({ row, col, m, gap }: { row: Team; col: Team; m: SeasonMatch | undefined; gap?: boolean }) {
  const season = useSeason();
  if (row.id === col.id || !m) return <td className="gv-cell" data-tone={row.id === col.id ? 'self' : 'none'} data-gap={gap ? '' : undefined} />;
  const scored = m.status === 'done' || m.status === 'live';
  return (
    <td className="gv-cell" data-tone={toneOf(m, row.id)} data-gap={gap ? '' : undefined}>
      <PlaceLink to={m.place} aria-label={`${row.name} – ${col.name}`} title={`${row.name} – ${col.name}`}>{scored ? dash(...ofRow(m, row.id)) : m.at !== null ? words(m.at, season.zone).date : ''}</PlaceLink>
    </td>
  );
}

const ColumnCrest = ({ team, gap }: { team: Team; gap?: boolean }) => <th className="gv-col" data-gap={gap ? '' : undefined}><PlaceLink to={team.place} title={team.name}><TeamCrest team={team} size={28} alt={team.name} /></PlaceLink></th>;

/** Who played whom, on its own beside the table. */
function Cross({ table, lit }: { table: Table; lit?: string }) {
  const meet = useMeeting(table);
  const teams = table.rows.map((r) => r.team);
  return (
    <table className="gv gv-cross">
      <thead><tr><th />{teams.map((x) => <ColumnCrest key={x.id} team={x} />)}</tr></thead>
      <tbody>{teams.map((row) => <tr key={row.id} data-lit={lit === row.id ? '' : undefined} data-away={lit && lit !== row.id ? '' : undefined}><th><PlaceLink to={row.place} title={row.name}><TeamCrest team={row} size={28} alt={row.name} /></PlaceLink></th>{teams.map((col) => <Cell key={col.id} row={row} col={col} m={row.id === col.id ? undefined : meet(row.id, col.id)} />)}</tr>)}</tbody>
    </table>
  );
}

/** Neustadtl stands in the table only where it decided between teams level on points, and only beside those. */
function useNeustadtl(table: Table): Map<string, number> | null {
  const out = new Map<string, number>();
  for (const [id, tie] of tiesOf(table)) {
    const k = tie.rules.indexOf('neustadtl');
    const value = tie.rows.find((r) => r.team.id === id)?.values[k];
    if (k >= 0 && value !== null && value !== undefined) out.set(id, value);
  }
  return out.size ? out : null;
}

const num = (n: number) => n.toLocaleString('pl-PL');

function Full({ table, bars, picked, pick }: { table: Table; bars?: boolean; picked?: string; pick?: (id: string) => void }) {
  const season = useSeason();
  const draws = table.rows.some((r) => r.draws > 0);
  const neustadtl = useNeustadtl(table);
  const most = Math.max(1, ...table.rows.map((r) => r.points));
  const heads = [t('standings.played'), 'W', ...(draws ? ['R'] : []), 'P', t('standings.games'), ...(neustadtl ? ['Neustadtl'] : []), t('standings.pts')];
  return (
    <table className="gv gv-full" data-bars={bars ? '' : undefined}>
      <thead><tr><th /><th />{heads.map((h) => <th key={h}>{h}</th>)}</tr></thead>
      {zonesOf(season, table).map((z, k) => (
        <tbody key={k} data-tone={z.tone}>
          {z.rows.map((r) => (
            <tr key={r.team.id} className="gv-row" style={{ '--part': `${(100 * r.points) / most}%` } as React.CSSProperties} data-picked={picked === r.team.id ? '' : undefined} onMouseEnter={pick && (() => pick(r.team.id))}>
              <td className="gv-place">{r.place}</td><td className="gv-name"><Name team={r.team} /></td>
              <td className="gv-num">{r.played}</td><td className="gv-num">{r.wins}</td>{draws && <td className="gv-num">{r.draws}</td>}<td className="gv-num">{r.losses}</td>
              <td className="gv-num">{dash(r.gamesWon, r.gamesLost)}</td>{neustadtl && <td className="gv-num gv-soft">{neustadtl.has(r.team.id) ? num(neustadtl.get(r.team.id)!) : ''}</td>}<td className="gv-pts">{r.points}</td>
            </tr>
          ))}
          <Label zone={z} span={2 + heads.length} />
        </tbody>
      ))}
    </table>
  );
}

/** The numbers and who played whom in one table; `split`: its parts stand apart, down and across. */
function Merged({ table, split }: { table: Table; split?: boolean }) {
  const season = useSeason();
  const meet = useMeeting(table);
  const neustadtl = useNeustadtl(table);
  const draws = table.rows.some((r) => r.draws > 0);
  const zones = zonesOf(season, table);
  const teams = table.rows.map((r) => r.team);
  const starts = new Set(split ? zones.slice(1).map((z) => z.rows[0].team.id) : []);
  return (
    <table className="gv gv-merged" data-split={split ? '' : undefined}>
      <thead><tr><th /><th />{teams.map((x) => <ColumnCrest key={x.id} team={x} gap={starts.has(x.id)} />)}<th>{t('standings.played')}</th><th>{t('standings.record')}</th><th>{t('standings.games')}</th>{neustadtl && <th>Neustadtl</th>}<th>{t('standings.pts')}</th></tr></thead>
      {zones.map((z, k) => (
        <tbody key={k} data-tone={z.tone}>
          {split && <Label zone={z} span={7 + teams.length} />}
          {z.rows.map((r) => (
            <tr key={r.team.id} className="gv-row">
              <td className="gv-place">{r.place}</td><td className="gv-name"><Name team={r.team} size={30} /></td>
              {teams.map((col) => <Cell key={col.id} row={r.team} col={col} gap={starts.has(col.id)} m={col.id === r.team.id ? undefined : meet(r.team.id, col.id)} />)}
              <td className="gv-num">{r.played}</td><td className="gv-num">{draws ? `${r.wins}–${r.draws}–${r.losses}` : dash(r.wins, r.losses)}</td><td className="gv-num">{dash(r.gamesWon, r.gamesLost)}</td>
              {neustadtl && <td className="gv-num gv-soft">{neustadtl.has(r.team.id) ? num(neustadtl.get(r.team.id)!) : ''}</td>}<td className="gv-pts">{r.points}</td>
            </tr>
          ))}
          {!split && <Label zone={z} span={7 + teams.length} />}
        </tbody>
      ))}
    </table>
  );
}

/** Version 5: the team under the pointer, all its matches in the group in the order they were played. */
function PickedTeam({ table, team }: { table: Table; team: Team }) {
  const season = useSeason();
  const list = season.matches.filter((m) => m.groupId === table.group.id && m.kind === 'regular' && (m.a === team.id || m.b === team.id)).sort((x, y) => (x.at ?? Infinity) - (y.at ?? Infinity));
  return (
    <div className="gv-picked">
      <h3><TeamCrest team={team} size={36} /><span className="font-logik-extended-bold">{team.name}</span></h3>
      <ol>
        {list.map((m) => {
          const other = season.team((m.a === team.id ? m.b : m.a) ?? '');
          return other && (
            <li key={m.id} data-tone={toneOf(m, team.id)}>
              <PlaceLink to={m.place}><span className="gv-when">{m.at === null ? '' : words(m.at, season.zone).date}</span><TeamCrest team={other} size={24} /><span className="gv-other">{other.name}</span><b>{m.status === 'done' || m.status === 'live' ? dash(...ofRow(m, team.id)) : ''}</b></PlaceLink>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function GroupPage({ table }: { table: Table }) {
  const v = useGroupVersion();
  const [at, setAt] = useState<string | null>(null);
  const picked = table.rows.find((r) => r.team.id === at) ?? table.rows[0];
  return (
    <div className="gv-page" data-v={v}>
      {v === 2 || v === 4 ? <Merged table={table} split={v === 4} />
        : (
          <div className="gv-two">
            <Full table={table} bars={v === 3} {...(v === 5 ? { picked: picked.team.id, pick: setAt } : {})} />
            <div className="gv-right">{v === 5 && <PickedTeam table={table} team={picked.team} />}<Cross table={table} lit={v === 5 ? picked.team.id : undefined} /></div>
          </div>
        )}
    </div>
  );
}
