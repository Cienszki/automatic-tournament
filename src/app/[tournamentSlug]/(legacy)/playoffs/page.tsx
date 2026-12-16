import { redirect } from 'next/navigation';

/** Old address: the bracket is the home page's Tabele section, opened on the playoffs */
export default async function Moved({ params }: { params: Promise<{ tournamentSlug: string }> }) {
  const { tournamentSlug } = await params;
  redirect(`/${tournamentSlug}?view=playoffs`);
}
