'use client';

// Everything around a design: the tournament and its theme, the season at the picker's moment, the
// router, the messages, the page's background and the picker. The design draws the rest.

import { NextIntlClientProvider } from 'next-intl';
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

function Title() {
  const season = useSeason();
  const { place } = useNav();
  const title = titleOf(season, place);
  const name = season.world.bundle.config.name;
  useEffect(() => {
    const want = title === name ? name : `${title} | ${name}`;
    const set = () => { if (document.title !== want) document.title = want; };
    set();
    // The page's own metadata may arrive after this on a first view.
    const watch = new MutationObserver(set);
    watch.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => watch.disconnect();
  }, [title, name]);
  return null;
}

/**
 * Two variables the theme does not name. `--mark`: the colour of winners and lit things, the theme's
 * heading colour or its primary lifted toward the text. `--surface`: an opaque panel under `--ink`
 * (Wiosenna's background colour is dark, but its picture, and so its text, is for a light page).
 */
function Marked({ children }: { children: React.ReactNode }) {
  const { theme } = useTournament();
  const mark = theme.headingColor || 'color-mix(in srgb, var(--tournament-primary) 68%, var(--ink))';
  const surface = theme.themeStyle === 'light' ? 'color-mix(in srgb, var(--tournament-primary) 5%, #f0edeb)' : 'var(--tournament-background, #0b0b10)';
  return <div className="contents" style={{ ['--mark' as string]: mark, ['--surface' as string]: surface }}>{children}</div>;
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
                <Marked>
                  <div className="relative z-[1] text-foreground"><Design /></div>
                  <ShortcutSheet />
                </Marked>
                <Picker />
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
