// Rule tests. Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { GAME_CONFIG, INGREDIENTS, doubleOrderChance, levelForServed, levelParams, servedForLevel } from '../src/config.js';
import { createGameState } from '../src/game/state.js';
import { generateOrder } from '../src/game/orders.js';
import { addIngredient, refillTray } from '../src/game/trays.js';
import { createCustomer, customerAngerStep, spawnCustomer, spawnStep } from '../src/game/customers.js';
import { catStep, scareCat } from '../src/game/cat.js';
import { attentionStep, calmLine, crier, cryStep, inspectStep, inspector, ncoRefill, poundStep, presentQueue, scoreServing, servePoints, takePita } from '../src/game/abilities.js';
import { isTapeReady, useRadio, useTape } from '../src/game/tape.js';
import { SHIFTS, beginShift, countStars, isUnlocked, saveStars, shiftProgress, shiftStars, shiftStep } from '../src/game/shifts.js';
import { serve } from '../src/game/serving.js';
import { PLAYERS, measure } from './bot.js';
import { sanitizeName } from '../src/game/scoring.js';

const withPita = (needed = {}) => {
  const state = createGameState();
  state.pita = Object.fromEntries(INGREDIENTS.map(({ id }) => [id, 0]));
  state.remainingCounts = { falafel: 0, fries: 0, salad: 0, hummus: 0, ...needed };
  return state;
};

test('a needed ingredient scores, an extra one costs points', () => {
  const state = withPita({ falafel: 1 });
  assert.deepEqual(addIngredient(state, 'falafel'), { ok: true, extra: false, points: 1, remaining: 0 });
  assert.equal(addIngredient(state, 'falafel').points, -GAME_CONFIG.extraPenalty);
  assert.equal(state.trays[0].stockUnits, 8);
});

test('no pita or an empty tray means nothing is added', () => {
  const state = withPita({ falafel: 1 });
  state.trays[0].stockUnits = 0;
  assert.equal(addIngredient(state, 'falafel').ok, false);
  state.pita = null;
  assert.equal(addIngredient(state, 'salad').ok, false);
});

test('tray stock never drops below zero or rises above full', () => {
  for (let refills = 1; refills <= 5; refills += 1) {
    const state = withPita({ falafel: 99 });
    state.trays[0].stockUnits = 0;
    for (let i = 0; i < refills; i += 1) refillTray(state, 'falafel');
    assert.ok(state.trays[0].stockUnits <= 10);
    while (addIngredient(state, 'falafel').ok) assert.ok(state.trays[0].stockUnits >= 0);
    assert.equal(state.trays[0].stockUnits, 0);
  }
});

test('every order has falafel and the right size for its level', () => {
  for (let level = 1; level <= 12; level += 1) {
    const [min, max] = levelParams(level).order;
    for (let i = 0; i < 200; i += 1) {
      const order = generateOrder(level), total = Object.values(order).reduce((a, b) => a + b, 0);
      assert.ok(order.falafel >= 1 && total >= min && total <= max);
      assert.ok(Object.values(order).every((n) => n >= 0));
    }
  }
});

test('levels only go up', () => {
  let last = 0;
  for (let served = 0; served < 200; served += 1) { const level = levelForServed(served); assert.ok(level >= last); last = level; }
});

test('at most four customers, each in a place of their own', () => {
  const state = createGameState();
  state.served = 60;
  for (let i = 0; i < 8; i += 1) spawnCustomer(state);
  assert.equal(state.queue.length, 4);
  assert.deepEqual(state.queue.map((c) => c.slot).sort(), [0, 1, 2, 3]);
});

test('higher ranks lose patience faster', () => {
  const speed = { regular: 0, combat: 0, staff: 0, officer: 0, commander: 0 };
  for (let i = 0; i < 20000 && Object.values(speed).includes(0); i += 1) { const c = createCustomer(8); speed[c.type] = c.angerRate; }
  const order = [speed.regular, speed.combat, speed.staff, speed.officer, speed.commander];
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
});

test('a full anger meter ends the game; the tape and the radio hold it', () => {
  const state = createGameState();
  spawnCustomer(state);
  state.tapePlaying = true;
  assert.equal(customerAngerStep(state, 1000), null);
  state.tapePlaying = false; state.radioAwayTimer = 5;
  assert.equal(customerAngerStep(state, 1000), null);
  state.radioAwayTimer = 0;
  assert.equal(customerAngerStep(state, 1000), state.queue[0]);
});

test('an empty stand gets a new customer', () => {
  const state = createGameState();
  let arrived = null;
  for (let i = 0; i < 100 && !arrived; i += 1) arrived = spawnStep(state, .1);
  assert.ok(arrived);
});

test('the tape needs 100 new points and calms everyone', () => {
  const state = createGameState();
  spawnCustomer(state); state.queue[0].anger = 80; state.score = 99;
  assert.equal(useTape(state).ok, false);
  state.score = 100;
  assert.equal(useTape(state).ok, true);
  assert.equal(state.queue[0].anger, 0);
  assert.equal(isTapeReady(state), false);
});

test('the radio costs 60 points and keeps the anger', () => {
  const state = createGameState();
  spawnCustomer(state); state.queue[0].anger = 50; state.score = 70;
  assert.equal(useRadio(state).ok, true);
  assert.equal(state.score, 10);
  assert.equal(state.queue[0].anger, 50);
  assert.equal(useRadio(state).ok, false);
});

test('the cat waits for level 2, eats one tray and can be shooed', () => {
  const state = createGameState();
  for (let i = 0; i < 600; i += 1) catStep(state, .1);
  assert.equal(state.cat, null);
  state.served = 5; state.catTimer = 0;
  assert.equal(catStep(state, .1)[0].type, 'arrive');
  const tray = state.trays[state.cat.tray];
  for (let i = 0; i < 40; i += 1) catStep(state, .1);
  assert.ok(tray.stockUnits < 10 && tray.stockUnits >= 0);
  assert.equal(scareCat(state).ok, true);
  assert.equal(scareCat(state).ok, false);
});

const blackCat = (level6 = 35) => {
  const state = createGameState(), random = Math.random;
  state.served = level6; state.catTimer = 0;
  Math.random = () => .01;
  try { assert.equal(catStep(state, .1)[0].kind, 'big'); } finally { Math.random = random; }
  return { state, tray: state.trays[state.cat.tray] };
};

test('the black cat gives time to react before it eats', () => {
  for (const served of [35, 47, 200, 1000]) {
    const { state, tray } = blackCat(served);
    for (let t = 0; t < 2.4; t += .1) catStep(state, .1);
    assert.equal(tray.stockUnits, 10);
    assert.equal(scareCat(state).saved, true);
  }
});

test('a late swat saves part of the tray, no swat loses all of it', () => {
  const late = blackCat();
  while (late.state.cat.bites < 2) catStep(late.state, .1);
  assert.equal(late.tray.stockUnits, 6);
  assert.equal(scareCat(late.state).saved, false);
  const never = blackCat();
  for (let i = 0; i < 100 && never.state.cat; i += 1) catStep(never.state, .1);
  assert.equal(never.tray.stockUnits, 0);
  assert.equal(never.state.cat, null);
});

test('serving the NCO fills only the emptiest tray', () => {
  const state = createGameState();
  [4, 7, 1.5, 9].forEach((n, i) => { state.trays[i].stockUnits = n; });
  assert.deepEqual(ncoRefill(state), { index: 2, units: 8.5 });
  assert.deepEqual(state.trays.map((t) => t.stockUnits), [4, 7, 10, 9]);
  state.trays.forEach((t) => { t.stockUnits = 10; });
  assert.equal(ncoRefill(state), null);
});

test('cats come sooner while an NCO waits', () => {
  const wait = (type) => { const state = createGameState(); state.served = 10; state.catTimer = 9; state.queue.push({ type }); let t = 0; while (!state.cat) { catStep(state, .1); t += .1; } return t; };
  assert.ok(wait('staff') < wait('regular') * .75);
});

const fighterAt = (level, double = true) => createCustomer(level, { type: 'combat', double });

test('double orders are rare at first and grow with the level', () => {
  const share = (level) => { let n = 0; for (let i = 0; i < 4000; i += 1) n += createCustomer(level, { type: 'combat' }).doubleOrder; return n / 4000; };
  assert.equal(share(2), 0);
  for (const [level, expected] of [[3, .1], [6, .4], [10, .8], [20, .8]]) { assert.ok(Math.abs(doubleOrderChance(level) - expected) < 1e-9); assert.ok(Math.abs(share(level) - expected) < .05); }
});

test('practice mode finds the right starting point for every level', () => {
  for (let level = 1; level <= 12; level += 1) { assert.equal(levelForServed(servedForLevel(level)), level); if (level > 1) assert.equal(levelForServed(servedForLevel(level) - 1), level - 1); }
});

test('the inspection is short and slows everyone down', () => {
  const state = createGameState(), officer = createCustomer(5, { type: 'officer' }), soldier = createCustomer(5, { type: 'regular' });
  state.queue.push(officer, soldier);
  customerAngerStep(state, 1);
  const slow = soldier.anger;
  assert.equal(inspectStep(state, .1), 'start');
  let t = .1; while (inspectStep(state, .1) !== 'end') t += .1;
  assert.ok(t < 9);
  assert.equal(inspector(state), null);
  soldier.anger = 0; customerAngerStep(state, 1);
  assert.ok(Math.abs(soldier.anger - slow * 2) < 1e-9);
});

test('a crying private makes the others angrier, without adding up', () => {
  const rise = (criers) => {
    const state = createGameState(), nco = createCustomer(5, { type: 'staff' });
    state.queue.push(nco); for (let i = 0; i < criers; i += 1) state.queue.push(createCustomer(5, { type: 'regular', crying: true }));
    const before = state.queue.map((c) => c.anger); customerAngerStep(state, .1);
    return state.queue.map((c, i) => (c.anger - before[i]) / (c.angerRate * .1));
  };
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ${b}`);
  near(rise(0)[0], 1); near(rise(1)[0], 1.5); near(rise(3)[0], 1.5); near(rise(3)[1], 1);
});

test('crying starts once, stops with the tape, and not before level 3', () => {
  assert.equal(createCustomer(2, { type: 'regular' }).cries, false);
  const state = createGameState(), soldier = createCustomer(3, { type: 'regular' });
  state.queue.push(soldier);
  assert.equal(cryStep(state), null);
  soldier.anger = 80;
  assert.equal(cryStep(state), soldier);
  assert.equal(cryStep(state), null);
  state.tapePlaying = true;
  assert.equal(crier(state), null);
});

test('comforting the private calms the rest of the line', () => {
  const state = createGameState();
  state.queue.push({ anger: 50 }, { anger: 4 });
  calmLine(state);
  assert.deepEqual(state.queue.map((c) => c.anger), [40, 0]);
});

test('everyone but the commander freezes when he arrives, once', () => {
  const state = createGameState(), boss = createCustomer(7, { type: 'commander' }), fighter = createCustomer(7, { type: 'combat' }), soldier = createCustomer(7, { type: 'regular', crying: true });
  fighter.anger = 80; boss.arrivesAt = 2; state.queue.push(fighter, soldier, boss);
  assert.equal(attentionStep(state, .1), null); // still walking in
  state.elapsed = 2;
  assert.equal(attentionStep(state, .1), boss);
  assert.equal(attentionStep(state, .1), null);
  const before = [fighter.anger, soldier.anger];
  assert.equal(crier(state), null);
  for (let i = 0; i < 25; i += 1) { customerAngerStep(state, .1); attentionStep(state, .1); assert.equal(poundStep(state, .1).length, 0); }
  assert.deepEqual([fighter.anger, soldier.anger], before);
  assert.ok(boss.anger > 0);
  for (let i = 0; i < 10; i += 1) attentionStep(state, .1);
  customerAngerStep(state, .1);
  assert.ok(fighter.anger > before[0]);
});

test('the radio leaves the commander at the counter, still getting angry', () => {
  const state = createGameState(), boss = createCustomer(7, { type: 'commander' }), soldier = createCustomer(7, { type: 'regular' });
  state.score = 200; state.queue.push(boss);
  assert.equal(useRadio(state).ok, false); // nobody would move
  assert.equal(state.score, 200);
  state.queue.push(soldier);
  assert.equal(useRadio(state).ok, true);
  assert.deepEqual(presentQueue(state), [boss]);
  customerAngerStep(state, 1);
  assert.ok(boss.anger > 0); assert.equal(soldier.anger, 0);
});

test('the commander is worth 20, doubled 40', () => {
  const state = withPita(), boss = createCustomer(7, { type: 'commander' });
  assert.equal(scoreServing(state, boss).points, 20);
  state.doubleNext = true;
  assert.equal(scoreServing(state, boss).points, 40);
});

test('commanders and officers are neither rare nor common, and never two commanders', () => {
  const count = { commander: 0, officer: 0 }, n = 20000;
  for (let i = 0; i < n; i += 1) { const { type } = createCustomer(8); if (type in count) count[type] += 1; }
  assert.ok(Math.abs(count.commander / n - 1 / 14) < .01); assert.ok(Math.abs(count.officer / n - 1 / 8.7) < .012);
  const state = createGameState(); state.served = 100; state.queue.push({ type: 'commander', slot: 0 });
  for (let i = 0; i < 500; i += 1) { spawnCustomer(state); assert.notEqual(state.queue.pop().type, 'commander'); }
});

const inShift = (id) => { const state = createGameState(); beginShift(state, SHIFTS.find((s) => s.id === id)); return state; };

test('a shift ends on time and stars need the goal first', () => {
  const state = inShift('1-1'), { def } = state.shift;
  let t = 0; while (!shiftStep(state, .5)) t += .5;
  assert.equal(Math.round(t + .5), def.seconds);
  state.score = def.score;
  assert.deepEqual(shiftStars(state), [false, false, false]);
  state.stats.pitas = def.goal.count;
  assert.deepEqual(shiftStars(state), [true, true, true]);
  state.stats.extras = 1; state.score = def.score - 1;
  assert.deepEqual(shiftStars(state), [true, false, false]);
});

test('only the soldiers of the shift arrive, and the featured one often enough', () => {
  for (const shift of SHIFTS) {
    const state = createGameState(); beginShift(state, shift);
    let since = 0;
    for (let i = 0; i < 200; i += 1) {
      const c = spawnCustomer(state); state.queue = [];
      assert.ok(c.type in shift.ranks || c.type === shift.feature?.type, `${shift.id} ${c.type}`);
      const featured = shift.feature && c.type === shift.feature.type && (!shift.feature.double || c.doubleOrder);
      since = featured ? 0 : since + 1;
      if (shift.feature) assert.ok(since < shift.feature.every, `${shift.id} waited ${since}`);
    }
  }
});

test('servings are counted for the goal', () => {
  const state = inShift('2-2'), fighter = createCustomer(3, { type: 'combat', double: true });
  state.queue.push(fighter);
  const hand = () => { state.pita = { ...state.activeOrder }; return serve(state, fighter); };
  assert.equal(hand().wantsMore, true);
  assert.equal(shiftProgress(state).now, 0);
  assert.equal(hand().points, 15);
  assert.equal(shiftProgress(state).now, 1);
  assert.equal(state.queue.length, 0);
});

test('stars add up between tries and open the next shift', () => {
  assert.equal(isUnlocked({}, '1-1'), true);
  assert.equal(isUnlocked({}, '1-2'), false);
  saveStars('1-1', [true, false, true]);
  const stars = saveStars('1-1', [true, true, false]);
  assert.deepEqual(stars, [true, true, true]);
  assert.equal(countStars({ '1-1': stars }), 3);
  assert.equal(isUnlocked({ '1-1': stars }, '1-2'), true);
});

test('every shift is fair for a simulated player', () => {
  for (const shift of SHIFTS) {
    const average = measure(shift, PLAYERS.average, 40), good = measure(shift, PLAYERS.good, 40);
    assert.ok(good.goal >= .45, `${shift.id}: good players reach the goal in ${good.goal}`);
    assert.ok(good.goal >= average.goal - .1, `${shift.id}: skill should matter`);
  }
});

test('practice mode can switch losing off', () => {
  const state = createGameState(); spawnCustomer(state); state.noLose = true;
  assert.equal(customerAngerStep(state, 1000), null);
  assert.equal(state.queue[0].anger, 99);
});

test('a double order is two pitas, everyone else wants one', () => {
  const fighter = fighterAt(3);
  fighter.anger = 50;
  assert.equal(servePoints(fighter), 5);
  assert.equal(takePita(fighter), true);
  assert.equal(fighter.anger, 20);
  assert.equal(servePoints(fighter), 15);
  assert.equal(takePita(fighter), false);
  for (let i = 0; i < 300; i += 1) { const c = createCustomer(9); if (c.type !== 'combat') { assert.equal(servePoints(c), c.type === 'commander' ? 20 : 5); assert.equal(takePita(c), false); } }
});

test('a nearly furious fighter spills food and scares the cat', () => {
  const state = createGameState(), fighter = fighterAt(5), stock = () => state.trays.reduce((sum, t) => sum + t.stockUnits, 0);
  state.queue.push(fighter);
  const wait = (seconds) => { const events = []; for (let t = 0; t < seconds; t += .1) events.push(...poundStep(state, .1)); return events; };
  fighter.anger = 60;
  assert.equal(wait(5).length, 0);
  fighter.anger = 80; state.cat = { kind: 'regular', tray: 0, bites: 0 };
  assert.equal(wait(1.6)[0].scaredCat, true);
  assert.equal(state.cat, null);
  assert.equal(stock(), 39);
  state.tapePlaying = true;
  assert.equal(wait(5).length, 0);
  state.tapePlaying = false;
  state.trays.forEach((t) => { t.stockUnits = .5; });
  wait(10);
  assert.ok(state.trays.every((t) => t.stockUnits >= 0));
});

test('mistakes cost 10 only while the officer is at the counter', () => {
  const state = withPita({ falafel: 0 }), officer = { type: 'officer', arrivesAt: 2, inspectLeft: 8 };
  assert.equal(inspector(state), null);
  state.queue.push(officer);
  assert.equal(inspector(state), null); // still walking in
  state.elapsed = 2;
  assert.equal(inspector(state), officer);
  assert.equal(addIngredient(state, 'falafel', GAME_CONFIG.officerPenalty).points, -10);
  assert.equal(addIngredient(state, 'falafel').points, -5);
  state.radioAwayTimer = 5;
  assert.equal(inspector(state), null);
});

test('a perfect pita for the officer doubles exactly one serving', () => {
  const state = withPita(), officer = { type: 'officer', pitasLeft: 1, inspectLeft: 5 }, soldier = { type: 'regular', pitasLeft: 1 }, fighter = { type: 'combat', doubleOrder: true, pitasLeft: 1 };
  state.activeOrder = { falafel: 1, fries: 0, salad: 0, hummus: 0 };
  state.pita.falafel = 1;
  assert.deepEqual(scoreServing(state, soldier), { points: 5, doubled: false, perfect: true, approved: false });
  assert.equal(state.doubleNext, false);
  assert.equal(scoreServing(state, officer).points, 5);
  assert.equal(state.doubleNext, true);
  assert.equal(scoreServing(state, fighter).points, 30);
  assert.equal(scoreServing(state, soldier).points, 5);
  state.pita.hummus = 1; // a wrong ingredient
  assert.equal(scoreServing(state, officer).points, 5);
  assert.equal(state.doubleNext, false);
});

test('player names keep Hebrew and drop markup', () => {
  assert.equal(sanitizeName('  דסלי  '), 'דסלי');
  assert.equal(sanitizeName('<b>x</b>'), 'bxb');
  assert.equal(sanitizeName('אבגדהוזחטיכלמנ').length, 12);
});
