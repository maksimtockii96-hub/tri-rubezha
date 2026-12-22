// Звуки: мелкие (чат, часы, тасовка) синтезируются в браузере, боевые и музыка лежат в audio/.
import musicUrl from './audio/music.mp3';
import u_beast from './audio/beast.mp3';
import u_burn from './audio/burn.mp3';
import u_card from './audio/card.mp3';
import u_clear from './audio/clear.mp3';
import u_decoy from './audio/decoy.mp3';
import u_defeat from './audio/defeat.mp3';
import u_fog from './audio/fog.mp3';
import u_frost from './audio/frost.mp3';
import u_hero from './audio/hero.mp3';
import u_horn from './audio/horn.mp3';
import u_leader from './audio/leader.mp3';
import u_lose from './audio/lose.mp3';
import u_medic from './audio/medic.mp3';
import u_melee from './audio/melee.mp3';
import u_muster from './audio/muster.mp3';
import u_pass from './audio/pass.mp3';
import u_rain from './audio/rain.mp3';
import u_ranged from './audio/ranged.mp3';
import u_siege from './audio/siege.mp3';
import u_spy from './audio/spy.mp3';
import u_start from './audio/start.mp3';
import u_turn from './audio/turn.mp3';
import u_victory from './audio/victory.mp3';
import u_win from './audio/win.mp3';
const URLS = { beast: u_beast, burn: u_burn, card: u_card, clear: u_clear, decoy: u_decoy, defeat: u_defeat, fog: u_fog, frost: u_frost, hero: u_hero, horn: u_horn, leader: u_leader, lose: u_lose, medic: u_medic, melee: u_melee, muster: u_muster, pass: u_pass, rain: u_rain, ranged: u_ranged, siege: u_siege, spy: u_spy, start: u_start, turn: u_turn, victory: u_victory, win: u_win };
let ctx = null;
let muted = localStorage.getItem('rub-muted') === '1';
let chatMuted = localStorage.getItem('rub-chatMuted') === '1';

function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
// Браузеры разрешают звук только после первого касания
['pointerdown', 'keydown', 'touchstart'].forEach((ev) => window.addEventListener(ev, () => { ac(); preload(); syncMusic(); }, { once: true, passive: true }));

export const isMuted = () => muted;
export function setMuted(m) { muted = m; localStorage.setItem('rub-muted', m ? '1' : '0'); }
// Звуки чата выключаются отдельно
export const isChatMuted = () => chatMuted;
export function setChatMuted(m) { chatMuted = m; localStorage.setItem('rub-chatMuted', m ? '1' : '0'); }

function tone(freq, start, dur, vol = 0.15, type = 'sine') {
  const c = ac(); if (!c) return;
  const t = c.currentTime + start;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.05);
}

function noise(start, dur, vol = 0.12, freq = 2500) {
  const c = ac(); if (!c) return;
  const t = c.currentTime + start;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
  const g = c.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t);
}

// ---- Боевые звуки ----
const bufs = {};
let loading = false;
function preload() {
  const c = ac(); if (!c || loading) return; loading = true;
  for (const [k, u] of Object.entries(URLS)) fetch(u).then((r) => r.arrayBuffer()).then((b) => new Promise((ok, no) => c.decodeAudioData(b, ok, no))).then((b) => { bufs[k] = b; }).catch(() => {});
}
export function play(name, delay = 0, vol = 0.55) {
  if (muted) return;
  const c = ac(); if (!c || !bufs[name] || c.state !== 'running') return;
  const s = c.createBufferSource(); const g = c.createGain();
  s.buffer = bufs[name]; g.gain.value = vol;
  s.connect(g).connect(c.destination); s.start(c.currentTime + delay);
}

// ---- Музыка ----
let musicOn = localStorage.getItem('rub-music') !== '0';
let musicVol = Number(localStorage.getItem('rub-musicVol') ?? 0.3);
let music = null, wanted = false;
export const isMusicOn = () => musicOn;
export const musicVolume = () => musicVol;
export function setMusic(on) { musicOn = on; localStorage.setItem('rub-music', on ? '1' : '0'); syncMusic(); }
export function setMusicVolume(v) { musicVol = v; localStorage.setItem('rub-musicVol', String(v)); if (music) music.volume = v; }
// Музыка звучит за столом и при сборе колоды
export function wantMusic(w) { if (w !== wanted) { wanted = w; syncMusic(); } }
function syncMusic() {
  if (wanted && musicOn && !document.hidden) {
    if (!music) { music = new Audio(musicUrl); music.loop = true; }
    music.volume = musicVol;
    if (music.paused) music.play().catch(() => {});
  } else if (music && !music.paused) music.pause();
}
document.addEventListener('visibilitychange', syncMusic);

export const sfx = {
  // друг зашёл в комнату
  join() { if (muted) return; tone(523, 0, 0.25, 0.05, 'triangle'); tone(659, 0.12, 0.25, 0.05, 'triangle'); tone(784, 0.24, 0.45, 0.05, 'triangle'); },
  // тасовка колоды
  shuffle() { if (muted) return; for (let i = 0; i < 14; i++) noise(i * 0.045 + (i > 6 ? 0.15 : 0), 0.04, 0.05, 1800 + Math.random() * 1500); },
  // новое сообщение в чате
  msg() { if (chatMuted) return; tone(1046, 0, 0.15, 0.03); tone(1568, 0.07, 0.2, 0.02); },
  // своё сообщение ушло
  sent() { if (chatMuted) return; tone(1320, 0, 0.08, 0.015); },
  // тиканье часов
  tick(hi) { if (muted) return; tone(hi ? 2200 : 1700, 0, 0.03, 0.025, 'square'); },
};
