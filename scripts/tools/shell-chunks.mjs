// Fewer, steadier files for the parts every page loads. webpack cuts shared code into pieces by who
// else uses each module, so the root layout, the error pages and the frame came as some twenty files
// of 1 to 8 kB. Every one of them is a request on a cold view, and small files compress worse. Here
// what the layouts need is packed by layout instead:
//
//   shell   the root layout, the tournament's layout and the error pages: every page has them
//   frame   the frame of the public pages (bar, rail, tabs, the sheet for a match)
//
// A page's own code is left to Next's rules. Style sheets are left alone too: their order matters.

const SITE = 'app/[tournamentSlug]/(site)/';
const PARTS = /^(layout|default|error|loading|not-found|template)$/;

/** Entries whose code is on every page of the app. */
const isShell = (name) => /^app\/(global-)?(layout|error|not-found)$/.test(name) || /^app\/\[tournamentSlug\]\/(layout|error|not-found)$/.test(name);

/** The frame's own entries: those of `(site)` itself and of its slots, not of a page below it. */
const isFrame = (name) => {
  if (!name.startsWith(SITE)) return false;
  const parts = name.slice(SITE.length).split('/');
  return PARTS.test(parts.at(-1)) && parts.slice(0, -1).every((part) => part.startsWith('@'));
};

const inEntry = (chunks, matches) => chunks.some((chunk) => typeof chunk.name === 'string' && matches(chunk.name));

function takes(matches) {
  return (module, { chunkGraph }) => {
    if (!module.type?.startsWith('javascript')) return false;
    const chunks = [...chunkGraph.getModuleChunksIterable(module)];
    // React and Next's runtime are in main-app's files already.
    return inEntry(chunks, matches) && !inEntry(chunks, (name) => name === 'main-app');
  };
}

/** Adds the two groups to the browser build's `splitChunks`. */
export function packShell(config) {
  const split = config.optimization?.splitChunks;
  if (!split) return;
  split.cacheGroups = {
    ...split.cacheGroups,
    shell: { name: 'shell', test: takes(isShell), chunks: (chunk) => Boolean(chunk.name?.startsWith('app/')), priority: 60, enforce: true },
    frame: { name: 'frame', test: takes(isFrame), chunks: (chunk) => Boolean(chunk.name?.startsWith(SITE)), priority: 50, enforce: true },
  };
}
