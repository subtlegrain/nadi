// Bikram Sambat helpers on top of nepali-date-converter (pinned 3.4.2).
import NepaliDate from 'nepali-date-converter';
import { toDevanagari, type Lang } from './format';

export interface YMD { y: number; m: number; d: number } // m is 1-based

export const BS_MONTHS_NE = ['बैशाख', 'जेठ', 'असार', 'साउन', 'भदौ', 'असोज', 'कात्तिक', 'मंसिर', 'पुस', 'माघ', 'फागुन', 'चैत'];
export const BS_MONTHS_EN = ['Baisakh', 'Jestha', 'Asar', 'Saun', 'Bhadau', 'Asoj', 'Kartik', 'Mangsir', 'Push', 'Magh', 'Falgun', 'Chait'];

/** Local "YYYY-MM-DD" key for a JS date (AD). All storage uses AD keys. */
export function adKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function keyToDate(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12); // noon avoids DST edge cases
}

export function adToBs(ad: YMD): YMD {
  const nd = new NepaliDate(new Date(ad.y, ad.m - 1, ad.d, 12));
  return { y: nd.getYear(), m: nd.getMonth() + 1, d: nd.getDate() };
}

export function bsToAd(bs: YMD): YMD {
  const js = new NepaliDate(bs.y, bs.m - 1, bs.d).toJsDate();
  return { y: js.getFullYear(), m: js.getMonth() + 1, d: js.getDate() };
}

export function bsOfKey(key: string): YMD {
  const [y, m, d] = key.split('-').map(Number);
  return adToBs({ y, m, d });
}

/** "२७ मंसिर" / "27 Mangsir" (with year when asked). */
export function fmtBs(key: string, lang: Lang, withYear = false): string {
  const b = bsOfKey(key);
  const month = (lang === 'ne' ? BS_MONTHS_NE : BS_MONTHS_EN)[b.m - 1];
  const s = `${b.d} ${month}` + (withYear ? ` ${b.y}` : '');
  return lang === 'ne' ? toDevanagari(s) : s;
}

/** "२०८३/०८/२७" style numeric BS date. */
export function fmtBsNumeric(key: string, lang: Lang): string {
  const b = bsOfKey(key);
  const s = `${b.y}/${String(b.m).padStart(2, '0')}/${String(b.d).padStart(2, '0')}`;
  return lang === 'ne' ? toDevanagari(s) : s;
}

export function addDays(key: string, n: number): string {
  const d = keyToDate(key);
  d.setDate(d.getDate() + n);
  return adKey(d);
}

/** Inclusive list of day keys ending at `end`, `count` long, oldest first. */
export function lastDays(end: string, count: number): string[] {
  const out: string[] = [];
  for (let i = count - 1; i >= 0; i--) out.push(addDays(end, -i));
  return out;
}

export function daysBetween(a: string, b: string): number {
  return Math.round((keyToDate(b).getTime() - keyToDate(a).getTime()) / 86400000);
}
