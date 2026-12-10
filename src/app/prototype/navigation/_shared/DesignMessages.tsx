'use client';

import { NextIntlClientProvider, useMessages } from 'next-intl';
import type { ReactNode } from 'react';
import { LOCALE } from './text';

type Messages = Record<string, unknown>;

/** A design's own messages under its namespace: `<DesignMessages ns="v3" messages={pl}>`. */
export function DesignMessages({ ns, messages: own, children }: { ns: string; messages: Messages; children: ReactNode }) {
  const outer = useMessages() as Messages;
  return <NextIntlClientProvider locale={LOCALE} messages={{ ...outer, [ns]: own } as never}>{children}</NextIntlClientProvider>;
}
