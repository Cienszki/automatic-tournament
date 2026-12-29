/** Whether a stream is on Twitch: only then do the pages say so. */
export const isTwitch = (address: string): boolean => /^(.+\.)?twitch\.tv$/.test(new URL(address).hostname);

/**
 * A person's own address for a picture or a stream: shown only when it is a web address, never
 * `javascript:`. A stream typed without its scheme (`twitch.tv/nick`) gets https. Pure.
 */
export function webAddress(address: string | null): string | null {
  const text = address?.trim();
  if (!text) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`);
    return /^https?:$/.test(url.protocol) && url.hostname.includes('.') ? url.href : null;
  } catch {
    return null;
  }
}
