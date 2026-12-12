import { ne, type Key } from './ne';
import { en } from './en';
import type { Lang } from '../core/format';

export type { Key };
export const STRINGS: Record<Lang, Record<Key, string>> = { ne, en };

export function translate(lang: Lang, key: Key, vars?: Record<string, string | number>): string {
  let s = STRINGS[lang][key] ?? STRINGS.ne[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}
