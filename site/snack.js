// Snacks and drinks from the bag, taken in the car. V for a sip or a bite, B for something else.
// Nobody gets hungry and nothing runs out on its own: it is just there for the drive.
import { THREE, Batch, litMat } from './common.js';
import { GOODS, icon } from './goods.js';

const FULL = 4,
  DRINKS = ['coffee', 'black', 'soda', 'soup', 'lemon', 'milk', 'sport', 'cola', 'tea'],
  food = (id) => !!GOODS[id]?.[2];
export const isDrink = (id) => DRINKS.includes(id);
const choices = (S) => Object.keys(S.bag || {}).filter((id) => S.bag[id] > 0 && food(id));
const inHand = (S) => {
  const all = choices(S);
  return all.includes(S.hand) ? S.hand : (all[0] ?? null);
};
export const leftOf = (S, id) => S.open?.[id] ?? FULL;

export function snackSwap(G) {
  const S = G.save,
    all = choices(S);
  if (!all.length) return;
  S.hand = all[(all.indexOf(inHand(S)) + 1) % all.length];
  G.audio?.tick();
  G.store();
}
export function snackTake(G) {
  const S = G.save,
    id = inHand(S);
  if (G.sip && G.sip.t < 1) return;
  if (!id) return G.sub('', 'Nothing to eat or drink in the car. A vending machine or a kombini will fix that.', 3.5);
  S.hand = id;
  S.open ||= {};
  const left = leftOf(S, id) - 1;
  G.sip = { id, t: 0, left };
  if (isDrink(id)) G.audio?.sip();
  else G.audio?.bite();
  if (left > 0) S.open[id] = left;
  else {
    delete S.open[id];
    if (!--S.bag[id]) delete S.bag[id];
    S.empty = id;
    G.sub(
      '',
      `${GOODS[id][0]}: all gone. ${isDrink(id) ? 'The empty stays in the holder.' : 'The wrapper goes in the door pocket.'}`,
      3,
    );
  }
  G.store();
}

// ---- the little label on screen, and a picture of what's in your hand when the camera is outside
let chip, big, drawn, shown;
const art = (id, size) => {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  icon(id)(c.getContext('2d'));
  c.style.cssText = `width:${size}px;height:${size}px;image-rendering:pixelated`;
  return c;
};
export function snackTick(G, dt, driving, inside) {
  if (!chip) {
    chip = document.createElement('div');
    chip.id = 'snack';
    big = document.createElement('div');
    big.id = 'bite';
    document.body.append(chip, big);
  }
  if (G.sip) {
    G.sip.t += dt / 1.4;
    if (G.sip.t >= 1) G.sip = null;
  }
  const S = G.save,
    id = driving ? inHand(S) : null,
    what = id && `${id}|${leftOf(S, id)}|${S.bag[id]}|${G.padOn}`;
  if (what !== drawn) {
    drawn = what;
    chip.replaceChildren();
    if (id) {
      const left = leftOf(S, id);
      chip.append(
        art(id, 30),
        Object.assign(document.createElement('span'), {
          textContent: `${GOODS[id][0]}${S.bag[id] > 1 ? ` x${S.bag[id]}` : ''}  ${'●'.repeat(left)}${'○'.repeat(FULL - left)}`,
        }),
        Object.assign(document.createElement('b'), {
          textContent: G.padOn ? 'L3' : 'V',
          className: G.padOn ? 'btn' : 'key',
        }),
      );
    }
  }
  chip.hidden = !id;
  const s = driving && !inside ? G.sip : null;
  if (s && shown !== s) {
    shown = s;
    big.replaceChildren(art(s.id, 150));
  }
  big.hidden = !s;
  if (s) {
    const up = Math.sin(Math.PI * Math.min(1, s.t)) ** 0.5;
    big.style.transform = `translate(-50%, ${(1 - up) * 120}%) rotate(${isDrink(s.id) ? -38 * up : -8 * up}deg)`;
  }
}

// ---- and the real thing, seen from the driver's seat
const COL = {
  coffee: [0.35, 0.18, 0.08],
  black: [0.06, 0.06, 0.07],
  soda: [0.1, 0.55, 0.3],
  soup: [0.85, 0.65, 0.1],
  lemon: [0.9, 0.8, 0.15],
  milk: [0.7, 0.55, 0.35],
  cola: [0.75, 0.06, 0.08],
  sport: [0.55, 0.7, 0.85],
  tea: [0.55, 0.32, 0.1],
  sando: [0.9, 0.85, 0.72],
  chicken: [0.72, 0.42, 0.12],
  nikuman: [0.92, 0.88, 0.8],
  curry: [0.66, 0.36, 0.1],
  melon: [0.85, 0.72, 0.36],
  noodles: [0.9, 0.87, 0.8],
  pudding: [0.92, 0.75, 0.3],
  ice: [0.4, 0.72, 0.9],
  chips: [0.15, 0.48, 0.28],
};
let mat;
const made = new Map();
function model(id) {
  if (made.has(id)) return made.get(id);
  mat ||= litMat(undefined, 0.75, 0.004, 0);
  const q = new Batch(),
    c = COL[id] || [0.8, 0.8, 0.8],
    M = new THREE.Matrix4(),
    add = (geo, y, col, m, e = 0.12) => q.add(geo, (m || M.identity()).clone().setPosition(0, y, 0), col, e),
    cyl = (r0, r1, h, y, col, n = 12) => add(new THREE.CylinderGeometry(r0, r1, h, n), y, col);
  if (id === 'sport' || id === 'tea') {
    cyl(0.032, 0.032, 0.13, 0.065, c);
    cyl(0.033, 0.033, 0.04, 0.062, [0.85, 0.85, 0.8]);
    cyl(0.014, 0.032, 0.035, 0.147, c);
    cyl(0.015, 0.015, 0.016, 0.172, [0.9, 0.9, 0.9]);
  } else if (isDrink(id)) {
    cyl(0.031, 0.031, 0.105, 0.052, c);
    cyl(0.0315, 0.0315, 0.028, 0.055, [0.88, 0.86, 0.75]);
    cyl(0.027, 0.031, 0.01, 0.109, [0.7, 0.72, 0.75]);
  } else if (id === 'salmon' || id === 'tuna') {
    add(
      new THREE.CylinderGeometry(0.062, 0.062, 0.036, 3),
      0.052,
      [0.92, 0.92, 0.88],
      new THREE.Matrix4().makeRotationX(Math.PI / 2),
    );
    q.box(0, 0.033, 0, 0.05, 0.042, 0.04, [0.03, 0.07, 0.05], 0.1);
  } else if (id === 'sando') {
    add(new THREE.CylinderGeometry(0.065, 0.065, 0.04, 3), 0.05, c, new THREE.Matrix4().makeRotationX(Math.PI / 2));
    q.box(0, 0.035, 0, 0.09, 0.012, 0.042, [0.95, 0.72, 0.15], 0.12);
  } else if (id === 'noodles') (cyl(0.052, 0.038, 0.1, 0.05, c), cyl(0.053, 0.051, 0.03, 0.06, [0.75, 0.1, 0.08]));
  else if (id === 'pudding') (cyl(0.03, 0.045, 0.055, 0.028, c), cyl(0.03, 0.03, 0.012, 0.06, [0.4, 0.18, 0.05]));
  else if (id === 'ice') {
    q.box(0, 0.1, 0, 0.05, 0.1, 0.022, c, 0.2);
    q.box(0, 0.03, 0, 0.013, 0.05, 0.008, [0.75, 0.6, 0.4], 0.1);
  } else if (id === 'chips') q.box(0, 0.07, 0, 0.09, 0.13, 0.035, c, 0.12);
  else add(new THREE.SphereGeometry(0.047, 10, 8), 0.04, c, new THREE.Matrix4().makeScale(1.1, 0.72, 1));
  const m = q.mesh(mat);
  made.set(id, m);
  return m;
}
let hold, ring, fingers, have;
export function snackCockpit(parent, G) {
  if (!hold) {
    hold = new THREE.Group();
    const q = new Batch();
    mat ||= litMat(undefined, 0.75, 0.004, 0);
    for (const [x, y, z, w, h, d] of [
      [-0.028, 0.01, 0.022, 0.024, 0.075, 0.02],
      [0.022, 0.03, -0.032, 0.022, 0.018, 0.03],
      [0.022, 0.006, -0.032, 0.022, 0.018, 0.03],
      [0.05, -0.01, 0.01, 0.045, 0.06, 0.055],
    ])
      q.box(x, y + 0.02, z, w, h, d, [0.72, 0.48, 0.34], 0.08);
    q.box(0.11, -0.05, 0.06, 0.09, 0.07, 0.14, [0.1, 0.11, 0.14], 0.05);
    fingers = q.mesh(mat);
    const r = new Batch();
    r.box(0, 0, 0, 0.085, 0.012, 0.085, [0.03, 0.03, 0.035]);
    ring = r.mesh(mat);
    hold.add(fingers);
  }
  hold.scale.setScalar(0.8);
  if (hold.parent !== parent) parent.add(hold, ring);
  const S = G.save,
    s = G.sip,
    id = s?.id || (isDrink(S.hand) && S.open?.[S.hand] ? S.hand : S.empty && isDrink(S.empty) ? S.empty : null);
  // a drink that's been opened waits in the holder clipped to the air vent
  ring.position.set(0.05, 0.855, -0.54);
  ring.visible = !!id && isDrink(id);
  hold.visible = !!id;
  fingers.visible = !!s;
  if (!id) return;
  if (have?.id !== id) {
    if (have) hold.remove(have.m);
    have = { id, m: model(id) };
    hold.add(have.m);
  }
  const up = s ? Math.sin(Math.PI * Math.min(1, s.t)) ** 0.6 : 0;
  hold.position.set(0.05 + 0.24 * up, 0.862 + 0.125 * up, -0.54 + 0.34 * up);
  hold.rotation.set(isDrink(id) ? 0.75 * up : 0.15 * up, 0, -0.25 * up);
  have.m.scale.y = isDrink(id) || !s ? 1 : 0.4 + (0.6 * (s.left + 1)) / FULL;
}
