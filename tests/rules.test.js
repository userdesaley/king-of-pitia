// Rule tests. Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { GAME_CONFIG, INGREDIENTS, levelForServed, levelParams } from '../src/config.js';
import { createGameState } from '../src/game/state.js';
import { generateOrder } from '../src/game/orders.js';
import { addIngredient, refillTray } from '../src/game/trays.js';
import { createCustomer, customerAngerStep, spawnCustomer, spawnStep } from '../src/game/customers.js';
import { catStep, scareCat } from '../src/game/cat.js';
import { isTapeReady, useRadio, useTape } from '../src/game/tape.js';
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

test('player names keep Hebrew and drop markup', () => {
  assert.equal(sanitizeName('  דסלי  '), 'דסלי');
  assert.equal(sanitizeName('<b>x</b>'), 'bxb');
  assert.equal(sanitizeName('אבגדהוזחטיכלמנ').length, 12);
});
