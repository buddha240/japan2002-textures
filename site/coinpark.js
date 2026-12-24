// A coin parking lot: four bays, the little lock plate in each, the pay machine, a couple of cars already in.
import { THREE, Batch, litMat, signMat } from './common.js';
import { board } from './land.js';
import { makeCar, TYPES } from './cars.js';

export const FEE = 200;
const U = [-9, -3, 3, 9], // across the lot
  V = 13.5, // how far in from the street each bay's middle is
  white = [0.6, 0.6, 0.56];
let tex;

// put(x, z, a, fn) turns a batch to the lot's way round; at(u, v) is a spot in the lot
export function coinLot({ W, q, put, at, a, L, which }) {
  const B = at(0, 0);
  put(B.x, B.z, a, (b) => {
    // local x runs along the street, local -z goes back into the lot
    for (let i = 0; i <= 4; i++) b.box(-12 + i * 6, 0.17, -V, 0.1, 0.02, 6, white, 0.1);
    for (const u of U) {
      b.box(u, 0.22, -V - 2.8, 2.2, 0.14, 0.25, [0.45, 0.43, 0.38]);
      b.box(u, 0.17, -V + 0.4, 0.95, 0.03, 0.75, [0.1, 0.1, 0.11]);
    }
    b.box(0, 0.6, -22.6, 30, 1.2, 0.3, [0.28, 0.27, 0.24]);
    for (let x = -14.5; x <= 14.5; x += 1.2) b.box(x, 1.55, -22.6, 0.08, 0.7, 0.08, [0.3, 0.31, 0.33]);
    b.box(0, 1.9, -22.6, 30, 0.08, 0.1, [0.3, 0.31, 0.33]);
    // the pay machine under its little roof
    b.box(13, 0.85, -5, 0.8, 1.7, 0.6, [0.9, 0.62, 0.04], 0.25);
    b.box(13, 1.25, -4.68, 0.5, 0.3, 0.04, [0.5, 0.95, 0.7], 1.6);
    b.box(13, 1.95, -5, 1.2, 0.1, 1.0, [0.06, 0.06, 0.08]);
    b.box(-13.5, 2.4, -3, 0.2, 4.8, 0.2, [0.3, 0.31, 0.33]);
  });
  tex ||= signMat(board('P コインパーキング', `¥${FEE}  24H`, '#f2c21a', '#1a1a1e', 768, 256), 1.3);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.6), tex),
    p = at(-13.5, 2.9);
  sign.position.set(p.x, 4.6, p.z);
  sign.rotation.y = Math.atan2(at(0, 0).x - at(0, 10).x, at(0, 0).z - at(0, 10).z);
  W.add(sign);
  for (const u of [-7, 7]) {
    const c = at(u, 11);
    L.push({ p: [c.x, 3.6, c.z], c: [1.25, 1.2, 1.05], r: 8 });
  }
  const bays = U.map((u, i) => {
    const p = at(u, V),
      // the plate: a flap hinged in the ground that stands up under the car
      hinge = new THREE.Group(),
      o = new Batch(),
      h = at(u, V - 0.75);
    o.box(0, 0.02, -0.33, 0.8, 0.06, 0.66, [0.85, 0.6, 0.03], 0.2);
    hinge.add(o.mesh(litMat()));
    hinge.position.set(h.x, 0.18, h.z);
    hinge.rotation.order = 'YXZ';
    hinge.rotation.y = -a;
    W.add(hinge);
    return { x: p.x, z: p.z, h: a, hinge, up: 0, car: null };
  });
  // somebody else is already parked
  for (const i of which) {
    const n = ['kei', 'sedan', 'wagon'][i % 3],
      m = makeCar(n, TYPES[n].cols[(i + 1) % TYPES[n].cols.length]),
      bay = bays[i];
    m.g.position.set(bay.x, 0.155, bay.z);
    m.g.rotation.y = -bay.h;
    for (const s of m.shine) s.visible = false;
    W.add(m.g);
    bay.car = m;
    bay.up = 1;
    bay.hinge.rotation.x = 0.75;
  }
  return bays;
}

// the circles a moving car is kept out of, where somebody is parked
export const parked = (bays) =>
  bays
    .filter((b) => b.car)
    .flatMap((b) => [-1.1, 0, 1.1].map((d) => [b.x + Math.sin(b.h) * d, b.z - Math.cos(b.h) * d]));

export function plates(bays, dt, mine) {
  for (const b of bays) {
    b.up += Math.max(-dt * 2, Math.min(dt * 2, (b.car || mine === b ? 1 : 0) - b.up));
    b.hinge.rotation.x = b.up * 0.75;
  }
}
