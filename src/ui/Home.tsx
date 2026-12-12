import { useEffect, useState } from 'preact/hooks';
import { useApp } from './ctx';
import { PillFace } from './PillFace';
import { SLOT_ICON } from './MedForm';
import { Missed } from './Missed';
import { DailySheet, SendSheet, useDailyLabel, useSendLabel } from './Send';
import { dayReport } from '../core/summary';
import { Keypad, type Kind } from './Keypad';
import { VitalButtons, ReadingRow } from './Vitals';
import { readingsOn } from '../core/vitals';
import { clock } from './util';
import { currentSlot, defaultSlot, medsFor, missedDoses, pillDay, stockDays, tickKey, weekDays } from '../core/meds';
import { SLOTS, type Med, type Slot } from '../core/types';
import type { Key } from '../i18n';

export function Home() {
  const { data, t, n, go, now, update, lang } = useApp();
  const nowSlot = currentSlot(now);
  const opening = defaultSlot(data.meds, now, data.ticks);
  const [slot, setSlot] = useState<Slot>(opening);
  const [undo, setUndo] = useState<string | null>(null);
  const [showMissed, setShowMissed] = useState(false);
  const [kind, setKind] = useState<Kind | null>(null);
  const [sending, setSending] = useState(false);
  const sendLabel = useSendLabel();
  const dailyLabel = useDailyLabel();
  const [daily, setDaily] = useState(false);
  // Re-pick only when the time of day changes, never because a pill was just ticked.
  useEffect(() => setSlot(opening), [nowSlot]);
  useEffect(() => {
    if (!undo) return;
    try { document.querySelector('.undo')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch { /* old browser */ }
  }, [undo]);

  if (data.meds.filter((m) => m.active).length === 0) {
    return (
      <section class="empty">
        <p>{t('emptyMeds')}</p>
        <button class="btn primary" onClick={() => go('family')}>＋ {t('goFamily')}</button>
      </section>
    );
  }

  const day = pillDay(now);
  const meds = medsFor(data.meds, day, slot);
  const done = meds.filter((m) => data.ticks[tickKey(day, m.id, slot)] != null).length;

  const tap = (m: Med) => {
    const k = tickKey(day, m.id, slot);
    if (data.ticks[k] != null) { setUndo(undo === k ? null : k); return; }
    setUndo(null);
    update((d) => ({ ...d, ticks: { ...d.ticks, [k]: Date.now() } }));
    try { navigator.vibrate?.(30); } catch { /* not allowed */ }
  };
  const removeTick = (k: string) => {
    update((d) => { const ticks = { ...d.ticks }; delete ticks[k]; return { ...d, ticks }; });
    setUndo(null);
  };

  const dayDone = dayReport(data, now).done;
  const todays = readingsOn(data.readings, [day]);
  const missed = missedDoses(data.meds, data.ticks, weekDays(now), now);
  const low = data.meds
    .filter((m) => m.active)
    .map((m) => ({ m, days: stockDays(m, data.ticks) }))
    .filter((x): x is { m: Med; days: number } => x.days != null && x.days <= 7)
    .sort((a, b) => a.days - b.days);

  return (
    <>
      <div class="slots" role="group" aria-label={t('tapWhenTaken')}>
        {SLOTS.map((s) => {
          const ms = medsFor(data.meds, day, s);
          const dn = ms.filter((m) => data.ticks[tickKey(day, m.id, s)] != null).length;
          return (
            <button class={'slot' + (slot === s ? ' on' : '')} aria-pressed={slot === s} onClick={() => { setSlot(s); setUndo(null); }}>
              <span class="ic" aria-hidden="true">{SLOT_ICON[s]}</span>
              <span>{t(('slot_' + s) as Key)}</span>
              <small>{s === nowSlot ? t('slotNow') : ms.length ? `${n(dn)}/${n(ms.length)}` : '—'}</small>
            </button>
          );
        })}
      </div>

      <section class="pills" aria-labelledby="slot-h">
        <h2 id="slot-h">{t(('slotHeading_' + slot) as Key)}{meds.length > 0 && <span class="h-hint"> — {t('tapWhenTaken')}</span>}</h2>
        {meds.length === 0 && <p class="soft">{t('noMedsThisSlot')}</p>}
        {meds.map((m) => {
          const k = tickKey(day, m.id, slot);
          const at = data.ticks[k];
          return (
            <div class="pill-wrap">
              <button class={'pill' + (at != null ? ' taken' : '')} aria-pressed={at != null} onClick={() => tap(m)}>
                <PillFace med={m} />
                <span class="pill-text">
                  <strong>{m.name}</strong>
                  {m.dose && <span>{m.dose}</span>}
                  {at != null && <em>{t('takenAt', { time: clock(at, lang) })}</em>}
                </span>
                <span class="check" aria-hidden="true">{at != null ? '✓' : ''}</span>
              </button>
              {undo === k && (
                <div class="undo row">
                  <button class="btn" onClick={() => removeTick(k)}>↶ {t('undoTick')}</button>
                  <button class="btn quiet" onClick={() => setUndo(null)}>{t('keepTick')}</button>
                </div>
              )}
            </div>
          );
        })}
        {meds.length > 0 && done === meds.length && <p class="all-done" role="status">✓ {t('allTaken')}</p>}
        {dayDone && (
          <button class="btn leaf big block daily-btn" onClick={() => setDaily(true)}><span aria-hidden="true">✓</span>{dailyLabel}</button>
        )}
      </section>

      <section class="today-vitals" aria-labelledby="tv-h">
        <h2 id="tv-h" class="sr">{t('todayReadings')}</h2>
        <VitalButtons onPick={setKind} />
        {todays.length > 0 && <ul class="readings">{todays.map((r) => <ReadingRow r={r} />)}</ul>}
      </section>

      <section class="alerts">
        {low.map(({ m, days }) => (
          <p class="alert">⚠ {days === 0 ? t('stockOut', { name: m.name }) : t('stockSoon', { name: m.name, days: n(days) })}</p>
        ))}
        <button class="btn block quiet missed-btn" onClick={() => setShowMissed(true)}>
          {missed.length ? '◆ ' + t('missedCount', { n: n(missed.length) }) : '✓ ' + t('missedNone')}
        </button>
      </section>
      <button class="btn primary big block send-btn" onClick={() => setSending(true)}><span aria-hidden="true">➤</span>{sendLabel}</button>
      {daily && <DailySheet onClose={() => setDaily(false)} />}
      {sending && <SendSheet onClose={() => setSending(false)} />}
      {kind && <Keypad kind={kind} onClose={() => setKind(null)} />}
      {showMissed && <Missed onClose={() => setShowMissed(false)} />}
    </>
  );
}
