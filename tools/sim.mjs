// Общее для проверок баланса: быстрая партия бот против бота и раздача работы по ядрам
import { Worker } from 'node:worker_threads';
import { cpus } from 'node:os';
import * as R from '../src/rules.js';
import { botAction } from '../src/bot.js';

// Быстрое копирование состояния: журнал для расчётов не нужен
const copy = (v) => { if (Array.isArray(v)) return v.map(copy); if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = k === 'log' ? [] : copy(v[k]); return o; } return v; };

// decks: действия deck для мест 0 и 1; weights: веса бота для каждого места
export function playMatch(decks, weights = [], first = null) {
  globalThis.structuredClone = copy;
  let s = R.newMatch(first === null ? null : { firstPlayer: 1 - first }), n = 0;
  for (const p of [0, 1]) s = R.applyAction(s, p, decks[p]);
  const dealt = s.hands.map((h) => h.slice()), used = [false, false];
  while (s.phase !== 'matchEnd') {
    if (++n > 400) throw new Error('Партия не заканчивается');
    if (s.phase === 'roundEnd') { s = R.applyAction(s, 0, { type: 'next' }); continue; }
    const p = s.phase === 'prep' ? (s.ready[0] ? 1 : 0) : s.turn;
    s = R.applyAction(s, p, botAction(s, p, weights[p]));
    if (s.leaderUsed[p]) used[p] = true;
  }
  return { decks, dealt, used, first: s.firstPlayer, winner: s.winner, rounds: s.rounds };
}
export const share = (m, p) => (m.winner === null ? 0.5 : m.winner === p ? 1 : 0);
export const CORES = cpus().length;
// Запустить файл в нескольких потоках и собрать ответы
export const runAll = (url, tasks) => Promise.all(tasks.map((workerData) => new Promise((ok, no) => { const w = new Worker(url, { workerData }); w.on('message', ok); w.on('error', no); })));
export const pc = (x) => `${(100 * x).toFixed(1)}%`;
