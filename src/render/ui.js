// Page UI around the drawn stage: screens, score bar, messages and high scores.
import { levelForServed } from '../config.js';
import { SHIFTS, STAGES, challengeText, countStars, goalText, isUnlocked, shiftProgress } from '../game/shifts.js';

const byId = (id) => document.getElementById(id);

export function showLayer(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.add('hidden'));
  if (id) byId(id)?.classList.remove('hidden');
}
export function showGameHud(visible) { byId('game-hud').classList.toggle('hidden', !visible); }

const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function scoreMarkup(scores) {
  if (!scores.length) return '<div class="empty-scores">עדיין אין תוצאות. היו הראשונים בטבלה!</div>';
  return scores.map((r, i) => `<div class="score-row"><span class="rank">${String(i + 1).padStart(2, '0')}</span><span class="player">${esc(r.name)}</span><span class="points">${Math.floor(r.score)}</span></div>`).join('');
}
export function renderHighScores(scores, available = true) {
  byId('start-score-list').innerHTML = scoreMarkup(scores);
  byId('results-score-list').innerHTML = scoreMarkup(scores);
  byId('storage-notice').textContent = available ? '' : 'השמירה אינה זמינה — הניקוד יישמר רק למשך ההפעלה.';
}

let lastScore = null;
export function updateHud(state) {
  const score = byId('score-value');
  if (lastScore !== null && state.elapsed > 0 && state.score !== lastScore) {
    score.classList.remove('score-up', 'score-down');
    void score.offsetWidth; // restarts the CSS animation
    score.classList.add(state.score > lastScore ? 'score-up' : 'score-down');
  }
  lastScore = state.score;
  score.textContent = state.score;
  byId('difficulty-label').textContent = state.shift ? 'משמרת' : 'רמה';
  byId('difficulty-value').textContent = state.shift ? state.shift.def.id : levelForServed(state.served);
}

// ---------------------------------------------------------------- service stages
const starRow = (stars = []) => { const n = stars.filter(Boolean).length; return `<span class="stars" role="img" aria-label="${n} מתוך 3 כוכבים">${[0, 1, 2].map((i) => `<i class="${stars[i] ? 'on' : ''}">★</i>`).join('')}</span>`; };
const starLines = (shift) => [goalText(shift), `להגיע ל־${shift.score} נקודות`, challengeText(shift)];
const clock = (seconds) => { const s = Math.ceil(seconds); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export function renderStages(progress) {
  byId('stages-total').textContent = `${countStars(progress)} מתוך ${SHIFTS.length * 3} כוכבים`;
  byId('stages-list').innerHTML = STAGES.map((stage, s) => `<li class="stage"><h3><b>${s + 1}</b> ${stage.name}</h3><div class="stage-shifts">${SHIFTS.filter((shift) => shift.stage === s).map((shift) => {
    const open = isUnlocked(progress, shift.id);
    return `<button type="button" data-shift="${shift.id}" ${open ? '' : 'disabled'}><span>${shift.name}</span>${open ? starRow(progress[shift.id]) : '<small>נעול</small>'}</button>`;
  }).join('')}</div></li>`).join('');
}
export function fillBrief(shift, earned = []) {
  byId('brief-stage').textContent = `שלב ${shift.stage + 1}: ${shift.stageName}`;
  byId('brief-name').textContent = shift.name;
  byId('brief-story').textContent = shift.story;
  byId('brief-tip').textContent = shift.tip ?? '';
  byId('brief-tip').classList.toggle('hidden', !shift.tip);
  byId('brief-time').textContent = `המשמרת נמשכת ${clock(shift.seconds)} דקות.`;
  byId('brief-stars').innerHTML = starLines(shift).map((text, i) => `<li class="${earned[i] ? 'on' : ''}"><i>★</i>${text}</li>`).join('');
}
export function renderShiftBar(state) {
  const p = shiftProgress(state), left = state.shift.timeLeft, put = (id, text, on, off) => { const e = byId(id); if (e.textContent !== text) e.textContent = text; e.classList.toggle('on', on); e.classList.toggle('off', Boolean(off)); };
  put('shift-time', clock(left), false, left <= 10);
  put('shift-goal', `${p.label} ${p.now}/${p.need}`, p.done);
  put('shift-score', `${state.score}/${state.shift.def.score} נקודות`, p.scored);
  put('shift-challenge', challengeText(state.shift.def), p.challenge, !p.challenge);
}
export function fillShiftResult({ state, shift, stars, lost, next }) {
  byId('shift-title').textContent = lost ? 'נעצרתם!' : stars[0] ? (stars.every(Boolean) ? 'משמרת מושלמת!' : 'כל הכבוד!') : 'כמעט!';
  byId('shift-text').textContent = lost ? 'מישהו איבד סבלנות והמשטרה הצבאית לקחה אתכם. נסו שוב.' : stars[0] ? `${shift.name} מאחוריכם. ניקוד: ${state.score}.` : 'הזמן נגמר לפני שהשלמתם את המטרה. בלי המטרה אין כוכבים.';
  byId('shift-stars').innerHTML = [0, 1, 2].map((i) => `<i class="${stars[i] ? 'on' : ''}" style="animation-delay:${.25 + i * .35}s">★</i>`).join('');
  byId('shift-stars').setAttribute('aria-label', `${stars.filter(Boolean).length} מתוך 3 כוכבים`);
  byId('shift-lines').innerHTML = starLines(shift).map((text, i) => `<li class="${stars[i] ? 'on' : ''}"><i>★</i>${text}</li>`).join('');
  byId('shift-next').classList.toggle('hidden', !next);
  if (next) byId('shift-next').textContent = `המשמרת הבאה: ${next.name}`;
  byId('shift-end').classList.toggle('hidden', !(stars[0] && !next));
}

export function showFlash(text, duration = 1800) {
  const f = byId('tape-flash');
  f.textContent = text;
  f.classList.remove('hidden');
  f.style.animation = 'none';
  void f.offsetWidth;
  f.style.animation = '';
  clearTimeout(showFlash.timer);
  showFlash.timer = setTimeout(() => f.classList.add('hidden'), duration);
}
export function hideFlash() { clearTimeout(showFlash.timer); byId('tape-flash').classList.add('hidden'); }

// One message line in the top bar, so nothing covers the stage.
export function showToast(text, duration = 1800) {
  const t = byId('toast');
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => t.classList.remove('show'), duration);
}
