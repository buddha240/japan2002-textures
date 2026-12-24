// Daikoku: the parking area out on the bay, tucked inside its own loops of highway. A small version of it.
// Nothing to win. Walk around, look at cars, talk, get something warm. At some point the loudspeaker asks everybody to go home, very politely.
import { windows } from './fronts.js';
import { THREE, uni, Batch, litMat, signMat, glows, canvasTex, rng, sodium } from './common.js';
import { picker, board, skyDome, vendTex } from './land.js';
import { ferris } from './world.js';
import { haze } from './air.js';
import { makeCar, ownCar, TYPES, meetLook } from './cars.js';
import { makePerson, extra } from './people.js';
import { walk, face } from './walk.js';
import { DISCS, get, own } from './discs.js';
import { buildIsland, makeDrag, DRAG } from './island.js';
import { police } from './city.js';
import { tune } from './parts.js';
import { GOODS, MACHINE, icon } from './goods.js';
const X = 62,
  Z0 = -34,
  Z1 = 96,
  SEA = -16,
  RAMP = { x: 104, z: 4, r: 40 },
  MINE = [-14, 24],
  M = new THREE.Matrix4();
let G,
  W,
  L,
  pick,
  t,
  b,
  me,
  meKey,
  cur,
  out,
  outTo,
  cars,
  cast,
  cruisers,
  stars,
  flags,
  walls,
  siren,
  leaving,
  sit,
  island,
  posts,
  drag,
  cops,
  night;
const S = () => G.save,
  say = (who, ...x) => x.map((text) => ({ who, text }));
// the loops: where a car on them is, and which way it points
const deckY = (a) => 1.5 + 9 * (0.5 + 0.5 * Math.sin(a * 0.5 + 0.6)),
  RUNS = [
    (q) => {
      const a = q * Math.PI * 4;
      return [RAMP.x + Math.cos(a) * (RAMP.r - q * 7), 0.5 + q * 13, RAMP.z + Math.sin(a) * (RAMP.r - q * 7)];
    },
    (q) => [-420 + q * 840, 14 + Math.sin(q * 3.1) * 3, -92 - Math.sin(q * 3.1) * 14],
    (q) => [420 - q * 840, 14 + Math.sin((1 - q) * 3.1) * 3, -99 - Math.sin((1 - q) * 3.1) * 14],
  ];
// the show. [kind, colour, x, z, heading, note]
const SHOW = [
  ['s1', [0.42, 0.42, 0.44], -34, -10, 0.1],
  ['s2', [0.35, 0.03, 0.03], -29, -10, 0.05],
  ['s3', [0.05, 0.1, 0.3], -24, -10, 0],
  ['curvy', [0.5, 0.42, 0.04], -14, -10, 0],
  ['curvy', [0.03, 0.03, 0.035], -9, -10, 0.04],
  ['rx', [0.5, 0.5, 0.48], -4, -10, -0.03],
  ['rounds', [0.04, 0.05, 0.14], 6, -10, 0],
  ['gt', [0.3, 0.31, 0.33], 11, -10, 0.03],
  ['gt', [0.09, 0.03, 0.16], 16, -10, 0],
  ['sedan', [0.55, 0.54, 0.5], 26, -10, 0],
  ['sd', [0.03, 0.03, 0.035], 31, -10, 0.02],
  ['sedan', [0.1, 0.13, 0.12], 36, -10, 0],
  ['wagon', [0.45, 0.44, 0.4], -34, 8, Math.PI],
  ['wagon', [0.03, 0.03, 0.035], -29, 8, Math.PI],
  ['kei', [0.55, 0.1, 0.25], -24, 8, Math.PI],
  ['cv', [0.45, 0.03, 0.03], -4, 8, Math.PI],
  ['cv', [0.1, 0.28, 0.12], 1, 8, Math.PI],
  ['slim', [0.5, 0.5, 0.47], 11, 8, Math.PI],
  ['wg', [0.12, 0.2, 0.3], 16, 8, Math.PI],
  ['kb', [0.6, 0.38, 0.05], 21, 8, Math.PI],
  ['comet', [0.36, 0.37, 0.38], 21, -10, 0],
];
// who's there. [name, look, x, z, heading, lines]
const WHO = [
  [
    'Yellow car man',
    5,
    -14.2,
    -6.4,
    3.0,
    () =>
      say(
        'Yellow car man',
        '写真？ どうぞどうぞ。\n"You want a picture? Go ahead!"',
        'I just finished it last week. It took me three years.',
      ),
  ],
  ['Van guy', 8, -31.4, 4.2, 0.2, van],
  [
    'Office worker',
    11,
    11.4,
    -6.2,
    3.3,
    () => say('Office worker', "I came straight from work. I've got to be back there at nine, but it's worth it."),
  ],
  [
    'Three friends',
    2,
    -1.0,
    4.6,
    0.6,
    () => say('Three friends', 'We drove up from Shizuoka! There are so many cars here tonight.'),
  ],
  ['Quiet woman', 7, 30.6, -6.0, 3.2, () => say('Quiet woman', "Is that your car over there? It's really nice.")],
  [
    'Old hand',
    14,
    5.0,
    -5.8,
    2.7,
    () => say('Old hand', 'You drove here all the way from up north? Wow!', 'Here, have a coffee. You must be tired.'),
  ],
  [
    'Truck driver',
    10,
    44.0,
    -20.0,
    2.2,
    () =>
      say(
        'Truck driver',
        "I'm just taking a break. I always end up looking at the cars.",
        'That purple one is awesome.',
      ),
  ],
  [
    'Camera guy',
    13,
    -20.0,
    0.6,
    0.9,
    () => [
      {
        who: 'Camera guy',
        text: "Hi! I take pictures for a car magazine. Which one's yours?",
        choices: [
          {
            text: 'The one over there',
            then: () => {
              flags.photo = 1;
              G.audio?.tick();
              return say('Camera guy', 'Oh, nice! Do you mind if I take a few pictures?');
            },
          },
          { text: "I'm just looking around", then: say('Camera guy', "Me too! It's a great night for it.") },
        ],
      },
    ],
  ],
];
function van() {
  if (own(S(), 'bay')) return say('Van guy', 'It has ten speakers in it. Want to hear it louder?');
  return [
    ...say('Van guy', 'Do you like this song? A friend of mine made it.'),
    {
      who: 'Van guy',
      text: 'I can make you a copy if you want.',
      choices: [
        {
          text: 'Yes, please!',
          do: () => {
            get(G, 'bay');
            G.sub('', `He hands you a MiniDisc: "${DISCS.bay.name}".`, 5);
          },
        },
        { text: 'Maybe next time', then: say('Van guy', 'Sure, just come find me.') },
      ],
    },
  ];
}
export const bay = {
  id: 'bay',
  view: [0, 190, -110, 110, 0, -1],
  backdrop: true,
  world: new THREE.Scene(),
  inner: new THREE.Scene(),
  closing: false,
  done: false,
  free: true,
  arrows: true,
  leftStick: true,
  noLean: true,
  quick: 1.4,
  homeable: true,
  roofs: [[-14, 14, -34, -25]],
  build(g) {
    G = g;
    W = this.world;
    L = [];
    W.add(skyDome());
    const q = new Batch(),
      r = rng(40),
      lamp = [],
      T = [0.17, 0.17, 0.175],
      con = [0.24, 0.235, 0.225],
      sign = (tex, x, y, z, w, h, ry = 0, p = 1) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signMat(tex, p));
        m.position.set(x, y, z);
        m.rotation.y = ry;
        W.add(m);
      };
    // asphalt, painted bays, a low wall and rail, and nothing but water under it
    for (let x = -X; x < X; x += 6)
      for (let z = Z0; z < Z1; z += 6) {
        const k = 0.93 + r() * 0.12,
          d = T.map((v) => v * k);
        q.quad(
          [x, 0, Math.min(z + 6, Z1)],
          [Math.min(x + 6, X), 0, Math.min(z + 6, Z1)],
          [Math.min(x + 6, X), 0, z],
          [x, 0, z],
          d,
        );
      }
    q.box(0, -1.2, (Z0 + Z1) / 2, 2 * X, 2.36, Z1 - Z0, con);
    for (const z of [-10, 8, 24])
      for (let x = -36.5; x < 40; x += 5) q.box(x, 0.006, z, 0.12, 0.012, 5.2, [0.55, 0.55, 0.52]);
    q.box(0, 0.006, -1, 90, 0.012, 0.14, [0.55, 0.55, 0.52]);
    q.box(0, 0.006, 16, 90, 0.012, 0.14, [0.55, 0.55, 0.52]);
    for (const [x, z, w, d] of [
      [0, Z1, 2 * X, 0.4],
      [0, Z0, 2 * X, 0.4],
      [X, 41, 0.4, 66],
      [X, 93, 0.4, 6],
      [X, -24, 0.4, 20],
    ]) {
      q.box(x, 0.4, z, w, 0.8, d, con);
      q.box(x, 1.1, z, Math.min(w, w < 1 ? 0.07 : w), 0.07, Math.min(d, d < 1 ? 0.07 : d), [0.4, 0.42, 0.42]);
    }
    for (let i = 0; i < 9; i++)
      for (const z of [Z0 + 1, Z1 - 1]) q.box(-X + 5 + i * 14, SEA / 2 - 1, z, 1.8, -SEA, 1.8, con);
    q.quad([-900, SEA, 500], [900, SEA, 500], [900, SEA, -900], [-900, SEA, -900], [0.01, 0.014, 0.02], -1);
    // the loops, on their legs, all the way around one side
    const strip = (f, n, w) => {
      for (let i = 0; i < n; i++) {
        const A = f(i / n),
          B = f((i + 1) / n),
          side = (u) => {
            const a = f(Math.max(0, u - 0.004)),
              c = f(Math.min(1, u + 0.004)),
              dx = c[0] - a[0],
              dz = c[2] - a[2],
              l = Math.hypot(dx, dz);
            return [(-dz / l) * w, (dx / l) * w];
          },
          NA = side(i / n),
          NB = side((i + 1) / n),
          [nx, nz] = NA,
          P = (p, e, y) => {
            const N = p === A ? NA : NB;
            return [p[0] + N[0] * e, p[1] + y, p[2] + N[1] * e];
          };
        q.quad(P(A, -1, 0), P(A, 1, 0), P(B, 1, 0), P(B, -1, 0), T);
        q.quad(P(A, 1, -1.3), P(A, -1, -1.3), P(B, -1, -1.3), P(B, 1, -1.3), con);
        for (const e of [-1, 1]) {
          const a = P(A, e, -1.3),
            c = P(B, e, -1.3),
            d = P(B, e, 0.9),
            h = P(A, e, 0.9);
          q.quad(a, c, d, h, con);
          q.quad(c, a, h, d, con);
        }
        if (i % 5 === 2) q.box(A[0], (A[1] - 1.3 + SEA) / 2, A[2], 2, A[1] - 1.3 - SEA, 2, con);
        if (i % 6 === 0) {
          lamp.push({ p: [A[0] + nx, A[1] + 6, A[2] + nz], c: sodium(1.1), s: 4.5 });
          q.box(A[0] + nx, A[1] + 3, A[2] + nz, 0.12, 6, 0.12, [0.3, 0.3, 0.3]);
        }
      }
    };
    strip(RUNS[0], 72, 4.4);
    strip(
      (p) => {
        const a = RUNS[1](p),
          c = RUNS[2](1 - p);
        return [(a[0] + c[0]) / 2, a[1], (a[2] + c[2]) / 2];
      },
      84,
      8,
    );
    // the way in, from the first loop
    q.quad([X - 1, 0.01, 7.5], [X + 16, 0.4, 7.5], [X + 16, 0.4, -9], [X - 1, 0.01, -9], T);
    // shop and restaurant, with the vending machines along the front
    q.box(0, 2.5, -30, 28, 5, 8, [0.5, 0.49, 0.46]);
    q.box(0, 5.2, -29.4, 30, 0.5, 10, [0.3, 0.31, 0.33]);
    {
      // the shop on the left, the food counter on the right, the way in between them
      const pane = (x, w, u, v, uw) => {
        const g = new THREE.PlaneGeometry(w, 2.6),
          a = g.attributes.uv;
        for (let i = 0; i < 4; i++) a.setXY(i, (u + a.getX(i) * uw) / 2048, 1 - (v + (1 - a.getY(i)) * 256) / 768);
        const m = new THREE.Mesh(g, signMat(windows(), 0.85));
        m.position.set(x, 1.72, -25.93);
        W.add(m);
      };
      pane(-4.9, 7.2, 0, 256, 1024);
      pane(3.15, 3.6, 1536, 0, 512);
      pane(6.75, 3.6, 0, 0, 512);
      q.box(0, 1.7, -25.96, 17, 2.7, 0.04, [0.62, 0.5, 0.3], 0.3);
      const al = [0.36, 0.37, 0.38];
      for (const x of [-8.5, -6.7, -4.9, -3.1, -1.3, 0, 1.3, 3.15, 4.95, 6.75, 8.5])
        q.box(x, 1.7, -25.88, 0.08, 2.7, 0.08, al);
      for (const y of [0.36, 3.05]) q.box(0, y, -25.88, 17, 0.09, 0.09, al);
      q.box(0, 2.42, -25.88, 2.6, 0.06, 0.08, al);
      for (const x of [-0.12, 0.12]) q.box(x, 1.3, -25.82, 0.04, 0.6, 0.04, [0.6, 0.6, 0.58]);
      q.box(0, 0.02, -24.9, 2.4, 0.03, 1.2, [0.07, 0.08, 0.07]);
      q.box(0, 3.16, -25.2, 18.4, 0.14, 1.7, [0.1, 0.26, 0.18]);
      q.box(0, 3.16, -24.34, 18.4, 0.24, 0.05, [0.55, 0.55, 0.52], 0.1);
      for (const x of [-6, -2, 2, 6]) q.box(x, 3.07, -25.1, 1.3, 0.04, 0.14, [1, 0.95, 0.85], 2.6);
      q.box(0, 0.05, -25.4, 28, 0.1, 1.2, con);
      for (let k = 1; k < 5; k++) q.box(0, k * 0.98, -25.985, 28.04, 0.03, 0.03, [0.36, 0.355, 0.34]);
      for (const [x, h, c] of [
        [2.0, 0, [0.6, 0.1, 0.07]],
        [3.0, 1, [0.7, 0.66, 0.56]],
        [4.0, 0, [0.6, 0.1, 0.07]],
        [5.0, 1, [0.7, 0.66, 0.56]],
        [6.0, 0, [0.6, 0.1, 0.07]],
        [7.0, 1, [0.7, 0.66, 0.56]],
      ])
        q.box(x, 2.72, -25.78, 0.92, 0.46, 0.02, c, 0.16);
      for (const [x, w] of [
        [-9, 2.4],
        [-4, 1.6],
        [5.5, 2.8],
        [10, 1.4],
      ]) {
        q.box(x, 5.95, -30, w, 1.0, 1.4, [0.3, 0.31, 0.31]);
        q.box(x, 5.95, -29.28, w - 0.3, 0.7, 0.02, [0.12, 0.12, 0.13]);
      }
      q.box(1.5, 6.4, -31.5, 2.0, 2.0, 2.0, [0.34, 0.35, 0.34]);
      q.beam([-1.5, 5.4, -31], [-1.5, 10, -31], 0.07, al);
      for (const y of [8.4, 9.2]) q.beam([-2.3, y, -31], [-0.7, y, -31], 0.04, al);
      for (const x of [-7.2, -4.6]) {
        q.box(x, 0.46, -25.15, 1.7, 0.07, 0.42, [0.3, 0.17, 0.08]);
        for (const m of [-0.65, 0.65]) q.box(x + m, 0.27, -25.15, 0.07, 0.36, 0.36, [0.15, 0.15, 0.16]);
      }
      q.box(-5.9, 0.52, -25.15, 0.24, 0.84, 0.24, [0.42, 0.43, 0.43]);
      [
        [0.05, 0.16, 0.34],
        [0.1, 0.28, 0.14],
        [0.42, 0.42, 0.4],
      ].forEach((c, i) => {
        q.box(7.0 + i * 0.6, 0.55, -25.35, 0.5, 0.9, 0.5, c);
        q.box(7.0 + i * 0.6, 0.86, -25.09, 0.24, 0.12, 0.02, [0.02, 0.02, 0.02]);
      });
    }
    sign(
      board('大黒パーキング', 'DAIKOKU PARKING', '#1a6a45', '#f4f7f0', 768, 170),
      0,
      4.06,
      -24.36,
      6.6,
      1.46,
      0,
      1.6,
    );
    for (const x of [-2.6, 2.6]) q.beam([x, 3.7, -24.42], [x, 3.7, -25.95], 0.06, [0.36, 0.37, 0.38]);
    const hues = ['#b3201c', '#1c4fa0', '#e8e6de', '#2c7a44', '#b3201c', '#e0921a'];
    hues.forEach((h, i) => {
      const x = (i < 3 ? -13 : 9.4) + (i % 3) * 1.25;
      q.box(x, 0.95, -25.5, 1.15, 1.9, 0.75, [0.25, 0.25, 0.27]);
      sign(vendTex(h), x, 0.95, -25.1, 1.1, 1.85, 0, 1.4);
      L.push({ p: [x, 1.2, -24.4], c: [0.7, 0.8, 0.95], r: 2.0 });
    });
    L.push(
      { p: [0, 2.6, -24], c: [1.3, 1.1, 0.75], r: 5 },
      { p: [-7, 2.4, -24], c: [0.9, 0.8, 0.55], r: 4 },
      { p: [7, 2.4, -24], c: [0.9, 0.8, 0.55], r: 4 },
    );
    sign(
      canvasTex(512, 256, (c, w, h, _tk = 1) => {
        c.fillStyle = '#125a3c';
        c.fillRect(0, 0, w, h);
        c.strokeStyle = '#fff';
        c.lineWidth = 6;
        c.strokeRect(10, 10, w - 20, h - 20);
        c.fillStyle = '#fff';
        c.font = '900 66px "Noto Sans JP",sans-serif';
        c.fillText('東京', 50, 100);
        c.fillText('横浜', 50, 200);
        c.font = '700 40px "Noto Sans JP",sans-serif';
        c.fillText('Tokyo', 210, 96);
        c.fillText('Yokohama', 210, 196);
        c.font = '900 80px sans-serif';
        c.fillText('↑', 430, 110);
        c.fillText('←', 415, 210);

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
      }),
      55,
      5.6,
      -13,
      6.4,
      3.2,
      -0.6,
      1.1,
    );
    q.box(55, 2, -13.1, 0.25, 4, 0.25, [0.35, 0.35, 0.36]);
    // tall lot lights
    for (const x of [-42, -14, 14, 42])
      for (const z of [-1, 16]) {
        q.box(x, 5, z, 0.2, 10, 0.2, [0.34, 0.35, 0.36]);
        q.box(x, 10, z, 2.6, 0.18, 0.4, [0.34, 0.35, 0.36]);
        for (const e of [-1, 1]) {
          q.box(x + e, 9.88, z, 0.7, 0.05, 0.34, [1, 0.46, 0.03], 6);
          lamp.push({ p: [x + e, 9.7, z], c: sodium(1.0), s: 4 });
        }
        L.push({ p: [x, 8.5, z], c: sodium(2.5), r: 11 });
      }
    // trucks asleep at the far end
    for (const [x, z] of [
      [47, -24],
      [51.5, -24],
    ]) {
      const c = makeCar('truck', TYPES.truck.cols[(x | 0) % 2], true);
      c.g.position.set(x, 0, z);
      c.g.rotation.y = Math.PI;
      W.add(c.g);
    }
    // across the water: the bridge with its white towers, the wheel, the city
    for (const e of [-1, 1]) {
      for (const z of [-7, 7]) q.box(e * 150 - 60, 52, -470 + z, 5, 150, 5, [0.3, 0.31, 0.34], 0.1);
      q.box(e * 150 - 60, 84, -470, 5, 4, 16, [0.3, 0.31, 0.34], 0.1);
      q.box(e * 150 - 60, 124, -470, 5, 4, 16, [0.3, 0.31, 0.34], 0.1);
      lamp.push({ p: [e * 150 - 60, 130, -463], c: [1.4, 0.08, 0.05], s: 16, b: 0.5, o: e });
      for (let i = 1; i < 8; i++)
        for (const d of [-1, 1])
          q.beam(
            [e * 150 - 60, 126 - i * 5, -463],
            [e * 150 - 60 + d * i * 18, 24, -463],
            0.7,
            [0.34, 0.35, 0.38],
            0.1,
          );
    }
    q.box(-60, 22, -470, 640, 3, 16, [0.14, 0.14, 0.16], 0.06);
    for (let x = -370; x < 260; x += 17) lamp.push({ p: [x, 28, -461], c: sodium(0.95), s: 7 });
    for (let i = 0; i < 170; i++) {
      const a = -0.95 + (1.9 * i) / 170 + r() * 0.02,
        d = 640 + r() * 160,
        x = Math.sin(a) * d - 40,
        z = -Math.cos(a) * d,
        h = 14 + r() ** 3 * 100;
      q.box(x, SEA + h / 2, z, 12 + r() * 18, h, 14, [0.03, 0.032, 0.045]);
      for (let k = 0; k < 7; k++)
        lamp.push({
          p: [x + (r() - 0.5) * 16, SEA + 4 + r() * (h - 6), z + 9],
          c: [
            [0.8, 0.62, 0.36],
            [0.55, 0.65, 0.8],
            [0.9, 0.75, 0.45],
          ][k % 3].map((v) => v * (0.3 + r() * 0.5)),
          s: 5 + r() * 4,
        });
      if (h > 80) lamp.push({ p: [x, SEA + h + 2, z + 9], c: [1.3, 0.08, 0.05], s: 12, b: 0.45, o: r() });
    }
    for (let i = 0; i < 26; i++) q.box(-290 - i * 16, SEA + 12, -160 + i * 14, 12, 26, 12, [0.03, 0.03, 0.04]);
    for (let i = 0; i < 40; i++)
      lamp.push({ p: [-280 - r() * 300, SEA + 6 + r() * 34, -150 + r() * 260], c: [0.9, 0.6, 0.3], s: 5 });
    ferris(W, 150, SEA, -420, -0.33, 0.78);
    posts = [];
    const extraWalls = [];
    island = buildIsland({ W, q, lamp, L, sign, strip, SEA, walls: extraWalls, round: posts });
    W.add(q.mesh(litMat()));
    W.add(glows(lamp, 0.0009));
    W.add(
      haze(L.filter((l) => l.p[1] === 8.5).map((l) => ({ p: [l.p[0], 9.8, l.p[2]], r: 7, r0: 1.2, c: sodium(0.042) }))),
    );
    pick = picker(L);
    // the show, and the ones circling the loops
    cars = SHOW.map(([n, col, x, z, h], i) => {
      const c = makeCar(n, col, i % 4 !== 1, i % 3 !== 2 ? meetLook(i, n) : undefined);
      c.g.position.set(x, 0, z);
      c.g.rotation.y = -h;
      W.add(c.g);
      return Object.assign(c, { x, z, h, v: 0 });
    });
    {
      const v = cars[12];
      v.g.add(
        glows(
          [-0.7, -0.35, 0, 0.35, 0.7].map((x, i) => ({
            p: [x, 0.1, 1.9],
            c: [
              [0.2, 0.3, 1.5],
              [1.2, 0.2, 1.1],
            ][i % 2],
            s: 1.3,
            b: 0.9,
            o: i / 5,
          })),
          0.004,
        ),
      );
    }
    cruisers = Array.from({ length: 16 }, (_, i) => {
      const g2 = glows(
          [
            { p: [0.6, 0.6, -2], c: [1.2, 1.1, 0.85], s: 2.6 },
            { p: [-0.6, 0.6, -2], c: [1.2, 1.1, 0.85], s: 2.6 },
            { p: [0.6, 0.7, 2], c: [0.9, 0.04, 0.03], s: 2 },
            { p: [-0.6, 0.7, 2], c: [0.9, 0.04, 0.03], s: 2 },
          ],
          0.001,
        ),
        bx = new Batch();
      bx.box(
        0,
        0.65,
        0,
        1.6,
        0.9,
        4.2,
        [
          [0.3, 0.3, 0.32],
          [0.05, 0.05, 0.06],
          [0.3, 0.05, 0.04],
        ][i % 3],
      );
      const o = new THREE.Group();
      o.add(g2, bx.mesh(litMat()));
      W.add(o);
      return { o, run: i < 6 ? 0 : 1 + (i % 2), q: r(), v: i < 6 ? 0.045 : 0.024 + r() * 0.014 };
    });
    cast = WHO.map(([name, i, x, z, h], k) => {
      const p = makePerson({
        ...extra(i),
        smoke: k === 2 || k === 5,
        name,
        pose: ['hips', 'crossed', 'smoke', 'wave', 'crossed', 'smoke', 'pockets', 'stand'][k],
      }).at(x, z, h);
      W.add(p.g);
      return p;
    });
    for (const [i, x, z, h] of [
      [1, -0.2, 5.4, -1.2],
      [4, -1.7, 5.7, 1.0],
      [6, -11.2, -6.2, -0.9],
      [9, 14.4, -5.2, 1.6],
      [12, -6.6, -23.6, 0],
      [15, 24.0, -5.4, 2.9],
    ]) {
      const p = makePerson({ ...extra(i), smoke: 0, pose: ['pockets', 'crossed', 'hips'][i % 3] }).at(x, z, h);
      p.quiet = 1;
      W.add(p.g);
      cast.push(p);
    }
    walls = [
      [X - 0.8, 999, -999, 999],
      [-999, 999, -999, Z0 + 0.8],
      [-999, 999, Z1 - 0.8, 999],
      [-14.4, 14.4, -40, -25.0],
      [44, 54, -31, -17],
      ...extraWalls,
    ];
    stars = null;
    siren = 0;
  },
  enter() {
    uni.uMode.value = 1;
  },
  leave() {
    this.hush();
  },
  hush() {
    for (const c of cars || []) {
      c.snd?.stop();
      c.snd = null;
    }
  },
  idle() {},
  place: () => (leaving ? null : 'bay'),
  me: () => b && { x: b.x, y: 0, z: b.z, h: b.h, foot: 1, cx: me?.x, cz: me?.z, ch: 0 },
  start(g, o) {
    G = g;
    t = 0;
    out = 0;
    outTo = null;
    drag?.end();
    drag = null;
    if (cops) W.remove(cops.g);
    cops = null;
    // some nights they come and clear the lot
    night =
      o?.p && night
        ? night
        : { raid: Math.random() < 0.3 && S().seen.includes('bay') ? 70 + Math.random() * 60 : 0, crew: [] };
    leaving = 0;
    siren = 0;
    cur = null;
    flags = { met: new Set() };
    this.closing = this.done = false;
    this.next = null;
    G.foot = true;
    b = o?.p ? { x: o.p[0], z: o.p[1], h: o.p[2] } : { x: MINE[0] + 2.2, z: MINE[1] - 3.4, h: 0.35 };
    const k = lookOf(S());
    if (k !== meKey) {
      meKey = k;
      if (me) W.remove(me.g);
      me = ownCar(S());
      W.add(me.g);
    }
    me.x = MINE[0];
    me.z = MINE[1];
    me.g.position.set(me.x, 0, me.z);
    me.g.children.slice(-2).forEach((q) => {
      q.visible = false;
    });
    cars.forEach((c, i) => {
      const s = SHOW[i];
      Object.assign(c, { x: s[2], z: s[3], h: s[4], v: 0, away: 0 });
      c.g.visible = s[0] !== 'comet' || Math.random() < 0.35;
    });
    cast.forEach((p) => {
      p.g.visible = true;
    });
    if (!S().seen.includes('bay')) S().seen.push('bay');
    G.say('大黒', 'Daikoku. Out on the bay, past midnight', false);
    setTimeout(() => {
      if (b && G.live) G.catchItem('loops');
    }, 5000);
  },
  key(k) {
    if (drag) {
      if (k === 'home' || ((k === 'use' || k === 'click' || k === 'back') && drag.done)) endDrag();
      return;
    }
    if (k === 'home' && !G.busy && !out) return leave();
    if (G.busy || out) return;
    if ((k === 'use' || k === 'click') && cur) {
      const c = cur;
      cur = null;
      G.prompt();
      c[3]();
    }
  },
  frame(g, dt, st) {
    G = g;
    t += dt;
    const live = st === 'ride',
      who = cast.find((p) => p.name && p.name === G.speaker);
    if (who) face(G, b, who.x, who.z, 0, dt);
    for (const c of cruisers) {
      c.q = (c.q + dt * c.v) % 1;
      const p = RUNS[c.run](c.q),
        n = RUNS[c.run](Math.min(1, c.q + 0.004));
      c.o.position.set(...p);
      c.o.rotation.y = -Math.atan2(n[0] - p[0], -(n[2] - p[2]));
    }
    island.step(t);
    if (drag) return racing(dt, live);
    walk(G, b, dt, {
      walls,
      round: [
        ...posts,
        ...cars
          .filter((c) => c.g.visible && !c.away)
          .flatMap((c) => [
            [c.x, c.z - 1.1, 1.15],
            [c.x, c.z + 1.1, 1.15],
          ]),
        [me.x, me.z - 1.1, 1.15],
        [me.x, me.z + 1.1, 1.15],
        ...cast.filter((p) => p.g.visible).map((p) => [p.x, p.z, 0.4]),
      ],
      still: !!out,
      fov: 62,
    });
    // closing time: engines, one after another
    if (leaving) {
      leaving += dt;
      cars.forEach((c, i) => {
        const go = leaving - 3 - i * 0.9;
        if (go > 0 && !c.away) {
          c.away = 1;
          c.g.children.slice(-2).forEach((q) => {
            q.visible = true;
          });
          G.audio?.hit?.(180, 0.12, 0.4, 'lowpass');
        }
        if (go > 1.2 && c.g.visible) {
          c.v = Math.min(9, c.v + dt * 3);
          const T0 = c.z < 0 ? -1 : 0.5;
          const aim =
            Math.abs(c.z - T0) > 2.2 && !c.lane
              ? c.h
              : ((c.lane = 1), Math.PI / 2 + G.clamp((-1.5 - c.z) * -0.1, -0.4, 0.4));
          c.h += Math.atan2(Math.sin(aim - c.h), Math.cos(aim - c.h)) * Math.min(1, dt * 1.6);
          const dir = c.z < 0 && !c.lane ? -1 : 1;
          c.x += Math.sin(c.h) * c.v * dt * dir;
          c.z -= Math.cos(c.h) * c.v * dt * dir;
          if (c.x > X + 14) c.g.visible = false;
        }
        c.g.position.set(c.x, 0, c.z);
        c.g.rotation.y = -c.h;
      });
      cast.forEach((p, i) => {
        if (leaving > 5 + i * 0.7) p.g.visible = p.g.visible && Math.hypot(p.x - b.x, p.z - b.z) < 5 && leaving < 18;
      });
    }
    if (cops) {
      cops.x = Math.max(8, cops.x - dt * 7);
      cops.g.position.set(cops.x, 0, 1);
    }
    for (const p of cast)
      if (p.g.visible)
        p.step(
          dt,
          t,
          Math.hypot(p.x - b.x, p.z - b.z) < 3 ? [b.x, b.z] : null,
          (G.speaker === p.name && !!p.name) || (p.quiet && Math.floor(t / 4 + p.x) % 3 === 0),
        );
    uni.uDens.value = 0.0032;
    uni.uFog.value.setRGB(0.05, 0.036, 0.04);
    uni.uAmb.value.setRGB(0.055, 0.056, 0.07);
    uni.uSC.value.set(0, 0, 0);
    pick(G.cam);
    for (let i = 0; i < 4; i++) uni.uHC.value[i].set(0, 0, 0);
    if (!live) return;
    {
      const v = cars[12],
        d = Math.hypot(v.x - b.x, v.z - b.z),
        m = v.g.visible ? 1 / (1 + (d / 9) ** 2) : 0;
      G.audio?.drive({
        rpm: 850,
        load: 0,
        engine: 0,
        v: 0,
        open: 1,
        radio: 0.1 + 0.75 * m,
        inside: 0.2 + m * 0.5,
        sea: 0.25,
      });
    }
    if (out) {
      out += dt;
      G.prompt();
      G.goal('');
      this.closing = true;
      if (out > 1.6) {
        this.next = outTo || { step: 6 };
        this.done = true;
      }
      return;
    }
    const spots = [
      ...cast
        .filter((p) => p.name && p.g.visible)
        .map((p) => [
          p.x,
          p.z,
          `Talk to the ${p.name === 'Three friends' ? 'three friends' : p.name[0].toLowerCase() + p.name.slice(1)}`,
          () => talk(p),
          2.3,
        ]),
      [-11.8, -25, 'Vending machines', vend, 2.2],
      [10.6, -25, 'Vending machines', vend, 2.2],
      [
        me.x,
        me.z,
        cops ? 'Follow them out' : night.crew.length ? 'Drive off with them' : 'Get in your car',
        cops ? follow : leave,
        3.0,
      ],
      [-40, -26.4, 'Go into Midnight Mart', () => goIn('dkMart'), 2.4],
      [0, -24.8, 'Go into the rest building', () => goIn('dkRest'), 2.0],
      [-112, 88, 'Go to the export quay', () => drive({ step: 21, o: { at: 'export' } }), 3.4],
      [-137, 88, 'Drive into the cargo hold', () => drive({ step: 22, o: { at: 'hold' } }), 3.4],
      [-31, 45, 'Slide in the drift lot', () => drive({ step: 22, o: { at: 'island' } }), 3.4],
      [DRAG.x0, DRAG.z[0] - 3, 'Race on the drag strip', startDrag, 4.0],
      [
        18,
        Z0,
        'Look across the water',
        () => {
          G.catchItem('wheelbay');
          G.sub('', 'The bay bridge, a Ferris wheel and all the city lights.', 5);
        },
        2.4,
      ],
      ...cars.map((c, i) => [c.x, c.z + (c.z < 0 ? -2 : 2), 'Look it over', () => lookOver(i), 2.6]),
    ];
    cur = null;
    if (!G.busy) {
      const y = b.h + (G.look.yaw * Math.PI) / 180,
        fx = Math.sin(y),
        fz = -Math.cos(y);
      let best = 0.35;
      for (const s of spots) {
        const dx = s[0] - b.x,
          dz = s[1] - b.z,
          d = Math.hypot(dx, dz) + 0.01,
          k = (dx * fx + dz * fz) / d;
        if (d < s[4] && k - d * 0.12 > best && !(leaving && s[2] === 'Look it over')) {
          best = k - d * 0.12;
          cur = s;
        }
      }
      G.prompt('use', cur?.[2]);
      if (!cur && t > 3 && t < 12) G.hint('Walk around. Your car is right behind you');
      else if (!cur) G.hint('');
      G.goal(leaving ? 'Closing time. Get back in your car' : '', leaving ? [me.x, me.z] : null);
      if (night.raid && t > night.raid && !leaving && G.mode !== 'meet') raid();
      else if (flags.met.size > 4 && !leaving && (siren += dt) > 6 && G.mode !== 'meet') closing();
    } else G.prompt();
  },
  chart() {
    if (!b) return null;
    return {
      me: [b.x, b.z, b.h],
      span: 120,
      boxes: walls.filter(([a, c, d, e]) => c - a < 60 && e - d < 60),
      dots: [
        ...cars.filter((c) => c.g.visible && !c.away).map((c) => [c.x, c.z, '#ff7ac8', 3]),
        [me.x, me.z, '#5ad0ff', 5],
      ],
    };
  },
  end: () => ({ title: 'Morning', text: '' }),
  go(g, to, o) {
    t = to;
    if (o.b) Object.assign(b, o.b);
    if (o.close) closing();
    if (o.raid) raid();
    if (o.drag) startDrag();
    if (o.met) for (let i = 0; i < 5; i++) flags.met.add(i);
  },
  info: () => ({
    t,
    b: b && [+b.x.toFixed(1), +b.z.toFixed(1)],
    cur: cur?.[2],
    met: flags?.met.size,
    leaving,
    crew: night?.crew,
    drag: drag && { t: +drag.t.toFixed(1), x: Math.round(drag.x), done: +drag.done.toFixed(1) },
    cops: !!cops,
    gone: cars?.filter((c) => !c.g.visible).length,
    out,
  }),
};
const lookOf = (s) => [s.ride || 's0', s.col || 0, ...s.parts, ...(s.look || [])].join(),
  LOOK = [
    'The paint is perfect.',
    'There is a stuffed seal on the dashboard.',
    'The whole engine bay is polished.',
    'The interior looks brand new.',
    'It has stickers from a lot of different tracks.',
    'It sits really low.',
    'The wheels on this one are great.',
  ];
function talk(p) {
  const w = WHO.find((q) => q[0] === p.name);
  flags.met.add(p.name);
  G.talk(w[5]());
}
function drive(to) {
  outTo = to;
  out = 0.01;
  G.audio?.door?.();
}
const goIn = (at) => drive({ step: 21, o: { at } });
function leave() {
  const crew = night.crew;
  G.talk([
    {
      who: '',
      text: crew.length
        ? `${crew.length === 1 ? 'One car is' : `${crew.length} cars are`} waiting for you.`
        : 'Where to?',
      choices: [
        {
          text: crew.length ? 'Cruise the loop together' : 'Out onto the loop',
          do: () => drive({ step: 20, o: { from: 'bay', crew } }),
        },
        { text: 'Drive back north', do: () => drive({ step: 6 }) },
        { text: 'One more lap around on foot' },
      ],
    },
  ]);
}
// looking a car over, and asking its owner along
function lookOver(i) {
  const name = SHOW[i][0],
    here = night.crew.some((c) => c.i === i);
  G.talk([
    {
      who: '',
      text: LOOK[i % LOOK.length],
      choices: [
        ...(!here && night.crew.length < 3
          ? [
              {
                text: 'Ask the owner for a cruise',
                do: () => {
                  night.crew.push({ i, n: name, col: SHOW[i][1] });
                  G.sub('Owner', 'いいですよ！ "Sure! Start your car and we will follow you."', 4);
                },
              },
            ]
          : []),
        { text: here ? 'They are coming with you' : 'Just looking' },
      ],
    },
  ]);
}
// the police ask everybody to move on, very politely, and somebody knows another place
function raid() {
  night.raid = 0;
  const c = makeCar('taxi', [0.62, 0.62, 0.61], false, { taxi: 0, patrol: 1, lamps: 'square', H: 1.42 });
  police(c);
  c.g.rotation.y = Math.PI / 2;
  cops = { g: c.g, x: 56 };
  W.add(c.g);
  leaving = 0.01;
  G.audio?.ding?.();
  G.talk([
    {
      who: 'Police',
      text: 'こちらは警察です。\n"This is the police. The parking area is closed for tonight. Please move along."',
    },
    { who: 'Regular', text: 'Every time. Come on, follow us. There is a little place they never check.' },
    { who: '', text: 'Get back to your car to follow them.' },
  ]);
}
function follow() {
  S().knowsSpot = 1;
  G.store();
  drive({ step: 21, o: { at: 'hideout' } });
}
function startDrag() {
  const T = tune(S().parts, S().damage, S());
  drag = makeDrag(G, W, me, 8 + Math.max(0, T.top - 30) * 0.4);
  G.foot = false;
  me.g.children.slice(-2).forEach((q) => {
    q.visible = true;
  });
}
function endDrag() {
  drag.end();
  drag = null;
  G.foot = true;
  me.g.position.set(me.x, 0, me.z);
  me.g.rotation.y = 0;
  me.g.children.slice(-2).forEach((q) => {
    q.visible = false;
  });
}
function racing(dt, live) {
  const gas = Math.max(G.keys.has('w') || G.keys.has('ArrowUp') ? 1 : 0, G.touch.g || 0, G.trig[1]),
    before = drag.done;
  drag.step(dt, live ? gas : 0);
  if (!before && drag.done) {
    const won = drag.mine < drag.theirs;
    G.sub(
      '',
      `${drag.mine.toFixed(2)} seconds. Theirs: ${drag.theirs.toFixed(2)}. ${won ? 'You had them!' : 'They got you this time.'}`,
      7,
    );
  }
  const cam = G.cam;
  cam.up.set(0, 1, 0);
  cam.position.set(drag.x - 7.5, 2.6, DRAG.z[0] - 0.6);
  cam.lookAt(drag.x + 6, 0.8, DRAG.z[0] + 1.6);
  cam.fov = 60 + drag.v * 0.3;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  uni.uDens.value = 0.0032;
  uni.uFog.value.setRGB(0.05, 0.036, 0.04);
  uni.uAmb.value.setRGB(0.055, 0.056, 0.07);
  pick(cam);
  G.goal('');
  G.prompt(drag.done ? 'use' : null, drag.done ? 'Back to the lot' : undefined);
  if (drag.t < 0) G.hint(G.padOn ? 'Hold RT when it says go' : 'Hold W when it says go');
  else G.hint('');
  G.driving = G.now; // for the dials
  G.dash = {
    vx: drag.v,
    rpm: 1200 + ((drag.v * 190) % 5600),
    gear: Math.min(5, 1 + Math.floor((drag.v * 190) / 5600)),
    load: gas,
  };
  G.audio?.drive({
    rpm: 1200 + ((drag.v * 190) % 5600),
    load: gas,
    engine: 1,
    v: drag.v,
    open: 1,
    radio: 0.4,
    inside: 0.4,
    sea: 0.1,
  });
}
function closing() {
  leaving = 0.01;
  G.audio?.ding?.();
  G.talk([
    {
      who: 'Loudspeaker',
      text: '本日は閉鎖します。気をつけてお帰りください。\n"The parking area is now closing. Please drive home safely."',
    },
    { who: '', text: 'Everybody starts packing up. The engines start one at a time.' },
  ]);
}
function vend() {
  G.shop({
    title: 'Vending machines',
    sub: 'Six in a row, humming in six different keys.',
    items: () =>
      MACHINE.map((id) => {
        const [name, price, , use, hot] = GOODS[id];
        return {
          name,
          price,
          small: hot ? 'Hot' : '',
          note: use || '',
          draw: icon(id),
          off: S().cash < price,
          act: () => {
            S().cash -= price;
            S().bag[id] = (S().bag[id] || 0) + 1;
            G.store();
            G.audio?.clunk();
            return `${name}. In your pocket.`;
          },
        };
      }),
    done: () => {},
  });
}
