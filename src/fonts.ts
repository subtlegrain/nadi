// Only the Devanagari subset of Noto Sans Devanagari (400 + 700); Latin falls back to system sans.
import w400 from '@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-400-normal.woff2?url';
import w700 from '@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-700-normal.woff2?url';

const RANGE = 'U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+25CC,U+A830-A839,U+A8E0-A8FF';

export function installFonts(): void {
  const css = [400, 700].map((w) => `@font-face{font-family:'Noto Sans Devanagari';font-style:normal;font-display:swap;font-weight:${w};src:url(${w === 400 ? w400 : w700}) format('woff2');unicode-range:${RANGE};}`).join('');
  const el = document.createElement('style');
  el.textContent = css;
  document.head.appendChild(el);
}
