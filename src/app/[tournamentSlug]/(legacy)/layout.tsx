// The pages not moved yet (WP-09 and WP-10 move them into `(site)`, which changes no address): the old
// navbar (`LegacyChrome`) and, as they translate on the client, the whole message catalogue. With the
// routing on and the old site's address set, src/platform/routing forwards them to the old site.

import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { LegacyChrome } from '@/features/tournaments/legacy';
import { loadShell } from '../load-shell';

type Props = { children: React.ReactNode; params: Promise<{ tournamentSlug: string }> };

export default async function LegacyPagesLayout({ children, params }: Props) {
  const shell = await loadShell((await params).tournamentSlug);
  if (shell) setRequestLocale(shell.locale);
  const page = <NextIntlClientProvider messages={await getMessages()}>{children}</NextIntlClientProvider>;
  return shell ? <LegacyChrome shell={shell}>{page}</LegacyChrome> : page;
}
