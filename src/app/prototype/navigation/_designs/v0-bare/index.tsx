'use client';

// v0: no design. A list of every place and the screen in a pane whose width can be set (?w=360), to
// test the foundation alone. `?at=0..100` shows the whole page at that share of the season (SeasonAt).

import { PlaceLink, useEscapeUp, useFocusOnMove, useNav, useShortcuts } from '../../_shared/nav';
import { useTranslations } from 'next-intl';
import { SeasonAt, useHeadlines, useNow, usePersona, useSeason } from '../../_shared/context';
import { DesignMessages } from '../../_shared/DesignMessages';
import { PlaceScreen } from '../../_shared/screens/PlaceScreen';
import type { Place } from '../../_shared/places';
import { neighbours, statsPages, titleOf } from '../../_shared/season/resolve';
import { sections } from '../../_shared/season/search';
import { words } from '../../_shared/season/time';
import { usePickerCorner } from '../../_shared/picker';

const WIDTHS = ['', '360', '700', '1100', '1600', '2400'];

const pl = { schedule: 'Terminarz', teams: 'Drużyny', guest: 'gość', width: 'Cała szerokość' };

export default function Bare() {
  const nav = useNav();
  const { span } = useSeason();
  const share = Number(nav.query('at'));
  const page = <DesignMessages ns="v0" messages={pl}><Page /></DesignMessages>;
  return nav.query('at') !== null && Number.isFinite(share) ? <SeasonAt at={span.start + ((span.end - span.start) * share) / 100}>{page}</SeasonAt> : page;
}

function Page() {
  const t = useTranslations('v0');
  const nav = useNav();
  const season = useSeason();
  const persona = usePersona();
  const stories = useHeadlines();
  const now = words(useNow(1000), season.zone);
  const ref = useFocusOnMove<HTMLElement>();
  useEscapeUp();
  usePickerCorner('bottom-right');
  useShortcuts([
    { keys: 'g s', label: t('schedule'), run: () => nav.go({ kind: 'schedule' }) },
    { keys: 'g t', label: t('teams'), run: () => nav.go({ kind: 'teams' }) },
  ]);
  const w = nav.query('w');
  const only = nav.query('only') !== null;
  const { prev, next } = neighbours(season, nav.place);
  const team = persona.team ?? season.teams[0];
  const more: Place[] = [
    ...(team ? [team.place, ...team.players.slice(0, 2).map((p) => p.place)] : []), ...season.tables.map((x) => x.group.place),
    ...(season.liveMatch ? [season.liveMatch.place] : []), ...(season.nextMatch ? [season.nextMatch.place] : []), ...season.lastResults(2).map((m) => m.place),
    { kind: 'account', tab: 'profile' }, { kind: 'account', tab: 'matches' }, { kind: 'account', tab: 'roster' }, { kind: 'account', tab: 'availability' }, { kind: 'account', tab: 'register' },
    { kind: 'signin' }, { kind: 'notifications' }, { kind: 'caster' }, { kind: 'admin' }, { kind: 'card-game' }, { kind: 'team', id: 'nie-ma' },
    ...statsPages(season).map((p) => p.place),
  ];
  const screen = <main ref={ref} className="min-w-0" style={{ width: w ? `${w}px` : '100%', height: only ? '100dvh' : 'calc(100dvh - 120px)', minHeight: 500 }}><PlaceScreen place={nav.place} /></main>;
  if (only) return screen;
  return (
    <div>
      <div className="h-[120px] overflow-auto p-2 text-[12px] leading-6" style={{ color: 'var(--ink)', borderBottom: '1px solid var(--line)' }}>
        <b>{titleOf(season, nav.place)}</b> {now.weekday} {now.date} {now.time} · {season.phase} · {persona.name ?? t('guest')} · {nav.direction} · {prev && <PlaceLink to={prev} className="underline">‹</PlaceLink>} {next && <PlaceLink to={next} className="underline">›</PlaceLink>} · {WIDTHS.map((x) => <button key={x} type="button" className="underline mr-2" onClick={() => nav.setQuery({ w: x || null })}>{x || t('width')}</button>)}
        <div>{[...sections(season).map((s) => s.place), ...more].map((p, i) => <PlaceLink key={i} to={p} className="underline mr-3 whitespace-nowrap">{titleOf(season, p)}</PlaceLink>)}</div>
        <div>{stories.map((s) => <PlaceLink key={s.id} to={s.place} className="mr-4 whitespace-nowrap">{s.text}</PlaceLink>)}</div>
      </div>
      {screen}
    </div>
  );
}
