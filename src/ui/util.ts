import { toDevanagari, type Lang } from '../core/format';
import { fmtBs } from '../core/bsdate';
import type { Key } from '../i18n';

export function clock(ms: number, lang: Lang): string {
  const d = new Date(ms);
  const h = d.getHours() % 12 || 12;
  const s = `${h}:${String(d.getMinutes()).padStart(2, '0')}`;
  return lang === 'ne' ? toDevanagari(s) : s;
}

/** "शनिबार, २७ मंसिर" */
export function dayLabel(key: string, lang: Lang, t: (k: Key) => string, withYear = false): string {
  const [y, m, d] = key.split('-').map(Number);
  const wd = new Date(y, m - 1, d, 12).getDay();
  return `${t(('wd' + wd) as Key)}, ${fmtBs(key, lang, withYear)}`;
}

/** Shrink a camera photo to a small JPEG data URL so the diary stays light. */
export function shrinkPhoto(file: File, max = 360): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
    img.src = url;
  });
}
