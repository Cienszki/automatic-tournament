// What `/rules` and `/rules/<section>` share: the same rulebook, the second one open at a section.

import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { preload } from 'react-dom';
import { RulesView } from '@/features/content/view-rules';
import { nothingHere } from '../../load-shell';
import { loadRulesPage as load } from './load';

interface Address { tournamentSlug: string; section?: string }

export async function rulesMetadata({ tournamentSlug, section }: Address): Promise<Metadata> {
  const data = await load(tournamentSlug, section);
  if (!data) return nothingHere(tournamentSlug);
  setRequestLocale(data.frame.locale);
  const t = await getTranslations('rulesPage');
  return { title: `${data.section?.title ?? t('title')} – ${data.frame.name}` };
}

export async function RulesPage({ tournamentSlug, section }: Address) {
  const data = await load(tournamentSlug, section);
  if (!data) return nothingHere(tournamentSlug);
  setRequestLocale(data.frame.locale);
  // The rules may have a font of their own, which no other page loads.
  for (const { href, type } of data.fonts) preload(href, { as: 'font', type, crossOrigin: 'anonymous' });
  const { rulesPage } = await getMessages();
  return (
    <NextIntlClientProvider messages={{ rulesPage }}>
      <RulesView book={data.book} section={data.section} discord={data.discord} />
    </NextIntlClientProvider>
  );
}
