'use client';

// The compact footer: the tournament's paper (Regulamin, Nagrody, Prywatność), socials, the sponsor
// and the other editions.

import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { PlaceLink, useNav } from '../../_shared/nav';
import { SocialLinks, Sponsors, TournamentLogo } from '../../_shared/pieces/links';
import { TOURNAMENTS, type TournamentSlug } from '../../_shared/types';

export function Footer({ community = true, className }: { /** Socials and sponsor; Start shows them larger itself. */ community?: boolean; className?: string }) {
  const t = useTranslations('v9');
  const season = useSeason();
  const nav = useNav();
  const others = season.world.bundle.editions.filter((e) => e.slug !== season.world.slug);
  const link = 'inline-flex items-center min-h-[36px] hover:underline underline-offset-4 transition-colors hover:text-[color:var(--ink)]';
  return (
    <footer className={cn('v9-footer relative z-[2]', className)} style={{ borderTop: '1px solid var(--line)', background: 'color-mix(in srgb, var(--surface) 86%, transparent)' }}>
      <div className="v9-gutter flex flex-wrap items-center gap-x-8 gap-y-3 py-4 text-[13px]" style={{ color: 'var(--ink-muted)' }}>
        <TournamentLogo kind="organizer" height={26} className="rounded-full max-md:hidden" />
        <nav className="flex flex-wrap gap-x-5">
          <PlaceLink to={{ kind: 'rules' }} className={link}>{t('sheet.rules')}</PlaceLink>
          {season.has.prizes && <PlaceLink to={{ kind: 'prizes' }} className={link}>{t('sheet.prizes')}</PlaceLink>}
          <PlaceLink to={{ kind: 'privacy' }} className={link}>{t('sheet.privacy')}</PlaceLink>
        </nav>
        {others.length > 0 && (
          <nav className="flex flex-wrap items-center gap-x-4" aria-label={t('sheet.editions')}>
            <span className="opacity-70">{t('sheet.editions')}:</span>
            {others.map((e) => ((TOURNAMENTS as readonly string[]).includes(e.slug)
              ? <button key={e.slug} type="button" className={link} onClick={() => nav.choose({ t: e.slug as TournamentSlug }, { kind: 'start' })}>{e.name}</button>
              : <PlaceLink key={e.slug} to={{ kind: 'editions' }} className={link}>{e.name}</PlaceLink>))}
          </nav>
        )}
        {community && <div className="flex flex-wrap items-center gap-x-6 gap-y-2 min-w-0 md:ml-auto"><SocialLinks size={18} className="gap-1" /><Sponsors height={26} /></div>}
      </div>
    </footer>
  );
}
