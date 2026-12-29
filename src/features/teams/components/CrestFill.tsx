'use client';

// A team's logo set into a slanted space, edge to edge: a photo fills it, a drawn logo stands whole on
// its own background colour, which runs on to the slanted edges. Its box already leans 16 degrees and
// is `--w` by `--h`; how the drawing sits in its picture is stored with the logo (`teams.crest`), so
// the browser places it without looking at a pixel.

import type { CSSProperties } from 'react';
import { lettersOf } from '@/platform/text';
import { imageCopies, isResizable, teamLogoSource } from '@/ui/image-copies';
import { markLogo, useLogoState } from '@/ui/logo-state';
import { ResizedImage, type ImageSource } from '@/ui/resized-image';
import { SLANT } from '../domain/crest';
import type { BandTeam } from '../domain/band';
import type { CrestShape } from '../domain/directory';
import { vars } from './teams-context';

/** How much of the space's width and height the drawing may take. */
const REACH = { big: 0.88, small: 1.02, height: 0.94 };

function placed({ ratio, x, y }: CrestShape, big: boolean): CSSProperties {
  const [w, h] = [(big ? REACH.big : REACH.small) / (x[1] - x[0]), REACH.height / (y[1] - y[0])];
  const size = `min(var(--w) * ${w.toFixed(4)}, var(--h) * ${h.toFixed(4)})`;
  const top = `(var(--h) / 2 - ${size} * ${((y[0] + y[1]) / 2).toFixed(4)})`;
  return {
    width: `calc(${size})`, height: `calc(${size} / ${ratio.toFixed(4)})`, top: `calc(${top})`,
    left: `calc(var(--h) * ${SLANT.toFixed(4)} + var(--w) / 2 - ${size} * ${((x[0] + x[1]) / 2).toFixed(4)} - ${top} * ${SLANT.toFixed(4)})`,
  };
}

/** A sharper copy for the one crest drawn large, over the small one the stripes have loaded already. */
function largeSource(src: string): ImageSource | null {
  const copy = isResizable(src) ? imageCopies(src, [640])[0]?.split(' ')[0] : undefined;
  return copy ? { src, srcSet: copy } : null;
}

/** The other teams' logos, twenty and more, load after the page's background and the shown team's own. */
export function CrestFill({ team, big = false }: { team: Pick<BandTeam, 'short' | 'logo' | 'shape' | 'fit'>; big?: boolean }) {
  const { logo, shape } = team;
  const state = useLogoState(logo);
  const shown = logo !== null && state !== 'missing';
  const style = shape ? placed(shape, big) : undefined;
  const large = big && logo ? largeSource(logo) : null;
  return (
    <span aria-hidden className="tm-fill" style={shown && shape?.background ? { background: shape.background } : undefined}>
      <span className="tm-fill-in">
        {shown && <ResizedImage source={teamLogoSource(logo)} alt="" draggable={false} decoding={state === 'loaded' ? 'sync' : 'async'} fetchPriority={big ? undefined : 'low'} onLoad={() => markLogo(logo, 'loaded')} onError={() => markLogo(logo, 'missing')} className="tm-fill-img" style={style} />}
        {shown && large && <ResizedImage source={large} alt="" draggable={false} decoding="async" className="tm-fill-img" style={style} />}
        {!shown && <span className="tm-fill-none font-logik-extended-bold" style={vars({ '--em': team.fit.letters })}>{lettersOf(team.short)}</span>}
      </span>
    </span>
  );
}
