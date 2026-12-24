// City buildings: the walls and windows of the first bus ride's skyline, with balconies, ledges, a lit
// shop floor, rooftops and an upright neon sign built on.
import { THREE, canvasTex, signMat, glows } from './common.js';
import { towerMat, neon } from './world.js';

// the neon from the first bus ride, gathered on one sheet: seven upright signs, then three wide ones
const UP = [
    ['ホテル', '#170613', '#ff5fa8'],
    ['カメラ', '#0a1030', '#ffe14d'],
    ['焼肉', '#2a0505', '#ff5a3c'],
    ['パチンコ', '#1a0626', '#5df2ff'],
    ['ビール', '#1c1503', '#ffd23c'],
    ['カラオケ', '#220728', '#ff7af0'],
    ['ラーメン', '#250703', '#ff8a4a'],
  ],
  WIDE = [
    ['24時間営業', '#06180f', '#7dff9a'],
    ['中古車', '#071433', '#ffffff'],
    ['タイヤ', '#200404', '#ffb03c'],
  ],
  AW = 1024,
  AH = 832;
let signs;
const paintSigns = (c, w, h, k = 1) => {
  const frame = (x, y, bw, bh) => {
    c.strokeStyle = 'rgba(18,20,24,0.85)';
    c.lineWidth = 6;
    c.strokeRect(x + 3, y + 3, bw - 6, bh - 6);
    c.strokeStyle = 'rgba(255,255,255,0.16)';
    c.lineWidth = 1.5;
    c.strokeRect(x + 7, y + 7, bw - 14, bh - 14);
    c.fillStyle = 'rgba(0,0,0,0.09)';
    for (let sy = y + 10; sy < y + bh - 10; sy += 6) c.fillRect(x + 8, sy, bw - 16, 1.5);
    c.fillStyle = 'rgba(180,188,196,0.55)';
    for (const [rx, ry] of [
      [x + 11, y + 11],
      [x + bw - 15, y + 11],
      [x + 11, y + bh - 15],
      [x + bw - 15, y + bh - 15],
    ]) {
      c.fillRect(rx, ry, 4, 4);
    }
  };
  UP.forEach(([t, bg, fg], i) => {
    c.drawImage(neon(t, bg, fg, 1).image, i * 128, 0, 128, 512);
    if (k >= 2) frame(i * 128, 0, 128, 512);
  });
  WIDE.forEach(([t, bg, fg], i) => {
    const x = (i % 2) * 512,
      y = 512 + (i >> 1) * 160;
    c.drawImage(neon(t, bg, fg, 0).image, x, y, 512, 160);
    if (k >= 2) frame(x, y, 512, 160);
  });
};
// where a sign sits on the sheet: [left, bottom, right, top]
const upAt = (i) => [(i * 128) / AW, 1 - 512 / AH, ((i + 1) * 128) / AW, 1],
  wideAt = (i) => {
    const x = (i % 2) * 512,
      y = 512 + (i >> 1) * 160;
    return [x / AW, 1 - (y + 160) / AH, (x + 512) / AW, 1 - y / AH];
  };
const FLOOR = 3.1;

export function facades() {
  signs ||= canvasTex(AW, AH, paintSigns);
  const p = [],
    uv = [],
    blocks = [],
    halos = [];
  const quad = (c) => {
    for (const k of [0, 1, 2, 0, 2, 3]) {
      p.push(...c[k][0]);
      uv.push(...c[k][1]);
    }
  };
  return {
    // q takes everything built in 3D. x, z, h place it and turn it; w is across, d along; y0 is the ground;
    // road says which way across the street lies (1 or -1)
    tower(q, x, z, h, w, d, tall, y0, R, road = 1, ground = true) {
      const kind = Math.floor(R() * 4),
        cs = Math.cos(h),
        sn = Math.sin(h),
        at = (lx, y, lz) => [x + lx * cs - lz * sn, y, z + lx * sn + lz * cs],
        floors = Math.max(3, Math.round(tall / FLOOR)),
        top = y0 + floors * FLOOR,
        dark = [0.05, 0.05, 0.06],
        trim = [
          [0.16, 0.13, 0.11],
          [0.09, 0.11, 0.15],
          [0.19, 0.18, 0.16],
          [0.13, 0.09, 0.08],
        ][kind],
        steel = [0.22, 0.23, 0.26],
        X = w / 2,
        Z = d / 2,
        // how big the windows are, how many are lit, and how warm
        look = [Math.floor(R() * 99), 2.5 + R() * 1.3, 0.2 + R() * 0.3, 0.3 + R() * 0.55];
      const walls = (X, Z, from, to) =>
        blocks.push({ x, z, h, w: X * 2, d: Z * 2, y: y0 + from * FLOOR, tall: (to - from) * FLOOR, look });
      // tall ones step back near the top
      const back = floors > 8 && R() < 0.65 ? 2 + Math.floor(R() * 3) : 0,
        shoulder = floors - back,
        yS = y0 + shoulder * FLOOR,
        x2 = X * 0.72,
        z2 = Z * 0.72;
      walls(X, Z, 0, shoulder);
      if (back) walls(x2, z2, shoulder, floors);
      q.turn(x, 0, z, h, (b) => {
        const lid = (y, X, Z) => {
          b.box(0, y + 0.05, 0, X * 2 + 0.1, 0.1, Z * 2 + 0.1, dark);
          for (const m of [-1, 1]) {
            b.box(m * X, y + 0.4, 0, 0.3, 0.8, Z * 2 + 0.3, trim, 0.12);
            b.box(0, y + 0.4, m * Z, X * 2 + 0.3, 0.8, 0.3, trim, 0.12);
          }
        };
        // corner piers, so the edges catch the light
        for (const m of [-1, 1])
          for (const n of [-1, 1]) b.box(m * X, (y0 + yS) / 2, n * Z, 0.4, yS - y0, 0.4, trim, 0.1);
        for (let f = 1; f < shoulder; f++) {
          const y = y0 + f * FLOOR;
          if (kind === 0) {
            // balconies down the street side
            b.box(road * (X + 0.4), y, 0, 0.85, 0.14, d - 0.8, trim, 0.14);
            b.box(road * (X + 0.8), y + 0.95, 0, 0.06, 0.07, d - 0.8, steel, 0.1);
          } else if (f % 3 === 0) {
            for (const m of [-1, 1]) {
              b.box(m * (X + 0.06), y, 0, 0.16, 0.18, d + 0.3, trim, 0.1);
              b.box(0, y, m * (Z + 0.06), w + 0.3, 0.18, 0.16, trim, 0.1);
            }
          }
        }
        // (unless the street has its own shop fronts)
        if (ground) {
          // a wider ground floor with a lit front under a canopy
          b.box(road * (X + 0.7), y0 + 3.15, 0, 1.5, 0.22, d + 0.6, [0.4, 0.09, 0.07], 0.25);
          b.box(road * (X + 1.4), y0 + 2.9, 0, 0.08, 0.3, d + 0.6, [1.0, 0.72, 0.4], 0.9);
          for (let k = -d / 2 + 1.3; k < d / 2 - 0.8; k += 2.4)
            b.box(
              road * (X + 0.04),
              y0 + 1.45,
              k,
              0.06,
              2.3,
              1.9,
              R() < 0.6 ? [0.95, 0.76, 0.46] : [0.1, 0.11, 0.14],
              0.75,
            );
        }
        lid(yS, X, Z);
        if (back) lid(top, x2, z2);
        // up top: lift house, water tank on legs, coolers, an aerial
        const px = (R() - 0.5) * x2 * 0.5,
          pz = (R() - 0.5) * z2 * 0.5,
          tx = px > 0 ? -x2 * 0.45 : x2 * 0.45,
          tz = pz > 0 ? -z2 * 0.45 : z2 * 0.45;
        b.box(px, top + 1.6, pz, w * 0.24, 3, d * 0.24, trim, 0.08);
        for (const i of [-0.7, 0.7])
          for (const j of [-0.7, 0.7]) b.box(tx + i, top + 0.7, tz + j, 0.12, 1.3, 0.12, steel);
        b.post(tx, top + 2.2, tz, 1.15, 1.8, steel);
        b.post(tx, top + 3.25, tz, 1.2, 0.3, dark, 0, 0.2);
        for (let i = 0; i < 3; i++) b.box(-x2 * 0.6 + i * 1.5, top + 0.6, z2 * 0.65, 1.1, 1, 0.7, steel);
        if (R() < 0.4) b.box(px, top + 5.6, pz, 0.12, 5, 0.12, steel);
        // an outside stair up one end
        if (R() < 0.35) {
          b.box(0, (y0 + yS) / 2, -Z - 1.1, 2.6, yS - y0, 0.12, dark);
          for (let f = 0; f < shoulder; f++) {
            const y = y0 + f * FLOOR,
              m = f % 2 ? 1 : -1;
            b.beam([-1.2 * m, y, -Z - 0.6], [1.2 * m, y + FLOOR, -Z - 0.6], 0.16, steel, 0.1);
            b.box(1.2 * m, y + FLOOR, -Z - 0.6, 0.9, 0.12, 1.0, steel, 0.1);
          }
        }
      });
      // neon: upright signs standing out over the pavement, a wide one over the shops, another on the roof
      const sign = (a, b, lo, hi, [u0, v0, u1, v1], hue) => {
          quad([
            [at(a[0], lo, a[1]), [u0, v0]],
            [at(b[0], lo, b[1]), [u1, v0]],
            [at(b[0], hi, b[1]), [u1, v1]],
            [at(a[0], hi, a[1]), [u0, v1]],
          ]);
          // the light it throws into the air round it
          const c = new THREE.Color(hue);
          halos.push({
            p: at((a[0] + b[0]) / 2, (lo + hi) / 2, (a[1] + b[1]) / 2),
            c: [c.r * 0.22, c.g * 0.22, Math.max(c.b, c.r * 0.08) * 0.22],
            s: Math.max(7, (hi - lo) * 1.6),
          });
        },
        first = Math.floor(R() * 7);
      [0.82, -0.82, 0.05].forEach((where, n) => {
        if (R() > [0.85, 0.5, 0.3][n]) return;
        const k = (first + n * 2) % 7,
          // (beside the raised road the signs climb to where you can see them from up there)
          lo = Math.max(y0 + 4.2 + R() * 2, y0 < -9 ? 1.5 + R() * 8 : -99),
          tall = Math.min((y0 < -9 ? 11 : 7) + R() * 3, yS - lo - 0.4);
        if (tall < 3) return;
        sign(
          [road * (X + 0.4), Z * where],
          [road * (X + (y0 < -9 ? 3.6 : 2.2)), Z * where],
          lo,
          lo + tall,
          upAt(k),
          UP[k][2],
        );
      });
      const w1 = Math.floor(R() * 3),
        half = Math.min(Z - 0.4, 3.6);
      if (R() < 0.5)
        sign(
          [road * (X + 1.5), -half * road],
          [road * (X + 1.5), half * road],
          y0 + 3.3,
          y0 + 3.3 + half * 0.62,
          wideAt(w1),
          WIDE[w1][2],
        );
      if (R() < 0.35) {
        const w2 = (w1 + 1) % 3,
          s = Math.min(x2, 5);
        sign([-s, 0], [s, 0], top + 1.2, top + 1.2 + s * 0.62, wideAt(w2), WIDE[w2][2]);
      }
      return top;
    },
    mesh() {
      // the walls are the same ones you pass on the first bus ride: dark, with a fine grid of lit windows
      const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
        looks = new Float32Array(blocks.length * 4),
        walls = new THREE.InstancedMesh(box, towerMat(false, true), blocks.length),
        M = new THREE.Matrix4(),
        S = new THREE.Vector3();
      blocks.forEach((b, i) => {
        M.makeRotationY(-b.h)
          .scale(S.set(b.w, b.tall, b.d))
          .setPosition(b.x, b.y, b.z);
        walls.setMatrixAt(i, M);
        looks.set(b.look, i * 4);
      });
      box.setAttribute('aB', new THREE.InstancedBufferAttribute(looks, 4));
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      const m = new THREE.Mesh(g, signMat(signs, 1.6));
      m.material.side = THREE.DoubleSide;
      walls.frustumCulled = m.frustumCulled = false;
      return new THREE.Group().add(walls, m, ...(halos.length ? [glows(halos, 0.0012)] : []));
    },
  };
}
