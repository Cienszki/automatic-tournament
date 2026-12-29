// The addresses people type for a picture, a stream or a link, checked when they are read: only what
// is safe to show or to follow, never `javascript:`. One typed without its scheme (`twitch.tv/nick`)
// gets https. Pure.

type Typed = string | null | undefined;

/** An address on the web, http or https; null for anything else. */
export function webAddress(address: Typed): string | null {
  const text = address?.trim() ?? '';
  const full = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : /^[\p{L}\d]/u.test(text) ? `https://${text}` : '';
  try {
    const url = new URL(full);
    return /^https?:$/.test(url.protocol) && url.hostname.includes('.') ? url.href : null;
  } catch {
    return null;
  }
}

/** The same, https only. */
export function httpsAddress(address: Typed): string | null {
  const full = webAddress(address);
  return full?.startsWith('https:') ? full : null;
}

/** A picture the organizer gives: an https address, or a file of this site (`/logos/a.png`). */
export function pictureAddress(address: Typed): string | null {
  const text = address?.trim() ?? '';
  return /^\/(?![/\\])/.test(text) ? text : httpsAddress(text);
}
