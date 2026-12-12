import { describe, it, expect } from 'vitest';
import { ne } from '../src/i18n/ne';
import { en } from '../src/i18n/en';
import { translate } from '../src/i18n';

describe('i18n', () => {
  it('every key exists, non-empty, in both languages', () => {
    const a = Object.keys(ne).sort(), b = Object.keys(en).sort();
    expect(b).toEqual(a);
    for (const k of a) {
      expect((ne as Record<string, string>)[k].trim(), `ne.${k}`).not.toBe('');
      expect((en as Record<string, string>)[k].trim(), `en.${k}`).not.toBe('');
    }
  });
  it('placeholders match between languages', () => {
    const ph = (s: string) => (s.match(/\{\w+\}/g) || []).sort().join();
    for (const k of Object.keys(ne) as (keyof typeof ne)[]) expect(ph(en[k]), k).toBe(ph(ne[k]));
  });
  it('fills variables', () => {
    expect(translate('en', 'appName')).toBe('Nadi');
  });
});
