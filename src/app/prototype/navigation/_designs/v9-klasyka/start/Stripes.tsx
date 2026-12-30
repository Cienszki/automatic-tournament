'use client';

// Every team as one slanted stripe in its colour, as in Drużyny's "Pasy": the crest fills the foot, the name runs
// along it. `open` widens one of them (the one pointed at): its crest over the full height, its whole name and
// how it is doing. `places` adds an empty stripe for every place still free; `split` leaves room in the middle.

import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../../../_shared/context';
import { teamColor } from '../../../_shared/fixtures/crests';
import { standingOf } from '../../../_shared/fixtures/teams';
import { PlaceLink } from '../../../_shared/nav';
import { useBox } from '../../../_shared/pieces/basics';
import { CrestFill } from '../../../_shared/pieces/crestTile';
import type { Team } from '../../../_shared/season/world';
import { CREST_SHAPE, shortName } from '../pasy';
import { BigText } from './BigText';
import './stripes.css';

const SLOPE = Math.tan((16 * Math.PI) / 180);
const GAP = 3;

function Name({ team, room, size }: { team: Team; room: number; size: number }) {
  const el = useRef<HTMLSpanElement>(null);
  const [fits, setFits] = useState(true);
  useEffect(() => { if (el.current) setFits(el.current.offsetWidth <= room); }, [room, size, team.name]);
  return <><span ref={el} aria-hidden className="sp-measure" style={{ fontSize: size }}>{team.name}</span><span aria-hidden className="sp-name" style={{ fontSize: size, maxWidth: room }}>{fits ? team.name : shortName(team.name, team.tag)}</span></>;
}

export function Stripes({ teams, places = 0, height, names, wide = 0, first, split = 0, line }: {
  teams: readonly Team[]; places?: number; height: number; names?: boolean; /** The open stripe's width; 0: none opens. */ wide?: number; first?: string | null; split?: number; line?: (team: Team) => string | null;
}) {
  const season = useSeason();
  const [ref, box] = useBox<HTMLDivElement>();
  const [open, setOpen] = useState<string | null>(first ?? teams[0]?.id ?? null);
  const free = Math.max(0, places - teams.length);
  const n = teams.length + free;
  const lean = SLOPE * height;
  const pad = lean / 2 + 2;
  const at = wide && teams.some((x) => x.id === open) ? open : null;
  const w = box.w ? Math.max(8, (box.w - 2 * pad - split - (n - 1) * GAP - (at ? wide : 0)) / (n - (at ? 1 : 0))) : 0;
  const foot = Math.min(height * 0.42, w * CREST_SHAPE);
  const tile = height / CREST_SHAPE;
  const middle = split ? Math.floor(n / 2) : -1;
  return (
    <div ref={ref} className="sp" style={{ height, paddingInline: pad, gap: GAP }}>
      {w > 0 && Array.from({ length: n }, (_, i) => {
        // Split around a middle, the teams come in from both sides and the free places close in on it.
        const left = Math.ceil(teams.length / 2);
        const team = !split ? teams[i] : i < middle ? (i < left ? teams[i] : undefined) : i >= n - (teams.length - left) ? teams[i - free] : undefined;
        const style = { width: w, marginLeft: i === middle ? split : undefined } as React.CSSProperties;
        if (!team) return <span key={`free${i}`} aria-hidden className="sp-stripe sp-free" style={style} />;
        const on = team.id === at;
        const out = season.drawn && !!standingOf(season, team)?.out;
        return (
          <PlaceLink key={team.id} to={team.place} aria-label={team.name} className={cn('sp-stripe', out && 'sp-out')} data-on={on ? '' : undefined}
            onMouseEnter={() => wide && setOpen(team.id)} onFocus={() => wide && setOpen(team.id)} style={{ ...style, width: on ? wide : w, ['--c' as string]: teamColor(team) }}>
            {on ? (
              <>
                <span className="sp-tile" style={{ width: tile, height }}><CrestFill team={team} w={tile} h={height} big /></span>
                <span className="sp-words" style={{ left: tile + lean / 2 + 18, right: lean / 2 + 14 }}>
                  <span className="sp-big"><BigText text={team.name} max={46} lines={3} valign="bottom" style={{ color: '#fff' }} /></span>
                  {line?.(team) && <span className="sp-line">{line(team)}</span>}
                </span>
              </>
            ) : (
              <>
                {names && w >= 15 && <span className="sp-namebox" style={{ height: height - foot }}><Name team={team} room={(height - foot - 24) / Math.cos((16 * Math.PI) / 180)} size={w >= 44 ? 14 : w >= 28 ? 12.5 : 11} /></span>}
                <span className="sp-crest" style={{ width: w, height: foot }}><CrestFill team={team} w={w} h={foot} /></span>
              </>
            )}
          </PlaceLink>
        );
      })}
    </div>
  );
}
