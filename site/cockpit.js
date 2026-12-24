// The driver's seat. One interior, fitted to whichever car you're in when you press C: right-hand drive, dash, gauges, stereo, your hands, a mirror that works.
import { THREE, Batch, litMat, uni } from './common.js';
import { paint, Shape } from './cars.js';
import { drawDeck } from './deck.js';
import { snackCockpit } from './snack.js';
import { LOOK, pick } from './char.js';
import { kitOf, dashY, faces, lid } from './kit.js';
const M = new THREE.Matrix4(),
  E = new THREE.Vector3(),
  EYE = [0.37, 1.125, 0.13],
  ball = new THREE.SphereGeometry(1, 14, 10);
let pit = null;
function make() {
  const g = new THREE.Group(),
    q = new Batch(),
    mat = litMat(undefined, 0.75, 0.004, 0),
    dark = [0.055, 0.055, 0.06],
    mid = [0.095, 0.095, 0.1],
    cloth = [0.085, 0.09, 0.11],
    head = [0.17, 0.17, 0.165],
    line = [0.018, 0.018, 0.02];
  const skin3 = (rows, col) => {
    const G = new THREE.BufferGeometry(),
      n = rows[0].length,
      ix = [];
    G.setAttribute('position', new THREE.Float32BufferAttribute(rows.flat(2), 3));
    for (let i = 0; i < rows.length - 1; i++)
      for (let k = 0; k < n - 1; k++) {
        const a = i * n + k;
        ix.push(a, a + 1, a + n + 1, a, a + n + 1, a + n);
      }
    G.setIndex(ix);
    G.computeVertexNormals();
    q.add(G, new THREE.Matrix4(), col);
  };
  const sweep = (x0, x1, pts, col) =>
    skin3(
      pts.map(([z, y]) => Array.from({ length: 7 }, (_, k) => [x0 + ((x1 - x0) * k) / 6, y, z])),
      col,
    );
  // the dash: one long rounded shelf, a hood over the gauges, the middle part turned a little towards you
  sweep(
    -0.75,
    0.75,
    [
      [-1.2, 0.8],
      [-1.05, 0.845],
      [-0.86, 0.872],
      [-0.7, 0.872],
      [-0.62, 0.855],
      [-0.585, 0.82],
      [-0.58, 0.76],
    ],
    dark,
  );
  sweep(
    -0.75,
    0.75,
    [
      [-0.58, 0.76],
      [-0.6, 0.7],
      [-0.63, 0.56],
      [-0.62, 0.3],
    ],
    mid,
  );
  q.box(0, 0.757, -0.577, 1.48, 0.006, 0.006, line);
  const cowl = [];
  for (let i = 0; i <= 5; i++) {
    const z = [-0.9, -0.8, -0.7, -0.62, -0.6, -0.615][i],
      h = [0.868, 0.94, 0.968, 0.97, 0.962, 0.945][i],
      row = [];
    for (let k = 0; k <= 12; k++) {
      const a = (k / 12 - 0.5) * 2;
      row.push([0.37 + a * 0.245, 0.858 + (h - 0.858) * (1 - Math.abs(a) ** 5), z]);
    }
    cowl.push(row);
  }
  skin3(cowl, dark);
  q.box(0.37, 0.86, -0.7, 0.46, 0.11, 0.02, [0.02, 0.02, 0.022]);
  q.box(0, 0.62, -0.585, 0.27, 0.4, 0.09, mid);
  q.box(0, 0.738, -0.536, 0.205, 0.125, 0.014, [0.02, 0.02, 0.022]);
  for (let i = 0; i < 3; i++) {
    q.add(
      new THREE.CylinderGeometry(0.019, 0.021, 0.03, 14),
      new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(-0.07 + i * 0.07, 0.625, -0.53),
      [0.05, 0.05, 0.055],
    );
    q.box(-0.07 + i * 0.07, 0.637, -0.513, 0.003, 0.014, 0.003, [0.8, 0.8, 0.75], 0.25);
  }
  for (const x of [-0.64, -0.065, 0.065, 0.655]) {
    q.box(x, 0.822, -0.59, 0.115, 0.042, 0.03, line);
    for (let i = 0; i < 3; i++) q.box(x, 0.81 + i * 0.012, -0.572, 0.105, 0.0035, 0.008, mid);
  }
  q.box(-0.38, 0.655, -0.612, 0.4, 0.17, 0.02, [0.075, 0.075, 0.08]);
  q.box(-0.38, 0.735, -0.596, 0.09, 0.016, 0.012, line);
  q.box(-0.02, 0.38, -0.1, 0.2, 0.24, 0.95, dark);
  q.box(-0.02, 0.505, -0.16, 0.13, 0.012, 0.17, [0.03, 0.03, 0.032]);
  q.beam([0.055, 0.51, 0.13], [0.055, 0.56, -0.06], 0.03, mid);
  // bright work that catches the street lamps, so the dash reads at night
  const chrome = [0.34, 0.35, 0.37],
    ring = (x, y, z, r, t, col, e = 0, rx = 0) =>
      q.add(new THREE.TorusGeometry(r, t, 6, 28), new THREE.Matrix4().makeRotationX(rx).setPosition(x, y, z), col, e);
  for (const x of [-0.64, -0.065, 0.065, 0.655]) {
    q.box(x, 0.845, -0.575, 0.12, 0.004, 0.006, chrome);
    q.box(x, 0.799, -0.575, 0.12, 0.004, 0.006, chrome);
    q.box(x, 0.822, -0.566, 0.012, 0.012, 0.008, chrome, 0.1); // the little tab you push the vent with
  }
  for (const x of [0.262, 0.478]) ring(x, 0.896, -0.667, 0.052, 0.0022, chrome, 0.06, -0.22);
  for (let i = 0; i < 3; i++) ring(-0.07 + i * 0.07, 0.625, -0.512, 0.022, 0.0018, [0.9, 0.42, 0.08], 0.5);
  for (const x of [-0.045, -0.015, 0.015, 0.045]) q.box(x, 0.668, -0.534, 0.022, 0.012, 0.008, [0.9, 0.42, 0.08], 0.35);
  // the frame of the stereo, a seam in the glovebox and its lock, stitching along the top of the dash
  for (const y of [0.678, 0.8]) q.box(0, y, -0.53, 0.21, 0.0035, 0.006, chrome);
  for (const y of [0.57, 0.74]) q.box(-0.38, y, -0.6, 0.4, 0.003, 0.004, line);
  q.add(
    new THREE.CylinderGeometry(0.008, 0.008, 0.006, 10),
    new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(-0.38, 0.7, -0.596),
    chrome,
  );
  for (let x = -0.72; x < 0.73; x += 0.022) q.box(x, 0.874, -0.78, 0.011, 0.0025, 0.0025, [0.16, 0.15, 0.13]);
  // door handles, window switches and a speaker low in each door
  for (const m of [-1, 1]) {
    q.box(m * 0.742, 0.73, -0.3, 0.012, 0.028, 0.11, chrome);
    for (let i = 0; i < 3; i++) q.box(m * 0.71, 0.652, -0.16 + i * 0.05, 0.026, 0.008, 0.03, i ? line : chrome);
    for (let i = 0; i < 4; i++)
      q.add(
        new THREE.TorusGeometry(0.03 + i * 0.022, 0.0035, 5, 24),
        new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(m * 0.746, 0.47, -0.4),
        line,
      );
  }
  // doors, pillars, roof, visors, the frame round the windscreen
  for (const m of [-1, 1]) {
    q.box(m * 0.78, 0.6, -0.15, 0.06, 0.5, 1.9, cloth);
    q.box(m * 0.735, 0.62, -0.05, 0.07, 0.055, 0.55, dark);
    q.box(m * 0.768, 0.856, -0.2, 0.075, 0.022, 1.9, dark);
    const P = [
      [m * 0.76, 0.84, -1.16],
      [m * 0.7, 1.03, -0.86],
      [m * 0.61, 1.245, -0.46],
    ];
    for (let i = 0; i < 2; i++) limb(q, P[i], P[i + 1], 0.026, 0.026, head);
    limb(q, P[2], [m * 0.6, 1.275, 0.8], 0.028, 0.028, head);
    q.box(m * 0.69, 1.05, 0.66, 0.08, 0.44, 0.14, head);
    q.box(m * 0.84, 0.885, -0.735, 0.09, 0.03, 0.05, dark);
  }
  q.box(0, 1.268, -0.45, 1.24, 0.045, 0.07, head);
  q.quad([-0.62, 1.29, -0.46], [0.62, 1.29, -0.46], [0.62, 1.3, 1.4], [-0.62, 1.3, 1.4], head);
  for (const x of [-0.33, 0.35]) {
    q.box(x, 1.262, -0.33, 0.42, 0.014, 0.16, [0.21, 0.21, 0.2]);
    q.quad(
      [x - 0.21, 1.255, -0.41],
      [x + 0.21, 1.255, -0.41],
      [x + 0.21, 1.255, -0.25],
      [x - 0.21, 1.255, -0.25],
      [0.19, 0.19, 0.18],
    );
  }
  q.quad([-0.62, 1.246, -0.485], [0.62, 1.246, -0.485], [0.62, 1.246, -0.415], [-0.62, 1.246, -0.415], head);
  q.box(0, 1.24, -0.5, 0.018, 0.07, 0.018, dark);
  for (const x of [-0.55, 0.08]) q.beam([x, 0.862, -1.12], [x + 0.5, 0.868, -1.1], 0.01, line);
  // the other seat, and the legs of whoever is driving
  q.box(-0.36, 0.38, 0.18, 0.5, 0.2, 0.6, cloth);
  q.box(-0.36, 0.72, 0.52, 0.48, 0.66, 0.16, cloth);
  g.add(q.mesh(mat));
  // steering wheel: a rim, three spokes, a pad
  const wheel = new THREE.Group(),
    tilt = new THREE.Group(),
    leather = [0.035, 0.035, 0.038];
  const wheelOf = (kind) => {
    const w = new Batch(),
      rim = [leather, leather, [0.2, 0.09, 0.025], [0.3, 0.012, 0.012]][kind],
      spoke = [
        [0.2, 0.2, 0.21],
        [0.06, 0.06, 0.065],
        [0.42, 0.42, 0.44],
        [0.4, 0.4, 0.42],
      ][kind],
      dish = kind ? 0.045 : 0;
    w.add(
      new THREE.TorusGeometry(kind ? 0.17 : 0.18, kind === 2 ? 0.012 : 0.0145, 10, 40),
      M.makeTranslation(0, 0, dish),
      rim,
    );
    w.add(new THREE.CylinderGeometry(0.052, 0.06, 0.035, 20), M.makeRotationX(Math.PI / 2), [0.05, 0.05, 0.053]);
    if (kind === 3)
      w.add(
        new THREE.CylinderGeometry(0.036, 0.036, 0.05, 20),
        M.makeRotationX(Math.PI / 2).setPosition(0, 0, -0.025),
        [0.45, 0.45, 0.47],
      );
    w.add(
      new THREE.CylinderGeometry(0.02, 0.02, 0.004, 16),
      M.makeRotationX(Math.PI / 2).setPosition(0, 0, 0.019),
      [0.3, 0.1, 0.06],
    );
    const R = kind ? 0.17 : 0.18;
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * 6.2832;
      w.box(
        Math.cos(a) * (R - 0.011),
        Math.sin(a) * (R - 0.011),
        dish + 0.011,
        0.0035,
        0.0035,
        0.002,
        [0.3, 0.27, 0.2],
      );
    }
    for (const a of [0.12, Math.PI - 0.12, -Math.PI / 2]) {
      const c = Math.cos(a),
        s = Math.sin(a),
        n = 0.017;
      w.quad(
        [c * 0.05 - s * n, s * 0.05 + c * n, 0.008],
        [c * 0.05 + s * n, s * 0.05 - c * n, 0.008],
        [c * 0.166 + s * n * 0.8, s * 0.166 - c * n * 0.8, 0.002 + dish],
        [c * 0.166 - s * n * 0.8, s * 0.166 + c * n * 0.8, 0.002 + dish],
        spoke,
      );
      for (const r of [0.09, 0.115, 0.14])
        w.add(
          new THREE.CylinderGeometry(0.006, 0.006, 0.003, 10),
          M.makeRotationX(Math.PI / 2).setPosition(c * r, s * r, 0.008 + (dish * (r - 0.05)) / 0.116),
          [0.02, 0.02, 0.02],
        );
    }
    return w.mesh(mat);
  };
  tilt.add(wheel);
  tilt.position.set(0.37, 0.78, -0.36);
  tilt.rotation.x = -0.4;
  g.add(tilt);
  const stick = new THREE.Group(),
    knobOf = (kind) => {
      const sq = new Batch(),
        tall = kind === 2 ? 0.06 : 0;
      limb(sq, [0, 0, 0], [0, 0.13 + tall * 0.4, 0], 0.007, 0.006, [0.45, 0.45, 0.46]);
      if (kind === 2) limb(sq, [0, 0.13, 0], [0, 0.215, 0], 0.017, 0.019, [0.75, 0.74, 0.7]);
      else if (kind === 3) {
        sq.add(ball, M.makeScale(0.03, 0.034, 0.03).setPosition(0, 0.15, 0), [0.25, 0.45, 0.65], 0.25);
        for (let i = 0; i < 7; i++)
          sq.add(
            ball,
            M.makeScale(0.005, 0.005, 0.005).setPosition(
              Math.sin(i * 2.4) * 0.026,
              0.135 + i * 0.006,
              0.014 + Math.cos(i * 1.7) * 0.014,
            ),
            [0.85, 0.95, 1],
            0.6,
          );
      } else {
        const [col, r] = [
          [[0.16, 0.16, 0.16], 0.024],
          [[0.62, 0.63, 0.66], 0.027],
          null,
          null,
          [[0.26, 0.11, 0.035], 0.028],
        ][kind];
        sq.add(ball, M.makeScale(r, r * 1.12, r).setPosition(0, 0.145, 0), col, kind === 1 ? 0.12 : 0);
      }
      sq.add(new THREE.ConeGeometry(0.055, 0.07, 10), M.makeTranslation(0, 0.02, 0), leather);
      return sq.mesh(mat);
    };
  stick.position.set(-0.02, 0.51, -0.18);
  g.add(stick);
  // gauges and stereo, drawn
  const lit = (tex, W, H, p, rx, k) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(W, H),
      new THREE.ShaderMaterial({
        uniforms: { t: { value: tex }, k: { value: k } },
        vertexShader:
          'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader:
          'varying vec2 vU; uniform sampler2D t; uniform float k; void main(){ gl_FragColor = vec4(pow(texture2D(t, vU).rgb, vec3(2.2)) * k, 1.0); }',
      }),
    );
    m.position.set(...p);
    m.rotation.x = rx;
    g.add(m);
    return m;
  };
  const sheet = (W, H) => {
      const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
      return [c.getContext('2d'), new THREE.CanvasTexture(c)];
    },
    [gx, gt] = sheet(768, 192),
    [dx, dt] = sheet(360, 200),
    [face] = [sheet(768, 192)[0]];
  lit(gt, 0.43, 0.1075, [0.37, 0.896, -0.672], -0.22, 1.15);
  lit(dt, 0.178, 0.099, [0, 0.738, -0.527], 0, 1.0);
  const num = (x, a, r, s) => x.fillText(s, Math.cos(a) * r, Math.sin(a) * r + 1),
    A = (u) => Math.PI * (0.8 + 1.4 * u),
    dial = (cx, max, step, sub, red, k, name) => {
      const x = face;
      x.save();
      x.translate(cx, 98);
      const gr = x.createRadialGradient(0, 0, 20, 0, 0, 90);
      gr.addColorStop(0, '#0d1c16');
      gr.addColorStop(1, '#040706');
      x.fillStyle = gr;
      x.beginPath();
      x.arc(0, 0, 90, 0, 7);
      x.fill();
      x.strokeStyle = '#2b3a34';
      x.lineWidth = 3;
      x.stroke();
      if (uni.uFine.value > 0.5) {
        x.strokeStyle = 'rgba(210,235,225,0.28)';
        x.lineWidth = 1.5;
        x.beginPath();
        x.arc(0, 0, 88, 0, 7);
        x.stroke();
        const gl = x.createLinearGradient(-70, -85, 30, 20);
        gl.addColorStop(0, 'rgba(255,255,255,0.12)');
        gl.addColorStop(0.55, 'rgba(255,255,255,0)');
        x.fillStyle = gl;
        x.beginPath();
        x.arc(0, 0, 86, Math.PI * 1.05, Math.PI * 1.85);
        x.fill();
      }
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      for (let v = 0; v <= max; v += sub) {
        const a = A(v / max),
          big = v % step === 0;
        x.strokeStyle = v >= red ? '#ff4030' : '#a8ffc0';
        x.lineWidth = big ? 4 : 2;
        x.beginPath();
        x.moveTo(Math.cos(a) * (big ? 68 : 75), Math.sin(a) * (big ? 68 : 75));
        x.lineTo(Math.cos(a) * 83, Math.sin(a) * 83);
        x.stroke();
        if (big) {
          x.fillStyle = v >= red ? '#ff5a48' : '#c8ffd8';
          x.font = '700 17px sans-serif';
          num(x, a, 53, v / k);
        }
      }
      x.fillStyle = '#7fd89a';
      x.font = '700 12px sans-serif';
      x.fillText(name, 0, 42);
      x.restore();
    };
  face.fillStyle = '#030504';
  face.fillRect(0, 0, 768, 192);
  dial(250, 180, 20, 10, 999, 1, 'km/h');
  dial(518, 9000, 1000, 500, 7500, 1000, 'x1000 rpm');
  const needle = (cx, cy, u, r, a0, a1) => {
    const a = a0 + (a1 - a0) * u;
    gx.save();
    gx.translate(cx, cy);
    gx.rotate(a);
    gx.strokeStyle = '#ff7a3a';
    gx.lineWidth = 5;
    gx.lineCap = 'round';
    gx.beginPath();
    gx.moveTo(-10, 0);
    gx.lineTo(r, 0);
    gx.stroke();
    gx.fillStyle = '#1a201d';
    gx.beginPath();
    gx.arc(0, 0, r > 50 ? 11 : 6, 0, 7);
    gx.fill();
    gx.restore();
  };
  // a mirror that shows what is behind you
  const rt = new THREE.WebGLRenderTarget(384, 104, { type: THREE.HalfFloatType, stencilBuffer: true }),
    back = new THREE.PerspectiveCamera(24, 384 / 104, 0.3, 900),
    mirrors = new THREE.Group(),
    extras = new THREE.Group(),
    mm = new THREE.Mesh(
      new THREE.PlaneGeometry(0.244, 0.06),
      new THREE.ShaderMaterial({
        uniforms: { t: { value: rt.texture } },
        vertexShader:
          'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader:
          'varying vec2 vU; uniform sampler2D t; void main(){ vec2 q = min(vU, 1.0 - vU) * vec2(4.0, 1.0); gl_FragColor = vec4(min(texture2D(t, vec2(1.0 - vU.x, vU.y)).rgb, vec3(3.0)) * 0.85 * smoothstep(0.0, 0.10, min(q.x, q.y)), 1.0); }',
      }),
    );
  mm.position.set(0, 1.192, -0.487);
  g.add(mm, mirrors, extras);
  g.traverse((o) => {
    o.frustumCulled = false;
    o.userData.pit = 1;
  });
  return {
    g,
    wheel,
    stick,
    mat,
    gx,
    gt,
    dx,
    dt,
    face,
    needle,
    rt,
    back,
    A,
    mm,
    mirrors,
    extras,
    wheelOf,
    knobOf,
    hands: null,
    hood: null,
    key: '',
    kit: '',
    parts: {},
    dials: faces(),
    n: 0,
    turn: 0,
    temp: 0,
    boost: 0,
    idle: 0,
  };
}
const D = new THREE.Vector3(),
  Q = new THREE.Quaternion(),
  UP = new THREE.Vector3(0, 1, 0),
  ONE = new THREE.Vector3(1, 1, 1);
function limb(b, a, c, r0, r1, col, n = 10) {
  D.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  const l = D.length();
  Q.setFromUnitVectors(UP, D.normalize());
  b.add(
    new THREE.CylinderGeometry(r1, r0, l, n, 1),
    new THREE.Matrix4().compose(new THREE.Vector3((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2), Q, ONE),
    col,
  );
}
// everything chosen from the list: the wheel, the knob, both kinds of mirror, and whatever's stuck to the dash
const toss = (m) => {
  m.parent?.remove(m);
  m.traverse((o) => {
    o.geometry?.dispose();
  });
};
const flat = (tex, W, H, k = 1, u0 = 0, u1 = 1) => {
  const geo = new THREE.PlaneGeometry(W, H),
    uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, u0 + uv.getX(i) * (u1 - u0));
  return new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      uniforms: { t: { value: tex }, k: { value: k } },
      side: THREE.DoubleSide,
      vertexShader:
        'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader:
        'varying vec2 vU; uniform sampler2D t; uniform float k; void main(){ vec4 q = texture2D(t, vU); if (q.a < 0.5) discard; gl_FragColor = vec4(pow(q.rgb, vec3(2.2)) * k, 1.0); }',
    }),
  );
};
function fit(S) {
  const K = kitOf(S),
    key = JSON.stringify(K);
  if (key === pit.kit) return;
  pit.kit = key;
  for (const [group, made] of [
    [pit.wheel, pit.parts.wheel],
    [pit.stick, pit.parts.knob],
  ])
    if (made) {
      group.remove(made);
      made.geometry.dispose();
    }
  pit.wheel.add((pit.parts.wheel = pit.wheelOf(K.wheel)));
  pit.stick.add((pit.parts.knob = pit.knobOf(K.knob)));
  for (const o of [...pit.mirrors.children, ...pit.extras.children]) toss(o);
  const add = (group, batch) => {
      const m = batch.mesh(pit.mat);
      group.add(m);
      return m;
    },
    dark = [0.04, 0.04, 0.044],
    metal = [0.4, 0.4, 0.42],
    wide = K.mirror ? 1.7 : 1;
  pit.mm.scale.x = wide;
  {
    const q = new Batch();
    q.box(0, 1.192, -0.505, 0.262 * wide, 0.072, 0.028, dark);
    add(pit.mirrors, q);
  }
  for (const m of [-1, 1]) {
    const q = new Batch(),
      X = m * 0.945,
      round = K.side === 1,
      stalk = K.side === 2,
      y = stalk ? 0.955 : 0.925,
      gl = flat(pit.rt.texture, 1, 1);
    gl.material.dispose();
    gl.material = pit.mm.material;
    if (!K.side) {
      q.add(ball, M.makeScale(0.09, 0.058, 0.045).setPosition(X, y, -0.752), dark);
      q.box(X, y, -0.715, 0.17, 0.106, 0.03, dark);
      gl.geometry.dispose();
      gl.geometry = new THREE.PlaneGeometry(0.152, 0.088);
    } else {
      const rx = stalk ? 0.056 : 0.084,
        ry = stalk ? 0.04 : 0.048;
      q.add(
        ball,
        M.makeScale(rx + 0.007, ry + 0.007, 0.04).setPosition(X, y, -0.744),
        stalk ? dark : [0.07, 0.07, 0.078],
      );
      gl.geometry.dispose();
      gl.geometry = new THREE.CircleGeometry(1, 24);
      gl.scale.set(rx, ry, 1);
      const uv = gl.geometry.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.35 + uv.getX(i) * 0.3, uv.getY(i));
      if (stalk) limb(q, [m * 0.8, 0.875, -0.735], [X - m * 0.03, y - 0.03, -0.73], 0.008, 0.008, dark, 8);
    }
    gl.position.set(X, y, -0.697);
    add(pit.mirrors, q);
    pit.mirrors.add(gl);
  }
  const gauge = (id, slot) => {
    const [x, z] = K.pos[id],
      g = new THREE.Group(),
      q = new Batch();
    g.position.set(x, dashY(x, z), z);
    g.rotation.y = Math.atan2(EYE[0] - x, EYE[2] - z) * 0.8;
    if (id === 'boost' || id === 'temp') {
      q.box(0, 0.008, -0.012, 0.022, 0.016, 0.022, dark);
      q.add(
        new THREE.CylinderGeometry(0.03, 0.026, 0.045, 20),
        M.makeRotationX(Math.PI / 2).setPosition(0, 0.044, -0.014),
        dark,
      );
      q.add(new THREE.TorusGeometry(0.03, 0.0035, 8, 24), M.makeTranslation(0, 0.044, 0.009), metal);
      const f = flat(pit.dials.tex, 0.056, 0.056, 1.15, slot / 4, (slot + 1) / 4);
      f.position.set(0, 0.044, 0.01);
      g.add(f);
    } else {
      const W = id === 'ecu' ? 0.092 : 0.066,
        H = id === 'ecu' ? 0.072 : 0.034;
      q.box(0, H / 2 + 0.006, -0.014, W + 0.008, H + 0.01, 0.03, dark);
      const f = flat(pit.dials.tex, W, H, 1.15, slot / 4, (slot + 1) / 4);
      if (id === 'timer') {
        const uv = f.geometry.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setY(i, 0.24 + uv.getY(i) * 0.54);
      }
      f.position.set(0, H / 2 + 0.006, 0.0022);
      g.add(f);
    }
    add(g, q);
    pit.extras.add(g);
  };
  ['boost', 'temp', 'timer', 'ecu'].forEach((id, slot) => {
    if (K[id]) gauge(id, slot);
  });
  if (K.hang) {
    // under the mirror, on a short string
    const g = new THREE.Group(),
      q = new Batch(),
      x = 0.05,
      y = 1.158,
      z = -0.5;
    q.box(x, y - 0.022, z, 0.0025, 0.05, 0.0025, [0.5, 0.5, 0.48]);
    if (K.hang === 1) {
      q.box(x, y - 0.075, z, 0.032, 0.05, 0.008, [0.55, 0.03, 0.02], 0.15);
      q.box(x, y - 0.073, z + 0.005, 0.01, 0.028, 0.002, [0.75, 0.55, 0.1], 0.3);
    } else if (K.hang === 2) {
      q.add(ball, M.makeScale(0.014, 0.014, 0.014).setPosition(x, y - 0.056, z), [0.75, 0.55, 0.1], 0.2);
      for (let i = -2; i <= 2; i++) q.box(x + i * 0.0045, y - 0.098, z, 0.0032, 0.064, 0.0032, [0.6, 0.02, 0.02], 0.2);
    } else {
      q.add(
        new THREE.CylinderGeometry(0.031, 0.031, 0.002, 24),
        M.makeRotationX(Math.PI / 2).setPosition(x, y - 0.077, z),
        [0.6, 0.7, 0.8],
        0.25,
      );
      q.add(
        new THREE.CylinderGeometry(0.008, 0.008, 0.003, 12),
        M.makeRotationX(Math.PI / 2).setPosition(x, y - 0.077, z + 0.001),
        dark,
      );
    }
    add(g, q);
    pit.extras.add(g);
  }
  if (K.tissue) {
    const [x, z] = K.pos.tissue,
      g = new THREE.Group(),
      q = new Batch(),
      col = K.tissue === 1 ? [0.55, 0.5, 0.4] : [0.02, 0.04, 0.3];
    g.position.set(x, dashY(x, z), z);
    g.rotation.y = -0.18;
    q.box(0, 0.034, 0, 0.14, 0.056, 0.08, col, 0.04);
    q.box(0, 0.063, 0, 0.07, 0.004, 0.022, dark);
    q.box(0, 0.082, 0, 0.042, 0.036, 0.008, [0.8, 0.8, 0.78], 0.25);
    for (const e of [-1, 1]) q.box(e * 0.071, 0.034, 0, 0.003, 0.062, 0.086, [0.6, 0.45, 0.1], 0.1);
    add(g, q);
    pit.extras.add(g);
  }
  if (K.fresh) {
    const [x, z] = K.pos.fresh,
      g = new THREE.Group(),
      q = new Batch(),
      stripe = [null, '#1c46e0', '#d01c14', '#12a04a'][K.fresh],
      col = [null, [0.015, 0.07, 0.75], [0.62, 0.012, 0.008], [0.006, 0.34, 0.07]][K.fresh];
    g.position.set(x, dashY(x, z), z);
    g.rotation.y = 0.25;
    q.box(0, 0.018, 0, 0.11, 0.028, 0.068, [0.02, 0.02, 0.022]);
    for (const [ex, ez] of [
      [-0.055, 0],
      [0.055, 0],
    ])
      q.add(
        new THREE.CylinderGeometry(0.014, 0.014, 0.066, 12),
        M.makeRotationX(Math.PI / 2).setPosition(ex, 0.018, ez),
        [0.02, 0.02, 0.022],
      );
    q.box(0, 0.018, 0.0345, 0.094, 0.008, 0.003, col, 0.5);
    add(g, q);
    const top = flat(lid(stripe), 0.096, 0.056, 0.55);
    top.rotation.x = -Math.PI / 2;
    top.position.set(0, 0.0325, 0);
    g.add(top);
    pit.extras.add(g);
  }
  pit.extras.traverse((o) => {
    o.frustumCulled = false;
    o.userData.pit = 1;
  });
  pit.mirrors.traverse((o) => {
    o.frustumCulled = false;
    o.userData.pit = 1;
  });
  pit.wheel.traverse((o) => {
    o.userData.pit = 1;
  });
  pit.stick.traverse((o) => {
    o.userData.pit = 1;
  });
}
// the parts that are yours: the colour of the hood in front of you, and your own sleeves
function yours(car, S) {
  fit(S);
  const t = car.t,
    key = [car.col, t.odd, t.W, JSON.stringify(S.me || 0)].join('|');
  if (key === pit.key) return;
  pit.key = key;
  for (const m of [pit.hood, ...(pit.hands || [])])
    if (m) {
      m.parent.remove(m);
      m.geometry.dispose();
    }
  const h = new Shape(),
    P = [...(t.odd || car.col), t.odd ? 0.05 : 0.075],
    W = (t.W / 2) * 0.9,
    rows = [
      [-1.16, 0.8, 0.98],
      [-1.35, 0.805, 1],
      [-1.6, 0.785, 1],
      [-1.85, 0.745, 0.99],
      [-2.05, 0.69, 0.97],
      [-2.17, 0.62, 0.94],
    ],
    pt = (k, m) => {
      const [z, y, w] = rows[k],
        u = (m / 12 - 0.5) * 2;
      return [u * w * W, y + 0.045 * (1 - u * u) - Math.abs(u) ** 8 * 0.05, z + 0.12 * u * u * (k / 5)];
    };
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 12; j++) h.quad(pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j), P);
  pit.hood = new THREE.Mesh(h.geo(0.6), paint);
  pit.hood.frustumCulled = false;
  pit.hood.userData.pit = 1;
  pit.g.add(pit.hood);
  const me = (k) => LOOK[k][1][pick(S.me, k)][1],
    skin = me('skin'),
    cloth = me('top'),
    long = me('sleeves') !== false,
    leg = me('leg');
  // hands sit on the rim at ten to two and turn with it, up to a point
  pit.hands = [-1, 1].map((e) => {
    const b = new Batch(),
      x = e * 0.17,
      y = 0.055,
      put = (px, py, pz, a, c, d, col) =>
        b.add(ball, new THREE.Matrix4().makeScale(a, c, d).setPosition(px, py, pz), col);
    put(x + e * 0.012, y - 0.012, 0.02, 0.03, 0.04, 0.026, skin);
    for (let i = 0; i < 4; i++) {
      const Y = y + 0.022 - i * 0.017;
      limb(b, [x + e * 0.018, Y, 0.022], [x + e * 0.01, Y + 0.004, -0.018], 0.0085, 0.008, skin, 8);
      limb(b, [x + e * 0.01, Y + 0.004, -0.018], [x - e * 0.012, Y + 0.004, -0.014], 0.0078, 0.0068, skin, 8);
    }
    limb(b, [x + e * 0.006, y + 0.008, 0.03], [x - e * 0.018, y + 0.03, 0.02], 0.01, 0.0085, skin, 8);
    const wr = [x + e * 0.03, y - 0.05, 0.055],
      el = [e * 0.3, -0.225, 0.3];
    limb(b, [x + e * 0.014, y - 0.02, 0.026], wr, 0.022, 0.023, skin);
    limb(b, wr, el, long ? 0.033 : 0.025, long ? 0.05 : 0.04, long ? cloth : skin, 12);
    if (long)
      limb(
        b,
        wr.map((v, i) => v + (el[i] - wr[i]) * -0.02),
        wr.map((v, i) => v + (el[i] - wr[i]) * 0.07),
        0.035,
        0.036,
        cloth.map((v) => v * 0.65),
        12,
      );
    const m = b.mesh(pit.mat);
    m.userData.pit = 1;
    pit.wheel.parent.add(m);
    return m;
  });
  {
    const b = new Batch();
    for (const e of [-1, 1]) {
      limb(b, [0.37 + e * 0.1, 0.52, 0.32], [0.37 + e * 0.15, 0.6, -0.16], 0.085, 0.066, leg, 12);
      limb(b, [0.37 + e * 0.15, 0.6, -0.16], [0.37 + e * 0.12, 0.3, -0.5], 0.064, 0.05, leg, 12);
    }
    const m = b.mesh(pit.mat);
    m.userData.pit = 1;
    pit.g.add(m);
    pit.hands.push(m);
  }
}
// on: sitting in it. Puts the camera at your eyes and keeps everything moving. Returns the mirror for the shell to draw
export function cockpit(car, on, G, dt) {
  if (!on) {
    if (pit?.car) {
      for (const o of pit.car.g.children)
        if (o.userData.hid) {
          o.visible = true;
          o.userData.hid = 0;
        }
      pit.car.g.remove(pit.g);
      pit.car = null;
    }
    G.mirror = null;
    return;
  }
  pit ||= make();
  if (pit.car !== car) {
    cockpit(null, false, G);
    pit.car = car;
    car.g.add(pit.g);
    for (const o of car.g.children)
      if (o.userData.body && o.visible) {
        o.visible = false;
        o.userData.hid = 1;
      }
    yours(car, G.save);
  }
  fit(G.save);
  const c = car,
    { clamp, mix } = G;
  pit.turn = mix(pit.turn, clamp((c.steer || 0) * 4.2, -2.4, 2.4), Math.min(1, dt * 12));
  pit.wheel.rotation.z = -pit.turn;
  pit.hands[0].rotation.z = pit.hands[1].rotation.z = clamp(-pit.turn, -0.55, 0.55);
  const gr = c.gear || 1,
    sx = [-0.1, 0, 0.1][Math.floor((gr - 1) / 2)] || 0,
    sz = gr % 2 ? -0.22 : 0.2;
  pit.stick.rotation.x = mix(pit.stick.rotation.x, sz, dt * 14);
  pit.stick.rotation.z = mix(pit.stick.rotation.z, -sx * 2, dt * 14);
  if (pit.n++ % 2 === 0) {
    const x = pit.gx,
      S = G.save;
    x.drawImage(pit.face.canvas, 0, 0);
    pit.needle(250, 98, clamp((Math.hypot(c.vx, c.vy) * 3.6 * 1.25) / 180, 0, 1), 70, pit.A(0), pit.A(1));
    pit.needle(518, 98, clamp((c.rpm || 800) / 9000, 0, 1), 70, pit.A(0), pit.A(1));
    x.fillStyle = '#a8ffc0';
    x.font = '700 15px sans-serif';
    x.textAlign = 'center';
    x.fillText('F', 672, 52);
    x.fillText('E', 672, 158);
    pit.needle(690, 104, clamp(S.gas ?? 0.7, 0, 1), 42, Math.PI * 0.78, Math.PI * 1.22);
    x.fillText(gr < 1 ? 'R' : String(gr), 384, 160);
    pit.gt.needsUpdate = true;
  }
  const rpm = c.rpm || 850,
    load = c.load || 0;
  pit.temp = Math.min(1, pit.temp + (dt || 0.016) / 90);
  pit.boost = mix(
    pit.boost,
    load > 0.6 && G.save.parts.includes('turbo') ? clamp((rpm - 2500) / 3000, 0, 1) * 0.55 + 0.34 : 0.34 * load + 0.08,
    Math.min(1, (dt || 0.016) * 7),
  );
  if (pit.n % 4 === 1 && pit.extras.children.length) {
    const kmh = Math.round(Math.hypot(c.vx || 0, c.vy || 0) * 3.6 * 1.25);
    pit.dials.draw({
      boost: pit.boost,
      temp: 0.1 + 0.4 * (1 - (1 - pit.temp) ** 3),
      timer: kmh > 2 ? '- -:- -' : '01:00',
      rpm: Math.round(rpm / 10) * 10,
      kmh,
      air: Math.round(18 + load * 72),
      ign: Math.round(12 + rpm / 320 - load * 6),
    });
  }
  if (pit.n % 6 === 1) {
    drawDeck(pit.dx, 360, 200, G.audio?.station || 'lofi', pit.n / 60);
    pit.dt.needsUpdate = true;
  }
  snackCockpit(pit.g, G);
  car.g.updateMatrixWorld(true);
  E.set(...EYE).applyMatrix4(car.g.matrixWorld);
  G.cam.position.copy(E);
  if (pit.n % 2) {
    pit.back.position.set(0, 1.25, 2.7).applyMatrix4(car.g.matrixWorld);
    E.set(0, 0.95, 14).applyMatrix4(car.g.matrixWorld);
    pit.back.lookAt(E);
    pit.back.updateMatrixWorld();
    pit.due = 1;
  }
  G.mirror = pit;
}
