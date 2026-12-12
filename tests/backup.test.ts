import { describe, it, expect } from 'vitest';
import { toFile, toCode, parseBackup, keepPhotos, qrAllowed, BackupError } from '../src/core/backup';
import { emptyData, type AppData } from '../src/core/types';

function sample(): AppData {
  const d = emptyData();
  d.meds.push({ id: 'a', name: 'एम्लोडिपिन ५', dose: '१ चक्की', slots: ['morning'], perDose: 1, since: '2026-12-01', active: true, photo: 'data:image/jpeg;base64,' + 'A'.repeat(5000) });
  d.ticks['2026-12-12|a|morning'] = 1765500000000;
  d.readings.push({ id: 'r', at: 1765500000000, kind: 'bp', sys: 130, dia: 85 });
  d.targets = { dia: { max: 80 } };
  d.settings.childName = 'अन्जु';
  return d;
}

describe('backup', () => {
  it('file round-trips everything including photos', () => {
    const d = sample();
    expect(parseBackup(toFile(d))).toEqual(d);
  });
  it('code round-trips everything except photos and is small', () => {
    const d = sample();
    const code = toCode(d);
    expect(code.startsWith('NADI1:')).toBe(true);
    const back = parseBackup(code);
    expect(back.meds[0].photo).toBeUndefined();
    expect(back.readings).toEqual(d.readings);
    expect(back.settings.childName).toBe('अन्जु');
    expect(qrAllowed(code)).toBe(true);
    expect(keepPhotos(back, d).meds[0].photo).toBe(d.meds[0].photo);
  });
  it('a pasted code survives line breaks from chat apps', () => {
    const code = toCode(sample());
    const wrapped = code.slice(0, 20) + '\n' + code.slice(20, 50) + ' ' + code.slice(50);
    expect(parseBackup(wrapped).readings).toHaveLength(1);
  });
  it('rejects junk honestly', () => {
    expect(() => parseBackup('hello')).toThrow(BackupError);
    expect(() => parseBackup('NADI1:zzzz')).toThrow(BackupError);
    expect(() => parseBackup('{"app":"other"}')).toThrow(BackupError);
  });
  it('QR only for small payloads', () => {
    expect(qrAllowed('x'.repeat(2000))).toBe(true);
    expect(qrAllowed('x'.repeat(2001))).toBe(false);
  });
});
