'use client';

// A player: who they are and their accounts, the season's numbers, the heroes, and every game. Every
// part has its place whatever the player has, so going from player to player moves nothing.

import { ExternalLink } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { NameFits } from '../domain/band';
import type { HeroFaces } from '../domain/heroes';
import type { AccountLinks, PlayerPage } from '../domain/player-page';
import type { HeroUse } from '../domain/team-page';
import { HistoryChart } from './HistoryChart';
import { Avatar, Label, ROLE_NAMES, RoleIcon } from './parts';
import { HeroGames } from './Roster';
import { useTeams, vars } from './teams-context';

function Links({ account, name }: { account: AccountLinks; name: string }) {
  return (
    <span className="tm-links">
      {account.links.map(({ site, href }) => (
        <a key={site} href={href} target="_blank" rel="noopener noreferrer" aria-label={`${site}: ${name}`}>{site}<ExternalLink aria-hidden /></a>
      ))}
    </span>
  );
}

function Numbers({ page }: { page: PlayerPage }) {
  const t = useTranslations('teamPage');
  const { record, kda, score, role } = page;
  if (!record || !kda) return null;
  const place = score && role && score.of > 1 ? ` ${t('pointsPlace', { role: ROLE_NAMES[role], n: score.place, all: score.of })}` : '';
  return (
    <div className="tm-numbers">
      <span className="tm-fact"><b className="font-logik-extended-bold">{record.join('–')}</b><span>{t('games')}</span></span>
      <span className="tm-fact"><b className="font-logik-extended-bold">{kda.map((n) => n.toFixed(1)).join('/')}</b><span>K/D/A</span></span>
      <button type="button" className="tm-fact" data-tip={t('pointsTip') + place}><b className="font-logik-extended-bold">{score ? score.value.toFixed(1) : '–'}</b><span><u>{t('points')}</u></span></button>
    </div>
  );
}

function Strips({ page, faces }: { page: PlayerPage; faces: HeroFaces }) {
  const t = useTranslations('teamPage');
  const strips: [string, HeroUse[]][] = [[t('seasonHeroes'), page.season], [t('recentHeroes'), page.recent], [t('overallHeroes'), page.overall]];
  return (
    <div className="tm-panel-heroes" style={vars({ '--others': page.others.length ? `${34 + page.others.length * 30}px` : '0px' })}>
      {strips.filter(([, list]) => list.length > 0).map(([title, list]) => (
        <div key={title}><p>{title}</p><div className="tm-three"><HeroGames list={list.slice(0, 3)} faces={faces} /></div></div>
      ))}
      {page.others.length > 0 && (
        <div>
          <p>{t('otherAccounts')}</p>
          <ul>{page.others.map((a) => <li key={a.name} className="tm-other"><b>{a.name}</b><Links account={a} name={a.name} /></li>)}</ul>
        </div>
      )}
    </div>
  );
}

export function PlayerPanel({ page, faces, fits }: { page: PlayerPage; faces: HeroFaces; fits: NameFits }) {
  const t = useTranslations('teamPage');
  const { number } = useTeams();
  const facts = [page.role && ROLE_NAMES[page.role], page.mmr && t('mmrOf', { n: number(page.mmr) }), page.substitute && t('substitute')].filter(Boolean);
  return (
    <div className="tm-person" key={page.slug}>
      <header className="tm-person-head">
        <Avatar name={page.name} src={page.avatar} />
        <div className="tm-person-words">
          <h2 className="tm-fit font-logik-extended-bold"><span className="tm-fit-text tm-caps" style={vars({ '--em': fits[page.name]?.title ?? 10, '--max': 'var(--person)', '--min': '15px' })}>{page.name}</span></h2>
          <p><RoleIcon role={page.role} named />{facts.join(' · ')}</p>
          {page.account && <Links account={page.account} name={page.name} />}
        </div>
        <Numbers page={page} />
      </header>
      <div className="tm-person-body">
        <Strips page={page} faces={faces} />
        <section className="tm-history">
          <Label>{t('history')}</Label>
          {page.games.length > 0 ? <HistoryChart games={page.games} faces={faces} /> : <p className="tm-note">{t('noGames')}</p>}
        </section>
      </div>
    </div>
  );
}
