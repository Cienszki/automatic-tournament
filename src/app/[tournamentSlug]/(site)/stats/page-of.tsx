// What every page of Statystyki does the same way: its title, the season as it was played, and what it
// shows before the first game. A page's file adds what it reads from the season and its component.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { playsRounds, type Model } from '@/features/stats';
import { NothingYet } from '@/features/stats/view';
import { signUpsOpen } from '@/features/tournaments';
import { loadStats, type StatsData } from './load';

type Props = { params: Promise<{ tournamentSlug: string }> };

/** `word`: the page's word in the messages, for the tournament's format. */
export const titleOf = (word: string | ((rounds: boolean) => string)) => async ({ params }: Props): Promise<Metadata> => {
  const data = await loadStats((await params).tournamentSlug);
  if (!data) notFound();
  const t = await getTranslations({ locale: data.shell.locale, namespace: 'statsPages' });
  return { title: `${t(`page.${typeof word === 'string' ? word : word(playsRounds(data.format))}`)} – ${data.shell.name}` };
};

/** `before`: what the page shows when nothing has been played yet; null for the one line and the doors (`NothingYet`). */
export const pageOf = (render: (data: StatsData & { model: Model }) => ReactNode | Promise<ReactNode>, before?: (data: StatsData) => Promise<ReactNode>) => async function StatsPage({ params }: Props) {
  const data = await loadStats((await params).tournamentSlug);
  if (!data) notFound();
  setRequestLocale(data.shell.locale);
  if (data.model) return render({ ...data, model: data.model });
  const instead = await before?.(data);
  if (instead) return instead;
  const { status, settings, presentation } = data.shell;
  return <NothingYet signUps={signUpsOpen(status, settings.registration)} discord={presentation.links.discord ?? null} trailer={presentation.hero.trailerUrl ?? null} />;
};

/** Rendered on the first request for each tournament, then kept until a tag of its data is invalidated. */
export function generateStaticParams(): { tournamentSlug: string }[] {
  return [];
}
