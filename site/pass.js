// The passes: hairpins, sweepers and short straights up a mountain, with rails, walls and curve mirrors.
// Each mountain has its own look: cedars, a river gorge, a reservoir, hot spring country, old forest, a hill village.
import { THREE, canvasTex, rng } from './common.js';
import { fir, leaves } from './green.js';

// [metres, how far the heading turns over them]; right is positive
export function passProfile(len, lead = 200) {
  const out = [
    [lead, 0],
    [60, 1.32],
  ];
  const S = (m) => [m, 0],
    arc = (R, a) => [R * Math.abs(a), a];
  // legs across the hill, each sweeping one way and back so they still end up heading where they started
  const legs = [
    [S(30), arc(55, -0.45), arc(55, 0.45), S(40)],
    [S(95)],
    [arc(120, 0.3), arc(110, -0.6), arc(120, 0.3), S(30)],
    [S(25), arc(42, -0.45), arc(42, 0.45), arc(45, 0.35), arc(45, -0.35), S(25)],
    [S(45), arc(70, 0.4), arc(70, -0.4), S(35)],
  ];
  const sum = (a) => a.reduce((n, q) => n + q[0], 0);
  let side = 1,
    used = sum(out);
  for (let i = 0; ; i++) {
    // turning the other way along an eastbound leg mirrors it for a westbound one
    const leg = legs[i % legs.length].map(([m, a]) => [m, a * side]),
      pin = arc(i % 3 === 1 ? 26 : 21, -2.64 * side);
    if (used + sum(leg) + sum([pin]) > len - 260) break;
    out.push(...leg, pin);
    used += sum(leg) + pin[0];
    side = -side;
  }
  out.push([50, 0], [70, -1.32 * side]);
  return out;
}

// the heading (relative to where the pass began) m metres in, and where the hairpins are
export function profileAt(profile) {
  const pins = [];
  let m = 0,
    a = 0;
  const parts = profile.map(([len, turn]) => {
    const q = { m, len, a, turn };
    if (Math.abs(turn) > 2) pins.push({ m: m + len / 2, dir: Math.sign(turn) });
    m += len;
    a += turn;
    return q;
  });
  return {
    pins,
    total: m,
    at(v) {
      const q = parts.find((p) => v < p.m + p.len);
      return q ? q.a + q.turn * Math.max(0, (v - q.m) / q.len) : a;
    },
  };
}

const LOOKS = {
  cedar: { rail: [0.62, 0.63, 0.64], wall: 'stone', tint: [0.5, 0.46, 0.4], high: 2.3, trees: 2 },
  // grey rock face, red rails, a river with boulders in it, maples turning
  gorge: {
    rail: [0.6, 0.08, 0.05],
    wall: 'stone',
    tint: [0.36, 0.39, 0.42],
    high: 4.6,
    trees: 2,
    water: [7.5, 17, [0.05, 0.2, 0.2]],
  },
  // still dark water below, a concrete face above, wisteria
  reservoir: {
    rail: [0.7, 0.72, 0.75],
    wall: 'lattice',
    tint: [0.55, 0.54, 0.52],
    high: 2.8,
    trees: 1,
    water: [7, 27, [0.025, 0.07, 0.14]],
  },
  // old mossy stone, red lanterns, steam coming off the ground, bamboo
  onsen: { rail: [0.55, 0.45, 0.34], wall: 'stone', tint: [0.36, 0.4, 0.28], high: 1.5, trees: 1 },
  // old cedar forest: tall straight trunks, moss on everything, a cold stream, stone lanterns
  forest: {
    rail: [0.42, 0.3, 0.2],
    wall: 'stone',
    tint: [0.3, 0.38, 0.24],
    high: 1.9,
    trees: 0,
    water: [5.8, 8.6, [0.03, 0.12, 0.13]],
    layers: 1,
  },
  // a hill village: wooden houses under tiled roofs stacked up a stream, stone walls, poles and wires
  village: {
    rail: [0.66, 0.66, 0.64],
    wall: 'stone',
    tint: [0.6, 0.53, 0.42],
    high: 2.4,
    trees: 1,
    water: [5.8, 9.2, [0.05, 0.17, 0.2]],
    layers: 1,
  },
};

const TILE = [0.085, 0.1, 0.13],
  WOOD = [0.13, 0.075, 0.042],
  PLASTER = [0.55, 0.52, 0.44],
  STONE = [0.24, 0.235, 0.21],
  MOSS = [0.07, 0.13, 0.045];
// an old house: stone footing down to the ground, dark boards, paper windows with a light behind, a tiled gable
export function house(B, y, w, d, face, r) {
  const lit = () => (r() < 0.65 ? [[1.0, 0.68, 0.32], 1.0] : [[0.16, 0.15, 0.13], 0]),
    wall = r() < 0.35 ? PLASTER : WOOD;
  if (y > 0.1) {
    B.box(0, y / 2 - 0.05, 0, w + 0.5, y + 0.1, d + 0.5, STONE);
    B.box(0, y + 0.05, 0, w + 0.62, 0.1, d + 0.62, [0.14, 0.14, 0.13]);
  }
  B.box(0, y + 1.3, 0, w, 2.6, d, wall);
  for (const z of [-d / 2, 0, d / 2]) B.box((face * w) / 2, y + 1.3, z, 0.12, 2.6, 0.12, [0.07, 0.04, 0.025]);
  for (const z of [-d / 4, d / 4]) {
    const [c, e] = lit();
    B.box(face * (w / 2 + 0.03), y + 1.15, z, 0.04, 1.2, d * 0.3, c, e);
    B.box(face * (w / 2 + 0.06), y + 1.15, z, 0.03, 1.2, 0.05, WOOD);
    B.box(face * (w / 2 + 0.06), y + 1.3, z, 0.03, 0.05, d * 0.3, WOOD);
  }
  // the roof: two tiled slopes, ribbed, with a heavy ridge
  const eave = y + 2.55,
    top = y + 4.0,
    X = w / 2 + 0.7,
    Z = d / 2 + 0.45;
  for (const m of [-1, 1]) {
    B.quad([m * X, eave, -Z], [m * X, eave, Z], [0, top, Z], [0, top, -Z], TILE);
    for (let z = -Z + 0.2; z < Z; z += 0.55)
      B.beam([m * X, eave + 0.05, z], [0, top + 0.05, z], 0.09, [0.13, 0.15, 0.19]);
    B.box(m * X, eave, 0, 0.12, 0.12, Z * 2, [0.05, 0.06, 0.08]);
  }
  for (const z of [-d / 2, d / 2]) B.tri([-w / 2, y + 2.6, z], [w / 2, y + 2.6, z], [0, top - 0.25, z], wall);
  B.box(0, top + 0.1, 0, 0.3, 0.22, Z * 2 + 0.1, [0.05, 0.06, 0.08]);
}
// a stone lantern, gone green
export function lantern(B) {
  B.post(0, 0.12, 0, 0.31, 0.24, STONE, 0, 0.26);
  B.post(0, 0.6, 0, 0.14, 0.75, STONE, 0, 0.11);
  B.post(0, 1.08, 0, 0.22, 0.14, STONE, 0, 0.3);
  B.post(0, 1.3, 0, 0.17, 0.3, [1.0, 0.66, 0.28], 1.2);
  B.post(0, 1.54, 0, 0.42, 0.16, STONE, 0, 0.18);
  B.ball(0, 1.67, 0, 0.13, 0.11, 0.13, MOSS);
}
function cedar(q, p, y, tall, r) {
  q.box(p.x, y + tall * 0.33, p.z, 0.3 + tall * 0.012, tall * 0.7, 0.3 + tall * 0.012, [0.11, 0.055, 0.032]);
  fir(q, p.x, y + tall * 0.4, p.z, tall * 0.68, 1.0 + r() * 0.7, [0.016, 0.047, 0.027], r() * 3, 3, 6);
}

let mirrorGeo, rimGeo, faceMat, rimMat, steamMat;
function steam() {
  if (steamMat) return steamMat;
  const tex = canvasTex(64, 64, (x, cw, ch, k = 1) => {
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, '#ffffffcc');
    g.addColorStop(1, '#ffffff00');
    x.fillStyle = g;
    x.fillRect(0, 0, cw, ch);
    if (k >= 2) {
      const r = rng(83);
      x.save();
      x.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < 12; i++) {
        const px = 14 + r() * 36,
          py = 14 + r() * 36,
          rad = 7 + r() * 11;
        const p = x.createRadialGradient(px, py, 1, px, py, rad);
        p.addColorStop(0, i % 3 ? 'rgba(255,255,255,0.24)' : 'rgba(180,196,208,0.18)');
        p.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = p;
        x.beginPath();
        x.arc(px, py, rad, 0, 7);
        x.fill();
      }
      x.restore();
    }
  });
  return (steamMat = new THREE.SpriteMaterial({
    map: tex,
    opacity: 0.3,
    depthWrite: false,
    color: '#dfe6ea',
  }));
}
export function passStretch({ road, pass, q, paint, group, put, strip, P, lamp, sodium, d0, d1, atStop, r }) {
  const at = road.at,
    look = LOOKS[road.theme] || LOOKS.cedar,
    theme = road.theme,
    STEP = 2.5;
  const clear = (p, gap) => {
    for (let s = d0 - 500; s <= d0 + 500; s += 5) {
      const o = at(s, 0);
      if ((o.x - p.x) ** 2 + (o.z - p.z) ** 2 < gap * gap) return false;
    }
    return true;
  };
  // which side the hill is on (-1 left, 1 right) and how much of it: none round a hairpin
  const hill = (d) => {
    const v = Math.sin(at(d).h - pass.base);
    return { side: v > 0 ? -1 : 1, k: Math.max(0, Math.min(1, (Math.abs(v) - 0.72) / 0.22)) };
  };
  const rail = look.rail;
  for (let d = d0; d < d1; d += STEP) {
    const e = d + STEP,
      h = hill(d),
      h2 = hill(e),
      k = h.k,
      k2 = h.side === h2.side ? h2.k : 0;
    strip(d, e, -4.1, 4.1, 0.012, 0.012, [0.06, 0.06, 0.066]);
    for (const o of [-3.35, 3.35]) strip(d, e, o - 0.07, o + 0.07, 0.02, 0.02, [0.55, 0.55, 0.52], 0.08);
    strip(d, e, -0.08, 0.08, 0.021, 0.021, [0.7, 0.5, 0.05], 0.1); // no passing up here
    for (const m of [-1, 1]) {
      strip(d, e, m * 4.1, m * 11, -0.02, -0.02, [0.11, 0.1, 0.08]);
      strip(d, e, m * 11, m * 34, -0.07, -0.07, [0.04, 0.068, 0.038]);
      const up = m === h.side && (k > 0 || k2 > 0),
        stop = atStop(d, m);
      if (stop) continue;
      if (up) {
        // a stone retaining wall, and the wooded bank above it
        const y = look.high * k,
          y2 = look.high * k2;
        paint.quad(
          look.wall,
          [P(d, m * 5.0, 0), P(e, m * 5.0, 0), P(e, m * 5.5, y2), P(d, m * 5.5, y)],
          [
            [d, 0],
            [e, 0],
            [e, y2 + 0.1],
            [d, y + 0.1],
          ],
          look.tint,
        );
        const bank = (u0, u1, a0, b0, a1, b1, col) =>
          paint.quad(
            'grass',
            [P(d, m * u0, a0), P(e, m * u0, b0), P(e, m * u1, b1), P(d, m * u1, a1)],
            [
              [d, 0],
              [e, 0],
              [e, u1 - u0],
              [d, u1 - u0],
            ],
            col,
          );
        const t = Math.min(4.9, y + 2.5 * k),
          t2 = Math.min(4.9, y2 + 2.5 * k2);
        bank(5.5, 10, y, y2, Math.max(t, y), Math.max(t2, y2), [0.075, 0.125, 0.058]);
        bank(10, 15, Math.max(t, y), Math.max(t2, y2), 0, 0, [0.05, 0.092, 0.047]);
      } else if (look.water && h.side !== m && k > 0) {
        // the water, on the side away from the hill: it narrows to nothing before a hairpin
        const [near, far, col] = look.water,
          w = near + (far - near) * k,
          w2 = near + (far - near) * k2;
        q.quad(P(d, m * near, -0.01), P(e, m * near, -0.01), P(e, m * w2, -0.01), P(d, m * w, -0.01), col, 0.16);
        // glints, and boulders in a river or a stone edge to a reservoir
        if (r() < 0.35 && k > 0.6) {
          const p = at(d + r() * STEP, m * (near + r() * (far - near - 1)));
          if (theme !== 'reservoir') leaves(q, p.x, 0.05, p.z, 0.4 + r() * 0.7, [0.17, 0.18, 0.19], r() * 6);
          else q.box(p.x, 0.0, p.z, 0.08, 0.02, 0.7 + r(), [0.45, 0.55, 0.75], 0.5);
        }
        strip(d, e, m * (near - 0.5), m * near, 0.05, 0.05, [0.3, 0.3, 0.29]);
      }
      // the guardrail: all the way round where there's no wall
      if (!up || k < 0.5) {
        strip(d, e, m * 4.55, m * 4.55, 0.46, 0.74, rail, 0.12);
        if (d % 5 < STEP) put(d, m * 4.62, (B) => B.box(0, 0.38, 0, 0.09, 0.76, 0.09, [0.34, 0.34, 0.36]));
      }
    }
    const bank = k > 0.75 ? Math.min(4.9, (look.high + 2.5) * k) : 0;
    if (theme === 'forest') {
      // cedars in ranks, close to the road
      for (let j = 0; j < 3; j++) {
        const m = r() < 0.5 ? -1 : 1,
          off = 6.4 + r() * r() * 24,
          s = d + r() * STEP,
          p = at(s, m * off),
          up = m === h.side && off < 15 && k > 0;
        if (atStop(d, m) || !clear(p, 6.1)) continue;
        if (m !== h.side && k > 0 && off < look.water[1] + 0.6) continue;
        cedar(q, p, up ? Math.max(0, bank * Math.min(1, (15 - off) / 5) - 0.5) : -0.2, 8 + r() * 7, r);
      }
      // ferns and mossy boulders at the foot of them
      if (r() < 0.5) {
        const m = -h.side,
          p = at(d, m * (4.9 + r() * 0.6));
        if (!atStop(d, m)) leaves(q, p.x, 0.12, p.z, 0.3 + r() * 0.35, r() < 0.6 ? MOSS : STONE, r() * 6);
      }
      if (d % 22.5 < STEP && !atStop(d, h.side)) put(d, h.side * 4.75, lantern);
      // timber stacked by the roadside, and now and then the hut it was cut from
      if (d % 110 < STEP && k > 0.9 && !atStop(d, -h.side)) {
        const p = at(d, -h.side * 11.5);
        if (clear(p, 8))
          put(d, -h.side * 11.5, (B) => {
            for (let row = 0; row < 3; row++)
              for (let i = 0; i < 4 - row; i++)
                B.box(0, 0.25 + row * 0.42, -0.9 + i * 0.48 + row * 0.24, 3.2, 0.4, 0.42, [0.2, 0.11, 0.055]);
          });
      }
      if (d % 240 < STEP && k > 0.9) {
        const p = at(d, -h.side * 17);
        if (clear(p, 11)) put(d, -h.side * 17, (B) => house(B, 0, 5, 6, h.side, r));
      }
    }
    if (theme === 'village') {
      // houses stepping up the hill on their stone footings, and more across the stream
      if (d % 15 < STEP && !atStop(d, h.side)) {
        const off = 11 + r() * 2.5,
          p = at(d, h.side * off);
        if (k > 0.85 && r() < 0.85 && clear(p, 9.5))
          put(d, h.side * off, (B) =>
            house(B, Math.min(4.2, bank * Math.min(1, (15 - off) / 5)), 4.2, 6 + r() * 2.5, -h.side, r),
          );
      }
      if (d % 22.5 < STEP && !atStop(d, -h.side)) {
        const off = 14 + r() * 8,
          p = at(d, -h.side * off);
        if (k > 0.85 && r() < 0.8 && clear(p, 10))
          put(d, -h.side * off, (B) => house(B, 0, 4.6, 6 + r() * 3, h.side, r));
      }
      // a little wooden bridge over to them
      if (d % 75 < STEP && k > 0.95 && !atStop(d, -h.side))
        put(d, -h.side * 7.5, (B) => {
          const red = [0.42, 0.07, 0.03],
            xs = [-2.6, -1.3, 0, 1.3, 2.6],
            ys = [0.06, 0.45, 0.62, 0.45, 0.06];
          for (let i = 0; i < 4; i++) {
            B.quad(
              [xs[i], ys[i], -0.8],
              [xs[i], ys[i], 0.8],
              [xs[i + 1], ys[i + 1], 0.8],
              [xs[i + 1], ys[i + 1], -0.8],
              WOOD,
            );
            for (const z of [-0.75, 0.75]) B.beam([xs[i], ys[i] + 0.6, z], [xs[i + 1], ys[i + 1] + 0.6, z], 0.1, red);
          }
          for (let i = 0; i < 5; i++) for (const z of [-0.75, 0.75]) B.box(xs[i], ys[i] + 0.3, z, 0.1, 0.62, 0.1, red);
        });
      // flowers along the verge
      if (r() < 0.3 && !atStop(d, -h.side)) {
        const p = at(d + r() * STEP, -h.side * (4.9 + r() * 0.5)),
          c = [
            [0.5, 0.12, 0.3],
            [0.6, 0.45, 0.04],
            [0.28, 0.18, 0.55],
          ][(r() * 3) | 0];
        leaves(q, p.x, 0.16, p.z, 0.24, [0.05, 0.12, 0.04], r() * 6);
        leaves(q, p.x, 0.34, p.z, 0.16, c, r() * 6);
      }
      // poles and sagging wires, up the hill side of the road
      if (d % 30 < STEP && !atStop(d, h.side) && k > 0.6) {
        const u = h.side * 4.85,
          e2 = Math.min(d1, d + 30);
        put(d, u, (B) => {
          B.box(0, 3.6, 0, 0.2, 7.2, 0.2, [0.15, 0.11, 0.08]);
          B.box(0, 6.7, 0, 1.3, 0.09, 0.09, [0.1, 0.08, 0.06]);
          B.box(-h.side * 0.45, 5.7, 0, 0.5, 0.12, 0.2, [1.0, 0.75, 0.4], 1.4);
        });
        if (hill(d + 30).side === h.side && hill(d + 30).k > 0.6 && e2 > d + 25)
          for (const [dx, y] of [
            [-0.5, 6.75],
            [0.5, 6.75],
            [0, 6.0],
          ]) {
            const A = P(d, u + dx, y),
              C = P(d + 15, u + dx, y - 0.4),
              E2 = P(d + 30, u + dx, y);
            q.beam(A, C, 0.035, [0.03, 0.03, 0.035]);
            q.beam(C, E2, 0.035, [0.03, 0.03, 0.035]);
          }
      }
    }
    // trees, thick between the legs, never near any part of the road
    for (let j = 0; j < look.trees; j++) {
      const m = r() < 0.5 ? -1 : 1,
        off = 7.5 + r() * r() * 34,
        p = at(d + r() * STEP, m * off),
        tall = 6 + r() * 6;
      if (atStop(d, m) || !clear(p, 7.2)) continue;
      // nothing grows out of the water
      if (look.water && m !== h.side && k > 0 && off < look.water[1] + 1) continue;
      const up = m === h.side && off < 15 && k > 0,
        y = up ? Math.min(4.9, (look.high + 2.5) * k) * Math.min(1, (15 - off) / 5) : 0;
      if (theme === 'gorge' && r() < 0.45)
        leaves(q, p.x, y + 2.0, p.z, 1.2 + r(), r() < 0.5 ? [0.32, 0.05, 0.02] : [0.4, 0.17, 0.02], r() * 6);
      else fir(q, p.x, Math.max(0, y) - 0.4, p.z, tall, 1.7 + r(), [0.022, 0.052, 0.03], r() * 3, 3, 7);
    }
    if (theme === 'reservoir' && d % 15 < STEP && k > 0.9 && !atStop(d, h.side)) {
      // wisteria tumbling over the top of the wall
      const p = at(d + r() * 5, h.side * 5.7);
      leaves(q, p.x, look.high + 0.1, p.z, 0.7 + r() * 0.5, [0.2, 0.09, 0.34], r() * 6);
    }
    if (theme === 'onsen') {
      // bamboo, red lanterns on a cord, and steam off the hot ground
      for (const m of [-1, 1]) {
        if (d % 7.5 < STEP && !atStop(d, m) && r() < 0.5) {
          const p = at(d, m * (8 + r() * 9));
          if (clear(p, 7.2))
            for (let i = 0; i < 4; i++) {
              const x = p.x + r() * 1.6 - 0.8,
                z = p.z + r() * 1.6 - 0.8,
                t = 4 + r() * 3;
              q.box(x, t / 2, z, 0.1, t, 0.1, [0.12, 0.26, 0.07]);
              leaves(q, x, t, z, 0.6, [0.09, 0.2, 0.05], r() * 6);
            }
        }
      }
      if (d % 12.5 < STEP && !atStop(d, h.side))
        put(d, h.side * 4.75, (B) => {
          B.box(0, 1.25, 0, 0.08, 2.5, 0.08, [0.16, 0.1, 0.07]);
          B.box(-h.side * 0.22, 2.3, 0, 0.34, 0.46, 0.34, [1.0, 0.16, 0.05], 1.6);
          B.box(-h.side * 0.22, 2.56, 0, 0.22, 0.06, 0.22, [0.05, 0.04, 0.03]);
          B.box(-h.side * 0.22, 2.04, 0, 0.22, 0.06, 0.22, [0.05, 0.04, 0.03]);
        });
      if (d % 30 < STEP && r() < 0.7) {
        const p = at(d, (r() < 0.5 ? -1 : 1) * (6 + r() * 5));
        if (clear(p, 5.5))
          for (let i = 0; i < 4; i++) {
            const s = new THREE.Sprite(steam());
            s.position.set(p.x + r() - 0.5, 0.5 + i * 0.9, p.z + r() - 0.5);
            s.scale.setScalar(1.4 + i * 0.8);
            group.add(s);
          }
      }
    }
    // the dark ridges either side of the whole pass, and the bigger trees under them
    if (d % 10 < STEP) {
      for (const m of [-1, 1]) {
        const p = at(d, m * (40 + r() * 35));
        if (clear(p, 26)) fir(q, p.x, -1, p.z, 11 + r() * 9, 4 + r() * 2, [0.018, 0.04, 0.026], r() * 3, 3, 7);
      }
      const s = Math.sin(pass.base),
        c = Math.cos(pass.base),
        along = (p) => p.x * s - p.z * c,
        a0 = along(at(d)),
        a1 = along(at(d + 10)),
        world = (a, b, y) => [a * s + b * c, y, -a * c + b * s],
        crest = (a) => 22 + Math.sin(a / 37) * 7 + Math.sin(a / 13) * 2.5;
      const lo = Math.min(a0, a1),
        hi = Math.max(a0, a1);
      if (hi - lo > 0.5)
        for (const [edge, m] of [
          [pass.lo - 75, -1],
          [pass.hi + 75, 1],
        ])
          if (theme === 'reservoir' && m > 0)
            // the reservoir itself, off to one side of the whole climb, with the far shore beyond
            (paint.quad(
              'grass',
              [
                world(lo, pass.hi + 150, -1),
                world(hi, pass.hi + 150, -1),
                world(hi, pass.hi + 190, crest(hi)),
                world(lo, pass.hi + 190, crest(lo)),
              ],
              [
                [lo, 0],
                [hi, 0],
                [hi, 50],
                [lo, 50],
              ],
              [0.035, 0.06, 0.06],
            ),
              q.quad(
                world(lo, pass.hi + 24, -0.03),
                world(hi, pass.hi + 24, -0.03),
                world(hi, pass.hi + 152, -0.03),
                world(lo, pass.hi + 152, -0.03),
                [0.03, 0.09, 0.17],
                0.2,
              ));
          else
            paint.quad(
              'grass',
              [
                world(lo, edge, -1),
                world(hi, edge, -1),
                world(hi, edge + m * 45, crest(hi)),
                world(lo, edge + m * 45, crest(lo)),
              ],
              [
                [lo, 0],
                [hi, 0],
                [hi, 50],
                [lo, 50],
              ],
              [0.035, 0.068, 0.046],
            );
      // and more hills behind those, each paler than the one in front
      if (look.layers && hi - lo > 0.5)
        for (const [edge, m] of [
          [pass.lo - 75, -1],
          [pass.hi + 75, 1],
        ])
          for (const [out, base, col, ph] of [
            [62, 38, [0.05, 0.085, 0.105], 1.7],
            [130, 58, [0.085, 0.115, 0.17], 4.1],
          ]) {
            const top = (a) => base + Math.sin(a / 61 + ph) * 11 + Math.sin(a / 23 + ph * 3) * 5;
            q.quad(
              world(lo, edge + m * (out - 10), -1),
              world(hi, edge + m * (out - 10), -1),
              world(hi, edge + m * (out + 40), top(hi)),
              world(lo, edge + m * (out + 40), top(lo)),
              col,
              0.12,
            );
          }
    }
  }
  // at each hairpin: chevrons round the outside, a curve mirror at the apex, and a lamp
  mirrorGeo ||= new THREE.CircleGeometry(0.46, 18);
  rimGeo ||= new THREE.RingGeometry(0.46, 0.58, 18);
  faceMat ||= new THREE.MeshBasicMaterial({ color: '#8fa9bd', side: THREE.DoubleSide });
  rimMat ||= new THREE.MeshBasicMaterial({ color: '#ff7a14', side: THREE.DoubleSide });
  for (const pin of pass.pins) {
    if (pin.d < d0 || pin.d >= d1) continue;
    const out = -pin.dir * road.m; // the outside of the bend
    for (const dd of [-14, -5, 4, 13]) {
      put(pin.d + dd, out * 5.6, (B) => {
        B.box(0, 0.5, 0, 0.1, 1.0, 0.1, [0.3, 0.3, 0.32]);
        // a yellow board lying along the road, with black chevrons pointing on round the bend
        B.box(0, 1.3, 0, 0.08, 0.7, 1.5, [1.0, 0.72, 0.02], 0.55);
        for (const z of [-0.35, 0.3])
          for (let i = -2; i <= 2; i++)
            B.box(-out * 0.05, 1.3 + i * 0.11, z - 0.16 + Math.abs(i) * 0.14, 0.03, 0.13, 0.19, [0.02, 0.02, 0.02]);
      });
    }
    const p = at(pin.d + 1, out * 5.3);
    put(pin.d + 1, out * 5.45, (B) => B.box(0, 1.5, 0, 0.12, 3.0, 0.12, [0.95, 0.34, 0.02], 0.5));
    for (const turn of [-0.55, 0.55]) {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(mirrorGeo, faceMat), new THREE.Mesh(rimGeo, rimMat));
      g.position.set(p.x + Math.sin(p.h) * turn * 1.15, 3.2, p.z - Math.cos(p.h) * turn * 1.15);
      // facing back into the bend, one toward each way in
      g.rotation.y = -(p.h + out * (Math.PI / 2) + turn * out);
      group.add(g);
    }
    lamp(pin.d - 8, out * 4.9, 5.4, sodium(0.85), 13, 2.6);
    put(pin.d - 8, out * 5.9, (B) => B.box(0, 2.8, 0, 0.14, 5.6, 0.14, [0.3, 0.31, 0.33]));
  }
  for (let d = Math.ceil(d0 / 70) * 70; d < d1; d += 70) {
    if (atStop(d, -1) || pass.pins.some((p) => Math.abs(p.d - d) < 35)) continue;
    const m = -hill(d).side;
    put(d, m * 5.2, (B) => {
      B.box(0, 2.8, 0, 0.14, 5.6, 0.14, [0.3, 0.31, 0.33]);
      B.box(-m * 0.5, 5.55, 0, 1.0, 0.1, 0.14, [0.3, 0.31, 0.33]);
      B.box(-m * 1.0, 5.48, 0, 0.42, 0.1, 0.24, [1, 0.46, 0.03], 5);
    });
    lamp(d, m * 4.2, 5.45, sodium(0.8), 10, 2.6);
  }
}
