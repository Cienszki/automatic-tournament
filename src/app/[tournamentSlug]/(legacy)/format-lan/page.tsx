import { redirect } from 'next/navigation';

/**
 * Retired page (owner, 2026-12-03): a preview of the LAN qualifier with made-up results. A real LAN
 * tournament shows the format on Drabinka's pages (WP-09d). Old links land on the home page.
 */
export default async function Moved({ params }: { params: Promise<{ tournamentSlug: string }> }) {
  const { tournamentSlug } = await params;
  redirect(`/${tournamentSlug}`);
}
