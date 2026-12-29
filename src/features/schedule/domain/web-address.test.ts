import { describe, expect, it } from 'vitest';
import { webAddress } from './web-address';

describe('webAddress', () => {
  it('keeps a web address, and completes one typed without its scheme', () => {
    expect(webAddress('https://twitch.tv/nick')).toBe('https://twitch.tv/nick');
    expect(webAddress(' twitch.tv/nick ')).toBe('https://twitch.tv/nick');
  });
  it('refuses everything else', () => {
    for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'nick', '', '  ', null]) expect(webAddress(bad)).toBeNull();
  });
});
