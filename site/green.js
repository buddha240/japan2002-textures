// Trees and people seen from a distance: soft lumps of leaves, layered firs, and small rounded figures. All pushed into one batch.
import { THREE } from './common.js';
const ico = (() => {
  const g = new THREE.IcosahedronGeometry(1, 1),
    p = g.attributes.position.array,
    out = [];
  for (let i = 0; i < p.length; i += 3) out.push([p[i], p[i + 1], p[i + 2]]);
  return out;
})();
const bump = (x, y, z) =>
  0.86 + 0.2 * Math.abs(Math.sin(x * 5.1 + z * 3.3) * Math.cos(y * 4.7 - x * 2.1)) + 0.06 * Math.sin(z * 9 + y * 7);
const vert = (b, x, y, z, nx, ny, nz, c, k) => {
  b.p.push(x, y, z);
  b.n.push(nx, ny, nz);
  b.c.push(c[0] * k, c[1] * k, c[2] * k);
  b.e.push(0);
};
// a lump of leaves: lit on top, dark underneath
export function leaves(b, x, y, z, w, c, turn = 0) {
  const cs = Math.cos(turn),
    sn = Math.sin(turn);
  for (let i = 0; i < ico.length; i += 3) {
    const f = 0.86 + ((i * 7919) % 29) / 100;
    for (let k = 0; k < 3; k++) {
      const [a, h, d] = ico[i + k],
        q = bump(a + turn, h, d) * w,
        X = a * cs - d * sn,
        Z = a * sn + d * cs;
      vert(b, x + X * q, y + h * q * 0.86, z + Z * q, X, h, Z, c, f * (0.62 + 0.42 * (h * 0.5 + 0.5)));
    }
  }
}
// a fir: skirts of branches with ragged edges
export function fir(b, x, y, z, H, w, c, turn = 0, tiers = 5, n = 12) {
  // a short trunk, and each tree a little its own green
  const hue = Math.sin(x * 12.9 + z * 4.7),
    bark = [0.07, 0.045, 0.028];
  c = [c[0] * (1 + hue * 0.28), c[1] * (1 + Math.cos(hue * 9) * 0.1), c[2] * (1 - hue * 0.2)];
  const foot = w * 0.09;
  for (let i = 0; i < 4; i++) {
    const a = i * 1.5708 + turn,
      e = a + 1.5708,
      p = [x + Math.cos(a) * foot, z + Math.sin(a) * foot],
      o = [x + Math.cos(e) * foot, z + Math.sin(e) * foot],
      nx = Math.cos(a + 0.785),
      nz = Math.sin(a + 0.785),
      top = y + H * 0.3;
    for (const [v, at] of [
      [p, y],
      [o, y],
      [o, top],
      [p, y],
      [o, top],
      [p, top],
    ])
      vert(b, v[0], at, v[1], nx, 0, nz, bark, 1);
  }
  tiers += 2; // more, thinner layers of boughs, so the outline is ragged rather than three cones
  for (let t = 0; t < tiers; t++) {
    const u = t / tiers,
      y0 = y + H * (0.1 + u * 0.76),
      h = H * (0.28 - u * 0.1),
      r = w * (1 - u * 0.8),
      k = 0.72 + u * 0.45;
    for (let i = 0; i < n; i++) {
      const P = (j) => {
          const a = ((j % n) / n) * 6.2832 + turn + t * 0.7,
            q = r * (j % 2 ? 0.7 : 1) * (0.92 + 0.16 * Math.sin((j % n) * 2.7 + t * 1.9 + turn));
          return [Math.cos(a), Math.sin(a), q, j % 2 ? 0.14 : -0.06]; // tips hang lower than the gaps
        },
        A = P(i),
        B = P(i + 1);
      for (const [q, m] of [
        [A, 0.72],
        [B, 0.72],
      ])
        vert(b, x + q[0] * q[2], y0 + q[3] * h, z + q[1] * q[2], q[0] * 0.8, 0.6, q[1] * 0.8, c, k * m);
      const mx = (A[0] + B[0]) / 2,
        mz = (A[1] + B[1]) / 2;
      vert(b, x, y0 + h, z, mx * 0.6, 0.8, mz * 0.6, c, k * 1.25);
    }
  }
}
// somebody standing a little way off. Facing -z before it is turned
const ring = (b, rows, c, n = 7) => {
  for (let i = 0; i < rows.length - 1; i++) {
    const [y0, w0, d0, x0 = 0, z0 = 0] = rows[i],
      [y1, w1, d1, x1 = 0, z1 = 0] = rows[i + 1];
    for (let k = 0; k < n; k++) {
      const V = [
        [k, 0],
        [k + 1, 0],
        [k + 1, 1],
        [k, 1],
      ].map(([j, t]) => {
        const a = (j / n) * 6.2832,
          s = Math.sin(a),
          q = -Math.cos(a);
        return t ? [x1 + s * w1, y1, z1 + q * d1, s, q] : [x0 + s * w0, y0, z0 + q * d0, s, q];
      });
      for (const t of [0, 1, 2, 0, 2, 3]) vert(b, V[t][0], V[t][1], V[t][2], V[t][3], 0.15, V[t][4], c, 1);
    }
  }
};
export function figure(b, k, top, leg, hair, up, skin = [0.41, 0.28, 0.2]) {
  for (const e of [-1, 1]) {
    ring(
      b,
      [
        [0, 0.055 * k, 0.12 * k, e * 0.09 * k, -0.03],
        [0.09 * k, 0.05 * k, 0.07 * k, e * 0.09 * k],
        [0.46 * k, 0.062 * k, 0.065 * k, e * 0.085 * k],
        [0.88 * k, 0.085 * k, 0.1 * k, e * 0.075 * k],
      ],
      leg,
      6,
    );
    const s = 1.38 * k;
    ring(
      b,
      up
        ? [
            [s, 0.05 * k, 0.05 * k, e * 0.19 * k],
            [s + 0.24 * k, 0.042 * k, 0.042 * k, e * 0.25 * k, -0.06],
            [s + 0.46 * k, 0.034 * k, 0.034 * k, e * 0.2 * k, -0.1],
          ]
        : [
            [0.84 * k, 0.034 * k, 0.034 * k, e * 0.24 * k, -0.05],
            [1.1 * k, 0.042 * k, 0.045 * k, e * 0.235 * k],
            [s, 0.05 * k, 0.055 * k, e * 0.185 * k],
          ],
      top,
      6,
    );
    const h = up ? s + 0.5 * k : 0.79 * k,
      x = e * (up ? 0.2 : 0.24) * k;
    ring(
      b,
      [
        [h - 0.06 * k, 0.02, 0.025, x, up ? -0.1 : -0.05],
        [h, 0.032 * k, 0.038 * k, x, up ? -0.1 : -0.05],
        [h + 0.06 * k, 0.015, 0.02, x, up ? -0.1 : -0.05],
      ],
      skin,
      5,
    );
  }
  ring(
    b,
    [
      [0.84 * k, 0.15 * k, 0.1 * k],
      [1.08 * k, 0.15 * k, 0.1 * k],
      [1.32 * k, 0.185 * k, 0.11 * k],
      [1.42 * k, 0.12 * k, 0.08 * k],
      [1.45 * k, 0.05 * k, 0.05 * k],
    ],
    top,
    8,
  );
  ring(
    b,
    [
      [1.44 * k, 0.045 * k, 0.045 * k],
      [1.49 * k, 0.05 * k, 0.06 * k, 0, -0.01],
      [1.56 * k, 0.072 * k, 0.088 * k],
      [1.64 * k, 0.076 * k, 0.092 * k],
    ],
    skin,
    8,
  );
  ring(
    b,
    [
      [1.56 * k, 0.07 * k, 0.06 * k, 0, 0.04 * k],
      [1.63 * k, 0.086 * k, 0.092 * k, 0, 0.018 * k],
      [1.7 * k, 0.074 * k, 0.082 * k, 0, 0.01 * k],
      [1.74 * k, 0.01, 0.01],
    ],
    hair,
    8,
  );
}
