// Подбор весов бота: новый набор остаётся, если уверенно обыгрывает прежний. node tools/tune.mjs [шагов]
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { botDeck, WEIGHTS } from '../src/bot.js';
import { playMatch, share, CORES } from './sim.mjs';
if (!isMainThread) {
  parentPort.on('message', ({ A, B, n }) => {
    let win = 0;
    for (let g = 0; g < n; g++) {
      const me = g % 2;
      win += share(playMatch([botDeck(0), botDeck(1)], me ? [B, A] : [A, B], g % 4 < 2 ? 0 : 1), me);
    }
    parentPort.postMessage(win);
  });
} else {
  const W = Array.from({ length: CORES }, () => new Worker(new URL(import.meta.url)));
  const duel = async (A, B, n) => (await Promise.all(W.map((w) => new Promise((ok) => { w.once('message', ok); w.postMessage({ A, B, n: n / W.length }); })))).reduce((a, b) => a + b) / n;
  let best = { ...WEIGHTS };
  const keys = Object.keys(best);
  for (let i = 0; i < (+process.argv[2] || 60); i++) {
    const c = { ...best };
    for (let j = 0; j < 3; j++) { const k = keys[Math.floor(Math.random() * keys.length)]; c[k] = Math.round((c[k] + (Math.random() - 0.5) * Math.max(6, c[k])) * 10) / 10; }
    if (await duel(c, best, 1200) > 0.515 && await duel(c, best, 5000) > 0.508) { best = c; console.log(i, JSON.stringify(best)); }
  }
  console.log('против исходного:', await duel(best, WEIGHTS, 12000), JSON.stringify(best));
  process.exit();
}
