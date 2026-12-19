// A simulated player. It plays shifts with human-like speed and mistakes, to check that goals are fair.
//   node tests/bot.js        prints a table for every shift
import { pathToFileURL } from 'node:url';
import { createGameState } from '../src/game/state.js';
import { makeEmptyPita } from '../src/game/orders.js';
import { addIngredient, refillTray } from '../src/game/trays.js';
import { customerAngerStep, spawnCustomer, spawnStep } from '../src/game/customers.js';
import { catStep, scareCat } from '../src/game/cat.js';
import { attentionStep, cryStep, inspectStep, inspector, isCrying, poundStep } from '../src/game/abilities.js';
import { isRadioReady, isTapeReady, useRadio, useTape } from '../src/game/tape.js';
import { serve } from '../src/game/serving.js';
import { GAME_CONFIG } from '../src/config.js';
import { SHIFTS, beginShift, shiftProgress, shiftStars, shiftStep } from '../src/game/shifts.js';

// click = seconds per action, slip = chance of a wrong ingredient, react = seconds until a cat is noticed
export const PLAYERS = { beginner: { click: 1.05, slip: .025, react: 2 }, average: { click: .75, slip: .01, react: 1.3 }, skilled: { click: .63, slip: .007, react: 1.1 }, good: { click: .52, slip: .004, react: .9 } };
const WALK = 1.8;

// Whom to serve: the most urgent one, unless there is time to use somebody's trait for the goal.
function choose(state, shift, present, left, urgent) {
  if (!urgent || left(urgent) < 5) return urgent;
  const of = (type) => present.filter((c) => c.type === type).sort((a, b) => left(a) - left(b))[0], goal = shift.goal.type;
  if (goal === 'comforted') return present.find(isCrying) ?? (present.length > 3 ? urgent : null);
  if (goal === 'supplied') { const nco = of('staff'); if (nco && Math.min(...state.trays.map((t) => t.stockUnits)) <= 4) return nco; return present.filter((c) => c.type !== 'staff')[0] ?? null; }
  if (goal === 'bossFast' || goal === 'commander') { const boss = of('commander'); if (boss) return boss; }
  if (state.doubleNext) return of('commander') ?? present.find((c) => c.doubleOrder && c.pitasLeft === 1) ?? present.find((c) => c.doubleOrder) ?? urgent;
  if (['perfect', 'doublePoints', 'points'].includes(goal)) { const officer = of('officer'); if (officer?.inspectLeft > 0) return officer; }
  if (shift.challenge === 'noSpatula') return present.find((c) => c.type !== 'combat') ?? (left(urgent) < 7 ? urgent : present.find((c) => c.anger < 45) ?? null);
  if (goal === 'doubles') { const fighter = present.find((c) => c.doubleOrder && c.pitasLeft === 1) ?? present.find((c) => c.doubleOrder); if (fighter) return fighter; }
  if (goal === 'combat') return of('combat') ?? urgent;
  return urgent;
}

export function playShift(shift, player) {
  const state = createGameState(), dt = .05;
  beginShift(state, shift);
  spawnCustomer(state);
  let busy = 1, catSeen = 0;
  const here = (c) => state.elapsed >= c.arrivesAt;
  for (;;) {
    state.elapsed += dt; busy -= dt;
    if (shiftStep(state, dt)) return { state, stars: shiftStars(state), lost: false };
    if (state.tapePlaying && (state.tapePlayTimer -= dt) <= 0) state.tapePlaying = false;
    if (state.radioAwayTimer > 0) {
      state.radioAwayTimer = Math.max(0, state.radioAwayTimer - dt);
      if (customerAngerStep(state, dt)) return { state, stars: [false, false, false], lost: true };
      if (busy > 0) continue;
    } else {
    catStep(state, dt); poundStep(state, dt); attentionStep(state, dt); cryStep(state); inspectStep(state, dt); spawnStep(state, dt);
    if (customerAngerStep(state, dt)) return { state, stars: [false, false, false], lost: true };
    }
    catSeen = state.cat ? catSeen + dt : 0;
    if (busy > 0) continue;
    busy = player.click * (.8 + Math.random() * .4);
    if (state.cat && catSeen > player.react && shift.challenge !== 'noSpatula') { scareCat(state); state.stats.spatula += 1; continue; }
    const present = state.queue.filter((c) => here(c) && (state.radioAwayTimer <= 0 || c.type === 'commander'));
    const left = (c) => (100 - c.anger) / c.angerRate, urgent = [...present].sort((a, b) => left(a) - left(b))[0];
    if (urgent && left(urgent) < 2.5) {
      if (isTapeReady(state)) { useTape(state); continue; }
      if (left(urgent) < 1 && isRadioReady(state) && urgent.type !== 'commander' && shift.goal.type !== 'points') { useRadio(state); continue; }
    }
    const short = state.trays.filter((t) => t.stockUnits < Math.max(state.remainingCounts[t.id], 2.5)).sort((a, b) => a.stockUnits - b.stockUnits)[0];
    if (short && (short.stockUnits < state.remainingCounts[short.id] || !urgent || urgent.anger < 50)) { if (!state.workerOpen) state.workerOpen = true; else refillTray(state, short.id); continue; }
    if (!state.pita) { state.pita = makeEmptyPita(); continue; }
    const next = state.trays.find((t) => state.remainingCounts[t.id] > 0);
    if (next) {
      const id = Math.random() < player.slip ? state.trays[Math.floor(Math.random() * 4)].id : next.id;
      const result = addIngredient(state, id, inspector(state) ? GAME_CONFIG.officerPenalty : GAME_CONFIG.extraPenalty);
      if (result.ok) state.score = Math.max(0, state.score + result.points);
    } else { const choice = choose(state, shift, present, left, urgent); if (choice) serve(state, choice); }
  }
}

export function measure(shift, player, runs) {
  const out = { goal: 0, score: 0, challenge: 0, lost: 0, reached: [], scores: [] };
  for (let i = 0; i < runs; i += 1) {
    const { state, stars, lost } = playShift(shift, player);
    out.lost += lost / runs; out.goal += stars[0] / runs; out.score += stars[1] / runs; out.challenge += stars[2] / runs;
    state.shift.def = { ...shift, goal: { ...shift.goal, count: Infinity } };
    if (!lost) { out.reached.push(shiftProgress(state).now); out.scores.push(state.score); }
  }
  const at = (list, p) => [...list].sort((a, b) => a - b)[Math.floor(list.length * p)] ?? '-';
  out.reached = [at(out.reached, .1), at(out.reached, .5)]; out.scores = [at(out.scores, .25), at(out.scores, .5), at(out.scores, .75)];
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pct = (n) => `${Math.round(n * 100)}%`.padStart(5), runs = +process.argv[2] || 300;
  console.log('shift  player    lost  goal score  chal | reached 10%/50% (need) | score 25/50/75% (target)');
  for (const shift of SHIFTS) for (const [name, player] of Object.entries(PLAYERS)) {
    const m = measure(shift, player, runs);
    console.log(`${shift.id}  ${name.padEnd(9)}${pct(m.lost)} ${pct(m.goal)} ${pct(m.score)} ${pct(m.challenge)} | ${m.reached.join('/').padEnd(7)} (${shift.goal.count} ${shift.goal.type}) | ${m.scores.join('/')} (${shift.score}) ${shift.challenge}`);
  }
}
