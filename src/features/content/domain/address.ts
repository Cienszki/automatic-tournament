// The organizer's own addresses, checked when they are read: only what is safe to show or to follow.

/** A picture: an https address, or a file of this site. Null for anything else. */
export function pictureAddress(address: string | null | undefined): string | null {
  const text = address?.trim() ?? '';
  return /^\/(?![/\\])/.test(text) ? text : linkAddress(text);
}

/** A link that leaves the site: https only. An address typed without it ("discord.gg/x") gets it. */
export function linkAddress(address: string | null | undefined): string | null {
  const text = address?.trim() ?? '';
  const full = /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(text) ? `https://${text}` : text;
  try {
    return new URL(full).protocol === 'https:' ? full : null;
  } catch {
    return null;
  }
}
