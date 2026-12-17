import { redirect } from 'next/navigation';

/** News is dropped (owner, 2026-12-03; Discord carries announcements). Old links and notifications land on the home page */
export default async function Moved({ params }: { params: Promise<{ tournamentSlug: string }> }) {
  const { tournamentSlug } = await params;
  redirect(`/${tournamentSlug}`);
}
