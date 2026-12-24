// Mame Kart Park: a tiny lit course behind a garden centre, and little karts that slide everywhere.
// Made up. No judges, no timer, tyre walls you just bounce off
import { THREE, Batch, litMat } from './common.js';

export const KART = {
  name: 'Mame Kart Park',
  jp: '豆カート',
  where: 'Tochigi',
  sky: 'sunset',
  host: 'Dex',
  crowd: [
    [0.02, 1, 0.1],
    [0.55, -1, 0.08],
  ],
  trees: 'few',
  hills: 12,
  night: 0,
  best: [['Dex', 0]],
  pts: [
    [0, 30],
    [34, 30],
    [54, 18],
    [52, -4],
    [34, -10],
    [30, -26],
    [8, -34],
    [-12, -22],
    [-4, -6],
    [-18, 4],
    [-42, -10],
    [-56, 6],
    [-44, 28],
    [-20, 30],
  ].map(([x, z]) => [x, z, 0, 3.6]),
};

export const KART_TUNE = {
  a: 6,
  top: 17,
  slide: 1.2,
  yaw: 1.9,
  angle: 0.85,
  loose: 30,
  spin: 2,
  turn: 1.7,
  pvc: true,
};
export const KART_COLS = [
  [0.08, 0.2, 0.55],
  [0.6, 0.06, 0.04],
  [0.8, 0.55, 0.04],
  [0.1, 0.4, 0.2],
  [0.55, 0.55, 0.52],
];

const DARK = [0.03, 0.03, 0.035],
  PIPE = [0.28, 0.29, 0.3];
let mat, tyre;
const shape = (b, geo, x, y, z, col, emi = 0, rx = 0, rz = 0) => {
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz));
  b.add(geo, m.setPosition(x, y, z), col, emi);
};

// a box with its corners and edges taken off: w across, h tall, d long, centred on x, y, z
function soft(b, x, y, z, w, h, d, col, emi = 0, taper = 1) {
  const r = Math.min(w, d) * 0.28,
    e = Math.min(h * 0.45, r * 0.8),
    W = w / 2 - e,
    D = d / 2 - e,
    F = W * taper,
    s = new THREE.Shape();
  // drawn from above: -y here is the nose
  s.moveTo(-F + r, D);
  s.lineTo(F - r, D);
  s.quadraticCurveTo(F, D, F, D - r);
  s.lineTo(W, -D + r);
  s.quadraticCurveTo(W, -D, W - r, -D);
  s.lineTo(-W + r, -D);
  s.quadraticCurveTo(-W, -D, -W, -D + r);
  s.lineTo(-F, D - r);
  s.quadraticCurveTo(-F, D, -F + r, D);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: h - e * 2,
    bevelThickness: e,
    bevelSize: e,
    bevelSegments: 3,
    curveSegments: 5,
  });
  geo.rotateX(-Math.PI / 2).translate(x, y - h / 2 + e, z);
  b.add(geo, new THREE.Matrix4(), col, emi);
}
// a bent tube through a list of points
const tube = (b, pts, r, col, emi = 0) => {
  const path = new THREE.CatmullRomCurve3(
    pts.map((p) => new THREE.Vector3(...p)),
    false,
    'catmullrom',
    0.1,
  );
  b.add(new THREE.TubeGeometry(path, pts.length * 8, r, 8), new THREE.Matrix4(), col, emi);
};

function wheel() {
  const b = new Batch(),
    across = Math.PI / 2,
    // a fat little slick with rounded shoulders
    profile = [
      [0.085, -0.095],
      [0.13, -0.105],
      [0.152, -0.085],
      [0.156, -0.04],
      [0.156, 0.04],
      [0.152, 0.085],
      [0.13, 0.105],
      [0.085, 0.095],
    ].map(([x, y]) => new THREE.Vector2(x, y));
  shape(b, new THREE.LatheGeometry(profile, 24), 0, 0, 0, DARK, 0, 0, across);
  shape(b, new THREE.CylinderGeometry(0.088, 0.088, 0.17, 20), 0, 0, 0, [0.42, 0.42, 0.45], 0.08, 0, across);
  shape(b, new THREE.TorusGeometry(0.075, 0.009, 6, 20), 0.09, 0, 0, [0.7, 0.7, 0.72], 0.15, Math.PI / 2, across);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    b.beam([0.092, 0, 0], [0.092, Math.sin(a) * 0.07, Math.cos(a) * 0.07], 0.022, [0.65, 0.65, 0.68], 0.12);
  }
  shape(b, new THREE.SphereGeometry(0.026, 10, 6), 0.096, 0, 0, [0.2, 0.2, 0.22]);
  return b.mesh(mat);
}

// shaped like a car as far as the driving code cares: g, four wheels front first, t.r
export function makeKart(col, man) {
  mat ||= litMat(undefined, 1, 0.004, 0);
  tyre ||= wheel();
  const b = new Batch(),
    lit = col.map((v) => v * 1.15),
    WHITE = [0.82, 0.82, 0.78];
  // the frame: two bent rails, with cross tubes and the axles
  for (const m of [-1, 1])
    tube(
      b,
      [
        [m * 0.14, 0.15, -0.86],
        [m * 0.24, 0.13, -0.5],
        [m * 0.34, 0.12, 0],
        [m * 0.3, 0.13, 0.55],
        [m * 0.2, 0.2, 0.8],
      ],
      0.028,
      PIPE,
    );
  for (const z of [-0.6, 0.6])
    tube(
      b,
      [
        [-0.46, 0.15, z],
        [0.46, 0.15, z],
      ],
      0.024,
      PIPE,
    );
  soft(b, 0, 0.1, -0.02, 0.6, 0.03, 1.1, [0.16, 0.16, 0.17]); // floor tray
  // bodywork: a wide rounded nose, a fairing in front of the wheel, pods down each side
  soft(b, 0, 0.19, -0.87, 0.98, 0.13, 0.3, col, 0.12, 0.8);
  soft(b, 0, 0.36, -0.55, 0.3, 0.26, 0.16, lit, 0.12, 0.75);
  shape(b, new THREE.CylinderGeometry(0.075, 0.075, 0.02, 20), 0, 0.4, -0.64, WHITE, 0.3, Math.PI / 2);
  for (const m of [-1, 1]) {
    soft(b, m * 0.49, 0.2, 0.04, 0.24, 0.17, 0.74, col, 0.12);
    soft(b, m * 0.49, 0.292, 0.04, 0.07, 0.016, 0.56, WHITE, 0.2);
  }
  tube(
    b,
    [
      [-0.46, 0.2, 0.74],
      [-0.4, 0.2, 0.9],
      [0.4, 0.2, 0.9],
      [0.46, 0.2, 0.74],
    ],
    0.035,
    DARK,
  );
  // seat: a curved shell behind their back
  soft(b, 0, 0.19, 0.2, 0.4, 0.07, 0.34, DARK);
  for (let i = 0; i < 2; i++)
    shape(
      b,
      new THREE.CylinderGeometry(
        0.21 - i * 0.008,
        0.19 - i * 0.008,
        0.46,
        18,
        1,
        true,
        i ? Math.PI * 0.55 : -Math.PI * 0.45,
        i ? -Math.PI * 1.1 : Math.PI * 0.9,
      ),
      0,
      0.43,
      0.17,
      DARK,
    );
  // engine with cooling fins, and the pipe off the back of it
  soft(b, 0.33, 0.27, 0.5, 0.22, 0.16, 0.24, [0.3, 0.3, 0.32]);
  for (let y = 0.37; y < 0.47; y += 0.033) soft(b, 0.33, y, 0.5, 0.2, 0.014, 0.2, [0.42, 0.42, 0.44], 0.06);
  tube(
    b,
    [
      [0.33, 0.3, 0.62],
      [0.33, 0.28, 0.82],
      [0.18, 0.3, 0.92],
      [0.04, 0.3, 0.92],
    ],
    0.045,
    [0.5, 0.48, 0.45],
    0.05,
  );
  tube(
    b,
    [
      [0, 0.15, -0.46],
      [0, 0.5, -0.23],
    ],
    0.018,
    PIPE,
  );
  shape(b, new THREE.TorusGeometry(0.13, 0.022, 8, 24), 0, 0.53, -0.21, DARK, 0, -0.9);
  tube(
    b,
    [
      [-0.12, 0.53, -0.21],
      [0.12, 0.53, -0.21],
    ],
    0.012,
    PIPE,
  );

  // an open helmet, over their own face
  const crown = 0.3 + 0.76 * ((man.tall || 1.72) / 1.72);
  shape(b, new THREE.SphereGeometry(0.148, 16, 9, 0, Math.PI * 2, 0, Math.PI * 0.42), 0, crown, 0.2, col, 0.22);
  shape(
    b,
    new THREE.SphereGeometry(0.146, 14, 8, Math.PI * 0.05, Math.PI * 0.9, 0, Math.PI * 0.72),
    0,
    crown,
    0.2,
    col,
    0.18,
  );
  const g = new THREE.Group(),
    wheels = [];
  g.add(b.mesh(mat));
  const k = (man.tall || 1.72) / 1.72,
    p = man.p.at(0, 0.2, 0, 'kart');
  p.y = 0.3 - 0.83 * k;
  p.step(1, 0, null);
  g.add(p.g);
  for (const z of [-0.6, 0.6])
    for (const m of [1, -1]) {
      const w = new THREE.Mesh(tyre.geometry, tyre.material);
      w.position.set(m * 0.52, 0.15, z);
      if (m < 0) w.rotation.y = Math.PI;
      g.add(w);
      wheels.push([w, m]);
    }
  return { g, wheels, t: { r: 0.15, L: 1.9, W: 1.2, H: 1.2 }, name: 'kart', col, shine: [] };
}

// tyre stacks round the outside of the corners, and a kerb of colour inside
export function tyreWalls(T) {
  mat ||= litMat(undefined, 1, 0.004, 0);
  const b = new Batch();
  for (let i = 0; i < T.N; i += 2) {
    const k = T.roll[i];
    if (Math.abs(k) < 0.02) continue;
    const o = T.at(i),
      out = T.pt(o, -Math.sign(k) * (o.w + 1.1)),
      col = i % 4 ? [0.6, 0.6, 0.56] : [0.6, 0.06, 0.04];
    for (let s = 0; s < 3; s++)
      shape(
        b,
        new THREE.TorusGeometry(0.28, 0.14, 6, 12),
        out[0],
        out[1] + 0.15 + s * 0.27,
        out[2],
        s === 2 ? col : DARK,
        s === 2 ? 0.15 : 0,
        Math.PI / 2,
      );
  }
  return b.mesh(mat);
}
