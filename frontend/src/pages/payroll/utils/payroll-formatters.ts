/**
 * Payroll Formatters
 * Preserves raw string precision and strictly differentiates null from "0.00".
 */

/**
 * Formats a string amount into VND currency format (e.g. "2700000.00" -> "2.700.000 ₫")
 * Strict distinction:
 * - null or undefined => "—" (meaning unconfigured / not set)
 * - "0.00" or "0" => "0 ₫" (meaning configured as zero)
 */
export function formatVnd(rawAmount?: string | number | null): string {
  if (rawAmount === null || rawAmount === undefined) {
    return '—';
  }

  const str = String(rawAmount).trim();
  if (!str) return '—';

  try {
    const isNegative = str.startsWith('-');
    const cleanStr = isNegative ? str.slice(1) : str;
    const parts = cleanStr.split('.');
    const integerPart = parts[0] || '0';
    const decimalPart = parts[1];

    const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

    let result = formattedInteger;
    // If there are non-zero decimal cents, show them with a comma
    if (decimalPart && decimalPart !== '00' && decimalPart !== '0') {
      const trimmedDecimals = decimalPart.replace(/0+$/, '');
      if (trimmedDecimals.length > 0) {
        result += `,${trimmedDecimals}`;
      }
    }

    return `${isNegative ? '-' : ''}${result} ₫`;
  } catch {
    return `${str} ₫`;
  }
}

/**
 * Formats shift counts (e.g. "18.0" -> "18 ca", "18.5" -> "18.5 ca")
 */
export function formatShifts(rawShifts?: string | number | null): string {
  if (rawShifts === null || rawShifts === undefined) {
    return '—';
  }

  const str = String(rawShifts).trim();
  if (!str) return '0 ca';

  try {
    const num = Number(str);
    if (isNaN(num)) return `${str} ca`;
    if (Number.isInteger(num)) {
      return `${num} ca`;
    }
    return `${num} ca`;
  } catch {
    return `${str} ca`;
  }
}

/**
 * Formats date string "YYYY-MM-DD" to "DD/MM/YYYY"
 */
export function formatDateVi(dateStr?: string | null): string {
  if (!dateStr) return '';
  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateStr;
  } catch {
    return dateStr || '';
  }
}
