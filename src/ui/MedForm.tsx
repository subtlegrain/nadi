import { useState } from 'preact/hooks';
import { useApp } from './ctx';
import { Sheet } from './Sheet';
import { SLOTS, uid, type Med, type Slot } from '../core/types';
import { changeSchedule, pillDay } from '../core/meds';
import { parseNum } from '../core/format';
import { shrinkPhoto } from './util';
import { stockLeft } from '../core/meds';
import type { Key } from '../i18n';

const SLOT_ICON: Record<Slot, string> = { morning: '🌅', day: '☀️', evening: '🌙' };
export { SLOT_ICON };

export function MedForm({ med, onClose }: { med?: Med; onClose: () => void }) {
  const { t, n, update, now, data } = useApp();
  const [name, setName] = useState(med?.name ?? '');
  const [dose, setDose] = useState(med?.dose ?? '');
  const [photo, setPhoto] = useState(med?.photo);
  const [slots, setSlots] = useState<Slot[]>(med?.slots ?? []);
  const [perDose, setPerDose] = useState(med?.perDose ?? 1);
  const current = med ? stockLeft(med, data.ticks) : null;
  const [stock, setStock] = useState(current == null ? '' : n(current));
  const [err, setErr] = useState(false);

  const toggle = (s: Slot) => setSlots((xs) => (xs.includes(s) ? xs.filter((x) => x !== s) : SLOTS.filter((x) => x === s || xs.includes(x))));

  const onPhoto = async (e: Event) => {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (!f) return;
    try { setPhoto(await shrinkPhoto(f)); } catch { /* unreadable image: keep the old one */ }
  };

  const submit = (e: Event) => {
    e.preventDefault();
    if (!name.trim() || slots.length === 0) { setErr(true); return; }
    const s = parseNum(stock);
    const changedStock = s != null && s !== current;
    const base: Med = {
      id: med?.id ?? uid(),
      name: name.trim(),
      dose: dose.trim(),
      photo,
      slots: med ? med.slots : slots,
      history: med?.history,
      perDose: Math.max(1, perDose),
      since: med?.since ?? pillDay(now),
      sinceAt: med ? med.sinceAt : Date.now(),
      active: med?.active ?? true,
      stock: s == null ? undefined : changedStock ? Math.round(s) : med?.stock,
      stockAt: s == null ? undefined : changedStock ? Date.now() : med?.stockAt,
    };
    // Time changes are recorded from now on, so past days keep the schedule they had.
    const next = med ? changeSchedule(base, { slots, active: base.active }, new Date()) : base;
    update((d) => ({ ...d, meds: med ? d.meds.map((m) => (m.id === med.id ? next : m)) : [...d.meds, next] }));
    onClose();
  };

  const setActive = (active: boolean) => {
    if (!med) return;
    update((d) => ({ ...d, meds: d.meds.map((m) => (m.id === med.id ? changeSchedule(m, { slots: m.slots, active }, new Date()) : m)) }));
    onClose();
  };

  return (
    <Sheet title={med ? med.name : t('addMed')} onClose={onClose}>
      <form class="form" onSubmit={submit}>
        <label class="photo-pick">
          {photo ? <img src={photo} alt={t('photoOf', { name: name || '—' })} /> : <span class="photo-empty" aria-hidden="true">📷</span>}
          <span class="btn block">📷 {photo ? t('medPhotoChange') : t('medPhoto')}</span>
          <input type="file" accept="image/*" capture="environment" class="sr" onChange={onPhoto} />
        </label>
        <label class="field">
          <span>{t('medName')}</span>
          <input value={name} onInput={(e) => setName(e.currentTarget.value)} placeholder={t('medNameHint')} autocomplete="off" />
        </label>
        <label class="field">
          <span>{t('medDose')}</span>
          <input value={dose} onInput={(e) => setDose(e.currentTarget.value)} placeholder={t('medDoseHint')} autocomplete="off" />
        </label>
        <fieldset class="field">
          <legend>{t('medSlots')}</legend>
          <div class="row">
            {SLOTS.map((s) => (
              <button type="button" class={'btn' + (slots.includes(s) ? ' leaf' : '')} aria-pressed={slots.includes(s)} onClick={() => toggle(s)}>
                <span aria-hidden="true">{SLOT_ICON[s]}</span>{t(('slot_' + s) as Key)}
              </button>
            ))}
          </div>
        </fieldset>
        <div class="field">
          <span id="pd">{t('medPerDose')}</span>
          <div class="stepper" role="group" aria-labelledby="pd">
            <button type="button" class="btn" aria-label={t('less')} onClick={() => setPerDose((p) => Math.max(1, p - 1))}>−</button>
            <output aria-live="polite">{n(perDose)}</output>
            <button type="button" class="btn" aria-label={t('more')} onClick={() => setPerDose((p) => Math.min(9, p + 1))}>＋</button>
          </div>
        </div>
        <label class="field">
          <span>{t('medStock')}</span>
          <input inputMode="numeric" value={stock} onInput={(e) => setStock(e.currentTarget.value)} />
          <small>{t('medStockHint')}</small>
        </label>
        {err && <p class="error" role="alert">{t('needNameSlot')}</p>}
        <button class="btn primary big block" type="submit">✓ {t('save')}</button>
        {med && (med.active
          ? <button type="button" class="btn block" onClick={() => setActive(false)}>⏹ {t('stopMed')}</button>
          : <button type="button" class="btn block" onClick={() => setActive(true)}>↺ {t('restartMed')}</button>)}
        <button type="button" class="btn quiet block" onClick={onClose}>{t('cancel')}</button>
      </form>
    </Sheet>
  );
}
