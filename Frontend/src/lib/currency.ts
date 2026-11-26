/**
 * Global Currency Formatting & Helper Utilities
 */

export const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  INR: '₹',
  EUR: '€',
  GBP: '£',
  AED: 'د.إ',
  CAD: 'C$',
  AUD: 'A$',
  SGD: 'S$',
  JPY: '¥',
  CHF: 'CHF',
  CNY: '¥',
  NZD: 'NZ$',
  BRL: 'R$',
  ZAR: 'R',
  HKD: 'HK$',
  SEK: 'kr',
  NOK: 'kr',
  DKK: 'kr',
  MXN: 'Mex$',
  SAR: '﷼',
  QAR: 'QR',
  KWD: 'KD',
};

export const POPULAR_CURRENCIES = [
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'AED', name: 'UAE Dirham', symbol: 'د.إ' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF' },
];

/**
 * Returns the recognized symbol for a 3-letter currency code, defaulting to '$' or the code itself
 */
export function getCurrencySymbol(currency?: string): string {
  if (!currency) return '$';
  return CURRENCY_SYMBOLS[currency.toUpperCase()] || currency;
}

/**
 * Formats a monetary amount with the appropriate currency symbol and locale numbering
 */
export function formatMoney(
  amount: number | null | undefined,
  currency: string = 'USD',
  options: { decimals?: number; showCode?: boolean } = {}
): string {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return '—';
  }
  const { decimals = 2, showCode = false } = options;
  const sym = getCurrencySymbol(currency);
  const formattedNumber = Number(amount).toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  if (showCode) {
    return `${sym}${formattedNumber} ${currency.toUpperCase()}`;
  }
  return `${sym}${formattedNumber}`;
}
