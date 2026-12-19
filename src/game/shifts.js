// Service stages: five stages of three short shifts. A shift fixes the level, who arrives and which cats come.
// Stars: 1 = goal reached, 2 = also the score target, 3 = also the special challenge.
// Each goal is built on what its soldier does best. Levels, goals and scores were tuned with the simulated players in
// tests/bot.js: a good player should manage most goals, with less and less room for mistakes toward the end.
// pace = how fast everyone gets angry compared with the level (1 = normal), for fine steps between levels.
// everyone = all the ranks come in shuffled rounds, so nobody is missing. moods = some arrive half angry or crying.
// Optional twists: anger = how angry a rank arrives, refill = units per click of the worker, inspect = seconds of inspection.
import { GAME_CONFIG } from '../config.js';
import { generateOrder } from './orders.js';

// feature: a soldier the goal depends on arrives at least every `every` customers, so luck can't make a goal impossible.
export const STAGES = [
  { name: 'היום הראשון', story: 'התגייסתם הבוקר. לפני שהספקתם לקבל מיטה, קיבלתם דוכן.', shifts: [
    { name: 'הפיתה הראשונה', tip: 'הרימו פיתה, הוסיפו לפי הדגלים והגישו. החץ הצהוב יעזור בהתחלה.', seconds: 90, level: 3, pace: 1.5, ranks: { regular: 1 }, cats: 'none', goal: { type: 'pitas', count: 14 }, score: 170, challenge: 'noExtras' },
    { name: 'התור מתארך', tip: 'כשמגש מתרוקן, העירו את התורן במטבח ולחצו על האוכל שחסר.', seconds: 100, level: 5, pace: 0.95, ranks: { regular: 1 }, cats: 'none', goal: { type: 'pitas', count: 15 }, score: 180, challenge: 'calm' },
    { name: 'מי בכה פה?', tip: 'החיילים מגיעים כבר עצבניים. הגישו לחייל בזמן שהוא בוכה, וכל התור יירגע. אבל אל תחכו יותר מדי!', seconds: 110, level: 4, pace: 0.75, ranks: { regular: 1 }, anger: { regular: 50 }, cats: 'none', goal: { type: 'comforted', count: 14 }, score: 160, challenge: 'noExtras' },
  ] },
  { name: 'חזרו מהשטח', story: 'הלוחמים חזרו אחרי שבוע של לוף. הם רעבים, והם לא מדברים בשקט.', shifts: [
    { name: 'שבוע בלי פלאפל', tip: 'לוחם שכמעט מתפוצץ דופק על הדלפק, ואוכל נשפך מהמגשים.', seconds: 110, level: 5, pace: 0.65, ranks: { regular: 1, combat: 2 }, double: 0, cats: 'none', feature: { type: 'combat', every: 2 }, goal: { type: 'combat', count: 14 }, score: 200, challenge: 'noEmpty' },
    { name: 'פעמיים בבקשה', tip: 'לוחם עם הסימן ×2 רוצה שתי פיתות. השנייה שווה 15 נקודות.', seconds: 120, level: 5, pace: 0.55, ranks: { regular: 1, combat: 3 }, double: .8, cats: 'none', feature: { type: 'combat', double: true, every: 2 }, goal: { type: 'doubles', count: 8 }, score: 310, challenge: 'noPounds' },
    { name: 'רעידת אדמה', tip: 'לוחם שדופק על הדלפק מבריח כל חתול. תנו ללוחמים להתעצבן ולגרש את החתולים בשבילכם, אבל לא עד הסוף! המרית עולה לכם בכוכב.', seconds: 120, level: 5, pace: 0.5, ranks: { regular: 1, combat: 4 }, double: .7, anger: { combat: 40 }, cats: 'regular', catEvery: 14, goal: { type: 'shooed', count: 4 }, score: 270, challenge: 'noSpatula' },
  ] },
  { name: 'המחסן', story: 'הנגד פתח את המחסן. הבעיה היא שגם החתולים שמעו על זה.', shifts: [
    { name: 'התורן חולה', tip: 'התורן חולה וממלא רק 5% בכל לחיצה. הגשה לנגד ממלאת עד הסוף את המגש הכי ריק, אז חכו איתו לרגע הנכון.', seconds: 120, level: 5, pace: 0.75, ranks: { regular: 3, combat: 1, staff: 2 }, double: 0, refill: .5, cats: 'none', feature: { type: 'staff', every: 3 }, goal: { type: 'supplied', count: 71 }, score: 250, challenge: 'noEmpty' },
    { name: 'קישטה!', tip: 'כל עוד נגד מחכה, החתולים מגיעים מהר יותר. המרית על הקיר.', seconds: 120, level: 6, pace: 0.85, ranks: { regular: 3, combat: 1, staff: 3 }, double: .2, cats: 'regular', catEvery: 13, goal: { type: 'shooed', count: 9 }, score: 250, challenge: 'noExtras' },
    { name: 'הצל השחור', tip: 'החתול השחור אורב לפני שהוא אוכל, והתורן עדיין חולה. כל מגש שתצילו שווה זהב.', seconds: 120, level: 6, pace: 0.8, ranks: { regular: 3, combat: 2, staff: 3 }, double: .3, refill: 1, cats: 'big', catEvery: 13, feature: { type: 'staff', every: 4 }, goal: { type: 'saved', count: 9 }, score: 250, challenge: 'noBites' },
  ] },
  { name: 'יום ביקורת', story: 'קצין הביקורת הגיע עם לוח, עט וסנטר. הכול צריך להיות לפי התקן.', shifts: [
    { name: 'ביקורת פתע', tip: 'היום כל ביקורת נמשכת 15 שניות. רק פיתה בלי אף טעות שהוגשה בזמן הביקורת נחשבת, והיא מכפילה את ההגשה הבאה.', seconds: 120, level: 7, pace: 1.15, ranks: { regular: 3, combat: 2, officer: 1 }, double: .6, inspect: 15, cats: 'none', feature: { type: 'officer', every: 4 }, goal: { type: 'perfect', count: 5 }, score: 370, challenge: 'noExtras' },
    { name: 'כפול או כלום', tip: 'פיתה מושלמת לקצין בזמן הביקורת מכפילה את ההגשה הבאה. שמרו את הכפל לפיתה השנייה של לוחם ×2: 30 נקודות בבת אחת!', seconds: 130, level: 6, pace: 0.7, ranks: { regular: 1, combat: 3, officer: 2 }, double: .8, cats: 'none', feature: { type: 'officer', every: 3 }, goal: { type: 'doublePoints', count: 150 }, score: 370, challenge: 'noExtras' },
    { name: 'דוח מסכם', tip: 'הכול נספר בדוח: כפלים, לוחמים, נגדים וחתולים. כאן חשובות רק הנקודות.', seconds: 130, level: 6, pace: 0.7, ranks: { regular: 2, combat: 3, staff: 1, officer: 2 }, double: .7, cats: 'both', catEvery: 18, feature: { type: 'officer', every: 4 }, goal: { type: 'points', count: 270 }, score: 350, challenge: 'noPounds' },
  ] },
  { name: 'ביקור הרס״ר', story: 'רס״ר הבסיס בא לאכול. אף אחד לא יודע מה הוא אוהב, ואף אחד לא מעז לשאול.', shifts: [
    { name: 'הקשב!', tip: 'כשהרס״ר מגיע כולם קופאים 3 שניות, אבל הוא הכי חסר סבלנות. הגשה לו שווה 20 נקודות ומרגיעה את כולם.', seconds: 130, level: 6, pace: 0.9, ranks: { regular: 3, combat: 3, staff: 1 }, double: .5, cats: 'none', feature: { type: 'commander', every: 4 }, goal: { type: 'commander', count: 5 }, score: 370, challenge: 'noExtras' },
    { name: 'הרס״ר לא מחכה', tip: 'הגשה לו נספרת רק אם המד שלו עוד מתחת לחצי. הוא מגיע הרבה, אז הכינו פיתה מראש.', seconds: 130, level: 7, pace: 0.5, ranks: { regular: 2, combat: 3, staff: 1, officer: 1 }, double: .5, cats: 'regular', catEvery: 20, feature: { type: 'commander', every: 3 }, goal: { type: 'bossFast', count: 6 }, score: 370, challenge: 'noExtras' },
    { name: 'מלך הפיתיה', tip: 'כולם כאן, וחלקם מגיעים כבר עצבניים או בוכים. הכפל של הקצין על הרס״ר שווה 40 נקודות, והרס״ר מרגיע את כל התור.', seconds: 150, level: 7, pace: 0.7, ranks: { regular: 2, combat: 2, staff: 1, officer: 1, commander: 1 }, everyone: true, moods: true, double: .7, cats: 'both', catEvery: 18, goal: { type: 'points', count: 330 }, score: 420, challenge: 'noExtras' },
  ] },
];
export const SHIFTS = STAGES.flatMap((stage, s) => stage.shifts.map((shift, n) => ({ ...shift, id: `${s + 1}-${n + 1}`, stage: s, stageName: stage.name, story: stage.story })));
export const shiftById = (id) => SHIFTS.find((shift) => shift.id === id);
export const shiftAfter = (id) => SHIFTS[SHIFTS.findIndex((shift) => shift.id === id) + 1] || null;

const GOALS = {
  pitas: { text: (n) => `להגיש ${n} פיתות`, label: 'פיתות', now: (s) => s.pitas },
  combat: { text: (n) => `להאכיל ${n} לוחמים`, label: 'לוחמים', now: (s) => s.fed.combat || 0 },
  doubles: { text: (n) => `להשלים ${n} הזמנות כפולות`, label: 'הזמנות כפולות', now: (s) => s.doubles },
  staff: { text: (n) => `להאכיל ${n} נגדים`, label: 'נגדים', now: (s) => s.fed.staff || 0 },
  shooed: { text: (n) => `לגרש ${n} חתולים`, label: 'חתולים', now: (s) => s.shooed },
  saved: { text: (n) => `להציל ${n} מגשים מהחתול השחור`, label: 'מגשים שניצלו', now: (s) => s.saved },
  officer: { text: (n) => `להאכיל ${n} קצינים`, label: 'קצינים', now: (s) => s.fed.officer || 0 },
  comforted: { text: (n) => `להגיש ל־${n} חיילים בזמן שהם בוכים`, label: 'בוכים שנרגעו', now: (s) => s.comforted },
  supplied: { text: (n) => `לקבל מהנגד ${n} יחידות מלאי`, label: 'מלאי מהנגד', now: (s) => Math.floor(s.supplied) },
  doublePoints: { text: (n) => `לצבור ${n} נקודות מהגשות כפולות`, label: 'נקודות כפולות', now: (s) => s.doublePoints },
  points: { text: (n) => `לצבור ${n} נקודות`, label: 'נקודות', now: (s, state) => state.score },
  bossFast: { text: (n) => `להגיש לרס״ר ${n} פעמים לפני שהמד שלו מגיע לחצי`, label: 'הרס״ר בזמן', now: (s) => s.bossFast },
  perfect: { text: (n) => `להגיש לקצין ${n} פיתות מושלמות בזמן הביקורת`, label: 'פיתות לפי התקן', now: (s) => s.perfect },
  commander: { text: (n) => `להאכיל את הרס״ר ${n} פעמים`, label: 'ארוחות לרס״ר', now: (s) => s.fed.commander || 0 },
};
const CHALLENGES = {
  noExtras: { text: 'בלי אף רכיב מיותר', ok: (s) => s.extras === 0 },
  calm: { text: 'אף אחד לא מגיע לרתיחה', ok: (s) => s.peak < GAME_CONFIG.privateCryAnger },
  noCries: { text: 'אף חייל לא בוכה', ok: (s) => s.cries === 0 },
  noPounds: { text: 'אף לוחם לא דופק על הדלפק', ok: (s) => s.pounds === 0 },
  noEmpty: { text: 'אף מגש לא מתרוקן', ok: (s) => !s.emptied },
  noSpatula: { text: 'בלי להשתמש במרית', ok: (s) => s.spatula === 0 },
  noBites: { text: 'החתול השחור לא אוכל כלום', ok: (s) => s.bigBites === 0 },
};
export const goalText = (shift) => GOALS[shift.goal.type].text(shift.goal.count);
export const challengeText = (shift) => CHALLENGES[shift.challenge].text;

// ---------------------------------------------------------------- running a shift
export function beginShift(state, shift) {
  state.shift = { def: shift, timeLeft: shift.seconds, sinceFeature: shift.feature ? shift.feature.every - 2 : 0 };
  state.toolsBroken = true; // the tape player and the radio never work during service shifts
  state.catTimer = (shift.catEvery ?? 30) * .6;
  state.activeOrder = generateOrder(shift.level);
  state.remainingCounts = { ...state.activeOrder };
}
// Who comes next. Returns what createCustomer should make.
export function shiftCustomer(state) {
  const { def } = state.shift, commanderHere = state.queue.some((c) => c.type === 'commander'), double = Math.random() < (def.double ?? 0);
  const blocked = (type) => type === 'commander' && commanderHere;
  if (def.everyone) return dressed(def, nextOfEveryone(state, blocked), double, def.moods ? randomMood(state) : 0);
  state.shift.sinceFeature += 1;
  if (def.feature && state.shift.sinceFeature >= def.feature.every && !blocked(def.feature.type)) {
    state.shift.sinceFeature = 0;
    return dressed(def, def.feature.type, def.feature.double ?? double);
  }
  const options = Object.entries(def.ranks).filter(([type]) => !blocked(type));
  let value = Math.random() * options.reduce((sum, [, weight]) => sum + weight, 0);
  const [type] = options.find(([, weight]) => (value -= weight) < 0) || options[0];
  if (type === def.feature?.type && (!def.feature.double || double)) state.shift.sinceFeature = 0;
  return dressed(def, type, double);
}
// Each round holds every rank as often as `ranks` says, in random order.
function nextOfEveryone(state, blocked) {
  const { shift } = state, round = () => Object.entries(shift.def.ranks).flatMap(([type, n]) => Array(n).fill(type)).sort(() => Math.random() - .5);
  shift.round ??= [];
  let i = shift.round.findIndex((type) => !blocked(type));
  if (i < 0) { shift.round.push(...round()); i = shift.round.findIndex((type) => !blocked(type)); }
  return shift.round.splice(i, 1)[0];
}
// Anger on arrival: half of them are calm, the others come annoyed, and a few privates are already crying.
function randomMood(state) {
  const roll = Math.random(), tense = state.queue.some((c) => c.anger > 70);
  if (state.served === 0 || roll < .5) return 0;
  return roll < .8 || tense ? 30 + Math.random() * 25 : 'crying';
}
const dressed = (def, type, double, mood = 0) => ({ type, double, crying: mood === 'crying' && type === 'regular', anger: mood === 'crying' ? 50 : mood || (def.anger?.[type] ?? 0), fair: Boolean(def.moods), inspect: def.inspect, pace: def.pace });
// Returns true once the time is up.
export function shiftStep(state, dt) {
  const { stats } = state;
  for (const customer of state.queue) stats.peak = Math.max(stats.peak, customer.anger);
  if (state.trays.some((tray) => tray.stockUnits <= 0)) stats.emptied = true;
  state.shift.timeLeft = Math.max(0, state.shift.timeLeft - dt);
  return state.shift.timeLeft === 0;
}
export function shiftProgress(state) {
  const { def } = state.shift, goal = GOALS[def.goal.type], now = goal.now(state.stats, state);
  return { label: goal.label, now: Math.min(now, def.goal.count), need: def.goal.count, done: now >= def.goal.count, scored: state.score >= def.score, challenge: CHALLENGES[def.challenge].ok(state.stats) };
}
// [goal, score, challenge]. Without the goal there are no stars at all.
export function shiftStars(state) {
  const p = shiftProgress(state);
  return p.done ? [true, p.scored, p.challenge] : [false, false, false];
}

// ---------------------------------------------------------------- saved progress
// The shifts were redesigned in v2, so stars are earned again; shifts that were already open stay open.
const KEY = 'kingOfPitia.service.v2', OLD_KEY = 'kingOfPitia.service.v1';
let openBefore = {};
let memory = {};
function clean(value) {
  const out = {};
  if (value && typeof value === 'object') for (const { id } of SHIFTS) if (Array.isArray(value[id])) out[id] = [0, 1, 2].map((i) => value[id][i] === true);
  return out;
}
export function loadService() {
  try { openBefore = clean(JSON.parse(localStorage.getItem(OLD_KEY) || 'null')); } catch { /* no older progress */ }
  try { memory = clean(JSON.parse(localStorage.getItem(KEY) || 'null') ?? memory); } catch { /* keep what we have in memory */ }
  return memory;
}
// Stars add up over several tries: each one counts as soon as it was earned once.
export function saveStars(id, stars) {
  const before = loadService()[id] || [false, false, false];
  memory = { ...memory, [id]: before.map((had, i) => had || stars[i]) };
  try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch { /* private mode: progress lasts until the page closes */ }
  return memory[id];
}
export function isUnlocked(progress, id) {
  const index = SHIFTS.findIndex((shift) => shift.id === id);
  if (index === 0) return true;
  const before = SHIFTS[index - 1].id;
  return Boolean(progress[before]?.[0] || openBefore[before]?.[0]);
}
export const countStars = (progress) => Object.values(progress).flat().filter(Boolean).length;
