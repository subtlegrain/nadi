// Palette lives in code so contrast can be tested. Warm paper, dark ink,
// sindoor-maroon for action, a deep leaf green for "taken".
export const PALETTE = {
  paper: '#FBF6EC',
  card: '#FFFFFF',
  ink: '#1E1611',
  inkSoft: '#43352B',
  maroon: '#7A1F1F',
  onMaroon: '#FFFFFF',
  leaf: '#1D5A37',
  onLeaf: '#FFFFFF',
  marigold: '#E8A33D',
  line: '#D9CBB4',
  /** Warm brown for control edges (non-text, needs 3:1). */
  edge: '#8A6A4A',
  focus: '#0B4F8A',
} as const;

function lin(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function luminance(hex: string): number {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** Pairs used for main text. Each must reach 7:1 (WCAG AAA). */
export const TEXT_PAIRS: [keyof typeof PALETTE, keyof typeof PALETTE][] = [
  ['ink', 'paper'], ['ink', 'card'], ['inkSoft', 'paper'], ['inkSoft', 'card'],
  ['onMaroon', 'maroon'], ['onLeaf', 'leaf'], ['paper', 'ink'], ['maroon', 'paper'], ['maroon', 'card'],
];

/** Control boundaries must stay visible (WCAG 1.4.11, 3:1). */
export const EDGE_PAIRS: [keyof typeof PALETTE, keyof typeof PALETTE][] = [['edge', 'paper'], ['edge', 'card'], ['maroon', 'card']];

export function cssVars(): string {
  return Object.entries(PALETTE).map(([k, v]) => `--${k}:${v};`).join('');
}
