import { INGREDIENTS, levelForServed } from '../config.js';
const byId=id=>document.getElementById(id);
export function showLayer(id){document.querySelectorAll('.screen').forEach(s=>s.classList.add('hidden'));if(id)byId(id)?.classList.remove('hidden');}
export function showGameHud(v){byId('game-hud').classList.toggle('hidden',!v);}
function esc(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function scoreMarkup(scores){return scores.length?scores.map((r,i)=>`<div class="score-row"><span class="rank">${String(i+1).padStart(2,'0')}</span><span class="player">${esc(r.name)}</span><span class="points">${Math.floor(r.score)}</span></div>`).join(''):'<div class="empty-scores">עדיין אין תוצאות. היו הראשונים בטבלה!</div>';}
export function renderHighScores(scores,available=true){byId('start-score-list').innerHTML=scoreMarkup(scores);byId('results-score-list').innerHTML=scoreMarkup(scores);byId('storage-notice').textContent=available?'':'השמירה אינה זמינה — הניקוד יישמר רק למשך ההפעלה.';}
const art={falafel:'🟤',fries:'🍟',salad:'🥗',hummus:'🥣'};
export function createIngredientButtons(onClick){const box=byId('ingredient-buttons');box.innerHTML='';INGREDIENTS.forEach(i=>{const b=document.createElement('button');b.type='button';b.className='ingredient-button';b.dataset.ingredient=i.id;b.innerHTML=`<span class="ingredient-art">${art[i.id]||'🍽️'}</span><span class="ingredient-name">${i.name}</span><span class="ingredient-meta"><span class="required">נותר <b data-required>0</b></span><span class="stock">מלאי <b data-stock>10/10</b></span></span>`;b.addEventListener('click',()=>onClick(i.id));box.appendChild(b);});}
function chips(target,values,empty){const active=INGREDIENTS.filter(i=>(values?.[i.id]||0)>0);target.innerHTML=active.length?active.map(i=>`<span class="order-chip"><b>${values[i.id]}</b> ${i.name}</span>`).join(''):`<span class="order-chip">${empty}</span>`;}
let lastScore=null;
export function updateHud(s){
 const scoreEl=byId('score-value');
 if(lastScore!==null&&s.elapsed>0&&s.score!==lastScore){scoreEl.classList.remove('score-up','score-down');void scoreEl.offsetWidth;scoreEl.classList.add(s.score>lastScore?'score-up':'score-down');}
 lastScore=s.score;
 scoreEl.textContent=s.score;byId('difficulty-value').textContent=`רמה ${levelForServed(s.served)}`;
 byId('customer-name').textContent=`${s.queue.length} לקוחות ממתינים`;byId('anger-number').textContent=s.queue.length?`${Math.max(...s.queue.map(c=>Math.floor(c.anger)))}%`:'—';
 const maxAnger=s.queue.length?Math.max(...s.queue.map(c=>c.anger)):0;byId('anger-fill').style.width=`${maxAnger}%`;byId('anger-fill').style.background=s.tapePlaying?'#4aa3d9':(maxAnger>70?'#d3422f':'#65a349');
 chips(byId('assembly-items'),s.pita,s.pita?'הפיתה ריקה. הוסיפו רכיבים מהמגשים':'אין פיתה מורמת');byId('assembly-status').textContent=s.pita?'פיתה בהרכבה':(s.served===0?'לחצו על ערימת הפיתות':'אין פיתה');
 byId('station-hint').classList.toggle('hidden',s.served>0); // the how-to reminder only exists until the first serving
 byId('station-hint').textContent=s.pita?(Object.values(s.remainingCounts).every(n=>n===0)?'הפיתה מוכנה! לחצו על כל אחד מהלקוחות הממתינים כדי להגיש לו.':'השלימו את המתכון המשותף. כל לקוח יוכל לקבל את הפיתה כשהיא תהיה מוכנה.'):'לחצו על ערימת הפיתות כדי להתחיל בהרכבת המנה המשותפת.';
 INGREDIENTS.forEach((i,n)=>{const b=document.querySelector(`[data-ingredient="${i.id}"]`);const tray=s.trays[n];b.querySelector('[data-required]').textContent=s.remainingCounts?.[i.id]??0;b.querySelector('[data-stock]').textContent=`${tray.stockUnits}/10`;b.disabled=!s.pita||tray.stockUnits<=0;});
 byId('worker-panel').classList.toggle('hidden',!s.workerOpen);
 s.trays.forEach(t=>{const card=document.querySelector(`[data-worker-ingredient="${t.id}"]`);if(!card)return;const pct=Math.round(t.stockUnits*10);card.querySelector('[data-worker-stock]').textContent=`${pct}%`;card.querySelector('[data-worker-fill]').style.width=`${pct}%`;card.disabled=t.stockUnits>=10;});
}
export function showFlash(text,duration=1800){const f=byId('tape-flash');f.textContent=text;f.classList.remove('hidden');void f.offsetWidth;f.style.animation='none';void f.offsetWidth;f.style.animation='';clearTimeout(showFlash.timer);showFlash.timer=setTimeout(()=>f.classList.add('hidden'),duration);}
export function hideFlash(){clearTimeout(showFlash.timer);byId('tape-flash').classList.add('hidden');}
export function showToast(msg,duration=1800){const t=byId('toast');t.textContent=msg;t.classList.add('show');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>t.classList.remove('show'),duration);}
export function setJailProgress(p){byId('jail-countdown-fill').style.width=`${p*100}%`;}
export function resetJailProgress(){byId('jail-countdown-fill').style.width='0%';}
