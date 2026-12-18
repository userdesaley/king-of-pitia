import * as THREE from 'three';
import { addOutlined, toonMaterial } from './toon.js';

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const sphere = (w, h, d) => new THREE.SphereGeometry(1, 12, 10).scale(w, h, d);

function part(parent, geometry, color, position, scale = [1, 1, 1], opts = {}) {
  return addOutlined(parent, geometry, color, position, scale, opts);
}

function addTube(parent, points, color, radius = .045) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return part(parent, new THREE.TubeGeometry(curve, 16, radius, 6, false), color, [0, 0, 0], [1, 1, 1], { outlineScale: 1.16 });
}

function addFace(root, { commander = false, skin = '#dca879' } = {}) {
  // Original, deliberately generic cartoon features; not based on the supplied person's likeness.
  part(root, sphere(.59, .73, .46), skin, [0, 1.02, .02]);
  part(root, sphere(.15, .23, .15), skin, [-.58, 1.06, .01]);
  part(root, sphere(.15, .23, .15), skin, [.58, 1.06, .01]);
  part(root, sphere(.085, .105, .07), '#fff4da', [-.22, 1.14, .41]);
  part(root, sphere(.085, .105, .07), '#fff4da', [.22, 1.14, .41]);
  part(root, sphere(.045, .065, .045), '#191a16', [-.2, 1.13, .47]);
  part(root, sphere(.045, .065, .045), '#191a16', [.24, 1.13, .47]);
  part(root, box(.27, .055, .07), '#33271d', [-.22, 1.31, .43], [1, 1, 1]);
  part(root, box(.27, .055, .07), '#33271d', [.22, 1.31, .43], [1, 1, 1]);
  part(root, sphere(.13, .2, .13), commander ? '#c38e67' : '#d59b70', [0, .91, .49]);
  part(root, box(.25, .045, .03), '#613d2c', [0, .68, .43]);
  if (commander) {
    part(root, sphere(.32, .14, .12), '#5a5147', [-.22, .77, .47], [1, 1, 1], { outlineScale: 1.1 });
    part(root, sphere(.32, .14, .12), '#5a5147', [.22, .77, .47], [1, 1, 1], { outlineScale: 1.1 });
    part(root, sphere(.09, .1, .09), '#5a5147', [0, .76, .5]);
    // A few wrinkles indicate age without reproducing a real face.
    part(root, box(.34, .025, .025), '#8a6049', [0, 1.43, .46]);
    part(root, box(.26, .018, .025), '#8a6049', [0, 1.49, .45]);
  }
}

function addHat(root, type, uniform) {
  if (type === 'helmet') {
    part(root, sphere(.66, .26, .52), '#596c43', [0, 1.69, .01]);
    part(root, box(.87, .075, .12), '#435536', [0, 1.57, .26]);
  } else if (type === 'cap') {
    part(root, box(.94, .22, .67), '#69764b', [0, 1.62, 0]);
    part(root, box(.75, .08, .42), '#47583a', [0, 1.49, .25]);
    part(root, sphere(.1, .08, .06), '#d1bd79', [0, 1.62, .35]);
  } else {
    part(root, sphere(.7, .18, .53), type === 'officer' ? '#2e493a' : '#3d5138', [0, 1.66, .01]);
    part(root, box(.42, .075, .26), '#263b31', [.13, 1.57, .14]);
    part(root, sphere(.1, .09, .05), '#cfb24c', [.03, 1.68, .47]);
  }
  if (type === 'commander') {
    part(root, sphere(.22, .32, .42), '#c4c5b9', [-.48, 1.2, -.04]);
    part(root, sphere(.22, .32, .42), '#c4c5b9', [.48, 1.2, -.04]);
    part(root, sphere(.66, .12, .45), '#c4c5b9', [0, 1.42, -.22]);
  }
}

export function createCustomerCharacter(type) {
  const root = new THREE.Group();
  root.userData.kind = type;
  const isCommander = type === 'commander';
  const uniform = type === 'regular' ? '#777e50'
    : type === 'combat' ? '#526c43'
      : type === 'staff' ? '#a29a6e'
        : type === 'officer' ? '#3f5940' : '#667348';
  const hat = type === 'combat' ? 'helmet' : type === 'regular' ? 'cap' : type === 'officer' ? 'officer' : 'beret';

  part(root, box(.88, .95, .48), uniform, [0, -.05, 0]);
  // Collar and generic rank tabs.
  part(root, box(.25, .2, .06), '#d8d0a2', [-.22, .39, .27], [1, 1, 1]);
  part(root, box(.25, .2, .06), '#d8d0a2', [.22, .39, .27], [1, 1, 1]);
  part(root, box(.13, .13, .05), '#c4a74a', [0, .37, .28]);
  // Arms are broad cartoon sleeves.
  part(root, sphere(.19, .48, .2), uniform, [-.57, -.04, .02], [1, 1, 1]);
  part(root, sphere(.19, .48, .2), uniform, [.57, -.04, .02], [1, 1, 1]);
  part(root, sphere(.16, .19, .15), '#d59b70', [-.58, -.4, .05]);
  part(root, sphere(.16, .19, .15), '#d59b70', [.58, -.4, .05]);
  addFace(root, { commander: isCommander, skin: isCommander ? '#d5a57d' : '#d9a477' });
  addHat(root, isCommander ? 'commander' : hat, uniform);

  if (type === 'staff') {
    // Staff soldier carries a clipped pen and a neat pocket.
    part(root, box(.23, .24, .04), '#6f7654', [.23, -.24, .27]);
    part(root, box(.035, .25, .04), '#d3d5bf', [.27, -.17, .31]);
  }
  if (type === 'officer') {
    part(root, box(.31, .09, .04), '#cbb04b', [0, -.24, .27]);
    part(root, sphere(.07, .08, .04), '#e2d5a5', [0, -.1, .3]);
  }
  if (isCommander) {
    // Ceremonial shoulder cord and medals, generic and intentionally unofficial.
    addTube(root, [[.25, .42, .31], [.54, .32, .32], [.61, -.1, .31], [.48, -.38, .31]], '#e4d6a0', .055);
    addTube(root, [[.25, .42, .35], [.5, .3, .35], [.55, -.08, .35]], '#315c7c', .022);
    for (let i = 0; i < 3; i += 1) part(root, box(.12, .075, .04), ['#bd4b3e', '#4776a3', '#c3ac54'][i], [-.16 + i * .16, -.31, .31]);
    // Older grey hair peeks beneath the beret; moustache is a defining silhouette.
    part(root, sphere(.19, .24, .18), '#b7b8ad', [-.51, 1.15, .21]);
    part(root, sphere(.19, .24, .18), '#b7b8ad', [.51, 1.15, .21]);
  }

  const angerBack = new THREE.Mesh(box(1.15, .13, .06), new THREE.MeshBasicMaterial({ color: '#292a22' }));
  angerBack.position.set(0, 2.16, .08);
  const angerFill = new THREE.Mesh(box(1.07, .075, .075), new THREE.MeshBasicMaterial({ color: '#65a349' }));
  angerFill.position.set(-.035, 2.16, .12);
  root.add(angerBack, angerFill);
  root.userData.angerFill = angerFill;
  root.userData.angerBarBack = angerBack;
  return root;
}

export function createKitchenWorker() {
  const root = new THREE.Group();
  part(root, box(1.05, 1.13, .55), '#66724a', [0, -.1, 0]);
  part(root, box(.8, .75, .1), '#e1d9c1', [0, -.23, .31]);
  part(root, box(.86, .15, .12), '#b4a778', [0, -.56, .33]);
  part(root, sphere(.62, .71, .48), '#d9a176', [0, 1.0, .04]);
  part(root, sphere(.12, .17, .12), '#d9a176', [-.57, 1.0, .04]);
  part(root, sphere(.12, .17, .12), '#d9a176', [.57, 1.0, .04]);
  part(root, sphere(.07, .09, .06), '#fff2d9', [-.2, 1.12, .45]);
  part(root, sphere(.07, .09, .06), '#fff2d9', [.2, 1.12, .45]);
  part(root, sphere(.04, .06, .04), '#1d211a', [-.19, 1.1, .5]);
  part(root, sphere(.04, .06, .04), '#1d211a', [.22, 1.1, .5]);
  part(root, sphere(.13, .17, .13), '#c88b66', [0, .89, .48]);
  part(root, box(.23, .035, .03), '#713d30', [0, .67, .44]);
  // Rolled sleeves, headset and an olive cap.
  part(root, sphere(.18, .38, .18), '#596744', [-.65, -.02, .04]);
  part(root, sphere(.18, .38, .18), '#596744', [.65, -.02, .04]);
  part(root, box(.82, .18, .58), '#64704a', [0, 1.58, 0]);
  part(root, box(.68, .07, .25), '#3e4c35', [0, 1.48, .2]);
  addTube(root, [[-.42, 1.22, .35], [-.62, 1.12, .37], [-.61, .83, .34]], '#252b24', .035);
  part(root, sphere(.09, .09, .07), '#252b24', [-.61, .8, .36]);
  return root;
}

export function createMilitaryPolice() {
  const root = new THREE.Group();
  part(root, box(.86, 1.05, .48), '#4c6346', [0, -.05, 0]);
  part(root, sphere(.56, .67, .42), '#d8a278', [0, 1.0, .04]);
  part(root, sphere(.65, .24, .5), '#e6e5d6', [0, 1.55, .02]);
  part(root, box(.84, .08, .58), '#d9d8cd', [0, 1.44, .03]);
  part(root, box(.34, .2, .07), '#b53b35', [.3, -.18, .28]);
  part(root, box(.28, .08, .04), '#f2e9d0', [.3, -.18, .33]);
  part(root, box(.13, .12, .05), '#1b2521', [.3, -.18, .36]);
  part(root, sphere(.06, .08, .04), '#faf0d7', [-.19, 1.1, .42]);
  part(root, sphere(.06, .08, .04), '#faf0d7', [.19, 1.1, .42]);
  part(root, sphere(.035, .05, .03), '#141712', [-.19, 1.09, .46]);
  part(root, sphere(.035, .05, .03), '#141712', [.19, 1.09, .46]);
  return root;
}

export function createPlayerBody() {
  const root = new THREE.Group();
  part(root, box(1.5, 1.2, .42), '#6a774c', [0, 0, 0]);
  part(root, box(.94, .92, .08), '#d7cda7', [0, -.08, .25]);
  part(root, box(.28, .32, .12), '#3f5340', [0, .49, .25]);
  part(root, sphere(.18, .14, .12), '#d4a078', [-.83, .2, .04]);
  part(root, sphere(.18, .14, .12), '#d4a078', [.83, .2, .04]);
  return root;
}
