// The things a night out is made of: stalls, vans, stools, toolboxes, a dog. Everything is boxes.
import { THREE, Batch, litMat, signMat, sodium } from './common.js';
import { board } from './land.js';
export const C = {
  wood: [0.3, 0.17, 0.08],
  dark: [0.07, 0.07, 0.08],
  steel: [0.3, 0.31, 0.32],
  white: [0.6, 0.59, 0.55],
  red: [0.55, 0.05, 0.04],
  navy: [0.03, 0.06, 0.18],
  green: [0.05, 0.22, 0.1],
  straw: [0.45, 0.33, 0.12],
  orange: [0.75, 0.28, 0.02],
  blue: [0.05, 0.14, 0.45],
  con: [0.24, 0.235, 0.225],
  yellow: [0.7, 0.45, 0.03],
};
// k collects a place: q lit boxes, W the group, L lamps that light things, lamp glowing points, solid [x0,x1,z0,z1]
export function sign(k, jp, en, x, y, z, w, h, ry = 0, bg = '#b3201c', fg = '#fff6e0', style = 'plain') {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    signMat(board(jp, en, bg, fg, Math.max(64, Math.round((256 * w) / h)), 256, style), 1.25),
  );
  m.position.set(x, y, z);
  m.rotation.y = ry;
  k.W.add(m);
  return m;
}
const TYRE = new THREE.TorusGeometry(0.21, 0.108, 8, 16);
export function lantern(k, x, y, z) {
  k.q.ball(x, y, z, 0.17, 0.21, 0.17, [0.9, 0.12, 0.05], 1.6);
  for (const d of [-0.2, 0.2]) k.q.post(x, y + d, z, 0.09, 0.045, C.dark);
  k.lamp.push({ p: [x, y, z], c: [1.2, 0.25, 0.08], s: 1.6 });
  k.L.push({ p: [x, y, z + 0.3], c: [1.1, 0.35, 0.15], r: 2.4 });
}
export function bulbs(k, x0, x1, y, z) {
  for (let x = x0; x <= x1; x += 0.7) {
    k.q.box(x, y - 0.04, z, 0.07, 0.09, 0.07, [1, 0.75, 0.4], 2.4);
    k.lamp.push({ p: [x, y - 0.04, z], c: [0.9, 0.6, 0.28], s: 0.55 });
  }
  k.q.beam([x0, y + 0.02, z], [x1, y + 0.02, z], 0.02, C.dark);
}
// a stall with a striped roof, facing +z
export function stall(k, x, z, jp, en, col = C.red, w = 2.6) {
  const q = k.q;
  q.box(x, 0.5, z, w, 1.0, 0.9, C.wood);
  q.box(x, 1.03, z + 0.05, w + 0.15, 0.06, 1.05, [0.38, 0.24, 0.12]);
  for (const a of [-1, 1]) for (const b of [-0.45, 0.4]) q.box(x + (a * w) / 2, 1.3, z + b, 0.07, 2.6, 0.07, C.steel);
  for (let i = 0; i < 7; i++)
    q.box(x - w / 2 + ((i + 0.5) * w) / 7, 2.62, z + 0.05, w / 7, 0.07, 1.35, i % 2 ? C.white : col, 0.06);
  sign(k, jp, en, x, 2.3, z + 0.7, w - 0.2, 0.5);
  lantern(k, x - w / 2 - 0.05, 2.1, z + 0.6);
  k.L.push({ p: [x, 2.1, z + 0.5], c: [1.1, 0.85, 0.5], r: 3.2 });
  k.solid(x - w / 2, x + w / 2, z - 0.5, z + 0.55);
}
// a kei truck with a counter off the side, or a little van with a hatch up; both face +z
export function van(k, x, z, jp, en, body = C.white, trim = C.red) {
  const q = k.q;
  q.box(x - 1.25, 1.0, z, 1.1, 1.3, 1.45, body);
  q.box(x - 1.32, 1.35, z, 1.0, 0.5, 1.47, [0.02, 0.025, 0.035]);
  q.box(x + 0.4, 0.62, z, 2.2, 0.55, 1.45, body);
  for (const a of [-1.3, 0.95]) for (const b of [-0.7, 0.7]) q.box(x + a, 0.28, z + b, 0.55, 0.55, 0.2, C.dark);
  for (const a of [-0.65, 1.45]) for (const b of [-0.68, 0.68]) q.box(x + a, 1.65, z + b, 0.07, 1.5, 0.07, C.wood);
  q.box(x + 0.4, 2.45, z, 2.35, 0.14, 1.65, trim, 0.05);
  q.box(x + 0.4, 1.05, z + 0.78, 2.15, 0.08, 0.35, C.wood);
  for (let i = 0; i < 4; i++) q.box(x - 0.2 + i * 0.4, 1.14, z + 0.5, 0.24, 0.1, 0.24, [0.5, 0.35, 0.15], 0.1);
  q.box(x + 0.9, 1.2, z, 0.5, 0.45, 0.5, C.steel);
  sign(k, jp, en, x + 0.4, 2.12, z + 0.84, 2.0, 0.45, 0, '#f1ead8', '#a4231b');
  lantern(k, x + 1.6, 1.9, z + 0.8);
  k.L.push({ p: [x + 0.4, 2.2, z + 0.7], c: [1.2, 0.9, 0.55], r: 3.5 });
  k.solid(x - 1.85, x + 1.55, z - 0.8, z + 0.95);
}
export function vending(k, x, z, hue, tex) {
  k.q.box(x, 0.95, z - 0.4, 1.15, 1.9, 0.75, [0.25, 0.25, 0.27]);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.85), signMat(tex(hue), 1.4));
  m.position.set(x, 0.95, z);
  k.W.add(m);
  k.L.push({ p: [x, 1.2, z + 0.7], c: [0.7, 0.8, 0.95], r: 2.0 });
  k.solid(x - 0.6, x + 0.6, z - 0.8, z + 0.05);
}
export function table(k, x, z, w = 1.2, d = 0.8, h = 0.72) {
  k.q.box(x, h, z, w, 0.05, d, C.wood);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) k.q.box(x + a * (w / 2 - 0.08), h / 2, z + b * (d / 2 - 0.08), 0.05, h, 0.05, C.steel);
  k.solid(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
}
export function stool(k, x, z, col = C.wood) {
  k.q.post(x, 0.45, z, 0.19, 0.06, col, 0, 0.19, 16);
  for (const a of [-0.12, 0.12])
    for (const b of [-0.12, 0.12]) k.q.box(x + a, 0.22, z + b, 0.035, 0.44, 0.035, C.steel);
}
export function crate(k, x, z, col = C.wood, y = 0) {
  k.q.box(x, y + 0.2, z, 0.55, 0.4, 0.45, col);
  k.q.box(x, y + 0.2, z + 0.23, 0.45, 0.08, 0.01, C.dark);
}
export function tires(k, x, z, n = 4) {
  for (let i = 0; i < n; i++) {
    k.q.add(TYRE, new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(x, 0.11 + i * 0.22, z), C.dark);
  }
  k.solid(x - 0.32, x + 0.32, z - 0.32, z + 0.32);
}
export function toolbox(k, x, z) {
  k.q.box(x, 0.16, z, 0.6, 0.3, 0.28, C.red);
  k.q.beam([x - 0.2, 0.36, z], [x + 0.2, 0.36, z], 0.03, C.steel);
  for (let i = 0; i < 4; i++) k.q.box(x + 0.5 + i * 0.12, 0.01, z + 0.1 * (i % 2), 0.04, 0.02, 0.3, C.steel);
}
export function jack(k, x, z) {
  k.q.box(x, 0.08, z, 0.32, 0.14, 0.6, C.blue);
  k.q.beam([x, 0.12, z - 0.2], [x, 0.3, z + 0.2], 0.06, C.steel);
  k.q.beam([x, 0.12, z + 0.25], [x, 0.75, z + 0.85], 0.04, C.dark);
}
export function cone(k, x, z) {
  k.q.box(x, 0.02, z, 0.34, 0.04, 0.34, C.orange);
  for (let i = 0; i < 4; i++)
    k.q.post(x, 0.1 + i * 0.13, z, 0.13 - i * 0.027, 0.13, i === 2 ? C.white : C.orange, 0.04, 0.103 - i * 0.027);
}
export function lampPost(k, x, z, h = 6) {
  k.q.box(x, h / 2, z, 0.16, h, 0.16, C.steel);
  k.q.box(x, h, z + 0.35, 0.3, 0.12, 0.8, C.steel);
  k.q.box(x, h - 0.09, z + 0.6, 0.24, 0.05, 0.34, [1, 0.46, 0.03], 6);
  k.lamp.push({ p: [x, h - 0.2, z + 0.6], c: sodium(1.0), s: 3.5 });
  k.L.push({ p: [x, h - 1.2, z + 0.8], c: sodium(2.3), r: 9 });
  k.solid(x - 0.1, x + 0.1, z - 0.1, z + 0.1);
}
export function ground(k, x0, x1, z0, z1, col = [0.14, 0.14, 0.145], step = 5, r = k.r) {
  for (let x = x0; x < x1; x += step)
    for (let z = z0; z < z1; z += step) {
      const m = 0.9 + r() * 0.18,
        d = col.map((v) => v * m),
        a = Math.min(x + step, x1),
        b = Math.min(z + step, z1);
      k.q.quad([x, 0, b], [a, 0, b], [a, 0, z], [x, 0, z], d);
    }
}
// the white dog. It wags, looks up, and pads after you for a bit
export function dog() {
  const g = new THREE.Group(),
    q = new Batch(),
    w = [0.66, 0.64, 0.58],
    tail = new THREE.Group(),
    t = new Batch();
  q.box(0, 0.36, 0, 0.26, 0.24, 0.52, w);
  q.box(0, 0.54, -0.3, 0.22, 0.2, 0.22, w);
  q.box(0, 0.5, -0.45, 0.11, 0.09, 0.12, w);
  q.box(0, 0.52, -0.515, 0.05, 0.04, 0.02, C.dark);
  for (const x of [-0.06, 0.06]) q.box(x, 0.57, -0.415, 0.025, 0.025, 0.012, C.dark);
  for (const x of [-0.09, 0.09]) q.box(x, 0.67, -0.26, 0.06, 0.1, 0.04, [0.6, 0.45, 0.3]);
  for (const x of [-0.09, 0.09]) for (const z of [-0.2, 0.2]) q.box(x, 0.12, z, 0.07, 0.25, 0.07, w);
  q.box(0, 0.45, -0.19, 0.28, 0.05, 0.06, C.red);
  g.add(q.mesh(litMat()));
  t.box(0, 0.1, 0.03, 0.07, 0.22, 0.07, w);
  tail.add(t.mesh(litMat()));
  tail.position.set(0, 0.45, 0.26);
  tail.rotation.x = 0.5;
  g.add(tail);
  g.traverse((o) => {
    o.frustumCulled = false;
  });
  return { g, tail };
}
// something on somebody's head: animal ears, or a red hat with a white bobble
export function hat(p, kind, col) {
  const q = new Batch();
  if (kind === 'ears') {
    for (const x of [-0.075, 0.075]) q.box(x, 1.71, 0, 0.07, 0.09, 0.04, col);
    q.box(0, 1.655, 0.005, 0.22, 0.05, 0.2, col);
  } else {
    q.box(0, 1.66, 0, 0.24, 0.07, 0.23, C.white);
    q.box(0, 1.73, 0.01, 0.17, 0.08, 0.17, col);
    q.box(0, 1.8, 0.04, 0.09, 0.07, 0.09, col);
    q.box(0, 1.85, 0.07, 0.07, 0.07, 0.07, C.white);
  }
  const m = q.mesh(litMat());
  m.frustumCulled = false;
  p.g.add(m);
}
