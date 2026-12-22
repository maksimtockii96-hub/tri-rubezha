import * as R from './rules.js';
import { botAction } from './bot.js';
import { createBackend } from './net.js';
import { injectArt } from './art.js';
import { icon } from './icons.js';
import { sfx, play, isMuted, setMuted, isMusicOn, setMusic, musicVolume, setMusicVolume, wantMusic } from './sound.js';
import { chat } from './chat.js';

injectArt();
const BUILD = typeof __BUILD__ !== 'undefined' ? __BUILD__ : 'dev';
const api = createBackend();
const $app = document.getElementById('app');
const BOT_ID = 'bot', BOT_NAME = 'Бот Ермолай';

let user = null;
let game = null;          // строка из таблицы games или партия с ботом
let seat = 0;
let selected = null;      // карта, выбранная в руке
let busy = false;
let unsub = null, pollTimer = null, botTimer = null;
let flash = '', flashTimer = null;
let recovery = false;
let modal = null;         // {type, ...}
let dismissedEnd = null, dismissedPeek = null;
let banner = null;        // {text, until}
let reveal = null;        // карта, которую только что сыграл соперник
let fresh = new Set();    // карты, появившиеся на столе последним действием
let unread = 0, typingUntil = 0, typingTimer = null;
let turnKey = null, turnSince = 0, tickTimer = null, tickHi = false;
let endAt = 0;           // итоги раунда показываем не сразу, чтобы был виден последний ход
let hold = null;          // пока карты догорают, стол не перерисовываем
const TICK_AFTER = 60;    // секунд до начала тиканья
const isBot = () => !!game && game.id === BOT_ID;
const myId = () => (user ? user.id : 'me');

// ---------- DOM ----------
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'text') el.textContent = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) {
    if (kid === null || kid === undefined || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}
function mount(...nodes) {
  const inGame = !!(nodes[0] && nodes[0].classList.contains('game'));
  document.body.classList.toggle('in-game', inGame);
  // Прокрутка и фокус переживают перерисовку
  const keep = [...$app.querySelectorAll('[data-scroll]')].map((e) => [e.dataset.scroll, e.scrollTop, e.scrollLeft]);
  $app.replaceChildren(...nodes);
  for (const [k, t, l] of keep) { const e = $app.querySelector(`[data-scroll="${k}"]`); if (e) { e.scrollTop = t; e.scrollLeft = l; } }
}
function toast(msg) {
  flash = msg; clearTimeout(flashTimer);
  flashTimer = setTimeout(() => { flash = ''; render(); }, 3500);
  render();
}
const overlays = () => [flash ? h('div', { class: 'toast', role: 'status' }, flash) : null, modalView()];
const iconBtn = (name, title, onclick, cls = '', extra = null) => h('button', { class: 'icon-btn ' + cls, title, 'aria-label': title, onclick }, icon(name), extra);
const closeModal = () => { modal = null; render(); };
const openModal = (m) => { modal = m; render(); };

// ---------- Экраны входа ----------
function renderAuth(mode = 'login', note = '') {
  authMode = mode;
  let email = localStorage.getItem('lastEmail') || '';
  const err = h('div', { class: 'err' });
  const info = h('div', { class: 'info' }, note);
  const emailIn = h('input', { type: 'email', placeholder: 'Почта', autocomplete: 'email', value: email, required: true });
  const passIn = h('input', { type: 'password', placeholder: mode === 'register' ? 'Пароль (от 6 символов)' : 'Пароль', autocomplete: mode === 'register' ? 'new-password' : 'current-password', required: true, minlength: 6 });
  const nameIn = h('input', { type: 'text', placeholder: 'Имя в игре', maxlength: 20, required: true, autocomplete: 'nickname' });
  const btn = h('button', { class: 'btn primary', type: 'submit' }, mode === 'register' ? 'Зарегистрироваться' : mode === 'reset' ? 'Прислать ссылку' : 'Войти');

  const form = h('form', {
    class: 'auth-form',
    onsubmit: async (e) => {
      e.preventDefault();
      err.textContent = ''; btn.disabled = true;
      const em = emailIn.value.trim();
      localStorage.setItem('lastEmail', em);
      try {
        if (mode === 'register') {
          const r = await api.signUp(em, passIn.value, nameIn.value.trim());
          if (r.demoAutoLogin) { await api.signIn(em, passIn.value); return; }
          if (r.needConfirm) {
            renderConfirmSent(em);
            return;
          }
        } else if (mode === 'reset') {
          await api.resetPassword(em);
          renderAuth('login', 'Если такая почта зарегистрирована, на неё пришла ссылка для смены пароля.');
          return;
        } else {
          await api.signIn(em, passIn.value);
        }
      } catch (ex) { err.textContent = ex.message; }
      btn.disabled = false;
    },
  },
  mode === 'register' ? nameIn : null,
  emailIn,
  mode !== 'reset' ? passIn : null,
  btn, err);

  const tabs = h('div', { class: 'tabs' },
    h('button', { class: 'tab' + (mode === 'login' ? ' on' : ''), onclick: () => renderAuth('login') }, 'Вход'),
    h('button', { class: 'tab' + (mode === 'register' ? ' on' : ''), onclick: () => renderAuth('register') }, 'Регистрация'),
  );
  mount(h('div', { class: 'screen center start' },
    logo(),
    h('button', { class: 'btn primary big bot-btn', onclick: () => { location.hash = '#/bot'; } }, 'Сыграть с ботом'),
    h('div', { class: 'hint small' }, 'Без входа, прямо сейчас. А чтобы играть с другом, войдите:'),
    h('div', { class: 'panel' }, tabs, info, form,
      mode === 'login' ? h('button', { class: 'link', onclick: () => renderAuth('reset') }, 'Забыли пароль?') : null,
      api.kind === 'supabase' && mode === 'login' ? h('div', { class: 'small' }, 'Почта и пароль те же, что в «Следах древних».') : null,
      api.kind === 'demo' ? h('div', { class: 'hint small' }, 'Демо-режим: данные хранятся только в этом браузере.') : null,
    ),
    h('button', { class: 'link', onclick: () => { openModal({ type: 'rules' }); } }, 'Правила игры'),
    ...overlays(),
  ));
}

function renderConfirmSent(email) {
  const msg = h('div', { class: 'info' });
  mount(h('div', { class: 'screen center' }, logo(), h('div', { class: 'panel' },
    h('h2', null, 'Проверьте почту'),
    h('p', null, 'Мы отправили письмо на ', h('b', null, email), '. Откройте ссылку из письма, чтобы подтвердить почту. После этого вы войдёте автоматически, либо войдите здесь по паролю.'),
    h('p', { class: 'small' }, 'Письма нет? Загляните в «Спам». Письмо приходит от Supabase.'),
    msg,
    h('button', { class: 'btn', onclick: async (e) => {
      e.target.disabled = true;
      try { await api.resend(email); msg.textContent = 'Письмо отправлено ещё раз.'; } catch (ex) { msg.textContent = ex.message; }
      setTimeout(() => { e.target.disabled = false; }, 30000);
    } }, 'Отправить ещё раз'),
    h('button', { class: 'btn primary', onclick: () => renderAuth('login') }, 'Ко входу'),
  )));
}

function renderNewPassword() {
  const pass = h('input', { type: 'password', placeholder: 'Новый пароль (от 6 символов)', minlength: 6, required: true, autocomplete: 'new-password' });
  const err = h('div', { class: 'err' });
  mount(h('div', { class: 'screen center' }, logo(), h('div', { class: 'panel' },
    h('h2', null, 'Новый пароль'),
    h('form', { class: 'auth-form', onsubmit: async (e) => {
      e.preventDefault();
      try { await api.updatePassword(pass.value); recovery = false; toast('Пароль изменён'); route(); } catch (ex) { err.textContent = ex.message; }
    } }, pass, h('button', { class: 'btn primary' }, 'Сохранить'), err),
  )));
}

function logo() {
  return h('div', { class: 'logo' },
    h('div', { class: 'logo-cards' }, ['bear', 'veleslava', 'firebird'].map((k) => h('div', { class: 'pic pic-' + k }))),
    h('h1', null, 'Три рубежа'),
    h('div', { class: 'tagline' }, 'Карточная битва на двоих. Держи мечи, стрелков и машины, выиграй два раунда.'),
  );
}

// ---------- Карты ----------
const KIND = { horn: 'horn', decoy: 'decoy', burn: 'burn', brew: 'brew', frost: 'frost', fog: 'fog', rain: 'rain', clear: 'clear' };
const mainAb = (c) => (c.type === 'special' ? KIND[c.kind] : c.ab.find((a) => a !== 'hero') || null);
const rowIcons = (c) => c.rows.map((r) => icon(R.ROWS[r].key));

// size: hand | field | tile | big
function cardEl(c, o = {}) {
  const hero = c.ab.includes('hero'), ab = mainAb(c);
  const p = o.power ?? c.power;
  const mod = o.power === undefined || hero || p === c.power ? '' : p > c.power ? ' up' : ' down';
  return h('div', {
    class: ['card', o.size === 'hand' ? 'inhand' : o.size || 'field', hero ? 'hero' : '', c.type === 'special' ? 'special' : '', o.cls || ''].join(' '),
    'data-id': o.id, title: o.size === 'big' ? null : c.name, onclick: o.onclick,
    onmouseenter: o.hover ? () => showPreview(c, o.power) : null,
  },
  h('div', { class: 'pic pic-' + c.key }),
  c.type === 'unit' ? h('span', { class: 'pw' + mod }, String(p)) : null,
  o.size !== 'field' && c.type === 'unit' ? h('span', { class: 'ri' }, rowIcons(c)) : null,
  ab ? h('span', { class: 'ab ab-' + ab }, icon(ab)) : null,
  o.size === 'big' || o.size === 'tile' || o.size === 'hand' ? h('span', { class: 'nm' }, c.name) : null,
  );
}
function abilityRows(c) {
  const list = c.type === 'special' ? [[KIND[c.kind], R.SPECIALS[c.kind]]] : c.ab.map((a) => [a, R.ABILITIES[a]]);
  return list.map(([k, [n, t]]) => h('p', { class: 'ab-row' }, h('span', { class: 'ab ab-' + k }, icon(k)), h('span', null, h('b', null, n + '. '), t)));
}
function cardInfo(c, power) {
  return [
    cardEl(c, { size: 'big', power }),
    h('h2', null, c.name),
    c.type === 'unit' ? h('p', { class: 'meta' }, `${c.rows.map((r) => R.ROWS[r].name).join(' или ')}, сила ${c.power}`, power !== undefined && power !== c.power ? `, сейчас ${power}` : '') : h('p', { class: 'meta' }, 'Особая карта'),
    ...abilityRows(c),
    c.text ? h('p', { class: 'flavor' }, c.text) : null,
  ];
}
function showPreview(c, power) {
  const box = document.querySelector('.preview');
  if (box && box.offsetParent) box.replaceChildren(...cardInfo(c, power).filter(Boolean));
}

// ---------- Главная ----------
async function renderHome() {
  stopGame();
  wantMusic(false);
  const list = h('div', { class: 'games' }, h('div', { class: 'hint' }, 'Загрузка…'));
  const codeIn = h('input', { type: 'text', placeholder: 'Код комнаты', maxlength: 6, autocapitalize: 'characters', class: 'code-in' });
  const err = h('div', { class: 'err' });
  mount(h('div', { class: 'screen' },
    h('header', { class: 'topbar' },
      h('div', { class: 'brand' }, icon('emblem'), 'Три рубежа'),
      h('div', { class: 'who' }, user.name, ' ', h('button', { class: 'link', onclick: () => api.signOut() }, 'Выйти')),
    ),
    h('div', { class: 'panel' },
      h('button', { class: 'btn primary big', onclick: createGame }, 'Создать игру с другом'),
      h('form', { class: 'join-row', onsubmit: async (e) => {
        e.preventDefault(); err.textContent = '';
        if (!codeIn.value.trim()) return;
        try { const g = await api.joinGame(codeIn.value, user.name); location.hash = '#/game/' + g.id; } catch (ex) { err.textContent = ex.message; }
      } }, codeIn, h('button', { class: 'btn' }, 'Войти по коду')),
      err,
      h('button', { class: 'btn', onclick: () => { location.hash = '#/bot'; } }, 'Сыграть с ботом'),
    ),
    h('h3', null, 'Мои партии'), list,
    h('button', { class: 'link', onclick: () => openModal({ type: 'rules' }) }, 'Правила игры'),
    ...overlays(),
  ));
  try {
    const games = await api.listGames();
    list.replaceChildren(...(games.length ? games.map(gameItem) : [h('div', { class: 'hint' }, 'Пока нет партий. Создайте игру и отправьте другу ссылку.')]));
  } catch (ex) { list.replaceChildren(h('div', { class: 'err' }, ex.message)); }
}

function gameItem(g) {
  const s = seatOf(g), st = g.state;
  const opp = s === 0 ? g.guest_name : g.host_name;
  let status = '', cls = '';
  if (!g.guest) status = `Ждём соперника, код ${g.code}`;
  else if (st.phase === 'build') { status = st.ready[s] ? 'Соперник собирает колоду' : 'Собери колоду'; cls = st.ready[s] ? '' : 'mine'; }
  else if (st.phase === 'prep') { status = st.ready[s] ? 'Соперник смотрит карты' : 'Посмотри свои карты'; cls = st.ready[s] ? '' : 'mine'; }
  else if (st.phase === 'battle') { status = st.turn === s ? 'Твой ход' : 'Ход соперника'; cls = st.turn === s ? 'mine' : ''; }
  else if (st.phase === 'roundEnd') status = `Раунд ${st.round} окончен`;
  else if (st.phase === 'matchEnd') status = 'Партия окончена';
  else status = 'Начинаем…';
  let armed = false;
  const del = h('button', { class: 'del', title: 'Удалить партию', onclick: async (e) => {
    e.stopPropagation();
    if (!armed) { armed = true; del.textContent = 'Удалить?'; del.classList.add('armed'); setTimeout(() => { armed = false; del.textContent = '✕'; del.classList.remove('armed'); }, 3000); return; }
    try { await api.deleteGame(g.id); renderHome(); } catch (ex) { toast(ex.message); }
  } }, '✕');
  return h('div', { class: 'game-item ' + cls, onclick: () => { location.hash = '#/game/' + g.id; } },
    h('div', { class: 'gi-main' }, h('div', { class: 'gi-opp' }, opp ? 'против ' + opp : 'Новая комната'), h('div', { class: 'gi-status' }, status)),
    h('div', { class: 'gi-score' }, st.wins ? `${st.wins[s]} : ${st.wins[1 - s]}` : ''), del);
}
async function createGame() {
  try { const g = await api.createGame(user.name, { game: 'rubezhi', phase: 'waiting' }); location.hash = '#/game/' + g.id; } catch (ex) { toast(ex.message); }
}

// ---------- Партия: загрузка и синхронизация ----------
function seatOf(g) { return g.id === BOT_ID || g.host === myId() ? 0 : 1; }

function stopGame() {
  if (unsub) { unsub(); unsub = null; }
  clearInterval(pollTimer); pollTimer = null; clearTimeout(botTimer); botTimer = null;
  game = null; selected = null; endAt = 0; unread = 0; turnKey = null; typingUntil = 0; reveal = null; banner = null; hold = null; fresh = new Set(); busy = false;
  chat.setTyping(null); chat.hide(); chat.reset();
  document.title = 'Три рубежа';
}

const BOT_KEY = 'rubezhi-bot-game-2';
function openBot() {
  if (isBot()) return render();
  stopGame();
  let g = null;
  try { g = JSON.parse(localStorage.getItem(BOT_KEY)); } catch { /* начнём заново */ }
  if (!g || !g.state || g.state.game !== 'rubezhi') g = { id: BOT_ID, host: 'me', guest: BOT_ID, host_name: 'Ты', guest_name: BOT_NAME, state: R.newMatch(null), version: 1 };
  setGame(g);
}
const saveBot = (g) => { try { localStorage.setItem(BOT_KEY, JSON.stringify(g)); } catch { /* без сохранения */ } };
function scheduleBot() {
  clearTimeout(botTimer);
  if (!isBot() || hold) return;
  const st = game.state;
  const waits = st.phase === 'build' || st.phase === 'prep' ? !st.ready[1] : st.phase === 'battle' && st.turn === 1;
  if (!waits) return;
  const pause = st.phase !== 'battle' ? 500 : st.pending ? 1200 : 1500 + Math.random() * 900;
  botTimer = setTimeout(() => {
    if (!isBot() || busy) return;
    const a = botAction(game.state, 1);
    if (a) { const g = { ...game, state: R.applyAction(game.state, 1, a), version: game.version + 1 }; saveBot(g); setGame(g); }
  }, pause);
}

async function openGame(id) {
  if (game && game.id === id) return render();
  stopGame();
  mount(h('div', { class: 'screen center' }, h('div', { class: 'hint' }, 'Загрузка партии…')));
  try {
    const g = await api.getGame(id);
    if (!g) { location.hash = '#/'; toast('Партия не найдена'); return; }
    if (g.state.game !== 'rubezhi') { location.hash = '#/'; toast('Эта комната из другой игры'); return; }
    unsub = api.subscribe(id, (row) => setGame(row), onMessage, onTyping);
    const sub = unsub;
    chat.init(user.id,
      (text, replyTo) => api.sendMessage(g.id, user.name, text, replyTo).then((m) => { sfx.sent(); chat.add(m); }),
      (mid, emoji) => api.toggleReaction(mid, emoji),
      () => sub.typing && sub.typing(user.id));
    chat.reset();
    setGame(g);
    loadMessages(false);
    pollTimer = setInterval(refresh, 8000);
  } catch (ex) { location.hash = '#/'; toast(ex.message); }
}
async function refresh() {
  if (!game || busy || isBot()) return;
  try { const g = await api.getGame(game.id); if (g && game && g.id === game.id) setGame(g); } catch { /* тихо */ }
  loadMessages(true);
}

function setGame(row) {
  if (!row || busy) return;
  if (game && row.id === game.id && row.version < game.version) return;
  if (game && row.id === game.id && row.version === game.version && row.guest === game.guest) return;
  const prev = game && game.id === row.id ? game : null;
  game = row; seat = seatOf(row);
  // Соперник пришёл: открываем сбор колоды
  if (row.guest && row.state.phase === 'waiting') { if (prev && !prev.guest && seat === 0) sfx.join(); commit((s) => (s.phase === 'waiting' ? R.newMatch(null) : s)); return; }
  afterChange(prev, row);
}

function afterChange(prev, row) {
  if (prev && !prev.guest && row.guest && seat === 0) sfx.join();
  syncTurnClock();
  const st = row.state;
  if (selected !== null && !(st.hands && st.hands[seat].includes(selected))) selected = null;
  document.title = (st.phase === 'battle' && st.turn === seat ? '● Твой ход: ' : '') + 'Три рубежа';
  react(prev && prev.state, st);
  if (!hold) { render(); scheduleBot(); }
}

// Сохранить новое состояние. make получает свежее состояние; при одновременных действиях повторяем поверх нового.
async function commit(make) {
  if (busy) return;
  const id = game.id;
  if (isBot()) { let s; try { s = make(game.state); } catch (ex) { return toast(ex.message); } const g = { ...game, state: s, version: game.version + 1 }; saveBot(g); setGame(g); return; }
  busy = true;
  let base = game, row = null, fail = null, shown = false;
  for (let i = 0; i < 5; i++) {
    let next;
    try { next = make(base.state); } catch (ex) { fail = ex; break; }
    if (!shown) { shown = true; const opt = { ...base, state: next }; const before = game; game = opt; afterChange(before, opt); }
    try { row = await api.saveState(id, next, base.version); break; } catch (ex) {
      if (!ex.conflict) { fail = ex; break; }
      try { base = await api.getGame(id); } catch (e2) { fail = e2; break; }
      if (!base) { fail = new Error('Партия удалена'); break; }
    }
  }
  busy = false;
  if (!game || game.id !== id) return;
  if (row) {
    const clean = JSON.stringify(row.state) === JSON.stringify(game.state);
    const before = game; game = row;
    if (clean) { if (!hold) render(); } else afterChange(before, row);
  } else {
    if (base) { game = { ...base }; syncTurnClock(); }
    if (fail) toast(fail.message); else render();
    refresh();
  }
}
const act = (action) => { selected = null; commit((s) => R.applyAction(s, seat, action)); };

// ---------- Звуки и показ чужого хода ----------
const ROW_SOUND = ['melee', 'ranged', 'siege'];
function react(prev, next) {
  if (!prev || !next.lives) return;
  if (prev.phase === 'build' && next.phase === 'prep') sfx.shuffle();
  if (!next.ev || (prev.evN || 0) === next.ev.n) return;
  const ev = next.ev, mine = ev.seat === seat;
  const before = new Set((prev.side || []).flatMap((x) => x.rows.flatMap((r) => r.cards)));
  fresh = new Set(next.side.flatMap((x) => x.rows.flatMap((r) => r.cards)).filter((x) => !before.has(x)));
  let t = 0;
  const say = (n, step = .4, v) => { play(n, t, v); t += step; };
  let burnt = [];
  for (const e of ev.items) {
    if (e.t === 'unit') { play('card', t); say(ROW_SOUND[e.row], .45); }
    else if (e.t === 'hero') { play('card', t); say('hero', .6); }
    else if (e.t === 'spy') { play('card', t); say('spy', .6); }
    else if (e.t === 'muster') say('muster', .5);
    else if (e.t === 'burn') { say('burn', .9); burnt = burnt.concat(e.ids); }
    else if (e.t === 'weather') say(e.kind, .7);
    else if (e.t === 'horn') say('horn', .7);
    else if (e.t === 'brew') { play('medic', t); t += .3; }
    else if (e.t === 'beast') say('beast', .3);
    else if (e.t === 'spirit') say('medic', .4);
    else if (e.t === 'decoy') say('decoy', .4);
    else if (e.t === 'leader') say('leader', .6);
    else if (e.t === 'pass') say('pass', .4);
    else if (e.t === 'end') { if (next.phase === 'matchEnd') say(next.winner === seat ? 'victory' : 'defeat', 1); else say(e.winner === seat ? 'win' : 'lose', 1); }
    else if (e.t === 'start') { say('start', 1); showBanner(e.first === seat ? 'Ты ходишь первым' : `Первым ходит ${oppName()}`, 2200); }
  }
  if (ev.what.type === 'revive') play('medic', .1);
  if (!mine) {
    const w = ev.what;
    if (w.type === 'play' || w.type === 'revive') showReveal({ card: R.cardByKey(w.key), note: w.type === 'revive' ? 'возвращён лекарем' : '' });
    else if (w.type === 'leader') showReveal({ leader: R.leaderByKey(w.key) });
    else if (w.type === 'pass' && next.phase === 'battle') showBanner(`${oppName()} пасует`, 1800);
  }
  if (prev.phase === 'battle' && next.phase !== 'battle') { endAt = Date.now() + 2300; setTimeout(render, 2330); }
  const myTurn = next.phase === 'battle' && next.turn === seat, was = prev.phase === 'battle' && prev.turn === seat;
  if (myTurn && !was && !next.passed[1 - seat]) { play('turn', t + .15); if (navigator.vibrate) { try { navigator.vibrate(50); } catch { /* нет */ } } }
  // Сгоревшие карты догорают на старом столе, потом рисуем новый
  const els = burnt.map((id) => document.querySelector(`.field [data-id="${id}"]`)).filter(Boolean);
  if (els.length) {
    els.forEach((e) => e.classList.add('burning'));
    clearTimeout(hold);
    hold = setTimeout(() => { hold = null; render(); scheduleBot(); }, 1000);
  }
}
function showBanner(text, ms) { banner = { text, until: Date.now() + ms }; setTimeout(render, ms + 30); }
function showReveal(r) { const x = { ...r, until: Date.now() + 1900 }; reveal = x; setTimeout(() => { if (reveal === x) { reveal = null; render(); } }, 1930); }

// ---------- Часы хода ----------
const fmtClock = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const elapsed = () => Math.max(0, Math.floor((Date.now() - turnSince) / 1000));
function syncTurnClock() {
  const st = game && game.state;
  if (!st || st.phase !== 'battle' || isBot()) { turnKey = null; return; }
  const key = [game.id, st.matchNo, st.round, st.turn, st.turnAt].join(':');
  if (key !== turnKey) { turnSince = turnKey === null ? Math.min(Date.now(), st.turnAt) : Date.now(); turnKey = key; }
}
setInterval(() => {
  const e = document.querySelector('.timer');
  if (!e || turnKey === null) return;
  e.textContent = fmtClock(elapsed()); e.classList.toggle('late', elapsed() >= TICK_AFTER);
}, 500);
function scheduleTick() {
  clearTimeout(tickTimer);
  const st = game && game.state;
  if (!st || st.phase !== 'battle' || st.turn !== seat || turnKey === null || elapsed() < TICK_AFTER) { tickTimer = setTimeout(scheduleTick, 1000); return; }
  tickHi = !tickHi; sfx.tick(tickHi);
  tickTimer = setTimeout(scheduleTick, Math.max(300, 1000 - (elapsed() - TICK_AFTER) * 15));
}
scheduleTick();

// ---------- Чат ----------
function onTyping(p) {
  if (!game || !p || p.author === myId()) return;
  const was = Date.now() < typingUntil;
  typingUntil = Date.now() + 3500; chat.setTyping(oppName());
  clearTimeout(typingTimer);
  typingTimer = setTimeout(() => { typingUntil = 0; chat.setTyping(null); render(); }, 3600);
  if (!was) render();
}
function onMessage(m, isUpdate) {
  if (!game || m.game_id !== game.id) return;
  if (isUpdate) return chat.update(m);
  const isNew = chat.add(m);
  if (!isNew || m.author === myId()) return;
  typingUntil = 0; chat.setTyping(null); sfx.msg();
  if (!chat.open) { unread++; render(); }
}
chat.onHide = () => render();
async function loadMessages(silent) {
  if (!game || isBot()) return;
  try {
    const ms = await api.listMessages(game.id);
    ms.forEach((m) => { if (chat.add(m) && silent && m.author !== myId() && !chat.open) { unread++; sfx.msg(); render(); } });
    if (!ms.length) chat.setEmptyHint('Здесь можно переписываться во время игры.');
  } catch { if (!silent) chat.setEmptyHint('Чат сейчас недоступен.'); }
}

// ---------- Экран партии ----------
const oppName = () => (game && (seat === 0 ? game.guest_name : game.host_name)) || 'Соперник';
const myName = () => (game && (seat === 0 ? game.host_name : game.guest_name)) || (user && user.name) || 'Ты';
const goBack = () => { location.hash = user ? '#/' : '#/start'; };

function topbar(title) {
  return h('header', { class: 'topbar game-top' },
    iconBtn('back', 'Выйти из партии', goBack),
    h('div', { class: 'round' }, title),
    h('div', { class: 'top-btns' },
      isBot() || !game.guest ? null : iconBtn('chat', 'Чат', () => { unread = 0; chat.show(); render(); }, 'chat-btn', [
        unread ? h('span', { class: 'badge' }, String(unread)) : null,
        Date.now() < typingUntil && !chat.open ? h('span', { class: 'typing-dots' }, h('i'), h('i'), h('i')) : null]),
      iconBtn(isMuted() && !isMusicOn() ? 'mute' : 'sound', 'Звук и музыка', () => openModal({ type: 'sound' })),
      h('button', { class: 'icon-btn', title: 'Правила', 'aria-label': 'Правила', onclick: () => openModal({ type: 'rules' }) }, '?')));
}

function renderGame() {
  const st = game.state;
  wantMusic(!!game.guest && st.phase !== 'waiting');
  if (!game.guest || st.phase === 'waiting') return renderLobby();
  if (st.phase === 'build') return renderBuild();
  if (st.phase === 'prep') return renderPrep();
  renderBattle();
}

function renderLobby() {
  const link = location.href.split('#')[0] + '#/join/' + game.code;
  mount(h('div', { class: 'screen' }, topbar('Комната'),
    h('div', { class: 'panel center-text' },
      h('div', { class: 'small' }, 'Код комнаты'), h('div', { class: 'big-code' }, game.code),
      h('p', null, game.guest ? 'Соперник подключился, начинаем…' : 'Отправь другу ссылку или код. Как только он зайдёт, вы оба начнёте собирать колоды.'),
      h('div', { class: 'link-box' }, link),
      h('button', { class: 'btn primary', onclick: () => share(link) }, navigator.share ? 'Поделиться ссылкой' : 'Скопировать ссылку')),
    ...overlays()));
}

// ---------- Сбор колоды ----------
const DECK_KEY = 'rubezhi-deck-2';
const READY_DECK = { leader: null, n: { veleslava: 1, torvin: 1, bear: 1, agneya: 1, sinitsa: 1, jester: 1, prince: 1, clerk: 1, healer: 2, lynx: 3, archers: 3, thrower: 2, crows: 3, drummer: 1, engineer: 1, ola: 1, firebird: 1, bannerman: 1, skiers: 1, smith: 1, horn: 2, decoy: 2, burn: 1, frost: 1, fog: 1, rain: 1, clear: 1 } };
let draft = null, tab = 'all', lastPicked = null;
function loadDraft() {
  if (draft) return draft;
  try { draft = JSON.parse(localStorage.getItem(DECK_KEY)); } catch { /* возьмём готовую */ }
  if (!draft || !draft.n) draft = structuredClone(READY_DECK);
  for (const k of Object.keys(draft.n)) { const c = R.cardByKey(k); if (!c || c.token) delete draft.n[k]; else draft.n[k] = Math.max(0, Math.min(c.count, draft.n[k])); }
  if (!R.leaderByKey(draft.leader)) draft.leader = null;
  return draft;
}
function saveDraft() { try { localStorage.setItem(DECK_KEY, JSON.stringify(draft)); } catch { /* не страшно */ } render(); }
function draftIds() {
  const left = { ...draft.n };
  return R.poolIds(seat).filter((id) => { const k = R.baseCard(id).key; if (!left[k]) return false; left[k]--; return true; });
}
const TABS = [['all', 'Все', () => true], ['m', 'Мечи', (c) => c.rows.includes(0)], ['r', 'Стрелки', (c) => c.rows.includes(1)], ['s', 'Машины', (c) => c.rows.includes(2)], ['h', 'Герои', (c) => c.ab.includes('hero')], ['x', 'Особые', (c) => c.type === 'special']];
function randomDraft() {
  const ids = R.shuffle(R.poolIds(seat));
  const pick = [...ids.filter((x) => R.baseCard(x).type === 'unit').slice(0, 24), ...ids.filter((x) => R.baseCard(x).type === 'special').slice(0, 8)];
  draft.n = {}; pick.forEach((x) => { const k = R.baseCard(x).key; draft.n[k] = (draft.n[k] || 0) + 1; });
  draft.leader = R.LEADERS[Math.floor(Math.random() * R.LEADERS.length)].key;
  saveDraft();
}
function leaderEl(l, on, onclick) {
  return h('button', { class: 'leader' + (on ? ' on' : ''), onclick, 'aria-pressed': on ? 'true' : 'false' },
    h('div', { class: 'pic pic-l-' + l.key }), h('b', null, l.name), h('span', null, l.text));
}

function renderBuild() {
  const st = game.state, mine = st.ready[seat], opp = st.ready[1 - seat];
  loadDraft();
  const ids = draftIds(), d = R.deckStats(ids);
  const problem = R.deckProblem(ids) || (draft.leader ? '' : 'Выбери вождя');
  const f = TABS.find((x) => x[0] === tab)[2];
  if (mine) {
    const l = R.leaderByKey(st.leaders[seat]);
    return mount(h('div', { class: 'screen build' }, topbar('Подготовка'),
      h('div', { class: 'panel center-text' }, h('div', { class: 'pic wait-pic pic-l-' + l.key }), h('h2', null, 'Ты готов'),
        h('p', null, `${oppName()} ещё собирает колоду. Карты раздадим, как только оба будут готовы.`),
        h('button', { class: 'btn', onclick: () => act({ type: 'unready' }) }, 'Поменять колоду')), ...overlays()));
  }
  const step = (c, by) => { const n = (draft.n[c.key] || 0) + by; if (n < 0 || n > c.count) return; draft.n[c.key] = n; lastPicked = c.key; play('card', 0, .35); saveDraft(); };
  const meter = (label, val, limit, ok) => h('div', { class: 'meter' + (ok ? ' ok' : ' bad') }, h('b', null, String(val)), h('span', null, label), h('small', null, limit));
  mount(h('div', { class: 'screen build' }, topbar('Собери колоду'),
    h('div', { class: 'build-scroll', 'data-scroll': 'build' },
      h('div', { class: 'sec-head' }, h('h3', null, 'Вождь'), h('span', null, 'Его способность можно применить раз за партию')),
      h('div', { class: 'leaders', 'data-scroll': 'leaders' }, R.LEADERS.map((l) => leaderEl(l, draft.leader === l.key, () => { draft.leader = l.key; play('card', 0, .35); saveDraft(); }))),
      h('div', { class: 'sec-head' }, h('h3', null, 'Карты'), h('span', null, 'Набор у вас с соперником одинаковый. Нажми на карту, чтобы рассмотреть')),
      h('div', { class: 'tabs2' }, TABS.map(([k, n]) => h('button', { class: k === tab ? 'on' : '', onclick: () => { tab = k; render(); } }, n))),
      h('div', { class: 'pool' }, R.CARDS.filter(f).map((c) => {
        const n = draft.n[c.key] || 0;
        return h('div', { class: 'pool-item' + (n ? '' : ' off') },
          cardEl(c, { size: 'tile', onclick: () => openModal({ type: 'card', card: c }) }),
          h('div', { class: 'stepper' },
            h('button', { 'aria-label': `Убрать: ${c.name}`, disabled: !n, onclick: () => step(c, -1) }, '−'),
            h('span', null, `${n} из ${c.count}`),
            h('button', { 'aria-label': `Добавить: ${c.name}`, disabled: n >= c.count, onclick: () => step(c, 1) }, '+')));
      }))),
    h('div', { class: 'build-bar' },
      h('div', { class: 'meters' },
        meter('бойцы', d.units, `не меньше ${R.MIN_UNITS}`, d.units >= R.MIN_UNITS),
        meter('особые', d.specials, `не больше ${R.MAX_SPECIALS}`, d.specials <= R.MAX_SPECIALS),
        h('div', { class: 'meter' }, h('b', null, String(d.power)), h('span', null, 'сила'), h('small', null, `всего карт ${d.total}`))),
      h('div', { class: 'build-tools' },
        h('button', { class: 'btn sm', onclick: () => { draft.n = { ...READY_DECK.n }; saveDraft(); } }, 'Готовая колода'),
        h('button', { class: 'btn sm', onclick: randomDraft }, 'Случайная'),
        h('button', { class: 'btn sm', onclick: () => { draft.n = {}; saveDraft(); } }, 'Очистить')),
      h('button', { class: 'btn primary big go', disabled: !!problem, onclick: () => act({ type: 'deck', leader: draft.leader, cards: draftIds() }) }, problem || (opp ? `Готов! ${oppName()} уже ждёт` : 'Готов')),
    ), ...overlays()));
}

// ---------- Обмен карт перед боем ----------
function renderPrep() {
  const st = game.state, ready = st.ready[seat], left = R.swapsOf(st, seat) - st.swaps[seat];
  mount(h('div', { class: 'screen prep' }, topbar('Твои 10 карт'),
    h('p', { class: 'prep-hint' }, ready ? `Ждём, пока ${oppName()} посмотрит свои карты…` : left ? `Можно заменить ${left === 1 ? 'одну карту' : `${left} карты`}: нажми на карту. Взамен придёт случайная из колоды.` : 'Замены кончились. В бой!'),
    h('div', { class: 'prep-cards' }, st.hands[seat].map((id) => { const c = R.baseCard(id); return cardEl(c, { size: 'tile', id, cls: ready || !left ? 'still' : '', onclick: ready ? null : () => openModal({ type: 'swap', id, card: c }) }); })),
    ready ? null : h('button', { class: 'btn primary big go', onclick: () => act({ type: 'ready' }) }, left ? 'Оставить как есть, в бой' : 'В бой'),
    ...overlays()));
}

// ---------- Бой ----------
function targetsFor(st, id) {
  const t = { rows: new Set(), cards: new Set(), any: false };   // rows: 'сторона:ряд'
  if (id === null || st.turn !== seat || st.pending || busy) return t;
  const c = R.baseCard(id);
  if (c.type === 'unit') { const s = c.ab.includes('spy') ? 1 - seat : seat; c.rows.forEach((r) => t.rows.add(s + ':' + r)); }
  else if (c.kind === 'horn' || c.kind === 'brew') st.side[seat].rows.forEach((r, i) => { if (r.special === null && !r.leaderHorn) t.rows.add(seat + ':' + i); });
  else if (c.kind === 'decoy') st.side[seat].rows.forEach((r) => r.cards.forEach((x) => { if (R.isPlainUnit(R.baseCard(x)) && x % 100 !== 90) t.cards.add(x); }));
  else t.any = true;
  return t;
}

function pbar(st, p) {
  const me = p === seat, l = R.leaderByKey(st.leaders[p]), turn = st.phase === 'battle' && st.turn === p;
  const why = R.leaderProblem(st, p), usable = me && st.phase === 'battle' && turn && !why && !st.pending && !busy;
  const mineP = R.sidePower(st, p), his = R.sidePower(st, 1 - p);
  const spent = !l.passive && st.leaderUsed[p], blocked = R.leaderBlocked(st, p);
  return h('div', { class: 'pbar ' + (me ? 'me' : 'opp') + (turn ? ' turn' : '') },
    h('button', { class: 'lead-btn' + (usable ? ' can' : '') + (spent || blocked ? ' spent' : ''), title: l.name, onclick: () => openModal({ type: 'leader', p }) }, h('div', { class: 'pic pic-l-' + l.key }), blocked ? h('span', { class: 'lock' }, '✕') : null),
    h('div', { class: 'pinfo' },
      h('div', { class: 'pname' }, h('span', null, me ? myName() : oppName()), st.passed[p] ? h('em', null, 'пас') : turn && turnKey ? h('span', { class: 'timer' + (elapsed() >= TICK_AFTER ? ' late' : '') }, fmtClock(elapsed())) : null),
      h('div', { class: 'pcounts' },
        h('span', { title: 'Карт в руке' }, icon('cards'), String(st.hands[p].length)),
        h('span', { title: 'Карт в колоде' }, icon('deck'), String(st.decks[p].length)),
        h('button', { title: 'Сброс', onclick: () => openModal({ type: 'grave', p }) }, icon('grave'), String(st.graves[p].length)))),
    h('div', { class: 'gems', title: 'Осталось жизней: ' + st.lives[p] }, [0, 1].map((i) => h('i', { class: i < st.lives[p] ? 'on' : '' }))),
    h('div', { class: 'total' + (mineP > his ? ' lead' : '') }, String(mineP)));
}

function rowEl(st, p, r, t) {
  const row = st.side[p].rows[r], pw = R.rowPower(st, p, r);
  const isT = t.rows.has(p + ':' + r);
  const put = isT ? () => act({ type: 'play', card: selected, row: r }) : t.any ? () => act({ type: 'play', card: selected }) : null;
  const wk = ['frost', 'fog', 'rain'][r];
  return h('div', { class: ['row', 'r' + r, p === seat ? 'mine' : 'his', pw.weather ? 'w-' + wk : '', isT || t.any ? 'target' : ''].join(' '), onclick: put, title: R.ROWS[r].name },
    h('div', { class: 'rsum' + (pw.total ? '' : ' zero') }, icon(R.ROWS[r].key), h('b', null, String(pw.total))),
    h('div', { class: 'rspecial' + (pw.horn ? ' lit' : '') },
      row.special !== null ? cardEl(R.baseCard(row.special), { hover: true, onclick: put ? null : () => openModal({ type: 'card', card: R.baseCard(row.special) }) }) : row.leaderHorn ? h('div', { class: 'lh', title: 'Удвоено вождём' }, icon('horn')) : icon('horn', 'ghost')),
    h('div', { class: 'rcards' }, row.cards.map((id, i) => {
      const c = R.cardOf(st, id), tgt = t.cards.has(id), x = pw.cards[i];
      return h('div', { class: 'slot' }, cardEl(c, {
        id, power: x.power, hover: true, cls: (fresh.has(id) ? 'fresh ' : '') + (tgt ? 'pick' : ''),
        onclick: tgt ? (e) => { e.stopPropagation(); act({ type: 'play', card: selected, target: id }); } : put ? null : () => openModal({ type: 'card', card: c, power: x.power }),
      }));
    })));
}

function eventText(e, st) {
  const who = e.seat === seat ? 'Ты' : oppName(), w = e.what, me = e.seat === seat;
  const nm = (k) => `«${R.cardByKey(k).name}»`;
  let s = '';
  if (w.type === 'play') s = `${who}: ${nm(w.key)}`;
  else if (w.type === 'revive') s = `${who}: из сброса вернулась карта ${nm(w.key)}`;
  else if (w.type === 'leader') s = `${who}: способность вождя, ${R.leaderByKey(w.key).name}`;
  else if (w.type === 'pass') s = me ? 'Ты пасуешь' : `${who} пасует`;
  else if (w.type === 'start') s = 'Бой начался';
  else if (w.type === 'round') s = 'Новый раунд';
  for (const x of e.items) {
    if (x.t === 'burn') s += x.keys.length ? `. Сгорели: ${x.keys.map((k) => R.cardByKey(k).name).join(', ')}` : '. Сжигать было некого';
    if (x.t === 'draw') s += `. Взято карт: ${x.n}`;
    if (x.t === 'discard') s += `. ${x.seat === seat ? 'Из твоей руки' : 'Из руки соперника'} ушла в сброс карта ${R.baseCard(x.id).name}`;
    if (x.t === 'muster') s += `. Собралось ещё: ${x.n}`;
    if (x.t === 'decoy') s += `. ${nm(x.key)} снова в руке`;
    if (x.t === 'spirit') s += '. Пришёл Дух знаменосца';
    if (x.t === 'beast') s += '. Двоедушник стал Лютым зверем';
    if (x.t === 'banner' && x.n) s += `. ${x.seat === seat ? 'Ты берёшь' : oppName() + ' берёт'} карту за победу в раунде`;
    if (x.t === 'pass' && x.auto) s += `. ${x.seat === seat ? 'У тебя' : 'У соперника'} кончились карты`;
    if (x.t === 'end') s += `. Раунд: ${x.winner === null ? 'ничья' : x.winner === seat ? 'за тобой' : 'за соперником'}`;
  }
  return s;
}

function renderBattle() {
  const st = game.state, opp = 1 - seat;
  const myTurn = st.phase === 'battle' && st.turn === seat;
  const t = targetsFor(st, selected);
  const sel = selected === null ? null : R.baseCard(selected);

  let bar;
  if (sel) {
    const ab = mainAb(sel);
    const desc = ab ? (sel.type === 'special' ? R.SPECIALS[sel.kind] : R.ABILITIES[ab]) : sel.ab.includes('hero') ? R.ABILITIES.hero : ['Боец', 'Без особых способностей, просто крепкий.'];
    const one = t.any ? { type: 'play', card: selected } : t.rows.size === 1 ? { type: 'play', card: selected, row: Number([...t.rows][0].split(':')[1]) } : null;
    const how = !myTurn ? 'Дождись своего хода' : t.any || t.rows.size === 1 ? null : t.rows.size > 1 ? 'Выбери ряд' : t.cards.size ? 'Выбери бойца на столе' : 'Сейчас не сыграть';
    bar = h('div', { class: 'turn-bar sel' }, h('div', { class: 'say' }, h('b', null, sel.name), h('span', null, `${desc[0]}. ${desc[1]}`)),
      one && myTurn ? h('button', { class: 'btn primary', onclick: () => act(one) }, 'Сыграть') : h('div', { class: 'how' }, how));
  } else {
    const last = [...(st.log || [])].reverse().find((e) => e.seat === opp && ['play', 'revive', 'leader', 'pass'].includes(e.what.type));
    const line = st.phase !== 'battle' ? 'Раунд окончен' : busy ? 'Сохраняю ход…' : myTurn ? (st.passed[opp] ? 'Соперник спасовал. Ходи ещё или жми «Пас»' : 'Твой ход: выбери карту') : `Ходит ${oppName()}…`;
    bar = h('div', { class: 'turn-bar' }, h('div', { class: 'say' + (myTurn ? ' mine' : '') }, h('b', null, line), last ? h('span', null, eventText(last, st)) : null),
      iconBtn('log', 'Ход боя', () => openModal({ type: 'log' })),
      h('button', { class: 'btn pass', disabled: !myTurn || busy || !!st.pending, onclick: () => openModal({ type: 'pass' }) }, 'Пас'));
  }

  const n = st.hands[seat].length;
  const hand = h('div', { class: 'hand' + (myTurn ? ' active' : ''), style: `--n:${n}` }, st.hands[seat].map((id) => {
    const c = R.baseCard(id);
    return h('div', { class: 'slot' }, cardEl(c, { size: 'hand', id, hover: true, cls: id === selected ? 'selected' : '', onclick: (e) => { e.stopPropagation(); selected = selected === id ? null : id; render(); } }));
  }));

  const now = Date.now();
  const kinds = st.weather.map((id) => R.baseCard(id));
  const peek = st.peek && st.peek.seat === seat && dismissedPeek !== st.matchNo + ':' + st.peek.n;
  mount(h('div', { class: 'screen game' },
    topbar(`Раунд ${st.round}`),
    pbar(st, opp),
    h('div', { class: 'field' + (t.any ? ' target' : '') },
      [2, 1, 0].map((r) => rowEl(st, opp, r, t)),
      h('div', { class: 'midline' }, kinds.length ? kinds.map((c) => h('button', { onclick: () => openModal({ type: 'card', card: c }) }, icon(c.kind), c.name)) : h('span', null, 'Погода ясная')),
      [0, 1, 2].map((r) => rowEl(st, seat, r, t))),
    pbar(st, seat), bar, hand,
    h('aside', { class: 'preview' }, h('div', { class: 'pic pic-back idle' }), h('p', { class: 'meta' }, 'Наведи на карту, чтобы рассмотреть её')),
    h('aside', { class: 'log' }, h('h3', null, 'Ход боя'), logList(st, 14)),
    reveal && now < reveal.until ? revealEl() : null,
    banner && now < banner.until ? h('div', { class: 'turn-banner' }, banner.text) : null,
    st.pending && st.pending.seat === seat && !busy ? chooseModal('Кого вернёт лекарь?', R.revivable(st, seat), (id, row) => act({ type: 'revive', card: id, row })) : null,
    peek ? h('div', { class: 'modal-bg' }, h('div', { class: 'modal' }, h('h2', null, `Что в руке у соперника`), h('div', { class: 'choose' }, st.peek.cards.map((id) => cardEl(R.baseCard(id), { size: 'tile', cls: 'still' }))),
      h('button', { class: 'btn primary', onclick: () => { dismissedPeek = st.matchNo + ':' + st.peek.n; render(); } }, 'Запомнил'))) : null,
    st.phase !== 'battle' && now >= endAt ? (dismissedEnd !== st.matchNo + ':' + st.round ? endModal(st) : h('button', { class: 'btn primary float', onclick: () => { dismissedEnd = null; render(); } }, 'Итоги раунда')) : null,
    ...overlays()));
  const sels = document.querySelector('.hand .selected');
  if (sels && sel) showPreview(sel);
}
function revealEl() {
  const r = reveal;
  return h('div', { class: 'reveal' }, h('div', { class: 'small' }, oppName()),
    r.card ? cardEl(r.card, { size: 'big' }) : h('div', { class: 'card big' }, h('div', { class: 'pic pic-l-' + r.leader.key }), h('span', { class: 'nm' }, r.leader.name)),
    r.note ? h('div', { class: 'small' }, r.note) : null);
}
const logList = (st, n) => h('ul', null, [...(st.log || [])].reverse().slice(0, n).map((e) => h('li', { class: ['play', 'revive', 'leader', 'pass'].includes(e.what.type) ? (e.seat === seat ? 'me' : 'opp') : 'sys' }, eventText(e, st))));

// ---------- Окна ----------
function win(cls, ...kids) { return h('div', { class: 'modal-bg', onclick: (e) => { if (e.target === e.currentTarget) closeModal(); } }, h('div', { class: 'modal ' + cls }, ...kids)); }
function chooseModal(title, ids, done, cancel) {
  const seen = new Set(), list = ids.filter((id) => { const k = R.baseCard(id).key; if (seen.has(k)) return false; seen.add(k); return true; });
  return h('div', { class: 'modal-bg' }, h('div', { class: 'modal' }, h('h2', null, title),
    h('div', { class: 'choose' }, list.flatMap((id) => { const c = R.baseCard(id); return (c.rows.length ? c.rows : [undefined]).map((row) => h('div', { class: 'opt' }, cardEl(c, { size: 'tile', onclick: () => done(id, row) }), c.rows.length > 1 ? h('small', null, R.ROWS[row].name) : null)); })),
    cancel ? h('button', { class: 'btn', onclick: cancel }, 'Отмена') : null));
}
function useLeader() {
  const st = game.state, key = st.leaders[seat];
  if (key === 'seer') return openModal({ type: 'pick', title: 'Какую погоду позвать?', ids: R.weatherInDeck(st, seat) });
  if (key === 'digger') return openModal({ type: 'pick', title: 'Кого забрать из сброса соперника?', ids: R.diggable(st, 1 - seat) });
  modal = null; act({ type: 'leader' });
}
function modalView() {
  if (!modal) return null;
  const st = game && game.state, close = (t = 'Закрыть') => h('button', { class: 'btn', onclick: closeModal }, t);
  switch (modal.type) {
    case 'rules': return rulesModal();
    case 'card': return win('card-view', ...cardInfo(modal.card, modal.power), close());
    case 'swap': return st.phase !== 'prep' ? null : win('card-view', ...cardInfo(modal.card), h('div', { class: 'modal-actions' }, close('Оставить'), st.swaps[seat] < R.swapsOf(st, seat) ? h('button', { class: 'btn primary', onclick: () => { const id = modal.id; modal = null; play('card'); act({ type: 'swap', card: id }); } }, 'Заменить') : null));
    case 'pick': return chooseModal(modal.title, modal.ids, (id) => { modal = null; act({ type: 'leader', card: id }); }, closeModal);
    case 'pass': return st.phase !== 'battle' || st.turn !== seat ? null : win('', h('h2', null, 'Спасовать?'), h('p', null, st.passed[1 - seat] ? 'Соперник уже спасовал, раунд сразу закончится.' : 'До конца раунда ты больше не сможешь ходить, а соперник сможет.'),
      h('p', null, `Сейчас ${R.sidePower(st, seat)} : ${R.sidePower(st, 1 - seat)}.`),
      h('div', { class: 'modal-actions' }, close('Играть дальше'), h('button', { class: 'btn primary', onclick: () => { modal = null; act({ type: 'pass' }); } }, 'Пас')));
    case 'leader': {
      const p = modal.p, l = R.leaderByKey(st.leaders[p]), why = R.leaderProblem(st, p), can = p === seat && !why && st.turn === seat && st.phase === 'battle' && !st.pending;
      return win('card-view', h('div', { class: 'card big' }, h('div', { class: 'pic pic-l-' + l.key }), h('span', { class: 'nm' }, l.name)), h('h2', null, l.name), h('p', null, l.text),
        why && (p === seat || R.leaderBlocked(st, p) || st.leaderUsed[p]) ? h('p', { class: 'meta' }, why) : p === seat && !can ? h('p', { class: 'meta' }, 'Применить можно в свой ход') : null,
        h('div', { class: 'modal-actions' }, close(), can ? h('button', { class: 'btn primary', onclick: useLeader }, 'Применить вместо хода') : null));
    }
    case 'grave': return win('', h('h2', null, modal.p === seat ? 'Твой сброс' : 'Сброс соперника'),
      st.graves[modal.p].length ? h('div', { class: 'choose' }, st.graves[modal.p].map((id) => cardEl(R.baseCard(id), { size: 'tile', cls: 'still' }))) : h('p', null, 'Пока пусто.'), close());
    case 'log': return win('', h('h2', null, 'Ход боя'), h('div', { class: 'log-full' }, logList(st, 40)), close());
    case 'sound': return win('', h('h2', null, 'Звук'),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: isMusicOn(), onchange: (e) => setMusic(e.target.checked) }), 'Музыка'),
      h('input', { type: 'range', min: 0, max: 1, step: .05, value: musicVolume(), 'aria-label': 'Громкость музыки', oninput: (e) => setMusicVolume(Number(e.target.value)) }),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !isMuted(), onchange: (e) => { setMuted(!e.target.checked); if (e.target.checked) play('turn'); } }), 'Звуки карт'), close('Готово'));
    default: return null;
  }
}

function endModal(st) {
  const last = st.rounds[st.rounds.length - 1], end = st.phase === 'matchEnd';
  const verdict = end ? (st.winner === seat ? 'Победа!' : st.winner === null ? 'Ничья' : `Победил ${oppName()}`) : last.winner === seat ? 'Раунд твой' : last.winner === null ? 'Ничья: жизнь теряют оба' : `Раунд за соперником`;
  return h('div', { class: 'modal-bg' }, h('div', { class: 'modal end ' + ((end ? st.winner : last.winner) === seat ? 'won' : '') },
    h('div', { class: 'verdict' }, verdict),
    h('table', { class: 'score-table' },
      h('thead', null, h('tr', null, h('th', null, ''), h('th', null, myName()), h('th', null, oppName()))),
      h('tbody', null, st.rounds.map((r, i) => h('tr', null, h('td', null, `Раунд ${i + 1}`), [seat, 1 - seat].map((p) => h('td', { class: r.winner === p ? 'w' : '' }, String(r.score[p]))))))),
    end ? h('p', { class: 'center-text' }, `Счёт партий: ${st.wins[seat]} : ${st.wins[1 - seat]}`) : h('p', { class: 'center-text' }, last.winner === null ? '' : last.winner === seat ? 'Ты берёшь карту и ходишь первым.' : 'Соперник берёт карту и ходит первым.'),
    h('div', { class: 'modal-actions' },
      h('button', { class: 'btn', onclick: () => { dismissedEnd = st.matchNo + ':' + st.round; render(); } }, 'Посмотреть стол'),
      end ? h('button', { class: 'btn primary', onclick: () => commit((s) => { if (s.phase !== 'matchEnd') return s; return R.newMatch(s); }) }, 'Ещё партию')
        : h('button', { class: 'btn primary', onclick: () => commit((s) => (s.phase === 'roundEnd' ? R.applyAction(s, seat, { type: 'next' }) : s)) }, 'Следующий раунд'))));
}

function rulesModal() {
  const abil = (o) => Object.entries(o).map(([k, [n, t]]) => h('p', { class: 'ab-row' }, h('span', { class: 'ab ab-' + k }, icon(k)), h('span', null, h('b', null, n + '. '), t)));
  const names = { horn: 'Боевой рог', decoy: 'Соломенный воин', burn: 'Небесный огонь', brew: 'Лунный отвар', frost: 'Лютый мороз', fog: 'Молочный туман', rain: 'Косой ливень', clear: 'Ясное утро' };
  return win('rules', h('h2', null, 'Правила'),
    h('p', null, 'Цель: выиграть два раунда. У каждого две жизни, проигранный раунд забирает одну, ничья забирает по одной у обоих.'),
    h('h3', null, 'Перед боем'),
    h('p', null, `Каждый выбирает вождя и собирает колоду из одинакового набора: не меньше ${R.MIN_UNITS} бойцов и не больше ${R.MAX_SPECIALS} особых карт. Когда готовы оба, каждому случайно сдаётся ${R.HAND_SIZE} карт. ${R.SWAPS} из них можно заменить, а тому, кто ходит первым, ${R.SWAPS + R.FIRST_SWAPS}: ходить вторым немного выгоднее. Некоторые вожди меняют это число. Этой руки должно хватить на всю партию.`),
    h('h3', null, 'Ход'),
    h('p', null, 'Ходите по очереди: одна карта, способность вождя или пас. Спасовал, значит до конца раунда больше не ходишь. Когда спасовали оба, выигрывает тот, у кого больше сила на столе. Потом стол очищается.'),
    h('p', null, 'Победитель раунда берёт одну карту из колоды и начинает следующий раунд. После ничьей начинает тот, кто в прошлый раз ходил вторым.'),
    h('h3', null, 'Способности бойцов'), ...abil(R.ABILITIES),
    h('h3', null, 'Особые карты'), ...abil(Object.fromEntries(Object.entries(R.SPECIALS).map(([k, [, t]]) => [k, [names[k], t]]))),
    h('h3', null, 'Порядок подсчёта'),
    h('p', null, 'Сначала погода, потом братство, затем прибавка от воодушевления, в конце удвоение от рога.'),
    h('button', { class: 'btn primary', onclick: closeModal }, 'Понятно'));
}

async function share(link) {
  if (navigator.share) { try { await navigator.share({ title: 'Три рубежа', text: 'Сыграем в «Три рубежа»?', url: link }); } catch { /* передумал */ } return; }
  try { await navigator.clipboard.writeText(link); toast('Ссылка скопирована'); } catch { toast('Скопируй ссылку вручную'); }
}

// ---------- Маршруты ----------
function render() {
  if (recovery) return renderNewPassword();
  if (hold) return;
  const hash = location.hash;
  if (game && (hash.startsWith('#/game/') || hash === '#/bot')) return renderGame();
  if (hash === '#/bot' || hash.startsWith('#/game/') || hash.startsWith('#/join/')) return;
  if (!user) return renderAuth(authMode);
  renderHome();
}
let pendingJoin = null, authMode = 'login';
async function route() {
  if (recovery) return renderNewPassword();
  modal = null;
  let hash = location.hash, m;
  if (BUILD === 'file' && !hash) { location.replace('#/bot'); return; }
  if (hash === '#/bot') return openBot();
  if (hash === '#/start' && BUILD === 'file') { location.replace('#/bot'); return; }
  if (!user) {
    stopGame(); wantMusic(false);
    if ((m = hash.match(/^#\/join\/([A-Za-z0-9]+)/))) pendingJoin = m[1];
    return renderAuth('login', pendingJoin ? 'Друг зовёт тебя в игру. Войди, и сразу попадёшь в его комнату.' : '');
  }
  if (pendingJoin && !hash.startsWith('#/join/')) { const c = pendingJoin; pendingJoin = null; location.replace('#/join/' + c); return; }
  if ((m = hash.match(/^#\/join\/([A-Za-z0-9]+)/))) {
    pendingJoin = null;
    try { const g = await api.joinGame(m[1], user.name); location.replace('#/game/' + g.id); } catch (ex) { location.replace('#/'); toast(ex.message); }
    return;
  }
  if ((m = hash.match(/^#\/game\/([\w-]+)/))) return openGame(m[1]);
  if (hash.includes('access_token') || hash.includes('error')) history.replaceState(null, '', location.pathname + location.search);
  renderHome();
}

window.addEventListener('hashchange', route);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });

api.onAuth((event, u) => {
  if (event === 'PASSWORD_RECOVERY') { recovery = true; user = u; return renderNewPassword(); }
  const was = user && user.id;
  user = u;
  if ((u && u.id) !== was) route();
});

(async () => {
  user = await api.getUser();
  route();
})();

// Проверка новой версии сайта: показываем кнопку «Обновить», страницу сами не перезагружаем
let updateShown = false;
async function checkUpdate() {
  if (BUILD === 'dev' || BUILD === 'file' || updateShown) return;
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    const { v } = await r.json();
    if (v && v !== BUILD) {
      updateShown = true;
      const b = document.createElement('button');
      b.className = 'update-bar';
      b.textContent = 'Вышло обновление игры: нажми, чтобы обновить';
      b.addEventListener('click', () => location.reload());
      document.body.append(b);
    }
  } catch { /* нет сети */ }
}
setInterval(checkUpdate, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
