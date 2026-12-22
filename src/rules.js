// Чистая логика игры «Три рубежа». Без DOM и сети.
// Ряды: 0 — мечи (ближний бой), 1 — стрелки (дальний бой), 2 — машины (осада).

export const ROWS = [
  { key: 'melee', name: 'Ближний бой', short: 'Мечи' },
  { key: 'ranged', name: 'Дальний бой', short: 'Стрелки' },
  { key: 'siege', name: 'Осада', short: 'Машины' },
];
export const HAND_SIZE = 10;
export const SWAPS = 2;
export const FIRST_SWAPS = 1; // тому, кто ходит первым: ходить вторым выгоднее
export const BREW_BONUS = 5;
export const MORALE_BONUS = 1;
export const BURN_LIMIT = 10;
export const DIG_MAX = 5;
export const BEAST = 18;

// ab: hero, spy, medic, bond, muster, morale, horn, burnRow, agile, avenger, shifter
const U = (key, name, power, row, ab, count, text) => ({ key, name, power, rows: Array.isArray(row) ? row : [row], ab: ab ? ab.split(' ') : [], count, text, type: 'unit' });
const S = (key, name, kind, count, text) => ({ key, name, kind, count, text, type: 'special', rows: [], ab: [], power: 0 });

export const CARDS = [
  // Герои
  U('veleslava', 'Велеслава Железная', 10, 0, 'hero', 1, 'Королева Стужени. Корону носит только в бою: в мирное время она ей жмёт.'),
  U('torvin', 'Торвин Молчаливый', 10, 0, 'hero', 1, 'Командует жестами. За двадцать лет войско ни разу не переспросило.'),
  U('bear', 'Бурый Князь', 13, 0, 'hero', 1, 'Хозяин северного леса. В политику не лезет, но границу помечает лично.'),
  U('agneya', 'Агнея Пепельная', 10, 1, 'hero', 1, 'Сожгла башню своего учителя. Говорит, что случайно. Все три раза.'),
  U('sinitsa', 'Матушка Синица', 2, 1, 'hero medic', 1, 'Поставит на ноги любого. Потом ещё и накормит.'),
  // Лазутчики
  U('jester', 'Бродячий скоморох', 10, 0, 'spy', 1, 'Смешит чужой лагерь, а считает в нём копья.'),
  U('prince', 'Беглый княжич', 11, 0, 'spy', 1, 'Перебежал к врагу со всей свитой и всей перепиской.'),
  U('clerk', 'Писарь Лукьян', 9, 2, 'spy', 1, 'Переписывает чужие приказы красивым почерком и с ошибками.'),
  // Лекари
  U('healer', 'Полевая лекарка', 2, 1, 'medic', 2, 'Две вещи у неё всегда с собой: игла и тяжёлая рука.'),
  // Братство
  U('militia', 'Ополченцы с вилами', 5, 0, 'bond', 3, 'Поодиночке крестьяне. Вместе уже событие.'),
  U('lynx', 'Рысья стража', 4, 0, 'bond', 3, 'Ходят бесшумно, дерутся парами, спят по очереди.'),
  U('archers', 'Лучницы Инейного бора', 5, 1, 'bond', 3, 'Первая стрела показывает ветер. Вторая уже не промахнётся.'),
  U('thrower', 'Камнемёт «Упрямец»', 7, 2, 'bond', 2, 'Кидает то, что рядом лежит. Не стойте рядом.'),
  // Сбор
  U('crows', 'Вороньи всадницы', 3, 1, 'muster', 3, 'Где села одна, жди ещё двух.'),
  // Поддержка
  U('drummer', 'Барабанщик Гром', 5, 0, 'morale', 1, 'Сражаться не умеет. Зато под него умеют все остальные.'),
  U('engineer', 'Мастер осады', 4, 2, 'morale', 2, 'Подкрутит, подмажет, стукнет. Поедет.'),
  U('ola', 'Сказительница Ола', 2, 1, 'horn', 1, 'После её песен даже повара просятся в первый ряд.'),
  U('firebird', 'Жар-птица', 5, 1, 'burnRow', 1, 'Перо греет дом целую зиму. Целиком птица греет сильнее.'),
  U('skiers', 'Лыжный дозор', 7, [0, 1], 'agile', 1, 'Сегодня с луком, завтра с топором. Лыжи не снимают.'),
  U('bannerman', 'Старый знаменосец', 1, 0, 'avenger', 1, 'Уронить знамя он не сумел даже после смерти.'),
  U('shifter', 'Двоедушник', 9, 0, 'shifter', 3, 'Днём пасёт овец. Ночью овцы волнуются.'),
  // Обычные
  U('smith', 'Кузнец Добрыня Молот', 9, 0, '', 1, 'Меч для него слишком лёгкий.'),
  U('knight', 'Рыцарь Снежной Розы', 9, 0, '', 1, 'Дал обет не отступать. Другой обет, не ворчать, не осилил.'),
  U('falconer', 'Охотница с соколом', 8, 1, '', 1, 'Сокол видит, она стреляет, ужин общий.'),
  U('icemage', 'Ледовый чародей', 7, 1, '', 1, 'Борода замёрзла в юности. С тех пор не бреется.'),
  U('tower', 'Осадная башня', 9, 2, '', 1, 'Четыре этажа, один вход и ни одного удобства.'),
  U('ballista', 'Тяжёлый самострел', 6, 2, '', 2, 'Стрела размером с оглоблю. Иногда это и есть оглобля.'),
  // Особые
  S('horn', 'Боевой рог', 'horn', 3, 'Слышно за три долины. Соседи жалуются.'),
  S('decoy', 'Соломенный воин', 'decoy', 2, 'Стоит ровно, приказы не обсуждает.'),
  S('burn', 'Небесный огонь', 'burn', 2, 'Падает на самых высоких.'),
  S('brew', 'Лунный отвар', 'brew', 1, 'Горчит. Потом рычит.'),
  S('frost', 'Лютый мороз', 'frost', 2, 'Сталь липнет к рукам, руки к стали.'),
  S('fog', 'Молочный туман', 'fog', 2, 'Стрелять можно. Попасть нельзя.'),
  S('rain', 'Косой ливень', 'rain', 2, 'Колёса вязнут, верёвки киснут, мастера ругаются.'),
  S('clear', 'Ясное утро', 'clear', 2, 'Будто и не было ничего.'),
];
// Карты, которых нет в колоде: появляются по ходу боя
export const TOKENS = [
  { ...U('spirit', 'Дух знаменосца', 8, 0, '', 0, 'Знамя снова поднято.'), token: true },
  { ...U('beast', 'Лютый зверь', BEAST, 0, '', 0, 'Овцы были правы.'), token: true },
];
const BY_KEY = Object.fromEntries([...CARDS, ...TOKENS].map((c) => [c.key, c]));
export const cardByKey = (k) => BY_KEY[k];

export const ABILITIES = {
  hero: ['Герой', 'На героя не действует ничего: ни погода, ни усиления, ни огонь. Вернуть его лекарем или подменить тоже нельзя.'],
  spy: ['Лазутчик', 'Ложится на сторону соперника и даёт силу ему, а ты берёшь 2 карты из своей колоды.'],
  medic: ['Лекарь', 'Возвращает из твоего сброса одного обычного бойца и сразу ставит его на стол.'],
  bond: ['Братство', 'Одинаковые бойцы в ряду умножают силу друг друга: двое дают ×2, трое ×3.'],
  muster: ['Сбор', 'Сразу зовёт на стол все такие же карты из руки и колоды.'],
  morale: ['Воодушевление', 'Добавляет +1 всем остальным бойцам своего ряда.'],
  horn: ['Призыв', 'Удваивает силу остальных бойцов своего ряда. С боевым рогом не складывается.'],
  burnRow: ['Пожар', `Сжигает сильнейших бойцов соперника в ближнем бою, если его ряд набрал ${BURN_LIMIT} или больше.`],
  agile: ['Проворство', 'Сам выбираешь ряд: ближний или дальний бой.'],
  avenger: ['Мститель', 'Когда карта погибает или заканчивается раунд, на её место приходит Дух знаменосца силой 8.'],
  shifter: ['Оборотень', `Рядом с лунным отваром превращается в Лютого зверя силой ${BEAST}.`],
};
export const SPECIALS = {
  horn: ['Усиление ряда', 'Удваивает силу всех обычных бойцов в одном твоём ряду. В ряду помещается одна такая карта.'],
  decoy: ['Подмена', 'Ставишь вместо своего бойца на столе, а его забираешь в руку. Можно забрать и чужого лазутчика.'],
  burn: ['Казнь сильнейших', 'Уничтожает самых сильных обычных бойцов на всём столе. Своих тоже.'],
  brew: ['Превращение', `Ставится на ряд, как рог. Двоедушники в этом ряду становятся Лютыми зверями силой ${BEAST}, остальные обычные бойцы получают +${BREW_BONUS}.`],
  frost: ['Погода: ближний бой', 'Сила всех обычных бойцов ближнего боя у обоих игроков падает до 1.'],
  fog: ['Погода: дальний бой', 'Сила всех обычных бойцов дальнего боя у обоих игроков падает до 1.'],
  rain: ['Погода: осада', 'Сила всех осадных машин у обоих игроков падает до 1.'],
  clear: ['Ясная погода', 'Убирает со стола всю погоду.'],
};
export const WEATHER_ROW = { frost: 0, fog: 1, rain: 2 };
const isWeather = (k) => k in WEATHER_ROW;

export const LEADERS = [
  { key: 'seer', name: 'Ведунья Забава', title: 'слышит погоду', text: 'Раз за партию: выбери любую погоду из своей колоды и сразу сыграй её.' },
  { key: 'dawn', name: 'Светлан Ранний', title: 'встречает солнце', swaps: 3, text: 'Раз за партию: убери со стола всю погоду и возьми карту из колоды. Перед боем меняешь 3 карты вместо 2.' },
  { key: 'founder', name: 'Литейщица Рогнеда', title: 'хозяйка мастерских', text: 'Раз за партию: удвой силу своего осадного ряда, если там ещё нет рога.' },
  { key: 'breaker', name: 'Воевода Крутояр', title: 'ломает машины', swaps: 3, text: `Раз за партию: сожги сильнейшие машины соперника, если его осадный ряд набрал ${BURN_LIMIT} или больше. Перед боем меняешь 3 карты вместо 2.` },
  { key: 'judge', name: 'Безмолвный Судья', title: 'запрещает', passive: true, text: 'Действует всю партию: способность вождя соперника заблокирована.' },
  { key: 'owl', name: 'Княгиня Сова', title: 'видит в темноте', text: 'Раз за партию: посмотри 3 случайные карты в руке соперника. Самый слабый боец из них уходит в его сброс.' },
  { key: 'digger', name: 'Гробокоп Мирон', title: 'никого не забывает', text: `Раз за партию: забери в руку обычного бойца силой до ${DIG_MAX} из сброса соперника. Лазутчиков и лекарей брать нельзя.` },
  { key: 'steward', name: 'Ключница Пава', title: 'всё припасла', passive: true, swaps: 1, text: 'Действует сразу: начинаешь партию с 11 картами вместо 10, но перед боем меняешь только 1 карту.' },
];
export const leaderByKey = (k) => LEADERS.find((l) => l.key === k);

// ---- Экземпляры карт ----
// id = игрок*100 + номер в колоде; дух знаменосца: игрок*100 + 90
const LIST = CARDS.flatMap((c) => Array(c.count).fill(c.key));
export const POOL_SIZE = LIST.length;
export const poolIds = (seat) => LIST.map((_, i) => seat * 100 + i);

// ---- Сбор колоды ----
// Набор карт у обоих игроков одинаковый, ограничения тоже
export const MIN_UNITS = 22;
export const MAX_SPECIALS = 10;
export function deckStats(ids) {
  const cs = ids.map(baseCard);
  const units = cs.filter((c) => c.type === 'unit');
  return { total: ids.length, units: units.length, specials: ids.length - units.length, heroes: units.filter((c) => has(c, 'hero')).length, power: units.reduce((a, c) => a + c.power, 0) };
}
// Пустая строка — колода годится, иначе чего не хватает
export function deckProblem(ids) {
  const d = deckStats(ids);
  if (d.units < MIN_UNITS) return `Добавь бойцов: ${d.units} из ${MIN_UNITS}`;
  if (d.specials > MAX_SPECIALS) return `Лишние особые карты: ${d.specials} из ${MAX_SPECIALS}`;
  return '';
}
const SPIRIT = 90;
export const ownerOf = (id) => Math.floor(id / 100);
export const baseCard = (id) => (id % 100 === SPIRIT ? BY_KEY.spirit : BY_KEY[LIST[id % 100]]);
export function cardOf(s, id) { return s.beasts && s.beasts.includes(id) ? BY_KEY.beast : baseCard(id); }
const has = (c, a) => c.ab.includes(a);
export const isPlainUnit = (c) => c.type === 'unit' && !has(c, 'hero');

export function shuffle(arr, rnd = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const ORDER = Object.fromEntries(CARDS.map((c, i) => [c.key, i]));
export function sortHand(hand) {
  const k = (id) => { const c = baseCard(id); return c.type === 'special' ? 1000 + ORDER[c.key] : c.rows[0] * 200 + c.power * 8 + ORDER[c.key] / 10; };
  return hand.slice().sort((a, b) => k(a) - k(b) || a - b);
}

const emptySide = () => ({ rows: [0, 1, 2].map(() => ({ cards: [], special: null, leaderHorn: false })) });

// ---- Начало матча ----
export function newMatch(prev, rnd = Math.random) {
  const first = prev && typeof prev.firstPlayer === 'number' ? 1 - prev.firstPlayer : (rnd() < 0.5 ? 0 : 1);
  const wins = prev && prev.wins ? prev.wins : [0, 0];
  return {
    game: 'rubezhi', phase: 'build', matchNo: prev && prev.matchNo ? prev.matchNo + 1 : 1,
    wins, totals: wins,
    round: 1, firstPlayer: first, starter: first, turn: first, turnAt: Date.now(),
    decks: [[], []], hands: [[], []], graves: [[], []], lives: [2, 2], rounds: [],
    ready: [false, false], swaps: [0, 0], leaders: [null, null], leaderUsed: [false, false],
    side: [emptySide(), emptySide()], weather: [], beasts: [], passed: [false, false],
    pending: null, peek: null, avenge: [0, 0], ev: null, evN: 0, log: [],
  };
}

// ---- Подсчёт силы ----
export function rowPower(s, seat, r) {
  const row = s.side[seat].rows[r];
  const cs = row.cards.map((id) => ({ id, c: cardOf(s, id) }));
  const weather = s.weather.some((id) => WEATHER_ROW[baseCard(id).key] === r);
  const bigHorn = row.leaderHorn || (row.special !== null && baseCard(row.special).key === 'horn');
  const brew = row.special !== null && baseCard(row.special).key === 'brew';
  const cards = cs.map(({ id, c }) => {
    if (c.type !== 'unit') return { id, power: 0, base: 0 };
    if (has(c, 'hero')) return { id, power: c.power, base: c.power };
    let p = weather ? Math.min(c.power, 1) : c.power;
    if (has(c, 'bond')) p *= cs.filter((x) => x.c.key === c.key).length;
    p += cs.filter((x) => x.id !== id && has(x.c, 'morale')).length * MORALE_BONUS;
    if (brew) p += BREW_BONUS;
    if (bigHorn || cs.some((x) => x.id !== id && has(x.c, 'horn'))) p *= 2;
    return { id, power: p, base: c.power };
  });
  return { cards, total: cards.reduce((a, x) => a + x.power, 0), weather, horn: bigHorn };
}
export const sidePower = (s, seat) => [0, 1, 2].reduce((a, r) => a + rowPower(s, seat, r).total, 0);

// ---- Вспомогательное ----
export function leaderBlocked(s, seat) {
  const mine = s.leaders[seat], opp = s.leaders[1 - seat];
  return opp === 'judge' && mine !== 'judge';
}
export function weatherInDeck(s, seat) {
  const seen = new Set(), out = [];
  for (const id of s.decks[seat]) { const k = baseCard(id).key; if (isWeather(k) && !seen.has(k)) { seen.add(k); out.push(id); } }
  return out.sort((a, b) => a - b);
}
export const revivable = (s, seat) => s.graves[seat].filter((id) => isPlainUnit(baseCard(id)));
// Гробокоп забирает обычного бойца силой до 5, но не лазутчика и не лекаря
export const diggable = (s, seat) => revivable(s, seat).filter((id) => baseCard(id).power <= DIG_MAX && !has(baseCard(id), 'spy') && !has(baseCard(id), 'medic'));
// Сколько карт можно поменять перед боем: зависит от вождя; кто ходит первым, меняет на одну больше
export function swapsOf(s, seat) {
  const l = leaderBlocked(s, seat) ? null : leaderByKey(s.leaders[seat]);
  return (l && l.swaps !== undefined ? l.swaps : SWAPS) + (s.firstPlayer === seat ? FIRST_SWAPS : 0);
}

// Пустая строка — вождя можно использовать; иначе причина, почему нельзя
export function leaderProblem(s, seat) {
  const l = leaderByKey(s.leaders[seat]);
  if (!l) return 'Вождь не выбран';
  if (leaderBlocked(s, seat)) return 'Способность заблокирована Судьёй соперника';
  if (l.passive) return 'Эта способность работает сама';
  if (s.leaderUsed[seat]) return 'Способность уже использована';
  const opp = 1 - seat;
  if (l.key === 'seer' && !weatherInDeck(s, seat).length) return 'В колоде не осталось погоды';
  if (l.key === 'dawn' && !s.weather.length) return 'На столе нет погоды';
  if (l.key === 'founder' && (s.side[seat].rows[2].leaderHorn || (s.side[seat].rows[2].special !== null))) return 'В осадном ряду место занято';
  if (l.key === 'breaker') {
    const p = rowPower(s, opp, 2);
    if (p.total < BURN_LIMIT) return `У соперника в осаде меньше ${BURN_LIMIT}`;
    if (!p.cards.some((x) => isPlainUnit(cardOf(s, x.id)))) return 'Сжигать некого';
  }
  if (l.key === 'owl' && !s.hands[opp].length) return 'У соперника нет карт';
  if (l.key === 'digger' && !diggable(s, opp).length) return 'В сбросе соперника некого забрать';
  return '';
}

function draw(s, seat, n) {
  const got = s.decks[seat].splice(-n, n);
  s.hands[seat] = sortHand([...s.hands[seat], ...got]);
  return got.length;
}
function toGrave(s, seat, id, dead) {
  s.beasts = s.beasts.filter((x) => x !== id);
  if (id % 100 === SPIRIT) return;
  s.graves[seat].push(id);
  if (dead && has(baseCard(id), 'avenger')) s.avenge[seat]++;
}
function summonSpirits(s, ev) {
  for (const p of [0, 1]) {
    if (!s.avenge[p]) continue;
    s.avenge[p] = 0;
    const id = p * 100 + SPIRIT;
    if (!s.side[p].rows[0].cards.includes(id)) { s.side[p].rows[0].cards.push(id); ev.push({ t: 'spirit', seat: p, id }); }
  }
}
function transform(s, seat, r, ev) {
  const row = s.side[seat].rows[r];
  if (row.special === null || baseCard(row.special).key !== 'brew') return;
  for (const id of row.cards) if (has(cardOf(s, id), 'shifter')) { s.beasts.push(id); ev.push({ t: 'beast', id }); }
}
// Сжечь сильнейших обычных бойцов в указанных рядах [[seat,row],...]
function burn(s, places, ev) {
  const list = [];
  for (const [p, r] of places) for (const x of rowPower(s, p, r).cards) if (isPlainUnit(cardOf(s, x.id))) list.push({ ...x, p, r });
  const max = Math.max(0, ...list.map((x) => x.power));
  const dead = max > 0 ? list.filter((x) => x.power === max) : [];
  for (const x of dead) {
    const row = s.side[x.p].rows[x.r];
    row.cards = row.cards.filter((id) => id !== x.id);
  }
  ev.push({ t: 'burn', ids: dead.map((x) => x.id), keys: dead.map((x) => cardOf(s, x.id).key) });
  for (const x of dead) toGrave(s, x.p, x.id, true);
  summonSpirits(s, ev);
}
function addWeather(s, id, ev) {
  const k = baseCard(id).key;
  if (s.weather.some((w) => baseCard(w).key === k)) toGrave(s, ownerOf(id), id, false);
  else s.weather.push(id);
  ev.push({ t: 'weather', kind: k });
}
function clearWeather(s, ev) {
  for (const id of s.weather) toGrave(s, ownerOf(id), id, false);
  s.weather = [];
  ev.push({ t: 'weather', kind: 'clear' });
}

// Выставить бойца на стол со всеми его способностями
function placeUnit(s, seat, id, row, ev) {
  const c = baseCard(id);
  if (!c.rows.includes(row)) throw new Error('В этот ряд карту ставить нельзя');
  const side = has(c, 'spy') ? 1 - seat : seat;
  s.side[side].rows[row].cards.push(id);
  ev.push({ t: has(c, 'hero') ? 'hero' : has(c, 'spy') ? 'spy' : 'unit', id, row, side });
  if (has(c, 'spy')) ev.push({ t: 'draw', n: draw(s, seat, 2) });
  if (has(c, 'muster')) {
    const same = (x) => baseCard(x).key === c.key;
    const more = [...s.hands[seat].filter(same), ...s.decks[seat].filter(same)];
    s.hands[seat] = s.hands[seat].filter((x) => !same(x));
    s.decks[seat] = s.decks[seat].filter((x) => !same(x));
    s.side[seat].rows[row].cards.push(...more);
    if (more.length) ev.push({ t: 'muster', n: more.length, ids: more });
  }
  transform(s, side, row, ev);
  if (has(c, 'burnRow') && rowPower(s, 1 - seat, 0).total >= BURN_LIMIT) burn(s, [[1 - seat, 0]], ev);
  if (has(c, 'medic') && revivable(s, seat).length) s.pending = { seat, kind: 'revive' };
}

// ---- Действия ----
export function applyAction(state, seat, a, rnd = Math.random) {
  const s = structuredClone(state);
  const ev = [];
  const done = (what) => { s.evN = (s.evN || 0) + 1; s.ev = { n: s.evN, seat, what, items: ev }; s.log = [...(s.log || []), s.ev].slice(-40); return s; };

  // Каждый выбирает вождя и колоду; когда готовы оба, сдаются карты
  if (s.phase === 'build') {
    if (a.type === 'unready') { s.ready[seat] = false; s.decks[seat] = []; s.leaders[seat] = null; return s; }
    if (a.type !== 'deck') throw new Error('Сначала собери колоду');
    if (s.ready[seat]) throw new Error('Ты уже готов, ждём соперника');
    if (!leaderByKey(a.leader)) throw new Error('Сначала выбери вождя');
    const ids = [...new Set(a.cards)];
    if (!ids.every((x) => poolIds(seat).includes(x))) throw new Error('В колоде чужая карта');
    const bad = deckProblem(ids);
    if (bad) throw new Error(bad);
    s.leaders[seat] = a.leader; s.decks[seat] = ids; s.ready[seat] = true;
    if (s.ready[0] && s.ready[1]) {
      for (const p of [0, 1]) { s.decks[p] = shuffle(s.decks[p], rnd); draw(s, p, HAND_SIZE); }
      s.ready = [false, false]; s.phase = 'prep';
    }
    return s;
  }

  if (s.phase === 'prep') {
    if (s.ready[seat]) throw new Error('Ты уже готов, ждём соперника');
    if (a.type === 'swap') {
      if (s.swaps[seat] >= swapsOf(s, seat)) throw new Error('Больше менять нельзя');
      const i = s.hands[seat].indexOf(a.card);
      if (i < 0) throw new Error('Этой карты нет в руке');
      const got = s.decks[seat].pop();
      s.hands[seat].splice(i, 1);
      s.hands[seat] = sortHand([...s.hands[seat], got]);
      s.decks[seat] = shuffle([...s.decks[seat], a.card], rnd);
      s.swaps[seat]++;
      return s;
    }
    if (a.type === 'ready') {
      s.ready[seat] = true;
      if (s.ready[0] && s.ready[1]) {
        for (const p of [0, 1]) if (s.leaders[p] === 'steward' && !leaderBlocked(s, p)) draw(s, p, 1);
        s.phase = 'battle'; s.turnAt = Date.now();
        ev.push({ t: 'start', first: s.turn });
        return done({ type: 'start' });
      }
      return s;
    }
    throw new Error('Бой ещё не начался');
  }

  if (a.type === 'next') {
    if (s.phase !== 'roundEnd') throw new Error('Раунд ещё не закончен');
    nextRound(s, ev);
    return done({ type: 'round' });
  }

  if (s.phase !== 'battle') throw new Error('Бой не идёт');
  if (s.turn !== seat) throw new Error('Сейчас ход соперника');

  if (s.pending) {
    if (a.type !== 'revive') throw new Error('Сначала выбери, кого вернуть из сброса');
    if (!revivable(s, seat).includes(a.card)) throw new Error('Этого бойца вернуть нельзя');
    s.pending = null;
    s.graves[seat] = s.graves[seat].filter((x) => x !== a.card);
    const c = baseCard(a.card);
    placeUnit(s, seat, a.card, a.row ?? c.rows[0], ev);
    if (!s.pending) advance(s, seat, ev);
    return done({ type: 'revive', key: c.key });
  }

  if (a.type === 'pass') {
    s.passed[seat] = true;
    ev.push({ t: 'pass', seat });
    advance(s, seat, ev);
    return done({ type: 'pass' });
  }

  if (a.type === 'leader') {
    const why = leaderProblem(s, seat);
    if (why) throw new Error(why);
    const key = s.leaders[seat], opp = 1 - seat;
    ev.push({ t: 'leader', key });
    if (key === 'seer') {
      if (!weatherInDeck(s, seat).includes(a.card)) throw new Error('Выбери погоду из колоды');
      s.decks[seat] = s.decks[seat].filter((x) => x !== a.card);
      addWeather(s, a.card, ev);
    } else if (key === 'dawn') { clearWeather(s, ev); ev.push({ t: 'draw', n: draw(s, seat, 1) }); }
    else if (key === 'founder') { s.side[seat].rows[2].leaderHorn = true; ev.push({ t: 'horn', row: 2 }); }
    else if (key === 'breaker') burn(s, [[opp, 2]], ev);
    else if (key === 'owl') {
      const seen = shuffle(s.hands[opp], rnd).slice(0, 3);
      const weak = seen.filter((x) => baseCard(x).type === 'unit').sort((x, y) => baseCard(x).power - baseCard(y).power)[0];
      s.peek = { seat, cards: seen, n: s.evN + 1 };
      if (weak !== undefined) { s.hands[opp] = s.hands[opp].filter((x) => x !== weak); toGrave(s, opp, weak, false); ev.push({ t: 'discard', seat: opp, id: weak }); }
    }
    else if (key === 'digger') {
      if (!diggable(s, opp).includes(a.card)) throw new Error('Выбери обычного бойца, но не лазутчика и не лекаря, из сброса соперника');
      s.graves[opp] = s.graves[opp].filter((x) => x !== a.card);
      s.hands[seat] = sortHand([...s.hands[seat], a.card]);
    }
    s.leaderUsed[seat] = true;
    advance(s, seat, ev);
    return done({ type: 'leader', key });
  }

  if (a.type === 'play') {
    const i = s.hands[seat].indexOf(a.card);
    if (i < 0) throw new Error('Этой карты нет в руке');
    const c = baseCard(a.card);
    s.hands[seat].splice(i, 1);
    if (c.type === 'unit') placeUnit(s, seat, a.card, a.row ?? c.rows[0], ev);
    else if (isWeather(c.kind)) addWeather(s, a.card, ev);
    else if (c.kind === 'clear') { clearWeather(s, ev); toGrave(s, seat, a.card, false); }
    else if (c.kind === 'burn') { toGrave(s, seat, a.card, false); burn(s, [0, 1].flatMap((p) => [0, 1, 2].map((r) => [p, r])), ev); }
    else if (c.kind === 'horn' || c.kind === 'brew') {
      const row = s.side[seat].rows[a.row];
      if (!row) throw new Error('Выбери ряд');
      if (row.special !== null || row.leaderHorn) throw new Error('В этом ряду место уже занято');
      row.special = a.card;
      ev.push({ t: c.kind, row: a.row });
      transform(s, seat, a.row, ev);
    } else if (c.kind === 'decoy') {
      const row = s.side[seat].rows.find((r) => r.cards.includes(a.target));
      if (!row || a.target % 100 === SPIRIT || !isPlainUnit(baseCard(a.target))) throw new Error('Выбери своего обычного бойца на столе');
      row.cards[row.cards.indexOf(a.target)] = a.card;
      s.beasts = s.beasts.filter((x) => x !== a.target);
      s.hands[seat] = sortHand([...s.hands[seat], a.target]);
      ev.push({ t: 'decoy', key: baseCard(a.target).key });
    }
    if (!s.pending) advance(s, seat, ev);
    return done({ type: 'play', key: c.key });
  }
  throw new Error('Неизвестное действие');
}

// Кому ходить дальше; у кого не осталось ходов, тот пасует сам
function advance(s, seat, ev) {
  s.turnAt = Date.now();
  const stuck = (p) => !s.passed[p] && !s.hands[p].length && leaderProblem(s, p) !== '';
  for (const p of [1 - seat, seat]) if (stuck(p)) { s.passed[p] = true; ev.push({ t: 'pass', seat: p, auto: true }); }
  if (s.passed[0] && s.passed[1]) return finishRound(s, ev);
  s.turn = s.passed[1 - seat] ? seat : 1 - seat;
}

function finishRound(s, ev) {
  const score = [sidePower(s, 0), sidePower(s, 1)];
  const winner = score[0] > score[1] ? 0 : score[1] > score[0] ? 1 : null;
  s.rounds.push({ score, winner });
  for (const p of [0, 1]) if (winner !== p) s.lives[p]--;
  s.phase = 'roundEnd';
  if (s.lives[0] <= 0 || s.lives[1] <= 0) {
    s.phase = 'matchEnd';
    s.winner = s.lives[0] > 0 ? 0 : s.lives[1] > 0 ? 1 : null;
    if (s.winner !== null) { s.wins = s.wins.map((w, i) => w + (i === s.winner ? 1 : 0)); s.totals = s.wins; }
  }
  ev.push({ t: 'end', winner });
}

function nextRound(s, ev) {
  const { winner } = s.rounds[s.rounds.length - 1];
  for (const p of [0, 1]) for (const row of s.side[p].rows) {
    for (const id of row.cards) toGrave(s, p, id, true);
    if (row.special !== null) toGrave(s, p, row.special, false);
  }
  for (const id of s.weather) toGrave(s, ownerOf(id), id, false);
  s.side = [emptySide(), emptySide()];
  s.weather = []; s.beasts = []; s.passed = [false, false]; s.pending = null; s.peek = null;
  s.round++;
  // Знамя Стужени: победитель раунда берёт карту
  if (winner !== null) ev.push({ t: 'banner', seat: winner, n: draw(s, winner, 1) });
  // Начинает победитель; при ничьей тот, кто в прошлый раз ходил вторым
  s.starter = winner !== null ? winner : 1 - s.starter;
  s.phase = 'battle';
  ev.push({ t: 'start', first: s.starter });
  summonSpirits(s, ev);
  advance(s, 1 - s.starter, ev);
}
