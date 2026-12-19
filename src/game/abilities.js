// What each rank does for the player. One function per ability; main.js shows the result.
import { GAME_CONFIG } from '../config.js';
import { scareCat } from './cat.js';
import { orderIsExact } from './orders.js';

// Combat soldier: after his first pita he calms down a little and stays for the second.
// Returns true if he still wants more. Everyone else leaves after one.
export function takePita(customer) {
  customer.pitasLeft = (customer.pitasLeft ?? 1) - 1;
  if (customer.pitasLeft <= 0) return false;
  customer.anger = Math.max(0, customer.anger - GAME_CONFIG.fighterCalm);
  customer.poundTimer = 0;
  return true;
}
export function servePoints(customer) {
  if (customer.type === 'commander') return GAME_CONFIG.commanderBonus;
  return customer.doubleOrder && customer.pitasLeft === 1 ? GAME_CONFIG.fighterLastBonus : GAME_CONFIG.serveBonus;
}

// A nearly furious fighter pounds the counter: food falls from a random tray, but any cat runs away.
export function poundStep(state, dt) {
  const events = [];
  if (state.gameOver || state.tapePlaying || state.radioAwayTimer > 0 || state.attentionTimer > 0) return events;
  for (const customer of state.queue) {
    if (!customer.pounds) continue;
    if (customer.anger < GAME_CONFIG.fighterPoundAnger) { customer.poundTimer = 0; continue; }
    customer.poundTimer += dt;
    if (customer.poundTimer < GAME_CONFIG.fighterPoundSeconds) continue;
    customer.poundTimer = 0;
    const stocked = state.trays.map((tray, i) => (tray.stockUnits > 0 ? i : -1)).filter((i) => i >= 0);
    const tray = stocked.length ? stocked[Math.floor(Math.random() * stocked.length)] : null;
    if (tray !== null) state.trays[tray].stockUnits = Math.max(0, state.trays[tray].stockUnits - GAME_CONFIG.fighterSpillUnits);
    state.stats.pounds += 1;
    events.push({ customer, tray, scaredCat: scareCat(state).ok });
  }
  return events;
}

// Officer: his inspection starts when he reaches the counter and lasts a few seconds. Until it ends every wrong
// ingredient costs more, but everyone else in line gets angry more slowly.
export function inspector(state) {
  if (state.radioAwayTimer > 0) return null;
  return state.queue.find((customer) => customer.inspectLeft > 0 && state.elapsed >= (customer.arrivesAt ?? 0)) || null;
}
// Returns 'start' or 'end' when an inspection begins or is over.
export function inspectStep(state, dt) {
  let event = null;
  for (const customer of state.queue) {
    if (!(customer.inspectLeft > 0) || state.elapsed < (customer.arrivesAt ?? 0)) continue;
    if (!customer.inspecting) { customer.inspecting = true; event = 'start'; }
    customer.inspectLeft = Math.max(0, customer.inspectLeft - dt);
    if (customer.inspectLeft === 0) event = 'end';
  }
  return event;
}
// Call while the finished pita is still in state.pita. Returns the points for this serving and uses up a waiting double;
// a perfect pita that reaches the officer during his inspection doubles the serving after it.
export function scoreServing(state, customer) {
  const doubled = state.doubleNext, perfect = orderIsExact(state.pita, state.activeOrder);
  const approved = customer.type === 'officer' && perfect && customer.inspectLeft > 0;
  state.doubleNext = approved;
  return { points: servePoints(customer) * (doubled ? GAME_CONFIG.officerMultiplier : 1), doubled, perfect, approved };
}

// Private: when he is nearly out of patience he bursts into tears, and that gets on everyone else's nerves.
export function isCrying(customer) {
  return Boolean(customer.cries) && customer.anger >= GAME_CONFIG.privateCryAnger;
}
export function crier(state) {
  if (state.tapePlaying || state.radioAwayTimer > 0 || state.attentionTimer > 0) return null;
  return state.queue.find((customer) => isCrying(customer) && state.elapsed >= (customer.arrivesAt ?? 0)) || null;
}
// Returns the private who has just started the crying, or null.
export function cryStep(state) {
  const customer = crier(state), started = customer && !state.crying;
  state.crying = Boolean(customer);
  if (started) state.stats.cries += 1;
  return started ? customer : null;
}
// Call after the served customer has left the queue.
export function calmLine(state, amount = GAME_CONFIG.privateRelief) {
  for (const customer of state.queue) customer.anger = Math.max(0, customer.anger - amount);
}

// Base commander: the moment he reaches the counter everyone else stands at attention (no anger, crying or pounding).
// Returns him once, when it begins.
export function attentionStep(state, dt) {
  state.attentionTimer = Math.max(0, state.attentionTimer - dt);
  const commander = state.queue.find((customer) => customer.type === 'commander' && !customer.saluted && state.elapsed >= (customer.arrivesAt ?? 0));
  if (!commander) return null;
  commander.saluted = true;
  state.attentionTimer = GAME_CONFIG.commanderAttentionSeconds;
  return commander;
}
// Who is at the counter right now: during the radio call only the commander stays.
export function presentQueue(state) {
  return state.radioAwayTimer > 0 ? state.queue.filter((customer) => customer.type === 'commander') : state.queue;
}

// NCO: he runs the storeroom. Serving him fills the emptiest tray to the top.
export function ncoRefill(state) {
  let index = 0;
  state.trays.forEach((tray, i) => { if (tray.stockUnits < state.trays[index].stockUnits) index = i; });
  if (state.trays[index].stockUnits >= 10) return null; // everything is full already
  const units = 10 - state.trays[index].stockUnits;
  state.trays[index].stockUnits = 10;
  return { index, units };
}
