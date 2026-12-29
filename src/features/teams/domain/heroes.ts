// The heroes a page draws, with what it needs to draw them: the browser gets these few instead of the
// game's whole list of heroes.

export interface HeroFace { name: string; img: string | null; icon: string | null }
/** By hero id. */
export type HeroFaces = Record<number, HeroFace>;
