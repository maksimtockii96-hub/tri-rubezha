// Проверка в настоящем браузере: партия с ботом и партия двух игроков в демо-режиме.
// node build.mjs && npx http-server dist -p 8766 & node test/e2e.mjs [папка для снимков]
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
const OUT = process.argv[2] || '/tmp/shots', PART = process.argv[3] || 'all'; mkdirSync(OUT, { recursive: true });
const BASE = 'http://localhost:8766/?demo';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
const PHONE = { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, PC = { width: 1440, height: 860 };
async function page(vp) { const p = await b.newPage(); await p.setViewport(vp); p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errors.push(m.text()); }); return p; }
const shot = (p, n) => p.screenshot({ path: `${OUT}/${n}.png` });
const click = (p, text, sel = 'button') => p.evaluate((t, s) => { const e = [...document.querySelectorAll(s)].find((x) => x.textContent.trim().startsWith(t) && !x.disabled); if (e) e.click(); return !!e; }, text, sel);
const over = (p) => p.evaluate(() => { const g = document.querySelector('.game'); const h = document.querySelector('.hand .card'); return { sw: document.documentElement.scrollWidth - innerWidth, handBottom: h ? Math.round(h.getBoundingClientRect().bottom - innerHeight) : null, cut: [...document.querySelectorAll('.rcards,.hand')].filter((r) => { const l = r.querySelector('.slot:last-child .card'), f = r.querySelector('.slot .card'); return l && !r.querySelector('.fresh') && (l.getBoundingClientRect().right > r.getBoundingClientRect().right + 2 || f.getBoundingClientRect().left < r.getBoundingClientRect().left - 2); }).length }; });
// Один ход человека: случайная разумная кнопка
const step = (p) => p.evaluate(async () => {
  const sl = (ms) => new Promise((r) => setTimeout(r, ms)), $ = (s) => [...document.querySelectorAll(s)], any = (a) => a[Math.floor(Math.random() * a.length)];
  const btn = (t) => $('button').find((x) => x.textContent.trim().startsWith(t) && !x.disabled);
  if (document.querySelector('.modal.end')) return btn('Ещё партию') ? 'end' : (btn('Следующий раунд').click(), 'round');
  if (btn('Запомнил')) { btn('Запомнил').click(); return 'peek'; }
  const ch = $('.modal .choose .card'); if (ch.length) { any(ch).click(); return 'choose'; }
  if (!document.querySelector('.pbar.me.turn') || document.querySelector('.burning')) return 'wait';
  const lead = document.querySelector('.lead-btn.can');
  if (lead && Math.random() < .3) { lead.click(); await sl(30); const u = btn('Применить'); if (u) { u.click(); await sl(30); const c = $('.modal .choose .card'); if (c.length) any(c).click(); return 'leader'; } }
  const cards = $('.hand .card');
  if (!cards.length || Math.random() < .1) { btn('Пас').click(); await sl(30); $('.modal .btn.primary')[0].click(); return 'pass'; }
  any(cards).click(); await sl(30);
  const one = btn('Сыграть'); if (one) { one.click(); return 'play'; }
  const t = $('.card.pick, .row.target'); if (t.length) { any(t).click(); return 'play'; }
  $('.hand .selected')[0]?.click(); return 'none';
});

// ---- Бот на телефоне и на компьютере ----
for (const [name, vp] of [['phone', PHONE], ['pc', PC]].filter((x) => PART === 'all' || PART === x[0])) {
  const p = await page(vp); await p.goto(BASE); await p.evaluate(() => localStorage.clear()); await sleep(300);
  await shot(p, name + '-1-start');
  await click(p, 'Сыграть с ботом'); await sleep(500);
  await shot(p, name + '-2-build');
  await p.evaluate(() => document.querySelector('.build-scroll').scrollTo(0, 420)); await sleep(150); await shot(p, name + '-2b-build');
  if (await click(p, 'Готов', '.go')) errors.push('Готов нажимается без вождя');
  await p.evaluate(() => document.querySelectorAll('.leader')[2].click());
  await click(p, 'Очистить'); await sleep(50);
  const prob = await p.$eval('.go', (e) => [e.textContent, e.disabled]); console.log(name, 'пустая колода:', prob);
  await click(p, 'Готовая колода'); await sleep(50); await click(p, 'Готов', '.go'); await sleep(900);
  await shot(p, name + '-3-prep');
  await p.evaluate(() => document.querySelector('.prep-cards .card').click()); await sleep(100); await shot(p, name + '-3b-swap'); await click(p, 'Заменить'); await sleep(100);
  await click(p, 'Оставить как есть'); await sleep(900); await shot(p, name + '-4-coin');
  await sleep(2500);
  const seen = {}; let n = 0, s = '';
  for (let i = 0; i < 900 && s !== 'end'; i++) {
    s = await step(p); seen[s] = (seen[s] || 0) + 1;
    if (s === 'play') { n++; if (n === 2) { await sleep(700); await p.evaluate(() => document.querySelector('.hand .card:nth-child(1)')?.click()); await sleep(100); await shot(p, name + '-5-select'); await p.evaluate(() => document.querySelector('.hand .selected')?.click()); } if (n === 6 || n === 9) { await sleep(600); await shot(p, `${name}-6-battle${n}`); } }
    if (s === 'round') await shot(p, name + '-7-next');
    const o = await over(p); if (o.sw > 0 || o.handBottom > 2 || o.cut) errors.push(name + ' не помещается ' + JSON.stringify(o));
    await sleep(s === 'wait' ? 250 : 350);
  }
  console.log(name, seen, s); await sleep(300); await shot(p, name + '-8-end');
  await click(p, 'Ещё партию'); await sleep(300); console.log(name, 'после:', await p.$eval('.round', (e) => e.textContent));
  await p.close();
}

// ---- Двое ----
if (PART === 'all' || PART === 'duo') {
const A = await page(PHONE), B = await page(PC);
async function reg(p, nm, em) { await p.bringToFront(); await sleep(200); await p.evaluate(() => [...document.querySelectorAll('.tab')][1].click()); await p.type('input[type=text]', nm); await p.$eval('input[type=email]', (e) => { e.value = ''; }); await p.type('input[type=email]', em); await p.type('input[type=password]', 'secret1'); await p.click('button[type=submit]'); await sleep(500); }
await A.goto(BASE); await reg(A, 'Макс', 'a@x.ru'); await click(A, 'Создать игру'); await sleep(500); await shot(A, 'duo-1-lobby');
const code = await A.$eval('.big-code', (e) => e.textContent);
await B.goto(BASE + '#/join/' + code); await sleep(400); console.log('приглашение:', await B.$eval('.info', (e) => e.textContent)); await reg(B, 'Друг', 'b@x.ru'); await sleep(900);
console.log('B:', await B.$eval('.round', (e) => e.textContent), 'A:', await A.$eval('.round', (e) => e.textContent));
await A.evaluate(() => document.querySelectorAll('.leader')[5].click()); await B.evaluate(() => document.querySelectorAll('.leader')[0].click()); await sleep(100);
// оба жмут «Готов» одновременно: проверка гонки
await Promise.all([click(A, 'Готов', '.go'), click(B, 'Готов', '.go')]); await sleep(1200);
console.log('после готов:', await A.$eval('.round', (e) => e.textContent), '|', await B.$eval('.round', (e) => e.textContent));
await Promise.all([click(A, 'Оставить'), click(B, 'Оставить')]); await sleep(3000);
let sA = '', sB = '', k = 0;
for (let i = 0; i < 500 && !(sA === 'end' && sB === 'end'); i++) { sA = await step(A); await sleep(150); sB = await step(B); await sleep(200); if (++k === 24) { await A.bringToFront(); await shot(A, 'duo-2-a'); await B.bringToFront(); await shot(B, 'duo-2-b'); } }
await sleep(1200);
const res = async (p) => p.$$eval('.score-table tbody tr', (t) => t.map((x) => x.textContent)); console.log('A', await res(A), 'B', await res(B), sA, sB);
await Promise.all([click(A, 'Ещё партию'), click(B, 'Ещё партию')]); await sleep(900);
console.log('ещё:', await A.$eval('.round', (e) => e.textContent), '|', await B.$eval('.round', (e) => e.textContent));
await A.goto(BASE + '#/'); await A.reload(); await sleep(600); await shot(A, 'duo-3-home');
}
console.log('ошибки:', errors.length, [...new Set(errors)].slice(0, 8));
await b.close();
