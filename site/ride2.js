// Chapter 2: the passenger seat of the dark Silvia, out of Misawa, up the coast road and down to the docks.
import { warm } from './climate.js';
import { drawDeck } from './deck.js';
import { THREE, LAMPS, uni, Batch, litMat, rng } from './common.js';
import { buildLand, at, bend, ZONE } from './land.js';
import { makeCar, TYPES, paint, Shape } from './cars.js';

const V = new THREE.Vector3(),
  W = new THREE.Vector3(),
  M = new THREE.Matrix4(),
  EYE = [-0.36, 1.07, 0.12],
  LANE = -1.62,
  STOP = ZONE.cross - 23,
  FIN = 3150;
let land,
  cab,
  own,
  two,
  three,
  meets,
  c2,
  c3,
  s,
  v,
  t,
  rpm,
  gear,
  shiftT,
  load,
  win,
  winTo,
  cross,
  trainX,
  jetT,
  seen,
  flags,
  roll,
  pitch,
  hd,
  wipe;

export const cone = (() => {
  let m;
  return () => {
    m ||= new THREE.ShaderMaterial({
      uniforms: uni,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader:
        'varying vec2 vU; varying float vF; void main(){ vU = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(normalize(normalMatrix * normal), normalize(p.xyz))); gl_Position = projectionMatrix * p; }',
      fragmentShader:
        'varying vec2 vU; varying float vF; uniform float uDens; void main(){ float t = clamp(1.0 - vU.y, 0.0, 0.999); gl_FragColor = vec4(vec3(1.0, 0.86, 0.62) * pow(1.0 - t, 2.6) * smoothstep(0.0, 0.05, t) * uDens * 1.9 * smoothstep(0.0, 0.55, vF), 1.0); }',
    });
    const g = new THREE.Group();
    for (const x of [-0.52, 0.52])
      for (const r of [1.3, 2.3]) {
        const q = new THREE.Mesh(new THREE.CylinderGeometry(0.06, r, 17, 18, 1, true), m);
        q.rotation.x = Math.PI / 2 - 0.02;
        q.position.set(x, 0.42, -10.6);
        q.frustumCulled = false;
        g.add(q);
      }
    return g;
  };
})();

function cabin(G) {
  const scene = new THREE.Scene(),
    g = new THREE.Group(),
    q = new Batch();
  scene.add(g);
  const dark = [0.05, 0.05, 0.054],
    mid = [0.085, 0.085, 0.09],
    cloth = [0.075, 0.08, 0.1],
    head = [0.15, 0.15, 0.145],
    jacket = [0.045, 0.05, 0.07],
    skin = [0.36, 0.23, 0.17],
    jean = [0.05, 0.07, 0.12];
  const sweep = (x0, x1, pts, col) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [z, y] = pts[i],
        [Z, Y] = pts[i + 1];
      q.quad([x0, y, z], [x1, y, z], [x1, Y, Z], [x0, Y, Z], col);
    }
  };
  sweep(
    -0.74,
    0.74,
    [
      [-1.18, 0.86],
      [-0.86, 0.905],
      [-0.66, 0.895],
      [-0.58, 0.85],
      [-0.56, 0.72],
      [-0.62, 0.58],
      [-0.62, 0.3],
    ],
    dark,
  );
  sweep(
    0.13,
    0.63,
    [
      [-0.9, 0.9],
      [-0.78, 0.985],
      [-0.63, 0.982],
      [-0.6, 0.965],
    ],
    dark,
  );
  for (const x of [0.13, 0.63]) {
    q.tri([x, 0.89, -0.9], [x, 0.985, -0.78], [x, 0.88, -0.6], dark);
    q.tri([x, 0.985, -0.78], [x, 0.98, -0.6], [x, 0.88, -0.6], dark);
  }
  q.box(0, 0.62, -0.58, 0.26, 0.56, 0.12, mid);
  q.box(-0.03, 0.4, -0.12, 0.2, 0.22, 0.9, dark);
  for (const x of [-0.62, -0.07, 0.07])
    for (let i = 0; i < 4; i++) q.box(x, 0.8 + i * 0.016, -0.545, 0.11, 0.005, 0.02, [0.02, 0.02, 0.02]);
  q.box(-0.4, 0.69, -0.565, 0.42, 0.006, 0.02, [0.02, 0.02, 0.02]);
  for (const m of [-1, 1]) {
    q.box(m * 0.76, 0.6, -0.15, 0.06, 0.54, 1.7, cloth);
    q.box(m * 0.715, 0.62, -0.05, 0.07, 0.06, 0.55, dark);
    q.box(m * 0.745, 0.875, -0.2, 0.07, 0.02, 1.6, dark);
    q.beam([m * 0.74, 0.86, -1.1], [m * 0.585, 1.275, -0.4], 0.055, head);
    q.beam([m * 0.585, 1.275, -0.42], [m * 0.585, 1.275, 0.8], 0.06, head);
    q.box(m * 0.68, 1.06, 0.66, 0.08, 0.44, 0.14, head);
    q.quad([m * 0.76, 0.8, 0.72], [m * 0.76, 0.8, 1.6], [m * 0.6, 1.27, 1.4], [m * 0.6, 1.27, 0.72], dark);
  }
  q.box(0, 1.29, -0.4, 1.2, 0.05, 0.06, head);
  q.quad([-0.6, 1.3, -0.42], [0.6, 1.3, -0.42], [0.6, 1.31, 1.4], [-0.6, 1.31, 1.4], head);
  for (const x of [-0.33, 0.35]) q.box(x, 1.262, -0.27, 0.42, 0.015, 0.16, [0.19, 0.19, 0.18]);
  q.box(0, 1.212, -0.54, 0.25, 0.062, 0.035, dark);
  q.box(0, 1.24, -0.52, 0.02, 0.08, 0.02, dark);
  q.box(-0.7, 0.6, -0.42, 0.03, 0.05, 0.05, mid);
  q.beam([-0.69, 0.6, -0.42], [-0.67, 0.68, -0.36], 0.018, mid);
  // seats, your knees, the notebook
  for (const x of [-0.36, 0.38]) {
    q.box(x, 0.38, 0.18, 0.5, 0.2, 0.6, cloth);
    q.box(x, 0.72, 0.5, 0.48, 0.66, 0.16, cloth);
    q.box(x, 1.1, 0.52, 0.26, 0.18, 0.11, cloth);
  }
  for (const [a, b2] of [
    [-0.46, -0.5],
    [-0.27, -0.24],
  ]) {
    q.beam([a, 0.54, 0.3], [b2, 0.63, -0.2], 0.15, jean);
    q.beam([b2, 0.62, -0.2], [b2, 0.32, -0.48], 0.13, jean);
  }
  q.quad([-0.49, 0.695, 0.0], [-0.25, 0.695, 0.0], [-0.25, 0.755, -0.2], [-0.49, 0.755, -0.2], [0.42, 0.4, 0.34]);
  for (let i = 0; i < 6; i++)
    q.quad(
      [-0.47, 0.703 + i * 0.008, -0.025 - i * 0.027],
      [-0.28 - (i % 3) * 0.03, 0.703 + i * 0.008, -0.025 - i * 0.027],
      [-0.28 - (i % 3) * 0.03, 0.705 + i * 0.008, -0.031 - i * 0.027],
      [-0.47, 0.705 + i * 0.008, -0.031 - i * 0.027],
      [0.12, 0.12, 0.15],
    );
  // whoever is driving stays a shape in the dark
  const ball = new THREE.SphereGeometry(1, 14, 10),
    put = (x, y, z, a, b2, c, col) => q.add(ball, M.makeScale(a, b2, c).setPosition(x, y, z), col);
  put(0.38, 0.76, 0.28, 0.215, 0.3, 0.13, jacket);
  put(0.38, 1.1, 0.2, 0.082, 0.112, 0.098, skin);
  put(0.38, 1.145, 0.225, 0.094, 0.088, 0.108, [0.02, 0.017, 0.016]);
  put(0.38, 0.985, 0.23, 0.05, 0.07, 0.05, skin);
  put(0.38, 1.09, 0.105, 0.016, 0.022, 0.02, skin);
  q.beam([0.57, 0.92, 0.22], [0.63, 0.72, -0.04], 0.095, jacket);
  q.beam([0.63, 0.72, -0.04], [0.53, 0.84, -0.33], 0.08, jacket);
  put(0.525, 0.85, -0.36, 0.04, 0.05, 0.05, skin);
  q.beam([0.3, 0.52, 0.2], [0.27, 0.6, -0.3], 0.15, jacket);
  q.beam([0.47, 0.52, 0.2], [0.5, 0.6, -0.3], 0.15, jacket);
  const mat = litMat(undefined, 0.9),
    body = q.mesh(mat);
  g.add(body);
  // left arm swings between wheel and shifter
  const armB = (pts) => {
    const a = new Batch();
    a.beam([0.2, 0.92, 0.22], pts[0], 0.095, jacket);
    a.beam(pts[0], pts[1], 0.08, jacket);
    a.add(ball, M.makeScale(0.042, 0.045, 0.05).setPosition(...pts[1]), skin);
    return a.mesh(mat);
  };
  const arms = [
    armB([
      [0.13, 0.72, -0.02],
      [0.22, 0.86, -0.35],
    ]),
    armB([
      [0.1, 0.72, 0.06],
      [0.0, 0.7, -0.17],
    ]),
  ];
  g.add(...arms);
  const wheel = new THREE.Group(),
    wq = new Batch();
  wq.add(new THREE.TorusGeometry(0.182, 0.0155, 8, 30), M.identity(), [0.03, 0.03, 0.032]);
  wq.add(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 14), M.makeRotationX(Math.PI / 2), [0.05, 0.05, 0.052]);
  for (const a of [0, Math.PI, -Math.PI / 2])
    wq.beam(
      [Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0],
      [Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0],
      0.026,
      [0.1, 0.1, 0.105],
    );
  const wm = wq.mesh(mat),
    tilt = new THREE.Group();
  wheel.add(wm);
  tilt.add(wheel);
  tilt.position.set(0.38, 0.8, -0.4);
  tilt.rotation.x = -0.42;
  g.add(tilt);
  const stick = new THREE.Group(),
    sq = new Batch();
  sq.beam([0, 0, 0], [0, 0.19, 0], 0.014, [0.2, 0.2, 0.2]);
  sq.add(ball, M.makeScale(0.026, 0.028, 0.026).setPosition(0, 0.2, 0), [0.12, 0.12, 0.12]);
  sq.add(new THREE.ConeGeometry(0.07, 0.09, 8), M.makeTranslation(0, 0.02, 0), dark);
  stick.add(sq.mesh(mat));
  stick.position.set(-0.02, 0.5, -0.17);
  g.add(stick);
  // a shrine charm on the mirror
  const charm = new THREE.Group(),
    hq = new Batch();
  hq.beam([0, 0, 0], [0, -0.05, 0], 0.003, [0.6, 0.55, 0.4]);
  hq.box(0, -0.082, 0, 0.032, 0.052, 0.009, [0.45, 0.06, 0.07]);
  hq.box(0, -0.082, 0.0052, 0.012, 0.036, 0.001, [0.7, 0.58, 0.25]);
  charm.add(hq.mesh(mat));
  charm.position.set(0, 1.18, -0.54);
  g.add(charm);
  // lit things: the gauges and the stereo
  const c = Object.assign(document.createElement('canvas'), { width: 384, height: 128 }),
    x = c.getContext('2d'),
    gt = new THREE.CanvasTexture(c);
  const panel = (tex, w, h, p, rx, k) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.ShaderMaterial({
        uniforms: { t: { value: tex } },
        vertexShader:
          'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec2 vU; uniform sampler2D t; void main(){ gl_FragColor = vec4(pow(texture2D(t, vU).rgb, vec3(2.2)) * ${k.toFixed(2)}, 1.0); }`,
      }),
    );
    m.position.set(...p);
    m.rotation.x = rx;
    g.add(m);
    return m;
  };
  panel(gt, 0.42, 0.14, [0.38, 0.905, -0.645], -0.25, 1.5);
  const st = Object.assign(document.createElement('canvas'), { width: 360, height: 200 }),
    y = st.getContext('2d'),
    stt = new THREE.CanvasTexture(st);
  panel(stt, 0.178, 0.099, [0, 0.738, -0.517], 0, 1.3);
  const dial = (cx, val, max, step, red) => {
    x.save();
    x.translate(cx, 66);
    if (uni.uFine.value > 0.5) {
      const bg = x.createRadialGradient(0, -10, 6, 0, 0, 58);
      bg.addColorStop(0, 'rgba(28,52,40,0.45)');
      bg.addColorStop(1, 'rgba(4,8,6,0.2)');
      x.fillStyle = bg;
      x.beginPath();
      x.arc(0, 0, 58, 0, 7);
      x.fill();
      x.strokeStyle = 'rgba(180,210,195,0.24)';
      x.lineWidth = 1.5;
      x.stroke();
    }
    x.lineCap = 'round';
    for (let i = 0; i <= max; i += step) {
      const a = Math.PI * (0.78 + (1.44 * i) / max);
      x.strokeStyle = i >= red ? '#ff4030' : '#9dffb4';
      x.lineWidth = 3;
      x.beginPath();
      x.moveTo(Math.cos(a) * 45, Math.sin(a) * 45);
      x.lineTo(Math.cos(a) * 54, Math.sin(a) * 54);
      x.stroke();
      x.fillStyle = x.strokeStyle;
      x.font = '700 13px sans-serif';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(i, Math.cos(a) * 33, Math.sin(a) * 33);
    }
    const a = Math.PI * (0.78 + (1.44 * val) / max);
    x.strokeStyle = '#ff7a3a';
    x.lineWidth = 4;
    x.beginPath();
    x.moveTo(0, 0);
    x.lineTo(Math.cos(a) * 46, Math.sin(a) * 46);
    x.stroke();
    x.fillStyle = '#15201a';
    x.beginPath();
    x.arc(0, 0, 8, 0, 7);
    x.fill();
    x.restore();
  };
  // hood
  const h = new Shape(),
    P = [...TYPES.s1.cols[0], 0.07],
    hz = [
      [-1.16, 0.855, 0.73],
      [-1.6, 0.815, 0.76],
      [-2.0, 0.745, 0.75],
      [-2.22, 0.66, 0.7],
    ];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 6; j++) {
      const f = (k, m) => {
        const [z, yy, w] = hz[k],
          u = (m / 6 - 0.5) * 2;
        return [u * w, yy + 0.028 * (1 - u * u) - (Math.abs(u) > 0.9 ? 0.03 : 0), z];
      };
      h.quad(f(i, j), f(i, j + 1), f(i + 1, j + 1), f(i + 1, j), P);
    }
  const hood = new THREE.Mesh(h.geo(0.6), paint);
  hood.frustumCulled = false;
  g.add(hood);
  q.box(0, 0, 0, 0, 0, 0, dark);
  const wip = [-0.52, 0.12].map((x0) => {
    const w = new THREE.Group(),
      a = new Batch();
    a.beam([0, 0, 0], [0.5, 0, 0], 0.012, [0.02, 0.02, 0.02]);
    w.add(a.mesh(mat));
    const f = new THREE.Group();
    f.add(w);
    f.position.set(x0, 0.885, -1.13);
    f.rotation.x = -Math.PI / 2 + Math.atan2(0.41, 0.7) + Math.PI / 2 - Math.PI / 2;
    g.add(f);
    return w;
  });
  const glass = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...uni, uWorld: { value: G.tex }, uRes: { value: G.res }, uWet: { value: 0 }, uDown: { value: 0 } },
    vertexShader:
      'attribute vec3 aQ; varying vec3 vQ, vP; void main(){ vQ = aQ; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader:
      LAMPS +
      `varying vec3 vQ, vP; uniform sampler2D uWorld; uniform vec2 uRes; uniform float uWet, uDown;
      vec3 h3(vec2 p){ vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
      vec3 still(vec2 p, float cell, float t){ vec2 i = floor(p / cell), f = p / cell - i - 0.5; vec3 r = h3(i + 17.0); vec2 d = f - (r.xy - 0.5) * 0.6; float life = fract(r.z * 7.0 + t * (0.02 + r.x * 0.03)); float R = (0.08 + 0.22 * r.z * r.z) * smoothstep(0.0, 0.1, life) * smoothstep(1.0, 0.8, life); float m = smoothstep(R, R * 0.55, length(d)); return vec3(d / max(R, 0.01) * m, m); }
      void main(){ vec2 uv = gl_FragCoord.xy / uRes; float side = vQ.z; if (side > 0.5 && vQ.y > 0.40 * (1.0 - uDown) - 0.005) discard; float w = side > 0.5 ? 0.75 : uWet;
        vec3 a = still(vQ.xy, 0.017, uTime) + still(vQ.xy + 3.7, 0.009, uTime * 1.3) * 0.7; vec2 n = a.xy * w; vec3 c = min(texture2D(uWorld, clamp(uv - n * vec2(0.03, 0.045), 0.002, 0.998)).rgb, vec3(4.0));
        vec3 soft = vec3(0.0); for (int i = 0; i < 4; i++) { float g = float(i) * 1.571 + 0.6; soft += min(texture2D(uWorld, uv + vec2(cos(g), sin(g)) * vec2(0.008, 0.013)).rgb, vec3(3.0)); }
        c = mix(c, soft * 0.25, 0.22) * (1.0 - a.z * w * 0.12); c += vec3(0.010, 0.020, 0.013) * (side > 0.5 ? 0.35 : exp(-pow((vQ.x - 0.38) * 5.0, 2.0) - vQ.y * 5.0)); float top = side > 0.5 ? smoothstep(0.004, 0.0, abs(vQ.y - 0.40 * (1.0 - uDown) + 0.008)) * step(0.02, uDown) : 0.0; c += top * (uAmb + lampLight(vP, vec3(0, 1, 0)) * 0.12); gl_FragColor = vec4(c, 1.0); }`,
  });
  const pane = (a, b2, c2_, d, qa, qb, qc, qd) => {
    const e = new THREE.BufferGeometry();
    e.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b2, ...c2_, ...a, ...c2_, ...d], 3));
    e.setAttribute('aQ', new THREE.Float32BufferAttribute([...qa, ...qb, ...qc, ...qa, ...qc, ...qd], 3));
    const m = new THREE.Mesh(e, glass);
    m.frustumCulled = false;
    m.renderOrder = -1;
    g.add(m);
  };
  pane(
    [-0.73, 0.87, -1.12],
    [0.73, 0.87, -1.12],
    [0.58, 1.28, -0.4],
    [-0.58, 1.28, -0.4],
    [-0.73, 0, 0],
    [0.73, 0, 0],
    [0.58, 0.83, 0],
    [-0.58, 0.83, 0],
  );
  pane(
    [-0.745, 0.875, -1.06],
    [-0.745, 0.875, 0.62],
    [-0.6, 1.27, 0.62],
    [-0.6, 1.27, -0.4],
    [-1.06, 0, 1],
    [0.62, 0, 1],
    [0.62, 0.4, 1],
    [-0.4, 0.4, 1],
  );
  return {
    scene,
    g,
    wheel,
    stick,
    arms,
    charm,
    glass,
    wip,
    gauges(kmh, r) {
      x.fillStyle = '#04110a';
      x.fillRect(0, 0, 384, 128);
      dial(98, Math.min(180, kmh), 180, 20, 999);
      dial(286, Math.min(8, r / 1000), 8, 1, 7);
      x.fillStyle = '#9dffb4';
      x.font = '700 10px sans-serif';
      x.textAlign = 'center';
      x.fillText('km/h', 98, 104);
      x.fillText('x1000', 286, 104);
      gt.needsUpdate = true;
    },
    stereo(src, tt) {
      drawDeck(y, 360, 200, src, tt);
      stt.needsUpdate = true;
    },
  };
}

// what Dex says on the way, by where you are on the road
const TALK = [
  [26, 'So how was the flight? You must be wiped out.'],
  [44, 'Seat belt sticks a little. Just give it a good pull.'],
  [118, "That's the main gate. I work on jets in there."],
  [196, "Everybody from the board is coming out tonight. They're excited to meet you."],
  [258, "See that orange sign on the left? That's Hoshiya. They have yakisoba and cheese rolls. It's so good."],
  [335, 'The white car up front is Kenji, and the dark red one is Mio.'],
  [434, "See that black S13? It's always parked there. Nobody knows whose it is."],
  [590, "Train's coming. It'll just be a minute."],
  [1075, "That's where I work, right over there."],
  [1150, 'You can get hot coffee out of those vending machines. You have to try it.'],
  [1455, "I love driving out here at night. There's nobody around."],
  [1800, "That's the ocean over there."],
  [2080, 'Those lights out there are squid boats.'],
  [2440, "There's a store up here with a big parking lot. That's where we all hang out."],
  [2780, "Here we are! Come on, I'll introduce you."],
];

export const silvia = {
  id: 'silvia',
  view: [4, 168, -104, 84, 3, -3],
  backdrop: true,
  world: new THREE.Scene(),
  inner: null,
  closing: false,
  done: false,
  windowKey: true,
  build(G) {
    if (land) return;
    land = buildLand(this.world);
    cab = cabin(G);
    this.inner = cab.scene;
    two = makeCar('s2', TYPES.s2.cols[0]);
    three = makeCar('s3', TYPES.s3.cols[0]);
    own = new THREE.Group();
    own.add(cone());
    two.g.add(cone());
    three.g.add(cone());
    this.world.add(own, two.g, three.g);
    const R = rng(7);
    {
      const c = makeCar('sb', TYPES.sb.cols[0], true),
        a = at(471, -7.7);
      c.g.position.set(a.x, 0.1, a.z);
      c.g.rotation.y = -a.h - 0.1;
      c.g.children.slice(-2).forEach((o) => {
        o.visible = false;
      });
      this.world.add(c.g);
      land.lights.push({ p: [at(470, -5.6).x, 1.9, at(470, -5.6).z], c: [2.0, 1.7, 1.3], r: 2.2 });
    }
    [
      [60, 5.0],
      [82, 5.0],
      [205, -4.9],
      [270, 5.0],
      [292, 5.0],
    ].forEach(([q, u], i) => {
      const n = ['kei', 'sedan', 'taxi', 'wagon', 'kei'][i],
        c = makeCar(n, TYPES[n].cols[Math.floor(R() * TYPES[n].cols.length)]),
        a = at(q, u * 0.93);
      c.g.position.set(a.x, 0, a.z);
      c.g.rotation.y = -a.h;
      c.g.children.forEach((o, k) => {
        if (k >= c.g.children.length - 2) o.visible = false;
      });
      this.world.add(c.g);
    });
    meets = [
      ['kei', 0, 470],
      ['truck', 1, 935],
      ['taxi', 1, 1330],
      ['wagon', 0, 1990],
      ['truck', 0, 2330],
      ['kei', 1, 2620],
    ].map(([n, i, w]) => {
      const c = makeCar(n, TYPES[n].cols[i]);
      c.g.add(cone());
      c.g.visible = false;
      this.world.add(c.g);
      return { c, w, s: 0, on: 0 };
    });
  },
  enter() {
    uni.uMode.value = 1;
  },
  leave() {
    this.hush();
  },
  hush() {
    for (const o of [two, three, ...(meets || []).map((m) => m.c)]) {
      o?.snd?.stop();
      if (o) o.snd = null;
    }
  },
  start(G) {
    s = 24;
    v = 0;
    t = 0;
    rpm = 850;
    gear = 1;
    shiftT = 0;
    load = 0;
    win = 0;
    winTo = 0;
    cross = 0;
    trainX = 0;
    jetT = -1;
    seen = {};
    flags = { say: 0 };
    roll = pitch = 0;
    hd = at(s).h;
    wipe = 0;
    c2 = { s: STOP + 6.6, v: 0 };
    c3 = { s: STOP + 13.2, v: 0 };
    this.closing = this.done = false;
    this.hush();
    two.snd = G.audio?.car([72, 2, 'sawtooth']);
    three.snd = G.audio?.car([84, 2, 'sawtooth']);
    for (const m of meets) {
      m.on = 0;
      m.c.g.visible = false;
    }
  },
  end: () => ({ title: 'The docks', text: 'Engines off, one after another. You can hear the water.' }),
  key(k) {
    if (k === 'w' || k === 'w!') {
      winTo = winTo ? 0 : 1;
      flags.w = 1;
    }
  },
  frame(G, dt, state) {
    const { look, cam, clamp, mix, calm } = G;
    t += dt;
    const Z = ZONE,
      live = state === 'ride';
    // how fast he takes it
    const want =
        s < 330
          ? 10.5
          : s > 425 && s < 490
            ? 7.5
            : s < 640
              ? 12
              : s < 860
                ? 17
                : s < Z.coast - 60
                  ? 21
                  : s < Z.port - 60
                    ? 23
                    : 12,
      corner = Math.sqrt(3.6 / Math.max(0.0008, Math.max(Math.abs(bend(s + 14)), Math.abs(bend(s + 30)))));
    let vt = Math.min(want, corner);
    if (t < 3.2) vt = 0;
    if (cross < 3 && s > 540) vt = Math.min(vt, Math.sqrt(Math.max(0, STOP - s) * 2 * 1.9));
    if (s > FIN - 60) vt = Math.min(vt, Math.sqrt(Math.max(0, FIN - s) * 2 * 1.3) + 0.02);
    if (cross === 3) vt = Math.max(0, Math.min(vt, c2.v + (c2.s - s - 7.2 - v * 0.24) * 0.7)); // never closer than Kenji's bumper allows, from the moment the arms go up
    const a = clamp(vt - v, -4.2 * dt, (gear === 1 ? 2.9 : gear === 2 ? 2.4 : 1.6) * dt) / dt;
    v = Math.max(0, v + a * dt);
    s += v * dt;
    // crossing: bell, arms, train, then everyone goes
    if (cross === 0 && s > 556) cross = 1;
    if (cross === 1 && v < 0.05 && s > STOP - 2) {
      cross = 2;
      trainX = 74;
    }
    if (cross === 2) {
      trainX -= 14 * dt;
      if (trainX < -96) {
        cross = 3;
        flags.go = t;
      }
    }
    const bell = cross === 1 || cross === 2,
      arm = clamp((flags.arm ?? 0) + (bell ? dt / 2.2 : -dt / 2.2), 0, 1);
    flags.arm = arm;
    land.arms.forEach((m) => {
      m.rotation.z = m.userData.dir * (1 - arm) * 1.42;
    });
    land.blink.forEach((g, i) => {
      g.visible = bell && Math.floor(t * 2.17) % 2 === i;
    });
    const tr = land.train,
      ta = tr.userData.a;
    tr.visible = cross === 2;
    tr.position.set(ta.x + Math.cos(ta.h) * trainX, 0, ta.z + Math.sin(ta.h) * trainX);
    // the two ahead
    const gone = cross === 3 ? t - flags.go : -1,
      surge = (q, a0, b0) => clamp((q - a0) / 60, 0, 1) * clamp((b0 - q) / 90, 0, 1);
    for (const [c, off, delay, g0] of [
      [c2, 6.6, 1.0, 13],
      [c3, 13.2, 0.3, 24],
    ]) {
      let w = 0;
      if (gone > delay) {
        const far = c === c3 ? 52 * surge(s, 850, 1180) + 40 * surge(s, 2050, 2420) : 3 * Math.sin(s * 0.01),
          gap = c.s - s;
        w = Math.max(
          gone < 5 ? 5 : 0,
          (gone < 5 ? 7 : Math.max(v, Math.min(want, corner) * 0.85)) + (g0 + far - gap) * 0.55,
        );
        const lim = FIN + (c === c3 ? 17 : 8.5);
        if (c.s > lim - 40) w = Math.min(w, Math.sqrt(Math.max(0, lim - c.s) * 3));
      }
      c.a = clamp(w - c.v, -6 * dt, (c === c3 ? 5.5 : 3.5) * dt) / dt;
      c.v = Math.max(0, c.v + c.a * dt);
      c.s += c.v * dt;
    }
    if (c2.s - s < 6.2) c2.s = s + 6.2;
    if (c3.s - c2.s < 6.2) c3.s = c2.s + 6.2;
    const place = (g, q, u, extra = 0, back = 0) => {
      const p = at(q, u);
      g.position.set(p.x, 0, p.z);
      g.rotation.set(0, -p.h - extra + back, 0);
      return p;
    };
    const slip = clamp(bend(c3.s) * Math.max(0, c3.v - 13) * 1.6, -0.3, 0.3);
    flags.slip = mix(flags.slip || 0, s > Z.coast ? slip : 0, dt * 3);
    place(two.g, c2.s, LANE);
    place(three.g, c3.s, LANE, flags.slip);
    for (const [c, o] of [
      [c2, two],
      [c3, three],
    ]) {
      o.spin = (o.spin || 0) - (c.v * dt) / o.t.r;
      for (const [w, m] of o.wheels) w.rotation.x = m > 0 ? o.spin : -o.spin;
      const d = c.s - s;
      o.snd?.set(
        Math.hypot(3, d) * (o === three ? 0.55 : 1),
        -d * 0.4,
        c.v - v,
        clamp(0.15 + c.a * 0.16 + c.v * 0.012, 0.05, 1),
      );
    }
    for (const m of meets) {
      if (!m.on && s > m.w) {
        m.on = 1;
        m.s = s + 170;
        m.c.g.visible = true;
        m.c.snd = live ? G.audio?.car(m.c.t.snd) : null;
      }
      if (m.on === 1) {
        m.s -= 14 * dt;
        place(m.c.g, m.s, 1.62, 0, Math.PI);
        m.c.spin = (m.c.spin || 0) - (14 * dt) / m.c.t.r;
        for (const [w, k] of m.c.wheels) w.rotation.x = k > 0 ? m.c.spin : -m.c.spin;
        m.c.snd?.set(Math.hypot(3, m.s - s), -(m.s - s), 14 + v, 0.35);
        if (m.s < s - 60) {
          m.on = 2;
          m.c.g.visible = false;
          m.c.snd?.stop();
          m.c.snd = null;
        }
      }
    }
    // gears
    const K = [0, 470, 268, 180, 134, 104],
      pull = a > 1.0;
    if (shiftT > 0) shiftT -= dt;
    else {
      if (v * K[gear] > (pull ? 4700 : 3300) && gear < 5) {
        gear++;
        shiftT = 0.42;
        flags.arm2 = 0.75;
        G.audio?.hit(2600, 0.035, 0.22);
      } else if (v * K[gear] < 1500 && gear > 1) {
        gear--;
        shiftT = 0.25;
      }
    }
    flags.arm2 = Math.max(0, (flags.arm2 || 0) - dt);
    const target = Math.max(850 + (v < 1 && vt > 0 ? 900 : 0), v * K[gear]);
    rpm += (target - rpm) * (1 - Math.exp(-dt * (shiftT > 0 ? 6 : 14)));
    load = mix(load, shiftT > 0 ? 0 : clamp(a * 0.33 + 0.16, 0, 1), dt * 7);
    // the car settles and leans
    const p = at(s, LANE),
      k = bend(s);
    hd = p.h;
    const m = calm ? 0.25 : 1;
    roll = mix(roll, clamp(k * v * v * 0.01, -0.05, 0.05) * m, dt * 4);
    pitch = mix(pitch, clamp(a * 0.0065, -0.024, 0.02) * m, dt * 5);
    const bump =
      m * (Math.sin(t * 13) * 0.0012 + Math.sin(t * 31) * 0.0006) * Math.min(1, v / 12) +
      (Math.abs(s - Z.cross) < 1.6 ? Math.sin(s * 9) * 0.006 * m : 0);
    for (const g of [cab.g, own]) {
      g.position.set(p.x, bump, p.z);
      g.rotation.order = 'YXZ';
      g.rotation.set(pitch, -p.h, roll);
      g.updateMatrixWorld(true);
    }
    win += clamp(winTo - win, -dt / 1.5, dt / 1.5);
    cab.wheel.rotation.z = -clamp(bend(s + 5) * 62, -1.7, 1.7);
    const sh = [
      [0, 0],
      [-0.1, -0.16],
      [-0.1, 0.18],
      [0, -0.16],
      [0, 0.18],
      [0.12, -0.16],
    ][gear];
    cab.stick.rotation.z += (-sh[0] - cab.stick.rotation.z) * dt * 12;
    cab.stick.rotation.x += (sh[1] - cab.stick.rotation.x) * dt * 12;
    cab.arms[0].visible = !(flags.arm2 > 0);
    cab.arms[1].visible = flags.arm2 > 0;
    cab.charm.rotation.set(-pitch * 5 + Math.sin(t * 5) * 0.03 * m, 0, -roll * 6 + Math.sin(t * 3.7) * 0.05 * m);
    wipe = (wipe + dt) % 7;
    const ws = wipe < 1.3 ? Math.sin((wipe / 1.3) * Math.PI) : 0;
    cab.wip.forEach((w) => {
      w.rotation.z = 0.05 + ws * 1.5;
    });
    cab.glass.uniforms.uWet.value =
      wipe < 0.65 ? mix(0.85, 0.05, wipe / 0.65) : wipe < 1.3 ? 0.05 : 0.05 + ((wipe - 1.3) / 5.7) * 0.8;
    cab.glass.uniforms.uDown.value = win;
    cab.gauges(v * 3.6, rpm);
    cab.stereo(G.audio?.station || 'lofi', t);
    // eyes
    const lean = look.lean,
      yr = (look.yaw * Math.PI) / 180,
      pr = (look.pitch * Math.PI) / 180,
      wide = clamp(1.6 / cam.aspect, 1, 1.6);
    cam.fov = mix(62, 38, lean) * mix(1, wide, 0.55);
    const toward = clamp(-look.yaw / 90, -1, 1);
    cam.position
      .set(EYE[0] - Math.max(0, toward) * 0.1 * (0.4 + lean), EYE[1] + bump * 0.6, EYE[2] - lean * 0.16)
      .applyMatrix4(cab.g.matrixWorld);
    V.set(Math.sin(yr) * Math.cos(pr), Math.sin(pr), -Math.cos(yr) * Math.cos(pr)).transformDirection(
      cab.g.matrixWorld,
    );
    W.set(0, 1, 0).transformDirection(cab.g.matrixWorld);
    cam.up.copy(W);
    cam.lookAt(V.add(cam.position));
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    // light and air
    const den =
      s < 300
        ? 0.017
        : s < 700
          ? mix(0.017, 0.03, (s - 300) / 400)
          : s < Z.coast - 100
            ? 0.03 + 0.007 * Math.sin(s * 0.012)
            : s < Z.coast + 80
              ? mix(0.03, 0.013, (s - Z.coast + 100) / 180)
              : s < Z.port
                ? 0.013 + 0.004 * Math.sin(s * 0.02)
                : 0.011;
    uni.uDens.value = den;
    const town = clamp(1 - (s - 260) / 300, 0, 1),
      pt = clamp((s - Z.port + 120) / 160, 0, 1);
    uni.uFog.value.setRGB(
      0.02 + 0.022 * town + 0.03 * pt,
      0.024 + 0.018 * town + 0.018 * pt,
      0.031 + 0.018 * town + 0.004 * pt,
    );
    uni.uAmb.value.setRGB(0.052, 0.06, 0.08);
    const U = uni,
      hl = (i, g, on, c) => {
        if (!on) {
          U.uHC.value[i].set(0, 0, 0);
          return;
        }
        g.updateMatrixWorld(true);
        U.uHP.value[i].set(0, 0.62, -2.3).applyMatrix4(g.matrixWorld);
        U.uHD.value[i].set(0, -0.045, -1).transformDirection(g.matrixWorld);
        U.uHC.value[i].set(...c);
      };
    hl(0, own, t > 1.4, [1.7, 1.45, 1.05]);
    hl(1, two.g, c2.s - s < 120, [1.15, 1.0, 0.75]);
    hl(2, three.g, c3.s - s < 140, [1.15, 1.1, 1.0]);
    const om = meets.find((e) => e.on === 1);
    hl(3, om?.c.g || own, !!om, [1.2, 1.05, 0.8]);
    own.visible = t > 1.4;
    W.set(0.3, 0.93, -0.5).applyMatrix4(cab.g.matrixWorld);
    land.light(cam, [{ p: [W.x, W.y, W.z], c: [0.09, 0.17, 0.12], r: 0.42 }]);
    // jet from the base
    if (jetT < 0 && s > 985) jetT = 0;
    if (jetT >= 0) jetT += dt;
    const jp = at(985, 0),
      ju = jetT - 4.2;
    land.jet.visible = jetT >= 0 && jetT < 9;
    land.jet.rotation.y = -(jp.h - 0.35);
    land.jet.position.set(
      jp.x - 26 + Math.sin(jp.h - 0.35) * (ju * 92 + 74),
      38 + Math.max(0, ju) * 10,
      jp.z - Math.cos(jp.h - 0.35) * (ju * 92 + 74),
    );
    if (!live) return;
    const near = (q, w) => Math.exp(-(((s - q) / w) ** 2));
    G.audio?.drive({
      rpm,
      load,
      v,
      open: win,
      frogs: warm() * clamp((s - 700) / 160, 0, 1) * clamp((Z.coast - s) / 160, 0, 1),
      sea: clamp((s - Z.coast + 40) / 120, 0, 1),
      bell: bell ? clamp(1 - (STOP - s) / 90, 0.15, 1) : 0,
      train: cross === 2 ? near(s, 1) * Math.exp(-(((trainX + 12) / 34) ** 2)) : 0,
      jet: jetT >= 0 ? Math.exp(-(((jetT - 5.0) / 1.5) ** 2)) : 0,
    });
    // what you've seen on the way
    cam.getWorldDirection(V);
    const spot = (id, x, y, z, reach, tight, need = 1.1) => {
      if (G.caught.has(id)) return;
      W.set(x, y, z).sub(cam.position);
      const d = W.length();
      W.divideScalar(d);
      seen[id] = d < reach && W.dot(V) > tight ? (seen[id] || 0) + dt : 0;
      if (seen[id] > need) G.catchItem(id);
    };
    if (s > 215) G.catchItem('first');
    spot('two', two.g.position.x, 0.8, two.g.position.z, 24, 0.95, 2.2);
    if (s > 760) spot('three', three.g.position.x, 0.8, three.g.position.z, 60, 0.97, 2.5);
    if (cross === 2 && trainX < 30 && trainX > -40)
      spot(
        'train',
        ta.x + Math.cos(ta.h) * clamp(trainX + 9, -8, 8),
        2,
        ta.z + Math.sin(ta.h) * clamp(trainX + 9, -8, 8),
        60,
        0.9,
        1.3,
      );
    {
      const q = at(471, -7.7);
      if (s > 440) spot('black', q.x, 0.7, q.z, 26, 0.93, 0.8);
    }
    {
      const q = at(land.soba, -6.6);
      spot('soba', q.x, 2, q.z, 32, 0.93, 0.9);
    }
    {
      const q = at(Z.vend, -6.2);
      spot('vend', q.x, 1.2, q.z, 60, 0.91, 0.7);
    }
    {
      const q = at(Z.torii, 9.5);
      spot('torii', q.x, 2.6, q.z, 55, 0.94, 0.9);
    }
    if (land.jet.visible) spot('jet', land.jet.position.x, land.jet.position.y, land.jet.position.z, 400, 0.86, 0.7);
    if (s > Z.coast + 40 && s < Z.port) {
      const q = at(s + 90, -320);
      spot('boats', q.x, 0, q.z, 900, 0.8, 1.6);
    }
    if (!flags.t1 && t > 2.4) {
      flags.t1 = 1;
      G.say('町', 'Into town', false);
    }
    if (!flags.t2 && s > Z.port - 20) {
      flags.t2 = 1;
      G.say('港', 'The harbor', false);
    }
    if (!flags.t3 && t > 9) {
      flags.t3 = 1;
      if (!flags.w) G.prompt('win', 'Roll the window down');
    }
    if (flags.t3 === 1 && (t > 17 || flags.w)) {
      flags.t3 = 2;
      G.prompt();
    }
    while (flags.say < TALK.length && s > TALK[flags.say][0] && t > 3.5) G.sub('Dex', TALK[flags.say++][1]);
    this.closing = s > FIN - 3 && v < 0.6;
    if (this.closing) {
      flags.end = (flags.end || 0) + dt;
      if (flags.end > 1.6 && winTo === 0) winTo = 1;
      if (flags.end > 3.8) {
        this.done = true;
        this.hush();
      }
    }
  },
  go(G, to, o) {
    const T = to;
    s = to;
    flags.say = TALK.findIndex((q) => q[0] > to);
    if (flags.say < 0) flags.say = 99;
    c2.s = Math.max(to + 13, 0);
    c3.s = to + (o.gap3 || 26);
    if (to > ZONE.cross) {
      cross = 3;
      flags.go = -99;
    } else {
      c2.s = STOP + 6.6;
      c3.s = STOP + 13.2;
    }
    if (o.cross) {
      cross = 2;
      trainX = o.cross;
    }
    v = o.v ?? 14;
    c2.v = c3.v = v;
    t = Math.max(t, 6);
    gear = 3;
    rpm = 2600;
    win = winTo = o.win || 0;
    if (o.jet) jetT = o.jet;
    if (o.meet) {
      const m = meets[o.meet[0]];
      m.on = 1;
      m.s = to + o.meet[1];
      m.c.g.visible = true;
    }
  },
  info: () => ({ s, v, gear, rpm: Math.round(rpm), cross, c2: c2?.s - s, c3: c3?.s - s, t }),
};

// the road and everybody on it, for the crossing on your own trips
export const road = () => ({ land, cars: [two.g, three.g, ...meets.map((m) => m.c.g)] });
