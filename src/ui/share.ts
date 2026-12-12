// Share ladder: picture card -> text -> clipboard. Every step is wrapped, because
// cheap Android browsers and sandboxed iframes block any of them.
export type ShareResult = 'shared' | 'text' | 'copied' | 'cancel' | 'blocked';

const aborted = (e: unknown) => (e as { name?: string })?.name === 'AbortError';

export async function shareWeek(blob: Blob | null, text: string, title: string): Promise<ShareResult> {
  if (blob) {
    try {
      const file = new File([blob], 'nadi-week.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text, title });
        return 'shared';
      }
    } catch (e) { if (aborted(e)) return 'cancel'; }
  }
  try {
    if (navigator.share) { await navigator.share({ text, title }); return 'text'; }
  } catch (e) { if (aborted(e)) return 'cancel'; }
  return (await copyText(text)) ? 'copied' : 'blocked';
}

export async function copyText(text: string, fallbackEl?: HTMLTextAreaElement | null): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* blocked */ }
  try {
    if (fallbackEl) { fallbackEl.select(); return document.execCommand('copy'); }
  } catch { /* blocked */ }
  return false;
}
