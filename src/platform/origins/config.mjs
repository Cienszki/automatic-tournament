// The site's own addresses, from environment variables (ADR-15). Plain JavaScript on purpose:
// next.config.mjs imports it as well as server code, and the config cannot load TypeScript.
// No address of a real deployment is written here; each environment sets its own (docs/DEV_SETUP.md).
//
//   NEXT_PUBLIC_SITE_URL  the public address, e.g. the production domain. Links, sitemap, metadata.
//   ALLOWED_ORIGINS       more origins (comma-separated) that may post to us: a www. variant,
//                         the hosting provider's own address. The site's origin is always allowed.
//   NEXT_PUBLIC_ASSET_ORIGIN  absolute origin for /_next assets and the image optimizer, when a proxy
//                         in front of us owns /_next. Blank: relative paths.
//   NEXT_PUBLIC_UPLOAD_BUCKETS  more Firebase Storage buckets (comma-separated) whose images may be
//                         resized: the old site's, where tournaments imported from it are shown.
//
// Every function takes the environment as an argument, so tests pass their own.

/** @typedef {Record<string, string | undefined>} Env */

/** `https://a.b/x/` -> `https://a.b`; null for anything that is not an http(s) URL. */
export function toOrigin(value) {
  if (!value) return null;
  try {
    const url = new URL(String(value).trim());
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.origin;
  } catch {
    return null;
  }
}

/**
 * The public address of the site, without a trailing slash. Falls back to the hosting
 * provider's deployment address (Vercel previews), then to this machine.
 * @param {Env} env
 */
export function resolveSiteUrl(env) {
  const configured = toOrigin(env.NEXT_PUBLIC_SITE_URL);
  if (configured) return configured;
  const vercel = env.VERCEL_URL ? toOrigin(`https://${env.VERCEL_URL}`) : null;
  if (vercel) return vercel;
  return `http://localhost:${env.PORT || 3000}`;
}

/**
 * Origins that may send us requests with credentials or post to server actions: the site's own
 * origin first, then ALLOWED_ORIGINS. Entries that are not URLs are ignored.
 * @param {Env} env
 * @returns {string[]}
 */
export function resolveAllowedOrigins(env) {
  const extra = (env.ALLOWED_ORIGINS || '').split(',').map(toOrigin).filter(Boolean);
  // A preview is also opened through its branch alias, which differs from VERCEL_URL
  const branch = env.VERCEL_BRANCH_URL ? toOrigin(`https://${env.VERCEL_BRANCH_URL}`) : null;
  return [...new Set([resolveSiteUrl(env), ...(branch ? [branch] : []), ...extra])];
}

/**
 * Hosts (with port, no scheme) for Next's `serverActions.allowedOrigins`.
 * @param {Env} env
 */
export function resolveServerActionHosts(env) {
  return resolveAllowedOrigins(env).map((origin) => new URL(origin).host);
}

/**
 * The origin that serves /_next assets and images, or undefined for relative paths.
 * @param {Env} env
 */
export function resolveAssetOrigin(env) {
  return toOrigin(env.NEXT_PUBLIC_ASSET_ORIGIN) ?? undefined;
}

/**
 * The Firebase Storage bucket's own hostname (`<project>.firebasestorage.app`), when the bucket
 * name is a hostname. Older buckets (`<project>.appspot.com`) are only served through
 * firebasestorage.googleapis.com, so they give none.
 * @param {Env} env
 * @returns {string[]}
 */
export function resolveStorageHosts(env) {
  const bucket = (env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || '').trim().toLowerCase();
  return /^[a-z0-9-]+\.firebasestorage\.app$/.test(bucket) ? [bucket] : [];
}

/** Where every Firebase Storage bucket is served from, whatever its own hostname. */
const FIREBASE_STORAGE_HOST = 'firebasestorage.googleapis.com';
/** A default bucket has one of two names, by the project's age; an address may carry either. */
const BUCKET = /^([a-z0-9-]+)\.(appspot\.com|firebasestorage\.app)$/;

/**
 * The buckets whose images the optimizer may resize: ours, and those of NEXT_PUBLIC_UPLOAD_BUCKETS
 * (comma-separated; a site that shows tournaments imported from another one names that one's bucket).
 * @param {Env} env
 * @returns {string[]}
 */
export function resolveUploadBuckets(env) {
  const named = [env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET, ...(env.NEXT_PUBLIC_UPLOAD_BUCKETS || '').split(',')];
  const buckets = named.flatMap((name) => {
    const project = BUCKET.exec((name || '').trim().toLowerCase())?.[1];
    return project ? [`${project}.firebasestorage.app`, `${project}.appspot.com`] : [];
  });
  return [...new Set(buckets)];
}

/**
 * Those buckets' addresses as next.config.mjs's `remotePatterns`: a bucket on the shared host, and
 * on its own hostname where it has one; the default port only.
 * @param {Env} env
 * @returns {{ protocol: 'https', hostname: string, port: '', pathname: string }[]}
 */
export function resolveUploadPatterns(env) {
  return resolveUploadBuckets(env).flatMap((bucket) => [
    { protocol: /** @type {const} */ ('https'), hostname: FIREBASE_STORAGE_HOST, port: /** @type {const} */ (''), pathname: `/v0/b/${bucket}/o/**` },
    ...(bucket.endsWith('.firebasestorage.app')
      ? [{ protocol: /** @type {const} */ ('https'), hostname: bucket, port: /** @type {const} */ (''), pathname: '/**' }] : []),
  ]);
}

/**
 * Whether an address is one of those; the same answer as the patterns give, for the code that offers
 * the copies. Throws for text that is no address.
 * @param {string} address
 * @param {Env} env
 */
export function isUploadAddress(address, env) {
  const url = new URL(address);
  return url.protocol === 'https:' && url.port === '' && resolveUploadPatterns(env).some(({ hostname, pathname }) =>
    url.hostname === hostname && url.pathname.startsWith(pathname.slice(0, -2)));
}
