// Draws the weekly card on a canvas: one picture that survives being forwarded on Viber.
import { PALETTE as P } from '../core/theme';
import { fmtBs } from '../core/bsdate';
import { fmtNum, type Lang } from '../core/format';
import { outOfRange, readingDay } from '../core/vitals';
import { dayReport, printRows, rangeLabel, slotOfTime, type Week } from '../core/summary';
import { SLOTS, type AppData, type Reading } from '../core/types';
import { cardLayout, CARD_MAX_H, CARD_W, MAX_BP, MAX_LOW, MAX_MISSED, MAX_SUGAR } from '../core/cardlayout';

type T = (k: string, v?: Record<string, string | number>) => string;
const FONT = "'Noto Sans Devanagari', system-ui, sans-serif";

export async function drawCard(data: AppData, w: Week, now: Date, lang: Lang, t: T): Promise<HTMLCanvasElement> {
  try { await document.fonts.load(`700 40px ${FONT}`, 'अ१'); await document.fonts.load(`400 40px ${FONT}`, 'अ१'); } catch { /* system font */ }
  const W = CARD_W, H = CARD_MAX_H;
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

  // Medicines block: one labelled row of dots per time of day that has medicine this week.
  const rows = printRows(data, now, 7);
  const used = SLOTS.filter((s) => rows.some((r) => r.slots[s].due) || data.meds.some((m) => m.active && m.slots.includes(s)));
  const L = cardLayout({ slots: used.length, low: w.low.length, missed: w.missed.length, bp: w.bp.length, sugar: w.sugar.length, anyOff: w.anyOff });
  text(t('printMedsTaken'), 60, 270, 40, P.inkSoft, true);
  text(`${n(w.taken)}/${n(w.due)}`, W - 60, 290, 110, w.due && w.taken === w.due ? P.leaf : P.ink, true, 'right');
  const x0 = 200, colW = (W - 60 - x0) / 7;
  used.forEach((s, j) => text(t('slot_' + s), 60, L.slotRowY(j) + 12, 30, P.inkSoft, true));
  rows.forEach((r, i) => {
    const cx = x0 + colW * i + colW / 2;
    text(fmtBs(r.day, lang).split(' ')[0], cx, L.dotsTop + 50, 34, P.ink, true, 'center');
    used.forEach((s, j) => {
      const { taken, due } = r.slots[s];
      if (!due) return;
      const cy = L.slotRowY(j);
      g.beginPath(); g.arc(cx, cy, 20, 0, Math.PI * 2);
      if (taken === due) { g.fillStyle = P.leaf; g.fill(); return; }
      g.lineWidth = 5; g.strokeStyle = P.maroon; g.stroke();
      if (taken) { g.fillStyle = P.leaf; g.beginPath(); g.arc(cx, cy, 10, 0, Math.PI * 2); g.fill(); }
    });
  });
  text(`● ${t('cardTaken')}   ◉ ${t('cardPartly')}   ○ ${t('shareMissed')}`, 60, L.legendY, 30, P.inkSoft);
  w.low.slice(0, MAX_LOW).forEach((s, i) => {
    text(`⚠ ${s.name} — ${s.days === 0 ? t('stockOutShort') : t('stockDays', { days: n(s.days) })}`, 60, L.lowY[i], 34, P.ink, true);
  });
  w.missed.slice(0, MAX_MISSED).forEach((d, i) => {
    text(`○ ${t('shareMissed')}: ${fmtBs(d.day, lang)} ${t('slot_' + d.slot)} — ${d.med.name}`, 60, L.missedY[i], 32, P.ink);
  });

  // Readings
  const line = (r: Reading, y: number, label: string, value: string) => {
    const off = outOfRange(r, data.targets);
    text(label, 60, y, 36, P.ink);
    text(value + (off ? ' ◆' : ''), W - 60, y, 44, off ? P.maroon : P.ink, true, 'right');
    g.fillStyle = P.line; g.fillRect(60, y + 18, W - 120, 2);
  };
  text(`${t('bp')} (${t('unitMmHg')})`, 60, L.bpHeadY, 40, P.maroon, true);
  if (!w.bp.length) text(t('shareNone'), 60, L.bpHeadY + 62, 34, P.inkSoft);
  w.bp.slice(-MAX_BP).forEach((r, i) => line(r, L.bpY[i], `${fmtBs(readingDay(r), lang)} ${t('slot_' + slotOfTime(r.at))}`, `${n(r.sys)}/${n(r.dia)}` + (r.pulse != null ? ` · ${n(r.pulse)}` : '')));
  text(`${t('sugar')} (${t('unitMgdl')})`, 60, L.sugarHeadY, 40, P.maroon, true);
  if (!w.sugar.length) text(t('shareNone'), 60, L.sugarHeadY + 62, 34, P.inkSoft);
  w.sugar.slice(-MAX_SUGAR).forEach((r, i) => line(r, L.sugarY[i], `${fmtBs(readingDay(r), lang)} ${t('f_' + r.when)}`, n(r.value)));

  // Footer, then crop the unused paper.
  if (L.warnY != null) text(`◆ ${t('outOfRange')} — ${t('showDoctor')}`, W / 2, L.warnY, 30, P.maroon, true, 'center');
  text(t('disclaimer'), W / 2, L.footerY, 30, P.inkSoft, false, 'center');
  const out = document.createElement('canvas');
  out.width = W; out.height = L.height;
  out.getContext('2d')!.drawImage(c, 0, 0);
  return out;
}

export function canvasBlob(c: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((res) => { try { c.toBlob((b) => res(b), 'image/png'); } catch { res(null); } });
}

/** Small daily card: "आज औषधि खाएँ ✓" with each tick time. */
export async function drawDayCard(data: AppData, now: Date, lang: Lang, t: T, dayName: string): Promise<HTMLCanvasElement> {
  try { await document.fonts.load(`700 40px ${FONT}`, 'अ१'); } catch { /* system font */ }
  const r = dayReport(data, now);
  const W = 1080, H = 330 + r.items.length * 76 + 150;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const text = (s: string, x: number, y: number, px: number, color: string, bold = false, align: CanvasTextAlign = 'left') => {
    g.font = `${bold ? 700 : 400} ${px}px ${FONT}`; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y);
  };
  g.fillStyle = P.paper; g.fillRect(0, 0, W, H);
  g.fillStyle = P.leaf; g.fillRect(0, 0, W, 210);
  for (let x = 0, i = 0; x < W; x += 24, i++) { g.fillStyle = [P.marigold, P.maroon, P.paper][i % 3]; g.fillRect(x, 210, 24, 12); }
  text(`✓ ${t('dailyHead')}`, 60, 110, 64, P.onLeaf, true);
  text(dayName, 60, 175, 38, P.onLeaf);
  let y = 310;
  for (const it of r.items) {
    const d = new Date(it.at);
    const clock = fmtNum(d.getHours() % 12 || 12, lang) + ':' + (lang === 'ne' ? fmtNum(d.getMinutes(), 'ne').padStart(2, '०') : String(d.getMinutes()).padStart(2, '0'));
    text(`${t('slot_' + it.slot)} ${clock}`, 60, y, 38, P.inkSoft, true);
    text(it.name, W - 60, y, 42, P.ink, true, 'right');
    g.fillStyle = P.line; g.fillRect(60, y + 22, W - 120, 2);
    y += 76;
  }
  const who = data.settings.elderName.trim();
  if (who) text(`— ${who}`, W - 60, y + 20, 34, P.inkSoft, false, 'right');
  text(t('disclaimer'), W / 2, H - 40, 28, P.inkSoft, false, 'center');
  return c;
}
