'use client';

// The words of Start's first screen: the tournament's title, its description, and the links row (Discord,
// Zwiastun, Regulamin, Nagrody). Inne turnieje joins the row with the organizer's groups (WP-18).

import { Instagram, Play as PlayIcon, Youtube } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ComponentType, SVGProps } from 'react';
import { CHAMFER_CLIP } from '@/components/ui/chamfer';
import type { SocialKey } from '../domain/hero';
import { DiscordIcon, TikTokIcon, TwitchIcon } from './icons';
import { PlaceLink } from './parts';
import { useStart } from './start-context';

type Icon = ComponentType<SVGProps<SVGSVGElement>>;
const SOCIALS: Record<SocialKey, { name: string; Icon: Icon }> = {
  twitch: { name: 'Twitch', Icon: TwitchIcon }, youtube: { name: 'YouTube', Icon: Youtube as Icon }, instagram: { name: 'Instagram', Icon: Instagram as Icon }, tiktok: { name: 'TikTok', Icon: TikTokIcon },
};

/** The tournament's other places as plain icons. Discord has a button of its own. */
export function Socials({ className = '' }: { className?: string }) {
  const { socials } = useStart().page.words;
  if (!socials.length) return null;
  return (
    <div className={`first-socials ${className}`}>
      {socials.map(({ key, href }) => {
        const { name, Icon } = SOCIALS[key];
        return <a key={key} href={href} target="_blank" rel="noopener noreferrer" aria-label={name} data-tip={name}><Icon width={22} height={22} /></a>;
      })}
    </div>
  );
}

function LinksRow() {
  const t = useTranslations('start.links');
  const { page: { words, hero, prizesPage } } = useStart();
  return (
    <div className="start-links">
      {words.discord && <a href={words.discord} target="_blank" rel="noopener noreferrer" className="start-discord font-logik-extended-bold" style={{ clipPath: CHAMFER_CLIP }}><DiscordIcon width={18} height={18} />{t('discord')}</a>}
      {/* A phone has no corner to spare: there the icons stand in this row. */}
      {hero.socials === 'corner' && <Socials className="first-socials-phone" />}
      {words.trailer && <a href={words.trailer} target="_blank" rel="noopener noreferrer" className="start-link"><PlayIcon className="h-4 w-4" aria-hidden />{t('trailer')}</a>}
      <PlaceLink to={{ kind: 'rules' }} className="start-link">{t('rules')}</PlaceLink>
      {prizesPage && <PlaceLink to={{ kind: 'prizes' }} className="start-link">{t('prizes')}</PlaceLink>}
    </div>
  );
}

export function Words() {
  const { page: { words, hero } } = useStart();
  return (
    <div className="first-words">
      <div className="first-title-row"><h2 className="first-title font-logik-extended-bold">{words.title}</h2>{hero.socials === 'title' && <Socials />}</div>
      {words.description && <p className="first-desc">{words.description}</p>}
      <LinksRow />
    </div>
  );
}
