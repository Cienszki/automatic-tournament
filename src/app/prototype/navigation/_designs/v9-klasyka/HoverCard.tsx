'use client';

// A small card over a team's or a player's name after a short pause: crest, record, next match.
// It listens to the whole page, so the names in every shared screen get it without knowing.

import { useTranslations } from 'next-intl';
import React, { useEffect, useState } from 'react';
import { useSeason } from '../../_shared/context';
import { useNav } from '../../_shared/nav';
import { Form, PlayerAvatar, TeamCrest } from '../../_shared/pieces/basics';
import { scoreOf, statsPlayer } from '../../_shared/pieces/team';
import { BASE, parsePath, pathOf, type Place } from '../../_shared/places';
import { words } from '../../_shared/season/time';
import { t as shared } from '../../_shared/text';

interface Shown { place: Place; left: number; top: number; above: boolean }

function TeamCard({ id }: { id: string }) {
  const season = useSeason();
  const t = useTranslations('v9');
  const team = season.team(id);
  if (!team) return null;
  const row = season.tableOf(team.id)?.rows.find((r) => r.team.id === team.id);
  const rec = season.recordOfTeam(team.id);
  const next = season.nextOf(team.id);
  const last = season.lastOf(team.id);
  const m = next ?? last;
  const opp = m ? season.opponent(m, team.id) : null;
  const w = m?.at != null ? words(m.at, season.zone) : null;
  return (
    <>
      <div className="flex items-center gap-3">
        <TeamCrest team={team} size={44} />
        <div className="min-w-0">
          <p className="font-logik-extended-bold uppercase text-[13px] leading-tight [overflow-wrap:anywhere]" style={{ color: 'var(--ink-title)' }}>{team.name}</p>
          <p className="text-[12px] mt-0.5 tabular-nums" style={{ color: 'var(--ink-muted)' }}>
            {[season.has.groups && season.drawn ? team.group?.name : null, row && row.played > 0 ? t('hover.place', { n: row.place }) : null, rec.w + rec.l + rec.d > 0 ? `${rec.w}–${rec.l}` : null].filter(Boolean).join(' · ') || shared('common.mmr', { n: team.totalMmr.toLocaleString('pl-PL') })}
          </p>
        </div>
        {row && row.form.length > 0 && <Form results={row.form} className="ml-auto self-start mt-1" />}
      </div>
      {m && opp && (
        <p className="mt-3 pt-2.5 text-[12.5px] flex items-center gap-2" style={{ borderTop: '1px solid var(--line)' }}>
          <span style={{ color: 'var(--ink-muted)' }}>{t(next ? 'hover.next' : 'hover.last')}</span>
          <TeamCrest team={opp} size={16} />
          <span className="truncate font-semibold">{opp.name}</span>
          <span className="ml-auto tabular-nums whitespace-nowrap" style={{ color: 'var(--ink-muted)' }}>{m.status === 'done' ? (m.a === team.id ? `${m.scoreA}:${m.scoreB}` : `${m.scoreB}:${m.scoreA}`) : w ? `${w.weekday} ${w.time}` : ''}</span>
        </p>
      )}
    </>
  );
}

function PlayerCard({ team: teamId, id }: { team: string; id: string }) {
  const season = useSeason();
  const t = useTranslations('v9');
  const player = season.player(teamId, id);
  const team = season.team(teamId);
  if (!player || !team) return null;
  const x = statsPlayer(season, player.id);
  const score = scoreOf(season, player.id);
  return (
    <div className="flex items-center gap-3">
      <PlayerAvatar player={player} size={44} />
      <div className="min-w-0">
        <p className="font-semibold text-[14px] truncate">{player.name}</p>
        <p className="text-[12px] flex items-center gap-1.5 min-w-0" style={{ color: 'var(--ink-muted)' }}><TeamCrest team={team} size={14} /><span className="truncate">{[team.name, player.role].filter(Boolean).join(' · ')}</span></p>
        {x && x.perfs.length > 0 && <p className="text-[12px] tabular-nums mt-0.5" style={{ color: 'var(--ink-muted)' }}>{t('hover.games', { n: x.perfs.length })}{score !== null && ` · ${score.toFixed(1)} pkt`}</p>}
      </div>
    </div>
  );
}

export function HoverCards() {
  const nav = useNav();
  const [shown, setShown] = useState<Shown | null>(null);
  const here = pathOf(nav.place);

  useEffect(() => { setShown(null); }, [nav.moves]);
  useEffect(() => {
    let timer = 0;
    let hide = 0;
    let current: Element | null = null;
    const later = () => { window.clearTimeout(hide); hide = window.setTimeout(() => setShown(null), 140); };
    const over = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const target = e.target as Element;
      if (target.closest?.('.v9-hovercard')) { window.clearTimeout(hide); return; }
      const a = target.closest?.('a');
      if (a === current) return;
      current = a;
      window.clearTimeout(timer);
      const href = a?.getAttribute('href') ?? '';
      if (!a || !href.startsWith(BASE) || a.hasAttribute('data-v9-crest') || a.closest('.v9-head, .v9-tabbar, .v9-pop, dialog')) { later(); return; }
      const place = parsePath(href.split('?')[0]);
      if ((place.kind !== 'team' && place.kind !== 'player') || pathOf(place) === here) { later(); return; }
      timer = window.setTimeout(() => {
        const r = a.getBoundingClientRect();
        const above = r.bottom + 150 > window.innerHeight;
        window.clearTimeout(hide);
        setShown({ place, left: Math.max(8, Math.min(r.left, window.innerWidth - 308)), top: above ? r.top - 8 : r.bottom + 8, above });
      }, 450);
    };
    const away = () => { window.clearTimeout(timer); current = null; setShown(null); };
    document.addEventListener('pointerover', over);
    window.addEventListener('scroll', away, true);
    document.addEventListener('pointerdown', away);
    return () => { document.removeEventListener('pointerover', over); window.removeEventListener('scroll', away, true); document.removeEventListener('pointerdown', away); window.clearTimeout(timer); window.clearTimeout(hide); };
  }, [here]);

  if (!shown) return null;
  return (
    <div role="tooltip" className="v9-hovercard v9-pop fixed z-[45] w-[300px] p-3.5"
      style={{ left: shown.left, top: shown.top, transform: shown.above ? 'translateY(-100%)' : undefined, background: 'var(--surface)', color: 'var(--ink)', border: '1px solid var(--line-strong)', boxShadow: '0 20px 50px -12px rgba(0,0,0,.45)' }}>
      {shown.place.kind === 'team' && <TeamCard id={shown.place.id} />}
      {shown.place.kind === 'player' && <PlayerCard team={shown.place.team} id={shown.place.id} />}
    </div>
  );
}
