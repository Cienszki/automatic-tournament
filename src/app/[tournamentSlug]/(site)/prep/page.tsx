import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Start } from '@/features/draft-prep/components/Start';
import { loadPrep } from './load';

export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

type Props = { params: Promise<{ tournamentSlug: string }> };

/** Rendered on the first request for each tournament, then kept until a tag of its data is invalidated. */
export function generateStaticParams(): { tournamentSlug: string }[] {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await loadPrep((await params).tournamentSlug);
  if (!data) notFound();
  const t = await getTranslations({ locale: data.shell.locale, namespace: 'matchPrep' });
  return { title: `${t('title')} – ${data.shell.name}` };
}

export default async function PrepStartPage({ params }: Props) {
  const data = await loadPrep((await params).tournamentSlug);
  if (!data) notFound();
  setRequestLocale(data.shell.locale);
  return <Start />;
}
