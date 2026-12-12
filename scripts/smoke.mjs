// Smoke test: the daily loop on a 390x844 phone against `vite preview` on port 4184.
// Family adds a medicine -> tick the morning pill -> enter १३०/८५ -> both show in the
// weekly summary -> accessibility audit on every screen -> reload offline -> still there.
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { audit } from './a11y-check.mjs';

const PORT = 4184;
const URL_ = `http://localhost:${PORT}/`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fail = (m) => { throw new Error(m); };

async function up() { try { return (await fetch(URL_)).ok; } catch { return false; } }

let server = null;
if (!(await up())) {
  server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true });
  for (let i = 0; i < 40 && !(await up()); i++) await sleep(250);
  if (!(await up())) fail('preview server did not start');
}

mkdirSync('docs', { recursive: true });
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--headless=new', '--no-sandbox'] });
const errors = [];
const a11y = [];
let passed = 0;
const ok = (name) => { passed++; console.log('  ✓ ' + name); };

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL_, { waitUntil: 'networkidle0' });

  const click = async (text, sel = 'button,summary,label') => {
    const done = await page.evaluate((t, s) => {
      const el = [...document.querySelectorAll(s)].reverse().find((x) => x.textContent.includes(t) && x.getClientRects().length);
      if (el) el.click();
      return !!el;
    }, text, sel);
    if (!done) fail('could not find: ' + text);
    await sleep(150);
  };
  const check = async (where) => { const p = await audit(page); a11y.push(...p.map((x) => `${where}: ${x}`)); };
  const textOf = (sel) => page.$eval(sel, (e) => e.value ?? e.textContent);

  // Empty state teaches the first action.
  if (!(await page.$('.empty'))) fail('empty state missing');
  await check('empty');
  ok('honest empty state');

  // Family sets up one medicine, the doctor's range and names.
  await click('परिवार', '.tab');
  await check('family');
  await click('औषधि थप्नुहोस्');
  await page.type('input[placeholder*="एम्लो"]', 'एम्लोडिपिन ५');
  await page.type('input[placeholder*="चक्की"]', '१ चक्की, खाना पछि');
  await click('बिहान', '.form button');
  await page.type('.form input[inputmode=numeric]', '३०');
  await check('medicine form');
  await click('सेभ गर्नुहोस्', '.form button[type=submit]');
  await page.type('[aria-label="तल्लो बढीमा"]', '८०');
  await click('सेभ गर्नुहोस्', 'form.panel button[type=submit]');
  await page.type('input[placeholder*="लक्ष्मी"]', 'लक्ष्मी देवी');
  await page.type('input[placeholder*="अन्जु"]', 'अन्जु');
  await click('सेभ गर्नुहोस्', 'form.form button[type=submit]');
  ok('family set up a medicine, a range and names');

  // Daily loop: tick the morning pill.
  await click('आज', '.tab');
  await click('बिहान', '.slot');
  await page.click('.pill');
  await sleep(200);
  if ((await page.$eval('.pill', (e) => e.getAttribute('aria-pressed'))) !== 'true') fail('morning pill not ticked');
  ok('ticked the morning pill');

  // Enter १३०/८५ on the keypad.
  await click('प्रेसर लेख्नुहोस्');
  for (const k of ['१', '३', '०']) await click(k, '.key');
  await click('अर्को', '.key');
  await check('keypad');
  for (const k of ['८', '५']) await click(k, '.key');
  await page.screenshot({ path: 'docs/keypad.png' });
  await click('सेभ गर्नुहोस्', '.sheet .btn.primary');
  const saved = await textOf('.saved-big');
  if (!saved.includes('१३०/८५')) fail('saved reading shows: ' + saved);
  if (!(await page.$('.offnote'))) fail('out-of-range note missing for 85 > 80');
  const note = await textOf('.offnote');
  if (!note.includes('डाक्टरलाई देखाउनुहोस्')) fail('note must say show the doctor');
  await check('saved reading');
  await page.click('.sheet .btn.primary');
  await sleep(200);
  ok('entered १३०/८५ and saw the neutral marker');
  await check('home');
  await page.screenshot({ path: 'docs/screenshot.png' });

  // Weekly summary has both.
  await click('अन्जुलाई पठाउनुहोस्');
  await page.waitForSelector('.sheet .card-img:not(.placeholder)', { timeout: 5000 });
  await sleep(500);
  const week = await textOf('.sheet .share-text');
  if (!week.includes('१ मध्ये १ पटक')) fail('weekly summary missing the morning tick:\n' + week);
  if (!week.includes('१३०/८५')) fail('weekly summary missing BP:\n' + week);
  if (!week.includes('यो अभिलेख मात्र हो, उपचार सल्लाह होइन')) fail('disclaimer missing');
  await check('send sheet');
  await page.screenshot({ path: 'docs/send.png' });
  await page.click('.sheet-head button');
  await sleep(200);
  ok('weekly summary has the tick and १३०/८५');

  // Other screens, then English.
  await click('नाप', '.tab'); await check('readings');
  await click('पठाउने', '.tab'); await check('send tab');
  await click('English', '.lang-btn'); await click('Today', '.tab'); await check('home (English)');
  const en = await page.$eval('main', (e) => e.textContent);
  if (!en.includes('Write BP') || en.includes('प्रेसर')) fail('English toggle did not switch');
  await click('नेपाली', '.lang-btn');
  ok('English toggle works and every screen passed the audit');

  // Offline: wait for the service worker, then reload with the network off.
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload({ waitUntil: 'networkidle0' });
  const controlled = await page.evaluate(() => !!navigator.serviceWorker.controller);
  if (!controlled) fail('service worker is not controlling the page');
  await page.setOfflineMode(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.slot', { timeout: 8000 });
  await sleep(800); // let the service worker settle (autoUpdate may reload once)
  for (let i = 0; i < 3 && !(await page.$('.pill')); i++) {
    await page.waitForSelector('.slot', { timeout: 8000 });
    await click('बिहान', '.slot');
    await sleep(300);
  }
  await page.waitForSelector('.pill', { timeout: 5000 });
  const pressed = await page.$eval('.pill', (e) => e.getAttribute('aria-pressed'));
  const home = await page.$eval('main', (e) => e.textContent);
  if (pressed !== 'true') fail('tick lost after offline reload');
  if (!home.includes('१३०/८५')) fail('reading lost after offline reload');
  const lang = await page.evaluate(() => document.documentElement.lang);
  if (lang !== 'ne') fail('language choice did not persist');
  await page.setOfflineMode(false);
  ok('offline reload kept the tick, the reading and the language');

  if (a11y.length) fail('accessibility audit:\n  ' + a11y.join('\n  '));
  ok('tap targets >= 56px and text contrast >= 7:1 on every screen checked');
  if (errors.length) fail('console errors:\n  ' + errors.join('\n  '));
  ok('zero console errors');
  console.log(`\nsmoke: ${passed} checks passed`);
} catch (e) {
  console.error('\nSMOKE FAILED: ' + e.message);
  process.exitCode = 1;
} finally {
  await browser.close();
  if (server) try { process.kill(-server.pid); } catch { /* already gone */ }
}
