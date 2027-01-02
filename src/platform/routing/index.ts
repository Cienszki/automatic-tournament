// platform/routing: which requests the new platform serves and which go to the old site (ADR-15).
// Owns the forwarding rule (what is not a moved page goes to the old site) as config rewrites built
// from PLATFORM_ROUTING, LEGACY_ORIGIN and LEGACY_SLUGS when the app is built (rules.mjs), and the
// list of moved tournament pages. Does not own custom domains (WP-26), or the .rsc fix with the
// routing off and the closed /api/admin prefix, which are in src/middleware.ts.
// Entry points: readRoutingConfig, platformRewrites, legacyFallbackRewrites, routingHeaders and
// oddAddressRedirects, for next.config.mjs; withoutRscSuffix, for the middleware.

export {
  legacyFallbackRewrites, oddAddressRedirects, platformRewrites, readRoutingConfig, routingHeaders, withoutRscSuffix, NOT_SLUGS, PAGES_BESIDE, PLATFORM_PAGES,
  type RoutingConfig,
} from './rules.mjs';
