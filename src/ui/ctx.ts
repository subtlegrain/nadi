import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import type { AppData } from '../core/types';
import type { Key } from '../i18n';
import type { Lang } from '../core/format';

export type Tab = 'today' | 'vitals' | 'send' | 'family';

export interface Ctx {
  data: AppData;
  update: (fn: (d: AppData) => AppData) => void;
  t: (k: Key, vars?: Record<string, string | number>) => string;
  lang: Lang;
  /** Number formatted for the current language. */
  n: (v: number, decimals?: number) => string;
  go: (tab: Tab) => void;
  now: Date;
}

export const AppCtx = createContext<Ctx>(null as unknown as Ctx);
export const useApp = () => useContext(AppCtx);
