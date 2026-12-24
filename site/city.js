// Downtown, all yours to drive around. A grid of streets with neon, stores, a gas station, vending machines, an arcade and traffic.
// Nothing here can be crashed into: the kerb slides you along and other cars make room. Only the docks do damage. Every name is made up.
import { pin } from './icons.js';
import { nightLot } from './nightlife.js';
import { booth } from './booth.js';
import { board } from './land.js';
import { SHOPS } from './boutique.js';
import { whereTo } from './where.js';
import { cockpit } from './cockpit.js';
import { THREE, uni, Batch, litMat, signMat, canvasTex, glows, rng, sodium } from './common.js';
import { groundMat, picker, skyDome, vendTex } from './land.js';
import { cone } from './ride2.js';
import { makeCar, ownCar, TYPES } from './cars.js';
import { makePerson, extra } from './people.js';
import { ferris } from './world.js';
import { D, angle, step, puffs, marks, seatCar, swing, trail, overlap, bump } from './drive.js';
import { tune, exhaust, turbo } from './parts.js';
import { GOODS, SHELF, MACHINE, icon } from './goods.js';
import { burn, gauge, fillUp, low } from './fuel.js';
import { yen } from './save.js';
import { leaves, fir } from './green.js';
import { windows } from './fronts.js';
import { trim } from './houses.js';
import { paint, FONT } from './signs.js';
import { walk as onFoot } from './walk.js';
import { arcade } from './arcade.js';
import { coinLot, parked, plates, FEE } from './coinpark.js';
import { tvgame } from './tvgame.js';
const V = new THREE.Vector3(),
  R3 = Math.PI / 180,
  JP = '"Noto Sans JP","Hiragino Sans","Yu Gothic",sans-serif';
const XS = [-300, -180, -60, 60, 180, 300],
  ZS = XS,
  HX = [4, 4, 7, 4, 4, 4],
  HZ = [4, 4, 4, 7, 4, 4],
  N = 6,
  WALK = 2.6; // streets, and half their widths. Two wide avenues cross in the middle
const NAMES = {
  x: ['Harbor Street', 'School Street', 'Station Avenue', 'North Street', 'Market Street', 'River Street'],
  z: ['Coast Road', 'Shrine Street', 'Arcade Street', 'Central Avenue', 'Garage Street', 'Bay Street'],
};
// Places to pull into. side: which side of its block it sits on, looking from the middle of the block (n e s w); off: along that side
const LOTS = [
  {
    id: 'basket',
    kind: 'store',
    name: 'Lucky Basket',
    bi: 1,
    bj: 2,
    side: 's',
    off: -20,
    sells: ['salmon', 'tuna', 'chicken', 'nikuman', 'pudding', 'chips', 'tea', 'tape'],
  },
  {
    id: 'cosmo',
    kind: 'store',
    name: 'Cosmo Stop',
    bi: 3,
    bj: 1,
    side: 'w',
    off: 12,
    sells: ['sando', 'curry', 'melon', 'noodles', 'ice', 'tea', 'gloves', 'tape'],
  },
  { id: 'moon', kind: 'store', name: 'Moonmart', bi: 4, bj: 3, side: 'n', off: 0, sells: SHELF },
  { id: 'hinode', kind: 'gas', name: 'Hinode Oil', bi: 2, bj: 3, side: 'n', off: 22 },
  { id: 'hinode2', kind: 'gas', name: 'Hinode Oil', bi: 2, bj: 0, side: 'n', off: -18 },
  { id: 'arcade', kind: 'arcade', name: 'Game City', bi: 2, bj: 2, side: 's', off: 18 },
  { id: 'gear', kind: 'gear', name: 'Second Gear', bi: 0, bj: 3, side: 'e', off: -10 },
  // two coin parking lots: pull into a bay, the plate comes up, pay when you come back
  { id: 'coin', kind: 'coin', name: 'Coin Parking', bi: 3, bj: 2, side: 'w', off: -6 },
  { id: 'coin2', kind: 'coin', name: 'Coin Parking', bi: 1, bj: 1, side: 'e', off: 8 },
  // three small shops under one roof, up the street from where you come in
  { id: 'plaza', kind: 'plaza', name: 'Station Arcade', bi: 1, bj: 3, side: 'e', off: 0 },
  { id: 'bar', kind: 'bar', name: 'Bar Yozora', bi: 2, bj: 4, side: 'n', off: -12 },
  { id: 'hotel', kind: 'hotel', name: 'Hotel Tsukikage', bi: 1, bj: 2, side: 'n', off: 8 },
  { id: 'sushi', kind: 'sushi', name: 'Uomaru Sushi', bi: 3, bj: 3, side: 'w', off: -10 },
];
const OUT = [
  {
    name: 'the coast road',
    label: 'Take the coast road',
    x: 60,
    z: -372,
    r: 26,
    go: { step: 15, o: { from: 44, dir: 1 } },
  },
  { name: 'the expressway', label: 'Get on the expressway', x: -372, z: 60, r: 26, go: { step: 20 } },
];
const MACHINES = [
  [-64, -120, 'x', 1],
  [185, -40, 'x', 1],
  [-120, -175, 'z', 1],
  [120, 185, 'z', 1],
  [240, -56, 'z', -1],
  [-176, 130, 'x', 1],
  [55, 240, 'x', -1],
  [-240, 175, 'z', -1],
];
let G,
  W,
  L,
  pick,
  open,
  car,
  smoke,
  skid,
  t,
  camM,
  cam3,
  cur,
  home,
  flags,
  traffic,
  lamps,
  walkers,
  vends,
  beacons,
  miniBg,
  strollers,
  pals,
  crumbs = [],
  foot = null, // you, when you're out of the car
  mine = null, // the bay your car is locked in
  posts = [], // things on the pavement you walk round
  clock = 0,
  was = 0;
const S = () => G.save;
// where a lot is: its rectangle, the building's middle and which way it faces
function lotRect(l) {
  const x0 = XS[l.bi] + HX[l.bi],
    x1 = XS[l.bi + 1] - HX[l.bi + 1],
    z0 = ZS[l.bj] + HZ[l.bj],
    z1 = ZS[l.bj + 1] - HZ[l.bj + 1],
    cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2,
    w = 15,
    d = 23;
  const q = {
    n: [cx + l.off - w, cx + l.off + w, z0, z0 + d, Math.PI, cx + l.off, z0],
    s: [cx + l.off - w, cx + l.off + w, z1 - d, z1, 0, cx + l.off, z1],
    w: [x0, x0 + d, cz + l.off - w, cz + l.off + w, Math.PI / 2, x0, cz + l.off],
    e: [x1 - d, x1, cz + l.off - w, cz + l.off + w, -Math.PI / 2, x1, cz + l.off],
  }[l.side];
  return { x0: q[0], x1: q[1], z0: q[2], z1: q[3], a: q[4], ex: q[5], ez: q[6] };
}
// a spot in the lot: u along the street side, v metres in from the street
const inLot = (r, u, v) => ({
  x: r.ex + Math.cos(r.a) * u + Math.sin(r.a) * v,
  z: r.ez + Math.sin(r.a) * u - Math.cos(r.a) * v,
});

export const city = {
  id: 'city',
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
  quick: 1.2,
  build(g) {
    G = g;
    W = this.world;
    L = [];
    beacons = [];
    posts = [];
    const q = new Batch(),
      r = rng(2002),
      GL = [],
      P = [],
      A = [],
      conc = [0.27, 0.265, 0.25],
      steel = [0.2, 0.21, 0.22],
      white = [0.6, 0.6, 0.57];
    const flat = (x0, x1, z0, z1, k, y = 0) => {
      for (const [x, z, u] of [
        [x0, z1, 1.3],
        [x1, z1, 2.7],
        [x1, z0, 2.7],
        [x0, z1, 1.3],
        [x1, z0, 2.7],
        [x0, z0, 1.3],
      ]) {
        P.push(x, y, z);
        A.push(k === 0 ? u : x, k === 0 ? 900 : z, k);
      }
    };
    const put = (x, z, a, f) => q.turn(x, 0, z, a, f),
      decal = (x0, x1, z0, z1, c, e = 0.02) =>
        q.quad([x0, 0.028, z1], [x1, 0.028, z1], [x1, 0.028, z0], [x0, 0.028, z0], c, e);
    // ---- the ground: streets, sidewalks, blocks, grass all around
    flat(-900, 900, -900, 900, 1, -0.12);
    for (let i = 0; i < N; i++) {
      flat(XS[i] - HX[i], XS[i] + HX[i], -304, 304, 0);
    }
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N - 1; i++) flat(XS[i] + HX[i], XS[i + 1] - HX[i + 1], ZS[j] - HZ[j], ZS[j] + HZ[j], 0);
    flat(56, 64, -420, -304, 0);
    flat(-420, -304, 53, 67, 0);
    const rects = LOTS.map((l) => (l.r = lotRect(l)));
    open = [];
    for (let i = 0; i < N - 1; i++)
      for (let j = 0; j < N - 1; j++)
        flat(XS[i] + HX[i], XS[i + 1] - HX[i + 1], ZS[j] + HZ[j], ZS[j + 1] - HZ[j + 1], 3, 0.14);
    for (const l of rects) flat(l.x0, l.x1, l.z0, l.z1, 5, 0.155);
    for (let i = 0; i < N - 1; i++)
      for (let j = 0; j < N - 1; j++) {
        const x0 = XS[i] + HX[i],
          x1 = XS[i + 1] - HX[i + 1],
          z0 = ZS[j] + HZ[j],
          z1 = ZS[j + 1] - HZ[j + 1],
          kc = [0.34, 0.335, 0.32];
        for (const z of [z0, z1]) q.box((x0 + x1) / 2, 0.02, z, x1 - x0, 0.27, 0.22, kc);
        for (const x of [x0, x1]) q.box(x, 0.02, (z0 + z1) / 2, 0.22, 0.27, z1 - z0, kc);
      }
    for (let i = 0; i < N; i++) open.push([XS[i] - HX[i], XS[i] + HX[i], -304, 304]);
    for (let j = 0; j < N; j++) open.push([-304, 304, ZS[j] - HZ[j], ZS[j] + HZ[j]]);
    open.push([56, 64, -400, -290], [-400, -290, 53, 67]);
    LOTS.forEach((l) => {
      const o = l.r,
        k = 5;
      open.push([
        o.x0 - (l.side === 'w' ? k : 0),
        o.x1 + (l.side === 'e' ? k : 0),
        o.z0 - (l.side === 'n' ? k : 0),
        o.z1 + (l.side === 's' ? k : 0),
      ]);
    });
    open.forEach((o, i) => {
      o.lot = i >= open.length - LOTS.length;
    });
    const ge = new THREE.BufferGeometry();
    ge.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    ge.setAttribute('aG', new THREE.Float32BufferAttribute(A, 3));
    const gm = new THREE.Mesh(ge, groundMat());
    gm.frustumCulled = false;
    gm.renderOrder = 0.5;
    W.add(gm, skyDome());
    // paint: centre lines, lanes, stop lines, crossings
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N - 1; j++) {
        const a = ZS[j] + HZ[j] + 5.5,
          b = ZS[j + 1] - HZ[j + 1] - 5.5;
        if (HX[i] > 5) {
          for (const e of [-0.16, 0.16]) decal(XS[i] + e - 0.06, XS[i] + e + 0.06, a, b, [0.55, 0.34, 0.05]);
          for (const e of [-3.4, 3.4])
            for (let z = a; z < b - 3; z += 9) decal(XS[i] + e - 0.06, XS[i] + e + 0.06, z, z + 4, white);
        } else for (let z = a; z < b - 3; z += 8) decal(XS[i] - 0.06, XS[i] + 0.06, z, z + 4, white);
      }
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N - 1; i++) {
        const a = XS[i] + HX[i] + 5.5,
          b = XS[i + 1] - HX[i + 1] - 5.5;
        if (HZ[j] > 5) {
          for (const e of [-0.16, 0.16]) decal(a, b, ZS[j] + e - 0.06, ZS[j] + e + 0.06, [0.55, 0.34, 0.05]);
          for (const e of [-3.4, 3.4])
            for (let x = a; x < b - 3; x += 9) decal(x, x + 4, ZS[j] + e - 0.06, ZS[j] + e + 0.06, white);
        } else for (let x = a; x < b - 3; x += 8) decal(x, x + 4, ZS[j] - 0.06, ZS[j] + 0.06, white);
      }
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++) {
        const x = XS[i],
          z = ZS[j],
          hx = HX[i],
          hz = HZ[j];
        for (const m of [-1, 1]) {
          if ((m < 0 ? j > 0 : j < N - 1) || (i === 3 && m < 0)) {
            for (let u = -hx + 0.5; u < hx - 0.3; u += 0.95)
              decal(
                x + u,
                x + u + 0.48,
                z + m * (hz + 1) - (m < 0 ? 2.6 : 0),
                z + m * (hz + 1) + (m > 0 ? 2.6 : 0),
                white,
              );
            decal(
              m > 0 ? x - hx + 0.2 : x + 0.2,
              m > 0 ? x - 0.2 : x + hx - 0.2,
              z + m * (hz + 4.6) - 0.17,
              z + m * (hz + 4.6) + 0.17,
              white,
            );
          }
          if ((m < 0 ? i > 0 : i < N - 1) || (j === 3 && m < 0)) {
            for (let u = -hz + 0.5; u < hz - 0.3; u += 0.95)
              decal(
                x + m * (hx + 1) - (m < 0 ? 2.6 : 0),
                x + m * (hx + 1) + (m > 0 ? 2.6 : 0),
                z + u,
                z + u + 0.48,
                white,
              );
            decal(
              x + m * (hx + 4.6) - 0.17,
              x + m * (hx + 4.6) + 0.17,
              m > 0 ? z + 0.2 : z - hz + 0.2,
              m > 0 ? z + hz - 0.2 : z - 0.2,
              white,
            );
          }
        }
      }
    // ---- signs, all on one sheet so they cost one draw
    // [down the side of a building, ground, lettering, style, over the door, small line]
    const SIGN = [
      ['居酒屋', '#7a1006', '#ffe6c0', 'brush', '居酒屋 源さん'],
      ['カラオケ', '#3a0a52', '#ffb0f6', 'pop', 'カラオケ 歌の森'],
      ['焼肉', '#3a0606', '#ffd05a', 'brush', '炭火焼肉 牛若'],
      ['ラーメン', '#b81a0c', '#fffaf0', 'brush', '麺屋 一番星'],
      ['スナック', '#140a30', '#e0c4ff', 'mincho', 'スナック 月の舟'],
      ['寿司', '#0a2a4a', '#f4f8ff', 'brush', '鮨 浜田'],
      ['薬', '#f2f2ea', '#127236', 'heavy', 'くすりの松本'],
      ['レコード', '#111111', '#ffe14d', 'heavy', '中古レコード 円盤堂'],
      ['喫茶', '#2a1808', '#ffe2b0', 'mincho', '珈琲 こもれび'],
      ['ビデオ', '#06205a', '#ffd23a', 'heavy', 'ビデオ 銀河'],
      ['ホテル', '#2a0c28', '#ff9ac6', 'mincho', 'ホテル みなと'],
      ['カレー', '#e8920c', '#4a0e04', 'pop', 'カレーの王様'],
      ['本', '#0a3a26', '#eafff0', 'mincho', '古書 あかね堂'],
      ['靴', '#e8e4d8', '#22252e', 'mincho', 'くつの丸山'],
      ['パチンコ', '#6a0428', '#ffe14d', 'heavy', 'パチンコ 大当り'],
      ['楽器', '#101010', '#ff9a4a', 'heavy', '楽器 サウンド堂'],
    ];
    const WIDE = [
      ['ラッキーバスケット', '#f4f1e4', '#14682f', '#f0b429', 'pop', 'LUCKY BASKET'],
      ['コスモストップ', '#1c48a8', '#ffffff', '#e0342a', 'heavy', 'COSMO STOP'],
      ['Moonmart', '#46208a', '#ffffff', '#ffc83a', 'pop', 'ムーンマート'],
      ['日の出石油', '#c8322c', '#ffffff', '#ffd23a', 'heavy', 'セルフ・洗車・オイル交換'],
      ['ゲームシティ', '#160a2a', '#5af0ff', '#ff4ab8', 'pop', 'GAME CITY'],
      ['セカンドギア', '#e2a01c', '#16120c', '#16120c', 'heavy', '中古パーツ　SECOND GEAR'],
      ['← 高速道路', '#0c6a3a', '#ffffff', '#ffffff', 'plain', 'EXPRESSWAY'],
      ['↑ 海岸通り', '#123a8a', '#ffffff', '#ffffff', 'plain', 'COAST ROAD'],
    ];
    const sheet = canvasTex(2048, 2048, (c) => {
      c.fillStyle = '#000';
      c.fillRect(0, 0, 2048, 2048);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      SIGN.forEach(([jp, bg, fg, style, name], i) => {
        paint(c, i * 128, 0, 128, 512, { jp, bg, fg, style });
        paint(c, (i % 4) * 512, 512 + (i >> 2) * 160, 512, 160, { jp: name, bg, fg, style });
      });
      WIDE.forEach(([jp, bg, fg, tr, style, small], i) => {
        const X = (i % 2) * 1024,
          Y = 1152 + (i >> 1) * 160;
        paint(c, X, Y, 1024, 160, { jp, small, bg, fg, style });
        c.fillStyle = tr;
        c.fillRect(X, Y + 144, 1024, 16);
        c.fillRect(X, Y, 1024, 8);
      });
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      // the big screens over the crossing
      for (let i = 0; i < 3; i++) {
        const X = i * 640,
          Y = 1808,
          g2 = c.createLinearGradient(X, Y, X + 600, Y + 230);
        [
          ['#0a2a6a', '#e05a9a'],
          ['#d0501a', '#ffe08a'],
          ['#0a5a4a', '#8af0c0'],
        ][i].forEach((k, n) => g2.addColorStop(n, k));
        c.fillStyle = g2;
        c.fillRect(X, Y, 640, 240);
        c.fillStyle = '#ffffffee';
        c.font = FONT[['brush', 'heavy', 'pop'][i]](86);
        c.fillText(['夏祭り', '新車発表', 'つめた〜い'][i], X + 320, Y + 95);
        c.font = `700 40px ${JP}`;
        c.fillText(['8月 花火大会', 'NIPPO SKYWAY 2002', '炭酸メロン'][i], X + 320, Y + 180);
      }
    });
    // ---- shop windows: what you see through the glass, on a second sheet. Four kinds of small place, then store, arcade, garage
    const fronts = windows();
    const sp = [],
      su = [],
      fp = [],
      fu = [],
      front = (x, y, z, a, w, h, u0, v0, uw, vh, out) => {
        const cs = Math.cos(a),
          sn = Math.sin(a),
          X = x - sn * out,
          Z = z + cs * out,
          c = [
            [-w / 2, -h / 2, 0, 1],
            [w / 2, -h / 2, 1, 1],
            [w / 2, h / 2, 1, 0],
            [-w / 2, h / 2, 0, 0],
          ].map(([dx, dy, u, v]) => [X + cs * dx, y + dy, Z + sn * dx, (u0 + u * uw) / 2048, 1 - (v0 + v * vh) / 768]);
        for (const k of [0, 1, 2, 0, 2, 3]) {
          fp.push(c[k][0], c[k][1], c[k][2]);
          fu.push(c[k][3], c[k][4]);
        }
      },
      quadSign = (x, y, z, a, w, h, u0, v0, uw, vh, out = 0) => {
        const cs = Math.cos(a),
          sn = Math.sin(a),
          X = x - sn * out,
          Z = z + cs * out,
          c = [
            [-w / 2, -h / 2, 0, 1],
            [w / 2, -h / 2, 1, 1],
            [w / 2, h / 2, 1, 0],
            [-w / 2, h / 2, 0, 0],
          ].map(([dx, dy, u, v]) => [X + cs * dx, y + dy, Z + sn * dx, (u0 + u * uw) / 2048, 1 - (v0 + v * vh) / 2048]);
        for (const k of [0, 1, 2, 0, 2, 3]) {
          sp.push(c[k][0], c[k][1], c[k][2]);
          su.push(c[k][3], c[k][4]);
        }
      };
    const tall = (i, x, y, z, a, w, h, out) => {
        quadSign(x, y, z, a, w, h, i * 128, 0, 128, 512, out);
      },
      long = (i, x, y, z, a, w, h, out) =>
        quadSign(x, y, z, a, w, h, (i % 4) * 512, 512 + (i >> 2) * 160, 512, 160, out),
      wide = (i, x, y, z, a, w, h, out) =>
        quadSign(x, y, z, a, w, h, (i % 2) * 1024, 1152 + (i >> 1) * 160, 1024, 160, out),
      screen = (i, x, y, z, a, w, h, out) => quadSign(x, y, z, a, w, h, i * 640, 1808, 640, 240, out);
    const lin = (hex) => [1, 3, 5].map((n) => (parseInt(hex.slice(n, n + 2), 16) / 255) ** 2.2);
    // ---- buildings: one row around every block, tall and loud in the middle, low and quiet at the edges
    const tones = [
      [0.2, 0.19, 0.17],
      [0.15, 0.14, 0.13],
      [0.25, 0.235, 0.21],
      [0.12, 0.14, 0.17],
      [0.17, 0.12, 0.1],
      [0.27, 0.27, 0.27],
    ];
    const shop = (x, z, a, w, dd, busy, k) => {
      const floors = busy === 2 ? 3 + Math.floor(r() * 6) : busy ? 2 + Math.floor(r() * 3) : 1 + Math.floor(r() * 2),
        h = 3.7 + (floors - 1) * 3.1,
        col = tones[k % 6],
        on = busy ? r() < 0.86 : r() < 0.42,
        i = Math.floor(r() * 16),
        fg = lin(SIGN[i][2]),
        lit = [1, 0.78, 0.5],
        cool = [0.75, 0.9, 1];
      put(x, z, a, (o) => {
        o.box(0, h / 2, -dd / 2, w - 0.25, h, dd, col);
        o.box(
          0,
          h + 0.18,
          -dd / 2,
          w - 0.05,
          0.36,
          dd + 0.2,
          col.map((v) => v * 0.6),
        );
        o.box(
          0,
          0.25,
          0.02,
          w - 0.3,
          0.5,
          0.1,
          col.map((v) => v * 0.55),
        );
        if (floors > 1) {
          const e = k % 2 ? 1 : -1;
          o.box(
            e * (w / 2 - 0.28),
            h / 2 + 1.7,
            0.1,
            0.1,
            h - 3.5,
            0.1,
            col.map((v) => v * 0.7),
          );
        }
        if (on) o.box(0, 1.55, 0.03, w - 1.1, 2.3, 0.06, [0.09, 0.09, 0.095]);
        else for (let n = 0; n < 8; n++) o.box(0, 0.5 + n * 0.28, 0.06, w - 1.3, 0.22, 0.06, [0.17, 0.18, 0.19]);
        o.quad(
          [-w / 2 + 0.3, 2.78, 0.95],
          [w / 2 - 0.3, 2.78, 0.95],
          [w / 2 - 0.3, 3.02, 0.02],
          [-w / 2 + 0.3, 3.02, 0.02],
          [
            [0.16, 0.05, 0.05],
            [0.05, 0.1, 0.17],
            [0.06, 0.13, 0.08],
            [0.15, 0.13, 0.1],
          ][k % 4],
        );
        const cols = Math.max(2, Math.round(w / 2.3));
        for (let f = 1; f < floors; f++) {
          const y = 3.7 + (f - 1) * 3.1 + 1.55;
          o.box(
            0,
            y - 1.45,
            0.04,
            w - 0.25,
            0.12,
            0.14,
            col.map((v) => v * 1.25),
          );
          for (let n = 0; n < cols; n++) {
            const v = r(),
              X = -w / 2 + ((n + 0.5) * w) / cols;
            const ww = w / cols - 0.7,
              fr = col.map((c) => c * 0.45 + 0.05),
              q2 = (v * 97) % 1;
            o.box(X, y, 0.0, ww + 0.16, 1.61, 0.05, fr);
            o.box(
              X,
              y,
              0.02,
              ww,
              1.45,
              0.05,
              v < 0.36 ? (v < 0.1 ? cool : lit) : [0.02, 0.026, 0.038],
              v < 0.36 ? 0.3 + v : 0,
            );
            o.box(X, y, 0.035, 0.05, 1.45, 0.05, fr);
            if (v < 0.36) {
              if (q2 < 0.6)
                o.box(X + (q2 < 0.3 ? -1 : 1) * ww * 0.32, y, 0.03, ww * 0.34, 1.42, 0.045, [0.62, 0.47, 0.3], 0.16);
              if (q2 > 0.72) o.box(X, y + 0.42, 0.03, ww * 0.96, 0.56, 0.045, [0.7, 0.6, 0.44], 0.22);
            } else if (q2 < 0.35) o.box(X, y, 0.022, ww * 0.94, 1.4, 0.05, [0.075, 0.072, 0.068]);
            if (v > 0.85 && k % 3 !== 1) {
              o.box(X, y - 1.05, 0.26, 0.8, 0.55, 0.4, [0.3, 0.3, 0.29]);
              o.box(X - 0.12, y - 1.05, 0.465, 0.42, 0.42, 0.01, [0.1, 0.1, 0.1]);
            }
          }
          if (k % 3 === 1) {
            const bc = col.map((c) => c * 1.12);
            o.box(0, y - 1.42, 0.42, w - 0.4, 0.12, 0.84, bc);
            o.box(0, y - 0.96, 0.82, w - 0.4, 0.8, 0.07, bc);
            o.box(0, y - 0.54, 0.82, w - 0.36, 0.05, 0.11, [0.3, 0.3, 0.29]);
          }
        }
        if (busy === 2 && r() < 0.5) {
          o.box(-w / 4, h + 1.1, -dd / 2, 1.6, 1.6, 1.6, [0.22, 0.22, 0.22]);
          o.beam([w / 4, h, -dd / 2], [w / 4, h + 4, -dd / 2], 0.09, steel);
        }
      });
      const cs = Math.cos(a),
        sn = Math.sin(a),
        at = (u, v) => [x + cs * u - sn * v, z + sn * u + cs * v];
      if (on) {
        front(x, 1.55, z, a, w - 1.3, 2.1, Math.floor(r() * 4) * 512, 0, 512, 256, 0.075);
        long(i, x, 3.42, z, a, Math.min(w - 0.9, 4.6), 0.95, 0.16);
        if (busy) {
          const m = r() < 0.5 ? 1 : -1,
            [ux, uz] = at(m * (w / 2 - 0.5), 0.85),
            hh = Math.min(h - 3.6, 2.6 + r() * 2.6);
          if (hh > 1.8) {
            const n = Math.floor(r() * 16);
            tall(n, ux, 3.9 + hh / 2, uz, a + Math.PI / 2, (hh / 4) * 1.05, hh, 0);
            put(ux, uz, a, (o) => o.box(0, 3.9 + hh / 2, -0.55, 0.05, 0.06, 0.9, steel));
            GL.push({ p: [ux, 3.9 + hh / 2, uz], c: lin(SIGN[n][2]).map((v) => v * 0.2), s: 9 });
          }
        }
        const [lx, lz] = at(0, 1.7);
        L.push({ p: [lx, 2.6, lz], c: [fg[0] * 0.6 + 0.6, fg[1] * 0.45 + 0.42, fg[2] * 0.45 + 0.26], r: 3.4 });
      }
      return h;
    };
    const cut = (i, j, side, u0, u1) =>
      LOTS.some(
        (l) =>
          l.bi === i &&
          l.bj === j &&
          (l.side === 'n' || l.side === 's'
            ? side === l.side
              ? u1 > l.r.x0 && u0 < l.r.x1
              : 0
            : side === l.side
              ? u1 > l.r.z0 && u0 < l.r.z1
              : 0),
      );
    let k = 0;
    const house = (x, z, a) => {
      const w = 9 + r() * 2.5,
        d = 7,
        two = r() < 0.55,
        h = two ? 5.3 : 2.9,
        col = [
          [0.34, 0.33, 0.29],
          [0.28, 0.3, 0.31],
          [0.33, 0.29, 0.23],
          [0.24, 0.23, 0.21],
        ][Math.floor(r() * 4)],
        tile = [
          [0.05, 0.055, 0.075],
          [0.09, 0.05, 0.04],
          [0.06, 0.06, 0.065],
        ][Math.floor(r() * 3)],
        on = r() < 0.55;
      put(x, z, a, (o) => {
        o.box(0, h / 2, -d / 2, w, h, d, col);
        const e = 0.6;
        o.quad(
          [-w / 2 - e, h - 0.1, e],
          [w / 2 + e, h - 0.1, e],
          [w / 2 + e, h + 1.7, -d / 2],
          [-w / 2 - e, h + 1.7, -d / 2],
          tile,
        );
        o.quad(
          [w / 2 + e, h - 0.1, -d - e],
          [-w / 2 - e, h - 0.1, -d - e],
          [-w / 2 - e, h + 1.7, -d / 2],
          [w / 2 + e, h + 1.7, -d / 2],
          tile,
        );
        for (const m of [-1, 1]) o.tri([(m * w) / 2, h, 0], [(m * w) / 2, h, -d], [(m * w) / 2, h + 1.6, -d / 2], col);
        for (const [X, y, s] of [
          [-w / 4, 1.5, on],
          [w / 4, 1.5, !on && r() < 0.4],
          ...(two
            ? [
                [-w / 4, 4.1, r() < 0.4],
                [w / 4, 4.1, r() < 0.4],
              ]
            : []),
        ])
          o.box(X, y, 0.03, 1.8, 1.2, 0.06, s ? [1, 0.76, 0.45] : [0.025, 0.03, 0.04], s ? 0.75 : 0);
        o.box(0.2, 1.05, 0.03, 0.9, 2.1, 0.06, [0.14, 0.07, 0.04]);
        o.box(-w / 4 - 0.6, 0.55, 2.4, w / 2, 1.1, 0.14, [0.2, 0.195, 0.185]);
        o.box(w / 4 + 0.6, 0.45, 2.4, w / 3, 0.9, 0.5, [0.03, 0.07, 0.03]);
        const sh = (p) => [p[0], p[1], p[2] - d / 2],
          back = {
            box: (X, y, z, ...k) => o.box(X, y, z - d / 2, ...k),
            quad: (A, B, C, E, c) => o.quad(sh(A), sh(B), sh(C), sh(E), c),
            beam: (A, B, ...k) => o.beam(sh(A), sh(B), ...k),
          };
        trim(back, {
          w,
          d,
          y: h - 0.08,
          rise: 1.78,
          e,
          tile,
          col,
          jp: 1,
          rows: 5,
          win: [
            [-w / 4, 1.5, 1.8, 1.2, on],
            ...(two
              ? [
                  [-w / 4, 4.1, 1.8, 1.2, 0],
                  [w / 4, 4.1, 1.8, 1.2, 0],
                ]
              : []),
          ],
        });
      });
      if (on) L.push({ p: [x - Math.sin(a) * 1.4, 2.1, z + Math.cos(a) * 1.4], c: [0.8, 0.55, 0.3], r: 2.6 });
    };
    for (let i = 0; i < N - 1; i++)
      for (let j = 0; j < N - 1; j++) {
        const mid = i > 0 && i < 4 && j > 0 && j < 4,
          core = (i === 2 && j >= 1 && j <= 3) || (j === 2 && i >= 1 && i <= 3),
          x0 = XS[i] + HX[i] + WALK,
          x1 = XS[i + 1] - HX[i + 1] - WALK,
          z0 = ZS[j] + HZ[j] + WALK,
          z1 = ZS[j + 1] - HZ[j + 1] - WALK,
          dd = 13;
        for (const side of ['n', 's', 'w', 'e']) {
          const ns = side === 'n' || side === 's',
            a0 = ns ? x0 : z0 + dd,
            a1 = ns ? x1 : z1 - dd,
            a = { n: Math.PI, s: 0, w: Math.PI / 2, e: -Math.PI / 2 }[side],
            fix = { n: z0, s: z1, w: x0, e: x1 }[side];
          for (let u = a0; u < a1 - 5;) {
            const homes = !mid && (i === 0 || i === 4 || j === 4) && k % 7 > 1,
              w = homes ? 13.5 : Math.min(a1 - u, (core ? 8.5 : 7.5) + r() * 5),
              m = u + w / 2;
            k++;
            if (cut(i, j, side, u, u + w)) {
              u += 2;
              continue;
            }
            if (r() < (mid ? 0.03 : 0.12)) {
              u += w * 0.6;
              continue;
            }
            if (homes) house(ns ? m : fix + (side === 'w' ? 3.2 : -3.2), ns ? fix + (side === 'n' ? 3.2 : -3.2) : m, a);
            else shop(ns ? m : fix, ns ? fix : m, a, w, dd, core ? 2 : mid ? 1 : 0, k);
            u += w;
          }
        }
        if (!mid)
          for (let n = 0; n < 9; n++) {
            const x = x0 + 24 + r() * (x1 - x0 - 48),
              z = z0 + 24 + r() * (z1 - z0 - 48),
              h = 5 + r() * 4;
            q.beam([x, 0, z], [x, h * 0.6, z], 0.3, [0.06, 0.045, 0.035]);
            leaves(q, x, h * 0.75, z, h * 0.32, [0.025, 0.05, 0.02], x);
          }
      }
    // the four corners of the big crossing: towers with screens
    for (const [m, n, i] of [
      [-1, -1, 0],
      [1, 1, 2],
      [1, -1, 1],
    ]) {
      const x = -60 + m * (7 + WALK + 7.4),
        z = 60 + n * (7 + WALK + 7.4);
      q.box(x, 14, z, 14.8, 28, 14.8, [0.1, 0.1, 0.115]);
      for (let f = 1; f < 9; f++) q.box(x, 3 * f + 0.6, z, 14.95, 0.16, 14.95, [0.25, 0.25, 0.27]);
      q.box(x, 1.9, z, 14.9, 2.6, 14.9, [1, 0.86, 0.62], 0.16);
      front(x, 1.9, z - n * 7.45, n > 0 ? Math.PI : 0, 14.6, 2.5, 0, 256, 1024, 256, 0.06);
      front(x - m * 7.45, 1.9, z, m > 0 ? Math.PI / 2 : -Math.PI / 2, 14.6, 2.5, 0, 512, 1024, 256, 0.06);
      screen(i, x, 14.5, z - n * 7.5, n > 0 ? Math.PI : 0, 12.6, 5.6, 0.12);
      screen((i + 1) % 3, x - m * 7.5, 14.5, z, m > 0 ? Math.PI / 2 : -Math.PI / 2, 12.6, 5.6, 0.12);
      wide(i === 0 ? 4 : i, x, 5.0, z - n * 7.5, n > 0 ? Math.PI : 0, 12, 1.6, 0.14);
      L.push({ p: [x - m * 11, 7, z - n * 11], c: [1.5, 1.2, 1.5], r: 7 });
      beacons.push([x, 29, z]);
      q.beam([x, 28, z], [x, 31, z], 0.14, steel);
    }
    // ---- the lots
    for (const l of LOTS) {
      const o = l.r,
        at = (u, v) => inLot(o, u, v),
        B = at(0, 18.2),
        a = o.a;
      if (l.kind === 'gas') {
        const C = at(0, 9.5),
          K = at(-1, 19);
        put(C.x, C.z, a, (b) => {
          b.box(0, 5.1, 0, 17, 0.7, 9.5, [0.62, 0.61, 0.58], 0.12);
          b.box(0, 5.1, 4.78, 17.05, 0.5, 0.06, [0.55, 0.05, 0.04], 0.6);
          for (const x of [-4.2, 4.2]) {
            b.box(x, 2.5, 0, 0.45, 5, 0.45, [0.5, 0.5, 0.48]);
            b.box(x, 0.12, 0, 1.4, 0.24, 5.2, conc);
            for (const z of [-1.6, 1.6]) {
              b.box(x, 1.05, z, 0.62, 1.75, 0.95, [0.6, 0.59, 0.56]);
              b.box(x, 1.62, z, 0.66, 0.42, 0.75, [0.5, 0.9, 1], 0.5);
              b.box(x, 0.75, z, 0.66, 0.3, 0.99, [0.5, 0.05, 0.04]);
              b.beam([x + 0.35, 1.3, z + 0.3], [x + 0.42, 0.4, z + 0.45], 0.05, [0.03, 0.03, 0.03]);
            }
          }
          for (const x of [-6, 0, 6]) for (const z of [-2.4, 2.4]) b.box(x, 4.72, z, 1.5, 0.05, 0.7, [1, 1, 0.95], 2.2);
        });
        wide(3, C.x, 5.1, C.z, a, 7.6, 0.66, 4.84);
        put(K.x, K.z, a, (b) => {
          b.box(0, 1.8, -1.6, 13, 3.6, 4.6, [0.5, 0.49, 0.46]);
          b.box(-2, 1.6, 0.72, 7.2, 2.36, 0.06, steel);
          b.box(4.4, 1.4, 0.74, 3, 2.6, 0.08, [0.12, 0.12, 0.13]);
        });
        wide(3, K.x, 3.1, K.z, a, 8.4, 0.9, 0.84);
        const office = at(-3, 19);
        front(office.x, 1.6, office.z, a, 7, 2.2, 1024, 512, 1024, 256, 0.77);
        for (const x of [-5, 0, 5]) {
          const c = at(x, 9.5);
          L.push({ p: [c.x, 4.5, c.z], c: [1.7, 1.66, 1.5], r: 6 });
        }
        l.stop = at(0, 9.5);
        const g1 = at(-12.6, 1.4);
        q.box(g1.x, 3.5, g1.z, 0.3, 7, 0.3, steel);
        wide(3, g1.x, 6.6, g1.z, a + Math.PI / 2, 4.2, 1.1, 0);
        wide(3, g1.x, 6.6, g1.z, a, 4.2, 1.1, 0.17);
      } else if (l.kind === 'bar' || l.kind === 'hotel' || l.kind === 'sushi') {
        nightLot({ W, q, put, at, a, L, posts, kind: l.kind });
        l.stop = at(0, 8.5);
      } else if (l.kind === 'coin') {
        l.bays = coinLot({ W, q, put, at, a, L, which: l.id === 'coin' ? [0, 2] : [3] });
        l.stop = at(0, 7);
      } else {
        const big = l.kind !== 'store',
          w = big ? 24 : 16,
          h = big ? 7.2 : 3.9,
          n = { basket: 0, cosmo: 1, moon: 2, arcade: 4, gear: 5, plaza: -1 }[l.id],
          body = {
            basket: [0.55, 0.54, 0.48],
            cosmo: [0.48, 0.49, 0.52],
            moon: [0.5, 0.49, 0.5],
            arcade: [0.07, 0.05, 0.12],
            gear: [0.34, 0.33, 0.3],
            plaza: [0.36, 0.27, 0.2],
          }[l.id],
          glow = l.id === 'arcade' ? [0.55, 0.35, 1] : [1, 0.98, 0.9];
        put(B.x, B.z, a, (b) => {
          b.box(0, h / 2, -1.6, w, h, 6.6, body);
          b.box(0, 2.98, 2.2, w + 0.2, 0.12, 1.1, [0.4, 0.4, 0.4]);
          b.box(w / 2 - 1.1, 0.5, 2.6, 0.5, 1.0, 0.5, [0.25, 0.27, 0.27]);
          b.box(w / 2 - 1.8, 0.5, 2.6, 0.5, 1.0, 0.5, [0.1, 0.25, 0.35]);
          if (l.kind === 'arcade')
            for (let e = 0; e < 26; e++)
              b.box(
                -w / 2 + 0.5 + (e * (w - 1)) / 25,
                h - 0.25,
                1.86,
                0.2,
                0.2,
                0.1,
                [
                  [1, 0.2, 0.6],
                  [0.2, 0.9, 1],
                  [1, 0.85, 0.2],
                ][e % 3],
                2.4,
              );
        });
        front(
          B.x,
          1.55,
          B.z,
          a,
          w - 1.0,
          2.6,
          l.id === 'arcade' ? 1024 : 0,
          l.kind === 'gear' ? 512 : 256,
          1024,
          256,
          1.76,
        );
        if (l.kind === 'plaza') {
          // its own signs: the name up top and one over each shop
          const hang = (tex, u, y, sw, sh, v) => {
            const p = at(u, v),
              m = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), signMat(tex, 1.15));
            m.position.set(p.x, y, p.z);
            m.rotation.y = Math.atan2(at(0, 0).x - at(0, 10).x, at(0, 0).z - at(0, 10).z);
            W.add(m);
          };
          const side = at(0, 0).x;
          hang(board('駅前アーケード', 'STATION ARCADE', '#14503a', '#fff6e0', 1024, 190), 0, 5.4, 15, 2.6, 16.3);
          ['wear', 'gift', 'auto'].forEach((k, i) => {
            const s = SHOPS[k];
            hang(board(s.jp, s.en, s.hue, '#fff6e0', 512, 150), (i - 1) * 7.4, 3.6, 5.4, 1.5, 16.35);
          });
        } else wide(n, B.x, big ? 5.1 : 3.45, B.z, a, big ? 17 : w + 0.1, big ? 2.6 : 1.05, 1.82);
        const g1 = at(-12.8, 1.4);
        q.box(g1.x, 3.2, g1.z, 0.28, 6.4, 0.28, steel);
        if (n >= 0) wide(n, g1.x, 6.0, g1.z, a + Math.PI / 2, 4.4, 1.2, 0);
        const c = at(0, 13);
        L.push(
          { p: [c.x, 2.8, c.z], c: glow.map((v) => v * 1.5), r: 6 },
          { p: [at(-9, 12).x, 2.8, at(-9, 12).z], c: glow.map((v) => v * 1.0), r: 5 },
        );
        l.stop = at(0, 8.5);
        for (let e = -2; e < 3; e++) {
          const p0 = at(e * 3 - 1.5, 13.6),
            p1 = at(e * 3 - 1.5, 8.8);
          q.beam([p0.x, 0.17, p0.z], [p1.x, 0.17, p1.z], 0.1, white, 0.02);
        }
      }
    }
    // ---- drink machines on the pavement
    vends = MACHINES.map(([x, z, axis, m], i) => {
      const X =
          axis === 'x'
            ? x +
              m * (HX[XS.reduce((b, v, n) => (Math.abs(v - x) < Math.abs(XS[b] - x) ? n : b), 0)] + 1.6) -
              (x - XS[XS.reduce((b, v, n) => (Math.abs(v - x) < Math.abs(XS[b] - x) ? n : b), 0)])
            : x,
        Z =
          axis === 'z'
            ? z +
              m * (HZ[ZS.reduce((b, v, n) => (Math.abs(v - z) < Math.abs(ZS[b] - z) ? n : b), 0)] + 1.6) -
              (z - ZS[ZS.reduce((b, v, n) => (Math.abs(v - z) < Math.abs(ZS[b] - z) ? n : b), 0)])
            : z,
        a = axis === 'x' ? (m > 0 ? Math.PI / 2 : -Math.PI / 2) : m > 0 ? Math.PI : 0;
      [
        ['#b81f24', -0.62],
        ['#e8e6de', 0.62],
      ].forEach(([hue, u]) => {
        const px = X + Math.cos(a) * u,
          pz = Z + Math.sin(a) * u;
        q.turn(px, 0, pz, a, (b) =>
          b.box(0, 1.06, -0.1, 1.12, 1.85, 0.75, hue === '#b81f24' ? [0.45, 0.03, 0.03] : [0.6, 0.6, 0.57]),
        );
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 1.8), signMat(vendTex(hue), 1.05));
        pl.rotation.y = -a;
        pl.position.set(px - Math.sin(a) * 0.29, 1.06, pz + Math.cos(a) * 0.29);
        W.add(pl);
      });
      L.push({ p: [X - Math.sin(a) * 1.3, 1.6, Z + Math.cos(a) * 1.3], c: [1.5, 1.7, 1.9], r: 3.2 });
      for (const u of [-0.62, 0.62]) posts.push([X + Math.cos(a) * u, Z + Math.sin(a) * u, 0.8]);
      return { x: X - Math.sin(a) * 3.2, z: Z + Math.cos(a) * 3.2, px: X, pz: Z };
    });
    // ---- phone booths, a step along from some of the drink machines
    for (const i of [0, 2, 3, 6]) {
      const v = vends[i],
        a = Math.atan2(v.px - v.x, v.z - v.pz), // which way the machines face
        x = v.px + Math.cos(a) * 2.6,
        z = v.pz + Math.sin(a) * 2.6;
      L.push(booth(q, W, x, z, a));
      posts.push([x, z, 0.75]);
    }
    // ---- street lights, wires on the small streets, trees on the avenues
    const lampAt = (x, z, dx, dz, tallOne) => {
      const h = tallOne ? 7.4 : 5.4,
        c = sodium(tallOne ? 1.8 : 1.5);
      q.add(
        new THREE.CylinderGeometry(0.06, 0.1, h, 7),
        new THREE.Matrix4().setPosition(x, h / 2, z),
        [0.3, 0.31, 0.3],
      );
      q.beam([x, h - 0.1, z], [x + dx * 1.7, h + 0.15, z + dz * 1.7], 0.07, [0.3, 0.31, 0.3]);
      posts.push([x, z, 0.45]);
      q.box(x + dx * 1.8, h + 0.1, z + dz * 1.8, 0.55, 0.12, 0.55, c, 2.6);
      L.push({ p: [x + dx * 1.8, h - 0.2, z + dz * 1.8], c: c.map((v) => v * 1.5), r: tallOne ? 6.5 : 5 });
      GL.push({ p: [x + dx * 1.8, h, z + dz * 1.8], c: c.map((v) => v * 0.42), s: 4.6 });
    };
    for (let i = 0; i < N; i++)
      for (let n = 0; n < 5; n++)
        for (const f of HX[i] > 5 ? [0.2, 0.5, 0.8] : [0.28, 0.72])
          for (const m of HX[i] > 5 ? [-1, 1] : [n % 2 ? 1 : -1])
            lampAt(XS[i] + m * (HX[i] + 0.6), ZS[n] + 120 * f, -m, 0, HX[i] > 5);
    for (let j = 0; j < N; j++)
      for (let n = 0; n < 5; n++)
        for (const f of HZ[j] > 5 ? [0.2, 0.5, 0.8] : [0.28, 0.72])
          for (const m of HZ[j] > 5 ? [-1, 1] : [n % 2 ? 1 : -1])
            lampAt(XS[n] + 120 * f, ZS[j] + m * (HZ[j] + 0.6), 0, -m, HZ[j] > 5);
    for (let i = 0; i < N; i++)
      if (HX[i] < 5)
        for (let n = 0; n < 5; n++) {
          let last = null;
          for (let u = 12; u <= 108; u += 32) {
            const m = n % 2 ? -1 : 1,
              x = XS[i] + m * (HX[i] + 0.7),
              z = ZS[n] + u;
            posts.push([x, z, 0.5]);
            q.add(new THREE.CylinderGeometry(0.12, 0.17, 9.2, 8), new THREE.Matrix4().setPosition(x, 4.6, z), conc);
            q.box(x, 8.4, z, 1.8, 0.1, 0.1, steel);
            q.box(x, 7.6, z, 1.4, 0.1, 0.1, steel);
            if (u === 44)
              q.add(
                new THREE.CylinderGeometry(0.26, 0.26, 0.7, 9),
                new THREE.Matrix4().setPosition(x + 0.45, 6.9, z),
                conc,
              );
            const w = [
              [x - 0.8, 8.5],
              [x, 8.55],
              [x + 0.8, 8.5],
              [x - 0.6, 7.65],
            ];
            if (last)
              w.forEach((e, y) => {
                const A2 = [last[y][0], last[y][1], z - 32],
                  M = [e[0], e[1] - 0.6, z - 16],
                  B2 = [e[0], e[1], z];
                q.beam(A2, M, 0.035, [0.012, 0.012, 0.014]);
                q.beam(M, B2, 0.035, [0.012, 0.012, 0.014]);
              });
            last = w;
          }
        }
    const tree = (x, z) => {
      const h = 4.6 + r() * 1.4;
      posts.push([x, z, 0.5]);
      q.add(
        new THREE.CylinderGeometry(0.09, 0.14, h * 0.6, 6),
        new THREE.Matrix4().setPosition(x, h * 0.3, z),
        [0.09, 0.065, 0.045],
      );
      for (let n = 0; n < 3; n++)
        leaves(
          q,
          x + (r() - 0.5) * 0.9,
          h * (0.68 + n * 0.12),
          z + (r() - 0.5) * 0.9,
          1.05 + r() * 0.4,
          [0.035 + r() * 0.02, 0.075 + r() * 0.03, 0.025],
          x + n,
        );
    };
    for (let n = 0; n < 5; n++)
      for (const f of [0.12, 0.34, 0.65, 0.92])
        for (const m of [-1, 1]) {
          const u = ZS[n] + 120 * f;
          if (f * 120 > 14 && f * 120 < 106) {
            if (!LOTS.some((l) => l.r.x0 < -60 + m * 9 && l.r.x1 > -60 + m * 9 && u > l.r.z0 - 2 && u < l.r.z1 + 2))
              tree(-60 + m * 8.1, u);
            if (!LOTS.some((l) => u > l.r.x0 - 2 && u < l.r.x1 + 2 && l.r.z0 < 60 + m * 9 && l.r.z1 > 60 + m * 9))
              tree(u, 60 + m * 8.1);
          }
        }
    // ---- traffic lights, the sideways Japanese kind. Six sets of lenses switched on and off together
    const LIT = Array.from({ length: 6 }, () => new Batch()),
      RYG = [
        [0.1, 1, 0.55],
        [1, 0.62, 0.05],
        [1, 0.05, 0.03],
      ];
    for (let i = 1; i < N - 1; i++)
      for (let j = 1; j < N - 1; j++)
        for (let d = 0; d < 4; d++) {
          const h = (d * Math.PI) / 2,
            fx = Math.sin(h),
            fz = -Math.cos(h),
            rx = Math.cos(h),
            rz = Math.sin(h),
            hf = d % 2 ? HX[i] : HZ[j],
            hs = d % 2 ? HZ[j] : HX[i],
            px = XS[i] + fx * (hf + 0.9) - rx * (hs + 0.8),
            pz = ZS[j] + fz * (hf + 0.9) - rz * (hs + 0.8),
            arm = hs * 0.75,
            ax = px + rx * arm,
            az = pz + rz * arm;
          q.add(
            new THREE.CylinderGeometry(0.08, 0.11, 5.6, 7),
            new THREE.Matrix4().setPosition(px, 2.8, pz),
            [0.33, 0.34, 0.33],
          );
          q.beam([px, 5.45, pz], [ax, 5.45, az], 0.09, [0.33, 0.34, 0.33]);
          q.turn(ax, 0, az, h, (b) => {
            b.box(0, 5.15, 0, 1.3, 0.42, 0.16, [0.3, 0.32, 0.31]);
            for (let n = 0; n < 3; n++)
              b.add(
                new THREE.CylinderGeometry(0.15, 0.15, 0.02, 12),
                new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(-0.4 + n * 0.4, 5.15, 0.09),
                [0.02, 0.025, 0.022],
              );
          });
          RYG.forEach((c, n) =>
            LIT[(d % 2) * 3 + n].turn(ax, 0, az, h, (b) => {
              b.add(
                new THREE.CylinderGeometry(0.15, 0.15, 0.03, 14),
                new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(-0.4 + n * 0.4, 5.15, 0.1),
                c,
                4,
              );
            }),
          );
        }
    lamps = LIT.map((b) => {
      const m = b.mesh(litMat());
      m.frustumCulled = false;
      W.add(m);
      return m;
    });
    // ---- the ways out of town: a sign over the coast road, toll booths at the expressway
    q.box(60 - 5.2, 3.4, -330, 0.25, 6.8, 0.25, steel);
    q.box(60 + 5.2, 3.4, -330, 0.25, 6.8, 0.25, steel);
    q.box(60, 6.6, -330, 10.6, 0.2, 0.2, steel);
    wide(7, 60, 5.7, -330, 0, 8.4, 1.6, 0.14);
    L.push({ p: [60, 4.6, -327], c: [1.6, 1.7, 1.8], r: 5 });
    q.box(-330, 3.4, 60 - 8.4, 0.25, 6.8, 0.25, steel);
    q.box(-330, 3.4, 60 + 8.4, 0.25, 6.8, 0.25, steel);
    q.box(-330, 6.9, 60, 0.2, 0.2, 17, steel);
    wide(6, -330, 5.9, 60, -Math.PI / 2 + Math.PI, 11, 1.8, 0.14);
    q.turn(-364, 0, 60, Math.PI / 2, (b) => {
      b.box(0, 5.3, 0, 22, 0.6, 9, [0.45, 0.45, 0.44]);
      for (const x of [-7.6, 0, 7.6]) {
        b.box(x, 2.5, 0, 0.5, 5, 0.5, conc);
        b.box(x, 1.3, 1.5, 1.5, 2.6, 2.4, [0.45, 0.46, 0.45]);
        b.box(x, 1.8, 2.72, 1.3, 0.9, 0.05, [0.9, 1, 0.9], 1.4);
        b.box(x, 0.2, 0, 1.8, 0.4, 9, [0.5, 0.42, 0.05]);
      }
      for (const x of [-3.8, 3.8]) b.box(x, 5.0, 4.55, 1.8, 0.7, 0.06, [0.15, 1, 0.5], 1.6);
    });
    L.push({ p: [-360, 4.5, 60], c: [1.9, 2.0, 1.8], r: 8 });
    for (let i = 0; i < 260; i++) {
      const a = r() * 6.283,
        d = 345 + r() * 130,
        x = Math.cos(a) * d * (0.9 + 0.2 * Math.abs(Math.cos(a))),
        z = Math.sin(a) * d,
        h = 7 + r() * 8;
      if (
        (Math.abs(x) < 315 && Math.abs(z) < 315) ||
        (Math.abs(x - 60) < 14 && z < 0) ||
        (Math.abs(z - 60) < 18 && x < 0)
      )
        continue;
      q.beam([x, 0, z], [x, h * 0.7, z], 0.3, [0.05, 0.04, 0.03]);
      fir(q, x, h * 0.16, z, h * 0.86, h * 0.26, [0.02, 0.036, 0.022], x, 4, 10);
    }
    ferris(W, 420, 0, 250, -1.0, 0.75);
    for (const [x, y, z] of beacons) GL.push({ p: [x, y + 2, z], c: [1.6, 0.08, 0.04], s: 5, b: 0.6, o: x * 0.013 });
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    sg.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2));
    const sm = new THREE.Mesh(sg, signMat(sheet, 1.35));
    sm.material.side = THREE.DoubleSide;
    sm.frustumCulled = false;
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
    fg.setAttribute('uv', new THREE.Float32BufferAttribute(fu, 2));
    const fm = new THREE.Mesh(fg, signMat(fronts, 0.95));
    fm.frustumCulled = false;
    W.add(fm);
    const bm = q.tiles(litMat(undefined, 1, 0.004, 2), 160);
    bm.frustumCulled = false;
    W.add(bm, sm, glows(GL));
    pick = picker(L);
    smoke = puffs(W);
    skid = marks(W);
    // people on the pavement, near the places that are open
    walkers = LOTS.flatMap((l, i) =>
      l.kind === 'coin'
        ? []
        : [[-5 + (i % 3), 14.2], ...(l.kind === 'store' || l.kind === 'arcade' ? [[3.4, 14.6]] : [])].map(
            ([u, v], n) => {
              const p = inLot(l.r, u, v),
                m = makePerson({
                  ...extra(i * 3 + n + 2),
                  ...(l.kind === 'gas'
                    ? { top: [0.55, 0.06, 0.04], leg: [0.5, 0.5, 0.48], hair: 'cap', smoke: 0 }
                    : {}),
                  pose: l.kind === 'gas' ? 'wave' : ['can', 'stand', 'hips'][(i + n) % 3],
                }).at(p.x, p.z, l.r.a + Math.PI + (n ? 0.5 : -0.3));
              m.y = 0.15;
              W.add(m.g);
              return m;
            },
          ),
    );
    // and people out walking, round and round the blocks
    strollers = Array.from({ length: 16 }, (_, i) => {
      const e = extra(i + 5),
        m = makePerson({ ...e, smoke: i % 4 === 0 ? 1 : 0, pose: i % 4 === 0 ? 'smoke' : 'pockets' });
      m.y = 0.14;
      m.g.visible = false;
      m.far = 999;
      W.add(m.g);
      return m;
    });
    makeTraffic();
    miniBg = map();
  },
  enter() {
    uni.uMode.value = 1;
  },
  leave() {
    this.hush();
    arcade.close();
    tvgame.close();
    cockpit(null, 0, G || {});
    gauge(null);
    document.getElementById('mini').hidden = true;
    if (car) {
      this.world.remove(car.g);
      car = null;
    }
  },
  hush() {
    for (const c of traffic || []) {
      c.snd?.stop();
      c.snd = null;
    }
  },
  // o: at [x, z, h]
  start(g, o) {
    mine = null;
    if (car) this.leave();
    G = g;
    t = 0;
    home = 0;
    cur = null;
    cam3 = null;
    camM = 0;
    flags = {};
    this.closing = this.done = false;
    this.next = null;
    G.look.ty = 0;
    smoke.clear();
    skid.clear();
    Object.assign(D, { G, smoke, skid, t: 0 });
    if (!S().seen.includes('city')) {
      S().seen.push('city');
      flags.first = 1;
      G.store();
    }
    car = ownCar(S());
    car.g.add(cone());
    W.add(car.g);
    const T = tune(S().parts, S().damage, S());
    T.top = Math.min(T.top, 24);
    T.loose = 0;
    const [x, z, h, was2] = o?.at || [-63.4, 158, 0];
    foot = was2 ? { ...was2 } : null;
    Object.assign(car, {
      x,
      z,
      h,
      y: 0,
      vx: was2 ? 0 : 4,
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
    crumbs = [];
    const met = Object.keys(PAL)
      .filter((n) => S().met?.includes(n))
      .sort(() => Math.random() - 0.5)
      .slice(0, 2);
    for (const c of pals) {
      c.off = !met.includes(c.pal);
      c.follow = c.hi = c.lead = 0;
      if (c.off) {
        c.x = c.z = 9999;
        c.g.visible = false;
      }
    }
    traffic.forEach((c, i) => {
      if (!c.off) spawn(c, i < 8 || c.pal ? 40 : 90, c.pal ? 160 : 400);
    });
    for (const m of strollers) stroll(m, 8, 90);
    document.getElementById('mini').hidden = false;
    G.say('繁華街', 'Downtown', false);
  },
  skipTo() {
    this.next = { step: 4 };
  },
  key(k) {
    if (k === 'q' && !G.busy && !home) {
      if (!foot && Math.hypot(car.vx, car.vy) < 1.5) getOut();
      else if (foot && Math.hypot(foot.x - car.x, foot.z - car.z) < 3.4) getIn();
      return;
    }
    if (k === 'use') {
      if (foot && cur && !G.busy && !home) {
        const c = cur;
        cur = null;
        G.prompt();
        c.act();
      }
      return;
    }
    if (k === 'home') {
      if (!home && !G.busy) ways();
      return;
    }
    if (G.busy || home) return;
    if (foot) return;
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
      c = car;
    if (!c) return;
    t += dt;
    clock += dt;
    D.t = t;
    if (live) {
      if (arcade.open) arcade.step(dt);
      if (tvgame.open) tvgame.step(dt);
    }
    G.foot = !!foot;
    const on = (...k) => (k.some((q) => K.has(q)) ? 1 : 0);
    let steer = clamp(on('d', 'ArrowRight') - on('a', 'ArrowLeft') + (Tc.r || 0) - (Tc.l || 0) + G.stick[0], -1, 1),
      gas = Math.max(on('w', 'ArrowUp'), Tc.g || 0, G.trig[1]),
      brake = Math.max(on('s', 'ArrowDown'), Tc.b || 0, G.trig[0]),
      hand = Math.max(on(' '), Tc.hb || 0, G.btn.a ? 1 : 0);
    if (foot) {
      steer = gas = hand = 0;
      brake = 1;
      c.vx = c.vy = c.r = 0;
    } else if (G.busy || home) {
      steer = hand = 0;
      gas = home ? 0.35 : 0;
      brake = G.busy ? 1 : 0;
      if (G.busy && Math.abs(c.vx) < 0.6) {
        brake = 0;
        c.vx = c.vy = c.r = 0;
      }
    }
    if (c.vx > 21) gas = 0;
    const ox = c.x,
      oz = c.z;
    step(c, live && !foot ? { steer, gas, brake, hand } : { steer: 0, gas: 0, brake: 1, hand: 0 }, dt);
    if (!inside(c.x, c.z)) keepIn(c, dt);
    moveTraffic(dt, live);
    const y =
      open.some((o) => o.lot && c.x > o[0] && c.x < o[1] && c.z > o[2] && c.z < o[3]) && !onStreet(c.x, c.z)
        ? 0.155
        : 0;
    c.y = mix(c.y || 0, y, Math.min(1, dt * 9));
    for (const l of LOTS) {
      if (!l.bays) continue;
      plates(l.bays, dt, mine);
      for (const [x, z] of parked(l.bays)) {
        const d = Math.hypot(c.x - x, c.z - z);
        if (d < 2.1 && d > 0.01) {
          c.x = x + ((c.x - x) / d) * 2.1;
          c.z = z + ((c.z - z) / d) * 2.1;
          c.vx *= Math.exp(-dt * 6);
        }
      }
    }
    seatCar(c, dt);
    trail(c, dt);
    smoke.run(dt);
    if (live) burn(G, Math.hypot(c.x - ox, c.z - oz), dt);
    // the lights change on their own
    const f = clock % 26,
      ns = f < 11 ? 0 : f < 13 ? 1 : 2,
      ew = f < 13 ? 2 : f < 24 ? 0 : 1;
    lamps.forEach((m, i) => {
      m.visible = (i < 3 ? ns : ew) === i % 3;
    });
    const e = foot || c;
    for (const p of walkers)
      if (Math.hypot(p.x - e.x, p.z - e.z) < 60)
        p.step(dt, t + p.x, Math.hypot(p.x - e.x, p.z - e.z) < 9 ? [e.x, e.z] : null, G.speaker === 'Attendant');
    walk(dt);
    // eyes
    const wideV = clamp(1.6 / cam.aspect, 1, 1.5),
      yaw = look.yaw * R3,
      pr = look.pitch * R3,
      sp = Math.hypot(c.vx, c.vy),
      back = c.vx < -1.5 ? Math.PI * 0 : 0;
    cam3 = swing(c, cam3, c.h + back, dt);
    cam.up.set(0, 1, 0);
    cockpit(foot ? null : c, foot ? 0 : camM, G, dt);
    if (foot) {
      stroll2(dt, live);
    } else if (camM) {
      const a = c.h + yaw;
      V.set(cam.position.x + Math.sin(a), cam.position.y - 0.05 + pr, cam.position.z - Math.cos(a));
      cam.fov = 66 * mix(1, wideV, 0.5);
    } else {
      const a = cam3 + yaw * 1.6,
        d = 5.9 + sp * 0.05 + (c.camPull || 0);
      cam.position.set(c.x - Math.sin(a) * d, 2.05 - pr * 1.6, c.z + Math.cos(a) * d);
      V.set(c.x + Math.sin(a) * 2, 1.05, c.z - Math.cos(a) * 2);
      cam.fov = (57 + sp * 0.35) * mix(1, wideV, 0.5);
    }
    if (!foot) {
      cam.lookAt(V);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
    }
    uni.uDens.value = 0.0085;
    uni.uFog.value.setRGB(0.05, 0.04, 0.058);
    uni.uAmb.value.setRGB(0.07, 0.07, 0.092);
    uni.uSC.value.set(0, 0, 0);
    pick(cam);
    const near = traffic
      .filter((q) => q.g.visible)
      .sort((a, b) => a.far - b.far)
      .slice(0, 3);
    for (let i = 0; i < 4; i++) {
      const q = i ? near[i - 1] : c;
      if (!q || (i && q.far > 70) || (!i && foot)) {
        uni.uHC.value[i].set(0, 0, 0);
        continue;
      }
      q.g.updateMatrixWorld(true);
      uni.uHP.value[i].set(0, 0.62, -2.3).applyMatrix4(q.g.matrixWorld);
      uni.uHD.value[i].set(0, -0.045, -1).transformDirection(q.g.matrixWorld);
      uni.uHC.value[i].set(1.7, 1.45, 1.05).multiplyScalar(i ? 0.55 : 0.9);
    }
    if (!live) return;
    const near2 = foot ? 1 / (1 + (Math.hypot(foot.x - c.x, foot.z - c.z) / 7) ** 2) : 1;
    G.audio?.drive({
      rpm: foot ? 850 : c.rpm,
      load: foot ? 0 : c.load,
      engine: foot ? 0 : 0.9,
      pipe: exhaust(S().parts),
      turbo: turbo(S()),
      radio: 0.1 + 0.9 * near2,
      inside: foot ? near2 * 0.6 : 1,
      v: foot ? 0 : sp,
      open: foot ? 1 : 0.7,
      squeal: clamp((c.slip - 2.4) / 6, 0, 1) * 0.6,
      sea: 0.05,
    });
    if ((was += dt) > 0.1) {
      was = 0;
      drawMini();
    }
    if (home) {
      home += dt;
      this.closing = true;
      G.prompt();
      G.goal('');
      if (home > 1.5) this.done = true;
      return;
    }
    if (G.busy) {
      cur = null;
      return;
    }
    // things to stop for
    cur = null;
    if (foot) return atHand();
    let ahead = '';
    for (const l of LOTS) {
      const d = Math.hypot(c.x - l.stop.x, c.z - l.stop.z),
        o = l.r,
        isIn = c.x > o.x0 && c.x < o.x1 && c.z > o.z0 && c.z < o.z1;
      if (isIn && sp < 2.5) {
        const bay = l.kind === 'coin' && sp < 0.6 && bayUnder();
        cur = bay ? { label: 'Park here', act: () => park(bay) } : act(l) || cur;
      } else if (d < 45 && !isIn) ahead = l.name;
    }
    if (!cur && sp < 2.5)
      for (const c2 of pals)
        if (!c2.off && c2.far < 15 && c2.v < 0.6) cur = { label: `Talk to ${c2.pal}`, act: () => meetPal(c2) };
    if (!cur)
      for (const v of vends)
        if (Math.hypot(c.x - v.x, c.z - v.z) < 6.5 && sp < 2.5) cur = { label: 'Buy a drink', act: drinks };
    if (!cur)
      for (const o of OUT)
        if (Math.hypot(c.x - o.x, c.z - o.z) < o.r) {
          if (!flags.out) cur = { label: o.label, act: () => leave(o.go) };
        }
    const tight = c.x < -396 || c.z < -396;
    if (tight && !flags.asked) {
      flags.asked = 1;
      ways();
    } else if (!tight) flags.asked = 0;
    if (!cur && sp < 0.6 && t > 3) cur = { label: 'Get out and walk', act: getOut };
    if (cur) G.prompt('back', cur.label);
    else if (t < 10)
      G.hint(
        G.padOn
          ? 'RT gas, LT brake, A handbrake, RB camera'
          : matchMedia('(pointer: coarse)').matches
            ? 'Hold Go and steer'
            : 'W gas, S brake, A D steer, Space handbrake, C camera',
      );
    else G.hint(ahead ? `${ahead}. Pull in and stop` : '');
    if (low(S())) {
      const s = LOTS.filter((l) => l.kind === 'gas').sort(
        (a, b) => Math.hypot(a.stop.x - c.x, a.stop.z - c.z) - Math.hypot(b.stop.x - c.x, b.stop.z - c.z),
      )[0];
      G.goal('Low on gas. Fill up at Hinode Oil', [s.stop.x, s.stop.z]);
    } else G.goal(t < 40 ? 'Drive around wherever you like. The expressway is at the west end of Central Avenue' : '');
  },
  end: () => ({ title: '', text: '' }),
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
  go(g, to, o) {
    t = to;
    if (o.at) {
      Object.assign(car, { x: o.at[0], z: o.at[1], h: o.at[2] ?? car.h, vx: o.v ?? 0, vy: 0, r: 0 });
      cam3 = car.h;
    }
    if (o.clock != null) clock = o.clock;
  },
  info: () => ({
    t,
    b: car && [+car.x.toFixed(1), +car.z.toFixed(1)],
    h: car && +car.h.toFixed(2),
    v: car && +car.vx.toFixed(1),
    cur: cur?.label,
    gas: S().gas,
    home,
    cops: traffic?.filter((q) => q.cop).map((q) => [q.x | 0, q.z | 0]),
  }),
  spots: () => ({ pals, strollers, lots: LOTS.map((l) => [l.id, l.stop, l.r.a]), vends, traffic }),
};
// ---- staying on the road, without ever hitting anything
// corners are cut a little, so clipping one carries you round it
const CUT = 3.4,
  corner = (x, z) => {
    const i = Math.max(0, Math.min(N - 1, Math.round((x + 300) / 120))),
      j = Math.max(0, Math.min(N - 1, Math.round((z + 300) / 120))),
      dx = x - XS[i],
      dz = z - ZS[j],
      ax = Math.abs(dx),
      az = Math.abs(dz),
      hx = HX[i] - EDGE,
      hz = HZ[j] - EDGE;
    if (Math.max(Math.abs(x), Math.abs(z)) > 300 || ax > hx + CUT + 2 || az > hz + CUT + 2 || ax < hx || az < hz)
      return null;
    const o = ax + az - hx - hz - CUT;
    return { o, x: XS[i] + Math.sign(dx) * (ax - o / 2), z: ZS[j] + Math.sign(dz) * (az - o / 2) };
  };
const EDGE = 1.05,
  inside = (x, z) =>
    (corner(x, z)?.o ?? 1) <= 0 ||
    open.some((o) => x > o[0] + EDGE && x < o[1] - EDGE && z > o[2] + EDGE && z < o[3] - EDGE),
  onStreet = (x, z) => XS.some((X, i) => Math.abs(x - X) < HX[i]) || ZS.some((Z, i) => Math.abs(z - Z) < HZ[i]);
function push(c, nx, nz) {
  const sh = Math.sin(c.h),
    ch = Math.cos(c.h);
  let vx = sh * c.vx + ch * c.vy,
    vz = -ch * c.vx + sh * c.vy;
  const k = vx * nx + vz * nz;
  if (k < 0) {
    vx -= nx * k;
    vz -= nz * k;
    c.vx = sh * vx - ch * vz;
    c.vy = ch * vx + sh * vz;
  }
  return k;
}
function keepIn(c, dt) {
  let best = 1e9,
    bx = c.x,
    bz = c.z;
  for (const o of open) {
    const x = Math.min(o[1] - EDGE, Math.max(o[0] + EDGE, c.x)),
      z = Math.min(o[3] - EDGE, Math.max(o[2] + EDGE, c.z)),
      d = Math.hypot(x - c.x, z - c.z);
    if (d < best) {
      best = d;
      bx = x;
      bz = z;
    }
  }
  const k = corner(c.x, c.z);
  if (k && k.o > 0 && k.o * 0.7072 < best + 1.2) {
    best = k.o * 0.7072;
    bx = k.x;
    bz = k.z;
  }
  const nx = (bx - c.x) / (best || 1),
    nz = (bz - c.z) / (best || 1);
  c.x = bx;
  c.z = bz;
  push(c, nx, nz);
  // turn gently along the kerb
  const along = [Math.atan2(-nz, -nx), Math.atan2(nz, nx)].sort(
      (a, b) => Math.abs(angle(a - c.h)) - Math.abs(angle(b - c.h)),
    )[0],
    e = angle(along - c.h);
  if (Math.abs(c.vx) > 0.25 && Math.abs(e) < 1.4) c.h += e * Math.min(1, dt * 2.8);
}
// ---- traffic: left side of the road, stops at the lights, makes room for you
const DX = [0, 1, 0, -1],
  DZ = [-1, 0, 1, 0];
const lane = (i, j, d) => ((d % 2 ? HZ[j] : HX[i]) > 5 ? 3.4 / 2 + 0 : 2.0);
export function police(c) {
  const b = new Batch(),
    T = c.t,
    y = T.H + 0.03;
  b.box(0, y + 0.05, -0.05, 1.1, 0.1, 0.26, [0.1, 0.1, 0.11]);
  for (const x of [-0.36, 0.36]) b.box(x, y + 0.14, -0.05, 0.4, 0.13, 0.24, [1, 0.03, 0.02], 2.6);
  b.box(0, y + 0.13, -0.05, 0.3, 0.12, 0.2, [0.3, 0.3, 0.32]);
  for (const m of [-1, 1]) b.box(m * (T.W / 2 + 0.004), 0.42, 0.05, 0.02, 0.36, T.L * 0.6, [0.015, 0.015, 0.017]);
  const m = b.mesh(litMat());
  m.frustumCulled = false;
  const gl = glows([
    { p: [-0.36, y + 0.16, -0.05], c: [1.5, 0.05, 0.03], s: 3.4, b: 1.1, o: 0 },
    { p: [0.36, y + 0.16, -0.05], c: [1.5, 0.05, 0.03], s: 3.4, b: 1.1, o: 0.5 },
  ]);
  c.g.add(m, gl);
  c.cop = 1;
}
function makeTraffic() {
  traffic = [
    'sedan',
    'ktruck',
    'taxi',
    'wagon',
    'sd',
    'sedan',
    'taxi',
    'ktruck',
    'slim',
    'wg',
    'rounds',
    'kb',
    'taxi',
    'curvy',
    'sd',
    'kei',
    'wagon',
    'sedan',
  ].map((n, i) => {
    const cop = i === 5 || i === 14 || i === 17,
      c = makeCar(
        cop ? 'taxi' : n,
        cop ? [0.62, 0.62, 0.61] : TYPES[n].cols[i % TYPES[n].cols.length],
        false,
        cop ? { taxi: 0, patrol: 1, lamps: 'square', H: 1.42 } : undefined,
      );
    c.v0 = 9 + ((i * 5) % 4);
    if (cop) {
      police(c);
      c.v0 = 8;
    }
    c.g.add(cone());
    W.add(c.g);
    return c;
  });
  pals = Object.entries(PAL).map(([n, p]) => {
    const c = makeCar(p.car, TYPES[p.car].cols[0]);
    Object.assign(c, { pal: n, v0: 9, v: 0, off: 1, x: 9999, z: 9999 });
    c.g.visible = false;
    c.g.add(cone());
    W.add(c.g);
    return c;
  });
  traffic.push(...pals);
}
function spawn(c, lo, hi) {
  for (let k = 0; k < 60; k++) {
    const d = Math.floor(Math.random() * 4),
      i = Math.floor(Math.random() * N),
      j = Math.floor(Math.random() * N),
      ni = i + DX[d],
      nj = j + DZ[d];
    if (ni < 0 || nj < 0 || ni >= N || nj >= N) continue;
    c.i = i;
    c.j = j;
    c.d = d;
    c.turn = null;
    straight(c);
    c.p = Math.random() * c.len * 0.8;
    place(c);
    const f = Math.hypot(c.x - car.x, c.z - car.z);
    if (f < lo || f > hi || traffic.some((q) => q !== c && q.x != null && Math.hypot(q.x - c.x, q.z - c.z) < 14))
      continue;
    if (lo > 60) {
      const a = angle(Math.atan2(c.x - car.x, -(c.z - car.z)) - car.h);
      if (Math.abs(a) < 0.7 && f < 170 && k < 40) continue;
    }
    c.v = c.v0 * 0.6;
    c.stuck = 0;
    return;
  }
}
const halfAcross = (i, j, d) => (d % 2 ? HX[i] : HZ[j]);
function straight(c) {
  const { i, j, d } = c,
    ni = i + DX[d],
    nj = j + DZ[d],
    h = (d * Math.PI) / 2,
    o = lane(i, j, d),
    a = halfAcross(i, j, d) + 5,
    b = halfAcross(ni, nj, d) + 5;
  c.ax = XS[i] + DX[d] * a - Math.cos(h) * o;
  c.az = ZS[j] + DZ[d] * a - Math.sin(h) * o;
  c.len = 120 - a - b;
  c.hh = h;
  c.p = 0;
}
function place(c) {
  if (c.turn) {
    const q = c.turn,
      u = Math.min(1, c.p / c.len),
      w = 1 - u;
    c.x = w * w * q[0] + 2 * w * u * q[2] + u * u * q[4];
    c.z = w * w * q[1] + 2 * w * u * q[3] + u * u * q[5];
    const dx = 2 * w * (q[2] - q[0]) + 2 * u * (q[4] - q[2]),
      dz = 2 * w * (q[3] - q[1]) + 2 * u * (q[5] - q[3]);
    c.h = Math.atan2(dx, -dz);
  } else {
    c.x = c.ax + DX[c.d] * c.p;
    c.z = c.az + DZ[c.d] * c.p;
    c.h = c.hh;
  }
}
function nextTurn(c) {
  const i = c.i + DX[c.d],
    j = c.j + DZ[c.d],
    ok = [0, 1, 3]
      .map((k) => (c.d + k) % 4)
      .filter((d) => i + DX[d] >= 0 && i + DX[d] < N && j + DZ[d] >= 0 && j + DZ[d] < N),
    d = ok.includes(c.d) && Math.random() < 0.55 ? c.d : ok[Math.floor(Math.random() * ok.length)],
    x = c.x,
    z = c.z,
    d0 = c.d;
  c.i = i;
  c.j = j;
  c.d = d;
  const h = (d * Math.PI) / 2,
    o = lane(i, j, d),
    a = halfAcross(i, j, d) + 5,
    ex = XS[i] + DX[d] * a - Math.cos(h) * o,
    ez = ZS[j] + DZ[d] * a - Math.sin(h) * o,
    mx = d === d0 ? (x + ex) / 2 : d0 % 2 ? ex : x,
    mz = d === d0 ? (z + ez) / 2 : d0 % 2 ? z : ez;
  c.turn = [x, z, mx, mz, ex, ez];
  c.len =
    d === d0
      ? Math.hypot(ex - x, ez - z)
      : (Math.hypot(ex - x, ez - z) + Math.hypot(mx - x, mz - z) + Math.hypot(ex - mx, ez - mz)) / 2;
  c.p = 0;
}
const greenFor = (d) => {
  const f = clock % 26;
  return d % 2 ? f >= 13 && f < 24 : f < 11;
};
function moveTraffic(dt, live) {
  if (!crumbs.length || Math.hypot(car.x - crumbs.at(-1)[0], car.z - crumbs.at(-1)[1]) > 0.8) {
    crumbs.push([car.x, car.z]);
    if (crumbs.length > 400) {
      crumbs.splice(0, 200);
      for (const c of pals) if (c.follow) c.at = Math.max(0, c.at - 200);
    }
  }
  for (const c of traffic) {
    if (c.off) continue;
    if (c.follow) {
      tagAlong(c, dt, live);
      continue;
    }
    const fx = Math.sin(c.h),
      fz = -Math.cos(c.h);
    let go = c.v0 * (c.turn ? 0.6 : 1);
    const ni = c.i + DX[c.d],
      nj = c.j + DZ[c.d],
      left = c.len - c.p;
    if (!c.turn && ni > 0 && ni < N - 1 && nj > 0 && nj < N - 1 && !greenFor(c.d) && left > 0)
      go = Math.min(go, Math.max(0, (left - 1.2) * 0.75));
    else if (!c.turn && left < 14) go = Math.min(go, 6.5);
    const eye = foot || car,
      mine = Math.hypot(eye.x - c.x, eye.z - c.z);
    c.far = mine;
    if (c.pal) {
      if (mine < 14 && Math.hypot(car.vx, car.vy) < 3 && !(c.lead && t - c.led < 7)) {
        go = 0;
        if (c.lead && Math.hypot(car.vx, car.vy) > 1) c.led = t;
      }
      if (c.lead) {
        if (mine > 34) go *= mine > 55 ? 0 : 0.45;
        chat(c, live);
      }
      if (live && mine < 24 && !c.hi) {
        c.hi = 1;
        G.audio?.horn?.();
        G.sub(c.pal, PAL[c.pal].hi, 4);
      }
    }
    const seen = (o, gap, w) => {
      const dx = o.x - c.x,
        dz = o.z - c.z,
        a = dx * fx + dz * fz,
        s = Math.abs(dx * fz - dz * fx);
      if (a > 0 && a < 17 && s < w) go = Math.min(go, Math.max(0, (a - gap) * 0.8));
      return a > 0 && a < gap + 1.5 && s < w;
    };
    let held = seen(car, 6.2, 2.0);
    if (foot) held = seen(foot, 4.2, 1.8) || held;
    if (!(c.stuck > 5))
      for (const q of traffic)
        if (q !== c && Math.abs(q.x - c.x) < 18 && Math.abs(q.z - c.z) < 18 && Math.cos(q.h - c.h) > -0.3)
          held = seen(q, 6.4, 1.6) || held;
    c.stuck = held && c.v < 0.3 ? (c.stuck || 0) + dt : c.stuck > 5 && c.stuck < 8 ? c.stuck + dt : 0;
    c.v += Math.max(-7 * dt, Math.min(2.6 * dt, go - c.v));
    if (c.v < 0.02) c.v = 0;
    c.p += c.v * dt;
    if (c.p >= c.len) {
      if (c.turn) {
        c.turn = null;
        straight(c);
      } else nextTurn(c);
    }
    place(c);
    c.spin = (c.spin || 0) - (c.v * dt) / c.t.r;
    c.g.position.set(c.x, 0, c.z);
    c.g.rotation.y = -c.h;
    for (const [w, m] of c.wheels) w.rotation.x = m > 0 ? c.spin : -c.spin;
    {
      const ahead = (c.x - car.x) * Math.sin(car.h) - (c.z - car.z) * Math.cos(car.h);
      c.g.visible = mine < (ahead < 0 && !foot ? 70 : 210);
    }
    if (mine > 260) spawn(c, c.pal ? 60 : 125, 240);
    hum(c, mine, live);
    // solid, but soft. Close is fine, touching just eases you apart
    if (mine < 12 && !foot) {
      const q = overlap(car, c);
      if (q) {
        bump(car, q.x, q.z, q.d * Math.min(1, dt * 22), fx * c.v, fz * c.v);
        c.v *= 0.9;
      }
    }
  }
}
function hum(c, d, live) {
  if (live && d < 55 && !c.snd) c.snd = G.audio?.car(c.t.snd) || null;
  else if (c.snd && (d > 70 || !live)) {
    c.snd.stop();
    c.snd = null;
  }
  c.snd?.set(d, 0, 12, 0.1 + c.v * 0.02);
}
// ---- friends out for a drive. Pull up next to one and they'll come along
const PAL = {
  Dex: {
    car: 's1',
    hi: 'Hey, I know that car!',
    ask: 'I was just driving around. Where are you headed?',
    yes: "Alright, I'm right behind you.",
    lead: "Okay, but I have no idea where I'm going.",
    bye: 'Cool. See you at the lot.',
    say: [
      "I'm hungry. If you see a store, pull over.",
      'I like it down here at night.',
      "Take a left. Or a right. I really don't care.",
      "I should've brought more music.",
    ],
  },
  Kenji: {
    car: 's2',
    hi: 'Hey! Over here!',
    ask: "I just got off work, so I'm driving around. Want to go together?",
    yes: "Okay! You go first, I'll follow.",
    lead: "Okay! I'll go slow so you can keep up. Just kidding.",
    bye: 'Okay, see you later!',
    say: [
      'Your car sounds good from back here.',
      'Did you see that sign? They have new ramen.',
      "Let's drive past the big screens again.",
      'I have to work tomorrow, but this is more fun.',
    ],
  },
  Mio: {
    car: 's3',
    hi: 'Nice night, huh?',
    ask: 'The harbor was too windy, so I came here. Are you just cruising?',
    yes: "Sure. Don't lose me at the lights.",
    lead: 'Fine. Try to keep up.',
    bye: 'Later. Drive safe.',
    say: [
      'No drifting downtown, okay? I mean it. Sort of.',
      'This is my favorite street.',
      'I need gas soon. Actually, never mind, I have half a tank.',
      'We could go to the docks after this.',
    ],
  },
  Tasha: {
    car: 'tash',
    hi: "Look who's downtown!",
    ask: "I came for a door handle and Second Gear didn't have it. So now I'm just out driving. You?",
    yes: 'Lead the way. If something falls off my car, keep going.',
    lead: "Sure! I'll take you past the good signs.",
    bye: 'Okay, see you at home!',
    say: [
      'Something is rattling. I think it was always rattling.',
      'We should get snacks for the house.',
      'Can we do the arcade after this?',
      'I love how bright it is down here.',
    ],
  },
};
function meetPal(c) {
  const p = PAL[c.pal];
  G.talk(
    c.follow || c.lead
      ? [
          {
            who: c.pal,
            text: 'Where to next?',
            choices: [
              { text: 'Keep driving together' },
              {
                text: 'See you later',
                do: () => {
                  if (c.follow) part(c);
                  else {
                    c.lead = 0;
                    G.sub(c.pal, p.bye, 3);
                  }
                },
              },
            ],
          },
        ]
      : [
          {
            who: c.pal,
            text: p.ask,
            choices: [
              {
                text: 'Come drive with me',
                do: () => {
                  join(c);
                  G.sub(c.pal, p.yes, 4);
                },
              },
              {
                text: "You lead, I'll follow",
                do: () => {
                  for (const q of pals) if (q !== c && q.follow) part(q);
                  c.lead = 1;
                  c.led = c.said = t;
                  c.line = 0;
                  G.sub(c.pal, p.lead, 4);
                },
              },
              {
                text: 'See you later',
                do: () => {
                  c.lead = 0;
                  G.sub(c.pal, p.bye, 3);
                },
              },
            ],
          },
        ],
  );
}
function join(c) {
  const n = Math.max(2, Math.ceil(Math.hypot(car.x - c.x, car.z - c.z) / 0.8));
  crumbs = Array.from({ length: n }, (_, k) => [c.x + ((car.x - c.x) * k) / n, c.z + ((car.z - c.z) * k) / n]);
  for (const q of pals) if (q !== c && q.follow) part(q);
  c.follow = 1;
  c.lead = 0;
  c.at = 0;
  c.said = t;
  c.line = 0;
  c.turn = null;
}
// back into the ordinary traffic, on the nearest bit of road going roughly the same way
function nearestLane(c) {
  let best = 1e9,
    pick = null;
  const h0 = c.h,
    x0 = c.x,
    z0 = c.z;
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++)
      for (let d = 0; d < 4; d++) {
        const ni = i + DX[d],
          nj = j + DZ[d];
        if (ni < 0 || nj < 0 || ni >= N || nj >= N) continue;
        Object.assign(c, { i, j, d });
        straight(c);
        const p = Math.max(0, Math.min(c.len * 0.9, (x0 - c.ax) * DX[d] + (z0 - c.az) * DZ[d])),
          e = Math.hypot(c.ax + DX[d] * p - x0, c.az + DZ[d] * p - z0) + Math.abs(angle(c.hh - h0)) * 5;
        if (e < best) {
          best = e;
          pick = [i, j, d, p];
        }
      }
  [c.i, c.j, c.d] = pick;
  straight(c);
  c.p = pick[3];
  c.turn = null;
  c.v = 0;
}
function part(c) {
  c.follow = 0;
  G.sub(c.pal, PAL[c.pal].bye, 3);
  c.hi = 1;
  nearestLane(c);
}
function chat(c, live) {
  if (live && !G.busy && t - c.said > 28) {
    const cop = traffic.find((q) => q.cop && q.far < 26);
    c.said = t;
    if (cop && !c.cops) {
      c.cops = 1;
      G.sub(c.pal, 'Police car. Be cool.', 4);
    } else {
      const l = PAL[c.pal].say;
      if (c.line < l.length) G.sub(c.pal, l[c.line++], 4);
    }
  }
}
function tagAlong(c, dt, live) {
  const want = crumbs.length - 1 - 11,
    d = Math.hypot(car.x - c.x, car.z - c.z);
  c.far = d;
  c.v += (Math.max(0, Math.min(27, (want - c.at) * 2.6)) - c.v) * Math.min(1, dt * 3);
  if (d < 6.4) c.v *= Math.max(0, 1 - dt * 8);
  if (c.v < 0.05) c.v = 0;
  c.at = Math.min(crumbs.length - 1, c.at + (c.v * dt) / 0.8);
  const i = Math.floor(c.at),
    k = c.at - i,
    a = crumbs[i],
    b = crumbs[Math.min(crumbs.length - 1, i + 1)],
    ahead = crumbs[Math.min(crumbs.length - 1, i + 4)],
    ox = c.x,
    oz = c.z;
  c.x += (a[0] + (b[0] - a[0]) * k - c.x) * Math.min(1, dt * 9);
  c.z += (a[1] + (b[1] - a[1]) * k - c.z) * Math.min(1, dt * 9);
  const m = Math.hypot(ahead[0] - c.x, ahead[1] - c.z);
  if (m > 0.6 && c.v > 0.3) c.h += angle(Math.atan2(ahead[0] - c.x, -(ahead[1] - c.z)) - c.h) * Math.min(1, dt * 5);
  c.spin = (c.spin || 0) - Math.hypot(c.x - ox, c.z - oz) / c.t.r;
  const up =
    open.some((o) => o.lot && c.x > o[0] && c.x < o[1] && c.z > o[2] && c.z < o[3]) && !onStreet(c.x, c.z) ? 0.155 : 0;
  c.g.position.set(c.x, up, c.z);
  c.g.rotation.y = -c.h;
  c.g.visible = true;
  for (const [w, s] of c.wheels) w.rotation.x = s > 0 ? c.spin : -c.spin;
  hum(c, d, live);
  chat(c, live);
}
// ---- people out walking: once round the block, then round again
const SIDE = 2.15,
  ringOf = (i, j) => {
    const x0 = XS[i] + HX[i] + SIDE,
      x1 = XS[i + 1] - HX[i + 1] - SIDE,
      z0 = ZS[j] + HZ[j] + SIDE,
      z1 = ZS[j + 1] - HZ[j + 1] - SIDE;
    return [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ];
  };
function stroll(m, lo, hi) {
  m.far = 999;
  m.g.visible = false;
  for (let k = 0; k < 24; k++) {
    const i = Math.max(0, Math.min(N - 2, Math.floor((car.x + 300) / 120) + Math.floor(Math.random() * 3) - 1)),
      j = Math.max(0, Math.min(N - 2, Math.floor((car.z + 300) / 120) + Math.floor(Math.random() * 3) - 1)),
      q = ringOf(i, j),
      c = Math.floor(Math.random() * 4),
      u = Math.random(),
      a = q[c],
      b = q[(c + 1) % 4],
      x = a[0] + (b[0] - a[0]) * u,
      z = a[1] + (b[1] - a[1]) * u,
      d = Math.hypot(x - car.x, z - car.z);
    if (d < lo || d > hi || strollers.some((o) => o !== m && o.far < 200 && Math.hypot(o.x - x, o.z - z) < 4)) continue;
    m.dir = Math.random() < 0.5 ? 1 : 3;
    m.ring = q;
    m.c = m.dir === 1 ? (c + 1) % 4 : c;
    const w = q[m.c];
    m.at(x, z, Math.atan2(w[0] - x, -(w[1] - z)));
    m.go([w], m.h);
    m.far = d;
    return;
  }
}
function walk(dt) {
  for (const m of strollers) {
    const eye = foot || car;
    m.far = Math.hypot(m.x - eye.x, m.z - eye.z);
    if (m.far > 100 || !m.ring) {
      stroll(m, 55, 95);
      continue;
    }
    m.g.visible = true;
    if (!m.path.length) {
      m.c = (m.c + m.dir) % 4;
      m.go([m.ring[m.c]], m.h);
    }
    m.step(dt * 0.72, t + m.x * 0.1, null, false);
  }
}
// ---- stopping for things
function act(l) {
  if (l.kind === 'store') return { label: `Shop at ${l.name}`, act: () => store(l) };
  if (l.kind === 'gas') return { label: 'Fill up', act: () => fillUp(G) };
  if (l.kind === 'arcade') return { label: 'Go in and play', act: gameCity };
  if (l.kind === 'plaza') return { label: `Go in to ${l.name}`, act: () => arcadeShops(l) };
  if (l.kind === 'coin') return null;
  // where to put you back afterwards: the car, and you beside it if you walked up
  const back = () => [car.x, car.z, car.h, ...(foot ? [{ ...foot }] : [])];
  if (l.kind === 'bar')
    return { label: `Go in to ${l.name}`, act: () => leave({ step: 21, o: { at: 'bar', back: back() } }) };
  if (l.kind === 'sushi')
    return { label: `Go in to ${l.name}`, act: () => leave({ step: 21, o: { at: 'sushi', back: back() } }) };
  if (l.kind === 'hotel')
    return { label: `Stay at ${l.name}`, act: () => leave({ step: 21, o: { at: 'hotelRoom', back: back() } }) };
  return { label: 'Go in to Second Gear', act: () => leave({ step: 7 }) };
}
// the bay you are sitting in, if it is empty
const bayUnder = () =>
  LOTS.flatMap((l) => l.bays || []).find((b) => !b.car && Math.hypot(car.x - b.x, car.z - b.z) < 3);
function park(bay) {
  // square up in the bay, whichever way round you came in
  const flip = Math.cos(car.h - bay.h) < 0 ? Math.PI : 0;
  Object.assign(car, { x: bay.x, z: bay.z, h: bay.h + flip });
  mine = bay;
  G.audio?.hit?.(520, 0.12, 0.18, 'bandpass');
  getOut();
  G.sub('', 'The plate comes up under the car. Pay when you get back.', 4);
}
function payUp() {
  const S = G.save,
    can = S.cash >= FEE;
  if (can) S.cash -= FEE;
  G.store();
  G.audio?.coin?.();
  G.audio?.clunk?.();
  mine = null;
  G.sub(
    '',
    can ? `¥${FEE} in the machine. Clunk, the plate drops.` : 'The machine takes pity. Clunk, the plate drops.',
    4,
  );
}
// which door. You come back out to the same spot in the lot
function arcadeShops(l) {
  const back = [car.x, car.z, car.h, foot && { ...foot }];
  G.talk([
    {
      who: '',
      text: 'Which shop?',
      choices: [
        ...Object.entries(SHOPS).map(([id, s]) => ({
          text: `${s.name}: ${{ wear: 'clothes and things to wear', gift: 'gifts and souvenirs', auto: 'things for the car' }[id]}`,
          do: () => leave({ step: 24, o: { id, at: back } }),
        })),
        { text: 'Not now' },
      ],
    },
  ]);
}
const buy = (id, line) => {
  const [name, price, , use, hot] = GOODS[id];
  return {
    name,
    price,
    small: hot ? 'Hot' : '',
    note: use || GOODS[id][2] || '',
    draw: icon(id),
    off: S().cash < price,
    act: () => {
      S().cash -= price;
      S().bag[id] = (S().bag[id] || 0) + 1;
      G.store();
      G.audio?.clunk();
      return line(name);
    },
  };
};
function store(l) {
  G.audio?.ding?.();
  G.shop({
    title: l.name,
    sub: `Open all night. You have ${yen(S().cash)}.`,
    items: () => l.sells.map((id) => buy(id, (n) => `${n}, in the bag.`)),
    done: () => snack(),
  });
}
function drinks() {
  G.shop({
    title: 'Vending machine',
    sub: 'Red label is hot.',
    items: () => MACHINE.map((id) => buy(id, (n) => `Clunk. ${n}.`)),
    done: () => snack(),
  });
}
// have some of it right there in the car, if you want
function snack() {
  const have = Object.keys(S().bag)
    .filter((id) => S().bag[id] > 0 && GOODS[id][2])
    .slice(-3);
  if (!have.length || flags.snack > t - 30) return;
  flags.snack = t;
  G.talk([
    {
      who: '',
      text: 'Have something now?',
      choices: [
        ...have.map((id) => ({
          text: GOODS[id][0],
          do: () => {
            S().bag[id]--;
            if (!S().bag[id]) delete S().bag[id];
            G.store();
            G.sub('', GOODS[id][2], 4);
          },
        })),
        { text: 'Save it for later' },
      ],
    },
  ]);
}
// Game City: three things to put a coin in
const GAMES = [
  ['Claw machine (¥100)', 'Play the claw machine', () => arcade.start(G, 'claw')],
  [
    'Drift cabinet (¥100)',
    'Play the drift cabinet',
    () => {
      if (S().cash < 100) return G.sub('', 'You need a hundred yen coin.', 3);
      S().cash -= 100;
      G.store();
      G.audio?.coin?.();
      tvgame.done = null;
      tvgame.start(G);
    },
  ],
  ['Gashapon (¥200)', 'Turn a gashapon', () => arcade.start(G, 'gacha')],
  ['Sticker photo booth (¥300)', 'Take sticker photos', () => arcade.start(G, 'puri')],
];
function gameCity() {
  G.talk([
    {
      who: '',
      text: 'What’ll it be?',
      choices: [...GAMES.map(([text, , go]) => ({ text, do: go })), { text: 'Not now' }],
    },
  ]);
}
function leave(to) {
  city.next = to;
  home = 0.01;
}
function ways() {
  whereTo(G, 'city', leave, () => {
    if (car.x < -380) Object.assign(car, { x: -350, h: Math.PI / 2, z: 56.5 });
    if (car.z < -380) Object.assign(car, { z: -350, h: Math.PI, x: 58 + 4 });
  });
}
// ---- on foot: the streets, the pavements and the lots. Everything else is somebody's building
const PAVE = 2.3,
  DEEP = { gas: 17.4 };
function areas() {
  const a = [];
  for (let i = 0; i < N; i++) a.push([XS[i] - HX[i] - PAVE, XS[i] + HX[i] + PAVE, -306, 306]);
  for (let j = 0; j < N; j++) a.push([-306, 306, ZS[j] - HZ[j] - PAVE, ZS[j] + HZ[j] + PAVE]);
  for (const l of LOTS) {
    const p = inLot(l.r, -14.6, -2.6),
      q = inLot(l.r, 14.6, DEEP[l.kind] || 15.2);
    a.push([Math.min(p.x, q.x), Math.max(p.x, q.x), Math.min(p.z, q.z), Math.max(p.z, q.z)]);
  }
  return a;
}
function solid() {
  const out = posts.filter(([x, z]) => Math.abs(x - foot.x) < 8 && Math.abs(z - foot.z) < 8);
  for (const q of [car, ...traffic]) {
    if (Math.abs(q.x - foot.x) > 8 || Math.abs(q.z - foot.z) > 8) continue;
    for (const u of [-1.1, 0, 1.1]) out.push([q.x + Math.sin(q.h) * u, q.z - Math.cos(q.h) * u, 1.15]);
  }
  for (const m of strollers) if (m.g.visible) out.push([m.x, m.z, 0.55]);
  for (const l of LOTS) {
    if (l.kind === 'gas')
      for (const u of [-4.2, 4.2])
        for (const v of [7.8, 9.5, 11.2]) {
          const p = inLot(l.r, u, v);
          out.push([p.x, p.z, 0.95]);
        }
    const p = inLot(l.r, l.kind === 'gas' ? -12.6 : -12.8, 1.4);
    out.push([p.x, p.z, 0.5]);
  }
  return out;
}
let ground = null;
function stroll2(dt, live) {
  onFoot(G, foot, dt, { round: solid(), still: !live || !!home, fov: 60 });
  ground ||= areas();
  let best = 1e9,
    bx = foot.x,
    bz = foot.z;
  for (const [x0, x1, z0, z1] of ground) {
    const x = Math.min(x1, Math.max(x0, foot.x)),
      z = Math.min(z1, Math.max(z0, foot.z)),
      d = Math.hypot(x - foot.x, z - foot.z);
    if (d < best) [best, bx, bz] = [d, x, z];
  }
  // up the kerb onto the pavement
  const up = onStreet(bx, bz) ? 0 : 0.15;
  foot.x = bx;
  foot.z = bz;
  foot.up = (foot.up || 0) + (up - (foot.up || 0)) * Math.min(1, dt * 10);
  foot.eye = 1.62 + foot.up;
  G.cam.position.x = bx;
  G.cam.position.z = bz;
  G.cam.updateMatrixWorld();
}
function getOut() {
  // out of the right-hand door, facing the way the car points
  const side = 1.5;
  foot = { x: car.x + Math.cos(car.h) * side, z: car.z + Math.sin(car.h) * side, h: car.h };
  Object.assign(car, { vx: 0, vy: 0, r: 0 });
  camM = 0;
  cur = null;
  G.prompt();
  G.look.ty = G.look.yaw = 0;
  G.audio?.hit?.(160, 0.1, 0.35, 'lowpass');
  G.sub('', 'Walk where you like. Come back to the car when you want to drive.', 4);
}
function getIn() {
  if (mine) payUp();
  foot = null;
  cur = null;
  cam3 = null;
  G.prompt();
  G.look.ty = 0;
  G.audio?.hit?.(140, 0.12, 0.45, 'lowpass');
}
// what's close enough to do, and which way you're facing
function atHand() {
  const spots = [[car.x, car.z, 'Get back in the car', getIn, 3.4]];
  for (const l of LOTS) {
    const door = (u, label, act) => {
      const p = inLot(l.r, u, 15);
      spots.push([p.x, p.z, label, act, 3.2]);
    };
    if (l.kind === 'plaza') {
      const back = () => [car.x, car.z, car.h, { ...foot }];
      Object.entries(SHOPS).forEach(([id, s], i) =>
        door((i - 1) * 7.4, `Go in to ${s.name}`, () => leave({ step: 24, o: { id, at: back() } })),
      );
    } else if (l.kind === 'coin') continue;
    else if (l.kind === 'arcade') GAMES.forEach(([, label, go], i) => door((i - 1.5) * 5.4, label, go));
    else if (l.kind !== 'gas') door(0, act(l).label, act(l).act);
  }
  for (const v of vends) spots.push([(v.x + v.px) / 2, (v.z + v.pz) / 2, 'Buy a drink', drinks, 3]);
  for (const c of pals) if (!c.off && c.v < 0.6) spots.push([c.x, c.z, `Talk to ${c.pal}`, () => meetPal(c), 3.6]);
  const y = foot.h + G.look.yaw * R3,
    fx = Math.sin(y),
    fz = -Math.cos(y);
  let best = -9;
  for (const [x, z, label, go, r] of spots) {
    const dx = x - foot.x,
      dz = z - foot.z,
      d = Math.hypot(dx, dz) + 0.01,
      k = (dx * fx + dz * fz) / d - d * 0.12;
    if (d < r && k > -0.15 && k > best) {
      best = k;
      cur = { label, act: go };
    }
  }
  if (cur) G.prompt('use', cur.label);
  else G.hint(G.padOn ? 'Left stick walks, right stick looks' : 'W A S D to walk, mouse to look');
  G.goal(Math.hypot(foot.x - car.x, foot.z - car.z) > 25 ? 'Your car' : '', [car.x, car.z]);
}
// ---- the little map in the corner
function map() {
  const c = document.createElement('canvas'),
    k = 170 / 680;
  c.width = c.height = 170;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(12,10,16,.82)';
  x.fillRect(0, 0, 170, 170);
  x.fillStyle = '#6d6478';
  const at = (v) => (v + 340) * k;
  XS.forEach((X, i) => x.fillRect(at(X - HX[i] - 1), at(-304), (HX[i] * 2 + 2) * k, 608 * k));
  ZS.forEach((Z, i) => x.fillRect(at(-304), at(Z - HZ[i] - 1), 608 * k, (HZ[i] * 2 + 2) * k));
  x.fillRect(at(55), 0, 10 * k, 12);
  x.fillRect(0, at(52), 12, 16 * k);
  for (const l of LOTS) {
    x.fillStyle = {
      store: '#5ad07a',
      gas: '#ff5a4a',
      arcade: '#5ad0ff',
      gear: '#ffc83a',
      plaza: '#ff9ad0',
      bar: '#b58aff',
      hotel: '#f08ad0',
      sushi: '#ffffff',
      coin: '#f2c21a',
    }[l.kind];
    pin(
      x,
      {
        store: 'shop',
        gas: 'fuel',
        arcade: 'game',
        gear: 'wrench',
        plaza: 'star',
        bar: 'glass',
        hotel: 'bed',
        sushi: 'food',
        coin: 'p',
      }[l.kind],
      at(l.stop.x),
      at(l.stop.z),
      x.fillStyle,
      15,
    );
  }
  x.fillStyle = '#e8e6de';
  for (const v of vends) x.fillRect(at(v.px) - 1.5, at(v.pz) - 1.5, 3, 3);
  return c;
}
function drawMini() {
  const x = document.getElementById('mini').getContext('2d'),
    k = 170 / 680,
    at = (v) => Math.max(4, Math.min(166, (v + 340) * k));
  x.clearRect(0, 0, 170, 170);
  x.drawImage(miniBg, 0, 0);
  x.fillStyle = '#ff7ac8';
  for (const c of pals)
    if (!c.off) {
      x.beginPath();
      x.arc(at(c.x), at(c.z), 3.6, 0, 7);
      x.fill();
    }
  if (foot) {
    x.fillStyle = '#7ce0ff';
    x.beginPath();
    x.arc(at(foot.x), at(foot.z), 3.4, 0, 7);
    x.fill();
  }
  x.save();
  x.translate(at(car.x), at(car.z));
  x.rotate(car.h);
  x.fillStyle = '#ff9238';
  x.strokeStyle = '#1a0c02';
  x.lineWidth = 1.5;
  x.beginPath();
  x.moveTo(0, -8);
  x.lineTo(5, 6);
  x.lineTo(0, 3);
  x.lineTo(-5, 6);
  x.closePath();
  x.fill();
  x.stroke();
  x.restore();
}
