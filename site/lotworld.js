// The parking lot by the harbour, the store in it, and Mr. Sato's garage across the street. A made-up place.
import { trim } from './houses.js';
import { THREE, Batch, litMat, glows, canvasTex, signMat, rng, sodium } from './common.js';
import { groundMat, board, picker, dawnDome, vendTex } from './land.js';
import { haze, moths, flags } from './air.js';

const JP = '"Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif';
export const STORE = { x0: -9, x1: 9, z0: -25, z1: -15, door: [-2.2, 0.2] },
  SHOP = { x0: 4, x1: 22, z0: 36, z1: 47 },
  LIFT = [8.4, 41.6],
  BAY = [17.2, 40.6],
  PUMP = [-7, 33];

const moonTex = () =>
  canvasTex(1440, 104, (c, w, h, _tk = 1) => {
    c.fillStyle = '#4a1d7a';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffd23c';
    c.fillRect(0, h * 0.8, w, h * 0.1);
    c.fillStyle = '#fff';
    c.fillRect(0, h * 0.9, w, h * 0.1);
    for (const x of [w * 0.5 - 215, 90, w - 90]) {
      c.fillStyle = '#ffd23c';
      c.beginPath();
      c.arc(x, h * 0.4, 32, 0, 7);
      c.fill();
      c.fillStyle = '#4a1d7a';
      c.beginPath();
      c.arc(x + 14, h * 0.4 - 6, 27, 0, 7);
      c.fill();
    }
    c.fillStyle = '#fff';
    c.font = `900 66px ${JP}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('Moonmart', w * 0.5 + 20, h * 0.41);

    if (_tk >= 2) {
      c.save();
      c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
      c.strokeStyle = 'rgba(255,255,255,0.22)';
      c.lineWidth = 2;
      c.strokeRect(2, 2, w - 4, h - 4);
      c.strokeStyle = 'rgba(0,0,0,0.28)';
      c.lineWidth = 1.5;
      c.strokeRect(5, 5, w - 10, h - 10);
      c.fillStyle = 'rgba(255,255,255,0.35)';
      for (const [_rx, _ry] of [
        [10, 10],
        [w - 13, 10],
        [10, h - 13],
        [w - 13, h - 13],
      ]) {
        c.fillRect(_rx, _ry, 3, 3);
      }
      const _g = c.createLinearGradient(0, 0, 0, h);
      _g.addColorStop(0, 'rgba(255,255,255,0.07)');
      _g.addColorStop(0.5, 'rgba(0,0,0,0)');
      _g.addColorStop(1, 'rgba(0,0,0,0.14)');
      c.fillStyle = _g;
      c.fillRect(0, 0, w, h);
      c.restore();
    }
  });
const paperTex = (f, w = 256, h = 340) =>
  canvasTex(w, h, (c, _tw, _th, _tk = 1) => {
    c.fillStyle = '#efe9d8';
    c.fillRect(0, 0, w, h);
    f(c, w, h);

    if (_tk >= 2) {
      c.save();
      c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
      c.strokeStyle = 'rgba(255,255,255,0.22)';
      c.lineWidth = 2;
      c.strokeRect(2, 2, _tw - 4, _th - 4);
      c.strokeStyle = 'rgba(0,0,0,0.28)';
      c.lineWidth = 1.5;
      c.strokeRect(5, 5, _tw - 10, _th - 10);
      c.fillStyle = 'rgba(255,255,255,0.35)';
      for (const [_rx, _ry] of [
        [10, 10],
        [_tw - 13, 10],
        [10, _th - 13],
        [_tw - 13, _th - 13],
      ]) {
        c.fillRect(_rx, _ry, 3, 3);
      }
      const _g = c.createLinearGradient(0, 0, 0, _th);
      _g.addColorStop(0, 'rgba(255,255,255,0.07)');
      _g.addColorStop(0.5, 'rgba(0,0,0,0)');
      _g.addColorStop(1, 'rgba(0,0,0,0.14)');
      c.fillStyle = _g;
      c.fillRect(0, 0, _tw, _th);
      c.restore();
    }
  });
const fridgeTex = () =>
  canvasTex(512, 256, (c, w, h, _tk = 1) => {
    c.fillStyle = '#dff1f5';
    c.fillRect(0, 0, w, h);
    const p = ['#d8362f', '#2d62c8', '#f0b429', '#2f9a57', '#ffffff', '#7a4a24', '#e56b1f', '#8fd0e8'];
    for (let r = 0; r < 5; r++) {
      for (let i = 0; i < 32; i++) {
        c.fillStyle = p[(i * 5 + r * 3 + (i >> 2)) % 8];
        c.fillRect(4 + i * 16, 10 + r * 49, 11, 33);
        c.fillStyle = '#ffffff88';
        c.fillRect(6 + i * 16, 12 + r * 49, 2, 28);
      }
      c.fillStyle = '#7d8a90';
      c.fillRect(0, 45 + r * 49, w, 4);
    }
    c.fillStyle = '#4b555a';
    for (let i = 0; i <= 4; i++) c.fillRect(i * 128 - 3, 0, 6, h);

    if (_tk >= 2) {
      c.save();
      c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
      c.strokeStyle = 'rgba(255,255,255,0.22)';
      c.lineWidth = 2;
      c.strokeRect(2, 2, w - 4, h - 4);
      c.strokeStyle = 'rgba(0,0,0,0.28)';
      c.lineWidth = 1.5;
      c.strokeRect(5, 5, w - 10, h - 10);
      c.fillStyle = 'rgba(255,255,255,0.35)';
      for (const [_rx, _ry] of [
        [10, 10],
        [w - 13, 10],
        [10, h - 13],
        [w - 13, h - 13],
      ]) {
        c.fillRect(_rx, _ry, 3, 3);
      }
      const _g = c.createLinearGradient(0, 0, 0, h);
      _g.addColorStop(0, 'rgba(255,255,255,0.07)');
      _g.addColorStop(0.5, 'rgba(0,0,0,0)');
      _g.addColorStop(1, 'rgba(0,0,0,0.14)');
      c.fillStyle = _g;
      c.fillRect(0, 0, w, h);
      c.restore();
    }
  });
const magTex = () =>
  canvasTex(512, 128, (c, w, h, _tk = 1) => {
    const p = ['#c8242c', '#1d3f9a', '#f2c230', '#efefef', '#1b8a55', '#e2609a', '#222'];
    c.fillStyle = '#26221f';
    c.fillRect(0, 0, w, h);
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < 13; i++) {
        const x = 6 + i * 39,
          y = 6 + r * 60;
        c.fillStyle = p[(i * 3 + r * 2) % 7];
        c.fillRect(x, y, 34, 50);
        c.fillStyle = p[(i * 5 + 3) % 7];
        c.fillRect(x + 3, y + 4, 28, 10);
        c.fillStyle = '#ffffffaa';
        c.fillRect(x + 6, y + 22, 22, 14);
      }

    if (_tk >= 2) {
      c.save();
      c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
      c.strokeStyle = 'rgba(255,255,255,0.22)';
      c.lineWidth = 2;
      c.strokeRect(2, 2, w - 4, h - 4);
      c.strokeStyle = 'rgba(0,0,0,0.28)';
      c.lineWidth = 1.5;
      c.strokeRect(5, 5, w - 10, h - 10);
      c.fillStyle = 'rgba(255,255,255,0.35)';
      for (const [_rx, _ry] of [
        [10, 10],
        [w - 13, 10],
        [10, h - 13],
        [w - 13, h - 13],
      ]) {
        c.fillRect(_rx, _ry, 3, 3);
      }
      const _g = c.createLinearGradient(0, 0, 0, h);
      _g.addColorStop(0, 'rgba(255,255,255,0.07)');
      _g.addColorStop(0.5, 'rgba(0,0,0,0)');
      _g.addColorStop(1, 'rgba(0,0,0,0.14)');
      c.fillStyle = _g;
      c.fillRect(0, 0, w, h);
      c.restore();
    }
  });

export function buildLot(w) {
  const r = rng(2002),
    b = new Batch(),
    G = [],
    L = [],
    walls = [],
    conc = [0.3, 0.29, 0.27],
    steel = [0.2, 0.21, 0.22],
    dark = [0.05, 0.05, 0.055],
    white = [0.42, 0.42, 0.41];
  const sky = dawnDome();
  w.add(sky.mesh);
  const rect = (x0, x1, z0, z1, y, kind, uv) => {
    const g = new THREE.BufferGeometry(),
      U = uv || ((x, z) => [z, x]);
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3),
    );
    g.setAttribute(
      'aG',
      new THREE.Float32BufferAttribute(
        [
          [x0, z1],
          [x1, z1],
          [x1, z0],
          [x0, z1],
          [x1, z0],
          [x0, z0],
        ].flatMap(([x, z]) => [...U(x, z), kind]),
        3,
      ),
    );
    const m = new THREE.Mesh(g, groundMat());
    m.frustumCulled = false;
    w.add(m);
  };
  const sign = (tex, x, y, z, sw, sh, h, power = 1.2) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), signMat(tex, power));
    m.material.side = THREE.DoubleSide;
    m.position.set(x, y, z);
    m.rotation.y = h;
    w.add(m);
    return m;
  };
  const light = (x, y, z, c, rr, size, k = 1) => {
    L.push({ p: [x, y, z], c, r: rr });
    if (size) G.push({ p: [x, y, z], c: c.map((v) => v * k), s: size });
  };
  const paint = (x0, x1, z0, z1, c = [0.55, 0.55, 0.53]) =>
    b.quad([x0, 0.012, z1], [x1, 0.012, z1], [x1, 0.012, z0], [x0, 0.012, z0], c);
  // ground: the lot, two pavements, the street, the garage's apron, and the sea past the wall
  rect(-46, 46, -40, 15, 0, 5);
  rect(-260, 260, 15, 17.9, 0.07, 3);
  rect(-260, 260, 17.9, 25.1, 0, 0, (x, z) => [z - 21.5, x + 1100]);
  rect(-260, 260, 25.1, 27, 0.07, 3);
  rect(-20, 28, 27, 60, 0.02, 5);
  rect(-260, -20, 27, 90, 0, 6);
  rect(28, 260, 27, 90, 0, 6);
  rect(-260, -46, -44, 15, -0.03, 6);
  rect(46, 260, -44, 15, -0.03, 6);
  rect(-1100, 1100, -1300, -44, -2.4, 4);
  b.box(0, 0.45, -43, 520, 1.1, 0.5, conc);
  walls.push([-60, 60, -43.5, -36]);
  for (const [x0, x1] of [
    [-46, -8],
    [8, 46],
  ]) {
    b.box((x0 + x1) / 2, 0.12, 14.6, x1 - x0, 0.24, 0.5, conc);
    for (let x = x0 + 1.5; x < x1; x += 3) b.box(x, 0.5, 14.6, 0.12, 0.9, 0.12, [0.5, 0.42, 0.05]);
    b.box((x0 + x1) / 2, 0.85, 14.6, x1 - x0 - 2, 0.06, 0.05, [0.5, 0.42, 0.05]);
    walls.push([x0, x1, 14.3, 14.9]);
  }
  for (let i = 0; i <= 13; i++) {
    const x = -18.2 + i * 2.8;
    if (x < -4 || x > 2.6) {
      paint(x - 0.05, x + 0.05, -12.4, -7.4);
      if (i < 13 && (x < -5 || x > 2.6)) b.box(x + 1.4, 0.07, -11.7, 1.7, 0.13, 0.16, conc);
    }
    paint(x - 0.05, x + 0.05, 5, 10);
    if (i < 13) b.box(x + 1.4, 0.07, 9.3, 1.7, 0.13, 0.16, conc);
  }
  for (let i = 0; i < 6; i++) paint(-3.6 + i * 1.1, -3.1 + i * 1.1, -12.4, -7.6);
  // lamps over the lot
  for (const [x, z] of [
    [-16.5, -1.5],
    [16.5, -1.5],
  ]) {
    b.box(x, 0.35, z, 0.7, 0.7, 0.7, conc);
    b.box(x, 4.4, z, 0.18, 8.8, 0.18, steel);
    for (const e of [-1, 1]) {
      b.box(x, 8.7, z + e * 0.9, 0.42, 0.16, 1.1, [1, 0.46, 0.03], 6);
      G.push({ p: [x, 8.6, z + e * 0.9], c: sodium(2.0), s: 9 });
    }
    L.push({ p: [x, 8.2, z], c: sodium(5.0), r: 9 });
    walls.push([x - 0.3, x + 0.3, z - 0.3, z + 0.3]);
  }

  // the store
  const S = STORE,
    H = 3.3,
    cream = [0.4, 0.39, 0.37],
    tile = [0.46, 0.46, 0.44];
  b.quad([S.x0, 0.03, S.z1], [S.x1, 0.03, S.z1], [S.x1, 0.03, S.z0], [S.x0, 0.03, S.z0], tile, 0.1);
  for (let i = 0; i < 18; i++) b.box(S.x0 + i + 0.5, 0.035, -20, 0.02, 0.004, 10, [0.3, 0.3, 0.29]);
  b.box(0, 1.65, S.z0 - 0.1, 18.4, 3.3, 0.2, cream);
  b.box(S.x0 - 0.1, 1.65, -20, 0.2, 3.3, 10, cream);
  b.box(S.x1 + 0.1, 1.65, -20, 0.2, 3.3, 10, cream);
  b.box(0, H + 0.45, -20, 18.6, 0.9, 10.4, [0.13, 0.13, 0.14]);
  b.quad(
    [S.x0, H - 0.01, S.z1],
    [S.x1, H - 0.01, S.z1],
    [S.x1, H - 0.01, S.z0],
    [S.x0, H - 0.01, S.z0],
    [0.5, 0.5, 0.48],
    0.18,
  );
  for (const x of [-6, -2, 2, 6])
    for (const z of [-17.4, -20.5, -23.2]) b.box(x, H - 0.05, z, 2.4, 0.06, 0.16, [0.95, 1, 0.98], 5);
  const glass = (x0, x1) => {
    b.box((x0 + x1) / 2, 0.28, S.z1, x1 - x0, 0.56, 0.14, [0.22, 0.22, 0.23]);
    b.box((x0 + x1) / 2, 2.72, S.z1, x1 - x0, 0.1, 0.14, steel);
    for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.round((x1 - x0) / 2.2))
      b.box(x, 1.5, S.z1, 0.09, 2.6, 0.14, steel);
    walls.push([x0, x1, S.z1 - 0.1, S.z1 + 0.1]);
  };
  glass(S.x0, S.door[0]);
  glass(S.door[1], S.x1);
  b.box(-1, 2.72, S.z1, 2.4, 0.2, 0.2, steel);
  b.box(-1, 0.04, -14.2, 2.2, 0.03, 1.1, [0.1, 0.05, 0.16]);
  walls.push(
    [S.x0 - 0.2, S.x1 + 0.2, S.z0 - 0.2, S.z0 + 0.75],
    [S.x0 - 0.2, S.x0, S.z0, S.z1],
    [S.x1, S.x1 + 0.2, S.z0, S.z1],
  );
  sign(moonTex(), 0, 3.62, S.z1 + 0.24, 18.6, 1.34, 0, 2.6);
  b.box(0, 3.62, S.z1 + 0.1, 18.6, 1.36, 0.2, dark);
  {
    const f = fridgeTex();
    for (const x of [-6.4, -1.6, 3.2]) sign(f, x, 1.35, S.z0 + 0.72, 4.7, 2.3, 0, 1.6);
    b.box(-1.6, 1.4, S.z0 + 0.4, 14.6, 2.7, 0.6, [0.3, 0.3, 0.31]);
  }
  const goods = [
    [0.6, 0.1, 0.08],
    [0.08, 0.25, 0.6],
    [0.7, 0.5, 0.06],
    [0.1, 0.45, 0.2],
    [0.65, 0.62, 0.58],
    [0.6, 0.28, 0.05],
  ];
  const shelf = (x0, x1, z, two = 1) => {
    b.box((x0 + x1) / 2, 0.72, z, x1 - x0, 1.44, 0.08, [0.4, 0.4, 0.39]);
    for (const y of [0.14, 0.55, 0.96, 1.36]) b.box((x0 + x1) / 2, y, z, x1 - x0, 0.04, 0.86, [0.5, 0.5, 0.49], 0.05);
    for (const e of two ? [-1, 1] : [1])
      for (const y of [0.16, 0.57, 0.98])
        for (let x = x0 + 0.1; x < x1 - 0.1;) {
          const q = 0.12 + r() * 0.16,
            h = 0.16 + r() * 0.17;
          b.box(x + q / 2, y + h / 2, z + e * 0.28, q * 0.88, h, 0.2, goods[Math.floor(r() * 6)], 0.1);
          x += q;
        }
    walls.push([x0, x1, z - 0.42, z + 0.42]);
  };
  shelf(-6.4, 3.0, -18.4);
  shelf(-6.4, 3.0, -21.4);
  sign(magTex(), -5.7, 1.02, S.z1 - 0.42, 6.2, 1.1, Math.PI, 1.0);
  sign(magTex(), -5.7, 1.02, S.z1 - 0.12, 6.2, 1.1, 0, 0.7);
  b.box(-5.7, 0.35, S.z1 - 0.3, 6.3, 0.5, 0.35, [0.3, 0.3, 0.3]);
  walls.push([-8.9, -2.6, S.z1 - 0.5, S.z1]);
  b.box(5.8, 0.52, -19.6, 0.8, 1.04, 5.6, [0.42, 0.4, 0.38]);
  b.box(5.8, 1.06, -19.6, 0.92, 0.05, 5.7, [0.2, 0.12, 0.28]);
  b.box(5.75, 1.26, -18.6, 0.42, 0.34, 0.42, [0.55, 0.55, 0.53]);
  b.box(5.52, 1.34, -18.6, 0.02, 0.16, 0.26, [0.2, 0.9, 0.5], 1.2);
  b.box(5.75, 1.3, -21.2, 0.5, 0.46, 0.8, [0.55, 0.3, 0.08], 0.5);
  walls.push([5.35, 6.25, -22.4, -16.8]);
  b.box(8.6, 1.3, -19.6, 0.5, 2.6, 6, [0.36, 0.36, 0.37]);
  for (let i = 0; i < 26; i++)
    b.box(8.3, 0.7 + (i % 4) * 0.5, -22.2 + Math.floor(i / 4) * 0.85, 0.1, 0.24, 0.5, goods[i % 6], 0.12);
  b.box(4.0, 0.9, -15.9, 1.3, 1.8, 0.6, [0.42, 0.06, 0.05]);
  {
    const c = canvasTex(256, 330, (c, q, h, _tk = 1) => {
      c.fillStyle = '#c4211d';
      c.fillRect(0, 0, q, h);
      c.fillStyle = '#fff';
      c.font = `900 40px ${JP}`;
      c.textAlign = 'center';
      c.fillText('あったか〜い', q / 2, 48);
      for (let y = 0; y < 3; y++) {
        c.fillStyle = '#ffdf9a';
        c.fillRect(12, 70 + y * 84, q - 24, 74);
        for (let i = 0; i < 9; i++) {
          c.fillStyle = ['#5a2d12', '#1b1b1f', '#c9a04a', '#7a1712'][(i + y) % 4];
          c.fillRect(18 + i * 25, 82 + y * 84, 19, 56);
          c.fillStyle = '#ffffff99';
          c.fillRect(21 + i * 25, 86 + y * 84, 3, 48);
        }
      }

      if (_tk >= 2) {
        c.save();
        c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
        c.strokeStyle = 'rgba(255,255,255,0.22)';
        c.lineWidth = 2;
        c.strokeRect(2, 2, q - 4, h - 4);
        c.strokeStyle = 'rgba(0,0,0,0.28)';
        c.lineWidth = 1.5;
        c.strokeRect(5, 5, q - 10, h - 10);
        c.fillStyle = 'rgba(255,255,255,0.35)';
        for (const [_rx, _ry] of [
          [10, 10],
          [q - 13, 10],
          [10, h - 13],
          [q - 13, h - 13],
        ]) {
          c.fillRect(_rx, _ry, 3, 3);
        }
        const _g = c.createLinearGradient(0, 0, 0, h);
        _g.addColorStop(0, 'rgba(255,255,255,0.07)');
        _g.addColorStop(0.5, 'rgba(0,0,0,0)');
        _g.addColorStop(1, 'rgba(0,0,0,0.14)');
        c.fillStyle = _g;
        c.fillRect(0, 0, q, h);
        c.restore();
      }
    });
    sign(c, 4.0, 0.95, -16.22, 1.26, 1.66, Math.PI, 1.6);
  }
  walls.push([3.3, 4.7, -16.3, -15]);
  light(-4.5, 2.9, -17.5, [1.35, 1.55, 1.5], 4.2);
  light(4.5, 2.9, -18.5, [1.35, 1.55, 1.5], 4.2);
  light(-1, 2.9, -22.5, [1.2, 1.4, 1.4], 4.0);
  light(-4.5, 3.0, -12.8, [1.5, 1.6, 1.85], 4.2);
  light(4.5, 3.0, -12.8, [1.5, 1.6, 1.85], 4.2);
  G.push({ p: [0, 3.6, -14.5], c: [0.16, 0.08, 0.26], s: 34 });
  // outside it: drink machines, a green telephone, bins, the notice board
  [
    ['#b81f24', [0.45, 0.05, 0.05]],
    ['#1f4fa8', [0.05, 0.12, 0.4]],
    ['#e9e9ec', [0.5, 0.5, 0.5]],
  ].forEach(([hue, c], i) => {
    const x = 10.4 + i * 1.12;
    b.box(x, 0.95, -15.8, 1.02, 1.9, 0.74, c);
    sign(vendTex(hue), x, 0.96, -15.41, 0.98, 1.8, 0, 1.9);
  });
  walls.push([9.2, 13.4, -16.2, -15.4]);
  light(11.5, 1.5, -14.4, [1.5, 1.75, 2.0], 3.0);
  G.push({ p: [11.5, 1.3, -15.2], c: [0.15, 0.19, 0.24], s: 6 });
  b.box(13.8, 0.45, -15.7, 0.55, 0.9, 0.5, [0.08, 0.2, 0.32]);
  b.box(13.8, 0.72, -15.44, 0.3, 0.14, 0.03, dark);
  {
    const x = 3.6,
      z = -14.72;
    b.box(x, 0.36, z, 0.46, 0.72, 0.42, [0.5, 0.06, 0.05]);
    b.box(x, 0.8, z, 0.5, 0.16, 0.46, [0.52, 0.42, 0.05]);
    b.box(x, 0.98, z - 0.05, 0.44, 0.22, 0.32, [0.3, 0.34, 0.36], 0.4);
    for (let i = 0; i < 26; i++)
      b.add(
        new THREE.SphereGeometry(0.052, 7, 5),
        new THREE.Matrix4().setPosition(
          x - 0.17 + (i % 5) * 0.085,
          0.93 + Math.floor(i / 5) * 0.085,
          z + 0.08 + (i % 2) * 0.05,
        ),
        [
          [0.6, 0.08, 0.06],
          [0.08, 0.2, 0.55],
          [0.6, 0.45, 0.05],
          [0.1, 0.45, 0.2],
          [0.55, 0.55, 0.52],
        ][(i * 7) % 5],
        0.25,
      );
    b.box(x, 1.44, z, 0.5, 0.12, 0.46, [0.5, 0.06, 0.05]);
    for (const e of [-1, 1]) b.box(x + e * 0.24, 1.15, z + 0.2, 0.03, 0.55, 0.03, [0.4, 0.4, 0.4]);
    b.box(x, 0.62, z + 0.23, 0.13, 0.13, 0.05, [0.55, 0.55, 0.56]);
    b.box(x + 0.1, 0.32, z + 0.22, 0.16, 0.14, 0.03, dark);
    walls.push([x - 0.28, x + 0.28, z - 0.28, z + 0.26]);
  }
  b.box(-10.6, 1.15, -15.5, 0.9, 2.3, 0.1, [0.3, 0.32, 0.33]);
  for (const e of [-1, 1]) b.box(-10.6 + e * 0.46, 1.15, -15.2, 0.05, 2.3, 0.6, [0.34, 0.36, 0.37]);
  b.box(-10.6, 2.32, -15.2, 1.0, 0.08, 0.7, [0.3, 0.32, 0.33]);
  b.box(-10.6, 1.22, -15.32, 0.36, 0.5, 0.26, [0.05, 0.42, 0.2], 0.25);
  b.box(-10.76, 1.24, -15.16, 0.08, 0.32, 0.09, [0.03, 0.22, 0.1]);
  b.box(-10.54, 1.36, -15.18, 0.16, 0.07, 0.02, [0.55, 0.75, 0.5], 0.8);
  b.box(-10.54, 1.18, -15.18, 0.16, 0.16, 0.02, [0.5, 0.5, 0.5]);
  walls.push([-11.1, -10.1, -15.7, -15.0]);
  light(-10.6, 2.2, -14.7, [0.9, 1.0, 0.95], 1.8);
  b.box(1.75, 1.55, S.z1 + 0.12, 2.2, 1.35, 0.06, [0.16, 0.1, 0.06]);
  const papers = [
    (c, q, h) => {
      c.fillStyle = '#b3201c';
      c.fillRect(0, 0, q, 92);
      c.fillStyle = '#fff';
      c.font = `900 34px ${JP}`;
      c.textAlign = 'center';
      c.fillText('横滑り', q / 2, 42);
      c.fillText('シリーズ', q / 2, 78);
      c.fillStyle = '#1d1b20';
      c.font = `900 30px ${JP}`;
      c.fillText('FOX HILL', q / 2, 270);
      c.fillText('7月', q / 2, 312);
      c.lineWidth = 7;
      c.strokeStyle = '#1d1b20';
      c.beginPath();
      c.moveTo(24, 210);
      c.quadraticCurveTo(110, 90, 226, 150);
      c.stroke();
      c.fillRect(120, 118, 74, 26);
    },
    (c, q, h) => {
      c.fillStyle = '#1b4e9b';
      c.fillRect(0, 0, q, 120);
      c.fillStyle = '#ffe14d';
      c.font = `900 40px ${JP}`;
      c.textAlign = 'center';
      c.fillText('セカンド', q / 2, 52);
      c.fillText('ギア', q / 2, 98);
      c.fillStyle = '#222';
      c.font = `700 30px ${JP}`;
      c.fillText('中古パーツ', q / 2, 170);
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.arc(60 + i * 68, 240, 26, 0, 7);
        c.lineWidth = 9;
        c.strokeStyle = '#555';
        c.stroke();
      }
    },
    (c, q, h) => {
      c.fillStyle = '#222';
      c.font = `700 26px ${JP}`;
      c.textAlign = 'center';
      c.fillText('ねこ さがしています', q / 2, 40);
      c.beginPath();
      c.arc(q / 2, 160, 60, 0, 7);
      c.fill();
      c.beginPath();
      c.moveTo(75, 130);
      c.lineTo(82, 60);
      c.lineTo(125, 105);
      c.fill();
      c.beginPath();
      c.moveTo(181, 130);
      c.lineTo(174, 60);
      c.lineTo(131, 105);
      c.fill();
      c.fillStyle = '#efe9d8';
      c.beginPath();
      c.arc(106, 155, 8, 0, 7);
      c.arc(150, 155, 8, 0, 7);
      c.fill();
    },
  ];
  papers.forEach((f, i) => sign(paperTex(f), 1.06 + i * 0.7, 1.55 + (i % 2) * 0.05, S.z1 + 0.16, 0.62, 0.84, 0, 0.75));

  // the garage across the street
  const K = SHOP,
    wood = [0.15, 0.1, 0.07],
    tin = [0.23, 0.25, 0.25];
  b.quad(
    [K.x0, 0.03, K.z1],
    [K.x1, 0.03, K.z1],
    [K.x1, 0.03, K.z0 - 0.3],
    [K.x0, 0.03, K.z0 - 0.3],
    [0.19, 0.18, 0.17],
  );
  b.box(13, 2.4, K.z1 + 0.1, 18.4, 4.8, 0.2, tin);
  b.box(K.x0 - 0.1, 2.4, 41.5, 0.2, 4.8, 11, tin);
  b.box(K.x1 + 0.1, 2.4, 41.5, 0.2, 4.8, 11, tin);
  b.box(13, 5.0, 41.5, 18.8, 0.35, 11.6, [0.1, 0.105, 0.11]);
  b.box(12.9, 2.3, K.z0, 0.4, 4.6, 0.4, steel);
  b.box(13, 4.2, K.z0, 18, 1.2, 0.3, tin);
  for (let i = 0; i < 9; i++) b.box(5 + i * 2, 4.78, 41.5, 0.12, 0.2, 11, steel);
  walls.push(
    [K.x0 - 0.2, K.x0, K.z0, K.z1],
    [K.x1, K.x1 + 0.2, K.z0, K.z1],
    [K.x0, K.x1, K.z1 - 0.9, K.z1 + 0.2],
    [12.7, 13.1, 35.8, 36.2],
  );
  sign(
    board('佐藤自動車', 'SATO AUTO', '#e9e4d4', '#a3201a', 640, 160, 'heavy'),
    13,
    4.32,
    K.z0 - 0.26,
    6.4,
    1.5,
    Math.PI,
    1.1,
  );
  light(13, 5.2, K.z0 - 1.6, [1.5, 1.4, 1.2], 4.2, 4, 0.5);
  for (const x of [8.5, 17.3]) {
    for (const z of [39, 43]) b.box(x, 4.3, z, 2.6, 0.07, 0.2, [0.9, 1, 0.94], 5);
    light(x, 4.0, 40.4, [2.0, 2.2, 2.0], 5.2);
  }
  // benches, tools, tyres, the shelf of used parts
  {
    // ribs in the tin, the painted band round the bottom, floor joints, old oil, lines for the bays
    const z0 = K.z0 + 0.3,
      z1 = K.z1,
      band = [0.075, 0.17, 0.155],
      stripe = [0.5, 0.48, 0.42],
      rib = tin.map((v) => v * 0.8);
    for (const [x, s] of [
      [K.x0, 1],
      [K.x1, -1],
    ]) {
      b.box(x + s * 0.012, 0.6, (z0 + z1) / 2, 0.024, 1.14, z1 - z0, band);
      b.box(x + s * 0.016, 1.2, (z0 + z1) / 2, 0.032, 0.07, z1 - z0, stripe);
      for (let z = z0 + 0.4; z < z1; z += 0.62) b.box(x + s * 0.02, 2.9, z, 0.04, 3.3, 0.05, rib);
      for (const z of [38.5, 42, 45.5]) b.box(x + s * 0.09, 2.4, z, 0.18, 4.8, 0.2, steel);
    }
    b.box(13, 0.6, z1 - 0.012, 18, 1.14, 0.024, band);
    b.box(13, 1.2, z1 - 0.016, 18, 0.07, 0.032, stripe);
    for (let x = K.x0 + 0.4; x < K.x1; x += 0.62) b.box(x, 3.35, z1 - 0.02, 0.05, 2.5, 0.04, rib);
    const line = (x, z, w, d, c) => b.box(x, 0.034, z, w, 0.006, d, c);
    for (const x of [K.x0 + 4.5, 13, K.x1 - 4.5]) line(x, 41.6, 0.035, 10.4, [0.12, 0.115, 0.11]);
    for (const z of [39.4, 43]) line(13, z, 18, 0.035, [0.12, 0.115, 0.11]);
    for (const x of [K.x0 + 0.9, 12.2, 13.9]) line(x, 40.6, 0.09, 7.4, [0.46, 0.36, 0.05]);
    line(13, 36.7, 17, 0.1, [0.46, 0.36, 0.05]);
    for (const [x, z, r0] of [
      [LIFT[0] + 0.05, LIFT[1] - 0.55, 0.62],
      [LIFT[0] - 0.7, LIFT[1] + 1.1, 0.26],
      [16.8, 40.6, 0.5],
      [17.5, 41.5, 0.22],
      [10.9, 38.4, 0.3],
    ])
      for (const [k, c] of [
        [1, 0.135],
        [0.62, 0.085],
      ])
        b.add(
          new THREE.CircleGeometry(r0 * k, 14),
          new THREE.Matrix4()
            .makeRotationX(-Math.PI / 2)
            .scale(new THREE.Vector3(1.3, 0.8, 1))
            .setPosition(x, k === 1 ? 0.039 : 0.043, z),
          [c, c * 0.95, c * 0.9],
        );
    // shutters rolled up over the two doors, a red tool chest, a fan on the wall, a clock and a tyre calendar
    for (const x of [8.4, 17.6]) {
      b.box(x, 3.5, K.z0 + 0.35, 8.5, 0.42, 0.42, [0.3, 0.31, 0.31]);
      b.box(x, 3.24, K.z0 + 0.35, 8.3, 0.12, 0.06, [0.4, 0.4, 0.38]);
    }
    b.box(K.x0 + 0.42, 0.62, 42.4, 0.62, 1.0, 1.15, [0.48, 0.05, 0.035]);
    b.box(K.x0 + 0.42, 1.24, 42.4, 0.56, 0.26, 1.0, [0.42, 0.045, 0.03]);
    for (let i = 0; i < 5; i++) {
      b.box(K.x0 + 0.74, 0.28 + i * 0.18, 42.4, 0.012, 0.012, 1.1, [0.12, 0.02, 0.015]);
      b.box(K.x0 + 0.75, 0.35 + i * 0.18, 42.4, 0.03, 0.025, 0.7, [0.55, 0.55, 0.55]);
    }
    const pic = (w, h, draw, x, y, z, ry, W2, H2) => sign(canvasTex(w, h, draw), x, y, z, W2, H2, ry, 0.75);
    pic(
      128,
      128,
      (c) => {
        c.fillStyle = '#23252b';
        c.fillRect(0, 0, 128, 128);
        c.fillStyle = '#efece2';
        c.beginPath();
        c.arc(64, 64, 56, 0, 7);
        c.fill();
        c.strokeStyle = '#1b1b20';
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6;
          c.lineWidth = i % 3 ? 3 : 6;
          c.beginPath();
          c.moveTo(64 + Math.sin(a) * 44, 64 - Math.cos(a) * 44);
          c.lineTo(64 + Math.sin(a) * 52, 64 - Math.cos(a) * 52);
          c.stroke();
        }
        c.lineWidth = 6;
        c.beginPath();
        c.moveTo(64, 64);
        c.lineTo(42, 38);
        c.moveTo(64, 64);
        c.lineTo(84, 30);
        c.stroke();
      },
      12.9,
      3.35,
      z1 - 0.06,
      Math.PI,
      0.62,
      0.62,
    );
    pic(
      192,
      288,
      (c) => {
        c.fillStyle = '#efe9da';
        c.fillRect(0, 0, 192, 288);
        const g = c.createLinearGradient(0, 0, 0, 150);
        g.addColorStop(0, '#e2703a');
        g.addColorStop(1, '#3a2a5a');
        c.fillStyle = g;
        c.fillRect(8, 8, 176, 142);
        c.fillStyle = '#16141c';
        c.beginPath();
        c.moveTo(8, 150);
        c.lineTo(70, 84);
        c.lineTo(104, 112);
        c.lineTo(136, 92);
        c.lineTo(184, 150);
        c.fill();
        c.fillStyle = '#a3201a';
        c.font = `900 34px ${JP}`;
        c.textAlign = 'center';
        c.fillText('八月', 96, 188);
        c.fillStyle = '#2a2a30';
        for (let i = 0; i < 31; i++) c.fillRect(18 + ((i + 4) % 7) * 23, 200 + Math.floor((i + 4) / 7) * 17, 13, 9);
      },
      K.x0 + 0.05,
      2.25,
      43.9,
      Math.PI / 2,
      0.75,
      1.1,
    );
    b.beam([K.x0 + 0.05, 3.1, 40.2], [K.x0 + 0.45, 3.1, 40.2], 0.06, steel);
    for (let i = 0; i < 4; i++)
      b.box(
        K.x0 + 0.5,
        3.1 + Math.sin(i * 1.57 + 0.4) * 0.17,
        40.2 + Math.cos(i * 1.57 + 0.4) * 0.17,
        0.03,
        0.22,
        0.22,
        [0.2, 0.32, 0.36],
      );
    b.add(
      new THREE.TorusGeometry(0.38, 0.018, 6, 22),
      new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(K.x0 + 0.52, 3.1, 40.2),
      [0.5, 0.5, 0.5],
    );
    b.add(
      new THREE.TorusGeometry(0.24, 0.05, 7, 18),
      new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(K.x1 - 0.12, 2.2, 38.0),
      [0.5, 0.08, 0.04],
    );
  }
  b.box(8.4, 0.9, 46.4, 7.6, 0.08, 0.9, wood);
  for (const x of [4.9, 8.4, 11.9]) b.box(x, 0.45, 46.4, 0.1, 0.9, 0.8, steel);
  b.box(8.4, 2.1, 46.85, 7.0, 1.5, 0.06, [0.26, 0.22, 0.17]);
  for (let i = 0; i < 22; i++)
    b.beam(
      [5.3 + i * 0.3, 2.6 - (i % 3) * 0.1, 46.8],
      [5.3 + i * 0.3, 1.75 + (i % 4) * 0.12, 46.8],
      0.05,
      i % 5 ? [0.42, 0.42, 0.44] : [0.5, 0.08, 0.05],
    );
  b.box(10.6, 1.12, 46.3, 0.5, 0.35, 0.4, [0.5, 0.07, 0.05]);
  b.box(6.2, 1.08, 46.3, 0.34, 0.26, 0.3, [0.1, 0.1, 0.11]);
  b.box(6.2, 1.1, 46.14, 0.2, 0.05, 0.02, [1, 0.5, 0.15], 1.5);
  b.box(17.4, 1.2, 46.85, 7.4, 2.4, 0.05, [0.12, 0.12, 0.13]);
  for (const y of [0.35, 1.05, 1.75]) b.box(17.4, y, 46.35, 7.4, 0.05, 0.9, steel);
  for (const x of [13.8, 17.4, 21.0]) b.box(x, 1.1, 45.95, 0.06, 2.2, 0.06, steel);
  sign(
    canvasTex(512, 96, (c, q, h, _tk = 1) => {
      c.fillStyle = '#e8c33a';
      c.fillRect(0, 0, q, h);
      c.fillStyle = '#1d1b20';
      c.font = `900 50px ${JP}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('中古パーツ  USED', q / 2, h / 2 + 3);

      if (_tk >= 2) {
        c.save();
        c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
        c.strokeStyle = 'rgba(255,255,255,0.22)';
        c.lineWidth = 2;
        c.strokeRect(2, 2, q - 4, h - 4);
        c.strokeStyle = 'rgba(0,0,0,0.28)';
        c.lineWidth = 1.5;
        c.strokeRect(5, 5, q - 10, h - 10);
        c.fillStyle = 'rgba(255,255,255,0.35)';
        for (const [_rx, _ry] of [
          [10, 10],
          [q - 13, 10],
          [10, h - 13],
          [q - 13, h - 13],
        ]) {
          c.fillRect(_rx, _ry, 3, 3);
        }
        const _g = c.createLinearGradient(0, 0, 0, h);
        _g.addColorStop(0, 'rgba(255,255,255,0.07)');
        _g.addColorStop(0.5, 'rgba(0,0,0,0)');
        _g.addColorStop(1, 'rgba(0,0,0,0.14)');
        c.fillStyle = _g;
        c.fillRect(0, 0, q, h);
        c.restore();
      }
    }),
    17.4,
    2.62,
    46.7,
    3.4,
    0.62,
    Math.PI,
    0.9,
  );
  const cyl = (x, y, z, r0, h, col, rx = 0, rz = 0) =>
    b.add(
      new THREE.CylinderGeometry(r0, r0, h, 12),
      new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz)).setPosition(x, y, z),
      col,
    );
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 3 + (i % 2); j++)
      cyl(20.9 - (i % 2) * 0.75, 0.14 + j * 0.23, 44.6 - i * 0.72, 0.31, 0.21, [0.025, 0.025, 0.027]);
  walls.push([19.7, 22, 41.2, 45]);
  for (let i = 0; i < 7; i++)
    cyl(14.4 + i * 1.0, 0.52, 46.3, 0.1 + (i % 3) * 0.05, 0.3, [0.25, 0.25, 0.26], i % 2 ? 1.57 : 0);
  for (const x of [14.5, 15.2]) {
    cyl(x, 1.38, 46.3, 0.075, 0.55, [0.5, 0.42, 0.05]);
    cyl(x, 1.38, 46.3, 0.05, 0.62, [0.1, 0.1, 0.1]);
  }
  b.add(new THREE.SphereGeometry(0.2, 12, 9), new THREE.Matrix4().setPosition(17.3, 1.3, 46.3), [0.27, 0.27, 0.28]);
  cyl(17.3, 1.3, 46.3, 0.07, 0.62, [0.33, 0.33, 0.34], 0, 1.57);
  cyl(20.0, 1.22, 46.3, 0.13, 0.72, [0.5, 0.5, 0.52], 0, 1.57);
  cyl(20.42, 1.22, 46.3, 0.09, 0.2, dark, 0, 1.57);
  // the lift
  for (const e of [-1, 1]) {
    b.box(LIFT[0] + e * 1.35, 1.7, LIFT[1], 0.24, 3.4, 0.4, [0.55, 0.35, 0.03]);
    for (const z of [-0.8, 0.8])
      b.beam([LIFT[0] + e * 1.25, 1.62, LIFT[1]], [LIFT[0] + e * 0.45, 1.62, LIFT[1] + z], 0.11, [0.4, 0.26, 0.03]);
    walls.push([LIFT[0] + e * 1.35 - 0.15, LIFT[0] + e * 1.35 + 0.15, LIFT[1] - 0.2, LIFT[1] + 0.2]);
  }
  cyl(LIFT[0], 0.42, LIFT[1] - 0.5, 0.26, 0.8, [0.09, 0.14, 0.28]);
  cyl(LIFT[0], 0.88, LIFT[1] - 0.5, 0.36, 0.14, [0.09, 0.14, 0.28]);
  b.box(LIFT[0], 1.86, LIFT[1] - 0.9, 0.5, 0.14, 0.7, [0.22, 0.22, 0.23]);
  b.box(LIFT[0], 1.77, LIFT[1] - 0.75, 0.07, 0.05, 0.07, [0.5, 0.42, 0.1]);
  cyl(LIFT[0] + 0.3, 1.84, LIFT[1] - 0.9, 0.07, 0.16, [0.5, 0.1, 0.05]);
  b.beam([LIFT[0] - 0.3, 1.86, LIFT[1] - 0.9], [LIFT[0] - 0.3, 1.86, LIFT[1] + 1.6], 0.07, [0.28, 0.2, 0.16]);
  for (const e of [-0.42, 0.42]) b.box(LIFT[0] + e, 1.9, LIFT[1], 0.1, 0.1, 2.9, [0.09, 0.09, 0.09]);
  // the pump
  const [px, pz] = PUMP;
  b.box(px, 4.5, pz, 9, 0.6, 7, [0.4, 0.08, 0.05]);
  b.box(px, 4.17, pz, 8.6, 0.06, 6.6, [0.5, 0.5, 0.48], 0.1);
  for (const x of [-2.4, 2.4]) b.box(px + x, 4.12, pz, 1.6, 0.06, 0.4, [1, 0.96, 0.88], 5);
  for (const z of [-2.9, 2.9]) {
    b.box(px, 2.1, pz + z, 0.3, 4.2, 0.3, white);
    walls.push([px - 0.2, px + 0.2, pz + z - 0.2, pz + z + 0.2]);
  }
  b.box(px, 0.09, pz, 1.5, 0.18, 7, conc);
  b.box(px, 0.95, pz, 0.62, 1.55, 0.95, [0.42, 0.42, 0.4]);
  b.box(px, 1.42, pz, 0.64, 0.4, 0.8, [0.04, 0.05, 0.05]);
  for (const e of [-1, 1]) {
    b.box(px + e * 0.33, 1.48, pz, 0.01, 0.13, 0.52, [0.3, 1, 0.45], 0.7);
    b.box(px + e * 0.33, 1.0, pz + 0.32, 0.06, 0.26, 0.12, [0.5, 0.05, 0.03]);
  }
  walls.push([px - 0.5, px + 0.5, pz - 0.7, pz + 0.7]);
  light(px + 1.6, 3.9, pz, [2.6, 2.3, 1.9], 4.8, 0);
  light(px - 1.6, 3.9, pz, [2.2, 2.0, 1.7], 4.8, 0);
  sign(
    canvasTex(512, 64, (c, q, h, _tk = 1) => {
      c.fillStyle = '#b3201c';
      c.fillRect(0, 0, q, h);
      c.fillStyle = '#fff';
      c.font = `900 40px ${JP}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('レギュラー  101', q / 2, h / 2 + 2);

      if (_tk >= 2) {
        c.save();
        c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
        c.strokeStyle = 'rgba(255,255,255,0.22)';
        c.lineWidth = 2;
        c.strokeRect(2, 2, q - 4, h - 4);
        c.strokeStyle = 'rgba(0,0,0,0.28)';
        c.lineWidth = 1.5;
        c.strokeRect(5, 5, q - 10, h - 10);
        c.fillStyle = 'rgba(255,255,255,0.35)';
        for (const [_rx, _ry] of [
          [10, 10],
          [q - 13, 10],
          [10, h - 13],
          [q - 13, h - 13],
        ]) {
          c.fillRect(_rx, _ry, 3, 3);
        }
        const _g = c.createLinearGradient(0, 0, 0, h);
        _g.addColorStop(0, 'rgba(255,255,255,0.07)');
        _g.addColorStop(0.5, 'rgba(0,0,0,0)');
        _g.addColorStop(1, 'rgba(0,0,0,0.14)');
        c.fillStyle = _g;
        c.fillRect(0, 0, q, h);
        c.restore();
      }
    }),
    px,
    4.5,
    pz - 3.52,
    5.2,
    0.52,
    Math.PI,
    1.2,
  );

  // the rest of the neighbourhood, mostly dark
  const house = (x, z, h, q, f) => {
    const ww = 7 + r() * 4,
      d = 7,
      lit = r(),
      col = [
        [0.22, 0.2, 0.17],
        [0.17, 0.17, 0.18],
        [0.24, 0.22, 0.19],
      ][Math.floor(r() * 3)],
      roof = [
        [0.05, 0.055, 0.075],
        [0.09, 0.045, 0.035],
      ][Math.floor(r() * 2)];
    b.turn(x, 0, z, f, (o) => {
      const up = [];
      o.box(0, h / 2, 0, ww, h, d, col);
      o.quad(
        [-ww / 2 - 0.6, h, d / 2 + 0.6],
        [ww / 2 + 0.6, h, d / 2 + 0.6],
        [ww / 2 + 0.6, h + 1.8, 0],
        [-ww / 2 - 0.6, h + 1.8, 0],
        roof,
      );
      o.quad(
        [ww / 2 + 0.6, h, -d / 2 - 0.6],
        [-ww / 2 - 0.6, h, -d / 2 - 0.6],
        [-ww / 2 - 0.6, h + 1.8, 0],
        [ww / 2 + 0.6, h + 1.8, 0],
        roof,
      );
      for (const e of [-1, 1]) {
        const on = r() < 0.35;
        o.box(
          (e * ww) / 4,
          h - 1.5,
          d / 2 + 0.03,
          1.8,
          1.2,
          0.06,
          on ? [1, 0.74, 0.42] : [0.025, 0.03, 0.04],
          on ? 0.8 : 0,
        );
        o.box(
          (e * ww) / 4,
          1.5,
          d / 2 + 0.03,
          1.8,
          1.2,
          0.06,
          lit < 0.3 ? [1, 0.8, 0.5] : [0.025, 0.03, 0.04],
          lit < 0.3 ? 0.7 : 0,
        );
        up.push([(e * ww) / 4, h - 1.5, 1.8, 1.2, on]);
        if (h > 4) up.push([(e * ww) / 4, 1.5, 1.8, 1.2, lit < 0.3]);
      }
      trim(o, { w: ww, d, y: h + 0.02, rise: 1.8, e: 0.6, tile: roof, col, jp: 1, rows: 6, win: up });
    });
  };
  for (let i = 0; i < 9; i++) {
    house(-32 - i * 13, 36, r() < 0.6 ? 5.4 : 3.1, 0, Math.PI);
    if (i < 8) house(40 + i * 13, 36, r() < 0.6 ? 5.4 : 3.1, 0, Math.PI);
    if (i < 7) {
      house(-58 - i * 14, 6, r() < 0.5 ? 5.4 : 3.1, 0, 0);
      house(58 + i * 14, 6, r() < 0.5 ? 5.4 : 3.1, 0, 0);
    }
  }
  for (let i = 0; i < 6; i++) house(-20 + i * 11, 66, 5.4, 0, Math.PI);
  let last = null;
  for (let x = -176; x <= 176; x += 32) {
    b.box(x, 4.6, 26.4, 0.28, 9.4, 0.28, conc);
    b.box(x, 8.6, 26.4, 0.1, 0.1, 1.9, steel);
    walls.push([x - 0.15, x + 0.15, 26.2, 26.6]);
    const q = [-0.8, 0, 0.8]
      .map((o) => [x, 8.8, 26.4 + o])
      .concat([
        [x, 7.5, 26.0],
        [x, 6.3, 26.4],
      ]);
    if (last)
      q.forEach((e, k) => {
        let p = last[k];
        for (let j = 1; j <= 4; j++) {
          const t = j / 4,
            n = [0, 1, 2].map((m) => last[k][m] + (e[m] - last[k][m]) * t);
          n[1] -= Math.sin(t * Math.PI) * 0.55;
          b.beam(p, n, 0.04, [0.012, 0.012, 0.014]);
          p = n;
        }
      });
    last = q;
    if (Math.abs(x) > 20) {
      b.beam([x, 5.8, 26.4], [x, 6.0, 25.0], 0.06, steel);
      b.box(x, 5.96, 24.9, 0.5, 0.1, 0.5, [0.85, 1.05, 0.95], 4);
      light(x, 5.8, 24.9, [1.8, 2.2, 2.0], 5.5, 5, 0.5);
    }
  }
  walls.push(
    [-46.5, -46, -43, 15],
    [46, 46.5, -43, 15],
    [-20.5, -20, 27, 60],
    [28, 28.5, 27, 60],
    [-20, 28, 50, 51],
    [-70, -47, 14, 60],
    [47, 70, 14, 60],
  );
  // squid boats out past the wall
  const boats = [];
  for (let i = 0; i < 11; i++) {
    const x = -560 + i * 110 + r() * 50,
      z = -420 - r() * 380;
    for (let j = 0; j < 6; j++) {
      const c = r() < 0.25 ? [0.9, 1.9, 1.5] : [2.0, 2.2, 2.3];
      boats.push(
        { p: [x + j * 3.6, 3 + (j % 2), z], c, s: 13 },
        { p: [x + j * 3.6, -9 - (j % 3) * 6, z], c: c.map((v) => v * 0.09), s: 17 },
      );
    }
    boats.push({ p: [x + 10, 8, z], c: [0.2, 0.25, 0.27], s: 190 });
  }
  const bg = glows(boats, 0.0002);
  w.add(bg);
  // haze and moths under the lamps, and the store's flags for the week's rice balls
  const air = new THREE.Group(),
    bugs = moths([
      [-16.5, 8.4, -1.5, 9],
      [16.5, 8.4, -1.5, 9],
      [11.5, 1.9, -14.9, 6],
    ]);
  air.add(
    haze(
      [
        [-16.5, -1.5],
        [16.5, -1.5],
      ]
        .map(([x, z]) => ({ p: [x, 8.5, z], r: 6.5, r0: 0.7, c: sodium(0.085) }))
        .concat([{ p: [PUMP[0], 4.1, PUMP[1]], r: 4.6, r0: 2.6, c: [0.03, 0.028, 0.024] }]),
    ),
    bugs,
  );
  const FL = [
    [-9.6, -13.6, 0.2],
    [9.8, -13.4, 0.1],
    [-11.9, -13.9, 0.3],
  ];
  for (const [x, z] of FL) {
    b.box(x - 0.015, 1.2, z, 0.035, 2.4, 0.035, white);
    b.beam([x, 2.27, z], [x + 0.52, 2.27, z], 0.025, white);
    b.box(x, 0.08, z, 0.34, 0.16, 0.34, [0.06, 0.1, 0.3]);
  }
  w.add(
    flags(FL, (c, q, h) => {
      c.fillStyle = '#c4211d';
      c.fillRect(0, 0, q, h);
      c.fillStyle = '#ffd23c';
      c.fillRect(0, 0, q, 58);
      c.fillRect(0, h - 40, q, 40);
      c.fillStyle = '#fff';
      c.font = `900 64px ${JP}`;
      c.textAlign = 'center';
      [...'おにぎり'].forEach((k, i) => c.fillText(k, q / 2, 128 + i * 72));
      c.fillStyle = '#c4211d';
      c.font = `900 40px ${JP}`;
      c.fillText('100円', q / 2, 44);
    }),
  );
  w.add(b.mesh(litMat()), glows(G), air);
  return { L, walls, sky, boats: bg, air, bugs, pick: picker(L) };
}
