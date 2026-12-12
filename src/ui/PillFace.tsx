import type { Med } from '../core/types';
import { useApp } from './ctx';

/** Her own photo of the strip, or a drawn tablet with the first letter when none. */
export function PillFace({ med, size = 'big' }: { med: Med; size?: 'big' | 'small' }) {
  const { t } = useApp();
  return med.photo
    ? <img class={'face ' + size} src={med.photo} alt={t('photoOf', { name: med.name })} />
    : <span class={'face none ' + size} aria-hidden="true">{[...med.name.trim()][0] ?? '•'}</span>;
}
