import { useState } from 'preact/hooks';
import { useApp } from './ctx';
import { Keypad, OffNote, readingText, type Kind } from './Keypad';
import { clock, dayLabel } from './util';
import { lastDays } from '../core/bsdate';
import { pillDay } from '../core/meds';
import { outOfRange, readingsOn } from '../core/vitals';
import type { Reading } from '../core/types';
import type { Key } from '../i18n';

export function VitalButtons({ onPick }: { onPick: (k: Kind) => void }) {
  const { t } = useApp();
  return (
    <div class="vital-btns">
      <button class="btn big" onClick={() => onPick('bp')}><span aria-hidden="true">♥</span>{t('addBp')}</button>
      <button class="btn big" onClick={() => onPick('sugar')}><span aria-hidden="true">🩸</span>{t('addSugar')}</button>
    </div>
  );
}

export function ReadingRow({ r, deletable }: { r: Reading; deletable?: boolean }) {
  const { t, n, lang, data, update } = useApp();
  const [open, setOpen] = useState(false);
  const [sure, setSure] = useState(false);
  const off = outOfRange(r, data.targets);
  const what = r.kind === 'bp' ? t('bp') : r.kind === 'sugar' ? `${t('sugar')} · ${t(('f_' + r.when) as Key)}` : t('weight');
  const unit = r.kind === 'bp' ? t('unitMmHg') : r.kind === 'sugar' ? t('unitMgdl') : t('unitKg');
  return (
    <li class={'reading' + (off ? ' off' : '')}>
      <button class="reading-main" aria-expanded={deletable ? open : undefined} onClick={() => deletable && setOpen(!open)}>
        <span class="r-time">{clock(r.at, lang)}</span>
        <span class="r-what">{what}</span>
        <span class="r-val">{off && <span class="mark" aria-label={t('outOfRange')}>◆ </span>}{readingText(r, n)} <small>{unit}</small></span>
      </button>
      {open && off && <OffNote r={r} />}
      {open && !sure && <button class="btn block" onClick={() => setSure(true)}>✕ {t('deleteReading')}</button>}
      {open && sure && (
        <div class="row confirm">
          <span>{t('confirmDelete')}</span>
          <button class="btn" onClick={() => update((d) => ({ ...d, readings: d.readings.filter((x) => x.id !== r.id) }))}>{t('yesDelete')}</button>
          <button class="btn quiet" onClick={() => { setSure(false); setOpen(false); }}>{t('cancel')}</button>
        </div>
      )}
    </li>
  );
}

export function Vitals() {
  const { data, t, now, lang } = useApp();
  const [kind, setKind] = useState<Kind | null>(null);
  const days = lastDays(pillDay(now), 30).reverse();
  const withData = days.filter((d) => readingsOn(data.readings, [d]).length);
  return (
    <>
      <div class="vital-btns three">
        <button class="btn big" onClick={() => setKind('bp')}><span aria-hidden="true">♥</span>{t('bp')}</button>
        <button class="btn big" onClick={() => setKind('sugar')}><span aria-hidden="true">🩸</span>{t('sugar')}</button>
        <button class="btn big" onClick={() => setKind('weight')}><span aria-hidden="true">⚖</span>{t('weight')}</button>
      </div>
      <section class="panel">
        <h2>{t('readingsTitle')}</h2>
        {withData.length === 0 && <p class="soft">{t('readingsEmpty')}</p>}
        {withData.map((d) => (
          <div class="r-day">
            <h3>{dayLabel(d, lang, t)}</h3>
            <ul class="readings">{readingsOn(data.readings, [d]).map((r) => <ReadingRow r={r} deletable />)}</ul>
          </div>
        ))}
      </section>
      {kind && <Keypad kind={kind} onClose={() => setKind(null)} />}
    </>
  );
}
