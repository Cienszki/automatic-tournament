import { describe, expect, it } from 'vitest';
import { formatMoney } from './money';

const plain = (text: string) => text.replace(/\s/g, ' ');

describe('formatMoney', () => {
  it('writes a whole amount the way the language does', () => {
    expect(plain(formatMoney(5000, 'PLN', 'pl'))).toBe('5000 zł');
    expect(plain(formatMoney(12500, 'PLN', 'pl'))).toBe('12 500 zł');
    expect(plain(formatMoney(2500, 'EUR', 'en'))).toBe('€2,500');
  });
});
