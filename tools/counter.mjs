// Есть ли непобедимая колода: против каждого стиля ищем колоду, которая его обыгрывает. node tools/counter.mjs [шагов] [стиль]
import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import * as R from '../src/rules.js';
import { STYLES, deckOf } from './styles.mjs';
import { playMatch, share, runAll, CORES, pc } from './sim.mjs';

const pick = (a) => a[Math.floor(Math.random() * a.length)];
if (!isMainThread) {
  const { target, steps } = workerData, foe = deckOf(target, 1);
  const test = (d, n) => { let v = 0; for (let g = 0; g < n; g++) v += share(playMatch([d, foe], [], g % 2), 0); return v / n; };
  let [best, score] = Object.keys(STYLES).filter((s) => s !== target).map((s) => { const d = deckOf(s, 0); return [d, test(d, 200)]; }).sort((a, b) => b[1] - a[1])[0];
  score = test(best, 400);
  for (let i = 0; i < steps; i++) {
    const c = { ...best, cards: best.cards.slice() };
    if (Math.random() < 0.3) c.leader = pick(R.LEADERS).key;
    for (let j = 0; j < 2; j++) { c.cards.splice(Math.floor(Math.random() * c.cards.length), 1); c.cards.push(pick(R.poolIds(0).filter((x) => !c.cards.includes(x)))); }
    if (R.deckProblem(c.cards)) continue;
    if (test(c, 150) > score && test(c, 400) > score) { best = c; score = test(c, 400); }
  }
  parentPort.postMessage({ target, best, score: test(best, 1000) });
} else {
  const list = process.argv[3] ? Array(CORES).fill(process.argv[3]) : Object.keys(STYLES);
  for (const x of await runAll(new URL(import.meta.url), list.map((target) => ({ target, steps: +process.argv[2] || 25 })))) {
    const m = {}; for (const id of x.best.cards) { const k = R.baseCard(id).key; m[k] = (m[k] || 0) + 1; }
    console.log(`против «${x.target}» найдена колода с победами ${pc(x.score)}: ${x.best.leader}, ${Object.entries(m).map(([k, v]) => k + (v > 1 ? '*' + v : '')).join(' ')}`);
  }
}
