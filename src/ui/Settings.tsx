import { useState } from 'preact/hooks';
import { useApp } from './ctx';
import type { Settings as S } from '../core/types';

export function Settings() {
  const { data, t, update } = useApp();
  const s = data.settings;
  const [elder, setElder] = useState(s.elderName);
  const [child, setChild] = useState(s.childName);
  const [ok, setOk] = useState(false);
  const set = (patch: Partial<S>) => update((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
  return (
    <section class="panel">
      <h2>{t('settingsTitle')}</h2>
      <div class="field">
        <span id="lang-l">{t('language')}</span>
        <div class="row" role="group" aria-labelledby="lang-l">
          <button class={'btn' + (s.lang === 'ne' ? ' leaf' : '')} aria-pressed={s.lang === 'ne'} lang="ne" onClick={() => set({ lang: 'ne' })}>{t('langNe')}</button>
          <button class={'btn' + (s.lang === 'en' ? ' leaf' : '')} aria-pressed={s.lang === 'en'} lang="en" onClick={() => set({ lang: 'en' })}>{t('langEn')}</button>
        </div>
      </div>
      <button class={'btn block' + (s.large ? ' leaf' : '')} aria-pressed={s.large} onClick={() => set({ large: !s.large })}>
        <span aria-hidden="true" class="big-a">{t('largeIcon')}</span>{s.large ? t('largeOn') : t('largeOff')}
      </button>
      <form class="form" onSubmit={(e) => { e.preventDefault(); set({ elderName: elder.trim(), childName: child.trim() }); setOk(true); }}>
        <label class="field">
          <span>{t('elderName')}</span>
          <input value={elder} placeholder={t('elderNameHint')} onInput={(e) => { setOk(false); setElder(e.currentTarget.value); }} />
        </label>
        <label class="field">
          <span>{t('childName')}</span>
          <input value={child} placeholder={t('childNameHint')} onInput={(e) => { setOk(false); setChild(e.currentTarget.value); }} />
        </label>
        {ok && <p class="all-done" role="status">✓ {t('namesSaved')}</p>}
        <button class="btn primary block" type="submit">✓ {t('save')}</button>
      </form>
    </section>
  );
}
