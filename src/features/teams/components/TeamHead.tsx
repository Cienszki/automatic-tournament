'use client';

// A team's header on the always dark band: behind it its own colours, on it the name, the tag and the
// motto, the numbers and the captain. Each part has a place of its own height, so a change of team
// moves nothing. Drawn in the chosen stripe, and on a phone under the row of stripes.

import { Ban, Check, Copy, TriangleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { DiscordMark } from '@/components/auth/BrandMarks';
import { teamLogoSource } from '@/ui/image-copies';
import { Winner } from '@/ui/Winner';
import { useLogoState } from '@/ui/logo-state';
import { ResizedImage } from '@/ui/resized-image';
import type { BandTeam } from '../domain/band';
import type { Standing } from '../domain/season';
import { useTeams, vars } from './teams-context';

/** A logo on a light background would only wash the band grey. */
const isLight = (color: string) => /^#[c-f].[c-f].[c-f]/i.test(color);

/**
 * The dark base, the logo blurred into a glow of its own colours, a light of the team's colour, the logo
 * again as a large faded mark, and the gradients that keep the words readable. A logo on white glows
 * grey, so only the team's colour lights it. A flag is no mark: its even areas would leave a pale
 * rectangle.
 */
export function Backdrop({ team }: { team: BandTeam }) {
  const missing = useLogoState(team.logo) === 'missing';
  const picture = team.logo && !missing && !(team.shape && isLight(team.shape.background)) ? teamLogoSource(team.logo) : null;
  return (
    <span aria-hidden className="tm-backdrop" data-out={team.out ? '' : undefined}>
      {picture && <ResizedImage source={picture} alt="" decoding="async" fetchPriority="low" className="tm-backdrop-glow" />}
      <span className="tm-backdrop-light" />
      {picture && !team.flag && <ResizedImage source={picture} alt="" decoding="async" fetchPriority="low" className="tm-backdrop-mark" />}
      <span className="tm-backdrop-shade" />
    </span>
  );
}

/** The captain's Discord name on the shape and colour of the site's Discord button; a click copies it. */
function CaptainCopy({ name }: { name: string }) {
  const t = useTranslations('teamPage');
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(id);
  }, [copied]);
  const Icon = copied ? Check : Copy;
  const copy = () => { void navigator.clipboard?.writeText(name).then(() => setCopied(true), () => {}); };
  return (
    <button type="button" onClick={copy} aria-label={`${t('copy')}: ${name}`} data-tip={t(copied ? 'copied' : 'copy')} className="tm-captain">
      <DiscordMark size={18} />
      <span>{name}</span>
      <Icon aria-hidden className="tm-captain-icon" />
      <span aria-live="polite" className="sr-only">{copied ? t('copied') : ''}</span>
    </button>
  );
}

function StatusWord({ team }: { team: BandTeam }) {
  const t = useTranslations('teamPage.status');
  const { status } = team;
  if (!status) return null;
  const Icon = status === 'banned' || status === 'rejected' ? Ban : status === 'verified' ? Check : status === 'warning' ? TriangleAlert : null;
  return <span className="tm-status" data-status={status}>{Icon && <Icon aria-hidden strokeWidth={2.6} />}{t(status)}</span>;
}

interface Fact { key: string; name: string; value: string; title?: string; tip?: string }

function useFacts(team: BandTeam): Fact[] {
  const t = useTranslations('teamPage');
  const { number, mmrCap } = useTeams();
  const place = (s: Standing) => (s.of > 1 ? t('placeOfTeams', { n: s.place, all: s.of }) : undefined);
  const facts: Fact[] = [];
  if (team.record) facts.push({ key: 'games', name: t('games'), value: team.record.join('–') });
  if (team.score) facts.push({ key: 'score', name: t('fantasy'), value: team.score.value.toFixed(1), title: place(team.score), tip: t('fantasyTip') });
  if (team.mmr) {
    const cap = mmrCap ? ` ${t('mmrCap', { cap: number(mmrCap) })}` : '';
    facts.push({ key: 'mmr', name: t('mmr'), value: number(team.mmr.value), title: place(team.mmr), tip: t('mmrTip', { avg: number(team.mmr.average) }) + cap });
  }
  return facts;
}

/** The header's words. The page holds two headers, for a wide and a narrow window; only one is displayed. */
export function TeamHead({ team }: { team: BandTeam }) {
  const t = useTranslations('teamPage');
  const facts = useFacts(team);
  const won = team.place?.[1] === 1;
  const place = team.place && !won ? t('finished', { place: team.place[0] === team.place[1] ? `${team.place[0]}` : team.place.join('–') }) : null;
  const line = [team.group, place].filter(Boolean).join(' · ');
  return (
    <div className="tm-head" data-group={line ? '' : undefined}>
      <div className="tm-head-top">
        {won ? <span className="tm-winner"><Winner>{t('winner')}</Winner></span> : <StatusWord team={team} />}
        <h1 className="tm-name font-logik-extended-bold" style={vars({ '--em': team.fit.title })}>{team.name}</h1>
      </div>
      {line && <p className="tm-group">{line}</p>}
      <p className="tm-under">
        {team.tag && <b>[{team.tag}]</b>}
        {team.motto && <i className="tm-motto">{team.motto}</i>}
      </p>
      <div className="tm-facts">
        {facts.map((f) => (f.tip ? (
          <button key={f.key} type="button" className="tm-fact" data-tip={f.tip} data-tip-title={f.title}><b className="font-logik-extended-bold">{f.value}</b><span><u>{f.name}</u></span></button>
        ) : <span key={f.key} className="tm-fact"><b className="font-logik-extended-bold">{f.value}</b><span>{f.name}</span></span>))}
        {team.captain && <span className="tm-fact tm-fact-captain"><CaptainCopy name={team.captain} /><span>{t('captain')}</span></span>}
      </div>
    </div>
  );
}
