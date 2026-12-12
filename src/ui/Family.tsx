import { useState } from 'preact/hooks';
import { useApp } from './ctx';
import { MedForm } from './MedForm';
import { Targets } from './Targets';
import { Settings } from './Settings';
import { Backup } from './Backup';
import { PillFace } from './PillFace';
import { stockDays, stockLeft } from '../core/meds';
import type { Med } from '../core/types';
import type { Key } from '../i18n';

export function Family() {
  const { data, t, n } = useApp();
  const [editing, setEditing] = useState<Med | 'new' | null>(null);
  const active = data.meds.filter((m) => m.active);
  const stopped = data.meds.filter((m) => !m.active);

  const item = (m: Med) => {
    const left = stockLeft(m, data.ticks), days = stockDays(m, data.ticks);
    return (
      <li class="med-row">
        <PillFace med={m} size="small" />
        <div class="grow">
          <strong>{m.name}</strong>
          <span>{m.slots.map((s) => t(('slot_' + s) as Key)).join(' · ')}{m.dose ? ' — ' + m.dose : ''}</span>
          {left != null && days != null && <span>{t('stockLeft', { n: n(left), days: n(days) })}</span>}
        </div>
        <button class="btn" onClick={() => setEditing(m)}>✎ {t('editMed')}</button>
      </li>
    );
  };

  return (
    <>
      <section class="panel">
        <h2>{t('medsTitle')}</h2>
        <p class="soft">{t('medsHelp')}</p>
        {active.length > 0 && <ul class="med-list">{active.map(item)}</ul>}
        <button class="btn primary block" onClick={() => setEditing('new')}>＋ {t('addMed')}</button>
        {stopped.length > 0 && (
          <details class="stopped">
            <summary class="btn quiet block">{t('stoppedMeds')} ({n(stopped.length)})</summary>
            <ul class="med-list">{stopped.map(item)}</ul>
          </details>
        )}
      </section>
      <Targets />
      <Settings />
      <Backup />
      {editing && <MedForm med={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </>
  );
}
