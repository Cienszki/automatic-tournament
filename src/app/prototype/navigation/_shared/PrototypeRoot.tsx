'use client';

// Everything around a design: the tournament and its theme, the season at the picker's moment, the
// router, the messages, the page's background and the picker. The design draws the rest.

import { NextIntlClientProvider, useMessages } from 'next-intl';
import React, { useEffect } from 'react';
import { TournamentProvider, useTournament } from '@/context/TournamentContext';
import type { ChromeImages } from '@/features/tournaments';
import { DESIGN_COMPONENTS } from '../_designs/load';
import { useSeason, WorldProvider } from './context';
import { liveMessages } from './messages/live';
import { NavProvider, ShortcutProvider, useNav } from './nav';
import { BackgroundLayer } from './pieces/BackgroundLayer';
import { ShortcutSheet } from './pieces/ShortcutSheet';
import { Picker, PickerCornerProvider } from './picker';
import { StatsPreload } from './stats-stage';
import { titleOf } from './season/resolve';
import { LOCALE, messages } from './text';
import type { Bundle } from './types';
import './shared.css';

type Messages = Record<string, unknown>;

/** A design's own messages under its namespace: `<DesignMessages ns="v3" messages={pl}>`. */
export function DesignMessages({ ns, messages: own, children }: { ns: string; messages: Messages; children: React.ReactNode }) {
  const outer = useMessages() as Messages;
  return <NextIntlClientProvider locale={LOCALE} messages={{ ...outer, [ns]: own } as never}>{children}</NextIntlClientProvider>;
}

function Title() {
  const season = useSeason();
  const { place } = useNav();
  const title = titleOf(season, place);
  const name = season.world.bundle.config.name;
  useEffect(() => { document.title = title === name ? name : `${title} | ${name}`; }, [title, name]);
  return null;
}

/** `--mark`: the colour of winners and lit things, the theme's heading colour or its primary lifted toward the text. */
function Marked({ children }: { children: React.ReactNode }) {
  const { theme } = useTournament();
  const mark = theme.headingColor || 'color-mix(in srgb, var(--tournament-primary) 68%, var(--ink))';
  return <div className="relative z-[1] text-foreground" style={{ ['--mark' as string]: mark }}>{children}</div>;
}

function Design() {
  const { choice } = useNav();
  const Component = DESIGN_COMPONENTS[choice.v] ?? DESIGN_COMPONENTS[0];
  return <Component />;
}

export function PrototypeRoot({ bundle, images, path, search }: { bundle: Bundle; images: ChromeImages; path: string; search: string }) {
  return (
    <NextIntlClientProvider locale={LOCALE} timeZone="Europe/Warsaw" messages={{ ...messages, ...liveMessages } as never}>
      <TournamentProvider tournament={bundle.config}>
        <NavProvider path={path} search={search} slug={bundle.slug}>
          <WorldProvider bundle={bundle} images={images}>
            <ShortcutProvider>
              <PickerCornerProvider>
                <BackgroundLayer />
                <Marked><Design /></Marked>
                <Picker />
                <ShortcutSheet />
                <Title />
                <StatsPreload />
              </PickerCornerProvider>
            </ShortcutProvider>
          </WorldProvider>
        </NavProvider>
      </TournamentProvider>
    </NextIntlClientProvider>
  );
}
