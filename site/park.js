// Two places to drive into and hang about: the garage under the department store, and the deck on top of the car park.
// Walls, pillars and parked cars are all solid, with a soft bump. Nothing here does damage. Every name is made up.
import { cockpit } from './cockpit.js';
import { THREE, uni, Batch, litMat, glows, rng, sodium } from './common.js';
import { picker, skyDome, dawnDome, vendTex } from './land.js';
import { makeCar, ownCar, TYPES, meetLook } from './cars.js';
import { makePerson, extra, CAST } from './people.js';
import { FERRY } from './ferry.js';
import { GARAGES } from './eats.js';
import { D, step, puffs, marks, seatCar, swing, trail, overlap, bump, against } from './drive.js';
import { tune, exhaust, turbo } from './parts.js';
import { burn, gauge } from './fuel.js';
import { C, sign, vending, table, crate, tires, toolbox, jack, cone, lampPost, ground } from './props.js';
let G, t, car, cur, home, camM, cam3, W0, me;
const S = () => G.save,
  V = new THREE.Vector3(),
  say = (who, ...x) => x.map((text) => ({ who, text })),
  R3 = Math.PI / 180;
const built = new Map();
const HALF = { garage: [30, 21], deck: [27, 19], island: [34, 24], hold: [32, 13] };
const PLACE = {
  garage: {
    title: ['地下駐車場', 'Under the Kitamaru department store'],
    start: [-24, 15, 0.0],
    out: [-24, 19.2, 'Drive up the ramp'],
    low: 1,
    build(k) {
      const [X, Z] = HALF.garage,
        own = this.own,
        q = k.q,
        con = [0.2, 0.2, 0.195];
      ground(k, -X, X, -Z, Z, [0.1, 0.1, 0.105], 4);
      for (const [x, z, w, d] of [
        [0, -Z - 0.3, X * 2 + 1.2, 0.6],
        [-X - 0.3, 0, 0.6, Z * 2],
        [X + 0.3, 0, 0.6, Z * 2],
        [5, Z + 0.3, X * 2 - 8, 0.6],
      ]) {
        q.box(x, 1.7, z, w, 3.4, d, con);
        q.box(x, 0.55, z, w + 0.02, 0.18, d + 0.02, own?.stripe || C.yellow, 0.08);
        k.walls.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]);
      }
      for (let x = -X; x < X; x += 6)
        for (let z = -Z; z < Z; z += 6) q.box(x + 3, 3.55, z + 3, 6, 0.3, 6, [0.085, 0.085, 0.09]);
      // what a real garage has overhead and on the walls: pipes, ducts, beams, extinguishers, arrows
      for (const x of [-24, -12, 0, 12, 24]) q.box(x, 3.3, 0, 0.5, 0.22, Z * 2, [0.13, 0.13, 0.135]);
      for (const [z, t, c] of [
        [-10.5, 0.16, [0.28, 0.06, 0.04]],
        [-10.1, 0.1, [0.3, 0.3, 0.28]],
        [3.2, 0.55, [0.2, 0.22, 0.23]],
      ]) {
        q.box(0, 3.14 - t / 2, z, X * 2, t, t, c);
        for (let x = -X + 2; x < X; x += 5) q.box(x, 3.3, z, 0.06, 0.3, t + 0.04, C.dark);
      }
      for (let x = -X + 4; x < X - 2; x += 9) {
        q.box(x, 0.95, -Z + 0.08, 0.2, 0.5, 0.14, [0.6, 0.05, 0.03], 0.15);
        q.box(x, 1.5, -Z + 0.04, 0.36, 0.36, 0.03, [0.7, 0.1, 0.06], 0.35);
        q.box(x + 3.2, 1.9, -Z + 0.03, 1.5, 1.2, 0.03, [0.13, 0.135, 0.13]); // a switch cabinet or a shutter
        for (let i = -2; i <= 2; i++) q.box(x + 3.2, 1.9 + i * 0.22, -Z + 0.055, 1.4, 0.03, 0.01, [0.07, 0.07, 0.07]);
      }
      for (const [x, z, d] of [
        [-12, -11, 1],
        [8, -11, 1],
        [-4, 11, -1],
        [16, 11, -1],
      ]) {
        q.box(x, 0.012, z, 2.4, 0.012, 0.22, C.white);
        q.tri([x + d * 1.9, 0.02, z], [x + d * 1.1, 0.02, z + 0.55], [x + d * 1.1, 0.02, z - 0.55], C.white, 0);
      }
      for (const x of [-18, -6, 6, 18])
        for (const z of [-7, 7]) {
          q.box(x, 1.7, z, 0.9, 3.4, 0.9, con);
          for (let i = 0; i < 4; i++)
            q.box(x, 0.12 + i * 0.3, z, 0.94, 0.15, 0.94, i % 2 ? C.dark : own?.stripe || C.yellow, i % 2 ? 0 : 0.1);
          k.walls.push([x - 0.47, x + 0.47, z - 0.47, z + 0.47]);
          sign(k, `B1 ${'ABCD'[(x + 18) / 12]}`, '', x, 2.2, z + 0.47, 0.8, 0.45, 0, '#e8e4d8', '#1d2a44');
        }
      for (let x = -24; x <= 24; x += 12)
        for (const z of [-14, 0, 14]) {
          q.box(x, 3.36, z, 1.8, 0.07, 0.24, [1, 0.62, 0.15], 3.2);
          k.lamp.push({ p: [x, 3.3, z], c: sodium(0.8), s: 2.4 });
          k.L.push({ p: [x, 3.0, z], c: sodium(1.7), r: 9 });
        }
      for (let x = -21; x <= 21; x += 3)
        for (const [z0, z1] of [
          [-21, -15.5],
          [15.5, 21],
        ])
          if (z0 < 0 || x > -18) q.box(x, 0.008, (z0 + z1) / 2, 0.1, 0.012, z1 - z0, C.white);
      sign(k, '出口 ↑', 'EXIT', -24, 2.7, Z - 0.02, 4.4, 0.9, Math.PI, '#0f5a2c', '#eafff0');
      sign(
        k,
        own ? own.names[0] : '北丸百貨店',
        'B1 PARKING',
        0,
        2.3,
        -Z + 0.02,
        9,
        1.3,
        0,
        '#f1ead8',
        '#7a1408',
        'mincho',
      );
      [
        ['s1', -19, -17.5, 0.02, 0],
        ['rx', -10, -17.5, -0.03, 1],
        ['gt', -1, -17.6, 0.0, 3],
        ['sd', 8, -17.4, 0.04, 4],
        ['s3', 17, -17.5, 3.14, 2],
        ['kei', 27, -6, -1.57, 1],
        ['s2', 27, 2, -1.54, 6],
        ['curvy', 27, 10, -1.6, 0],
        ['wagon', 6, 18, 3.13, 5],
        ['ktruck', -27.6, -6, 1.57, 3],
      ].forEach(([n, x, z, h, look], i, all) => {
        // the other garages have their own cars in, and some empty bays
        const m = own ? all[(i + own.n * 3) % all.length][0] : n,
          type = own && (n === 'ktruck' || m === 'ktruck') ? n : m;
        if (own && (i + own.n) % 4 === 0) return;
        const col = TYPES[type].cols[(i + (own?.n || 0)) % TYPES[type].cols.length];
        k.car(type, col, x, z, h, i === 9, meetLook(look, type));
      });
      k.man(0, -15.0, -15.4, 0.6, 'crossed', 'Garage regular', () =>
        say(
          'Garage regular',
          own ? own.line : 'Security comes round at midnight. He just looks at the cars.',
          'Watch the pillars. They have been here longer than you.',
        ),
      );
      k.man(3, -5.6, -15.6, -0.4, 'peace', 'Girl with a disposable camera', () =>
        say('Girl with a disposable camera', 'Go slide around that pillar. I have twelve shots left.'),
      );
      k.man(9, 4.0, -15.6, 0.2, 'can', 'Guy with a coffee', () =>
        say('Guy with a coffee', 'It echoes down here. Rev it once. Just once.'),
      );
      k.man(6, 24.2, -1.6, -1.6, 'work', null);
      toolbox(k, 24.6, -3.0);
      jack(k, 25.0, -0.4);
      k.man(12, 24.0, 6.0, -1.2, 'hips', null);
      k.man(5, -12.8, -15.2, -0.8, 'pockets', null);
      crate(k, 13, -16);
      crate(k, 13.6, -16.2, C.blue);
      tires(k, 28.4, -19.4, 4);
      tires(k, 28.4, 19.4, 3);
      for (const [x, z] of [
        [-21, 9],
        [-21, 12],
        [12, 0],
      ]) {
        cone(k, x, z);
        k.round.push([x, z, 0.3]);
      }
      vending(k, 22, -20.2, '#b3201c', vendTex);
    },
  },
  island: {
    title: ['ドリフト広場', 'The drift lot on the Daikoku island'],
    start: [-28, 16, 1.57],
    out: [-31, 18, 'Back to the car park'],
    build(k) {
      const [X, Z] = HALF.island,
        q = k.q,
        con = [0.24, 0.235, 0.225];
      ground(k, -X, X, -Z, Z, [0.11, 0.11, 0.115], 4);
      q.box(0, -1.2, 0, X * 2 + 0.6, 2.2, Z * 2 + 0.6, [0.1, 0.1, 0.1]);
      for (const [x, z, w, d] of [
        [0, -Z - 0.2, X * 2 + 0.8, 0.4],
        [0, Z + 0.2, X * 2 + 0.8, 0.4],
        [-X - 0.2, 0, 0.4, Z * 2],
        [X + 0.2, 0, 0.4, Z * 2],
      ]) {
        q.box(x, 0.4, z, w, 0.8, d, con);
        k.walls.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]);
      }
      for (const [x, z] of [
        [-12, -4],
        [-12, 4],
        [12, -4],
        [12, 4],
        [0, -12],
        [0, 12],
        [0, 0],
      ]) {
        cone(k, x, z);
        k.round.push([x, z, 0.3]);
      }
      for (const x of [-30, 0, 30]) for (const z of [-23, 23]) lampPost(k, x, z, 9);
      // stacks of containers and the sea beyond
      for (let i = 0; i < 26; i++) {
        const x = -48 + k.r() * 96,
          z = -34 - k.r() * 14;
        q.box(
          x,
          1.3 + Math.floor(k.r() * 3) * 2.6,
          z,
          6,
          2.55,
          2.4,
          [
            [0.34, 0.05, 0.03],
            [0.03, 0.1, 0.3],
            [0.04, 0.2, 0.1],
          ][i % 3],
          0.08,
        );
      }
      [
        ['s1', -20, -21, 0.05, 2],
        ['rx', -13, -21, 0, 0],
        ['gt', 14, -21, -0.04, 3],
        ['wg', 21, -21, 0, 6],
        ['kei', 30, 8, -1.55, 1],
      ].forEach(([n, x, z, h, look], i) =>
        k.car(n, TYPES[n].cols[i % TYPES[n].cols.length], x, z, h, i === 4, meetLook(look, n)),
      );
      k.man(1, -17, -18.6, 0.3, 'crossed', 'Lot regular', () =>
        say('Lot regular', 'Link them up round the cones. Nobody is counting.'),
      );
      k.man(6, 18, -18.6, -0.3, 'peace', 'Girl with a camera', () =>
        say('Girl with a camera', 'More smoke, please. It is for the photo.'),
      );
      for (const [i, x, z, h, pose] of [
        [4, -10, -19, 0.6, 'can'],
        [8, 9, -19, -0.6, 'hips'],
      ])
        k.man(i, x, z, h, pose, null);
    },
  },
  hold: {
    title: ['貨物室', 'Inside the cargo hold of a ship'],
    start: [-27, 0, 1.57],
    out: [-30, 0, 'Back up the ramp'],
    build(k) {
      const [X, Z] = HALF.hold,
        q = k.q,
        hull = [0.16, 0.05, 0.04],
        rib = [0.26, 0.09, 0.06];
      ground(k, -X, X, -Z, Z, [0.09, 0.085, 0.08], 4);
      for (const [x, z, w, d] of [
        [0, -Z - 0.3, X * 2 + 1.2, 0.6],
        [0, Z + 0.3, X * 2 + 1.2, 0.6],
        [-X - 0.3, 0, 0.6, Z * 2],
        [X + 0.3, 0, 0.6, Z * 2],
      ]) {
        q.box(x, 3, z, w, 6, d, hull);
        k.walls.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]);
      }
      for (let x = -X + 4; x < X; x += 8) {
        for (const z of [-Z + 0.15, Z - 0.15]) q.box(x, 3, z, 0.6, 6, 0.3, rib);
        q.box(x, 6.1, 0, 0.6, 0.5, Z * 2, rib);
        q.box(x, 5.8, 0, 1.4, 0.08, 0.4, [1, 0.85, 0.55], 3);
        k.L.push({ p: [x, 5.2, 0], c: [1.7, 1.25, 0.7], r: 9 });
      }
      q.box(0, 6.5, 0, X * 2, 0.2, Z * 2, [0.05, 0.03, 0.03]);
      // containers strapped down the middle: go round them
      for (const [x, z] of [
        [-9, 0],
        [11, -2],
      ]) {
        q.box(x, 1.3, z, 6, 2.55, 2.4, [0.03, 0.1, 0.3], 0.08);
        k.walls.push([x - 3, x + 3, z - 1.2, z + 1.2]);
      }
      for (const [x, z] of [
        [24, -10],
        [24, 10],
        [-20, -11],
      ]) {
        q.box(x, 1.3, z, 6, 2.55, 2.4, [0.34, 0.05, 0.03], 0.08);
        k.walls.push([x - 3, x + 3, z - 1.2, z + 1.2]);
      }
      q.box(-X + 0.1, 2.2, 0, 0.1, 4.4, 8, [0.2, 0.3, 0.5], 0.4);
      // the cars going abroad, lashed to the deck
      [
        ['s0', -14, 11, 0],
        ['gt', -7, 11, 0],
        ['sedan', 0, 11, 0],
        ['wagon', 7, 11, 0],
      ].forEach(([n, x, z, h], i) => k.car(n, TYPES[n].cols[i % TYPES[n].cols.length], x, z, h, true));
      k.man(9, -23, -7, 0.9, 'work', 'Deckhand', () =>
        say('Deckhand', 'The export cars go out Friday. Do not scratch them.', 'You did not see me let you down here.'),
      );
    },
  },
  deck: {
    title: ['屋上駐車場', 'The top deck, above the station'],
    start: [-20, 13, 1.57],
    out: [-25.5, 13, 'Drive down the ramp'],
    build(k) {
      const [X, Z] = HALF.deck,
        q = k.q,
        con = [0.24, 0.235, 0.225],
        white = [0.66, 0.66, 0.63];
      ground(k, -X, X, -Z, Z, [0.13, 0.13, 0.135], 4);
      q.box(0, -1.2, 0, X * 2 + 0.6, 2.2, Z * 2 + 0.6, [0.1, 0.1, 0.1]);
      for (const [x, z, w, d] of [
        [0, -Z - 0.2, X * 2 + 0.8, 0.4],
        [0, Z + 0.2, X * 2 + 0.8, 0.4],
        [-X - 0.2, -6, 0.4, 26],
        [X + 0.2, 0, 0.4, Z * 2],
      ]) {
        q.box(x, 0.55, z, w, 1.1, d, con);
        q.box(x, 1.14, z, w + 0.06, 0.1, d + 0.06, white);
        k.walls.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]);
      }
      // the white covered walkway along the far side, and a lift shed
      q.box(2, 3.1, -16.4, 44, 0.22, 4.4, white);
      q.box(2, 3.26, -16.4, 44.4, 0.1, 4.8, [0.45, 0.46, 0.45]);
      for (let x = -19; x <= 23; x += 6) {
        for (const z of [-14.6, -18.4]) {
          q.box(x, 1.5, z, 0.22, 3.0, 0.22, white);
          k.walls.push([x - 0.11, x + 0.11, z - 0.11, z + 0.11]);
        }
        q.box(x, 2.95, -16.4, 1.4, 0.05, 0.14, [0.9, 0.95, 1.0], 2.6);
        k.L.push({ p: [x, 2.6, -16.0], c: [0.8, 0.95, 1.05], r: 5 });
      }
      q.box(24, 1.6, -16.5, 4, 3.2, 4, [0.2, 0.23, 0.27]);
      q.box(24, 1.2, -14.46, 1.6, 2.4, 0.05, [0.5, 0.75, 0.9], 0.9);
      k.walls.push([22, 26, -18.5, -14.5]);
      sign(k, 'えきまえ 屋上 P', 'ROOFTOP PARKING', 2, 2.6, -14.15, 7, 0.7, 0, '#1d2a44', '#f1ead8');
      for (const x of [-18, 0, 18]) lampPost(k, x, 0.0, 9);
      lampPost(k, -12, 17, 9);
      lampPost(k, 12, 17, 9);
      for (const [x, z] of [
        [-18, 0],
        [0, 0],
        [18, 0],
        [-12, 17],
        [12, 17],
      ])
        k.walls.push([x - 0.2, x + 0.2, z - 0.2, z + 0.2]);
      for (let x = -18; x <= 24; x += 3)
        for (const z of [-11, 15.5]) if (z < 0 || x > -15) q.box(x, 0.008, z, 0.1, 0.012, 5, white);
      // the town below and around
      for (let i = 0; i < 90; i++) {
        const a = k.r() * 6.283,
          d = 55 + k.r() * 120,
          x = Math.cos(a) * d,
          z = Math.sin(a) * d,
          w = 8 + k.r() * 14,
          h = 6 + k.r() * 26,
          y = -16;
        q.box(x, y + h / 2, z, w, h, w * 0.7, [0.045, 0.048, 0.062]);
        for (let j = 0; j < 7; j++)
          if (k.r() < 0.55)
            q.box(
              x + (k.r() - 0.5) * w * 0.8,
              y + 2 + k.r() * (h - 3),
              z + (z > 0 ? -w * 0.36 : w * 0.36),
              0.9,
              1.0,
              0.06,
              k.r() < 0.2 ? [0.5, 0.7, 1.0] : [1.0, 0.72, 0.34],
              0.9,
            );
        if (k.r() < 0.12) k.lamp.push({ p: [x, y + h + 1, z], c: [1.4, 0.1, 0.05], s: 4 });
      }
      [
        ['s1', -12, -10.6, 0.05, 2],
        ['s2', -6, -10.8, -0.04, 0],
        ['rx', 3, -10.6, 0.0, 6],
        ['gt', 9, -10.8, 0.03, 3],
        ['wg', 15, -10.6, 3.14, 1],
        ['s0', 21, -10.6, 3.1, 5],
        ['sb', -6, 15.4, 3.14, 4],
        ['kei', 3, 15.6, 3.1, 1],
        ['rounds', 21, 13, 2.6, 0],
      ].forEach(([n, x, z, h, look], i) =>
        k.car(n, TYPES[n].cols[i % TYPES[n].cols.length], x, z, h, i === 5, meetLook(look, n)),
      );
      k.man(1, -9.0, -9.0, 0.3, 'crossed', 'Deck regular', () =>
        say(
          'Deck regular',
          'Best view in town, and it costs two hundred yen to get in.',
          "You can see our shop from here. No you can't. I made that up.",
        ),
      );
      k.man(6, 6.0, -9.2, -0.3, 'smoke', 'Girl by the wall', () =>
        say('Girl by the wall', "Lovely night. I'm not going home until the trains start."),
      );
      k.man(13, 12.2, -9.4, 0.8, 'wave', 'Guy in coveralls', () =>
        say('Guy in coveralls', 'Straight from work. I smell like gear oil and I do not care.'),
      );
      for (const [i, x, z, h, p] of [
        [4, -1.0, -9.6, 1.9, 'peace'],
        [8, 0.2, -8.6, -1.9, 'can'],
        [10, -13.6, -8.4, 2.4, 'hips'],
        [15, -3.5, 13.0, 0.1, 'pockets'],
      ])
        k.man(i, x, z, h, p, null);
      crate(k, -0.4, -8.0, C.wood);
      table(k, 17, -8.2, 1.0, 0.6, 0.55);
    },
  },
};
Object.assign(PLACE, FERRY);
// the garages under the big city: the same kind of place, each with its own name, paint and cars
for (const own of GARAGES) {
  const name = own.name[0].toUpperCase() + own.name.slice(1);
  PLACE[own.at] = { ...PLACE.garage, title: [own.names[0], name], own, out: [-24, 19.2, 'Drive up to the street'] };
  HALF[own.at] = HALF.garage;
}
for (const [id, p] of Object.entries(FERRY)) HALF[id] = p.half;
function make(id) {
  const P = PLACE[id],
    W = new THREE.Scene(),
    k = {
      W,
      q: new Batch(),
      L: [],
      lamp: [],
      r: rng(id.length * 331 + 5),
      walls: [],
      round: [],
      people: [],
      talks: [],
      cars: [],
      solid(a, c, d, e) {
        this.walls.push([a, c, d, e]);
      },
      car(n, col, x, z, h, off, ex) {
        const c = makeCar(n, col, off, ex);
        c.g.position.set(x, 0, z);
        c.g.rotation.y = -h;
        W.add(c.g);
        this.cars.push({ x, z, h, t: TYPES[n] });
        return c;
      },
      man(i, x, z, h, pose, name, lines) {
        const who = CAST[name] || extra(i),
          p = makePerson({ ...who, smoke: pose === 'smoke', name: name || undefined, pose }).at(x, z, h);
        W.add(p.g);
        this.people.push(p);
        this.walls.push([x - 0.3, x + 0.3, z - 0.3, z + 0.3]);
        if (name && lines) this.talks.push({ x, z, name, lines });
        return p;
      },
    };
  if (PLACE[id].dawn) {
    k.sky = dawnDome();
    W.add(k.sky.mesh);
  } else if (!P.low && id !== 'hold') W.add(skyDome());
  P.build(k);
  W.add(k.q.mesh(litMat()));
  W.add(glows(k.lamp, 0.001));
  k.pick = picker(k.L);
  k.P = P;
  k.smoke = puffs(W);
  k.skid = marks(W);
  k.id = id;
  return k;
}
function off() {
  const go = (text, step, o) => ({
    text,
    do: () => {
      park.next = { step, o };
      home = 0.01;
    },
  });
  const boat = !!FERRY[W0.id];
  G.talk([
    {
      who: '',
      text: 'Head off?',
      choices: [
        ...(W0.id === 'island' || W0.id === 'hold' ? [go('Back to Daikoku', 16)] : []),
        go('Drive back the long way, on the town road', 15, { from: 2500, dir: -1 }),
        go('Downtown', 19),
        go('To the lot, with everybody', 6),
        ...(W0.id === 'hold' ? [go('Back to the export quay', 21, { at: 'export' })] : []),
        ...(W0.P.own ? [go('Back up to the street', 25, { at: W0.street })] : []),
        ...(W0.id === 'island' || W0.id === 'hold' || boat || W0.P.own
          ? []
          : [
              go(W0.id === 'garage' ? 'Up to the top deck' : 'Down to the underground garage', 22, {
                at: W0.id === 'garage' ? 'deck' : 'garage',
              }),
            ]),
        ...(S().home ? [go('Home', 13)] : []),
        { text: 'Stay' },
      ],
    },
  ]);
}
// the camera does not go through walls or pillars: walk out from the car and stop short of the first one
function reach(cx, cz, x, z) {
  for (let i = 1; i <= 20; i++) {
    const f = i / 20,
      px = cx + (x - cx) * f,
      pz = cz + (z - cz) * f;
    if (
      W0.walls.some(([a, b, c, d]) => b - a > 0.6 && px > a - 0.25 && px < b + 0.25 && pz > c - 0.25 && pz < d + 0.25)
    )
      return Math.max(0.3, (i - 1) / 20);
  }
  return 1;
}
export const park = {
  id: 'park',
  view: [0, 190, -110, 110, 0, -1],
  backdrop: true,
  world: new THREE.Scene(),
  inner: new THREE.Scene(),
  closing: false,
  done: false,
  free: true,
  arrows: true,
  quick: 1.4,
  homeable: true,
  build() {},
  enter() {
    uni.uMode.value = 1;
  },
  leave() {
    cockpit(null, 0, G || {});
    gauge(null);
    if (car) {
      car.g.parent?.remove(car.g);
      car = null;
    }
  },
  hush() {},
  idle() {},
  place: () => W0?.id,
  me: () =>
    car && {
      x: car.x,
      y: 0,
      z: car.z,
      h: car.h,
      vx: Math.sin(car.h) * car.vx,
      vz: -Math.cos(car.h) * car.vx,
      s: car.steer,
    },
  start(g, o) {
    if (car) this.leave();
    G = g;
    const id = PLACE[o?.at] ? o.at : 'garage';
    if (!built.has(id)) built.set(id, make(id));
    W0 = built.get(id);
    this.world = W0.W;
    this.indoor = !!PLACE[id].low || id === 'hold';
    if (o?.back) W0.street = o.back;
    t = 0;
    home = 0;
    cur = null;
    cam3 = null;
    camM = 0;
    this.closing = this.done = false;
    this.next = null;
    G.look.ty = 0;
    G.foot = false;
    park.to = o?.to || 'isle';
    park.landed = false;
    W0.view = W0.later = null;
    W0.morning = false;
    this.cut = (f) => G.cut(f, 0.6);
    this.tyres = null;
    W0.spots ||= W0.P.spots?.(W0, G, {
      talk: (l) => G.talk(l),
      cut: (f) => G.cut(f, 0.6),
      tyres: (kind) => this.fit(kind),
    });
    W0.smoke.clear();
    W0.skid.clear();
    Object.assign(D, { G, smoke: W0.smoke, skid: W0.skid, t: 0 });
    car = ownCar(S());
    W0.W.add(car.g);
    const T = tune(S().parts, S().damage, S());
    T.top = Math.min(T.top, 20);
    const [x, z, h] = W0.P.start;
    Object.assign(car, {
      x,
      z,
      h,
      y: 0,
      vx: 2,
      vy: 0,
      r: 0,
      steer: 0,
      gear: 1,
      shift: 0,
      rpm: 1200,
      ax: 0,
      spin: 0,
      spinR: 0,
      slip: 0,
      load: 0,
      dr: 0,
      inS: 0,
      last: null,
      tune: T,
      own: T,
    });
    if (!S().seen.includes(id)) S().seen.push(id);
    G.store();
    G.say(...W0.P.title, false);
  },
  // the old man's spare tyres: yours again when you leave
  fit(kind) {
    const T = car.own;
    car.tune =
      kind === 'slidey'
        ? { ...T, slide: Math.max(1.15, T.slide * 0.75), loose: T.loose + 5, spin: T.spin + 0.4 }
        : kind === 'grippy'
          ? { ...T, slide: T.slide * 1.3, loose: Math.max(2, T.loose - 3) }
          : T;
    G.sub('', kind ? 'On they go. He does the nuts up by feel.' : 'Back on your own.', 4);
  },
  key(k) {
    if (k === 'home') {
      if (!home && !G.busy) off();
      return;
    }
    if (G.busy || home) return;
    if (k === 'c') camM = 1 - camM;
    if (k === 'back' && cur) {
      const c = cur;
      cur = null;
      G.prompt();
      c.act();
    }
  },
  frame(g, dt, st) {
    G = g;
    const { clamp, mix, look, cam, keys: K, touch: Tc } = G,
      live = st === 'ride',
      c = car,
      k = W0;
    if (!c) return;
    t += dt;
    D.t = t;
    G.foot = false;
    const on = (...q) => (q.some((x) => K.has(x)) ? 1 : 0);
    let steer = clamp(on('d', 'ArrowRight') - on('a', 'ArrowLeft') + (Tc.r || 0) - (Tc.l || 0) + G.stick[0], -1, 1),
      gas = Math.max(on('w', 'ArrowUp'), Tc.g || 0, G.trig[1]),
      brake = Math.max(on('s', 'ArrowDown'), Tc.b || 0, G.trig[0]),
      hand = Math.max(on(' '), Tc.hb || 0, G.btn.a ? 1 : 0);
    if (G.busy || home || k.view) {
      steer = hand = gas = 0;
      brake = 1;
      if (Math.abs(c.vx) < 0.6) {
        brake = 0;
        c.vx = c.vy = c.r = 0;
      }
    }
    const ox = c.x,
      oz = c.z;
    step(c, live ? { steer, gas, brake, hand } : { steer: 0, gas: 0, brake: 1, hand: 0 }, dt);
    // solid things. A few goes so a corner can't squeeze the car through
    for (let n = 0; n < 3; n++) {
      for (const box of k.walls) {
        const o = against(c, box);
        if (o) {
          const v = bump(c, o.x, o.z, o.d);
          if (v > 1.5) G.audio?.hit?.(120, 0.16, Math.min(0.5, v / 14), 'lowpass');
        }
      }
      for (const q of k.cars) {
        const o = overlap(c, q);
        if (o) {
          const v = bump(c, o.x, o.z, o.d);
          if (v > 1.5) G.audio?.hit?.(150, 0.14, Math.min(0.5, v / 14), 'lowpass');
        }
      }
    }
    const [X, Z] = HALF[k.id];
    c.x = clamp(c.x, -X - 0.5, X + 0.5);
    c.z = clamp(c.z, -Z + 0.8, Z + 1.0);
    // the ferry: she sails as you come aboard, and the bow is shut until she's in
    let there = true;
    if (k.P.run) {
      there = k.P.run(k, t);
      if (!there) c.x = Math.min(c.x, X - 1.6);
      else if (!this.landed) {
        this.landed = true;
        G.say(this.to === 'isle' ? '風見島' : 'フェリー乗り場', 'She is in. Drive off when you like', false);
        G.audio?.hit?.(160, 0.2, 1.2, 'lowpass');
      }
      c.x = Math.max(c.x, -X + 0.8);
    }
    // up and down the hill: sit the car on the slope
    const H = k.P.height;
    c.y = H ? H(c.x, c.z) : 0;
    seatCar(c, dt);
    // out of the way while you're out of it
    c.g.visible = !k.view;
    if (H) {
      const sx = Math.sin(c.h),
        cz = Math.cos(c.h);
      c.g.rotation.x += Math.atan2(H(c.x + sx * 1.3, c.z - cz * 1.3) - H(c.x - sx * 1.3, c.z + cz * 1.3), 2.6);
      c.g.rotation.z += Math.atan2(H(c.x + cz * 0.8, c.z + sx * 0.8) - H(c.x - cz * 0.8, c.z - sx * 0.8), 1.6);
    }
    trail(c, dt);
    k.smoke.run(dt);
    if (live) burn(G, Math.hypot(c.x - ox, c.z - oz), dt);
    for (const p of k.people)
      p.step(dt, t + p.x, Math.hypot(p.x - c.x, p.z - c.z) < 9 ? [c.x, c.z] : null, !!p.name && G.speaker === p.name);
    const wideV = clamp(1.6 / cam.aspect, 1, 1.5),
      yaw = look.yaw * R3,
      pr = look.pitch * R3,
      sp = Math.hypot(c.vx, c.vy),
      low = !!k.P.low || k.id === 'hold';
    cam3 = swing(c, cam3, c.h, dt);
    cam.up.set(0, 1, 0);
    cockpit(c, camM, G, dt);
    if (camM) {
      const a = c.h + yaw;
      V.set(cam.position.x + Math.sin(a), cam.position.y - 0.05 + pr, cam.position.z - Math.cos(a));
      cam.fov = 66 * mix(1, wideV, 0.5);
    } else {
      const a = cam3 + yaw * 1.6,
        d = 6.0 + sp * 0.06,
        tx = c.x - Math.sin(a) * d,
        tz = c.z + Math.cos(a) * d,
        f = reach(c.x, c.z, tx, tz);
      cam.position.set(
        c.x + (tx - c.x) * f,
        clamp((low ? 2.35 : 2.5) - pr * 1.6 + (1 - f) * 0.8, 0.6, low ? 3.1 : 6),
        c.z + (tz - c.z) * f,
      );
      cam.position.y += c.y;
      V.set(c.x + Math.sin(a) * 2, 0.9 + c.y, c.z - Math.cos(a) * 2);
      cam.fov = (60 + sp * 0.35 + (1 - f) * 18) * mix(1, wideV, 0.5);
    }
    cam.lookAt(V);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    uni.uDens.value = low ? 0.006 : 0.004;
    uni.uFog.value.setRGB(...(low ? [0.03, 0.018, 0.008] : [0.05, 0.04, 0.058]));
    uni.uAmb.value.setRGB(...(low ? [0.075, 0.062, 0.05] : [0.07, 0.07, 0.092]));
    uni.uSC.value.set(0, 0, 0);
    k.P.tick?.(k, G, dt, t);
    k.pick(cam);
    for (let i = 1; i < 4; i++) uni.uHC.value[i].set(0, 0, 0);
    c.g.updateMatrixWorld(true);
    uni.uHP.value[0].set(0, 0.62, -2.3).applyMatrix4(c.g.matrixWorld);
    uni.uHD.value[0].set(0, -0.045, -1).transformDirection(c.g.matrixWorld);
    uni.uHC.value[0].set(1.7, 1.45, 1.05).multiplyScalar(0.9);
    if (!live) return;
    G.audio?.drive({
      rpm: c.rpm,
      load: c.load,
      engine: 0.9,
      pipe: exhaust(S().parts),
      turbo: turbo(S()),
      radio: 1,
      inside: low ? 1 : 0.6,
      v: sp,
      open: low ? 0.15 : 0.9,
      squeal: clamp((c.slip - 2.4) / 6, 0, 1) * 0.6,
      sea: 0,
    });
    if (home) {
      home += dt;
      this.closing = true;
      G.prompt();
      G.goal('');
      if (home > 1.2) this.done = true;
      return;
    }
    if (G.busy) {
      cur = null;
      return;
    }
    cur = null;
    if (k.view) {
      cur = k.view.act
        ? { label: k.view.label, act: k.view.act }
        : { label: 'Get back in', act: () => this.cut(() => (k.view = null)) };
      G.prompt('back', cur.label);
      G.goal('');
      return;
    }
    if (k.spots && sp < 2) {
      const s = k.spots.find((q) => Math.hypot(q[0] - c.x, q[1] - c.z) < q[4]);
      if (s) cur = { label: s[2], act: s[3] };
    }
    if (!cur && sp < 1.6) {
      const near = k.talks.map((p) => [Math.hypot(p.x - c.x, p.z - c.z), p]).sort((a, b) => a[0] - b[0])[0];
      if (near && near[0] < 6) cur = { label: `Talk to ${near[1].name}`, act: () => G.talk(near[1].lines()) };
    }
    const [outX, outZ, label] = k.P.out;
    // driving up a ramp is enough: no button needed
    const ramp =
      FERRY[k.id] && there && !G.busy && Math.abs(c.z) < 3.4 && sp > 0.5 && c.x * Math.sign(outX) > Math.abs(outX) + 1;
    if (ramp) {
      this.next = { step: 22, o: { at: k.P.run ? this.to : 'ferry', to: k.P.aboard } };
      home = 0.01;
    }
    if (!cur && there && sp < 3 && Math.hypot(c.x - outX, c.z - outZ) < 5.5) {
      // on and off the boat goes straight there; everywhere else asks where to
      const to = k.P.run ? this.to : k.P.aboard && 'ferry';
      const street = () => {
        this.next = { step: 25, o: { at: k.street } };
        home = 0.01;
      };
      cur = {
        label,
        act: k.P.own
          ? street
          : to
            ? () => {
                this.next = { step: 22, o: { at: to, to: k.P.aboard } };
                home = 0.01;
              }
            : off,
      };
    }
    if (cur) G.prompt('back', cur.label);
    else if (t < 9)
      G.hint(
        G.padOn
          ? 'RT gas, LT brake, A handbrake, RB camera'
          : matchMedia('(pointer: coarse)').matches
            ? 'Hold Go and steer'
            : 'W gas, S brake, A D steer, Space handbrake, C camera',
      );
    else G.hint('');
    if (FERRY[k.id]) {
      G.goal(
        k.P.run
          ? there
            ? 'Drive off over the bow when you like'
            : 'Crossing. Have a slide on the deck, or just look at the water'
          : t < 20
            ? k.id === 'quay'
              ? 'Drive up the ramp onto the ferry'
              : 'Slide around. Drive back aboard whenever you like'
            : '',
      );
      return;
    }
    G.goal(
      t < 25
        ? `Slide around. Stop by somebody to talk, or ${k.id === 'deck' ? 'take the ramp down' : 'head back up the way you came'}`
        : '',
    );
  },
  chart() {
    if (!car) return null;
    return {
      me: [car.x, car.z, car.h],
      span: 70,
      boxes: W0.walls,
      dots: W0.cars.map((q) => [q.x, q.z, '#ff7ac8', 3]),
      goal: [W0.P.out[0], W0.P.out[1]],
    };
  },
  end: () => ({ title: '', text: '' }),
  skipTo() {
    this.next = { step: 6 };
  },
  go(g, to, o) {
    t = to;
    if (o.at)
      (Object.assign(car, { x: o.at[0], z: o.at[1], h: o.at[2] ?? car.h, vx: o.v ?? 0, vy: 0, r: 0 }), (cam3 = car.h));
    if (o.cam != null) camM = o.cam;
  },
  info: () => ({
    t,
    at: W0?.id,
    b: car && [+car.x.toFixed(1), +car.z.toFixed(1)],
    h: car && +car.h.toFixed(2),
    v: car && +car.vx.toFixed(1),
    cur: cur?.label,
    home,
  }),
};
