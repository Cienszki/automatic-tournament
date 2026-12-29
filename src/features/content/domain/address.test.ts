import { describe, expect, it } from 'vitest';
import { linkAddress, pictureAddress } from './address';

const BAD = ['javascript:alert(1)', 'data:image/svg+xml,<svg/>', 'http://img.test/a.png', '//evil.test/a.png', '/\\evil.test/a.png', 'ftp://x.test', 'nagroda', '', ' ', null, undefined];

describe('the addresses an organizer gives', () => {
  it('are a picture over https or a file of this site, and nothing else', () => {
    expect(pictureAddress('https://img.test/a.png?x=1')).toBe('https://img.test/a.png?x=1');
    expect(pictureAddress(' /logos/wiosenna/prizes/mug.webp ')).toBe('/logos/wiosenna/prizes/mug.webp');
    for (const bad of BAD) expect(pictureAddress(bad), String(bad)).toBeNull();
  });

  it('are a link over https, which an address without a scheme gets', () => {
    expect(linkAddress('https://discord.gg/x')).toBe('https://discord.gg/x');
    expect(linkAddress('discord.gg/x')).toBe('https://discord.gg/x');
    for (const bad of [...BAD, '/pdl-s2']) expect(linkAddress(bad), String(bad)).toBeNull();
  });
});
