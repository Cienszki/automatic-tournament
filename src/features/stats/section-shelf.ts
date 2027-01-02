// The way from the layout's server part to its client part's render on the server, past the payload the
// browser gets (components/section-data.tsx). Both run in one process, one after the other, but as two
// separately built halves, so what they share stands on the process itself.

const SHELF = Symbol.for('stats.section-shelf');
/** One text per tournament and version; a render takes its own right after it was put here. */
const ROOM = 64;

function shelf(): Map<string, string> {
  const process = globalThis as { [SHELF]?: Map<string, string> };
  return (process[SHELF] ??= new Map());
}

/** Puts a text on the shelf, in place of the one not used for longest. */
export function toShelf(version: string, text: string): void {
  const texts = shelf();
  texts.delete(version);
  texts.set(version, text);
  if (texts.size > ROOM) texts.delete(texts.keys().next().value!);
}

export const fromShelf = (version: string): string | null => shelf().get(version) ?? null;
