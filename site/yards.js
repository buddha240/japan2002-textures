// What sits round a house: a bit of lawn, the drive with a car on it, a block wall, a bike, washing, pots.
// Local frame: the house stands at the middle with its front toward +z, the road side.
import { THREE, tuft } from './common.js';
import { parkedCar } from './parkedcars.js';
import { leaves } from './green.js';

const pick = (R, a) => a[Math.floor(R() * a.length)];
// the same frame the boxes are turned to, for things that are meshes of their own
function plot(into, x, z, tx, tz) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = -Math.atan2(x - tx, tz - z);
  into.add(g);
  return g;
}
const flatQuad = (b, x0, x1, z0, z1, y, col) => b.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], col);

// a shopping bike standing along the wall, basket and all
function bicycle(b, R, x, z) {
  const col = pick(R, [
      [0.35, 0.36, 0.38],
      [0.3, 0.04, 0.03],
      [0.04, 0.1, 0.3],
    ]),
    tyre = [0.02, 0.02, 0.022];
  for (const c of [-0.52, 0.52]) {
    const P = (i) => [x + c + Math.cos((i / 12) * 6.2832) * 0.32, 0.33 + Math.sin((i / 12) * 6.2832) * 0.32, z];
    for (let i = 0; i < 12; i++) {
      b.beam(P(i), P(i + 1), 0.045, tyre);
      if (i % 3 === 0) b.beam([x + c, 0.33, z], P(i), 0.012, [0.3, 0.3, 0.3]);
    }
  }
  const at = (u, v) => [x + u, v, z];
  for (const [a, c] of [
    [at(-0.52, 0.33), at(-0.05, 0.33)],
    [at(-0.05, 0.33), at(-0.2, 0.82)],
    [at(-0.52, 0.33), at(-0.18, 0.74)],
    [at(-0.05, 0.33), at(0.34, 0.76)],
    [at(-0.18, 0.72), at(0.34, 0.76)],
    [at(0.52, 0.33), at(0.32, 0.98)],
  ])
    b.beam(a, c, 0.038, col);
  b.box(x - 0.21, 0.86, z, 0.24, 0.06, 0.1, tyre);
  b.beam([x + 0.32, 0.98, z - 0.24], [x + 0.32, 0.98, z + 0.24], 0.032, [0.3, 0.3, 0.3]);
  b.box(x + 0.55, 0.78, z, 0.3, 0.22, 0.3, [0.16, 0.16, 0.16]);
}
function plant(b, R, x, z) {
  const r = 0.11 + R() * 0.08;
  b.box(
    x,
    r,
    z,
    r * 1.8,
    r * 2,
    r * 1.8,
    pick(R, [
      [0.25, 0.09, 0.04],
      [0.12, 0.13, 0.15],
      [0.05, 0.12, 0.25],
    ]),
  );
  leaves(b, x, r * 2 + 0.12, z, r * 1.1, [0.05, 0.12, 0.035], R() * 6);
  if (R() < 0.35)
    b.box(
      x,
      r * 2 + 0.26,
      z,
      0.07,
      0.07,
      0.07,
      pick(R, [
        [0.6, 0.1, 0.2],
        [0.7, 0.55, 0.1],
      ]),
      0.15,
    );
}
// w, d: the house. front: how much ground there is between its face and the road. open: false by a cross street
export function yard(q, R, x, z, tx, tz, { w, d, front, open = true, cars }) {
  const stand = cars && plot(cars, x, z, tx, tz);
  q.turn(x, 0, z, Math.atan2(x - tx, tz - z), (b) => {
    const face = d / 2,
      edge = face + Math.max(0.5, front),
      side = open ? w / 2 + 2.2 : w / 2 + 0.3,
      grass = [
        [0.04, 0.085, 0.022],
        [0.06, 0.095, 0.028],
        [0.085, 0.09, 0.035],
      ],
      drive = R() < 0.5 ? -1 : 1,
      dx = drive * (w / 2 - 1.2);
    // lawn in uneven patches, down both sides, behind, and in front either side of the drive
    for (let i = -side; i < side; i += 1.7)
      for (let k = -face - 2.6; k < edge - 0.3; k += 1.7) {
        if (Math.abs(i + 0.85) < w / 2 && Math.abs(k + 0.85) < face) continue;
        const gravel = R() < 0.14;
        flatQuad(
          b,
          i,
          Math.min(side, i + 1.7),
          k,
          Math.min(edge - 0.3, k + 1.7),
          0.014,
          gravel ? [0.13, 0.11, 0.08] : pick(R, grass),
        );
        for (let n = 0; n < 2; n++)
          if (!gravel && R() < 0.55)
            tuft(b, i + R() * 1.7, 0.01, k + R() * 1.4, 0.16 + R() * 0.22, R() * 6, [0.07, 0.15, 0.04]);
      }
    // the drive: paving slabs from the road to the house, and very often a car on it
    for (let k = face + 0.1; k < edge; k += 0.95)
      flatQuad(b, dx - 1.15, dx + 1.15, k, Math.min(edge, k + 0.9), 0.024, [0.16, 0.155, 0.145]);
    if (stand && front > 4.4 && R() < 0.55) parkedCar(stand, R, dx, face + 2.3, R() < 0.5 ? 0 : Math.PI);
    // the path to the door
    for (let k = face + 0.4; k < edge - 0.3; k += 0.6)
      flatQuad(b, -0.3 + R() * 0.1, 0.3 + R() * 0.1, k, k + 0.42, 0.03, [0.22, 0.21, 0.19]);
    // a block wall or a clipped hedge along the road, open for the drive and the path
    if (front > 1.6) {
      const hedge = R() < 0.4;
      for (let i = -side + 0.3; i < side - 0.2; i += 0.6) {
        if (Math.abs(i - dx) < 1.5 || Math.abs(i) < 0.6) continue;
        if (hedge) leaves(b, i, 0.36, edge - 0.3, 0.34 + R() * 0.07, [0.03, 0.08, 0.025], R() * 6);
        else {
          b.box(i, 0.34, edge - 0.25, 0.58, 0.68, 0.14, [0.24, 0.235, 0.22]);
          b.box(i, 0.71, edge - 0.25, 0.62, 0.06, 0.2, [0.17, 0.17, 0.165]);
        }
      }
      // the post box by the path
      b.box(0.55, 0.45, edge - 0.45, 0.08, 0.9, 0.08, [0.07, 0.07, 0.08]);
      b.box(0.55, 1.0, edge - 0.45, 0.34, 0.26, 0.2, [0.45, 0.05, 0.03]);
    }
    // by the front wall
    const other = -drive;
    if (R() < 0.7) bicycle(b, R, other * (w / 2 - 1.3), face + 0.45);
    for (let i = 0; i < 2 + R() * 4; i++)
      plant(b, R, other * (0.8 + R() * (w / 2 - 1)), face + 0.2 + (R() < 0.3 ? 0.35 : 0));
    // washing on a pole down one side
    if (open && R() < 0.5) {
      const X = other * (w / 2 + 1.3);
      for (const k of [-1.6, 1.6]) b.box(X, 0.85, k, 0.06, 1.7, 0.06, [0.3, 0.3, 0.3]);
      b.beam([X, 1.68, -1.7], [X, 1.68, 1.7], 0.03, [0.4, 0.42, 0.45]);
      for (let k = -1.3; k < 1.2; k += 0.55)
        if (R() < 0.7)
          b.box(
            X,
            1.68 - 0.32,
            k,
            0.03,
            0.6,
            0.44,
            pick(R, [
              [0.5, 0.5, 0.48],
              [0.1, 0.2, 0.4],
              [0.45, 0.12, 0.1],
              [0.12, 0.3, 0.2],
            ]),
          );
    }
    // gas bottles and the air conditioner round the corner, a tree and shrubs out back
    for (const k of [-0.9, -0.45]) b.box(drive * (w / 2 + 0.25), 0.55, k, 0.3, 1.1, 0.3, [0.38, 0.39, 0.4]);
    b.box(drive * (w / 2 + 0.2), 0.3, 0.9, 0.3, 0.55, 0.8, [0.42, 0.42, 0.4]);
    if (open && R() < 0.6) {
      const X = other * (w / 2 + 1.2),
        Z = -face - 1.2 - R();
      b.box(X, 0.8, Z, 0.18, 1.6, 0.18, [0.12, 0.065, 0.03]);
      leaves(b, X, 2.2, Z, 1.0 + R() * 0.5, [0.045, 0.1, 0.035], R() * 6);
    }
    for (let i = 0; i < 4; i++)
      leaves(b, -w / 2 + R() * w, 0.3, -face - 0.7 - R() * 1.6, 0.35 + R() * 0.3, [0.04, 0.095, 0.03], R() * 6);
  });
}
// where no house stands: an overgrown lot, or a gravel one with a couple of cars in it. z+ is toward the road
export function emptyLot(q, R, x, z, tx, tz, cars) {
  const stand = cars && plot(cars, x, z, tx, tz);
  q.turn(x, 0, z, Math.atan2(x - tx, tz - z), (b) => {
    const parking = R() < 0.4;
    for (let i = -5.1; i < 5; i += 1.7)
      for (let k = -5.1; k < 3.4; k += 1.7) {
        if (R() < 0.12) continue;
        const col = parking
          ? R() < 0.3
            ? [0.075, 0.09, 0.035]
            : [0.12, 0.105, 0.085]
          : R() < 0.22
            ? [0.11, 0.09, 0.06]
            : R() < 0.5
              ? [0.045, 0.09, 0.025]
              : [0.075, 0.095, 0.03];
        flatQuad(b, i, i + 1.7, k, k + 1.7, 0.012, col);
        for (let n = 0; n < (parking ? 1 : 3); n++)
          if (R() < 0.55) tuft(b, i + R() * 1.7, 0.01, k + R() * 1.7, 0.2 + R() * 0.35, R() * 6, [0.075, 0.15, 0.04]);
      }
    if (parking) {
      for (let u = -3.6; u <= 3.6; u += 2.4) flatQuad(b, u - 0.04, u + 0.04, -4, 0.2, 0.02, [0.4, 0.4, 0.37]);
      for (const u of [-2.4, 0, 2.4]) if (stand && R() < 0.45) parkedCar(stand, R, u, -1.9, R() < 0.5 ? 0 : Math.PI);
    } else {
      for (let n = 0; n < 3; n++)
        leaves(b, -4 + R() * 8, 0.35, -4 + R() * 6, 0.4 + R() * 0.45, [0.04, 0.095, 0.03], R() * 6);
      // a post and rope round it
      for (let u = -5; u <= 5; u += 2) b.box(u, 0.35, 3.2, 0.09, 0.7, 0.09, [0.16, 0.09, 0.04]);
      b.beam([-5, 0.58, 3.2], [5, 0.58, 3.2], 0.025, [0.35, 0.28, 0.14]);
    }
  });
}
