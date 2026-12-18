import * as THREE from 'three';
import { INGREDIENTS, GAME_CONFIG } from '../config.js';
import { addOutlined, makeTextSprite, toonMaterial } from './toon.js';
import { createCustomerCharacter, createKitchenWorker, createMilitaryPolice, createPlayerBody } from './characters.js';

const makeBox = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const makeSphere = (w, h, d) => new THREE.SphereGeometry(1, 14, 12).scale(w, h, d);

function addPart(parent, geometry, color, position, scale = [1, 1, 1], options = {}) {
  return addOutlined(parent, geometry, color, position, scale, options);
}

function addActionZone(parent, x, y, width, height, action, index = null) {
  const zone = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
  );
  zone.position.set(x, y, 1.6);
  zone.userData.action = action;
  zone.userData.index = index;
  parent.add(zone);
  return zone;
}

function makeWall(scene) {
  addPart(scene, makeBox(19, 11, .45), '#9fa29a', [0, .3, -3.8], [1, 1, 1], { outlineScale: 1.005 });
  const wallColors = ['#bcbdb5', '#aeb0aa', '#c9c8bd', '#999d96'];
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const x = -7.8 + col * 2.18 + (row % 2 ? 1.05 : 0);
      const y = 3.4 - row * 1.7;
      addPart(scene, makeBox(2.08, 1.55, .035), wallColors[(row + col) % wallColors.length], [x, y, -3.47], [1, 1, 1], { outlineScale: 1.01 });
    }
  }
  addPart(scene, makeBox(19, .32, .5), '#d4d1c2', [0, -4.23, -.8]);
  addPart(scene, makeBox(19, .1, .53), '#4b5149', [0, -4.42, -.75]);
  addPart(scene, makeBox(16.8, .19, .22), '#efeee2', [0, 1.78, -1.7]);
  for (let i = 0; i < 13; i += 1) {
    const stripe = addPart(scene, makeBox(.72, .2, .24), '#b5312d', [-7.7 + i * 1.33, 1.78, -1.54], [1, 1, 1], { outlineScale: 1.01 });
    stripe.rotation.z = i % 2 ? -.05 : .05;
  }
  addPart(scene, makeBox(18, .12, .12), '#6e716b', [0, -4.55, -.3]);
}

function makeTapePlayer(scene, actions) {
  const group = new THREE.Group();
  group.position.set(-6.2, 3.02, -.2);
  addPart(group, makeBox(1.65, .8, .48), '#28739d', [0, 0, 0]);
  addPart(group, makeBox(1.45, .15, .5), '#174d70', [0, -.47, 0]);
  for (const x of [-.49, .49]) {
    addPart(group, makeSphere(.28, .28, .12), '#4b5458', [x, .02, .28]);
    addPart(group, makeSphere(.15, .15, .05), '#252b2d', [x, .02, .39]);
  }
  addPart(group, makeBox(.38, .22, .08), '#d0c79f', [0, .05, .31]);
  addPart(group, makeBox(.25, .05, .05), '#8d342d', [0, .09, .37]);
  addPart(group, makeBox(.14, .09, .1), '#d2c9a6', [-.22, -.29, .3]);
  addPart(group, makeBox(.14, .09, .1), '#d2c9a6', [.22, -.29, .3]);
  const glow = new THREE.PointLight('#ffdb4c', 0, 2.4);
  glow.position.set(0, .6, .3);
  group.add(glow);
  scene.add(group);
  actions.push(addActionZone(scene, -6.2, 3.02, 2.0, 1.25, 'tape'));
  const label = makeTextSprite('נגן מוזיקה', { background: '#f4dfa0', color: '#172019', border: '#172019', worldWidth: 1.9, worldHeight: .5, fontSize: 60 });
  label.position.set(-6.2, 2.35, .4);
  scene.add(label);
  return { group, glow, label, playing: false, ready: false };
}

function makeOrderSign(scene) {
  addPart(scene, makeBox(3.9, 1.1, .16), '#2c372b', [0, 3.86, -.8]);
  const sprite = makeTextSprite('דוכן הפלאפל\nפיתה לכל חייל', {
    background: '#fff1bf', border: '#181d16', color: '#1b2118', worldWidth: 3.7, worldHeight: .94, fontSize: 52,
  });
  sprite.position.set(0, 3.86, -.68);
  scene.add(sprite);
}

function makeFlag(scene) {
  addPart(scene, new THREE.CylinderGeometry(.035, .035, 3.3, 8), '#454c42', [7.25, 2.65, -1.7]);
  const flag = new THREE.Group();
  flag.position.set(7.25, 3.85, -1.55);
  addPart(flag, makeBox(1.25, .75, .04), '#fffdf1', [.65, 0, 0], [1, 1, 1], { outlineScale: 1.02 });
  addPart(flag, makeBox(1.27, .095, .045), '#3c78a6', [.65, .22, .035], [1, 1, 1], { outlineScale: 1.02 });
  addPart(flag, makeBox(1.27, .095, .045), '#3c78a6', [.65, -.22, .035], [1, 1, 1], { outlineScale: 1.02 });
  const star1 = addPart(flag, makeBox(.46, .045, .05), '#3c78a6', [.65, 0, .07]);
  const star2 = addPart(flag, makeBox(.46, .045, .05), '#3c78a6', [.65, 0, .08]);
  star1.rotation.z = Math.PI / 3;
  star2.rotation.z = -Math.PI / 3;
  scene.add(flag);
}

function makeWorker(scene, actions) {
  const worker = createKitchenWorker();
  worker.position.set(-6.2, -.23, .1);
  worker.scale.setScalar(.92);
  scene.add(worker);
  addActionZone(scene, -6.2, -.05, 1.85, 2.8, 'worker');
  const label = makeTextSprite('תורן מטבח', { background: '#e9deb9', border: '#151913', color: '#20251c', worldWidth: 1.9, worldHeight: .5, fontSize: 60 });
  label.position.set(-6.2, -1.75, .4);
  scene.add(label);
  return worker;
}

function makeRadio(scene) {
  const group = new THREE.Group();
  group.position.set(7.15, -.1, .1);
  addPart(group, makeBox(.7, 1.15, .3), '#3d4b36', [0, 0, 0]);
  addPart(group, makeBox(.58, .36, .06), '#1f2a22', [0, .12, .17]);
  addPart(group, makeBox(.46, .2, .05), '#8fb27a', [0, .12, .21]);
  for (let i = 0; i < 4; i += 1) addPart(group, makeBox(.46, .04, .05), '#242b24', [0, -.14 - i * .08, .18]);
  addPart(group, new THREE.CylinderGeometry(.04, .04, .85, 8), '#222822', [.24, .95, 0]);
  addPart(group, new THREE.CylinderGeometry(.09, .09, .16, 10), '#b4312a', [-.2, .66, 0]);
  scene.add(group);
  const label = makeTextSprite('מכשיר קשר', { background: '#f2e8c6', border: '#172019', color: '#1a2119', worldWidth: 1.8, worldHeight: .5, fontSize: 60 });
  label.position.set(7.15, -.98, .5);
  scene.add(label);
  addActionZone(scene, 7.15, -.1, 1.15, 1.8, 'radio');
  return { group, label, ready: false };
}

function makePitaPile(scene) {
  const group = new THREE.Group();
  group.position.set(6.25, -2.42, .15);
  const pitas = [];
  for (let i = 0; i < 4; i += 1) {
    const pita = addPart(group, makeSphere(.77, .24, .4), i % 2 ? '#d3a85e' : '#e3bd76', [0, i * .18, i * .035], [1, 1, 1], { outlineScale: 1.04 });
    pita.rotation.z = (i % 2 ? -.08 : .08);
    pitas.push(pita);
  }
  group.userData.pitas = pitas;
  addPart(group, makeBox(1.82, .1, .68), '#786a49', [0, -.23, 0]);
  scene.add(group);
  const label = makeTextSprite('ערימת פיתות', { background: '#ffe39a', border: '#171b14', color: '#20251d', worldWidth: 1.8, worldHeight: .5, fontSize: 60 });
  label.position.set(6.25, -3.27, .55);
  scene.add(label);
  addActionZone(scene, 6.25, -2.38, 2.0, 1.65, 'pita');
  return group;
}

function makeCounter(scene) {
  addPart(scene, makeBox(9.3, .48, 1.4), '#555a54', [-.15, -3.75, -.12]);
  addPart(scene, makeBox(9.45, .15, 1.46), '#73766d', [-.15, -3.44, -.1]);
  addPart(scene, makeBox(9.2, .26, .18), '#353a35', [-.15, -3.97, .56]);
  const player = createPlayerBody();
  player.position.set(.2, -4.5, 1.2);
  player.scale.set(1.05, .9, .8);
  scene.add(player);
  return player;
}

function foodOnTray(group, ingredient, index) {
  const id = ingredient.id;
  if (id === 'falafel') {
    for (let i = 0; i < 9; i += 1) {
      const a = i * 2.399;
      addPart(group, makeSphere(.17, .15, .16), i % 2 ? '#a9682f' : '#c58a42', [Math.cos(a) * .36, .2 + (i % 3) * .045, Math.sin(a) * .23]);
    }
  } else if (id === 'hummus') {
    addPart(group, new THREE.CylinderGeometry(.56, .62, .16, 16), '#9e916f', [0, .16, 0]);
    addPart(group, makeSphere(.54, .18, .35), '#dfc990', [0, .28, .03]);
    addPart(group, makeSphere(.1, .035, .07), '#ad7841', [-.2, .42, .06]);
  } else if (id === 'schnitzel') {
    for (let i = 0; i < 4; i += 1) {
      const item = addPart(group, makeSphere(.38, .1, .24), i % 2 ? '#b7793b' : '#d19a51', [Math.cos(i * 1.6) * .26, .2 + (i % 2) * .02, Math.sin(i * 1.6) * .18]);
      item.rotation.z = i * .5;
    }
  } else if (id === 'burger') {
    for (let i = 0; i < 3; i += 1) {
      addPart(group, makeSphere(.43, .13, .29), i === 1 ? '#683d28' : '#b4773c', [0, .15 + i * .12, (i - 1) * .04]);
    }
  } else if (id === 'fries') {
    for (let i = 0; i < 17; i += 1) {
      const x = (Math.random() - .5) * .94;
      const z = (Math.random() - .5) * .56;
      const stick = addPart(group, makeBox(.11, .54 + Math.random() * .2, .11), '#f4d23e', [x, .35, z], [1, 1, 1], { outlineScale: 1.035 });
      stick.rotation.z = (Math.random() - .5) * .38;
    }
  } else if (id === 'salad') {
    for (let i = 0; i < 20; i += 1) {
      const x = (Math.random() - .5) * .9;
      const z = (Math.random() - .5) * .55;
      addPart(group, makeSphere(.12, .1, .1), ['#477842', '#6d913d', '#b13d2e'][i % 3], [x, .26 + Math.random() * .15, z]);
    }
  } else {
    addPart(group, new THREE.CylinderGeometry(.49, .5, .2, 14), '#983229', [0, .19, 0]);
    for (let i = 0; i < 8; i += 1) addPart(group, makeSphere(.07, .045, .07), '#e0a33b', [(Math.random() - .5) * .65, .31, (Math.random() - .5) * .4]);
  }
}

const TRAY_BODY_H = .7;
const TRAY_RIM_Y = TRAY_BODY_H / 2;
function makeTray(scene, ingredient, index, position) {
  const group = new THREE.Group();
  group.position.set(position[0], position[1], .05);
  addPart(group, makeBox(2.2, TRAY_BODY_H, .9), '#4f564f', [0, 0, 0]);
  addPart(group, makeBox(2.32, .1, 1.0), '#9a9e92', [0, TRAY_RIM_Y + .02, 0]);
  addPart(group, makeBox(2.0, .07, .05), ingredient.color, [0, TRAY_RIM_Y - .1, .47]);
  for (const x of [-1.2, 1.2]) addPart(group, makeBox(.16, .1, .3), '#7a7f74', [x, .1, 0]);
  const foodGroup = new THREE.Group();
  foodGroup.position.y = TRAY_RIM_Y - .05;
  group.add(foodGroup);
  foodOnTray(foodGroup, ingredient, index);
  scene.add(group);
  const sign = makeTextSprite(`0\n${ingredient.short}`, {
    background: '#fff0bc', border: '#181c16', color: '#20261d', worldWidth: 1.55, worldHeight: .62, fontSize: 40, firstLineScale: 1.9,
  });
  sign.position.set(position[0], position[1] - .06, .62);
  scene.add(sign);
  const flyGroup = new THREE.Group();
  flyGroup.position.set(position[0] + .72, position[1] + .53, .65);
  flyGroup.visible = false;
  scene.add(flyGroup);
  addActionZone(scene, position[0], position[1] + .28, 2.3, 1.1, 'tray', index);
  return { group, sign, flyGroup, foodGroup };
}

function makeSpatula(scene) {
  const X = -4.35, Y = -2.35;
  const rail = new THREE.Group();
  rail.position.set(X, Y, .3);
  addPart(rail, makeBox(1.15, .12, .12), '#6e716b', [0, .9, 0]);
  for (const x of [-.45, .45]) addPart(rail, makeSphere(.06, .06, .06), '#c9ccc4', [x, .9, .08]);
  const swing = new THREE.Group();
  swing.position.set(0, .9, .08);
  addPart(swing, new THREE.CylinderGeometry(.07, .06, .8, 8), '#8a5a2b', [0, -.42, 0]);
  addPart(swing, makeSphere(.075, .075, .05), '#6a421d', [0, -.02, 0]);
  addPart(swing, makeBox(.52, .55, .06), '#cfd2ca', [0, -1.0, 0]);
  for (const x of [-.14, 0, .14]) addPart(swing, makeBox(.045, .32, .07), '#2b302a', [x, -1.02, .01]);
  rail.add(swing);
  scene.add(rail);
  const label = makeTextSprite('מרית', { background: '#f2e8c6', border: '#172019', color: '#1a2119', worldWidth: 1.2, worldHeight: .46, fontSize: 60 });
  label.position.set(X, -3.2, .5);
  scene.add(label);
  addActionZone(scene, X, Y + .35, 1.3, 1.9, 'spatula');
  return { swing, swingTimer: 0 };
}

function makeCat({ fur = '#d98a3d', dark = '#8f4f1d', light = '#f3d9a6', innerEar = '#e9a2a0', eye = '#15130f' } = {}) {
  const group = new THREE.Group();
  const tail = new THREE.Group();
  tail.position.set(.28, .18, -.05);
  addPart(tail, makeSphere(.09, .14, .09), fur, [.05, .08, 0]);
  addPart(tail, makeSphere(.08, .14, .08), fur, [.12, .26, 0]);
  addPart(tail, makeSphere(.08, .12, .08), dark, [.14, .44, 0]);
  group.add(tail);
  addPart(group, makeSphere(.3, .27, .2), fur, [0, .27, 0]);
  addPart(group, makeSphere(.17, .15, .05), light, [0, .22, .17]);
  for (const x of [-.13, .13]) addPart(group, makeSphere(.09, .07, .09), light, [x, .06, .16]);
  const head = new THREE.Group();
  head.position.set(0, .62, .08);
  group.add(head);
  addPart(head, makeSphere(.26, .22, .2), fur, [0, 0, 0]);
  for (const side of [-1, 1]) {
    const ear = addPart(head, new THREE.ConeGeometry(.1, .2, 4), fur, [side * .16, .22, 0]);
    ear.rotation.z = -side * .25;
    const inner = addPart(head, new THREE.ConeGeometry(.05, .11, 4), innerEar, [side * .16, .21, .07]);
    inner.rotation.z = -side * .25;
    addPart(head, makeSphere(.055, .065, .03), '#fffbe8', [side * .1, .03, .19], [1, 1, 1], { outlineScale: 1.12 });
    addPart(head, makeSphere(.028, .048, .02), eye, [side * .1, .03, .215]);
    addPart(head, makeBox(.2, .014, .01), '#f4efe0', [side * .24, -.04, .19]);
  }
  for (const x of [-.07, 0, .07]) addPart(head, makeBox(.035, .1, .03), dark, [x, .13, .185]);
  addPart(head, makeSphere(.032, .025, .02), '#e58a8a', [0, -.04, .2]);
  return { group, head, tail };
}

export function createGameScene(canvas, onAction) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#aeb1a9');
  const camera = new THREE.OrthographicCamera(-8.55, 8.55, 4.8, -4.8, .1, 100);
  camera.position.set(0, 0, 20);
  camera.lookAt(0, 0, 0);

  const ambient = new THREE.AmbientLight('#ffffff', 1.1);
  scene.add(ambient);
  const keyLight = new THREE.DirectionalLight('#fff2d2', 2.2);
  keyLight.position.set(-5, 8, 10);
  scene.add(keyLight);

  makeWall(scene);
  makeFlag(scene);
  makeOrderSign(scene);
  const actions = [];
  const worker = makeWorker(scene, actions);
  worker.userData.baseY = worker.position.y;
  const pitaPile = makePitaPile(scene);
  const player = makeCounter(scene);
  const tape = makeTapePlayer(scene, actions);
  const radio = makeRadio(scene);
  const spatula = makeSpatula(scene);
  let gearKey = '';

  const trayPositions = [
    [-2.0, -1.5], [1.0, -1.5],
    [-2.0, -3.02], [1.0, -3.02],
  ];
  const trays = INGREDIENTS.slice(0, GAME_CONFIG.trayCount).map((ingredient, index) => makeTray(scene, ingredient, index, trayPositions[index]));

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let actionZones = scene.children.filter((child) => child.userData.action);
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(actionZones, false).find((h) => h.object.visible);
    if (hit) onAction(hit.object.userData.action, hit.object.userData.index);
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(actionZones, false).find((h) => h.object.visible);
    canvas.style.cursor = hit ? 'pointer' : 'default';
  });

  let customerGroups = [];
  const customerActionZones = new Map();
  let selectedRing = null;
  let exitGroups = [];
  let jailActors = null;
  let offenderArrow = null;
  let workerBounceTimer = 0;
  const sprayPuffs = [];
  let elapsed = 0;

  const SLOT_X = [-4.6, -1.55, 1.55, 4.6];
  const ASSEMBLY = { x: 3.7, y: -2.45, z: .9 };
  const PILE_TOP = { x: 6.25, y: -1.95, z: .5 };
  const plate = new THREE.Group();
  plate.position.set(ASSEMBLY.x, ASSEMBLY.y - .5, .5);
  addPart(plate, makeSphere(1.5, .16, .55), '#cfc9b2', [0, 0, 0], [1, 1, 1], { outlineScale: 1.04 });
  scene.add(plate);
  const plateLabel = makeTextSprite('צלחת הרכבה', { background: '#e9e3cf', border: '#151913', color: '#20251c', worldWidth: 1.9, worldHeight: .5, fontSize: 60 });
  plateLabel.position.set(ASSEMBLY.x, ASSEMBLY.y - 1.0, .7);
  scene.add(plateLabel);
  const held = { group: new THREE.Group(), fill: new THREE.Group(), active: false, t: 1, bounce: 0, key: '' };
  addPart(held.group, makeSphere(.95, .3, .5), '#e8c27a', [0, 0, 0], [1, 1, 1], { outlineScale: 1.035 });
  addPart(held.group, makeSphere(.8, .09, .3), '#b98a45', [0, .2, .35]);
  held.group.add(held.fill);
  held.group.visible = false;
  scene.add(held.group);
  const flights = [];
  const pileTop = () => pitaPile.userData.pitas[pitaPile.userData.pitas.length - 1];

  function clearGroup(group) {
    group.traverse((object) => {
      if (object.isMesh) { object.geometry?.dispose?.(); object.material?.dispose?.(); }
    });
    group.clear();
  }

  function rebuildFillings(pita) {
    clearGroup(held.fill);
    const items = [];
    INGREDIENTS.forEach(({ id }) => { for (let n = 0; n < (pita[id] || 0); n += 1) items.push(id); });
    const spacing = items.length > 1 ? Math.min(.34, 1.3 / (items.length - 1)) : 0;
    items.forEach((id, i) => {
      const x = (i - (items.length - 1) / 2) * spacing;
      const z = .62;
      if (id === 'falafel') addPart(held.fill, makeSphere(.17, .16, .16), '#a9682f', [x, .3, z]);
      else if (id === 'fries') { const f = addPart(held.fill, makeBox(.1, .55, .1), '#f4d23e', [x, .45, z]); f.rotation.z = (i % 2 ? -.18 : .18); }
      else if (id === 'salad') addPart(held.fill, makeSphere(.17, .14, .12), i % 2 ? '#b13d2e' : '#5a9a45', [x, .36, z]);
      else addPart(held.fill, makeSphere(.2, .11, .12), '#e6d29b', [x, .32, z]);
    });
  }

  const popups = [];
  const POPUP_STYLE = {
    plus: { background: '#c8f0a0', color: '#173a0f' },
    bad: { background: '#ff8b7a', color: '#4a0b05' },
    gold: { background: '#ffe34f', color: '#3a2a00' },
    shoo: { background: '#ffd23f', color: '#8a1c10' },
  };
  function addPopup(text, kind, x, y, opts = {}) {
    const w = opts.w ?? 1.3, h = opts.h ?? .64;
    const style = POPUP_STYLE[kind] || POPUP_STYLE.plus;
    const sprite = makeTextSprite(`\u202D${text}\u202C`, { ...style, border: '#151913', worldWidth: w, worldHeight: h, fontSize: opts.fontSize ?? 70 });
    sprite.material.depthTest = false;
    sprite.renderOrder = 999;
    sprite.position.set(x + (Math.random() - .5) * .3, y, 1.8);
    scene.add(sprite);
    popups.push({ sprite, x: sprite.position.x, y, t: 0, dur: opts.dur ?? 1.15, w, h });
  }
  function popupAtTray(index, text, kind) {
    const pos = trayPositions[index];
    if (pos) addPopup(text, kind, pos[0], pos[1] + 1.05);
  }
  function popupAtRadio(text, kind) {
    addPopup(text, kind, 7.15, .95, { w: 1.6, h: .78, fontSize: 80, dur: 1.4 });
  }
  function popupAtSlot(slot, text, kind) {
    addPopup(text, kind, SLOT_X[slot] ?? 0, 1.25);
  }
  function clearPopups() {
    popups.splice(0).forEach((p) => { scene.remove(p.sprite); p.sprite.material.map?.dispose(); p.sprite.material.dispose(); });
  }
  function animatePopups(dt) {
    for (let i = popups.length - 1; i >= 0; i -= 1) {
      const p = popups[i];
      p.t += dt;
      const k = Math.min(1, p.t / p.dur);
      const rise = 1 - (1 - k) * (1 - k);
      const pop = k < .15 ? .6 + (k / .15) * .55 : 1.15 - .15 * Math.min(1, (k - .15) / .2);
      p.sprite.position.y = p.y + rise * 1.0;
      p.sprite.scale.set(p.w * pop, p.h * pop, 1);
      p.sprite.material.opacity = k < .6 ? 1 : 1 - (k - .6) / .4;
      if (k >= 1) {
        scene.remove(p.sprite);
        p.sprite.material.map?.dispose();
        p.sprite.material.dispose();
        popups.splice(i, 1);
      }
    }
  }

  const CAT_SCALE = .9;
  const catModels = {
    regular: makeCat(),
    big: makeCat({ fur: '#17191d', dark: '#08090b', light: '#343943', innerEar: '#5a3d48', eye: '#f4d34f' }),
  };
  Object.values(catModels).forEach((model) => { model.group.visible = false; model.group.position.z = .72; scene.add(model.group); });
  let activeCatModel = catModels.regular;
  let activeCatScale = CAT_SCALE;
  const cat = { mode: 'none', t: 0, dur: .55, arc: 1, from: { x: 0, y: 0 }, to: { x: 0, y: 0 }, dir: 1, bite: 0, tray: -1, kind: 'regular' };
  const catSpot = (i) => ({ x: trayPositions[i][0], y: trayPositions[i][1] + TRAY_RIM_Y - .05 });
  function catHop(i, from, arc) {
    cat.tray = i;
    cat.to = catSpot(i);
    cat.from = from;
    cat.arc = arc;
    cat.mode = 'hop';
    cat.t = 0;
    cat.dur = .55;
    cat.bite = 0;
    activeCatModel.group.visible = true;
    activeCatModel.group.position.set(from.x, from.y, .72);
    activeCatModel.group.scale.setScalar(activeCatScale);
    activeCatModel.group.rotation.z = 0;
  }
  function catArrive(i, kind = 'regular') {
    Object.values(catModels).forEach((model) => { model.group.visible = false; });
    cat.kind = kind;
    activeCatModel = catModels[kind] || catModels.regular;
    activeCatScale = kind === 'big' ? 1.2 : CAT_SCALE;
    const to = catSpot(i);
    const side = to.x < 0 ? -1 : 1;
    catHop(i, { x: to.x + side * 3.4, y: to.y + 1.2 }, kind === 'big' ? 1.35 : 1.1);
  }
  function catMove(i) {
    const g = activeCatModel.group;
    catHop(i, { x: g.position.x, y: g.position.y }, .9);
  }
  function catFlee(shout = false) {
    if (cat.mode === 'none') return;
    const g = activeCatModel.group;
    cat.mode = 'flee';
    cat.t = 0;
    cat.dir = g.position.x < 0 ? -1 : 1;
    cat.from = { x: g.position.x, y: g.position.y };
    if (shout) addPopup('!הטשיק', 'shoo', g.position.x, g.position.y + 1.1, { w: 2.1, h: .85, fontSize: 80, dur: 1.2 });
  }
  function catBite() { if (cat.mode === 'sit' && cat.kind === 'regular') cat.bite = .28; }
  function hideCat() { cat.mode = 'none'; Object.values(catModels).forEach((model) => { model.group.visible = false; }); }
  function spatulaSwing() { spatula.swingTimer = .45; }
  function animateCat(dt) {
    const g = activeCatModel.group;
    if (spatula.swingTimer > 0) {
      spatula.swingTimer = Math.max(0, spatula.swingTimer - dt);
      const k = spatula.swingTimer / .45;
      spatula.swing.rotation.z = Math.sin((1 - k) * Math.PI * 3) * .6 * k;
    } else spatula.swing.rotation.z = Math.sin(elapsed * 1.4) * .02;
    if (cat.mode === 'none') return;
    cat.t += dt;
    activeCatModel.tail.rotation.z = Math.sin(elapsed * (cat.mode === 'flee' ? 14 : 2.6)) * .35;
    if (cat.mode === 'hop') {
      const k = Math.min(1, cat.t / cat.dur);
      const e = k * k * (3 - 2 * k);
      g.position.x = cat.from.x + (cat.to.x - cat.from.x) * e;
      g.position.y = cat.from.y + (cat.to.y - cat.from.y) * e + Math.sin(Math.PI * k) * cat.arc;
      g.rotation.z = (cat.to.x - cat.from.x) * -.03 * Math.sin(Math.PI * k);
      if (k >= 1) { cat.mode = 'sit'; cat.t = 0; g.rotation.z = 0; }
    } else if (cat.mode === 'sit') {
      cat.bite = Math.max(0, cat.bite - dt);
      const land = Math.max(0, 1 - cat.t / .2);
      g.scale.set(activeCatScale * (1 + .08 * land), activeCatScale * (1 - .1 * land), activeCatScale);
      g.position.set(cat.to.x, cat.to.y + Math.sin(elapsed * 1.5) * .008, .72);
      const dip = Math.sin((cat.bite / .28) * Math.PI) * .13;
      activeCatModel.head.position.y = .62 - Math.abs(Math.sin(elapsed * 6)) * .03 - dip;
      activeCatModel.head.rotation.z = Math.sin(elapsed * 3) * .05;
    } else if (cat.mode === 'flee') {
      const k = Math.min(1, cat.t / .6);
      g.position.x = cat.from.x + cat.dir * k * k * 10;
      g.position.y = cat.from.y + Math.abs(Math.sin(k * Math.PI * 5)) * .35;
      g.rotation.z = -cat.dir * .22;
      g.scale.setScalar(activeCatScale);
      activeCatModel.head.position.y = .62;
      if (k >= 1) hideCat();
    }
  }

  function setPita(pita) {
    if (pita && !held.active) {
      held.active = true;
      held.t = 0;
      held.key = '';
      held.group.visible = true;
      pileTop().visible = false;
      plateLabel.userData.setText('הפיתה שלך', { background: '#ffe34f' });
    } else if (!pita && held.active) {
      held.active = false;
      held.group.visible = false;
      pileTop().visible = true;
      plateLabel.userData.setText('צלחת הרכבה');
    }
    if (!pita) { held.key = ''; return; }
    const key = INGREDIENTS.map(({ id }) => pita[id] || 0).join(',');
    if (key !== held.key) {
      if (held.key !== '' && held.t >= 1) held.bounce = .22;
      held.key = key;
      rebuildFillings(pita);
    }
  }

  function servePita(slot) {
    if (!held.active) return;
    const clone = held.group.clone(true);
    scene.add(clone);
    flights.push({ group: clone, t: 0, fromX: held.group.position.x, fromY: held.group.position.y, toX: SLOT_X[slot] ?? 0 });
    held.active = false;
    held.group.visible = false;
    pileTop().visible = true;
    held.key = '';
    plateLabel.userData.setText('צלחת הרכבה');
  }

  function animateHeld(dt) {
    if (held.active) {
      const g = held.group;
      if (held.t < 1) {
        held.t = Math.min(1, held.t + dt / .5);
        const e = held.t * held.t * (3 - 2 * held.t);
        g.position.set(PILE_TOP.x + (ASSEMBLY.x - PILE_TOP.x) * e, PILE_TOP.y + (ASSEMBLY.y - PILE_TOP.y) * e + Math.sin(Math.PI * e) * 1.4, PILE_TOP.z + (ASSEMBLY.z - PILE_TOP.z) * e);
        g.rotation.z = (1 - e) * .6;
        g.scale.setScalar(.65 + .5 * e);
      } else {
        held.bounce = Math.max(0, held.bounce - dt);
        g.position.set(ASSEMBLY.x, ASSEMBLY.y + Math.sin(elapsed * 3) * .05, ASSEMBLY.z);
        g.rotation.z = Math.sin(elapsed * 1.6) * .025;
        g.scale.setScalar(1.15 + Math.sin((held.bounce / .22) * Math.PI) * .12);
      }
    }
    for (let i = flights.length - 1; i >= 0; i -= 1) {
      const f = flights[i];
      f.t = Math.min(1, f.t + dt / .38);
      const e = f.t * f.t * (3 - 2 * f.t);
      f.group.position.set(f.fromX + (f.toX - f.fromX) * e, f.fromY + (.9 - f.fromY) * e + Math.sin(Math.PI * e) * .8, 1.3);
      f.group.scale.setScalar(1.15 * (1 - .65 * e));
      if (f.t >= 1) { scene.remove(f.group); flights.splice(i, 1); }
    }
  }

  // הליכה איטית יותר לכניסה לעמדה כדי שההצטרפות תרגיש טבעית ומדודה.
  const WALK_APPROACH_OFFSET = 3.1;
  const WALK_SPEED = 1.05;

  function setCustomers(queue, offenderId = null) {
    const slots = [-4.6, -1.55, 1.55, 4.6];
    const oldById = new Map(customerGroups.map((entry) => [entry.id, entry]));
    const nextGroups = [];
    const currentIds = new Set();

    queue.slice(0, 4).forEach((customer) => {
      const index = customer.slot ?? 0;
      currentIds.add(customer.id);
      const targetX = slots[index];
      const targetY = .05 + (index % 2) * .06;
      let entry = oldById.get(customer.id);
      if (entry) {
        if (Math.abs(entry.targetX - targetX) > .02) {
          entry.startX = entry.group.position.x;
          entry.targetX = targetX;
          entry.walkProgress = 0;
        }
        entry.baseY = targetY;
        entry.group.scale.setScalar(index === 0 ? .88 : .76);
      } else {
        const group = createCustomerCharacter(customer.type);
        const entrySide = index < 2 ? -1 : 1;
        const startX = targetX + entrySide * WALK_APPROACH_OFFSET;
        group.position.set(startX, targetY, .4 + index * .015);
        group.scale.setScalar(index === 0 ? .88 : .76);
        scene.add(group);
        entry = {
          id: customer.id,
          group,
          startX,
          targetX,
          walkProgress: 0,
          baseY: targetY,
          phase: customer.bobOffset || index,
        };
      }
      nextGroups.push(entry);
      let hitZone = customerActionZones.get(customer.id);
      if (!hitZone) {
        hitZone = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 2.65), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
        hitZone.userData.action = 'customer';
        hitZone.userData.index = customer.id;
        scene.add(hitZone);
        customerActionZones.set(customer.id, hitZone);
        actionZones.push(hitZone);
      }
      hitZone.position.set(targetX, targetY + .95, 1.8 + index * .02);
      hitZone.visible = true;
    });
    for (const [id, zone] of customerActionZones) {
      if (!currentIds.has(id)) {
        scene.remove(zone);
        zone.geometry.dispose();
        zone.material.dispose();
        const zi = actionZones.indexOf(zone);
        if (zi !== -1) actionZones.splice(zi, 1);
        customerActionZones.delete(id);
      }
    }
    if (selectedRing) selectedRing.visible = false;

    customerGroups.forEach((entry) => {
      if (!currentIds.has(entry.id)) {
        exitGroups.push({ group: entry.group, startX: entry.group.position.x, progress: 0 });
      }
    });
    customerGroups = nextGroups;

    if (offenderArrow && !queue.some((customer) => customer.id === offenderId)) {
      scene.remove(offenderArrow);
      offenderArrow = null;
    }

    queue.slice(0, customerGroups.length).forEach((customer, index) => {
      const entry = customerGroups[index];
      if (!entry) return;
      const pct = Math.max(0, Math.min(1, customer.anger / 100));
      const fill = entry.group.userData.angerFill;
      if (fill) {
        fill.scale.x = Math.max(.01, pct);
        fill.position.x = -.57 + .535 * pct;
        fill.material.color.set(pct > .7 ? '#d3422f' : pct > .4 ? '#d1a53c' : '#65a349');
      }
      if (customer.id === offenderId && !offenderArrow) {
        offenderArrow = new THREE.Group();
        addPart(offenderArrow, new THREE.ConeGeometry(.18, .35, 3), '#ffdc35', [0, 0, 0]);
        offenderArrow.userData.customerId = customer.id;
        offenderArrow.position.set(entry.group.position.x, entry.group.position.y + 2.55, .9);
        scene.add(offenderArrow);
      }
    });
  }

  function setGearState(gear) {
    tape.ready = Boolean(gear.tapeReady);
    tape.playing = Boolean(gear.tapePlaying);
    radio.ready = Boolean(gear.radioReady);
    tape.glow.intensity = tape.playing ? 2.5 : 0;
    const key = `${gear.tapeLabel}|${gear.radioLabel}`;
    if (key === gearKey) return;
    gearKey = key;
    tape.label.userData.setText(gear.tapeLabel);
    radio.label.userData.setText(gear.radioLabel);
  }

  function setTrayData(trayData, order = null) {
    trays.forEach((entry, index) => {
      const ingredient = INGREDIENTS[index];
      const tray = trayData[index];
      const required = order?.[ingredient.id] ?? 0;
      const stockPctNow = (tray.stockUnits ?? 0) * 10;
      const signBg = stockPctNow <= 0 ? '#f3b4a8' : required === 0 ? '#c4e6a4' : '#fff0bc';
      const signKey = `${required}|${signBg}`;
      if (entry.signKey !== signKey) {
        entry.signKey = signKey;
        entry.sign.userData.setText(`${required}\n${ingredient.short}${stockPctNow <= 0 ? '\nריק!' : ''}`, { background: signBg });
      }
      entry.flyGroup.visible = false;
      const stockPct = (tray.stockUnits ?? 0) * 10;
      entry.foodGroup.scale.y = Math.max(.25, stockPct / 100);
      entry.foodGroup.visible = stockPct > 0;
    });
  }

  function resetForNewGame() {
    if (jailActors) jailActors.forEach((actor) => scene.remove(actor.group));
    jailActors = null;
    if (offenderArrow) scene.remove(offenderArrow);
    offenderArrow = null;
    player.position.x = .2;
    worker.position.y = worker.userData.baseY;
    workerBounceTimer = 0;
    customerGroups.forEach((entry) => scene.remove(entry.group));
    exitGroups.forEach((entry) => scene.remove(entry.group));
    customerGroups = [];
    exitGroups = [];
    customerActionZones.forEach((zone) => {
      scene.remove(zone);
      const zi = actionZones.indexOf(zone);
      if (zi !== -1) actionZones.splice(zi, 1);
    });
    customerActionZones.clear();
    gearKey = '';
    tape.playing = false;
    setPita(null);
    clearPopups();
    flights.splice(0).forEach((f) => scene.remove(f.group));
    if (selectedRing) selectedRing.visible = false;
    sprayPuffs.splice(0).forEach((effect) => scene.remove(effect.group));
    hideCat();
    spatula.swingTimer = 0;
  }

  function animateWorker() {
    workerBounceTimer = .72;
  }

  function spawnSprayPuff(index) {
    const position = trayPositions[index];
    if (!position) return;
    const group = new THREE.Group();
    group.position.set(position[0], position[1] + .3, 1.1);
    const particles = [];
    for (let i = 0; i < 6; i += 1) {
      const material = new THREE.MeshBasicMaterial({ color: '#fff8e8', transparent: true, opacity: .8, depthWrite: false });
      const puff = new THREE.Mesh(new THREE.SphereGeometry(.13 + Math.random() * .07, 8, 6), material);
      puff.position.set((Math.random() - .5) * .65, (Math.random() - .5) * .2, Math.random() * .1);
      group.add(puff);
      particles.push({ mesh: puff, rise: .45 + Math.random() * .3, drift: (Math.random() - .5) * .45 });
    }
    scene.add(group);
    sprayPuffs.push({ group, particles, age: 0, duration: .65 });
  }

  function startJailSequence() {
    if (jailActors) {
      jailActors.forEach((actor) => scene.remove(actor.group));
    }
    const commander = createCustomerCharacter('commander');
    const mpOne = createMilitaryPolice();
    const mpTwo = createMilitaryPolice();
    commander.scale.setScalar(.95);
    mpOne.scale.setScalar(.93);
    mpTwo.scale.setScalar(.93);
    commander.position.set(9.3, -.05, .8);
    mpOne.position.set(10.5, -.1, 1.0);
    mpTwo.position.set(11.6, -.1, 1.05);
    scene.add(commander, mpOne, mpTwo);
    jailActors = [{ group: commander, startX: 9.3, endX: 5.7 }, { group: mpOne, startX: 10.5, endX: 3.5 }, { group: mpTwo, startX: 11.6, endX: 4.5 }];
    player.userData.jailStartX = player.position.x;
  }

  function updateJail(progress) {
    if (!jailActors) return;
    const p = Math.max(0, Math.min(1, progress));
    jailActors.forEach((actor, index) => {
      const eased = Math.min(1, Math.max(0, (p - index * .1) / .9));
      actor.group.position.x = actor.startX + (actor.endX - actor.startX) * eased;
      actor.group.position.y = -.05 + Math.abs(Math.sin(p * Math.PI * 8 + index)) * .045;
    });
    player.position.x = -.3 - p * 10;
  }

  function render(dt) {
    elapsed += dt;
    customerGroups.forEach((entry) => {
      entry.walkProgress = Math.min(1, entry.walkProgress + dt * WALK_SPEED);
      const isWalking = entry.walkProgress < 1;
      const eased = entry.walkProgress * entry.walkProgress * (3 - 2 * entry.walkProgress);
      const anger = entry.group.userData.angerFill?.scale.x ?? 0;

      if (isWalking) {
        // צעידה מדודה עם תנועת רגליים/גוף קלה והטיה עדינה לכיוון ההליכה.
        const stepBob = Math.abs(Math.sin(elapsed * 9 + entry.phase)) * .085;
        entry.group.position.x = entry.startX + (entry.targetX - entry.startX) * eased;
        entry.group.position.y = entry.baseY + stepBob;
        entry.group.rotation.z = Math.sin(elapsed * 9 + entry.phase) * .04;
      } else if (tape.playing) {
        // בזמן שהטייפ מנגן, החיילים נהנים מהמוזיקה ומתנועעים לקצב.
        const groove = Math.sin(elapsed * 7.6 + entry.phase);
        const bounce = Math.abs(Math.sin(elapsed * 7.6 + entry.phase)) * .11;
        entry.group.position.x = entry.targetX + groove * .08;
        entry.group.position.y = entry.baseY + bounce;
        entry.group.rotation.z = groove * .085;
      } else {
        const shake = anger > .7 ? Math.sin(elapsed * 35) * .055 : 0;
        entry.group.position.y = entry.baseY + Math.sin(elapsed * 2.4 + entry.phase) * .055;
        entry.group.position.x = entry.targetX + shake;
        entry.group.rotation.z = shake * .7;
      }
    });
    exitGroups = exitGroups.filter((entry) => {
      entry.progress = Math.min(1, entry.progress + dt * 2.1);
      entry.group.position.x = entry.startX + entry.progress * 2.6;
      entry.group.position.y = .12 + Math.sin(elapsed * 9) * .06;
      if (entry.progress >= 1) {
        scene.remove(entry.group);
        return false;
      }
      return true;
    });
    if (offenderArrow) {
      const offender = customerGroups.find((entry) => entry.id === offenderArrow.userData.customerId);
      if (offender) offenderArrow.position.set(offender.group.position.x, offender.group.position.y + 2.55 + Math.sin(elapsed * 7) * .06, .9);
      else offenderArrow.position.y = 2.72 + Math.sin(elapsed * 7) * .06;
    }
    if (workerBounceTimer > 0) {
      workerBounceTimer = Math.max(0, workerBounceTimer - dt);
      worker.position.y = worker.userData.baseY + Math.sin((.72 - workerBounceTimer) * Math.PI * 5) * .12;
    } else worker.position.y = worker.userData.baseY;
    sprayPuffs.forEach((effect) => {
      effect.age += dt;
      const progress = Math.min(1, effect.age / effect.duration);
      effect.particles.forEach((particle) => {
        particle.mesh.position.y += dt * particle.rise;
        particle.mesh.position.x += dt * particle.drift;
        particle.mesh.material.opacity = .8 * (1 - progress);
      });
      effect.group.scale.setScalar(1 + progress * .6);
    });
    for (let i = sprayPuffs.length - 1; i >= 0; i -= 1) {
      if (sprayPuffs[i].age >= sprayPuffs[i].duration) {
        scene.remove(sprayPuffs[i].group);
        sprayPuffs.splice(i, 1);
      }
    }
    animateHeld(dt);
    animatePopups(dt);
    animateCat(dt);
    const pulse = (on) => (on ? 1 + Math.sin(elapsed * 7) * .04 : 1);
    tape.group.scale.setScalar(pulse(tape.ready));
    radio.group.scale.setScalar(pulse(radio.ready));
    renderer.render(scene, camera);
  }

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    renderer.setSize(width, height, false);
    const aspect = width / height;
    const viewHeight = 9.6;
    const viewWidth = viewHeight * aspect;
    camera.left = -viewWidth / 2;
    camera.right = viewWidth / 2;
    camera.top = viewHeight / 2;
    camera.bottom = -viewHeight / 2;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  return {
    render,
    resize,
    setCustomers,
    setTrayData,
    setGearState,
    setPita,
    popupAtTray,
    popupAtSlot,
    popupAtRadio,
    servePita,
    resetForNewGame,
    animateWorker,
    catArrive,
    catMove,
    catFlee,
    catBite,
    hideCat,
    spatulaSwing,
    spawnSprayPuff,
    startJailSequence,
    updateJail,
  };
}