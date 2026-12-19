// The drawn stage. It only shows the game: main.js tells it what happened, and it reports clicks back through onAction.
import { GAME_CONFIG, INGREDIENTS } from '../../config.js';
import { clamp, drawnVersions, ink, lerp, mix, out, q, reduced, thin } from './draw.js';
import { CAST, COOK, DANCE, POLICE } from './cast.js';
import { BACKGROUND, BARS, BROKEN_RADIO, BROKEN_TAPE, CUFFED, HOOK, PIECES, PITA_PILE, POST, SHOUT, SPATULA, WAVES, catArt, trayArt } from './props.js';
import { createPainter } from './painter.js';
import { animateActor, createActor, moodForAnger, prepareTemplates, setMood, svgGroup } from './actor.js';

const KIND = { regular: 'private', combat: 'combat', staff: 'nco', officer: 'officer', commander: 'commander' };
const LINES = Object.fromEntries(CAST.map((c) => [c.id, c.lines]));
const SLOT_X = [470, 775, 1085, 1395];
const METER_Y = { private: 178, combat: 176, nco: 214, officer: 178, commander: 300 };
const BUBBLE_Y = { commander: 92 };
const TRAY_X = INGREDIENTS.map((_, i) => 330 + i * 248), TRAY_SCALE = .9;
const PLATE = { x: 1440, y: 806 }, PILE = { x: 1686, y: 742 };
const TEXT = 'text-anchor="middle" font-family="Rubik, Arial" font-weight="900"';
const trayCenter = (i) => TRAY_X[i] + 132;

const FRONT = `${ink('M-3000 690H5000V3000H-3000Z', '#a3a3a6')}<path d="M-3000 770H5000V912H-3000Z" fill="#8f8f93"/>`;
const APRON = `${ink('M-3000 910H5000V944H-3000Z', '#b9c0c0')}${ink('M-3000 944H5000V3000H-3000Z', '#6f8040')}${thin(Array.from({ length: 26 }, (_, i) => `M${-2940 + i * 300} 944V3000`).join(''), 'stroke:#55652f;stroke-width:5')}${ink('M560 976H1400V1106H560Z', '#ffd83a')}<text x="980" y="1070" ${TEXT} direction="rtl" font-size="88" fill="#14140f">מלך הפיתיה</text>`;
const DISHES = INGREDIENTS.map((item, i) => `<g data-action="refill" data-index="${i}" transform="translate(${8 + (i % 2) * 146} ${738 + Math.floor(i / 2) * 84})">${ink('M0 0H138V78H0Z', '#d5dada')}${ink('M8 8H62V50H8Z', '#59595d')}<g transform="translate(26 31) scale(.8)">${PIECES[i](0)}</g><g transform="translate(44 31) scale(.8)">${PIECES[i](1)}</g><text x="100" y="30" ${TEXT} direction="rtl" font-size="20">${item.name}</text><text data-pct x="100" y="53" ${TEXT} direction="ltr" font-size="20"></text><rect x="8" y="59" width="122" height="12" fill="#fff" class="ink" style="stroke-width:2.5"/><rect data-level x="9" y="60" width="0" height="10"/></g>`).join('');

const LAYERS = `<defs data-l="defs"><clipPath id="hatch"><rect x="18" y="172" width="264" height="560"/></clipPath><clipPath id="beforePost"><rect x="-3000" y="-3000" width="4590" height="8000"/></clipPath></defs>
  <g>${BACKGROUND}</g><g data-l="people"></g><g data-l="police"></g><g>${POST}</g>
  <g data-l="counter">${FRONT}
    ${INGREDIENTS.map((item, i) => `<g data-action="tray" data-index="${i}"><g transform="translate(${TRAY_X[i]} 0) scale(${TRAY_SCALE} 1)">${trayArt(i)}</g><g transform="translate(${TRAY_X[i] - 6} 0)"><path d="M58 862V800" stroke="#14140f" stroke-width="13" stroke-linecap="round"/><path d="M58 862V800" stroke="#7fd0d6" stroke-width="6"/><path data-flag fill="#fff" d="M0 722L116 712V806L0 816Z" class="ink"/><text data-count x="58" y="775" ${TEXT} font-size="62" fill="#14140f"></text><text data-name x="58" y="802" ${TEXT} direction="rtl" font-size="24"></text></g></g>`).join('')}
    <ellipse cx="${PLATE.x}" cy="866" rx="124" ry="30" fill="#fffef2" class="ink"/><ellipse cx="${PLATE.x}" cy="861" rx="84" ry="17" fill="#d8dbd0"/>
    <g data-action="pita">${PITA_PILE}</g>${APRON}
  </g>
  <g data-l="hands" clip-path="url(#beforePost)"></g><g data-l="cats">${catArt('regular')}${catArt('big')}</g><g data-l="meters"></g>
  <g data-l="held" visibility="hidden">${ink('M-78 -10Q-72 -54 0 -56Q72 -54 78 -10Z', '#cf9a50')}<g data-l="fill"></g>${ink('M-84 -14Q0 14 84 -14Q94 64 8 74Q-88 70 -84 -14Z', '#eec27c')}<path d="M66 -8Q70 42 -6 73Q92 70 84 -14Z" fill="#cf9a50"/>${thin('M-54 14l10 4m16 18l9 2m16 -24l10 0')}<g data-l="ready" visibility="hidden">${ink('M52 -92a30 30 0 1 0 60 0a30 30 0 1 0 -60 0Z', '#6fc04a')}<path d="M67 -92L79 -80L98 -105" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></g></g>
  <g data-l="bubbles" pointer-events="none"></g>
  <g data-l="hintSign" data-action="worker">${ink('M14 776H286V862H14Z', '#fffbd0')}<text x="150" y="812" ${TEXT} direction="rtl" font-size="25">לחצו על התורן</text><text x="150" y="844" ${TEXT} direction="rtl" font-size="21">כדי למלא מגשים</text></g>
  <g data-l="dishes" visibility="hidden">${DISHES}</g>
  <g data-l="flights" pointer-events="none"></g><g data-l="spatula" data-action="spatula">${SPATULA}</g><g data-l="waves">${WAVES}</g>
  <g data-l="arrow" pointer-events="none" visibility="hidden">${ink('M-22 -96H22V-46H48L0 0L-48 -46H-22Z', '#ffd83a', 'style="stroke-width:6"')}</g>
  <g data-l="pops" pointer-events="none"></g>
  <g data-l="siren" pointer-events="none" visibility="hidden"><rect data-l="red" x="-3000" y="-3000" width="3980" height="8000" fill="#ff1a1a"/><rect data-l="blue" x="980" y="-3000" width="3980" height="8000" fill="#1a4dff"/></g>
  <g data-l="cuffed" pointer-events="none" visibility="hidden">${CUFFED}</g><g data-l="shout" pointer-events="none" visibility="hidden">${SHOUT}</g><g data-l="bars" pointer-events="none" visibility="hidden">${BARS}</g>`;

export function createGameScene(canvas, onAction) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); // the description of the stage; painter.js shows it
  svg.innerHTML = LAYERS;
  const L = {}, id = (name) => svg.querySelector(`#${name}`), list = (sel, root = svg) => [...root.querySelectorAll(sel)];
  list('[data-l]').forEach((e) => { L[e.dataset.l] = e; });
  list('path').forEach((p) => { if (!p.closest('defs')) drawnVersions(p, 1); });
  prepareTemplates(svg, L.defs);
  const painter = createPainter(svg, canvas);
  painter.resize();
  new ResizeObserver(() => { painter.resize(); painter.paint(); }).observe(canvas);
  document.fonts?.ready.then(painter.refresh); // signs drawn before the Hebrew font arrived are redrawn
  Promise.all(['400', '900'].map((w) => document.fonts?.load(`${w} 40px Rubik`, 'אבג123'))).then(painter.refresh).catch(() => {});
  // Every change of a text or a color makes the painter redraw that part, so only real changes are written.
  const write = (e, text) => { if (e.textContent !== String(text)) e.textContent = text; };
  const color = (e, value) => { if (e.getAttribute('fill') !== value) e.setAttribute('fill', value); };
  const show = (e, on) => e.setAttribute('visibility', on ? 'inherit' : 'hidden');

  let T = 0; // the stage's own clock: it stands still while the game is paused
  let look = null, pointer = null, slam = 0;
  const actors = new Map(), flights = [], pops = [];

  // ---------------------------------------------------------------- clicks
  canvas.addEventListener('pointerdown', (event) => {
    const target = painter.hit(painter.toScene(event.clientX, event.clientY));
    if (target) onAction(target.dataset.action, target.dataset.index === undefined ? null : Number.isNaN(+target.dataset.index) ? target.dataset.index : +target.dataset.index);
  });
  canvas.addEventListener('pointermove', (event) => { if (event.pointerType === 'mouse') look = pointer = painter.toScene(event.clientX, event.clientY); });
  canvas.addEventListener('pointerleave', () => { look = null; });

  // ---------------------------------------------------------------- the kitchen worker and the police
  const cook = createActor('cook', COOK.x);
  cook.out = 0; cook.targetAnger = 12;
  id('cook').append(cook.root); L.hands.append(cook.hands);
  for (const e of [cook.root, cook.hands]) e.dataset.action = 'worker';
  const cookBubble = svgGroup(`${ink('M14 44Q14 14 44 14H256Q286 14 286 44V60Q286 90 256 90H170L150 112L136 90H44Q14 90 14 60Z', '#fff')}<text x="150" y="62" ${TEXT} direction="rtl" font-size="27"></text>`);
  L.bubbles.append(cookBubble);
  const cookSay = cookBubble.querySelector('text'), kitchen = { open: false, tossAt: -9 };
  const police = POLICE.map((c) => { const s = createActor(c.id, c.x); s.goal = 1; L.police.append(s.root); L.hands.append(s.hands); s.root.style.display = s.hands.style.display = 'none'; return s; });

  function setSick(units) { // in some shifts the worker fills only a little per click
    const [first, second] = L.hintSign.querySelectorAll('text');
    write(first, units ? 'התורן חולה' : 'לחצו על התורן'); write(second, units ? `רק ${units * 10}% בלחיצה` : 'כדי למלא מגשים');
  }
  function setWorker(open) {
    if (kitchen.open === open) return;
    kitchen.open = open; show(L.dishes, open); show(L.hintSign, !open);
  }
  // The cook throws a portion; the tray looks fuller only once it lands.
  function animateWorker(i) {
    kitchen.tossAt = T; trays[i].holdUntil = T + .75;
    for (let k = 0; k < 6; k += 1) fly(PIECES[i](k), { x: 290, y: 440 }, { x: trayCenter(i) + (k - 2.5) * 28, y: 770 }, { delay: .12 + k * .05, time: .65, arc: 230, spin: 200 + k * 90 });
  }
  // A thankful NCO sends a full load from the storeroom, from his place at the counter to the tray.
  function supplyTray(i, slot) {
    const from = { x: SLOT_X[slot] ?? 900, y: 520 };
    trays[i].holdUntil = T + 1.3;
    for (let k = 0; k < 14; k += 1) fly(PIECES[i](k), from, { x: trayCenter(i) + ((k * 5) % 7 - 3) * 26, y: 765 }, { delay: .5 + k * .04, time: .6, arc: 260, spin: 180 + k * 60 });
    burst('על חשבון המחסן!', trayCenter(i) + 20, 610, 1.1);
  }
  function fly(markup, from, to, { delay = 0, time = .4, arc = 120, spin = 0, size = 1, sizeTo = size, done } = {}) {
    const g = svgGroup(markup); show(g, false); L.flights.append(g);
    flights.push({ g, from, to, at: T + delay, time, arc, spin, size, sizeTo, done });
  }

  // ---------------------------------------------------------------- customers
  function addCustomer(customer) {
    const kind = KIND[customer.type] || 'private', s = createActor(kind, SLOT_X[customer.slot ?? 0], { tint: kind === 'private' || kind === 'combat' ? Math.floor(Math.random() * 4) : 0 });
    s.id = customer.id; s.slot = customer.slot ?? 0; s.served = false; s.bubbleUntil = 0;
    for (const e of [s.root, s.hands]) { e.dataset.action = 'customer'; e.dataset.index = customer.id; e.dataset.slot = s.slot; e.style.cursor = 'pointer'; }
    const before = (layer) => list(':scope > [data-slot]', layer).find((e) => +e.dataset.slot > s.slot) || null; // keep the line ordered left to right
    L.people.insertBefore(s.root, before(L.people)); L.hands.insertBefore(s.hands, before(L.hands));
    s.meter = svgGroup(`<rect x="-5" y="-5" width="40" height="140" fill="#fffbd0" class="ink"/><rect width="30" height="130" fill="#fff"/><rect data-fill width="30"/>${thin('M0 26H30M0 52H30M0 78H30M0 104H30M0 0H30V130H0Z')}`);
    s.meterFill = s.meter.querySelector('[data-fill]'); L.meters.append(s.meter);
    s.meter.setAttribute('transform', `translate(${s.x + 142} ${METER_Y[kind]})`);
    s.bubble = svgGroup(`<g transform="translate(0 ${BUBBLE_Y[kind] || 16})">${ink('M-150 34Q-150 4 -118 4H118Q150 4 150 34V52Q150 82 118 82H20L2 112L-14 82H-118Q-150 82 -150 52Z', '#fff')}<text y="53" ${TEXT} direction="rtl" font-size="28"></text></g>`);
    if (customer.doubleOrder) {
      s.more = svgGroup(`${ink('M-34 -24H34V24H-34Z', '#ffd83a')}<text y="15" ${TEXT} direction="ltr" font-size="38"></text>`);
      s.more.setAttribute('transform', `translate(${s.x + 157} ${METER_Y[kind] + 170})`); s.moreText = s.more.querySelector('text'); L.meters.append(s.more);
    }
    s.drop = svgGroup(`<path d="M0 -24C18 2 20 12 14 20Q0 34 -14 20C-20 12 -18 2 0 -24Z" fill="#8fdcf5" class="ink"/><path d="M-7 8Q-8 16 -2 19" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`);
    show(s.drop, false); L.meters.append(s.drop);
    if (kind === 'officer') { // his clipboard: while you see it, mistakes cost double
      s.board = svgGroup(`<g data-live="1">${ink('M-30 -34H30V40H-30Z', '#b98b52')}${ink('M-23 -24H23V33H-23Z', '#fffef2', 'style="stroke-width:2.5"')}${ink('M-13 -42H13V-26H-13Z', '#b9c0c0', 'style="stroke-width:3"')}${thin('M-15 -12H15M-15 0H15M-15 12H4')}<path d="M8 24L24 2L31 7L15 29L6 32Z" fill="#2456b8" class="ink" style="stroke-width:2.5"/>${ink('M-36 48H36V62H-36Z', '#fffbd0', 'style="stroke-width:3"')}<rect data-time x="-33" y="51" width="66" height="8" fill="#2456b8"/></g>`);
      s.boardTime = s.board.querySelector('[data-time]');
      s.boardAt = -9; L.meters.append(s.board);
    }
    s.say = s.bubble.querySelector('text'); L.bubbles.append(s.bubble);
    actors.set(s.id, s);
    return s;
  }
  function removeActor(s) { [s.root, s.hands, s.meter, s.bubble, s.more, s.board, s.drop].forEach((e) => e?.remove()); actors.delete(s.id); }
  function leave(s, seconds) { s.goal = 1; s.walkSeconds = seconds; }

  function dismiss(id) { const s = actors.get(id); if (s) { s.dismissed = true; leave(s, .9); s.root.style.pointerEvents = s.hands.style.pointerEvents = 'none'; } }
  const officerAt = (slot) => [...actors.values()].find((s) => s.kind === 'officer' && s.slot === slot && !s.served);
  function officerReport(slot) {
    const s = officerAt(slot); if (!s) return;
    s.boardAt = T; speak(slot, 'נרשם בדוח!');
  }
  // Says something right now, whatever his mood.
  function speak(slot, text, seconds = 2.4) {
    const s = [...actors.values()].find((a) => a.slot === slot && !a.served && a.goal === 0); if (!s) return;
    write(s.say, text); s.bubbleAt = T; s.bubbleUntil = Math.max(s.bubbleUntil, T + seconds);
  }
  let attentionUntil = -9;
  function attention(slot, seconds) { attentionUntil = T + seconds; speak(slot, 'הקשב!', seconds); burst('הקשב!', SLOT_X[slot] ?? 900, 330, 1.25); }
  // What he says while eating, instead of his usual line.
  function verdict(slot, text) { const s = [...actors.values()].find((a) => a.slot === slot && !a.served && a.goal === 0); if (s) s.verdict = text; }
  let upsetIds = new Set();
  function setCrying(ids) { if (ids.length || upsetIds.size) upsetIds = new Set(ids); }
  function relief(slots) { slots.forEach((slot) => popup('♥', SLOT_X[slot] + 157, 250, { color: '#a6f26b', size: 80 })); }

  // One hit on the counter: everything jumps and a portion falls off a tray, toward the player.
  let poundAt = -9;
  function poundCounter(i) {
    poundAt = T;
    burst('בום!', 980, 620, .9);
    if (i !== null) for (let k = 0; k < 5; k += 1) fly(PIECES[i](k), { x: trayCenter(i), y: 750 }, { x: trayCenter(i) + (k - 2) * 75, y: 1250 }, { delay: .05, time: .75, arc: 170, spin: (k - 2) * 160 });
  }

  function setCustomers(queue) {
    const present = new Set();
    for (const customer of queue) {
      present.add(customer.id);
      let s = actors.get(customer.id);
      if (!s) s = addCustomer(customer);
      else if (s.goal === 1 && !s.served) { s.goal = 0; s.walkSeconds = 1.1; } // back from the formation
      s.targetAnger = customer.anger;
      if (s.more) write(s.moreText, `×${customer.pitasLeft}`);
      if (s.board) {
        s.inspecting = customer.inspectLeft > 0;
        const width = Math.round(66 * clamp((customer.inspectLeft || 0) / GAME_CONFIG.officerInspectSeconds)); if (+s.boardTime.getAttribute('width') !== width) s.boardTime.setAttribute('width', width);
      }
    }
    actors.forEach((s) => { if (!present.has(s.id) && !s.served && s.goal === 0) leave(s, 1); }); // called to the formation
  }

  function stepCustomer(s, dt, env) {
    let mood = moodForAnger(s.targetAnger);
    if (s.served) mood = T >= s.servedAt ? 'happy' : s.mood || 'calm';
    else if (gear.tapePlaying && s.out === 0) mood = 'dance';
    else if (T < attentionUntil && s.out === 0 && s.kind !== 'commander') mood = 'attention';
    else if (s.snackAt !== undefined && T >= s.snackAt && T < s.snackAt + 1.5) mood = 'happy'; // the first of two pitas
    if (s.served) { s.targetAnger = 0; if (T > s.servedAt + 1.15 && s.goal === 0) leave(s, 2); }
    const arrived = s.out === 0 && !s.greeted;
    if (setMood(s, mood, T) || arrived) { s.greeted ||= s.out === 0; write(s.say, mood === 'dance' ? DANCE[s.kind] : mood === 'attention' ? 'כן, המפקד!' : mood === 'happy' && !s.served ? 'עוד אחת, אחי!' : mood === 'happy' && s.verdict ? s.verdict : LINES[s.kind][mood]); s.bubbleAt = T; s.bubbleUntil = T + (mood === 'furious' ? 60 : 3.4); }
    animateActor(s, T, dt, env);
    if (s.out === 1 && s.goal === 1) { if (s.served || s.dismissed) removeActor(s); else { show(s.meter, false); show(s.bubble, false); if (s.more) show(s.more, false); if (s.board) show(s.board, false); show(s.drop, false); } return; }
    const still = s.out === 0, a = clamp(s.anger / 100), h = 130 * a;
    show(s.meter, still && !s.served);
    if (s.more) show(s.more, still && !s.served);
    const upset = still && !s.served && upsetIds.has(s.id); show(s.drop, upset); // someone else's crying speeds this meter up
    if (upset) s.drop.setAttribute('transform', `translate(${s.x + 157} ${METER_Y[s.kind] - 34 + Math.abs(Math.sin(T * 6)) * 7 * q}) scale(${.95 + Math.sin(T * 12) * .06 * q})`);
    if (s.board) {
      const jolt = Math.exp(-(T - s.boardAt) * 4) * q;
      show(s.board, still && !s.served && s.inspecting);
      s.board.setAttribute('transform', `translate(${s.x + 157} ${METER_Y.officer + 186}) rotate(${6 + Math.sin(T * 2) * 3 * q + Math.sin(T * 40) * 14 * jolt}) scale(${1 + jolt * .5})`);
    }
    s.meterFill.setAttribute('y', 130 - h); s.meterFill.setAttribute('height', h);
    color(s.meterFill, gear.tapePlaying || mood === 'attention' ? '#4aa3d9' : a < .5 ? mix([76, 160, 30], [222, 160, 30], a * 2) : mix([222, 160, 30], [200, 30, 20], a * 2 - 1));
    show(s.bubble, still && T < s.bubbleUntil && arrest < 0);
    const age = T - s.bubbleAt, oy = (BUBBLE_Y[s.kind] || 16) + 112, grow = clamp(1 - Math.exp(-age * 12) + Math.exp(-age * 5) * Math.cos(age * 18) * .15 * q, .01, 1.2);
    s.bubble.setAttribute('transform', `translate(${s.x} ${oy}) scale(${grow}) rotate(${clamp((a - .65) / .35) * Math.sin(T * 30) * 1.2 * q}) translate(0 ${-oy})`);
  }

  // ---------------------------------------------------------------- trays
  const trays = list('[data-action="tray"]').map((g, i) => ({ food: g.querySelector('[data-food]'), flag: g.querySelector('[data-flag]'), count: g.querySelector('[data-count]'), name: g.querySelector('[data-name]'), dish: L.dishes.children[i], level: 100, target: 100, holdUntil: 0, required: 0 }));
  let order = null;
  function setTrayData(data, remaining) {
    order = remaining;
    trays.forEach((tray, i) => {
      const pct = Math.max(0, Math.round(data[i].stockUnits * 10)), required = remaining?.[INGREDIENTS[i].id] ?? 0;
      tray.target = pct; tray.required = required;
      write(tray.count, required); write(tray.name, pct > 0 ? INGREDIENTS[i].short : 'ריק!'); color(tray.name, pct > 0 ? '#14140f' : '#b3170d');
      color(tray.flag, pct <= 0 ? '#ffb3a6' : required === 0 ? '#b9e695' : '#fff');
      tray.dish.querySelector('[data-pct]').textContent = `${pct}%`;
      const bar = tray.dish.querySelector('[data-level]'); bar.setAttribute('width', 120 * pct / 100); color(bar, pct <= 25 ? '#cf2a1e' : '#4c9f1e');
    });
  }
  function stepTrays(dt) {
    trays.forEach((tray) => {
      if (T >= tray.holdUntil) tray.level = lerp(tray.level, tray.target, 1 - Math.exp(-dt * 12));
      tray.food.setAttribute('transform', `translate(0 ${(1 - tray.level / 100) * 135})`); show(tray.food, tray.level >= 2);
    });
  }

  // ---------------------------------------------------------------- the pita in the player's hands
  const held = { on: false, shown: {}, items: 0, bounce: -9, ready: false }, pileTop = svg.querySelector('[data-pile="5"]');
  function addFilling(i) {
    const n = held.items, row = Math.floor(n / 5), g = svgGroup(PIECES[i](n));
    g.setAttribute('transform', `translate(${-52 + (n % 5) * 26 + (row % 2) * 12} ${-26 - row * 17}) rotate(${((n * 47) % 50) - 25}) scale(1.05)`);
    L.fill.prepend(g); held.items += 1; held.bounce = T;
  }
  function setPita(pita) {
    if (!pita) { if (held.on) dropPita(); return; }
    if (!held.on) {
      held.on = true; held.ready = false; held.items = 0; held.shown = {}; L.fill.innerHTML = ''; pileTop.style.display = 'none';
      held.liftAt = T; show(L.held, true); show(L.ready, false);
    }
    INGREDIENTS.forEach(({ id: key }, i) => {
      for (let n = held.shown[key] || 0; n < (pita[key] || 0); n += 1) fly(PIECES[i](n), { x: trayCenter(i), y: 748 }, { x: PLATE.x, y: PLATE.y - 40 }, { time: .34, arc: 130, spin: 260, done: () => { if (held.on) addFilling(i); } });
      held.shown[key] = pita[key] || 0;
    });
    const ready = Boolean(order) && Object.values(order).every((n) => n === 0);
    if (ready !== held.ready) { held.ready = ready; held.readyAt = T + .34; }
  }
  // The sign on the plate while the next serving is worth double.
  const doubleSign = svgGroup(`${ink('M-92 -21L92 -25V21L-92 25Z', '#ffd83a')}<text y="11" ${TEXT} direction="rtl" font-size="31" fill="#14140f">ניקוד \u2066×2\u2069</text>`), doubled = { on: false, at: -9 };
  show(doubleSign, false); L.held.after(doubleSign);
  function setDouble(on) { if (on && !doubled.on) doubled.at = T; doubled.on = on; show(doubleSign, on); }
  function stepDouble() { if (doubled.on) doubleSign.setAttribute('transform', `translate(${PLATE.x} 889) scale(${1 + Math.exp(-(T - doubled.at) * 4) * .6 * q + Math.sin(T * 5) * .03 * q})`); }
  function dropPita() { held.on = false; show(L.held, false); pileTop.style.display = ''; }
  function stepPita() {
    if (!held.on) return;
    const k = out(clamp((T - held.liftAt) / .4)), b = Math.exp(-(T - held.bounce) * 9) * Math.sin((T - held.bounce) * 26) * q;
    L.held.setAttribute('transform', `translate(${lerp(PILE.x, PLATE.x, k)} ${lerp(PILE.y, PLATE.y, k) - Math.sin(k * Math.PI) * 150 + Math.sin(T * 3) * 2 * q}) rotate(${(1 - k) * 40}) scale(${(1 + b * .1) * 1.05} ${(1 - b * .12) * 1.05})`);
    show(L.ready, held.ready && T > held.readyAt);
  }
  function servePita(slot, wantsMore = false) {
    const s = [...actors.values()].find((a) => a.slot === slot && !a.served && a.goal === 0);
    const copy = L.held.cloneNode(true); copy.querySelectorAll('[data-l]').forEach((e) => { if (e.dataset.l === 'ready') e.remove(); });
    const x = s ? s.x : SLOT_X[slot] ?? 900, y = s ? 690 + s.c.head.y + s.c.mouth.y : 400;
    copy.removeAttribute('transform'); copy.removeAttribute('visibility');
    if (held.on) { fly(copy.outerHTML, PLATE, { x: x + 30, y }, { time: .36, arc: 90, spin: -20, size: 1.05, sizeTo: .7 }); dropPita(); }
    if (s && wantsMore) s.snackAt = T + .34;
    else if (s) { s.served = true; s.servedAt = T + .34; s.root.style.pointerEvents = s.hands.style.pointerEvents = 'none'; }
  }

  // ---------------------------------------------------------------- floating texts
  function popup(text, x, y, { color = '#ffd83a', size = 74 } = {}) {
    const g = svgGroup(`<text ${TEXT} direction="ltr" font-size="${size}" fill="${color}" stroke="#14140f" stroke-width="13" stroke-linejoin="round" paint-order="stroke">${text}</text>`);
    L.pops.append(g); pops.push({ g, x, y, at: T, time: 1.1, rise: 90 });
  }
  function burst(text, x, y, size = 1) {
    const g = svgGroup(`${ink('M-150 -6L-120 -30L-128 -58L-84 -50L-66 -78L-34 -56L0 -84L34 -56L66 -78L84 -50L128 -58L120 -30L150 -6L122 18L128 50L84 44L62 72L32 50L0 78L-32 50L-62 72L-84 44L-128 50L-122 18Z', '#ffd83a')}<text y="14" ${TEXT} direction="rtl" font-size="${Math.min(44, Math.round(420 / text.length))}" fill="#cf2a1e">${text}</text>`);
    L.pops.append(g); pops.push({ g, x, y, at: T, time: 1.5, rise: 40, size, wobble: true });
  }
  const COLORS = { plus: '#a6f26b', bad: '#ff6a55', gold: '#ffd83a' };
  function stepFlying() {
    for (let i = flights.length - 1; i >= 0; i -= 1) {
      const f = flights[i], k = (T - f.at) / f.time; if (k < 0) continue;
      if (k >= 1) { f.g.remove(); flights.splice(i, 1); f.done?.(); continue; }
      show(f.g, true); f.g.setAttribute('transform', `translate(${lerp(f.from.x, f.to.x, k)} ${lerp(f.from.y, f.to.y, k) - Math.sin(k * Math.PI) * f.arc}) rotate(${k * f.spin}) scale(${lerp(f.size, f.sizeTo, k)})`);
    }
    for (let i = pops.length - 1; i >= 0; i -= 1) {
      const p = pops[i], age = T - p.at, k = age / p.time; if (k >= 1) { p.g.remove(); pops.splice(i, 1); continue; }
      const grow = age < .16 ? age / .16 * 1.2 : 1 + Math.max(0, .2 - (age - .16));
      p.g.setAttribute('transform', `translate(${p.x} ${p.y - out(k) * p.rise}) scale(${Math.max(.01, grow) * (p.size || 1)}) rotate(${p.wobble ? -5 + Math.sin(age * 30) * 3 * q * (1 - k) : 0})`); p.g.setAttribute('opacity', clamp((1 - k) * 4));
    }
  }

  // ---------------------------------------------------------------- cats
  const catRig = Object.fromEntries(['regular', 'big'].map((kind) => { const g = svg.querySelector(`[data-cat="${kind}"]`), m = {}; list('[data-c]', g).forEach((e) => (m[e.dataset.c] ||= []).push(e)); return [kind, { g, m }]; }));
  const cat = { mode: 'none', kind: 'regular', tray: 0, t: 0, x: 0, y: 0, from: null, biteAt: -9 };
  const catSpot = (i) => ({ x: TRAY_X[i] + 156, y: 748 });
  function catHop(i, from) { cat.tray = i; cat.from = from; cat.mode = 'jump'; cat.t = 0; }
  function catArrive(i, kind = 'regular') { cat.kind = kind; const to = catSpot(i); catHop(i, { x: to.x - 260, y: 1150 }); cat.biteAt = -9; if (kind === 'big') burst('זהירות!', to.x, 330); }
  function catMove(i) { catHop(i, { x: cat.x, y: cat.y }); }
  function catBite() { cat.biteAt = T; }
  function catEmptied(i) { burst('הכול נגמר!', catSpot(i).x, 400); }
  // Countdown over the stalking black cat, and an arrow on the spatula until the player has used it once.
  const threat = { left: 0, teach: false }, threatBar = svgGroup(`${ink('M-80 -16H80V16H-80Z', '#fffbd0')}<rect data-left x="-74" y="-10" width="148" height="20" fill="#cf2a1e"/>`), threatLeft = threatBar.querySelector('[data-left]');
  show(threatBar, false); L.cats.append(threatBar);
  function setCatThreat(left, teach) { threat.left = left; threat.teach = teach; }
  const spat = { at: -9, to: null };
  let fleeAt = null;
  function catFlee(shout = false) {
    if (cat.mode === 'none' || cat.mode === 'flee') return;
    if (shout && spat.to) { fleeAt = spat.at + .3; return; } // wait until the spatula reaches the cat
    cat.mode = 'flee'; cat.t = 0; cat.from = { x: cat.x, y: cat.y };
  }
  function hideCat() { cat.mode = 'none'; fleeAt = null; }
  function spatulaSwing() { spat.at = T; spat.to = cat.mode === 'none' || cat.mode === 'flee' ? null : { x: catSpot(cat.tray).x + 70, y: 430 }; }
  function stepCat(dt) {
    if (fleeAt !== null && T >= fleeAt) { fleeAt = null; spat.to = { ...spat.to }; cat.mode = 'flee'; cat.t = 0; cat.from = { x: cat.x, y: cat.y }; burst('קישטה!', cat.x, 470); }
    Object.entries(catRig).forEach(([kind, r]) => show(r.g, cat.mode !== 'none' && kind === cat.kind));
    const stalking = cat.kind === 'big' && cat.mode === 'sit' && threat.left > 0; show(threatBar, stalking);
    if (stalking) {
      threatBar.setAttribute('transform', `translate(${cat.x} ${430 + Math.sin(T * 9) * 3 * q})`);
      const width = Math.round(148 * threat.left); if (+threatLeft.getAttribute('width') !== width) threatLeft.setAttribute('width', width);
    }
    if (cat.mode === 'none') { Object.values(catRig).forEach((r) => { show(r.m.spikes[0], false); r.m.spikes[0].setAttribute('visibility', 'hidden'); r.m.bite[0].setAttribute('visibility', 'hidden'); }); return; }
    const { g, m } = catRig[cat.kind], big = cat.kind === 'big', size = big ? 1.22 : .95, at = catSpot(cat.tray); cat.t += dt;
    let rot = 0, sx = 1, sy = 1; const chew = cat.mode === 'sit' && T >= cat.biteAt - .1 && T < cat.biteAt + .5;
    if (cat.mode === 'jump') {
      const k = clamp(cat.t / .6); cat.x = lerp(cat.from.x, at.x, k); cat.y = lerp(cat.from.y, at.y, k) - Math.sin(k * Math.PI) * 190; rot = (1 - k) * 24; sy = 1 + Math.sin(k * Math.PI) * .18; sx = 2 - sy;
      if (k === 1) { cat.mode = 'sit'; cat.t = 0; }
    } else if (cat.mode === 'sit') {
      cat.x = at.x; cat.y = at.y; const land = Math.exp(-cat.t * 7) * Math.cos(cat.t * 22) * q; sy = 1 - land * .2; sx = 1 + land * .18;
    } else {
      const k = clamp(cat.t / .95), d = cat.from.x < 1000 ? -1 : 1; cat.x = cat.from.x + d * k * k * 1100; cat.y = cat.from.y - Math.sin(clamp(k * 1.15) * Math.PI) * 260 + k * k * 620; rot = d * k * 300 * q; sy = k < .25 ? 1.25 : 1;
      if (k === 1) { cat.mode = 'none'; return; }
    }
    g.setAttribute('transform', `translate(${cat.x} ${cat.y}) rotate(${rot} 0 -90) scale(${size * sx} ${size * sy})`);
    const flee = cat.mode === 'flee', sit = cat.mode === 'sit'; show(m.spikes[0], flee); show(m.bite[0], chew);
    m.tail[0].setAttribute('transform', `rotate(${Math.sin(T * (big ? 2.2 : 3.5)) * 16 * q} 46 -20)`);
    m.jaw[0].setAttribute('transform', `translate(0 ${flee ? 12 : chew ? Math.abs(Math.sin(T * 16)) * 12 : -14})`);
    m.head[0].setAttribute('transform', sit ? `translate(${stalking ? Math.sin(T * 34) * 2 * q : 0} ${stalking ? 10 : chew ? 16 + Math.sin(T * 16) * 4 * q : Math.sin(T * 2.4) * 2 * q}) rotate(${Math.sin(T * 1.7) * 5 * q} 0 -110)` : '');
    m.paw[1].setAttribute('transform', sit && !chew && Math.sin(T * 1.3) > .3 ? `translate(0 ${-18 - Math.sin(T * 9) * 8 * q})` : '');
    m.pupil.forEach((p) => p.setAttribute('transform', sit && !chew ? `translate(${Math.sin(T * 1.2) * 4 * q} 2)` : ''));
  }

  // ---------------------------------------------------------------- tape player, radio, spatula
  const gear = { broken: false, tapeReady: false, tapePlaying: false, tapeProgress: 0, tapeLeft: 0, radioReady: false, radioAway: false }, radioBuzz = { at: -9 };
  const speakers = list('[data-speaker]'), reels = list('[data-reel]'), leds = list('[data-led]'), notes = list('[data-note]'), waves = list('[data-wave]');
  const tapeBox = id('tapeBox'), radioBox = id('radioBox'), handset = id('handset'), lamp = id('radioLamp'), freq = id('freq'), radioSign = id('radioSign');
  const tapeSign = svgGroup(`${ink('M1690 340H1872V376H1690Z', '#fffbd0')}<text x="1781" y="366" ${TEXT} direction="rtl" font-size="24"></text>`); tapeSign.dataset.action = 'tape'; tapeBox.parentNode.append(tapeSign);
  const tapeText = tapeSign.querySelector('text'), tapePlate = tapeSign.querySelector('path'); drawnVersions(tapePlate, 1);
  const brokenTape = svgGroup(BROKEN_TAPE), brokenRadio = svgGroup(BROKEN_RADIO);
  for (const e of [brokenTape, brokenRadio]) { list('path', e).forEach((p) => drawnVersions(p, 1)); show(e, false); }
  tapeBox.append(brokenTape); radioBox.append(brokenRadio);
  const smoke = [...list('[data-smoke]', brokenTape), ...list('[data-smoke]', brokenRadio)];
  radioSign.setAttribute('font-size', 13.5);
  function setGearState(next) {
    if (next.radioAway && !gear.radioAway) radioBuzz.at = T;
    Object.assign(gear, next);
    show(brokenTape, gear.broken); show(brokenRadio, gear.broken);
    write(tapeText, next.tapeLabel); color(tapePlate, next.broken ? '#ffb3a6' : next.tapeReady ? '#ffd83a' : '#fffbd0'); write(radioSign, next.radioLabel);
  }
  function stepGear() {
    const on = gear.tapePlaying, beat = on ? Math.abs(Math.sin(T * 7.6)) * q : 0, call = gear.tapeReady && !on ? Math.sin(T * 7) * .025 * q : 0;
    speakers.forEach((e) => { const x = e.dataset.speaker; e.setAttribute('transform', `translate(${x} 262) scale(${1 + beat * .12}) translate(${-x} -262)`); });
    reels.forEach((e) => e.setAttribute('transform', `rotate(${on ? T * 260 * q : 0} ${e.dataset.reel} 242)`));
    const lit = on ? gear.tapeLeft / GAME_CONFIG.tapeSeconds * 5 : gear.tapeProgress * 5;
    leds.forEach((e) => color(e, lit > +e.dataset.led + (on ? 0 : .999) - .001 ? '#7fe03a' : '#3a3a38'));
    tapeBox.setAttribute('transform', `translate(1781 336) scale(${1 + beat * .02 + call} ${1 - beat * .035 + call}) rotate(${on ? Math.sin(T * 7.6) * 1.5 * q : gear.broken ? -4 : 0}) translate(-1781 -336)`);
    notes.forEach((n, k) => { const p = reduced ? .4 : (T * .32 + k / notes.length) % 1; n.setAttribute('opacity', on ? Math.sin(p * Math.PI) : 0); n.setAttribute('transform', `translate(${1700 - p * 1250 + k * 12} ${250 - Math.sin(p * Math.PI) * 60 + Math.sin(p * 18 + k) * 30}) rotate(${Math.sin(T * 4 + k) * 18 * q}) scale(1.3)`); });
    const buzz = T - radioBuzz.at < 2 ? q : 0;
    handset.setAttribute('transform', gear.broken ? `translate(0 34) rotate(${24 + Math.sin(T * 1.8) * 6 * q} 1760 600)` : `rotate(${Math.sin(T * 50) * 7 * buzz} 1760 540)`); radioBox.setAttribute('transform', `translate(${Math.sin(T * 60) * 2.5 * buzz} 0)`);
    color(lamp, gear.radioAway ? (Math.sin(T * 9) > 0 ? '#ff4a3a' : '#5a1a14') : gear.radioReady ? '#7fe03a' : '#3a3a38'); write(freq, gear.broken ? '' : gear.radioAway ? 'ALERT' : '46.75');
    if (gear.broken) smoke.forEach((e) => { const k = reduced ? .4 : (T * .35 + e.dataset.smoke / 3) % 1; e.setAttribute('opacity', (1 - k) * .8); e.setAttribute('transform', `translate(${+e.dataset.x + Math.sin(T * 1.5 + e.dataset.smoke * 2) * 12} ${e.dataset.y - k * 90}) scale(${.5 + k * .8})`); });
    waves.forEach((w, k) => { const p = (T * 1.1 + k / 3) % 1; w.setAttribute('opacity', buzz ? 1 - p : 0); w.setAttribute('r', 20 + p * 120); });
    const k = clamp((T - spat.at) / .85), go = spat.to && k < 1 ? Math.max(0, Math.sin(k * Math.PI)) ** .6 : 0, to = spat.to || HOOK;
    const turn = k < 1 ? (spat.to ? 58 * go + Math.sin(k * Math.PI * 3) * 34 * go : Math.sin(k * Math.PI * 5) * 24 * (1 - k)) : Math.sin(T * 1.6) * 2 * q;
    L.spatula.setAttribute('transform', `translate(${lerp(HOOK.x, to.x, go)} ${lerp(HOOK.y, to.y, go)}) rotate(${turn}) scale(${1 + go * .25})`);
    if (k >= 1) spat.to = null;
  }

  // ---------------------------------------------------------------- first-serving guide: an arrow on the next thing to click
  let guide = false;
  function stepGuide() {
    let at = threat.teach && arrest < 0 && cat.mode === 'sit' ? [HOOK.x, HOOK.y - 6] : null; // a cat is more urgent than the recipe
    if (!at && guide && arrest < 0) {
      const next = trays.findIndex((t) => t.required > 0), waiting = [...actors.values()].find((s) => !s.served && s.out === 0);
      if (!held.on) at = [PILE.x, 715];
      else if (next >= 0) at = trays[next].target > 0 ? [TRAY_X[next] + 168, 722] : kitchen.open ? [85 + (next % 2) * 146, 735 + Math.floor(next / 2) * 84] : [150, 400];
      else if (waiting) at = [waiting.x, 690 + waiting.c.head.y - 60];
    }
    show(L.arrow, Boolean(at)); if (at) L.arrow.setAttribute('transform', `translate(${at[0]} ${at[1] - Math.abs(Math.sin(T * 4)) * 22 * q})`);
  }

  // ---------------------------------------------------------------- arrest
  let arrest = -1;
  function startJailSequence() { arrest = 0; police.forEach((s) => { s.out = 1; s.goal = 1; }); show(L.held, false); }
  function updateJail(progress) { arrest = Math.max(0, progress) * GAME_CONFIG.jailSequenceSeconds; }
  function stepArrest(dt, env) {
    const on = arrest >= 0; ['siren', 'cuffed', 'shout', 'bars'].forEach((n) => show(L[n], on && (n !== 'bars' || arrest > 4.6)));
    if (on && arrest > .5) actors.forEach((s) => { if (s.goal === 0) leave(s, 1); });
    police.forEach((s, n) => {
      if (on && arrest > .6 + n * .25) { s.goal = 0; s.walkSeconds = 1.1; }
      s.targetAnger = arrest > 1.6 ? 92 : 50; s.root.style.display = s.hands.style.display = on && !(s.out === 1 && s.goal === 1) ? '' : 'none';
      if (on) { setMood(s, arrest > 1.6 ? 'furious' : 'annoyed', T); animateActor(s, T, dt, env); }
    });
    if (!on) return;
    const a = arrest, flash = Math.sin(a * 7) * q; // about one slow flash a second, never a strobe
    L.red.setAttribute('opacity', .04 + Math.max(0, flash) * .2); L.blue.setAttribute('opacity', .04 + Math.max(0, -flash) * .2);
    L.shout.setAttribute('transform', `translate(940 168) scale(${a > 1.8 ? clamp((a - 1.8) / .2) + Math.max(0, .12 - Math.abs(a - 2.05)) : .001}) translate(-940 -168)`);
    L.cuffed.setAttribute('transform', `translate(${a > 3.4 && a < 5 ? Math.sin(a * 24) * 4 * q : 0} ${(1 - out(clamp((a - 2.8) / .5))) * 520})`);
    const fall = clamp((a - 4.6) / .4), bounce = a > 5 ? -Math.abs(Math.sin((a - 5) * 9)) * 34 * Math.exp(-(a - 5) * 4) * q : 0;
    L.bars.setAttribute('transform', `translate(0 ${(fall * fall - 1) * (painter.view.h + 60) + bounce})`);
  }

  // ---------------------------------------------------------------- frame and reset
  function render(dt) {
    T += dt;
    slam = q && T >= poundAt ? Math.exp(-(T - poundAt) * 6) : 0; // a furious fighter pounds the counter
    const env = { slam: slam * .35, look, tossAt: kitchen.tossAt };
    actors.forEach((s) => stepCustomer(s, dt, s.kind === 'combat' && s.mood === 'furious' ? { ...env, slam } : env));
    setMood(cook, kitchen.open || T - kitchen.tossAt < 1.5 ? 'annoyed' : 'calm', T);
    cook.targetAnger = cook.mood === 'calm' ? 12 : 58; animateActor(cook, T, dt, env);
    write(cookSay, cook.mood === 'calm' ? 'חררר... פששש...' : T - kitchen.tossAt < 1.5 ? 'קח, קח, יש עוד' : 'מה? מי? לא ישנתי!');
    L.counter.setAttribute('transform', `translate(0 ${slam * 4})`);
    id('jeep').setAttribute('transform', `translate(${-300 + ((T * 95) % 2100) * q} ${Math.sin(T * 16) * 2 * q})`);
    stepTrays(dt); stepPita(); stepDouble(); stepCat(dt); stepGear(); stepGuide(); stepArrest(dt, env); stepFlying(); // last, so new pieces and texts are in place before painting
    if (pointer) { canvas.style.cursor = painter.hit(pointer) ? 'pointer' : 'default'; pointer = null; }
    painter.paint();
  }
  function resetForNewGame() {
    [...actors.values()].forEach(removeActor);
    flights.splice(0).forEach((f) => f.g.remove()); pops.splice(0).forEach((p) => p.g.remove());
    dropPita(); hideCat(); setCatThreat(0, false); setDouble(false); setWorker(false); arrest = -1; guide = false; spat.at = -9; spat.to = null; poundAt = -9; attentionUntil = -9; upsetIds = new Set(); radioBuzz.at = -9; kitchen.tossAt = -9;
    Object.assign(gear, { tapePlaying: false, radioAway: false, broken: false }); show(brokenTape, false); show(brokenRadio, false); write(radioSign, 'מכשיר קשר'); trays.forEach((t) => { t.holdUntil = 0; t.level = t.target = 100; });
  }
  // A quiet line-up behind the start menu.
  function showcase() { resetForNewGame(); setCustomers([['staff', 0, 20], ['combat', 1, 60], ['officer', 2, 30], ['commander', 3, 55]].map(([type, slot, anger]) => ({ id: `menu-${type}`, type, slot, anger }))); }

  return {
    stage: svg, painter, render, setCustomers, setTrayData, setGearState, setPita, setWorker, setSick, setGuide: (on) => { guide = on; }, servePita, animateWorker, supplyTray, resetForNewGame, showcase,
    catArrive, catMove, catFlee, catBite, catEmptied, setCatThreat, poundCounter, officerReport, verdict, speak, attention, setCrying, relief, dismiss, setDouble, hideCat, spatulaSwing, startJailSequence, updateJail,
    popupAtTray: (i, text, kind) => popup(text, trayCenter(i) + 20, 700, { color: COLORS[kind] }),
    popupAtSlot: (slot, text, kind) => popup(text, SLOT_X[slot] ?? 900, 330, { color: COLORS[kind], size: 96 }),
    popupAtRadio: (text, kind) => { popup(text, 1860, 470, { color: COLORS[kind], size: 84 }); },
    burst,
  };
}
