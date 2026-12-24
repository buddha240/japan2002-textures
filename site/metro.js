// The big city, off its own exit: two wide avenues, two rings, side streets that wind, towers lit all night,
// places to eat and drink, hotels with somewhere to leave the car, and garages under the ground.
import { facades } from './facade.js';
import { cockpit } from './cockpit.js';
import { THREE, uni, Batch, litMat, signMat, canvasTex, glows, rng, sodium } from './common.js';
import { picker, skyDome, board } from './land.js';
import { makeCar, ownCar, TYPES } from './cars.js';
import { makePerson, extra } from './people.js';
import { walk } from './walk.js';
import { D, step, puffs, marks, seatCar, swing, trail, bump, against } from './drive.js';
import { tune, exhaust, turbo } from './parts.js';
import { burn, gauge } from './fuel.js';
import { nightLot } from './nightlife.js';
import { EATS, BARS, GARAGES, KARAOKE, HOTELS } from './eats.js';

const EDGE = 640,
  CELL = 13,
  R3 = Math.PI / 180,
  V = new THREE.Vector3();
const line = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
// every street: half its width and the points along its middle
const STREETS = [
  {
    w: 9,
    p: [
      [-EDGE, 0],
      [EDGE, 0],
    ],
  },
  {
    w: 9,
    p: [
      [0, -EDGE],
      [0, EDGE],
    ],
  },
  { w: 6, p: line(96, (t) => [Math.cos(t * Math.PI * 2) * 245, Math.sin(t * Math.PI * 2) * 245]) },
  { w: 6, p: line(160, (t) => [Math.cos(t * Math.PI * 2) * 485, Math.sin(t * Math.PI * 2) * 485]) },
  // the winding side streets: two near the middle and two further out, each way
  ...[
    [112, 26, 55, 600],
    [355, 34, 68, 540],
  ].flatMap(([at, sway, wave, reach]) =>
    [-1, 1].flatMap((m) => [
      { w: 4.5, p: line(200, (t) => [(t * 2 - 1) * reach, m * at + sway * Math.sin(((t * 2 - 1) * reach) / wave)]) },
      {
        w: 4.5,
        p: line(200, (t) => [
          m * (at + 6) + sway * Math.sin(((t * 2 - 1) * reach) / (wave - 9) + 1),
          (t * 2 - 1) * reach,
        ]),
      },
    ]),
  ),
  // short cuts across the corners
  ...[
    [-200, -195],
    [50, 45],
    [-455, 185],
    [260, -420],
    [230, 270],
    [-430, -400],
  ].map(([x, z], i) => ({
    w: 4,
    p: line(50, (t) => [
      x + t * 150 + 14 * Math.sin(t * 9),
      z + (i < 2 ? t * 150 - 14 * Math.sin(t * 9) : i % 2 ? t * 130 : -t * 130 + 130),
    ]),
  })),
];
// how far a spot is from the nearest kerb. Each stretch of street is filed under the squares it is near,
// so asking only looks at the streets round about (anything over about 40 m just reads as far)
const NEAR = new Map();
for (const s of STREETS)
  for (let i = 0; i < s.p.length - 1; i++) {
    const [ax, az] = s.p[i],
      [bx, bz] = s.p[i + 1],
      m = s.w + 40,
      seg = [ax, az, bx - ax, bz - az, s.w];
    for (let x = Math.floor((Math.min(ax, bx) - m) / 40); x <= Math.floor((Math.max(ax, bx) + m) / 40); x++)
      for (let z = Math.floor((Math.min(az, bz) - m) / 40); z <= Math.floor((Math.max(az, bz) + m) / 40); z++) {
        const k = x * 1000 + z;
        if (!NEAR.has(k)) NEAR.set(k, []);
        NEAR.get(k).push(seg);
      }
  }
function kerb(x, z) {
  let best = 1e9;
  for (const [ax, az, dx, dz, w] of NEAR.get(Math.floor(x / 40) * 1000 + Math.floor(z / 40)) || []) {
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t) - w);
  }
  return best;
}
// somewhere to go. x z: where the kerb is, a: which way is in
const VENUES = [
  { kind: 'bar', at: 'barAka', x: -70, z: -12, a: 0, name: 'Bar Akari', names: ['酒場 灯り', 'BAR AKARI'] },
  { kind: 'hotel', at: 'hotelSora', x: 62, z: -12, a: 0, name: 'Hotel Sora', names: ['ホテル空', 'HOTEL SORA'] },
  {
    kind: 'sushi',
    at: 'sushiMetro',
    x: -70,
    z: 12,
    a: Math.PI,
    name: 'Uomaru Sushi',
    names: ['回転寿司 うおまる', 'UOMARU SUSHI  ¥120〜'],
  },
  { kind: 'bar', at: 'barTsuta', x: 12, z: 70, a: Math.PI / 2, name: 'Bar Tsuta', names: ['酒場 蔦', 'BAR TSUTA'] },
  {
    kind: 'hotel',
    at: 'hotelHoshi',
    x: -12,
    z: -72,
    a: -Math.PI / 2,
    name: 'Hotel Hoshizora',
    names: ['ホテル星空', 'HOTEL HOSHIZORA'],
  },
  { kind: 'bar', at: 'barNami', x: -12, z: 68, a: -Math.PI / 2, name: 'Bar Nami', names: ['酒場 波', 'BAR NAMI'] },
  {
    kind: 'hotel',
    at: 'hotelMinato',
    x: 188,
    z: 12,
    a: Math.PI,
    name: 'Hotel Minato',
    names: ['ホテル港', 'HOTEL MINATO'],
  },
  ...EATS,
  ...BARS,
  ...GARAGES,
  ...KARAOKE,
  ...HOTELS,
];
const spotIn = (v, u, d) => ({
  x: v.x + Math.cos(v.a) * u + Math.sin(v.a) * d,
  z: v.z + Math.sin(v.a) * u - Math.cos(v.a) * d,
});
const inLotArea = (x, z, m) =>
  VENUES.some((v) => {
    const dx = x - v.x,
      dz = z - v.z,
      u = dx * Math.cos(v.a) + dz * Math.sin(v.a),
      d = dx * Math.sin(v.a) - dz * Math.cos(v.a);
    return Math.abs(u) < 15 + m && d > -m && d < 25 + m;
  });

let G, W, L, town, pick, t, car, foot, cur, home, camM, cam3, smoke, skid, traffic, people, grid, posts;
const S = () => G.save;
const key = (x, z) => `${Math.floor(x / 32)},${Math.floor(z / 32)}`;
function nearWalls(x, z) {
  const out = [],
    i = Math.floor(x / 32),
    j = Math.floor(z / 32);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) out.push(...(grid.get(`${i + a},${j + b}`) || []));
  return out;
}
const addWall = (b) => {
  const k = key((b[0] + b[1]) / 2, (b[2] + b[3]) / 2);
  if (!grid.has(k)) grid.set(k, []);
  grid.get(k).push(b);
};
const leave = (to) => {
  metro.next = to;
  home = 0.01;
};
const back = () => [car.x, car.z, car.h, ...(foot ? [{ ...foot }] : [])];
const enterVenue = (v) => leave({ step: 21, o: { at: v.at, back: back() } });
// after a drink: a cab to a bed, and the car waits where it is
const FARE = 600;
function taxi() {
  const pay = (n, f) => () => {
    if (S().cash < n) return G.sub('', `That's ¥${n}. You will have to walk it.`, 4);
    S().cash -= n;
    G.store();
    G.audio?.door?.();
    f();
  };
  const beds = VENUES.filter((v) => v.kind === 'hotel')
    .map((v) => [v, Math.hypot(v.x - foot.x, v.z - foot.z)])
    .sort((a, b) => a[1] - b[1])
    .slice(0, 2);
  G.talk([
    {
      who: 'Taxi driver',
      text: 'The back door swings open by itself. Where to?',
      choices: [
        ...beds.map(([v]) => ({
          text: `${v.name}  ¥${FARE}`,
          do: pay(FARE, () => {
            const p = spotIn(v, -7.5, 14);
            leave({ step: 21, o: { at: v.at, back: [car.x, car.z, car.h, { x: p.x, z: p.z, h: v.a + Math.PI }] } });
          }),
        })),
        ...(S().home
          ? [
              {
                text: `Home  ¥${FARE * 3}`,
                do: pay(FARE * 3, () => {
                  delete S().tipsy;
                  G.store();
                  G.sub('', 'You doze the whole way. Kenji fetches the car in the morning.', 6);
                  leave({ step: 13 });
                }),
              },
            ]
          : []),
        { text: 'Not yet' },
      ],
    },
  ]);
}
// how far the nearest bed is
const bed = () =>
  VENUES.filter((v) => v.kind === 'hotel')
    .map((v) => [Math.hypot(v.x - foot.x, v.z - foot.z), v.name])
    .sort((a, b) => a[0] - b[0])[0];
// down the ramp: you come back up facing the street
const enterGarage = (v) => {
  const p = spotIn(v, 0, 9);
  leave({ step: 22, o: { at: v.at, back: [p.x, p.z, v.a + Math.PI] } });
};

function build() {
  W = metro.world;
  L = [];
  posts = [];
  grid = new Map();
  const q = new Batch(),
    r = rng(1999),
    GL = [],
    dark = [0.05, 0.05, 0.055];
  const flat = (x0, x1, z0, z1, y, c) => q.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], c);
  for (let x = -1400; x < 1400; x += 350)
    for (let z = -1400; z < 1400; z += 350) flat(x, x + 350, z, z + 350, -0.06, [0.07, 0.068, 0.07]);
  STREETS.forEach((s, n) => {
    let run = 0,
      lamps = 0;
    const lift = 0.004 * (STREETS.length - n);
    for (let i = 0; i < s.p.length - 1; i++) {
      const [ax, az] = s.p[i],
        [bx, bz] = s.p[i + 1],
        len = Math.hypot(bx - ax, bz - az),
        nx = -(bz - az) / len,
        nz = (bx - ax) / len,
        strip = (o0, o1, y, c, e, d0 = 0, d1 = len) => {
          const P = (d, o) => [ax + ((bx - ax) * d) / len + nx * o, y, az + ((bz - az) * d) / len + nz * o];
          q.quad(P(d0, o1), P(d1, o1), P(d1, o0), P(d0, o0), c, e);
        };
      strip(-s.w, s.w, lift, [0.12, 0.12, 0.13], 0);
      for (let d = 0; d < len; d += 9) strip(-0.08, 0.08, lift + 0.01, [0.6, 0.45, 0.05], 0.1, d, Math.min(len, d + 4));
      if (s.w > 5)
        for (const m of [-1, 1])
          strip(m * (s.w - 0.7) - 0.07, m * (s.w - 0.7) + 0.07, lift + 0.01, [0.55, 0.55, 0.52], 0.1);
      // lamps, alternating sides
      run += len;
      while (run > 24) {
        run -= 24;
        const d = len - run,
          m = (lamps++ & 1 ? 1 : -1) * (s.w + 0.9),
          x = ax + ((bx - ax) * d) / len + nx * m,
          z = az + ((bz - az) * d) / len + nz * m;
        if (kerb(x, z) < 0.3 || Math.abs(x) > EDGE || Math.abs(z) > EDGE) continue;
        q.box(x, 3.2, z, 0.16, 6.4, 0.16, [0.2, 0.2, 0.22]);
        q.box(x, 6.45, z, 0.7, 0.14, 0.34, [1, 0.5, 0.08], 2.4);
        GL.push({ p: [x, 6.3, z], c: sodium(1.1), s: 3.6 });
        L.push({ p: [x, 6, z], c: sodium(1.9), r: 9 });
        addWall([x - 0.2, x + 0.2, z - 0.2, z + 0.2]);
      }
    }
  });
  // upright neon on the walls that face a street
  const NEON = ['カラオケ', '居酒屋', '麻雀', 'らーめん', '写真', '酒場', 'ホテル', '珈琲'],
    HUE = ['#ff3b6a', '#ffb020', '#38e0ff', '#ff5030', '#7dff8a', '#c070ff', '#ff8ad0', '#ffe27a'],
    atlas = canvasTex(1024, 512, (c, w, h, sc = 1) => {
      NEON.forEach((word, i) => {
        const x0 = i * 128;
        c.fillStyle = '#0b0812';
        c.fillRect(x0, 0, 128, 512);
        if (sc >= 2) {
          c.fillStyle = 'rgba(255,255,255,0.035)';
          for (let sy = 14; sy < 498; sy += 8) c.fillRect(x0 + 12, sy, 104, 2);
          c.shadowColor = HUE[i];
          c.shadowBlur = 14;
        }
        c.strokeStyle = c.fillStyle = HUE[i];
        c.lineWidth = 8;
        c.strokeRect(x0 + 10, 10, 108, 492);
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        const step = Math.min(96, 460 / word.length);
        c.font = `900 ${step * 0.88}px "Noto Sans JP","Yu Gothic",sans-serif`;
        [...word].forEach((ch, idx) => c.fillText(ch, x0 + 64, 256 + (idx - (word.length - 1) / 2) * step));
        if (sc >= 2) {
          c.shadowBlur = 0;
          c.shadowColor = 'transparent';
          c.strokeStyle = 'rgba(20,22,28,0.9)';
          c.lineWidth = 5;
          c.strokeRect(x0 + 2.5, 2.5, 123, 507);
          c.fillStyle = 'rgba(180,190,200,0.45)';
          for (const [rx, ry] of [
            [x0 + 6, 6],
            [x0 + 118, 6],
            [x0 + 6, 502],
            [x0 + 118, 502],
          ]) {
            c.fillRect(rx, ry, 4, 4);
          }
        }
      });
    }),
    sp = [],
    su = [];
  const neon = (x, y, z, nx, nz, i) => {
    // a plate standing out from the wall, seen from both ways along the street
    const c = [
      [0.1, -3, 0, 1],
      [2.0, -3, 1, 1],
      [2.0, 3, 1, 0],
      [0.1, 3, 0, 0],
    ].map(([a, b, u, v]) => [
      [x + nx * a, y + b, z + nz * a],
      [(i + u) / 8, 1 - v],
    ]);
    for (const k of [0, 1, 2, 0, 2, 3]) {
      sp.push(...c[k][0]);
      su.push(...c[k][1]);
    }
  };
  // the towers
  const fc = facades();
  const tones = [
      [0.1, 0.1, 0.12],
      [0.15, 0.135, 0.125],
      [0.08, 0.1, 0.14],
      [0.18, 0.17, 0.16],
    ],
    glass = [
      [1, 0.86, 0.6],
      [0.8, 0.92, 1],
      [1, 0.7, 0.36],
    ];
  for (let x = -EDGE - 48; x <= EDGE + 48; x += CELL)
    for (let z = -EDGE - 48; z <= EDGE + 48; z += CELL) {
      const edge = kerb(x, z),
        size = 10.2 + r() * 1.8;
      if (edge < size / 2 + 2.2 || inLotArea(x, z, 8)) continue;
      // further out it is lower and plainer, with gaps in the back blocks, so the big map stays quick
      const outer = Math.hypot(x, z) > 300;
      if (outer && edge > 26 && r() < 0.45) continue;
      const out = Math.max(Math.abs(x), Math.abs(z)),
        mid = Math.max(0, 1 - Math.hypot(x, z) / 300),
        h = 9 + r() * 20 + mid * mid * 55 + (r() < 0.07 ? 30 : 0),
        col = tones[Math.floor(r() * 4)],
        k = glass[Math.floor(r() * 3)],
        near = edge < (outer ? 16 : 24);
      // the same walls, ledges, rooftops and neon as everywhere else with tall buildings
      const half = size / 2 + 0.07,
        side = kerb(x + half + 6, z) < kerb(x - half - 6, z) ? 1 : -1;
      fc.tower(q, x, z, 0, size, size, h, 0, r, side, !near);
      if (h > 55) q.box(x, h + 6, z, 0.3, 0.3, 0.3, [1, 0.12, 0.06], 2.2);
      if (out <= EDGE) addWall([x - size / 2, x + size / 2, z - size / 2, z + size / 2]);
      // shop windows at street level, and a sign or two
      if (near) {
        const faces = [
          [0, 1],
          [1, 0],
          [0, -1],
          [-1, 0],
        ].filter(([a, b]) => kerb(x + a * (half + 6), z + b * (half + 6)) < edge - 5);
        for (const [a, b] of faces) {
          q.box(
            x + a * half,
            1.5,
            z + b * half,
            a ? 0.06 : size - 1.6,
            2.5,
            b ? 0.06 : size - 1.6,
            k,
            0.32 + r() * 0.3,
          );
          // frames, a door and what is on show, so a shop front is not a blank sheet of light
          const wide = size - 1.6,
            bays = outer ? 2 : Math.max(2, Math.round(wide / 1.8));
          for (let n = 0; n <= bays; n++) {
            const u = (n / bays - 0.5) * wide,
              at = (o) => [x + a * (half + o) + (a ? 0 : u), z + b * (half + o) + (b ? 0 : u)];
            const [fx, fz] = at(0.06);
            q.box(fx, 1.5, fz, 0.12, 2.5, 0.12, dark);
            if (n === bays) break;
            const mid = u + wide / bays / 2,
              door = n === 1,
              tall = door ? 2.2 : 0.5 + ((n * 7 + Math.abs(Math.round(x))) % 5) * 0.22;
            q.box(
              x + a * (half + 0.06) + (a ? 0 : mid),
              0.25 + tall / 2,
              z + b * (half + 0.06) + (b ? 0 : mid),
              a ? 0.05 : (wide / bays) * (door ? 0.6 : 0.72),
              tall,
              b ? 0.05 : (wide / bays) * (door ? 0.6 : 0.72),
              door ? [0.03, 0.035, 0.05] : [0.1, 0.06, 0.05],
              door ? 0 : 0.12,
            );
          }
          q.box(
            x + a * (half + 0.3),
            3.05,
            z + b * (half + 0.3),
            a ? 0.6 : size - 1.4,
            0.35,
            b ? 0.6 : size - 1.4,
            [
              [0.7, 0.06, 0.04],
              [0.04, 0.2, 0.6],
              [0.05, 0.35, 0.12],
              [0.75, 0.45, 0.03],
            ][Math.floor(r() * 4)],
            0.5,
          );
          if (r() < 0.85) {
            const o = (r() - 0.5) * (size - 4),
              px = x + a * (half + 0.1) + (a ? 0 : o),
              pz = z + b * (half + 0.1) + (b ? 0 : o),
              n = Math.floor(r() * 8);
            neon(px, 7 + r() * 4, pz, a, b, n);
            if (r() < 0.35)
              L.push({
                p: [px + a * 2, 4, pz + b * 2],
                c: [
                  [1.2, 0.2, 0.4],
                  [1.2, 0.7, 0.1],
                  [0.2, 0.9, 1.2],
                ][n % 3],
                r: 6,
              });
          }
        }
      }
      if (h > 68) GL.push({ p: [x, h + 3, z], c: [1.7, 0.07, 0.04], s: 8, b: 0.45, o: r() });
    }
  // the places you can go into
  for (const v of VENUES) {
    const at = (u, d) => spotIn(v, u, d),
      mid = at(0, 12);
    nightLot({
      W,
      q,
      put: (x, z, a, f) => q.turn(x, 0, z, a, f),
      at,
      a: v.a,
      L,
      posts,
      kind: v.kind,
      names: v.names,
      noren: v.noren,
    });
    const s = Math.abs(Math.sin(v.a)) > 0.5;
    flat(
      mid.x - (s ? 12 : 15),
      mid.x + (s ? 12 : 15),
      mid.z - (s ? 15 : 12),
      mid.z + (s ? 15 : 12),
      0.05,
      [0.15, 0.145, 0.14],
    );
    // the frontage itself is solid
    const front = { hotel: [-11.5, -7.5, -3.5], bar: [-3, 0, 3], food: [-3, 0, 3], sushi: [-6, -2, 2, 6] };
    for (const u of front[v.kind] || [-6, 6]) {
      const p = at(u, 19.5);
      addWall([p.x - 2.4, p.x + 2.4, p.z - 2.4, p.z + 2.4]);
    }
  }
  for (const [x, z, rad] of posts) addWall([x - rad * 0.7, x + rad * 0.7, z - rad * 0.7, z + rad * 0.7]);
  // the way back up
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 2.6),
    signMat(board('高速入口', 'EXPRESSWAY', '#0b5a34', '#ffffff', 840, 200, 'heavy'), 1.2),
  );
  sign.position.set(-608, 6.4, 0);
  sign.rotation.y = Math.PI / 2;
  W.add(sign);
  for (const z of [-9.5, 9.5]) q.box(-608.2, 3.9, z, 0.35, 7.8, 0.35, [0.3, 0.32, 0.34]);
  q.box(-608.2, 7.8, 0, 0.3, 0.3, 19, [0.3, 0.32, 0.34]);
  for (let i = 0; i < 260; i++) {
    const a = r() * 6.283,
      d = 960 + r() * 320;
    GL.push({
      p: [Math.cos(a) * d, r() ** 3 * 70, Math.sin(a) * d],
      c: [
        [4, 3, 1.6],
        [3, 3.6, 4],
        [4, 2, 1.2],
      ][i % 3],
      s: 6,
    });
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  sg.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2));
  const sm = new THREE.Mesh(sg, signMat(atlas, 2.0));
  sm.material.side = THREE.DoubleSide;
  town = q.tiles(litMat(undefined, 1, 0.004, 2), 96);
  for (const m of town.children) m.geometry.computeBoundingSphere();
  W.add(skyDome(), town, sm, fc.mesh(), glows(GL, 0.0012));
  pick = picker(L);
  smoke = puffs(W);
  skid = marks(W);
  // other people out late, keeping left on the avenues
  const mix = ['taxi', 'sedan', 'ktruck', 'wagon', 'taxi', 'sd', 'gt', 'slim', 'taxi', 'kei', 'truck', 'rounds'];
  traffic = [...mix, ...mix.slice(0, 10)].map((n, i) => {
    const c = makeCar(n, TYPES[n].cols[i % TYPES[n].cols.length]);
    W.add(c.g);
    return Object.assign(c, {
      road: i % 2,
      way: i % 4 < 2 ? 1 : -1,
      s: ((i * 233) % (2 * EDGE)) - EDGE,
      v0: 9 + (i % 4),
      v: 9,
    });
  });
  people = [];
  VENUES.forEach((v, i) => {
    for (const [u, d] of [
      [-4.5 - (i % 2), 11],
      [5 + (i % 3), 9],
    ]) {
      const p = spotIn(v, u, d),
        m = makePerson({
          ...extra(i * 3 + (u > 0 ? 1 : 2)),
          smoke: (i + (u > 0)) % 3 === 0,
          pose: ['pockets', 'crossed', 'hips'][i % 3],
        }).at(p.x, p.z, v.a + Math.PI + (u > 0 ? 0.7 : -0.7));
      W.add(m.g);
      people.push(m);
    }
  });
}

export const metro = {
  id: 'metro',
  view: [0, 190, -110, 110, 0, -3],
  backdrop: true,
  inner: new THREE.Scene(),
  world: new THREE.Scene(),
  closing: false,
  done: false,
  free: true,
  arrows: true,
  leftStick: true,
  noLean: true,
  homeable: true,
  quick: 1.4,
  build(g) {
    G = g;
    build();
  },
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
  place: () => 'road',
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
    t = 0;
    home = 0;
    cur = null;
    cam3 = null;
    camM = 0;
    this.closing = this.done = false;
    this.next = null;
    G.look.ty = 0;
    smoke.clear();
    skid.clear();
    Object.assign(D, { G, smoke, skid, t: 0 });
    car = ownCar(S());
    W.add(car.g);
    const T = tune(S().parts, S().damage, S());
    T.top = Math.min(T.top, 24);
    T.loose = 0;
    const [x, z, h, was] = o?.at || [-595, -4.5, Math.PI / 2];
    foot = was ? { ...was } : null;
    Object.assign(car, {
      x,
      z,
      h,
      y: 0,
      vx: o?.at ? 0 : 8,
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
      tune: T,
    });
    if (!S().seen.includes('metro')) S().seen.push('metro');
    G.store();
    // stepping out after a drink: you are on foot, beside the car
    if (S().tipsy && !foot) foot = { x: x + Math.cos(h) * 1.5, z: z + Math.sin(h) * 1.5, h };
    // and in the morning somebody has brought it round to where you slept
    if (S().fetch && foot) {
      Object.assign(car, { x: foot.x + Math.cos(foot.h) * 2.5, z: foot.z + Math.sin(foot.h) * 2.5, h: foot.h });
      delete S().fetch;
      G.store();
    }
    G.say('大都会', 'The big city', false);
  },
  skipTo() {
    this.next = { step: 4 };
  },
  key(k) {
    if (k === 'home') {
      if (S().tipsy) {
        if (!home && !G.busy && foot) taxi();
        return;
      }
      if (!home && !G.busy) leave({ step: 20, o: { from: 'metro' } });
      return;
    }
    if (G.busy || home) return;
    if (k === 'q') {
      if (!foot && Math.hypot(car.vx, car.vy) < 1.5) {
        foot = { x: car.x + Math.cos(car.h) * 1.5, z: car.z + Math.sin(car.h) * 1.5, h: car.h };
        Object.assign(car, { vx: 0, vy: 0, r: 0 });
        camM = 0;
        G.look.ty = G.look.yaw = 0;
      } else if (foot && S().tipsy) {
        G.sub('', 'Not after a drink. Walk to a hotel, or wave down a taxi.', 4);
      } else if (foot && Math.hypot(foot.x - car.x, foot.z - car.z) < 3.4) {
        foot = null;
        cam3 = null;
        G.look.ty = 0;
      }
      return;
    }
    if (k === 'c' && !foot) camM = 1 - camM;
    if (k === (foot ? 'use' : 'back') && cur) {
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
      c = car;
    if (!c) return;
    t += dt;
    D.t = t;
    G.foot = !!foot;
    const on = (...k) => (k.some((q) => K.has(q)) ? 1 : 0);
    let steer = clamp(on('d', 'ArrowRight') - on('a', 'ArrowLeft') + (Tc.r || 0) - (Tc.l || 0) + G.stick[0], -1, 1),
      gas = Math.max(on('w', 'ArrowUp'), Tc.g || 0, G.trig[1]),
      brake = Math.max(on('s', 'ArrowDown'), Tc.b || 0, G.trig[0]),
      hand = Math.max(on(' '), Tc.hb || 0, G.btn.a ? 1 : 0);
    if (foot || G.busy || home) {
      steer = hand = gas = 0;
      brake = 1;
      if (foot || Math.abs(c.vx) < 0.6) {
        brake = 0;
        c.vx = c.vy = c.r = 0;
      }
    }
    if (c.vx > 21) gas = 0;
    const ox = c.x,
      oz = c.z;
    step(c, live && !foot ? { steer, gas, brake, hand } : { steer: 0, gas: 0, brake: 0, hand: 0 }, dt);
    for (let n = 0; n < 3; n++)
      for (const b of nearWalls(c.x, c.z)) {
        const o = against(c, b);
        if (o) {
          const v = bump(c, o.x, o.z, o.d);
          if (v > 1.5) G.audio?.hit?.(120, 0.16, Math.min(0.5, v / 14), 'lowpass');
        }
      }
    c.x = clamp(c.x, -EDGE, EDGE);
    c.z = clamp(c.z, -EDGE, EDGE);
    // the others keep to their side and stop rather than touch you
    for (const q of traffic) {
      const pos = (s) => (q.road ? [q.way * 4.5, s * q.way] : [s * q.way, q.way * -4.5]);
      const [ax, az] = pos(q.s + 8),
        near = Math.hypot(ax - c.x, az - c.z) < 6 || (foot && Math.hypot(ax - foot.x, az - foot.z) < 6);
      q.v += clamp((near ? 0 : q.v0) - q.v, -14 * dt, 3 * dt);
      q.s += q.v * dt;
      if (q.s > EDGE) q.s = -EDGE;
      const [x, z] = pos(q.s);
      q.g.position.set(x, 0, z);
      q.g.rotation.y = -(q.road ? (q.way > 0 ? Math.PI : 0) : q.way > 0 ? Math.PI / 2 : -Math.PI / 2);
      const d = Math.hypot(c.x - x, c.z - z);
      if (d < 2.4 && d > 0.01) {
        c.x = x + ((c.x - x) / d) * 2.4;
        c.z = z + ((c.z - z) / d) * 2.4;
        c.vx *= Math.exp(-dt * 5);
      }
    }
    seatCar(c, dt);
    trail(c, dt);
    smoke.run(dt);
    if (live) burn(G, Math.hypot(c.x - ox, c.z - oz), dt);
    const eye = foot || c;
    for (const p of people)
      if (Math.hypot(p.x - eye.x, p.z - eye.z) < 60)
        p.step(dt, t + p.x, Math.hypot(p.x - eye.x, p.z - eye.z) < 4 ? [eye.x, eye.z] : null, false);
    const sp = Math.hypot(c.vx, c.vy);
    if (foot) {
      cockpit(c, 0, G, dt);
      walk(G, foot, dt, {
        walls: nearWalls(foot.x, foot.z),
        round: [
          [c.x + Math.sin(c.h) * 1.1, c.z - Math.cos(c.h) * 1.1, 1.15],
          [c.x - Math.sin(c.h) * 1.1, c.z + Math.cos(c.h) * 1.1, 1.15],
        ],
        still: !!home,
        fov: 64,
      });
    } else {
      const wideV = clamp(1.6 / cam.aspect, 1, 1.5),
        yaw = look.yaw * R3,
        pr = look.pitch * R3;
      cam3 = swing(c, cam3, c.h, dt);
      cam.up.set(0, 1, 0);
      cockpit(c, camM, G, dt);
      if (camM) {
        const a = c.h + yaw;
        V.set(cam.position.x + Math.sin(a), cam.position.y - 0.05 + pr, cam.position.z - Math.cos(a));
        cam.fov = 66 * mix(1, wideV, 0.5);
      } else {
        const a = cam3 + yaw * 1.6,
          d = 6.0 + sp * 0.06;
        cam.position.set(c.x - Math.sin(a) * d, c.y + 2.4 - pr * 1.6, c.z + Math.cos(a) * d);
        V.set(c.x + Math.sin(a) * 2, c.y + 1.1, c.z - Math.cos(a) * 2);
        cam.fov = (60 + sp * 0.35) * mix(1, wideV, 0.5);
      }
      cam.lookAt(V);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
    }
    // past the haze there is nothing to see, so nothing there is drawn
    for (const m of town.children) {
      const far = 520 + m.geometry.boundingSphere.radius;
      m.visible = Math.hypot(m.position.x - cam.position.x, m.position.z - cam.position.z) < far;
    }
    uni.uDens.value = 0.0034;
    uni.uFog.value.setRGB(0.055, 0.035, 0.06);
    uni.uAmb.value.setRGB(0.14, 0.12, 0.17);
    uni.uSC.value.set(0, 0, 0);
    pick(cam);
    for (let i = 1; i < 4; i++) uni.uHC.value[i].set(0, 0, 0);
    c.g.updateMatrixWorld(true);
    uni.uHP.value[0].set(0, 0.62, -2.3).applyMatrix4(c.g.matrixWorld);
    uni.uHD.value[0].set(0, -0.045, -1).transformDirection(c.g.matrixWorld);
    uni.uHC.value[0].set(1.7, 1.45, 1.05).multiplyScalar(0.9);
    if (!live) return;
    G.audio?.drive({
      rpm: c.rpm,
      load: c.load,
      engine: foot ? 0.25 : 0.9,
      pipe: exhaust(S().parts),
      turbo: turbo(S()),
      radio: foot ? 0.2 : 1,
      inside: foot ? 0.2 : 0.6,
      v: sp,
      open: 0.5,
      squeal: clamp((c.slip - 2.4) / 6, 0, 1) * 0.5,
      sea: 0,
    });
    if (home) {
      home += dt;
      this.closing = true;
      G.prompt();
      G.goal('');
      if (home > 1.4) this.done = true;
      return;
    }
    cur = null;
    if (G.busy) return;
    if (foot) {
      const spots = [
        ...(S().tipsy ? [] : [[car.x, car.z, 'Get back in the car', () => this.key('q'), 3.4]]),
        ...VENUES.filter((v) => v.kind !== 'garage').map((v) => {
          const p = spotIn(v, v.kind === 'hotel' ? -7.5 : 0, 14);
          return [p.x, p.z, v.kind === 'hotel' ? `Stay at ${v.name}` : `Go in to ${v.name}`, () => enterVenue(v), 3.4];
        }),
      ];
      let best = 3.4;
      for (const [x, z, label, act, rad] of spots) {
        const d = Math.hypot(x - foot.x, z - foot.z);
        if (d < rad && d <= best) {
          best = d;
          cur = { label, act };
        }
      }
      // nothing else in reach: there is always a cab about
      if (!cur && S().tipsy) cur = { label: 'Wave down a taxi', act: taxi };
      G.prompt('use', cur?.label);
    } else if (sp < 2.5) {
      for (const v of VENUES) {
        // at the kerb outside, or parked under the hotel
        const p = spotIn(v, 0, 0),
          p2 = v.kind === 'hotel' ? spotIn(v, 7.6, 13) : spotIn(v, 0, 8);
        if (Math.hypot(c.x - p.x, c.z - p.z) < 11 || Math.hypot(c.x - p2.x, c.z - p2.z) < 9)
          cur =
            v.kind === 'garage'
              ? { label: `Drive down into ${v.name}`, act: () => enterGarage(v) }
              : {
                  label: v.kind === 'hotel' ? `Park and stay at ${v.name}` : `Go in to ${v.name}`,
                  act: () => enterVenue(v),
                };
      }
      if (!cur && c.x < -590 && Math.abs(c.z) < 10)
        cur = { label: 'Back up to the expressway', act: () => leave({ step: 20, o: { from: 'metro' } }) };
      G.prompt(cur ? 'back' : null, cur?.label);
    } else G.prompt();
    if (!cur)
      G.hint(
        t < 9
          ? G.padOn
            ? 'RT gas, LT brake, A handbrake. D-pad left gets out'
            : 'W A S D to drive, C camera, Q to get out and walk'
          : '',
      );
    if (foot && S().tipsy) {
      const [d, name] = bed();
      G.goal(`Car stays here. ${name} is ${Math.round(d / 10) * 10} m away, or take a taxi`);
      return;
    }
    G.goal(t < 30 ? 'Stop outside anywhere lit up. The P signs go down to garages' : '');
  },
  chart() {
    if (!car) return null;
    const me = foot || car;
    return {
      me: [me.x, me.z, me.h],
      span: 260,
      lines: STREETS.map((s) => ({ p: s.p, c: '#8d83a0', w: s.w > 5 ? 6 : 3 })),
      dots: VENUES.map((v) => {
        const p = spotIn(v, 0, 8);
        return [
          p.x,
          p.z,
          { bar: '#b58aff', hotel: '#f08ad0', sushi: '#ffffff', food: '#ffb347', garage: '#4aa8ff' }[v.kind],
          4,
          { bar: 'glass', hotel: 'bed', sushi: 'food', food: 'food', garage: 'p' }[v.kind],
        ];
      }).concat(foot ? [[car.x, car.z, '#5cff8a', 4, 'car']] : []),
    };
  },
  end: () => ({ title: '', text: '' }),
  go(g, to, o) {
    t = to;
    if (o.at) {
      Object.assign(car, { x: o.at[0], z: o.at[1], h: o.at[2] ?? car.h, vx: o.v ?? 0, vy: 0, r: 0 });
      cam3 = car.h;
    }
    if (o.foot) foot = { ...o.foot };
  },
  info: () => ({
    t,
    b: car && [+car.x.toFixed(1), +car.z.toFixed(1)],
    v: car && +car.vx.toFixed(1),
    act: cur?.label,
    onFoot: !!foot,
    home,
  }),
  spots: () => ({ VENUES, STREETS, kerb, traffic }),
};
