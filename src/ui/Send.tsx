import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp } from './ctx';
import { Sheet } from './Sheet';
import { PrintPage } from './PrintPage';
import { canvasBlob, drawCard } from './card';
import { copyText, shareWeek, type ShareResult } from './share';
import { weekSummary, weekText } from '../core/summary';
import type { Key } from '../i18n';

export function useSendLabel(): string {
  const { data, t } = useApp();
  const who = data.settings.childName.trim();
  return who ? t('sendTo', { name: who }) : t('sendFamily');
}

/** Card preview, send button, and the text with a Copy button that always works as a last resort. */
export function SendPanel({ autoSend }: { autoSend?: boolean }) {
  const { data, t, lang, now } = useApp();
  const tt = (k: string, v?: Record<string, string | number>) => t(k as Key, v);
  const w = weekSummary(data, now);
  const text = weekText(data, w, lang, tt);
  const [img, setImg] = useState<string | null>(null);
  const blob = useRef<Blob | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const [status, setStatus] = useState<ShareResult | 'copyok' | 'copyfail' | null>(null);
  const label = useSendLabel();

  const render = async () => {
    try {
      const c = await drawCard(data, w, now, lang, tt);
      blob.current = await canvasBlob(c);
      setImg(c.toDataURL('image/png'));
    } catch { blob.current = null; }
  };

  const send = async () => {
    if (!blob.current) await render();
    const r = await shareWeek(blob.current, text, t('appName'));
    setStatus(r);
  };

  useEffect(() => { render().then(() => { if (autoSend) send(); }); }, [data, lang]);

  const copy = async () => setStatus((await copyText(text, area.current)) ? 'copyok' : 'copyfail');

  const msg = status === 'shared' || status === 'text' ? t('shareDone')
    : status === 'copied' || status === 'copyok' ? t('copied')
    : status === 'blocked' ? t('shareBlocked')
    : status === 'copyfail' ? t('copyFailed') : null;

  return (
    <div class="send">
      <p class="soft">{t('sendHelp')}</p>
      {img ? <img class="card-img" src={img} alt={t('cardAlt', { taken: w.taken, due: w.due })} /> : <div class="card-img placeholder" aria-hidden="true" />}
      <button class="btn primary big block" onClick={send}><span aria-hidden="true">➤</span>{status ? t('sendAgain') : label}</button>
      {msg && <p class="status" role="status">{msg}</p>}
      <label class="field">
        <span>{t('weekCardTitle')}</span>
        <textarea ref={area} class="share-text" readOnly rows={12} value={text} />
      </label>
      <button class="btn block" onClick={copy}><span aria-hidden="true">⧉</span>{t('copyText')}</button>
    </div>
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
