'use client';

// Below Start's first screen: a short way into every place of the navigation, each drawn its own way: the
// caster's work, one team, the newest record, the games side by side, and the prizes when there are only one
// or two. Each shows a little and leaves the rest to its page.

import dynamic from 'next/dynamic';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState, type ComponentProps } from 'react';
import { ResizedImage } from '@/ui/resized-image';
import { imageCopies, isResizable } from '@/ui/image-copies';
import { useNear } from '@/ui/use-near';
import { heroRenderOf } from '@/ui/hero-figure';
import type { FantasyPick, PickemTeaser as Pickem } from '../domain/games';
import type { PrizeLine, RecordCard as Record } from '../domain/page';
import { MatchRow } from './MatchRow';
import { Area, Avatar, Crest, Line, Name, PlaceLink, Play, Role, vars } from './parts';
import { useStart } from './start-context';
import './bands.css';

const fanRoom = <div className="band-fan band-fan-room" />;
const LoadedFan = dynamic(() => import('./CardFan'), { ssr: false, loading: () => fanRoom });

/** The card game's drawing is a third of Start's script again, so it is fetched when the cards come near. */
function CardFan({ cards }: { cards: ComponentProps<typeof LoadedFan>['cards'] }) {
  const [ref, near] = useNear<HTMLDivElement>();
  return <div ref={ref}>{near ? <LoadedFan cards={cards} /> : fanRoom}</div>;
}

/** Matches nobody casts yet: for casters only. */
export function CasterBand() {
  const t = useTranslations('start');
  const { count, lines } = useStart().page.uncast;
  if (!count) return null;
  return (
    <Area to={{ kind: 'caster' }} label={t('noCaster')}>
      <p className="band-ask band-ask-near font-logik-extended-bold">{t('noCasterCount', { n: count })}</p>
      <div className="start-results">{lines.map((m) => <MatchRow key={m.id} line={m} />)}</div>
    </Area>
  );
}

/** One team, another at every visit: the browser throws the dice, the page itself is the same for everyone. */
export function TeamCard() {
  const t = useTranslations('start');
  const { page: { cards }, teamOf } = useStart();
  const [dice, setDice] = useState<number | null>(null);
  useEffect(() => setDice(Math.random()), []);
  const card = dice === null ? undefined : cards[Math.floor(dice * cards.length)];
  const team = teamOf(card?.team);
  if (!card || !team) return <div className="band-team" />;
  const line = [card.champion ? t('champion') : card.place !== null ? t('place', { n: card.place }) : null, card.record].filter(Boolean).join(' · ');
  return (
    <Area to={{ kind: 'team', id: team.slug }} label={team.name}>
      <div className="band-team">
        <Crest team={team} size={200} />
        <div className="band-team-text">
          <Name text={team.name} one={team.fit.line} two={team.fit.title} max={36} className="band-team-name font-logik-extended-bold" />
          {line && <span className="band-team-line">{line}</span>}
          <ul>{card.five.map((p, i) => <li key={i}><Avatar player={p} size={52} /><Line text={p.name} em={p.em} max={13.5} className="band-player" /></li>)}</ul>
        </div>
      </div>
    </Area>
  );
}

const renderAddress = (name: string) => `https://cdn.cloudflare.steamstatic.com/apps/dota2/videos/dota_react/heroes/renders/${name}.png`;

export function RecordCard({ record: r }: { record: Record }) {
  const t = useTranslations('start');
  const { teamOf } = useStart();
  const render = heroRenderOf(r.heroId);
  const src = render && renderAddress(render.name);
  const team = r.holder.kind === 'team' ? teamOf(r.holder.team) : null;
  return (
    <Area to={{ kind: 'stats-page', id: 'rekordy' }} label={t('record')}>
      <div className="band-rec">
        <span aria-hidden className="band-rec-hero">{src && <span><ResizedImage source={{ src, srcSet: imageCopies(src, [640]).join(', ') }} sizes="500px" alt="" loading="lazy" decoding="async" draggable={false} /></span>}</span>
        <div>
          <p className="band-ask font-logik-extended-bold">{t('record')}</p>
          <p className="band-rec-value font-logik-extended-bold">{r.value}</p>
          <p className="band-rec-label">{r.label ?? t('fastestWin')}</p>
          <div className="band-holder">
            {r.holder.kind === 'player' ? <Avatar player={r.holder} size={40} /> : <Crest team={team} size={40} />}
            <span><b>{r.holder.kind === 'player' ? r.holder.name : team?.name}</b><span className="band-quiet">{[r.opponent && t('against', { team: r.opponent }), r.date].filter(Boolean).join(' · ')}</span></span>
          </div>
        </div>
      </div>
    </Area>
  );
}

export function PickemTeaser({ pickem }: { pickem: Pickem }) {
  const t = useTranslations('start');
  const { now, teamOf } = useStart();
  const { teams, champion, closes } = pickem;
  // Until the clock is known the page asks to look, not to play: the button never offers what is over.
  const open = !champion && now !== null && (closes === null || now < closes);
  const most = Math.max(...teams.map((x) => x.share ?? 0));
  return (
    <Area to={{ kind: 'pickem' }} label={t('pickem')} className="band-game">
      <div className="band-game-head"><p className="band-ask font-logik-extended-bold">{champion ? t('whoWon') : t('whoWins')}</p><Play to={{ kind: 'pickem' }}>{open ? t('play') : t('see')}</Play></div>
      <ol className="band-shares">
        {teams.map(({ team: id, share }) => {
          const team = teamOf(id);
          return (
            <li key={id} data-out={champion && champion !== id ? '' : undefined} style={vars({ '--c': team?.color ?? 'var(--site-accent)', '--n': most ? (share ?? 0) / most : 0 })}>
              <Crest team={team} size={30} /><span className="band-share"><span>{team?.name}</span>{share !== null && <i />}</span>{share !== null && <b className="font-logik-extended-bold">{share}%</b>}
            </li>
          );
        })}
      </ol>
    </Area>
  );
}

function FantasyTeaser({ five }: { five: FantasyPick[] }) {
  const t = useTranslations('start');
  const { page, teamOf } = useStart();
  const points = new Intl.NumberFormat(useLocale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const most = Math.max(...five.map((p) => p.points));
  return (
    <Area to={{ kind: 'fantasy' }} label={t('fantasy')} className="band-game">
      <div className="band-game-head"><p className="band-ask font-logik-extended-bold">{t('bestFive')}</p><Play to={{ kind: 'fantasy' }}>{page.phase === 'over' ? t('see') : t('play')}</Play></div>
      <ol className="band-five">
        {five.map((p) => (
          <li key={p.id} data-top={p.points === most ? '' : undefined} style={vars({ '--c': teamOf(p.team)?.color ?? 'var(--site-accent)', '--n': p.points / most })}>
            <Avatar player={p} size={56} />
            <i><b className="font-logik-extended-bold">{points.format(p.points)}</b><Role role={p.role} className="h-5 w-5" /></i>
            <Line text={p.name} em={p.em} max={14} className="band-player" />
          </li>
        ))}
      </ol>
    </Area>
  );
}

export function GamesBand() {
  const t = useTranslations('start');
  const { pickem, fantasy, deck } = useStart().page;
  const n = [pickem, fantasy, deck.length > 0].filter(Boolean).length;
  if (!n) return null;
  return (
    <div className="band-games" data-n={n}>
      {pickem && <PickemTeaser pickem={pickem} />}
      {fantasy && <FantasyTeaser five={fantasy} />}
      {deck.length > 0 && (
        <Area to={{ kind: 'cards' }} label={t('cards')} className="band-game">
          <div className="band-game-head"><p className="band-ask font-logik-extended-bold">{t('lastCards')}</p><Play to={{ kind: 'cards' }}>{t('play')}</Play></div>
          <CardFan cards={deck} />
        </Area>
      )}
    </div>
  );
}

/** Nagrody, for a tournament with one or two of them: one quiet line, the metal only in the number. */
export function PrizesBand({ prizes }: { prizes: PrizeLine[] }) {
  const t = useTranslations('start');
  const { teamOf } = useStart();
  return (
    <section className="band-prizes" aria-label={t('prizes')}>
      {prizes.map((p, i) => {
        const won = teamOf(p.team);
        return (
          <div key={p.id} data-metal={i ? 'silver' : 'gold'}>
            <span className="band-mark font-logik-extended-bold">{p.title}</span>
            <span className="band-prize">
              {p.items.map((x) => x.image && <ResizedImage key={x.name} source={isResizable(x.image) ? { src: x.image, srcSet: imageCopies(x.image, [256])[0]?.split(' ')[0] } : { src: x.image }} alt="" loading="lazy" draggable={false} />)}
              <span className="font-logik-extended-bold" data-cash={p.cash ? '' : undefined}>{p.items.map((x) => `${x.quantity > 1 ? `${x.quantity}× ` : ''}${x.name}`).join(', ')}</span>
            </span>
            {won && <PlaceLink to={{ kind: 'team', id: won.slug }} className="band-won"><Crest team={won} size={32} /><span>{won.name}</span></PlaceLink>}
          </div>
        );
      })}
    </section>
  );
}
