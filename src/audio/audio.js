let audioContext = null;
let tapeAudio = null;
let enabled = false;

// One switch for every sound in the game, remembered between visits. The music button is separate.
const SILENT_KEY = 'kingOfPitia.silent.v1';
let silent = false, masterOut = null;
try { silent = localStorage.getItem(SILENT_KEY) === '1'; } catch { /* private mode */ }
function output() { // all generated sounds pass through here
  if (!masterOut) { masterOut = audioContext.createGain(); masterOut.gain.value = silent ? 0 : 1; masterOut.connect(audioContext.destination); }
  return masterOut;
}
export const isSilent = () => silent;
export function toggleSilent() {
  silent = !silent;
  if (masterOut) masterOut.gain.setTargetAtTime(silent ? 0 : 1, audioContext.currentTime, .02);
  for (const file of [tapeAudio, radioVoiceAudio, ambienceFileAudio]) if (file) file.muted = silent; // recordings play outside the generator
  if (silent) window.speechSynthesis?.cancel?.();
  try { localStorage.setItem(SILENT_KEY, silent ? '1' : '0'); } catch { /* private mode: lasts until the page closes */ }
  return silent;
}

// אווירת רקע חיה: בסיס צבאי (יריות ונפץ מרחוק) + חדר אוכל ודיבורים
let ambienceEnabled = true;
let ambienceRunning = false;
let ambienceDuckFactor = 1;
let ambienceMasterGain = null;
let ambienceBeatTimer = null;      // טיימר מתזמן המוזיקה
let ambiencePausedByGame = false;  // המשחק עצר את המוזיקה (השהיה / כלא / יציאה): לחיצה סתם בדף לא מחזירה אותה
let musicNextTime = 0;
let musicStep = 0;
let musicNoise = null;
let musicBed = null;
// כוונון המוזיקה: bpm = קצב, master = עוצמה כללית (הטייפ מנמיך אותה אוטומטית)
const MUSIC = { bpm: 104, master: 0.34 };
let ambienceFileAudio = null;

function ensureAudio() {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) audioContext = new AudioContextClass();
  }
  if (audioContext?.state === 'suspended') audioContext.resume().catch(() => {});
  enabled = true;
}

function tone(frequency, duration, type = 'square', volume = 0.045, when = 0) {
  if (!enabled || !audioContext) return;
  const now = audioContext.currentTime + when;
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain).connect(output());
  osc.start(now);
  osc.stop(now + duration + 0.03);
}

export function unlockAudio() {
  ensureAudio();
  if (ambienceEnabled && !ambienceRunning && !ambiencePausedByGame) {
    startBaseDiningAmbience();
  }
}

function updateAmbienceGain() {
  if (!ambienceMasterGain || !audioContext) return;
  const target = (!ambienceEnabled || !ambienceRunning) ? 0.0001 : MUSIC.master * ambienceDuckFactor;
  ambienceMasterGain.gain.setTargetAtTime(target, audioContext.currentTime, 0.06);
  if (ambienceFileAudio) {
    ambienceFileAudio.volume = (!ambienceEnabled || !ambienceRunning) ? 0 : Math.min(1, 0.25 * ambienceDuckFactor);
  }
}

function createNoiseSlice(duration) {
  const length = Math.max(1, Math.floor(audioContext.sampleRate * duration));
  const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

// ---------------------------------------------------------------------------------------------
// מוזיקת רקע: "קנטינה בבסיס".
// גרוב דרבוקה מזרחי קליל (סולם חיג'אז ברה, אותו צבע של "הבה נגילה" בטייפ אבל מנגינה מקורית),
// תוף מצעד צבאי עם גלגול בסוף כל ארבעה תיבות, חצוצרה קצרה, ורחש חדר אוכל (נקישות מגשים ודיבורים).
// הכול מסונתז ללא קבצי שמע. לקבלת מוזיקה אחרת אפשר גם להניח assets/audio/ambience/base-dining.mp3.
// ---------------------------------------------------------------------------------------------
const MUSIC_D4 = 293.66;
const musicFreq = (semitones) => MUSIC_D4 * Math.pow(2, semitones / 12);
const musicStepDur = () => 60 / MUSIC.bpm / 4;   // שש-עשרית

// מנגינה בלולאה של 8 תיבות: א, ב, א, ב' (מסתיימת על רה). כל תו: [צעד בתוך 2 תיבות, חצאי טונים מעל רה4, אורך בצעדים]
const MUSIC_PHRASES = (() => {
  const A = [[0, 7, 3], [3, 8, 1], [4, 7, 2], [6, 5, 2], [8, 4, 4], [12, 1, 2], [14, 4, 2], [16, 5, 3], [19, 7, 1], [20, 5, 2], [22, 4, 2], [24, 1, 4], [28, 0, 4]];
  const B = [[0, 12, 3], [3, 10, 1], [4, 8, 2], [6, 7, 2], [8, 8, 2], [10, 10, 2], [12, 12, 4], [16, 13, 3], [19, 12, 1], [20, 10, 2], [22, 8, 2], [24, 7, 4], [28, 7, 2], [30, 8, 2]];
  const B2 = [...B.slice(0, 11), [24, 4, 2], [26, 1, 2], [28, 0, 4]];
  return [A, B, A, B2].map((phrase) => new Map(phrase.map(([step, note, len]) => [step, [note, len]])));
})();
const MUSIC_BASS_ROOTS = [0, 0, 1, 0, 5, 0, 1, 0];   // רה, רה, מי במול, רה, סול, רה, מי במול, רה

function musicTone(t, freq, endFreq, dur, vol, type = 'sine') {
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (endFreq && endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(vol, t + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ambienceMasterGain);
  osc.start(t);
  osc.stop(t + dur + 0.03);
}

function musicNoiseHit(t, dur, vol, filterType, freq, q) {
  const src = audioContext.createBufferSource();
  src.buffer = musicNoise;
  const filter = audioContext.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(freq, t);
  filter.Q.setValueAtTime(q, t);
  const gain = audioContext.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(vol, t + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(ambienceMasterGain);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.02);
}

const musicDum = (t, vol = 0.32) => musicTone(t, 150, 58, 0.2, vol, 'sine');          // דום עמוק של דרבוקה
const musicTek = (t, vol = 0.085) => musicNoiseHit(t, 0.05, vol, 'bandpass', 4200, 1.2); // טק חד על השפה
function musicSnare(t, vol = 0.07) {                                                    // תוף מצעד
  musicNoiseHit(t, 0.09, vol, 'bandpass', 1900, 0.8);
  musicTone(t, 200, 130, 0.07, vol * 0.8, 'triangle');
}
const musicBass = (t, semitones, lenSteps, vol = 0.2) =>
  musicTone(t, musicFreq(semitones - 12), 0, Math.max(0.16, lenSteps * musicStepDur() * 1.2), vol, 'triangle');
const musicClink = (t) => musicTone(t, 2400 + Math.random() * 1400, 1600, 0.06, 0.03 + Math.random() * 0.02, 'sine'); // נקישת סכו"ם/מגש

function musicPluck(t, semitones, lenSteps, vol = 0.1) {                                // פריטה בסגנון עוד
  const dur = Math.min(0.6, 0.14 + lenSteps * musicStepDur() * 0.9);
  const lowpass = audioContext.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.setValueAtTime(3600, t);
  lowpass.frequency.exponentialRampToValueAtTime(900, t + dur);
  const gain = audioContext.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(vol, t + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  for (const [type, detune] of [['triangle', 0], ['sawtooth', 7]]) {
    const osc = audioContext.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(musicFreq(semitones), t);
    osc.detune.value = detune;
    osc.connect(lowpass);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }
  lowpass.connect(gain).connect(ambienceMasterGain);
}

function musicBugle(t) {                                                                 // "טה-טה-טה-טאאא" של חצוצרה מרחוק
  const notes = [[440, 0, 0.14], [440, 0.17, 0.14], [587.33, 0.34, 0.14], [739.99, 0.51, 0.55]];
  for (const [freq, offset, dur] of notes) {
    const osc = audioContext.createOscillator();
    const lowpass = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t + offset);
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 2000;
    gain.gain.setValueAtTime(0.0001, t + offset);
    gain.gain.linearRampToValueAtTime(0.07, t + offset + 0.02);
    gain.gain.setValueAtTime(0.07, t + offset + dur * 0.7);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + offset + dur + 0.08);
    osc.connect(lowpass).connect(gain).connect(ambienceMasterGain);
    osc.start(t + offset);
    osc.stop(t + offset + dur + 0.12);
  }
}

// רחש דיבורים בחדר אוכל: פרצי פורמנטים קצרים שמדמים קולות שיחה הומים
function triggerDiningChatterBurst(when = 0) {
  if (!audioContext || !ambienceMasterGain || !ambienceRunning || !ambienceEnabled) return;
  const now = audioContext.currentTime + when;
  const syllables = 3 + Math.floor(Math.random() * 4);
  const formantFreqs = [340, 520, 780, 1150, 1650];

  for (let s = 0; s < syllables; s += 1) {
    const start = now + s * (0.09 + Math.random() * 0.07);
    const len = 0.06 + Math.random() * 0.06;

    const voiceSrc = audioContext.createBufferSource();
    voiceSrc.buffer = createNoiseSlice(len + 0.03);

    const formant1 = audioContext.createBiquadFilter();
    formant1.type = 'bandpass';
    formant1.frequency.setValueAtTime(formantFreqs[Math.floor(Math.random() * formantFreqs.length)], start);
    formant1.Q.setValueAtTime(4.5, start);

    const formant2 = audioContext.createBiquadFilter();
    formant2.type = 'bandpass';
    formant2.frequency.setValueAtTime(1100 + Math.random() * 1100, start);
    formant2.Q.setValueAtTime(3.2, start);

    const gain = audioContext.createGain();
    const vol = 0.032 + Math.random() * 0.022;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + len);

    voiceSrc.connect(formant1).connect(gain);
    voiceSrc.connect(formant2).connect(gain);
    gain.connect(ambienceMasterGain);

    voiceSrc.start(start);
    voiceSrc.stop(start + len + 0.02);
  }
}

function scheduleMusicStep(step, t) {
  const s = step % 16;                       // צעד בתוך התיבה
  const bar = Math.floor(step / 16) % 8;     // תיבה בלולאה
  const loop = Math.floor(step / 128);       // כמה לולאות כבר עברו
  const fill = (bar === 3 || bar === 7) && s >= 12;

  // תופים: מקסום (דום-טק-טק-דום-טק) על גבי תוף מצעד, עם גלגול בסוף כל ארבעה תיבות
  if (s === 0) musicDum(t, 0.32);
  else if (s === 8) musicDum(t, 0.26);
  if (fill) {
    musicSnare(t, 0.035 + (s - 12) * 0.022);
  } else {
    if (s === 2 || s === 6 || s === 12) musicTek(t, 0.085);
    else if (s === 14 && Math.random() < 0.5) musicTek(t, 0.04);
    if (s === 4 || s === 12) musicSnare(t, 0.06);
  }

  // בס: רה ומי במול (צליל חיג'אזי), עם קפיצה לקווינטה
  const root = MUSIC_BASS_ROOTS[bar];
  if (s === 0) musicBass(t, root, 3);
  else if (s === 6) musicBass(t, root, 1, 0.14);
  else if (s === 8) musicBass(t, root, 2);
  else if (s === 11) musicBass(t, root + 7, 1, 0.13);
  else if (s === 14 && Math.random() < 0.5) musicBass(t, root, 1, 0.12);

  // מנגינה: כל לולאה שלישית היא רק גרוב (הפסקה קטנה לאוזן)
  if (loop % 3 !== 0) {
    const note = MUSIC_PHRASES[Math.floor(bar / 2)].get((bar % 2) * 16 + s);
    if (note) {
      musicPluck(t, note[0], note[1]);
      if (Math.random() < 0.2) musicPluck(t - 0.07, note[0] + 1, 1, 0.045); // קישוט קטן מחצי טון מעל
    }
  }

  // חצוצרה קצרה אחת לארבע לולאות
  if (bar === 7 && s === 0 && loop % 4 === 3) musicBugle(t);

  // חדר אוכל: נקישות מגשים ודיבורים מדי פעם
  if (Math.random() < 0.1) musicClink(t + Math.random() * 0.03);
  if (s === 8 && Math.random() < 0.22) triggerDiningChatterBurst(Math.max(0, t - audioContext.currentTime));
}

function runMusicScheduler() {
  if (!audioContext || !ambienceRunning || !ambienceEnabled) return;
  const now = audioContext.currentTime;
  if (musicNextTime < now - 0.2) musicNextTime = now + 0.05; // הלשונית הייתה ברקע: מדלגים במקום לנגן הכול בבת אחת
  while (musicNextTime < now + 0.3) {
    scheduleMusicStep(musicStep, musicNextTime);
    musicNextTime += musicStepDur();
    musicStep += 1;
  }
}

// רחש חדר אוכל רציף ושקט: רעש מסונן שגל איטי מעלה ומוריד, כמו אולם עם הרבה אנשים
function startMusicBed() {
  stopMusicBed();
  const src = audioContext.createBufferSource();
  src.buffer = musicNoise;
  src.loop = true;
  const band = audioContext.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 600;
  band.Q.value = 0.5;
  const lowpass = audioContext.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.value = 1600;
  const gain = audioContext.createGain();
  gain.gain.value = 0.05;
  const lfo = audioContext.createOscillator();
  const lfoGain = audioContext.createGain();
  lfo.frequency.value = 0.17;
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(band).connect(lowpass).connect(gain).connect(ambienceMasterGain);
  src.start();
  lfo.start();
  musicBed = { src, lfo };
}

function stopMusicBed() {
  if (!musicBed) return;
  const bed = musicBed;
  musicBed = null;
  setTimeout(() => { try { bed.src.stop(); bed.lfo.stop(); } catch (e) { /* כבר נעצר */ } }, 500);
}

export function startBaseDiningAmbience() {
  ensureAudio();
  if (!audioContext || !ambienceEnabled) return;
  ambiencePausedByGame = false;
  if (ambienceRunning) {
    updateAmbienceGain();
    return;
  }

  if (!ambienceMasterGain) {
    ambienceMasterGain = audioContext.createGain();
    ambienceMasterGain.gain.setValueAtTime(0.0001, audioContext.currentTime);
    ambienceMasterGain.connect(output());
  }

  ambienceRunning = true;
  updateAmbienceGain();

  if (!ambienceFileAudio) {
    const probe = new Audio('./assets/audio/ambience/base-dining.mp3');
    probe.loop = true;
    probe.muted = silent;
    probe.volume = Math.min(1, 0.25 * ambienceDuckFactor);
    probe.play().then(() => {
      ambienceFileAudio = probe;
      probe.muted = silent;
      updateAmbienceGain();
    }).catch(() => {});
  } else {
    ambienceFileAudio.play().catch(() => {});
  }

  if (!musicNoise) musicNoise = createNoiseSlice(1.5);
  startMusicBed();
  musicStep = 0;
  musicNextTime = audioContext.currentTime + 0.12;
  clearInterval(ambienceBeatTimer);
  runMusicScheduler();
  ambienceBeatTimer = setInterval(runMusicScheduler, 60);
}

export function stopBaseDiningAmbience() {
  ambienceRunning = false;
  ambiencePausedByGame = true;
  clearInterval(ambienceBeatTimer);
  ambienceBeatTimer = null;
  stopMusicBed();
  if (ambienceFileAudio) {
    ambienceFileAudio.pause();
  }
  updateAmbienceGain();
}

export function setBaseDiningAmbienceActive(active) {
  if (active) startBaseDiningAmbience();
  else stopBaseDiningAmbience();
}

export function isBaseDiningAmbienceEnabled() {
  return ambienceEnabled;
}

export function toggleBaseDiningAmbience() {
  ambienceEnabled = !ambienceEnabled;
  if (ambienceEnabled) startBaseDiningAmbience();
  else stopBaseDiningAmbience();
  return ambienceEnabled;
}

export function playFx(name) {
  ensureAudio();
  if (!audioContext) return;
  if (name === 'click') tone(480, .055, 'square', .025);
  if (name === 'serve') {
    tone(660, .12, 'triangle', .045);
    tone(880, .2, 'triangle', .04, .11);
  }
  if (name === 'wrong') {
    tone(190, .23, 'sawtooth', .045);
    tone(145, .25, 'sawtooth', .035, .12);
  }
  if (name === 'spray') {
    const bufferSize = audioContext.sampleRate * .2;
    const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();
    source.buffer = buffer;
    filter.type = 'highpass'; filter.frequency.value = 1100;
    gain.gain.value = .09;
    source.connect(filter).connect(gain).connect(output());
    source.start();
  }
  if (name === 'pound') {
    tone(70, .2, 'square', .09);
    tone(48, .28, 'triangle', .12, .02);
    staticNoise(0, .12, .05, 120, 900);
  }
  if (name === 'cry') {
    [620, 560, 640, 540, 470].forEach((f, i) => tone(f, .2, 'triangle', .05, i * .17));
  }
  if (name === 'attention') { // a whistle and the stamp of boots
    tone(1500, .12, 'square', .03);
    tone(1900, .22, 'square', .03, .13);
    tone(60, .16, 'square', .1, .42);
  }
  if (name === 'refill') {
    tone(330, .08, 'triangle', .035);
    tone(440, .12, 'triangle', .03, .09);
  }
  if (name === 'jail') {
    tone(510, .34, 'sawtooth', .04);
    tone(690, .34, 'sawtooth', .04, .36);
    tone(510, .34, 'sawtooth', .04, .72);
  }
}

export function stopTapeSong() {
  ambienceDuckFactor = 1;
  updateAmbienceGain();
  if (tapeAudio) { tapeAudio.pause(); tapeAudio.currentTime = 0; }
}

export function pauseTapeSong() {
  if (tapeAudio && !tapeAudio.ended) tapeAudio.pause();
}

export function resumeTapeSong() {
  if (tapeAudio && !tapeAudio.ended) tapeAudio.play().catch(() => {});
}

export function playTapeSong() {
  ensureAudio();
  if (!enabled) return;
  ambienceDuckFactor = 0.25;
  updateAmbienceGain();
  if (tapeAudio) {
    tapeAudio.pause();
    tapeAudio.currentTime = 0;
  }
  tapeAudio = new Audio('./assets/audio/tape/hava-nagila-tune.mp3');
  tapeAudio.volume = 0.6;
  tapeAudio.muted = silent;
  tapeAudio.loop = false;
  tapeAudio.onended = () => {
    ambienceDuckFactor = 1;
    updateAmbienceGain();
  };
  tapeAudio.play().catch(() => {});
}

// ---------------------------------------------------------------------------------------------
// Military radio: key-up squelch, static, "call-up" siren, spoken announcement, roger beep.
// The voice uses the browser's Hebrew speech voice if there is one. To use a real recording,
// drop assets/audio/fx/hakpatza.mp3 and/or assets/audio/fx/flag-parade.mp3 and it plays instead.
// ---------------------------------------------------------------------------------------------
let noiseBuffer = null;
let radioBed = null;
let radioTimers = [];
let radioVoiceAudio = null;
let radioSession = 0;

if (typeof window !== 'undefined' && window.speechSynthesis) {
  window.speechSynthesis.getVoices();
}

function getNoise() {
  if (!noiseBuffer) {
    const length = Math.floor(audioContext.sampleRate * 1.2);
    noiseBuffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

function staticNoise(when, duration, volume, lo = 700, hi = 3600, loop = false) {
  const source = audioContext.createBufferSource();
  const band = audioContext.createBiquadFilter();
  const gain = audioContext.createGain();
  const now = audioContext.currentTime + when;
  source.buffer = getNoise();
  source.loop = loop;
  band.type = 'bandpass';
  band.frequency.value = Math.sqrt(lo * hi);
  band.Q.value = .6;
  gain.gain.setValueAtTime(.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + .02);
  gain.gain.setValueAtTime(volume, now + Math.max(.03, duration - .06));
  gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
  source.connect(band).connect(gain).connect(output());
  source.start(now);
  source.stop(now + duration + .05);
  return source;
}

function speakHebrew(text, onDone) {
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
  // Some browsers also list voices that only work online. Prefer one installed on this computer.
  const hebrew = (synth?.getVoices?.() ?? []).filter((v) => /^(he|iw)/i.test(v.lang));
  const voice = hebrew.find((v) => v.localService) ?? (navigator.onLine ? hebrew[0] : undefined);
  if (silent || !synth || !voice || typeof SpeechSynthesisUtterance === 'undefined') { onDone(false); return; }
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(text.replace(/[!]/g, ''));
  utterance.voice = voice;
  utterance.lang = voice.lang;
  utterance.rate = 1.18;
  utterance.pitch = .75;
  utterance.onend = () => onDone(true);
  utterance.onerror = () => onDone(false);
  synth.speak(utterance);
}

export function stopRadioCall() {
  radioSession += 1;
  radioTimers.forEach(clearTimeout);
  radioTimers = [];
  try { radioBed?.stop(); } catch { /* already stopped */ }
  radioBed = null;
  if (radioVoiceAudio) { radioVoiceAudio.pause(); radioVoiceAudio = null; }
  window.speechSynthesis?.cancel?.();
}

export function playRadioCall(announcement) {
  ensureAudio();
  if (!audioContext) return;
  stopRadioCall();
  const session = radioSession;
  const later = (fn, ms) => radioTimers.push(setTimeout(() => { if (session === radioSession) fn(); }, ms));

  staticNoise(0, .16, .09, 500, 5200);
  tone(1500, .04, 'square', .03, 0);
  radioBed = staticNoise(.12, 6, .018, 900, 3200, true);

  for (let i = 0; i < 4; i += 1) tone(i % 2 ? 740 : 988, .18, 'square', .03, .22 + i * .2);

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    try { radioBed?.stop(); } catch { /* already stopped */ }
    radioBed = null;
    tone(1250, .07, 'square', .035, 0);
    tone(950, .09, 'square', .035, .09);
    staticNoise(.12, .22, .06, 500, 5000);
  };
  later(() => {
    const speak = () => speakHebrew(announcement.text, () => later(finish, 120));
    const custom = new Audio(`./assets/audio/fx/${announcement.id}.mp3`);
    custom.volume = .9;
    custom.muted = silent;
    custom.onended = () => later(finish, 120);
    custom.play().then(() => { radioVoiceAudio = custom; custom.muted = silent; }).catch(speak);
  }, 1050);
  later(finish, 5000);
}

// ---------------------------------------------------------------------------------------------
// Police siren for "game over": a wail (slow up/down sweep) that turns into a faster yelp.
// ---------------------------------------------------------------------------------------------
let sirenNodes = null;

export function stopPoliceSiren() {
  if (!sirenNodes) return;
  const { osc, lfo, gain } = sirenNodes;
  sirenNodes = null;
  try {
    gain.gain.cancelScheduledValues(audioContext.currentTime);
    gain.gain.setTargetAtTime(.0001, audioContext.currentTime, .03);
    osc.stop(audioContext.currentTime + .15);
    lfo.stop(audioContext.currentTime + .15);
  } catch { /* already stopped */ }
}

export function playPoliceSiren(seconds = 4) {
  ensureAudio();
  if (!audioContext) return;
  stopPoliceSiren();
  const now = audioContext.currentTime;
  const osc = audioContext.createOscillator();
  const lfo = audioContext.createOscillator();
  const lfoDepth = audioContext.createGain();
  const filter = audioContext.createBiquadFilter();
  const gain = audioContext.createGain();
  osc.type = 'sawtooth';
  osc.frequency.value = 1000;
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(.8, now);
  lfo.frequency.setValueAtTime(3.2, now + Math.max(1, seconds * .62));
  lfoDepth.gain.value = 400;
  filter.type = 'lowpass';
  filter.frequency.value = 2600;
  gain.gain.setValueAtTime(.0001, now);
  gain.gain.exponentialRampToValueAtTime(.075, now + .08);
  gain.gain.setValueAtTime(.075, now + seconds - .35);
  gain.gain.exponentialRampToValueAtTime(.0001, now + seconds);
  lfo.connect(lfoDepth).connect(osc.frequency);
  osc.connect(filter).connect(gain).connect(output());
  osc.start(now);
  lfo.start(now);
  osc.stop(now + seconds + .05);
  lfo.stop(now + seconds + .05);
  sirenNodes = { osc, lfo, gain };
}

// ---------------------------------------------------------------------------------------------
// Tray cat sounds (all synthesized): meow when it arrives, munch per bite, hiss + yelp when shooed.
// ---------------------------------------------------------------------------------------------
function sweep(f0, f1, duration, type = 'sawtooth', volume = .05, when = 0, lowpass = 1800) {
  if (!enabled || !audioContext) return;
  const now = audioContext.currentTime + when;
  const osc = audioContext.createOscillator();
  const filter = audioContext.createBiquadFilter();
  const gain = audioContext.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, now);
  osc.frequency.exponentialRampToValueAtTime(f1, now + duration);
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  gain.gain.setValueAtTime(.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + duration * .2);
  gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
  osc.connect(filter).connect(gain).connect(output());
  osc.start(now);
  osc.stop(now + duration + .03);
}

export function playCatSound(kind) {
  ensureAudio();
  if (!audioContext) return;
  if (kind === 'meow') {
    sweep(520, 880, .16, 'sawtooth', .05, 0, 2200);
    sweep(880, 560, .34, 'sawtooth', .05, .15, 1800);
    sweep(1040, 700, .3, 'triangle', .02, .15, 2600);
  } else if (kind === 'munch') {
    staticNoise(0, .05, .05, 400, 2200);
    staticNoise(.11, .05, .045, 400, 2200);
    tone(190, .05, 'triangle', .02, 0);
  } else if (kind === 'hiss') {
    staticNoise(0, .32, .07, 3000, 9000);
    sweep(900, 380, .26, 'sawtooth', .04, .12, 1600);
  }
}