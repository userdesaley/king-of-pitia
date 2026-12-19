export const GAME_CONFIG = {
  trayCount: 4,
  trayCapacity: 100,
  trayRefillStep: 25,
  spawnIntervalStart: 7.5,
  spawnIntervalMinimum: 2.8,
  maxQueue: 4,
  refillDelayEmpty: 1.2,
  refillDelay: 2.5,
  baseAngerReference: 5.4,
  itemPoints: 1,        // +1 for every needed item put in the pita
  serveBonus: 5,        // +5 for every serving
  extraPenalty: 5,      // -5 for every item that was not needed
  tapeScoreStep: 100,
  tapeSeconds: 10,      // the tape tune length = how long it freezes every soldier's anger meter
  radioMinScore: 60,
  radioCost: 60,
  radioAwaySeconds: 5,
  radioAnnouncements: [{ id: 'hakpatza', text: 'הקפצה!' }, { id: 'flag-parade', text: 'חיילים למסדר הדגל!' }],
  wrongOrderAnger: 16,
  // The tray cat: it sits on ONE tray that still has stock and eats it until the spatula (or the radio) scares it away.
  catMinLevel: 2,          // first cat appears from this level
  bigCatMinLevel: 6,       // the large black cat joins in advanced stages
  bigCatChance: .25,       // chance of a black-cat visit from bigCatMinLevel (rises by level)
  bigCatChanceStep: .05,
  bigCatChanceMax: .5,
  bigCatWarnSeconds: 3.4,  // the black cat stalks the tray this long before its first bite (at bigCatMinLevel)
  bigCatWarnStep: .1,      // a little shorter every level
  bigCatWarnMin: 2.6,
  bigCatBiteSeconds: .4,   // then it eats fast, so a late swat still saves part of the tray
  bigCatBiteUnits: 2,
  bigCatLingerSeconds: 1.2, // it stays a moment after emptying the tray
  bigCatSaveBonus: 5,      // points for shooing it before the first bite
  // The combat soldier: a double order, and he pounds the counter when he is nearly out of patience.
  fighterMinLevel: 3,      // from here he pounds the counter and may order two pitas
  fighterDoubleChance: .1, // chance of a double order at fighterMinLevel
  fighterDoubleStep: .1,   // more common every level
  fighterDoubleMax: .8,
  fighterPitas: 2,
  fighterCalm: 30,         // the first pita lowers his anger by this much
  fighterLastBonus: 15,    // points for his second pita (the first gives serveBonus)
  fighterPoundAnger: 76,   // his face is furious from here on
  fighterPoundSeconds: 1.5,
  fighterSpillUnits: 1,    // food lost from a random tray per hit
  // The officer inspects: mistakes cost more while he is in line, a perfect pita served before
  // the inspection ends doubles the next serving.
  officerPenalty: 10,      // instead of extraPenalty
  officerWalkSeconds: 1.8, // he starts to inspect once he has reached the counter
  officerMultiplier: 2,
  officerInspectSeconds: 8,// the inspection is short; after it he waits like everyone else
  officerAngerSpeed: .5,   // during it everyone else holds back, so the player can work carefully
  // The private: patient, but once he cries the rest of the line loses patience faster.
  privateMinLevel: 3,
  privateCryAnger: 76,     // his face is furious from here on
  privateCrySpeed: 1.5,    // for everyone who isn't crying; several criers don't add up
  upsetGraceSeconds: 11,   // someone who arrives upset still leaves this long at the counter to serve him
  privateRelief: 10,       // serving a crying private calms everyone else by this much
  // The base commander: everyone else stands at attention when he arrives, and the radio doesn't move him.
  commanderAttentionSeconds: 3,
  commanderBonus: 20,
  commanderRelief: 30,     // serving him calms everyone else by this much
  ncoCatSpeed: 1.5,        // while an NCO waits he feeds the cats, so the next one comes sooner
  angerLevelStep: .025,    // additional anger speed per level, on top of level patience
  catFirstDelay: 14,       // seconds (counted while level >= catMinLevel) before the first cat
  catDelayBase: 38,        // seconds between cats at level 1; shrinks 4 s per level
  catDelayStep: 4,
  catDelayMin: 10,
  catDelayJitter: .25,     // +-25% randomness
  catEatBase: 2.0,         // seconds per eaten unit at level 1; faster 0.1 s per level
  catEatStep: .1,
  catEatMin: 1.2,
  catEatUnits: 1,          // units eaten per bite
  catMoveDelay: .7,        // pause before hopping to another tray once its tray is empty
  nameMaxLength: 12,
  jailSequenceSeconds: 6.4,    // police walk in, cuffs, cell door
  // baseAnger is the anger SPEED (higher = fills faster = less patient). Patience goes down with rank:
  // soldier > fighter > staff > officer > base commander.
  customerRanks: {
    regular: { label: 'חייל', short: 'חייל', baseAnger: 6.0, orderSize: [2,4], color: '#b0a06d', hat: 'cap' },
    combat: { label: 'לוחם', short: 'לוחם', baseAnger: 6.6, orderSize: [3,5], color: '#7c8750', hat: 'helmet' },
    staff: { label: 'נגד', short: 'נגד', baseAnger: 7.2, orderSize: [3,5], color: '#9c9b76', hat: 'beret' },
    officer: { label: 'קצין', short: 'קצין', baseAnger: 8.6, orderSize: [4,6], color: '#4f6745', hat: 'officer' },
    commander: { label: 'רס״ר הבסיס', short: 'רס״ר', baseAnger: 9.0, orderSize: [5,7], color: '#64724a', hat: 'beret' },
  },
  rankSpawnWeights: [
    { type: 'regular', weight: 55, minLevel: 1 }, { type: 'combat', weight: 25, minLevel: 1 },
    { type: 'staff', weight: 12, minLevel: 3 }, { type: 'officer', weight: 13, minLevel: 5 },
    { type: 'commander', weight: 8, minLevel: 7 },
  ],
};

export const INGREDIENTS = [
  { id: 'falafel', name: 'פלאפל', short: 'פלאפל', color: '#b87935', type: 'main', icon: '●' },
  { id: 'fries', name: 'צ׳יפס', short: 'צ׳יפס', color: '#f3cf3f', type: 'side', icon: '╱' },
  { id: 'salad', name: 'סלט', short: 'סלט', color: '#47743b', type: 'side', icon: '✿' },
  { id: 'hummus', name: 'חומוס', short: 'חומוס', color: '#d8c28b', type: 'side', icon: '◒' },
];
export const INGREDIENT_BY_ID = Object.fromEntries(INGREDIENTS.map((item) => [item.id, item]));

// ---- Difficulty: level = how many customers were served (score and the radio's cost don't affect it).
// target   = how many soldiers the stand tries to keep waiting
// order    = [min,max] ingredients in the shared pita
// patience = seconds for a regular soldier's anger meter to fill
// slowJoin = if the player is slow, one extra soldier (target+1, max 4) joins after this many seconds
export const LEVELS = {
  1: { target: 1, order: [1, 2], patience: 30, slowJoin: 12 },
  2: { target: 2, order: [2, 3], patience: 30, slowJoin: 12 },
  3: { target: 2, order: [3, 4], patience: 28, slowJoin: 11 },
  4: { target: 3, order: [3, 4], patience: 27, slowJoin: 10 },
  5: { target: 3, order: [3, 5], patience: 26, slowJoin: 10 },
  6: { target: 4, order: [3, 5], patience: 24, slowJoin: 9 },
  7: { target: 4, order: [4, 6], patience: 24, slowJoin: 9 },
};
const LEVEL_STARTS = [0, 5, 10, 17, 25, 35, 47]; // served count needed for levels 1..7
export function levelForServed(served) {
  if (served >= 47) return 7 + Math.floor((served - 47) / 12);
  let level = 1;
  LEVEL_STARTS.forEach((start, i) => { if (served >= start) level = i + 1; });
  return level;
}
// The level that applies right now: a service shift has a fixed one, otherwise it follows the servings.
export const currentLevel = (state) => state.shift?.def.level ?? levelForServed(state.served);
export function levelParams(level) {
  if (level <= 7) return LEVELS[level];
  return { target: 4, order: [4, 6], patience: Math.max(20, 24 - (level - 7) * .7), slowJoin: 9 };
}

// Cat timing helpers (pure functions; the cat's behaviour lives in game/cat.js)
export function catDelayForLevel(level) {
  const base = Math.max(GAME_CONFIG.catDelayMin, GAME_CONFIG.catDelayBase - GAME_CONFIG.catDelayStep * (level - 1));
  const jitter = 1 + (Math.random() * 2 - 1) * GAME_CONFIG.catDelayJitter;
  return Math.max(GAME_CONFIG.catDelayMin * .8, base * jitter);
}
// The first served count that belongs to a level (used by practice mode).
export function servedForLevel(level) {
  return level <= 7 ? LEVEL_STARTS[Math.max(1, level) - 1] : 47 + (level - 7) * 12;
}
export function doubleOrderChance(level) {
  if (level < GAME_CONFIG.fighterMinLevel) return 0;
  return Math.min(GAME_CONFIG.fighterDoubleMax, GAME_CONFIG.fighterDoubleChance + GAME_CONFIG.fighterDoubleStep * (level - GAME_CONFIG.fighterMinLevel));
}
export function bigCatWarnSeconds(level) {
  return Math.max(GAME_CONFIG.bigCatWarnMin, GAME_CONFIG.bigCatWarnSeconds - GAME_CONFIG.bigCatWarnStep * Math.max(0, level - GAME_CONFIG.bigCatMinLevel));
}
export function catEatSeconds(level) {
  return Math.max(GAME_CONFIG.catEatMin, GAME_CONFIG.catEatBase - GAME_CONFIG.catEatStep * (level - 1));
}
