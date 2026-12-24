// The night express on its viaduct beside the open stretches: a long white nose, a teal and orange stripe. Made up.
import { THREE, Batch, litMat } from './common.js';

export const RAIL = 26, // how far to the right of the road
  DECK = 5.2,
  CAR = 16.5;
export const railed = (k) => k === 'fields' || k === 'freeway';
const con = [0.2, 0.2, 0.195],
  under = [0.11, 0.11, 0.11];

// one length of viaduct, d to e along the road
export function viaduct(q, road, P, d, e) {
  const a = RAIL - 3,
    b = RAIL + 3;
  q.quad(P(d, a, DECK), P(e, a, DECK), P(e, b, DECK), P(d, b, DECK), under);
  q.quad(P(d, a, DECK - 1), P(e, a, DECK - 1), P(e, a, DECK + 0.9), P(d, a, DECK + 0.9), con);
  q.quad(P(d, b, DECK - 1), P(e, b, DECK - 1), P(e, b, DECK + 0.9), P(d, b, DECK + 0.9), con);
  q.quad(P(d, a, DECK - 1), P(e, a, DECK - 1), P(e, b, DECK - 1), P(d, b, DECK - 1), under);
  // the rails, and a pillar now and then
  for (const u of [-0.75, 0.75])
    q.beam(P(d, RAIL + u, DECK + 0.08), P(e, RAIL + u, DECK + 0.08), 0.1, [0.3, 0.3, 0.32]);
  if (d % 20 < 10) {
    const p = road.at(d, RAIL);
    q.turn(p.x, 0, p.z, p.h, (B) => B.box(0, (DECK - 8) / 2, 0, 2.2, DECK + 6, 1.6, con));
  }
  // a mast for the wires
  if (d % 50 < 10) {
    const p = road.at(d, b - 0.2);
    q.turn(p.x, 0, p.z, p.h, (B) => {
      B.box(0, DECK + 3, 0, 0.14, 6, 0.14, under);
      B.box(-1.5, DECK + 5.7, 0, 3.0, 0.1, 0.1, under);
    });
  }
}

// one carriage, facing -z. `nose` draws the long front instead of a flat end
function carriage(nose) {
  const b = new Batch(),
    white = [0.66, 0.68, 0.66],
    teal = [0.02, 0.28, 0.3],
    orange = [0.85, 0.3, 0.02],
    glass = [0.95, 0.85, 0.6],
    dark = [0.04, 0.045, 0.055];
  const half = (CAR - 0.5) / 2,
    front = nose ? -half + 6 : -half,
    mid = (front + half) / 2,
    len = half - front;
  b.box(0, 1.95, mid, 3.0, 2.7, len, white, 0.1);
  b.box(0, 3.4, mid, 2.5, 0.2, len, white, 0.05);
  b.box(0, 0.35, mid, 2.7, 0.55, len - 0.5, dark);
  for (const x of [-1.51, 1.51]) {
    b.box(x, 1.45, mid, 0.02, 0.28, len, teal, 0.3);
    b.box(x, 1.2, mid, 0.02, 0.1, len, orange, 0.4);
    for (let z = front + 0.9; z < half - 0.6; z += 1.15) b.box(x, 2.3, z, 0.03, 0.6, 0.75, glass, 1.1);
  }
  if (nose) {
    // five slices, each lower and narrower than the last, then the driver's screen and the lamps
    const slice = (i) => {
      const f = i / 5;
      return { z: front - f * 6, w: 1.5 - 1.05 * f * f, top: 3.3 - 2.5 * Math.sin((f * Math.PI) / 2), low: 0.6 };
    };
    for (let i = 0; i < 5; i++) {
      const p = slice(i),
        n = slice(i + 1);
      b.quad([-p.w, p.top, p.z], [p.w, p.top, p.z], [n.w, n.top, n.z], [-n.w, n.top, n.z], white, 0.14);
      for (const s of [-1, 1]) {
        b.quad([s * p.w, p.low, p.z], [s * n.w, n.low, n.z], [s * n.w, n.top, n.z], [s * p.w, p.top, p.z], white, 0.1);
        b.beam(
          [s * (p.w + 0.01), Math.min(1.45, p.top - 0.1), p.z],
          [s * (n.w + 0.01), Math.min(1.45, n.top - 0.1), n.z],
          0.16,
          teal,
        );
      }
    }
    b.quad(
      [-0.8, 2.98, front - 0.95],
      [0.8, 2.98, front - 0.95],
      [0.68, 2.4, front - 2.3],
      [-0.68, 2.4, front - 2.3],
      dark,
    );
    const tip = front - 6;
    b.box(0, 0.7, tip, 0.9, 0.22, 0.06, dark);
    for (const x of [-0.3, 0.3]) b.box(x, 0.95, tip + 0.25, 0.2, 0.12, 0.08, [1.0, 0.96, 0.85], 3);
  }
  return b.mesh(litMat());
}

// head car, five in the middle, and another nose pointing back
export function makeTrain() {
  const group = new THREE.Group(),
    cars = Array.from({ length: 7 }, (_, i) => {
      const g = new THREE.Group(),
        m = carriage(i === 0 || i === 6);
      if (i === 6) m.rotation.y = Math.PI;
      g.add(m);
      group.add(g);
      return g;
    });
  group.visible = false;
  const t = { group, on: false, d: 0, v: 0, dir: 1, next: 9, near: 0 };
  // s and sp: where you are and how fast. Runs now and then, either your way or against you
  t.step = (dt, road, s, sp) => {
    t.near = 0;
    if (!t.on) {
      if (!railed(road.zone(s)) || !railed(road.zone(s + 250))) return;
      t.next -= dt;
      if (t.next > 0) return;
      t.dir = Math.random() < 0.55 ? 1 : -1;
      t.d = t.dir > 0 ? s - 90 : s + 420;
      t.v = t.dir > 0 ? sp + 24 : 46;
      t.on = group.visible = true;
    }
    t.d += t.v * t.dir * dt;
    const tail = t.d - t.dir * CAR * 6;
    if ((t.dir > 0 && tail > s + 450) || (t.dir < 0 && tail < s - 150)) {
      t.on = group.visible = false;
      t.next = 45 + Math.random() * 70;
      return;
    }
    cars.forEach((g, i) => {
      const d = t.d - t.dir * CAR * i;
      g.visible = d > 0 && d < road.len + 500 && d > s - 200 && d < s + 600 && railed(road.zone(d));
      if (!g.visible) return;
      const p = road.at(d, RAIL);
      g.position.set(p.x, DECK + 0.1, p.z);
      g.rotation.y = -p.h + (t.dir > 0 ? 0 : Math.PI);
      t.near = Math.max(t.near, 1 - Math.abs(d - s) / 130);
    });
  };
  return t;
}
