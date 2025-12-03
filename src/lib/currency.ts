/**
 * Currency utility functions for Indian Rupee (₹)
 */

export const CURRENCY_SYMBOL = '₹';
export const CURRENCY_CODE = 'INR';

/**
 * Format amount as Indian Rupee
 * @param amount - The amount to format
 * @param options - Formatting options
 * @returns Formatted currency string
 */
export function formatCurrency(
  amount: number | string,
  options: {
    showSymbol?: boolean;
    decimals?: number;
    locale?: string;
  } = {}
): string {
  const {
    showSymbol = true,
    decimals = 2,
    locale = 'en-IN'
  } = options;

  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  
  if (isNaN(numAmount)) {
    return showSymbol ? `${CURRENCY_SYMBOL}0.00` : '0.00';
  }

  // Use Indian locale for proper number formatting
  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(numAmount);

  return showSymbol ? `${CURRENCY_SYMBOL}${formatted}` : formatted;
}

/**
 * Parse currency string to number
 * @param currencyString - The currency string to parse
 * @returns The parsed number
 */
export function parseCurrency(currencyString: string): number {
  // Remove currency symbol and commas, then parse
  const cleaned = currencyString
    .replace(/[₹$]/g, '')
    .replace(/,/g, '');
  
  return parseFloat(cleaned) || 0;
}

/**
 * Convert from USD to INR (approximate rate)
 * @param usdAmount - Amount in USD
 * @param rate - Conversion rate (default: 83)
 * @returns Amount in INR
 */
export function usdToInr(usdAmount: number, rate: number = 83): number {
  return usdAmount * rate;
}

/**
 * Get currency configuration
 */
export function getCurrencyConfig() {
  return {
    symbol: CURRENCY_SYMBOL,
    code: CURRENCY_CODE,
    locale: 'en-IN'
  };
}