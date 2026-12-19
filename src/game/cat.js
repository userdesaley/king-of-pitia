import { GAME_CONFIG, bigCatWarnSeconds, catDelayForLevel, catEatSeconds, currentLevel } from '../config.js';

// Cat state: null | { kind, tray, eatTimer, moveTimer, warnTimer, warnTotal, bites, lingerTimer }.
// The regular cat eats unit by unit. From advanced levels a large black cat may come instead: it stalks a tray
// (a visible countdown), then eats it quickly in a few big bites and leaves.
// catStep returns events for main.js: arrive, bite, move, leave.

const stockedTrays = (state, exceptIndex = -1) => state.trays
  .map((tray, index) => ({ tray, index }))
  .filter(({ tray, index }) => tray.stockUnits > 0 && index !== exceptIndex)
  .map(({ index }) => index);

// A service shift decides which cats come and how often; otherwise the level does.
const nextCatDelay = (state) => (state.shift?.def.catEvery ? state.shift.def.catEvery * (.85 + Math.random() * .3) : catDelayForLevel(currentLevel(state)));
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function catStep(state, dt) {
  const events = [];
  if (state.gameOver) return events;
  const level = currentLevel(state);

  if (!state.cat) {
    const cats = state.shift?.def.cats;
    if (cats === 'none' || (level < GAME_CONFIG.catMinLevel && !state.nextCat)) return events;
    const fed = state.radioAwayTimer <= 0 && state.queue.some((customer) => customer.type === 'staff'); // the NCO slips food to the cats
    state.catTimer -= dt * (fed ? GAME_CONFIG.ncoCatSpeed : 1);
    if (state.catTimer > 0) return events;
    const options = stockedTrays(state);
    if (!options.length) { state.catTimer = 3; return events; } // nothing to eat yet; look again soon
    const bigChance = cats === 'big' ? 1 : cats === 'regular' ? 0 : cats === 'both' ? .4 : level >= GAME_CONFIG.bigCatMinLevel
      ? Math.min(GAME_CONFIG.bigCatChanceMax, GAME_CONFIG.bigCatChance + (level - GAME_CONFIG.bigCatMinLevel) * GAME_CONFIG.bigCatChanceStep)
      : 0;
    const kind = state.nextCat ?? (Math.random() < bigChance ? 'big' : 'regular'); // nextCat: called from practice mode
    state.nextCat = null;
    const trayIndex = pick(options);
    state.cat = { kind, tray: trayIndex, eatTimer: catEatSeconds(level), moveTimer: 0, warnTotal: 0, warnTimer: 0, bites: 0, lingerTimer: 0 };
    if (kind === 'big') {
      // The black cat only stalks the tray at first. This is the player's chance to save all of it.
      state.cat.warnTotal = state.cat.warnTimer = bigCatWarnSeconds(level);
      state.cat.lingerTimer = GAME_CONFIG.bigCatLingerSeconds;
      state.cat.eatTimer = 0;
    }
    events.push({ type: 'arrive', tray: trayIndex, kind, first: !state.catSeen });
    state.catSeen = true;
    return events;
  }

  const cat = state.cat;
  if (cat.kind === 'big') return bigCatStep(state, cat, level, dt);
  const tray = state.trays[cat.tray];
  if (tray.stockUnits <= 0) {
    // The tray is empty: wait a moment, then hop to another tray that still has food, or leave if none do.
    cat.moveTimer += dt;
    if (cat.moveTimer >= GAME_CONFIG.catMoveDelay) {
      const options = stockedTrays(state, cat.tray);
      if (options.length) {
        cat.tray = pick(options);
        cat.moveTimer = 0;
        cat.eatTimer = catEatSeconds(level);
        events.push({ type: 'move', tray: cat.tray });
      } else {
        state.cat = null;
        state.catTimer = nextCatDelay(state);
        events.push({ type: 'leave' });
      }
    }
    return events;
  }
  cat.eatTimer -= dt;
  if (cat.eatTimer <= 0) {
    cat.eatTimer = catEatSeconds(level);
    tray.stockUnits = Math.max(0, tray.stockUnits - GAME_CONFIG.catEatUnits);
    events.push({ type: 'bite', tray: cat.tray });
  }
  return events;
}

// stalk -> big bites until the tray is empty -> a short rest -> leave
function bigCatStep(state, cat, level, dt) {
  const tray = state.trays[cat.tray];
  if (cat.warnTimer > 0) { cat.warnTimer = Math.max(0, cat.warnTimer - dt); return []; }
  if (tray.stockUnits > 0) {
    cat.eatTimer -= dt;
    if (cat.eatTimer > 0) return [];
    cat.eatTimer = GAME_CONFIG.bigCatBiteSeconds;
    cat.bites += 1;
    state.stats.bigBites += 1;
    tray.stockUnits = Math.max(0, tray.stockUnits - GAME_CONFIG.bigCatBiteUnits);
    return [{ type: 'bite', tray: cat.tray, kind: 'big', first: cat.bites === 1, emptied: tray.stockUnits === 0 }];
  }
  cat.lingerTimer -= dt;
  if (cat.lingerTimer > 0) return [];
  state.cat = null;
  state.catTimer = nextCatDelay(state);
  return [{ type: 'leave', kind: 'big' }];
}

// Spatula click or radio call: the cat runs away and the next visit is scheduled by the current level.
export function scareCat(state) {
  if (!state.cat) return { ok: false };
  const { tray, kind, bites } = state.cat;
  state.cat = null;
  state.catTimer = nextCatDelay(state);
  state.stats.shooed += 1;
  if (kind === 'big' && bites === 0) state.stats.saved += 1;
  return { ok: true, tray, kind, saved: kind === 'big' && bites === 0 }; // saved: chased away before it ate anything
}
