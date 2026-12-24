// What the time of year puts by the roadside: stalls and lanterns in summer, blossom in spring, red leaves in
// autumn, and a little shrine for the new year. It goes by the date in Japan.
import { THREE, Batch, litMat, signMat, canvasTex } from './common.js';
import { season, pickSeason, SEASONS } from './climate.js';
import { uni, rng } from './common.js';

const LEAF = { spring: 1, fall: 2 };
export function setSeason(G, v) {
  G.save.season = pickSeason(v);
  uni.uLeaf.value = LEAF[season(G.save)] || 0;
}
export const nextSeason = (G) =>
  setSeason(G, SEASONS[(SEASONS.findIndex((s) => s[0] === (G.save.season || '')) + 1) % SEASONS.length][0]);
export const seasonName = (S) => {
  const now = SEASONS.find((s) => s[0] === season(S))[1];
  return S.season ? `Season: ${now}` : `Season: today (${now.toLowerCase()})`;
};

// what is in the air: petals, red leaves, or on summer nights a few fireflies. It follows you about
let air = null;
export function aloft(G) {
  const what = season(G.save);
  if (what === 'winter') return null;
  if (air?.what === what) return air.scene;
  const N = what === 'summer' ? 90 : 420,
    r = rng(31),
    pos = new Float32Array(N * 3).map(() => r()),
    g = new THREE.BufferGeometry(),
    col = { spring: [0.95, 0.66, 0.74], summer: [0.6, 1.0, 0.25], fall: [0.75, 0.25, 0.02] }[what];
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.ShaderMaterial({
    uniforms: {
      uTime: uni.uTime,
      uH: uni.uH,
      uCol: { value: new THREE.Vector3(...col) },
      uFall: { value: what === 'summer' ? 0 : what === 'spring' ? 0.55 : 0.85 },
      uSize: { value: what === 'summer' ? 0.05 : what === 'spring' ? 0.06 : 0.08 },
    },
    transparent: true,
    depthWrite: false,
    vertexShader: `uniform float uTime, uH, uFall, uSize; varying float vA;
      void main(){ vec3 B = vec3(36.0, uFall > 0.0 ? 11.0 : 3.0, 36.0), s = position;
      vec3 p = s * B; float t = uTime + s.x * 40.0;
      p.y -= t * uFall * (0.7 + s.z * 0.6); p.x += sin(t * 0.9 + s.y * 9.0) * 0.8 + uTime * uFall * 0.5; p.z += cos(t * 0.7 + s.x * 9.0) * 0.8;
      vec3 c = cameraPosition; p.x = mod(p.x - c.x + B.x * 0.5, B.x) - B.x * 0.5 + c.x; p.z = mod(p.z - c.z + B.z * 0.5, B.z) - B.z * 0.5 + c.z;
      p.y = mod(p.y, B.y) + (uFall > 0.0 ? 0.0 : 0.4);
      vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v;
      gl_PointSize = clamp(uSize * uH / max(1.0, -v.z), 1.0, 5.0);
      vA = uFall > 0.0 ? 0.85 : max(0.0, sin(t * 1.6 + s.z * 20.0)); }`,
    fragmentShader: `uniform vec3 uCol; varying float vA; void main(){ gl_FragColor = vec4(uCol, vA); }`,
  });
  const pts = new THREE.Points(g, m);
  pts.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(pts);
  air = { what, scene };
  return scene;
}

const TITLE = {
  summer: 'Look in at the festival stall',
  spring: 'Stand under the blossom',
  fall: 'Stand under the red leaves',
  winter: 'Pay a New Year visit',
};

export function seasonal(G, x, z, pick = season(G.save)) {
  const g = new THREE.Group(),
    q = new Batch(),
    wood = [0.22, 0.13, 0.07],
    red = [0.55, 0.06, 0.03],
    ball = (px, py, pz, r, c, e) =>
      q.add(new THREE.IcosahedronGeometry(r, 0), new THREE.Matrix4().makeTranslation(px, py, pz), c, e);
  if (pick === 'summer') {
    q.box(0, 0.55, 0, 2.2, 1.1, 0.8, wood);
    q.box(0, 2.35, 0, 2.5, 0.14, 1.3, red);
    for (const dx of [-1.15, 1.15]) q.box(dx, 1.45, 0.5, 0.07, 1.9, 0.07, wood);
    for (let i = 0; i < 6; i++) ball(-1.0 + i * 0.4, 2.1, 0.66, 0.13, [1, 0.35, 0.12], 1.7);
    for (let i = 0; i < 7; i++) ball(-0.75 + i * 0.25, 1.16, 0.1, 0.07, i % 2 ? [0.7, 0.3, 0.1] : [0.6, 0.5, 0.2]);
  } else if (pick === 'spring' || pick === 'fall') {
    const leaf =
      pick === 'spring'
        ? [
            [0.95, 0.62, 0.7],
            [0.98, 0.78, 0.82],
          ]
        : [
            [0.62, 0.1, 0.03],
            [0.8, 0.36, 0.03],
          ];
    q.box(0, 0.9, 0, 0.24, 1.8, 0.24, wood);
    for (let i = 0; i < 16; i++)
      ball(
        Math.cos(i * 2.4) * (0.35 + (i % 4) * 0.28),
        2.1 + (i % 5) * 0.2,
        Math.sin(i * 2.4) * (0.35 + (i % 3) * 0.3),
        0.46,
        leaf[i % 2],
        0.12,
      );
    for (let i = 0; i < 70; i++)
      q.box(
        Math.cos(i * 2.4) * (0.2 + (i % 9) * 0.22),
        0.015,
        Math.sin(i * 1.7) * (0.2 + (i % 7) * 0.25),
        0.09,
        0.008,
        0.07,
        leaf[i % 2],
      );
  } else {
    // a gate, a box for coins, pine and bamboo either side
    for (const dx of [-0.8, 0.8]) q.box(dx, 1.05, 0, 0.14, 2.1, 0.14, red);
    q.box(0, 2.15, 0, 2.2, 0.14, 0.2, red);
    q.box(0, 1.82, 0, 1.76, 0.09, 0.12, red);
    q.box(0, 0.35, -0.5, 0.7, 0.45, 0.45, wood);
    for (let i = 0; i < 5; i++) q.box(-0.24 + i * 0.12, 0.6, -0.5, 0.04, 0.03, 0.45, [0.1, 0.06, 0.04]);
    for (const dx of [-1.35, 1.35]) {
      q.box(dx, 0.2, 0, 0.36, 0.4, 0.36, [0.45, 0.35, 0.2]);
      for (let i = 0; i < 3; i++)
        q.box(dx - 0.08 + i * 0.08, 0.62 + i * 0.1, 0, 0.06, 0.5 + i * 0.2, 0.06, [0.2, 0.4, 0.14]);
      ball(dx, 0.5, 0.12, 0.18, [0.06, 0.22, 0.1]);
    }
    ball(0, 1.72, 0.02, 0.1, [0.9, 0.6, 0.15], 1.2);
  }
  g.add(q.mesh(litMat()));
  if (pick === 'winter' || pick === 'summer') {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 0.26),
      signMat(
        canvasTex(256, 74, (c, w, h, _tk = 1) => {
          c.fillStyle = '#f3ece2';
          c.fillRect(0, 0, w, h);
          c.fillStyle = '#8a1a10';
          c.font = '700 46px "Noto Sans JP",sans-serif';
          c.textAlign = 'center';
          c.fillText(pick === 'winter' ? '初詣' : 'かき氷', w / 2, 55);

          if (_tk >= 2) {
            c.save();
            c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
            c.strokeStyle = 'rgba(255,255,255,0.18)';
            c.lineWidth = 1.5;
            c.strokeRect(1.5, 1.5, w - 3, h - 3);
            c.strokeStyle = 'rgba(20,16,10,0.18)';
            c.lineWidth = 1;
            c.strokeRect(3.5, 3.5, w - 7, h - 7);
            const _g = c.createLinearGradient(0, 0, 0, h);
            _g.addColorStop(0, 'rgba(255,250,238,0.08)');
            _g.addColorStop(0.5, 'rgba(0,0,0,0)');
            _g.addColorStop(1, 'rgba(30,22,12,0.12)');
            c.fillStyle = _g;
            c.fillRect(0, 0, w, h);
            c.restore();
          }
        }),
        0.9,
      ),
    );
    m.position.set(0, pick === 'winter' ? 2.4 : 1.55, pick === 'winter' ? 0.12 : 0.66);
    g.add(m);
  }
  g.position.set(x, 0, z);
  const act = () => {
    const n = G.save.night;
    if (pick === 'winter') {
      G.audio?.ding?.();
      G.sub(
        '',
        `You toss in a five yen coin, clap twice and draw a fortune: ${['大吉, great luck.', '中吉, fair luck.', '小吉, small luck.', '吉, good luck.'][n % 4]}`,
        6,
      );
    } else if (pick === 'summer')
      G.sub(
        '',
        [
          'Shaved ice, blue syrup. Your tongue matches.',
          'You try the goldfish scoop. The paper breaks at once.',
          'Grilled corn with soy sauce. Worth the wait.',
        ][n % 3],
        5,
      );
    else if (pick === 'spring') G.sub('', 'Petals keep landing on everybody’s hood. Nobody brushes them off.', 5);
    else G.sub('', 'The leaves are as red as Dex’s taillights. You take your time.', 5);
  };
  return { g, act, label: TITLE[pick] };
}

// the cat that lives by the drink machines. It has never once been impressed
export function storeCat(G, x, z) {
  const g = new THREE.Group(),
    q = new Batch(),
    tail = new Batch(),
    fur = [0.5, 0.3, 0.1],
    white = [0.75, 0.72, 0.66],
    dark = [0.04, 0.03, 0.02];
  // sitting up, facing +z
  q.box(0, 0.16, -0.04, 0.2, 0.3, 0.24, fur);
  q.box(0, 0.14, 0.09, 0.12, 0.24, 0.04, white);
  q.box(0, 0.4, 0.04, 0.19, 0.17, 0.17, fur);
  q.box(0, 0.36, 0.13, 0.09, 0.06, 0.03, white);
  for (const s of [-1, 1]) {
    q.box(0.065 * s, 0.51, 0.04, 0.05, 0.07, 0.04, fur);
    q.box(0.045 * s, 0.42, 0.128, 0.025, 0.025, 0.01, dark);
    q.box(0.055 * s, 0.03, 0.11, 0.06, 0.06, 0.08, white);
  }
  tail.box(0.16, 0, 0, 0.32, 0.05, 0.05, fur);
  tail.box(0.34, 0, 0, 0.06, 0.055, 0.055, white);
  const flick = tail.mesh(litMat());
  flick.position.set(0.06, 0.04, -0.14);
  g.add(q.mesh(litMat()), flick);
  g.position.set(x, 0, z);
  let pats = 0;
  return {
    g,
    step: (t) => (flick.rotation.y = 0.35 + Math.sin(t * 1.7) * 0.45 * (Math.sin(t * 0.37) > 0 ? 1 : 0.15)),
    act: () => {
      G.audio?.hit?.(240, 0.02, 0.5, 'lowpass');
      G.sub(
        '',
        [
          'The cat allows it. Once.',
          'It leans its whole head into your hand, then pretends it did not.',
          'It looks at you, then at the vending machine, then at you.',
          'Purring, about as loud as an idling kei truck.',
        ][pats++ % 4],
        4,
      );
    },
  };
}
