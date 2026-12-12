import { useApp } from './ctx';
import { Sheet } from './Sheet';
import { PillFace } from './PillFace';
import { dayLabel } from './util';
import { missedDoses, tickKey, weekDays } from '../core/meds';
import type { Key } from '../i18n';

export function Missed({ onClose }: { onClose: () => void }) {
  const { data, t, now, lang, update } = useApp();
  const missed = missedDoses(data.meds, data.ticks, weekDays(now), now).reverse();
  const days = [...new Set(missed.map((d) => d.day))];
  return (
    <Sheet title={t('missedTitle')} onClose={onClose}>
      {missed.length === 0 && <p>✓ {t('missedNone')}</p>}
      {days.map((day) => (
        <section class="missed-day">
          <h3>{dayLabel(day, lang, t)}</h3>
          {missed.filter((d) => d.day === day).map((d) => (
            <div class="med-row">
              <PillFace med={d.med} size="small" />
              <div class="grow"><strong>{d.med.name}</strong><span>{t(('slot_' + d.slot) as Key)}</span></div>
              <button class="btn" onClick={() => update((x) => ({ ...x, ticks: { ...x.ticks, [tickKey(d.day, d.med.id, d.slot)]: Date.now() } }))}>
                ✓ {t('missedLateTick')}
              </button>
            </div>
          ))}
        </section>
      ))}
    </Sheet>
  );
}
