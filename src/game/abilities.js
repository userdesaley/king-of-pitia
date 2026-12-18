// What each rank does for the player. One function per ability; main.js shows the result.
import { GAME_CONFIG } from '../config.js';
import { scareCat } from './cat.js';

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
  return customer.doubleOrder && customer.pitasLeft === 1 ? GAME_CONFIG.fighterLastBonus : GAME_CONFIG.serveBonus;
}

// A nearly furious fighter pounds the counter: food falls from a random tray, but any cat runs away.
export function poundStep(state, dt) {
  const events = [];
  if (state.gameOver || state.tapePlaying || state.radioAwayTimer > 0) return events;
  for (const customer of state.queue) {
    if (!customer.doubleOrder) continue;
    if (customer.anger < GAME_CONFIG.fighterPoundAnger) { customer.poundTimer = 0; continue; }
    customer.poundTimer += dt;
    if (customer.poundTimer < GAME_CONFIG.fighterPoundSeconds) continue;
    customer.poundTimer = 0;
    const stocked = state.trays.map((tray, i) => (tray.stockUnits > 0 ? i : -1)).filter((i) => i >= 0);
    const tray = stocked.length ? stocked[Math.floor(Math.random() * stocked.length)] : null;
    if (tray !== null) state.trays[tray].stockUnits = Math.max(0, state.trays[tray].stockUnits - GAME_CONFIG.fighterSpillUnits);
    events.push({ customer, tray, scaredCat: scareCat(state).ok });
  }
  return events;
}

// NCO: he runs the storeroom. Serving him fills the emptiest tray to the top.
export function ncoRefill(state) {
  let index = 0;
  state.trays.forEach((tray, i) => { if (tray.stockUnits < state.trays[index].stockUnits) index = i; });
  if (state.trays[index].stockUnits >= 10) return null; // everything is full already
  state.trays[index].stockUnits = 10;
  return { index };
}
