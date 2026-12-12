import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp } from './ctx';
import { Sheet } from './Sheet';
import { PrintPage } from './PrintPage';
import { canvasBlob, drawCard, drawDayCard } from './card';
import { dayLabel } from './util';
import { pillDay } from '../core/meds';
import { copyText, shareWeek, type ShareResult } from './share';
import { dayReport, dayText, weekSummary, weekText } from '../core/summary';
import type { Key } from '../i18n';

export function useSendLabel(): string {
  const { data, t } = useApp();
  const who = data.settings.childName.trim();
  return who ? t('sendTo', { name: who }) : t('sendFamily');
}

interface ShareBodyProps {
  text: string;
  draw: () => Promise<HTMLCanvasElement>;
  label: string;
  alt: string;
  help?: string;
  textTitle: string;
  autoSend?: boolean;
  deps: unknown[];
  rows?: number;
}

/** Card preview, send button, and the text with a Copy button that always works as a last resort. */
function ShareBody(p: ShareBodyProps) {
  const { t } = useApp();
  const [img, setImg] = useState<string | null>(null);
  const blob = useRef<Blob | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const [status, setStatus] = useState<ShareResult | 'copyok' | 'copyfail' | null>(null);

  const render = async () => {
    try {
      const c = await p.draw();
      blob.current = await canvasBlob(c);
      setImg(c.toDataURL('image/png'));
    } catch { blob.current = null; }
  };
  const send = async () => {
    if (!blob.current) await render();
    setStatus(await shareWeek(blob.current, p.text, t('appName')));
  };
  useEffect(() => { render().then(() => { if (p.autoSend) send(); }); }, p.deps);
  const copy = async () => setStatus((await copyText(p.text, area.current)) ? 'copyok' : 'copyfail');

  const msg = status === 'shared' || status === 'text' ? t('shareDone')
    : status === 'copied' || status === 'copyok' ? t('copied')
    : status === 'blocked' ? t('shareBlocked')
    : status === 'copyfail' ? t('copyFailed') : null;

  return (
    <div class="send">
      {p.help && <p class="soft">{p.help}</p>}
      {img ? <img class="card-img" src={img} alt={p.alt} /> : <div class="card-img placeholder" aria-hidden="true" />}
      <button class="btn primary big block" onClick={send}><span aria-hidden="true">➤</span>{status ? t('sendAgain') : p.label}</button>
      {msg && <p class="status" role="status">{msg}</p>}
      <label class="field">
        <span>{p.textTitle}</span>
        <textarea ref={area} class="share-text" readOnly rows={p.rows ?? 12} value={p.text} />
      </label>
      <button class="btn block" onClick={copy}><span aria-hidden="true">⧉</span>{t('copyText')}</button>
    </div>
  );
}

export function SendPanel({ autoSend }: { autoSend?: boolean }) {
  const { data, t, lang, now } = useApp();
  const tt = (k: string, v?: Record<string, string | number>) => t(k as Key, v);
  const w = weekSummary(data, now);
  return (
    <ShareBody text={weekText(data, w, lang, tt)} draw={() => drawCard(data, w, now, lang, tt)} label={useSendLabel()}
      alt={t('cardAlt', { taken: w.taken, due: w.due })} help={t('sendHelp')} textTitle={t('weekCardTitle')} autoSend={autoSend} deps={[data, lang]} />
  );
}

export function useDailyLabel(): string {
  const { data, t } = useApp();
  const who = data.settings.childName.trim();
  return who ? t('dailySendTo', { name: who }) : t('dailySendFamily');
}

/** One-tap "आज औषधि खाएँ" note with tick times, shown once the day's last pill is ticked. */
export function DailySheet({ onClose }: { onClose: () => void }) {
  const { data, t, lang, now } = useApp();
  const tt = (k: string, v?: Record<string, string | number>) => t(k as Key, v);
  const label = useDailyLabel();
  const day = pillDay(now);
  const name = dayLabel(day, lang, t);
  return (
    <Sheet title={label} onClose={onClose}>
      <ShareBody text={dayText(data, now, lang, tt, name)} draw={() => drawDayCard(data, now, lang, tt, name)} label={label}
        alt={t('dailyAlt', { n: dayReport(data, now).items.length })} textTitle={t('dailyHead')} autoSend deps={[day, lang]} rows={6} />
    </Sheet>
  );
}

export function SendSheet({ onClose }: { onClose: () => void }) {
  const label = useSendLabel();
  return <Sheet title={label} onClose={onClose}><SendPanel autoSend /></Sheet>;
}

export function Send() {
  const { t } = useApp();
  const [blocked, setBlocked] = useState(false);
  const print = () => {
    setBlocked(false);
    try {
      if (typeof window.print !== 'function') throw new Error('no print');
      window.print();
    } catch { setBlocked(true); }
  };
  return (
    <>
      <section class="panel"><h2>{useSendLabel()}</h2><SendPanel /></section>
      <section class="panel">
        <h2>{t('printTitle')}</h2>
        <p class="soft">{t('printHelp')}</p>
        <button class="btn primary block" onClick={print}><span aria-hidden="true">🖨</span>{t('printBtn')}</button>
        {blocked && <p class="status" role="alert">{t('printBlocked')}</p>}
        <div class="print-preview"><PrintPage /></div>
      </section>
    </>
  );
}
