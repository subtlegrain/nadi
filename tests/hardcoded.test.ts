import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Every word the user sees must come from src/i18n. Comments are stripped first.
const dir = join(__dirname, '../src/ui');
const files = readdirSync(dir).filter((f) => f.endsWith('.tsx'));
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('no hardcoded UI strings', () => {
  for (const f of files) {
    it(f, () => {
      const src = strip(readFileSync(join(dir, f), 'utf8'));
      const textNodes = [...src.matchAll(/(?<![=])>\s*([A-Za-zऀ-ॿ][^<>{}]*)</g)].map((m) => m[1].trim());
      const attrs = [...src.matchAll(/\b(aria-label|placeholder|alt|title)="([^"]*)"/g)].map((m) => m[2]).filter((v) => /[A-Za-zऀ-ॿ]/.test(v));
      const deva = [...src.matchAll(/'[^'\n]*[ऀ-ॿ][^'\n]*'/g)].map((m) => m[0]);
      expect([...textNodes, ...attrs, ...deva]).toEqual([]);
    });
  }
});
