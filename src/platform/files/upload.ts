// Upload addresses for Firebase Storage (ADR-04, ADR-07). The browser never writes to Storage on
// its own authority: a command checks the permission, then asks for an address here, a signed URL
// that lets one PUT of one file, of an allowed type and size, to a path the platform chose, for a
// few minutes. `storage.rules` can then deny every client write.
//
//   const address = await uploadAddress({ kind: 'teamLogo', tournamentId, ownerId: teamId, contentType, bytes });
//   // the client: fetch(address.url, { method: 'PUT', headers: address.headers, body: file })
//
// The path and its rules are decided here from data; the signing is injected, so tests run without
// credentials. The default signer (./signer.ts) loads the Firebase Admin SDK on first use.

import { newId } from '@/platform/db/ids';
import { Invalid } from '@/platform/errors/app-errors';

const IMAGE_TYPES = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' } as const;

interface UploadKind {
  /** The folder, from the tournament and the owning row's id. */
  folder: (tournamentId: string, ownerId: string) => string;
  types: Readonly<Record<string, string>>;
  maxBytes: number;
}

export const UPLOAD_KINDS = {
  teamLogo: { folder: (t, team) => `platform/tournaments/${t}/teams/${team}`, types: IMAGE_TYPES, maxBytes: 2_000_000 },
  tournamentImage: { folder: (t) => `platform/tournaments/${t}/images`, types: IMAGE_TYPES, maxBytes: 5_000_000 },
} as const satisfies Record<string, UploadKind>;
export type UploadKindName = keyof typeof UPLOAD_KINDS;

/** Minutes an address stays valid. */
export const UPLOAD_TTL_MINUTES = 10;

export interface UploadRequest {
  kind: UploadKindName;
  tournamentId: string;
  /** The row the file belongs to (a team's id); unused by kinds that hang on the tournament. */
  ownerId: string;
  contentType: string;
  /** The file's size, as the client reports it. Storage also enforces the limit on the upload. */
  bytes: number;
}

export interface UploadAddress {
  url: string;
  method: 'PUT';
  /** Headers the client must send with the PUT, or the signature does not match. */
  headers: Record<string, string>;
  /** Where the file will be; the command stores it once the client confirms the upload. */
  path: string;
  expiresAt: string;
}

export interface SignWriteRequest {
  path: string;
  contentType: string;
  maxBytes: number;
  expiresAt: Date;
}

/** Returns a URL that allows one PUT to `path`. */
export type SignWrite = (request: SignWriteRequest) => Promise<string>;

const SAFE_ID = /^[A-Za-z0-9_-]{1,128}$/;

export function createUploadAddresses(sign: SignWrite, now: () => Date = () => new Date()) {
  return async function uploadAddress(request: UploadRequest): Promise<UploadAddress> {
    const kind: UploadKind = UPLOAD_KINDS[request.kind];
    const extension = kind.types[request.contentType];
    if (!extension) throw new Invalid('contentType', 'not_allowed', { allowed: Object.keys(kind.types) });
    if (!Number.isInteger(request.bytes) || request.bytes <= 0) throw new Invalid('bytes', 'not_positive');
    if (request.bytes > kind.maxBytes) throw new Invalid('bytes', 'too_large', { maxBytes: kind.maxBytes });
    if (!SAFE_ID.test(request.tournamentId)) throw new Invalid('tournamentId', 'malformed');
    if (!SAFE_ID.test(request.ownerId)) throw new Invalid('ownerId', 'malformed');
    // A new name for every upload: a CDN never serves the previous file under the same address.
    const path = `${kind.folder(request.tournamentId, request.ownerId)}/${newId()}.${extension}`;
    const expiresAt = new Date(now().getTime() + UPLOAD_TTL_MINUTES * 60_000);
    const url = await sign({ path, contentType: request.contentType, maxBytes: kind.maxBytes, expiresAt });
    return {
      url,
      method: 'PUT',
      headers: { 'Content-Type': request.contentType, 'x-goog-content-length-range': `0,${kind.maxBytes}` },
      path,
      expiresAt: expiresAt.toISOString(),
    };
  };
}
