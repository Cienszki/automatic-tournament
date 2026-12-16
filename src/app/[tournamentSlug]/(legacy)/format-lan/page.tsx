import { redirect } from 'next/navigation';

/**
 * Retired page (owner, 2026-12-03): a preview of the LAN qualifier with made-up results. A real LAN
 * tournament shows the format in the home page's Tabele section. Old links land on the home page.
 */
export default async function Moved({ params }: { params: Promise<{ tournamentSlug: string }> }) {
  const { tournamentSlug } = await params;
  redirect(`/${tournamentSlug}`);
}
