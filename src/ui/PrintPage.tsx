import { useApp } from './ctx';
import { fmtBsNumeric } from '../core/bsdate';
import { pillDay } from '../core/meds';
import { adherence } from '../core/meds';
import { printRows } from '../core/summary';
import { lastDays } from '../core/bsdate';
import { SLOTS, type Range } from '../core/types';
import type { Field } from '../core/vitals';
import type { Key } from '../i18n';

/** A4 page for the doctor: 30 days, BS dates, ticks per time of day, every reading. */
export function PrintPage() {
  const { data, t, n, lang, now } = useApp();
  const rows = printRows(data, now, 30, { t: (k) => t(k as Key), trim: true });
  const days = rows.length ? rows.map((r) => r.day) : lastDays(pillDay(now), 1);
  const last = days[days.length - 1];
  const a = adherence(data.meds, data.ticks, days, now);
  const who = data.settings.elderName.trim();
  const cell = (taken: number, due: number) => (!due ? '–' : taken === due ? '✓' : taken === 0 ? '✗' : `${n(taken)}/${n(due)}`);
  const rng = (r?: Range) => (r ? `${r.min != null ? n(r.min) : '…'}–${r.max != null ? n(r.max) : '…'}` : '');
  const ranges = (['sys', 'dia', 'pulse', 'fasting', 'pp', 'weight'] as Field[]).filter((f) => data.targets[f]);
  return (
    <article class="print-area" lang={lang}>
      <header class="pa-head">
        <h1>{who ? t('printHead', { name: who }) : t('printTitle')}</h1>
        <p>{fmtBsNumeric(days[0], lang)} – {fmtBsNumeric(last, lang)} ({days[0]} – {last})</p>
        <p><strong>{t('printTotal', { days: n(days.length), taken: n(a.taken), due: n(a.due) })}</strong></p>
      </header>
      <div class="pa-meta">
        <div>
          <h2>{t('printMedList')}</h2>
          <ul>{data.meds.filter((m) => m.active).map((m) => <li>{m.name}{m.dose ? ` — ${m.dose}` : ''} ({m.slots.map((s) => t(('slot_' + s) as Key)).join(', ')})</li>)}</ul>
        </div>
        <div>
          <h2>{t('printRanges')}</h2>
          {ranges.length === 0 ? <p>{t('printNoRanges')}</p> : <ul>{ranges.map((f) => <li>{t(('f_' + f) as Key)}: {rng(data.targets[f])}</li>)}</ul>}
        </div>
      </div>
      <table class="pa-table">
        <thead>
          <tr>
            <th rowSpan={2}>{t('printDate')}</th>
            <th colSpan={3}>{t('printMedsTaken')}</th>
            <th rowSpan={2}>{t('printBp')} ({t('unitMmHg')})</th>
            <th rowSpan={2}>{t('f_pulse')}</th>
            <th colSpan={2}>{t('sugar')} ({t('unitMgdl')})</th>
            <th rowSpan={2}>{t('printWeight')}</th>
          </tr>
          <tr>
            {SLOTS.map((s) => <th>{t(('slot_' + s) as Key)}</th>)}
            <th>{t('f_fasting')}</th><th>{t('f_pp')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr class={r.off ? 'off' : ''}>
              <td>{fmtBsNumeric(r.day, lang)}</td>
              {SLOTS.map((s) => <td class="c">{cell(r.slots[s].taken, r.slots[s].due)}</td>)}
              <td>{r.bp.join(', ')}</td>
              <td>{r.pulse.join(', ')}</td>
              <td>{r.fasting.join(', ')}</td>
              <td>{r.pp.join(', ')}</td>
              <td>{r.weight.join(', ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <footer class="pa-foot">
        <p>{t('printLegend')}</p>
        <p><strong>{t('disclaimer')}</strong> · {t('printMade')}</p>
      </footer>
    </article>
  );
}
