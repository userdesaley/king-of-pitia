import { GAME_CONFIG, currentLevel, doubleOrderChance, levelParams } from '../config.js';
import { crier, inspector, isCrying } from './abilities.js';
import { shiftCustomer } from './shifts.js';

let nextCustomerId = 1;

export function chooseRank(level, queue = []) {
  const commanderHere = queue.some((customer) => customer.type === 'commander'); // never two at once
  const allowed = GAME_CONFIG.rankSpawnWeights.filter((entry) => level >= entry.minLevel && !(commanderHere && entry.type === 'commander'));
  const total = allowed.reduce((sum, entry) => sum + entry.weight, 0);
  let value = Math.random() * total;
  for (const entry of allowed) {
    value -= entry.weight;
    if (value <= 0) return entry.type;
  }
  return 'regular';
}

// wanted = { type, double, crying } lets practice mode call a specific soldier.
export function createCustomer(level, wanted = {}) {
  const type = wanted.type ?? chooseRank(level, wanted.queue);
  const double = type === 'combat' && (wanted.double ?? Math.random() < doubleOrderChance(level));
  const rank = GAME_CONFIG.customerRanks[type];
  // Patience is fixed when the soldier arrives: level patience, scaled by the rank (commanders are more patient).
  // Anger rises with rank and level: patience shortens by levelParams, with a small
  // additional per-level multiplier so advanced stages feel progressively tenser.
  const levelAngerMultiplier = 1 + Math.max(0, level - 1) * GAME_CONFIG.angerLevelStep;
  const seconds = levelParams(level).patience / (rank.baseAnger / GAME_CONFIG.baseAngerReference) / levelAngerMultiplier;
  const anger = wanted.crying ? GAME_CONFIG.privateCryAnger + 2 : wanted.anger ?? 0;
  let angerRate = 100 / seconds * (wanted.pace ?? 1);
  if (wanted.fair && anger > 0) angerRate = Math.min(angerRate, (100 - anger) / (GAME_CONFIG.officerWalkSeconds + GAME_CONFIG.upsetGraceSeconds));
  return {
    id: `customer-${nextCustomerId++}`,
    type,
    label: rank.label,
    anger,
    cries: type === 'regular' && (Boolean(wanted.crying) || level >= GAME_CONFIG.privateMinLevel),
    pitasLeft: double ? GAME_CONFIG.fighterPitas : 1,
    doubleOrder: double,
    pounds: type === 'combat' && (double || level >= GAME_CONFIG.fighterMinLevel),
    inspectLeft: type === 'officer' ? wanted.inspect ?? GAME_CONFIG.officerInspectSeconds : 0,
    poundTimer: 0,
    angerRate,
    bobOffset: Math.random() * Math.PI * 2,
    createdAt: Date.now(),
  };
}

export function spawnCustomer(state, wanted) {
  if (state.queue.length >= GAME_CONFIG.maxQueue) return null;
  const occupied = new Set(state.queue.map((customer) => customer.slot));
  const available = [0, 1, 2, 3].filter((slot) => !occupied.has(slot));
  const customer = createCustomer(currentLevel(state), { queue: state.queue, ...(state.shift ? shiftCustomer(state) : {}), ...wanted });
  customer.slot = available[Math.floor(Math.random() * available.length)];
  customer.arrivesAt = state.elapsed + GAME_CONFIG.officerWalkSeconds;
  state.queue.push(customer);
  return customer;
}

export function customerAngerStep(state, dt) {
  if (state.gameOver || state.tapePlaying) return null; // the tape calms everyone
  const onlyCommander = state.radioAwayTimer > 0 || state.attentionTimer > 0; // the others are away, or at attention
  const speed = inspector(state) ? GAME_CONFIG.officerAngerSpeed : 1;
  const limit = state.noLose ? 99 : 100; // practice mode can switch losing off
  const crying = Boolean(crier(state));
  for (const customer of state.queue) {
    if (onlyCommander && customer.type !== 'commander') continue;
    const upset = crying && !isCrying(customer) ? GAME_CONFIG.privateCrySpeed : 1;
    const held = customer.type === 'officer' ? 1 : speed; // his own inspection doesn't calm him
    customer.anger = Math.min(limit, customer.anger + customer.angerRate * held * upset * dt);
    if (customer.anger >= 100) return customer;
  }
  return null;
}

// Live difficulty: keeps the stand filled to the level's target, and if the player is slow
// (nobody served / arrived for slowJoin seconds) one extra soldier joins on top of the target.
export function spawnStep(state, dt) {
  const params = levelParams(currentLevel(state));
  const length = state.queue.length;
  let spawn = false;
  if (length < params.target) {
    state.slowTimer = 0;
    state.refillTimer += dt;
    if (state.refillTimer >= (length === 0 ? GAME_CONFIG.refillDelayEmpty : GAME_CONFIG.refillDelay)) spawn = true;
  } else {
    state.refillTimer = 0;
    if (length < Math.min(GAME_CONFIG.maxQueue, params.target + 1)) {
      state.slowTimer += dt;
      if (state.slowTimer >= params.slowJoin) spawn = true;
    } else state.slowTimer = 0;
  }
  if (!spawn) return null;
  state.refillTimer = 0;
  state.slowTimer = 0;
  return spawnCustomer(state);
}
