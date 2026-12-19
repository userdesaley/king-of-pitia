import { GAME_CONFIG, INGREDIENTS, currentLevel, levelForServed, servedForLevel } from './config.js';
import { createGameState } from './game/state.js';
import { generateOrder } from './game/orders.js';
import { customerAngerStep, spawnCustomer, spawnStep } from './game/customers.js';
import { addIngredient, refillTray } from './game/trays.js';
import { catStep, scareCat } from './game/cat.js';
import { attentionStep, crier, cryStep, inspectStep, inspector, isCrying, poundStep, presentQueue } from './game/abilities.js';
import { serve } from './game/serving.js';
import { beginShift, isUnlocked, loadService, saveStars, shiftAfter, shiftById, shiftStars, shiftStep } from './game/shifts.js';
import { isRadioReady, isTapeReady, tapeProgress, useRadio, useTape } from './game/tape.js';
import {
  isBaseDiningAmbienceEnabled,
  isSilent,
  pauseTapeSong,
  playCatSound,
  playFx,
  playPoliceSiren,
  playRadioCall,
  playTapeSong,
  resumeTapeSong,
  setBaseDiningAmbienceActive,
  startBaseDiningAmbience,
  stopBaseDiningAmbience,
  stopPoliceSiren,
  stopRadioCall,
  stopTapeSong,
  toggleBaseDiningAmbience,
  toggleSilent,
  unlockAudio,
} from './audio/audio.js';
import { loadHighScores, sanitizeName, saveHighScore } from './game/scoring.js';
import { createGameScene } from './render/stage/stage.js';
import { fillBrief, fillShiftResult, renderHighScores, renderShiftBar, renderStages, showGameHud, showLayer, showToast, showFlash, hideFlash, updateHud } from './render/ui.js';

const $ = id => document.getElementById(id);
let state = createGameState(), highScores = loadHighScores(), scene, lastFrame = 0, renderUiTimer = 0;

function syncAmbienceButton() {
  const btn = $('ambience-button');
  if (!btn) return;
  const active = isBaseDiningAmbienceEnabled();
  btn.classList.toggle('is-active', active);
  btn.classList.toggle('is-muted', !active);
  btn.setAttribute('aria-pressed', String(active));
  btn.setAttribute('aria-label', active ? 'השתקת מוזיקת רקע' : 'הפעלת מוזיקת רקע');
  btn.setAttribute('title', active ? 'מוזיקת רקע פעילה — לחצו להשתקה' : 'מוזיקת רקע מושתקת — לחצו להפעלה');
}

function onToggleAmbience() {
  toggleBaseDiningAmbience();
  syncAmbienceButton();
  message(isBaseDiningAmbienceEnabled() ? 'מוזיקת הרקע של הבסיס וחדר האוכל הופעלה.' : 'מוזיקת הרקע הושתקה.', 1400);
}

function syncSoundButton() {
  const btn = $('sound-button'), off = isSilent();
  btn.classList.toggle('is-active', !off);
  btn.classList.toggle('is-muted', off);
  btn.setAttribute('aria-pressed', String(!off));
  btn.setAttribute('aria-label', off ? 'הפעלת כל הצלילים' : 'השתקת כל הצלילים');
  btn.title = off ? 'הכול מושתק. לחצו להפעלה (M)' : 'השתקת כל הצלילים (M)';
}
function onToggleSilent() {
  const off = toggleSilent();
  syncSoundButton();
  message(off ? 'כל הצלילים הושתקו.' : 'הצלילים חזרו.', 1400);
}

function refreshUi() {
  updateHud(state);
  if (state.shift) renderShiftBar(state);
  // While the radio call-up is active the soldiers are away from the stand (and can't be clicked).
  scene.setCustomers(presentQueue(state), state.offenderId);
  scene.setTrayData(state.trays, state.remainingCounts);
  scene.setPita(state.pita);
  scene.setCatThreat(state.cat?.kind === 'big' ? state.cat.warnTimer / state.cat.warnTotal : 0, Boolean(state.cat) && !state.catShooed && !noSpatula());
  scene.setWorker(state.workerOpen);
  scene.setDouble(state.doubleNext);
  scene.setCrying(crier(state) ? state.queue.filter(c => !isCrying(c)).map(c => c.id) : []);
  scene.setGuide(state.served === 0);
  scene.setGearState({
    tapeReady: isTapeReady(state),
    tapePlaying: state.tapePlaying,
    broken: state.toolsBroken,
    tapeProgress: state.toolsBroken ? 0 : tapeProgress(state) / GAME_CONFIG.tapeScoreStep,
    tapeLeft: state.tapePlayTimer,
    radioAway: state.radioAwayTimer > 0,
    tapeLabel: state.toolsBroken ? 'מקולקל' : state.tapePlaying ? `עוד ${Math.ceil(state.tapePlayTimer)} שניות` : (isTapeReady(state) ? 'טייפ מוכן!' : `טייפ ${tapeProgress(state)}/100`),
    radioReady: isRadioReady(state),
    radioLabel: state.toolsBroken ? 'מקולקל' : state.radioAwayTimer > 0 ? 'במסדר...' : 'מכשיר קשר',
  });
}

function message(msg, duration = 1800) { showToast(msg, duration); }

function startGame({ level = 0, shift = null } = {}) { // level > 0 = practice mode from that level, shift = a service shift
  stopTapeSong();
  stopRadioCall();
  stopPoliceSiren();
  startBaseDiningAmbience();
  syncAmbienceButton();
  hideFlash();
  state = createGameState();
  scene.resetForNewGame();
  state.phase = 'game';
  state.practice = level > 0;
  if (state.practice) {
    state.served = servedForLevel(level);
    state.score = PRACTICE_SCORE;
    state.noLose = $('practice-no-lose').checked;
    state.activeOrder = generateOrder(level);
    state.remainingCounts = { ...state.activeOrder };
  }
  if (shift) beginShift(state, shift);
  scene.setSick(shift?.refill ?? 0);
  $('practice-bar').classList.toggle('hidden', !state.practice);
  $('shift-bar').classList.toggle('hidden', !shift);
  spawnCustomer(state);
  renderUiTimer = 0;
  showGameHud(true);
  showLayer(null);
  $('player-name').value = '';
  $('name-error').textContent = '';
  refreshUi();
  message(shift ? `${shift.name}: ${shift.tip ?? 'בהצלחה!'}` : state.practice ? `אימון ברמה ${level}. הכפתורים למעלה מזמינים דמויות.` : 'לחצו על הפיתה, הרכיבו את המנה ולחצו על הלקוח שתרצו להגיש לו.', shift ? 4200 : 2600);
}

function togglePita() {
  if (state.phase !== 'game') return;
  if (!state.pita) {
    state.pita = Object.fromEntries(INGREDIENTS.map(i => [i.id, 0]));
    if (state.served === 0) message('הרמתם פיתה. השלימו את המתכון לפי השלטים שעל המגשים.');
  } else if (state.served === 0) {
    message('הפיתה כבר בהרכבה. השלימו אותה והגישו לאחד הלקוחות.');
  }
  refreshUi();
}

function onIngredient(id) {
  if (state.phase !== 'game') return;
  const officer = inspector(state);
  const result = addIngredient(state, id, officer ? GAME_CONFIG.officerPenalty : GAME_CONFIG.extraPenalty);
  if (!result.ok) { message(result.reason); return; }
  state.score = Math.max(0, state.score + result.points);
  const trayIndex = INGREDIENTS.findIndex(i => i.id === id);
  scene.popupAtTray(trayIndex, result.points > 0 ? `+${result.points}` : `-${-result.points}`, result.extra ? 'bad' : 'plus');
  if (result.extra && officer) {
    scene.officerReport(officer.slot);
    message(`הקצין רשם אתכם בדוח! רכיב מיותר לידו עולה ${GAME_CONFIG.officerPenalty} נקודות.`, 2200);
  } else if (result.extra) message(`רכיב מיותר! ירדו ${GAME_CONFIG.extraPenalty} נקודות.`, 1400);
  refreshUi();
}

function toggleWorker() {
  if (state.phase !== 'game') return;
  state.workerOpen = !state.workerOpen;
  refreshUi();
  message(state.workerOpen ? 'בחרו אוכל ליד התורן: ' + (state.shift?.def.refill ? `התורן חולה, אז כל לחיצה ממלאת רק ${state.shift.def.refill * 10}%.` : 'כל לחיצה ממלאת 25% מהמגש.') : 'מגשי המילוי נסגרו.');
}

function workerRefill(id) {
  if (state.phase !== 'game') return;
  const result = refillTray(state, id);
  if (!result.ok) { message(result.reason); return; }
  scene.animateWorker(INGREDIENTS.findIndex(i => i.id === id));
  message(`המגש מולא ל־${Math.round(result.stock)}%.`);
  refreshUi();
}

// ---- Tray cat: arrives on a stocked tray, eats it bite by bite, and is shooed by the spatula or the radio ----
const trayName = i => INGREDIENTS[i]?.name ?? '';
const noSpatula = () => state.shift?.def.challenge === 'noSpatula';
function handleCatEvents(events) {
  if (!events.length) return;
  for (const e of events) {
    if (e.type === 'arrive') {
      scene.catArrive(e.tray, e.kind);
      playCatSound('meow');
      if (noSpatula()) {
        message(`חתול על מגש ה${trayName(e.tray)}! תנו ללוחם לדפוק על הדלפק ולהבריח אותו.`, 3000);
      } else if (e.kind === 'big') {
        message(`החתול השחור אורב למגש ה${trayName(e.tray)}! לחצו על המרית לפני שהוא מתחיל לאכול.`, 3400);
      } else {
        message(e.first ? `חתול על מגש ה${trayName(e.tray)}! לחצו על המרית כדי לגרש אותו.` : `חתול על מגש ה${trayName(e.tray)}!`, 2600);
      }
    } else if (e.type === 'bite') {
      scene.catBite();
      playCatSound('munch');
      if (e.emptied) { scene.catEmptied(e.tray); message(`החתול השחור חיסל את מגש ה${trayName(e.tray)}.`, 2200); }
      else if (e.first) message('החתול השחור אוכל! המרית עוד יכולה להציל חלק מהמגש.', 2000);
    } else if (e.type === 'move') {
      scene.catMove(e.tray);
      playCatSound('meow');
      message(`החתול עבר למגש ה${trayName(e.tray)}!`, 2000);
    } else if (e.type === 'leave') {
      scene.catFlee(false);
      message(e.kind === 'big' ? 'החתול השחור הסתלק.' : 'החתול סיים לאכול והלך.', 1600);
    }
  }
  refreshUi();
}

// ---- A nearly furious combat soldier pounds the counter ----
function handlePounds(events) {
  if (!events.length) return;
  for (const e of events) {
    scene.poundCounter(e.tray);
    playFx('pound');
    if (e.scaredCat) { scene.catFlee(false); playCatSound('hiss'); message('הלוחם דפק על הדלפק והחתול ברח!', 2000); }
    else message(e.tray === null ? 'הלוחם דופק על הדלפק! הגישו לו מהר.' : `הלוחם דופק על הדלפק ואוכל נשפך ממגש ה${trayName(e.tray)}! הגישו לו מהר.`, 2000);
  }
  refreshUi();
}

function onSpatula() {
  if (state.phase !== 'game') return;
  scene.spatulaSwing();
  const scared = scareCat(state);
  if (!scared.ok) { message('אין חתול על המגשים כרגע. המרית נשארת על הקיר.', 1400); return; }
  scene.catFlee(true);
  playCatSound('hiss');
  state.stats.spatula += 1;
  state.catShooed = true; // the player knows the spatula now, so the arrow isn't needed any more
  if (scared.saved) {
    state.score += GAME_CONFIG.bigCatSaveBonus;
    scene.popupAtTray(scared.tray, `+${GAME_CONFIG.bigCatSaveBonus}`, 'gold');
    message(`הצלתם את מגש ה${trayName(scared.tray)}! ${GAME_CONFIG.bigCatSaveBonus}+ נקודות.`, 2000);
  } else message('קישטה! החתול ברח.', 1600);
  refreshUi();
}

function onTape() {
  if (state.phase !== 'game') return;
  const r = useTape(state);
  if (!r.ok) { message(r.reason); return; }
  playTapeSong();
  showFlash('הטייפ מנגן! כולם נרגעים.', 2200);
  message(`מדי העצבנות אופסו והוקפאו ל־${GAME_CONFIG.tapeSeconds} שניות.`);
  refreshUi();
}

function onRadio() {
  if (state.phase !== 'game') return;
  const r = useRadio(state);
  if (!r.ok) { message(r.reason); return; }
  playRadioCall(r.announcement);
  showFlash(r.announcement.text, 2000);
  scene.popupAtRadio(`-${GAME_CONFIG.radioCost}`, 'bad');
  const commander = state.queue.find(c => c.type === 'commander');
  if (commander) scene.speak(commander.slot, 'עליי לא צועקים!', 4);
  const hadCat = scareCat(state).ok;
  if (hadCat) { scene.catFlee(false); playCatSound('hiss'); }
  if (commander) message('כולם רצו למסדר, חוץ מהרס״ר! הוא ממשיך לחכות ולהתעצבן.', 3600);
  else message('החיילים נעלמו למסדר ויחזרו בעוד 5 שניות. מדי העצבנות לא אופסו. ירדו 60 נקודות.' + (hadCat ? ' גם החתול ברח מהרעש.' : ''));
  refreshUi();
}

function serveCustomer(customer) {
  if (!state.pita) { message('הפיתה עדיין לא הורמה. לחצו על ערימת הפיתות כדי להתחיל בהרכבה.'); return; }
  if (Object.values(state.remainingCounts).some(n => n > 0)) {
    message('הפיתה עדיין לא מוכנה. השלימו את כל הכמויות לפני ההגשה.');
    return;
  }
  const levelBefore = currentLevel(state);
  const { points: earned, doubled, perfect, approved, wantsMore, wasCrying, calms, supply } = serve(state, customer);
  scene.popupAtSlot(customer.slot, `+${earned}`, 'gold');
  if (customer.type === 'officer') scene.verdict(customer.slot, approved ? 'עומד בתקן!' : perfect ? 'איחרתם לביקורת' : 'ככה לא מגישים');
  if (wasCrying) scene.verdict(customer.slot, 'אמא תשמע על זה!');
  if (calms) scene.relief(state.queue.map(c => c.slot));
  scene.servePita(customer.slot, wantsMore); // pita flies to the customer before refreshUi clears the plate
  const level = currentLevel(state);
  if (supply) {
    scene.supplyTray(supply.index, customer.slot);
    message(`הנגד פתח את המחסן: מגש ה${trayName(supply.index)} מלא!`, 2600);
  } else if (wantsMore) message('הלוחם נרגע קצת, אבל הוא רוצה עוד פיתה!', 2400);
  else if (customer.type === 'commander') message(`הרס״ר מרוצה! נוספו ${earned} נקודות${state.queue.length ? ' וכל התור נרגע' : ''}.`, 2800);
  else if (wasCrying) message(state.queue.length ? 'החייל הפסיק לבכות, וכולם נרגעו קצת.' : 'החייל הפסיק לבכות.', 2400);
  else if (customer.type === 'officer') message(approved ? 'פיתה לפי התקן! ההגשה הבאה שווה ניקוד כפול.' : perfect ? 'פיתה מושלמת, אבל הביקורת כבר נגמרה. אין ניקוד כפול.' : 'הקצין לקח את הפיתה, אבל היה בה רכיב מיותר. אין ניקוד כפול.', 2600);
  else message(`${doubled ? 'ניקוד כפול! ' : ''}הגשה מוצלחת ל${customer.label}! נוספו ${earned} נקודות.`);
  if (level > levelBefore) { showFlash(`רמה ${level}!`, 1600); }
  refreshUi();
}

const HELP_KEY = 'kingOfPitia.helpSeen.v1';
let helpReturn = 'start';
function helpSeen() { try { return localStorage.getItem(HELP_KEY) === '1'; } catch { return false; } }
function openHelp(from) {
  helpReturn = from;
  $('help-close-button').textContent = from === 'first' ? 'הבנתי, מתחילים!' : 'חזרה';
  showLayer('help-screen');
  $('help-card').scrollTop = 0;
}
function closeHelp() {
  try { localStorage.setItem(HELP_KEY, '1'); } catch {}
  if (helpReturn === 'first') startGame();
  else showLayer(helpReturn === 'pause' ? 'pause-screen' : 'start-screen');
}
function onStartClick() { helpSeen() ? startGame() : openHelp('first'); } // instructions appear before the very first game
function usePause() {
  if (state.phase === 'game') {
    state.phase = 'paused';
    pauseTapeSong();
    setBaseDiningAmbienceActive(false);
    showLayer('pause-screen');
  }
}
function resume() {
  if (state.phase === 'paused') {
    state.phase = 'game';
    startBaseDiningAmbience();
    if (state.tapePlaying) resumeTapeSong();
    showLayer(null);
  }
}
function quit() {
  stopTapeSong();
  stopRadioCall();
  stopPoliceSiren();
  stopBaseDiningAmbience();
  hideFlash();
  state.phase = 'start';
  scene.showcase();
  state.gameOver = true;
  showGameHud(false);
  $('practice-bar').classList.add('hidden');
  $('shift-bar').classList.add('hidden');
  highScores = loadHighScores();
  renderHighScores(highScores.scores, highScores.storageAvailable);
  showLayer('start-screen');
}
function beginJailSequence(offender) {
  stopTapeSong();
  stopRadioCall();
  stopBaseDiningAmbience();
  playPoliceSiren(GAME_CONFIG.jailSequenceSeconds + .6);
  if (state.phase !== 'game') return;
  state.phase = 'jail';
  state.gameOver = true;
  state.offenderId = offender.id;
  state.jailTimer = 0;
  state.cat = null;
  scene.hideCat();
  showGameHud(false);
  $('practice-bar').classList.add('hidden');
  $('shift-bar').classList.add('hidden');
  $('jail-title').textContent = offender.type === 'commander' ? 'הרס״ר אמר את דברו!' : 'משטרה צבאית!';
  $('jail-caption').textContent = `${offender.label} איבד סבלנות. המשטרה הצבאית באה לעצור אתכם.`;
  scene.setCustomers(presentQueue(state), offender.id);
  scene.startJailSequence();
  showLayer('jail-screen');
}
function finishJail() {
  if (state.shift) { showShiftResult(true); return; }
  if (state.practice) { state.phase = 'practice'; showLayer('practice-screen'); return; } // practice scores are not saved
  state.phase = 'name';
  $('final-score').textContent = state.score;
  $('player-name').value = '';
  $('name-error').textContent = '';
  showLayer('name-screen');
  setTimeout(() => $('player-name').focus(), 80);
}
function saveScore() {
  const name = sanitizeName($('player-name').value);
  if (!name) { $('name-error').textContent = 'יש להזין שם (אותיות או ספרות) לפני השמירה.'; return; }
  const result = saveHighScore(name, state.score);
  highScores = { scores: result.scores, storageAvailable: result.storageAvailable };
  renderHighScores(highScores.scores, highScores.storageAvailable);
  state.phase = 'results';
  showLayer('results-screen');
}
function worldAction(action, index) {
  if (state.phase !== 'game') return;
  if (action === 'customer') { const c = state.queue.find(x => x.id === index); if (c) serveCustomer(c); }
  else if (action === 'tray') onIngredient(INGREDIENTS[index]?.id);
  else if (action === 'worker') toggleWorker();
  else if (action === 'refill') workerRefill(INGREDIENTS[index]?.id);
  else if (action === 'pita') togglePita();
  else if (action === 'tape') onTape();
  else if (action === 'radio') onRadio();
  else if (action === 'spatula') onSpatula();
}
function update(dt) {
  if (state.phase === 'game') {
    state.elapsed += dt;
    if (state.shift && shiftStep(state, dt)) { endShift(); return; }
    if (state.tapePlaying) {
      state.tapePlayTimer -= dt;
      if (state.tapePlayTimer <= 0) {
        state.tapePlaying = false;
        stopTapeSong();
        refreshUi();
      }
    }
    if (state.radioAwayTimer > 0) {
      // Soldiers are away: no anger, no new arrivals. They come back when the timer ends.
      state.radioAwayTimer -= dt;
      if (state.radioAwayTimer <= 0) { state.radioAwayTimer = 0; refreshUi(); message('החיילים חזרו מהמסדר.'); }
      const commander = customerAngerStep(state, dt); // the radio doesn't work on him
      if (commander) { beginJailSequence(commander); return; }
      renderUiTimer += dt;
      if (renderUiTimer >= .12) { renderUiTimer = 0; refreshUi(); }
      return;
    }
    handleCatEvents(catStep(state, dt));
    handlePounds(poundStep(state, dt));
    const commander = attentionStep(state, dt);
    if (commander) {
      playFx('attention');
      scene.attention(commander.slot, GAME_CONFIG.commanderAttentionSeconds);
      message('הרס״ר כאן! כולם בהקשב ל־3 שניות. הגישו לו מהר, הוא הכי חסר סבלנות.', 3600);
      refreshUi();
    }
    if (cryStep(state)) { playFx('cry'); message('החייל פרץ בבכי וכולם מתעצבנים מהר יותר! הגישו לו פיתה.', 3000); refreshUi(); }
    const inspection = inspectStep(state, dt);
    if (inspection === 'start') message('הקצין בביקורת! רכיב מיותר עולה 10, אבל כל השאר מתאפקים. פיתה מושלמת עכשיו תכפיל את ההגשה הבאה!', 3200);
    if (inspection === 'end') { message('הביקורת הסתיימה.', 1600); refreshUi(); }
    if (spawnStep(state, dt)) refreshUi();
    const offender = customerAngerStep(state, dt);
    if (offender) beginJailSequence(offender);
    renderUiTimer += dt;
    if (renderUiTimer >= .12) { renderUiTimer = 0; refreshUi(); }
  } else if (state.phase === 'shiftend') {
    state.endTimer -= dt;
    if (state.endTimer <= 0) showShiftResult(false);
  } else if (state.phase === 'jail') {
    state.jailTimer += dt;
    const p = Math.min(1, state.jailTimer / GAME_CONFIG.jailSequenceSeconds);
    scene.updateJail(p);
    if (p >= 1) finishJail();
  }
}
function frame(t) {
  const dt = lastFrame ? Math.min(.05, (t - lastFrame) / 1000) : 0;
  lastFrame = t;
  update(dt);
  if (state.phase !== 'paused') scene.render(dt); // the stage freezes together with the game
  requestAnimationFrame(frame);
}
// ---- Service stages: map -> briefing -> shift -> result ----
let briefing = null;
function openStages() { renderStages(loadService()); showLayer('stages-screen'); }
function openBrief(shift) { briefing = shift; fillBrief(shift, loadService()[shift.id]); showLayer('brief-screen'); }
function endShift() { // time is up: everyone walks off, then the result appears
  state.phase = 'shiftend';
  state.endTimer = 1.8;
  state.finalStars = shiftStars(state);
  if (state.tapePlaying) { state.tapePlaying = false; stopTapeSong(); }
  state.queue = [];
  state.radioAwayTimer = 0;
  state.cat = null;
  scene.catFlee(false);
  playFx('attention');
  showFlash('המשמרת נגמרה!', 1700);
  refreshUi();
}
function showShiftResult(lost) {
  const shift = state.shift.def, stars = lost ? [false, false, false] : state.finalStars;
  state.phase = 'results';
  if (stars[0]) saveStars(shift.id, stars);
  const next = shiftAfter(shift.id), progress = loadService();
  fillShiftResult({ state, shift, stars, lost, next: next && isUnlocked(progress, next.id) ? next : null });
  stopBaseDiningAmbience();
  showGameHud(false);
  $('shift-bar').classList.add('hidden');
  showLayer('shift-screen');
}
function bindShifts() {
  $('stages-open').addEventListener('click', openStages);
  $('stages-back').addEventListener('click', () => showLayer('start-screen'));
  $('stages-list').addEventListener('click', e => { const b = e.target.closest('[data-shift]'); if (b && !b.disabled) openBrief(shiftById(b.dataset.shift)); });
  $('brief-start').addEventListener('click', () => startGame({ shift: briefing }));
  $('brief-back').addEventListener('click', openStages);
  $('shift-next').addEventListener('click', () => openBrief(shiftAfter(state.shift.def.id)));
  $('shift-retry').addEventListener('click', () => startGame({ shift: state.shift.def }));
  $('shift-map').addEventListener('click', () => { quit(); openStages(); });
}

// ---- Practice mode: start at any level and call any soldier or cat ----
const PRACTICE_SCORE = 200, PRACTICE_LEVELS = 12; // enough points to try the tape and the radio
function setPracticeLevel(level) {
  const next = Math.min(PRACTICE_LEVELS, Math.max(1, level));
  state.served = servedForLevel(next);
  message(`עברתם לרמה ${next}.`, 1400);
  refreshUi();
}
function callSoldier(type, wanted = {}) {
  if (state.radioAwayTimer > 0) { message('החיילים במסדר. חכו שיחזרו.'); return; }
  if (type === 'commander' && state.queue.some(c => c.type === 'commander')) { message('כבר יש רס״ר בתור. אחד מספיק!'); return; }
  if (state.queue.length >= GAME_CONFIG.maxQueue) { // make room: whoever has waited longest goes
    scene.dismiss(state.queue.shift().id);
  }
  spawnCustomer(state, { type, ...wanted });
  refreshUi();
}
function callCat(kind) {
  state.cat = null; // a called cat takes the place of the one already there
  scene.hideCat();
  state.nextCat = kind;
  state.catTimer = 0;
}
function bindPractice() {
  $('practice-levels').innerHTML = Array.from({ length: PRACTICE_LEVELS }, (_, i) => `<button class="button button-primary" type="button" data-level="${i + 1}">${i + 1}</button>`).join('');
  $('practice-levels').addEventListener('click', e => { const b = e.target.closest('[data-level]'); if (b) startGame({ level: +b.dataset.level }); });
  $('practice-open').addEventListener('click', () => showLayer('practice-screen'));
  $('practice-back').addEventListener('click', quit);
  $('practice-bar').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || state.phase !== 'game' || !state.practice) return;
    if (b.dataset.step) setPracticeLevel(levelForServed(state.served) + +b.dataset.step);
    else if (b.dataset.call) callSoldier(b.dataset.call, b.dataset.call === 'combat' ? { double: Boolean(b.dataset.double) } : { crying: Boolean(b.dataset.crying) });
    else if (b.dataset.cat) callCat(b.dataset.cat);
  });
}
function bind() {
  $('start-button').addEventListener('click', onStartClick);
  $('help-button').addEventListener('click', () => openHelp('start'));
  $('pause-help-button').addEventListener('click', () => openHelp('pause'));
  $('help-close-button').addEventListener('click', closeHelp);
  $('pause-button').addEventListener('click', usePause);
  $('ambience-button')?.addEventListener('click', onToggleAmbience);
  $('sound-button').addEventListener('click', onToggleSilent);
  $('resume-button').addEventListener('click', resume);
  document.addEventListener('pointerdown', unlockAudio);
  $('quit-button').addEventListener('click', () => { const fromShift = state.shift; quit(); if (fromShift) openStages(); });
  $('save-score-button').addEventListener('click', saveScore);
  $('play-again-button').addEventListener('click', () => startGame());
  $('menu-button').addEventListener('click', quit);
  bindPractice();
  bindShifts();
  $('player-name').addEventListener('keydown', e => { if (e.key === 'Enter') saveScore(); });
  document.addEventListener('keydown', e => {
    if (e.key.toLowerCase() === 'p' && !e.repeat) { state.phase === 'game' ? usePause() : resume(); }
    if (e.key === 'Escape' && state.phase === 'game') usePause();
    if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.target.closest?.('input')) onToggleSilent();
  });
  syncAmbienceButton();
  syncSoundButton();
}
function boot() {
  scene = createGameScene($('game-stage'), worldAction);
  scene.showcase();
  bind();
  renderHighScores(highScores.scores, highScores.storageAvailable);
  showGameHud(false);
  showLayer('start-screen');
  requestAnimationFrame(frame);
}
boot();
// Testing aid: open the game with ?debug to inspect or change the state from the console.
if (new URLSearchParams(location.search).has('debug')) window.game = { get state() { return state; }, scene, refreshUi, step(dt) { update(dt); scene.render(dt); } };
