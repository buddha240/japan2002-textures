// The people. Rounded shapes with painted faces, the way a 2002 console would do it. They face -z, like the cars.
import { THREE, LAMPS, uni, Batch, litMat, canvasTex, shade } from './common.js';

const Y = new THREE.Vector3(0, 1, 0),
  D = new THREE.Vector3(),
  M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  ONE = new THREE.Vector3(1, 1, 1),
  STILL = new THREE.Matrix4(),
  ball = new THREE.SphereGeometry(1, 14, 10);
const mat = litMat(undefined, 1.05, 0.004, 0),
  dim = (c, k) => c.map((v) => v * k),
  mix = (a, b, k) => a + (b - a) * k,
  ease = (a, b, v) => {
    const u = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
const limb = (b, a, c, r0, r1, col, n = 10) => {
  D.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  const l = D.length();
  Q.setFromUnitVectors(Y, D.normalize());
  b.add(
    new THREE.CylinderGeometry(r1, r0, l, n, 1),
    M.compose(new THREE.Vector3((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2), Q, ONE),
    col,
  );
};
const bead = new THREE.SphereGeometry(1, 7, 5);
const blob = (b, x, y, z, w, h, d, col, e) =>
  b.add(Math.max(w, h, d) < 0.012 ? bead : ball, M.makeScale(w, h, d).setPosition(x, y, z), col, e);
// a grid of points joined up smoothly. wrap closes it round
function skin3(grid, wrap) {
  const R = grid.length,
    N = grid[0].length,
    g = new THREE.BufferGeometry(),
    ix = [];
  g.setAttribute('position', new THREE.Float32BufferAttribute(grid.flat(2), 3));
  for (let i = 0; i < R - 1; i++)
    for (let k = 0; k < (wrap ? N : N - 1); k++) {
      const a = i * N + k,
        b = i * N + ((k + 1) % N);
      ix.push(a, b, b + N, a, b + N, a + N);
    }
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}
// rings are [height, half width, how far forward, how far back, shift]. a = 0 is the front
const SQ = 0.86,
  curl = (v) => Math.sign(v) * Math.abs(v) ** SQ,
  on = ([y, w, f, b, z = 0], a) => {
    const c = curl(Math.cos(a));
    return [curl(Math.sin(a)) * w, y, z - c * (c > 0 ? f : b)];
  };
const loft = (rings, n = 16) => {
  const cap = (r) => [r[0], 0.0001, 0.0001, 0.0001, (r[4] || 0) + (r[3] - r[2]) / 2];
  return skin3(
    [cap(rings[0]), rings[0], ...rings, rings.at(-1), cap(rings.at(-1))].map((r) =>
      Array.from({ length: n }, (_, k) => on(r, (k / n) * 6.2832)),
    ),
    true,
  );
};
const tube = (b, rings, col, n) => b.add(loft(rings, n), STILL, col);
// shade what was just added, point by point: folds in cloth, strands in hair
const tone = (b, from, f) => {
  for (let i = from; i < b.c.length; i += 3) {
    const v = f(b.p[i], b.p[i + 1], b.p[i + 2]);
    b.c[i] *= v;
    b.c[i + 1] *= v;
    b.c[i + 2] *= v;
  }
};
const cloth = (b, rings, col, n, f) => {
  const from = b.c.length;
  tube(b, rings, col, n);
  tone(b, from, f);
};
const ringAt = (S, y) => {
  let i = 0;
  while (i < S.length - 2 && y > S[i + 1][0]) i++;
  const a = S[i],
    b = S[i + 1],
    u = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0])));
  return [y, ...[1, 2, 3, 4].map((k) => mix(a[k] || 0, b[k] || 0, u))];
};
// a panel lying on the front of a set of rings: x0 to x1 at the bottom, x2 to x3 at the top
const panel = (b, S, x0, x1, x2, x3, y0, y1, col, o = 0.004, e = 0) => {
  const G = [],
    ys = [y0, ...S.map((q) => q[0]).filter((q) => q > y0 + 0.003 && q < y1 - 0.003), y1];
  for (const y of ys) {
    const i = ((y - y0) / (y1 - y0)) * 5,
      r = ringAt(S, y),
      row = [];
    for (let k = 0; k <= 4; k++) {
      const x = mix(mix(x0, x1, k / 4), mix(x2, x3, k / 4), i / 5),
        q = Math.min(0.999, Math.abs(x) / r[1]);
      row.push([x, y, (r[4] || 0) - r[2] * (1 - q ** (2 / SQ)) ** (SQ / 2) - o]);
    }
    G.push(row);
  }
  b.add(skin3(G), STILL, col, e);
};

// chin to crown
const HEAD = [
  [0.0, 0.02, 0.066, 0.004],
  [0.006, 0.034, 0.081, 0.02],
  [0.02, 0.0475, 0.0885, 0.04],
  [0.04, 0.0595, 0.089, 0.058],
  [0.065, 0.0675, 0.0885, 0.073],
  [0.092, 0.0725, 0.088, 0.086],
  [0.12, 0.0765, 0.089, 0.096],
  [0.147, 0.0785, 0.0905, 0.101],
  [0.172, 0.0765, 0.087, 0.099],
  [0.196, 0.0685, 0.076, 0.088],
  [0.214, 0.0555, 0.06, 0.07],
  [0.227, 0.037, 0.039, 0.046],
  [0.2335, 0.016, 0.017, 0.02],
];
// the face itself: a nose with a bridge and a tip, sockets for the eyes, lips and a chin, all in one skin
const bell = (v, w) => Math.exp(-((v / w) ** 2));
const HEADS = {};
function skull(fem) {
  if (HEADS[fem]) return HEADS[fem];
  const G = [],
    N = 34,
    M2 = 40,
    k = fem ? 0.82 : 1;
  for (let j = 0; j <= M2; j++) {
    const y = 0.2335 * (1 - Math.cos((j / M2) * Math.PI)) * 0.5,
      r = ringAt(HEAD, y),
      row = [];
    if (fem) r[1] *= 1 - 0.045 * bell(y - 0.03, 0.035);
    for (let i = 0; i < N; i++) {
      const t = (i / N) * 6.2832,
        p = on(r, t - 0.6 * Math.sin(t)),
        x = Math.abs(p[0]);
      if (p[2] < -0.01) {
        const up = ease(0.071, 0.0775, y) * (1 - ease(0.082, 0.128, y)),
          nose =
            0.0195 * k * up * bell(x, 0.0085 + 0.0035 * bell(y - 0.081, 0.008)) +
            0.0045 * bell(x, 0.007) * bell(y - 0.12, 0.018) +
            0.006 * k * bell(x - 0.0105, 0.0055) * bell(y - 0.079, 0.006);
        p[2] -=
          nose -
          0.0055 * bell(x - 0.032, 0.015) * bell(y - 0.117, 0.013) +
          0.003 * k * bell(x - 0.03, 0.02) * bell(y - 0.142, 0.008) +
          0.0035 * bell(x, 0.019) * (bell(y - 0.0525, 0.005) + bell(y - 0.041, 0.005)) -
          0.002 * bell(x, 0.018) * bell(y - 0.0465, 0.0025) -
          0.002 * bell(x, 0.02) * bell(y - 0.031, 0.006) +
          0.004 * bell(x, 0.018) * bell(y - 0.016, 0.01) +
          0.0025 * bell(x - 0.042, 0.018) * bell(y - 0.085, 0.018);
      }
      row.push(p);
    }
    G.push(row);
  }
  return (HEADS[fem] = skin3(G, true));
}
// hair and hats: a shell over the head that comes down to low(a) at each angle
function shell(b, col, low, thick, lift = 0.006, hang = 0) {
  const n = 30,
    m = 9,
    G = [];
  for (let j = 0; j <= m + 1; j++) {
    const u = Math.min(1, j / m),
      row = [];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.2832,
        s = Math.min(a, 6.2832 - a),
        y = mix(0.233 + lift, low(s, a), u ** 1.5),
        h = Math.max(hang, y - lift * (1 - u)),
        r = ringAt(HEAD, Math.min(0.232, h)),
        p = on(r, a),
        l = Math.hypot(p[0], p[2]) || 1,
        t = j > m ? -0.004 : thick * Math.min(1, 0.35 + u * 1.6) * (u > 0.93 && !hang ? 0.6 : 1),
        q = j ? (l + t) / l : 0;
      row.push([p[0] * q, y, p[2] * q]);
    }
    G.push(row);
  }
  const from = b.c.length;
  b.add(skin3(G, true), STILL, col);
  // strands, a soft shine across the crown, and darker toward the ends
  tone(b, from, (x, y, z) => {
    const a = Math.atan2(x, -z);
    return (
      (0.86 + 0.13 * Math.sin(a * 37 + Math.sin(y * 60) * 0.6) + 0.08 * Math.sin(a * 83)) *
      (1 + 1.1 * bell(y - 0.196, 0.016) * (0.6 + 0.4 * Math.sin(a * 23))) *
      (0.8 + 0.2 * ease(0.02, 0.15, y))
    );
  });
}
const line = (front, temple, back) => (s, a) =>
  mix(mix(front + Math.sin(a * 11) * 0.004, temple, ease(0.75, 1.15, s)), back, ease(1.65, 2.3, s));
const HAIR = {
  short: (b, c) => shell(b, c, line(0.166, 0.112, 0.04), 0.0095, 0.008),
  spiky: (b, c) => {
    shell(b, c, line(0.176, 0.112, 0.04), 0.01);
    const S = (a, y, l, r = 0.02) => {
      const p = on(ringAt(HEAD, y), a),
        up = 0.35 + (y - 0.12) * 7;
      limb(b, p, [p[0] * (1 + l * 5), p[1] + l * up, p[2] * (1 + l * 5) + l * 0.15], r, 0.001, c, 6);
    };
    for (let i = 0; i < 11; i++) S((i / 11) * 6.2832 + 0.2, 0.172, 0.03 + ((i * 5) % 3) * 0.007, 0.025);
    for (let i = 0; i < 8; i++) S((i / 8) * 6.2832, 0.2, 0.036 + (i % 2) * 0.01, 0.026);
    for (let i = 0; i < 4; i++) S((i / 4) * 6.2832 + 0.4, 0.218, 0.04, 0.025);
    for (const x of [-0.05, -0.018, 0.018, 0.05])
      limb(b, [x, 0.2, -0.066], [x + 0.014, 0.15 + Math.abs(x) * 0.3, -0.094], 0.018, 0.001, c, 6);
  },
  bob: (b, c) =>
    shell(
      b,
      c,
      (s, a) => mix(0.15 + Math.sin(a * 13) * 0.002, 0.012 - 0.022 * ease(1.6, 2.6, s), ease(0.68, 0.86, s)),
      0.0165,
      0.012,
      0.098,
    ),
  tail: (b, c) => {
    shell(b, c, (s, a) => mix(mix(0.182, 0.12, ease(0.6, 1.2, s)), 0.062, ease(1.7, 2.4, s)), 0.008);
    for (const e of [-1, 1]) limb(b, [e * 0.05, 0.19, -0.066], [e * 0.076, 0.085, -0.045], 0.011, 0.002, c, 6);
    const P = [
        [0, 0.176, 0.09],
        [0, 0.182, 0.135],
        [0, 0.13, 0.17],
        [0, 0.045, 0.172],
        [0.006, -0.045, 0.155],
        [0.012, -0.11, 0.14],
      ],
      R = [0.024, 0.032, 0.036, 0.032, 0.021, 0.002];
    for (let i = 0; i < 5; i++) {
      limb(b, P[i], P[i + 1], R[i], R[i + 1], c);
      if (i) blob(b, ...P[i], R[i], R[i], R[i], c);
    }
    blob(b, 0, 0.18, 0.106, 0.027, 0.027, 0.012, [0.3, 0.03, 0.04]);
  },
  cap: (b, c, k) => {
    k = k || c;
    shell(b, c, line(0.15, 0.112, 0.045), 0.008, 0.002);
    shell(b, k, (s) => mix(0.16, 0.142, ease(0.8, 2.2, s)), 0.017, 0.014);
    blob(b, 0, 0.247, 0, 0.008, 0.005, 0.008, dim(k, 0.8));
    const G = [0, 1, 2, 3].map((i) =>
      Array.from({ length: 13 }, (_, j) => {
        const a = -1.05 + (j / 12) * 2.1,
          p = on(ringAt(HEAD, 0.162), a),
          u = i / 3,
          w = Math.cos(a * 1.35) ** 0.7;
        return [p[0] * (1.15 - u * 0.03), 0.163 - u * 0.016 - Math.abs(p[0]) * 0.16 * u, p[2] * 1.16 - u * 0.078 * w];
      }),
    );
    b.add(skin3(G), STILL, dim(k, 0.85));
  },
};

// Faces are painted: eyes open, eyes shut, and talking, side by side on one sheet
const faces = new Map(),
  css = (c, a = 1) => `rgba(${c.map((v) => Math.round(255 * Math.min(1, Math.max(0, v)) ** (1 / 2.2))).join()},${a})`;
const faceMat = new THREE.ShaderMaterial({
  uniforms: { ...uni, uT: { value: null }, uF: { value: 0 } },
  side: THREE.DoubleSide,
  vertexShader:
    'varying vec3 vP, vW, vN; void main(){ vP = position; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader:
    LAMPS +
    'uniform sampler2D uT; uniform float uF; varying vec3 vP, vW, vN; void main(){ vec3 n = normalize(vN); if (dot(n, cameraPosition - vW) < 0.0) n = -n; vec2 u = vec2(clamp(vP.x / 0.17 + 0.5, 0.01, 0.99), clamp(vP.y / 0.2, 0.01, 0.99)); if (vP.z > -0.02) u = vec2(0.02, 0.98); vec3 t = pow(texture2D(uT, vec2((u.x + uF) / 3.0, u.y)).rgb, vec3(2.2)); gl_FragColor = vec4(fog(t * (uAmb + lampLight(vW, n) * 1.05), distance(cameraPosition, vW), 0.004), 1.0); }',
});
function face(o, skin, hc, fem) {
  const key = [skin, hc, fem, o.stubble, o.old].join('|');
  if (faces.has(key)) return faces.get(key);
  const t = canvasTex(768, 256, (c, W, H, _tk = 1) => {
    c.fillStyle = css(skin);
    c.fillRect(0, 0, W, H);
    c.lineCap = 'round';
    const dark = css(dim(skin, 0.3)),
      ink = '#17110f';
    for (let f = 0; f < 3; f++) {
      const X = (x) => f * 256 + 128 + x * 1506,
        V = (y) => 256 - y * 1280,
        soft = (x, y, r, col, a) => {
          const g = c.createRadialGradient(X(x), V(y), 0, X(x), V(y), r);
          g.addColorStop(0, css(col, a));
          g.addColorStop(1, css(col, 0));
          c.fillStyle = g;
          c.fillRect(X(x) - r, V(y) - r, r * 2, r * 2);
        };
      const path = (pts, w, col) => {
        c.strokeStyle = col;
        c.lineWidth = w;
        c.beginPath();
        c.moveTo(pts[0], pts[1]);
        c.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]);
        c.stroke();
      };
      c.save();
      c.beginPath();
      c.rect(f * 256 + 6, 0, 244, 256);
      c.clip();
      for (const e of [-1, 1]) {
        soft(e * 0.044, 0.074, 30, [skin[0] * 1.25, skin[1] * 0.8, skin[2] * 0.8], fem ? 0.4 : 0.22);
        soft(e * 0.031, 0.128, 30, dim(skin, 0.62), 0.55);
      }
      if (o.stubble) {
        soft(0, 0.026, 58, dim(o.stubble, 0.55), 0.55);
        path([X(-0.022), V(0.06), X(0), V(0.071), X(0.022), V(0.06)], 7, css(o.stubble, 0.75));
      }
      soft(0, 0.071, 17, dim(skin, 0.45), 0.55);
      soft(0, 0.088, 9, dim(skin, 1.55), 0.5); // light on the tip of the nose
      soft(0, 0.146, 40, dim(skin, 1.3), 0.3); // and on the forehead
      soft(0, 0.012, 26, dim(skin, 0.55), 0.35); // shade under the chin
      for (const e of [-1, 1]) soft(e * 0.052, 0.05, 34, dim(skin, 0.6), 0.25); // the line of the jaw
      for (const e of [-1, 1]) {
        c.fillStyle = css(dim(skin, 0.28), 0.8);
        c.beginPath();
        c.ellipse(X(e * 0.0075), V(0.0755), 3.4, 1.9, e * 0.4, 0, 7);
        c.fill();
      }
      for (const e of [-1, 1]) {
        const x = X(e * 0.0325),
          y = V(0.1175),
          w = fem ? 20 : 19,
          h = fem ? 13 : 10.5,
          eye = () => {
            c.beginPath();
            c.moveTo(x - e * w, y + 2);
            c.quadraticCurveTo(x - e * 3, y - h * 1.6, x + e * w, y - 2);
            c.quadraticCurveTo(x + e * 2, y + h * 1.15, x - e * w, y + 2);
          };
        if (f === 1) {
          path([x - w, y + 1, x, y + 8, x + w, y + 1], fem ? 4.5 : 3.5, ink);
        } else {
          eye();
          c.fillStyle = '#e9e3da';
          c.fill();
          c.save();
          eye();
          c.clip();
          c.fillStyle = css(o.eye || [0.035, 0.018, 0.01]);
          c.beginPath();
          c.arc(x, y - 1, fem ? 10 : 8.8, 0, 7);
          c.fill();
          c.fillStyle = '#0a0706';
          c.beginPath();
          c.arc(x, y - 1, 4.6, 0, 7);
          c.fill();
          c.fillStyle = 'rgba(40,25,25,0.35)';
          c.fillRect(x - w, y - h - 4, w * 2, 7);
          c.fillStyle = '#fff';
          c.beginPath();
          c.arc(x + 3, y - 4.4, 2.5, 0, 7);
          c.fill();
          c.restore();
          path(
            [x - e * w, y + 2, x - e * 3, y - h * 1.7, x + e * (w + (fem ? 3 : 0)), y - (fem ? 5 : 2)],
            fem ? 4.6 : 3.2,
            ink,
          );
          path([x - e * (w - 5), y + 5.5, x + e * 2, y + h * 1.1, x + e * (w - 3), y + 1.5], 1.3, dark);
        }
        path([x - e * (w - 2), y - h - 5, x, y - h - 10, x + e * (w + 1), y - h - 4], 1.4, css(dim(skin, 0.45), 0.7));
        path(
          [X(e * 0.0165), V(0.1405), X(e * 0.034), V(fem ? 0.1545 : 0.1515), X(e * 0.0535), V(0.1415)],
          fem ? 4 : 7,
          css(dim(hc, hc[0] > 0.2 ? 0.75 : 1), 0.92),
        );
        for (let i = 0; i < 9; i++) {
          const u = 0.018 + i * 0.004,
            lift = (fem ? 0.0535 : 0.0505) * 0 + 0.146 + Math.sin((i / 9) * 3) * (fem ? 0.007 : 0.005);
          path(
            [X(e * u), V(lift - 0.003), X(e * (u + 0.003)), V(lift + 0.001), X(e * (u + 0.006)), V(lift + 0.001)],
            1.2,
            css(dim(hc, hc[0] > 0.2 ? 0.6 : 0.9), 0.55),
          );
        }
        if (o.old)
          (path(
            [X(e * 0.052), V(0.108), X(e * 0.058), V(0.105), X(e * 0.062), V(0.099)],
            1.6,
            css(dim(skin, 0.4), 0.7),
          ),
            path(
              [X(e * 0.022), V(0.077), X(e * 0.034), V(0.066), X(e * 0.034), V(0.052)],
              2.2,
              css(dim(skin, 0.42), 0.55),
            ));
      }
      const lip = fem
          ? [skin[0] * 1.02, skin[1] * 0.48, skin[2] * 0.52]
          : [skin[0] * 0.86, skin[1] * 0.6, skin[2] * 0.58],
        L = 0.0215,
        my = V(0.0465);
      if (f === 2) {
        c.fillStyle = css(lip);
        c.beginPath();
        c.ellipse(X(0), my + 2, 25, 14, 0, 0, 7);
        c.fill();
        c.fillStyle = '#2a0d0c';
        c.beginPath();
        c.ellipse(X(0), my + 2, 20, 9.5, 0, 0, 7);
        c.fill();
        c.fillStyle = '#e6e0d6';
        c.fillRect(X(0) - 14, my - 6, 28, 4.5);
      } else {
        c.fillStyle = css(lip, fem ? 0.95 : 0.75);
        c.beginPath();
        c.moveTo(X(-L), my - 3);
        c.quadraticCurveTo(X(-0.008), my - (fem ? 10 : 7), X(0), my - (fem ? 5 : 4));
        c.quadraticCurveTo(X(0.008), my - (fem ? 10 : 7), X(L), my - 3);
        c.quadraticCurveTo(X(0), my + (fem ? 17 : 12), X(-L), my - 3);
        c.fill();
        path([X(-L - 0.001), my - 4, X(0), my + 5, X(L + 0.001), my - 4], 2.6, css(dim(skin, 0.16)));
      }
      c.restore();
    }

    if (_tk >= 2) {
      c.save();
      c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
      const _g = c.createLinearGradient(0, 0, 0, H);
      _g.addColorStop(0, 'rgba(255,255,255,0.06)');
      _g.addColorStop(1, 'rgba(0,0,0,0.1)');
      c.fillStyle = _g;
      c.fillRect(0, 0, W, H);
      c.restore();
    }
  });
  faces.set(key, t);
  return t;
}
// arms as [forward, out, elbow] for left then right
const POSE = {
  // hands on a little steering wheel
  kart: [
    [0.75, 0.12, 0.75],
    [0.75, 0.12, 0.75],
  ],
  sit: [
    [0.25, 0.22, 0.7],
    [0.25, 0.22, 0.7],
  ],
  stand: [
    [0.05, 0.1, 0.2],
    [0.05, 0.1, 0.2],
  ],
  pockets: [
    [-0.12, 0.26, 0.75],
    [-0.12, 0.26, 0.75],
  ],
  crossed: [
    [0.42, 0.02, 1.5],
    [0.5, 0.04, 1.3],
  ],
  can: [
    [0.02, 0.1, 0.2],
    [0.42, 0.04, 1.9],
  ],
  wave: [
    [0.05, 0.1, 0.2],
    [2.7, 0.3, 0.4],
  ],
  hips: [
    [-0.25, 0.62, 1.35],
    [-0.25, 0.62, 1.35],
  ],
  smoke: [
    [-0.1, 0.24, 0.7],
    [0.3, 0.1, 0.9],
  ],
  work: [
    [0.9, 0.05, 0.9],
    [1.0, 0.05, 0.8],
  ],
  drop: [
    [2.9, 0.25, 0.1],
    [2.9, 0.25, 0.1],
  ],
  peace: [
    [-0.12, 0.26, 0.75],
    [1.25, 0.42, 1.55],
  ],
};
export const everyone = []; // so the camera can ask people to say cheese

// jackets sold downtown: each one is a colour and some trim over whatever else you have on
const JACKETS = [
  null,
  { top: [0.008, 0.014, 0.075], stripe: [0.62, 0.45, 0.08], patch: [0.75, 0.5, 0.1], shirt: null, sleeves: true },
  { top: [0.42, 0.02, 0.02], stripe: [0.7, 0.7, 0.68], shirt: null, sleeves: true },
  { top: [0.65, 0.18, 0.01], stripe: [0.02, 0.02, 0.022], patch: [0.75, 0.75, 0.72], sleeves: true },
];
export function makePerson(o) {
  if (JACKETS[o.jacket]) o = { ...o, ...JACKETS[o.jacket] };
  const g = new THREE.Group(),
    k = (o.tall || 1.72) / 1.72,
    skin = o.skin || [0.4, 0.27, 0.2],
    top = o.top,
    leg = o.leg || [0.05, 0.06, 0.1],
    shoe = o.shoe || [0.45, 0.45, 0.44],
    fem = o.fem ?? ['bob', 'tail'].includes(o.hair),
    w = (o.slim ? 0.87 : 1) * (fem ? 0.95 : 1),
    hc = o.hairCol || [0.018, 0.015, 0.014],
    m = (b) => b.mesh(mat);
  const HIP = [
    [0.835, 0.13, 0.082, 0.092],
    [0.88, 0.158, 0.098, 0.112],
    [0.94, 0.162, 0.1, 0.11],
    [1.0, 0.148, 0.094, 0.098],
    [1.05, 0.142, 0.092, 0.092],
  ].map(([y, a, f, b]) => [y, a * w, f, b]);
  const TOP = [
    [0.945, 0.158, 0.104, 0.112],
    [0.965, 0.167, 0.112, 0.119],
    [1.0, 0.166, 0.112, 0.114],
    [1.07, fem ? 0.148 : 0.16, 0.107, 0.105],
    [1.15, fem ? 0.15 : 0.168, fem ? 0.115 : 0.112, 0.107],
    [1.22, fem ? 0.162 : 0.176, fem ? 0.124 : 0.117, 0.112],
    [1.28, fem ? 0.17 : 0.181, fem ? 0.119 : 0.115, 0.113],
    [1.318, fem ? 0.178 : 0.193, 0.101, 0.108],
    [1.343, fem ? 0.165 : 0.18, 0.089, 0.101],
    [1.368, fem ? 0.134 : 0.147, 0.078, 0.092],
    [1.395, 0.09, 0.063, 0.077],
    [1.412, 0.062, 0.053, 0.063],
  ].map(([y, a, f, b]) => [y, a * w, f, b]);
  // hips and legs carry the weight; everything from the waist up turns and leans on its own
  const body = new THREE.Group(),
    waist = new THREE.Group(),
    chest = new THREE.Group(),
    hips = new Batch();
  waist.position.y = 0.98;
  chest.position.y = -0.98;
  waist.add(chest);
  body.add(waist);
  g.add(body);
  const t = new Batch();
  const denim = leg[2] > leg[0] * 1.15,
    wear = (y) => (x, h, z) =>
      (0.92 + 0.07 * Math.sin(h * 71 + x * 40 + z * 23) * Math.sin(h * 29 - z * 31)) *
      (denim ? 1 + 0.35 * bell(h - y, 0.13) * ease(0.02, -0.06, z) : 1),
    fold = (x, y, z) =>
      (0.93 + 0.07 * Math.sin(y * 46 + x * 24 + Math.sin(z * 30)) * Math.sin(x * 33 + z * 21)) *
      (1 - 0.22 * ease(0.1, 0.165, Math.abs(x)) * ease(1.33, 1.24, y)) *
      (0.86 + 0.14 * ease(0.96, 1.08, y));
  cloth(hips, HIP, leg, 18, wear(0.7));
  cloth(t, TOP, top, 24, fold);
  tube(
    t,
    [
      [1.36, 0.062, 0.05, 0.056, 0.012],
      [1.42, fem ? 0.043 : 0.05, 0.043, 0.048, 0.012],
      [1.5, fem ? 0.041 : 0.048, 0.042, 0.05, 0.014],
    ],
    skin,
    12,
  );
  tube(
    t,
    [
      [1.375, 0.078, 0.064, 0.074, 0.004],
      [1.4, 0.069, 0.06, 0.068, 0.004],
      [1.428, 0.059, 0.052, 0.058, 0.004],
      [1.426, 0.054, 0.048, 0.053, 0.004],
    ],
    dim(top, 0.78),
    14,
  );
  tube(
    t,
    TOP.slice(0, 3).map(([y, a, f, b], i) => [0.952 + i * 0.017, a + 0.003, f + 0.003, b + 0.003]),
    dim(top, 0.7),
    20,
  );
  if (o.shirt) {
    panel(t, TOP, -0.034, 0.034, -0.05, 0.05, 0.975, 1.385, o.shirt, 0.003);
    for (const e of [-1, 1])
      panel(t, TOP, e * 0.034, e * 0.043, e * 0.048, e * 0.062, 0.962, 1.39, dim(top, 0.62), 0.007);
  } else {
    panel(t, TOP, -0.004, 0.004, -0.004, 0.004, 0.975, 1.385, dim(top, 0.45), 0.003);
    if (!o.stripe)
      for (const e of [-1, 1])
        panel(t, TOP, e * 0.075, e * 0.11, e * 0.085, e * 0.12, 1.03, 1.045, dim(top, 0.5), 0.003);
  }
  // what kind of top it is, settled by its colour so the same person always wears the same one
  const kind = Math.floor((top[0] * 97 + top[1] * 53 + top[2] * 31 + (o.tall || 1.72) * 11) * 7) % 4,
    front = (y) => -ringAt(TOP, y)[2],
    plain = !o.shirt && !o.stripe && !o.patch;
  if (o.shirt) {
    // lapels
    for (const e of [-1, 1])
      panel(t, TOP, e * 0.034, e * 0.05, e * 0.052, e * 0.095, 1.3, 1.392, dim(top, 0.82), 0.012);
  } else if (plain && kind === 1) {
    // a hoodie: the hood lying on the back, two strings, the pocket across the front
    blob(t, 0, 1.362, 0.092, 0.105, 0.075, 0.05, dim(top, 0.86));
    for (const e of [-1, 1])
      t.beam([e * 0.022, 1.392, front(1.392) - 0.008], [e * 0.03, 1.25, front(1.25) - 0.01], 0.006, [0.6, 0.6, 0.56]);
    panel(t, TOP, -0.105, 0.105, -0.075, 0.075, 1.02, 1.125, dim(top, 0.8), 0.008);
  } else if (plain && kind === 2) {
    // a printed tee under nothing: a badge of rings and a bar, nobody's brand
    const ink = top[0] + top[1] + top[2] > 0.5 ? [0.05, 0.05, 0.07] : [0.7, 0.68, 0.6];
    panel(t, TOP, -0.07, 0.07, -0.07, 0.07, 1.215, 1.275, ink, 0.008);
    panel(t, TOP, -0.045, 0.045, -0.045, 0.045, 1.232, 1.26, [0.6, 0.09, 0.05], 0.01);
    panel(t, TOP, -0.085, 0.085, -0.085, 0.085, 1.185, 1.2, ink, 0.008);
  } else {
    // collar points, pocket flaps, and buttons or the pull of a zip
    for (const e of [-1, 1]) {
      panel(t, TOP, e * 0.008, e * 0.028, e * 0.03, e * 0.082, 1.345, 1.4, dim(top, 1.18), 0.012);
      if (!o.stripe && !o.patch)
        panel(t, TOP, e * 0.055, e * 0.122, e * 0.055, e * 0.122, 1.23, 1.248, dim(top, 0.7), 0.008);
    }
    if (kind === 3)
      for (let y = 1.02; y < 1.33; y += 0.068) blob(t, 0, y, front(y) - 0.008, 0.0065, 0.0065, 0.004, [0.6, 0.6, 0.55]);
    else t.beam([0, 1.335, front(1.335) - 0.01], [0, 1.305, front(1.305) - 0.012], 0.008, [0.55, 0.56, 0.6]);
  }
  if (o.stripe)
    for (const e of [-1, 1])
      panel(t, TOP, e * 0.085, e * 0.11, e * 0.09, e * 0.115, 0.985, 1.335, o.stripe, 0.003, 0.1);
  if (o.patch) panel(t, TOP, 0.055, 0.12, 0.055, 0.12, 1.255, 1.29, o.patch, 0.004, 0.18);
  if (o.acc === 1)
    t.add(
      new THREE.TorusGeometry(0.096, 0.0055, 5, 28),
      new THREE.Matrix4()
        .makeRotationX(0.92)
        .scale(new THREE.Vector3(0.74, 1, 1))
        .setPosition(0, 1.362, -0.047),
      [0.7, 0.72, 0.76],
      0.12,
    );
  if (o.acc === 4) {
    const towel = [0.75, 0.76, 0.74];
    t.add(
      new THREE.TorusGeometry(0.066, 0.02, 7, 20),
      new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 1.412, 0),
      towel,
    );
    for (const e of [-1, 1]) panel(t, TOP, e * 0.028, e * 0.072, e * 0.036, e * 0.082, 1.19, 1.395, towel, 0.014);
  }
  body.add(m(hips));
  chest.add(m(t));
  const head = new THREE.Group(),
    h = new Batch(),
    fm = faceMat.clone();
  for (const n in uni) fm.uniforms[n] = uni[n];
  fm.uniforms.uT.value = face(o, skin, hc, fem);
  const fg = skull(fem ? 1 : 0),
    fmesh = new THREE.Mesh(fg, fm);
  fmesh.frustumCulled = false;
  head.add(fmesh);
  for (const e of [-1, 1]) {
    blob(h, e * 0.0775, 0.104, 0.008, 0.0085, 0.0245, 0.0145, skin);
    blob(h, e * 0.0832, 0.107, 0.006, 0.004, 0.016, 0.008, dim(skin, 0.75));
  }
  if (o.glasses) {
    const rim = [0.1, 0.1, 0.11];
    for (const e of [-1, 1]) {
      h.add(
        new THREE.TorusGeometry(0.0235, 0.0019, 5, 18),
        M.makeScale(1.08, 0.88, 1).setPosition(e * 0.0335, 0.1165, -0.1025),
        rim,
      );
      h.beam([e * 0.058, 0.121, -0.099], [e * 0.0805, 0.122, 0.004], 0.0035, rim);
    }
    h.beam([-0.011, 0.122, -0.104], [0.011, 0.122, -0.104], 0.0035, rim);
  }
  HAIR[o.hair || 'short'](h, hc, o.cap);
  if (o.acc === 2) {
    const black = [0.006, 0.006, 0.008];
    for (const e of [-1, 1]) {
      h.add(new THREE.BoxGeometry(0.05, 0.027, 0.005), M.makeTranslation(e * 0.0335, 0.117, -0.106), black, 0.02);
      h.beam([e * 0.057, 0.122, -0.099], [e * 0.0815, 0.123, 0.004], 0.004, black);
    }
    h.beam([-0.012, 0.125, -0.107], [0.012, 0.125, -0.107], 0.004, black);
  }
  if (o.acc === 3) {
    const grey = [0.3, 0.31, 0.34];
    h.add(new THREE.TorusGeometry(0.135, 0.009, 6, 24, Math.PI), M.makeTranslation(0, 0.122, 0.006), grey);
    for (const e of [-1, 1]) blob(h, e * 0.118, 0.11, 0.006, 0.022, 0.042, 0.036, [0.035, 0.036, 0.04]);
  }
  head.add(m(h));
  head.position.y = 1.446;
  head.scale.setScalar(fem ? 1.05 : 1.04);
  chest.add(head);
  const bare = o.sleeves === false,
    arms = [-1, 1].map((e) => {
      const sh = new THREE.Group(),
        el = new THREE.Group(),
        a = new Batch(),
        f = new Batch(),
        low = bare ? skin : top;
      const sleeve = (x, y, z) => 0.93 + 0.08 * Math.sin(y * 58 + z * 30) * Math.sin(y * 23 + x * 40),
        // the top of the sleeve is cut on the slope of the shoulder, and leans in under it
        cap = (y, k) => [y, k * w, k * w * 1.04, k * w * 1.04];
      if (bare) {
        cloth(
          a,
          [
            cap(-0.185, 0.054),
            cap(-0.17, 0.055),
            cap(-0.08, 0.055),
            cap(-0.02, 0.053),
            cap(0.01, 0.043),
            cap(0.024, 0.025),
          ],
          top,
          14,
          sleeve,
        );
        tube(
          a,
          [
            [-0.285, 0.034 * w, 0.034, 0.034],
            [-0.255, 0.036 * w, 0.036, 0.037],
            [-0.16, 0.043 * w, 0.043, 0.042],
          ],
          skin,
          12,
        );
      } else
        cloth(
          a,
          [
            cap(-0.29, 0.043),
            cap(-0.26, 0.045),
            cap(-0.14, 0.05),
            cap(-0.06, 0.054),
            cap(-0.012, 0.053),
            cap(0.008, 0.046),
            cap(0.02, 0.03),
          ],
          top,
          14,
          sleeve,
        );
      blob(f, 0, 0, 0, bare ? 0.034 * w : 0.043 * w, 0.04, bare ? 0.035 : 0.043 * w, low);
      if (bare)
        tube(
          f,
          [
            [-0.235, 0.0245, 0.02, 0.02],
            [-0.17, 0.029, 0.025, 0.025],
            [-0.08, 0.0375 * w, 0.036, 0.034],
            [-0.03, 0.037 * w, 0.037, 0.036],
            [0.012, 0.034 * w, 0.034, 0.034],
          ],
          skin,
          12,
        );
      else {
        cloth(
          f,
          [
            [-0.222, 0.033, 0.032, 0.032],
            [-0.2, 0.0385, 0.037, 0.037],
            [-0.1, 0.042 * w, 0.041, 0.041],
            [0.012, 0.043 * w, 0.043, 0.043],
          ],
          top,
          22,
          sleeve,
        );
        tube(
          f,
          [
            [-0.24, 0.0315, 0.03, 0.03],
            [-0.212, 0.033, 0.0318, 0.0318],
          ],
          dim(top, 0.68),
          12,
        );
      }
      // a hand: palm, four fingers a little curled, and a thumb
      tube(
        f,
        [
          [-0.3, 0.0115, 0.033, 0.028, -0.003],
          [-0.278, 0.0138, 0.034, 0.028, -0.002],
          [-0.254, 0.0145, 0.026, 0.024],
          [-0.225, 0.016, 0.019, 0.019],
        ],
        skin,
        12,
      );
      [
        [-0.027, 0.035, 0.0082],
        [-0.01, 0.041, 0.0086],
        [0.007, 0.038, 0.0084],
        [0.022, 0.029, 0.0072],
      ].forEach(([z, l, q]) => {
        const k1 = [-e * 0.002, -0.295, z],
          k2 = [-e * 0.006, -0.295 - l * 0.58, z * 0.98],
          k3 = [-e * 0.017, -0.295 - l * 1.04, z * 0.93];
        limb(f, k1, k2, q, q * 0.88, skin, 6);
        limb(f, k2, k3, q * 0.88, q * 0.62, skin, 6);
        blob(f, ...k2, q * 0.88, q * 0.88, q * 0.88, skin);
        blob(f, ...k3, q * 0.62, q * 0.62, q * 0.62, skin);
      });
      limb(f, [-e * 0.004, -0.252, -0.021], [-e * 0.014, -0.285, -0.044], 0.0118, 0.0086, skin, 8);
      limb(f, [-e * 0.013, -0.284, -0.043], [-e * 0.019, -0.309, -0.047], 0.0098, 0.0072, skin, 8);
      blob(f, -e * 0.019, -0.309, -0.047, 0.0072, 0.0072, 0.0072, skin);
      if (e > 0 && o.can) {
        limb(f, [0, -0.295, -0.06], [0, -0.295, 0.055], 0.031, 0.031, o.can, 14);
        limb(f, [0, -0.295, -0.0635], [0, -0.295, -0.0595], 0.026, 0.03, [0.42, 0.42, 0.43], 14);
      }
      if (e < 0) {
        tube(
          f,
          [
            [-0.232, 0.0335, 0.032, 0.032],
            [-0.214, 0.035, 0.0335, 0.0335],
          ],
          [0.03, 0.03, 0.035],
          12,
        );
        blob(f, -0.034, -0.223, 0, 0.006, 0.016, 0.016, [0.55, 0.57, 0.6]);
      }
      sh.position.set(e * (fem ? 0.156 : 0.168) * w, 1.308, 0.002);
      el.position.y = -0.27;
      el.add(m(f));
      sh.add(m(a), el);
      chest.add(sh);
      return { sh, el, e };
    });
  const legs = [-1, 1].map((e) => {
    const q = new THREE.Group(),
      kn = new THREE.Group(),
      a = new Batch(),
      f = new Batch(),
      r = o.wide ? 1.16 : fem ? 0.94 : 1;
    const k9 = r * (o.wide ? 1.06 : 1);
    cloth(
      a,
      [
        [-0.45, 0.0595 * r, 0.0615 * r, 0.0605 * r],
        [-0.4, 0.0608 * r, 0.0635 * r, 0.0615 * r],
        [-0.3, 0.068 * r, 0.07 * r, 0.068 * r],
        [-0.16, 0.076 * r, 0.08 * r, 0.082 * r],
        [-0.04, 0.0815 * r, 0.088 * r, 0.094 * r],
        [0.03, 0.076 * r, 0.084 * r, 0.09 * r],
      ],
      leg,
      16,
      wear(-0.2),
    );
    cloth(
      f,
      [
        [-0.412, 0.058 * k9, 0.068 * k9, 0.063 * k9, -0.004],
        [-0.392, 0.0615 * k9, 0.072 * k9, 0.066 * k9, -0.004],
        [-0.365, 0.055 * k9, 0.061 * k9, 0.061 * k9],
        [-0.33, 0.057 * k9, 0.061 * k9, 0.063 * k9],
        [-0.24, 0.0565 * r, 0.057 * r, 0.067 * r],
        [-0.13, 0.0595 * r, 0.058 * r, 0.071 * r],
        [-0.03, 0.0605 * r, 0.063 * r, 0.062 * r],
        [0.012, 0.0605 * r, 0.0632 * r, 0.0615 * r],
        [0.05, 0.057 * r, 0.058 * r, 0.058 * r],
      ],
      leg,
      16,
      (x, y, z) => wear(9)(x, y, z) * (1 - 0.16 * bell(y + 0.365, 0.012)),
    );
    const sole = shoe[0] + shoe[1] < 0.2 ? dim(shoe, 0.6) : [0.4, 0.4, 0.39];
    tube(
      f,
      [
        [-0.4555, 0.046, 0.158, 0.072],
        [-0.45, 0.049, 0.163, 0.075],
        [-0.434, 0.048, 0.16, 0.074],
      ],
      sole,
      18,
    );
    tube(
      f,
      [
        [-0.436, 0.046, 0.154, 0.071],
        [-0.418, 0.046, 0.146, 0.071],
        [-0.398, 0.043, 0.112, 0.068],
        [-0.375, 0.039, 0.066, 0.06],
        [-0.352, 0.036, 0.046, 0.054],
      ],
      shoe,
      18,
    );
    for (let i = 0; i < 3; i++)
      f.beam(
        [-0.018, -0.396 + i * 0.01, -0.108 + i * 0.019],
        [0.018, -0.396 + i * 0.01, -0.108 + i * 0.019],
        0.006,
        dim(shoe, 1.5),
      );
    if (o.wide || (top[0] * 31 + top[2] * 17) % 1 > 0.6) {
      a.box(e * 0.074 * r, -0.235, 0.004, 0.014, 0.11, 0.085, dim(leg, 0.9));
      a.box(e * 0.076 * r, -0.18, 0.004, 0.016, 0.024, 0.09, dim(leg, 0.7));
    }
    q.position.set(e * 0.08, 0.88, 0);
    kn.position.y = -0.42;
    kn.add(m(f));
    q.add(m(a), kn);
    body.add(q);
    return { q, kn, e };
  });
  // a cigarette: a paper stick, an ember that gets brighter on the way in, and the smoke
  let wisp = null;
  if (o.smoke) {
    const q = new Batch();
    q.box(0.012, -0.315, -0.045, 0.008, 0.008, 0.055, [0.62, 0.61, 0.57]);
    q.box(0.012, -0.315, -0.013, 0.0085, 0.0085, 0.016, [0.42, 0.24, 0.08]);
    q.box(0.012, -0.315, -0.075, 0.009, 0.009, 0.008, [1, 0.22, 0.04], 2.2);
    arms[1].el.add(m(q));
    wisp = wisps();
    g.add(wisp);
  }
  g.add(shade(0.62, 0.66, 0.6));
  g.scale.setScalar(k);
  const P = {
    g,
    head,
    name: o.name,
    x: 0,
    z: 0,
    h: 0,
    base: 0,
    pose: o.pose || 'stand',
    arm: [
      [0, 0, 0],
      [0, 0, 0],
    ],
    walk: 0,
    path: [],
    ph: Math.random() * 9,
    look: 0,
    talk: 0,
    sway: 0,
    own: Math.random() * 40,
    tall: k,
    cig: Math.random(),
  };
  POSE[P.pose].forEach((q, i) => {
    P.arm[i] = [...q];
  });
  P.at = (x, z, hh, pose) => {
    P.x = x;
    P.z = z;
    P.h = P.base = hh;
    P.path = [];
    if (pose) P.pose = pose;
    return P;
  };
  P.go = (path, hh, pose) => {
    P.path = path.map((q) => [...q]);
    P.base = hh;
    P.after = pose || P.pose;
  };
  // dt, clock, what to look at [x, z] or null, whether they're the one speaking
  P.step = (dt, t, eye, speaking) => {
    const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    let face = P.base,
      sp = 0;
    if (P.path.length) {
      const [x, z] = P.path[0],
        dx = x - P.x,
        dz = z - P.z,
        d = Math.hypot(dx, dz);
      if (d < 0.25) {
        P.path.shift();
        if (!P.path.length && P.after) P.pose = P.after;
      } else {
        face = Math.atan2(dx, -dz);
        sp = 2.1;
        const go = Math.max(0, Math.cos(ang(face - P.h)));
        P.x += (dx / d) * sp * go * dt;
        P.z += (dz / d) * sp * go * dt;
      }
    }
    let turn = 0;
    if (eye && !P.path.length) {
      const a = Math.atan2(eye[0] - P.x, -(eye[1] - P.z));
      if (speaking) face = a;
      turn = Math.max(-1.0, Math.min(1.0, ang(a - P.h)));
      if (Math.abs(ang(a - P.h)) > 1.9) turn = 0;
    } else if (!P.path.length) turn = Math.sin(t * 0.31 + P.own) ** 5 * 0.7; // nobody there: a glance round now and then
    P.h += ang(face - P.h) * Math.min(1, dt * (sp ? 6 : 3.5));
    P.look += (turn - P.look) * Math.min(1, dt * 4);
    P.walk += ((sp ? 1 : 0) - P.walk) * Math.min(1, dt * 7);
    P.talk += ((speaking ? 1 : 0) - P.talk) * Math.min(1, dt * 4);
    P.ph += dt * (sp ? 7.6 : 0);
    const W = P.walk,
      still = 1 - W,
      s = Math.sin(P.ph) * W,
      cs = Math.cos(P.ph),
      say = P.talk,
      // standing about, the weight drifts from one foot to the other
      lean = Math.tanh(2.2 * (Math.sin(t * 0.23 + P.own) + 0.5 * Math.sin(t * 0.57 + P.own * 2.3))) * still,
      shift = lean * 0.024 + cs * 0.016 * W,
      breath = Math.sin(t * 1.6 + P.own),
      twist = s * 0.11 + P.look * 0.22 * still;
    // waits a moment to ease, so the lean never snaps
    P.sway += (shift - P.sway) * Math.min(1, dt * 6);
    g.position.set(P.x, P.y || 0, P.z);
    g.rotation.y = -P.h;
    body.position.set(P.sway, cs * cs * 0.032 * W - 0.012 * W, 0);
    waist.rotation.set(
      -0.075 * W + breath * 0.009 + Math.sin(t * 2.3 + P.own) * 0.035 * say,
      twist,
      -P.sway * 1.3 + Math.sin(t * 0.9 + P.own) * 0.012 * still,
    );
    head.rotation.set(
      Math.sin(t * 0.7 + P.own) * 0.035 + (Math.sin(t * 4.3) * 0.045 + 0.02) * say + 0.05 * W,
      -P.look - twist + P.look * 0.04,
      -waist.rotation.z * 0.8 + Math.sin(t * 0.43 + P.own * 1.7) * 0.05 * still,
    );
    fm.uniforms.uF.value =
      speaking && Math.sin(t * 17) * Math.sin(t * 7.3) > 0.12 ? 2 : (t * 0.31 + P.cig * 7) % 1 > 0.955 ? 1 : 0;
    if (P.two) P.two.visible = P.pose === 'peace';
    const want = POSE[W > 0.4 ? 'stand' : P.pose];
    arms.forEach((a, i) => {
      for (let j = 0; j < 3; j++) P.arm[i][j] += (want[i][j] - P.arm[i][j]) * Math.min(1, dt * 5);
      const [f, out, el] = P.arm[i],
        swing = s * a.e,
        drift = Math.sin(t * 0.8 + P.own + i * 2.1) * 0.04 * still,
        // talking with the hands: slow swells, mostly one of them
        hand = say * (i ? 1 : 0.4) * Math.max(0, 0.55 + Math.sin(t * 2.1 + i * 1.9) * 0.6);
      a.sh.rotation.set(
        f + swing * 0.5 + breath * 0.014 + drift + hand * 0.22,
        0,
        a.e * (out + breath * 0.008 + hand * 0.07),
      );
      a.el.rotation.set(
        el + W * (0.28 + Math.max(0, swing) * 0.45) + drift + hand * (0.55 + Math.sin(t * 5.2 + i) * 0.18),
        0,
        el > 1 ? -a.e * (P.pose === 'crossed' ? 1.22 : P.pose === 'pockets' || P.pose === 'hips' ? 0.55 : 0.25) : 0,
      );
    });
    if (wisp) {
      const c = (t * 0.13 + P.cig) % 1,
        drag = speaking || P.walk > 0.3 ? 0 : Math.max(0, Math.min(1, Math.min((c - 0.1) * 12, (0.3 - c) * 12)));
      if (!P.walk) {
        arms[1].sh.rotation.x += 0.62 * drag;
        arms[1].sh.rotation.z += -0.3 * drag;
        arms[1].el.rotation.x += 1.35 * drag;
      }
      arms[1].el.updateWorldMatrix(true, false);
      D.set(0.012, -0.32, -0.08);
      arms[1].el.localToWorld(D);
      g.worldToLocal(D);
      wisp.material.uniforms.uHand.value.copy(D);
      wisp.material.uniforms.uOut.value = c > 0.32 ? (c - 0.32) * 7.7 : 9;
    }
    legs.forEach((l) => {
      // perched: thighs out in front, shins hanging
      if (P.pose === 'kart') {
        // down low, legs out to the pedals
        l.q.rotation.set(1.62, 0, l.e * 0.09);
        l.kn.rotation.x = -0.4;
        return;
      }
      if (P.pose === 'sit' && !W) {
        l.q.rotation.set(1.3, 0, l.e * 0.1);
        l.kn.rotation.x = -1.05;
        return;
      }
      const u = s * -l.e,
        swinging = Math.max(0, -l.e * cs) * W, // this foot is off the ground, coming through
        loose = Math.max(0, -l.e * lean); // this one isn't taking the weight
      l.q.rotation.set(u * 0.52 + swinging * 0.12 + loose * 0.09, 0, l.e * 0.045 - P.sway / 0.88);
      l.kn.rotation.x = -(swinging ** 1.4 * 1.05 + 0.07 * W + loose * 0.19 + 0.02);
    });
  };
  const v = new Batch();
  for (const e of [-1, 1])
    limb(v, [0, -0.292, e * 0.009 - 0.008], [0, -0.372, e * 0.027 - 0.008], 0.0092, 0.007, skin, 8);
  const two = m(v);
  two.visible = false;
  arms[1].el.add(two);
  P.two = two;
  P.step(1, 0, null, false);
  everyone.push(P);
  return P;
}

// a thread of smoke off the end, and a breath of it now and then. All worked out on the graphics card
const WG = (() => {
  const n = 22,
    g = new THREE.BufferGeometry(),
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([i < 13 ? i / 13 : (i - 13) / 9, i < 13 ? 0 : 1, ((i * 37) % 17) / 17], i * 3);
  g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  return g;
})();
function wisps() {
  const m = new THREE.Points(
    WG,
    new THREE.ShaderMaterial({
      uniforms: { ...uni, uHand: { value: new THREE.Vector3() }, uOut: { value: 9 } },
      transparent: true,
      depthWrite: false,
      vertexShader:
        LAMPS +
        `uniform vec3 uHand; uniform float uOut, uH; varying float vA; varying vec3 vC; void main(){ vec3 p; float z; if (position.y < 0.5) { float q = fract(position.x + uTime * 0.30); p = uHand + vec3(sin(q * 9.0 + uTime * 1.3) * 0.05 * q, q * 0.75, cos(q * 7.0 + uTime) * 0.05 * q); z = 0.03 + q * 0.13; vA = 0.30 * (1.0 - q) * smoothstep(0.0, 0.05, q); }
    else { float q = clamp(uOut - position.x * 0.35, 0.0, 9.0); float f = 1.0 - exp(-q * 1.5); p = vec3((position.z - 0.5) * 0.26 * f, 1.51 + (position.z - 0.35) * 0.22 * f + q * 0.07, -0.10 - f * (0.35 + position.x * 0.35)); z = 0.05 + q * 0.16; vA = q <= 0.0 || q > 2.4 ? 0.0 : 0.26 * (1.0 - q / 2.4); }
    vec4 w = modelMatrix * vec4(p, 1.0); vec4 v = viewMatrix * w; gl_Position = projectionMatrix * v; gl_PointSize = clamp(z * uH * projectionMatrix[1][1] * 0.5 / max(-v.z, 0.2), 1.0, 160.0); vA *= smoothstep(26.0, 12.0, -v.z); vC = (uAmb * 1.5 + lampLight(w.xyz, vec3(0.0, 1.0, 0.0)) * 0.5) * 0.7; }`,
      fragmentShader: `varying float vA; varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.0, d); a *= a * vA; if (a < 0.004) discard; gl_FragColor = vec4(vC, a); }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 6;
  return m;
}

const jp = [0.41, 0.28, 0.2];
export const CAST = {
  Dex: {
    tall: 1.8,
    skin: [0.24, 0.145, 0.095],
    top: [0.1, 0.13, 0.085],
    shirt: [0.42, 0.41, 0.39],
    leg: [0.055, 0.075, 0.13],
    hair: 'cap',
    cap: [0.02, 0.022, 0.03],
    pose: 'pockets',
  },
  Tasha: {
    tall: 1.7,
    skin: [0.44, 0.29, 0.22],
    top: [0.36, 0.13, 0.02],
    stripe: [0.6, 0.6, 0.56],
    leg: [0.03, 0.03, 0.034],
    hair: 'tail',
    hairCol: [0.13, 0.055, 0.025],
    slim: 1,
    pose: 'hips',
  },
  Kenji: {
    tall: 1.71,
    skin: jp,
    top: [0.055, 0.075, 0.14],
    patch: [0.6, 0.55, 0.4],
    leg: [0.055, 0.075, 0.14],
    shoe: [0.04, 0.04, 0.04],
    hair: 'spiky',
    hairCol: [0.11, 0.06, 0.028],
    pose: 'can',
    can: [0.5, 0.32, 0.05],
  },
  Mio: {
    tall: 1.62,
    skin: [0.45, 0.32, 0.24],
    top: [0.028, 0.026, 0.032],
    shirt: [0.32, 0.03, 0.045],
    leg: [0.09, 0.09, 0.095],
    hair: 'bob',
    slim: 1,
    pose: 'crossed',
  },
  'Mr. Sato': {
    tall: 1.64,
    skin: [0.38, 0.25, 0.17],
    top: [0.17, 0.18, 0.17],
    patch: [0.5, 0.06, 0.05],
    leg: [0.17, 0.18, 0.17],
    shoe: [0.03, 0.03, 0.03],
    hair: 'short',
    hairCol: [0.27, 0.27, 0.27],
    glasses: 1,
    stubble: [0.3, 0.25, 0.21],
    old: 1,
    pose: 'smoke',
    smoke: 1,
  },
  Clerk: {
    tall: 1.68,
    skin: jp,
    top: [0.16, 0.05, 0.24],
    stripe: [0.8, 0.6, 0.05],
    leg: [0.04, 0.04, 0.045],
    hair: 'short',
    pose: 'stand',
  },
};
// anybody else, a little different every time
export const extra = (i) => ({
  tall: 1.62 + ((i * 37) % 17) * 0.011,
  skin: i % 5 === 3 ? [0.24, 0.15, 0.1] : jp,
  top: [
    [0.06, 0.06, 0.07],
    [0.3, 0.29, 0.27],
    [0.07, 0.1, 0.2],
    [0.26, 0.05, 0.05],
    [0.12, 0.14, 0.08],
    [0.3, 0.22, 0.05],
  ][i % 6],
  leg: [
    [0.05, 0.06, 0.1],
    [0.14, 0.12, 0.09],
    [0.03, 0.03, 0.035],
  ][i % 3],
  wide: i % 2,
  hair: ['short', 'spiky', 'bob', 'cap', 'tail'][(i * 3) % 5],
  cap: [
    [0.25, 0.03, 0.03],
    [0.03, 0.03, 0.035],
  ][i % 2],
  hairCol: i % 3 === 1 ? [0.15, 0.07, 0.025] : undefined,
  ...(i % 3 ? { pose: 'smoke', smoke: 1 } : { pose: ['crossed', 'pockets', 'can', 'stand', 'hips'][(i * 2) % 5] }),
  can: [0.5, 0.06, 0.05],
});
export const named = (n) => makePerson({ ...CAST[n], name: n });
