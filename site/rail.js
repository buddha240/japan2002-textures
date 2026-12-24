// A level crossing on the way: striped barriers, two red lamps taking turns, the bell, and the little local going by.
import { THREE, Batch, litMat } from './common.js';

const LONG = 13.5; // seconds from the first ding to the arms being back up
const yellow = [0.75, 0.5, 0.02],
  black = [0.02, 0.02, 0.022],
  steel = [0.3, 0.31, 0.33];

// three short cream and green carriages, long axis along x
function local() {
  const b = new Batch();
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 13.4;
    b.box(x, 2.1, 0, 13, 2.6, 2.7, [0.62, 0.55, 0.36], 0.12);
    b.box(x, 1.25, 0, 13.04, 0.45, 2.74, [0.03, 0.2, 0.09], 0.2);
    b.box(x, 3.5, 0, 12.4, 0.25, 2.3, [0.2, 0.2, 0.21]);
    b.box(x, 0.55, 0, 11.5, 0.6, 2.2, black);
    for (let j = -5; j <= 5; j += 1.45) b.box(x + j, 2.45, 0, 1.0, 0.85, 2.76, [1.0, 0.85, 0.55], 1.1);
  }
  return b.mesh(litMat());
}

// build one at distance c along the road. `put` turns a batch to face the road, `at` finds points
export function railway({ q, group, at, put, strip, c, lamp, bulb }) {
  const p = at(c),
    side = new THREE.Group();
  side.position.set(p.x, 0, p.z);
  side.rotation.y = -p.h;
  group.add(side);
  // ballast, sleepers and rails going off both ways
  const b = new Batch();
  b.box(0, 0.02, 0, 90, 0.02, 3.4, [0.11, 0.09, 0.075]);
  for (let x = -44; x <= 44; x += 0.9) if (Math.abs(x) > 4) b.box(x, 0.05, 0, 0.25, 0.04, 2.4, [0.08, 0.05, 0.03]);
  for (const z of [-0.72, 0.72]) b.box(0, 0.09, z, 90, 0.06, 0.09, [0.34, 0.33, 0.33]);
  b.box(0, 0.045, 0, 8.4, 0.05, 3.0, [0.1, 0.1, 0.105]);
  side.add(b.mesh(litMat()));
  for (const z of [-5, 5])
    strip(c + z - 0.2, c + z + 0.2, z < 0 ? -4 : 0, z < 0 ? 0 : 4, 0.022, 0.022, [0.6, 0.6, 0.57], 0.08);

  const reds = [],
    arms = [];
  for (const [z, x] of [
    [-4, -4.4],
    [4, 4.4],
  ]) {
    const s = new Batch();
    for (let i = 0; i < 8; i++) s.box(x * 1.08, 0.2 + i * 0.4, z, 0.14, 0.4, 0.14, i % 2 ? black : yellow, 0.1);
    for (const r of [-0.7, 0.7]) {
      s.beam([x * 1.08 - 0.45, 3.45 - r * 0.35, z], [x * 1.08 + 0.45, 3.45 + r * 0.35, z], 0.14, yellow, 0.2);
    }
    s.box(x * 1.08, 2.55, z, 0.9, 0.34, 0.1, black);
    side.add(s.mesh(litMat()));
    for (const dx of [-0.27, 0.27]) {
      const m = new THREE.Mesh(bulb, new THREE.MeshBasicMaterial({ color: '#ff2a18', fog: false }));
      m.position.set(x * 1.08 + dx, 2.55, z + Math.sign(z) * 0.1);
      m.visible = false;
      side.add(m);
      reds.push(m);
    }
    // the arm, hinged at the post
    const a = new THREE.Group(),
      o = new Batch(),
      dir = -Math.sign(x);
    for (let i = 0; i < 8; i++) o.box(dir * (0.28 + i * 0.52), 0, 0, 0.52, 0.11, 0.08, i % 2 ? black : yellow, 0.3);
    a.add(o.mesh(litMat()));
    a.position.set(x, 1.05, z + Math.sign(z) * 0.12);
    a.rotation.z = dir * 1.45;
    a.userData.dir = dir;
    side.add(a);
    arms.push(a);
  }
  const train = local();
  train.visible = false;
  side.add(train);
  lamp(c - 4, -4.6, 3.6, [0.9, 0.55, 0.3], 8, 0);
  return { d: c, side, reds, arms, train };
}

// who has a train due: decided once per crossing as you come up to it
export function crossings() {
  const state = new Map();
  return {
    closed: (d) => {
      const q = state.get(d);
      return !!q && q.on && q.t < LONG - 1;
    },
    reset: () => state.clear(),
    // returns how loud the bell and the train are
    step(dt, s, list, odds = 0.6) {
      let bell = 0,
        train = 0;
      for (const d of list) {
        const gap = d - s;
        if (!state.has(d) && gap > 40 && gap < 130)
          state.set(d, { on: Math.random() < odds, t: 0, way: Math.random() < 0.5 ? -1 : 1 });
        const q = state.get(d);
        if (!q?.on || q.t >= LONG) continue;
        q.t += dt;
        const near = Math.max(0, 1 - Math.abs(gap) / 120);
        if (q.t < LONG - 1.5) bell = Math.max(bell, near);
        if (q.t > 3.5 && q.t < 11) train = Math.max(train, near);
      }
      return { bell, train };
    },
    draw(j, t) {
      const q = state.get(j.d),
        k = q?.on && q.t < LONG ? q.t : null;
      const down = k == null ? 0 : Math.max(0, Math.min(1, (k - 1) / 2, (LONG - k) / 1.5));
      for (const a of j.arms) a.rotation.z = a.userData.dir * (1 - down) * 1.45;
      j.reds.forEach((m, i) => (m.visible = k != null && k < LONG - 1 && Math.floor(t * 2.2) % 2 === i % 2));
      j.train.visible = k != null && k > 3.5 && k < 11;
      if (j.train.visible) j.train.position.x = q.way * (-66 + ((k - 3.5) / 7.5) * 132);
    },
  };
}
