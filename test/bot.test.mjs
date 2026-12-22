import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/rules.js';
import { botAction } from '../src/bot.js';
test('бот против бота: 300 партий без ошибок', () => {
  let three = 0, cards = 0, w = [0, 0, 0];
  for (let g = 0; g < 300; g++) {
    let s = R.newMatch(null), n = 0;
    while (s.phase !== 'matchEnd') {
      assert.ok(++n < 300);
      if (s.phase === 'roundEnd') { s = R.applyAction(s, 0, { type: 'next' }); continue; }
      const p = ['build', 'prep'].includes(s.phase) ? (s.ready[0] ? 1 : 0) : s.turn;
      const a = botAction(s, p); assert.ok(a); s = R.applyAction(s, p, a);
    }
    if (s.rounds.length > 2) three++; cards += n; w[s.winner === null ? 2 : s.winner === s.firstPlayer ? 0 : 1]++;
  }
  console.log({ three, avgSteps: cards / 300, firstSecondDraw: w });
});
