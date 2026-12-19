import { GAME_CONFIG } from '../config.js';

// remainingCounts is the recipe still to add; stockUnits is the physical tray stock (0-10).
export function addIngredient(state, ingredientId, penalty = GAME_CONFIG.extraPenalty) {
  if (!state.pita) return { ok:false, reason:'קודם מרימים פיתה מהערימה.' };
  const tray = state.trays.find(t => t.id === ingredientId);
  if (!tray) return { ok:false, reason:'המגש אינו זמין.' };
  if (tray.stockUnits <= 0) return { ok:false, reason:'המגש ריק. בקשו מעובד המטבח למלא אותו.' };
  // A refill adds 2.5 units, so the last portion can be half a unit. It still counts, but stock never goes below 0.
  tray.stockUnits = Math.max(0, tray.stockUnits - 1);
  state.pita[ingredientId] += 1;
  if (state.remainingCounts[ingredientId] > 0) {
    state.remainingCounts[ingredientId] -= 1;
    return { ok:true, extra:false, points:GAME_CONFIG.itemPoints, remaining:state.remainingCounts[ingredientId] };
  }
  state.stats.extras += 1;
  // Not needed: it still lands in the pita, but costs points.
  return { ok:true, extra:true, points:-penalty, remaining:0 };
}
export function refillTray(state, ingredientId) {
  const tray=state.trays.find(t=>t.id===ingredientId);
  if(!tray) return {ok:false,reason:'המגש אינו זמין.'};
  if(tray.stockUnits>=10) return {ok:false,reason:'המגש כבר מלא.'};
  tray.stockUnits=Math.min(10,tray.stockUnits+(state.shift?.def.refill??2.5));
  return {ok:true,stock:tray.stockUnits*10};
}
