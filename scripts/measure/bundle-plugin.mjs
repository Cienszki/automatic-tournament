// Writes what the browser's build is made of to .next/bundle.json, for scripts/measure/bundle.ts: for
// each page and layout the script files it loads at once and the ones it may load later, and for each
// file the modules in it with their minified size. Used by next.config.mjs when BUNDLE_REPORT=on
// (`npm run budgets:build`); it changes nothing in the build itself.
//
// Plain JavaScript: next.config.mjs cannot load TypeScript.

import fs from 'node:fs';
import path from 'node:path';

const PLUGIN = 'BundleReport';

/** `./node_modules/firebase/...` whatever folder above the project holds node_modules. */
export function moduleName(resource, root) {
  const file = resource.replace(/\\/g, '/').replace(/\?.*$/, '');
  const inModules = file.lastIndexOf('/node_modules/');
  if (inModules >= 0) return file.slice(inModules + 1);
  const base = root.replace(/\\/g, '/').replace(/\/?$/, '/');
  return file.toLowerCase().startsWith(base.toLowerCase()) ? file.slice(base.length) : file;
}

const isScript = (file) => file.endsWith('.js') && !file.includes('hot-update');

/** The real modules of a module: webpack joins small ones into one (`modules`). Sizes are of the source. */
function partsOf(module, root) {
  const parts = module.modules ? [...module.modules] : [module];
  return parts.flatMap((m) => (m.resource ? [{ name: moduleName(m.resource, root), size: m.size() }] : []));
}

/** Every chunk reachable from a group by a later `import()`, without those it has from the start. */
function laterChunks(entry) {
  const own = new Set(entry.chunks);
  const seen = new Set();
  const later = new Set();
  const walk = (group) => {
    if (seen.has(group)) return;
    seen.add(group);
    for (const child of group.childrenIterable) {
      // Every page depends on main-app, which makes it its child here: another page, not a later part of this one.
      if (child.isInitial()) continue;
      for (const chunk of child.chunks) if (!own.has(chunk)) later.add(chunk);
      walk(child);
    }
  };
  walk(entry);
  return [...later];
}

export class BundleReportPlugin {
  apply(compiler) {
    compiler.hooks.done.tap(PLUGIN, ({ compilation }) => {
      const { chunkGraph } = compilation;
      const files = {};
      for (const chunk of compilation.chunks) {
        const modules = {};
        for (const module of chunkGraph.getChunkModulesIterable(chunk)) {
          const id = chunkGraph.getModuleId(module);
          const parts = partsOf(module, compiler.context);
          if (id !== null && parts.length) modules[id] = parts;
        }
        for (const file of chunk.files) if (isScript(file)) files[file] = modules;
      }
      const scripts = (chunks) => [...new Set(chunks.flatMap((c) => [...c.files]).filter(isScript))];
      const entries = {};
      for (const [name, entry] of compilation.entrypoints) entries[name] = { first: scripts([...entry.chunks]), later: scripts(laterChunks(entry)) };
      const out = path.join(compiler.outputPath, 'bundle.json');
      fs.writeFileSync(out, JSON.stringify({ entries, files }));
    });
  }
}
