// Page UI around the drawn stage: screens, score bar, messages and high scores.
import { levelForServed } from '../config.js';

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
  byId('difficulty-value').textContent = levelForServed(state.served);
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
