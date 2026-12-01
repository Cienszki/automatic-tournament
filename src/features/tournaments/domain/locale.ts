// A tournament's language in the forms other systems want. Pure.

/** Open Graph's `og:locale` is language_TERRITORY; the territory is the language's main one. */
const OPEN_GRAPH: Record<string, string> = {
  pl: 'pl_PL', en: 'en_US', ru: 'ru_RU', uk: 'uk_UA', es: 'es_ES', zh: 'zh_CN',
};

export function openGraphLocale(locale: string): string {
  const lang = locale.trim().toLowerCase().split(/[-_]/)[0];
  return OPEN_GRAPH[lang] ?? lang;
}
