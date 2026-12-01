// The pages not moved to the new platform yet (WP-09 and WP-10 move them out of this group, which
// changes no address). They are client pages that read Firestore in the browser and translate on
// the client, so this layout gives them the whole message catalogue. The moved pages next to this
// group send no catalogue at all. With the routing on and the old site's address set, visitors
// never reach these pages here: src/platform/routing forwards them to the old site.

import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { loadShell } from '../load-shell';

type Props = { children: React.ReactNode; params: Promise<{ tournamentSlug: string }> };

export default async function LegacyPagesLayout({ children, params }: Props) {
  const shell = await loadShell((await params).tournamentSlug);
  if (shell) setRequestLocale(shell.locale);
  return <NextIntlClientProvider messages={await getMessages()}>{children}</NextIntlClientProvider>;
}
