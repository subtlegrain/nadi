import { useRef, useState } from 'preact/hooks';
import { useApp } from './ctx';
import { BackupError, keepPhotos, parseBackup, qrAllowed, toCode, toFile } from '../core/backup';
import { copyText } from './share';
import { adKey } from '../core/bsdate';
import type { AppData } from '../core/types';
import type { Key } from '../i18n';

export function Backup() {
  const { data, t, update } = useApp();
  const [msg, setMsg] = useState<Key | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [paste, setPaste] = useState('');
  const [pending, setPending] = useState<AppData | null>(null);
  const codeArea = useRef<HTMLTextAreaElement>(null);

  const saveFile = () => {
    try {
      const blob = new Blob([toFile(data)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nadi-backup-${adKey(new Date())}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      setMsg('fileSaved');
    } catch { setMsg('fileBlocked'); }
  };

  const showCode = async () => {
    const c = toCode(data);
    setCode(c);
    setQr(null);
    if (qrAllowed(c)) {
      try {
        const QR = await import('qrcode');
        setQr(await QR.toDataURL(c, { errorCorrectionLevel: 'L', margin: 2, width: 320 }));
      } catch { /* QR is a nicety; the code is still there */ }
    }
  };

  const tryRestore = (text: string, fromCode: boolean) => {
    try {
      const d = parseBackup(text);
      setPending(fromCode ? keepPhotos(d, data) : d);
      setMsg(null);
    } catch (e) {
      setPending(null);
      if (e instanceof BackupError) setMsg('restoreBad'); else throw e;
    }
  };

  const onFile = async (e: Event) => {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (!f) return;
    try { tryRestore(await f.text(), false); } catch { setMsg('restoreBad'); }
  };

  return (
    <section class="panel">
      <h2>{t('backupTitle')}</h2>
      <p class="soft">{t('backupHelp')}</p>
      <button class="btn primary block" onClick={saveFile}><span aria-hidden="true">⬇</span>{t('backupFile')}</button>
      <p class="soft small">{t('backupFileHelp')}</p>
      <label class="btn block file-btn">
        <span aria-hidden="true">⬆</span>{t('restoreFile')}
        <input type="file" accept="application/json,.json" class="sr" onChange={onFile} />
      </label>
      <button class="btn block" onClick={showCode}><span aria-hidden="true">⌗</span>{t('backupCode')}</button>
      {code && (
        <div class="code-box">
          <p class="soft small">{t('backupCodeHelp')}</p>
          <textarea ref={codeArea} readOnly rows={4} value={code} class="share-text" aria-label={t('backupCode')} />
          <button class="btn block" onClick={async () => setMsg((await copyText(code, codeArea.current)) ? 'copied' : 'copyFailed')}>
            <span aria-hidden="true">⧉</span>{t('copyText')}
          </button>
          {qrAllowed(code) ? qr && <img class="qr" src={qr} alt={t('qrAlt')} /> : <p class="status">{t('qrTooBig')}</p>}
        </div>
      )}
      <label class="field">
        <span>{t('restoreCode')}</span>
        <textarea rows={3} class="share-text" placeholder={t('restoreCodeLabel')} value={paste} onInput={(e) => setPaste(e.currentTarget.value)} />
      </label>
      <button class="btn block" disabled={!paste.trim()} onClick={() => tryRestore(paste, true)}><span aria-hidden="true">↺</span>{t('restoreBtn')}</button>
      {pending && (
        <div class="offnote" role="alert">
          <p><strong>{t('restoreConfirm')}</strong></p>
          <div class="row">
            <button class="btn primary" onClick={() => { update(() => pending); setPending(null); setPaste(''); setMsg('restored'); }}>{t('restoreYes')}</button>
            <button class="btn quiet" onClick={() => setPending(null)}>{t('cancel')}</button>
          </div>
        </div>
      )}
      {msg && <p class="status" role="status">{t(msg)}</p>}
    </section>
  );
}
