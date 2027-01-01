// The module boundaries of ADR-14 and CONVENTIONS.md section 12, as ESLint rules (WP-07).
//
// Why a local plugin and not `no-restricted-imports`: two of the rules depend on which file is
// importing ("a feature may not import another feature's inner files" needs the importer's own
// feature), every rule must see relative imports resolved (`../../stats/domain/x` is as much a
// cross-feature import as `@/features/stats/domain/x`), and ESLint replaces a rule's options when
// two config blocks set the same rule, so seven overlapping `no-restricted-imports` lists would
// silently drop each other. Here each boundary is its own rule with its own id, and each decides
// from two plain paths: the importing file and the imported module, both relative to the repo.
//
// Paths: `@/x` and relative imports resolve to `src/...` without extension or `/index`; a package
// stays as written (`firebase/firestore`, `postgres`).

import path from 'node:path';
import { isNewInsideOldPath } from '../new-code-paths.mjs';

/** Folders of the new platform, where the stricter rules apply. Old code (src/lib...) is exempt. */
export const isNewCode = (file) => /^src\/(features|platform|ui)\//.test(file) || isNewInsideOldPath(file);

const isTest = (file) => /\.test\.tsx?$/.test(file) || /(^|\/)(testing|__tests__)(\/|\.tsx?$)/.test(file);
const isFeatureDataFile = (file) => /^src\/features\/[^/]+\/((queries|commands|jobs)\.ts$|jobs\/)/.test(file);
const featureOf = (file) => /^src\/features\/([^/]+)\//.exec(file)?.[1] ?? null;
const pkg = (name) => (target) => target === name || target.startsWith(`${name}/`);

const isFirebaseDataSdk = (t) =>
  /^(@firebase\/|firebase\/)(firestore|storage|functions|database)(\/|$)/.test(t) || t === 'src/lib/firebase';
const isFirebaseAdmin = (t) => pkg('firebase-admin')(t) || t === 'src/lib/admin' || t === 'src/server/lib/admin';
const isDriver = (t) =>
  t === 'postgres' || pkg('drizzle-orm/postgres-js')(t) || pkg('drizzle-orm/pglite')(t) || pkg('@electric-sql/pglite')(t)
  || pkg('@electric-sql/pglite-socket')(t);
/** The database client: drizzle, and the platform/db modules that hold the connection, tables or test databases. */
const isDatabaseClient = (t) =>
  pkg('drizzle-orm')(t)
  || ((t === 'src/platform/db' || t.startsWith('src/platform/db/')) && !/^src\/platform\/db\/(schema\/json(\/.*)?|ids|types|pool-options)$/.test(t));
const isNextOrReact = (t) => pkg('next')(t) || pkg('react')(t) || pkg('react-dom')(t);
/** Kernel modules that run on the server with the database, the cache or Next. */
const isServerKernel = (t) => /^src\/platform\/(cache|http|auth|tenancy|files|ops|alerts)(\/|$)/.test(t);
/**
 * What a pure domain module may not reach besides the database, Firebase, Next and React: the rest
 * of the kernel except the typed errors (logging, alerts, origins, routing all read the
 * environment or the network), old server code, and the old Firebase and admin modules in src/lib.
 * Old pure helpers there (`@/lib/plural`, `@/lib/card-lab/*`, `@/lib/stats-lab/*`) stay allowed.
 */
const isImpureForDomain = (t) =>
  /^src\/platform\/(log|alerts|origins|routing)(\/|$)/.test(t)
  || (/^src\/platform\/errors(\/|$)/.test(t) && t !== 'src/platform/errors/app-errors')
  || /^src\/server(\/|$)/.test(t)
  || /^src\/lib\/(.*\/)?[^/]*(firebase|admin)[^/]*$/.test(t);
/** The navigation prototype (src/app/prototype/navigation), whose shared part the site ports (NAVIGATION.md 11). The card
 * prototypes' data is still shared with the card game's tests (src/features/cards/state). */
const isPrototype = (file) => file === 'src/app/prototype/navigation' || file.startsWith('src/app/prototype/navigation/');
const isOutsideKernel = (t) => /^src\/(features|lib|components|server|hooks|context|app)(\/|$)/.test(t);

/**
 * Each boundary: which importing files it applies to, which targets it forbids there, whether a
 * type-only import is let through (types vanish at run time), and the message.
 */
export const BOUNDARIES = {
  'no-firebase-data-sdk': {
    applies: isNewCode,
    forbids: isFirebaseDataSdk,
    message: 'New code does not use the Firebase data SDKs (Firestore, Storage, Functions): read through queries, write through commands, upload through platform/files',
  },
  'firebase-admin-only-in-auth-and-files': {
    applies: (f) => isNewCode(f) && !/^src\/platform\/(auth|files)\//.test(f),
    forbids: isFirebaseAdmin,
    message: 'The Firebase Admin SDK is imported only in platform/auth (custom sign-in tokens) and platform/files (upload addresses)',
  },
  'database-driver-only-in-platform-db': {
    applies: (f) => !f.startsWith('src/platform/db/'),
    forbids: isDriver,
    // A type cannot open a connection (a test names PGlite's Transaction type).
    allowTypeOnly: true,
    message: 'Only src/platform/db builds a database client (postgres, drizzle adapters, PGlite); the app\'s client comes from getDb() with poolOptions',
  },
  'database-client-only-in-queries-and-commands': {
    applies: (f) => !f.startsWith('src/platform/') && !isFeatureDataFile(f) && !isTest(f),
    forbids: isDatabaseClient,
    allowTypeOnly: true,
    message: 'Only platform code, a feature\'s queries.ts, commands.ts and jobs touch the database (drizzle-orm, @/platform/db); type imports are fine',
  },
  'platform-imports-no-feature': {
    applies: (f) => f.startsWith('src/platform/'),
    forbids: isOutsideKernel,
    message: 'platform is the kernel: it imports no feature and no old code (src/features, src/lib, src/components, src/server, src/hooks, src/context, src/app)',
  },
  // index.ts, or its component entries beside it (`frame.ts`, `view.ts`): those hold React and its
  // style sheets apart from index.ts, which scripts and route handlers load. A test, or a helper of tests, may also use the
  // rows another feature builds for its own tests (`testing.ts`).
  'feature-imports-other-feature-index-only': {
    applies: (f) => featureOf(f) !== null,
    forbids: (t, f) => {
      const match = /^src\/features\/([^/]+)\/(.+)$/.exec(t);
      const entries = ['index', 'frame', 'view', ...(isTest(f) ? ['testing'] : [])];
      return match !== null && match[1] !== featureOf(f) && !entries.includes(match[2]);
    },
    message: 'A feature imports another feature only through its index.ts (@/features/<name>), or its components through frame.ts or view.ts',
  },
  'no-prototype-imports': {
    // The prototypes are a reference, never a source: their code is ported with its tests, so that
    // a prototype can be deleted without breaking the site (ROADMAP WP-09, "Common to every part").
    applies: (f) => f.startsWith('src/') && !isPrototype(f),
    forbids: (t) => isPrototype(t),
    message: 'Nothing outside src/app/prototype/navigation imports the navigation prototype: port the code (with its tests) into src/features',
  },
  'domain-is-pure': {
    applies: (f) => /^src\/features\/[^/]+\/domain\//.test(f),
    forbids: (t) => isDatabaseClient(t) || isDriver(t) || isFirebaseDataSdk(t) || isFirebaseAdmin(t) || pkg('firebase')(t)
      || isNextOrReact(t) || isServerKernel(t) || isImpureForDomain(t),
    allowTypeOnly: true,
    message: 'domain/ is pure logic: no database, Firebase, Next, React or server kernel module',
  },
};

/** The module an import names, relative to the repository, or the package as written. */
export function resolveTarget(source, importer) {
  let target;
  if (source.startsWith('@/')) target = `src/${source.slice(2)}`;
  else if (source.startsWith('./') || source.startsWith('../') || source === '.' || source === '..') {
    target = path.posix.normalize(path.posix.join(path.posix.dirname(importer), source));
  } else return source;
  return target.replace(/\.(tsx?|jsx?|mjs|cjs)$/, '').replace(/\/index$/, '');
}

const isTypeOnly = (node) =>
  node.importKind === 'type' || node.exportKind === 'type'
  || (node.type === 'ImportDeclaration' && node.specifiers.length > 0 && node.specifiers.every((s) => s.importKind === 'type'));

function makeRule(id, boundary) {
  return {
    meta: {
      type: 'problem',
      docs: { description: boundary.message },
      schema: [],
      messages: { forbidden: `${boundary.message}. Import: '{{source}}'.` },
    },
    create(context) {
      const importer = path.relative(context.cwd, context.filename).split(path.sep).join('/');
      if (!boundary.applies(importer)) return {};
      const check = (node, sourceNode, typeOnly) => {
        if (!sourceNode || sourceNode.type !== 'Literal' || typeof sourceNode.value !== 'string') return;
        if (typeOnly && boundary.allowTypeOnly) return;
        if (boundary.forbids(resolveTarget(sourceNode.value, importer), importer)) {
          context.report({ node: sourceNode, messageId: 'forbidden', data: { source: sourceNode.value } });
        }
      };
      return {
        ImportDeclaration: (node) => check(node, node.source, isTypeOnly(node)),
        ExportNamedDeclaration: (node) => check(node, node.source, isTypeOnly(node)),
        ExportAllDeclaration: (node) => check(node, node.source, isTypeOnly(node)),
        ImportExpression: (node) => check(node, node.source, false),
        // `import pg = require('postgres')` (TypeScript's form of require).
        TSImportEqualsDeclaration: (node) => {
          if (node.moduleReference.type === 'TSExternalModuleReference') {
            check(node, node.moduleReference.expression, node.importKind === 'type');
          }
        },
        CallExpression: (node) => {
          if (node.callee.type === 'Identifier' && node.callee.name === 'require') check(node, node.arguments[0], false);
        },
      };
    },
  };
}

export const boundariesPlugin = {
  meta: { name: 'boundaries' },
  rules: Object.fromEntries(Object.entries(BOUNDARIES).map(([id, boundary]) => [id, makeRule(id, boundary)])),
};

/** Every boundary rule switched on as an error, for the config. */
export const boundaryRules = Object.fromEntries(Object.keys(BOUNDARIES).map((id) => [`boundaries/${id}`, 'error']));
