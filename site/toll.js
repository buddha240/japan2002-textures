// An expressway toll gate: the booth, the lifting arm, and somebody who says thank you like they mean it.
import { THREE, Batch, litMat, signMat } from './common.js';
import { board } from './land.js';
import { makePerson, extra } from './people.js';

const steel = [0.3, 0.31, 0.33],
  cream = [0.55, 0.53, 0.45],
  green = [0.03, 0.22, 0.1],
  dark = [0.05, 0.05, 0.06],
  signs = {};
const face = (jp, en, bg) => (signs[jp] ||= signMat(board(jp, en, bg, '#ffffff', 512, 128), 1.2));

// booth: how far right of the road's middle its centre is; from, to: what the roof covers
export function tollGate({ group, at, d, booth, from, to, kind, posts = [] }) {
  const p = at(d, 0),
    g = new THREE.Group();
  g.position.set(p.x, 0, p.z);
  g.rotation.y = -p.h;
  group.add(g);
  const b = new Batch(),
    mid = (from + to) / 2,
    w = to - from;
  b.box(mid, 5.3, 0, w, 0.5, 5.4, cream, 0.1);
  b.box(mid, 5.0, 2.75, w, 0.4, 0.1, green, 0.25);
  for (let x = from + 1; x < to; x += 3) b.box(x, 5.02, 0, 0.6, 0.06, 1.6, [1.0, 0.95, 0.8], 2.2);
  for (const x of [from + 0.2, to - 0.2]) b.box(x, 2.6, 0, 0.3, 5.2, 0.3, steel);
  // the island and the booth on it
  b.box(booth, 0.14, 0, 1.3, 0.28, 8, [0.4, 0.38, 0.3]);
  for (let z = 4.2; z <= 5.4; z += 0.4) b.box(booth, 0.14, z, 1.3, 0.3, 0.2, [0.75, 0.5, 0.02], 0.2);
  b.box(booth, 0.63, 0, 1.1, 0.72, 2.4, cream, 0.1);
  b.box(booth, 2.6, 0, 1.2, 0.2, 2.6, green, 0.2);
  // the back wall, warm from the little heater, and a strip light overhead
  b.box(booth - 0.52, 1.9, 0, 0.06, 1.4, 2.4, [0.3, 0.24, 0.14], 0.25);
  b.box(booth, 2.45, 0, 0.5, 0.05, 1.8, [1.0, 0.92, 0.7], 1.4);
  for (const z of [-1.17, 1.17]) for (const x of [-0.52, 0.52]) b.box(booth + x, 1.9, z, 0.08, 1.4, 0.08, steel);
  b.box(booth + 0.6, 1.15, 0.35, 0.16, 0.06, 0.5, dark);
  for (const x of posts) {
    b.box(x, 0.45, 0, 0.3, 0.9, 1.6, [0.75, 0.5, 0.02], 0.15);
    b.box(x, 1.1, 0, 0.2, 0.3, 0.2, [0.1, 0.9, 0.3], 2.5);
  }
  g.add(b.mesh(litMat()));
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 1.5),
    face(kind === 'pay' ? '料金所' : '通行券', kind === 'pay' ? 'TOLL' : 'TICKET', '#0f5a2c'),
  );
  sign.position.set(mid, 6.3, 2.8);
  g.add(sign);
  const man = makePerson({
    ...extra(6),
    smoke: 0,
    pose: 'stand',
    hair: 'cap',
    cap: [0.04, 0.16, 0.09],
    top: [0.42, 0.5, 0.52],
    leg: [0.05, 0.07, 0.12],
  });
  man.at(booth - 0.1, 0.2, Math.PI / 2, 'stand').step(0.016, 0, null);
  man.g.position.y += 0.22;
  g.add(man.g);
  // the arm, hinged on the island, down across your lane
  const arm = new THREE.Group(),
    o = new Batch();
  for (let i = 0; i < 6; i++) o.box(0.25 + i * 0.5, 0, 0, 0.5, 0.1, 0.08, i % 2 ? dark : [0.8, 0.55, 0.02], 0.35);
  arm.add(o.mesh(litMat()));
  arm.position.set(booth + 0.65, 1.0, -1.7);
  g.add(arm);
  return { d, arm, kind, lift: 0 };
}

const LINES = {
  ticket: [
    '「通行券です。お気をつけて」 Your ticket. Take care out there.',
    '「こんばんは。はい、どうぞ」 Good evening. Here you are.',
    '「長いドライブですか。いいですね」 A long drive? Lucky you.',
  ],
  pay: [
    '「ありがとうございました」 Thank you very much. The tolls are already taken care of.',
    '「はい、ちょうどいただきました。お気をつけて」 That is all paid. Drive safely.',
    '「眠くなったら、休んでくださいね」 If you get sleepy, do take a rest.',
  ],
};

// what you've done at each gate this drive
export function tolls() {
  const state = new Map();
  return {
    reset: () => state.clear(),
    // the gate you should be stopping at, if any: its distance along the road
    ahead: (s, v, list) => list.find((q) => !state.get(q.d)?.done && q.d - s > -3 && q.d - s < (v * v) / 9 + 14),
    // call while stopped at it
    stopped(dt, gate, G) {
      const q = state.get(gate.d) || { t: 0, done: false };
      state.set(gate.d, q);
      q.t += dt;
      if (q.t < 0.9 || q.done) return;
      q.done = true;
      // the tolls were paid when you set off, so nothing comes out of your pocket here
      const line = LINES[gate.kind][Math.floor(Math.random() * 3)];
      G.audio?.[gate.kind === 'pay' ? 'coin' : 'clunk']?.();
      G.sub('Attendant', line, 4.5);
    },
    draw(j, dt) {
      const up = state.get(j.d)?.done ? 1 : 0;
      j.lift += Math.max(-dt * 1.6, Math.min(dt * 1.6, up - j.lift));
      j.arm.rotation.z = j.lift * 1.4;
    },
  };
}
