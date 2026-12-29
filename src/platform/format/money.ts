// Money as words, through Intl, in a tournament's language: "5000 zł", "€2,500". Whole amounts only:
// a prize or an entry fee has no cents.

export function formatMoney(amount: number, currency: string, locale: string): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
}
