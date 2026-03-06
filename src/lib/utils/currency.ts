/**
 * Format an integer amount (in minor currency units, e.g. cents) as a
 * locale-aware currency string.
 *
 * @param cents  The amount in the currency's smallest unit (e.g. 1050 = $10.50)
 * @param currency  ISO 4217 currency code (e.g. "USD", "EUR", "GBP")
 * @param locale  BCP 47 locale string, defaults to the browser/OS locale
 */
export function formatCurrency(
  cents: number,
  currency: string,
  locale?: string
): string {
  const amount = cents / 100;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Convert a decimal dollar amount to integer cents (rounds half-up).
 */
export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

/**
 * Convert integer cents to a decimal number (for form inputs).
 */
export function fromCents(cents: number): number {
  return cents / 100;
}

export const SUPPORTED_CURRENCIES = [
  { code: "USD", label: "US Dollar" },
  { code: "EUR", label: "Euro" },
  { code: "GBP", label: "British Pound" },
  { code: "CAD", label: "Canadian Dollar" },
  { code: "AUD", label: "Australian Dollar" },
  { code: "JPY", label: "Japanese Yen" },
  { code: "CHF", label: "Swiss Franc" },
  { code: "MXN", label: "Mexican Peso" },
  { code: "BRL", label: "Brazilian Real" },
  { code: "INR", label: "Indian Rupee" },
] as const;

export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number]["code"];
