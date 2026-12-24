// The rest of the Daikoku island: the south lot with its drag strip and drift pen, rows of trucks, a konbini,
// floodlights, stacked ramps, the bridge off to the mainland, and the port with its cranes and ships.
import { THREE, Batch, litMat, rng } from './common.js';
import { board } from './land.js';
import { makeCar, TYPES } from './cars.js';

export const DRAG = { x0: -52, x1: 150, z: [77, 85] };
export function buildIsland({ W, q, lamp, L, sign, strip, SEA, walls, round }) {
  const r = rng(77),
    con = [0.24, 0.235, 0.225],
    white = [0.6, 0.6, 0.57],
    steel = [0.34, 0.35, 0.36];
  const solid = (x, z, w, d) => walls.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]);
  const lit = (x, y, z, c, rad) => L.push({ p: [x, y, z], c, r: rad });
  const plate = (jp, en, bg, fg, x, y, z, w, h, ry = 0) =>
    sign(board(jp, en, bg, fg, Math.round((190 * w) / h), 190, 'heavy'), x, y, z, w, h, ry, 1.3);
  const truck = (x, z, h, i) => {
    const c = makeCar('truck', TYPES.truck.cols[i % TYPES.truck.cols.length], i % 3 !== 0);
    c.g.position.set(x, 0, z);
    c.g.rotation.y = -h;
    W.add(c.g);
  };

  // ---- the port, out to the west of the lot
  for (let x = -140; x < -62; x += 6)
    for (let z = -34; z < 96; z += 6) {
      const k = 0.85 + r() * 0.15;
      q.quad(
        [x, 0, Math.min(z + 6, 96)],
        [Math.min(x + 6, -62), 0, Math.min(z + 6, 96)],
        [Math.min(x + 6, -62), 0, z],
        [x, 0, z],
        [0.13 * k, 0.13 * k, 0.14 * k],
      );
    }
  q.box(-101, -1.2, 31, 78, 2.36, 130, con);
  for (let z = -28; z < 96; z += 8) q.box(-139.6, 0.3, z, 0.7, 0.6, 3.2, [0.75, 0.55, 0.03], 0.15);
  q.box(-101, 0.4, -34, 78, 0.8, 0.4, con);
  q.box(-101, 0.4, 96, 78, 0.8, 0.4, con);
  solid(-140.4, 31, 1, 134);
  const box = [
    [0.34, 0.05, 0.03],
    [0.03, 0.1, 0.3],
    [0.04, 0.2, 0.1],
    [0.4, 0.22, 0.02],
    [0.3, 0.3, 0.3],
  ];
  const container = (x, y, z, along) => {
    const c = box[Math.floor(r() * box.length)];
    q.box(x, y + 1.3, z, along ? 6 : 2.4, 2.55, along ? 2.4 : 6, c, 0.06);
    for (let k = -2; k <= 2; k++)
      q.box(
        x + (along ? k * 1.1 : 0),
        y + 1.3,
        z + (along ? 0 : k * 1.1),
        along ? 0.14 : 2.46,
        2.3,
        along ? 2.46 : 0.14,
        c.map((v) => v * 0.7),
        0.04,
      );
  };
  for (const [x0, z0, nx, nz] of [
    [-128, -24, 3, 2],
    [-128, 62, 4, 3],
    [-96, -24, 4, 2],
  ]) {
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const h = 1 + Math.floor(r() * 3);
        for (let n = 0; n < h; n++) container(x0 + i * 7, n * 2.6, z0 + j * 3.4, 1);
      }
    solid(x0 + (nx - 1) * 3.5, z0 + (nz - 1) * 1.7, nx * 7, nz * 3.4);
  }
  truck(-92, 4, Math.PI / 2, 0);
  truck(-92, 12, Math.PI / 2, 1);
  truck(-116, 46, -Math.PI / 2, 2);
  for (const z of [4, 12]) solid(-92, z, 9, 3);
  solid(-116, 46, 9, 3);
  // a straddle lift with a box in its belly
  for (const x of [-112, -104]) for (const z of [20, 30]) q.box(x, 4, z, 0.6, 8, 0.6, [0.75, 0.5, 0.02], 0.12);
  q.box(-108, 8.2, 25, 9, 0.6, 11, [0.75, 0.5, 0.02], 0.12);
  container(-108, 3.2, 25, 0);
  for (const x of [-112, -104]) for (const z of [20, 30]) solid(x, z, 0.8, 0.8);
  // two gantry cranes over the ship, red and white
  const cranes = [];
  for (const z of [6, 52]) {
    const red = [0.55, 0.08, 0.05];
    for (const x of [-138, -126]) for (const dz of [-6, 6]) q.beam([x, 0, z + dz], [x, 24, z + dz], 1.0, red, 0.12);
    for (const x of [-138, -126]) (solid(x, z - 6, 1.1, 1.1), solid(x, z + 6, 1.1, 1.1));
    q.box(-148, 25, z, 56, 1.4, 2.2, red, 0.12);
    q.box(-132, 26.5, z, 14, 2, 13.4, [0.7, 0.7, 0.68], 0.1);
    q.beam([-130, 27, z], [-132, 38, z], 0.6, red);
    q.beam([-132, 38, z], [-174, 25.6, z], 0.18, steel);
    lamp.push({ p: [-132, 39, z], c: [1.7, 0.08, 0.05], s: 8, b: 0.5, o: z });
    lit(-132, 12, z, [1.1, 1.2, 1.35], 16);
    // the spreader: down to the ship, up, across, down to the quay
    const b = new Batch(),
      g = new THREE.Group();
    b.box(0, 1.3, 0, 2.4, 2.55, 6, box[z > 20 ? 1 : 0], 0.15);
    b.box(0, 2.8, 0, 2.6, 0.3, 6.2, [0.75, 0.55, 0.03], 0.3);
    for (const dz of [-2.6, 2.6]) b.beam([0, 2.9, dz], [0, 30, dz], 0.08, steel);
    g.add(b.mesh(litMat()));
    W.add(g);
    cranes.push({ g, z, t: z > 20 ? 9 : 0 });
  }
  // ---- ships: one tied up and loading, two going by
  const ship = (len, hull) => {
    const b = new Batch(),
      g = new THREE.Group();
    b.box(0, SEA + 4.5, 0, 20, 9, len, hull);
    b.box(0, SEA + 9.2, 0, 20.4, 0.5, len, [0.4, 0.4, 0.4], 0.1);
    b.box(0, SEA + 4, len / 2 + 5, 10, 8, 10, hull);
    b.box(0, SEA + 15, -len / 2 + 8, 16, 12, 9, [0.66, 0.66, 0.64], 0.15);
    for (let y = 0; y < 3; y++) b.box(0, SEA + 12 + y * 3.4, -len / 2 + 12.6, 14, 0.9, 0.1, [1, 0.85, 0.55], 1.4);
    b.box(0, SEA + 24, -len / 2 + 7, 3, 6, 3, [0.6, 0.1, 0.05], 0.1);
    for (let z = -len / 2 + 18; z < len / 2 - 4; z += 6.6)
      for (let x = -7.5; x <= 7.5; x += 3) {
        const n = 1 + Math.floor(r() * 3);
        for (let k = 0; k < n; k++)
          b.box(x, SEA + 10.8 + k * 2.6, z, 2.7, 2.5, 6, box[Math.floor(r() * box.length)], 0.07);
      }
    g.add(b.mesh(litMat()));
    W.add(g);
    return g;
  };
  ship(108, [0.14, 0.03, 0.025]).position.set(-161, 0, 27);
  const going = [ship(80, [0.02, 0.04, 0.09]), ship(96, [0.05, 0.05, 0.06])];
  going[0].rotation.y = Math.PI / 2;
  going[1].rotation.y = -Math.PI / 2;
  // the stern ramp, down into the hold
  q.quad([-140, 0.02, 84], [-140, 0.02, 92], [-154, -4.4, 92], [-154, -4.4, 84], [0.2, 0.2, 0.2], 0.1);
  q.quad([-140, 0.04, 92], [-140, 0.04, 92.4], [-154, -4.36, 92.4], [-154, -4.36, 92], [0.8, 0.6, 0.03], 0.4);
  q.quad([-140, 0.04, 83.6], [-140, 0.04, 84], [-154, -4.36, 84], [-154, -4.36, 83.6], [0.8, 0.6, 0.03], 0.4);
  q.box(-157, -2.6, 88, 6, 6, 12, [0.14, 0.03, 0.025]);
  q.box(-153.9, -2.8, 88, 0.1, 4.4, 8.6, [1, 0.7, 0.3], 0.9);
  walls.push([-141, -139, 96, 99]);
  plate('貨物室', 'CARGO HOLD', '#f0b810', '#141414', -137, 3.4, 82, 4.4, 1.4, Math.PI / 2);

  // ---- the south lot: trucks asleep, the drift pen, the drag strip
  for (let i = 0; i < 9; i++) {
    const x = 6 + i * 6.2;
    truck(x, 52, i % 2 ? 0 : Math.PI, i);
    solid(x, 52, 3, 9);
  }
  for (let x = 3; x <= 62; x += 6.2) q.box(x, 0.006, 52, 0.12, 0.012, 11, white);
  // the pen: cones, black circles, a low barrier
  const cone = (x, z) => {
    q.box(x, 0.28, z, 0.24, 0.56, 0.24, [0.95, 0.35, 0.02], 0.35);
    q.box(x, 0.03, z, 0.5, 0.06, 0.5, [0.05, 0.05, 0.05]);
    round.push([x, z, 0.35]);
  };
  for (let x = -54; x <= -8; x += 6) (cone(x, 46), cone(x, 68));
  for (let z = 52; z <= 62; z += 5) (cone(-54, z), cone(-8, z));
  for (const [cx, cz, rr] of [
    [-40, 57, 7],
    [-22, 56, 6],
    [-31, 59, 9],
  ])
    for (let a = 0; a < 6.28; a += 0.2) {
      const p = (k, d) => [cx + Math.cos(k) * (rr + d), 0.008, cz + Math.sin(k) * (rr + d)];
      q.quad(p(a, -0.14), p(a + 0.2, -0.14), p(a + 0.2, 0.14), p(a, 0.14), [0.03, 0.03, 0.03]);
    }
  plate('ドリフト広場', 'DRIFT LOT', '#101418', '#ffd23a', -31, 3.2, 70, 8, 1.8, Math.PI);
  for (const x of [-34.6, -27.4]) q.box(x, 1.2, 70.1, 0.16, 2.4, 0.16, steel);
  // the strip runs on past the edge of the lot, on its own pier
  for (let x = 62; x < DRAG.x1 + 14; x += 8) {
    q.quad([x, 0, 90], [x + 8, 0, 90], [x + 8, 0, 73], [x, 0, 73], [0.11, 0.11, 0.12]);
    q.box(x + 4, -0.7, 81.5, 8, 1.36, 17, con);
    if (x % 24 < 8) q.box(x + 4, SEA / 2 - 1, 81.5, 2, -SEA, 2, con);
  }
  for (const z of [73.4, 81, 88.6])
    for (let x = DRAG.x0 - 4; x < DRAG.x1; x += 6)
      q.box(x + 2, 0.008, z, 4, 0.012, 0.16, z === 81 ? [0.7, 0.55, 0.05] : white, 0.1);
  q.box(DRAG.x0 + 2.6, 0.01, 81, 0.4, 0.014, 15, white, 0.3);
  for (let z = 74; z < 88; z += 1)
    for (let k = 0; k < 2; k++) q.box(DRAG.x1 - k, 0.012, z + 0.5 * ((k + z) % 2), 1, 0.014, 0.5, white, 0.4);
  for (const z of [72.6, 89.4]) for (let x = 64; x < DRAG.x1 + 12; x += 12) q.box(x, 0.5, z, 11.6, 1, 0.3, con);
  plate('直線', 'DRAG STRIP  200m', '#b3201c', '#ffffff', DRAG.x0 - 4, 3.6, 81, 6, 1.6, Math.PI / 2);
  for (const z of [74, 88]) q.box(DRAG.x0 - 4, 1.4, z, 0.2, 2.8, 0.2, steel);

  // ---- a konbini of its own, up by the shop
  q.box(-40, 2.2, -30.5, 17, 4.4, 6.6, [0.6, 0.6, 0.56]);
  q.box(-40, 1.4, -27.16, 14, 2.6, 0.04, [0.5, 0.6, 0.66], 0.45);
  for (let x = -47; x <= -33; x += 1.75) q.box(x, 1.4, -27.1, 0.08, 2.65, 0.06, steel);
  [
    [0.04, 0.45, 0.2],
    [0.95, 0.45, 0.05],
    [0.04, 0.45, 0.2],
  ].forEach((c, i) => q.box(-40, 3.2 + i * 0.28, -27.14, 17.05, 0.27, 0.04, c, 0.7));
  plate('ミッドナイトマート', 'MIDNIGHT MART', '#f4f7f0', '#0b6a3a', -40, 4.9, -27.1, 9, 1.4);
  lit(-40, 2.6, -25, [1.3, 1.35, 1.4], 8);
  solid(-40, -30.8, 17.4, 7);

  // ---- tall white floodlights
  for (const [x, z] of [
    [-60, 44],
    [-20, 72],
    [22, 68],
    [60, 46],
    [-84, -8],
    [-84, 56],
    [104, 72.4],
  ]) {
    q.box(x, 8, z, 0.3, 16, 0.3, [0.5, 0.52, 0.54]);
    q.box(x, 16.2, z, 3.4, 0.5, 0.8, [0.5, 0.52, 0.54]);
    for (const e of [-1.2, 0, 1.2]) {
      q.box(x + e, 15.9, z, 0.8, 0.12, 0.6, [0.92, 0.96, 1], 5);
      lamp.push({ p: [x + e, 15.8, z], c: [0.9, 1.0, 1.2], s: 4.5 });
    }
    lit(x, 13, z, [2.0, 2.2, 2.6], 16);
    solid(x, z, 0.4, 0.4);
  }
  // ---- more road stacked overhead
  const spiral = (cx, cz, R, y0, y1, turns, w) =>
    strip(
      (p) => {
        const a = p * Math.PI * 2 * turns,
          rr = R - p * 8;
        return [cx + Math.cos(a) * rr, y0 + (y1 - y0) * p, cz + Math.sin(a) * rr];
      },
      Math.round(48 * turns),
      w,
    );
  spiral(104, 4, 30, 9, 22, 1.6, 3.6);
  spiral(20, 176, 44, 3, 17, 2, 4.2);
  spiral(20, 176, 30, 11, 25, 1.4, 3.4);
  // ---- the bridge back to the mainland: two towers and their cables, all lit
  strip((p) => [-30 - p * 500, 10 + Math.sin(p * 3.1) * 14, 150 + p * 120], 70, 7);
  for (const p of [0.3, 0.68]) {
    const x = -30 - p * 500,
      z = 150 + p * 120,
      y = 10 + Math.sin(p * 3.1) * 14;
    for (const e of [-9, 9]) {
      q.box(x + e * 0.24, (y + 40 + SEA) / 2, z + e, 2.4, y + 40 - SEA, 2.4, [0.62, 0.64, 0.66], 0.2);
      for (let i = 1; i < 7; i++)
        for (const d of [-1, 1])
          q.beam(
            [x, y + 38 - i, z + e * 0.8],
            [x - d * i * 14, y + 1, z + e * 0.8 + d * i * 3.4],
            0.16,
            [0.7, 0.72, 0.76],
            0.35,
          );
      lamp.push({ p: [x, y + 42, z + e], c: [1.7, 0.08, 0.05], s: 9, b: 0.5, o: p });
    }
    q.box(x, y + 39, z, 3, 2, 20, [0.62, 0.64, 0.66], 0.2);
  }

  return {
    cranes,
    step(t) {
      for (const c of cranes) {
        // up out of the ship, across, down on the quay, and back for the next one
        const u = ((t + c.t) % 22) / 22,
          ease = (a, b) => Math.max(0, Math.min(1, (u - a) / (b - a))),
          x = -156 + 24 * (ease(0.2, 0.45) - ease(0.72, 0.95)),
          y = -4 + 16 * ease(0, 0.2) - 12 * ease(0.47, 0.6) + 12 * ease(0.62, 0.72) - 16 * ease(0.95, 1);
        c.g.position.set(x, y, c.z);
      }
      going[0].position.set(((t * 2.2 + 260) % 900) - 520, 0, 300);
      going[1].position.set(380 - ((t * 1.7 + 100) % 900), 0, -230);
    },
  };
}
// ---- a drag race: your car and somebody's, two hundred metres of nothing
export function makeDrag(G, W, me, power) {
  const rival = makeCar(['rx', 'gt', 's2', 'wg'][Math.floor(Math.random() * 4)], [0.05, 0.1, 0.34]);
  W.add(rival.g);
  const theirs = 9.6 + Math.random() * 1.6;
  const d = {
    t: -3.2,
    x: DRAG.x0,
    rx: DRAG.x0,
    v: 0,
    mine: 0,
    done: 0,
    jumped: false,
    held: false,
    rival,
    theirs,
    step(dt, gas) {
      if (d.t < 0 && d.t > -2.2 && gas > 0.5 && !d.held) d.jumped = true;
      const before = d.t;
      d.t += dt;
      for (const s of [3, 2, 1]) if (before < -s && d.t >= -s) G.sub('', `${s}`, 0.9);
      if (before < 0 && d.t >= 0) {
        G.sub('', d.jumped ? 'Go! (You jumped it a little. It does not count.)' : 'Go!', 1.6);
        G.audio?.ding?.();
      }
      if (d.t >= 0 && !d.done) {
        const top = 46;
        d.v = gas > 0.3 ? Math.min(top, d.v + power * gas * (1 - d.v / top) * dt) : Math.max(0, d.v - 3 * dt);
        d.x += d.v * dt;
        if (d.x >= DRAG.x1) {
          d.done = d.t;
          d.mine = d.t;
        }
      } else if (d.done) {
        d.v = Math.max(0, d.v - 24 * dt);
        d.x = Math.min(DRAG.x1 + 10, d.x + d.v * dt);
      }
      // theirs: a steady pull that arrives on their own time
      if (d.t >= 0) d.rx = Math.min(DRAG.x1 + 8, DRAG.x0 + (DRAG.x1 - DRAG.x0) * (d.t / theirs) ** 1.7);
      me.g.position.set(d.x, 0, DRAG.z[0]);
      me.g.rotation.y = -Math.PI / 2;
      rival.g.position.set(d.rx, 0, DRAG.z[1]);
      rival.g.rotation.y = -Math.PI / 2;
    },
    end() {
      W.remove(rival.g);
    },
  };
  return d;
}
