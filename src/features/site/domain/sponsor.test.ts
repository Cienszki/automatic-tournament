import { describe, expect, it } from 'vitest';
import { markOf, sponsorOf } from './sponsor';

const same = (src: string) => src;
const sponsor = { enabled: true, slides: [], url: 'https://www.sklep.pl/dota' };

describe('the sponsor in the navigation', () => {
  it('takes the name the organizer gave, else the address of its page', () => {
    expect(sponsorOf({ sponsor: { ...sponsor, name: 'Dream Machines' } }, same)).toMatchObject({ name: 'Dream Machines', initials: 'DM', url: 'https://www.sklep.pl/dota', mark: null });
    expect(sponsorOf({ sponsor }, same)).toMatchObject({ name: 'sklep.pl', initials: 'S' });
  });

  it('is absent when switched off, without a page, or with an address nobody may open', () => {
    expect(sponsorOf({ sponsor: { ...sponsor, enabled: false } }, same)).toBeNull();
    expect(sponsorOf({ sponsor: { enabled: true, slides: [] } }, same)).toBeNull();
    expect(sponsorOf({ sponsor: { ...sponsor, url: 'javascript:alert(1)' } }, same)).toBeNull();
  });

  it('fills a square with the part of the picture the mark is', () => {
    // A square 240 px a side at (113, 80) of a wordmark of 2000 by 400.
    const mark = markOf({ src: 'a.png', ratio: 5, x: [0.0565, 0.1765], y: [0.2, 0.8] }, 'a.png');
    expect(mark.width).toBeCloseTo(2000 / 240, 5);
    expect(mark.height).toBeCloseTo(400 / 240, 5);
    expect([mark.left, mark.top].map((n) => Math.round(n * 240))).toEqual([-113, -80]);
  });
});
