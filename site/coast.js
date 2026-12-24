// The road up the coast: sea wall and tetrapods on one side, fishing villages tucked under the hill on the other.
import { fir, leaves } from './green.js';
import { house, lantern } from './pass.js';

const CONCRETE = [0.34, 0.34, 0.32],
  SEA = -1.8;
// a small fishing boat, tied up: hull, deck, wheelhouse, a string of bulbs for the squid
export function boat(B, r) {
  const hull = [
    [0.6, 0.62, 0.62],
    [0.08, 0.2, 0.36],
    [0.5, 0.09, 0.05],
    [0.07, 0.24, 0.2],
  ][(r() * 4) | 0];
  B.box(0, 0.35, 0, 1.7, 0.7, 4.6, hull);
  B.tri([-0.85, 0.7, -2.3], [0.85, 0.7, -2.3], [0, 0.95, -3.7], hull);
  B.tri([-0.85, 0.7, -2.3], [0, 0.95, -3.7], [0, 0, -2.3], hull);
  B.tri([0, 0.95, -3.7], [0.85, 0.7, -2.3], [0, 0, -2.3], hull);
  B.box(0, 0.74, 0, 1.5, 0.08, 4.5, [0.3, 0.22, 0.13]);
  B.box(0, 1.35, 1.2, 1.15, 1.2, 1.3, [0.62, 0.63, 0.6]);
  B.box(0, 1.55, 0.53, 0.8, 0.45, 0.04, [1.0, 0.8, 0.45], r() < 0.3 ? 1.1 : 0);
  B.box(0, 2.7, -0.3, 0.07, 3.0, 0.07, [0.14, 0.12, 0.1]);
  B.beam([0, 4.2, -0.3], [0, 1.1, -2.9], 0.02, [0.03, 0.03, 0.03]);
  for (let i = 0; i < 5; i++) B.box(0, 3.75 - i * 0.55, -0.55 - i * 0.48, 0.14, 0.18, 0.14, [1.0, 0.92, 0.7], 1.3);
}
// the white tower at the end of it all, with its lamp
export function lighthouse(B) {
  const white = [0.72, 0.72, 0.68],
    red = [0.5, 0.06, 0.04];
  B.box(0, 0.4, 0, 6, 0.8, 6, CONCRETE);
  for (let i = 0; i < 6; i++)
    B.box(0, 0.8 + i * 1.6 + 0.8, 0, 3.2 - i * 0.22, 1.6, 3.2 - i * 0.22, i === 4 ? red : white);
  B.box(0, 10.5, 0, 2.8, 0.16, 2.8, [0.1, 0.1, 0.12]);
  B.box(0, 11.2, 0, 1.3, 1.3, 1.3, [1.0, 0.94, 0.7], 3);
  B.box(0, 12.05, 0, 1.8, 0.4, 1.8, red);
  B.box(0, 1.7, 1.63, 0.8, 1.6, 0.06, [0.08, 0.1, 0.16]);
}
// one ten metre step of it. M is the side the hill is on; the sea is the other one
export function shoreStretch({ road, d, e, M, q, put, P, r, stopped, lamp, glow }) {
  const village = (d + 160) % 620 < 300;
  // moonlight broken up on the water
  for (let j = 0; j < 3; j++) {
    const p = road.at(d + r() * 10, -M * (13 + r() * r() * 80));
    r(); // the water glints by itself now
  }
  // the village keeps its street lamps on all night
  if (village && d % 40 < 10) {
    put(d, M * 5.3, (B) => {
      B.box(0, 2.3, 0, 0.14, 4.6, 0.14, [0.3, 0.31, 0.33]);
      B.box(-M * 0.45, 4.55, 0, 0.9, 0.09, 0.1, [0.3, 0.31, 0.33]);
      B.box(-M * 0.85, 4.45, 0, 0.42, 0.12, 0.26, [1, 0.5, 0.06], 5);
    });
    lamp(d, M * 4.3, 4.4, glow, 10, 2.6);
  }
  if (!stopped(d, -M)) {
    // a low sea wall with a pale top, and tetrapods heaped under the quay
    q.quad(P(d, -M * 5.0, 0), P(e, -M * 5.0, 0), P(e, -M * 5.0, 0.7), P(d, -M * 5.0, 0.7), CONCRETE);
    q.quad(P(d, -M * 5.0, 0.7), P(e, -M * 5.0, 0.7), P(e, -M * 5.45, 0.7), P(d, -M * 5.45, 0.7), [0.5, 0.5, 0.46]);
    for (let j = 0; j < (village ? 1 : 3); j++) {
      const p = road.at(d + r() * 10, -M * (9.2 + r() * 1.6)),
        w = 0.6 + r() * 0.6;
      leaves(q, p.x, SEA + 0.4 + r() * 0.5, p.z, w, village ? [0.16, 0.16, 0.17] : [0.27, 0.27, 0.26], r() * 6);
    }
    if (village) {
      // boats along the quay, and a short pier with a lamp at the end of it
      if (r() < 0.55) put(d + 5, -M * (11.5 + r() * 3), (B) => B.turn(0, SEA, 0, (r() - 0.5) * 0.5, (C) => boat(C, r)));
      if (d % 150 < 10)
        put(d, 0, (B) => {
          B.box(-M * 16, SEA + 0.75, 0, 16, 0.4, 2.2, CONCRETE);
          for (let x = 10; x < 24; x += 4) B.box(-M * x, SEA + 0.2, 0, 0.3, 1.2, 1.8, [0.2, 0.2, 0.2]);
          B.box(-M * 23.5, SEA + 2.2, 0, 0.12, 2.6, 0.12, [0.2, 0.22, 0.24]);
          B.box(-M * 23.5, SEA + 3.6, 0, 0.4, 0.34, 0.4, [0.4, 1.0, 0.55], 2.4);
        });
    }
  }
  if (!stopped(d, M)) {
    if (village) {
      // the village: two rows, the back one up on stone footings
      for (const [u, y, chance] of [
        [9.2, 0, 0.8],
        [17, 1.7, 0.65],
      ])
        if (r() < chance) put(d + 3 + r() * 3, M * u, (B) => house(B, y, 4.6, 5.5 + r() * 2, -M, r));
      // nets and floats drying, a stone lantern by the steps
      if (r() < 0.3)
        put(d + 2, M * 5.6, (B) => {
          for (const z of [-1.6, 1.6]) B.box(0, 0.9, z, 0.09, 1.8, 0.09, [0.14, 0.09, 0.05]);
          B.beam([0, 1.75, -1.6], [0, 1.75, 1.6], 0.07, [0.14, 0.09, 0.05]);
          B.box(0, 1.15, 0, 0.05, 1.1, 2.9, [0.05, 0.16, 0.13]);
          for (let z = -1.2; z <= 1.2; z += 0.6) B.box(0, 1.7, z, 0.22, 0.22, 0.22, [0.8, 0.35, 0.04], 0.2);
        });
      if (d % 90 >= 20 && d % 90 < 30) put(d, M * 5.3, lantern);
    } else {
      // wind-bent pines between one village and the next
      for (let j = 0; j < 2; j++) {
        const u = 7 + r() * 16,
          p = road.at(d + r() * 10, M * u);
        fir(q, p.x, -0.3, p.z, 4 + r() * 4, 1.5 + r(), [0.025, 0.06, 0.035], r() * 3, 3, 7);
      }
      if (r() < 0.25) {
        const p = road.at(d, M * (5.8 + r()));
        leaves(q, p.x, 0.2, p.z, 0.4 + r() * 0.5, [0.2, 0.2, 0.19], r() * 6);
      }
    }
  }
  // islands, and headlands further up, one paler than the next
  if (d % 340 < 10) {
    const u = 78 + r() * 26,
      w = 24 + r() * 30,
      h = 7 + r() * 13,
      far = u > 92;
    put(d, -M * u, (B) => {
      const c = far ? [0.075, 0.105, 0.155] : [0.035, 0.065, 0.07];
      for (const s of [-1, 1]) {
        B.tri([s * w * 0.35, SEA, -w], [s * w * 0.35, SEA, w], [0, SEA + h, -w * 0.15], c, 0.1);
        B.tri([-w * 0.35, SEA, s * w], [w * 0.35, SEA, s * w], [0, SEA + h, -w * 0.15], c, 0.1);
      }
    });
  }
}
