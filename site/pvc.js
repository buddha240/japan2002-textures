// The PVC ring meet: a little borrowed front-wheel-drive kei car with drain pipe over the back tyres.
// Slippery on purpose. No judges, no timer, nothing gets damaged
import { THREE, Batch, litMat } from './common.js';
import { VENUES } from './places.js';
import { makePerson, extra } from './people.js';

export const RING_TUNE = { a: 4.4, top: 22, slide: 1.05, yaw: 1.35, angle: 0.95, loose: 40, spin: 2.2, pvc: true };
export const RING_COLS = [
  [0.62, 0.6, 0.55],
  [0.55, 0.08, 0.06],
  [0.08, 0.2, 0.5],
  [0.75, 0.52, 0.05],
  [0.1, 0.36, 0.22],
];

// two of the drift tracks host it each night, and it changes
export function hosting(id, S) {
  const ids = Object.keys(VENUES).filter((k) => !VENUES[k].open);
  let h = 2166136261;
  for (const c of `${new Date().toDateString()}/${S?.night || 0}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const a = h % ids.length,
    b = (a + 1 + ((h >>> 8) % (ids.length - 1))) % ids.length;
  return id === ids[a] || id === ids[b];
}

const PIPE = [0.66, 0.66, 0.62];
let rings;
const hoop = (b, m, r, w) => {
  const at = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z),
    side = new THREE.Matrix4().makeRotationZ(Math.PI / 2),
    face = new THREE.Matrix4().makeRotationY(Math.PI / 2);
  b.add(new THREE.CylinderGeometry(r, r, w, 24, 1, true), m.clone().multiply(side), PIPE, 0.14);
  for (const x of [-w / 2, w / 2])
    b.add(
      new THREE.TorusGeometry(r - 0.014, 0.018, 6, 24),
      m
        .clone()
        .multiply(at(x, 0, 0))
        .multiply(face),
      PIPE,
      0.2,
    );
};

// pipe over the back tyres
export function ringUp(car, r) {
  if (!rings) {
    const b = new Batch();
    hoop(b, new THREE.Matrix4(), r + 0.022, 0.25);
    rings = b.mesh(litMat(undefined, 1, 0.004, 0));
  }
  for (const [w] of car.wheels.slice(2, 4)) w.add(new THREE.Mesh(rings.geometry, rings.material));
  return car;
}

function banner() {
  const cv = Object.assign(document.createElement('canvas'), { width: 512, height: 128 }),
    c = cv.getContext('2d');
  c.fillStyle = '#e8e2d0';
  c.fillRect(0, 0, 512, 128);
  c.fillStyle = '#b4332a';
  c.textAlign = 'center';
  c.font = '900 62px sans-serif';
  c.fillText('塩ビナイト', 256, 68);
  c.fillStyle = '#1c2a44';
  c.font = '700 30px sans-serif';
  c.fillText('PIPE NIGHT ・ come slide', 256, 112);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 1.1),
    new THREE.MeshBasicMaterial({ map: t, color: 0xb8b8b8, side: THREE.DoubleSide }),
  );
}

// cones round the corners, the spare pipe, a banner, and people who just came to watch
export function dressUp(T, kart) {
  const b = new Batch(),
    things = [],
    folk = [];
  for (let i = 4; !kart && i < T.N; i += 6) {
    const k = T.roll[i];
    if (Math.abs(k) < 0.012) continue;
    const o = T.at(i),
      p = T.pt(o, Math.sign(k) * (o.w - 0.35));
    const up = (y) => new THREE.Matrix4().makeTranslation(p[0], p[1] + y, p[2]);
    b.add(new THREE.ConeGeometry(0.17, 0.55, 8), up(0.3), [0.75, 0.2, 0.03], 0.18);
    b.add(new THREE.BoxGeometry(0.42, 0.05, 0.42), up(0.03), [0.05, 0.05, 0.05], 0);
    b.add(new THREE.CylinderGeometry(0.09, 0.11, 0.09, 8), up(0.32), [0.7, 0.7, 0.66], 0.3);
  }
  const spot = (i, off) => {
    const o = T.at((i + T.N) % T.N),
      p = T.pt(o, o.w + off);
    return { x: p[0], y: p[1], z: p[2], h: o.h };
  };
  const pile = spot(T.N - 5, 1.8);
  for (let i = 0; !kart && i < 9; i++) {
    const s = i % 3,
      m = new THREE.Matrix4().makeTranslation(
        pile.x + s * 0.02,
        pile.y + 0.13 + Math.floor(i / 3) * 0.26,
        pile.z + s * 0.7,
      );
    hoop(b, m.multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)), 0.3, 0.24);
  }
  const mesh = b.mesh(litMat(undefined, 1, 0.004, 0));
  things.push(mesh);
  const sign = banner(),
    at = spot(T.N - 13, 3.6);
  sign.position.set(at.x, at.y + 2.3, at.z);
  sign.rotation.y = -at.h + Math.PI / 2;
  if (!kart) things.push(sign);
  for (const [i, off, pose, who] of [
    [-19, 2.0, 'can', 1],
    [-21, 2.6, 'hips', 2],
    [-32, 2.2, 'pockets', 5],
    [-41, 2.4, 'crossed', 7],
    [-43, 2.2, 'can', 9],
  ]) {
    const q = spot(T.N + i, off),
      m = makePerson({ ...extra(who), smoke: 0 }).at(q.x, q.z, q.h - Math.PI / 2, pose);
    m.y = q.y;
    things.push(m.g);
    folk.push(m);
  }
  return { things, folk, spot };
}
