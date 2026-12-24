import { leaves } from './green.js';
// Scenery for the places that used to stop at nothing: houses, flats, sheds and little shops with their lights on.
// All of it goes into a batch the place already draws, so it costs next to nothing.
const WALLS = [
    [0.27, 0.25, 0.21],
    [0.2, 0.21, 0.22],
    [0.3, 0.28, 0.24],
    [0.18, 0.22, 0.2],
    [0.24, 0.17, 0.12],
  ],
  ROOFS = [
    [0.055, 0.06, 0.085],
    [0.12, 0.05, 0.035],
    [0.05, 0.085, 0.07],
    [0.09, 0.09, 0.095],
  ],
  WARM = [1, 0.72, 0.38],
  COOL = [0.7, 0.84, 1],
  DARK = [0.022, 0.028, 0.038];
const pick = (R, a) => a[Math.floor(R() * a.length)];

// one building standing at x y z, its front turned to (tx, tz). kind: house, flats, shed, shop
export function building(q, R, kind, x, y, z, tx, tz) {
  let size; // of a house, for whoever lays out its yard
  q.turn(x, y, z, Math.atan2(x - tx, tz - z), (b) => {
    const col = pick(R, WALLS),
      roof = pick(R, ROOFS),
      glass = (u, v, w, h, f, on) => {
        b.box(u, v, f, w, h, 0.05, on ? (R() < 0.8 ? WARM : COOL) : DARK, on ? 0.75 : 0);
        b.box(u, v, f + 0.04, 0.06, h, 0.02, [0.16, 0.16, 0.16]);
        b.box(u, v - h / 2 - 0.06, f, w + 0.2, 0.08, 0.12, [0.3, 0.3, 0.29]);
      },
      gable = (w, d, h, rise) => {
        const e = 0.5,
          X = w / 2 + e,
          Z = d / 2 + e;
        b.quad([-X, h - 0.1, Z], [X, h - 0.1, Z], [X, h + rise, 0], [-X, h + rise, 0], roof);
        b.quad([X, h - 0.1, -Z], [-X, h - 0.1, -Z], [-X, h + rise, 0], [X, h + rise, 0], roof);
        for (const m of [-1, 1])
          b.tri([(m * w) / 2, h, d / 2], [(m * w) / 2, h, -d / 2], [(m * w) / 2, h + rise - 0.15, 0], col);
        b.box(0, h + rise + 0.04, 0, w + 2 * e, 0.14, 0.3, roof);
        for (let k = 1; k < 4; k++) {
          const u = k / 4;
          for (const m of [-1, 1]) b.box(0, h - 0.06 + (rise + 0.1) * u, m * Z * (1 - u), w + 2 * e, 0.05, 0.07, roof);
        }
      };
    // the footing goes well down, so nothing hangs in the air on a slope
    const foot = (w, d) => b.box(0, -1.5, 0, w + 0.1, 3.3, d + 0.1, [0.17, 0.165, 0.155]);
    if (kind === 'flats') {
      const w = 11 + R() * 5,
        d = 7,
        n = 3 + Math.floor(R() * 2),
        h = n * 2.8;
      foot(w, d);
      b.box(0, h / 2, 0, w, h, d, col);
      b.box(0, h + 0.15, 0, w + 0.3, 0.3, d + 0.3, [0.14, 0.14, 0.15]);
      for (let j = 0; j < n; j++) {
        b.box(0, j * 2.8 + 0.5, d / 2 + 0.5, w, 0.1, 1.0, [0.26, 0.255, 0.24]);
        b.box(0, j * 2.8 + 1.0, d / 2 + 0.98, w, 0.06, 0.06, [0.34, 0.34, 0.33]);
        for (let u = -w / 2 + 1.6; u < w / 2 - 1; u += 2.7) glass(u, j * 2.8 + 1.5, 1.6, 1.5, d / 2 + 0.02, R() < 0.3);
      }
      b.box(w / 4, h + 0.9, 0, 1.6, 1.2, 1.6, [0.24, 0.24, 0.23]);
    } else if (kind === 'shed') {
      const w = 9 + R() * 6,
        d = 7,
        h = 3.6 + R();
      foot(w, d);
      b.box(0, h / 2, 0, w, h, d, col);
      for (let u = -w / 2 + 0.3; u < w / 2; u += 0.55)
        b.box(
          u,
          h / 2,
          d / 2 + 0.02,
          0.12,
          h,
          0.04,
          col.map((v) => v * 0.75),
        );
      gable(w, d, h, 1.1);
      b.box(-w / 6, 1.45, d / 2 + 0.06, w / 2.4, 2.9, 0.05, [0.09, 0.095, 0.1]);
      for (let k = 0; k < 7; k++) b.box(-w / 6, 0.4 * k + 0.3, d / 2 + 0.1, w / 2.4, 0.04, 0.03, [0.2, 0.2, 0.2]);
      b.box(w / 3, 2.6, d / 2 + 0.25, 0.3, 0.16, 0.3, WARM, 2.2);
    } else if (kind === 'shop') {
      const w = 8 + R() * 3,
        d = 6,
        h = 3.6,
        sign = pick(R, [
          [0.7, 0.07, 0.05],
          [0.05, 0.3, 0.14],
          [0.06, 0.14, 0.55],
          [0.8, 0.5, 0.05],
        ]);
      foot(w, d);
      b.box(0, h / 2, 0, w, h, d, col);
      b.box(0, h + 0.1, 0, w + 0.2, 0.2, d + 0.2, [0.14, 0.14, 0.15]);
      b.box(0, 3.05, d / 2 + 0.08, w - 0.4, 0.7, 0.14, sign, 0.7);
      // lettering, from a distance
      for (let u = -w / 4; u <= w / 4; u += 0.62) b.box(u, 3.05, d / 2 + 0.17, 0.34, 0.36, 0.02, [0.9, 0.88, 0.8], 0.8);
      b.box(0, 1.35, d / 2 + 0.03, w - 1.2, 2.3, 0.04, [1, 0.9, 0.7], 0.55);
      for (let u = -(w - 1.2) / 2; u <= (w - 1.2) / 2 + 0.01; u += (w - 1.2) / 4)
        b.box(u, 1.35, d / 2 + 0.07, 0.07, 2.4, 0.04, [0.1, 0.1, 0.11]);
      for (const v of [0.8, 1.4]) b.box(0, v, d / 2 + 0.06, w - 1.4, 0.06, 0.02, [0.2, 0.16, 0.12]);
    } else {
      const w = 7 + R() * 4,
        d = 6.5 + R() * 2,
        two = R() < 0.55,
        h = two ? 5.4 : 3.0;
      size = { w, d };
      foot(w, d);
      b.box(0, h / 2, 0, w, h, d, col);
      gable(w, d, h, 1.8);
      for (let j = 0; j < (two ? 2 : 1); j++)
        for (const u of [-w / 4, w / 4]) glass(u, j * 2.6 + 1.6, 1.7, 1.15, d / 2 + 0.02, R() < 0.38);
      glass(0, 1.6, 1.1, 0.9, -d / 2 - 0.02, R() < 0.2);
      b.box(0, 1.05, d / 2 + 0.03, 0.9, 2.1, 0.05, [0.11, 0.05, 0.035]);
      if (two) b.box(0, h - 2.5, d / 2 + 0.4, w + 0.3, 0.09, 0.8, roof);
    }
  });
  return size;
}

// a lit drinks machine by itself
export function machine(q, x, y, z, tx, tz) {
  q.turn(x, y, z, Math.atan2(x - tx, tz - z), (b) => {
    b.box(0, 0.95, 0, 1.0, 1.9, 0.7, [0.45, 0.05, 0.04]);
    b.box(0, 1.25, 0.36, 0.86, 1.0, 0.02, [0.9, 0.97, 1], 1.4);
    for (let i = 0; i < 12; i++)
      b.box(-0.32 + (i % 4) * 0.21, 1.6 - Math.floor(i / 4) * 0.33, 0.38, 0.11, 0.22, 0.02, ROOFS[i % 4], 0.5);
  });
}

// buildings all round a flat place with edges x0 x1 z0 z1, set back from them. skip: sides to leave open ('n' is toward -z)
export function around(q, R, [x0, x1, z0, z1], skip = '') {
  const cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2,
    KIND = ['house', 'house', 'house', 'shed', 'flats', 'shop'];
  for (const [side, from, to, at] of [
    ['n', x0 - 8, x1 + 8, (u, v) => [u, z0 - v, u, cz]],
    ['s', x0 - 8, x1 + 8, (u, v) => [u, z1 + v, u, cz]],
    ['w', z0, z1, (u, v) => [x0 - v, u, cx, u]],
    ['e', z0, z1, (u, v) => [x1 + v, u, cx, u]],
  ]) {
    if (skip.includes(side)) continue;
    for (let row = 0; row < 2; row++)
      for (let u = from + R() * 4 + row * 7; u < to; u += 14 + R() * 5) {
        const [x, z, tx, tz] = at(u, 7 + row * 17 + R() * 4);
        building(q, R, row ? (R() < 0.4 ? 'flats' : 'house') : pick(R, KIND), x, 0, z, tx, tz);
      }
  }
  // the ground they stand on
  const e = 60;
  q.quad(
    [x0 - e, -0.06, z1 + e],
    [x1 + e, -0.06, z1 + e],
    [x1 + e, -0.06, z0 - e],
    [x0 - e, -0.06, z0 - e],
    [0.05, 0.05, 0.047],
  );
}

// across the road from a stop on a trip: paddy fields, wires on poles, a tree line, and a farm or two
export function across(q, R, farms) {
  for (let i = 0; i < 6; i++) {
    const x = -46 + i * 16,
      z = 30;
    q.box(x, 0.06, z - 5.6, 14, 0.14, 0.7, [0.16, 0.13, 0.08]);
    for (let r = 0; r < 9; r++)
      q.box(x, 0.09, z - 4 + r * 1.1, 13.4, 0.16, 0.34, [0.1 + R() * 0.03, 0.2 + R() * 0.05, 0.05]);
  }
  for (let x = -42; x <= 42; x += 14) {
    q.box(x, 3.4, 22.4, 0.24, 6.8, 0.24, [0.14, 0.11, 0.08]);
    q.box(x, 6.4, 22.4, 1.5, 0.1, 0.1, [0.14, 0.11, 0.08]);
    for (const dz of [-0.6, 0.6]) q.box(x + 7, 6.45, 22.4 + dz * 0.9, 14, 0.025, 0.025, [0.03, 0.03, 0.03]);
  }
  for (let i = 0; i < 46; i++) {
    const x = -70 + i * 3.1 + R() * 2,
      z = 52 + R() * 8,
      h = 4 + R() * 4;
    q.box(x, 0.4, z, 0.3, 0.8, 0.3, [0.08, 0.05, 0.03]);
    q.tri([x - h * 0.3, 0.7, z], [x + h * 0.3, 0.7, z], [x, h, z], [0.03, 0.065, 0.035]);
    q.tri([x + h * 0.3, 0.7, z], [x - h * 0.3, 0.7, z], [x, h, z], [0.03, 0.065, 0.035]);
  }
  // a wooded rise behind it all
  for (let i = 0; i < 76; i++) {
    const w = 4 + R() * 4;
    leaves(q, -200 + i * 5.3 + R() * 3, w * 0.45, 70 + R() * 14, w, [0.028, 0.06, 0.033], R() * 6);
  }
  // and round both ends, leaving the road its way through
  for (const m of [-1, 1])
    for (let z = -110; z <= 74; z += 5.5) {
      const w = 4 + R() * 4;
      if (Math.abs(z - 27) > 9 + w)
        leaves(q, m * (130 + R() * 16), w * 0.45, z + R() * 3, w, [0.028, 0.06, 0.033], R() * 6);
    }
  if (farms)
    for (const [x, z, kind] of [
      [-30, 42, 'house'],
      [-18, 45, 'shed'],
      [14, 43, 'house'],
      [36, 41, 'house'],
    ])
      building(q, R, kind, x, 0, z, x, 0);
}
