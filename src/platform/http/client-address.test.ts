// @vitest-environment node
// Which address a limit counts, per deployment, with the headers a visitor may invent.
import { describe, expect, it } from 'vitest';
import { clientAddress } from './client-address';

const SECRET = 'a-secret-of-at-least-thirty-two-characters';
const from = (headers: Record<string, string>, env: Record<string, string | undefined> = {}) =>
  clientAddress({ headers: new Headers(headers) }, env);

/** Everything a visitor could send to look like somebody else. */
const SPOOFED = {
  'x-forwarded-for': '198.51.100.1',
  'x-real-ip': '198.51.100.2',
  'cf-connecting-ip': '198.51.100.3',
  'x-client-ip': '198.51.100.4',
  forwarded: 'for=198.51.100.5',
  'x-visitor-address': '198.51.100.6',
};

describe('on Vercel', () => {
  const env = { VERCEL: '1' };

  it('reads the header that Vercel writes, whatever else the visitor sent', () => {
    expect(from({ ...SPOOFED, 'x-vercel-forwarded-for': '203.0.113.7' }, env)).toBe('203.0.113.7');
  });

  it('takes the last address of a list: the entries before it came from outside', () => {
    expect(from({ 'x-vercel-forwarded-for': '198.51.100.9, 203.0.113.7' }, env)).toBe('203.0.113.7');
  });

  it('does not fall back to a header the visitor can write', () => {
    expect(from(SPOOFED, env)).toBeNull();
  });
});

describe('behind the community site', () => {
  const env = { VERCEL: '1', VISITOR_PROXY_SECRET: SECRET };
  const proxied = { 'x-vercel-forwarded-for': '203.0.113.99', 'x-visitor-address': '203.0.113.7' };

  it('believes the forwarded visitor beside the secret', () => {
    expect(from({ ...proxied, 'x-visitor-proxy': SECRET }, env)).toBe('203.0.113.7');
  });

  it.each([
    ['no secret', {}],
    ['a wrong secret', { 'x-visitor-proxy': `${SECRET.slice(0, -1)}X` }],
    ['the start of the secret', { 'x-visitor-proxy': SECRET.slice(0, 20) }],
    ['an empty secret', { 'x-visitor-proxy': '' }],
  ])('with %s counts the address that connected', (_what, proof) => {
    expect(from({ ...proxied, ...proof }, env)).toBe('203.0.113.99');
  });

  it('ignores a secret that is not set here, or too short to be one', () => {
    expect(from({ ...proxied, 'x-visitor-proxy': '' }, { VERCEL: '1' })).toBe('203.0.113.99');
    expect(from({ ...proxied, 'x-visitor-proxy': 'short' }, { VERCEL: '1', VISITOR_PROXY_SECRET: 'short' })).toBe('203.0.113.99');
  });
});

describe('elsewhere', () => {
  it('believes no header by default, as on a developer\'s computer', () => {
    expect(from({ ...SPOOFED, 'x-vercel-forwarded-for': '198.51.100.7' })).toBeNull();
  });

  it('reads the header the deployment names, its last entry', () => {
    expect(from({ 'x-forwarded-for': '198.51.100.1, 203.0.113.7' }, { CLIENT_ADDRESS_HEADER: 'x-forwarded-for' })).toBe('203.0.113.7');
  });
});

describe('the value', () => {
  const env = { VERCEL: '1' };
  const read = (value: string) => from({ 'x-vercel-forwarded-for': value }, env);

  it('is refused when it is not an address', () => {
    for (const bad of ['', 'unknown', '1.2.3', '1.2.3.4:80', "' or 1=1", 'fe80::1%eth0']) expect(read(bad)).toBeNull();
  });

  it('is the network of an IPv6 visitor, who has every address in it', () => {
    expect(read('2001:db8:1:2:aaaa::1')).toBe('2001:db8:1:2::/64');
    expect(read('2001:0DB8:0001:0002:ffff:0:0:9')).toBe('2001:db8:1:2::/64');
    expect(read('2001:db8::1')).toBe('2001:db8:0:0::/64');
    expect(read('::1')).toBe('0:0:0:0::/64');
  });

  it('is the plain address of an IPv4 visitor in IPv6 writing', () => {
    expect(read('::ffff:203.0.113.7')).toBe('203.0.113.7');
  });
});
