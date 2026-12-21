'use client';

// Signing in, the account (profile, matches, roster, availability, registration) and notifications.
// Signing in only switches the picker's visitor; nothing is sent anywhere.

import { Check, LogOut } from 'lucide-react';
import React from 'react';
import { cn } from '@/lib/utils';
import { useNotifications, useNow, usePersona, useSeason } from '../context';
import type { Persona } from '../fixtures/persona';
import { useKept } from '../kept';
import { PlaceLink, useNav } from '../nav';
import type { AccountTab, Place } from '../places';
import { Empty, FitText, Label, PlayerAvatar, TeamCrest } from '../pieces/basics';
import { DiscordIcon, GoogleIcon, PrimaryLink } from '../pieces/links';
import { Countdown, MatchRow, untilText } from '../pieces/matches';
import { RosterList, TeamColor, TeamMatches } from '../pieces/team';
import { DAY, HOUR, words } from '../season/time';
import type { Team } from '../season/world';
import { t } from '../text';
import { RegisterForm } from './RegisterForm';
import { Screen, type ScreenProps } from './Screen';

/** Both ways in. After signing in the visitor is where they wanted to be. */
export function SignInButtons({ after, className }: { after?: Place; className?: string }) {
  const nav = useNav();
  const season = useSeason();
  // During registration somebody without a team signs in; later a captain, who has the most to see.
  const enter = () => nav.choose({ u: season.registrationOpen ? 'player' : 'captain' }, after);
  const btn = 'h-[52px] px-6 inline-flex items-center justify-center gap-3 font-semibold text-[15px] whitespace-nowrap hover:brightness-110';
  return (
    <div className={cn('flex flex-wrap gap-3', className)}>
      <button type="button" onClick={enter} className={cn(btn, 'text-white')} style={{ background: '#5865F2' }}><DiscordIcon width={22} height={22} />{t('signin.discord')}</button>
      <button type="button" onClick={enter} className={btn} style={{ background: '#fff', color: '#1f1f1f', boxShadow: 'inset 0 0 0 1px #dadce0' }}><GoogleIcon width={22} height={22} />{t('signin.google')}</button>
    </div>
  );
}

export function SignInScreen(props: ScreenProps) {
  const nav = useNav();
  const persona = usePersona();
  const after: Place = nav.previous && nav.previous.kind !== 'signin' ? nav.previous : { kind: 'account', tab: 'profile' };
  if (persona.key !== 'guest') return <AccountScreen tab="profile" {...props} />;
  return (
    <Screen {...props} heading={t('places.signin')}>
      <div className="py-10 flex flex-col items-center gap-6">
        <SignInButtons after={after} className="justify-center" />
        <PlaceLink to={{ kind: 'privacy' }} className="py-2 text-sm hover:underline underline-offset-4" style={{ color: 'var(--ink-muted)' }}>{t('places.privacy')}</PlaceLink>
      </div>
    </Screen>
  );
}

/** The tabs this person has now. */
export function useAccountTabs(): AccountTab[] {
  const season = useSeason();
  const persona = usePersona();
  if (persona.key === 'guest') return [];
  if (persona.team) return season.drawn ? ['profile', 'matches', 'roster', 'availability'] : ['profile', 'roster'];
  return season.registrationOpen ? ['profile', 'register'] : ['profile'];
}

const roleName = (p: Persona) => t(`account.role.${p.isOrganizer ? 'organizer' : p.isCaster ? 'caster' : p.isCaptain ? 'captain' : p.player ? 'player' : 'viewer'}`);

function AccountHead({ persona }: { persona: Persona }) {
  const season = useSeason();
  const { team } = persona;
  const row = team ? season.tableOf(team.id)?.rows.find((r) => r.team.id === team.id) : undefined;
  return (
    <header className="relative text-white site-gutter py-6 flex flex-wrap items-center gap-x-8 gap-y-4" style={{ background: 'linear-gradient(100deg, #0f0f14, #0f0f14 45%, color-mix(in srgb, var(--team, var(--accent)) 38%, #0f0f14))', borderBottom: '2px solid var(--team, var(--accent))' }}>
      <div className="flex items-center gap-5 min-w-0 flex-1 basis-[260px]">
        <PlayerAvatar player={{ name: persona.name ?? '', avatar: persona.avatar }} size={92} className="max-sm:!w-16 max-sm:!h-16" />
        <div className="min-w-0 flex-1">
          <h1 data-screen-title tabIndex={-1}><FitText text={persona.name ?? ''} max={38} min={18} className="font-logik-extended-bold uppercase" /></h1>
          <p className="flex flex-wrap items-center gap-x-5 gap-y-1 mt-1 text-[14px] text-white/75">
            <span className="inline-flex items-center gap-1.5"><DiscordIcon width={15} height={15} />{persona.discord}</span><span>{roleName(persona)}</span>
          </p>
        </div>
      </div>
      {team && (
        <PlaceLink to={team.place} className="flex items-center gap-4 min-w-0 basis-[240px] flex-1 sm:flex-row-reverse sm:text-right hover:opacity-90">
          <TeamCrest team={team} size={76} className="max-sm:!w-12 max-sm:!h-12" />
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] text-white/65">{[team.tag && `[${team.tag}]`, row && row.played > 0 ? t('team.place', { n: season.rankOf(team.id) }) : null].filter(Boolean).join(' · ')}</span>
            <FitText text={team.name} max={32} min={15} lines={2} className="font-logik-extended-bold uppercase" />
          </span>
        </PlaceLink>
      )}
    </header>
  );
}

function Tabs({ tabs, current }: { tabs: AccountTab[]; current: AccountTab }) {
  if (tabs.length < 2) return null;
  return (
    <nav className="site-gutter flex gap-x-7 overflow-x-auto nav-noscroll" style={{ borderBottom: '1px solid var(--line)' }}>
      {tabs.map((x) => (
        <PlaceLink key={x} to={{ kind: 'account', tab: x }} replace className={cn('shrink-0 py-3.5 text-[15px] border-b-2', x === current ? 'font-bold' : 'border-transparent opacity-75 hover:opacity-100')} style={x === current ? { borderColor: 'var(--team, var(--accent))', color: 'var(--ink-heading)' } : undefined}>{t(`account.tabs.${x}`)}</PlaceLink>
      ))}
    </nav>
  );
}

function Switch({ label, name }: { label: string; name: string }) {
  const [on, set] = useKept(`nav-notify:${name}`, true);
  return <label className="flex items-center justify-between gap-4 py-3 text-[15px]" style={{ borderBottom: '1px solid var(--line)' }}>{label}<input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} className="w-5 h-5 accent-[var(--accent)]" /></label>;
}

function Profile({ persona }: { persona: Persona }) {
  const nav = useNav();
  const season = useSeason();
  const p = persona.player;
  const fields = [['nick', persona.name], ['discord', persona.discord], ['steam', t(p ? 'account.linked' : 'account.notLinked')], ['position', p?.role], ['mmr', p?.mmr ? String(p.mmr) : null]] as const;
  const doors: [boolean, Place][] = [[persona.isCaster, { kind: 'caster' }], [persona.isOrganizer, { kind: 'admin' }], [season.has.otherEditions, { kind: 'editions' }]];
  return (
    <div className="grid gap-x-14 gap-y-9 lg:grid-cols-2 max-w-5xl">
      <section>
        <Label>{t('account.player')}</Label>
        {fields.map(([k, v]) => v && <div key={k} className="flex justify-between gap-4 py-3 text-[15px]" style={{ borderBottom: '1px solid var(--line)' }}><span style={{ color: 'var(--ink-muted)' }}>{t(`account.fields.${k}`)}</span><span className="font-semibold min-w-0 truncate">{v}</span></div>)}
        <button type="button" onClick={() => nav.choose({ u: 'guest' }, { kind: 'start' })} className="mt-4 inline-flex items-center gap-2 py-2 text-[15px] hover:underline underline-offset-4"><LogOut className="w-4 h-4" aria-hidden />{t('account.signOut')}</button>
      </section>
      <section>
        <Label>{t('account.notify')}</Label>
        <Switch name="match" label={t('account.notifyMatch')} /><Switch name="result" label={t('account.notifyResult')} /><Switch name="cards" label={t('account.notifyCards')} />
        <div className="mt-6 grid gap-1 justify-items-start">{doors.map(([on, to]) => on && <PlaceLink key={to.kind} to={to} className="py-2.5 font-bold hover:underline underline-offset-4">{t(`places.${to.kind}`)}</PlaceLink>)}</div>
      </section>
    </div>
  );
}

function MyMatches({ team }: { team: Team }) {
  const season = useSeason();
  const now = useNow(30_000);
  const next = season.nextOf(team.id);
  const opp = next ? season.opponent(next, team.id) : null;
  const last = season.lastOf(team.id);
  const w = next?.at == null ? null : words(next.at, season.zone);
  return (
    <div className="grid gap-x-14 gap-y-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
      <TeamMatches team={team} />
      <section className="max-lg:order-first">
        <Label color="var(--team)">{t(next?.status === 'live' ? 'common.live' : 'team.next')}</Label>
        {next && opp ? (
          <div className="pt-2">
            <PlaceLink to={next.place} className="flex items-center gap-5 hover:opacity-90">
              <TeamCrest team={opp} size={92} className="max-sm:!w-16 max-sm:!h-16" />
              <span className="min-w-0 flex-1">
                <FitText text={opp.name} max={30} min={16} lines={2} className="font-logik-extended-bold uppercase" style={{ color: 'var(--ink-title)' }} />
                <span className="block tabular-nums" style={{ color: 'var(--ink-muted)' }}>{w ? `${w.weekdayLong} ${w.date}, ${w.time}` : t('schedule.toBeSet')}{next.at !== null && next.status !== 'live' ? `, ${untilText(next.at, now)}` : ''}</span>
              </span>
            </PlaceLink>
            <div className="mt-6 flex flex-wrap gap-x-7 gap-y-1">
              <PlaceLink to={{ kind: 'prep', pair: [team.slug, opp.slug] }} className="py-2 font-bold hover:underline underline-offset-4" style={{ color: 'var(--ink-heading)' }}>{t('schedule.prep')}</PlaceLink>
              <PlaceLink to={{ kind: 'account', tab: 'availability' }} className="py-2 font-bold hover:underline underline-offset-4" style={{ color: 'var(--ink-heading)' }}>{t('account.tabs.availability')}</PlaceLink>
            </div>
          </div>
        ) : <p className="py-4" style={{ color: 'var(--ink-muted)' }}>{t('team.noNext')}</p>}
        {last && <div className="mt-8"><Label color="var(--team)">{t('team.last')}</Label><MatchRow match={last} /></div>}
      </section>
    </div>
  );
}

const HOURS = [18, 19, 20, 21, 22];
/** FIXTURE: how many team-mates can play in a cell; the same on every visit. */
const matesIn = (cell: string, names: string[]) => names.filter((n, i) => ((cell.charCodeAt(0) * 7 + Number(cell.slice(2)) * 3 + i * 5 + n.length) % 10) < 6).length;

/** Who can play when: a week of evenings; a visitor sets their own row. */
export function Availability({ team, me }: { team: Team; me: string | null }) {
  const season = useSeason();
  const start = Math.floor(season.now / DAY) * DAY + 12 * HOUR;
  const days = Array.from({ length: 7 }, (_, i) => words(start + i * DAY, season.zone));
  const [mine, setMine] = useKept<string[]>(`nav-available:${season.world.slug}`, ['0-19', '0-20', '2-19', '2-20', '2-21', '4-20']);
  const players = team.players.filter((p) => p.role);
  const mates = players.filter((p) => p.id !== me).map((p) => p.name);
  const flip = (cell: string) => setMine(mine.includes(cell) ? mine.filter((x) => x !== cell) : [...mine, cell]);
  return (
    <div className="overflow-x-auto nav-scroll">
      <table className="w-full border-collapse min-w-[320px] table-fixed">
        <thead><tr><th className="w-12" />{days.map((d) => <th key={d.date} scope="col" className="py-2 text-[13px] font-normal"><span className="block font-bold">{d.weekday}</span><span className="tabular-nums" style={{ color: 'var(--ink-muted)' }}>{d.date}</span></th>)}</tr></thead>
        <tbody>
          {HOURS.map((h) => (
            <tr key={h}>
              <th scope="row" className="text-right pr-2 text-[13px] font-normal tabular-nums" style={{ color: 'var(--ink-muted)' }}>{h}:00</th>
              {days.map((d, i) => {
                const cell = `${i}-${h}`;
                const on = mine.includes(cell);
                const n = matesIn(cell, mates) + (on ? 1 : 0);
                return (
                  <td key={d.date} className="p-0.5">
                    <button type="button" aria-pressed={on} aria-label={`${d.weekday} ${h}:00, ${n}/${players.length}`} onClick={() => flip(cell)} className="w-full h-11 flex items-center justify-center gap-1 text-[13px] tabular-nums"
                      style={{ background: `color-mix(in srgb, var(--accent) ${Math.round((n / Math.max(1, players.length)) * 60)}%, transparent)`, boxShadow: on ? 'inset 0 0 0 2px var(--team)' : 'inset 0 0 0 1px var(--line)' }}>
                      {n}{on && <Check className="w-3.5 h-3.5 max-sm:hidden" aria-hidden />}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GuestAccount({ tab, ...props }: ScreenProps & { tab: AccountTab }) {
  const season = useSeason();
  const register = tab === 'register';
  return (
    <Screen {...props} heading={t(register ? 'account.tabs.register' : 'places.account')}>
      <div className="py-8 flex flex-col items-center gap-6 text-center">
        {register && <p className="tabular-nums" style={{ color: 'var(--ink-muted)' }}>{season.registrationOpen ? <>{t('register.closes')} <Countdown to={season.registration.closes} className="font-bold" /></> : t('register.closed')}</p>}
        {(!register || season.registrationOpen) && <SignInButtons after={{ kind: 'account', tab: register ? 'register' : 'profile' }} className="justify-center" />}
      </div>
    </Screen>
  );
}

function TabBody({ tab, persona }: { tab: AccountTab; persona: Persona }) {
  const season = useSeason();
  const { team } = persona;
  if (tab === 'register') {
    if (team) return <p className="py-6">{t('register.already', { team: team.name })}</p>;
    return season.registrationOpen ? <RegisterForm /> : <div className="py-6"><p className="mb-5">{t('register.closed')}</p><PrimaryLink to={{ kind: 'teams' }}>{t('places.teams')}</PrimaryLink></div>;
  }
  if (tab === 'matches' && team) return <MyMatches team={team} />;
  if (tab === 'roster' && team) return <div className="max-w-2xl"><RosterList team={team} /></div>;
  if (tab === 'availability' && team) return <Availability team={team} me={persona.player?.id ?? null} />;
  return <Profile persona={persona} />;
}

export function AccountScreen({ tab, density, title = true }: ScreenProps & { tab: AccountTab }) {
  const persona = usePersona();
  const tabs = useAccountTabs();
  if (persona.key === 'guest') return <GuestAccount tab={tab} title={title} density={density} />;
  const current = tabs.includes(tab) || tab === 'register' ? tab : 'profile';
  const page = <><AccountHead persona={persona} /><Tabs tabs={tabs} current={current} /><div className="site-gutter py-6"><TabBody tab={current} persona={persona} /></div></>;
  return <Screen title={false} density={density} gutter={false} className="!pb-0">{persona.team ? <TeamColor team={persona.team}>{page}</TeamColor> : page}</Screen>;
}

/** The list alone, for a panel a design opens itself. */
export function NotificationList({ limit, className }: { limit?: number; className?: string }) {
  const season = useSeason();
  const list = useNotifications().slice(0, limit);
  if (!list.length) return <Empty className={className}>{t('notices.empty')}</Empty>;
  return (
    <ul className={className}>
      {list.map((n) => (
        <li key={n.id} style={{ borderBottom: '1px solid var(--line)' }}>
          <PlaceLink to={n.place} className="flex items-center gap-3 py-3 px-2 hover:bg-[var(--wash)]">
            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: n.unread ? 'var(--accent)' : 'transparent' }} />
            {n.teams[0] && <TeamCrest team={season.team(n.teams[0])} size={28} />}
            <span className={cn('flex-1 min-w-0 text-[15px] [overflow-wrap:anywhere]', n.unread && 'font-semibold')}>{n.text}</span>
            <span className="text-[12px] tabular-nums shrink-0" style={{ color: 'var(--ink-muted)' }}>{words(n.at, season.zone).date}</span>
          </PlaceLink>
        </li>
      ))}
    </ul>
  );
}

export function NotificationsScreen(props: ScreenProps) {
  const persona = usePersona();
  return (
    <Screen {...props} heading={t('places.notifications')}>
      <div className="mx-auto max-w-3xl">{persona.key === 'guest' ? <div className="py-10 flex justify-center"><SignInButtons after={{ kind: 'notifications' }} className="justify-center" /></div> : <NotificationList />}</div>
    </Screen>
  );
}
