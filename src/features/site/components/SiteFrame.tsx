// The frame of a tournament's public site (NAVIGATION.md sections 2, 4, 5, 7, 8, 11): what the
// layout of `src/app/[tournamentSlug]/(site)` draws around every page that moved into it. Server
// component; its parts are client components rendered in the first HTML.

import type { ReactNode } from 'react';
import type { ChromeImages } from '@/features/tournaments';
import type { FrameData } from '../frame-data';
import { AccountProvider } from './Account';
import { FrameRoot } from './Frame';
import { FrameProvider } from './frame-context';
import './site.css';

export function SiteFrame({ data, background, children }: { data: FrameData; background: ChromeImages['background']; children: ReactNode }) {
  return (
    <FrameProvider data={data}>
      <AccountProvider>
        <FrameRoot background={background}>{children}</FrameRoot>
      </AccountProvider>
    </FrameProvider>
  );
}
