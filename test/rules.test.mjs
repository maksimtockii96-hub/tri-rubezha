import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/rules.js';

const LIST = R.CARDS.flatMap((c) => Array(c.count).fill(c.key));
const id = (p, key, n = 0) => { let k = -1; for (let i = 0; i < LIST.length; i++) if (LIST[i] === key && ++k === n) return p * 100 + i; throw new Error(key); };
const P = Object.fromEntries([...R.CARDS, ...R.TOKENS].map((c) => [c.key, c.power]));
function battle(h0, h1, o = {}) {
  let s = R.newMatch(null);
  s.phase = 'battle'; s.turn = s.starter = 0; s.leaders = o.leaders || ['dawn', 'dawn'];
  s.hands = [h0, h1];
  s.decks = [0, 1].map((p) => (o.decks && o.decks[p]) || LIST.map((_, i) => p * 100 + i).filter((x) => !h0.includes(x) && !h1.includes(x)));
  return s;
}
const play = (s, p, card, x = {}) => R.applyAction(s, p, { type: 'play', card, ...x });
const pass = (s, p) => R.applyAction(s, p, { type: 'pass' });

test('братство умножает, воодушевление прибавляет, рог удваивает', () => {
  let s = battle([id(0, 'lynx', 0), id(0, 'lynx', 1), id(0, 'lynx', 2), id(0, 'drummer'), id(0, 'horn')], [id(1, 'smith')]);
  s = pass(play(s, 0, id(0, 'lynx', 0)), 1);
  s = play(s, 0, id(0, 'lynx', 1)); assert.equal(R.sidePower(s, 0), P.lynx * 4);
  s = play(s, 0, id(0, 'lynx', 2)); assert.equal(R.sidePower(s, 0), P.lynx * 9);
  s = play(s, 0, id(0, 'drummer')); assert.equal(R.sidePower(s, 0), P.lynx * 9 + 3 + P.drummer);
  s = play(s, 0, id(0, 'horn'), { row: 0 }); assert.equal(s.rounds[0].score[0], 2 * (P.lynx * 9 + 3 + P.drummer));
});
test('погода: до 1, потом множители; герой не страдает; ясно снимает', () => {
  let s = battle([id(0, 'lynx', 0), id(0, 'lynx', 1), id(0, 'torvin'), id(0, 'frost'), id(0, 'clear'), id(0, 'smith')], [id(1, 'smith'), id(1, 'tower')]);
  s = pass(play(play(s, 0, id(0, 'lynx', 0)), 1, id(1, 'smith')), 0) && play(play(s, 0, id(0, 'lynx', 0)), 1, id(1, 'smith'));
  s = play(s, 0, id(0, 'lynx', 1)); s = pass(s, 1);
  s = play(s, 0, id(0, 'torvin')); s = play(s, 0, id(0, 'frost'));
  assert.equal(R.sidePower(s, 0), 14); assert.equal(R.sidePower(s, 1), 1);
  s = play(s, 0, id(0, 'clear')); assert.equal(R.sidePower(s, 0), 10 + P.lynx * 4); assert.equal(R.sidePower(s, 1), P.smith);
});
test('лазутчик уходит к сопернику и даёт 2 карты; подмена забирает его себе', () => {
  let s = battle([id(0, 'prince'), id(0, 'smith')], [id(1, 'decoy'), id(1, 'tower')]);
  s = play(s, 0, id(0, 'prince'));
  assert.equal(s.hands[0].length, 3); assert.equal(R.sidePower(s, 1), P.prince); assert.equal(R.sidePower(s, 0), 0);
  s = play(s, 1, id(1, 'decoy'), { target: id(0, 'prince') });
  assert.ok(s.hands[1].includes(id(0, 'prince'))); assert.equal(R.sidePower(s, 1), 0);
});
test('небесный огонь жжёт всех сильнейших, но не героев', () => {
  let s = battle([id(0, 'smith'), id(0, 'burn'), id(0, 'torvin')], [id(1, 'smith'), id(1, 'archers'), id(1, 'tower')]);
  s = play(play(s, 0, id(0, 'smith')), 1, id(1, 'smith'));
  s = play(play(s, 0, id(0, 'torvin')), 1, id(1, 'archers'));
  s = play(s, 0, id(0, 'burn'));
  assert.equal(R.sidePower(s, 0), 10); assert.equal(R.sidePower(s, 1), P.archers);
  assert.ok(s.graves[1].includes(id(1, 'smith')));
});
test('жар-птица: порог 10 в ближнем бою', () => {
  let s = battle([id(0, 'firebird'), id(0, 'smith')], [id(1, 'smith'), id(1, 'shifter')]);
  s.side[1].rows[0].cards = [id(1, 'lynx')];
  let a = play(s, 0, id(0, 'firebird')); assert.equal(R.sidePower(a, 1), P.lynx);
  s.side[1].rows[0].cards.push(id(1, 'smith')); s.hands[1].shift();
  a = play(s, 0, id(0, 'firebird')); assert.equal(R.sidePower(a, 1), P.lynx);
});
test('лекарь возвращает бойца, лекари цепляются, герои и особые не возвращаются', () => {
  let s = battle([id(0, 'healer', 0), id(0, 'smith')], [id(1, 'tower')]);
  s.graves[0] = [id(0, 'torvin'), id(0, 'horn'), id(0, 'healer', 1), id(0, 'thrower')];
  s = play(s, 0, id(0, 'healer', 0)); assert.equal(s.turn, 0); assert.ok(s.pending);
  assert.throws(() => R.applyAction(s, 0, { type: 'revive', card: id(0, 'torvin') }));
  assert.throws(() => pass(s, 0));
  s = R.applyAction(s, 0, { type: 'revive', card: id(0, 'healer', 1) }); assert.ok(s.pending);
  s = R.applyAction(s, 0, { type: 'revive', card: id(0, 'thrower') });
  assert.equal(s.pending, null); assert.equal(s.turn, 1); assert.equal(R.sidePower(s, 0), 2 * P.healer + P.thrower);
});
test('сбор берёт из руки и колоды', () => {
  let s = battle([id(0, 'crows', 0), id(0, 'crows', 1), id(0, 'smith')], [id(1, 'tower')]);
  s = play(s, 0, id(0, 'crows', 0)); assert.equal(R.sidePower(s, 0), 3 * P.crows); assert.equal(s.hands[0].length, 1);
});
test('мститель: дух после огня и в следующем раунде', () => {
  let s = battle([id(0, 'bannerman'), id(0, 'smith')], [id(1, 'burn'), id(1, 'tower')]);
  s = play(s, 0, id(0, 'bannerman'));
  const b = play(s, 1, id(1, 'burn')); assert.equal(R.sidePower(b, 0), 8);
  s = pass(pass(s, 1), 0); assert.equal(s.phase, 'roundEnd');
  s = R.applyAction(s, 1, { type: 'next' }); assert.equal(R.sidePower(s, 0), 8);
});
test('отвар превращает двоедушников в любом порядке', () => {
  let s = battle([id(0, 'shifter', 0), id(0, 'shifter', 1), id(0, 'brew'), id(0, 'smith')], [id(1, 'tower')]);
  s = pass(play(s, 0, id(0, 'shifter', 0)), 1);
  s = play(s, 0, id(0, 'brew'), { row: 0 }); assert.equal(R.sidePower(s, 0), P.beast + R.BREW_BONUS);
  assert.throws(() => play(s, 0, id(0, 'horn'), { row: 0 }));
  s = play(s, 0, id(0, 'shifter', 1)); assert.equal(R.sidePower(s, 0), 2 * (P.beast + R.BREW_BONUS));
});
test('Ола не удваивает себя и не складывается с рогом', () => {
  let s = battle([id(0, 'ola'), id(0, 'icemage'), id(0, 'horn'), id(0, 'smith')], [id(1, 'tower')]);
  s = pass(play(s, 0, id(0, 'ola')), 1);
  s = play(s, 0, id(0, 'icemage')); assert.equal(R.sidePower(s, 0), P.ola + 2 * P.icemage);
  s = play(s, 0, id(0, 'horn'), { row: 1 }); assert.equal(R.sidePower(s, 0), 2 * (P.ola + P.icemage));
});
test('раунды: жизни, карта победителю, он же начинает; ничья снимает жизнь у обоих', () => {
  let s = battle([id(0, 'smith'), id(0, 'tower'), id(0, 'icemage')], [id(1, 'smith'), id(1, 'tower'), id(1, 'lynx')]);
  s = pass(pass(play(play(s, 0, id(0, 'smith')), 1, id(1, 'lynx')), 0), 1);
  assert.deepEqual(s.lives, [2, 1]);
  s = R.applyAction(s, 1, { type: 'next' });
  assert.equal(s.hands[0].length, 3); assert.equal(s.turn, 0); assert.equal(s.round, 2);
  s = pass(pass(s, 0), 1); assert.equal(s.phase, 'matchEnd'); assert.equal(s.winner, 0); assert.deepEqual(s.wins, [1, 0]);
});
test('вожди', () => {
  const L = (l, p = 0, x = {}) => (s) => R.applyAction(s, p, { type: 'leader', ...x });
  let s = battle([id(0, 'smith')], [id(1, 'smith'), id(1, 'tower')], { leaders: ['judge', 'owl'] });
  assert.match(R.leaderProblem(s, 1), /заблокирована/);
  s.leaders = ['owl', 'dawn']; let a = L()(s); assert.equal(a.peek.cards.length, 2); assert.equal(a.hands[1].length, 1); assert.equal(a.graves[1].length, 1); assert.throws(() => L()({ ...a, turn: 0 }));
  s.leaders[0] = 'seer'; a = L('', 0, { card: id(0, 'fog') })(s); assert.equal(a.weather.length, 1);
  s.leaders[0] = 'digger'; s.graves[1] = [id(1, 'lynx')]; a = L('', 0, { card: id(1, 'lynx') })(s); assert.equal(a.hands[0].length, 2);
  s.leaders[0] = 'founder'; s.side[0].rows[2].cards = [id(0, 'tower')]; a = L()(s); assert.equal(R.sidePower(a, 0), 2 * P.tower);
  s.leaders[0] = 'breaker'; s.side[1].rows[2].cards = [id(1, 'thrower', 0), id(1, 'thrower', 1)]; a = L()(s); assert.equal(R.sidePower(a, 1), 0);
  let m = R.newMatch(null);
  assert.throws(() => R.applyAction(m, 0, { type: 'deck', leader: 'dawn', cards: R.poolIds(0).slice(0, 21) }), /бойцов/);
  assert.throws(() => R.applyAction(m, 0, { type: 'deck', leader: 'dawn', cards: R.poolIds(0) }), /особые/);
  assert.throws(() => R.applyAction(m, 0, { type: 'deck', leader: 'dawn', cards: R.poolIds(1).slice(0, 30) }), /чужая/);
  for (const p of [0, 1]) m = R.applyAction(m, p, { type: 'deck', leader: p ? 'dawn' : 'steward', cards: R.poolIds(p).slice(0, 30) });
  for (const p of [0, 1]) { m = R.applyAction(m, p, { type: 'swap', card: m.hands[p][0] }); m = R.applyAction(m, p, { type: 'ready' }); }
  assert.equal(m.hands[0].length, 11); assert.equal(m.hands[1].length, 10);
});
test('2000 случайных партий доходят до конца, карты не теряются и не двоятся', () => {
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  let draws = 0, firstWins = 0, len = 0; const cover = new Set();
  for (let g = 0; g < 2000; g++) {
    let s = R.newMatch(null);
    const sizes = [0, 0];
    for (const p of [0, 1]) { const all = R.shuffle(R.poolIds(p)); const u = all.filter((x) => R.baseCard(x).type === 'unit').slice(0, 22 + Math.floor(Math.random() * 10)); const sp = all.filter((x) => R.baseCard(x).type === 'special').slice(0, Math.floor(Math.random() * 11)); sizes[p] = u.length + sp.length; s = R.applyAction(s, p, { type: 'deck', leader: pick(R.LEADERS).key, cards: [...u, ...sp] }); }
    for (const p of [0, 1]) { for (let k = 0; k < R.swapsOf(s, p); k++) s = R.applyAction(s, p, { type: 'swap', card: pick(s.hands[p]) }); s = R.applyAction(s, p, { type: 'ready' }); }
    let n = 0;
    while (s.phase !== 'matchEnd') {
      assert.ok(++n < 200, 'зациклилось');
      if (s.phase === 'roundEnd') { s = R.applyAction(s, 0, { type: 'next' }); }
      else {
        const p = s.turn;
        if (s.pending) { const c = pick(R.revivable(s, p)); s = R.applyAction(s, p, { type: 'revive', card: c, row: pick(R.baseCard(c).rows) }); }
        else {
          const opts = [];
          for (const c of s.hands[p]) {
            const d = R.baseCard(c);
            if (d.type === 'unit') d.rows.forEach((row) => opts.push({ type: 'play', card: c, row }));
            else if (d.kind === 'horn' || d.kind === 'brew') s.side[p].rows.forEach((r, row) => { if (r.special === null && !r.leaderHorn) opts.push({ type: 'play', card: c, row }); });
            else if (d.kind === 'decoy') s.side[p].rows.forEach((r) => r.cards.forEach((t) => { if (t % 100 !== 90 && R.isPlainUnit(R.baseCard(t))) opts.push({ type: 'play', card: c, target: t }); }));
            else opts.push({ type: 'play', card: c });
          }
          if (!R.leaderProblem(s, p)) opts.push({ type: 'leader', card: s.leaders[p] === 'seer' ? pick(R.weatherInDeck(s, p)) : s.leaders[p] === 'digger' ? pick(R.diggable(s, 1 - p)) : undefined });
          if (!opts.length || Math.random() < 0.12) opts.splice(0, 99, { type: 'pass' });
          s = R.applyAction(s, p, pick(opts));
        }
      }
      (s.ev?.items || []).forEach((e) => cover.add(e.t));
      const all = [...s.decks.flat(), ...s.hands.flat(), ...s.graves.flat(), ...s.weather, ...s.side.flatMap((x) => x.rows.flatMap((r) => [...r.cards, ...(r.special === null ? [] : [r.special])]))].filter((x) => x % 100 !== 90);
      assert.equal(all.length, sizes[0] + sizes[1]); assert.equal(new Set(all).size, all.length);
    }
    if (s.winner === null) draws++; else if (s.winner === s.firstPlayer) firstWins++;
    len += JSON.stringify(s).length;
  }
  console.log({ pool: R.POOL_SIZE, draws, firstWins, avgBytes: Math.round(len / 2000), events: [...cover].join(' ') });
});
