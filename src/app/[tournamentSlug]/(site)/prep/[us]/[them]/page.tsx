import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Prep } from '@/features/draft-prep/components/Prep';
import { hrefOf } from '@/features/site';
import { Moved } from '@/features/site/frame';
import { tournamentHref } from '@/features/tournaments';
import { nothingHere } from '../../../../load-shell';
import { loadPrep } from '../../load';

export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

type Props = { params: Promise<{ tournamentSlug: string; us: string; them: string }> };

/** Rendered on the first request for each pair, then kept until a tag of its data is invalidated. */
export function generateStaticParams(): { tournamentSlug: string; us: string; them: string }[] {
  return [];
}

/** The two teams of the address, by the name in their own address or by id (old links); null for anything else. */
async function pairOf({ params }: Props) {
  const { tournamentSlug, ...asked } = await params;
  const data = await loadPrep(tournamentSlug);
  const team = (key: string) => data?.context.teams.find((x) => x.slug === key || x.id === key);
  const [us, them] = [team(asked.us), team(asked.them)];
  return data && us && them && us !== them ? { ...data, us, them, own: us.slug === asked.us && them.slug === asked.them } : null;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const pair = await pairOf(props);
  if (!pair) return nothingHere((await props.params).tournamentSlug);
  const t = await getTranslations({ locale: pair.shell.locale, namespace: 'matchPrep' });
  return { title: `${pair.us.name} ${t('versus')} ${pair.them.name} – ${t('title')}` };
}

export default async function PrepPairPage(props: Props) {
  const pair = await pairOf(props);
  if (!pair) return nothingHere((await props.params).tournamentSlug);
  setRequestLocale(pair.shell.locale);
  if (!pair.own) return <Moved to={hrefOf(tournamentHref(pair.shell), { kind: 'prep', pair: [pair.us.slug, pair.them.slug] })} />;
  return <Prep us={pair.us} them={pair.them} />;
}
