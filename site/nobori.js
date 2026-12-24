// What a real night cart hangs out: a split curtain, paper lanterns and tall cloth banners, lettered by brush.
import { THREE, canvasTex, signMat, rng } from './common.js';
import { FONT } from './signs.js';

// soft folds and a bit of wear, so it reads as cloth and not as a lit box
function cloth(c, w, h, base, folds, k = 1) {
  c.fillStyle = base;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < folds; i++) {
    const x = (i / folds) * w,
      g = c.createLinearGradient(x, 0, x + w / folds, 0);
    g.addColorStop(0, '#00000040');
    g.addColorStop(0.45, '#ffffff12');
    g.addColorStop(1, '#00000030');
    c.fillStyle = g;
    c.fillRect(x, 0, w / folds, h);
  }
  const low = c.createLinearGradient(0, h * 0.6, 0, h);
  low.addColorStop(0, '#00000000');
  low.addColorStop(1, '#1a0c0448');
  c.fillStyle = low;
  c.fillRect(0, 0, w, h);
  if (k >= 2) {
    const r = rng(w * 7 + h * 13 + folds);
    c.fillStyle = 'rgba(255,250,235,0.06)';
    for (let y = 0; y < h; y += 3) c.fillRect(0, y, w, 1);
    c.fillStyle = 'rgba(0,0,0,0.07)';
    for (let x = 0; x < w; x += 3) c.fillRect(x, 0, 1, h);
    for (let i = 0; i < 420; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(255,248,230,0.08)' : 'rgba(10,6,2,0.1)';
      c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
    }
    c.strokeStyle = 'rgba(245,236,210,0.22)';
    c.lineWidth = 1.5;
    c.setLineDash([4, 4]);
    c.strokeRect(5, 5, w - 10, h - 10);
    c.setLineDash([]);
  }
}
const brush = (c, t, x, y, z, fill, down) => {
  c.font = FONT.brush(z);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = fill;
  c.fillText(down && t === 'ー' ? '｜' : t, x, y);
};

const noren = (word, base) =>
  canvasTex(1024, 232, (c, w, h, k = 1) => {
    const chars = [...word],
      n = chars.length + 2,
      p = w / n;
    cloth(c, w, h, base, n, k);
    brush(c, '', 0, 0, 1, '#000');
    chars.forEach((ch, i) => brush(c, ch, p * (i + 1.5), h * 0.6, Math.min(p * 0.82, h * 0.66), '#f3e6c6'));
    for (const i of [0, n - 1]) {
      c.strokeStyle = '#f3e6c6';
      c.lineWidth = 7;
      c.beginPath();
      c.arc(p * (i + 0.5), h * 0.6, Math.min(p, h) * 0.22, 0, 7);
      c.stroke();
    }
    c.fillStyle = '#0000004a';
    c.fillRect(0, h * 0.17, w, 4);
    // the slits, open below the top band
    for (let i = 1; i < n; i++) c.clearRect(p * i - 4, h * 0.24, 8, h);
  });

const chochin = (word, sign) =>
  canvasTex(512, 256, (c, w, h, k = 1) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#8e1408');
    g.addColorStop(0.5, '#ff5a22');
    g.addColorStop(1, '#8e1408');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#00000038';
    for (let y = 12; y < h; y += 16) {
      c.fillStyle = '#00000038';
      c.fillRect(0, y, w, 3); // the bamboo ribs under the paper
      if (k >= 2) {
        c.fillStyle = 'rgba(255,215,150,0.22)';
        c.fillRect(0, y + 3, w, 1.2);
      }
    }
    if (k >= 2) {
      const glow = c.createRadialGradient(w * 0.5, h * 0.5, 16, w * 0.5, h * 0.5, h * 0.65);
      glow.addColorStop(0, 'rgba(255,235,165,0.24)');
      glow.addColorStop(1, 'rgba(255,140,40,0)');
      c.fillStyle = glow;
      c.fillRect(0, 0, w, h);
    }
    const chars = [...(sign || word)],
      z = Math.min(100, (h - 30) / chars.length);
    for (const x of [w * 0.25, w * 0.75])
      chars.forEach((ch, i) => brush(c, ch, x, h / 2 + (i - (chars.length - 1) / 2) * z, z, '#140604', true));
  });

const banner = (word, base, ink, band) =>
  canvasTex(176, 640, (c, w, h, k = 1) => {
    cloth(c, w, h, base, 3, k);
    c.fillStyle = band;
    c.fillRect(0, 0, w, 96);
    brush(c, '屋台', w / 2, 50, 58, base);
    const chars = [...word],
      z = Math.min(132, (h - 150) / chars.length);
    chars.forEach((ch, i) => brush(c, ch, w / 2, 126 + (h - 150) / 2 + (i - (chars.length - 1) / 2) * z, z, ink, true));
    c.fillStyle = ink;
    c.fillRect(8, 104, 4, h - 118);
    c.fillRect(w - 12, 104, 4, h - 118);
  });

const flat = (tex, w, h, power) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signMat(tex, power));
  m.material.side = THREE.DoubleSide;
  return m;
};

// one cart's cloth and paper. The group sits where the cart does, its front facing +x.
export function cartDressing(word, lamp) {
  const g = new THREE.Group(),
    curtain = flat(noren(word, '#7c150b'), 3.5, 0.72, 0.8);
  curtain.position.set(1.16, 2.34, 0);
  curtain.rotation.y = Math.PI / 2;
  g.add(curtain);
  const mat = signMat(chochin(word, lamp), 1.5),
    round = new THREE.SphereGeometry(0.33, 20, 12, 0, Math.PI * 2, Math.PI * 0.17, Math.PI * 0.66);
  for (const z of [-2.2, 2.2]) {
    const l = new THREE.Mesh(round, mat);
    l.scale.set(1, 1.25, 1);
    l.position.set(1.06, 2.18, z * 0.86);
    g.add(l);
  }
  return g;
}
// the flags along the way in: red, yellow, white, turned to face whoever is driving up (towards -z)
let flags;
export function cartFlags(word, i) {
  flags ||= new Map();
  if (!flags.has(word))
    flags.set(word, [
      banner(word, '#a8180c', '#fff2d6', '#f3e6c6'),
      banner(word, '#e2a916', '#1c120a', '#1c120a'),
      banner(word, '#e9e2cd', '#9c140a', '#9c140a'),
    ]);
  const m = flat(flags.get(word)[i % 3], 0.8, 2.7, 0.75);
  m.rotation.y = Math.PI;
  return m;
}

// a round thing standing on end: pots, stool tops, hubs
function drum(b, x, y, z, r, h, col, emi = 0, n = 12) {
  const P = (i, rr, yy) => [x + Math.cos((i / n) * 6.2832) * rr, yy, z + Math.sin((i / n) * 6.2832) * rr];
  for (let i = 0; i < n; i++) {
    const shade = col.map((v) => v * (0.72 + 0.28 * Math.cos((i / n) * 6.2832)));
    b.quad(P(i, r, y), P(i + 1, r, y), P(i + 1, r, y + h), P(i, r, y + h), shade, emi);
    b.tri([x, y + h, z], P(i, r, y + h), P(i + 1, r, y + h), col, emi);
  }
}
// a spoked cart wheel standing in the y-z plane
function wheel(b, x, y, z, r) {
  const P = (i, rr) => [x, y + Math.sin((i / 16) * 6.2832) * rr, z + Math.cos((i / 16) * 6.2832) * rr];
  for (let i = 0; i < 16; i++) {
    b.beam(P(i, r), P(i + 1, r), 0.085, [0.025, 0.022, 0.02]);
    b.beam(P(i, r - 0.07), P(i + 1, r - 0.07), 0.05, [0.16, 0.09, 0.035]);
    if (i % 2 === 0) b.beam([x, y, z], P(i, r - 0.07), 0.035, [0.2, 0.11, 0.045]);
  }
  b.beam([x - 0.09, y, z], [x + 0.09, y, z], 0.14, [0.25, 0.2, 0.14]);
}
// the cart itself: a pulled wooden stall under a little pitched roof. Front faces +x.
export function cartBody(o) {
  const warm = (col, emi = 0) => Math.max(emi, col[0] > col[2] * 1.3 ? 0.22 : 0.07),
    b = {
      box: (x, y, z, w, h, d, col, emi) => o.box(x, y, z, w, h, d, col, warm(col, emi)),
      quad: (p, q, r, s, col, emi) => o.quad(p, q, r, s, col, warm(col, emi)),
      tri: (p, q, r, col, emi) => o.tri(p, q, r, col, warm(col, emi)),
      beam: (p, q, r, col) => o.beam(p, q, r, col),
    };
  const wood = [0.24, 0.13, 0.055],
    dark = [0.1, 0.055, 0.028],
    pale = [0.46, 0.3, 0.13],
    tile = [0.075, 0.08, 0.09],
    steel = [0.34, 0.34, 0.33],
    copper = [0.45, 0.2, 0.08];
  // the body, planked, sitting up on two big wheels
  b.box(0, 0.92, 0, 1.2, 0.62, 3.1, dark);
  for (let z = -1.5; z < 1.5; z += 0.215)
    for (const x of [-0.62, 0.62]) b.box(x, 0.92, z + 0.1, 0.035, 0.62, 0.19, wood);
  for (const y of [0.62, 1.22]) b.box(0, y, 0, 1.3, 0.06, 3.2, pale);
  for (const x of [-0.72, 0.72]) wheel(b, x, 0.54, -0.55, 0.54);
  for (const x of [-0.5, 0.5]) b.beam([x, 0, 1.3], [x, 0.62, 1.3], 0.07, dark); // the legs it rests on
  for (const x of [-0.55, 0.55]) b.beam([x, 0.72, -1.55], [x, 0.86, -2.35], 0.06, pale); // the handles
  b.beam([-0.55, 0.86, -2.35], [0.55, 0.86, -2.35], 0.06, pale);
  // the counter, with a rounded lip
  b.box(0.82, 1.3, 0, 0.46, 0.055, 3.3, pale);
  b.beam([1.05, 1.3, -1.65], [1.05, 1.3, 1.65], 0.065, pale);
  // the square oden pan, stacked bowls, bottles and a round pot
  b.box(0.05, 1.33, -0.55, 0.72, 0.14, 1.15, steel);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 5; j++)
      drum(
        b,
        -0.18 + i * 0.23,
        1.38,
        -0.99 + j * 0.22,
        0.075,
        0.05,
        (i + j) % 3 ? [0.5, 0.36, 0.16] : [0.62, 0.55, 0.4],
        0.12,
        8,
      );
  drum(b, -0.05, 1.26, 0.6, 0.27, 0.36, copper);
  drum(b, -0.05, 1.62, 0.6, 0.29, 0.04, [0.55, 0.3, 0.14]);
  for (let i = 0; i < 4; i++) drum(b, 0.3, 1.26 + i * 0.045, 1.18, 0.13 + i * 0.006, 0.035, [0.6, 0.57, 0.5], 0, 10);
  for (let i = 0; i < 3; i++) {
    drum(b, -0.4, 1.26, 0.98 + i * 0.17, 0.055, 0.27, [0.03, 0.12 + i * 0.02, 0.06], 0.05, 8);
    drum(b, -0.4, 1.53, 0.98 + i * 0.17, 0.02, 0.1, [0.03, 0.12, 0.06], 0.05, 6);
  }
  // posts and the roof: two tiled slopes, a ridge, round eaves and boarded gables
  for (const x of [-0.6, 0.6]) for (const z of [-1.52, 1.52]) b.beam([x, 1.2, z], [x, 2.78, z], 0.065, dark);
  const L = 2.0;
  for (const s of [-1, 1]) {
    b.quad([0, 3.22, -L], [0, 3.22, L], [s * 1.2, 2.74, L], [s * 1.2, 2.74, -L], tile);
    b.quad([0, 3.14, -L], [0, 3.14, L], [s * 1.2, 2.67, L], [s * 1.2, 2.67, -L], wood, 0.14); // lit from inside
    for (let z = -L; z <= L + 0.01; z += 0.25) b.beam([0, 3.24, z], [s * 1.22, 2.76, z], 0.035, [0.12, 0.125, 0.14]);
    b.beam([s * 1.2, 2.71, -L], [s * 1.2, 2.71, L], 0.08, dark);
  }
  b.beam([0, 3.27, -L - 0.05], [0, 3.27, L + 0.05], 0.14, tile);
  for (const z of [-L + 0.05, L - 0.05]) b.tri([-1.15, 2.7, z], [1.15, 2.7, z], [0, 3.17, z], wood);
  // the lamp-lit back wall, with menu slips
  b.box(-0.62, 2.05, 0, 0.04, 0.85, 3.0, [0.9, 0.62, 0.3], 0.45);
  for (let i = 0; i < 9; i++) b.box(-0.58, 2.22, -1.3 + i * 0.32, 0.02, 0.42, 0.17, [0.85, 0.8, 0.66], 0.35);
  // round stools, set a little unevenly
  for (const [x, z] of [
    [1.55, -1.05],
    [1.66, 0.02],
    [1.52, 1.02],
  ]) {
    drum(b, x, 0.5, z, 0.22, 0.09, [0.5, 0.05, 0.02]);
    for (const [dx, dz] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      b.beam([x + dx * 0.19, 0, z + dz * 0.19], [x + dx * 0.1, 0.5, z + dz * 0.1], 0.035, dark);
  }
}
