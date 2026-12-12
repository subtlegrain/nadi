import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { useApp } from './ctx';

/** Full-height bottom sheet. Focus moves in on open and back on close; Escape closes. */
export function Sheet(props: { title: string; onClose: () => void; children: ComponentChildren; wide?: boolean }) {
  const { t } = useApp();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('h2')?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') props.onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('sheet-open');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('sheet-open');
      prev?.focus?.();
    };
  }, []);
  return (
    <div class="scrim" onClick={(e) => { if (e.target === e.currentTarget) props.onClose(); }}>
      <div class="sheet" role="dialog" aria-modal="true" aria-label={props.title} ref={ref}>
        <div class="sheet-head">
          <h2 tabIndex={-1}>{props.title}</h2>
          <button class="btn quiet" onClick={props.onClose} aria-label={t('close')}>✕</button>
        </div>
        <div class="sheet-body">{props.children}</div>
      </div>
    </div>
  );
}
