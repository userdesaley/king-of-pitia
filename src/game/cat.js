import { GAME_CONFIG, catDelayForLevel, catEatSeconds, levelForServed } from '../config.js';

// Cat state: null | { kind, tray, eatTimer, moveTimer, lingerTimer }.
// The regular cat eats unit by unit. From advanced levels, a large black cat may
// arrive and empty one entire stocked tray immediately, then remain briefly so it can be shooed.
// catStep returns events for main.js: arrive, bite, move, leave.

const stockedTrays = (state, exceptIndex = -1) => state.trays
  .map((tray, index) => ({ tray, index }))
  .filter(({ tray, index }) => tray.stockUnits > 0 && index !== exceptIndex)
  .map(({ index }) => index);

const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function catStep(state, dt) {
  const events = [];
  if (state.gameOver) return events;
  const level = levelForServed(state.served);

  if (!state.cat) {
    if (level < GAME_CONFIG.catMinLevel) return events;
    state.catTimer -= dt;
    if (state.catTimer > 0) return events;
    const options = stockedTrays(state);
    if (!options.length) { state.catTimer = 3; return events; } // nothing to eat yet; look again soon
    const bigChance = level >= GAME_CONFIG.bigCatMinLevel
      ? Math.min(GAME_CONFIG.bigCatChanceMax, GAME_CONFIG.bigCatChance + (level - GAME_CONFIG.bigCatMinLevel) * GAME_CONFIG.bigCatChanceStep)
      : 0;
    const kind = Math.random() < bigChance ? 'big' : 'regular';
    const trayIndex = pick(options);
    state.cat = { kind, tray: trayIndex, eatTimer: catEatSeconds(level), moveTimer: 0, lingerTimer: GAME_CONFIG.bigCatLingerSeconds };
    if (kind === 'big') {
      // One dramatic visit: the black cat empties the whole tray on arrival.
      state.trays[trayIndex].stockUnits = 0;
      events.push({ type: 'arrive', tray: trayIndex, kind, first: !state.catSeen });
    } else {
      events.push({ type: 'arrive', tray: trayIndex, kind, first: !state.catSeen });
    }
    state.catSeen = true;
    return events;
  }

  const cat = state.cat;
  if (cat.kind === 'big') {
    cat.lingerTimer -= dt;
    if (cat.lingerTimer <= 0) {
      state.cat = null;
      state.catTimer = catDelayForLevel(level);
      events.push({ type: 'leave', kind: 'big' });
    }
    return events;
  }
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
        state.catTimer = catDelayForLevel(level);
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

// Spatula click or radio call: the cat runs away and the next visit is scheduled by the current level.
export function scareCat(state) {
  if (!state.cat) return { ok: false };
  const tray = state.cat.tray;
  state.cat = null;
  state.catTimer = catDelayForLevel(levelForServed(state.served));
  return { ok: true, tray };
}
