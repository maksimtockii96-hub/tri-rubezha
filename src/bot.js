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
    else if (l === 'digger') R.revivable(s, 1 - p).forEach((card) => out.push({ type: 'leader', card }));
    else out.push({ type: 'leader' });
  }
  return out;
}

// Следующее действие бота или null, если сейчас не его очередь
export function botAction(s, p) {
  if (s.phase === 'build') return s.ready[p] ? null : botDeck(p);
  if (s.phase === 'prep') {
    if (s.ready[p]) return null;
    const weak = s.hands[p].filter((x) => { const c = R.baseCard(x); return c.type === 'unit' && c.power <= 2 && !c.ab.some((k) => ['spy', 'horn', 'avenger'].includes(k)); });
    return s.swaps[p] < R.SWAPS && weak.length ? { type: 'swap', card: weak[0] } : { type: 'ready' };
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
      if (lead >= 18 && s.hands[p].length <= 7) return { type: 'pass' };
      if (lead <= -25 && s.hands[p].length <= 8) return { type: 'pass' };
      if (s.hands[p].length <= 4 && !(last && s.lives[o] === 1 && lead > -10)) return { type: 'pass' };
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
      if (c.ab.includes('spy')) v += 15;
      if (c.ab.includes('hero')) v -= 4;
      if (c.ab.includes('medic') && !s.pending) v += R.revivable(s, p).length ? 5 : -5;
      if (c.ab.includes('bond') && s.hands[p].some((x) => x !== a.card && R.baseCard(x).key === c.key)) v += 5;
      if (c.ab.includes('avenger')) v += 5;
      if (c.type === 'special') v -= 7;
      if (c.kind === 'decoy' && R.baseCard(a.target).ab.includes('spy')) v += 16;
    } else v += s.leaders[p] === 'owl' ? 1 : s.leaders[p] === 'digger' ? 6 : -4;
    // Соперник спасовал: хватает самой дешёвой карты, которая даёт перевес
    if (s.passed[o] && lead + v > 0) v = 100 - v;
    v += Math.random() * 1.5;
    if (!best || v > best.v) best = { a, v };
  }
  if (!best) return { type: 'pass' };
  // Догнать уже не выйдет: сберечь карты
  if (!s.pending && s.passed[o] && s.lives[p] === 2 && lead < -12 && best.v < -lead / 3) return { type: 'pass' };
  if (!s.pending && best.v < -2 && lead > 0) return { type: 'pass' };
  return best.a;
}
