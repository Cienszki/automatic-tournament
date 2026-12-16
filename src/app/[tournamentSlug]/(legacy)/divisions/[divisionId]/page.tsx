import { redirect } from 'next/navigation';

/** Old address: one division's table and crossbox open inside the home page's Tabele section */
export default async function Moved({ params }: { params: Promise<{ tournamentSlug: string; divisionId: string }> }) {
  const { tournamentSlug, divisionId } = await params;
  redirect(`/${tournamentSlug}?view=groups&group=${encodeURIComponent(divisionId)}`);
}
