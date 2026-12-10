// The prototype's Polish text. `t` works in pure code and in components alike; designs may also use
// `useTranslations('<their namespace>')`, since the same messages are in the provider.

import { createTranslator } from 'next-intl';
import { pl } from './messages/pl';

export const messages = { nav: pl };
export const LOCALE = 'pl';

type Values = Record<string, string | number | Date>;
const translate = createTranslator({ locale: LOCALE, messages, namespace: 'nav', timeZone: 'Europe/Warsaw' }) as unknown as (key: string, values?: Values) => string;
export const t = (key: string, values?: Values): string => translate(key, values);
