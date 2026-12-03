'use client';

// The navbar's two logos: the organizer's (or PD2IH's), which leads to the landing page, and the
// tournament's, which leads to its home page.

import { useEffect, useState, type MouseEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useHomeNavigation } from '@/context/HomeNavigationContext';
import { useTournament } from '@/context/TournamentContext';
import { ResizedImage, type ImageSource } from '@/ui/resized-image';

export interface NavbarLogoImages {
  inlineLogo: ImageSource | null;
  organizerLogo: ImageSource | null;
}

interface Props {
  images?: NavbarLogoImages;
  /** For the tournament's name, shown when it has no logo of its own. */
  fontFamily: string;
  color?: string;
}

/** The logo as the server offered it (in smaller copies), or the plain address when the theme was replaced since. */
const sourceOf = (url: string, offered: ImageSource | null | undefined): ImageSource => (offered?.src === url ? offered : { src: url });

function OrganizerLogo({ url, offered }: { url: string | null | undefined; offered?: ImageSource | null }) {
  const [failed, setFailed] = useState(false);
  if (!url || failed) {
    return (
      <Image
        src="/logos/pd2ih/pd2ih-logo.png"
        alt="PD2IH"
        width={40}
        height={40}
        priority
        unoptimized
        // The default PD2IH file is 3:2 with the circle centred (it doubles as
        // the OG image), so crop it to a square here instead of letterboxing.
        className="h-10 w-10 object-cover"
      />
    );
  }
  return (
    <ResizedImage
      source={sourceOf(url, offered)}
      alt="PD2IH"
      width={40}
      height={40}
      fetchPriority="high"
      decoding="async"
      onError={() => setFailed(true)}
      className="h-10 w-auto max-w-[68px] object-contain"
      style={{ color: 'transparent' }}
    />
  );
}

export function NavbarLogos({ images, fontFamily, color }: Props) {
  const { tournament, theme, getTournamentPath } = useTournament();
  const { goToHomeSection, isHomeActive } = useHomeNavigation();
  const [inlineFailed, setInlineFailed] = useState(false);
  // A new address (the theme was replaced) gets a new try.
  useEffect(() => setInlineFailed(false), [theme.inlineLogoUrl]);

  // Plain left-click on the homepage scrolls back to the top section instead of reloading;
  // modified clicks keep the browser default.
  const onTournamentClick = (e: MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !isHomeActive()) return;
    e.preventDefault();
    goToHomeSection(0);
  };

  return (
    <div className="flex items-center gap-1.5 shrink-0">
      {/* No prefetch: these pages are not on the new platform yet, and with the routing on they are
          the old site's, so a prefetch would only fetch a page that is then loaded in full. */}
      <Link href="/" prefetch={false} className="self-stretch flex items-center">
        <OrganizerLogo url={theme?.organizerLogoUrl} offered={images?.organizerLogo} />
      </Link>
      {/* A real link so middle/ctrl-click opens a new tab */}
      <Link href={getTournamentPath('')} prefetch={false} onClick={onTournamentClick} className="flex items-center self-stretch">
        {theme.inlineLogoUrl && !inlineFailed ? (
          <ResizedImage
            source={sourceOf(theme.inlineLogoUrl, images?.inlineLogo)}
            alt={tournament?.name || 'Tournament'}
            onError={() => setInlineFailed(true)}
            // Wide wordmarks are capped by width, not height — these caps are
            // what decide how big they look. lg is tight because the nav labels
            // appear there.
            // Until the file says how wide it is, it takes the cap's width (the aspect ratio below is
            // a wordmark's, and `auto` gives way to the file's own), so the menu beside it stays put.
            className="h-10 w-auto max-w-[220px] lg:max-w-[180px] xl:max-w-[240px] 2xl:max-w-[300px] object-contain [aspect-ratio:auto_7.5]"
          />
        ) : (
          <span className="font-bold text-sm" style={{ fontFamily, color }}>{tournament?.name || 'Tournament'}</span>
        )}
      </Link>
    </div>
  );
}
