// Shiokaze Airport (made up), off the loop: once round the airfield, the runway on your right and planes going over.
// The road is the lake's ring with a different view out of the window
import { Batch, litMat } from './common.js';
import { fir } from './green.js';
import { makeLake } from './lake.js';

export function makeAirport(rest) {
  const road = makeLake(rest),
    len = road.len;
  return {
    ...road,
    air: true,
    name: 'the airport road',
    seed: 83,
    zones: [{ a: 0, b: 1e9, k: 'airport' }],
    zone: () => 'airport',
    stops: [
      { s: Math.round(len * 0.34), k: 'planes' },
      { s: Math.round(len * 0.68), k: 'airdeck' },
      { s: len, k: rest, dest: 1 },
    ],
  };
}

const WHITE = [0.72, 0.74, 0.78],
  BLUE = [0.04, 0.12, 0.4],
  GLASS = [1.0, 0.85, 0.55],
  STEEL = [0.3, 0.31, 0.33];

// a tube down z through rings of [z, radius, height of its middle]; paint(angle) colours each side, 0 = right, PI/2 = top
function tube(B, x, rings, paint, sides = 14) {
  const at = ([z, r, y], k) => {
    const a = (k / sides) * Math.PI * 2;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r, z];
  };
  for (let i = 0; i < rings.length - 1; i++)
    for (let k = 0; k < sides; k++) {
      const [col, emi] = paint(((k + 0.5) / sides) * Math.PI * 2, i);
      B.quad(at(rings[i], k), at(rings[i + 1], k), at(rings[i + 1], k + 1), at(rings[i], k + 1), col, emi);
    }
}
// a flat wing or fin with some thickness: four corners, front root, front tip, back tip, back root
function slab(B, c, thick, col, emi = 0.1) {
  const d = c.map(([x, y, z]) => [x + thick[0], y + thick[1], z + thick[2]]);
  B.quad(...c, col, emi);
  B.quad(
    ...d,
    col.map((v) => v * 0.55),
    emi,
  );
  for (let i = 0; i < 4; i++)
    B.quad(
      c[i],
      c[(i + 1) % 4],
      d[(i + 1) % 4],
      d[i],
      col.map((v) => v * 0.8),
      emi,
    );
}

// an airliner nosing along -z, its wheels near y = 0
export function airliner(B) {
  const Y = 2.8,
    shade = (a) => WHITE.map((v) => v * (0.72 + 0.28 * Math.sin(a))),
    skin = (a) => {
      // blue belly, a thin gold line above it, white on top
      const s = Math.sin(a);
      return s < -0.55 ? [BLUE, 0.2] : s < -0.3 ? [[0.8, 0.55, 0.12], 0.3] : [shade(a), 0.14];
    };
  tube(
    B,
    0,
    [
      [-11.4, 0.05, Y - 0.35],
      [-10.9, 0.55, Y - 0.25],
      [-10, 1.0, Y - 0.1],
      [-8.6, 1.3, Y],
      [-5, 1.35, Y],
      [0, 1.35, Y],
      [5, 1.35, Y],
      [8, 0.95, Y + 0.3],
      [10.4, 0.45, Y + 0.65],
      [11.4, 0.08, Y + 0.8],
    ],
    skin,
  );
  // the flight deck glass, wrapped round the nose
  for (const m of [-1, 1]) {
    B.quad(
      [0, Y + 0.95, -10.02],
      [m * 0.62, Y + 0.72, -10.0],
      [m * 0.78, Y + 0.95, -9.42],
      [0, Y + 1.24, -9.42],
      [0.03, 0.05, 0.08],
      0.3,
    );
    // a row of little windows and two doors down each side
    for (let z = -7.6; z <= 6.4; z += 0.62) B.box(m * 1.33, Y + 0.28, z, 0.06, 0.34, 0.26, GLASS, 1.6);
    for (const z of [-8.5, 7.1]) B.box(m * 1.3, Y - 0.05, z, 0.06, 1.0, 0.5, STEEL, 0.1);
    // swept wings, a little up at the tips, with winglets
    const root = [m * 1.1, Y - 0.75, -2.4],
      tip = [m * 11.6, Y + 0.25, 3.0];
    slab(B, [root, tip, [m * 11.6, Y + 0.25, 4.3], [m * 1.1, Y - 0.75, 2.2]], [0, -0.22, 0], shade(1.2));
    slab(
      B,
      [
        [m * 11.6, Y + 0.25, 3.0],
        [m * 12.0, Y + 1.5, 4.2],
        [m * 12.0, Y + 1.5, 4.8],
        [m * 11.6, Y + 0.25, 4.3],
      ],
      [m * 0.1, 0, 0],
      BLUE,
      0.3,
    );
    // an engine slung under each
    const x = m * 4.3,
      y = Y - 1.45;
    tube(
      B,
      x,
      [
        [-1.9, 0.62, y],
        [-1.6, 0.74, y],
        [0.4, 0.68, y],
        [1.3, 0.42, y],
      ],
      (a, i) => (i ? [shade(a), 0.12] : [[0.55, 0.57, 0.6], 0.2]),
      12,
    );
    tube(
      B,
      x,
      [
        [-1.9, 0.62, y],
        [-1.75, 0.02, y],
      ],
      () => [[0.015, 0.015, 0.02], 0],
      12,
    );
    tube(
      B,
      x,
      [
        [1.3, 0.42, y],
        [1.8, 0.04, y],
      ],
      () => [STEEL, 0.1],
      12,
    );
    B.box(x, y + 0.7, -0.2, 0.16, 0.45, 1.6, STEEL);
    // tailplanes
    slab(
      B,
      [
        [m * 0.5, Y + 0.5, 7.4],
        [m * 4.8, Y + 0.85, 10.3],
        [m * 4.8, Y + 0.85, 11.1],
        [m * 0.5, Y + 0.5, 9.8],
      ],
      [0, -0.14, 0],
      shade(1.2),
    );
    // nav lights, red and green
    B.box(m * 11.75, Y + 0.3, 3.3, 0.22, 0.22, 0.22, m < 0 ? [1, 0.05, 0.03] : [0.05, 1, 0.2], 7);
    // main wheels on their legs
    B.beam([m * 1.7, Y - 1.0, 0.8], [m * 1.9, 0.5, 0.8], 0.18, STEEL);
    for (const z of [0.45, 1.15])
      tube(
        B,
        m * 1.9,
        [
          [z - 0.28, 0.2, 0.36],
          [z, 0.36, 0.36],
          [z + 0.28, 0.2, 0.36],
        ],
        () => [[0.025, 0.025, 0.028], 0],
        8,
      );
  }
  // the fin, painted, with a round badge
  slab(
    B,
    [
      [-0.11, Y + 1.0, 6.2],
      [-0.11, Y + 5.4, 10.1],
      [-0.11, Y + 5.4, 11.4],
      [-0.11, Y + 0.9, 10.2],
    ],
    [0.22, 0, 0],
    BLUE,
    0.3,
  );
  for (const m of [-1, 1]) {
    for (let k = 0; k < 10; k++) {
      const at = (j) => [
        m * 0.14,
        Y + 3.1 + Math.sin((j / 10) * Math.PI * 2) * 0.85,
        9.45 + Math.cos((j / 10) * Math.PI * 2) * 0.85,
      ];
      B.tri([m * 0.14, Y + 3.1, 9.45], at(k), at(k + 1), [0.95, 0.95, 0.92], 0.5);
    }
  }
  B.beam([0, Y - 1.1, -7.6], [0, 0.4, -7.6], 0.16, STEEL);
  tube(
    B,
    0,
    [
      [-7.9, 0.2, 0.3],
      [-7.6, 0.3, 0.3],
      [-7.3, 0.2, 0.3],
    ],
    () => [[0.025, 0.025, 0.028], 0],
    8,
  );
  // beacons on top, underneath and at the very tail
  B.box(0, Y + 1.42, -0.5, 0.2, 0.16, 0.2, [1, 0.08, 0.04], 7);
  B.box(0, Y - 1.42, 0.5, 0.2, 0.16, 0.2, [1, 0.08, 0.04], 7);
  B.box(0, Y + 0.8, 11.45, 0.16, 0.16, 0.16, [1, 1, 1], 6);
}

// a couple of planes to send up and bring down. from and to are points on the ground; high is the other end
export function makeFlights(W) {
  const fleet = Array.from({ length: 3 }, () => {
    const q = new Batch();
    airliner(q);
    const g = q.mesh(litMat());
    g.frustumCulled = false;
    g.visible = false;
    g.rotation.order = 'YXZ';
    W.add(g);
    return { g, t: 0 };
  });
  let wait = 2,
    n = 0;
  const reset = () => {
    for (const p of fleet) p.g.visible = false;
    wait = 2;
  };
  return {
    reset,
    // plan(n) gives [start, end, height, landing] for the nth one
    tick(G, dt, plan, every = 14) {
      if ((wait -= dt) < 0) {
        const p = fleet.find((x) => !x.g.visible);
        if (p) {
          const [a, b, high, landing] = plan(n++);
          Object.assign(p, { a, b, high, landing, t: 0 });
          p.g.visible = true;
          G.audio?.hit?.(170, 0.13, 5, 'lowpass');
        }
        wait = every;
      }
      for (const p of fleet) {
        if (!p.g.visible) continue;
        const f = (p.t += dt) / 12,
          up = p.landing ? (1 - f) ** 2 : f ** 2,
          dx = p.b[0] - p.a[0],
          dz = p.b[2] - p.a[2];
        p.g.position.set(p.a[0] + dx * f, p.a[1] + 0.2 + up * p.high, p.a[2] + dz * f);
        p.g.rotation.y = -Math.atan2(dx, -dz);
        p.g.rotation.x = p.landing ? 0.07 : 0.05 + Math.min(0.2, f * 0.6);
        if (f > 1) p.g.visible = false;
      }
    },
  };
}

// one ten metre step of the way round
export function airportStretch({ road, d, e, q, put, strip, P, lamp, sodium, atStop, r, sh }) {
  const far = d / road.len,
    terminal = far > 0.06 && far < 0.22;
  // verge, the airfield fence, then flat grass as far as you can see
  strip(d, e, 4.1, 9, 0, 0, sh([0.07, 0.1, 0.05]));
  strip(d, e, 9, 300, 0, 0, sh([0.05, 0.075, 0.045]));
  for (const y of [0.5, 1.1, 1.7]) strip(d, e, 9, 9, y, y + 0.05, STEEL);
  for (let j = 0; j < 4; j++) put(d + j * 2.5, 9, (B) => B.box(0, 0.95, 0, 0.07, 1.9, 0.07, STEEL));
  // taxiway lit blue, then the runway lit white, with its dashes
  strip(d, e, 36, 50, 0.03, 0.03, [0.06, 0.06, 0.066]);
  strip(d, e, 68, 102, 0.03, 0.03, [0.07, 0.07, 0.078]);
  if ((d / 10) % 3 === 0) strip(d, d + 8, 84.6, 85.4, 0.05, 0.05, [0.7, 0.7, 0.66], 0.2);
  for (const [u, col] of [
    [36, [0.15, 0.3, 1]],
    [50, [0.15, 0.3, 1]],
    [68, [1, 0.95, 0.8]],
    [102, [1, 0.95, 0.8]],
  ])
    put(d, u, (B) => B.box(0, 0.25, 0, 0.3, 0.3, 0.3, col, 6));
  // the terminal: a long wall of lit glass, a tower, and planes at the gates
  if (terminal) {
    put(d + 5, 62, (B) => {
      B.box(0, 4, 0, 10, 8, 10, [0.2, 0.22, 0.27]);
      B.box(-5.05, 3.6, 0, 0.1, 4.2, 8.6, GLASS, 1.1);
      B.box(-4, 8.3, 0, 13, 0.5, 10.2, [0.5, 0.52, 0.56]);
    });
    if (d % 80 < 10) put(d, 30, (B) => B.turn(0, 0, 0, Math.PI / 2, airliner));
    if (d % 40 < 10) lamp(d, 30, 8, [0.8, 0.85, 1.0], 22, 1.6);
  }
  if (far > 0.13 && d - road.len * 0.13 < 10)
    put(d, 24, (B) => {
      B.box(0, 12, 0, 3, 24, 3, [0.45, 0.47, 0.5]);
      B.box(0, 25.5, 0, 7, 3, 7, [0.55, 1.0, 0.85], 1.2);
      B.box(0, 27.4, 0, 8, 0.8, 8, [0.2, 0.22, 0.27]);
      B.box(0, 29.5, 0, 0.3, 3.5, 0.3, STEEL);
      B.box(0, 31.4, 0, 0.6, 0.6, 0.6, [1, 0.05, 0.03], 7);
    });
  if (r() < 0.05) {
    const p = road.at(d, 250 + r() * 40);
    q.box(p.x, 1 + r() * 2, p.z, 1.4, 1.0, 1.4, [1.0, 0.72, 0.36], 2.2);
  }
  // far side of the field: a low dark rise
  q.quad(P(d, 300, 0), P(e, 300, 0), P(e, 340, 22), P(d, 340, 22), [0.035, 0.065, 0.07], 0.12);
  // the land side
  if (!atStop(d, -1)) {
    strip(d, e, -4.1, -26, 0, 0, sh([0.08, 0.1, 0.055]));
    q.quad(P(d, -26, 0), P(e, -26, 0), P(e, -90, 14), P(d, -90, 14), sh([0.045, 0.09, 0.045]));
    for (let j = 0; j < 2; j++) {
      const p = road.at(d + r() * 10, -(8 + r() * 16));
      fir(q, p.x, -0.2, p.z, 4 + r() * 5, 1.3 + r(), [0.022, 0.055, 0.032], r() * 3, 3, 7);
    }
  } else strip(d, e, -24, -40, 0, 0, sh([0.08, 0.1, 0.055]));
  if (d % 80 < 10) {
    put(d, -5.3, (B) => {
      B.box(0, 2.6, 0, 0.14, 5.2, 0.14, STEEL);
      B.box(0.5, 5.15, 0, 1.0, 0.09, 0.1, STEEL);
      B.box(0.95, 5.05, 0, 0.42, 0.12, 0.26, [1, 0.5, 0.06], 5);
    });
    lamp(d, -4.2, 5.0, sodium(0.8), 10, 2.6);
  }
}
