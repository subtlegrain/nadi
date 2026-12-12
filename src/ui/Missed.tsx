import { useState } from 'preact/hooks';
import { useApp } from './ctx';
import { Sheet } from './Sheet';
import { PillFace } from './PillFace';
import { dayLabel } from './util';
import { missedDoses, tickKey, weekDays, type Dose } from '../core/meds';
import type { Key } from '../i18n';

export function Missed({ onClose }: { onClose: () => void }) {
  const { data, t, now, lang, update } = useApp();
  // Doses ticked late in this sheet stay listed (green) so a wrong tap can be undone.
  const [late, setLate] = useState<Dose[]>([]);
  const lateKeys = new Set(late.map((d) => tickKey(d.day, d.med.id, d.slot)));
  const still = missedDoses(data.meds, data.ticks, weekDays(now), now);
  const shown = [...still, ...late.filter((d) => data.ticks[tickKey(d.day, d.med.id, d.slot)] != null)]
    .sort((a, b) => (a.day === b.day ? 0 : a.day < b.day ? 1 : -1));
  const days = [...new Set(shown.map((d) => d.day))];

  const tick = (d: Dose) => {
    const k = tickKey(d.day, d.med.id, d.slot);
    setLate((xs) => [...xs, d]);
    update((x) => ({ ...x, ticks: { ...x.ticks, [k]: Date.now() } }));
  };
  const untick = (d: Dose) => {
    const k = tickKey(d.day, d.med.id, d.slot);
    setLate((xs) => xs.filter((x) => tickKey(x.day, x.med.id, x.slot) !== k));
    update((x) => { const ticks = { ...x.ticks }; delete ticks[k]; return { ...x, ticks }; });
  };

  return (
    <Sheet title={t('missedTitle')} onClose={onClose}>
      {shown.length === 0 && <p>✓ {t('missedNone')}</p>}
      {days.map((day) => (
        <section class="missed-day">
          <h3>{dayLabel(day, lang, t)}</h3>
          {shown.filter((d) => d.day === day).map((d) => {
            const k = tickKey(d.day, d.med.id, d.slot);
            const done = lateKeys.has(k) && data.ticks[k] != null;
            return (
              <div class={'med-row' + (done ? ' late-done' : '')}>
                <PillFace med={d.med} size="small" />
                <div class="grow"><strong>{d.med.name}</strong><span>{t(('slot_' + d.slot) as Key)}{done ? ` · ✓ ${t('taken')}` : ''}</span></div>
                {done
                  ? <button class="btn" onClick={() => untick(d)}>↶ {t('removeTick')}</button>
                  : <button class="btn" onClick={() => tick(d)}>✓ {t('missedLateTick')}</button>}
              </div>
            );
          })}
        </section>
      ))}
    </Sheet>
  );
}
