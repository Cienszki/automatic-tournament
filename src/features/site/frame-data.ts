// What the frame is drawn from, taken from the tournament's shell on the server (one cached read,
// WP-08): the same for every visitor, so it is in the static HTML. Who is looking is not here; the
// frame asks for that after the page is shown (`useVisitorPlaces`).

import { fontFamily, tournamentHref, type ChromeImages, type TournamentShellRow } from '@/features/tournaments';
import type { ImageSource } from '@/ui/resized-image';
import type { SiteFeatures, TablesDoor } from './domain/navigation';

export interface FrameData {
  tournamentId: string;
  /** The tournament's own address (`tournamentHref`): `/<slug>`. */
  base: string;
  name: string;
  features: SiteFeatures;
  /** Where Tabela opens in this season's phase. */
  tables: TablesDoor;
  /** Prizes are switched on (the account and search list Nagrody). */
  prizes: boolean;
  logos: { organizer: ImageSource | null; inline: ImageSource | null };
  /** A light theme (`theme.mode`): the tabs and the menus use a faint wash of the text colour. */
  light: boolean;
  /**
   * The rail's words in the organizer's navbar font, else the theme's heading font; its icons and
   * words in the navbar's text colour where the organizer set one (FEATURES row 11, question 48).
   */
  rail: { font: string | null; ink: string | null };
}

/** Tabela opens the bracket once the organizer shows the playoffs, a Swiss tournament's Swiss view, else the tables. */
function tablesDoor(shell: TournamentShellRow): TablesDoor {
  const bracket = shell.stages.find((s) => s.kind === 'bracket');
  if (bracket && (bracket.settings as { visible?: boolean }).visible) return 'bracket';
  return shell.formatPreset === 'swiss' ? 'swiss' : 'tables';
}

export function frameDataOf(shell: TournamentShellRow, images: ChromeImages): FrameData {
  const { features, theme } = shell;
  const navbarFont = theme.fonts.navbar?.trim();
  return {
    tournamentId: shell.id,
    base: tournamentHref(shell),
    name: shell.name,
    features: { pickem: features.pickem.enabled, fantasy: features.fantasy.enabled, cards: features.cards.enabled },
    tables: tablesDoor(shell),
    prizes: features.prizes.enabled,
    logos: { organizer: images.organizerLogo, inline: images.inlineLogo },
    light: theme.mode === 'light',
    rail: {
      font: navbarFont && navbarFont !== 'default' ? fontFamily(navbarFont, theme.fonts.custom) : null,
      ink: theme.colors.navbarText?.trim() || null,
    },
  };
}
