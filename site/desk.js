// Before the flight: an old PC at one in the morning, just off exit 13A. You meet everybody by screen name first.
// Every line waits for you. All fiction.
import { THREE, uni, Batch, litMat, canvasTex, glows, rng } from './common.js';
import { sidePic } from './cars.js';
const ME = 'exit13a',
  W = 640,
  H = 480,
  SCR = { y: 1.13, z: -0.62, w: 0.372, h: 0.279 },
  FONT = '"DotGothic16", monospace',
  HUE = {
    exit13a: '#ffe08a',
    dex_ohio: '#8fd0ff',
    tasha_drops: '#ff9fc8',
    ken13: '#a8f0a0',
    mio: '#ffb27a',
    okabe: '#d8d0ff',
  };
let G,
  t,
  mode,
  page,
  sel,
  shown,
  wipe,
  wipeY,
  cv,
  c,
  tex,
  screen,
  glow,
  plane,
  on,
  dirty,
  rects,
  cam_,
  off,
  stickT,
  asked,
  sound;
const p = (who, ...x) => x.map((text) => ({ who, text })),
  note = (text) => ({ text });
const say = (...l) => {
  page.lines.push(...l.flat());
};

const PAGES = {
  dial: () => ({
    title: 'Connecting...',
    slow: 1.0,
    lines: [
      note('ATDT 5550113'),
      note('ringing'),
      note('...'),
      note('CONNECT 33600'),
      note('Welcome to sideways-talk. 6 people online.'),
    ],
    opts: [{ text: 'Go in', to: 'list' }],
  }),
  list: () => ({
    title: 'sideways-talk BBS',
    lines: [note('Welcome back, exit13a. You have posted 1,204 times.'), note('Last visit: today.')],
    opts: [
      { text: 'so when are you coming         tonight', to: 'plan', hot: 1 },
      { text: 'first post ever, be nice       last year', to: 'first' },
      { text: 'WHOSE IS THE BLACK ONE         sticky', to: 'black' },
      { text: 'post your car (56k warning)', to: 'cars' },
    ],
  }),
  first: () => ({
    title: 'first post ever, be nice',
    lines: [
      p(ME, 'hi. i have never driven any car. how do you hold a slide'),
      p('mio', 'which part are you stuck on?'),
      p(ME, 'all of it'),
      p('mio', 'haha ok. find an empty lot and practice stopping and turning first. ask me anything'),
      p('tasha_drops', 'welcome!! everybody here is really nice'),
    ].flat(),
    opts: [{ text: 'Back to the list', to: 'list' }],
  }),
  black: () => ({
    title: 'WHOSE IS THE BLACK ONE',
    lines: [
      p(
        'tasha_drops',
        'black S-13, three spoke wheels, white pole road. its always parked there. does anybody know whose it is?',
      ),
      p('ken13', 'I knocked once but nobody was home. I love those wheels.'),
      p('dex_ohio', 'no idea but its the nicest one in town'),
      p('mio', 'i want it so bad'),
    ].flat(),
    opts: [{ text: 'Back to the list', to: 'list' }],
  }),
  cars: () => ({
    title: 'post your car (56k warning)',
    pic: 's1',
    slow: 0.7,
    lines: [p('dex_ohio', 'dark green. runs great, just needs paint'), p('ken13', 'and a bumper. and a clutch')].flat(),
    opts: [{ text: 'Back to the list', to: 'list' }],
  }),
  plan: () => ({
    title: 'dex_ohio',
    im: 1,
    lines: [
      p('dex_ohio', 'you up'),
      p(ME, 'its 1 am'),
      p('dex_ohio', 'haha its the afternoon here', 'so are you coming this summer or what'),
    ].flat(),
    opts: ask(),
  }),
  pic: () => ({
    title: 'dex_ohio',
    im: 1,
    lines: [
      p(ME, 'hold on. sending'),
      note('sending me.jpg .......... done'),
      p('dex_ohio', 'got it, took forever to load', 'ok. now i know who to look for'),
      ...route(),
    ].flat(),
    opts: [{ text: 'Look at flights', to: 'fly' }],
  }),
  fly: () => ({
    title: 'cheap-ish flights dot com',
    lines: [
      note('Newark (EWR)  to  Tokyo Narita (NRT)'),
      note('One adult. One bag. One way for now.'),
      note('There goes all your savings.'),
    ],
    opts: [
      {
        text: 'Buy it',
        do: () => {
          G.audio?.coin?.();
          go('sold');
        },
      },
      {
        text: 'Think about it for a minute',
        do: () => {
          say(note('There is one seat left.'));
        },
      },
    ],
  }),
  sold: () => ({
    title: 'cheap-ish flights dot com',
    lines: [
      note('Thank you. Your printer is printing.'),
      p('tasha_drops', 'DID YOU BUY IT??'),
      p(ME, 'i bought it!!'),
      p('ken13', 'YES! bring a jacket, its cold at night'),
      p('tasha_drops', 'AND CEREAL PLEASE'),
      p('mio', 'see you soon!'),
    ].flat(),
    opts: [{ text: 'Turn off the PC', do: () => shut() }],
  }),
};
const route = () =>
  p(
    'dex_ohio',
    'narita. then get on the BUS. ride it to the very last stop',
    'then get off and look for a dark green car',
  );
function ask() {
  const Q = [
    [
      'What would we even do there?',
      'what would we even do',
      p('dex_ohio', 'drive around at night. eat something. drive around some more', 'its the best'),
    ],
    [
      "I don't have a car",
      "i don't have a car",
      [...p('ken13', 'my boss has an old Silvia he wants to sell. its cheap'), ...p('dex_ohio', 'see? problem solved')],
    ],
    [
      "I've never met any of you",
      "i've never actually met any of you",
      [
        ...p('dex_ohio', 'dude we talk every day'),
        ...p('tasha_drops', 'we already know you!! just come'),
        ...p('dex_ohio', 'you can stay with us'),
      ],
    ],
  ];
  return [
    ...Q.filter((q, i) => !asked[i]).map((q) => ({
      text: q[0],
      do: () => {
        asked[Q.indexOf(q)] = 1;
        say(p(ME, q[1]), q[2]);
        page.opts = ask();
      },
    })),
    {
      text: "Ok. I'm in",
      hot: 1,
      do: () => {
        say(p(ME, 'ok. im in'), p('dex_ohio', '!!!!!!', 'send a picture so i know who to look for at the gate'));
        page.opts = [
          {
            text: 'Send a picture (make your character)',
            do: () => {
              off = 'maker';
              t = 0;
            },
          },
          {
            text: "You'll know. I'll be the tired one",
            do: () => {
              say(p(ME, "you'll know. i'll be the tired one"), p('dex_ohio', 'haha fine'), route());
              page.opts = [{ text: 'Look at flights', to: 'fly' }];
            },
          },
        ];
      },
    },
  ];
}
function go(id) {
  page = PAGES[id]();
  page.id = id;
  page.lines = page.lines.flat();
  sel = 0;
  shown = page.lines.length ? 1 : 0;
  wipe = 0;
  wipeY = 0;
  dirty = true;
  G.audio?.tick?.();
}
function shut() {
  mode = 'off';
  t = 0;
  on = -1;
  G.audio?.clunk?.();
  G.catchItem('desk');
}
const ready = () => shown >= page.lines.length;
function next() {
  if (wipe < 1) {
    wipe = 1;
    return;
  }
  if (!ready()) {
    shown++;
    wipe = 0;
    dirty = true;
    G.audio?.key?.();
    return;
  }
  const o = page.opts[sel];
  if (!o) return;
  if (o.to) go(o.to);
  else {
    const n = page.lines.length;
    o.do?.();
    sel = 0;
    if (mode === 'pc' && page.lines.length > n) {
      shown = Math.min(page.lines.length, n + 1);
      wipe = 0;
    }
    dirty = true;
    G.audio?.key?.();
  }
}
function pick(d) {
  if (!ready() || !page.opts.length) return;
  sel = (sel + d + page.opts.length) % page.opts.length;
  dirty = true;
  G.audio?.tick?.();
}

function wrap(s, w) {
  const out = [];
  let l = '';
  for (const q of s.split(' ')) {
    if (l && c.measureText(l + ' ' + q).width > w) {
      out.push(l);
      l = q;
    } else l = l ? l + ' ' + q : q;
  }
  out.push(l);
  return out;
}
function paint() {
  dirty = false;
  rects = [];
  c.fillStyle = '#17606a';
  c.fillRect(0, 0, W, H);
  c.textBaseline = 'alphabetic';
  const box = (x, y, w, h, col = '#c3c0b6') => {
    c.fillStyle = '#f4f2ea';
    c.fillRect(x, y, w, h);
    c.fillStyle = '#4c4a46';
    c.fillRect(x + 2, y + 2, w - 2, h - 2);
    c.fillStyle = col;
    c.fillRect(x + 2, y + 2, w - 4, h - 4);
  };
  box(0, H - 34, W, 36);
  box(6, H - 30, 92, 26);
  c.fillStyle = '#111';
  c.font = `20px ${FONT}`;
  c.fillText('Begin', 26, H - 11);
  box(W - 96, H - 30, 90, 26);
  c.fillStyle = '#111';
  c.fillText('1:12 AM', W - 86, H - 11);
  box(14, 10, W - 28, H - 54);
  const g = c.createLinearGradient(20, 0, W, 0);
  g.addColorStop(0, page.im ? '#7a2a5c' : '#1c2f7c');
  g.addColorStop(1, page.im ? '#c67aa0' : '#6d93cf');
  c.fillStyle = g;
  c.fillRect(20, 16, W - 40, 30);
  c.fillStyle = '#fff';
  c.font = `22px ${FONT}`;
  c.fillText(page.title, 30, 39);
  box(W - 52, 19, 26, 24);
  c.fillStyle = '#111';
  c.fillText('x', W - 45, 38);
  c.fillStyle = '#0a1226';
  c.fillRect(20, 50, W - 40, H - 100);
  const X = 34,
    FULL = W - 72,
    opts = ready() ? page.opts : [],
    oh = opts.length ? opts.length * 32 + 14 : 0,
    y0 = 60,
    y1 = H - 56 - oh;
  c.font = `23px ${FONT}`;
  const rows = [];
  if (page.pic) rows.push({ pic: page.pic, h: 142 });
  for (const l of page.lines.slice(0, shown)) {
    if (l.who) rows.push({ who: l.who, h: 24 });
    for (const q of wrap(l.text, FULL - (l.who ? 18 : 0))) rows.push({ q, in: l.who ? 18 : 0, h: 27, dim: !l.who });
    rows.push({ h: 7 });
  }
  let tot = rows.reduce((a, r) => a + r.h, 0),
    y = y0;
  const last = rows.length - 1;
  while (tot > y1 - y0 && rows.length) {
    const r = rows.shift();
    tot -= r.h;
    if (rows[0] && !rows[0].who && rows[0].h !== 27 && !rows[0].pic) {
      tot -= rows.shift().h;
    }
  }
  const L = page.lines[shown - 1],
    nl = L ? wrap(L.text, FULL - (L.who ? 18 : 0)).length * 27 + (L.who ? 31 : 7) : 0;
  wipeY = shown > 1 ? y0 + tot - nl : 50;
  for (const r of rows) {
    if (r.pic) {
      c.fillStyle = '#39424e';
      c.fillRect(X, y, 330, 134);
      c.fillStyle = '#1c1f26';
      c.fillRect(X, y + 104, 330, 30);
      c.save();
      c.translate(X, y);
      sidePic(c, r.pic, 330, 134);
      c.restore();
      c.font = `23px ${FONT}`;
    } else if (r.who) {
      c.font = `20px ${FONT}`;
      c.fillStyle = HUE[r.who] || '#fff';
      c.fillText(r.who, X, y + 19);
      c.font = `23px ${FONT}`;
    } else if (r.q != null) {
      c.fillStyle = r.dim ? '#9fc6b8' : '#eaf0ff';
      c.fillText(r.q, X + r.in, y + 21);
    }
    y += r.h;
  }
  opts.forEach((o, i) => {
    const yy = H - 56 - oh + 8 + i * 32;
    rects.push([20, yy, W - 20, yy + 32]);
    if (i === sel) {
      c.fillStyle = '#ff9238';
      c.fillRect(24, yy, W - 48, 30);
    }
    c.fillStyle = i === sel ? '#1c0d02' : o.hot ? '#ffd48a' : '#cfd8ee';
    c.fillText(o.text, X, yy + 23);
  });
  tex.needsUpdate = true;
}
export const desk = {
  id: 'desk',
  view: [0, 46, -24, 24, 0, 0],
  backdrop: true,
  world: new THREE.Scene(),
  inner: new THREE.Scene(),
  closing: false,
  done: false,
  noLean: true,
  arrows: true,
  dpad: true,
  leftStick: true,
  skip: true,
  eLabel: 'Enter',
  quick: 1.1,
  build(g) {
    G = g;
    cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    c = cv.getContext('2d');
    tex = new THREE.CanvasTexture(cv);
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.NoColorSpace;
    const w = this.world,
      q = new Batch(),
      r = rng(13),
      beige = [0.42, 0.38, 0.29],
      wood = [0.17, 0.09, 0.045],
      blk = [0.02, 0.02, 0.022],
      pic = (d, x, y, z, a, b, ry = 0, rz = 0) => {
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(a, b),
          new THREE.ShaderMaterial({
            uniforms: { ...litMat().uniforms, uT: { value: d } },
            side: THREE.DoubleSide,
            vertexShader: litMat()
              .vertexShader.replace('attribute vec3 color; attribute float aEmi;', 'varying vec2 vU;')
              .replace('vC = color; vP = position; vE = aEmi;', 'vU = uv; vC = vec3(0.0); vP = position; vE = 0.0;'),
            fragmentShader: litMat()
              .fragmentShader.replace('void main(){', 'varying vec2 vU; uniform sampler2D uT; void main(){')
              .replace('vec3 base = mix(vC,', 'vec3 tx = pow(texture2D(uT, vU).rgb, vec3(2.2)); vec3 base = mix(tx,'),
          }),
        );
        m.position.set(x, y, z);
        m.rotation.set(0, ry, rz);
        w.add(m);
      };
    // walls, carpet, desk
    q.box(0, 1.4, -1.16, 5, 2.8, 0.06, [0.16, 0.19, 0.25]);
    q.box(-1.93, 0.45, 0.3, 0.06, 0.9, 3, [0.16, 0.19, 0.25]);
    q.box(-1.93, 2.5, 0.3, 0.06, 0.7, 3, [0.16, 0.19, 0.25]);
    q.box(-1.93, 1.5, -0.98, 0.06, 1.3, 0.36, [0.16, 0.19, 0.25]);
    q.box(-1.93, 1.5, 1.1, 0.06, 1.3, 1.4, [0.16, 0.19, 0.25]);
    q.box(2.1, 1.4, 0.3, 0.06, 2.8, 3, [0.16, 0.19, 0.25]);
    q.box(0, 0, 0.3, 5, 0.02, 3.2, [0.12, 0.1, 0.09]);
    q.box(0, 2.8, 0.3, 5, 0.04, 3.2, [0.22, 0.22, 0.22]);
    q.box(0.1, 0.74, -0.72, 2.3, 0.045, 0.82, wood);
    for (const x of [-1.0, 1.2]) q.box(x, 0.36, -0.72, 0.05, 0.72, 0.78, wood);
    q.box(0.1, 1.74, -1.02, 1.9, 0.035, 0.24, wood);
    // the monitor: a deep beige box with a bulge behind
    {
      const y = SCR.y,
        z = SCR.z;
      for (const [dx, dy, a, b] of [
        [0, 0.168, 0.47, 0.05],
        [0, -0.178, 0.47, 0.07],
        [-0.213, 0, 0.045, 0.32],
        [0.213, 0, 0.045, 0.32],
      ])
        q.box(dx, y + dy, z - 0.01, a, b, 0.07, beige);
      q.box(0, y - 0.005, z - 0.12, 0.45, 0.38, 0.17, beige);
      q.box(0, y - 0.005, z - 0.28, 0.32, 0.28, 0.18, [0.36, 0.32, 0.25]);
      q.box(0, 0.86, z - 0.1, 0.14, 0.1, 0.14, beige);
      q.box(0, 0.79, z - 0.08, 0.3, 0.045, 0.28, beige);
      q.box(0.17, y - 0.185, z + 0.028, 0.03, 0.014, 0.01, [0.3, 1, 0.4], 1.4);
      q.box(0.12, y - 0.185, z + 0.028, 0.025, 0.02, 0.012, [0.3, 0.27, 0.2]);
      for (const [a, b] of [
        [-0.18, 0.205],
        [-0.12, 0.205],
      ])
        q.box(
          a,
          y + b,
          z - 0.05,
          0.03,
          0.035,
          0.03,
          [
            [0.6, 0.45, 0.05],
            [0.5, 0.06, 0.05],
          ][a > -0.15 ? 1 : 0],
        );
    }
    // tower, speakers, keys, mouse, mug, cans, discs, a phone and its cord
    q.box(0.56, 0.99, -0.72, 0.2, 0.44, 0.42, beige);
    q.box(0.56, 1.14, -0.505, 0.15, 0.035, 0.01, [0.34, 0.3, 0.23]);
    q.box(0.56, 1.085, -0.505, 0.15, 0.035, 0.01, [0.34, 0.3, 0.23]);
    q.box(0.6, 0.98, -0.505, 0.05, 0.04, 0.01, [0.3, 0.27, 0.2]);
    q.box(0.5, 0.93, -0.505, 0.012, 0.008, 0.012, [0.3, 1, 0.4], 1.5);
    q.box(0.53, 0.93, -0.505, 0.012, 0.008, 0.012, [1, 0.5, 0.1], 1.2);
    for (const x of [-0.36, 0.36]) {
      q.box(x, 0.88, -0.6, 0.1, 0.22, 0.12, beige);
      q.add(
        new THREE.CylinderGeometry(0.035, 0.035, 0.012, 14),
        new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(x, 0.92, -0.538),
        blk,
      );
    }
    q.box(0, 0.775, -0.4, 0.46, 0.022, 0.16, beige);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 14; j++)
        q.box(-0.205 + j * 0.0315, 0.792, -0.455 + i * 0.033, 0.026, 0.014, 0.026, [0.52, 0.49, 0.4]);
    q.box(0.34, 0.767, -0.4, 0.2, 0.006, 0.17, [0.05, 0.1, 0.2]);
    q.box(0.34, 0.782, -0.4, 0.055, 0.03, 0.09, beige);
    q.add(
      new THREE.CylinderGeometry(0.038, 0.034, 0.09, 14),
      new THREE.Matrix4().setPosition(-0.48, 0.81, -0.44),
      [0.45, 0.1, 0.06],
    );
    for (const [x, z] of [
      [-0.62, -0.62],
      [-0.56, -0.74],
      [-0.7, -0.72],
    ])
      q.add(
        new THREE.CylinderGeometry(0.031, 0.031, 0.12, 12),
        new THREE.Matrix4().setPosition(x, 0.825, z),
        [0.08, 0.3, 0.16],
      );
    for (let i = 0; i < 7; i++)
      q.box(
        -0.92 + (i % 2) * 0.01,
        0.772 + i * 0.011,
        -0.52,
        0.14,
        0.01,
        0.125,
        [
          [0.5, 0.1, 0.1],
          [0.1, 0.2, 0.5],
          [0.5, 0.5, 0.48],
          [0.05, 0.05, 0.05],
        ][i % 4],
      );
    q.box(0.92, 0.8, -0.62, 0.17, 0.05, 0.2, [0.45, 0.43, 0.38]);
    q.box(0.92, 0.845, -0.62, 0.05, 0.035, 0.21, [0.45, 0.43, 0.38]);
    for (let i = 0; i < 9; i++)
      q.box(
        -0.72 + i * 0.075 + r() * 0.01,
        1.86 + r() * 0.012,
        -1.0,
        0.05 + r() * 0.015,
        0.2 + r() * 0.05,
        0.16,
        [
          [0.4, 0.06, 0.05],
          [0.06, 0.14, 0.35],
          [0.45, 0.38, 0.08],
          [0.08, 0.25, 0.12],
          [0.3, 0.3, 0.3],
        ][i % 5],
      );
    // a model car on the shelf, badly glued
    q.box(0.35, 1.785, -1.0, 0.26, 0.035, 0.11, [0.02, 0.1, 0.05]);
    q.box(0.36, 1.815, -1.0, 0.13, 0.035, 0.095, blk);
    for (const x of [0.27, 0.43])
      for (const z of [-1.05, -0.95])
        q.add(
          new THREE.CylinderGeometry(0.02, 0.02, 0.015, 10),
          new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(x, 1.775, z),
          blk,
        );
    q.box(0.78, 1.83, -1.0, 0.09, 0.15, 0.09, [0.45, 0.33, 0.06]);
    // a bag by the bed, half packed; a lamp
    q.box(1.45, 0.24, 0.0, 0.34, 0.46, 0.66, [0.05, 0.1, 0.22]);
    q.box(1.45, 0.51, 0.0, 0.05, 0.08, 0.26, blk);
    q.box(1.45, 0.6, -0.02, 0.2, 0.27, 0.09, [0.55, 0.3, 0.04]);
    q.box(-1.55, 0.3, 0.95, 0.75, 0.5, 1.6, [0.1, 0.14, 0.28]);
    q.box(-1.55, 0.6, 0.4, 0.5, 0.12, 0.36, [0.45, 0.44, 0.42]);
    // the window, with the turnpike and the tank farm in it
    q.box(-1.93, 1.52, -0.8, 0.09, 1.34, 0.05, [0.5, 0.49, 0.46]);
    q.box(-1.93, 1.52, 0.4, 0.09, 1.34, 0.05, [0.5, 0.49, 0.46]);
    q.box(-1.93, 0.87, -0.2, 0.12, 0.05, 1.3, [0.5, 0.49, 0.46]);
    q.box(-1.93, 2.17, -0.2, 0.09, 0.05, 1.3, [0.5, 0.49, 0.46]);
    q.box(-1.93, 1.52, -0.2, 0.06, 0.04, 1.2, [0.5, 0.49, 0.46]);
    q.box(-1.93, 1.52, -0.2, 0.06, 1.3, 0.03, [0.5, 0.49, 0.46]);
    const G2 = [],
      far = [0.012, 0.012, 0.016];
    for (let i = 0; i < 16; i++) {
      const z = -150 + i * 17,
        h = 5 + r() * 7;
      q.add(
        new THREE.CylinderGeometry(6, 6, h, 14),
        new THREE.Matrix4().setPosition(-190 - r() * 40, h / 2 - 8, z),
        [0.05, 0.05, 0.055],
      );
      if (i % 3 === 0) {
        q.box(-240, 18, z, 1.6, 52, 1.6, far);
        for (let k = 0; k < 5; k++) G2.push({ p: [-239, -2 + k * 10, z + (k % 2) * 3], c: [1.2, 0.8, 0.35], s: 4 });
        G2.push({ p: [-238, 46, z], c: [1.6, 0.1, 0.06], s: 9, b: 0.5, o: r() });
      }
    }
    G2.push({ p: [-239, 48, -40], c: [2.4, 1.1, 0.2], s: 26 });
    for (let i = 0; i < 26; i++)
      G2.push({ p: [-120, -5 + (i % 2) * 0.5, -170 + i * 13], c: i % 2 ? [1.3, 1.1, 0.7] : [0.8, 0.05, 0.04], s: 3.4 });
    for (let i = 0; i < 14; i++) G2.push({ p: [-128, 3, -170 + i * 25], c: [1.5, 0.8, 0.3], s: 7 });
    q.quad([-600, -8, 500], [-4, -8, 500], [-4, -8, -500], [-600, -8, -500], [0.02, 0.018, 0.02]);
    // plastic stars that hold a little light
    for (let i = 0; i < 34; i++)
      q.box(-1.6 + r() * 3.4, 2.775, -1 + r() * 2.2, 0.03, 0.006, 0.03, [0.45, 0.9, 0.5], 0.16);
    w.add(q.mesh(litMat()), glows(G2, 0.0005));
    plane = glows(
      [
        { p: [0, 0, 0], c: [2.2, 2.1, 1.9], s: 6 },
        { p: [0, 0, 3], c: [1.8, 0.1, 0.05], s: 4, b: 0.5 },
        { p: [0, 0, -3], c: [0.1, 1.4, 0.3], s: 4, b: 0.5, o: 0.5 },
      ],
      0.0004,
    );
    w.add(plane);
    pic(
      canvasTex(300, 420, (a, x, y, _tk = 1) => {
        a.fillStyle = '#d8482a';
        a.fillRect(0, 0, x, y);
        a.fillStyle = '#ffd9a0';
        a.beginPath();
        a.arc(x / 2, 150, 84, 0, 7);
        a.fill();
        a.fillStyle = '#e8e2d2';
        a.fillRect(16, 236, x - 32, 104);
        a.save();
        a.translate(16, 232);
        sidePic(a, 's3', x - 32, 104);
        a.restore();
        a.fillStyle = '#fff';
        a.font = '900 62px "Noto Sans JP", sans-serif';
        a.textAlign = 'center';
        a.fillText('横滑り', x / 2, 400);

        if (_tk >= 2) {
          a.save();
          a.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
          a.strokeStyle = 'rgba(255,255,255,0.18)';
          a.lineWidth = 1.5;
          a.strokeRect(1.5, 1.5, x - 3, y - 3);
          a.strokeStyle = 'rgba(20,16,10,0.18)';
          a.lineWidth = 1;
          a.strokeRect(3.5, 3.5, x - 7, y - 7);
          const _g = a.createLinearGradient(0, 0, 0, y);
          _g.addColorStop(0, 'rgba(255,250,238,0.08)');
          _g.addColorStop(0.5, 'rgba(0,0,0,0)');
          _g.addColorStop(1, 'rgba(30,22,12,0.12)');
          a.fillStyle = _g;
          a.fillRect(0, 0, x, y);
          a.restore();
        }
      }),
      -0.92,
      1.42,
      -1.12,
      0.42,
      0.59,
      0,
      0.02,
    );
    pic(
      canvasTex(420, 280, (a, x, y, _tk = 1) => {
        a.fillStyle = '#e9e2cc';
        a.fillRect(0, 0, x, y);
        a.fillStyle = '#8fb8c8';
        a.fillRect(10, 10, x - 20, y - 20);
        a.fillStyle = '#dcd6b4';
        a.beginPath();
        a.moveTo(250, 20);
        a.quadraticCurveTo(320, 60, 270, 120);
        a.quadraticCurveTo(250, 180, 180, 210);
        a.lineTo(90, 246);
        a.lineTo(80, 226);
        a.quadraticCurveTo(190, 180, 220, 120);
        a.quadraticCurveTo(235, 60, 250, 20);
        a.fill();
        a.fillStyle = '#c8241c';
        for (const [m, n] of [
          [262, 44],
          [222, 178],
          [206, 192],
        ]) {
          a.beginPath();
          a.arc(m, n, 7, 0, 7);
          a.fill();
        }
        a.strokeStyle = '#c8241c';
        a.lineWidth = 3;
        a.beginPath();
        a.moveTo(222, 178);
        a.lineTo(262, 44);
        a.stroke();

        if (_tk >= 2) {
          a.save();
          a.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
          a.strokeStyle = 'rgba(255,255,255,0.18)';
          a.lineWidth = 1.5;
          a.strokeRect(1.5, 1.5, x - 3, y - 3);
          a.strokeStyle = 'rgba(20,16,10,0.18)';
          a.lineWidth = 1;
          a.strokeRect(3.5, 3.5, x - 7, y - 7);
          const _g = a.createLinearGradient(0, 0, 0, y);
          _g.addColorStop(0, 'rgba(255,250,238,0.08)');
          _g.addColorStop(0.5, 'rgba(0,0,0,0)');
          _g.addColorStop(1, 'rgba(30,22,12,0.12)');
          a.fillStyle = _g;
          a.fillRect(0, 0, x, y);
          a.restore();
        }
      }),
      0.86,
      1.42,
      -1.12,
      0.5,
      0.34,
      0,
      -0.03,
    );
    screen = new THREE.Mesh(
      new THREE.PlaneGeometry(SCR.w, SCR.h),
      new THREE.ShaderMaterial({
        uniforms: { ...uni, uT: { value: tex }, uOn: { value: 0 }, uW: { value: 1 }, uY: { value: 0 } },
        vertexShader:
          'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec2 vU; uniform sampler2D uT; uniform float uOn, uW, uY, uTime; void main(){ vec2 e = vU * 2.0 - 1.0; vec2 k = e * (1.0 + dot(e.yx, e.yx) * vec2(0.012, 0.016)); float o = clamp(uOn, 0.0, 1.0); vec2 u = k / vec2(mix(0.02, 1.0, smoothstep(0.25, 0.7, o)), mix(0.004, 1.0, smoothstep(0.5, 1.0, o))) * 0.5 + 0.5;
        vec3 base = vec3(0.006, 0.007, 0.008) + 0.012 * pow(max(0.0, 1.0 - length(e - vec2(-0.6, 0.7))), 2.0); if (max(abs(k.x), abs(k.y)) > 1.0 || u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0 || o <= 0.0) { gl_FragColor = vec4(base, 1.0); return; }
        vec3 a = pow(texture2D(uT, u).rgb, vec3(2.2)); float y = 1.0 - u.y, lim = mix(uY, 1.0, uW); if (y > lim && uW < 1.0) a = pow(vec3(0.04, 0.07, 0.15), vec3(1.6)); if (abs(y - lim) < 0.004 && uW < 1.0) a += 0.10; a *= 0.90 + 0.10 * sin(u.y * 480.0 * 3.14159); a *= 0.96 + 0.04 * sin(uTime * 7.0 + u.y * 5.0); a = mix(vec3(1.6), a, smoothstep(0.8, 1.0, o)); gl_FragColor = vec4(base + a * 0.95, 1.0); }`,
      }),
    );
    screen.position.set(0, SCR.y, SCR.z + 0.022);
    w.add(screen);
  },
  enter() {
    uni.uMode.value = 1;
  },
  leave() {
    this.hush();
  },
  hush() {},
  idle() {},
  start(g, o) {
    G = g;
    this.closing = this.done = false;
    this.next = null;
    t = 0;
    stickT = 0;
    off = null;
    cam_ = 0;
    asked ||= [];
    G.foot = false;
    if (o?.in) {
      mode = 'pc';
      on = 1;
      cam_ = 1;
      go('pic');
    } else {
      mode = 'dark';
      on = 0;
      asked = [];
      page = null;
      sound = 0;
    }
  },
  skipTo() {
    this.next = { step: 0 };
  },
  key(k) {
    if (this.closing) return;
    const e = k === 'use' || k === 'Enter' || k === ' ' || k === 'click';
    if (mode === 'dark' && e && t > 0.5) {
      mode = 'pc';
      t = 0;
      on = 0.01;
      G.audio?.clunk?.();
      go('dial');
      G.audio?.modem?.();
      return;
    }
    if (mode === 'pc' && !off && on >= 1) {
      if (e) next();
      else if (k === 'ArrowUp' || k === 'w') pick(-1);
      else if (k === 'ArrowDown' || k === 's') pick(1);
      else if (k === 'back' && ['first', 'black', 'cars'].includes(page.id)) go('list');
    }
    if (mode === 'off' && e && t > 2) t = Math.max(t, 9.5);
  },
  tap() {
    if (mode === 'pc' && ready() && !off && on >= 1) {
      const r = new THREE.Raycaster();
      r.setFromCamera(new THREE.Vector2(G.point[0] * 2 - 1, 1 - G.point[1] * 2), G.cam);
      const h = r.intersectObject(screen)[0];
      if (h) {
        const x = h.uv.x * W,
          y = (1 - h.uv.y) * H,
          i = rects.findIndex((q) => x > q[0] && x < q[2] && y > q[1] && y < q[3]);
        if (i >= 0) {
          sel = i;
          dirty = true;
          next();
        } else if (wipe < 1) wipe = 1;
        return;
      }
    }
    this.key('use');
  },
  frame(g, dt, st) {
    t += dt;
    const { cam, look, clamp, mix } = g,
      live = st === 'ride',
      ease = (x) => {
        x = clamp(x, 0, 1);
        return x * x * (3 - 2 * x);
      };
    if (mode === 'pc') {
      on = Math.min(1, on + dt * 0.9);
      cam_ = Math.min(1, cam_ + dt * 0.45);
      if (on >= 1) wipe = Math.min(1, wipe + dt * (page.slow ? 1.1 : 2.6));
      if (page.slow && !ready() && wipe >= 1 && t > page.slow) {
        t = 0;
        if (page.id === 'dial') next();
      }
      const y = g.stick[1];
      if (Math.abs(y) > 0.55) {
        if (g.now > stickT) {
          pick(Math.sign(y));
          stickT = g.now + 0.28;
        }
      } else stickT = 0;
    } else if (mode === 'off') on = Math.max(0, 1 - t * 2.4);
    if (mode === 'pc' && live && !off) {
      g.prompt(
        'use',
        on < 1 ? '' : !ready() || wipe < 1 ? 'Read on' : page.opts[sel]?.to || page.opts.length > 1 ? 'Choose' : 'Ok',
      );
    } else if (mode === 'dark' && live) g.prompt(t > 1.2 ? 'use' : '', t > 1.2 ? 'Turn it on' : '');
    else g.prompt();
    if (mode === 'dark' && !sound && t > 0.8 && live) {
      sound = 1;
      g.say('ニュージャージー', 'New Jersey, just off exit 13A. One in the morning');
    }
    if (page?.id === 'dial' && sound === 1 && shown > 2) {
      sound = 2;
      g.sub('Downstairs', 'Are you on the INTERNET? I need the phone!');
    }
    if (page && dirty) paint();
    const U = screen.material.uniforms;
    U.uOn.value = mode === 'dark' ? 0 : on;
    U.uW.value = wipe ?? 1;
    U.uY.value = (wipeY || 0) / H;
    // sit down to the screen, then lean back and look out of the window
    const k = ease(cam_),
      a = Math.max(0.4, cam.aspect),
      fov = 48,
      tan = Math.tan((fov * Math.PI) / 360),
      d = Math.max(SCR.h / 0.8 / 2 / tan, SCR.w / 0.96 / 2 / tan / a),
      w2 = mode === 'off' ? ease((t - 1.2) / 2.6) : 0;
    cam.up.set(0, 1, 0);
    cam.fov = fov * (a < 1 ? 1.15 : 1);
    const px = mix(mix(0.34, 0, k), -0.35, w2),
      py = mix(mix(1.36, SCR.y - 0.012, k), 1.42, w2),
      pz = mix(mix(0.62, SCR.z + 0.022 + d, k), 0.18, w2);
    cam.position.set(px + look.yaw * 0.0006, py + look.pitch * 0.0005, pz);
    const tx = mix(0, -3.4, w2),
      ty = mix(SCR.y - 0.012 + (1 - k) * 0.02, 1.62, w2),
      tz = mix(SCR.z, -0.55, w2);
    cam.lookAt(tx + look.yaw * 0.001 * (1 + 3 * (1 - k)), ty, tz);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const s = clamp((t - 2.5) / 9, 0, 1);
    plane.visible = mode === 'off';
    plane.position.set(-210, 46 + s * 74, 70 - s * 250);
    uni.uDens.value = 0.0012;
    uni.uFog.value.setRGB(0.045, 0.03, 0.03);
    uni.uAmb.value.setRGB(0.075, 0.076, 0.095);
    uni.uSC.value.set(0, 0, 0);
    for (let i = 0; i < 4; i++) uni.uHC.value[i].set(0, 0, 0);
    for (let i = 0; i < 8; i++) uni.uLC.value[i].set(0, 0, 0);
    const b = mode === 'dark' ? 0 : on * (0.92 + Math.random() * 0.03);
    uni.uLP.value[0].set(0, 1.15, -0.2, 0.55);
    uni.uLC.value[0].set(0.34 * b, 0.46 * b, 0.72 * b);
    uni.uLP.value[1].set(-1.75, 1.6, -0.2, 0.9);
    uni.uLC.value[1].set(0.2, 0.115, 0.055);
    if (live)
      g.audio?.drive({
        rpm: 850,
        load: 0,
        engine: 0,
        v: mode === 'pc' ? 3 : 0,
        open: 0.02,
        radio: mode === 'off' ? 0.2 : 0.35,
        inside: 0.4,
        jet: mode === 'off' ? 0.1 * Math.exp(-(((t - 7) / 3) ** 2)) : 0,
      });
    if (off === 'maker' && t > 0.1) {
      this.next = { step: 12, o: { back: 17 } };
      this.done = true;
    }
    if (mode === 'off') {
      if (t > 3 && sound !== 3) {
        sound = 3;
        g.sub('', 'Bags are packed. Time to go.', 3.6);
      }
      if (t > 9.5) this.closing = true;
      if (t > 10.7) {
        this.next = { step: 0 };
        this.done = true;
      }
    }
  },
  end: () => ({ title: '', text: '' }),
  go(g, to, o) {
    if (o?.page) {
      mode = 'pc';
      on = 1;
      cam_ = 1;
      go(o.page);
      shown = o.shown ?? page.lines.length;
      wipe = 1;
      dirty = true;
    }
    if (o?.off) shut();
    t = to;
  },
  info: () => ({ t, mode, page: page?.id, shown, sel, opts: page?.opts.map((q) => q.text) }),
};
