// Простой соперник для пробной игры. Играет по тем же правилам через applyAction.
import * as R from './rules.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];

// Вождь и колода: сильные бойцы, целые «братства», немного особых карт
export function botDeck(seat) {
  const leader = pick(['seer', 'dawn', 'founder', 'breaker', 'digger', 'steward', 'judge']);
  const ids = R.poolIds(seat);
  const score = (id) => {
    const c = R.baseCard(id); const a = (k) => c.ab.includes(k);
    return c.power + (a('hero') ? 5 : 0) + (a('spy') ? 14 : 0) + (a('medic') ? 6 : 0) + (a('bond') ? 5 : 0) + (a('muster') ? 5 : 0) + (a('horn') ? 5 : 0) + (a('burnRow') ? 3 : 0) + (a('avenger') ? 6 : 0) + (a('morale') ? 3 : 0) + (a('shifter') ? 2 : 0) + Math.random() * 3;
  };
  const units = ids.filter((x) => R.baseCard(x).type === 'unit').sort((a, b) => score(b) - score(a)).slice(0, 26);
  const want = { horn: 2, decoy: 2, burn: 1, frost: 1, fog: 1, rain: 1, clear: 1, brew: 1 };
  const specials = ids.filter((x) => { const c = R.baseCard(x); return c.type === 'special' && want[c.kind]-- > 0; });
  return { type: 'deck', leader, cards: [...units, ...specials] };
}

// Веса оценки хода подобраны партиями бота против самого себя (tools/tune.mjs)
export const WEIGHTS = { spy: 20, hero: 7, medic: 5, bond: 1.7, avenger: 6.2, special: 2.2, weather: 3.2, burn: 7.7, decoySpy: 22.3, leader: 1.1, digger: 8.8, stopLead: 11, stopLag: 21.5, keep: 2.2, lateLag: 12, idle: 2, tempo: -2 };

function options(s, p) {
  if (s.pending) return R.revivable(s, p).flatMap((c) => R.baseCard(c).rows.map((row) => ({ type: 'revive', card: c, row })));
  const out = [];
  for (const card of s.hands[p]) {
    const c = R.baseCard(card);
    if (c.type === 'unit') c.rows.forEach((row) => out.push({ type: 'play', card, row }));
    else if (c.kind === 'horn' || c.kind === 'brew') s.side[p].rows.forEach((r, row) => { if (r.special === null && !r.leaderHorn) out.push({ type: 'play', card, row }); });
    else if (c.kind === 'decoy') s.side[p].rows.forEach((r) => r.cards.forEach((target) => { if (target % 100 !== 90 && R.isPlainUnit(R.baseCard(target))) out.push({ type: 'play', card, target }); }));
    else out.push({ type: 'play', card });
  }
  if (!R.leaderProblem(s, p)) {
    const l = s.leaders[p];
    if (l === 'seer') R.weatherInDeck(s, p).forEach((card) => out.push({ type: 'leader', card }));
    else if (l === 'digger') R.diggable(s, 1 - p).forEach((card) => out.push({ type: 'leader', card }));
    else out.push({ type: 'leader' });
  }
  return out;
}

// Насколько карту жалко отдавать перед боем
function keepValue(id, hand) {
  const c = R.baseCard(id), n = hand.filter((x) => R.baseCard(x).key === c.key).length, a = (k) => c.ab.includes(k);
  if (c.type === 'special') return c.kind in R.WEATHER_ROW || c.kind === 'clear' ? 3 : c.kind === 'brew' ? 4 : 8;
  if (a('hero') || a('spy') || a('medic') || a('horn') || a('avenger')) return 12;
  if (a('muster')) return n > 1 ? 0 : 7;
  if (a('bond')) return c.power * n;
  return c.power + (a('morale') ? 3 : 0);
}

// Следующее действие бота или null, если сейчас не его очередь
export function botAction(s, p, W = WEIGHTS) {
  if (s.phase === 'build') return s.ready[p] ? null : botDeck(p);
  if (s.phase === 'prep') {
    if (s.ready[p]) return null;
    if (s.swaps[p] >= R.swapsOf(s, p)) return { type: 'ready' };
    const worst = s.hands[p].map((id) => ({ id, v: keepValue(id, s.hands[p]) })).sort((a, b) => a.v - b.v)[0];
    return worst.v < 6 ? { type: 'swap', card: worst.id } : { type: 'ready' };
  }
  if (s.phase !== 'battle' || s.turn !== p) return null;

  const o = 1 - p;
  const lead = R.sidePower(s, p) - R.sidePower(s, o);
  const opts = options(s, p);
  if (!s.pending) {
    if (!opts.length) return { type: 'pass' };
    if (s.passed[o] && lead > 0) return { type: 'pass' };
    const last = s.lives[p] === 1 || s.lives[o] === 1;
    // Не тратить всё в первом раунде
    if (s.lives[p] === 2 && !s.passed[o]) {
      if (lead >= W.stopLead && s.hands[p].length <= 7) return { type: 'pass' };
      if (lead <= -W.stopLag && s.hands[p].length <= 8) return { type: 'pass' };
      if (s.hands[p].length <= W.keep && !(last && s.lives[o] === 1 && lead > -10)) return { type: 'pass' };
    }
  }
  let best = null;
  for (const a of opts) {
    let n;
    // Карты соперника и порядок своей колоды бот не подсматривает: оценивает только стол
    try { n = R.applyAction(s, p, a); } catch { continue; }
    let v;
    if (n.phase === 'battle') v = (R.sidePower(n, p) - R.sidePower(n, o)) - lead;
    else { const r = n.rounds[n.rounds.length - 1]; v = r.score[p] - r.score[o] - lead; }
    const c = a.type === 'leader' ? null : R.baseCard(a.card);
    if (c) {
      if (c.ab.includes('spy')) v += W.spy;
      if (c.ab.includes('hero')) v -= W.hero;
      if (c.ab.includes('medic') && !s.pending) v += R.revivable(s, p).length ? W.medic : -W.medic;
      if (c.ab.includes('bond') && s.hands[p].some((x) => x !== a.card && R.baseCard(x).key === c.key)) v += W.bond;
      if (c.ab.includes('avenger')) v += W.avenger;
      if (c.type === 'special') v -= c.kind in R.WEATHER_ROW ? W.weather : c.kind === 'burn' ? W.burn : W.special;
      else v += W.tempo;
      if (c.kind === 'decoy' && R.baseCard(a.target).ab.includes('spy')) v += W.decoySpy;
    } else v += s.leaders[p] === 'owl' ? 1 : s.leaders[p] === 'digger' ? W.digger - 6 + R.baseCard(a.card).power : -W.leader;
    // Соперник спасовал: хватает самой дешёвой карты, которая даёт перевес
    if (s.passed[o] && lead + v > 0) v = 100 - v;
    v += Math.random() * 1.5;
    if (!best || v > best.v) best = { a, v };
  }
  if (!best) return { type: 'pass' };
  // Догнать уже не выйдет: сберечь карты
  if (!s.pending && s.passed[o] && s.lives[p] === 2 && lead < -W.lateLag && best.v < -lead / 3) return { type: 'pass' };
  if (!s.pending && best.v < -W.idle && lead > 0) return { type: 'pass' };
  return best.a;
}
