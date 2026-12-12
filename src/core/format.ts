// Shared number formatting: Devanagari digits and Nepali lakh/crore grouping.
// Money is always integer paisa.

const DEV = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

export type Lang = 'ne' | 'en';

export function toDevanagari(s: string | number): string {
  return String(s).replace(/[0-9]/g, (d) => DEV[Number(d)]);
}

export function fromDevanagari(s: string): string {
  return s.replace(/[०-९]/g, (d) => String(DEV.indexOf(d)));
}

/** Group an integer string the Nepali way: last 3, then pairs. 123456 -> 1,23,456 */
export function groupNepali(intDigits: string): string {
  const neg = intDigits.startsWith('-');
  const d = neg ? intDigits.slice(1) : intDigits;
  if (d.length <= 3) return (neg ? '-' : '') + d;
  const last3 = d.slice(-3);
  let rest = d.slice(0, -3);
  const parts: string[] = [];
  while (rest.length > 2) {
    parts.unshift(rest.slice(-2));
    rest = rest.slice(0, -2);
  }
  if (rest) parts.unshift(rest);
  return (neg ? '-' : '') + parts.join(',') + ',' + last3;
}

/** Format a number for display. Integers are grouped; `decimals` fixes fraction digits. */
export function fmtNum(n: number, lang: Lang = 'ne', decimals = 0): string {
  if (!Number.isFinite(n)) return '';
  const fixed = Math.abs(n).toFixed(decimals);
  const [i, f] = fixed.split('.');
  let out = (n < 0 ? '-' : '') + groupNepali(i) + (f ? '.' + f : '');
  return lang === 'ne' ? toDevanagari(out) : out;
}

/** Integer paisa -> "रु. १,२३,४५६.७८" (paise shown only when non-zero). */
export function fmtMoney(paisa: number, lang: Lang = 'ne'): string {
  if (!Number.isInteger(paisa)) throw new Error('money must be integer paisa');
  const rupees = Math.trunc(Math.abs(paisa) / 100);
  const p = Math.abs(paisa) % 100;
  let s = groupNepali(String(rupees)) + (p ? '.' + String(p).padStart(2, '0') : '');
  if (paisa < 0) s = '-' + s;
  return lang === 'ne' ? 'रु. ' + toDevanagari(s) : 'Rs. ' + s;
}

/** Parse a user-typed number that may contain Devanagari digits. */
export function parseNum(s: string): number | null {
  const t = fromDevanagari(s.trim()).replace(/,/g, '');
  if (!/^-?\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
}
