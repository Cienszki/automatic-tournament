import { redirect } from 'next/navigation';

/** Retired page (owner, 2026-12-03): its text about PDL was written into the code. Old links land on the home page */
export default async function Moved({ params }: { params: Promise<{ tournamentSlug: string }> }) {
  const { tournamentSlug } = await params;
  redirect(`/${tournamentSlug}`);
}
