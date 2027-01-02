// Who is asking, for limits by address. One helper, because every header that carries an address can
// also be sent by the client, and which one to believe depends on what stands in front of the server:
//
//   on Vercel            `x-vercel-forwarded-for`. Vercel writes it itself and drops a value the
//                        client sent, so it is the address that connected to Vercel.
//   another platform     the header named in CLIENT_ADDRESS_HEADER. Of a list, only the last entry
//                        counts: our own proxy wrote it, and everything before it came from outside.
//   behind dota2inhouse.pl
//                        the community site forwards to this app, so the address that connected is
//                        that of its servers, one for all visitors. It can pass the visitor's own
//                        address in `x-visitor-address`, which counts only beside the shared secret
//                        VISITOR_PROXY_SECRET in `x-visitor-proxy`: without the proof anybody could
//                        name an address of their choice.
//   on a developer's computer
//                        nobody. `next start` passes on what the client wrote, so no header counts.
//
// `null` means that the address is not known. Limits then count all such callers together, and a limit
// says how much a bucket of many people may have (`RateLimit.shared`).

import { timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';

type Env = Record<string, string | undefined>;

export const VISITOR_ADDRESS_HEADER = 'x-visitor-address';
export const VISITOR_PROXY_HEADER = 'x-visitor-proxy';
const VERCEL_HEADER = 'x-vercel-forwarded-for';

/** A shorter secret can be guessed by asking often enough, so it is treated as not set. */
const MIN_SECRET_LENGTH = 32;

function proxySecret(env: Env): string | null {
  const secret = env.VISITOR_PROXY_SECRET?.trim() ?? '';
  return secret.length < MIN_SECRET_LENGTH ? null : secret;
}

function provenProxy(headers: Headers, env: Env): boolean {
  const secret = proxySecret(env);
  const shown = headers.get(VISITOR_PROXY_HEADER) ?? '';
  if (secret === null) return false;
  const a = Buffer.from(shown);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** The eight groups of an IPv6 address, `::` written out. */
function groups(address: string): string[] {
  const [head, tail] = address.split('::');
  const before = head ? head.split(':') : [];
  if (tail === undefined) return before;
  const after = tail ? tail.split(':') : [];
  return [...before, ...Array<string>(Math.max(0, 8 - before.length - after.length)).fill('0'), ...after];
}

/**
 * One visitor's address, or null for anything that is not one. An IPv6 connection owns a whole /64
 * and can take a new address in it for every request, so the network is what counts.
 */
function visitor(value: string | null | undefined): string | null {
  const raw = value?.split(',').at(-1)?.trim().toLowerCase() ?? '';
  const address = raw.replace(/^::ffff:(?=\d+\.)/, '');
  if (isIP(address) === 4) return address;
  if (isIP(address) !== 6 || address.includes('.') || address.includes('%')) return null;
  return `${groups(address).slice(0, 4).map((group) => Number.parseInt(group, 16).toString(16)).join(':')}::/64`;
}

/** The address a limit may count, from the one header that the client cannot choose; else null. */
export function clientAddress(request: { headers: Headers }, env: Env = process.env): string | null {
  const { headers } = request;
  if (provenProxy(headers, env)) return visitor(headers.get(VISITOR_ADDRESS_HEADER));
  const header = env.CLIENT_ADDRESS_HEADER?.trim() || (env.VERCEL === '1' ? VERCEL_HEADER : null);
  return header ? visitor(headers.get(header)) : null;
}

/**
 * Whether an address from `clientAddress` is one visitor's. Without the secret the site in front says
 * nothing of its visitors, so any address may be that site's and everybody's. With it, a request that
 * comes without the proof connected here directly. So set the secret there first, then here.
 */
export const isOneVisitors = (address: string | null, env: Env = process.env): boolean => address !== null && proxySecret(env) !== null;
