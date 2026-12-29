// The match window's slot (a parallel route of the frame). The sheet stays while the visitor moves
// from match to match; which match is in it, and whether any is, follows from the address.

import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { MatchSheet } from '@/features/schedule/view';
import { chromeImages } from '@/features/tournaments';
import { loadShell } from '../../load-shell';

type Props = { children: React.ReactNode; params: Promise<{ tournamentSlug: string }> };

export default async function SheetLayout({ children, params }: Props) {
  const shell = await loadShell((await params).tournamentSlug);
  if (!shell) return null;
  setRequestLocale(shell.locale);
  const { site, schedule, match } = await getMessages();
  return (
    <NextIntlClientProvider messages={{ site, schedule, match }}>
      <MatchSheet background={chromeImages(shell.theme).background}>{children}</MatchSheet>
    </NextIntlClientProvider>
  );
}
