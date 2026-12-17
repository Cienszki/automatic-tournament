import { redirect } from 'next/navigation';

/** Old address: the division tables are the home page's Tabele section */
export default async function Moved({ params }: { params: Promise<{ tournamentSlug: string }> }) {
  const { tournamentSlug } = await params;
  redirect(`/${tournamentSlug}?view=groups`);
}
