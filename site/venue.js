// Builds one track or mountain road from its line in places.js: ground, asphalt, kerbs, walls, trees, a crowd, a sky.
import { leaves, fir, figure } from './green.js';
import { THREE, LAMPS, uni, Batch, litMat, glows, signMat, rng, sodium, tuft } from './common.js';
import { groundMat, board } from './land.js';
import { STEP, centre } from './places.js';
import { ferris } from './world.js';
import { building, machine } from './backdrop.js';

// colours of the hour: horizon, up high, sunlight, where the sun is, light in the shade, fog, how much cloud
export const SKY = {
  noon: {
    lo: [0.62, 0.74, 0.86],
    hi: [0.1, 0.25, 0.58],
    sun: [1.75, 1.62, 1.35],
    at: [0.35, 0.85, 0.3],
    amb: [0.5, 0.56, 0.66],
    dens: 0.0011,
    cloud: 0.42,
  },
  clear: {
    lo: [0.6, 0.74, 0.84],
    hi: [0.08, 0.24, 0.6],
    sun: [1.8, 1.62, 1.28],
    at: [-0.55, 0.62, 0.35],
    amb: [0.46, 0.54, 0.66],
    dens: 0.0009,
    cloud: 0.3,
  },
  gold: {
    lo: [0.92, 0.6, 0.3],
    hi: [0.16, 0.25, 0.46],
    sun: [1.95, 1.12, 0.5],
    at: [-0.8, 0.3, 0.3],
    amb: [0.34, 0.34, 0.42],
    dens: 0.0022,
    cloud: 0.35,
  },
  dusk: {
    lo: [0.46, 0.22, 0.26],
    hi: [0.035, 0.05, 0.14],
    sun: [0.2, 0.1, 0.12],
    at: [-0.9, 0.16, -0.1],
    amb: [0.115, 0.115, 0.2],
    dens: 0.0016,
    cloud: 0.45,
  },
  cloud: {
    lo: [0.58, 0.61, 0.64],
    hi: [0.34, 0.38, 0.43],
    sun: [0.42, 0.42, 0.42],
    at: [0.2, 0.95, 0.1],
    amb: [0.56, 0.58, 0.62],
    dens: 0.0028,
    cloud: 0.95,
  },
  sunset: {
    lo: [1.05, 0.44, 0.16],
    hi: [0.17, 0.14, 0.32],
    sun: [1.85, 0.78, 0.3],
    at: [-0.86, 0.17, 0.35],
    amb: [0.36, 0.28, 0.36],
    dens: 0.0015,
    cloud: 0.55,
  },
  fog: {
    lo: [0.04, 0.046, 0.056],
    hi: [0.008, 0.011, 0.02],
    sun: [0, 0, 0],
    at: [0.4, 0.8, 0.2],
    amb: [0.045, 0.05, 0.066],
    dens: 0.012,
    cloud: 0.8,
  },
  dawn: {
    lo: [0.95, 0.5, 0.3],
    hi: [0.13, 0.19, 0.38],
    sun: [1.5, 0.74, 0.4],
    at: [0.85, 0.16, 0.25],
    amb: [0.3, 0.3, 0.42],
    dens: 0.002,
    cloud: 0.3,
  },
};
export function skyFor(K) {
  const u = {
      ...uni,
      uLo: { value: new THREE.Vector3(...K.lo) },
      uHi: { value: new THREE.Vector3(...K.hi) },
      uCl: { value: K.cloud },
    },
    m = new THREE.Mesh(
      new THREE.SphereGeometry(10, 32, 20),
      new THREE.ShaderMaterial({
        uniforms: u,
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: false,
        vertexShader:
          'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }',
        fragmentShader:
          LAMPS +
          `varying vec3 vD; uniform vec3 uLo, uHi; uniform float uCl; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
      void main(){ vec3 d = normalize(vD); float y = max(d.y, 0.0); vec3 c = mix(uLo, uHi, pow(smoothstep(0.0, 0.75, y), 0.55)); float s = max(dot(d, uSD), 0.0); vec3 g = uSC / (max(uSC.r, 0.4)); c += g * (pow(s, 6.0) * 0.16 + pow(s, 60.0) * 0.35) * step(0.05, uSC.r);
        vec2 q = d.xz / (y + 0.16) * 0.9 + uTime * 0.004; float n = ns(q) * 0.55 + ns(q * 2.3) * 0.30 + ns(q * 5.1) * 0.15 + step(0.5, uFine) * (ns(q * 11.4 - uTime * 0.006) - 0.5) * 0.12, cl = smoothstep(1.0 - uCl, 1.35 - uCl, n) * smoothstep(0.0, 0.10, y); vec3 lit = uAmb * 1.25 + uSC * (0.30 + 0.25 * pow(s, 3.0)); c = mix(c, lit * (0.70 + 0.45 * n), cl * 0.85);
        c += uSC * 5.0 * smoothstep(0.9990, 0.9994, s) * (1.0 - cl) * smoothstep(0.3, 0.8, uSC.r); gl_FragColor = vec4(mix(uFog, c, smoothstep(-0.01, 0.07, d.y)), 1.0); }`,
      }),
    );
  m.renderOrder = -10;
  m.frustumCulled = false;
  m.u = u;
  return m;
}
const ADS = [
  ['スリップ', 'ドリフト愛好会', '#e8c33a', '#1d1b20', 'heavy'],
  ['タイヤ道場', '中古タイヤ 組替', '#c8202a', '#ffffff', 'brush'],
  ['セカンドギア', '中古パーツ 高価買取', '#e8c33a', '#c8202a', 'heavy'],
  ['佐藤自動車', '車検・鈑金・塗装', '#ffffff', '#1f4fa8', 'heavy'],
  ['ブーン', 'BOON オイル', '#1f4fa8', '#ffffff', 'pop'],
  ['夜走り', 'NIGHT 3', '#1d1b20', '#59d8ff', 'brush'],
];

export function buildVenue(id, V, build) {
  const C = centre(V),
    P = C.p,
    N = C.n,
    r = rng(id.charCodeAt(0) * 31 + id.length),
    scene = new THREE.Scene(),
    K = SKY[V.sky],
    b = new Batch(),
    L = [],
    lit = [],
    open = !!V.open,
    day = K.sun[0] > 0.3;
  const at = (i) => P[open ? Math.max(0, Math.min(N - 1, i)) : ((i % N) + N) % N],
    pt = (o, u, y = 0) => [o.x + Math.cos(o.h) * u, o.y + y, o.z + Math.sin(o.h) * u];
  // room beside the asphalt before you meet something: tight on a mountain, wider outside a fast corner
  const roll = P.map((o, i) => {
    let k = 0;
    for (let j = -8; j <= 8; j++) k += at(i + j).k;
    return k / 17;
  });
  P.forEach((o, i) => {
    const k = roll[i],
      base = open ? 1.1 : 3.4,
      more = open ? 0 : Math.min(6, Math.abs(k) * 150);
    o.l = o.w + base + (k > 0.004 ? more : 0) + (open && k > 0.02 ? 1.2 : 0);
    o.r = o.w + base + (k < -0.004 ? more : 0) + (open && k < -0.02 ? 1.2 : 0);
    if (V.wall && i / N > 0.9) o.l = o.w + 1.0;
  });
  // the ground: near the track it follows it, further out it turns into hills
  const pts = P.filter((_, i) => i % 5 === 0),
    box = [1e9, -1e9, 1e9, -1e9];
  for (const o of P) {
    box[0] = Math.min(box[0], o.x);
    box[1] = Math.max(box[1], o.x);
    box[2] = Math.min(box[2], o.z);
    box[3] = Math.max(box[3], o.z);
  }
  const pad = 230,
    h2 = (x, z) => {
      const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
      return s - Math.floor(s);
    },
    ns = (x, z) => {
      const i = Math.floor(x),
        j = Math.floor(z);
      let f = x - i,
        g = z - j;
      f = f * f * (3 - 2 * f);
      g = g * g * (3 - 2 * g);
      return (h2(i, j) * (1 - f) + h2(i + 1, j) * f) * (1 - g) + (h2(i, j + 1) * (1 - f) + h2(i + 1, j + 1) * f) * g;
    };
  const ground = (x, z) => {
    let w = 0,
      y = 0,
      d = 1e9,
      n = null;
    for (const o of pts) {
      const q = (o.x - x) ** 2 + (o.z - z) ** 2,
        k = 1 / (q * q + 200);
      w += k;
      y += o.y * k;
      if (q < d) {
        d = q;
        n = o;
      }
    }
    d = Math.sqrt(d);
    const edge = Math.max(n.l, n.r) + 4,
      far = Math.max(0, Math.min(1, (d - edge - 14) / 150));
    y /= w;
    if (d < edge + 5) {
      const q = Math.max(0, (edge + 5 - d) / (edge + 5));
      y = y * (1 - q) + n.y * q;
    }
    return {
      y:
        y +
        far *
          far *
          (3 - 2 * far) *
          (V.up ? -75 : V.hills) *
          (0.35 + 1.5 * (ns(x * 0.009 + 5, z * 0.009) * 0.7 + ns(x * 0.026, z * 0.026) * 0.3)) -
        (d < edge ? Math.min(0.9, (edge - d) * 0.3) : 0) +
        (open && !V.up ? 0 : 0),
      d,
      n,
    };
  };
  {
    const nx = Math.round((box[1] - box[0] + 2 * pad) / 7),
      nz = Math.round((box[3] - box[2] + 2 * pad) / 7),
      pos = [],
      aG = [],
      ix = [];
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const x = box[0] - pad + i * 7,
          z = box[2] - pad + j * 7;
        pos.push(x, ground(x, z).y, z);
        aG.push(x, z, 7);
      }
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i,
          c = a + nx + 1;
        ix.push(a, c, a + 1, a + 1, c, c + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aG', new THREE.Float32BufferAttribute(aG, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, hill());
    scene.add(m);
  }
  // asphalt, grass beside it, and a skirt down into the ground
  {
    const pos = [],
      aG = [],
      lay = (u0, u1, y0, y1, kind) => {
        for (let i = 0; i < (open ? N - 1 : N); i++) {
          const a = at(i),
            c = at(i + 1),
            f = (q, o) => (typeof q === 'function' ? q(o) : q),
            V4 = [
              [a, u0, y0, i],
              [a, u1, y1, i],
              [c, u1, y1, i + 1],
              [c, u0, y0, i + 1],
            ].map(([o, u, y, s]) => [pt(o, f(u, o), y), [f(u, o), s * STEP, kind]]);
          for (const k of [0, 1, 2, 0, 2, 3]) {
            pos.push(...V4[k][0]);
            aG.push(...V4[k][1]);
          }
        }
      };
    lay(
      (o) => -o.w,
      (o) => o.w,
      0,
      0,
      open ? 6 : 6,
    );
    lay(
      (o) => -o.l - 1.5,
      (o) => -o.w,
      0,
      -0.015,
      7,
    );
    lay(
      (o) => o.w,
      (o) => o.r + 1.5,
      -0.015,
      0,
      7,
    );
    lay(
      (o) => -o.l - 9,
      (o) => -o.l - 1.5,
      -2.2,
      0,
      7,
    );
    lay(
      (o) => o.r + 1.5,
      (o) => o.r + 9,
      0,
      -2.2,
      7,
    );
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aG', new THREE.Float32BufferAttribute(aG, 3));
    const m = new THREE.Mesh(g, groundMat());
    m.frustumCulled = false;
    scene.add(m);
  }
  const strip = (i, u0, u1, y, col, e) => {
      const a = at(i),
        c = at(i + 1);
      b.quad(pt(a, u0, y), pt(a, u1, y), pt(c, u1, y), pt(c, u0, y), col, e);
    },
    W = [0.62, 0.62, 0.6],
    R = [0.52, 0.05, 0.04];
  for (let i = 0; i < (open ? N - 1 : N); i++) {
    const o = at(i),
      k = roll[i],
      kerb = !open && Math.abs(k) > 0.014;
    for (const e of [-1, 1]) {
      if (kerb) strip(i, e * (o.w - 0.1), e * (o.w + 0.75), 0.045, (i >> 1) % 2 ? W : R);
      else strip(i, e * (o.w - 0.32), e * (o.w - 0.16), 0.02, W);
    }
    if (open && (Math.abs(k) > 0.006 || i % 6 < 3)) strip(i, -0.07, 0.07, 0.02, [0.62, 0.4, 0.06]);
  }
  // what stops you: a wall, guard rail, tyres where people go off
  const solidAt = (e, i) => (e < 0 ? at(i).l : at(i).r);
  for (const e of [-1, 1])
    for (let i = 0; i < (open ? N - 2 : N); i += 2) {
      const o = at(i),
        c = at(i + 2),
        a = pt(o, e * solidAt(e, i)),
        d = pt(c, e * solidAt(e, i + 2)),
        out = roll[i] * e < -0.012,
        up = (q, y) => [q[0], q[1] + y, q[2]];
      if (open) {
        for (const [y0, y1] of [[0.42, 0.78]]) b.quad(up(a, y0), up(d, y0), up(d, y1), up(a, y1), [0.46, 0.47, 0.47]);
        b.box(a[0], a[1] + 0.35, a[2], 0.12, 0.9, 0.12, [0.36, 0.36, 0.36]);
        if (i % 6 === 0) {
          b.box(a[0], a[1] + 0.86, a[2], 0.09, 0.09, 0.09, e < 0 ? [1, 0.5, 0.05] : [0.8, 0.9, 1], V.night ? 1.6 : 0.4);
        }
      } else if (out && Math.abs(roll[i]) > 0.02) {
        const s = Math.hypot(d[0] - a[0], d[2] - a[2]),
          n = Math.max(1, Math.round(s / 0.7));
        for (let q = 0; q < n; q++) {
          const f = q / n,
            X = a[0] + (d[0] - a[0]) * f,
            Z = a[2] + (d[2] - a[2]) * f,
            Y = a[1] + (d[1] - a[1]) * f;
          for (let y = 0; y < 3; y++)
            b.post(
              X,
              Y + 0.14 + y * 0.27,
              Z,
              0.34,
              0.25,
              y === 1 && (i >> 1) % 2 ? [0.5, 0.05, 0.04] : (i + q) % 5 ? [0.028, 0.028, 0.03] : [0.4, 0.4, 0.38],
            );
        }
      } else {
        const wall = V.wall && i / N > 0.9 && e < 0,
          y1 = wall ? 1.25 : 0.72,
          col = wall ? ((i >> 2) % 2 ? [0.56, 0.56, 0.54] : [0.5, 0.06, 0.05]) : [0.44, 0.44, 0.43];
        b.quad(up(a, -0.3), up(d, -0.3), up(d, y1), up(a, y1), col);
        const A2 = pt(o, e * (solidAt(e, i) + 0.3), y1),
          D2 = pt(c, e * (solidAt(e, i + 2) + 0.3), y1);
        b.quad(
          up(a, y1),
          up(d, y1),
          D2,
          A2,
          col.map((v) => v * 1.1),
        );
        b.quad(
          A2,
          D2,
          up(D2, -y1 - 0.6),
          up(A2, -y1 - 0.6),
          col.map((v) => v * 0.7),
        );
      }
    }
  const sign = (tex, p, w, h, ry, pow) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signMat(tex, pow));
      m.material.side = THREE.DoubleSide;
      m.position.set(...p);
      m.rotation.y = ry;
      scene.add(m);
    },
    glow = day ? 0.95 : 0.55;
  const adT = open ? [] : ADS.map((a) => board(a[0], a[1], a[2], a[3], 640, 150, a[4]));
  if (!open)
    for (let i = 10; i < N; i += 17) {
      const k = roll[i],
        e = r() < 0.5 ? -1 : 1;
      if (Math.abs(k) > 0.02) continue;
      const o = at(i),
        p = pt(o, e * (solidAt(e, i) + 0.5), 1.35);
      sign(adT[Math.floor(r() * 6)], p, 5.4, 1.27, -o.h - (e * Math.PI) / 2, glow);
    }
  // the start: a gantry, a tower for the judges, a paddock
  const flat = [];
  const G0 = at(open ? 6 : 14);
  if (!open) {
    const o = G0,
      p = pt(o, 0);
    for (const e of [-1, 1]) {
      const q = pt(o, e * (solidAt(e, 14) + 0.7));
      b.box(q[0], q[1] + 2.8, q[2], 0.35, 5.6, 0.35, [0.5, 0.06, 0.05]);
    }
    sign(
      board('横滑りシリーズ', 'SIDEWAYS SERIES', '#c8202a', '#ffffff', 1200, 170, 'heavy'),
      [p[0], p[1] + 5.3, p[2]],
      (o.l + o.r) * 1.02,
      1.5,
      -o.h,
      glow + 0.2,
    );
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 2; j++)
        if ((i + j) % 2) {
          const w = (o.w * 2) / 12;
          const A = pt(at(14 + j), -o.w + i * w, 0.024),
            B = pt(at(14 + j), -o.w + (i + 1) * w, 0.024),
            D = [Math.sin(o.h) * 0.7, 0, -Math.cos(o.h) * 0.7];
          b.quad(A, B, [B[0] + D[0], B[1], B[2] + D[2]], [A[0] + D[0], A[1], A[2] + D[2]], W);
        }
    b.turn(...pt(at(22), at(22).r + 6), at(22).h, (q) => {
      for (const x of [-2, 2]) for (const z of [-2, 2]) q.box(x, 1.8, z, 0.2, 3.6, 0.2, [0.4, 0.4, 0.4]);
      q.box(0, 3.7, 0, 5, 0.2, 5, [0.35, 0.35, 0.35]);
      q.box(0, 4.3, 0, 4.8, 1.0, 4.8, [0.55, 0.55, 0.53]);
      q.box(0, 6.3, 0, 5.4, 0.2, 5.4, [0.5, 0.06, 0.05]);
      for (const x of [-2.3, 2.3]) for (const z of [-2.3, 2.3]) q.box(x, 5.4, z, 0.14, 1.8, 0.14, [0.3, 0.3, 0.3]);
      for (const z of [-1.2, 0, 1.2]) {
        q.box(-1.6, 5.0, z, 0.4, 0.6, 0.45, [0.1, 0.12, 0.2]);
        q.box(-1.6, 5.45, z, 0.24, 0.28, 0.24, [0.41, 0.28, 0.2]);
      }
    });
    for (let i = 0; i < 6; i++) {
      const o2 = at(-6 - i * 5),
        u = o2.r + 13;
      flat.push([o2, u]);
      b.turn(...pt(o2, u), o2.h, (q) => {
        const c = [
          [0.05, 0.13, 0.38],
          [0.5, 0.05, 0.05],
          [0.55, 0.55, 0.52],
          [0.05, 0.05, 0.06],
        ][i % 4];
        if (i % 2) {
          for (const x of [-2.4, 2.4]) for (const z of [-2.4, 2.4]) q.box(x, 1.2, z, 0.08, 2.4, 0.08, [0.5, 0.5, 0.5]);
          for (const [a, b2, c2, d] of [
            [-1, -1, 1, -1],
            [1, -1, 1, 1],
            [1, 1, -1, 1],
            [-1, 1, -1, -1],
          ])
            q.tri([a * 2.6, 2.4, b2 * 2.6], [c2 * 2.6, 2.4, d * 2.6], [0, 3.6, 0], c);
          q.box(0, 0.4, 1, 1.6, 0.8, 0.7, [0.3, 0.3, 0.3]);
          q.box(-1.4, 0.35, -0.6, 0.6, 0.7, 0.6, [0.03, 0.03, 0.03]);
        } else {
          q.box(0, 1.25, 0, 2.0, 1.9, 4.8, c);
          q.box(0, 1.65, -2.42, 1.8, 0.7, 0.06, [0.03, 0.04, 0.05]);
          for (const s of [-1, 1]) {
            q.box(s * 1.01, 1.7, 0.2, 0.04, 0.6, 3.6, [0.03, 0.04, 0.05]);
            for (const z of [-1.6, 1.6]) q.box(s * 0.95, 0.35, z, 0.25, 0.7, 0.7, [0.03, 0.03, 0.03]);
          }
        }
      });
    }
  }
  // everybody who came to watch, small and rounded
  const folk = (p, h) => {
    const top = [
        [0.55, 0.55, 0.53],
        [0.5, 0.05, 0.05],
        [0.05, 0.12, 0.35],
        [0.05, 0.05, 0.06],
        [0.5, 0.38, 0.05],
        [0.1, 0.3, 0.16],
      ][Math.floor(r() * 6)],
      k = 0.92 + r() * 0.14;
    b.turn(...p, h, (q) => {
      const leg = [
          [0.05, 0.06, 0.1],
          [0.14, 0.12, 0.09],
        ][Math.floor(r() * 2)],
        hair = r() < 0.3 ? top : [0.02, 0.018, 0.016];
      figure(q, k, top, leg, hair, r() < 0.2);
    });
  };
  for (const [s, e, len] of V.crowd)
    for (let i = Math.floor(s * N), z = i + Math.floor(len * N); i < z; i++)
      for (let row = 0; row < 3; row++)
        if (r() < 0.62) {
          const o = at(i),
            u = e * (solidAt(e, i) + 2.0 + row * 1.5),
            p = pt(o, u);
          p[1] = Math.max(o.y + row * 0.45 - 0.05, ground(p[0], p[2]).y);
          folk(p, o.h - (e * Math.PI) / 2 + (r() - 0.5) * 0.5);
          if (r() < 0.4) b.box(p[0], p[1] - 0.2, p[2], 2.4, 0.5, 1.6, [0.3, 0.29, 0.27]);
        }
  // a meet day: sponsor boards on the barrier, banners snapping on poles, tents with tyres and tools under them
  if (!open) {
    const R = rng(id.charCodeAt(0) * 31 + 7),
      inkOf = ['#f4efe0', '#ffffff', '#101010', '#ffe14d'],
      boards = [
        ['峠スピリット', 'TOUGE SPIRIT', '#b3201c', 0],
        ['北港タイヤ', 'HOKKO TYRE', '#14508a', 1],
        ['カミソリ車高調', 'KAMISORI', '#f2c53d', 2],
        ['夜会', 'YAKAI MOTORS', '#16161a', 3],
        ['まんぷく', 'RAMEN', '#f1ead8', 2],
        ['丸和オイル', 'MARUWA OIL', '#0f5a2c', 0],
      ].map(([jp, en, bg, ink]) => board(jp, en, bg, inkOf[ink], 512, 112, 'heavy'));
    const crowded = (i) => V.crowd.some(([s0, , len]) => i / N >= s0 - 0.02 && i / N <= s0 + len + 0.02);
    for (let i = 8, n = 0; i < N - 8; i += 11) {
      const e = roll[i] > 0 ? -1 : 1, // boards face the drivers from the side they look at
        o = at(i);
      if (Math.abs(roll[i]) > 0.02 || (V.wall && i / N > 0.9)) continue;
      const p = pt(o, e * (solidAt(e, i) - 0.04), 0.4);
      sign(boards[n++ % boards.length], p, 3.0, 0.62, -o.h + (e > 0 ? Math.PI : 0), 0.55);
    }
    const flagCol = [
      [0.6, 0.06, 0.04],
      [0.04, 0.14, 0.5],
      [0.75, 0.58, 0.06],
      [0.8, 0.8, 0.76],
      [0.05, 0.35, 0.14],
    ];
    for (let i = 4, n = 0; i < N - 4; i += 5) {
      if (!crowded(i)) continue;
      for (const [s0, e] of V.crowd) {
        if (i / N < s0 - 0.02 || i / N > s0 + 0.16) continue;
        const o = at(i),
          p = pt(o, e * (solidAt(e, i) + 1.0));
        b.turn(...p, o.h, (q) => {
          q.box(0, 1.4, 0, 0.06, 2.8, 0.06, [0.5, 0.5, 0.52]);
          q.box(0.28, 1.85, 0, 0.5, 1.8, 0.02, flagCol[n % 5], 0.12);
          for (let k = 0; k < 4; k++) q.box(0.28, 2.45 - k * 0.38, 0, 0.26, 0.2, 0.03, [0.85, 0.83, 0.76], 0.15);
        });
        n++;
      }
    }
    for (let i = 20, tents = 0; i < N - 20 && tents < 7; i += 17) {
      const e = R() < 0.5 ? -1 : 1,
        o = at(i),
        u = e * (solidAt(e, i) + 7.5),
        p = pt(o, u),
        g = ground(p[0], p[2]);
      if (crowded(i) || g.d < Math.abs(u) - 1.5 || Math.abs(g.y - o.y) > 1.2) continue;
      tents++;
      const roof = [
        [0.75, 0.75, 0.72],
        [0.55, 0.06, 0.04],
        [0.06, 0.16, 0.45],
      ][tents % 3];
      b.turn(p[0], g.y, p[2], o.h, (q) => {
        for (const x of [-1.7, 1.7]) for (const z of [-1.5, 1.5]) q.box(x, 1.1, z, 0.08, 2.2, 0.08, [0.55, 0.56, 0.58]);
        const c = [
          [-1.9, 2.2, -1.7],
          [1.9, 2.2, -1.7],
          [1.9, 2.2, 1.7],
          [-1.9, 2.2, 1.7],
        ];
        for (let k = 0; k < 4; k++)
          q.tri(
            c[k],
            c[(k + 1) % 4],
            [0, 3.1, 0],
            roof.map((v) => v * (0.75 + (k % 2) * 0.3)),
            0.06,
          );
        for (const [x, z, n] of [
          [-1.2, 1.0, 4],
          [-0.4, 1.1, 2],
        ])
          for (let k = 0; k < n; k++) q.post(x, 0.12 + k * 0.23, z, 0.34, 0.21, [0.028, 0.028, 0.03]);
        q.box(0.9, 0.35, -0.8, 0.9, 0.7, 0.5, [0.6, 0.06, 0.04]);
        q.box(0.3, 0.72, 0.4, 1.3, 0.07, 0.8, [0.35, 0.36, 0.38]);
      });
      flat.push([o, u]);
    }
  }
  // the mountain roads have people living along them: a farm, a shed, a teashop with its machine outside
  if (open) {
    const R = rng(id.charCodeAt(0) * 97 + 2002),
      KIND = ['house', 'house', 'shed', 'house', 'shop'];
    let built = 0;
    for (let i = 40; i < N - 40; i += 34) {
      const o = at(i);
      for (let tries = 0; tries < 8; tries++) {
        const side = R() < 0.5 ? -1 : 1,
          u = side * ((side < 0 ? o.l : o.r) + 11 + R() * 14),
          p = pt(o, u),
          g = ground(p[0], p[2]),
          level = [
            [-5, -5],
            [5, -5],
            [-5, 5],
            [5, 5],
          ].map(([dx, dz]) => ground(p[0] + dx, p[2] + dz).y);
        // well clear of every bend of the road, and on something flat enough to stand on
        if (g.d < Math.max(g.n.l, g.n.r) + 10 || Math.max(...level) - Math.min(...level) > 2.2) continue;
        const kind = KIND[built++ % KIND.length],
          y = (g.y + Math.min(...level)) / 2 - 0.1;
        building(b, R, kind, p[0], y, p[2], o.x, o.z);
        flat.push([o, u], [o, u - side * 6]);
        if (kind === 'shop') {
          const q = pt(o, u - side * 6),
            m = ground(q[0] + 4, q[2] + 4);
          machine(b, q[0] + 4, m.y - 0.1, q[2] + 4, o.x, o.z);
        }
        break;
      }
    }
  }
  // trees, by the kind of place it is
  {
    const n = V.trees === 'few' ? 260 : V.trees === 'palm' ? 260 : 900,
      done = [];
    let tries = 0;
    while (done.length < n && tries++ < n * 6) {
      const x = box[0] - 150 + r() * (box[1] - box[0] + 300),
        z = box[2] - 150 + r() * (box[3] - box[2] + 300),
        g = ground(x, z);
      if (
        g.d < Math.max(g.n.l, g.n.r) + (open ? 4.5 : 11) ||
        ns(x * 0.03, z * 0.03) < (V.trees === 'cedar' || open ? 0.24 : 0.42)
      )
        continue;
      if (flat.some(([o, u]) => Math.hypot(pt(o, u)[0] - x, pt(o, u)[2] - z) < 8)) continue;
      done.push(1);
      const kind = V.trees === 'mixed' ? (r() < 0.35 ? 'cedar' : 'round') : V.trees === 'few' ? 'round' : V.trees,
        s = 0.75 + r() * 0.6,
        y = g.y - 0.3,
        sh = 0.7 + r() * 0.6;
      if (kind === 'palm') {
        const h = 5 + r() * 3,
          lx = (r() - 0.5) * 1.4;
        b.beam([x, y, z], [x + lx, y + h, z], 0.26, [0.2, 0.15, 0.09]);
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * 6.28 + r(),
            c = Math.cos(a),
            d = Math.sin(a),
            q = [x + lx, y + h, z],
            m = [x + lx + c * 1.5, y + h + 0.5, z + d * 1.5],
            t = [x + lx + c * 2.8, y + h - 0.8, z + d * 2.8],
            o = [-d * 0.32, 0, c * 0.32];
          b.tri(q, [m[0] + o[0], m[1], m[2] + o[2]], [m[0] - o[0], m[1], m[2] - o[2]], [0.05 * sh, 0.12 * sh, 0.03]);
          b.tri(t, [m[0] - o[0], m[1], m[2] - o[2]], [m[0] + o[0], m[1], m[2] + o[2]], [0.05 * sh, 0.12 * sh, 0.03]);
        }
        continue;
      }
      const cone = (y0, h, w, col, k) => {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * 6.283 + k,
            e = a + 1.2566;
          b.tri(
            [x + Math.cos(a) * w, y0, z + Math.sin(a) * w],
            [x + Math.cos(e) * w, y0, z + Math.sin(e) * w],
            [x, y0 + h, z],
            col,
          );
        }
      };
      b.box(x, y + 1, z, 0.3 * s, 2.4, 0.3 * s, [0.09, 0.065, 0.045]);
      const near = g.d < 48,
        spin = (x * 1.7 + z * 2.3) % 6.28;
      if (kind === 'round' && near) {
        const c = [0.052 * sh, 0.092 * sh, 0.026 * sh];
        b.box(x, y + 2.2 * s, z, 0.24 * s, 2.6 * s, 0.24 * s, [0.09, 0.065, 0.045]);
        for (let i = 0; i < 3; i++) {
          const X = x + (r() - 0.5) * 2.0 * s,
            Z = z + (r() - 0.5) * 2.0 * s;
          leaves(
            b,
            X,
            y + (3.0 + i * 0.85) * s,
            Z,
            (1.75 - i * 0.22) * s,
            c.map((v) => v * (1 + i * 0.1)),
            spin + i,
          );
        }
      } else if (kind !== 'round' && near) {
        const H = kind === 'cedar' ? 11 : 7.5,
          w = kind === 'cedar' ? 1.9 : 2.1;
        fir(b, x, y + 1.2 * s, z, H * s, w * s, [0.024 * sh, 0.054 * sh, 0.024 * sh], spin);
      } else if (kind === 'round') {
        const c = [0.052 * sh, 0.092 * sh, 0.026 * sh];
        for (let i = 0; i < 3; i++) {
          const X = x + (r() - 0.5) * 2.4 * s,
            Z = z + (r() - 0.5) * 2.4 * s,
            Y = y + (2.6 + i * 0.9) * s,
            w = (1.9 - i * 0.25) * s,
            T = [X, Y + w, Z],
            B = [X, Y - w * 0.8, Z];
          for (let j = 0; j < 6; j++) {
            const a = (j / 6) * 6.283,
              e = a + 1.0472,
              p = [X + Math.cos(a) * w, Y, Z + Math.sin(a) * w],
              q = [X + Math.cos(e) * w, Y, Z + Math.sin(e) * w];
            b.tri(
              p,
              q,
              T,
              c.map((v) => v * (1 + i * 0.12)),
            );
            b.tri(
              q,
              p,
              B,
              c.map((v) => v * 0.6),
            );
          }
        }
      } else {
        const H = kind === 'cedar' ? 11 : 7.5,
          w = kind === 'cedar' ? 1.7 : 2.0,
          c = [0.022 * sh, 0.05 * sh, 0.022 * sh];
        for (let i = 0; i < 3; i++)
          cone(
            y + (1.4 + i * H * 0.24) * s,
            H * 0.42 * s,
            (w - i * 0.42) * s,
            c.map((v) => v * (1 + i * 0.18)),
            i,
          );
      }
    }
  }
  // hills on the horizon, two bumps on one of them if you know where you are
  {
    const far = K.lo.map((v, i) => v * 0.55 + K.hi[i] * 0.25),
      cx = (box[0] + box[1]) / 2,
      cz = (box[2] + box[3]) / 2,
      y0 = V.up || open ? -60 : -8;
    for (let q = 0; q < 2; q++) {
      const D = 900 + q * 420,
        col = far.map((v) => v * (0.62 + q * 0.26));
      for (let i = 0; i < 72; i++) {
        const y = (j) =>
            y0 +
            18 +
            (V.hills + 12) * (1.4 + q) * (0.4 + ns(((j + 72) % 72) * 0.31 + q * 9, 3.3)) +
            (V.twin && !q
              ? 95 *
                (Math.max(0, 1 - Math.abs(j - 50) / 5) ** 0.8 + Math.max(0, 1 - Math.abs(j - 55.5) / 4) ** 0.8 * 0.92)
              : 0),
          a = (i / 72) * 6.2832,
          e = ((i + 1) / 72) * 6.2832,
          F = (t, h) => [cx + Math.cos(t) * D, h, cz + Math.sin(t) * D];
        far_(F(a, y0 - 60), F(e, y0 - 60), F(e, y(i + 1)), F(a, y(i)), col);
      }
    }
  }
  function far_(a, c, d, e, col) {
    fq.push(...a, ...c, ...d, ...a, ...d, ...e);
    for (let i = 0; i < 6; i++) fc.push(...col);
  }
  // lamps where it gets dark
  if (V.night)
    for (let i = 8; i < N; i += open ? 1 : 24) {
      if (
        open &&
        !(
          Math.abs(roll[i]) > 0.034 &&
          Math.abs(roll[i]) >= Math.abs(roll[Math.min(N - 1, i + 1)]) &&
          Math.abs(roll[i]) > Math.abs(roll[i - 1])
        )
      )
        continue;
      const o = at(i),
        e = open ? -Math.sign(roll[i]) : i % 48 ? 1 : -1,
        p = pt(o, e * (solidAt(e, i) + 0.8)),
        H = open ? 6 : 11,
        q = pt(o, e * (solidAt(e, i) - 1.6), H);
      b.box(p[0], p[1] + H / 2, p[2], 0.2, H, 0.2, [0.2, 0.21, 0.22]);
      b.beam([p[0], p[1] + H, p[2]], q, 0.12, [0.2, 0.21, 0.22]);
      const c = [1, 0.46, 0.03];
      b.box(q[0], q[1] - 0.1, q[2], 0.7, 0.15, 0.7, c, 6);
      L.push({ p: [q[0], q[1] - 0.4, q[2]], c: sodium(open ? 4.0 : 6.2), r: open ? 11 : 15 });
      lit.push({ p: q, c: sodium(open ? 1.6 : 1.3), s: 9 });
      if (open) {
        const m = pt(o, e * (solidAt(e, i) + 0.4), 0);
        b.box(m[0], m[1] + 1.2, m[2], 0.08, 2.4, 0.08, [0.6, 0.25, 0.03]);
        b.turn(m[0], m[1] + 2.5, m[2], o.h, (z) =>
          z.add(
            new THREE.CylinderGeometry(0.42, 0.42, 0.08, 14),
            new THREE.Matrix4().makeRotationX(Math.PI / 2),
            [0.65, 0.26, 0.03],
            0.1,
          ),
        );
      }
    }
  // the end of a mountain road: a drinks machine with nobody near it
  if (open) {
    const o = at(N - 14),
      p = pt(o, o.r + 2.4);
    b.turn(...p, o.h - Math.PI / 2, (q) => {
      q.box(0, 0.95, 0, 1.0, 1.9, 0.7, [0.5, 0.5, 0.5]);
      q.box(0, 1.25, -0.36, 0.86, 1.0, 0.02, [0.9, 0.97, 1], V.night ? 1.6 : 0.4);
      for (let i = 0; i < 12; i++)
        q.box(
          -0.32 + (i % 4) * 0.21,
          1.5 - Math.floor(i / 4) * 0.3,
          -0.38,
          0.12,
          0.2,
          0.02,
          [
            [0.6, 0.06, 0.05],
            [0.06, 0.16, 0.5],
            [0.55, 0.4, 0.05],
          ][i % 3],
          0.7,
        );
    });
    L.push({ p: [p[0], p[1] + 1.6, p[2]], c: [0.8, 0.9, 1.0], r: 4 });
    const s = at(4);
    sign(
      board(V.jp, V.name.toUpperCase(), '#2a4a2c', '#e8e4d2', 640, 200, 'brush'),
      pt(s, -s.l - 1.6, 2.2),
      3.4,
      1.06,
      -s.h,
      0.5,
    );
  }
  const fm = new THREE.Mesh(
    new THREE.BufferGeometry()
      .setAttribute('position', new THREE.Float32BufferAttribute(fq, 3))
      .setAttribute('color', new THREE.Float32BufferAttribute(fc, 3)),
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }),
  );
  fm.frustumCulled = false;
  fm.renderOrder = -5;
  scene.add(fm);
  fq.length = fc.length = 0;
  if (V.up) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(3600, 3600).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        uniforms: uni,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        vertexShader:
          'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', // a sea of cloud, and the road climbs out of it
        fragmentShader:
          LAMPS +
          `varying vec3 vW; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); } void main(){ vec2 q = vW.xz * 0.012 + uTime * 0.012; float n = ns(q) * 0.6 + ns(q * 2.7) * 0.28 + ns(q * 7.0) * 0.12 + step(0.5, uFine) * (ns(q * 15.0 + uTime * 0.025) - 0.5) * 0.12; float d = distance(cameraPosition, vW); vec3 c = uAmb * 1.5 + uSC * (0.10 + 0.55 * n * n); gl_FragColor = vec4(mix(c, uFog, smoothstep(300.0, 1500.0, d)), smoothstep(0.18, 0.55, n + d * 0.0016) * 0.96 * smoothstep(0.0, 12.0, abs(cameraPosition.y - vW.y))); }`,
      }),
    );
    m.position.set((box[0] + box[1]) / 2, 34, (box[2] + box[3]) / 2);
    m.frustumCulled = false;
    m.renderOrder = 3;
    scene.add(m);
  }
  const sky = skyFor(K);
  // nowhere bare: long grass just past the run-off, and farmhouses out in the fields
  {
    for (let i = 0; i < N; i += 1) {
      const o = P[i];
      for (const m of [-1, 1]) {
        if (r() > (open ? 0.5 : 0.8)) continue;
        const u = m * ((m < 0 ? o.l : o.r) + 0.7 + r() * (open ? 2 : 9)),
          q = pt(o, u),
          g = ground(q[0], q[2]);
        if (
          g.d < Math.max(g.n.l, g.n.r) + 0.4 ||
          flat.some(([f, v]) => Math.hypot(pt(f, v)[0] - q[0], pt(f, v)[2] - q[2]) < 7)
        )
          continue;
        tuft(b, q[0], g.y - 0.05, q[2], 0.25 + r() * 0.35, r() * 6, [0.12, 0.19 + r() * 0.05, 0.07]);
      }
    }
    let homes = 0;
    for (let tries = 0; !open && homes < 16 && tries < 600; tries++) {
      const x = box[0] - 110 + r() * (box[1] - box[0] + 220),
        z = box[2] - 110 + r() * (box[3] - box[2] + 220),
        g = ground(x, z);
      if (g.d < 42 || g.d > 120) continue;
      homes++;
      const w = 5 + r() * 3,
        h = 2.6 + r() * 1.4,
        wall = [
          [0.4, 0.34, 0.27],
          [0.46, 0.45, 0.41],
          [0.22, 0.24, 0.28],
          [0.34, 0.22, 0.15],
        ][homes % 4];
      b.turn(x, g.y - 0.4, z, r() * 6.3, (q) => {
        const e = w / 2 + 0.4,
          top = h + w * 0.22,
          roof = [0.07, 0.09, 0.15];
        q.box(0, h / 2, 0, w, h, 5, wall);
        for (const m of [-1, 1]) {
          q.quad([m * e, h, -2.9], [0, top, -2.9], [0, top, 2.9], [m * e, h, 2.9], roof);
          q.quad([m * e, h, 2.9], [0, top, 2.9], [0, top, -2.9], [m * e, h, -2.9], roof);
          q.tri([-w / 2, h, m * 2.5], [w / 2, h, m * 2.5], [0, top - 0.1, m * 2.5], wall);
          q.tri([w / 2, h, m * 2.5], [-w / 2, h, m * 2.5], [0, top - 0.1, m * 2.5], wall);
        }
        q.box(w * 0.2, 1.3, 2.52, 1.1, 0.9, 0.05, [1.0, 0.76, 0.4], K.sun[0] > 0.3 ? 0.1 : 1.3);
      });
    }
  }
  scene.add(sky, b.mesh(litMat(undefined, 1.0, 0.004)));
  if (lit.length) scene.add(glows(lit));
  if (V.ferris) {
    const [a, d, k] = V.ferris,
      cx = (box[0] + box[1]) / 2,
      cz = (box[2] + box[3]) / 2;
    ferris(scene, cx + Math.sin(a) * d, -14, cz - Math.cos(a) * d, -a, k, day);
  } // a city somewhere past the hills
  return { scene, C, P, N, roll, at, pt, L, K, sky, day, ground, G0 };
}
const fq = [],
  fc = [];
// hillsides need the sun to know which way they lean
function hill() {
  const m = groundMat();
  m.vertexShader = m.vertexShader
    .replace('varying vec3 vW, vG;', 'varying vec3 vW, vG, vNN;')
    .replace('vG = aG;', 'vG = aG; vNN = normal;');
  m.fragmentShader = m.fragmentShader
    .replace('varying vec3 vW, vG;', 'varying vec3 vW, vG, vNN;')
    .replace('lampLight(vW, vec3(0, 1, 0)) * 1.25', 'lampLight(vW, normalize(vNN)) * 1.25');
  return m;
}
