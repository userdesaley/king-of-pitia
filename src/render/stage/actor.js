// Builds a person from a cast definition and animates them. Anger (0-100) drives the whole face,
// so expressions blend gradually instead of switching.
import { clamp, drawnVersions, ink, lerp, limb, mix, q, reduced, shade, skin, thin } from './draw.js';
import { CAST, COOK, CUFFS, LADLE, POLICE } from './cast.js';
import { FIST, MOUTHS, PITA, POINT, restArm } from './parts.js';

const SVG = 'http://www.w3.org/2000/svg';
export const COUNTER_Y = 690;
const OFF_STAGE_X = 2180;

export function svgGroup(markup = '') {
  const g = document.createElementNS(SVG, 'g');
  g.innerHTML = markup;
  g.dataset.live = ''; // tells the painter that this group moves on its own
  return g;
}

// ---------------------------------------------------------------- building
function bodyMarkup(c, clips) {
  const h = c.head, sw = c.shoulder.w, sy = c.shoulder.y, e = c.elbow, id = c.id;
  const upper = (s) => `M${s * (sw - 34)} ${sy}C${s * (sw + 22)} ${sy + 4} ${s * (e + 34)} -70 ${s * (e + 26)} 18L${s * (e - 44)} 34L${s * (sw - 48)} ${sy * .4}Z`;
  clips.push(`<clipPath id="head-${id}"><path d="${c.headPath}"/></clipPath><clipPath id="body-${id}"><path d="${c.body}"/></clipPath>`);
  const eye = (p, n) => {
    const [x, y, rx, ry] = p, side = n ? 1 : -1;
    clips.push(`<clipPath id="eye-${id}-${n}"><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/></clipPath>`);
    return `${shade(`M${x - rx - 6} ${y}Q${x} ${y + ry * 2.5} ${x + rx + 6} ${y}Z`)}${thin(`M${x - rx + 2} ${y + ry + 6}Q${x} ${y + ry * 1.5 + 8} ${x + rx - 2} ${y + ry + 5}`)}<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fffef2"/><g clip-path="url(#eye-${id}-${n})"><circle data-k="pupil" cx="${x}" cy="${y}" r="${c.pupil}" fill="#17130e"/><g data-k="veins">${thin(`M${x + side * rx} ${y}l${-side * 11} 4M${x + side * rx} ${y + 6}l${-side * 10} -2`, 'stroke:#d0392b;stroke-width:2')}</g><g data-k="lid">${skin(`M${x - 50} ${y - ry - 90}H${x + 50}V${y - ry}H${x - 50}Z`)}</g></g><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" class="ink line"/>`;
  };
  const steam = [-1, 1].map((s) => `<g data-k="steam" data-s="${s}">${ink('M8 26q-20 4 -22 -14q-22 -2 -16 -22q-14 -22 12 -26q16 -16 28 4q18 8 8 26q8 22 -10 32Z', '#fff')}</g>`).join('');
  const tears = id !== 'private' ? '' : [-1, 1].map((s) => `<g data-k="tear" data-s="${s}">${ink(`M0 0q${s * 40} -30 ${s * 62} 34q${s * -22} -30 ${s * -58} -18Z`, '#8fdcf5', 'style="stroke-width:3"')}</g>`).join('');
  return `<g data-k="body">${ink(upper(-1), c.uni)}${ink(upper(1), c.uniDark)}<path d="${c.body}" fill="${c.uni}"/><g clip-path="url(#body-${id})"><path d="M${sw * .45} -230Q${sw * .9} -60 ${sw * .4} 60H220V-230Z" fill="${c.uniDark}"/></g><path d="${c.body}" class="ink line"/>${shade(c.neck, 'ink')}${c.outfit(c)}</g>
    ${steam}
    <g data-k="head"><g transform="translate(${h.x} ${h.y}) scale(${h.s})">
      ${c.ears}<path d="${c.headPath}" class="skin"/><g clip-path="url(#head-${id})">${c.under}</g><path d="${c.headPath}" class="ink line"/>${c.over}
      ${c.eyes.map(eye).join('')}
      <g data-k="mouth">${MOUTHS(c)}</g>
      ${c.front && id !== 'cook' ? `<g data-k="front">${c.front}</g>` : ''}
      <g data-k="nose"><path d="${c.nose}" class="skin ink"/>${shade(c.noseShade)}${thin(c.noseMore)}</g>
      ${c.browAt.map((b, n) => `<g transform="translate(${b[0]} ${b[1]})"><g data-k="brow"><g transform="scale(${n ? -1 : 1} 1)">${ink(c.brow, c.browColor, 'style="stroke-width:3"')}</g></g></g>`).join('')}
      <g data-k="hat">${c.hat}</g>${id === 'cook' ? c.front : ''}
      <path data-k="sweat" class="ink" d="M${c.eyes[0][0] - c.eyes[0][2] - 12} ${c.eyes[0][1] - 18}q-14 22 0 26q14 -4 0 -26Z" fill="#8fdcf5" style="stroke-width:3"/>
      ${tears}
    </g></g>`;
}

function handsMarkup(c) {
  const h = c.head, e = c.elbow, a = c.arm, size = .8 * a + .14;
  const px = h.x + c.mouth.x * h.s + 34, py = h.y + c.mouth.y * h.s + 44 * size, hx = px + 70 * size, hy = py + 26 * size;
  const fist = { officer: POINT, mpWide: POINT, mpTall: CUFFS + FIST, cook: LADLE + FIST }[c.id] || FIST;
  return `<g transform="translate(${-e} 0) scale(${a})">${restArm(c.uni)}${c.watch || ''}</g>
    <g data-k="a-rest"><g transform="translate(${e} 0) scale(${-a} ${a})">${restArm(c.uniDark)}</g></g>
    <g data-k="a-fist">${skin(limb(e, 10, e + 8, -118 * a, 30 * a, 22 * a))}${ink(limb(e, 14, e + 4, -62 * a, 40 * a, 34 * a), c.uniDark)}<g transform="translate(${e + 2} ${-150 * a}) scale(${a})">${fist}</g></g>
    <g data-k="a-pita">${skin(limb(e, 10, hx, hy, 28 * a, 18 * a))}${ink(limb(e, 14, e + (hx - e) * .42, 14 + (hy - 14) * .42, 40 * a, 30 * a), c.uniDark)}<g transform="translate(${px} ${py}) scale(${size})">${PITA}</g></g>`;
}

// Every kind of person is drawn and bent once; each customer is then a cheap copy of that template.
const templates = new Map();
export function prepareTemplates(svg, defs) {
  for (const c of [...CAST, COOK, ...POLICE]) {
    const clips = [], body = svgGroup(bodyMarkup(c, clips)), hands = svgGroup(handsMarkup(c));
    const clipGroup = svgGroup(clips.join(''));
    defs.append(...clipGroup.children);
    svg.append(body, hands);
    const versions = [...body.querySelectorAll('path'), ...hands.querySelectorAll('path')].map((p) => drawnVersions(p, 2));
    body.remove(); hands.remove();
    templates.set(c.id, { c, body, hands, versions });
  }
  defs.querySelectorAll('clipPath path').forEach((p) => drawnVersions(p, 1));
}

const TINTS = [[1, 1, 1], [.9, .86, .83], [1.04, 1.05, 1.07], [.8, .75, .72]];
let serial = 0;

export function createActor(kind, x, { tint = 0 } = {}) {
  const { c, body, hands, versions } = templates.get(kind);
  const root = body.cloneNode(true), arms = hands.cloneNode(true), map = {};
  for (const r of [root, arms]) r.querySelectorAll('[data-k]').forEach((e) => (map[e.dataset.k] ||= []).push(e));
  [...root.querySelectorAll('path'), ...arms.querySelectorAll('path')].forEach((e, i) => { if (versions[i]) e.versions = versions[i]; });
  const all = (cls) => [...root.querySelectorAll(cls), ...arms.querySelectorAll(cls)];
  const shadeOf = (rgb) => rgb.map((v, i) => Math.min(255, v * TINTS[tint][i]));
  serial += 1;
  // Each skin part knows its calm and its furious color; the painter fades between them (data-heat).
  const paint = (parts, calm, hot) => parts.forEach((e) => { e.setAttribute('fill', mix(calm, calm, 0)); e.dataset.hot = mix(hot, hot, 0); });
  paint(all('.skin'), shadeOf(c.skin), c.hot); paint(all('.shade'), shadeOf(c.dark), c.hot.map((v) => v * .74));
  root.dataset.sprite = `${kind}-${tint}-body`; arms.dataset.sprite = `${kind}-${tint}-hands`;
  return {
    c, kind, root, hands: arms, map, x, phase: serial * 1.7,
    anger: 8, targetAnger: 8, joy: 0, mood: '', moodAt: -9,
    out: 1, goal: 0, walkSeconds: 1.8, // out: 0 = standing in place, 1 = off stage on the right
  };
}

// ---------------------------------------------------------------- animating
// Each person walks, fidgets and dances differently.
const GAIT = { private: [13, 9, 2], combat: [7, 20, 3], nco: [7.5, 12, 3.5], officer: [9, 5, .6], commander: [6, 12, 6], cook: [1, 0, 0], mpTall: [8, 10, 1], mpWide: [6.5, 16, 4] };
const EAR_X = { private: 138, combat: 96, nco: 142, officer: 100, commander: 152 };
const MOUTH = { attention: 'bored', calm: 'bored', annoyed: 'grit', furious: 'yell', happy: 'chew', dance: 'chew' };
const ARM = { attention: 'rest', calm: 'rest', annoyed: 'rest', furious: 'fist', happy: 'pita', dance: 'fist' };
const idleTilt = (id, t) => ({ private: Math.sin(t * 1.9) * 6, combat: Math.sin(t * .7) * 5 + 3, nco: Math.sin(t * .8) * 4, commander: Math.sin(t * .9) * 3, cook: -11 + Math.sin(t * 1.1) * 4 }[id] || 0);
const danceMove = (id, t) => ({
  private: [Math.sin(t * 11) * 10, Math.sin(t * 11) * 3, Math.sin(t * 11) * 6],
  combat: [0, Math.sin(t * 3.8) * 2, Math.sin(t * 7.6) * 17],
  nco: [Math.sin(t * 3.8) * 20, Math.sin(t * 3.8) * 5, -Math.sin(t * 3.8) * 10],
  officer: [0, 0, Math.sin(t * 7.6) * 3.5],
  commander: [Math.sin(t * 3.8) * 12, Math.sin(t * 7.6) * 4, Math.sin(t * 3.8) * 9],
}[id] || [0, 0, 0]);

export function moodForAnger(anger) { return anger < 42 ? 'calm' : anger < 76 ? 'annoyed' : 'furious'; }

export function setMood(s, mood, t) {
  if (s.mood === mood) return false;
  s.mood = mood; s.moodAt = t;
  return true;
}

// env: { slam: 0-1 counter shake, look: {x,y}|null, tossAt: time of the cook's last throw }
export function animateActor(s, t, dt, env) {
  const { c, map, mood, phase } = s, id = c.id, w = c.speed, cook = id === 'cook', police = Boolean(c.mp), slam = env.slam;
  const set = (k, v, attr = 'transform') => map[k]?.forEach((e) => e.setAttribute(attr, v));
  const glad = mood === 'happy' || mood === 'dance', stiff = mood === 'attention' ? 1 : 0; // at attention: straight, wide-eyed, not a twitch
  s.anger = lerp(s.anger, s.targetAnger, 1 - Math.exp(-dt * 6));
  s.joy = lerp(s.joy, glad ? 1 : 0, 1 - Math.exp(-dt * 7));
  const a = s.anger / 100, joy = s.joy, rage = clamp((a - .65) / .35);

  s.root.dataset.heat = s.hands.dataset.heat = rage * .95 + a * .05;

  if (s.out !== s.goal) { const d = reduced ? 1 : dt / s.walkSeconds; s.out = s.goal > s.out ? Math.min(s.goal, s.out + d) : Math.max(s.goal, s.out - d); }
  const moving = s.out > 0 ? q : 0, hurry = s.walkSeconds < 1.3 ? 1.7 : 1, gait = GAIT[id], dancing = mood === 'dance' ? q : 0, dance = danceMove(id, t);
  const wx = s.out * (OFF_STAGE_X - s.x), step = Math.abs(Math.sin(t * hurry * gait[0])) * gait[1] * moving;
  const roll = Math.sin(t * hurry * gait[0]) * gait[2] * moving + dance[1] * dancing, dx = dance[0] * dancing;
  const fear = id === 'private' && !glad && !stiff ? Math.sin(t * 38) * 1.4 * q : 0;
  const shake = rage * Math.sin(t * 46 + phase) * 3.5 * q * (1 - stiff) + fear, hop = stiff * 16 + joy * Math.abs(Math.sin(t * 5.5 * w + phase)) * (id === 'officer' ? 2 : 9) * q + slam * 5;
  const breath = Math.sin(t * lerp(2, 7, rage) * w + phase) * q * (1 - stiff);
  s.root.setAttribute('transform', `translate(${s.x + wx + shake + dx} ${COUNTER_Y - step - hop}) rotate(${roll})`);
  s.hands.setAttribute('transform', `translate(${s.x + wx + dx} ${COUNTER_Y - step})`);
  const swell = id === 'commander' ? .07 : .03, since = t - s.moodAt, pop = Math.exp(-since * 5) * Math.cos(since * 18) * q;
  set('body', `translate(0 50) scale(${1 + breath * .012 + rage * swell} ${1 + breath * .016 + rage * swell * .5}) translate(0 -50)`);
  const tilt = (mood === 'calm' ? idleTilt(id, t) : mood === 'dance' ? dance[2] : Math.sin(t * 5.5 * w) * 4 * joy) * q, neck = c.head.y + 130 * c.head.s;
  set('head', `translate(0 ${breath * 3 - pop * 12}) translate(0 ${neck}) rotate(${tilt}) scale(${1 + pop * .05 + rage * .05} ${1 - pop * .07 + rage * .05}) translate(0 ${-neck})`);

  // Eyes and brows
  const blink = !reduced && (t + phase) % (id === 'private' ? 2.1 : 3.9) < .13 && rage < .5 ? 1 : 0;
  const lid = stiff ? 0 : Math.max(blink, lerp(c.lidCalm, 0, clamp(a * 1.5 - .1)) * (1 - joy) + joy * .62);
  map.lid.forEach((e, n) => e.setAttribute('transform', `translate(0 ${lid * c.eyes[n][3] * 2})`));
  const gaze = stiff ? [0, -.3] : env.look ? [clamp((env.look.x - s.x) / 260, -1, 1), clamp((env.look.y - COUNTER_Y - c.head.y) / 260, -1, 1)]
    : id === 'private' ? [Math.sign(Math.sin(t * 2.3)) * .8, .2] : [Math.sin(t * .6 + phase) * .5, .5];
  map.pupil.forEach((e, n) => { e.setAttribute('transform', `translate(${gaze[0] * c.eyes[n][2] * .5 * (1 - rage)} ${gaze[1] * c.eyes[n][3] * .45 * (1 - rage)})`); e.setAttribute('r', lerp(c.pupil, c.pupil * .6, rage)); });
  map.brow.forEach((e, n) => { const d = n ? -1 : 1; e.setAttribute('transform', `translate(0 ${lerp(0, c.browDrop, a) - joy * 12 + rage * Math.sin(t * 30 + n) * 2 * q}) rotate(${d * (lerp(c.browCalm, c.browMad, a) * (1 - joy) - 8 * joy)})`); });

  // Mouth, nose and small signs of stress
  const awake = cook && mood !== 'calm', mouth = cook ? (awake ? 'chew' : 'bored') : MOUTH[mood];
  for (const m of ['bored', 'grit', 'yell', 'chew']) set(`m-${m}`, m === mouth ? 'inherit' : 'hidden', 'visibility');
  set('m-yell', `translate(0 92) scale(1 ${.8 + Math.abs(Math.sin(t * 11 * w + phase)) * .3 * q}) translate(0 -92)`);
  set('m-chew', `translate(${Math.sin(t * 9 * w) * 5 * joy * q} ${Math.abs(Math.sin(t * 9 * w)) * 5 * joy * q})`);
  set('nose', `translate(0 -30) scale(${1 + rage * .08 * (1 + Math.sin(t * 9) * q)} 1) translate(0 30)`);
  set('veins', rage, 'opacity');
  set('sweat', (a > .4 || id === 'private') && joy < .2 && !cook && !police ? 1 : 0, 'opacity');
  set('sweat', `translate(0 ${((t * 34 + phase * 12) % 60) * q})`);

  // Signature reactions: the helmet rattles, the commander's beret blows off, the private cries, the mustache flutters
  if (id === 'private') set('hat', `rotate(${Math.sin(t * 38) * rage * 3 * q})`);
  if (id === 'combat') set('hat', `translate(0 ${-slam * 26}) rotate(${slam * 5 + (mood === 'calm' ? Math.sin(t * .7) * 2 * q : 0)})`);
  if (id === 'commander') set('hat', `translate(0 ${-rage * (16 + Math.abs(Math.sin(t * 8)) * 20 * q)}) rotate(${rage * Math.sin(t * 16) * 5 * q})`);
  if (id === 'nco') set('front', `translate(0 ${mood === 'furious' ? -5 - Math.abs(Math.sin(t * 11 * w + phase)) * 5 * q : mood === 'happy' ? Math.sin(t * 9) * 3 * q : 0}) rotate(${mood === 'annoyed' ? Math.sin(t * 13) * 2.5 * q : 0} 0 80)`);
  if (cook) { const size = awake ? 0 : .55 + .45 * Math.sin(t * 1.6) * q; set('snore', `translate(-18 36) scale(${Math.max(.01, size)}) translate(18 -36)`); set('snore', size > .05 ? 'inherit' : 'hidden', 'visibility'); }
  map.tear?.forEach((e) => { const d = +e.dataset.s, k = reduced ? .6 : (t * 2.4 + (d > 0 ? .5 : 0)) % 1; e.setAttribute('opacity', rage > .3 ? 1 : 0); e.setAttribute('transform', `translate(${d * 46} -22) scale(${.5 + k * .9})`); });
  const steaming = rage > .4 && !police && !cook && id !== 'private';
  map.steam.forEach((e) => { const d = +e.dataset.s, k = reduced ? .4 : (t * 1.5 + (d > 0 ? .3 : 0) + phase) % 1; e.setAttribute('opacity', steaming ? 1 - k * k : 0); e.setAttribute('transform', `translate(${d * ((EAR_X[id] || 0) + k * 30)} ${c.head.y - 20 - k * 60}) scale(${d * (.35 + k * .65)} ${.35 + k * .65})`); });

  // Arms
  const arm = cook ? (awake ? 'fist' : 'rest') : mood === 'dance' && id === 'officer' ? 'rest' : ARM[mood];
  for (const m of ['rest', 'fist', 'pita']) set(`a-${m}`, m === arm ? 'inherit' : 'hidden', 'visibility');
  const e = c.elbow, swing = cook ? Math.sin(clamp(1 - (t - env.tossAt) / .45) * Math.PI) : 0;
  const fistTurn = cook ? Math.sin(t * 3) * 3 * q + swing * 48 * q : id === 'combat' && mood === 'furious' ? -6 - slam * 76 : id === 'officer' ? Math.sin(t * 9) * 7 * q : Math.sin(t * 13 * w) * 9 * q;
  set('a-fist', `rotate(${fistTurn} ${e} 10)`);
  set('a-pita', `rotate(${(-1 + Math.sin(t * 2.6 * w + phase) * 3) * q} ${e} 10)`);
  const tap = (mood === 'annoyed' || mood === 'dance' ? 13 : 5) * w;
  map.finger.forEach((f, n) => f.setAttribute('transform', `rotate(${-Math.max(0, Math.sin(t * tap - n * .9)) * 13 * q * (1 - stiff)} 128 0)`));

  // "Boiling" hand-drawn outline
  if (!reduced) s.root.dataset.boil = s.hands.dataset.boil = Math.floor(t * 4 + phase) % 2;
}
