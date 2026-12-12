// Vertical layout of the weekly card, kept pure so a test can prove the footer
// (marker note + disclaimer) always lands on the canvas.
export const CARD_W = 1080;
export const CARD_MAX_H = 1900;
export const MAX_LOW = 3, MAX_MISSED = 3, MAX_BP = 5, MAX_SUGAR = 3;

export interface CardCounts { slots: number; low: number; missed: number; bp: number; sugar: number; anyOff: boolean }

export interface CardLayout {
  dotsTop: number;
  slotRowY: (j: number) => number;
  legendY: number;
  lowY: number[];
  missedY: number[];
  bpHeadY: number;
  bpY: number[];
  sugarHeadY: number;
  sugarY: number[];
  warnY: number | null;
  footerY: number;
  height: number;
}

export function cardLayout(c: CardCounts): CardLayout {
  const slots = Math.max(1, c.slots);
  const dotsTop = 340;
  const slotRowY = (j: number) => dotsTop + 95 + j * 52;
  const legendY = slotRowY(slots - 1) + 80;
  let y = legendY + 60;
  const lowY: number[] = [];
  for (let i = 0; i < Math.min(c.low, MAX_LOW); i++) { lowY.push(y); y += 50; }
  const missedY: number[] = [];
  for (let i = 0; i < Math.min(c.missed, MAX_MISSED); i++) { missedY.push(y); y += 50; }
  y += 40;
  const bpHeadY = y; y += 62;
  const bpY: number[] = [];
  const nb = Math.min(c.bp, MAX_BP);
  if (!nb) y += 60;
  for (let i = 0; i < nb; i++) { bpY.push(y); y += 66; }
  y += 14;
  const sugarHeadY = y; y += 62;
  const sugarY: number[] = [];
  const ns = Math.min(c.sugar, MAX_SUGAR);
  if (!ns) y += 60;
  for (let i = 0; i < ns; i++) { sugarY.push(y); y += 66; }
  const warnY = c.anyOff ? y + 40 : null;
  const footerY = Math.max(warnY != null ? warnY + 50 : y + 50, 1020);
  return { dotsTop, slotRowY, legendY, lowY, missedY, bpHeadY, bpY, sugarHeadY, sugarY, warnY, footerY, height: Math.min(CARD_MAX_H, footerY + 50) };
}
