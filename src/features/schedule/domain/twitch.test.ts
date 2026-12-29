import { describe, expect, it } from 'vitest';
import { isTwitch } from './twitch';

describe('isTwitch', () => {
  it('knows a channel on Twitch from any other address', () => {
    for (const yes of ['https://twitch.tv/nick', 'https://www.twitch.tv/nick', 'https://m.twitch.tv/nick']) expect(isTwitch(yes)).toBe(true);
    for (const no of ['https://youtube.com/@nick', 'https://twitch.tv.example.test/nick', 'https://nottwitch.tv/nick', 'https://example.test/twitch.tv']) expect(isTwitch(no)).toBe(false);
  });
});
