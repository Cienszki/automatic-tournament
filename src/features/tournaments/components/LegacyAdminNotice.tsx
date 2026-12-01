'use client';

// What the old admin panel's address shows when this app renders it: the panel saves to Firestore
// from data this app read from PostgreSQL, so it is not offered here (see (legacy)/admin/page.tsx).
// Links to the panel on the old site when the build knows its address. WP-18 deletes this.

import { useTranslations } from 'next-intl';
import { useTournament } from '@/context/TournamentContext';
import { tournamentHref } from '../domain/links';

export function LegacyAdminNotice({ legacyOrigin = process.env.LEGACY_ORIGIN_AT_BUILD }: { legacyOrigin?: string }) {
  const t = useTranslations('legacyAdmin');
  const { tournament } = useTournament();
  const href = legacyOrigin && tournament ? `${legacyOrigin}${tournamentHref(tournament, '/admin')}` : null;
  return (
    <section className="mx-auto max-w-2xl py-16 text-center text-[var(--tournament-text)]">
      <h1 className="text-2xl font-bold text-[var(--tournament-heading)]">{t('title')}</h1>
      <p className="mt-3 text-[var(--tournament-muted)]">{t('body')}</p>
      {href && (
        <a href={href} className="mt-6 inline-block font-semibold text-[var(--tournament-primary)] underline-offset-4 hover:underline">
          {t('open')}
        </a>
      )}
    </section>
  );
}
