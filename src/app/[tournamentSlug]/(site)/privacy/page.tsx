// Prywatność: the platform's privacy policy, required by law, server-rendered in the frame.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { preload } from 'react-dom';
import { PrivacyView } from '@/features/content/view-privacy';
import { textFonts } from '@/features/tournaments';
import { assetOrigin } from '@/platform/origins';
import { loadShell } from '../../load-shell';

// Rendered on the first request, then served from the cache until a tag of its data is invalidated
// (docs/overhaul/spikes/WP-08.md); a build reads no database.
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;
export function generateStaticParams(): { tournamentSlug: string }[] {
  return [];
}

type Props = { params: Promise<{ tournamentSlug: string }> };

/** The weights of the first screen's names and headings. */
const WEIGHTS = [600, 700];

/** The page's name in the tournament's language, or not-found for a tournament that is not public. */
async function titleOf({ params }: Props) {
  const shell = await loadShell((await params).tournamentSlug);
  if (!shell) notFound();
  setRequestLocale(shell.locale);
  const t = await getTranslations('privacyPage');
  return { title: t('title'), name: shell.name, theme: shell.theme };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { title, name } = await titleOf(props);
  return { title: `${title} – ${name}` };
}

export default async function PrivacyPage(props: Props) {
  const { title, theme } = await titleOf(props);
  for (const { href, type } of textFonts(theme, WEIGHTS, assetOrigin())) preload(href, { as: 'font', type, crossOrigin: 'anonymous' });
  return <PrivacyView title={title} />;
}
