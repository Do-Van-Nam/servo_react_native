import type { Language } from '../types/language';

const group = (n: number, sep: string): string => {
  const digits = Math.abs(Math.round(n)).toString();
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
};

/**
 * Formats a VND amount. Deterministic (no Intl dependency, identical on Hermes/Node):
 * vi → `185.000đ`, en → `185,000 ₫`.
 */
export const formatMoney = (amount: number, lang: Language): string => {
  const sign = amount < 0 ? '-' : '';
  return lang === 'en' ? `${sign}${group(amount, ',')} ₫` : `${sign}${group(amount, '.')}đ`;
};

/** Parses user input like "185.000" / "185,000đ" into an integer amount. */
export const parseMoneyInput = (input: string): number => {
  const digits = input.replace(/\D/g, '');
  return digits ? Number.parseInt(digits, 10) : 0;
};
