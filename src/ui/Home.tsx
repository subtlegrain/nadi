import { useApp } from './ctx';

export function Home() {
  const { data, t, go } = useApp();
  if (data.meds.length === 0) {
    return (
      <section class="empty">
        <p>{t('emptyMeds')}</p>
        <button class="btn primary" onClick={() => go('family')}>＋ {t('goFamily')}</button>
      </section>
    );
  }
  return null;
}
