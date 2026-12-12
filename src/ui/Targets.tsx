import { useState } from 'preact/hooks';
import { useApp } from './ctx';
import { parseNum } from '../core/format';
import { validRange, type Field } from '../core/vitals';
import type { Range, Targets as T } from '../core/types';
import type { Key } from '../i18n';

const ROWS: [Field, Key][] = [
  ['sys', 'unitMmHg'], ['dia', 'unitMmHg'], ['pulse', 'unitBpm'], ['fasting', 'unitMgdl'], ['pp', 'unitMgdl'], ['weight', 'unitKg'],
];

export function Targets() {
  const { data, t, n, update } = useApp();
  const init = () => Object.fromEntries(ROWS.map(([f]) => [f, {
    min: data.targets[f]?.min != null ? n(data.targets[f]!.min!) : '',
    max: data.targets[f]?.max != null ? n(data.targets[f]!.max!) : '',
  }])) as Record<Field, { min: string; max: string }>;
  const [v, setV] = useState(init);
  const [msg, setMsg] = useState<'ok' | 'bad' | null>(null);

  const set = (f: Field, end: 'min' | 'max', s: string) => { setMsg(null); setV((x) => ({ ...x, [f]: { ...x[f], [end]: s } })); };

  const save = (e: Event) => {
    e.preventDefault();
    const out: T = {};
    for (const [f] of ROWS) {
      const r: Range = {};
      const lo = parseNum(v[f].min), hi = parseNum(v[f].max);
      if (lo != null) r.min = lo;
      if (hi != null) r.max = hi;
      if (!validRange(r)) { setMsg('bad'); return; }
      if (r.min != null || r.max != null) out[f] = r;
    }
    update((d) => ({ ...d, targets: out }));
    setMsg('ok');
  };

  return (
    <form class="panel" onSubmit={save}>
      <h2>{t('targetsTitle')}</h2>
      <p class="soft">{t('targetsHelp')}</p>
      <div class="targets">
        <span /><span class="th">{t('targetMin')}</span><span class="th">{t('targetMax')}</span>
        {ROWS.map(([f, unit]) => (
          <>
            <span class="tl" id={'tl-' + f}>{t(('f_' + f) as Key)} <small>{t(unit)}</small></span>
            <input inputMode="decimal" aria-label={`${t(('f_' + f) as Key)} ${t('targetMin')}`} value={v[f].min} onInput={(e) => set(f, 'min', e.currentTarget.value)} />
            <input inputMode="decimal" aria-label={`${t(('f_' + f) as Key)} ${t('targetMax')}`} value={v[f].max} onInput={(e) => set(f, 'max', e.currentTarget.value)} />
          </>
        ))}
      </div>
      {msg === 'bad' && <p class="error" role="alert">{t('targetBad')}</p>}
      {msg === 'ok' && <p class="all-done" role="status">✓ {t('targetsSaved')}</p>}
      <button class="btn primary block" type="submit">✓ {t('save')}</button>
    </form>
  );
}
