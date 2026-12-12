import { useEffect, useMemo, useState } from 'preact/hooks';
import { AppCtx, type Ctx, type Tab } from './ctx';
import { load, save, persistent } from '../core/store';
import { emptyData, type AppData } from '../core/types';
import { translate } from '../i18n';
import { fmtNum } from '../core/format';
import { Home } from './Home';
import { Family } from './Family';
import { Vitals } from './Vitals';
import { Send } from './Send';
import { dayLabel } from './util';
import { pillDay } from '../core/meds';

export function App() {
  const [data, setData] = useState<AppData | null>(null);
  const [tab, setTab] = useState<Tab>('today');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    load().then(setData).catch(() => setData(emptyData()));
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);

  const ctx = useMemo<Ctx | null>(() => {
    if (!data) return null;
    const lang = data.settings.lang;
    return {
      data,
      lang,
      now,
      update: (fn) => setData((d) => { const next = fn(d!); save(next); return next; }),
      t: (k, vars) => translate(lang, k, vars),
      n: (v, dec = 0) => fmtNum(v, lang, dec),
      go: setTab,
    };
  }, [data, now]);

  useEffect(() => {
    if (!data) return;
    document.documentElement.lang = data.settings.lang;
    document.documentElement.classList.toggle('large', data.settings.large);
  }, [data?.settings.lang, data?.settings.large]);

  if (!ctx) return <div class="loading" aria-busy="true" />;
  const { t } = ctx;
  const scrollTop = () => { try { window.scrollTo(0, 0); } catch { /* ignore */ } };
  const tabs: [Tab, string, string][] = [
    ['today', t('navToday'), '☀'],
    ['vitals', t('navVitals'), '♥'],
    ['send', t('navSend'), '➤'],
    ['family', t('navFamily'), '⚙'],
  ];
  return (
    <AppCtx.Provider value={ctx}>
      <div class="shell">
        <header class="top">
          <div class="brand"><span class="brand-mark" aria-hidden="true" />{t('appName')}</div>
          <p class="date">{dayLabel(pillDay(now), ctx.lang, t)}</p>
          <button class="lang-btn" lang={ctx.lang === 'ne' ? 'en' : 'ne'} onClick={() => ctx.update((d) => ({ ...d, settings: { ...d.settings, lang: d.settings.lang === 'ne' ? 'en' : 'ne' } }))}>
            {t('switchLang')}
          </button>
        </header>
        {!persistent && <p class="note" role="status">{t('memoryOnly')}</p>}
        <main id="main" tabIndex={-1}>
          {tab === 'today' && <Home />}
          {tab === 'vitals' && <Vitals />}
          {tab === 'send' && <Send />}
          {tab === 'family' && <Family />}
        </main>
        <p class="disclaimer">{t('disclaimer')}</p>
        <nav class="tabs" aria-label={t('appName')}>
          {tabs.map(([id, label, icon]) => (
            <button class={'tab' + (tab === id ? ' on' : '')} aria-current={tab === id ? 'page' : undefined} onClick={() => { setTab(id); scrollTop(); }}>
              <span class="ic" aria-hidden="true">{icon}</span>{label}
            </button>
          ))}
        </nav>
      </div>
    </AppCtx.Provider>
  );
}
