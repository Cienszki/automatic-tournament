/** Whether a stream is on Twitch: only then do the pages say so. */
export const isTwitch = (address: string): boolean => /^(.+\.)?twitch\.tv$/.test(new URL(address).hostname);
