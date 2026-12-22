// Проверка баланса: node tools/balance.mjs [партий]
// Боты играют случайными допустимыми колодами. Влияние карты = доля побед, когда она попала
// в стартовую раздачу, минус доля побед, когда она осталась в колоде (раздача случайна, поэтому сравнение честное).
import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import * as R from '../src/rules.js';
import { botDeck } from '../src/bot.js';
import { playMatch, share, runAll, CORES, pc } from './sim.mjs';

function randomDeck(seat) {
  const all = R.shuffle(R.poolIds(seat));
  const units = all.filter((x) => R.baseCard(x).type === 'unit'), sp = all.filter((x) => R.baseCard(x).type !== 'unit');
  const nu = R.MIN_UNITS + Math.floor(Math.random() * 9), ns = Math.floor(Math.random() * (R.MAX_SPECIALS + 1));
  return { type: 'deck', leader: R.LEADERS[Math.floor(Math.random() * R.LEADERS.length)].key, cards: [...units.slice(0, nu), ...sp.slice(0, ns)] };
}

function play() {
  // Половина партий со случайными колодами, половина с колодами, которые бот собирает сам
  const own = Math.random() < 0.5;
  const decks = [0, 1].map((p) => (own ? { ...botDeck(p), leader: randomDeck(p).leader } : randomDeck(p)));
  return { own, ...playMatch(decks) };
}

if (!isMainThread) {
  const st = { games: 0, draws: 0, first: 0, three: 0, r1win: 0, r1: 0, margin: [], leaders: {}, cards: {}, picks: {}, size: {} };
  const add = (o, k, win) => { const x = (o[k] ||= [0, 0]); x[0] += win; x[1]++; };
  for (let g = 0; g < workerData; g++) {
    const m = play(); st.games++;
    if (m.rounds.length > 2) st.three++;
    const r1 = m.rounds[0].winner;
    if (r1 !== null && m.winner !== null) { st.r1++; if (r1 === m.winner) st.r1win++; }
    if (m.winner === null) st.draws++; else if (m.winner === m.first) st.first++;
    for (const p of [0, 1]) {
      const win = share(m, p);
      const l = m.decks[p].leader;
      if (l !== m.decks[1 - p].leader) { add(st.leaders, l, win); add(st.leaders, `${l}>${m.decks[1 - p].leader}`, win); }
      if (m.used[p]) add(st.leaders, `${l}+used`, win);
      const hand = new Set(m.dealt[p]);
      for (const id of m.decks[p].cards) add(st.cards, `${R.baseCard(id).key}|${hand.has(id) ? 1 : 0}`, win);
      if (!m.own) { const inDeck = new Set(m.decks[p].cards); for (const id of R.poolIds(p)) add(st.picks, `${R.baseCard(id).key}|${inDeck.has(id) ? 1 : 0}`, win); }
      add(st.size, String(m.decks[p].cards.length), win);
    }
  }
  parentPort.postMessage(st);
} else {
  const total = +process.argv[2] || 20000;
  const parts = await runAll(new URL(import.meta.url), Array(CORES).fill(Math.ceil(total / CORES)));
  const S = parts.reduce((a, b) => {
    for (const k in b) if (typeof b[k] === 'number') a[k] += b[k]; else if (!Array.isArray(b[k])) for (const j in b[k]) { const x = (a[k][j] ||= [0, 0]); x[0] += b[k][j][0]; x[1] += b[k][j][1]; }
    return a;
  });
  const r = (x) => (x ? x[0] / x[1] : NaN);
  console.log(`Партий ${S.games}, ничьих ${pc(S.draws / S.games)}, до третьего раунда ${pc(S.three / S.games)}`);
  console.log(`Побед ходившего первым ${pc(S.first / (S.games - S.draws))}; победитель первого раунда берёт матч ${pc(S.r1win / S.r1)}`);
  console.log('\nВожди (доля побед против других / доля партий, где способность применена):');
  for (const l of R.LEADERS.map((x) => x.key).sort((a, b) => r(S.leaders[b]) - r(S.leaders[a]))) console.log(`  ${l.padEnd(9)} ${pc(r(S.leaders[l]))}  применена ${pc((S.leaders[`${l}+used`]?.[1] || 0) / S.leaders[l][1])}`);
  console.log('\nКарты: влияние на победу, если пришла в раздаче:');
  const rows = R.CARDS.map((c) => { const a = S.cards[`${c.key}|1`], b = S.cards[`${c.key}|0`]; return [c, r(a) - r(b), Math.sqrt(0.25 / a[1] + 0.25 / b[1])]; }).sort((a, b) => b[1] - a[1]);
  for (const [c, d, e] of rows) { const i = S.picks[`${c.key}|1`], o = S.picks[`${c.key}|0`]; console.log(`  ${c.key.padEnd(10)} сила ${String(c.power).padStart(2)} x${c.count}  ${(100 * d).toFixed(1).padStart(5)} ±${(200 * e).toFixed(1)}  в колоде ${(100 * (r(i) - r(o))).toFixed(1).padStart(5)} ±${(100 * Math.sqrt(1 / i[1] + 1 / o[1])).toFixed(1)}  ${c.ab.join(' ') || c.kind || ''}`); }
}
