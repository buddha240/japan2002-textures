// The rest of Kazami Island: the hill road to the lighthouse, the beach, the little harbour, the house you can
// stay at, the sea bath, the ramen stall and the old garage. Stop by something and use it; use again to get back in.
import { THREE, uni, Batch, litMat, canvasTex, rng } from './common.js';
import { sign, lampPost, ground, tires, toolbox, jack, crate, table } from './props.js';

export const SIZE = [95, 70];
const HILL = { x: 60, z: -34, R: 32, top: 7, H: 11 },
  WOOD = [0.2, 0.12, 0.06],
  WHITE = [0.55, 0.56, 0.54],
  STEEL = [0.2, 0.21, 0.23];

// how high the ground is: flat everywhere but the lighthouse hill
export function height(x, z) {
  const f = Math.max(0, Math.min(1, (HILL.R - Math.hypot(x - HILL.x, z - HILL.z)) / (HILL.R - HILL.top)));
  return HILL.H * f * f * (3 - 2 * f);
}

function hill(k) {
  const q = k.q,
    at = (r, a, up = 0) => {
      const x = HILL.x + Math.cos(a) * r,
        z = HILL.z + Math.sin(a) * r;
      return [x, height(x, z) + up, z];
    },
    N = 56;
  for (let i = 0; i < 18; i++) {
    const r0 = (i / 18) * HILL.R,
      r1 = ((i + 1) / 18) * HILL.R;
    for (let j = 0; j < N; j++) {
      const a = (j / N) * Math.PI * 2,
        b = ((j + 1) / N) * Math.PI * 2,
        s = 0.85 + k.r() * 0.3;
      q.quad(at(r0, a, 0.005), at(r1, a, 0.005), at(r1, b, 0.005), at(r0, b, 0.005), [0.07 * s, 0.11 * s, 0.05 * s]);
    }
  }
  // the road, winding twice round on the way up, with marker posts on the outside
  const M = 260,
    road = (f) => [HILL.R - 1 - f * (HILL.R - 7), Math.PI - f * Math.PI * 4];
  for (let i = 0; i < M; i++) {
    const [r, a] = road(i / M),
      [s, b] = road((i + 1) / M);
    q.quad(
      at(r - 2.2, a, 0.09),
      at(r + 2.2, a, 0.09),
      at(s + 2.2, b, 0.09),
      at(s - 2.2, b, 0.09),
      [0.085, 0.085, 0.095],
    );
    q.quad(at(r + 2, a, 0.11), at(r + 2.2, a, 0.11), at(s + 2.2, b, 0.11), at(s + 2, b, 0.11), WHITE, 0.15);
    if (i % 2 === 0)
      q.quad(
        at(r - 0.08, a, 0.11),
        at(r + 0.08, a, 0.11),
        at(s + 0.08, b, 0.11),
        at(s - 0.08, b, 0.11),
        [0.6, 0.45, 0.05],
        0.12,
      );
    if (i % 9 === 0) {
      const [x, y, z] = at(r + 2.7, a);
      q.box(x, y + 0.4, z, 0.14, 0.8, 0.14, WHITE);
      q.box(x, y + 0.85, z, 0.18, 0.14, 0.18, [1, 0.45, 0.05], 3);
    }
  }
  // the light on top
  const x = HILL.x + 3,
    z = HILL.z - 3,
    y = HILL.H;
  for (let i = 0; i < 6; i++)
    q.box(x, y + i * 1.8 + 0.9, z, 3 - i * 0.22, 1.8, 3 - i * 0.22, i % 2 ? [0.3, 0.05, 0.03] : WHITE, 0.12);
  q.box(x, y + 11.5, z, 1.7, 1.4, 1.7, [1.0, 0.9, 0.55], 4);
  q.box(x, y + 12.4, z, 2.1, 0.3, 2.1, [0.05, 0.05, 0.06]);
  k.walls.push([x - 1.5, x + 1.5, z - 1.5, z + 1.5]);
  k.lamp.push({ p: [x, y + 11.5, z], c: [1.6, 1.3, 0.7], s: 12 });
  q.box(HILL.x - 4, y + 0.45, HILL.z - 4, 2.2, 0.1, 0.6, WOOD);
  sign(k, '風見灯台', 'KAZAMI LIGHT', x, y + 2.4, z + 1.55, 2.6, 0.7, 0, '#f1ead8', '#14345a', 'mincho');
}

function beach(k) {
  const q = k.q,
    Z = SIZE[1];
  ground(k, -95, -38, 38, Z, [0.33, 0.3, 0.2], 4);
  // down into the water
  q.quad([-95, 0.02, Z], [-38, 0.02, Z], [-38, -1.8, Z + 12], [-95, -1.8, Z + 12], [0.27, 0.25, 0.17]);
  // shells, stones and footprints in the sand
  for (let i = 0; i < 520; i++) {
    const s = 0.08 + k.r() * 0.16;
    q.box(
      -94 + k.r() * 55,
      0.012,
      39 + k.r() * 30,
      s,
      0.02,
      s * 1.6,
      k.r() < 0.2 ? [0.55, 0.52, 0.45] : [0.2, 0.17, 0.11],
    );
  }
  for (let x = -94; x < -38; x += 2) q.box(x, -1.2 + k.r() * 0.1, Z + 8 + k.r(), 1.6, 0.03, 0.2, [0.7, 0.8, 0.95], 0.6);
  // the fire, in its ring of stones, with logs to sit on
  const [fx, fz] = [-66, 54];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    q.box(fx + Math.cos(a) * 0.9, 0.12, fz + Math.sin(a) * 0.9, 0.34, 0.24, 0.34, STEEL);
  }
  for (const h of [0.4, 2.0, -1.1])
    q.beam([fx - Math.cos(h) * 0.7, 0.1, fz - Math.sin(h) * 0.7], [fx, 0.7, fz], 0.16, WOOD);
  for (const [x, z, w, d] of [
    [fx - 2.6, fz, 0.5, 2.4],
    [fx, fz + 2.6, 2.4, 0.5],
    [fx + 2.6, fz, 0.5, 2.4],
  ])
    q.box(x, 0.25, z, w, 0.45, d, WOOD);
  k.round.push([fx, fz, 1.1]);
  k.L.push({ p: [fx, 1.4, fz], c: [1.5, 0.75, 0.22], r: 13 });
  crate(k, fx + 4, fz + 2);
}

function harbour(k) {
  const q = k.q,
    Z = SIZE[1];
  q.box(34, -0.9, Z + 6, 40, 0.3, 4, WOOD);
  for (let x = 16; x <= 52; x += 6) q.box(x, -1.4, Z + 7.8, 0.4, 1.4, 0.4, WOOD);
  // three squid boats, strung with their big white bulbs
  for (const x of [18, 34, 50]) {
    const z = Z + 11.5;
    q.box(x, -1.1, z, 9, 1.4, 3.2, WHITE);
    q.box(x, -0.45, z, 9.2, 0.14, 3.4, [0.05, 0.14, 0.32]);
    for (let d = -4.3; d < 4.4; d += 0.55) q.box(x + d, -0.37, z, 0.04, 0.02, 3.3, [0.03, 0.06, 0.14]);
    for (let d = -4.4; d <= 4.4; d += 1.1) q.box(x + d, -0.05, z + 1.65, 0.07, 0.66, 0.07, STEEL);
    q.box(x, 0.28, z + 1.65, 9, 0.06, 0.06, STEEL);
    for (const [d, e, c] of [
      [-2.9, -0.7, [0.05, 0.25, 0.5]],
      [-2.0, -0.8, [0.5, 0.5, 0.52]],
      [-0.3, -0.9, [0.6, 0.3, 0.03]],
    ]) {
      q.box(x + d, -0.15, z + e, 0.75, 0.45, 0.6, c, 0.05);
      q.box(x + d, 0.09, z + e, 0.66, 0.04, 0.5, [0.75, 0.78, 0.82], 0.15);
    }
    for (const d of [-0.9, 0.9]) q.box(x + 2.6 + d * 0.55, 0.7, z + 1.12, 0.6, 0.55, 0.04, [0.06, 0.09, 0.14]);
    q.box(x + 2.6, -0.1, z + 1.12, 0.6, 0.8, 0.04, [0.05, 0.14, 0.32]);
    q.box(x + 2.6, 1.28, z, 2.6, 0.12, 2.4, [0.3, 0.05, 0.03]);
    q.box(x + 2.6, 0.4, z, 2.4, 1.6, 2.2, WHITE);
    q.box(x + 2.6, 0.7, z - 1.12, 1.8, 0.6, 0.04, [1, 0.8, 0.5], 1.2);
    for (const m of [-3.6, 1]) q.box(x + m, 1.0, z, 0.1, 2.8, 0.1, STEEL);
    q.box(x - 1.3, 2.25, z, 4.6, 0.04, 0.04, STEEL);
    for (let i = 0; i < 7; i++) {
      q.box(x - 3.4 + i * 0.7, 2.0, z, 0.34, 0.42, 0.34, [0.9, 0.95, 1.0], 2.4);
      if (i % 2 === 0) k.lamp.push({ p: [x - 3.4 + i * 0.7, 2.0, z], c: [0.8, 0.9, 1.0], s: 3 });
    }
    k.L.push({ p: [x, 3, Z + 4], c: [0.7, 0.85, 1.05], r: 12 });
  }
  sign(k, '風見漁港', 'FISHING HARBOUR', 34, 2.2, Z - 0.3, 6, 1.0, Math.PI, '#14345a', '#fff6e0', 'brush');
}

function house(k) {
  const q = k.q,
    [x, z] = [-55, -56];
  q.box(x, 1.7, z, 10, 3.4, 6, WOOD);
  for (const m of [-1, 1])
    q.quad([x - 6, 3.3, z + m * 4], [x + 6, 3.3, z + m * 4], [x + 6, 5.4, z], [x - 6, 5.4, z], [0.09, 0.11, 0.15]);
  for (const s of [-5, 5]) q.tri([x + s, 3.4, z - 3], [x + s, 3.4, z + 3], [x + s, 5.2, z], WOOD);
  for (const s of [-3, 3]) q.box(x + s, 1.6, z + 3.03, 2.2, 1.3, 0.05, [1.0, 0.75, 0.4], 1.1);
  q.box(x, 1.15, z + 3.03, 1.3, 2.3, 0.05, [0.1, 0.06, 0.03]);
  q.box(x, 0.2, z + 4, 10, 0.3, 2, [0.28, 0.18, 0.09]);
  k.walls.push([x - 5, x + 5, z - 3, z + 3]);
  k.L.push({ p: [x, 2.4, z + 4.5], c: [1.6, 1.0, 0.45], r: 10 });
  sign(k, '貸別荘 かもめ', 'SEAGULL HOUSE', x, 2.9, z + 3.1, 4.4, 0.8, 0, '#f1ead8', '#5a2a0a', 'brush');
}

function garage(k) {
  const q = k.q,
    [x, z] = [-14, -60],
    tin = [0.17, 0.19, 0.2];
  q.box(x, 2, z - 3, 12, 4, 0.2, tin);
  for (const s of [-6, 6]) q.box(x + s, 2, z, 0.2, 4, 6, tin);
  q.box(x, 4.1, z, 12.6, 0.2, 6.8, [0.25, 0.1, 0.05]);
  for (let i = -5.5; i <= 5.5; i += 0.8) q.box(x + i, 2, z - 2.86, 0.1, 3.9, 0.06, STEEL);
  q.box(x, 3.6, z - 0.5, 2.4, 0.08, 0.2, [0.9, 0.95, 1.0], 3);
  k.L.push({ p: [x, 3.2, z], c: [1.2, 1.35, 1.5], r: 10 });
  for (const s of [-6, 6]) k.walls.push([x + s - 0.1, x + s + 0.1, z - 3, z + 3]);
  k.walls.push([x - 6, x + 6, z - 3.1, z - 0.5]);
  sign(k, '古田モータース', 'FURUTA MOTORS', x, 4.6, z + 3.3, 8, 0.9, 0, '#f1ead8', '#a4231b', 'heavy');
  tires(k, x - 4.6, z + 0.6, 4);
  tires(k, x - 3.6, z, 3);
  toolbox(k, x + 3.6, z);
  jack(k, x + 4.6, z + 1.6);
}

function bath(k) {
  const q = k.q,
    [x, z] = [74, 46];
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2,
      s = 0.7 + k.r() * 0.6;
    q.box(x + Math.cos(a) * 4.4, 0.3, z + Math.sin(a) * 3.4, s + 0.3, s * 0.8, s + 0.3, [0.2, 0.2, 0.2]);
  }
  q.box(x, 0.25, z, 7.6, 0.06, 5.8, [0.03, 0.16, 0.19], 0.45);
  for (let i = 0; i < 46; i++)
    q.box(x - 3.5 + k.r() * 7, 0.29, z - 2.7 + k.r() * 5.4, 0.3 + k.r() * 0.7, 0.01, 0.05, [0.06, 0.24, 0.28], 0.3);
  k.walls.push([x - 4.8, x + 4.8, z - 3.8, z + 3.8]);
  q.box(x + 9, 1.3, z, 4, 2.6, 5, WOOD);
  q.box(x + 9, 2.75, z, 4.8, 0.3, 5.8, [0.09, 0.11, 0.15]);
  q.box(x + 6.97, 1.2, z, 0.04, 1.6, 1.6, [0.05, 0.1, 0.4], 0.3);
  k.walls.push([x + 7, x + 11, z - 2.5, z + 2.5]);
  k.L.push({ p: [x, 1.8, z], c: [0.5, 0.9, 0.85], r: 8 });
  sign(k, 'ゆ', 'SEA BATH', x + 6.9, 2.1, z, 1.6, 0.9, -Math.PI / 2, '#14345a', '#fff6e0', 'brush');
}

function ramen(k) {
  const q = k.q,
    [x, z] = [44, 50],
    red = [0.4, 0.04, 0.03];
  q.box(x, 0.55, z, 4.4, 1.1, 1.4, WOOD);
  q.box(x, 1.14, z - 0.2, 4.8, 0.1, 1.9, [0.3, 0.2, 0.1]);
  for (const s of [-2.2, 2.2]) q.box(x + s, 1.4, z + 0.6, 0.12, 2.8, 0.12, WOOD);
  q.box(x, 2.85, z, 5.2, 0.14, 2.2, red, 0.15);
  for (let i = -2; i <= 2; i++) q.box(x + i * 0.9, 2.4, z - 1.05, 0.8, 0.7, 0.04, [0.05, 0.1, 0.35], 0.25);
  for (const s of [-2.6, 2.6]) {
    q.box(x + s, 2.2, z - 1.1, 0.45, 0.65, 0.45, [1.0, 0.25, 0.1], 2.4);
    k.lamp.push({ p: [x + s, 2.2, z - 1.1], c: [1.3, 0.4, 0.2], s: 3 });
  }
  for (let i = -1.5; i <= 1.5; i++) q.box(x + i, 0.35, z - 1.5, 0.4, 0.7, 0.4, WOOD);
  k.walls.push([x - 2.4, x + 2.4, z - 1.7, z + 0.8]);
  k.L.push({ p: [x, 2.3, z - 1], c: [1.8, 1.0, 0.45], r: 9 });
  sign(k, 'ラーメン', 'RAMEN', x, 3.4, z - 1.1, 3.4, 0.9, Math.PI, '#a4231b', '#fff6e0', 'pop');
  table(k, x - 6, z, 1, 0.6, 0.55);
}

function lot(k) {
  const q = k.q,
    [X, Z] = SIZE;
  for (let x = -34; x <= 38; x += 3) q.box(x, 0.011, 35.5, 0.1, 0.012, 5, WHITE, 0.08);
  for (const [cx, cz, r] of [
    [-16, 0, 8],
    [18, 0, 9],
    [-16, 0, 6.6],
    [1, 6, 12],
    [-48, -10, 7],
  ])
    for (let i = 0; i < 70; i++) {
      const a = (i / 70) * Math.PI * (i % 7 === 0 ? 1 : 1.5) + cx;
      for (const w of [r, r + 1.3]) {
        const p = (t) => [cx + Math.cos(t) * w, 0.009, cz + Math.sin(t) * w],
          s = (t) => [cx + Math.cos(t) * (w + 0.16), 0.009, cz + Math.sin(t) * (w + 0.16)];
        q.quad(p(a), s(a), s(a + 0.07), p(a + 0.07), [0.035, 0.035, 0.038]);
      }
    }
  for (let i = 0; i < 420; i++) {
    const along = k.r() < 0.6,
      x = along ? -X + k.r() * X * 2 : (k.r() < 0.5 ? -1 : 1) * (X - k.r() * 1.6),
      z = along ? (k.r() < 0.5 ? -1 : 1) * (Z - k.r() * 1.6) : -Z + k.r() * Z * 2;
    if (x < -38 && z > 36) continue;
    q.tri([x - 0.14, 0, z], [x + 0.14, 0, z], [x + k.r() * 0.2 - 0.1, 0.2 + k.r() * 0.35, z], [0.06, 0.11, 0.045]);
  }
}
const puffs = new Map(); // one painting per colour: every painted picture is kept for repainting

export function build(k) {
  lot(k);
  hill(k);
  beach(k);
  harbour(k);
  k.man(14, 18, 68.4, 3.14, 'work', null);
  house(k);
  garage(k);
  bath(k);
  ramen(k);
  for (const [x, z] of [
    [-70, -20],
    [-40, -30],
    [-44, 22],
    [24, 22],
    [58, 30],
    [20, -56],
    [-70, 20],
    [86, 4],
  ])
    lampPost(k, x, z, 9);
  k.man(10, -14, -57.6, 3.14, 'work', null);
  k.man(2, -69, 53, -1.4, 'can', null);
  k.man(7, -63, 57, 0.6, 'peace', null);
  k.man(11, 44, 51.6, 0, 'crossed', null);
  // flames that lick about, and steam off the bath
  const soft = (col, add) => {
      let tex = puffs.get(col);
      if (!tex)
        tex = canvasTex(64, 64, (g, cw, ch, k = 1) => {
          const f = g.createRadialGradient(32, 32, 2, 32, 32, 31);
          f.addColorStop(0, col);
          f.addColorStop(1, '#00000000');
          g.fillStyle = f;
          g.fillRect(0, 0, cw, ch);
          if (k >= 2) {
            const r = rng(add ? 41 : 97);
            g.save();
            g.globalCompositeOperation = 'source-atop';
            for (let i = 0; i < 10; i++) {
              const px = 14 + r() * 36,
                py = 14 + r() * 36,
                rad = 7 + r() * 10;
              const p = g.createRadialGradient(px, py, 1, px, py, rad);
              p.addColorStop(0, add ? 'rgba(255,230,150,0.22)' : 'rgba(255,255,255,0.20)');
              p.addColorStop(1, 'rgba(0,0,0,0)');
              g.fillStyle = p;
              g.beginPath();
              g.arc(px, py, rad, 0, 7);
              g.fill();
            }
            g.restore();
          }
        });
      puffs.set(col, tex);
      return new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
      });
    },
    sprites = (n, mat) =>
      Array.from({ length: n }, (_, i) => {
        const s = new THREE.Sprite(mat);
        s.userData.q = i / n;
        k.W.add(s);
        return s;
      });
  k.flames = sprites(7, soft('#ff801088', true));
  const mist = soft('#ffffff55', false);
  mist.opacity = 0.5;
  k.steam = sprites(8, mist);
  const g = new THREE.BufferGeometry(),
    N = 360;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3).fill(-99), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  k.fw = new THREE.Points(
    g,
    new THREE.PointsMaterial({
      size: 3,
      sizeAttenuation: false,
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  k.fw.frustumCulled = false;
  k.W.add(k.fw);
  k.bursts = [];
  // what comes up on the line
  const sq = new Batch(),
    pale = [0.75, 0.45, 0.42];
  sq.tri([-0.14, 0, 0], [0.14, 0, 0], [0, 0.55, 0], pale, 0.6);
  sq.box(0, -0.06, 0, 0.2, 0.14, 0.12, pale, 0.6);
  for (let i = -2; i <= 2; i++) sq.beam([i * 0.045, -0.1, 0], [i * 0.08, -0.42, 0], 0.025, pale, 0.5);
  const one = sq.mesh(litMat());
  k.squid = [0, 1, 2, 3, 4].map(() => {
    const m = one.clone();
    m.visible = false;
    k.W.add(m);
    return m;
  });
}

function launch(k, G) {
  const n = k.bursts.length ? (k.bursts.at(-1).n + 1) % 3 : 0;
  if (k.bursts.length > 2) k.bursts.shift();
  k.bursts.push({
    n,
    t: 0,
    x: -76 + Math.random() * 24,
    y: 17 + Math.random() * 8,
    z: SIZE[1] + 14,
    hue: Math.random(),
  });
  G.audio?.hit?.(900, 0.05, 0.7, 'highpass');
}
function burst(k, dt, G) {
  const p = k.fw.geometry.attributes.position,
    c = k.fw.geometry.attributes.color,
    col = new THREE.Color();
  for (const b of k.bursts) {
    const was = b.t;
    b.t += dt;
    if (was < 1.1 && b.t >= 1.1) G.audio?.hit?.(130, 0.2, 1.1, 'lowpass');
    const f = b.t - 1.1;
    for (let i = 0; i < 120; i++) {
      const j = b.n * 120 + i;
      let pos = [0, -99, 0],
        lum = 0;
      if (f < 0 && i < 6) {
        pos = [b.x, (b.y * b.t) / 1.1 - i * 0.25, b.z];
        lum = 0.8;
      } else if (f >= 0 && f < 2.4) {
        const y = 1 - (2 * (i + 0.5)) / 120,
          r = Math.sqrt(1 - y * y),
          a = i * 2.39996,
          d = 8 * (1 - Math.exp(-f * 2.4));
        pos = [b.x + Math.cos(a) * r * d, b.y + y * d - f * f * 0.8, b.z + Math.sin(a) * r * d];
        lum = 1 - f / 2.4;
      }
      p.setXYZ(j, ...pos);
      col.setHSL((b.hue + (i % 3) * 0.03) % 1, 0.9, 0.6).multiplyScalar(lum);
      c.setXYZ(j, col.r, col.g, col.b);
    }
  }
  p.needsUpdate = c.needsUpdate = true;
}

const CATCH = [
  'A small mackerel. You let it go. It seems fine about it.',
  'A squid, very surprised. Back it goes.',
  'Nothing. That is also fishing.',
  'A boot. Somebody is walking about with one boot.',
  'A good fat horse mackerel. The ramen man says he will take it.',
];
// somewhere to get out for a bit: where the car has to be, and where you look from there
const view = (cam, look, lines, more) => ({ cam, look, lines, ...more });
export function spots(k, G, { talk, cut, tyres }) {
  const open = (v) => () => cut(() => (k.view = { ...v, t: 0, i: 0 })),
    top = HILL.H;
  return [
    [
      HILL.x - 3,
      HILL.z + 1,
      'Look out from the top',
      open(
        view(
          [HILL.x - 5, top + 1.7, HILL.z - 2],
          [HILL.x - 70, 2, HILL.z + 30],
          [
            'The whole island, small. The ferry lights, smaller.',
            'The big light goes round. You wait for it each time.',
          ],
        ),
      ),
      6,
    ],
    [
      -66,
      49,
      'Sit by the fire',
      open(
        view(
          [-66, 1.25, 57.6],
          [-66, 1.1, 40],
          ['Somebody pokes the fire. Sparks go up.', 'Nobody has said anything in a while. It is fine.'],
        ),
      ),
      7,
    ],
    [-57, 49, 'Set off a firework', () => launch(k, G), 6],
    [
      48,
      64,
      'Drop a line off the harbour',
      open(
        view(
          [46, 1.5, 72.6],
          [44, -0.6, 92],
          ['The float bobs. You watch it.', () => CATCH[Math.floor(Math.random() * CATCH.length)]],
        ),
      ),
      8,
    ],
    [18, 64, 'Help out on the squid boat', () => cut(() => shift(k, G, talk, cut)), 9],
    [
      -55,
      -47,
      'Stay the night at Seagull House',
      () =>
        cut(() => {
          k.morning = true;
          k.view = {
            ...view(
              [-55, 3, -63],
              [-55, 5.5, -120],
              [
                'You sleep like a stone with the window open.',
                'Gulls. Then the sky going orange over the water.',
                'No rush. The boat goes when you do.',
              ],
            ),
            t: 0,
            i: 0,
          };
        }),
      8,
    ],
    [
      68,
      46,
      'Have a soak in the sea bath',
      open(
        view(
          [75, 1.15, 45],
          [40, 1.6, 90],
          ['Hot water, cold air.', 'You can hear the boats knocking together.', 'Your arms forget they were steering.'],
        ),
      ),
      7,
    ],
    [
      44,
      45,
      'Have a bowl of ramen',
      open(
        view(
          [44, 1.5, 47.7],
          [44, 1.25, 54],
          [
            'Salt ramen. He does not ask, he just makes it.',
            'Too hot. You eat it anyway.',
            'He says pay him next time.',
          ],
        ),
      ),
      6,
    ],
    [
      -14,
      -53,
      'Talk to old Furuta',
      () =>
        talk([
          {
            who: 'Old Furuta',
            text: 'I have a few sets of tyres lying about. Want to borrow some?',
            choices: [
              { text: 'Slidey ones', do: () => tyres('slidey') },
              { text: 'Grippy ones', do: () => tyres('grippy') },
              { text: 'My own', do: () => tyres(null) },
            ],
          },
        ]),
      7,
    ],
  ];
}

export function tick(k, G, dt, t) {
  for (const s of k.flames) {
    const q = (s.userData.q + t * 0.9) % 1,
      w = 1.5 * (1 - q) + 0.2;
    s.position.set(
      -66 + Math.sin(t * 7 + s.userData.q * 20) * 0.25 * q,
      0.35 + q * 1.7,
      54 + Math.cos(t * 5 + q * 9) * 0.2,
    );
    s.scale.set(w, w * 1.3, 1);
  }
  for (const s of k.steam) {
    const q = (s.userData.q + t * 0.08) % 1;
    s.position.set(74 + Math.sin(s.userData.q * 40) * 3, 0.5 + q * 2.2, 46 + Math.cos(s.userData.q * 23) * 2);
    s.scale.setScalar(Math.sin(q * Math.PI) * 2.2 + 0.1);
  }
  burst(k, dt, G);
  // morning after a night at the house: the sky turns and stays turned until you leave
  k.day = k.morning ? Math.min(1, (k.day || 0) + dt / 9) : 0;
  k.sky.uDawn.value = k.day * 0.9;
  if (k.day) {
    const mix = (u, to) => u.value.lerp(new THREE.Color(...to), k.day);
    mix(uni.uFog, [0.42, 0.27, 0.24]);
    mix(uni.uAmb, [0.5, 0.4, 0.36]);
  }
  const v = k.view;
  if (v?.up != null) v.up += dt;
  k.squid.forEach((m, i) => {
    const f = v?.up != null ? Math.min(1, v.up / 1.3 - i * 0.06) : 0;
    m.visible = !!m.userData.on && f > 0 && v.up < 3.5;
    m.position.set(16.8 + i * 0.55, -1.9 + Math.max(0, f) * 2.3, 83.6);
    m.rotation.z = Math.sin(t * 9 + i * 2) * 0.35;
  });
  // the box is full: once the last lot is over the side
  if (v?.full && v.up > 1.6 && !G.busy) {
    const box = v.full;
    v.full = null;
    box();
  }
  if (k.later && !G.busy) {
    const f = k.later;
    k.later = null;
    f();
  }
  if (!v) return;
  v.t += dt;
  if (v.i < v.lines.length && v.t > 0.6 + v.i * 7) {
    const line = v.lines[v.i++];
    G.sub('', typeof line === 'function' ? line() : line, 5.5);
  }
  const { look, cam } = G,
    [x, y, z] = v.cam,
    a = Math.atan2(v.look[0] - x, -(v.look[2] - z)) + (look.yaw * Math.PI) / 180,
    pitch = Math.atan2(v.look[1] - y, Math.hypot(v.look[0] - x, v.look[2] - z)) + (look.pitch * Math.PI) / 180;
  cam.up.set(0, 1, 0);
  cam.position.set(x, y, z);
  cam.lookAt(x + Math.sin(a) * Math.cos(pitch), y + Math.sin(pitch), z - Math.cos(a) * Math.cos(pitch));
  cam.fov = 62;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
}

// a night's work on the squid boat: haul, box, ice. Paid by the box, stop after any one of them
const HAULS = [
  'Up they come, inking everything.',
  'The line is heavier than it looks.',
  'Old Gen nods. That is high praise.',
  'One gets you right in the sleeve.',
  'The lamps hum. The water boils with them.',
];
function shift(k, G, talk, cut) {
  let hauls = 0,
    squid = 0;
  const S = () => G.save,
    done = () => cut(() => (k.view = null)),
    breakfast = () =>
      talk([
        {
          who: 'Old Gen',
          text: 'Breakfast on the harbour wall? Rice, egg, the little ones we cannot sell.',
          choices: [
            {
              text: 'Yes please',
              do: () =>
                cut(() => {
                  k.morning = true;
                  k.view = {
                    ...view(
                      [30, 1.7, 73],
                      [22, 2.5, 30],
                      ['Squid on hot rice. Nothing has ever been this good.', 'The sun comes up while you eat.'],
                    ),
                    t: 0,
                    i: 0,
                  };
                }),
            },
            { text: 'Another time', do: done },
          ],
        },
      ]),
    box = () => {
      const n = squid,
        // asked once the last question has closed
        more = (first) =>
          (k.later = () =>
            talk([
              {
                who: 'Old Gen',
                text: first,
                choices: [
                  { text: 'Another box', do: () => {} },
                  { text: 'That is me for tonight', do: () => (k.later = breakfast) },
                ],
              },
            ]));
      squid = hauls = 0;
      talk([
        {
          who: 'Old Gen',
          text: `That box is full. ${n} squid, iced. Money, or a bag of squid?`,
          choices: [
            {
              text: `Money (${n * 150} yen)`,
              do: () => {
                S().cash += n * 150;
                G.store();
                more('There you go. Fancy filling another?');
              },
            },
            { text: 'Squid, please', do: () => more('Tasha can cook them. Fancy filling another?') },
          ],
        },
      ]);
    };
  G.sub('', 'Old Gen hands you gloves. "Pull when you like. They are not going anywhere."', 6);
  k.view = {
    ...view([15.6, 1.0, 80.2], [19, -0.3, 85], []),
    t: 0,
    i: 0,
    label: 'Haul in a line',
    up: 9,
    act() {
      const v = k.view;
      if (v.up < 1.6) return;
      v.up = 0;
      const n = 2 + Math.floor(Math.random() * 4);
      k.squid.forEach((m, i) => (m.userData.on = i < n));
      squid += n;
      G.audio?.hit?.(600, 0.12, 0.5, 'lowpass');
      G.sub('', `${n} on the line. ${HAULS[Math.floor(Math.random() * HAULS.length)]}`, 4);
      if (++hauls >= 4) v.full = box;
    },
  };
}
