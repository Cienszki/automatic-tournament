import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

/** Old address (Polish, the testers' link) of the card game */
export default async function Moved({ params }: { params: Promise<{ tournamentSlug: string }> }) {
  const { tournamentSlug } = await params;
  redirect(`/${tournamentSlug}/cards`);
}
