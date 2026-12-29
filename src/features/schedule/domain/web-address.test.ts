import { describe, expect, it } from 'vitest';
import { isTwitch, webAddress } from './web-address';

describe('webAddress', () => {
  it('keeps a web address, and completes one typed without its scheme', () => {
    expect(webAddress('https://twitch.tv/nick')).toBe('https://twitch.tv/nick');
    expect(webAddress(' twitch.tv/nick ')).toBe('https://twitch.tv/nick');
  });
  it('refuses everything else', () => {
    for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'nick', '', '  ', null]) expect(webAddress(bad)).toBeNull();
  });
});

describe('isTwitch', () => {
  it('knows a channel on Twitch from any other address', () => {
    for (const yes of ['https://twitch.tv/nick', 'https://www.twitch.tv/nick', 'https://m.twitch.tv/nick']) expect(isTwitch(yes)).toBe(true);
    for (const no of ['https://youtube.com/@nick', 'https://twitch.tv.example.test/nick', 'https://nottwitch.tv/nick', 'https://example.test/twitch.tv']) expect(isTwitch(no)).toBe(false);
  });
});
