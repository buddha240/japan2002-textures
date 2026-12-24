// The car ferry Umikaze Maru and Kazami Island (both made up). Drive aboard at the docks, ride over, drive off
// and slide about for as long as you like. No sailing times: she goes when you do.
import { Batch, litMat, sodium } from './common.js';
import { sign, lampPost, ground, vending, cone, tires, crate } from './props.js';
import { vendTex } from './land.js';
import { SIZE, height, tick, spots, build } from './isle.js';
import { TYPES, meetLook } from './cars.js';

const HULL = [0.06, 0.09, 0.2],
  WHITE = [0.55, 0.56, 0.54],
  RUST = [0.3, 0.05, 0.03],
  SEA = [0.025, 0.06, 0.11],
  STEEL = [0.2, 0.21, 0.23],
  say =
    (who, ...x) =>
    () =>
      x.map((text) => ({ who, text })),
  CROSSING = 40;

// open water all round, with the odd lick of light on it
function sea(k, far = 160) {
  const w = 1500; // well past where it has faded into the sky
  k.q.quad([-w, -1.8, w], [w, -1.8, w], [w, -1.8, -w], [-w, -1.8, -w], SEA, -1);
  // (the same throws the old flecks took, so everything after them stays put)
  for (let i = 0; i < 520; i++) k.r();
}
const rail = (k, x, z, w, d) => {
  const long = w > d,
    n = Math.ceil((long ? w : d) / 2);
  for (let i = 0; i <= n; i++) {
    const f = i / n - 0.5;
    k.q.box(x + (long ? f * w : 0), 0.55, z + (long ? 0 : f * d), 0.1, 1.1, 0.1, WHITE);
  }
  for (const y of [0.55, 1.1]) k.q.box(x, y, z, long ? w : 0.08, 0.08, long ? 0.08 : d, WHITE);
  k.walls.push([
    x - Math.max(w, 0.3) / 2,
    x + Math.max(w, 0.3) / 2,
    z - Math.max(d, 0.3) / 2,
    z + Math.max(d, 0.3) / 2,
  ]);
};
// the wheelhouse and funnel, along one side
function upperWorks(q, x, z) {
  q.box(x, 2, z, 14, 4, 3.4, WHITE);
  for (let i = -6; i <= 6; i += 1.5) q.box(x + i, 2.4, z + 1.72, 0.9, 0.9, 0.05, [1.0, 0.82, 0.5], 1.3);
  q.box(x + 2, 4.8, z, 7, 1.6, 3, WHITE);
  q.box(x + 2, 4.9, z + 1.52, 6.4, 0.7, 0.05, [0.5, 0.9, 1.0], 0.9);
  q.box(x - 3.5, 5.6, z, 1.8, 3.2, 1.8, RUST, 0.12);
  q.box(x - 3.5, 7.0, z, 1.9, 0.4, 1.9, [0.03, 0.03, 0.03]);
  q.box(x + 2, 6.4, z, 0.16, 1.8, 0.16, STEEL);
  q.box(x + 2, 7.4, z, 0.3, 0.3, 0.3, [1, 1, 1], 6);
}
// a little harbour face: asphalt down to the water and a ramp at x
function quayside(k, X, Z) {
  ground(k, -X, X, -Z, Z, [0.11, 0.11, 0.115], 4);
  k.q.box(0, -1.1, 0, X * 2 + 0.4, 2.1, Z * 2 + 0.4, [0.14, 0.135, 0.13]);
  for (let z = -Z + 3; z < Z; z += 6) k.q.box(X - 0.4, 0.3, z, 0.7, 0.6, 2.6, [0.75, 0.55, 0.03], 0.15);
}
// her alongside, stern ramp down, as seen from the shore
function moored(k, x, z) {
  const q = k.q;
  q.box(x + 16, -0.55, z, 24, 2.2, 13, HULL);
  q.box(x + 16, 0.62, z, 24.2, 0.16, 13.2, WHITE);
  for (const s of [-6.3, 6.3]) q.box(x + 16, 1.2, z + s, 24, 1.1, 0.4, HULL);
  upperWorks(q, x + 18, z - 4.6);
  q.quad([x, 0.02, z - 3], [x, 0.02, z + 3], [x + 4.2, 0.7, z + 3], [x + 4.2, 0.7, z - 3], STEEL);
  sign(k, 'うみかぜ丸', 'CAR FERRY', x + 14, 1.7, z + 6.55, 6, 1.0, 0, '#f1ead8', '#14345a', 'brush');
}

export const FERRY = {
  quay: {
    title: ['フェリー乗り場', 'The ferry berth at the docks'],
    half: [30, 20],
    start: [-22, 8, 1.57],
    out: [27, 0, 'Drive aboard'],
    aboard: 'isle',
    build(k) {
      const [X, Z] = this.half;
      sea(k);
      quayside(k, X, Z);
      moored(k, X + 0.5, 0);
      rail(k, 0, -Z + 0.2, X * 2, 0.3);
      rail(k, 0, Z - 0.2, X * 2, 0.3);
      rail(k, X - 0.2, -11.5, 0.3, 16);
      rail(k, X - 0.2, 11.5, 0.3, 16);
      for (const [x, z] of [
        [-12, -16],
        [8, -16],
        [-12, 16],
        [22, 9],
      ])
        lampPost(k, x, z, 9);
      vending(k, -4, -18.6, '#1c4fa0', vendTex);
      sign(k, '風見島 行き', 'FOR KAZAMI ISLAND', 20, 3.4, -8, 6, 1.1, -0.5, '#14345a', '#fff6e0', 'brush');
      for (const [x, z] of [
        [10, -5],
        [10, 5],
        [18, -5],
        [18, 5],
      ]) {
        cone(k, x, z);
        k.round.push([x, z, 0.3]);
      }
      k.man(
        5,
        21,
        -6.4,
        -1.2,
        'wave',
        'Ramp man',
        say('Ramp man', 'Straight up the ramp, nice and easy.', 'No tickets tonight. Nobody is counting.'),
      );
    },
  },
  ferry: {
    title: ['うみかぜ丸', 'On the car ferry'],
    half: [24, 9],
    start: [-19, 2, 1.57],
    out: [21, 0, 'Drive off'],
    build(k) {
      const [X, Z] = this.half,
        q = k.q;
      ground(k, -X, X, -Z, Z, [0.085, 0.095, 0.09], 3);
      q.box(0, -1.15, 0, X * 2 + 0.4, 2.2, Z * 2 + 0.4, HULL);
      q.box(0, -1.9, 0, X * 2 + 0.6, 0.3, Z * 2 + 0.6, RUST);
      sea(k);
      for (let x = -X + 3; x < X - 2; x += 6)
        for (const z of [-2.6, 2.6]) q.box(x, 0.008, z, 3, 0.012, 0.12, [0.7, 0.55, 0.05], 0.12);
      rail(k, 0, -Z, X * 2, 0.3);
      rail(k, 0, Z, X * 2, 0.3);
      rail(k, -X, 0, 0.3, Z * 2);
      upperWorks(q, -2, -Z - 1.6);
      for (const x of [-18, 0, 16]) lampPost(k, x, Z - 0.6, 5);
      for (const x of [-22, 22]) k.L.push({ p: [x, 4, 0], c: sodium(0.8), r: 12 });
      k.car('kei', TYPES.kei.cols[1], -12, -6.6, 1.57, false, meetLook(1, 'kei'));
      k.car('wg', TYPES.wg.cols[2], 3, -6.6, -1.57, false, meetLook(6, 'wg'));
      k.man(
        3,
        -5.5,
        7.6,
        3.14,
        'can',
        'Passenger',
        say('Passenger', 'The city looks small from out here.', 'Lean on the rail a minute. It is worth it.'),
      );
      // the bow ramp, up until she's in
      const r = new Batch();
      r.box(3, 0.05, 0, 6, 0.12, 8, STEEL);
      for (const z of [-4, 4]) r.box(3, 0.35, z, 6, 0.5, 0.15, [0.75, 0.55, 0.03], 0.2);
      k.ramp = r.mesh(litMat());
      k.ramp.position.set(X, 0, 0);
      k.W.add(k.ramp);
      // lights and foam that slide past, so you can tell she's moving
      const s = new Batch();
      for (let i = 0; i < 90; i++) {
        const z = (k.r() < 0.5 ? -1 : 1) * (Z + 1.5 + k.r() * k.r() * 40);
        s.box(-90 + k.r() * 180, -1.72, z, 2 + k.r() * 4, 0.03, 0.14, [0.7, 0.8, 0.95], 0.7);
      }
      for (let i = 0; i < 40; i++)
        s.box(
          -90 + k.r() * 180,
          k.r() * 3,
          (k.r() < 0.5 ? -1 : 1) * (95 + k.r() * 40),
          0.6,
          0.6,
          0.6,
          [1.0, 0.72, 0.36],
          3,
        );
      k.wake = [0, 180].map(() => {
        const m = s.mesh(litMat());
        k.W.add(m);
        return m;
      });
    },
    // every frame while you're aboard. Returns true once she's alongside
    run(k, t) {
      const there = t > CROSSING,
        // eases up to speed and eases in at the far side
        way =
          t < 6
            ? (t * t) / 12
            : t < CROSSING - 6
              ? t - 3
              : there
                ? CROSSING - 6
                : CROSSING - 6 - (CROSSING - t) ** 2 / 12;
      k.wake.forEach((m, i) => (m.position.x = ((((i * 180 - way * 7) % 360) + 540) % 360) - 180));
      k.ramp.rotation.z = 1.15 * (1 - Math.min(1, Math.max(0, t - CROSSING) / 2.5));
      return there;
    },
  },
  isle: {
    title: ['風見島', 'Kazami Island'],
    half: SIZE,
    start: [-87, 0, 1.57],
    out: [-92, 0, 'Drive back aboard'],
    aboard: 'quay',
    dawn: true,
    height,
    tick,
    spots,
    build(k) {
      const [X, Z] = this.half,
        q = k.q;
      sea(k, 240);
      ground(k, -X, X, -Z, Z, [0.1, 0.1, 0.105], 4);
      q.box(0, -1.15, 0, X * 2 + 3, 2.2, Z * 2 + 3, [0.12, 0.11, 0.09]);
      rail(k, 0, -Z, X * 2, 0.3);
      // open along the beach, the rail picks up again past it
      rail(k, 28.5, Z, 133, 0.3);
      k.walls.push([-95, -38, Z, Z + 0.3]);
      rail(k, X, 0, 0.3, Z * 2);
      rail(k, -X, -37, 0.3, 66);
      rail(k, -X, 21, 0.3, 34);
      build(k);
      // where she ties up
      q.quad([-X - 5, -0.4, -4], [-X - 5, -0.4, 4], [-X, 0.02, 4], [-X, 0.02, -4], STEEL);
      moored({ ...k, q }, -X - 34, 0);
      // two rings of cones to link up, and a long sweeper painted between them
      for (const cx of [-16, 18])
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2,
            x = cx + Math.cos(a) * 5,
            z = Math.sin(a) * 5;
          cone(k, x, z);
          k.round.push([x, z, 0.3]);
        }
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2;
        for (const [cx, rr] of [
          [-16, 12],
          [18, 14],
        ])
          if (i % 2) q.box(cx + Math.cos(a) * rr, 0.01, Math.sin(a) * rr, 0.5, 0.012, 0.5, [0.62, 0.62, 0.58], 0.1);
      }
      for (const [x, z] of [
        [-X + 2, -Z + 2],
        [X - 2, -Z + 2],
        [X - 2, Z - 2],
        [-X + 2, Z - 2],
        [1, -Z + 2],
      ]) {
        tires(k, x, z, 4);
        k.round.push([x, z, 0.8]);
      }
      // the island store, and its machines
      q.box(14, 1.6, -Z - 0.5, 12, 3.2, 1, WHITE);
      q.box(14, 1.4, -Z + 0.03, 10.6, 2.2, 0.05, [0.7, 0.85, 0.8], 0.7);
      for (let x = 9.5; x < 19; x += 1.2) q.box(x, 1.4, -Z + 0.07, 0.08, 2.2, 0.03, STEEL);
      sign(k, 'しおさい商店', 'ISLAND STORE', 14, 2.95, -Z + 0.12, 9, 0.9, 0, '#0f5a2c', '#eafff0');
      vending(k, 22, -Z + 0.6, '#b3201c', vendTex);
      vending(k, 23.6, -Z + 0.6, '#1c4fa0', vendTex);
      k.L.push({ p: [14, 3, -Z + 3], c: [1.0, 1.3, 1.15], r: 12 });
      for (const x of [-30, 1, 32]) for (const z of [-Z + 1, Z - 1]) lampPost(k, x, z, 9);
      [
        ['s1', -30, 31, 3.14, 2],
        ['rx', -22, 31, 3.1, 0],
        ['gt', 26, 31, 3.16, 3],
        ['s2', 34, 31, 3.14, 6],
      ].forEach(([n, x, z, h, look], i) =>
        k.car(n, TYPES[n].cols[i % TYPES[n].cols.length], x, z, h, i === 1, meetLook(look, n)),
      );
      crate(k, -12, 30);
      crate(k, -11.4, 30.3);
      k.man(
        1,
        -26,
        28,
        0.2,
        'crossed',
        'Kenji',
        say(
          'Kenji',
          'You actually brought it on the boat.',
          'Link both cone rings. I will pretend I did not see if you miss.',
        ),
      );
      k.man(4, -18, 28.4, 0, 'peace', 'Mio', say('Mio', 'No neighbours out here. Make all the noise you like.'));
      k.man(
        8,
        30,
        28,
        -0.3,
        'can',
        'Tasha',
        say('Tasha', 'The store lady gave me a free one. Go say hello.', 'Last boat is whenever we are done.'),
      );
      k.man(
        10,
        9,
        -Z + 2.4,
        3.14,
        'hips',
        'Store lady',
        say('Store lady', 'Cold drinks in the machines. Hot ones too.', 'Come back over any time, dear.'),
      );
    },
  },
};
