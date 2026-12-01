import { describe, expect, it } from 'vitest';
import { openGraphLocale } from './locale';

describe('openGraphLocale', () => {
  it('gives each launch language its Open Graph form', () => {
    expect(['pl', 'en', 'ru', 'uk', 'es', 'zh'].map(openGraphLocale)).toEqual(['pl_PL', 'en_US', 'ru_RU', 'uk_UA', 'es_ES', 'zh_CN']);
  });

  it('reads a region tag and leaves an unknown language as it is', () => {
    expect(openGraphLocale('zh-Hans')).toBe('zh_CN');
    expect(openGraphLocale('de')).toBe('de');
  });
});
