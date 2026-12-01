// The language of a request for next-intl's server functions. It comes from the page, never from a
// cookie or a header, so that pages stay static: a tournament's layout and pages call
// `setRequestLocale(tournament.locale)` (ADR-08), and everything else gets the platform's default.
import { getRequestConfig } from 'next-intl/server';
import { defaultLocale, locales, type Locale } from './config';

const isLocale = (value: string | undefined): value is Locale => !!value && (locales as readonly string[]).includes(value);

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale: Locale = isLocale(requested) ? requested : defaultLocale;
  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
