// The lake off the loop: once round, water on your right, land on your left. No clock on it and nowhere you have to be
import { THREE, canvasTex, rng } from './common.js';
import { fir, leaves } from './green.js';
import { house, lantern } from './pass.js';

const DS = 5,
  R = 640;
// a ring of road, driven clockwise, with enough wobble that it never feels like a circle. Shaped like any other road
export function makeLake(rest) {
  const pt = (a) => {
      const r = R + 46 * Math.sin(3 * a) + 24 * Math.sin(7 * a + 1) - 24 * Math.sin(1);
      return [R - r * Math.cos(a), -r * Math.sin(a)];
    },
    xs = [],
    zs = [];
  let len = 0,
    last = pt(0),
    due = 0;
  // the points every few metres along it
  for (let i = 0; i <= 4000; i++) {
    const p = pt((i / 4000) * Math.PI * 2),
      step = Math.hypot(p[0] - last[0], p[1] - last[1]);
    while (len + step >= due) {
      const f = step ? (due - len) / step : 0;
      xs.push(last[0] + (p[0] - last[0]) * f);
      zs.push(last[1] + (p[1] - last[1]) * f);
      due += DS;
    }
    len += step;
    last = p;
  }
  len = Math.floor(len);
  const N = xs.length,
    h = xs.map((x, i) => {
      const a = Math.max(0, i - 1),
        b = Math.min(N - 1, i + 1);
      return Math.atan2(xs[b] - xs[a], -(zs[b] - zs[a]));
    });
  for (let i = 1; i < N; i++) h[i] += Math.round((h[i - 1] - h[i]) / (Math.PI * 2)) * Math.PI * 2;
  const at = (d, off = 0) => {
    const f = Math.max(0, Math.min(N - 1.001, d / DS)),
      i = Math.floor(f),
      q = f - i,
      hh = h[i] + (h[i + 1] - h[i]) * q;
    return {
      x: xs[i] + (xs[i + 1] - xs[i]) * q + Math.cos(hh) * off,
      z: zs[i] + (zs[i + 1] - zs[i]) * q + Math.sin(hh) * off,
      h: hh,
    };
  };
  const zone = () => 'lake';
  return {
    lake: true,
    name: 'the lake road',
    len,
    seed: 71,
    at,
    zones: [{ a: 0, b: 1e9, k: 'lake' }],
    zone,
    tunnels: [],
    rise: () => 0,
    stops: [
      { s: Math.round(len * 0.34), k: 'lakeside' },
      { s: Math.round(len * 0.68), k: 'overlook' },
      { s: len, k: rest, dest: 1 },
    ],
    side: [],
    passes: [],
    inPass: () => false,
    cross: [],
    rail: [],
    toll: [],
    m: 1,
    bend: (d) => (at(d + 8).h - at(d - 8).h) / 16,
  };
}

// a swan pedal boat, asleep on its rope
export function swan(B) {
  const white = [0.78, 0.78, 0.74];
  B.box(0, 0.3, 0.2, 1.5, 0.55, 2.3, white);
  B.tri([-0.75, 0.55, 1.3], [0.75, 0.55, 1.3], [0, 1.25, 2.1], white);
  B.beam([0, 0.55, -0.85], [0, 1.7, -1.35], 0.26, white);
  B.beam([0, 1.7, -1.35], [0, 2.15, -1.1], 0.22, white);
  B.box(0, 2.2, -1.18, 0.34, 0.3, 0.46, white);
  B.box(0, 2.14, -1.5, 0.14, 0.1, 0.26, [0.8, 0.36, 0.02]);
  for (const x of [-0.6, 0.6]) B.box(x, 1.15, 0.55, 0.06, 1.2, 0.06, [0.5, 0.06, 0.04]);
  B.box(0, 1.78, 0.55, 1.45, 0.08, 1.2, [0.5, 0.06, 0.04]);
}
export function reeds(q, x, y, z, r) {
  for (let i = 0; i < 9; i++) {
    const a = x + r() * 1.6 - 0.8,
      b = z + r() * 1.6 - 0.8,
      t = 0.7 + r() * 0.9,
      lean = r() * 0.3 - 0.15;
    q.beam([a, y, b], [a + lean, y + t, b + lean], 0.035, [0.13, 0.17, 0.06]);
    if (i % 3 === 0) q.box(a + lean, y + t, b + lean, 0.08, 0.24, 0.08, [0.16, 0.08, 0.03]);
  }
}
let mistMat;
export function mist(x, y, z, w) {
  if (!mistMat) {
    const tex = canvasTex(64, 64, (g, cw, ch, k = 1) => {
      const f = g.createRadialGradient(32, 32, 2, 32, 32, 31);
      f.addColorStop(0, '#ffffffaa');
      f.addColorStop(1, '#ffffff00');
      g.fillStyle = f;
      g.fillRect(0, 0, cw, ch);
      if (k >= 2) {
        const r = rng(71);
        g.save();
        g.globalCompositeOperation = 'source-atop';
        for (let i = 0; i < 14; i++) {
          const px = 12 + r() * 40,
            py = 18 + r() * 28,
            rx = 10 + r() * 14,
            ry = 2.5 + r() * 4;
          const p = g.createRadialGradient(px, py, 1, px, py, rx);
          p.addColorStop(0, i % 3 ? 'rgba(255,255,255,0.22)' : 'rgba(180,200,220,0.16)');
          p.addColorStop(1, 'rgba(255,255,255,0)');
          g.save();
          g.translate(px, py);
          g.scale(1, ry / rx);
          g.fillStyle = p;
          g.beginPath();
          g.arc(0, 0, rx, 0, 7);
          g.fill();
          g.restore();
        }
        g.restore();
      }
    });
    mistMat = new THREE.SpriteMaterial({
      map: tex,
      opacity: 0.13,
      depthWrite: false,
      color: '#aebccb',
    });
  }
  const s = new THREE.Sprite(mistMat);
  s.position.set(x, y, z);
  s.scale.set(w, w * 0.18, 1);
  return s;
}
const SHORE = 9.5,
  WATER = -0.55;
// a wooden pier with a lamp at the end, along local x
export function pier(B, long) {
  const wood = [0.2, 0.12, 0.06];
  B.box(long / 2, -0.12, 0, long, 0.14, 2.0, wood);
  for (let x = 1; x < long; x += 2.4)
    for (const z of [-0.85, 0.85]) B.box(x, -0.4, z, 0.18, 0.8, 0.18, [0.09, 0.06, 0.035]);
  B.box(long - 0.3, 0.9, 0.8, 0.12, 2.0, 0.12, [0.14, 0.1, 0.07]);
  B.box(long - 0.3, 2.0, 0.8, 0.34, 0.4, 0.34, [1.0, 0.62, 0.24], 2.6);
}
// one ten metre step of the way round
export function lakeStretch({ road, d, e, q, put, strip, P, lamp, sodium, group, atStop, r, sh }) {
  // the verge, the stony edge, then water as far as the far shore
  strip(d, e, 4.1, SHORE - 1.6, 0, 0, sh([0.07, 0.1, 0.05]));
  q.quad(P(d, SHORE - 1.6, 0), P(e, SHORE - 1.6, 0), P(e, SHORE, WATER), P(d, SHORE, WATER), [0.17, 0.16, 0.13]);
  q.quad(P(d, SHORE, WATER), P(e, SHORE, WATER), P(e, 300, WATER), P(d, 300, WATER), [0.05, 0.12, 0.22], -1);
  for (let j = 0; j < 7; j++) {
    const p = road.at(d + r() * 10, 12 + r() * r() * 110);
    r(); // the water glints by itself now
  }
  // a low rail by the water
  strip(d, e, 4.55, 4.55, 0.42, 0.68, [0.3, 0.2, 0.11], 0.05);
  put(d, 4.6, (B) => B.box(0, 0.34, 0, 0.1, 0.68, 0.1, [0.16, 0.11, 0.07]));
  for (let j = 0; j < 2; j++)
    if (r() < 0.5) {
      const p = road.at(d + r() * 10, SHORE - 0.6 + r() * 2.2);
      reeds(q, p.x, WATER, p.z, r);
    }
  if (r() < 0.3) {
    const p = road.at(d + r() * 10, 6 + r() * 2);
    leaves(q, p.x, 0.25, p.z, 0.35 + r() * 0.4, [0.06, 0.12, 0.045], r() * 6);
  }
  // mist lying on the water
  if (d % 30 < 10) {
    const p = road.at(d + r() * 10, 20 + r() * 50);
    group.add(mist(p.x, 0.7 + r() * 0.8, p.z, 22 + r() * 22));
  }
  // a jetty every so often, with a boat or a swan tied to it
  if (d % 420 < 10 && d > 100) {
    put(d, SHORE - 2, (B) => pier(B, 11));
    put(d + 4, SHORE + 7, (B) => B.turn(0, WATER, 0, r() - 0.5, swan));
    lamp(d, SHORE + 8, 2, [1.0, 0.6, 0.25], 9, 1.6);
  }
  // the far shore: two ranks of hills, each paler than the one in front, with a few windows awake at their feet
  for (const [u, base, col, ph] of [
    [300, 24, [0.035, 0.065, 0.07], 0.4],
    [370, 48, [0.08, 0.11, 0.165], 2.9],
  ]) {
    const top = (s) => base + Math.sin(s / 83 + ph) * 9 + Math.sin(s / 31 + ph * 3) * 4;
    q.quad(P(d, u, WATER), P(e, u, WATER), P(e, u + 40, top(e)), P(d, u + 40, top(d)), col, 0.12);
  }
  if (r() < 0.12) {
    const p = road.at(d, 292 + r() * 6);
    q.box(p.x, 0.6 + r(), p.z, 1.2, 0.9, 1.2, [1.0, 0.72, 0.36], 2.2);
  }
  // the land side: grass, trees and a wooded rise, open at the places to pull in
  if (!atStop(d, -1)) {
    strip(d, e, -4.1, -26, 0, 0, sh([0.08, 0.1, 0.055]));
    q.quad(P(d, -26, 0), P(e, -26, 0), P(e, -90, 24), P(d, -90, 24), sh([0.045, 0.09, 0.045]));
    for (let j = 0; j < 3; j++) {
      const u = -(6.5 + r() * r() * 30),
        p = road.at(d + r() * 10, u),
        y = u < -26 ? ((-26 - u) / 64) * 24 - 0.6 : -0.2;
      if (r() < 0.2) leaves(q, p.x, y + 2.2, p.z, 1.4 + r(), [0.075, 0.13, 0.05], r() * 6);
      else fir(q, p.x, y, p.z, 5 + r() * 6, 1.5 + r(), [0.022, 0.055, 0.032], r() * 3, 3, 7);
    }
    if (d % 640 < 10 && d > 200) put(d, -14, (B) => house(B, 0, 4.6, 6, 1, r));
    if (d % 90 < 10) put(d, -5.3, lantern);
  } else strip(d, e, -24, -40, 0, 0, sh([0.08, 0.1, 0.055]));
  if (d % 110 < 10) {
    put(d, -5.3, (B) => {
      B.box(0, 2.6, 0, 0.14, 5.2, 0.14, [0.3, 0.31, 0.33]);
      B.box(0.5, 5.15, 0, 1.0, 0.09, 0.1, [0.3, 0.31, 0.33]);
      B.box(0.95, 5.05, 0, 0.42, 0.12, 0.26, [1, 0.5, 0.06], 5);
    });
    lamp(d, -4.2, 5.0, sodium(0.8), 10, 2.6);
  }
}
