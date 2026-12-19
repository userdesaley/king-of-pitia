import { GAME_CONFIG } from '../config.js';

// Tape: available every 100 points counted from the last use (or from the start). Uses never stack.
export function tapeProgress(state) {
  return Math.max(0, Math.min(GAME_CONFIG.tapeScoreStep, state.score - state.tapeAnchorScore));
}
export function isTapeReady(state) {
  return !state.toolsBroken && state.score - state.tapeAnchorScore >= GAME_CONFIG.tapeScoreStep;
}
export function useTape(state) {
  if (state.toolsBroken) return { ok: false, reason: 'הטייפ מקולקל. במשמרות שירות מסתדרים בלעדיו.' };
  if (!isTapeReady(state)) return { ok: false, reason: `הטייפ יהיה זמין בעוד ${GAME_CONFIG.tapeScoreStep - tapeProgress(state)} נקודות.` };
  state.tapeAnchorScore = state.score; // the next use needs 100 NEW points; unused charges are lost
  state.tapePlaying = true;
  state.tapePlayTimer = GAME_CONFIG.tapeSeconds; // anger is frozen while the tune plays
  for (const customer of state.queue) customer.anger = 0;
  return { ok: true };
}

// Radio: needs 60 points, costs 60, soldiers vanish for 5 seconds. It does NOT reset anger.
export function isRadioReady(state) {
  return !state.toolsBroken && state.score >= GAME_CONFIG.radioMinScore && state.radioAwayTimer <= 0;
}
export function useRadio(state) {
  if (state.toolsBroken) return { ok: false, reason: 'מכשיר הקשר מקולקל. במשמרות שירות מסתדרים בלעדיו.' };
  if (state.radioAwayTimer > 0) return { ok: false, reason: 'החיילים כבר במסדר. המתינו שיחזרו.' };
  if (state.score < GAME_CONFIG.radioMinScore) return { ok: false, reason: `צריך לפחות ${GAME_CONFIG.radioMinScore} נקודות כדי להשתמש במכשיר הקשר.` };
  if (!state.queue.length) return { ok: false, reason: 'אין חיילים בדוכן כרגע, אין צורך בהקפצה.' };
  if (state.queue.every((customer) => customer.type === 'commander')) return { ok: false, reason: 'על הרס״ר לא צועקים בקשר! רק פיתה או הטייפ יעזרו.' };
  state.score -= GAME_CONFIG.radioCost;
  state.radioAwayTimer = GAME_CONFIG.radioAwaySeconds;
  const list = GAME_CONFIG.radioAnnouncements;
  return { ok: true, announcement: list[Math.floor(Math.random() * list.length)] };
}
