// Draws the weekly card on a canvas: one picture that survives being forwarded on Viber.
import { PALETTE as P } from '../core/theme';
import { fmtBs } from '../core/bsdate';
import { fmtNum, type Lang } from '../core/format';
import { outOfRange, readingDay } from '../core/vitals';
import { printRows, rangeLabel, slotOfTime, type Week } from '../core/summary';
import { SLOTS, type AppData, type Reading } from '../core/types';

type T = (k: string, v?: Record<string, string | number>) => string;
const FONT = "'Noto Sans Devanagari', system-ui, sans-serif";

export async function drawCard(data: AppData, w: Week, now: Date, lang: Lang, t: T): Promise<HTMLCanvasElement> {
  try { await document.fonts.load(`700 40px ${FONT}`, 'अ१'); await document.fonts.load(`400 40px ${FONT}`, 'अ१'); } catch { /* system font */ }
  const W = 1080, H = 1350;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const n = (v: number, d = 0) => fmtNum(v, lang, d);
  const font = (px: number, bold = false) => { g.font = `${bold ? 700 : 400} ${px}px ${FONT}`; };
  const text = (s: string, x: number, y: number, px: number, color: string = P.ink, bold = false, align: CanvasTextAlign = 'left') => {
    font(px, bold); g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y);
  };

  g.fillStyle = P.paper; g.fillRect(0, 0, W, H);
  // Header band + dhaka strip
  g.fillStyle = P.maroon; g.fillRect(0, 0, W, 190);
  for (let x = 0, i = 0; x < W; x += 24, i++) { g.fillStyle = [P.marigold, P.maroon, P.paper][i % 3]; g.fillRect(x, 190, 24, 12); }
  const who = data.settings.elderName.trim();
  text(who ? t('shareHeadNamed', { name: who }) : t('shareHead'), 60, 95, 52, P.onMaroon, true);
  text(rangeLabel(w.days, lang), 60, 160, 38, P.onMaroon);

  // Medicines block
  let y = 270;
  text(t('printMedsTaken'), 60, y, 40, P.inkSoft, true);
  text(`${n(w.taken)}/${n(w.due)}`, W - 60, y + 20, 110, w.due && w.taken === w.due ? P.leaf : P.ink, true, 'right');
  y += 70;
  const rows = printRows(data, now, 7, lang);
  const colW = (W - 120) / 7;
  rows.forEach((r, i) => {
    const cx = 60 + colW * i + colW / 2;
    text(fmtBs(r.day, lang).split(' ')[0], cx, y + 50, 34, P.ink, true, 'center');
    SLOTS.forEach((s, j) => {
      const { taken, due } = r.slots[s];
      if (!due) return;
      const cy = y + 95 + j * 52;
      g.beginPath(); g.arc(cx, cy, 20, 0, Math.PI * 2);
      if (taken === due) { g.fillStyle = P.leaf; g.fill(); }
      else { g.lineWidth = 5; g.strokeStyle = P.ink; g.stroke(); if (taken) { g.fillStyle = P.leaf; g.beginPath(); g.arc(cx, cy, 10, 0, Math.PI * 2); g.fill(); } }
    });
  });
  y += 95 + 3 * 52 + 10;
  text(`● ${t('taken')}   ○ ${t('shareMissed')}`, 60, y, 30, P.inkSoft);

  // Readings
  const line = (r: Reading, label: string, value: string) => {
    const off = outOfRange(r, data.targets);
    text(label, 60, y, 36, P.ink);
    text(value + (off ? ' ◆' : ''), W - 60, y, 44, P.ink, true, 'right');
    g.fillStyle = P.line; g.fillRect(60, y + 18, W - 120, 2);
    y += 66;
  };
  y += 90;
  text(`${t('bp')} (${t('unitMmHg')})`, 60, y, 40, P.maroon, true); y += 62;
  if (!w.bp.length) { text(t('shareNone'), 60, y, 34, P.inkSoft); y += 60; }
  for (const r of w.bp.slice(-5)) {
    line(r, `${fmtBs(readingDay(r), lang)} ${t('slot_' + slotOfTime(r.at))}`, `${n(r.sys)}/${n(r.dia)}` + (r.pulse != null ? ` · ${n(r.pulse)}` : ''));
  }
  y += 14;
  text(`${t('sugar')} (${t('unitMgdl')})`, 60, y, 40, P.maroon, true); y += 62;
  if (!w.sugar.length) { text(t('shareNone'), 60, y, 34, P.inkSoft); y += 60; }
  for (const r of w.sugar.slice(-3)) line(r, `${fmtBs(readingDay(r), lang)} ${t('f_' + r.when)}`, n(r.value));

  // Footer, then crop the unused paper so the card is no taller than it needs to be.
  let fy = Math.max(y + (w.anyOff ? 110 : 50), 1020);
  if (w.anyOff) { text(`◆ ${t('outOfRange')} — ${t('showDoctor')}`, W / 2, fy - 50, 32, P.ink, true, 'center'); }
  text(t('disclaimer'), W / 2, fy, 30, P.inkSoft, false, 'center');
  const h = Math.min(H, fy + 60);
  const out = document.createElement('canvas');
  out.width = W; out.height = h;
  out.getContext('2d')!.drawImage(c, 0, 0);
  return out;
}

export function canvasBlob(c: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((res) => { try { c.toBlob((b) => res(b), 'image/png'); } catch { res(null); } });
}
