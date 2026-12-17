import { redirect } from 'next/navigation';

/** Old address: the group tables are the home page's Tabele section (`?group=` still opens one group) */
export default async function Moved({ params, searchParams }: {
  params: Promise<{ tournamentSlug: string }>;
  searchParams: Promise<{ group?: string | string[] }>;
}) {
  const [{ tournamentSlug }, { group }] = await Promise.all([params, searchParams]);
  const one = typeof group === 'string' && group ? `&group=${encodeURIComponent(group)}` : '';
  redirect(`/${tournamentSlug}?view=groups${one}`);
}
