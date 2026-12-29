import { describe, expect, it } from 'vitest';
import { httpsAddress, pictureAddress, webAddress } from './address';

const BAD = [
  'javascript:alert(1)', 'data:image/svg+xml,<svg/>', 'data:text/html,x', '//evil.test/a.png', '/\\evil.test/a.png', 'ftp://x.test', 'nick', '', '  ', null, undefined,
];

describe('an address somebody typed', () => {
  it('is kept when it is on the web, and gets https when it has no scheme', () => {
    expect(webAddress('https://twitch.tv/nick')).toBe('https://twitch.tv/nick');
    expect(webAddress('http://twitch.tv/nick')).toBe('http://twitch.tv/nick');
    expect(webAddress(' twitch.tv/nick ')).toBe('https://twitch.tv/nick');
    for (const bad of [...BAD, '/pdl-s2']) expect(webAddress(bad), String(bad)).toBeNull();
  });

  it('is a link of the organizer over https only', () => {
    expect(httpsAddress('https://discord.gg/x')).toBe('https://discord.gg/x');
    expect(httpsAddress('discord.gg/x')).toBe('https://discord.gg/x');
    for (const bad of [...BAD, '/pdl-s2', 'http://discord.gg/x']) expect(httpsAddress(bad), String(bad)).toBeNull();
  });

  it('is a picture over https or a file of this site, and nothing else', () => {
    expect(pictureAddress('https://img.test/a.png?x=1')).toBe('https://img.test/a.png?x=1');
    expect(pictureAddress(' /logos/wiosenna/prizes/mug.webp ')).toBe('/logos/wiosenna/prizes/mug.webp');
    for (const bad of [...BAD, 'http://img.test/a.png']) expect(pictureAddress(bad), String(bad)).toBeNull();
  });
});
