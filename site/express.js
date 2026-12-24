// The expressway: a big raised loop round the city and out over the bay. Three lanes your way, sodium lights, a tunnel, a bridge, factories lit up all night.
// Drive round it as long as you like. Every exit goes somewhere. Nothing can be crashed into; the rail slides you along and other cars make room.
import { routeBoard } from './routeboard.js';
import { pickClosed, waysInto, barrier } from './closures.js';
import { facades } from './facade.js';
import { whereTo } from './where.js';
import { cockpit } from './cockpit.js';
import { THREE, uni, Batch, litMat, signMat, canvasTex, glows, rng, sodium, redraw } from './common.js';
import { groundMat, picker, skyDome, dawnDome, board } from './land.js';
import { cone } from './ride2.js';
import { makeCar, ownCar, TYPES } from './cars.js';
import { ferris } from './world.js';
import { fir } from './green.js';
import { fillUp } from './fuel.js';
import { angle, D, step, puffs, marks, seatCar, swing, trail } from './drive.js';
import { tune, exhaust, turbo } from './parts.js';
import { burn, gauge } from './fuel.js';
import { police } from './city.js';
import { tollGate, tolls } from './toll.js';
import { centre, VENUES } from './places.js';
import { skins } from './skins.js';
import { paint } from './signs.js';
import { cartBody, cartDressing, cartFlags } from './nobori.js';
import { noteLoop } from './mapnotes.js';
const V = new THREE.Vector3(),
  R3 = Math.PI / 180,
  JP = '"Noto Sans JP","Hiragino Sans","Yu Gothic",sans-serif';
const PATH = centre({
    // about thirteen kilometres round, gently bending
    pts: Array.from({ length: 36 }, (_, k) => {
      const a = (k / 36) * Math.PI * 2,
        r = 2060 + 80 * Math.sin(3 * a) + 38 * Math.sin(7 * a + 1);
      return [Math.sin(a) * r, -Math.cos(a) * r, 0, 6];
    }),
  }),
  P = PATH.p,
  N = PATH.n,
  LEN = PATH.len,
  UNIT = LEN / N;
const mod = (s) => ((s % LEN) + LEN) % LEN,
  gap = (a, b) => {
    const d = mod(a - b);
    return d > LEN / 2 ? d - LEN : d;
  }; // how far a is ahead of b
// Both ways round: going the other way is the same road turned half about the middle of the deck,
// so everything that drives only ever thinks "forward and keep left". DIR says which way that is.
const MID = 14.05;
let DIR = 1;
function at(s, u = 0) {
  if (DIR === 1) return atW(s, u);
  const o = atW(-s, MID - u);
  return { x: o.x, z: o.z, h: o.h + Math.PI, k: -o.k };
}
function atW(s, u = 0) {
  const f = mod(s) / UNIT,
    i = Math.floor(f) % N,
    t = f - Math.floor(f),
    a = P[i],
    b = P[(i + 1) % N],
    h = a.h + angle(b.h - a.h) * t;
  return {
    x: a.x + (b.x - a.x) * t + Math.cos(h) * u,
    z: a.z + (b.z - a.z) * t + Math.sin(h) * u,
    h,
    k: a.k + (b.k - a.k) * t,
  };
}
const LANE = [-3.5, 0, 3.5],
  RAIL = 6.4,
  F = (f) => f * LEN,
  TUN_W = [F(2 / 12) - 210, F(2 / 12) + 205],
  BRIDGE = [0, 122, 269, 392].map((d) => F(7 / 12) - 196 + d);
// every exit goes somewhere of its own, about a kilometre apart, clockwise from the north
const PLACE = [
  { id: 'cedar', jp: '杉サーキット', en: 'Cedar Circuit', land: 'forest', gas: 1 },
  { id: 'hawk', jp: '鷹尾根', en: 'Hawk Ridge', land: 'mountain', stall: 'ramen' },
  { id: 'crow', jp: '烏峠', en: 'Crow Pass', land: 'mountain' },
  { id: 'tsuki', jp: '月見ヶ丘', en: 'Tsukimi Ridge', land: 'mountain', gas: 1 },
  { id: 'rainbow', jp: 'レインボー', en: 'Rainbow Circuit', land: 'coast' },
  { id: 'fox', jp: 'フォックスヒル', en: 'Fox Hill', land: 'farm', stall: 'oden' },
  { id: 'bay', jp: '大黒', en: 'Daikoku', land: 'bay', go: { step: 16 } },
  { id: 'docks', jp: '港', en: 'The docks', land: 'works', go: { step: 5 }, gas: 1 },
  { id: 'town', jp: '繁華街', en: 'Downtown', land: 'city', go: { step: 19, o: { at: [-352, 56.5, Math.PI / 2] } } },
  { id: 'west', jp: 'ハイランド西', en: 'Highland West', land: 'coast' },
  { id: 'far', jp: 'ファーヒルズ', en: 'Far Hills', land: 'farm', gas: 1 },
  { id: 'purple', jp: 'パープルピーク', en: 'Purple Peak', land: 'mountain', stall: 'taiyaki' },
].map((e, i) => ({ ...e, i, w: F((i + 0.5) / 12), go: e.go || { step: 23, o: { route: e.id } } }));
// and one with no sign at all
PLACE.push({ id: 'metro', jp: '大都会', en: 'The big city', w: F(8 / 12), go: { step: 25 }, i: 16 });
PLACE.push({ id: 'lake', jp: 'みずうみ', en: 'The lake', w: F(5 / 12), go: { step: 23, o: { lake: 1 } }, i: 17 });
PLACE.push({
  id: 'airport',
  jp: '潮風空港',
  en: 'Shiokaze Airport',
  w: F(3 / 12),
  go: { step: 23, o: { lake: 'air' } },
  i: 18,
});
PLACE.push({
  id: 'hide',
  jp: '',
  en: 'the quiet rest area',
  w: F(10 / 12),
  hidden: 1,
  go: { step: 21, o: { at: 'hideout' } },
});
const landAt = (x) => PLACE[Math.floor((mod(x) / LEN) * 12) % 12].land;
// what this way round looks like: where the exits, the pull-ins for gas and the tunnel fall
let EXITS, GAS, TUN, CARTS, PULLS;
// night food carts in pull-ins of their own: [sign, what the button says]
const CART = { ramen: ['らーめん', 'ramen'], oden: ['おでん', 'oden'], taiyaki: ['たい焼き', 'taiyaki'] };
const GASD = 150;
function setFrame(d) {
  DIR = d;
  EXITS = PLACE.map((e) => ({ ...e, s: d === 1 ? e.w : mod(-e.w) })).sort((a, b) => a.s - b.s);
  GAS = EXITS.filter((e) => e.gas).map((e) => mod(e.s + GASD));
  CARTS = EXITS.filter((e) => e.stall).map((e) => ({ s: mod(e.s + GASD), what: e.stall }));
  PULLS = [...GAS, ...CARTS.map((c) => c.s)];
  TUN = d === 1 ? TUN_W : [mod(-TUN_W[1]), mod(-TUN_W[0])];
}
setFrame(1);
const SLIP = 190,
  wide = (s) => {
    for (const e of EXITS) {
      const d = gap(s, e.s);
      if (d > -SLIP && d <= 0) return 3.9 * Math.min(1, (d + SLIP) / 60);
      // and the lane you come back up into
      const up = d - SPAN;
      if (up >= 0 && up < SLIP) return 3.9 * Math.min(1, (SLIP - up) / 60);
    }
    // the pull-in for gas
    for (const g of PULLS) {
      const d = Math.abs(gap(s, g));
      if (d < 75) return 7 * Math.min(1, (75 - d) / 30);
    }
    return 0;
  };
// Down, along the bottom to a stop sign, and back up: d metres past the split. The climb back is the
// way down turned end for end. Turn left at the bottom to leave, or go straight on for the loop again
const SPAN = 300,
  STOP = 141,
  DEEP = 11.2;
const ramp = (e, d) => {
  const n = Math.max(0, d > SPAN / 2 ? SPAN - d : d),
    out = n < 60 ? 0.0032 * n * n : 11.52 + 0.384 * (Math.min(n, 130) - 60) - (Math.min(n, 130) - 60) ** 2 * 0.00274,
    lean = n < 60 ? 0.0064 * n : Math.max(0, 0.384 - (n - 60) * 0.00548),
    f = Math.max(0, Math.min(1, (n - 20) / 110)),
    o = at(e.s + d, -8.3 - out);
  return { ...o, y: -DEEP * f * f * (3 - 2 * f), h: o.h + (d > SPAN / 2 ? 1 : -1) * Math.atan(lean) };
};
const WORDS = {
    Dex: ['Hey, I thought that was you! Mind if I tag along?', 'Man, I love this road at night.'],
    Kenji: ["There you are! Let's do a lap.", "Wait until we get to the bridge. It's the best part."],
    Mio: ['Hey! Your car sounds good from over here.', "Nobody's out tonight. It's perfect."],
    Tasha: ['Nice night for it, huh?', "Turn your radio up, I can't hear it!"],
  },
  RIDE = { Dex: 's1', Kenji: 's2', Mio: 's3', Tasha: 'tash' };
const TOLL = F(9 / 12);
let booth,
  fees = tolls();
let G,
  W,
  pick,
  L,
  t,
  car,
  s,
  u,
  idx,
  camM,
  cam3,
  home,
  flags,
  traffic,
  oncoming,
  pal,
  smoke,
  skid,
  taking,
  asked,
  cur,
  palAt,
  night,
  dawn,
  hour,
  pumping,
  crew = [];
const S = () => G.save;

export const express = {
  id: 'express',
  view: [0, 190, -110, 110, 0, -2],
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
    const q = new Batch(),
      r = rng(77),
      GL = [],
      gp = [],
      ga = [],
      conc = [0.25, 0.245, 0.23],
      dark = [0.13, 0.13, 0.13],
      steel = [0.24, 0.25, 0.26],
      hot = sodium(1.8);
    setFrame(1);
    const inT = (x, m = 0) => x > TUN[0] - m && x < TUN[1] + m;
    // painted concrete, and ground laid from any four corners
    const cast = skins(),
      grey = [0.42, 0.41, 0.385],
      soffit = [0.2, 0.2, 0.195],
      paintwork = [0.12, 0.17, 0.19],
      face = (p, u0 = 0, col = grey) => {
        const w = Math.hypot(p[1][0] - p[0][0], p[1][2] - p[0][2]),
          h = Math.hypot(p[3][0] - p[0][0], p[3][1] - p[0][1], p[3][2] - p[0][2]);
        cast.quad(
          'concrete',
          p,
          [
            [u0, 0],
            [u0 + w, 0],
            [u0 + w, h],
            [u0, h],
          ],
          col,
        );
      },
      block = (o, x, z, w, d, y0, y1) => {
        const c = Math.cos(o.h),
          sn = Math.sin(o.h),
          P = (a, b, y) => [o.x + (x + a) * c - (z + b) * sn, y, o.z + (x + a) * sn + (z + b) * c],
          at4 = [
            [-w / 2, -d / 2],
            [w / 2, -d / 2],
            [w / 2, d / 2],
            [-w / 2, d / 2],
          ];
        at4.forEach(([a, b], i) => {
          const [e, f] = at4[(i + 1) % 4];
          face([P(a, b, y0), P(e, f, y0), P(e, f, y1), P(a, b, y1)]);
        });
      },
      platform = (o, w, d) => {
        block(o, 0, 0, w, d, -1.5, -0.05);
        for (const x of [-w / 2 + 1.6, w / 2 - 1.6])
          for (const z of [-d / 2 + 3, 0, d / 2 - 3]) block(o, x, z, 1.4, 1.4, -13.5, -1.5);
        q.turn(o.x, 0, o.z, o.h, (b) => b.box(0, -1.52, 0, w, 0.04, d, dark));
      },
      floor = (pts, kind, ag) => {
        for (const i of [0, 1, 2, 0, 2, 3]) {
          gp.push(...pts[i]);
          ga.push(...ag[i], kind);
        }
      };
    const v3 = (x, uu, y) => {
      const o = at(x, uu);
      return [o.x, y, o.z];
    };
    // strips laid along the road, on the ground or standing up
    const lay = (a, b, u0, u1, y0, y1, k, st = 8) => {
      for (let x = a; x < b - 0.01; x += st) {
        const e = Math.min(b, x + st),
          U = (n, z) => (typeof n === 'function' ? n(z) : n),
          A = v3(x, U(u0, x), y0),
          B = v3(x, U(u1, x), y1),
          C = v3(e, U(u1, e), y1),
          E = v3(e, U(u0, e), y0);
        for (const [c, w] of [
          [A, 1.3],
          [B, 2.7],
          [C, 2.7],
          [A, 1.3],
          [C, 2.7],
          [E, 1.3],
        ]) {
          gp.push(...c);
          ga.push(k === 0 ? w : c[0], k === 0 ? 900 : c[2], k);
        }
      }
    };
    const wall = (a, b, u0, u1, y0, y1, col, e = 0, st = 8) => {
      for (let x = a; x < b - 0.01; x += st) {
        const z = Math.min(b, x + st),
          U = (n, w) => (typeof n === 'function' ? n(w) : n);
        q.quad(v3(x, U(u0, x), y0), v3(z, U(u0, z), y0), v3(z, U(u1, z), y1), v3(x, U(u1, x), y1), col, e);
      }
    };
    // ---- the deck and the paint, each way round
    const gasTex = board('給油', 'GAS  Hinode Oil', '#b3201c', '#ffffff', 460, 200, 'heavy'),
      turnTex = board('Uターン', 'U-TURN  right lane', '#f0b810', '#141414', 400, 200, 'heavy');
    const signAt = (map, x, c, y, w, hh) => {
      const o = at(x, c),
        m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), signMat(map, 0.95));
      m.position.set(o.x, y, o.z);
      m.rotation.y = -o.h;
      W.add(m);
      q.turn(o.x, 0, o.z, o.h, (b) => b.box(0, (y - hh / 2) / 2, -0.08, 0.16, y - hh / 2, 0.1, steel));
    };
    // 止まれ on its red triangle, and the board over the junction
    const stopTex = canvasTex(256, 228, (c) => {
      c.fillStyle = '#f4f2ea';
      const tri = (m) => {
        c.beginPath();
        c.moveTo(m, m * 0.6);
        c.lineTo(256 - m, m * 0.6);
        c.lineTo(128, 228 - m);
        c.closePath();
        c.fill();
      };
      tri(4);
      c.fillStyle = '#c01f1a';
      tri(16);
      c.fillStyle = '#fff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `900 52px ${JP}`;
      c.fillText('止まれ', 128, 66);
      c.font = `900 26px ${JP}`;
      c.fillText('STOP', 128, 112);
    });
    // the usual blue direction board: the road ahead, and the road off to the left
    const boards = {},
      turnBoard = (e) =>
        canvasTex(510, 345, (c, _tw, _th, _tk = 1) => {
          c.fillStyle = '#1b4f9c';
          c.fillRect(0, 0, 510, 345);
          c.strokeStyle = c.fillStyle = '#f4f8ff';
          c.lineWidth = 6;
          c.strokeRect(9, 9, 492, 327);
          c.lineWidth = 24;
          c.beginPath();
          c.moveTo(380, 312);
          c.lineTo(380, 122);
          c.moveTo(380, 218);
          c.lineTo(286, 218);
          c.stroke();
          for (const [x, y, dx, dy] of [
            [380, 92, 0, 1],
            [252, 218, 1, 0],
          ]) {
            c.beginPath();
            c.moveTo(x, y);
            c.lineTo(x + dx * 44 + dy * 30, y + dy * 44 + dx * 30);
            c.lineTo(x + dx * 44 - dy * 30, y + dy * 44 - dx * 30);
            c.fill();
          }
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.font = `900 44px ${JP}`;
          c.fillText('湾岸ループ', 290, 44, 400);
          c.font = `700 24px ${JP}`;
          c.fillText('Bay Loop', 290, 76);
          c.font = `900 40px ${JP}`;
          c.fillText(e.jp || '休憩所', 134, 200, 230);
          c.font = `700 27px ${JP}`;
          c.fillText(e.jp ? e.en : 'Rest area', 134, 246, 230);

          if (_tk >= 2) {
            c.save();
            c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
            c.strokeStyle = 'rgba(255,255,255,0.22)';
            c.lineWidth = 2;
            c.strokeRect(2, 2, _tw - 4, _th - 4);
            c.strokeStyle = 'rgba(0,0,0,0.28)';
            c.lineWidth = 1.5;
            c.strokeRect(5, 5, _tw - 10, _th - 10);
            c.fillStyle = 'rgba(255,255,255,0.35)';
            for (const [_rx, _ry] of [
              [10, 10],
              [_tw - 13, 10],
              [10, _th - 13],
              [_tw - 13, _th - 13],
            ]) {
              c.fillRect(_rx, _ry, 3, 3);
            }
            const _g = c.createLinearGradient(0, 0, 0, _th);
            _g.addColorStop(0, 'rgba(255,255,255,0.07)');
            _g.addColorStop(0.5, 'rgba(0,0,0,0)');
            _g.addColorStop(1, 'rgba(0,0,0,0.14)');
            c.fillStyle = _g;
            c.fillRect(0, 0, _tw, _th);
            c.restore();
          }
        });
    for (const way of [1, -1]) {
      setFrame(way);
      // the edge of the deck: it swells out round the gas and food pull-ins, so their wall and girder go with it
      const left = (x) => {
        let out = wide(x);
        for (const [list, reach] of [
          [GAS, 19],
          [CARTS.map((c) => c.s), 15.6],
        ])
          for (const g of list) out = Math.max(out, reach * Math.min(1, (75 - Math.abs(gap(x, g))) / 30));
        return -RAIL - out;
      };
      lay(0, LEN, left, RAIL, 0, 0, 0);
      for (let x = 0; x < LEN - 1; x += 8) {
        const e = Math.min(LEN, x + 8),
          o0 = left(x) - 0.3,
          o1 = left(e) - 0.3;
        face([v3(x, o0, -0.35), v3(e, o1, -0.35), v3(e, o1, 0.95), v3(x, o0, 0.95)], x);
        q.quad(v3(x, o0, -0.35), v3(e, o1, -0.35), v3(e, o1 + 0.45, -0.35), v3(x, o0 + 0.45, -0.35), dark);
        // the girder, its stiffeners, and the underside of the deck
        q.quad(
          v3(x, o0 + 0.45, -2.1),
          v3(e, o1 + 0.45, -2.1),
          v3(e, o1 + 0.45, -0.35),
          v3(x, o0 + 0.45, -0.35),
          paintwork.map((c) => c * 1.6),
          0.22,
        );
        // lamp light along the top of the edge wall, the lip under it and the foot of the girder
        for (const [w0, y0, y1, k] of [
          [o0 - 0.02, 0.82, 0.97, [0.55, 0.47, 0.34]],
          [o0 - 0.02, -0.37, -0.22, [0.4, 0.35, 0.27]],
          [o0 + 0.38, -2.14, -1.98, [0.36, 0.34, 0.3]],
        ])
          q.quad(v3(x, w0, y0), v3(e, w0 + o1 - o0, y0), v3(e, w0 + o1 - o0, y1), v3(x, w0, y1), k, 0.45);
        for (const d of [0, 2.7, 5.4])
          q.quad(
            v3(x + d, o0 + 0.4, -2.1),
            v3(x + d + 0.18, o0 + 0.4, -2.1),
            v3(x + d + 0.18, o0 + 0.4, -0.35),
            v3(x + d, o0 + 0.4, -0.35),
            paintwork.map((c) => c * 2.6),
            0.25,
          );
        face([v3(x, o0 + 0.45, -1.7), v3(e, o1 + 0.45, -1.7), v3(e, MID / 2, -1.7), v3(x, MID / 2, -1.7)], x, soffit);
        for (const c of [-2.6, 2.2]) {
          for (const w of [c, c + 0.5])
            q.quad(v3(x, w, -2.4), v3(e, w, -2.4), v3(e, w, -1.7), v3(x, w, -1.7), paintwork);
          q.quad(v3(x, c - 0.12, -2.4), v3(e, c - 0.12, -2.4), v3(e, c + 0.62, -2.4), v3(x, c + 0.62, -2.4), paintwork);
        }
      }
      for (const [a, b] of [
        [left, -1],
        [RAIL, 1],
      ]) {
        const f = typeof a === 'function' ? a : () => a;
        wall(0, LEN, f, (x) => f(x) + b * 0.12, 0, 0.95, conc);
        wall(
          0,
          LEN,
          (x) => f(x) + b * 0.12,
          (x) => f(x) + b * 0.4,
          0.95,
          0.95,
          conc.map((c) => c * 1.2),
        );
      }
      const paint = (a, b, uu, w, y = 0.02) =>
        wall(
          a,
          b,
          typeof uu === 'function' ? (x) => uu(x) - w : uu - w,
          typeof uu === 'function' ? (x) => uu(x) + w : uu + w,
          y,
          y,
          [0.62, 0.62, 0.58],
          0.03,
        );
      paint(0, LEN, 5.35, 0.1);
      for (let x = 0; x < LEN - 20; x += 20) for (const c of [-1.75, 1.75]) paint(x, x + 8, c, 0.08);
      {
        let a = 0;
        for (const e of [...EXITS, null]) {
          const b = e ? e.s - SLIP : LEN;
          paint(a, b, -5.35, 0.1);
          if (e) {
            for (let x = b + 30; x < e.s - 24; x += 8) paint(x, x + 4, -5.35, 0.14);
            paint(b, e.s, (x) => left(x) + 0.75, 0.1);
            for (let n = 0; n < 7; n++) {
              const x = e.s - 22 + n * 3.6;
              q.quad(
                v3(x, -5.2 - n * 0.02, 0.022),
                v3(x + 1.1, -5.2 - n * 0.02, 0.022),
                v3(x + 2.6, -5.5 - n * 0.16, 0.022),
                v3(x + 1.5, -5.5 - n * 0.16, 0.022),
                [0.62, 0.62, 0.58],
                0.03,
              );
            }
            a = e.s + 6;
          }
        }
      }
      // little reflectors along the rail
      for (let x = 0; x < LEN; x += 25)
        for (const [c, k] of [
          [left(x) + 0.2, [0.9, 0.5, 0.06]],
          [RAIL - 0.2, [0.9, 0.5, 0.06]],
        ]) {
          const o = at(x, c);
          q.turn(o.x, 1.0, o.z, o.h, (b) => b.box(0, 0.06, 0, 0.07, 0.14, 0.05, k, 0.5));
        }
      // ---- the ramps down
      for (const e of EXITS) {
        for (let d = -4; d < SPAN - 2; d += 6) {
          const a = ramp(e, Math.max(0, d)),
            b = ramp(e, d + 6),
            pt = (o, w, y) => [o.x + Math.cos(o.h) * w, o.y + y, o.z + Math.sin(o.h) * w];
          floor([pt(a, -2.4, 0.01), pt(a, 2.4, 0.01), pt(b, 2.4, 0.01), pt(b, -2.4, 0.01)], 6, [
            [-2.4, d],
            [2.4, d],
            [2.4, d + 6],
            [-2.4, d + 6],
          ]);
          face([pt(a, -2.75, -1.2), pt(b, -2.75, -1.2), pt(b, 2.75, -1.2), pt(a, 2.75, -1.2)], d, soffit);
          if (d % 24 === 14 && d > 20 && a.y > -8) block({ x: a.x, z: a.z, h: a.h }, 0, 0, 1.8, 1.4, -13.5, a.y - 1.2);
          if (d >= 0 && (d < STOP - 6 || d > STOP + 16))
            for (const w of [-2.05, 2.05])
              q.quad(
                pt(a, w - 0.08, 0.03),
                pt(a, w + 0.08, 0.03),
                pt(b, w + 0.08, 0.03),
                pt(b, w - 0.08, 0.03),
                [0.5, 0.5, 0.47],
                0.06,
              );
          if (d >= 0)
            for (const m of d > 24 && d < SPAN - 28 ? [-1, 1] : [-1]) {
              // the side street opens off the bottom on the left
              if (m < 0 && d > STOP - 6 && d < STOP + 16) continue;
              face([pt(a, m * 2.45, -1.2), pt(b, m * 2.45, -1.2), pt(b, m * 2.45, 0.95), pt(a, m * 2.45, 0.95)], d);
              q.quad(pt(a, m * 2.45, 0.95), pt(b, m * 2.45, 0.95), pt(b, m * 2.75, 0.95), pt(a, m * 2.75, 0.95), conc);
            }
        }
        // the bottom: a stop line, the side street, the stop sign and the board that says where you are
        {
          const o = ramp(e, STOP + 9),
            y = -DEEP;
          q.turn(o.x, 0, o.z, o.h, (b) => {
            b.box(0, y + 0.03, 8.4, 4.4, 0.02, 0.45, [0.7, 0.7, 0.66], 0.12);
          });
          const pt = (dd, w) => {
            const m = ramp(e, dd);
            return [m.x + Math.cos(m.h) * w, y + 0.005, m.z + Math.sin(m.h) * w];
          };
          floor([pt(STOP + 3, -30), pt(STOP + 3, -2.4), pt(STOP + 15, -2.4), pt(STOP + 15, -30)], 6, [
            [-6, 0],
            [-6, 28],
            [6, 28],
            [6, 0],
          ]);
          const post = (map, dd, w, h, wide, tall, clear = false) => {
            const m = ramp(e, dd),
              x = m.x + Math.cos(m.h) * w,
              z = m.z + Math.sin(m.h) * w,
              mat = signMat(map, 0.95);
            mat.transparent = clear;
            const face = new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), mat);
            face.position.set(x, y + h, z);
            face.rotation.y = -m.h;
            W.add(face);
            q.turn(x, y, z, m.h, (b) => b.box(0, (h - tall / 2) / 2, -0.08, 0.14, h - tall / 2, 0.1, steel));
          };
          post(stopTex, STOP + 1, -3.3, 2.4, 1.3, 1.15, true);
          post((boards[e.id] ||= turnBoard(e)), STOP - 24, -4.7, 2.7, 3.4, 2.3);
          const l = ramp(e, STOP + 4);
          L.push({ p: [l.x, y + 6, l.z], c: hot, r: 7 });
          GL.push({ p: [l.x + Math.cos(l.h) * 4, y + 6.2, l.z + Math.sin(l.h) * 4], c: sodium(1.5), s: 3 });
        }
        const o = at(e.s + 26, -7.4);
        q.turn(o.x, 0, o.z, o.h, (b) => {
          b.box(0, 0.45, 0, 0.6, 0.9, 1.4, [0.75, 0.55, 0.04], 0.08);
          b.box(0, 0.62, 0.72, 0.6, 0.12, 0.02, [0.02, 0.02, 0.02]);
          b.box(0, 0.3, 0.72, 0.6, 0.12, 0.02, [0.02, 0.02, 0.02]);
        });
        GL.push({ p: [o.x, 1.5, o.z], c: [1.6, 0.9, 0.1], s: 3, b: 0.9 });
        for (const d of [40, 90, SPAN - 90, SPAN - 40]) {
          const m = ramp(e, d),
            x = m.x - Math.cos(m.h) * 3,
            z = m.z - Math.sin(m.h) * 3;
          q.beam([x, m.y, z], [x, m.y + 7.5, z], 0.14, steel);
          q.beam([x, m.y + 7.5, z], [m.x, m.y + 7.7, m.z], 0.1, steel);
          L.push({ p: [m.x, m.y + 7.4, m.z], c: hot, r: 4.5 });
          GL.push({ p: [m.x, m.y + 7.5, m.z], c: sodium(1.5), s: 4 });
        }
      }
      // the pull-ins for gas: a little lit station beside the road
      for (const g of GAS) {
        const o = at(g, -18.4);
        platform(o, 13, 46);
        q.turn(o.x, 0, o.z, o.h, (b) => {
          b.box(1.5, 4.6, 0, 9, 0.5, 16, [0.7, 0.7, 0.68], 0.15);
          b.box(6.05, 4.6, 0, 0.1, 0.5, 16, [0.95, 0.2, 0.08], 0.9);
          for (const z of [-5.5, 5.5]) {
            b.box(1.5, 2.3, z, 0.35, 4.6, 0.35, steel);
            b.box(2.6, 0.8, z, 0.7, 1.6, 0.9, [0.85, 0.12, 0.06], 0.35);
            b.box(2.6, 1.35, z, 0.72, 0.35, 0.6, [0.9, 0.95, 1], 1.2);
          }
          for (const x of [-1, 4]) b.box(x, 4.32, 0, 0.5, 0.05, 11, [1, 0.97, 0.9], 2.2);
          b.box(-4.2, 1.6, 2, 3.4, 3.2, 9, [0.55, 0.55, 0.5], 0.1);
          b.box(-2.48, 1.5, 2, 0.04, 1.8, 7.6, [1, 0.88, 0.6], 0.9);
        });
        const l = at(g, -13);
        L.push({ p: [l.x, 4.2, l.z], c: [1.6, 1.5, 1.3], r: 7 });
        for (const d of [-120, -8]) signAt(gasTex, g + d, -RAIL - (d < -50 ? 1.6 : 8.5), 3.4, 4.6, 2.0);
      }
      // and the food carts: red lantern, curtain, a few stools, steam going up
      for (const c of CARTS) {
        platform(at(c.s, -16.5), 11, 30);
        const o = at(c.s, -16.5),
          wood = [0.2, 0.11, 0.05];
        q.turn(o.x, 0, o.z, o.h, cartBody);
        const under = at(c.s, -15.4);
        L.push({ p: [under.x, 2.3, under.z], c: [1.5, 1.0, 0.55], r: 4 });
        const l = at(c.s, -13.5);
        L.push({ p: [l.x, 3, l.z], c: [1.6, 0.8, 0.4], r: 7 });
        GL.push({ p: [o.x, 3.4, o.z], c: [1.8, 0.4, 0.15], s: 3 });
        const dress = cartDressing(CART[c.what][0], c.what === 'oden' ? 'おでん' : c.what === 'ramen' ? '麺' : 'やき');
        dress.position.set(o.x, 0, o.z);
        dress.rotation.y = -o.h;
        W.add(dress);
        // cloth banners on bamboo poles, along the edge as you pull in
        [-52, -40, -28, -10].forEach((d, i) => {
          const u = -RAIL - (d < -45 ? 6.5 : 8.6),
            p = at(c.s + d, u),
            flag = cartFlags(CART[c.what][0], i);
          flag.position.set(p.x, 1.95, p.z);
          flag.rotation.y += -p.h;
          W.add(flag);
          q.turn(p.x, 0, p.z, p.h, (b) => {
            b.box(-0.45, 1.7, 0.04, 0.05, 3.4, 0.05, wood);
            b.box(0, 3.33, 0.04, 0.95, 0.04, 0.04, wood);
          });
        });
      }
      // where you can turn round
      for (const e of EXITS.filter((q) => !q.hidden)) signAt(turnTex, e.s + 60, RAIL + 0.55, 3.0, 2.6, 1.3);
    }
    setFrame(1);
    // ---- what holds it up, and what is underneath: land in town, water in the bay
    gp.push(
      ...[
        [-3800, -3800],
        [3800, -3800],
        [3800, 3800],
        [-3800, -3800],
        [3800, 3800],
        [-3800, 3800],
      ].flatMap(([x, z]) => [x, -13, z]),
    );
    for (let i = 0; i < 6; i++) ga.push(-200, i, 4);
    const LAND = { forest: [0.03, 0.075, 0.05], mountain: [0.045, 0.07, 0.055], farm: [0.06, 0.1, 0.045] };
    // in the country the land comes up to meet the road, and falls away again where a ramp has to go down
    const gy = (x) => {
      if (!LAND[landAt(x)]) return -11.4;
      let k = 1;
      for (const e of PLACE) {
        const d = gap(x, e.w);
        k = Math.min(k, Math.max(0, Math.min(1, (Math.abs(d) - 180) / 110)));
      }
      // and it eases up or down where one kind of country meets the next
      const f = (mod(x) / LEN) * 12,
        edge = Math.min(f % 1, 1 - (f % 1)) * (LEN / 12),
        n = PLACE[Math.floor(f + (f % 1 < 0.5 ? -1 : 1) + 12) % 12].land;
      if (!LAND[n]) k = Math.min(k, Math.min(1, edge / 90));
      return -11.4 + k * 10.6;
    };
    for (let x = 0; x < LEN - 1; x += 24) {
      const land = landAt(x + 12),
        e = Math.min(LEN, x + 24);
      if (land === 'city' || land === 'works') lay(x, e, -420, 330, -11.4, -11.4, 5, 24);
      else if (LAND[land]) {
        const a = gy(x),
          b = gy(e - 0.1),
          p = [v3(x, -430, a), v3(x, -8.4, a), v3(e, -8.4, b), v3(e, -430, b)],
          farm = land === 'farm';
        // rice fields out here, rough grass under the hills
        cast.quad(
          farm ? 'paddy' : 'grass',
          p,
          p.map((v) => [v[0], v[2]]),
          LAND[land].map((n) => n * 4),
        );
      } else if (land === 'coast')
        q.quad(v3(x, -64, -11.6), v3(x, -12, -11.4), v3(e, -12, -11.4), v3(e, -64, -11.6), [0.12, 0.1, 0.07], 0.05);
    }
    for (let x = 0; x < LEN; x += 40)
      if (!inT(x, 10)) {
        const o = at(x);
        q.turn(o.x, 0, o.z, o.h, (b) => {
          b.box(7, -3.62, 0, 24, 0.04, 2.6, dark);
        });
        block(o, 7, 0, 24, 2.6, -3.6, -2.4);
        for (const c of [0, 14]) block(o, c, 0, 2.8, 2.2, -13.5, -3.6);
      }
    // ---- lights down the middle, orange, two arms each
    for (let x = 12; x < LEN - 10; x += 38) {
      if (inT(x, 6)) continue;
      const o = at(x, 7.05),
        A = at(x, 3.4),
        B = at(x, 10.8);
      q.beam([o.x, 0, o.z], [o.x, 9.2, o.z], 0.17, steel);
      for (const m of [A, B]) {
        q.beam([o.x, 9.1, o.z], [m.x, 9.7, m.z], 0.1, steel);
        q.turn(m.x, 0, m.z, o.h, (b) => b.box(0, 9.66, 0, 0.75, 0.1, 0.28, [1, 0.46, 0.03], 1.5));
        GL.push({ p: [m.x, 9.55, m.z], c: sodium(1.4), s: 4.6 });
      }
      L.push({ p: [A.x - Math.cos(o.h) * 2, 9.2, A.z - Math.sin(o.h) * 2], c: sodium(4.6), r: 8 });
    }
    // ---- the tunnel: two rows of orange, all the way through
    {
      const [a, b] = TUN,
        tile = [0.3, 0.29, 0.26];
      for (const [c, m] of [
        [-RAIL - 0.45, 1],
        [RAIL + 0.45, -1],
      ]) {
        wall(a, b, c, c, 0, 3.0, tile);
        wall(
          a,
          b,
          c,
          c + m * 0.9,
          3.0,
          5.3,
          tile.map((x) => x * 0.8),
        );
        wall(a, b, c + m * 0.05, c + m * 0.05, 1.05, 1.25, [0.5, 0.5, 0.46]);
      }
      wall(a, b, -RAIL + 0.45, RAIL - 0.45, 5.3, 5.3, [0.12, 0.12, 0.115]);
      wall(a, b, 7.2, 21, 5.4, 5.4, dark);
      wall(a, b, 7.25, 7.25, 0, 5.4, tile);
      for (let x = a + 4; x < b; x += 9)
        for (const c of [MID - 4.3, MID + 4.3])
          q.quad(
            v3(x, c - 0.16, 5.34),
            v3(x + 1.7, c - 0.16, 5.34),
            v3(x + 1.7, c + 0.16, 5.34),
            v3(x, c + 0.16, 5.34),
            [1, 0.46, 0.03],
            1.6,
          );
      for (let x = a + 14; x < b; x += 18) {
        const o = at(x, MID);
        L.push({ p: [o.x, 4.9, o.z], c: sodium(1.5), r: 4.2 });
      }
      wall(a, b, 21, 21, 0, 7.5, dark);
      wall(a, b, -8.6, 23, 7.6, 7.6, [0.03, 0.045, 0.02], 0, 20);
      wall(a, b, -8.6, -60, 7.6, -11.4, [0.03, 0.045, 0.02], 0, 20);
      wall(a, b, 23, 90, 7.6, -11.4, [0.03, 0.045, 0.02], 0, 20);
      for (let x = a + 4; x < b; x += 9)
        for (const c of [-4.3, 4.3]) {
          q.quad(
            v3(x, c - 0.16, 5.24),
            v3(x + 1.7, c - 0.16, 5.24),
            v3(x + 1.7, c + 0.16, 5.24),
            v3(x, c + 0.16, 5.24),
            [1, 0.46, 0.03],
            1.6,
          );
        }
      for (let x = a + 5; x < b; x += 18) {
        const o = at(x, 0);
        L.push({ p: [o.x, 4.9, o.z], c: sodium(1.5), r: 4.2 });
      }
      for (let x = a + 60; x < b; x += 90) {
        const o = at(x, RAIL + 0.35);
        q.turn(o.x, 0, o.z, o.h, (n) => n.box(-0.1, 2.1, 0, 0.15, 0.45, 0.9, [0.05, 0.9, 0.35], 0.8));
      }
      for (const x of [a, b]) {
        const o = at(x);
        q.turn(o.x, 0, o.z, o.h, (n) => {
          n.box(-8.0, 3, 0, 2.3, 9.2, 1.4, conc);
          n.box(7.05, 3, 0, 0.8, 9.2, 1.4, conc);
          n.box(22.0, 3, 0, 2.4, 9.2, 1.4, conc);
          n.box(7, 6.6, 0, 32, 2.6, 1.4, conc);
        });
      }
    }
    // ---- the bridge: two white towers with their cables lit
    for (const [k, x] of [
      [0, BRIDGE[1]],
      [1, BRIDGE[2]],
    ]) {
      const white = [0.62, 0.64, 0.66],
        A = at(x, -9.4),
        B = at(x, 23.4),
        o = at(x, 7);
      for (const m of [A, B])
        q.beam([m.x, -13, m.z], [m.x + (o.x - m.x) * 0.25, 74, m.z + (o.z - m.z) * 0.25], 3.0, white, 0.16);
      for (const y of [-3, 34, 62])
        q.beam(
          [A.x + ((o.x - A.x) * 0.25 * (y + 13)) / 87, y, A.z + ((o.z - A.z) * 0.25 * (y + 13)) / 87],
          [B.x + ((o.x - B.x) * 0.25 * (y + 13)) / 87, y, B.z + ((o.z - B.z) * 0.25 * (y + 13)) / 87],
          2.2,
          white,
          0.16,
        );
      for (const [m, c] of [
        [A, -8.2],
        [B, 21.4],
      ]) {
        const tx = m.x + (o.x - m.x) * 0.25,
          tz = m.z + (o.z - m.z) * 0.25;
        for (const e of [-1, 1])
          for (let n = 1; n < 9; n++) {
            const d = at(x + e * n * 15.5, c);
            q.beam([tx, 73 - (8 - n) * 3.2, tz], [d.x, 0.4, d.z], 0.13, white, 0.2);
          }
        GL.push({ p: [tx, 76, tz], c: [1.8, 0.08, 0.05], s: 9, b: 0.5, o: k * 0.5 });
      }
      for (const c of [-9.4, 23.4]) L.push({ p: [at(x - 6, c).x, 3, at(x - 6, c).z], c: [1.2, 1.3, 1.5], r: 6 });
    }
    // ---- signs, on one sheet: two green ones for every exit, then what the rooftops sell
    const ROOF = [
      ['オーロラ電機', 'AURORA', '#0a2a8a', '#ffffff', 'heavy'],
      ['つるかめビール', '生ビール', '#a81a14', '#ffe08a', 'brush'],
      ['三日月タイヤ', 'CRESCENT', '#f0b810', '#1a1a1a', 'heavy'],
      ['ミライ', 'CD・MD プレーヤー', '#0a6a5a', '#e8fff4', 'pop'],
      ['ホテル 銀河', '', '#5a1a7a', '#ffd0ff', 'mincho'],
      ['はやぶさ便', '全国へお届け', '#f2f2ea', '#c8202a', 'brush'],
      ['珈琲 だん', 'ひと休み', '#4a2410', '#ffd9a0', 'mincho'],
      ['ネオンカメラ', '現像 30分', '#101010', '#ff4a3a', 'pop'],
    ];
    const tex = canvasTex(2048, 4864, (c) => {
      c.fillStyle = '#000';
      c.fillRect(0, 0, 2048, 4864);
      c.textBaseline = 'middle';
      PLACE.filter((p) => !p.hidden).forEach((e) => {
        const i = e.i;
        for (const [n, far] of [
          [0, '1 km'],
          [1, ''],
        ]) {
          const X = n * 1024,
            Y = i * 256;
          c.fillStyle = '#0b5a34';
          c.fillRect(X, Y, 1024, 256);
          c.strokeStyle = '#e8f4ea';
          c.lineWidth = 8;
          c.strokeRect(X + 14, Y + 14, 996, 228);
          c.fillStyle = '#f4fbf4';
          c.textAlign = 'left';
          c.font = `900 104px ${JP}`;
          c.fillText(e.jp, X + 60, Y + 96, 560);
          c.font = `700 58px ${JP}`;
          c.fillText(e.en, X + 60, Y + 188, 700);
          c.textAlign = 'right';
          c.font = `700 62px ${JP}`;
          c.fillText(far || '出口', X + 960, Y + 74);
          if (!far) {
            c.lineWidth = 20;
            c.beginPath();
            c.moveTo(X + 930, Y + 214);
            c.lineTo(X + 830, Y + 134);
            c.moveTo(X + 890, Y + 128);
            c.lineTo(X + 828, Y + 132);
            c.lineTo(X + 838, Y + 194);
            c.stroke();
          }
        }
      });
      ROOF.forEach(([jp, small, bg, fg, style], i) =>
        paint(c, (i % 2) * 1024, 3072 + (i >> 1) * 256, 1024, 256, { jp, small, bg, fg, style }),
      );
    });
    const sp = [],
      su = [],
      sign = (x, y, z, h, w, hh, i, n) => {
        const cs = Math.cos(h),
          sn = Math.sin(h),
          c = [
            [-w / 2, -hh / 2, 0, 1],
            [w / 2, -hh / 2, 1, 1],
            [w / 2, hh / 2, 1, 0],
            [-w / 2, hh / 2, 0, 0],
          ].map(([a, b, p, q2]) => [
            [x + cs * a, y + b, z + sn * a],
            [(n + p) / 2, 1 - (i + q2) / 19],
          ]);
        for (const k of [0, 1, 2, 0, 2, 3]) {
          sp.push(...c[k][0]);
          su.push(...c[k][1]);
        }
      };
    for (const way of [1, -1]) {
      setFrame(way);
      for (const e of EXITS.filter((q) => !q.hidden))
        for (const [n, d, c] of [
          [0, 1000, -2.2],
          [1, 175, -4.6],
        ]) {
          const x = e.s - d;
          if (inT(x, 20)) continue;
          const a = at(x, -RAIL - wide(x) - 0.9),
            m = at(x, c),
            b = at(x, 7.05);
          for (const o of [a, b]) q.beam([o.x, -1, o.z], [o.x, 8.6, o.z], 0.32, steel);
          q.beam([a.x, 8.5, a.z], [b.x, 8.5, b.z], 0.26, steel);
          q.beam([a.x, 6.3, a.z], [b.x, 6.3, b.z], 0.2, steel);
          const f = at(x - 0.35, c);
          q.turn(m.x, 0, m.z, m.h, (o) => o.box(0, 7.3, 0.05, 8.4, 2.4, 0.12, dark));
          sign(f.x, 7.3, f.z, m.h, 8.2, 2.05, e.i, n);
          L.push({ p: [at(x - 5, c).x, 5.4, at(x - 5, c).z], c: [0.7, 0.75, 0.7], r: 3 });
        }
    }
    // ---- the big route-map boards, the walls that keep the noise in, and the yellow bend warnings
    for (const way of [1, -1]) {
      setFrame(way);
      const shown = EXITS.filter((q) => !q.hidden && q.jp);
      for (const e of EXITS.filter((q) => waysInto(q.id).length)) {
        const g = barrier(at, e.s, RAIL);
        barriers.push({ id: e.id, way, g });
        W.add(g);
      }
      for (const e of EXITS.filter((q) => !q.hidden && q.i % 3 === 1)) {
        const x = mod(e.s - 520);
        if (inT(x, 60)) continue;
        const places = shown.map((q) => ({ jp: q.jp, id: q.id, at: mod(q.s - x) / LEN })),
          l = at(x, -RAIL - wide(x) - 1.2),
          c = at(x, -0.5),
          rr = at(x, 7.05),
          face = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 7.6), signMat(board_(places, e.i + way + 3, way), 0.9));
        face.position.set(at(x - 0.45, -0.5).x, 10, at(x - 0.45, -0.5).z);
        face.rotation.y = -c.h;
        W.add(face);
        for (const o of [l, rr]) q.beam([o.x, -1, o.z], [o.x, 7, o.z], 0.42, steel);
        for (const y of [5.6, 6.6]) q.beam([l.x, y, l.z], [rr.x, y, rr.z], 0.2, steel);
        for (let i = 0; i < 8; i++) {
          const P = (t, y) => [l.x + (rr.x - l.x) * t, y, l.z + (rr.z - l.z) * t];
          q.beam(P(i / 8, i % 2 ? 6.6 : 5.6), P((i + 1) / 8, i % 2 ? 5.6 : 6.6), 0.1, steel);
        }
        q.turn(c.x, 0, c.z, c.h, (b) => b.box(0, 10, 0.08, 7.8, 7.8, 0.12, dark));
        L.push({ p: [at(x - 6, -1).x, 7, at(x - 6, -1).z], c: [0.7, 0.75, 0.7], r: 3 });
      }
      for (let x = 0; x < LEN; x += 4) {
        if (inT(x, 10)) continue;
        // sound walls: tall panels, a rounded-over top, reflectors along the foot
        const walled = landAt(x) !== 'bay' && x % 940 < 330 && wide(x) < 0.1 && wide(x + 4) < 0.1;
        if (walled) {
          const A = at(x, -RAIL - 0.45),
            B = at(x + 4, -RAIL - 0.45),
            C = at(x, -RAIL + 0.15),
            D = at(x + 4, -RAIL + 0.15);
          q.quad([A.x, 1, A.z], [B.x, 1, B.z], [B.x, 3.3, B.z], [A.x, 3.3, A.z], [0.2, 0.21, 0.2]);
          q.quad([A.x, 3.3, A.z], [B.x, 3.3, B.z], [D.x, 4.1, D.z], [C.x, 4.1, C.z], [0.14, 0.19, 0.18], 0.06);
          q.beam([A.x, 1, A.z], [A.x, 3.3, A.z], 0.14, steel);
          q.beam([A.x, 3.3, A.z], [C.x, 4.1, C.z], 0.14, steel);
          q.beam([A.x, 2.15, A.z], [B.x, 2.15, B.z], 0.07, steel);
        }
        if (x % 12 === 0 && wide(x) < 0.1) {
          const o = at(x, -RAIL + 0.22);
          q.turn(o.x, 0, o.z, o.h, (b) => b.box(0, 0.85, 0, 0.06, 0.1, 0.16, [1, 0.55, 0.05], 1.6));
        }
        const bend = at(x + 40).h - at(x).h;
        if (x % 56 === 0 && !walled && wide(x) < 0.1 && Math.abs(Math.atan2(Math.sin(bend), Math.cos(bend))) > 0.14) {
          const o = at(x, -RAIL - 0.2);
          q.turn(o.x, 0, o.z, o.h, (b) => {
            const yellow = [0.95, 0.66, 0.02],
              black = [0.02, 0.02, 0.02],
              m = Math.sign(Math.sin(bend));
            b.box(0, 1.5, 0, 0.08, 1.4, 0.08, steel);
            b.quad([0, 2.0, 0.06], [0.62, 2.62, 0.06], [0, 3.24, 0.06], [-0.62, 2.62, 0.06], yellow, 0.75);
            b.beam([-0.18 * m, 2.3, 0.09], [-0.18 * m, 2.7, 0.09], 0.1, black);
            b.beam([-0.18 * m, 2.7, 0.09], [0.22 * m, 2.92, 0.09], 0.1, black);
          });
        }
      }
    }
    setFrame(1);
    // ---- the city either side: towers with somebody still at work
    let roof = 0;
    const city = facades();
    const tower = (x, c, w, d, h, near) => {
      const o = at(x, c);
      const top = city.tower(q, o.x, o.z, o.h, w, d, h, -11.4, r, c < 0 ? 1 : -1);
      if (h > 62) GL.push({ p: [o.x, top + 2.4, o.z], c: [1.7, 0.07, 0.04], s: 8, b: 0.45, o: r() });
      if (near && h < 46 && roof < 30) {
        const f = at(x - d / 2, c),
          i = roof++ % 8,
          sz = Math.min(w * 1.1, 20),
          y = top + sz / 8 + 1.4;
        q.turn(f.x, 0, f.z, f.h, (b) => {
          b.box(0, y, 0.2, sz + 0.4, sz / 4 + 0.4, 0.3, dark);
          for (const m of [-1, 1]) b.box(m * sz * 0.35, top + 1, 0.5, 0.3, 3, 0.3, steel);
        });
        const e = at(x - d / 2 - 0.6, c);
        sign(e.x, y, e.z, f.h, sz, sz / 4, 12 + (i >> 1), i % 2);
      }
    };
    // nothing tall where a ramp comes down, on either side, or behind a gas pull-in
    const clear = (x, m = -1) =>
      !PLACE.some((e) => {
        const d = gap(x, e.w);
        return m < 0
          ? (d > -30 && d < SPAN + 20) || ((e.gas || e.stall) && Math.abs(d - GASD) < 45)
          : (d < 30 && d > -SPAN - 20) || ((e.gas || e.stall) && Math.abs(d + GASD) < 45);
      });
    for (let x = F(8 / 12) + 20; x < F(9 / 12); x += 25 + r() * 10) {
      for (const m of [-1, 1]) {
        const w = 15 + r() * 10,
          near = r() < 0.75,
          c = m < 0 ? -(21 + w / 2 + r() * 8) : 36 + w / 2 + r() * 8;
        if (near && clear(mod(x), m)) tower(x, c, w, 15 + r() * 7, 15 + r() * 28 + (r() < 0.2 ? 28 : 0), 1);
        if (r() < 0.75)
          tower(x + 9, m < 0 ? -(110 + r() * 60) : 95 + r() * 90, 22 + r() * 14, 22 + r() * 10, 45 + r() * 75, 0);
      }
    }
    // ---- works and tanks along the harbour, lit like a birthday cake
    for (let x = F(7 / 12) + 210; x < F(8 / 12); x += 34 + r() * 12)
      for (const m of [-1, 1]) {
        if (!clear(x, m)) continue;
        const c = m < 0 ? -(34 + r() * 46) : 46 + r() * 60,
          o = at(x, c),
          kind = Math.floor(r() * 4),
          wh = [0.9, 0.95, 1],
          or = [1.2, 0.72, 0.28],
          near = at(x, c < 0 ? c + 16 : c - 16);
        L.push({ p: [near.x, 10, near.z], c: sodium(3.4), r: 11 });
        q.turn(o.x, 0, o.z, o.h, (b) => {
          if (kind === 0) {
            for (const e of [-9, 9]) {
              b.add(
                new THREE.CylinderGeometry(7, 7, 11, 18),
                new THREE.Matrix4().setPosition(e, -5.9, 0),
                [0.32, 0.32, 0.3],
              );
            }
          } else if (kind === 1) {
            b.box(0, -4, 0, 22, 15, 20, [0.13, 0.13, 0.14]);
            for (const [i, h] of [
              [-6, 40],
              [0, 48],
              [6, 36],
            ]) {
              b.add(
                new THREE.CylinderGeometry(1.1, 1.6, h, 10),
                new THREE.Matrix4().setPosition(i, h / 2 - 11, 0),
                [0.36, 0.34, 0.32],
              );
              b.box(i, h - 15, 0, 2.7, 2.2, 2.7, [0.6, 0.08, 0.05]);
            }
          } else {
            for (let n = 0; n < 5; n++) {
              b.box(0, -9 + n * 6, 0, 15 - n, 0.35, 12 - n, [0.22, 0.22, 0.22]);
              for (const [i, j] of [
                [-6, -5],
                [6, -5],
                [-6, 5],
                [6, 5],
              ])
                b.beam([i, -11, j], [i * 0.8, 14, j * 0.8], 0.28, [0.26, 0.26, 0.26]);
            }
            for (let n = 0; n < 4; n++)
              b.add(
                new THREE.CylinderGeometry(1 + r(), 1 + r(), 18 + r() * 10, 10),
                new THREE.Matrix4().setPosition(-4 + n * 2.8, 0, (r() - 0.5) * 5),
                [0.33, 0.33, 0.34],
              );
          }
        });
        for (let n = 0; n < (kind === 0 ? 5 : 15); n++) {
          const p = at(x + (r() - 0.5) * 16, c + (r() - 0.5) * 16);
          GL.push({ p: [p.x, kind === 0 ? 0.6 : -8 + r() * 26, p.z], c: r() < 0.6 ? wh : or, s: 2.4 });
        }
        if (kind === 1)
          for (const [i, h] of [
            [-6, 40],
            [0, 48],
            [6, 36],
          ]) {
            const p = at(x, c + i);
            GL.push({ p: [p.x, h - 10, p.z], c: [1.7, 0.07, 0.04], s: 6, b: 0.5, o: r() });
          }
      }
    // cranes, and small lights a long way off across the water
    for (const f of [0.515, 0.535, 0.625, 0.645]) {
      const o = at(F(f), -150 - r() * 60),
        red = [0.42, 0.06, 0.04];
      q.turn(o.x, 0, o.z, o.h + 0.6, (b) => {
        for (const i of [-8, 8]) for (const j of [-6, 6]) b.beam([i, -12, j], [i * 0.8, 34, j], 1.0, red);
        b.box(0, 34, 0, 18, 2, 13, red);
        b.beam([-46, 38, 0], [26, 38, 0], 1.7, red);
        b.beam([0, 36, 0], [0, 58, 0], 1.3, red);
        b.beam([0, 57, 0], [-40, 39, 0], 0.4, red);
        b.beam([0, 57, 0], [24, 39, 0], 0.4, red);
      });
      GL.push({ p: [o.x, 60, o.z], c: [1.7, 0.07, 0.04], s: 8, b: 0.5, o: f * 9 });
      for (let n = 0; n < 6; n++)
        GL.push({ p: [o.x + (r() - 0.5) * 34, 36, o.z + (r() - 0.5) * 34], c: [1.0, 1.0, 0.9], s: 3.4 });
    }
    // ---- the country: each exit its own
    {
      const spot = (x, c) => at(x, c),
        roof = [
          [0.05, 0.07, 0.14],
          [0.16, 0.05, 0.03],
          [0.06, 0.06, 0.07],
        ];
      const tree = (x, c, H) => {
        const o = spot(x, c);
        fir(q, o.x, gy(x), o.z, H, H * 0.24, [0.035, 0.1 + r() * 0.04, 0.07], r() * 6, 3, 7);
      };
      const peak = (x, c, H, w, col) => {
        // a rounded, lumpy hill, drawn out along the road: flat at the foot, soft over the top
        const o = spot(x, c),
          seed = r() * 9,
          g = new THREE.LatheGeometry(
            Array.from({ length: 11 }, (_, k) => {
              const t = k / 10;
              return new THREE.Vector2(w * 1.5 * (1 - t), H * 0.82 * t * t * (3 - 2 * t));
            }),
            28,
          ),
          v = g.attributes.position;
        for (let i = 0; i < v.count; i++) {
          const a = Math.atan2(v.getZ(i), v.getX(i)),
            low = 1 - v.getY(i) / (H * 0.82),
            lump = 1 + 0.2 * Math.sin(3 * a + seed) + 0.1 * Math.sin(7 * a + 2 * seed) + 0.05 * Math.sin(13 * a);
          v.setXYZ(i, v.getX(i) * lump, v.getY(i) * (1 + 0.16 * low * Math.sin(5 * a + seed)), v.getZ(i) * lump);
        }
        g.computeVertexNormals();
        q.add(
          g,
          new THREE.Matrix4()
            .makeRotationY(-o.h)
            .multiply(new THREE.Matrix4().makeScale(0.85, 1, 1.45))
            .setPosition(o.x, -12, o.z),
          col,
        );
      };
      for (let x = 0; x < LEN; x += 11) {
        const land = landAt(x);
        if (land === 'mountain') {
          if (Math.floor(x / 11) % 9 === 0)
            peak(x, -(130 + r() * 150), 80 + r() * 90, 75 + r() * 55, [0.05, 0.07 + r() * 0.03, 0.11]);
          if (clear(x, -1)) tree(x + r() * 6, -(26 + r() * 40), 9 + r() * 8);
          tree(x + r() * 8, -(70 + r() * 90), 10 + r() * 10);
        } else if (land === 'forest') {
          if (clear(x, -1)) tree(x, -(25 + r() * 18), 12 + r() * 7);
          for (let n = 0; n < 2; n++) tree(x + r() * 10, -(46 + r() * 130), 13 + r() * 9);
          if (r() < 0.35 && clear(x, 1)) tree(x, 34 + r() * 60, 11 + r() * 6);
        } else if (land === 'farm') {
          const k = Math.floor(x / 11);
          if (k % 3 === 0)
            for (const c of [-40, -86, -140]) {
              const u0 = c - 18 - r() * 6;
              const a = gy(x) + 0.12,
                b = gy(x + 28) + 0.12,
                p = [v3(x, u0, a), v3(x, c + 18, a), v3(x + 28, c + 18, b), v3(x + 28, u0, b)];
              // some of them are still flooded
              if (r() < 0.4)
                cast.quad(
                  'paddy',
                  p,
                  p.map((v) => [v[0], v[2]]),
                  [0.24, 0.34, 0.62],
                );
            }
          if (k % 4 === 1 && clear(x, -1)) {
            const o = spot(x, -(30 + r() * 80)),
              lit = r() < 0.65,
              col = roof[Math.floor(r() * 3)];
            q.turn(o.x, gy(x), o.z, o.h + r() * 0.5, (b) => {
              b.box(0, 2.2, 0, 8, 4.4, 10, [0.32, 0.28, 0.22]);
              b.box(0, 5.0, 0, 9, 1.2, 11, col);
              b.box(0, 6.0, 0, 5, 0.9, 11, col);
              if (lit) b.box(4.05, 2.2, r() * 4 - 2, 0.05, 1.4, 2.2, [1, 0.72, 0.36], 1.1);
            });
          }
          if (k % 5 === 2) {
            const o = spot(x, -26);
            const y = gy(x);
            q.beam([o.x, y, o.z], [o.x, y + 9, o.z], 0.18, [0.16, 0.13, 0.1]);
            if (k % 10 === 2) GL.push({ p: [o.x, y + 8.6, o.z], c: [1, 0.9, 0.7], s: 2.2 });
          }
          if (r() < 0.06) tree(x, -(30 + r() * 150), 8 + r() * 5);
        } else if (land === 'coast') {
          if (r() < 0.3) {
            const o = spot(x, -(60 + r() * 10));
            q.turn(o.x, -11.4, o.z, o.h + r() * 3, (b) =>
              b.box(0, 0.4, 0, 2 + r() * 3, 1.2 + r(), 2 + r() * 3, [0.06, 0.06, 0.065]),
            );
          }
          if (r() < 0.035) {
            const o = spot(x, -(120 + r() * 280));
            for (let n = 0; n < 4; n++) GL.push({ p: [o.x + n * 2.2, -9 + (n % 2), o.z], c: [2.2, 2.2, 1.8], s: 3.6 });
          }
          if (Math.floor(x / 11) % 8 === 0 && clear(x, -1)) tree(x, -(24 + r() * 8), 6 + r() * 3);
        } else if (land === 'bay' && r() < 0.05) {
          const o = spot(x, -(100 + r() * 260));
          GL.push({ p: [o.x, -10, o.z], c: r() < 0.5 ? [1.8, 0.9, 0.4] : [0.5, 1.2, 1.8], s: 3.4 });
        }
      }
      // a lighthouse out on each stretch of coast
      for (const e of PLACE.filter((p) => p.land === 'coast')) {
        const o = spot(e.w + 380, -190);
        q.beam([o.x, -13, o.z], [o.x, 20, o.z], 2.6, [0.55, 0.55, 0.52], 0.12);
        q.turn(o.x, 0, o.z, o.h, (b) => b.box(0, 22, 0, 3.4, 2.6, 3.4, [1, 0.95, 0.7], 2.4));
        GL.push({ p: [o.x, 22, o.z], c: [2.4, 2.2, 1.6], s: 14, b: 0.3, o: r() });
      }
    }
    for (let i = 0; i < 520; i++) {
      const a = r() * 6.283,
        d = 2750 + r() * 800;
      GL.push({
        p: [Math.sin(a) * d, -11 + r() ** 3 * 60, -Math.cos(a) * d],
        c: [
          [1, 0.75, 0.4],
          [0.8, 0.9, 1],
          [1, 0.5, 0.3],
        ][i % 3].map((v) => v * 4),
        s: 7,
      });
    }
    {
      const o = at(F(4.4 / 12), -240);
      ferris(W, o.x, -12, o.z, -o.h + 0.5, 0.95);
    }
    const ge = new THREE.BufferGeometry();
    ge.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
    ge.setAttribute('aG', new THREE.Float32BufferAttribute(ga, 3));
    W.add(...cast.meshes());
    const gm = new THREE.Mesh(ge, groundMat());
    gm.frustumCulled = false;
    gm.renderOrder = 0.5;
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    sg.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2));
    const sm = new THREE.Mesh(sg, signMat(tex, 0.95));
    sm.material.side = THREE.DoubleSide;
    sm.frustumCulled = false;
    booth = tollGate({
      group: W,
      at,
      d: TOLL,
      booth: -5.5,
      from: -6.6,
      to: 6.6,
      kind: 'ticket',
      posts: [-1.75, 1.75],
    });
    night = skyDome();
    dawn = dawnDome();
    dawn.mesh.visible = false;
    W.add(night, dawn.mesh, gm, q.tiles(litMat(undefined, 1, 0.004, 2), 220), sm, city.mesh(), glows(GL, 0.0012));
    pick = picker(L);
    smoke = puffs(W);
    skid = marks(W);
    // ---- everybody else
    traffic = [
      'sedan',
      'truck',
      'ktruck',
      'wagon',
      'taxi',
      'sd',
      'sedan',
      'truck',
      'gt',
      'rounds',
      'wg',
      'taxi',
      'kb',
    ].map((n, i) => {
      const cop = i === 6,
        T = cop ? 'taxi' : n,
        c = makeCar(
          T,
          cop ? [0.62, 0.62, 0.61] : TYPES[n].cols[i % TYPES[n].cols.length],
          false,
          cop ? { taxi: 0, patrol: 1, lamps: 'square', H: 1.42 } : undefined,
        );
      if (cop) police(c);
      c.v0 = n === 'truck' ? 20 : 21 + ((i * 7) % 6);
      c.li = n === 'truck' || cop ? 0 : i % 3;
      c.g.add(cone());
      W.add(c.g);
      return c;
    });
    oncoming = ['sedan', 'taxi', 'truck', 'ktruck', 'sd', 'wagon', 'slim', 'ktruck'].map((n, i) => {
      const c = makeCar(n, TYPES[n].cols[(i + 1) % TYPES[n].cols.length]);
      c.v0 = 22 + (i % 4);
      c.uu = [17.5, 14, 17.5, 10.5][i % 4];
      c.g.add(cone());
      W.add(c.g);
      return c;
    });
  },
  enter() {
    uni.uMode.value = 1;
  },
  leave() {
    this.hush();
    cockpit(null, 0, G || {});
    gauge(null);
    if (car) {
      W.remove(car.g);
      car = null;
    }
    card(false);
    if (pal) {
      pal.snd?.stop();
      W.remove(pal.g);
      pal = null;
    }
  },
  hush() {
    for (const c of [...(traffic || []), pal])
      if (c) {
        c.snd?.stop();
        c.snd = null;
      }
  },
  start(g, o) {
    if (car) this.leave();
    G = g;
    t = 0;
    home = 0;
    cam3 = null;
    camM = 0;
    flags = {};
    taking = null;
    asked = 0;
    cur = null;
    pumping = false;
    this.closing = this.done = this.indoor = false;
    this.next = null;
    G.look.ty = 0;
    smoke.clear();
    skid.clear();
    Object.assign(D, { G, smoke, skid, t: 0 });
    if (!S().seen.includes('express')) {
      S().seen.push('express');
      G.store();
    }
    car = ownCar(S());
    car.g.add(cone());
    W.add(car.g);
    const T = tune(S().parts, S().damage, S());
    T.top = Math.max(27, Math.min(T.top + 4, 40));
    T.loose = 0;
    setFrame(o?.dir === -1 ? -1 : 1);
    s = o?.s ?? mod(EXITS.find((e) => e.id === (o?.from || 'town')).s + 110);
    u = -3.5;
    tonight(0);
    closeExits(o?.s == null, o?.from);
    const a = at(s, u);
    Object.assign(car, {
      x: a.x,
      z: a.z,
      h: a.h,
      y: 0,
      vx: 19,
      vy: 0,
      r: 0,
      steer: 0,
      gear: 3,
      shift: 0,
      rpm: 3000,
      ax: 0,
      spin: 0,
      spinR: 0,
      slip: 0,
      load: 0,
      dr: 0,
      inS: 0,
      tune: T,
    });
    spread();
    for (const c of crew) W.remove(c.g);
    // friends who said yes, lined up behind you
    crew = (o?.crew || []).map((q, i) => {
      const c = makeCar(q.n, q.col, false);
      Object.assign(c, { v: 19, uu: -3.5, s: mod(s - 11 * (i + 1)) });
      c.g.add(cone());
      W.add(c.g);
      return c;
    });
    pal = null;
    palAt = 16;
    card(false);
    G.say('湾岸ループ', 'The bay loop', false);
  },
  skipTo() {
    this.next = { step: 4 };
  },
  key(k) {
    if (k === 'home') {
      if (!home && !G.busy) whereTo(G, 'express', leave);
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
      c = car;
    if (!c) return;
    t += dt;
    D.t = t;
    G.foot = false;
    const on = (...k) => (k.some((q) => K.has(q)) ? 1 : 0);
    let steer = clamp(on('d', 'ArrowRight') - on('a', 'ArrowLeft') + (Tc.r || 0) - (Tc.l || 0) + G.stick[0], -1, 1),
      gas = Math.max(on('w', 'ArrowUp'), Tc.g || 0, G.trig[1]),
      brake = Math.max(on('s', 'ArrowDown'), Tc.b || 0, G.trig[0]),
      hand = 0;
    if (G.busy || home) {
      steer = 0;
      gas = 0.6;
      brake = 0;
    }
    if (pumping) {
      // stopped at the pumps until you drive off
      if (!G.busy) pumping = false;
      else {
        gas = brake = 0;
        c.vx = c.vy = c.r = 0;
      }
    }
    // the toll gate: the car pulls into the left lane, stops at the booth, and is waved on
    const due = !taking && DIR === 1 && gap(TOLL, s);
    let paid = false;
    if (live && !home && due !== false && due > -3 && due < (c.vx * c.vx) / 9 + 40) {
      const gate = fees.ahead(TOLL - due, c.vx, [booth]);
      paid = !gate;
      if (!paid) {
        const o = at(s, -3.5),
          k = Math.min(1, dt * 1.4),
          off = (c.x - o.x) * Math.cos(o.h) + (c.z - o.z) * Math.sin(o.h);
        c.x -= Math.cos(o.h) * off * k;
        c.z -= Math.sin(o.h) * off * k;
        c.h += angle(o.h - c.h) * k;
        steer = 0;
        const left = due + 2;
        gas = left > 4 && c.vx < 3 ? 0.4 : 0;
        brake = gas ? 0 : Math.min(1, (c.vx * c.vx) / (2 * Math.max(1, left) * 6));
        if (left < 4) {
          brake = 1;
          if (c.vx < 1.5) {
            c.vx = c.vy = c.r = 0;
            brake = 0;
            fees.stopped(dt, gate, G);
          }
        }
      }
    }
    // ready again for the next lap
    if (due !== false && Math.abs(due) > 200) fees.reset();
    fees.draw(booth, dt);
    const ox = c.x,
      oz = c.z;
    if (taking) {
      // down the ramp: the road does the steering, and it pulls up at the stop sign by itself
      if (live && !G.busy && !home) whichWay(dt, steer, gas);
      const stopping = !taking.way && taking.d <= STOP,
        want = stopping ? Math.min(15, Math.sqrt(Math.max(0, STOP - taking.d) * 6)) : taking.way === 'turn' ? 7 : 16;
      c.vx = mix(c.vx, want, Math.min(1, dt * (stopping ? 4 : 1.2)));
      if (taking.way === 'turn') {
        // a quarter turn to the left and away up the side street
        const R = 9,
          from = ramp(taking.e, taking.turnAt);
        taking.run += c.vx * dt;
        const a = Math.min(Math.PI / 2, taking.run / R),
          on = Math.max(0, taking.run - (R * Math.PI) / 2),
          f = R * Math.sin(a),
          l = R * (1 - Math.cos(a)) + on,
          sn = Math.sin(from.h),
          cs = Math.cos(from.h);
        c.x = from.x + sn * f - cs * l;
        c.z = from.z - cs * f - sn * l;
        c.h = from.h - a;
        c.y = from.y;
        c.steer = a < Math.PI / 2 ? -0.35 : 0;
      } else {
        taking.d += c.vx * dt;
        if (stopping && STOP - taking.d < 0.25) {
          taking.d = STOP;
          c.vx = 0;
        }
        const o = ramp(taking.e, taking.d),
          k = Math.min(1, dt * 5);
        c.x = mix(c.x + Math.sin(c.h) * c.vx * dt, o.x, k);
        c.z = mix(c.z - Math.cos(c.h) * c.vx * dt, o.z, k);
        c.y = mix(c.y, o.y, k);
        c.h += angle(o.h - c.h) * k;
        c.steer = -0.05;
      }
      c.vy = c.r = 0;
      c.spin -= (c.vx / c.t.r) * dt;
      c.spinR = c.spin;
      c.rpm = mix(c.rpm, 900 + c.vx * 95, dt * 2);
      c.load = 0.1;
      c.slip = 0;
      s = mod(taking.e.s + taking.d);
    } else {
      step(c, live ? { steer, gas, brake, hand } : { steer: 0, gas: 0.5, brake: 0, hand: 0 }, dt);
      c.vx = Math.max(c.vx, -2);
      const s0 = s;
      locate(c);
      const o = at(s);
      c.h += o.k * (s === s0 ? 0 : Math.max(0, c.vx)) * dt * 0.9;
      if (Math.abs(steer) < 0.1) c.h += angle(o.h - c.h) * Math.min(1, dt * 1.6); // the car follows the long bends by itself
      const e = EXITS.find((q) => {
          const d = gap(s, q.s);
          return d > -1.5 && d < 6;
        }),
        cones = EXITS.find((q) => shut(q) && gap(s, q.s) > -190 && gap(s, q.s) < 8),
        lo = -(RAIL - 0.98) - (e ? 0 : wide(s)) * (cones ? clamp((-gap(s, cones.s) - 40) / 90, 0, 1) : 1),
        hi = RAIL - 0.98;
      if (e && !shut(e) && u < -6.5) {
        taking = { e, d: Math.max(0, gap(s, e.s)), run: 0, wait: 0 };
        G.prompt();
        G.goal('');
        G.hint('');
      } else if (u < lo || u > hi) {
        const w = clamp(u, lo, hi),
          d = w - u;
        c.x += Math.cos(o.h) * d;
        c.z += Math.sin(o.h) * d;
        u = w;
        const a = angle(c.h - o.h);
        if (a * -Math.sign(d) > 0) c.h -= a * Math.min(1, dt * 6);
        c.vy *= Math.exp(-dt * 6);
      }
      makeRoom(c, dt);
    }
    seatCar(c, dt);
    trail(c, dt);
    smoke.run(dt);
    moveTraffic(dt, live);
    // the ones cruising with you hold their places, drifting over to your lane a beat later
    crew.forEach((q, i) => {
      const want = -10 - i * 9,
        d = gap(q.s, s);
      q.v = Math.max(0, Math.min(45, c.vx + (want - d) * 0.6));
      q.uu += Math.max(-1.6, Math.min(1.6, u - q.uu)) * dt;
      q.s = mod(Math.abs(d - want) > 60 ? s + want : q.s + q.v * dt);
      seat(q, dt, q.s, q.uu);
    });
    if (live) burn(G, Math.hypot(c.x - ox, c.z - oz), dt);
    this.indoor = s > TUN[0] && s < TUN[1];
    // eyes
    const wideV = clamp(1.6 / cam.aspect, 1, 1.5),
      yaw = look.yaw * R3,
      pr = look.pitch * R3,
      sp = Math.hypot(c.vx, c.vy);
    cam3 = swing(c, cam3, c.h, dt);
    cam.up.set(0, 1, 0);
    cockpit(c, camM, G, dt);
    if (camM) {
      const a = c.h + yaw;
      V.set(cam.position.x + Math.sin(a), cam.position.y - 0.05 + pr, cam.position.z - Math.cos(a));
      cam.fov = 66 * mix(1, wideV, 0.5);
    } else {
      const a = cam3 + yaw * 1.6,
        d = 5.9 + sp * 0.05 + (c.camPull || 0);
      cam.position.set(c.x - Math.sin(a) * d, c.y + 2.05 - pr * 1.6, c.z + Math.cos(a) * d);
      V.set(c.x + Math.sin(a) * 2, c.y + 1.05, c.z - Math.cos(a) * 2);
      cam.fov = (57 + sp * 0.35) * mix(1, wideV, 0.5);
    }
    cam.lookAt(V);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    if (st === 'ride' && !taking) noteLoop(G, mod(DIR * s) / LEN);
    const ins = clamp(Math.min(s - TUN[0], TUN[1] - s) / 30, 0, 1);
    uni.uDens.value = 0.0042;
    // the longer you stay out the further the night goes: lively, then trucks, then nobody, then morning
    const first = tonight(st === 'ride' ? dt : 0),
      out = 1 - ins;
    night.visible = !first;
    dawn.mesh.visible = first > 0;
    dawn.uDawn.value = first;
    uni.uFog.value.setRGB(
      mix(0.044, 0.085, ins) + out * first * 0.19,
      mix(0.037, 0.048, ins) + out * first * 0.17,
      mix(0.056, 0.02, ins) + out * first * 0.18,
    );
    uni.uAmb.value.setRGB(
      mix(0.066, 0.1, ins) + out * first * 0.17,
      mix(0.064, 0.066, ins) + out * first * 0.17,
      mix(0.086, 0.034, ins) + out * first * 0.19,
    );
    uni.uSC.value.set(0.34 * first * out, 0.25 * first * out, 0.18 * first * out);
    pick(cam);
    const near = [...traffic.filter((q) => !q.off), ...(pal?.on ? [pal] : []), ...oncoming]
      .filter((q) => q.g.visible && q.far < 90)
      .sort((a, b) => a.far - b.far)
      .slice(0, 3);
    for (let i = 0; i < 4; i++) {
      const q = i ? near[i - 1] : c;
      if (!q) {
        uni.uHC.value[i].set(0, 0, 0);
        continue;
      }
      q.g.updateMatrixWorld(true);
      uni.uHP.value[i].set(0, 0.62, -2.3).applyMatrix4(q.g.matrixWorld);
      uni.uHD.value[i].set(0, -0.045, -1).transformDirection(q.g.matrixWorld);
      uni.uHC.value[i].set(1.7, 1.45, 1.05).multiplyScalar(i ? 0.5 : 0.9);
    }
    if (!live) return;
    G.audio?.drive({
      rpm: c.rpm,
      load: c.load,
      engine: 0.9,
      pipe: exhaust(S().parts),
      turbo: turbo(S()),
      radio: 1,
      inside: 1,
      v: sp,
      open: this.indoor ? 0.2 : 0.7,
      squeal: clamp((c.slip - 2.4) / 6, 0, 1) * 0.5,
      sea: ['coast', 'bay'].includes(landAt(DIR === 1 ? s : -s)) ? 0.15 : 0.02,
    });
    if (home) {
      home += dt;
      this.closing = true;
      G.prompt();
      G.goal('');
      if (home > 1.5) this.done = true;
      return;
    }
    if (taking) {
      const name = taking.e.en.replace(/^The /, 'the ');
      G.hint(
        taking.way || taking.d < STOP - 25
          ? ''
          : matchMedia('(pointer: coarse)').matches && !G.padOn
            ? `Left arrow for ${name}, or Go straight on for the loop`
            : `Steer left for ${name}, or drive straight on for the loop`,
      );
      atBottom();
      return;
    }
    cur = null;
    if (G.busy) return;
    const pump = GAS.find((g) => Math.abs(gap(s, g)) < 60),
      turn = EXITS.find((q) => !q.hidden && Math.abs(gap(s, q.s + 60)) < 70);
    if (pump != null && u < -6 && c.vx < 14)
      cur = {
        label: 'Stop for gas',
        act: () => {
          pumping = true;
          c.vx = c.vy = c.r = 0;
          fillUp(G);
        },
      };
    else if (turn && u > 2) cur = { label: 'U-turn here', act: uTurn };
    const cart = CARTS.find((q) => Math.abs(gap(s, q.s)) < 60);
    if (!cur && cart && u < -6 && c.vx < 14)
      cur = {
        label: `Stop at the ${CART[cart.what][1]} cart`,
        act: () => leave({ step: 21, o: { at: `cart_${cart.what}`, back: [mod(cart.s + 90), DIR] } }),
      };
    G.prompt(cur ? 'back' : null, cur?.label);
    const known = EXITS.filter((q) => !q.hidden || S().knowsSpot),
      e = known
        .map((q) => [gap(q.s, s), q])
        .filter((q) => q[0] > 0)
        .sort((a, b) => a[0] - b[0])[0] || [mod(known[0].s - s), known[0]];
    if (e[0] < 650 && e[0] > 150 && flags.told !== e[1].id && t > 4) {
      flags.told = e[1].id;
      if (shut(e[1])) {
        const via = waysInto(e[1].id).find((y) => !loopState.shut.includes(y));
        G.say(
          '通行止め',
          `${e[1].en.replace(/^The /, 'the ')} is closed. Go in by ${EXITS.find((q) => q.id === via).en}`,
          false,
        );
      } else G.say(e[1].jp || '休憩所', `Next exit: ${e[1].en.replace(/^The /, 'the ')}. ${country(e[1])}`, false);
    }
    if (t < 9) {
      G.hint(
        G.padOn
          ? 'RT gas, LT brake, RB camera'
          : matchMedia('(pointer: coarse)').matches
            ? 'Hold Go and steer'
            : 'W gas, S brake, A D steer, C camera',
      );
      G.goal('Every exit goes somewhere. Keep right at one to turn round');
    } else {
      G.hint(
        !cur && e[0] < 480 && !shut(e[1])
          ? `Exit for ${e[1].en.replace(/^The /, 'the ')}, ${Math.max(0, Math.round(e[0] / 50) * 50)} m. Keep left to take it`
          : '',
      );
      if (t > 30) G.goal('');
    }
  },
  chart() {
    if (!car) return null;
    const p = [];
    for (let q = s - 420; q <= s + 520; q += 20) {
      const a = at(q);
      p.push([a.x, a.z]);
    }
    return {
      me: [car.x, car.z, car.h],
      span: 700,
      lines: [{ p, c: '#8d83a0', w: 9 }],
      dots: [
        ...(pal?.on ? [[pal.g.position.x, pal.g.position.z, '#ffd23f', 6]] : []),
        ...EXITS.filter((q) => !q.hidden || S().knowsSpot).map((e) => {
          const a = at(e.s, -14);
          return [a.x, a.z, shut(e) ? '#ff5a4a' : '#7ee06a', 5, 'exit'];
        }),
        ...GAS.map((g) => {
          const a = at(g, -14);
          return [a.x, a.z, '#ff5a4a', 5, 'fuel'];
        }),
      ],
    };
  },
  end: () => ({ title: '', text: '' }),
  place: () => 'road',
  light: () => dawnAt(S().loop?.t || 0),
  amb: () =>
    ({ forest: 'forest', mountain: 'mountain', coast: 'coast', farm: 'fields', city: 'city' })[landAt(s)] || 'harbour',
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
    if (o.s != null) {
      s = mod(o.s);
      u = o.u ?? u;
      const a = at(s, u);
      Object.assign(car, { x: a.x, z: a.z, h: a.h, vx: o.v ?? 20, vy: 0, r: 0 });
      idx = Math.floor(s / UNIT);
      cam3 = a.h;
      traffic.forEach((c, i) => {
        c.s = mod(s + 40 + i * 42 - (i > 9 ? 700 : 0));
      });
      if (pal) pal.s = mod(s - 60);
    }
  },
  // yes to a friend's invitation, by key or pad
  hail() {
    if (pal?.st !== 'ask') return false;
    accept();
    return true;
  },
  answer(yes) {
    if (pal?.st === 'ask') yes ? accept() : decline();
  },
  info: () => ({
    t,
    s: Math.round(s),
    u: +u.toFixed(2),
    v: car && +car.vx.toFixed(1),
    off: car && +angle(car.h - at(s).h).toFixed(2),
    dir: DIR,
    gasStops: GAS.map(Math.round),
    act: cur?.label,
    taking: taking?.e.id,
    home,
    LEN: Math.round(LEN),
    pal: pal && [pal.pal, pal.on, Math.round(gap(pal.s, s)), pal.st, pal.dest?.id],
  }),
  spots: () => ({ EXITS, traffic, pal, LEN, TUN, BRIDGE }),
};
// ---- the hours on the loop. Minutes driven tonight, and what that does to who else is out. No clock anywhere to watch
const HOURS = [
  [0, 1, ''],
  [7, 0.75, 'Past midnight. Mostly trucks now.'],
  [14, 0.35, 'Small hours. You have the loop nearly to yourself.'],
  [21, 0.6, 'The sky over the bay is starting to pale.'],
];
const dawnAt = (sec) => Math.max(0, Math.min(1, (sec / 60 - 20) / 7)),
  hourAt = (sec) => HOURS.findLast(([m]) => sec / 60 >= m);
function tonight(dt) {
  const N = S().night;
  if (S().loop?.night !== N) S().loop = { night: N, t: 0 };
  const L2 = S().loop,
    was = Math.floor(L2.t / 15);
  L2.t += dt;
  if (Math.floor(L2.t / 15) !== was) G.store();
  const h = hourAt(L2.t);
  if (h !== hour) {
    if (hour && h[2]) G.sub('', h[2], 5);
    hour = h;
    showNight();
  }
  return dawnAt(L2.t);
}
// the big boards and the barriers follow the night: how busy it is, and what is shut
const boards = [],
  barriers = [],
  loopState = { busy: 0, shut: [] },
  shut = (e) => loopState.shut.includes(e.id);
function board_(places, seed, way) {
  const t = routeBoard(places, seed, way, loopState);
  boards.push(t);
  return t;
}
function showNight() {
  const busy = Math.max(0, HOURS.indexOf(hourAt(S().loop?.t || 0)));
  loopState.busy = busy;
  boards.forEach(redraw);
}
function closeExits(fresh, from) {
  const L2 = S().loop;
  if (fresh || !L2.shut)
    L2.shut = pickClosed(
      EXITS.filter((e) => !e.hidden).map((e) => e.id),
      from,
    );
  loopState.shut = L2.shut;
  for (const b of barriers) b.g.visible = b.way === DIR && loopState.shut.includes(b.id);
  showNight();
}
// whether this one is out at this hour: trucks keep going, and the little vans are first up
const stays = (c) => {
  const t2 = S().loop?.t || 0;
  if (c.t.truck && t2 < 21 * 60) return true;
  if (/ktruck|van/.test(c.name) && dawnAt(t2) > 0) return true;
  return Math.random() < hourAt(t2)[1];
};
// everybody else, set down around you
function spread() {
  traffic.forEach((c, i) => {
    c.s = mod(s + 45 + i * 42 - (i > 9 ? 700 : 0));
    c.v = c.v0;
    c.uu = LANE[c.li];
  });
  oncoming.forEach((c, i) => {
    c.s = mod(s + 60 + i * 95);
    c.v = c.v0;
  });
}
function uTurn() {
  G.cut(() => {
    const w = DIR === 1 ? s : -s;
    setFrame(-DIR);
    s = mod(DIR === 1 ? w : -w);
    u = 3.5;
    const a = at(s, u);
    Object.assign(car, { x: a.x, z: a.z, h: a.h, vx: 12, vy: 0, r: 0, steer: 0 });
    idx = Math.floor(s / UNIT);
    cam3 = a.h;
    drop();
    spread();
    crew.forEach((q, i) => {
      q.s = mod(s - 11 * (i + 1));
      q.uu = u;
    });
  }, 0.5);
}
// at the stop sign you just drive where you want: left for the place, straight on for the loop again
function atBottom() {
  if (taking.way === 'turn') {
    if (taking.run > 26) leave(taking.e.go);
  } else if (taking.way === 'on' && taking.d >= SPAN) rejoin();
}
function whichWay(dt, steer, gas) {
  const { e } = taking,
    left = steer < -0.4;
  if (!taking.way) {
    if (taking.d < STOP) return;
    // a moment standing at the line, even with your foot still down
    taking.wait += dt;
    if (!left && (gas < 0.2 || taking.wait < 0.6)) return;
  } else if (taking.way !== 'on' || !left || taking.d > STOP + 7) return;
  taking.way = left ? 'turn' : 'on';
  if (!left) return;
  taking.turnAt = taking.d;
  if (pal?.st === 'lead') {
    G.sub(pal.pal, pal.dest?.id === e.id ? 'Good run. Glad you came.' : 'Off already? See you!', 4);
    drop();
  } else if (crew.length) G.sub('', 'Behind you, lights flash twice. Good cruise.', 4);
}
function rejoin() {
  s = mod(taking.e.s + SPAN);
  u = -7;
  const a = at(s, u);
  Object.assign(car, { x: a.x, z: a.z, h: a.h, y: 0, vx: Math.max(car.vx, 16) });
  cam3 = a.h;
  taking = null;
}
// what you'll find down there
const LIE = {
  forest: 'cedar forest',
  mountain: 'up in the mountains',
  farm: 'rice fields and farms',
  coast: 'along the coast',
};
const PLACES_ELSE = {
  bay: 'The big parking area, out on the water',
  docks: 'Harbour, cranes and containers',
  town: 'City streets and shops',
  metro: 'Towers, side streets and bars',
  lake: 'A quiet road round the water',
  airport: 'A flat loop past the runway',
  hide: 'A rest area with no sign',
};
function country(e) {
  const v = VENUES[e.id];
  if (!v) return PLACES_ELSE[e.id] || '';
  return `${v.open ? 'Mountain road' : 'Drift track'}, ${LIE[e.land] || 'open country'}`;
}
function leave(to) {
  express.next = to;
  home = 0.01;
}
function locate(c) {
  const w = DIR === 1 ? mod(s) : mod(-s);
  let b = 1e9,
    i0 = Math.floor(w / UNIT),
    bi = i0;
  for (let k = -12; k <= 12; k++) {
    const o = P[(i0 + k + N) % N],
      d = (o.x - c.x) ** 2 + (o.z - c.z) ** 2;
    if (d < b) {
      b = d;
      bi = (i0 + k + N) % N;
    }
  }
  const o = P[bi],
    dx = c.x - o.x,
    dz = c.z - o.z;
  s = mod(DIR * (bi * UNIT + dx * Math.sin(o.h) - dz * Math.cos(o.h)));
  const m = at(s);
  u = (c.x - m.x) * Math.cos(m.h) + (c.z - m.z) * Math.sin(m.h);
}
// too close to somebody: a soft shove sideways or along, never a bump
function makeRoom(c, dt) {
  for (const q of pal?.on ? [...traffic, pal] : traffic) {
    if (q.off) continue;
    const a = gap(q.s, s),
      b = q.uu - u,
      la = (q.t.L + 4.5) / 2,
      lb = (q.t.W + 1.7) / 2 + 0.15;
    if (Math.abs(a) > la || Math.abs(b) > lb) continue;
    const o = at(s);
    if (Math.abs(b) > lb * 0.45) {
      const p = -Math.sign(b) * (lb - Math.abs(b)) * Math.min(1, dt * 7);
      c.x += Math.cos(o.h) * p;
      c.z += Math.sin(o.h) * p;
      u += p;
      if (q !== pal) q.uu -= p * 0.5;
    } else if (a > 0) {
      c.vx = Math.min(c.vx, q.v);
      const p = -(la - a) * Math.min(1, dt * 5);
      c.x += Math.sin(o.h) * p;
      c.z -= Math.cos(o.h) * p;
      q.v = Math.max(q.v, c.vx);
    } else q.v = Math.min(q.v, Math.max(0, c.vx - 1));
  }
}
function seat(c, dt, ss, uu, back) {
  const o = at(ss, uu);
  c.x = o.x;
  c.z = o.z;
  c.h = o.h + (back ? Math.PI : 0) + (c.yaw || 0);
  c.spin = (c.spin || 0) - (c.v * dt) / c.t.r;
  c.g.position.set(o.x, 0, o.z);
  c.g.rotation.y = -c.h;
  for (const [w, m] of c.wheels) w.rotation.x = m > 0 ? c.spin : -c.spin;
}
function moveTraffic(dt, live) {
  const all = [...traffic.filter((q) => !q.off), ...(pal?.on ? [pal] : [])],
    mine = Math.max(0, car.vx);
  const free = (c, l) =>
    !all.some(
      (q) => q !== c && Math.abs(q.uu - LANE[l]) < 2.4 && gap(q.s, c.s) > -13 && gap(q.s, c.s) < 22 + (q.t.L - 4) / 2,
    ) && !(Math.abs(u - LANE[l]) < 2.6 && gap(s, c.s) > -15 && gap(s, c.s) < 20);
  for (const c of traffic) {
    let go = c.v0,
      d = gap(c.s, s);
    c.wait = Math.max(0, (c.wait || 0) - dt);
    const slow = [...all.filter((q) => q !== c), { s, uu: u, v: mine, t: car.t }]
      .map((q) => [gap(q.s, c.s) - (q.t.L + c.t.L) / 2, q])
      .filter(([a, q]) => a > -2 && a < 30 && Math.abs(q.uu - c.uu) < 2.2)
      .sort((a, b) => a[0] - b[0])[0];
    if (slow) {
      if (!c.wait && slow[1].v < c.v0 - 0.8) {
        const l = [c.li + 1, c.li - 1].find((n) => n >= 0 && n < 3 && free(c, n));
        if (l != null && !(c.t.truck && l === 2)) {
          c.li = l;
          c.wait = 5;
        }
      }
      if (Math.abs(slow[1].uu - LANE[c.li]) < 2.2 || slow[0] < 7)
        go = Math.min(go, Math.max(0, slow[1].v + (slow[0] - 8) * 0.55));
    } else if (!c.wait && c.li > 0 && c.v0 < 25 && free(c, c.li - 1) && Math.random() < dt * 0.12) {
      c.li--;
      c.wait = 6;
    }
    c.v += Math.max(-9 * dt, Math.min(2.4 * dt, go - c.v));
    const du = Math.max(-1.3, Math.min(1.3, (LANE[c.li] - c.uu) * 0.9));
    c.uu += du * dt;
    c.yaw = du / Math.max(8, c.v);
    c.s = mod(c.s + c.v * dt);
    // out of sight means free to turn up again somewhere else
    if (d > 420 || d < -210) {
      const front = mine > c.v0 - 1 ? 1 : Math.random() < 0.4 ? 1 : -1,
        ns = mod(s + (front > 0 ? 330 + Math.random() * 70 : -150 - Math.random() * 40));
      if (!all.some((q) => q !== c && Math.abs(gap(q.s, ns)) < 24 && Math.abs(q.uu - LANE[c.li]) < 2)) {
        c.s = ns;
        c.v = c.v0;
        c.uu = LANE[c.li];
        c.off = !stays(c);
      }
    }
    seat(c, dt, c.s, c.uu);
    c.far = Math.abs(gap(c.s, s));
    c.g.visible = !c.off && d > -110 && d < 330;
    if (live && !c.off && c.far < 55 && !c.snd) c.snd = G.audio?.car(c.t.snd) || null;
    else if (c.snd && (c.off || c.far > 70 || !live)) {
      c.snd.stop();
      c.snd = null;
    }
    c.snd?.set(Math.max(4, c.far), 0, 12, 0.35);
  }
  for (const c of oncoming) {
    c.s = mod(c.s - c.v * dt);
    const d = gap(c.s, s);
    if (d < -120) {
      c.s = mod(s + 430 + Math.random() * 200);
      c.off = !stays(c);
    }
    seat(c, dt, c.s, c.uu, 1);
    c.far = Math.abs(gap(c.s, s));
    c.g.visible = !c.off && d > -60 && d < 330;
  }
  friend(dt, live, mine, free);
}
// Somebody you know, out on the loop. They come up behind you or flash going the other way, and ask if you fancy a drive.
// Saying nothing is a perfectly good answer
function friend(dt, live, mine, free) {
  if (taking) return;
  if (!pal) {
    const met =
      G.mode === 'meet' || crew.length ? [] : Object.keys(RIDE).filter((n) => n !== S().rider && S().met?.includes(n));
    if (!live || !met.length || t < palAt || mine < 12 || G.busy) return;
    const n = met[Math.floor(Math.random() * met.length)],
      onc = Math.random() < 0.45;
    pal = makeCar(RIDE[n], TYPES[RIDE[n]].cols[0]);
    Object.assign(pal, {
      pal: n,
      on: 0,
      st: onc ? 'onc' : 'come',
      v: onc ? 22 : mine + 5,
      uu: 0,
      li: u > -1 ? 0 : 1,
      s: mod(onc ? s + 300 : s - 95),
      lights: cone(),
    });
    pal.g.add(pal.lights);
    W.add(pal.g);
    if (!onc) {
      pal.on = 1;
      pal.uu = LANE[pal.li];
    }
    return;
  }
  const p = pal,
    d = gap(p.s, s),
    flash = t < (p.flash || 0);
  p.lights.visible = !flash || Math.floor(t * 7) % 2 === 0;
  if (p.st === 'onc') {
    // over on the other deck, going the other way
    p.s = mod(p.s - p.v * dt);
    seat(p, dt, p.s, p.uu, 1);
    p.g.visible = d > -60 && d < 330;
    if (!p.said && d < 110) {
      p.said = 1;
      p.flash = t + 2.2;
      G.audio?.horn?.();
      G.sub('', `${p.pal} flashes going the other way.`, 4);
    }
    if (d < -25) {
      p.st = 'ask';
      p.onc = 1;
      p.g.visible = false;
      card(true, p.pal, 'They can swing round.');
    }
    return;
  }
  if (p.st === 'ask') {
    if (t > p.until) return decline();
    if (p.onc) return;
  }
  if (p.st === 'wait') {
    // pulled over, waiting for you with the lights going
    p.flash = t + 1;
    seat(p, dt, p.s, p.uu);
    p.g.visible = d > -110 && d < 330;
    p.far = Math.abs(d);
    if (d < 40) {
      p.st = 'lead';
      p.li = 0;
      p.v = Math.max(8, mine);
      G.audio?.horn?.();
      G.sub(p.pal, 'There you are. Follow me!', 4);
      lead();
    }
    return;
  }
  const tgt = p.st === 'lead' ? 22 : p.st === 'off' ? 500 : 0;
  if (Math.abs(u - LANE[p.li]) < 2.9) {
    const l = [p.li + 1, p.li - 1, p.li + 2, p.li - 2].find((n) => n >= 0 && n < 3 && Math.abs(LANE[n] - u) > 2.6);
    if (l != null && !(Math.abs(d) < 6 && Math.abs(LANE[l] - p.uu) > Math.abs(u - p.uu))) p.li = l;
  }
  const ahead = traffic
    .filter((q) => !q.off)
    .map((q) => [gap(q.s, p.s) - (q.t.L + 4.5) / 2, q])
    .filter(([a, q]) => a > -3 && a < 26 && Math.abs(q.uu - p.uu) < 2.2)
    .sort((a, b) => a[0] - b[0])[0];
  let go = mine + Math.max(-7, Math.min(8, (tgt - d) * 0.45));
  if (ahead) {
    go = Math.min(go, Math.max(0, ahead[1].v + (ahead[0] - 6) * 0.6));
    const l = [p.li + 1, p.li - 1].find((n) => n >= 0 && n < 3 && free(p, n));
    if (l != null) p.li = l;
  }
  if (p.st === 'lead' && p.dest && gap(p.dest.s, p.s) < 170) {
    p.li = 0;
    if (!p.told) {
      p.told = 1;
      p.flash = t + 2;
      G.sub(p.pal, 'This one. Keep left!', 4.5);
    }
  }
  p.v += Math.max(-9 * dt, Math.min(5 * dt, go - p.v));
  const du = Math.max(-1.6, Math.min(1.6, (LANE[p.li] - p.uu) * 1.0));
  p.uu += du * dt;
  p.yaw = du / Math.max(8, p.v);
  p.s = mod(p.s + p.v * dt);
  seat(p, dt, p.s, p.uu);
  p.far = Math.abs(d);
  // gone down the ramp ahead of you, or off into the night
  p.g.visible = !(p.st === 'lead' && p.dest && gap(p.s, p.dest.s) > 0) && d > -110 && d < 330;
  if (p.st === 'lead') {
    if (p.dest && gap(s, p.dest.s) > 20) {
      G.sub(p.pal, 'No worries. Another night!', 4);
      return drop();
    }
    if (d < -400) p.s = mod(s - 90);
  } else if (p.st === 'off' && (d > 280 || d < -300)) return drop();
  else if (p.st === 'come') {
    if (d < -300) p.s = mod(s - 90);
    if (live && Math.abs(d) < 9) {
      p.st = 'ask';
      p.flash = t + 1.5;
      G.audio?.horn?.();
      G.sub(p.pal, WORDS[p.pal][0], 4.5);
      card(true, p.pal);
    }
  }
  if (live && p.far < 55 && !p.snd) p.snd = G.audio?.car(p.t.snd) || null;
  p.snd?.set(Math.max(4, p.far), 0, 0, 0.45);
}
const $ = (id) => document.getElementById(id);
function card(on, name, note = '') {
  if (on) {
    pal.until = t + 13;
    $('joinq').textContent = `Join ${name} for a drive?`;
    $('joinn').textContent = `${note} T or D-pad up says yes. Or just drive on.`.trim();
  }
  $('join').classList.toggle('on', !!on);
  $('join').inert = !on;
}
// where they are taking you: the next signed exit a comfortable way ahead
function lead() {
  pal.dest = EXITS.filter((q) => !q.hidden && q.jp && !shut(q) && gap(q.s, s) > 900).sort(
    (a, b) => gap(a.s, s) - gap(b.s, s),
  )[0];
  if (pal.dest) G.sub(pal.pal, `Come on, ${pal.dest.en}.`, 4.5);
}
function accept() {
  const p = pal;
  card(false);
  if (!p.onc) {
    p.st = 'lead';
    return lead();
  }
  // they came the other way: they wait at the next place to pull in, if there is one near enough
  const g = GAS.map((q) => [gap(q, s), q])
    .filter(([a]) => a > 200 && a < 3500)
    .sort((a, b) => a[0] - b[0])[0];
  p.on = 1;
  p.onc = 0;
  p.li = 0;
  if (g) {
    Object.assign(p, { st: 'wait', s: g[1], uu: -(RAIL + 3), v: 0, yaw: 0 });
    G.sub(p.pal, "I'll pull in at the next gas stop. Find me there.", 5);
  } else {
    Object.assign(p, { st: 'lead', s: mod(s - 70), uu: LANE[0], v: Math.max(12, car.vx + 5) });
    lead();
  }
}
function decline() {
  card(false);
  if (pal.onc) drop();
  else pal.st = 'off';
}
function drop() {
  card(false);
  if (!pal) return;
  pal.snd?.stop();
  W.remove(pal.g);
  pal = null;
  palAt = t + 150 + Math.random() * 90;
}
