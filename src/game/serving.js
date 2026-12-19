// What happens when a finished pita is handed over. Pure rules: main.js shows the result, tests/bot.js plays with it.
import { GAME_CONFIG, currentLevel } from '../config.js';
import { calmLine, isCrying, ncoRefill, scoreServing, takePita } from './abilities.js';
import { generateOrder } from './orders.js';

export function serve(state, customer) {
  const { stats } = state, wasCrying = isCrying(customer), double = customer.doubleOrder;
  const early = customer.anger < 50;
  const { points, doubled, perfect, approved } = scoreServing(state, customer), wantsMore = takePita(customer);
  state.score += points;
  state.served += 1;
  state.slowTimer = 0;
  stats.pitas += 1;
  if (approved) stats.perfect += 1;
  if (customer.type === 'commander' && early) stats.bossFast += 1;
  if (wasCrying) stats.comforted += 1;
  if (doubled) stats.doublePoints += points;
  if (!wantsMore) {
    stats.fed[customer.type] = (stats.fed[customer.type] || 0) + 1;
    if (double) stats.doubles += 1;
    state.queue = state.queue.filter((c) => c.id !== customer.id);
  }
  const calms = wasCrying || customer.type === 'commander';
  if (calms) calmLine(state, wasCrying ? GAME_CONFIG.privateRelief : GAME_CONFIG.commanderRelief);
  state.pita = null;
  // Only a successful serving creates the next random recipe. Arrivals never alter it.
  state.activeOrder = generateOrder(currentLevel(state));
  state.remainingCounts = { ...state.activeOrder };
  state.workerOpen = false;
  const supply = customer.type === 'staff' ? ncoRefill(state) : null;
  if (supply) stats.supplied += supply.units;
  return { points, doubled, perfect, approved, wantsMore, wasCrying, calms, supply };
}
