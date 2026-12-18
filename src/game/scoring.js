const STORAGE_KEY = 'kingOfPitia.highScores.v1';
let memoryScores = [];
let storageAvailable = true;

function normalizeRows(value) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((row) => row && typeof row.name === 'string' && Number.isFinite(Number(row.score)))
    .map((row) => ({ name: row.name.slice(0, 12), score: Math.max(0, Math.floor(Number(row.score))) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
}

export function loadHighScores() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    memoryScores = normalizeRows(raw ? JSON.parse(raw) : memoryScores);
    storageAvailable = true;
  } catch {
    storageAvailable = false;
    memoryScores = normalizeRows(memoryScores);
  }
  return { scores: [...memoryScores], storageAvailable };
}

// Keeps letters of any language (Hebrew included), digits, spaces and a few name punctuation marks.
export function sanitizeName(name) {
  const cleaned = String(name || '')
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}\p{M} _\-'"\u05F3\u05F4]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  return Array.from(cleaned).slice(0, 12).join('').trim();
}

export function saveHighScore(name, score) {
  const safeName = sanitizeName(name) || 'חייל';
  memoryScores = normalizeRows([...memoryScores, { name: safeName, score }]);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryScores));
    storageAvailable = true;
  } catch {
    storageAvailable = false;
  }
  return { scores: [...memoryScores], storageAvailable, savedName: safeName };
}
