import { useState } from 'preact/hooks';
import { useApp } from './ctx';
import { Sheet } from './Sheet';
import { toDevanagari, parseNum, fmtNum } from '../core/format';
import { outOfRange, plausible, validBp, readingFlags } from '../core/vitals';
import { uid, type Reading, type SugarWhen } from '../core/types';
import type { Key } from '../i18n';

export type Kind = 'bp' | 'sugar' | 'weight';

interface Slot { id: string; label: Key; unit: Key; optional?: boolean; max: number }

const LAYOUT: Record<Kind, Slot[]> = {
  bp: [
    { id: 'sys', label: 'f_sys', unit: 'unitMmHg', max: 3 },
    { id: 'dia', label: 'f_dia', unit: 'unitMmHg', max: 3 },
    { id: 'pulse', label: 'f_pulse', unit: 'unitBpm', optional: true, max: 3 },
  ],
  sugar: [{ id: 'value', label: 'sugar', unit: 'unitMgdl', max: 3 }],
  weight: [{ id: 'kg', label: 'f_weight', unit: 'unitKg', max: 5 }],
};

/** Giant number pad. Values are typed digit by digit, shown in her script. */
export function Keypad({ kind, onClose }: { kind: Kind; onClose: () => void }) {
  const { t, lang, update, data } = useApp();
  const fields = LAYOUT[kind];
  const [vals, setVals] = useState<Record<string, string>>({});
  const [active, setActive] = useState(0);
  const [when, setWhen] = useState<SugarWhen>(new Date().getHours() < 10 ? 'fasting' : 'pp');
  const [bad, setBad] = useState(false);
  const [done, setDone] = useState<Reading | null>(null);

  const cur = fields[active];
  // Her meter shows Western digits (152/96), so typed numbers stay in those digits.
  const latin = (v: number, d = 0) => fmtNum(v, 'en', d);
  const show = (s: string) => (lang === 'ne' ? toDevanagari(s) : s);

  const press = (k: string) => {
    setBad(false);
    setVals((v) => {
      const s = v[cur.id] ?? '';
      if (k === 'back') return { ...v, [cur.id]: s.slice(0, -1) };
      if (k === '.' && (s.includes('.') || !s)) return v;
      if (s.replace('.', '').length >= cur.max) return v;
      return { ...v, [cur.id]: s + k };
    });
  };

  const num = (id: string) => (vals[id] ? parseNum(vals[id]) : null);

  const build = (): Reading | null => {
    const at = Date.now(), id = uid();
    if (kind === 'bp') {
      const sys = num('sys'), dia = num('dia'), pulse = num('pulse') ?? undefined;
      if (sys == null || dia == null || !validBp(sys, dia, pulse)) return null;
      return { id, at, kind: 'bp', sys, dia, ...(pulse != null ? { pulse } : {}) };
    }
    if (kind === 'sugar') {
      const value = num('value');
      if (value == null || !plausible(when, value)) return null;
      return { id, at, kind: 'sugar', value, when };
    }
    const kg = num('kg');
    if (kg == null || !plausible('weight', kg)) return null;
    return { id, at, kind: 'weight', kg };
  };

  const next = () => {
    if (active < fields.length - 1) { setActive(active + 1); return; }
    save();
  };

  const save = () => {
    const r = build();
    if (!r) { setBad(true); return; }
    update((d) => ({ ...d, readings: [...d.readings, r] }));
    setDone(r);
  };

  const title = t(kind === 'bp' ? 'addBp' : kind === 'sugar' ? 'addSugar' : 'addWeight');

  if (done) {
    const off = outOfRange(done, data.targets);
    return (
      <Sheet title={t('saved')} onClose={onClose}>
        <p class="saved-big" role="status">✓ {readingText(done, latin)}</p>
        {off && <OffNote r={done} />}
        <button class="btn primary big block" onClick={onClose}>✓ {t('close')}</button>
      </Sheet>
    );
  }

  const isLast = active === fields.length - 1;
  return (
    <Sheet title={title} onClose={onClose}>
      {kind === 'sugar' && (
        <div class="field">
          <span>{t('sugarWhen')}</span>
          <div class="row">
            {(['fasting', 'pp'] as SugarWhen[]).map((w) => (
              <button type="button" class={'btn' + (when === w ? ' leaf' : '')} aria-pressed={when === w} onClick={() => setWhen(w)}>{t(('f_' + w) as Key)}</button>
            ))}
          </div>
        </div>
      )}
      <div class={'kp-fields n' + fields.length}>
        {fields.map((f, i) => (
          <button type="button" class={'kp-field' + (i === active ? ' on' : '')} aria-pressed={i === active} onClick={() => setActive(i)}>
            <span class="kp-label">{t(f.label)}{f.optional && <small> {t('optional')}</small>}</span>
            <span class="kp-value" aria-live="polite">{vals[f.id] || ' '}</span>
            <span class="kp-unit">{t(f.unit)}</span>
          </button>
        ))}
      </div>
      {bad && <p class="error" role="alert">{t('checkNumber')}</p>}
      <div class="keypad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button type="button" class="key" onClick={() => press(d)}>{d}{lang === 'ne' && <small>{show(d)}</small>}</button>
        ))}
        {kind === 'weight'
          ? <button type="button" class="key" aria-label={t('keyDot')} onClick={() => press('.')}>.</button>
          : <button type="button" class="key" aria-label={t('keyBack')} onClick={() => press('back')}>⌫</button>}
        <button type="button" class="key" onClick={() => press('0')}>0{lang === 'ne' && <small>{show('0')}</small>}</button>
        {kind === 'weight'
          ? <button type="button" class="key" aria-label={t('keyBack')} onClick={() => press('back')}>⌫</button>
          : <button type="button" class={'key go' + (isLast ? ' save' : '')} onClick={next}>{isLast ? '✓' : '→'}<small>{isLast ? t('save') : t('keyNext')}</small></button>}
      </div>
      {kind === 'weight' && <button class="btn primary big block" onClick={save}>✓ {t('save')}</button>}
    </Sheet>
  );
}

export function readingText(r: Reading, n: (v: number, d?: number) => string): string {
  if (r.kind === 'bp') return `${n(r.sys)}/${n(r.dia)}` + (r.pulse != null ? ` · ${n(r.pulse)}` : '');
  if (r.kind === 'sugar') return n(r.value);
  return n(r.kg, r.kg % 1 ? 1 : 0);
}

/** Neutral marker. It says where the number sits against her doctor's range, and nothing else. */
export function OffNote({ r }: { r: Reading }) {
  const { t, data } = useApp();
  const parts = readingFlags(r, data.targets).filter((x) => x.flag === 'above' || x.flag === 'below');
  return (
    <div class="offnote" role="note">
      <p><span class="mark" aria-hidden="true">◆</span> {t('outOfRange')}: {parts.map((p) => `${t(('f_' + p.field) as Key)} ${t(p.flag as Key)}`).join(', ')}</p>
      <p><strong>{t('showDoctor')}</strong></p>
    </div>
  );
}
