// Стили колод друг против друга и цена вовремя сказанного паса: node tools/styles.mjs [партий на пару]
import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import * as R from '../src/rules.js';
import { WEIGHTS } from '../src/bot.js';
import { playMatch, share, runAll, CORES, pc } from './sim.mjs';

const CORE = 'veleslava torvin bear agneya sinitsa jester prince clerk';
export const STYLES = {
  братство: ['founder', `${CORE} militia*3 lynx*3 archers*3 thrower*2 ola healer*2`, 'horn*2 decoy*2'],
  лазутчики: ['steward', `${CORE} healer*2 bannerman firebird crows*3 smith knight icemage falconer tower skiers ola`, 'decoy*2 horn burn'],
  погода: ['seer', `${CORE} healer*2 archers*3 crows*3 icemage falconer ola firebird bannerman skiers`, 'frost*2 rain*2 horn decoy*2'],
  осада: ['founder', `${CORE} thrower*2 ballista*2 tower engineer*2 archers*3 healer*2 ola firebird`, 'horn*2 decoy*2'],
  лекари: ['owl', `${CORE} healer*2 firebird ola archers*3 lynx*3 knight smith icemage bannerman`, 'burn horn*2 decoy*2'],
  звери: ['breaker', `${CORE} shifter*3 lynx*3 smith knight healer*2 crows*3 firebird`, 'brew horn*2 decoy*2'],
};
export function deckOf(style, seat) {
  const [leader, units, specials] = STYLES[style], cards = [];
  for (const w of `${units} ${specials}`.split(' ')) {
    const [key, n = 1] = w.split('*');
    cards.push(...R.poolIds(seat).filter((x) => R.baseCard(x).key === key).slice(0, +n));
  }
  return { type: 'deck', leader, cards };
}
const names = Object.keys(STYLES);
if (!isMainThread && workerData.n) {
  const { n } = workerData, out = {};
  const run = (key, decks, w) => { let v = 0; for (let g = 0; g < n; g++) v += share(playMatch(decks, w, g % 2), 0); out[key] = v / n; };
  names.forEach((a, i) => names.slice(i + 1).forEach((b) => run(`${a}|${b}`, [deckOf(a, 0), deckOf(b, 1)])));
  // Тот же бот, но без расчёта на пас: играет, пока есть карты
  const stubborn = { ...WEIGHTS, stopLead: 999, stopLag: 999, keep: 0, lateLag: 999, idle: 999 };
  names.forEach((a) => run(`pass|${a}`, [deckOf(a, 0), deckOf(a, 1)], [WEIGHTS, stubborn]));
  parentPort.postMessage(out);
} else if (isMainThread && process.argv[1].endsWith('styles.mjs')) {
  for (const s of names) { const p = R.deckProblem(deckOf(s, 0).cards); if (p) throw new Error(`${s}: ${p}`); }
  const res = await runAll(new URL(import.meta.url), Array(CORES).fill({ n: Math.ceil((+process.argv[2] || 1000) / CORES) }));
  const v = (k) => res.reduce((a, r) => a + r[k], 0) / res.length;
  const vs = (a, b) => (names.indexOf(a) < names.indexOf(b) ? v(`${a}|${b}`) : 1 - v(`${b}|${a}`));
  console.log('Доля побед стиля в строке против стиля в столбце');
  console.log(' '.repeat(11) + names.map((x) => x.padStart(10)).join('') + '   в среднем');
  for (const a of names) { const o = names.filter((b) => b !== a); console.log(a.padEnd(11) + names.map((b) => (a === b ? '·' : pc(vs(a, b))).padStart(10)).join('') + pc(o.reduce((x, b) => x + vs(a, b), 0) / o.length).padStart(12)); }
  console.log('\nБот, который умеет вовремя спасовать, против такого же, который играет до последней карты:');
  for (const a of names) console.log(`  ${a.padEnd(10)} ${pc(v(`pass|${a}`))}`);
}
