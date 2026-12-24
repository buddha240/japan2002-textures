// A day out on the road to go and get something. The road is made up as you go: towns, rice fields, hills and tunnels, the sea.
// There are places to pull into all along it, none of them required. Nothing is timed. Every name is made up.
import { facades } from './facade.js';
import { booth } from './booth.js';
import { busWindow } from './watch.js';
import { skins } from './skins.js';
import { cockpit } from './cockpit.js';
import { THREE, uni, Batch, litMat, signMat, glows, rng, sodium, tuft } from './common.js';
import { picker, dawnDome, board, vendTex } from './land.js';
import { fir, leaves } from './green.js';
import { building } from './backdrop.js';
import { yard, emptyLot } from './yards.js';
import { cone } from './ride2.js';
import { makeCar, ownCar, TYPES } from './cars.js';
import { D, angle, step, puffs, marks, seatCar, swing, overlap, bump } from './drive.js';
import { tune, exhaust, turbo } from './parts.js';
import { burn, gauge } from './fuel.js';
import { air, dayOf } from './sky.js';
import { weather } from './weather.js';
import { railway, crossings } from './rail.js';
import { tollGate, tolls } from './toll.js';
import { makeTrain, viaduct, railed } from './bullet.js';
import { km } from './chart.js';
import { openMarket, itemName, METRES, towing, rig } from './market.js';
import { ROUTES, routeLen, routeSpec, minutes, nextPlace, roadSign } from './routes.js';
import { newTow, stranded, paid, TOW_METRES, TOW_ZONES } from './tow.js';
import { passProfile, profileAt, passStretch } from './pass.js';
import { shoreStretch, lighthouse } from './coast.js';
import { jizo, stoneLantern, wayside, scarecrow, greenhouse, straw } from './country.js';
import { makeLake, lakeStretch } from './lake.js';
import { makeAirport, airportStretch, makeFlights } from './airport.js';
import { VENUES } from './places.js';
import { noteDrive } from './mapnotes.js';
import { makePerson, extra } from './people.js';
import { hosting } from './pvc.js';
import { visit } from './stamps.js';
import { matsuriAt } from './matsuri.js';
import { story } from './story.js';
const V = new THREE.Vector3(),
  R3 = Math.PI / 180,
  LANE = 1.62,
  DS = 5,
  CH = 240;
let flashing = 0,
  film,
  G,
  W,
  sky,
  pick,
  t,
  car,
  road,
  s,
  u,
  camM,
  cam3,
  home,
  cur,
  drove,
  smoke,
  skid,
  oncoming,
  slow,
  behind,
  express,
  gate = crossings(),
  fees = tolls(),
  chunks,
  L = [],
  ready,
  asked,
  cruise,
  passed;
const S = () => G.save,
  T = () => G.save.trip;
// ---- the road itself: a list of points every few metres, never turning back on itself, so it can't cross
const KINDS = ['town', 'fields', 'hills', 'coast'];
const WALL = { narrow: 2.45, freeway: 3.6 };
const STOP = {
  konbini: ['コンビニ', 'Midnight Mart', 'コンビニ'],
  rest: ['道の駅', 'the rest area', '道の駅'],
  ramen: ['らーめん', 'a ramen shop', 'らーめん'],
  trucks: ['屋台', 'the food vans', '屋台村'],
  vends: ['自販機', 'a row of vending machines', '自販機'],
  taiyaki: ['たい焼き', 'a taiyaki stand', 'たい焼き'],
  teahouse: ['茶屋', 'a teahouse', '茶屋'],
  shrine: ['神社', 'a shrine', '神社'],
  overlook: ['展望台', 'a lookout', '展望台'],
  onsen: ['温泉', 'a hot spring', '温泉'],
  join: ['合流', 'the other road', '合流'],
  lighthouse: ['灯台', 'a lighthouse', '灯台'],
  lakeside: ['ボート乗り場', 'the boathouse', 'ボート'],
  lakeend: ['出口', 'the end of the lake road', '出口'],
  planes: ['飛行機', 'the plane spotting car park', '飛行機'],
  airdeck: ['展望デッキ', 'the viewing deck', '展望'],
  airend: ['出口', 'the end of the airport road', '出口'],
};
const DEST = {
  house: "the seller's house",
  park: 'the parking area',
  shop: "the seller's shop",
  ditch: 'the car in the ditch',
};
// what a side road is made of: its own stretches, and hairpins where it climbs
const spurSpec = (o, theme) => {
  let a = 0;
  return {
    zones: o.zones.map(([k, n], i) => ({ a, b: i === o.zones.length - 1 ? 1e9 : (a += n), k })),
    spur: 1,
    pass: o.hairpins ? theme || 'cedar' : undefined,
    shore: o.shore,
  };
};
export function makeRoad(seed, len, dest, spec, back) {
  const r = rng(seed * 2 + 11),
    N = Math.ceil((len + 900) / DS) + 2,
    x = new Float32Array(N),
    z = new Float32Array(N),
    h = new Float32Array(N);
  let zones = spec?.zones || [];
  let a = spec ? len + 900 : 0,
    last = '';
  while (a < len + 900) {
    let k = zones.length ? KINDS[Math.floor(r() * 4)] : 'town';
    if (k === last) k = KINDS[(KINDS.indexOf(k) + 1) % 4];
    last = k;
    const b = a + 1100 + r() * 1500;
    zones.push({ a, b, k });
    a = b;
  }
  let tunnels = zones
    .filter((q) => (q.k === 'hills' || q.k === 'mountain') && Math.min(q.b, len) - q.a > 1200)
    .map((q) => [q.a + 500, q.a + 500 + 160 + r() * 160]);
  let zone = (d) => zones.find((q) => d < q.b)?.k || 'town';
  const ph = [r() * 9, r() * 9, r() * 9];
  // the mountain roads can be passes: the heading follows a drawn profile, hairpins and all.
  // A pass starts clear of any side road in its stretch, and is never longer than three kilometres
  const passes = (spec?.pass ? zones.filter((q) => q.k === 'mountain') : []).map((q) => {
    const d0 = Math.max(q.a + 30, ...(spec.side || []).filter(([d]) => d > q.a && d < q.b).map(([d]) => d + 150)),
      shape = profileAt(passProfile(Math.min(Math.min(q.b, len) - 130 - d0, 3000), spec.spur ? 30 : 200));
    return { d0, d1: d0 + shape.total, base: null, shape, pins: shape.pins.map((p) => ({ d: d0 + p.m, dir: p.dir })) };
  });
  tunnels = tunnels.filter(([a2, b2]) => passes.every((p) => b2 < p.d0 - 120 || a2 > p.d1 + 120));
  let px = 0,
    pz = 0;
  for (let i = 0; i < N; i++) {
    const d = i * DS,
      zk = zone(d),
      wild = { hills: 1, coast: 0.7, mountain: 0.5, narrow: 0.5, freeway: 0.22 }[zk] ?? 0.35,
      w = Math.min(1, d / 300);
    h[i] = Math.max(
      -1.35,
      Math.min(
        1.35,
        w *
          (0.55 * Math.sin(d / 420 + ph[0]) +
            wild * 0.42 * Math.sin(d / 130 + ph[1]) +
            0.15 * Math.sin(d / 1100 + ph[2]) +
            (zk === 'mountain' ? 0.75 * Math.sin(d / 72) : 0)),
      ),
    );
    // a side road is never straight for long
    if (spec?.spur)
      h[i] =
        Math.min(d / 60, 1) *
        (0.55 * Math.sin(d / 55 + ph[0]) + 0.4 * Math.sin(d / 29 + ph[1]) + 0.35 * Math.sin(d / 170 + ph[2]));
    if (spec?.shore) h[i] *= 0.75;
    const turn = spec?.spur ? 0.11 : zk === 'mountain' ? 0.07 : 0.02;
    if (i > 1) h[i] = h[i - 1] + Math.max(-turn, Math.min(turn, h[i] - h[i - 1]));
    const pass = passes.find((p) => d >= p.d0 && d < p.d1);
    if (pass) {
      pass.base ??= h[i - 1];
      h[i] = pass.base + pass.shape.at(d - pass.d0) + (spec.spur ? 0.17 * Math.sin((d - pass.d0) / 24) : 0);
    }
    x[i] = px;
    z[i] = pz;
    px += Math.sin(h[i]) * DS;
    pz -= Math.cos(h[i]) * DS;
  }
  // the way home is the very same road, the other way round
  if (back) {
    const x0 = x.slice(),
      z0 = z.slice(),
      h0 = h.slice(),
      J = Math.round(len / DS);
    for (let i = 0; i < N; i++) {
      const j = J - i;
      if (j >= 0) {
        x[i] = x0[j];
        z[i] = z0[j];
        h[i] = h0[j] + Math.PI;
      } else {
        h[i] = h[i - 1];
        x[i] = x[i - 1] + Math.sin(h[i]) * DS;
        z[i] = z[i - 1] - Math.cos(h[i]) * DS;
      }
    }
    zones = zones
      .filter((q) => q.a < len)
      .map((q) => ({ a: len - Math.min(q.b, len), b: q.a === 0 ? 1e9 : len - q.a, k: q.k }))
      .reverse();
    tunnels = tunnels.map(([p, q]) => [len - q, len - p]).reverse();
    for (const pass of passes) {
      [pass.d0, pass.d1] = [len - pass.d1, len - pass.d0];
      pass.pins = pass.pins.map((p) => ({ d: len - p.d, dir: -p.dir })).reverse();
    }
    passes.reverse();
    zone = (d) => zones.find((q) => d < q.b)?.k || 'town';
  }
  const at = (d, off = 0) => {
    const f = Math.max(0, Math.min(N - 1.001, d / DS)),
      i = Math.floor(f),
      q = f - i,
      hh = h[i] + (h[i + 1] - h[i]) * q;
    return {
      x: x[i] + (x[i + 1] - x[i]) * q + Math.cos(hh) * off,
      z: z[i] + (z[i + 1] - z[i]) * q + Math.sin(hh) * off,
      h: hh,
    };
  };
  // places to pull in: a store early, a rest area about half way, and others between
  const stops = [];
  let d = 1100 + r() * 500;
  const half = len / 2;
  let rest = 0,
    others = ['ramen', 'trucks', 'vends', 'konbini', 'taiyaki']
      .map((k) => [r(), k])
      .sort()
      .map((q) => q[1]);
  let turn = 0;
  while (d < len - 900 && !spec?.spur) {
    let k = !stops.length ? 'konbini' : !rest && d > half - 900 ? 'rest' : others[turn++ % others.length];
    if (k === stops.at(-1)?.k) k = others[turn++ % others.length];
    if (k === 'rest') rest = 1;
    if (tunnels.some(([a2, b2]) => d > a2 - 120 && d < b2 + 120)) {
      d += 300;
      continue;
    }
    stops.push({ s: d, k });
    d += 1700 + r() * 900;
  }
  // a fixed road has its landmarks in fixed places: lookouts and teahouses in the mountains, side roads, a police check, lights in the built-up bits
  const zone0 = (d) => (spec ? spec.zones.find((q) => d < q.b).k : zone(d)),
    mirror = (d) => (back ? len - d : d);
  if (spec) {
    let n = 0;
    for (const q of stops) if (zone0(q.s) === 'mountain') q.k = n++ % 2 ? 'teahouse' : 'overlook';
    // the hot spring is always in the same place, with nothing else crowding it
    if (spec.onsen) {
      for (let i = stops.length - 1; i >= 0; i--) if (Math.abs(stops[i].s - spec.onsen) < 900) stops.splice(i, 1);
      stops.push({ s: spec.onsen, k: 'onsen' });
      stops.sort((p, q) => p.s - q.s);
      tunnels = tunnels.filter(([a2, b2]) => spec.onsen < a2 - 160 || spec.onsen > b2 + 160);
    }
    if (back) {
      for (const q of stops) q.s = len - q.s;
      stops.reverse();
    }
  }
  // on the pass the only place to pull in is the lookout on the straight at the bottom
  for (const pass of passes) {
    for (let i = stops.length - 1; i >= 0; i--)
      if (stops[i].s > pass.d0 - 60 && stops[i].s < pass.d1 + 60) stops.splice(i, 1);
    if (!spec.spur) stops.push({ s: back ? pass.d1 - 100 : pass.d0 + 100, k: 'overlook' });
    stops.sort((p, q) => p.s - q.s);
    // how far the pass reaches to either side of the way it heads, for the ridges
    const across = [];
    for (let d = pass.d0; d < pass.d1; d += 10) {
      const p = at(d);
      across.push(p.x * Math.cos(pass.base) + p.z * Math.sin(pass.base));
    }
    pass.lo = Math.min(...across);
    pass.hi = Math.max(...across);
  }
  const side = (spec?.side || []).map(([d2, name, k], i) => ({ d: mirror(d2), name, k, i })),
    check = spec && !back ? spec.check : 0,
    cross = [];
  if (spec?.side)
    for (let q = 450; q < len - 350; q += 800)
      if (
        ['town', 'narrow'].includes(zone(q)) &&
        !stops.some((z2) => Math.abs(z2.s - q) < 130) &&
        !side.some((z2) => Math.abs(z2.d - q) < 90)
      )
        cross.push(q);
  // on the fixed roads you pick up a ticket where the expressway starts and pay where it ends
  const toll = [];
  if (spec?.side)
    for (const q of spec.zones) {
      if (q.k !== 'freeway') continue;
      const a2 = mirror(q.a),
        b2 = mirror(q.b),
        lo = Math.min(a2, b2),
        hi = Math.max(a2, b2);
      for (const [d, kind] of [
        [lo + 160, 'ticket'],
        [hi - 200, 'pay'],
      ])
        if (!stops.some((z2) => Math.abs(z2.s - d) < 100) && !side.some((z2) => Math.abs(z2.d - d) < 60))
          toll.push({ d, kind });
    }
  // some of the crossroads are a level crossing instead
  const rail = cross.filter((q, i) => i % 3 === 1);
  stops.push({ s: len, k: dest, dest: 1 });
  return {
    len,
    seed,
    at,
    zones,
    zone,
    tunnels,
    // how built-up it is, 0 to 1. Town thins out over a few hundred metres and a few houses carry on
    // into the fields, so the country arrives gradually
    built: (d) => {
      const i = zones.findIndex((q) => d < q.b),
        z = zones[i],
        open = (q) => q && ['fields', 'hills', 'coast'].includes(q.k),
        town = z?.k === 'town';
      if (!z || (!town && !open(z))) return town ? 1 : 0;
      const edge = (q) => (town ? open(q) : q && (q.k === 'town' || q.k === 'freeway')),
        near = Math.min(edge(zones[i - 1]) ? d - z.a : 1e9, edge(zones[i + 1]) ? z.b - d : 1e9);
      return town ? 0.4 + 0.6 * Math.min(1, near / 450) : 0.45 * Math.max(0, 1 - near / 800);
    },
    // on the raised highway, how far it still is from open country (1 well inside the city, 0 at the edge)
    fade: (d, over = 800) => {
      const i = zones.findIndex((q) => d < q.b),
        z = zones[i];
      if (z?.k !== 'freeway') return 1;
      const open = (q) => q && ['fields', 'hills', 'coast'].includes(q.k);
      return Math.min(1, (open(zones[i - 1]) ? d - z.a : 1e9) / over, (open(zones[i + 1]) ? z.b - d : 1e9) / over);
    },
    // how close the big city still is (1 right beside it): the drives out to the far places leave from it
    city: (d) => (spec && !spec.spur ? Math.max(0, 1 - (back ? len - d : d) / 800) : 0),
    // high ground comes up and goes down gently at either end of its stretch, so no hillside ever stops in mid air
    rise: (d) => {
      const i = zones.findIndex((q) => d < q.b),
        z = zones[i];
      if (!z || tunnels.some(([x0, x1]) => d > x0 - 40 && d < x1 + 40)) return 1;
      const u = Math.min(1, Math.min(i > 0 ? d - z.a : 1e9, i < zones.length - 1 ? z.b - d : 1e9) / 220);
      return Math.max(0, u) ** 2 * (3 - 2 * Math.max(0, u));
    },
    stops,
    side,
    passes,
    theme: spec?.pass,
    shore: !!spec?.shore,
    inPass: (d) => passes.some((p) => d >= p.d0 && d < p.d1),
    check,
    cross,
    rail,
    toll,
    m: back ? -1 : 1,
    bend: (d) => (at(d + 8).h - at(d - 8).h) / 16,
  };
}
// ---- one stretch of it, built when you get near and thrown away behind you
let mats;
function materials() {
  const sign = (jp, en, bg, fg, w, h, style) => signMat(board(jp, en, bg, fg, w, h, style), 1.15);
  mats = {
    lit: litMat(),
    bulb: new THREE.SphereGeometry(0.17, 8, 6),
    green: sign('高速道路', 'EXPRESSWAY', '#0f5a2c', '#ffffff', 448, 130),
    teahouse: sign('茶屋', 'TEA', '#3a2410', '#ffe9b0', 320, 128, 'brush'),
    lakeside: sign('ボート乗り場', 'BOATHOUSE', '#14505a', '#fff6e0', 448, 128, 'brush'),
    lakeend: sign('みずうみ', 'ONCE ROUND', '#14345a', '#fff6e0', 384, 128, 'brush'),
    planes: sign('飛行機の見える丘', 'PLANE SPOTTING', '#14345a', '#fff6e0', 448, 128, 'brush'),
    airdeck: sign('潮風空港', 'SHIOKAZE AIRPORT', '#0b5a34', '#f4fbf4', 448, 128, 'brush'),
    airend: sign('潮風空港', 'ONCE ROUND', '#14345a', '#fff6e0', 384, 128, 'brush'),
    shrine: sign('神社', 'SHRINE', '#7a1410', '#fff0d0', 320, 128, 'brush'),
    lighthouse: sign('灯台', 'LIGHTHOUSE', '#14345a', '#fff6e0', 384, 128, 'brush'),
    onsen: sign('温泉 ♨', 'HOT SPRING', '#2a1c3a', '#fff0d0', 384, 128, 'brush'),
    konbini: sign('ミッドナイトマート', '24H', '#f1ead8', '#0f5a2c', 512, 110, 'pop'),
    rest: sign('道の駅', 'REST AREA', '#14508a', '#ffffff', 384, 128),
    ramen: sign('らーめん', 'RAMEN', '#b3201c', '#fff6e0', 384, 128, 'brush'),
    trucks: sign('屋台村', 'FOOD VANS', '#f1ead8', '#a4231b', 384, 128, 'pop'),
    vends: sign('自販機', 'DRINKS', '#14508a', '#ffffff', 256, 110),
    join: sign('合流', 'JOIN THE MAIN ROAD', '#0f5a2c', '#ffffff', 448, 128),
    taiyaki: sign('たい焼き', 'TAIYAKI', '#ffe9b0', '#7a1408', 384, 128, 'brush'),
    house: sign('お願いします', 'FOR SALE', '#f1ead8', '#1d2a44', 384, 128, 'pop'),
    park: sign('駐車場', 'PARKING', '#14508a', '#ffffff', 384, 128),
    shop: sign('中古パーツ', 'USED PARTS', '#14181f', '#ffcf3d', 448, 128, 'heavy'),
    tunnel: sign('トンネル', '', '#0f5a2c', '#ffffff', 256, 96),
    vend: ['#b3201c', '#1c4fa0', '#e8e6de'].map((c) => signMat(vendTex(c), 1.35)),
    towns: new Map(),
  };
}
const NAMES = ['白鳥', '風町', '松ヶ浜', '北沢', '赤石', '星野', '鶴岬', '大滝'];
function chunk(n) {
  const a = n * CH,
    b = Math.min(road.len + 600, a + CH),
    r = rng(road.seed * 31 + n * 977 + 5),
    q = new Batch(),
    group = new THREE.Group(),
    lamps = [],
    lights = [],
    far = [];
  const at = road.at,
    P = (d, off, y = 0) => {
      const p = at(d, off);
      return [p.x, y, p.z];
    };
  const strip = (d0, d1, u0, u1, y0, y1, col, e = 0) =>
    q.quad(P(d0, u0, y0), P(d1, u0, y0), P(d1, u1, y1), P(d0, u1, y1), col, e);
  // the same, painted: the colour tints a repeating picture
  const blocks = facades(),
    paint = skins(),
    face = (kind, d0, d1, u0, u1, y0, y1, col) => {
      const up = Math.hypot(u1 - u0, y1 - y0);
      paint.quad(
        kind,
        [P(d0, u0, y0), P(d1, u0, y0), P(d1, u1, y1), P(d0, u1, y1)],
        [
          [d0, 0],
          [d1, 0],
          [d1, up],
          [d0, up],
        ],
        col,
      );
    };
  const put = (d, off, f) => {
    const p = at(d, off);
    q.turn(p.x, 0, p.z, p.h, f);
    return p;
  };
  const plane = (m, w, h, d, off, y, face = 0) => {
    const p = at(d, off),
      me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    me.position.set(p.x, y, p.z);
    me.rotation.y = -(p.h - face);
    me.material.side = THREE.DoubleSide;
    group.add(me);
    return me;
  };
  // a distance sign: clear of the road, the rails and the pole line, on two legs that stop at its bottom edge
  const post = [0.3, 0.31, 0.33],
    distanceSign = (tex, d, w, h, y) => {
      const s = d + 18, // half way between two utility poles
        k = road.zone(s),
        side = k === 'mountain' ? -road.m : -1, // never into the cut face
        off = side * ((k === 'freeway' ? 6.8 : k === 'narrow' ? 3.4 : 4.6) + w / 2),
        foot = k === 'freeway' ? -7 : k === 'mountain' ? -6 : -1.8,
        top = y - h / 2 + 0.12;
      if (road.tunnels.some(([x0, x1]) => s >= x0 - 10 && s < x1 + 10)) return;
      plane(tex, w, h, s, off, y);
      put(s, off, (B) => {
        for (const x of [-w * 0.3, w * 0.3]) B.box(x, (foot + top) / 2, -0.09, 0.14, top - foot, 0.1, post);
      });
    };
  // leave the verge clear where one stands
  const signHere = (d) => {
    const u = d % (T()?.route ? 1200 : 2400);
    return u >= 10 && u <= 30;
  };
  const lamp = (d, off, y, c, range, size) => {
    const p = at(d, off);
    if (size) lamps.push({ p: [p.x, y, p.z], c, s: size });
    lights.push({ p: [p.x, y - 0.6, p.z], c: c.map((v) => v * 2.2), r: range });
  };
  const stops = road.stops.filter((z) => z.s > a - 60 && z.s < b + 60),
    atStop = (d, side) => stops.some((z) => side < 0 && Math.abs(d - z.s) < 46);
  // not where the road bends back round onto it
  const offRoad = (d, p, gap = 12) => {
    for (let s = d - 220; s <= d + 220; s += 8) {
      const o = at(s, 0);
      if ((o.x - p.x) ** 2 + (o.z - p.z) ** 2 < gap * gap) return false;
    }
    return true;
  };
  // its own dice, so nothing else along the road moves
  const backRows = (d, thin) => {
    const R = rng(road.seed * 17 + Math.round(d) * 13 + 1),
      across = road.cross.some((c) => Math.abs(c - d - 5) < 12) || road.side.some((c) => Math.abs(c.d - d - 5) < 12);
    const clear = (p) => offRoad(d, p);
    for (const m of [-1, 1]) {
      if (atStop(d, m)) continue;
      if (!across)
        for (const near of thin ? [18, 31] : [29, 42]) {
          if (R() > 0.82) {
            const s = d + 5,
              p = at(s, m * (near + 2)),
              front = at(s, 0);
            if (clear(p)) emptyLot(q, rng(road.seed + Math.round(d * 19 + near * m)), p.x, p.z, front.x, front.z);
            continue;
          }
          const off = m * (near + R() * 5),
            s = d + 2 + R() * 6,
            p = at(s, off),
            w = 6 + R() * 3,
            ht = 3 + R() * 3,
            col = [
              [0.34, 0.31, 0.26],
              [0.42, 0.4, 0.36],
              [0.18, 0.19, 0.22],
              [0.3, 0.2, 0.14],
            ][Math.floor(R() * 4)];
          if (!clear(p) || (!thin && rng(road.seed * 31 + Math.round(d) * 3 + near * m)() > road.built(d))) continue;
          paint.house(
            p,
            w,
            ht,
            7,
            col.map((v) => v * 1.3),
            [0.2, 0.23, 0.33],
          );
          const front = at(s, 0),
            R2 = rng(road.seed + Math.round(s * 7 + off)),
            size = building(q, R2, 'house', p.x, 0, p.z, front.x, front.z);
          yard(q, R2, p.x, p.z, front.x, front.z, { ...size, front: 4.5 + R2() * 2 });
        }
      for (let i = 0; i < 2; i++) {
        const p = at(d + R() * 10, m * ((thin ? 24 : 35) + R() * 30));
        if (R() < 0.6 && !across && clear(p)) leaves(q, p.x, 2.2, p.z, 1.6 + R() * 1.6, [0.05, 0.11, 0.04], R() * 6);
      }
      // the wooded rise at the back
      for (const [near, size] of [
        [68, 4],
        [82, 7],
      ]) {
        const p = at(d + R() * 8, m * (near + R() * 8)),
          w = size + R() * 3;
        if (clear(p)) leaves(q, p.x, w * 0.45, p.z, w, [0.03, 0.065, 0.035], R() * 6);
      }
    }
  };
  const E = 10;
  // the passes in this chunk, on the same ten metre steps as everything else
  const spans = road.passes.map((pass) => ({ pass, d0: Math.ceil(pass.d0 / E) * E, d1: Math.ceil(pass.d1 / E) * E }));
  for (const v of spans) {
    const d0 = Math.max(a, v.d0),
      d1 = Math.min(b, v.d1);
    if (d1 > d0)
      passStretch({
        road,
        pass: v.pass,
        q,
        paint,
        group,
        put,
        strip,
        P,
        lamp,
        sodium,
        d0,
        d1,
        atStop,
        r: rng(road.seed * 41 + n * 13 + 3),
      });
  }
  for (let d = a; d < b; d += E) {
    if (spans.some((v) => d >= v.d0 && d < v.d1)) continue;
    const e = d + E,
      k = road.zone(d),
      tun = road.tunnels.some(([x0, x1]) => d >= x0 && d < x1),
      shade = 0.94 + r() * 0.1,
      sh = (c) => c.map((v) => v * shade);
    if (road.lake) {
      strip(d, e, -4.1, 4.1, 0.012, 0.012, sh([0.06, 0.06, 0.066]));
      for (const o of [-3.35, 3.35]) strip(d, e, o - 0.07, o + 0.07, 0.02, 0.02, [0.55, 0.55, 0.52], 0.08);
      if ((d / E) % 2 === 0) strip(d, d + 6, -0.07, 0.07, 0.02, 0.02, [0.6, 0.45, 0.05], 0.08);
      (road.air ? airportStretch : lakeStretch)({ road, d, e, q, put, strip, P, lamp, sodium, group, atStop, r, sh });
      continue;
    }
    const thin = k === 'narrow',
      fast = k === 'freeway',
      half = thin ? 2.8 : fast ? 6.2 : 4.1;
    strip(d, e, -half, half, 0.012, 0.012, sh([0.06, 0.06, 0.066]));
    for (const o of fast ? [-5.6, 5.6] : thin ? [-2.5, 2.5] : [-3.35, 3.35])
      strip(d, e, o - 0.07, o + 0.07, 0.02, 0.02, [0.55, 0.55, 0.52], 0.08);
    if (!thin && (d / E) % 2 === 0) strip(d, d + 6, -0.07, 0.07, 0.02, 0.02, [0.6, 0.45, 0.05], 0.08);
    if (railed(k) && !tun) viaduct(q, road, P, d, e);
    const M = road.m,
      gap =
        atStop(d, -1) ||
        road.cross.some((c) => Math.abs(c - d - 5) < 9) ||
        road.side.some((c) => Math.abs(c.d - d - 5) < 9);
    if (k === 'town' || thin) {
      for (const m of [-1, 1]) {
        const b = thin ? 1 : road.built(d);
        strip(d, e, m * half, m * 40, 0, 0, sh([0.09 + 0.04 * b, 0.145 - 0.025 * b, 0.055 + 0.055 * b]));
        strip(d, e, m * 40, m * 90, 0, 0, [0.07, 0.09, 0.06]);
        if (thin && !(gap && m < 0) && !road.cross.some((c) => Math.abs(c - d - 5) < 9)) {
          face('stone', d, e, m * 3.15, m * 3.15, 0, 1.15, sh([0.75, 0.72, 0.66]));
          strip(d, e, m * 3.15, m * 3.45, 1.15, 1.15, [0.08, 0.09, 0.11]);
        }
      }
    } else if (fast) {
      for (const m of [-1, 1]) {
        if (!(m < 0 && atStop(d, -1))) {
          strip(d, e, m * 6.4, m * 6.4, 0, 1.05, [0.34, 0.34, 0.33]);
          strip(d, e, m * 6.4, m * 6.45, 1.05, 1.15, [0.9, 0.5, 0.06], 0.25);
          // near open country the ground comes up to meet the road and turns green
          const g = -7 * road.fade(d, 180),
            h = -7 * road.fade(e, 180),
            f = road.fade(d);
          strip(d, e, m * 6.45, m * 110, g, h, sh([0.07 - 0.035 * f, 0.11 - 0.073 * f, 0.05 - 0.005 * f]));
          const C = rng(road.seed * 47 + Math.round(d) * 3 + m);
          if (C() > f) {
            const p = at(d + C() * E, m * (12 + C() * 34)),
              w = 1.6 + C() * 2.4;
            leaves(q, p.x, g + w * 0.8, p.z, w, [0.035, 0.08, 0.035], C() * 6);
          }
        } else strip(d, e, m * 6.2, m * 26, 0, 0, sh([0.11, 0.11, 0.11]));
        if (r() < 0.3 * (0.15 + 0.85 * road.fade(d)) && !atStop(d, m)) {
          const w = 8 + r() * 9,
            ht = (10 + r() * 22) * (0.4 + 0.6 * road.fade(d));
          const o = at(d + 5, m * ((m > 0 ? 44 : 18) + r() * 36));
          blocks.tower(q, o.x, o.z, o.h, w, w, ht, -7, r, -m);
        }
      }
      if (d % 1300 < E && d > 300) {
        put(d, 0, (B) => {
          for (const x of [-6.6, 6.6]) B.box(x, 3.1, 0, 0.22, 6.2, 0.22, [0.3, 0.31, 0.33]);
          B.box(0, 6.2, 0, 13.4, 0.18, 0.18, [0.3, 0.31, 0.33]);
        });
        plane(mats.green, 5.4, 1.5, d - 0.2, -2.2, 5.3);
      }
    } else if (k === 'mountain') {
      const flat = atStop(d, M);
      if (flat) strip(d, e, M * 4.1, M * 40, 0, 0, sh([0.1, 0.1, 0.09]));
      else {
        strip(d, e, M * 4.1, M * 5.4, 0, 0, sh([0.11, 0.1, 0.08]));
        // the cut face: concrete frames for a stretch, then older stonework, the top edge level along each
        const u = road.rise(d),
          v = road.rise(e),
          top = (7.6 + Math.sin(d / 47) * 1.1) * u,
          next = (7.6 + Math.sin(e / 47) * 1.1) * v,
          kind = Math.floor(d / 260) % 2 ? 'stone' : 'lattice',
          tint = kind === 'stone' ? [0.5, 0.46, 0.4] : [0.55, 0.52, 0.46];
        paint.quad(
          kind,
          [P(d, M * 5.4, 0), P(e, M * 5.4, 0), P(e, M * 7.2, next), P(d, M * 7.2, top)],
          [
            [d, 0],
            [e, 0],
            [e, next + 0.2],
            [d, top + 0.2],
          ],
          tint,
        );
        paint.quad(
          'grass',
          [P(d, M * 7.2, top), P(e, M * 7.2, next), P(e, M * 15, 14 * v), P(d, M * 15, 14 * u)],
          [
            [d, 0],
            [e, 0],
            [e, 10],
            [d, 10],
          ],
          [0.075, 0.125, 0.058],
        );
        paint.quad(
          'grass',
          [P(d, M * 15, 14 * u), P(e, M * 15, 14 * v), P(e, M * 32, 18 * v), P(d, M * 32, 18 * u)],
          [
            [d, 0],
            [e, 0],
            [e, 17],
            [d, 17],
          ],
          [0.05, 0.092, 0.047],
        );
        strip(d, e, M * 5.4, M * 70, -0.08, -0.08, [0.07, 0.09, 0.06]); // ground under the slope
        paint.quad(
          'grass',
          [P(d, M * 32, 18 * u), P(e, M * 32, 18 * v), P(e, M * 70, 0), P(d, M * 70, 0)],
          [
            [d, 0],
            [e, 0],
            [e, 40],
            [d, 40],
          ],
          [0.04, 0.08, 0.045],
        );
      }
      // the next ridge, across the valley
      const crest = (s) => 4 + Math.sin(s / 71) * 5 + Math.sin(s / 29) * 2;
      if (offRoad(d, at(d, -M * 85), 45) && offRoad(e, at(e, -M * 85), 45))
        paint.quad(
          'grass',
          [P(d, -M * 62, -17), P(e, -M * 62, -17), P(e, -M * 105, crest(e)), P(d, -M * 105, crest(d))],
          [
            [d, 0],
            [e, 0],
            [e, 50],
            [d, 50],
          ],
          [0.04, 0.075, 0.05],
        );
      // the floor of the valley, and trees up the far side
      strip(d, e, -M * 40, -M * 63, -17 * road.rise(d), -17 * road.rise(e), [0.03, 0.06, 0.04]);
      {
        const R = rng(road.seed * 23 + Math.round(d) * 11 + 3);
        for (let i = 0; i < 2; i++) {
          const u = 0.15 + R() * 0.7,
            p = at(d + R() * E, -M * (62 + u * 43));
          if (offRoad(d, p, 45))
            fir(
              q,
              p.x,
              -17 + u * (crest(d) + 17) - 0.8,
              p.z,
              5 + R() * 4,
              2.2 + R(),
              [0.02, 0.045, 0.028],
              R() * 3,
              3,
              8,
            );
        }
      }
      const drop = atStop(d, -M) ? 30 : 5.4;
      strip(d, e, -M * 4.1, -M * drop, 0, 0, sh([0.12, 0.11, 0.08]));
      face('grass', d, e, -M * drop, -M * (drop + 12), 0, -13 * road.rise(d), [0.083, 0.133, 0.058]);
      strip(d, e, -M * (drop + 12), -M * (drop + 36), -13 * road.rise(d), -17 * road.rise(d), sh([0.022, 0.04, 0.03]));
    } else if (k === 'fields') {
      // ground with some grain to it, not a flat colour
      const turf = (u0, u1, col) =>
        paint.quad(
          'grass',
          [P(d, u0, -0.04), P(e, u0, -0.04), P(e, u1, -0.04), P(d, u1, -0.04)],
          [
            [d, u0],
            [e, u0],
            [e, u1],
            [d, u1],
          ],
          col.map((v) => v * 1.3),
        );
      for (const m of [-1, 1]) {
        strip(d, e, m * 4.1, m * 6, 0, 0, sh([0.14, 0.11, 0.07]));
        const wet = (Math.floor(d / 40) + (m > 0)) % 3 === 0;
        if (wet) strip(d, e - 0.8, m * 6, m * 34, -0.05, -0.05, sh([0.06, 0.11, 0.15]), -1);
        else turf(m * 6, m * 34, sh([0.1, 0.19, 0.06]));
        turf(m * 34.8, m * 90, sh(wet ? [0.11, 0.17, 0.06] : [0.15, 0.16, 0.05]));
        strip(e - 0.8, e, m * 6, m * 90, 0, 0, [0.12, 0.1, 0.06]);
      }
      for (const m of [-1, 1]) {
        const R = rng(road.seed * 19 + Math.round(d) * 7 + m + 2);
        for (let i = 0; i < 2; i++) {
          const p = at(d + R() * 10, m * (94 + R() * 22)),
            w = 3.5 + R() * 4;
          if (offRoad(d, p, 40)) leaves(q, p.x, w * 0.45, p.z, w, [0.03, 0.065, 0.035], R() * 6);
        }
      }
      // something to look at every few hundred metres, a different thing each time
      if (d % 130 < E) {
        const R = rng(road.seed * 41 + Math.round(d)),
          m = R() < 0.5 ? -1 : 1,
          pick = Math.floor(R() * 6),
          wet = (Math.floor(d / 40) + (m > 0)) % 3 === 0;
        if (!atStop(d, m) && !(m < 0 && (gap || signHere(d)))) {
          if (pick === 0) put(d + 5, m * 5.4, jizo);
          else if (pick === 1) {
            put(d + 5, m * 6.2, (B) => wayside(B, m));
            lamp(d + 5, m * 5.6, 1.2, sodium(0.35), 6, 0.8);
          } else if (pick === 2 && !wet) put(d + 5, m * (9 + R() * 8), scarecrow);
          else if (pick === 3 && !wet) put(d + 5, m * (13 + R() * 9), greenhouse);
          else if (pick === 4 && !wet) put(d + 5, m * (10 + R() * 8), (B) => straw(B, R));
          else put(d + 5, m * 5.5, (B) => stoneLantern(B));
        }
      }
    } else if (k === 'hills') {
      for (const m of [-1, 1]) {
        strip(d, e, m * 4.1, m * 9, 0, 0, sh([0.09, 0.09, 0.07]));
        if (!atStop(d, m)) {
          const u = road.rise(d),
            v = road.rise(e),
            hill = (u0, u1, y0, y1, col) =>
              paint.quad(
                'grass',
                [P(d, u0, y0 * u), P(e, u0, y0 * v), P(e, u1, y1 * v), P(d, u1, y1 * u)],
                [
                  [d, 0],
                  [e, 0],
                  [e, Math.hypot(u1 - u0, y1 - y0)],
                  [d, Math.hypot(u1 - u0, y1 - y0)],
                ],
                col,
              );
          strip(d, e, m * 9, m * 120, -0.08, -0.08, [0.07, 0.09, 0.06]); // ground under the hill
          if (d % 310 < E && m > 0) put(d + 4, m * 6.5, d % 620 < 310 ? jizo : (B) => wayside(B, m));
          hill(m * 9, m * 24, 0, 9, [0.083, 0.142, 0.058]);
          hill(m * 24, m * 90, 9, 26, [0.058, 0.108, 0.05]);
          hill(m * 90, m * 120, 26, 0, [0.04, 0.08, 0.045]); // and down the back of it
        } else strip(d, e, m * 9, m * 60, 0, 0, sh([0.09, 0.09, 0.07]));
      }
    } else {
      const land = atStop(d, M) ? 30 : 4.1;
      if (land > 5) strip(d, e, M * 4.1, M * 30, 0, 0, sh([0.11, 0.11, 0.08]));
      else {
        strip(d, e, M * 4.1, M * 12, 0, 0, sh([0.11, 0.11, 0.08]));
        strip(d, e, M * 12, M * 110, -0.08, -0.08, [0.07, 0.09, 0.06]);
        paint.quad(
          'grass',
          [P(d, M * 12, 0), P(e, M * 12, 0), P(e, M * 90, 22 * road.rise(e)), P(d, M * 90, 22 * road.rise(d))],
          [
            [d, 0],
            [e, 0],
            [e, 81],
            [d, 81],
          ],
          [0.083, 0.133, 0.058],
        );
      }
      const w = atStop(d, -M) ? 30 : 8;
      strip(d, e, -M * w, -M * 4.1, 0, 0, sh([0.17, 0.14, 0.1]));
      strip(d, e, -M * (w + 1), -M * w, -1.8, 0, [0.22, 0.22, 0.2]);
      strip(d, e, -M * 420, -M * (w + 1), -1.8, -1.8, sh([0.04, 0.1, 0.17]), -1);
    }
    if (road.shore && !tun) shoreStretch({ road, d, e, M, q, put, P, r, stopped: atStop, lamp, glow: sodium(0.8) });
    // rails where there is a drop or a wall, though never across a turn-in
    if (!tun && (k === 'hills' || k === 'coast' || k === 'mountain'))
      for (const m of k === 'hills' ? [-1, 1] : [-M])
        if (!(m < 0 && gap) && !atStop(d, m)) {
          strip(d, e, m * 4.5, m * 4.5, 0.45, 0.72, [0.5, 0.51, 0.52], 0.05);
          put(d, m * 4.55, (B) => B.box(0, 0.36, 0, 0.09, 0.72, 0.09, [0.3, 0.3, 0.32]));
        }
    if (tun) {
      for (const m of [-1, 1]) {
        strip(d, e, m * 5.0, m * 5.0, 0, 4.2, sh([0.24, 0.23, 0.2]));
        strip(d, e, m * 5.0, m * 2.4, 4.2, 5.6, sh([0.17, 0.16, 0.14]));
        strip(d, e, m * 4.97, m * 4.97, 0.7, 1.0, [0.6, 0.45, 0.1], 0.2);
      }
      strip(d, e, -2.4, 2.4, 5.6, 5.6, sh([0.13, 0.12, 0.11]));
      if (d % 20 < E)
        for (const m of [-1, 1]) {
          put(d, m * 4.6, (B) => B.box(0, 4.3, 0, 0.18, 0.1, 1.4, [1, 0.6, 0.12], 3.5));
          lamp(d, m * 4.3, 4.4, sodium(0.55), 9, 1.4);
        }
    }
    // a lit phone booth on a town corner now and then
    if (k === 'town' && !tun && d % 700 < E && d > 200 && !atStop(d, -1) && !gap && !signHere(d)) {
      const p = at(d + 4, -5.6);
      lights.push(booth(q, group, p.x, p.z, p.h - Math.PI / 2));
    }
    // things by the road
    if (k === 'town' || thin)
      for (const m of [-1, 1])
        if (r() < (thin ? 0.85 : 0.66 * road.built(d)) && !atStop(d, m) && !(m < 0 && (gap || signHere(d)))) {
          const w = 5 + r() * 3,
            ht = 3 + r() * 3.5,
            off = m * ((thin ? 4.0 : 8) + r() * (thin ? 1.2 : 9) + w / 2),
            col = [
              [0.34, 0.31, 0.26],
              [0.42, 0.4, 0.36],
              [0.18, 0.19, 0.22],
              [0.3, 0.2, 0.14],
            ][Math.floor(r() * 4)];
          // leaving (or nearing) the city: blocks of flats, lower and fewer the further out
          const city = thin ? 0 : road.city(d),
            C = rng(road.seed * 29 + Math.round(d) * 5 + m);
          if (C() < city * 0.85) {
            const tall = 7 + C() * 20 * city,
              wide = 7 + C() * 2;
            const o = at(d + 5, m * (15 + C() * 5));
            blocks.tower(q, o.x, o.z, o.h, 8, wide, tall, 0, C, -m);
            for (let j = 0; j < 3; j++) (r(), r());
            continue;
          }
          paint.house(
            at(d + 5, off),
            w,
            ht,
            7,
            col.map((v) => v * 1.3),
            [0.2, 0.23, 0.33],
          );
          const lat = m * Math.max(Math.abs(off), 9.2),
            p = at(d + 5, lat),
            front = at(d + 5, 0);
          // the same three throws the old windows took, so the road past here stays as you know it
          for (let j = 0; j < 3; j++) (r(), r());
          const R2 = rng(road.seed + Math.round(d * 11 + off)),
            size = building(q, R2, 'house', p.x, 0, p.z, front.x, front.z),
            open =
              !road.cross.some((c) => Math.abs(c - d - 5) < 12) && !road.side.some((c) => Math.abs(c.d - d - 5) < 12);
          yard(q, R2, p.x, p.z, front.x, front.z, {
            ...size,
            front: Math.min(6.5, Math.abs(lat) - size.d / 2 - 4.4),
            open,
            cars: group,
          });
        } else if (
          !atStop(d, m) &&
          !(m < 0 && (gap || signHere(d))) &&
          !road.cross.some((c) => Math.abs(c - d - 5) < 13) &&
          !road.side.some((c) => Math.abs(c.d - d - 5) < 13)
        ) {
          // no house on this plot: an overgrown lot or a little car park, so it isn't bare ground
          const p = at(d + 5, m * 11),
            front = at(d + 5, 0);
          // (towards the edge of town an empty plot is just grass and a few weeds)
          if (thin || rng(road.seed * 37 + Math.round(d) + m)() < road.built(d) * 1.2 - 0.2)
            emptyLot(q, rng(road.seed + Math.round(d * 13 + m)), p.x, p.z, front.x, front.z, group);
        }
    // behind the front row: two more rows of houses, gardens between, and a wooded rise, so there is no bare ground
    if ((k === 'town' || thin) && !tun) backRows(d, thin);
    // the last houses of town, strung out along the road
    if (k !== 'town' && !tun && (k === 'fields' || road.rise(d) < 0.12)) {
      const R = rng(road.seed * 43 + Math.round(d) * 3 + 5);
      for (const m of [-1, 1]) {
        const off = m * (13 + R() * 14),
          wet = k === 'fields' && (Math.floor(d / 40) + (m > 0)) % 3 === 0;
        if (R() >= road.built(d) || wet || atStop(d, m) || (m < 0 && (gap || signHere(d)))) continue;
        if (k === 'coast' && m === -M) continue;
        if (road.side.some((c) => Math.abs(c.d - d - 5) < 13) || road.cross.some((c) => Math.abs(c - d - 5) < 13))
          continue;
        const p = at(d + 5, off),
          front = at(d + 5, 0);
        paint.house(p, 6 + R() * 2, 3 + R() * 2, 6, [0.44, 0.38, 0.3], [0.22, 0.24, 0.32]);
        const R2 = rng(road.seed + Math.round(d * 5 + off)),
          size = building(q, R2, 'house', p.x, 0, p.z, front.x, front.z);
        yard(q, R2, p.x, p.z, front.x, front.z, { ...size, front: 5, cars: group });
      }
    }
    if (k === 'fields' && r() < 0.05) {
      const m = r() < 0.5 ? -1 : 1;
      if (!atStop(d, m)) {
        const off = m * ((m > 0 ? 40 : 30) + r() * 30);
        paint.house(at(d, off), 8, 3.2, 6, [0.4, 0.32, 0.23], [0.22, 0.24, 0.32]);
        const p = at(d, off),
          front = at(d, 0);
        const R2 = rng(road.seed + Math.round(d * 7)),
          size = building(q, R2, 'house', p.x, 0, p.z, front.x, front.z);
        yard(q, R2, p.x, p.z, front.x, front.z, { ...size, front: 6 });
      }
    }
    if (k === 'fields' && r() < 0.012)
      put(d, 9, (B) => {
        const red = [0.55, 0.08, 0.04];
        for (const x of [-1.4, 1.4]) B.box(x, 1.8, 0, 0.3, 3.6, 0.3, red);
        B.box(0, 3.55, 0, 4.2, 0.3, 0.4, red);
        B.box(0, 3.0, 0, 3.4, 0.2, 0.25, red);
      });
    if (k === 'hills' && !tun)
      for (let j = 0; j < 3; j++) {
        const m = r() < 0.5 ? -1 : 1,
          off = 8 + r() * 24;
        if (atStop(d, m)) continue;
        const p = at(d + r() * E, m * off),
          y = off > 9 ? Math.min(9, (off - 9) * 0.6) * road.rise(d) : 0;
        fir(q, p.x, y - 0.3, p.z, 6 + r() * 6, 2.0 + r() * 1.2, [0.028, 0.065, 0.032], r() * 3, 3, 8);
      }
    if (k === 'mountain' && !tun)
      for (let j = 0; j < 2; j++) {
        const off = 8 + r() * 30,
          p = at(d + r() * E, -M * off);
        if (!atStop(d, -M))
          fir(
            q,
            p.x,
            -Math.min(15, (off - 5.4) * 0.8) * road.rise(d) - 1,
            p.z,
            6 + r() * 6,
            2.0 + r(),
            [0.022, 0.05, 0.028],
            r() * 3,
            3,
            8,
          );
      }
    if ((k === 'fields' || k === 'town') && r() < 0.16) {
      const m = r() < 0.5 ? -1 : 1;
      if (!atStop(d, m) && !(m < 0 && signHere(d))) {
        const p = at(d, m * (k === 'town' ? 6 + r() : 50 + r() * 30));
        q.box(p.x, 1.0, p.z, 0.25, 2.0, 0.25, [0.08, 0.05, 0.03]);
        leaves(q, p.x, 2.8, p.z, 1.8 + r() * 1.4, [0.05, 0.11, 0.04], r() * 6);
      }
    }
    if (k === 'coast' && r() < 0.02)
      put(d, -M * (50 + r() * 40), (B) => {
        B.box(0, -1.2, 0, 2.2, 1.0, 6, [0.5, 0.5, 0.48]);
        B.box(0, -0.2, 0.8, 1.6, 1.0, 2, [0.4, 0.42, 0.45]);
        B.box(0, 0.6, 0.8, 0.2, 0.2, 0.2, [1.0, 0.7, 0.3], 3);
      });
    // so nowhere is bare: long grass on the verges, bushes, tree clumps and the odd farmhouse.
    // Its own dice, so nothing else along the road moves
    if (!tun && k !== 'freeway' && k !== 'mountain' && !road.lake) {
      const R = rng(road.seed * 23 + Math.round(d) * 11 + 3);
      for (const m of [-1, 1]) {
        // the sea side of a coast road stays open water
        const sea = k === 'coast' && m === -M;
        if (atStop(d, m)) continue;
        for (let i = 0; i < 6; i++) {
          const s = d + R() * E,
            p = at(s, m * (5.3 + R() * (k === 'hills' || sea ? 2.4 : k === 'narrow' ? 2 : 10)));
          if (offRoad(s, p, 5)) tuft(q, p.x, 0, p.z, 0.25 + R() * 0.35, R() * 6, [0.11, 0.19 + R() * 0.05, 0.065]);
        }
        if (sea || k === 'town' || k === 'narrow') continue;
        if (k === 'fields') {
          if (R() < 0.45) {
            const p = at(d + R() * E, m * (9 + R() * 24));
            if (offRoad(d, p)) leaves(q, p.x, 0.5, p.z, 0.7 + R() * 0.8, [0.05, 0.11, 0.04], R() * 6);
          }
          if (R() < 0.28) {
            const off = 42 + R() * 44;
            for (let i = 0; i < 3; i++) {
              const p = at(d + R() * 12, m * (off + R() * 8)),
                w = 1.8 + R() * 2.2;
              if (offRoad(d, p, 20)) leaves(q, p.x, w * 0.8, p.z, w, [0.035, 0.08, 0.035], R() * 6);
            }
          }
          if (R() < 0.16) {
            const off = m * (36 + R() * 34),
              p = at(d, off),
              w = 5 + R() * 3;
            if (offRoad(d, p, 25)) {
              paint.house(p, w, 2.8, 5, [0.42, 0.36, 0.28], [0.2, 0.22, 0.3]);
              put(d, off, (B) => B.box(-m * (w / 2 + 0.05), 1.4, 0, 0.05, 0.9, 1.1, [1.0, 0.75, 0.38], 0.9));
            }
          }
        } else {
          // up the hillside, or on the land side of the coast
          for (let i = 0; i < 2; i++) {
            const off = (k === 'coast' ? 7 : 10) + R() * 34,
              s = d + R() * E,
              p = at(s, m * off),
              y =
                k === 'coast'
                  ? Math.max(0, ((off - 12) / 78) * 22) * road.rise(d)
                  : Math.min(9, Math.max(0, off - 9) * 0.6) * road.rise(d);
            if (!offRoad(s, p, 7)) continue;
            if (R() < 0.5) leaves(q, p.x, y + 1.2, p.z, 1.2 + R() * 1.4, [0.04, 0.095, 0.04], R() * 6);
            else fir(q, p.x, y - 0.3, p.z, 4 + R() * 5, 1.5 + R(), [0.028, 0.065, 0.032], R() * 3, 3, 8);
          }
        }
      }
    }
    // poles and wires, and the lamps
    if (!tun && (k === 'town' || k === 'fields' || thin) && d % 40 < E) {
      if (!stops.some((z) => Math.abs(d - (z.s - 34)) < 9))
        put(d, -5.2, (B) => {
          B.box(0, 3.6, 0, 0.2, 7.2, 0.2, [0.42, 0.42, 0.4]);
          B.box(0, 6.8, 0, 1.6, 0.1, 0.1, [0.15, 0.1, 0.08]);
        });
      for (const x of [-0.7, 0.7]) q.beam(P(d, -5.2 + x, 6.85), P(d + 40, -5.2 + x, 6.85), 0.025, [0.02, 0.02, 0.02]);
    }
    if (
      !tun &&
      (k === 'mountain' || thin
        ? d % 190 < E
        : d % (k === 'town' || fast ? 40 : road.built(d) > 0.15 ? 60 : 110) < E) &&
      !thin
    ) {
      put(d, fast ? 6.9 : 5.3, (B) => {
        B.box(0, 3.0, 0, 0.14, 6.0, 0.14, [0.3, 0.31, 0.33]);
        B.box(-0.6, 5.95, 0, 1.3, 0.1, 0.14, [0.3, 0.31, 0.33]);
        B.box(-1.2, 5.88, 0, 0.42, 0.1, 0.24, [1, 0.46, 0.03], 5);
      });
      lamp(d, fast ? 5.7 : 4.1, 5.85, sodium(0.85), fast ? 12 : 9, 3.2);
    }
    if (!tun && thin && d % 60 < E) {
      put(d, -2.95, (B) => {
        B.box(0, 2.0, 0, 0.12, 4.0, 0.12, [0.3, 0.3, 0.3]);
        B.box(0.2, 4.0, 0, 0.3, 0.12, 0.2, [1, 0.6, 0.2], 4);
      });
      lamp(d, -2.6, 4.0, sodium(0.6), 8, 2.0);
    }
    // a sign now and then to say how far is left
    const rt = T()?.route;
    if (rt && d % 1200 < E && d > 100 && d < road.len - 300) {
      const back = T().leg === 'back',
        nx = nextPlace(rt, d, back || T().rev),
        v = VENUES[destOf(T())],
        goal = back ? ['自宅', 'Home', road.len - d] : [v.jp, v.name, road.len - d],
        key = `rd|${Math.floor(d / 1200)}`,
        rows = [nx ? [nx.jp, nx.en, nx.left] : goal, goal];
      if (!mats.towns.has(key))
        mats.towns.set(
          key,
          signMat(roadSign(fast, nx ? rows : [goal, ['あと少し', 'Nearly there', road.len - d]]), 1.0),
        );
      const sc = thin ? 0.75 : fast ? 1.8 : 1.35;
      distanceSign(mats.towns.get(key), d, 4.0 * sc, 2.0 * sc, thin ? 3.4 : fast ? 4.4 : 3.8);
    } else if (!rt && d % 2400 < E && d > 200 && d < road.len - 300) {
      const left = Math.round((road.len - d) / 1000),
        key = `${NAMES[(road.seed + Math.floor(d / 2400)) % NAMES.length]}|${left}`;
      if (!mats.towns.has(key)) {
        const [jp] = key.split('|');
        mats.towns.set(
          key,
          signMat(
            board(
              `${jp}  ${left}km`,
              `${T()?.leg === 'back' ? 'HOME' : (T()?.l?.town[1] || VENUES[destOf(T())]?.name || '').toUpperCase()}  ${left} km`,
              '#14508a',
              '#ffffff',
              448,
              160,
            ),
            1.0,
          ),
        );
      }
      distanceSign(mats.towns.get(key), d, 4.2, 1.5, 3.4);
    }
  }
  // the mountain the tunnel goes through: a face round each mouth, and the hill carried on over the top
  for (const [x0, x1] of road.tunnels) {
    const M = road.m,
      high = road.zone(x0) === 'mountain',
      // [how far across (+ is the cut side), how high]
      top = high
        ? [
            [-28, -15],
            [-18, -1],
            [-10, 8],
            [-5, 11],
            [0, 12],
            [5, 13],
            [7.2, 14],
            [15, 14],
          ]
        : [
            [-24, 9],
            [-9, 11.5],
            [-5, 12.5],
            [0, 13.5],
            [5, 12.5],
            [9, 11.5],
            [24, 9],
          ],
      foot = (u) => (high && u < -5.4 ? Math.max(-17, (-u - 5.4) * -1.08) : 0),
      grass = [0.06, 0.11, 0.05];
    for (let s = Math.max(x0, a); s < Math.min(x1, b); s = Math.min(s + E, x1)) {
      const t = Math.min(s + E, x1);
      for (let i = 1; i < top.length; i++) {
        const [u0, y0] = top[i - 1],
          [u1, y1] = top[i];
        paint.quad(
          'grass',
          [P(s, M * u0, y0), P(t, M * u0, y0), P(t, M * u1, y1), P(s, M * u1, y1)],
          [
            [s, u0],
            [t, u0],
            [t, u1],
            [s, u1],
          ],
          grass,
        );
      }
      const p = at(s + r() * 8, M * (r() * 30 - 16));
      if (r() < 0.7) fir(q, p.x, high ? 9 : 11, p.z, 4 + r() * 4, 1.6 + r(), [0.025, 0.055, 0.03], r() * 3, 3, 8);
    }
    for (const [s, face] of [
      [x0, x0 + 0.5],
      [x1, x1 - 0.2],
    ]) {
      if (s < a || s >= b) continue;
      const cuts = [...new Set([...top.map((c) => c[0]), -17.4, -10, -5.4, -5, 5, 5.4, 10])]
        .filter((u) => u >= top[0][0] && u <= top[top.length - 1][0])
        .sort((p, q) => p - q);
      const roof = (u) => {
        const i = Math.max(
            1,
            top.findIndex((c) => c[0] >= u),
          ),
          [u0, y0] = top[i - 1],
          [u1, y1] = top[i];
        return y0 + ((u - u0) / (u1 - u0)) * (y1 - y0);
      };
      for (let i = 1; i < cuts.length; i++) {
        const u0 = cuts[i - 1],
          u1 = cuts[i],
          hole = u0 >= -5 && u1 <= 5,
          y0 = hole ? 5.5 : foot(u0),
          y1 = hole ? 5.5 : foot(u1),
          panel = (kind, a0, a1, b0, b1, col) =>
            paint.quad(
              kind,
              [P(face, M * u0, a0), P(face, M * u1, a1), P(face, M * u1, b1), P(face, M * u0, b0)],
              [
                [u0, a0],
                [u1, a1],
                [u1, b1],
                [u0, b0],
              ],
              col,
            );
        // concrete and stone round the mouth, the green hillside above and beyond it
        const near = u0 >= -10 && u1 <= 10,
          h0 = near ? Math.min(roof(u0), 8) : y0,
          h1 = near ? Math.min(roof(u1), 8) : y1;
        if (near) panel('stone', y0, y1, h0, h1, [0.34, 0.33, 0.29]);
        panel('grass', h0, h1, roof(u0), roof(u1), grass);
      }
    }
  }
  for (const [x0] of road.tunnels)
    if (x0 >= a && x0 < b) {
      put(x0, 0, (B) => {
        for (const x of [-6, 6]) B.box(x, 3.2, 0.3, 2.0, 6.4, 0.8, [0.2, 0.19, 0.17]);
        B.box(0, 6.4, 0.3, 14, 1.8, 0.8, [0.2, 0.19, 0.17]);
      });
      plane(mats.tunnel, 3, 1.1, x0 - 0.3, 0, 6.4);
    }
  // crossroads with a light, and people waiting at it
  const junctions = [],
    gates = [],
    booths = [];
  for (const c of road.toll)
    if (c.d >= a && c.d < b) {
      booths.push(tollGate({ group, at, d: c.d, booth: -3.9, from: -6, to: 6, kind: c.kind }));
      lamp(c.d, -1.5, 4.9, [1.0, 0.92, 0.75], 10, 0);
    }
  for (const c of road.rail)
    if (c >= a && c < b) gates.push(railway({ q, group, at, put, strip, c, lamp, bulb: mats.bulb }));
  for (const c of road.cross.filter((d) => !road.rail.includes(d)))
    if (c >= a && c < b) {
      const x0 = 3.0;
      strip(c - 4, c + 4, -40, -x0, 0.016, 0.016, [0.062, 0.062, 0.068]);
      strip(c - 4, c + 4, x0, 40, 0.016, 0.016, [0.062, 0.062, 0.068]);
      strip(c - 6.4, c - 5.9, -x0, 0, 0.022, 0.022, [0.6, 0.6, 0.57], 0.08);
      strip(c + 5.9, c + 6.4, 0, x0, 0.022, 0.022, [0.6, 0.6, 0.57], 0.08);
      const red = [],
        green = [];
      for (const [d2, off] of [
        [c + 5, -4.3],
        [c - 5, 4.3],
      ]) {
        put(d2, off, (B) => {
          B.box(0, 2.6, 0, 0.14, 5.2, 0.14, [0.3, 0.31, 0.33]);
          B.box(0, 5.2, 0, 1.3, 0.46, 0.3, [0.05, 0.05, 0.06]);
        });
        for (const [dx, col, list] of [
          [0.36, '#ff3020', red],
          [-0.36, '#20ff90', green],
        ]) {
          const p = at(d2, off + dx),
            me = new THREE.Mesh(mats.bulb, new THREE.MeshBasicMaterial({ color: col, fog: false }));
          me.position.set(
            p.x - Math.sin(p.h) * (d2 > c ? -0.18 : 0.18),
            5.2,
            p.z + Math.cos(p.h) * (d2 > c ? -0.18 : 0.18),
          );
          group.add(me);
          list.push(me);
        }
      }
      const cars2 = [
        [9, c + 1.7],
        [-9, c - 1.7],
      ].map(([off, d2], i) => {
        const n2 = ['ktruck', 'sedan', 'ktruck', 'kei'][Math.floor(r() * 4)],
          p = at(d2, off),
          m = makeCar(n2, TYPES[n2].cols[i % TYPES[n2].cols.length]);
        m.g.position.set(p.x, 0, p.z);
        m.g.rotation.y = -(p.h + (off > 0 ? -Math.PI / 2 : Math.PI / 2));
        for (const o of m.shine) o.visible = false;
        group.add(m.g);
        return m;
      });
      junctions.push({ d: c, red, green, goer: cars2[0] });
    }
  for (const v of road.side)
    if (v.d >= a && v.d < b) {
      strip(v.d - 3, v.d + 3, -44, -4, 0.018, 0.018, [0.07, 0.066, 0.062]);
      const key = `side|${v.name}`;
      if (!mats.towns.has(key))
        mats.towns.set(
          key,
          signMat(board('わき道', v.name.replace('the ', '').toUpperCase(), '#5a3d1e', '#f6ecd4', 448, 150), 1.1),
        );
      plane(mats.towns.get(key), 3.6, 1.25, v.d - 9, -6.2, 2.6);
      put(v.d - 9, -6.2, (B) => B.box(0, 1.0, 0.06, 0.14, 2.0, 0.1, [0.2, 0.13, 0.07]));
    }
  if (road.check >= a && road.check < b) {
    const p = at(road.check + 4, -6.2),
      c = makeCar('sedan', [0.03, 0.03, 0.035]);
    c.g.position.set(p.x, 0, p.z);
    c.g.rotation.y = -p.h;
    group.add(c.g);
    put(road.check + 4, -6.2, (B) => {
      B.box(-0.3, 1.55, 0, 0.3, 0.14, 0.36, [1.0, 0.05, 0.03], 5);
      B.box(0.3, 1.55, 0, 0.3, 0.14, 0.36, [1.0, 0.05, 0.03], 5);
    });
    lamp(road.check + 4, -6.2, 2.2, [1.0, 0.1, 0.05], 9, 2.2);
    const o = makePerson({
        ...extra(4),
        smoke: 0,
        pose: 'stand',
        name: 'Officer',
        hair: 'cap',
        cap: [0.04, 0.06, 0.14],
        top: [0.05, 0.07, 0.16],
        leg: [0.04, 0.05, 0.1],
      }),
      p2 = at(road.check + 1, -4.4);
    o.at(p2.x, p2.z, p2.h + Math.PI / 2, 'stand').step(0.016, 0, null);
    group.add(o.g);
    for (const dz of [-6, -3, 9])
      put(road.check + dz, -3.9, (B) => {
        B.box(0, 0.3, 0, 0.14, 0.6, 0.14, [0.9, 0.3, 0.02], 0.8);
        B.box(0, 0.03, 0, 0.4, 0.06, 0.4, [0.05, 0.05, 0.05]);
      });
  }
  for (const z2 of road.zones)
    if (z2.k === 'mountain') {
      const g0 = Math.max(30, z2.a) + 12;
      if (g0 >= a && g0 < b) {
        const or = [0.95, 0.34, 0.02];
        for (const m of [-1, 1])
          put(g0, m * 4.8, (B) => {
            B.box(0, 1.5, 0, 0.36, 3.0, 0.36, or, 0.35);
            B.box(0, 3.1, 0, 0.5, 0.2, 0.5, [0.1, 0.1, 0.1]);
          });
        put(g0, 3.4, (B) => B.box(0.3, 3.3, 0, 0.18, 2.6, 0.16, or, 0.35));
        if (!mats.towns.has('stop'))
          mats.towns.set('stop', signMat(board('止まれ', 'MOUNTAIN ROAD', '#c2140c', '#ffffff', 256, 190), 1.1));
        plane(mats.towns.get('stop'), 1.5, 1.1, g0 - 0.3, -5.9, 2.2);
        put(g0 - 0.3, -5.9, (B) => B.box(0, 0.9, -0.09, 0.1, 1.8, 0.08, [0.3, 0.31, 0.33]));
      }
    }
  // places to pull into, on the left
  for (const z of stops)
    if (z.s >= a && z.s < b && z.k !== 'ditch') {
      const k = z.k;
      // a way through just runs into the other road: a sign, and no yard
      if (k === 'join') {
        plane(mats.join, 4.4, 1.3, z.s - 20, -6.8, 3.2);
        put(z.s - 20, -6.8, (B) => {
          for (const x of [-1.5, 1.5]) B.box(x, 1.3, -0.09, 0.14, 2.6, 0.1, [0.3, 0.31, 0.33]);
        });
        continue;
      }
      for (let d = -38; d < 38; d += 7.6) strip(z.s + d, z.s + d + 7.6, -24, -4.1, 0.008, 0.008, [0.085, 0.085, 0.09]);
      for (let d = -15; d <= 15; d += 3.2)
        strip(z.s + d, z.s + d + 0.1, -13, -8.5, 0.018, 0.018, [0.6, 0.6, 0.57], 0.05);
      if (k === 'track' && !mats.towns.has(`track|${T()?.route}`)) {
        const v = VENUES[destOf(T())];
        mats.towns.set(
          `track|${T()?.route}`,
          signMat(board(v.jp, v.name.toUpperCase(), '#a4231b', '#fff6e0', 448, 140), 1.15),
        );
      }
      const face = k === 'track' ? mats.towns.get(`track|${T()?.route}`) : mats[k];
      plane(face, 4.4, 1.3, z.s - 34, -6.8, 3.2);
      put(z.s - 34, -6.8, (B) => {
        for (const x of [-1.5, 1.5]) B.box(x, 1.3, -0.09, 0.14, 2.6, 0.1, [0.3, 0.31, 0.33]);
      });
      if (k !== 'overlook') plane(face, 8, 2.0, z.s, -17.9, 4.3, Math.PI / 2);
      const house = (w, dp, ht, col, roof) => {
        paint.house(
          at(z.s, -21.5),
          w,
          ht,
          dp,
          col.map((v) => v * 1.3),
          roof.map((v) => v * 2.8),
        );
        put(z.s, -21.5, (B) => B.box(0, ht / 2, 0, w, ht, dp, col));
      };
      if (k === 'onsen') {
        house(7, 13, 3.4, [0.17, 0.1, 0.055], [0.05, 0.055, 0.075]);
        put(z.s, -17.95, (B) => {
          B.box(0, 1.25, 0, 0.05, 1.7, 4.4, [1.0, 0.7, 0.36], 1.0);
          for (let d = -1.65; d <= 1.7; d += 1.1)
            B.box(0.06, 1.95, d, 0.03, 0.8, 1.0, d < 0 ? [0.04, 0.06, 0.3] : [0.45, 0.04, 0.06], 0.25);
          for (const d of [-4.6, 4.6]) B.box(0.4, 2.1, d, 0.36, 0.55, 0.36, [0.95, 0.45, 0.12], 1.9);
          for (let d = 7; d <= 14; d += 0.5) B.box(-0.4, 0.9, d, 0.1, 1.8, 0.4, [0.3, 0.22, 0.08]);
          // steam going up from behind the fence
          for (let i = 0; i < 14; i++)
            B.box(-2.2 - r() * 2, 1.9 + r() * 2.6, 7.5 + r() * 6, 0.2, 0.2 + r() * 0.4, 0.3, [0.5, 0.52, 0.56], 0.35);
        });
        lamp(z.s, -15.5, 2.6, [1.0, 0.62, 0.28], 12, 1.4);
      } else if (k === 'teahouse') {
        house(6, 9, 3.0, [0.2, 0.12, 0.06], [0.06, 0.06, 0.07]);
        put(z.s, -18.45, (B) => {
          B.box(0, 1.3, 0, 0.05, 1.4, 5, [0.9, 0.62, 0.32], 0.9);
          for (const d of [-3.6, 3.6]) B.box(0.4, 2.2, d, 0.34, 0.5, 0.34, [0.9, 0.12, 0.05], 1.8);
          B.box(1.4, 0.4, -2, 0.7, 0.1, 2, [0.5, 0.06, 0.04]);
        });
      } else if (k === 'shrine') {
        const red = [0.55, 0.06, 0.03];
        put(z.s, -16.5, (B) => {
          for (const d of [-1.7, 1.7]) B.box(0, 1.7, d, 0.26, 3.4, 0.26, red, 0.25);
          B.box(0, 2.8, 0, 0.18, 0.18, 3.8, red, 0.25);
          B.box(0, 3.45, 0, 0.36, 0.24, 4.6, red, 0.25);
          for (const d of [-3.6, 3.6]) {
            B.box(0, 0.5, d, 0.24, 1.0, 0.24, [0.24, 0.24, 0.23]);
            B.box(0, 1.2, d, 0.42, 0.36, 0.42, [1.0, 0.7, 0.3], 1.6);
          }
        });
        house(4, 5, 2.6, [0.19, 0.1, 0.045], [0.05, 0.07, 0.07]);
        put(z.s, -19.45, (B) => B.box(0, 1.2, 0, 0.05, 1.5, 1.6, [0.9, 0.6, 0.28], 0.8));
        lamp(z.s, -15.5, 2.6, [1.0, 0.62, 0.28], 10, 1.4);
      } else if (k === 'lighthouse') {
        put(z.s + 12, -27, lighthouse);
        lamp(z.s + 12, -25, 6, [1.0, 0.92, 0.7], 22, 1.6);
        put(z.s, -20, (B) => {
          for (let d = -14; d <= 8; d += 1.6) B.box(0, 0.4, d, 0.5, 0.8, 1.5, [0.34, 0.34, 0.32]);
        });
      } else if (k === 'overlook') {
        put(z.s, -20, (B) => {
          for (let d = -12; d <= 12; d += 2) B.box(0, 0.55, d, 0.12, 1.1, 0.12, [0.28, 0.2, 0.12]);
          B.box(0, 1.1, 0, 0.1, 0.09, 24, [0.28, 0.2, 0.12]);
          B.box(2.2, 0.45, -5, 0.6, 0.1, 2, [0.28, 0.2, 0.12]);
        });
        plane(mats.vend[1], 1.1, 1.85, z.s + 7, -17.6, 0.95, Math.PI / 2);
        put(z.s + 7, -18.05, (B) => B.box(0, 0.95, 0, 0.8, 1.9, 1.15, [0.25, 0.25, 0.27]));
      } else if (k === 'track') {
        put(z.s, -17.9, (B) => {
          for (const d of [-4.6, 4.6]) B.box(0, 2.6, d, 0.3, 5.2, 0.3, [0.3, 0.31, 0.33]);
          for (let d = -12; d <= 12; d += 1.6)
            B.box(0.1, 0.45, d, 0.3, 0.9, 1.4, Math.round(d / 1.6) % 2 ? [0.6, 0.05, 0.04] : [0.66, 0.66, 0.62], 0.15);
        });
        // a pipe night shows at the gate: banner, cones, a few friends waving you in
        const on = meeting(T());
        if (on) {
          if (!mats.towns.has(on))
            mats.towns.set(
              on,
              signMat(
                on === 'fest'
                  ? board('ドリフト祭り', 'DRIFT MATSURI', '#a4231b', '#fff6e0', 448, 140)
                  : board('塩ビナイト', 'PIPE NIGHT TONIGHT', '#e8e2d0', '#a4231b', 448, 140),
                1.0,
              ),
            );
          plane(mats.towns.get(on), 5.2, 1.6, z.s - 11, -5.6, 3.3);
          put(z.s - 11, -5.6, (B) => {
            for (const x of [-2.4, 2.4]) B.box(x, 1.7, -0.09, 0.14, 3.4, 0.1, [0.3, 0.31, 0.33]);
          });
          for (let d = -14; d <= 8; d += 2.2)
            put(z.s + d, -4.5, (B) => {
              B.box(0, 0.3, 0, 0.16, 0.6, 0.16, [0.9, 0.3, 0.02], 0.8);
              B.box(0, 0.03, 0, 0.4, 0.06, 0.4, [0.05, 0.05, 0.05]);
              B.box(0, 0.4, 0, 0.18, 0.08, 0.18, [0.8, 0.8, 0.76], 0.6);
            });
          for (const [d, off, pose, who] of [
            [-7, -7.4, 'can', 1],
            [-5.5, -7.9, 'hips', 2],
            [1, -7.2, 'crossed', 5],
          ]) {
            const m = makePerson({ ...extra(who), smoke: 0 }),
              p = at(z.s + d, off);
            m.at(p.x, p.z, p.h + Math.PI / 2, pose).step(0.016, 0, null);
            group.add(m.g);
          }
          lamp(z.s - 6, -6.5, 3.4, [1.0, 0.82, 0.5], 14, 1.5);
        }
      } else if (k === 'konbini') {
        house(7, 16, 3.4, [0.62, 0.62, 0.58], [0.2, 0.2, 0.22]);
        put(z.s, -17.95, (B) => {
          B.box(0, 1.4, 0, 0.05, 2.2, 13, [0.75, 0.92, 1.0], 1.5);
          for (let d = -6; d <= 6; d += 3) B.box(0.05, 1.4, d, 0.05, 2.4, 0.14, [0.1, 0.1, 0.12]);
          B.box(0.05, 3.0, 0, 0.1, 0.35, 16, [0.05, 0.45, 0.18], 0.8);
        });
      } else if (k === 'rest') {
        house(8, 24, 4.2, [0.3, 0.2, 0.11], [0.1, 0.12, 0.17]);
        put(z.s, -17.4, (B) => {
          for (let d = -10; d <= 10; d += 4) B.box(0, 1.5, d, 0.05, 1.8, 2.6, [1.0, 0.8, 0.45], 0.9);
        });
      } else if (k === 'ramen' || k === 'taiyaki') {
        house(6, k === 'ramen' ? 9 : 5, 3.0, [0.3, 0.18, 0.1], [0.06, 0.06, 0.07]);
        put(z.s, -18.45, (B) => {
          B.box(0, 1.35, 0, 0.05, 1.3, 4, [0.95, 0.66, 0.3], 1.1);
          for (let d = -2; d <= 2; d += 1) B.box(0.05, 1.9, d, 0.03, 0.6, 0.9, [0.55, 0.05, 0.04], 0.2);
          for (const d of [-3, 3]) B.box(0.4, 2.0, d, 0.3, 0.4, 0.3, [0.9, 0.12, 0.05], 1.8);
        });
      } else if (k === 'trucks')
        for (const d of [-9, 2])
          put(z.s + d, -17, (B) => {
            B.box(0, 0.9, 0, 1.6, 1.3, 3.6, d < 0 ? [0.7, 0.45, 0.03] : [0.6, 0.59, 0.55]);
            B.box(0, 2.3, 0, 1.9, 0.14, 2.6, [0.55, 0.05, 0.04]);
            B.box(0.82, 1.5, 0.2, 0.05, 0.7, 1.8, [1.0, 0.75, 0.4], 1.1);
            for (const x of [-0.8, 0.8])
              for (const zz of [-1.2, 1.2]) B.box(x, 0.3, zz, 0.2, 0.6, 0.6, [0.02, 0.02, 0.02]);
          });
      else if (k === 'vends') {
        put(z.s, -18, (B) => B.box(-0.45, 2.3, 0, 1.6, 0.15, 7, [0.2, 0.2, 0.22]));
        [-2.4, 0, 2.4].forEach((d, i) => {
          plane(mats.vend[i], 1.1, 1.85, z.s + d, -17.6, 0.95, Math.PI / 2);
          put(z.s + d, -18.05, (B) => B.box(0, 0.95, 0, 0.8, 1.9, 1.15, [0.25, 0.25, 0.27]));
        });
      } else if (k === 'house') {
        house(7, 11, 3.2, [0.36, 0.32, 0.25], [0.07, 0.08, 0.12]);
        put(z.s, -17.9, (B) => {
          B.box(0, 1.1, 0, 0.05, 2.0, 1.2, [0.25, 0.16, 0.08]);
          for (const d of [-3.5, 3.5]) B.box(0, 1.5, d, 0.05, 1.0, 2.0, [1.0, 0.78, 0.42], 0.8);
        });
      } else if (k === 'shop') {
        house(8, 15, 4.2, [0.3, 0.31, 0.33], [0.08, 0.08, 0.09]);
        put(z.s, -17.4, (B) => {
          B.box(0, 1.5, -2, 0.05, 2.8, 5, [0.9, 0.95, 1.0], 0.7);
          for (let i = 0; i < 4; i++) B.box(0.5, 0.11 + i * 0.22, 5, 0.6, 0.2, 0.6, [0.02, 0.02, 0.02]);
        });
      }
      if (k === 'konbini' || k === 'rest') {
        const p = at(z.s - 15, -9);
        lights.push(booth(q, group, p.x, p.z, p.h - Math.PI / 2));
      }
      const n2 =
          k === 'park' ? 'wagon' : k === 'house' ? 'kei' : ['sedan', 'kei', 'ktruck', 'ktruck'][Math.floor(r() * 4)],
        p = at(z.s + 11, -11),
        c = makeCar(n2, TYPES[n2].cols[0], true);
      c.g.position.set(p.x, 0, p.z);
      c.g.rotation.y = -(p.h - Math.PI / 2);
      for (const o of c.shine) o.visible = false;
      group.add(c.g);
      lamp(z.s - 6, -16, 4.6, [0.85, 0.82, 0.7], 10, 2.4);
      lamp(z.s + 14, -10, 5.2, sodium(1.0), 10, 3.2);
      put(z.s + 14, -10, (B) => B.box(0, 2.6, 0, 0.14, 5.2, 0.14, [0.3, 0.31, 0.33]));
    }
  group.add(q.mesh(mats.lit), ...paint.meshes(), blocks.mesh());
  const gl = lamps.length ? glows(lamps, 0.0012) : null;
  if (gl) group.add(gl);
  return { n, group, lights, gl, junctions, gates, booths };
}
function stream(all) {
  const lo = Math.max(0, Math.floor((s - 200) / CH)),
    hi = Math.floor(Math.min(road.len + 500, s + 720) / CH);
  let changed = 0;
  for (const [n, c] of chunks)
    if (n < lo || n > hi) {
      W.remove(c.group);
      c.group.traverse((o) => o.geometry?.dispose());
      chunks.delete(n);
      changed = 1;
    }
  for (let n = lo; n <= hi; n++)
    if (!chunks.has(n)) {
      const c = chunk(n);
      chunks.set(n, c);
      W.add(c.group);
      changed = 1;
      if (!all) break;
    }
  if (changed) {
    L.length = 0;
    for (const c of chunks.values()) for (const l of c.lights) L.push(l);
  }
}
function locate(c) {
  let best = s,
    d = 1e9;
  for (let q = s - 14; q <= s + 14; q += 1) {
    const p = road.at(q),
      e = (p.x - c.x) ** 2 + (p.z - c.z) ** 2;
    if (e < d) {
      d = e;
      best = q;
    }
  }
  const p = road.at(best),
    f = (c.x - p.x) * Math.sin(p.h) - (c.z - p.z) * Math.cos(p.h);
  s = Math.max(0, best + f);
  const o = road.at(s);
  u = (c.x - o.x) * Math.cos(o.h) + (c.z - o.z) * Math.sin(o.h);
  return o;
}
function put(d, off = -LANE) {
  s = d;
  u = off;
  const p = road.at(d, off);
  Object.assign(car, { x: p.x, z: p.z, h: p.h, vx: 4, vy: 0, r: 0, dr: 0 });
  cam3 = null;
}
function clear() {
  for (const c of chunks?.values() || []) {
    W.remove(c.group);
    c.group.traverse((o) => o.geometry?.dispose());
  }
  chunks = new Map();
  L.length = 0;
}
// how light it is: the way out starts before dawn, the way home ends after dark
// a night slept at the hot spring means daylight the rest of that way
const dayAt = () => {
  const tr = T();
  // it stays night on the water
  if (tr?.lake) return tr.rested ? 0.85 : 0.04;
  const far = tr?.spur != null ? tr.main / routeLen(tr.route) : s / road.len,
    day = dayOf(far, tr?.leg, ROUTES[tr?.route]?.night);
  return tr?.rested && tr.rested === (tr.leg || 'out') ? Math.max(0.85, day) : day;
};
const go = (next) => {
  trip.next = next;
  home = 0.01;
};
// the track at the far end of the road you're on
const destOf = (tr) => tr?.to || tr?.route;
// what is on at the drift track at the end of this road: a matsuri, a pipe night, or nothing special
function meeting(tr) {
  const id = tr?.route && destOf(tr);
  if (!VENUES[id] || VENUES[id].open || tr.bus || tr.leg === 'back' || story.here(id)) return null;
  return matsuriAt(id) ? 'fest' : hosting(id, S()) ? 'pipes' : null;
}
// where this road goes, for the signs and the prompts. The lake road only goes round
const bound = (tr) => (tr?.lake ? { name: 'The way out', jp: '出口', where: '' } : VENUES[destOf(tr)]);
// the car waiting in the ditch, and the job being done on it
let stuck = null;
const unstick = () => {
  stuck?.remove();
  stuck = null;
};
function aboard() {
  G.talk([
    {
      who: T().l.who,
      text: 'You are a lifesaver. Can I ride back with you?',
      choices: [
        {
          text: 'Climb in',
          do: () => {
            // (the new leg is set inside the cut: until then the frame loop is still writing down where you are)
            G.cut(() => {
              Object.assign(T(), { leg: 'back', s: 0 });
              begin();
            }, 0.6);
            G.say('帰り道', 'Back down the mountain, with company', false);
          },
        },
        { text: 'Climb in, and skip the drive', do: () => goHome() },
      ],
    },
  ]);
}
function hookUp() {
  const { l } = T(),
    who = l.who;
  if (T().got) return aboard();
  G.talk([
    {
      who,
      text: l.line,
      choices: [
        {
          text: 'Hook it up',
          do: () =>
            G.cut(() => {
              put(road.len + 8.5);
              car.vx = 0;
              const p = road.at(road.len + 2, 3.4);
              camM = 2;
              film = { s: road.len + 8.5, n: 1, x: p.x, z: p.z, y: 1.9 };
              G.audio?.ratchet?.();
              G.sub('', 'Cones out. Cable on. You run the winch.', 4);
              stuck?.winch(car, () => {
                T().got = 1;
                G.store();
                unstick();
                camM = 0;
                film = null;
                mount();
                put(road.len + 8.5);
                car.vx = 0;
                G.audio?.clunk?.();
                aboard();
              });
            }, 0.8),
        },
      ],
    },
  ]);
}
const goHome = () => {
  const tr = T();
  if (tr?.tow && tr.got) {
    S().cash += tr.l.pay;
    S().tows = (S().tows || 0) + 1;
    G.audio?.coin?.();
    G.sub('', paid(tr.l), 6);
  }
  unstick();
  if (!tr?.route && !tr?.tow) S().mkn = (S().mkn || 0) + 1;
  S().trip = null;
  S().came = null;
  G.store();
  go({ step: S().home ? 13 : 4 });
};
// there, at the track
function atTrack(hosted) {
  const id = destOf(T());
  S().trip = null;
  S().came = id;
  G.store();
  const enter = (more) => go({ step: 8, o: { id, came: 1, ...more } });
  if (!hosted) return enter();
  G.talk([
    {
      who: '',
      text: `There is a banner over the gate. ${hosted === 'fest' ? 'Drift matsuri.' : 'Pipe night.'}`,
      choices:
        hosted === 'fest'
          ? [
              { text: 'Join the matsuri', do: () => enter({ fest: true }) },
              { text: 'Just a normal drive', do: () => enter({ fest: false, pvc: false }) },
            ]
          : [
              { text: 'Borrow a little car and join in', do: () => enter({ pvc: true }) },
              { text: 'Just drive my own', do: () => enter({ pvc: false }) },
            ],
    },
  ]);
}
// what you are driving: your own car, or the flatbed if it is a whole car you're going for
function mount() {
  if (car) W.remove(car.g);
  const tow = towing(S());
  cockpit(null, 0, G);
  car = tow ? rig(T().l, T().got) : ownCar(S());
  if (!tow) car.g.add(cone());
  W.add(car.g);
  const Tn = tune(tow ? [] : S().parts, tow ? 0 : S().damage, tow ? { ride: 's0' } : S());
  Tn.top = tow ? 21 : Math.min(Tn.top, 27);
  Tn.loose = 0;
  if (tow) Tn.a *= 0.75;
  Object.assign(car, {
    x: 0,
    z: 0,
    h: 0,
    y: 0,
    vx: 0,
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
    tune: Tn,
  });
}
function build() {
  const tr = T(),
    back = tr.leg === 'back';
  if (tr.lake) return tr.lake === 'air' ? makeAirport('airend') : makeLake('lakeend');
  if (tr.route) {
    const R2 = ROUTES[tr.route];
    mats.towns.clear();
    if (tr.spur != null) {
      const v = routeSpec(tr.route).side[tr.spur],
        o = v[4];
      return Object.assign(makeRoad(v[3] ?? R2.seed + 100 + tr.spur, o.len, v[2], spurSpec(o, R2.pass)), {
        name: v[1],
      });
    }
    const q = makeRoad(R2.seed, routeLen(tr.route), back ? 'house' : 'track', routeSpec(tr.route), back || tr.rev);
    if (back) q.stops.at(-1).home = 1;
    return q;
  }
  if (tr.tow) {
    // the way down is the way you came up
    const q = makeRoad(tr.seed, TOW_METRES, back ? 'house' : 'ditch', { ...TOW_ZONES, side: [] }, back);
    if (back) q.stops.at(-1).home = 1;
    return q;
  }
  const q = makeRoad(tr.seed + (back ? 1 : 0), METRES[tr.l.mins], back ? 'house' : tr.l.at);
  if (back) q.stops.at(-1).home = 1;
  return q;
}
function begin() {
  const tr = T();
  if (tr.spur != null && tr.spurDone) {
    tr.spur = null;
    tr.spurDone = 0;
    tr.s = tr.main;
  }
  mount();
  clear();
  road = build();
  gate.reset();
  fees.reset();
  // whoever was dawdling was on the last road
  for (const q of slow || []) {
    q.on = 0;
    q.g.visible = false;
    q.snd?.stop();
    q.snd = null;
  }
  if (slow) slow.next = drove + 180;
  tr.len = road.len;
  unstick();
  if (tr.tow && tr.leg === 'out' && !tr.got) stuck = stranded(W, road, tr.l);
  G.store();
  put(Math.max(0, Math.min(road.len - 20, tr.s || 12)));
  stream(true);
  ready = 1;
  passed = new Set();
  sky.uDawn.value = air(dayAt());
}
function choose() {
  asked = 1;
  openMarket(
    G,
    () => {
      asked = 0;
      G.cut(() => begin(), 0.6);
      G.say('朝五時', 'Five in the morning. The phone alarm goes off', false);
    },
    () => {
      if (!T()) go({ step: S().home ? 13 : 4 });
    },
  );
}
let flights = null;
function offLake() {
  const from = S().trip?.lake === 'air' ? 'airport' : 'lake';
  S().trip = null;
  G.store();
  go({ step: 20, o: { from } });
}
// where the bus lets you off: the fence at the track, or back where you started
const busStopAt = (tr) =>
  tr.leg === 'back' ? { step: 4, o: { mode: 'night' } } : { step: 8, o: { id: destOf(tr), watch: 1 } };
function offBus() {
  const next = busStopAt(T());
  S().trip = null;
  G.store();
  go(next);
}
// about a minute out of town, then about a minute coming in. The middle goes by while you doze
function riding(tr) {
  const BIT = Math.min(960, road.len / 2 - 20);
  busWindow(true);
  if (!tr.late && s > 12 + BIT) {
    tr.late = 1;
    G.cut(() => {
      put(road.len - BIT - 30);
      stream(true);
    }, 0.9);
    G.say('しばらくして', 'A while later', false);
  }
  if (tr.late && s > road.len - 30) return offBus();
  const home = tr.leg === 'back';
  cur = { label: home ? 'Skip to home' : 'Skip to the track', act: offBus };
  // the hint and the prompt share a spot, so the hint has it for a moment first
  const finger = matchMedia('(pointer: coarse)').matches;
  if (t > 3 && t < 9)
    G.hint(
      G.padOn ? 'Right stick to look around' : finger ? 'Drag to look around' : 'Drag or move the mouse to look around',
    );
  else G.prompt('back', cur.label);
  G.goal(home ? 'Bus home' : `Bus to ${VENUES[destOf(tr)].name}`);
}
function turnBack() {
  const tr = T();
  if (tr.bus)
    return G.talk([
      {
        who: '',
        text: 'Get off and go home?',
        choices: [{ text: 'Yes, go home', do: () => goHome() }, { text: 'Stay on' }],
      },
    ]);
  if (tr.lake)
    return G.talk([
      {
        who: '',
        text: tr.lake === 'air' ? 'Round the airfield.' : 'Round the lake.',
        choices: [{ text: 'Back to the loop', do: () => offLake() }, { text: 'Keep driving' }],
      },
    ]);
  if (!tr.route)
    return G.talk([
      {
        who: '',
        text: tr.tow && tr.got ? 'Skip the rest of the way home?' : 'Call it off and go home?',
        choices: [{ text: 'Yes, go home', do: () => goHome() }, { text: 'Keep driving' }],
      },
    ]);
  G.talk([
    {
      who: '',
      text: 'On the way.',
      choices: [
        ...(tr.spur != null
          ? [
              {
                text: 'Back to the main road',
                do: () => {
                  tr.spurDone = 1;
                  G.cut(() => begin(), 0.5);
                },
              },
            ]
          : []),
        tr.leg === 'back'
          ? { text: 'Skip to home', do: () => goHome() }
          : { text: `Skip to ${VENUES[destOf(tr)].name}`, do: () => atTrack() },
        ...(tr.leg === 'back' ? [] : [{ text: 'Turn around and go home', do: () => goHome() }]),
        { text: 'Keep driving' },
      ],
    },
  ]);
}
export const trip = {
  id: 'trip',
  view: [0, 190, -110, 110, 0, -3],
  backdrop: true,
  inner: new THREE.Scene(),
  world: new THREE.Scene(),
  closing: false,
  done: false,
  free: true,
  get only() {
    return G && S().trip?.bus ? 'onbus' : '';
  },
  arrows: true,
  leftStick: true,
  noLean: true,
  homeable: true,
  quick: 1.2,
  build(g) {
    G = g;
    W = this.world;
    materials();
    sky = dawnDome();
    W.add(sky.mesh);
    pick = picker(L);
    smoke = puffs(new THREE.Scene());
    skid = marks(new THREE.Scene());
    chunks = new Map();
    oncoming = ['ktruck', 'truck', 'sedan', 'kei'].map((n, i) => {
      const c = makeCar(n, TYPES[n].cols[i % TYPES[n].cols.length]);
      c.g.add(cone());
      return c;
    });
    // and the ones going your way, in no hurry at all
    slow = ['ktruck', 'truck', 'kei'].map((n, i) => {
      const c = makeCar(n, TYPES[n].cols[(i + 1) % TYPES[n].cols.length]);
      c.g.add(cone());
      return c;
    });
  },
  enter() {
    uni.uMode.value = 1;
  },
  leave() {
    this.hush();
    busWindow(false);
    unstick();
    cockpit(null, 0, G || {});
    if (car) {
      this.world.remove(car.g);
      car = null;
    }
    for (const c of [...(oncoming || []), ...(slow || [])]) this.world.remove(c.g);
    if (express) this.world.remove(express.group);
  },
  hush() {
    gauge(null);
    for (const c of [...(oncoming || []), ...(slow || [])]) {
      c.snd?.stop();
      c.snd = null;
    }
  },
  start(g, o) {
    if (car) this.leave();
    G = g;
    flights?.reset();
    if (o?.lake) {
      busWindow(false);
      S().trip = { lake: o.lake, leg: 'out', s: 0, checked: 1 };
      visit(S(), o.lake === 'air' ? 'drive_air' : 'drive_lake');
      G.store();
    } else if (o?.route) {
      busWindow(false);
      const back = !!o.back,
        link = ROUTES[o.route].link;
      S().trip = {
        route: o.route,
        leg: back ? 'back' : 'out',
        seed: ROUTES[o.route].seed,
        s: 0,
        checked: 0,
        ask: back || o.bus ? 0 : 1,
        ...(o.bus ? { bus: 1 } : {}),
        ...(link ? { from: o.from, to: link.find((x) => x !== o.from), rev: o.from === link[1] ? 1 : 0 } : {}),
      };
      if (back) S().came = null;
      G.store();
    } else if (o?.market && (T()?.route || T()?.tow || T()?.lake)) {
      S().trip = null;
      G.store();
    } else if (o?.tow && !T()?.tow) {
      S().trip = newTow(S());
      G.store();
    }
    t = 0;
    home = 0;
    cur = null;
    camM = 0;
    cam3 = null;
    drove = 0;
    asked = 0;
    ready = 0;
    cruise = 0;
    this.closing = this.done = false;
    this.next = null;
    G.look.ty = 0;
    smoke.clear();
    skid.clear();
    Object.assign(D, { G, smoke, skid, t: 0 });
    if (!S().seen.includes('trip')) S().seen.push('trip');
    mount();
    express = express || makeTrain();
    express.on = express.group.visible = false;
    express.next = 9;
    W.add(express.group);
    oncoming.forEach((c, i) => {
      c.on = 0;
      c.at = 150 + i * 320;
      c.v = 12 + i;
      c.g.visible = false;
      W.add(c.g);
    });
    slow.forEach((c) => {
      c.on = 0;
      c.g.visible = false;
      c.snd = null;
      W.add(c.g);
    });
    slow.next = 180;
    slow.n = 0;
    if (T()) {
      const s0 = T().s;
      begin();
      if (!s0) {
        const tr = T();
        if (tr.lake === 'air') G.say('潮風空港', 'Shiokaze Airport, once round', false);
        else if (tr.lake) G.say('みずうみ', 'Once round the lake', false);
        else if (tr.bus)
          G.say('バス', tr.leg === 'back' ? 'The bus home' : `The bus to ${VENUES[destOf(tr)].name}`, false);
        else if (tr.tow) G.say('レッカー', `Somebody is off the road up past ${tr.l.town[1]}`, false);
        else if (tr.route)
          G.say(
            tr.leg === 'back' ? '帰り道' : VENUES[destOf(tr)].jp,
            tr.leg === 'back' ? 'The same road home' : `The road to ${VENUES[destOf(tr)].name}`,
            false,
          );
        else
          G.say(
            tr.leg === 'back' ? '帰り道' : '朝五時',
            tr.leg === 'back' ? 'The long way home' : 'Five in the morning. The phone alarm goes off',
            false,
          );
      }
    } else {
      road = makeRoad(S().night * 3 + 1, 11000, 'park');
      put(12);
      stream(true);
      passed = new Set();
      air(0);
      sky.uDawn.value = 0;
    }
  },
  key(k) {
    if (k === 'home') {
      if (!home && !G.busy) {
        T() ? turnBack() : go({ step: S().home ? 13 : 4 });
      }
      return;
    }
    if (G.busy || home) return;
    if (T()?.bus) {
      if (k === 'back') offBus();
      return;
    }
    if (k === 'c') {
      camM = (camM + 1) % (towing(S()) ? 2 : 3);
      film = null;
      if (camM === 2) G.sub('', 'Roadside camera.', 2.5);
    }
    // flash hello: whoever is coming the other way usually flashes back
    if (k === 'l' && ready && !flashing) {
      flashing = 1.3;
      G.audio?.tick?.();
      const near = oncoming.some((q) => q.on && q.s - s > 5 && q.s - s < 220);
      if (near)
        G.sub(
          '',
          ['They flash back.', 'Two quick flashes back.', 'A hand waves out of the window.'][Math.floor(t) % 3],
          3,
        );
    }
    if (k === 'r' && ready) {
      cruise = cruise ? 0 : Math.max(12, Math.min(22, car.vx));
      G.sub('', cruise ? 'Cruise on. Brake to stop it.' : 'Cruise off.', 2.5);
    }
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
    if (live && ready && road) noteDrive(G, ROUTES, T(), s, road.len);
    if (flashing) flashing = Math.max(0, flashing - dt);
    G.foot = false;
    const on = (...k) => (k.some((q) => K.has(q)) ? 1 : 0);
    if (live && !T() && !asked && !G.busy && !home) choose();
    let steer = clamp(on('d', 'ArrowRight') - on('a', 'ArrowLeft') + (Tc.r || 0) - (Tc.l || 0) + G.stick[0], -1, 1),
      gas = Math.max(on('w', 'ArrowUp'), Tc.g || 0, G.trig[1]),
      brake = Math.max(on('s', 'ArrowDown'), Tc.b || 0, G.trig[0]);
    const still = G.busy || home || !ready || !!stuck?.busy;
    if (brake > 0.2) cruise = 0;
    if (cruise && c.vx < cruise) gas = Math.max(gas, Math.min(1, (cruise - c.vx) * 0.6 + 0.35));
    // a red light, or the police check: the car eases to a stop by itself
    const lightAt = (d) => (road.rail.includes(d) ? !gate.closed(d) : (t + d / 37) % 24 < 17);
    const bells = ready ? gate.step(dt, s, road.rail) : { bell: 0, train: 0 };
    let halt = 0;
    // on the bus somebody else is driving
    const bus = !!T()?.bus;
    if (ready && T() && !bus) {
      const red = road.cross.find((d) => d - s > 7 && d - s < 70 && !lightAt(d));
      if (red && (c.vx * c.vx) / 9 + 12 > red - s) halt = red - 8;
      if (road.check && !T().checked && road.check - s > -2 && road.check - s < (c.vx * c.vx) / 9 + 14)
        halt = road.check - 1;
    }
    const gateAhead = ready && T() && !bus && !halt ? fees.ahead(s, c.vx, road.toll) : null;
    if (gateAhead) halt = gateAhead.d + 2;
    if (gateAhead && Math.abs(halt - s) < 4 && c.vx < 0.3 && !G.busy) fees.stopped(dt, gateAhead, G);
    if (halt) {
      gas = 0;
      const left = halt - s;
      brake = Math.max(brake, Math.min(1, (c.vx * c.vx) / (2 * Math.max(1, left) * 6)));
      if (left < 2.5) {
        brake = 1;
        if (c.vx < 1.5) {
          c.vx = c.vy = 0;
          brake = 0;
        }
      } else if (c.vx < 3) {
        brake = 0;
        gas = 0.4;
      }
      if (left < 3 && c.vx < 0.3 && road.check && !T().checked && halt === road.check - 1 && !G.busy) {
        T().checked = 1;
        G.store();
        G.talk([
          { who: 'Officer', text: 'こんばんは。どちらまで？\n"Good evening. Where are you headed?"' },
          {
            who: 'Officer',
            text: `タイヤ、気をつけて。\n"${S().load?.includes('tires') ? 'Spare tires up top. Somebody has plans.' : 'Watch your tires on the mountain.'} Drive safe."`,
          },
        ]);
      }
    }
    if (still) {
      steer = 0;
      gas = home ? 0.35 : 0;
      brake = home ? 0 : 1;
      if (!home && c.vx < 0.6) {
        brake = 0;
        c.vx = c.vy = c.r = 0;
      }
    }
    // somebody dawdling in front: ease up behind them, or pull out and go round
    const lead = !bus && slow.find((q) => q.on && q.s - s > -9 && q.s - s < 16 + c.vx * 1.3),
      pulledOut = !!lead && u > -0.3;
    behind = !!lead && !pulledOut && lead.s - s > 0;
    if (behind && !still) {
      const want = Math.max(0, lead.now + (lead.s - s - 11) * 0.45);
      if (c.vx > want - 0.5) gas = Math.min(gas, c.vx > want ? 0 : 0.3);
      if (c.vx > want) brake = Math.max(brake, Math.min(0.8, (c.vx - want) * 0.22));
    }
    const p = road.at(s),
      Ld = 5 + Math.abs(c.vx) * 0.45,
      // once you are out there it holds that lane until you are past
      aim = road.at(s + Ld, pulledOut ? LANE : -LANE),
      help = clamp(
        ((((angle(Math.atan2(aim.x - c.x, -(aim.z - c.z)) - c.h) * 2 * 2.47) / Ld) * (1 + Math.abs(c.vx) * 0.028)) /
          0.6) *
          1.15,
        -1,
        1,
      );
    if (c.vx > 0.5) steer = clamp(steer * 0.8 + help * (1 - Math.abs(steer) * 0.75), -1, 1);
    let k = 0;
    // on the pass it looks a car's braking distance ahead, so it is down to speed before a hairpin starts
    const tight = road.inPass(s);
    for (let q = 0; q < 56; q += tight ? 4 : 8)
      k = Math.max(k, Math.abs(road.bend(s + q)) / (1 + q * (tight ? 0.008 : 0.012)));
    const zn = road.zone(s),
      lim = Math.min(
        { town: 18, narrow: 10, freeway: 27 }[zn] || 25,
        Math.sqrt((tight ? 3.2 : 4.6) / Math.max(k, 0.002)),
      );
    if (c.vx > lim) {
      gas = 0;
      brake = Math.max(brake, Math.min(0.6, (c.vx - lim) * 0.25));
    }
    const s0 = s;
    if (bus) {
      // the driver stops for red lights, and sits there with the engine ticking over
      const red = road.cross.find((d) => d - s > 7 && d - s < 9 && !lightAt(d)),
        go = live && ready && !G.busy && !home && !red;
      put(s + (go ? 16 * dt : 0));
      c.vx = go ? 16 : 0;
    } else {
      step(c, live ? { steer, gas, brake, hand: 0 } : { steer: 0, gas: 0, brake: 1, hand: 0 }, dt);
      c.dr = 0;
      c.vy *= Math.exp(-dt * 6);
    }
    const o = bus ? road.at(s) : locate(c);
    c.g.visible = !bus;
    drove += Math.max(0, s - s0);
    if (live && ready && !bus) burn(G, Math.abs(s - s0) * 0.4, dt);
    const wall = WALL[road.zone(s)] || 3.4,
      over = Math.abs(u) - wall;
    if (over > 0) {
      const e = Math.sign(u);
      c.x -= Math.cos(o.h) * e * over;
      c.z -= Math.sin(o.h) * e * over;
      c.vx *= Math.exp(-dt * 1.5);
      u = wall * e;
    }
    if (s > road.len + 40) {
      c.vx = Math.min(c.vx, 0);
    }
    seatCar(c, dt);
    if (ready) stream(false);
    if (ready) express.step(dt, road, s, Math.abs(c.vx));
    // a car now and then coming the other way
    for (const q of oncoming) {
      if (ready && !q.on && drove > q.at) {
        q.on = 1;
        q.s = s + 230;
        q.now = q.v;
        q.g.visible = true;
        q.snd = live ? G.audio?.car(q.t.snd) : null;
      }
      if (!q.on) continue;
      // they wait at the barriers too
      q.now = road.rail.some((d) => gate.closed(d) && q.s - d > 5 && q.s - d < 11) ? 0 : q.v;
      q.s -= q.now * dt;
      q.spin = (q.spin || 0) - (q.now * dt) / q.t.r;
      const p2 = road.at(q.s, LANE);
      q.g.position.set(p2.x, 0, p2.z);
      q.g.rotation.y = -(p2.h + Math.PI);
      for (const [w, m] of q.wheels) w.rotation.x = m > 0 ? q.spin : -q.spin;
      q.snd?.set(Math.hypot(p2.x - c.x, p2.z - c.z), 0, 12, 0.35);
      const h2 = -q.g.rotation.y,
        o2 = overlap(c, { x: p2.x, z: p2.z, h: h2, t: q.t });
      if (o2) {
        bump(c, o2.x, o2.z, o2.d, Math.sin(h2) * q.now, -Math.cos(h2) * q.now);
        locate(c);
      }
      if (q.s < s - 60 || q.s < 5) {
        q.on = 0;
        q.g.visible = false;
        q.snd?.stop();
        q.snd = null;
        q.at = drove + 200 + Math.random() * 700;
      }
    }
    // one slow one at a time, well ahead: a farm truck, a lorry on the climb, a little car out for no reason
    if (ready && T() && !bus && !slow.some((q) => q.on) && drove > slow.next && s + 190 < road.len - 200) {
      const q = slow[slow.n++ % slow.length];
      if (!road.toll.some((z) => Math.abs(z.d - s - 190) < 120)) {
        q.on = 1;
        q.s = s + 170;
        q.v = 6 + Math.random() * 3;
        q.g.visible = true;
        q.snd = live ? G.audio?.car(q.t.snd) : null;
      }
    }
    for (const q of slow) {
      if (!q.on) continue;
      const stop =
        road.rail.some((d) => gate.closed(d) && d - q.s > 5 && d - q.s < 11) ||
        road.cross.some((d) => d - q.s > 6 && d - q.s < 10 && !lightAt(d));
      q.now = stop ? 0 : q.v;
      q.s += q.now * dt;
      q.spin = (q.spin || 0) - (q.now * dt) / q.t.r;
      const p2 = road.at(q.s, -LANE);
      q.g.position.set(p2.x, 0, p2.z);
      q.g.rotation.y = -p2.h;
      for (const [w, m] of q.wheels) w.rotation.x = m > 0 ? q.spin : -q.spin;
      q.snd?.set(Math.hypot(p2.x - c.x, p2.z - c.z), 0, 12, 0.3);
      const o2 = overlap(c, { x: p2.x, z: p2.z, h: p2.h, t: q.t });
      if (o2) {
        bump(c, o2.x, o2.z, o2.d, Math.sin(p2.h) * q.now, -Math.cos(p2.h) * q.now);
        locate(c);
      }
      // nobody new comes the other way while there is someone to get round
      if (q.s - s > 0 && q.s - s < 120) for (const o of oncoming) if (!o.on) o.at = Math.max(o.at, drove + 150);
      // passed, pulled off at the end, or left behind
      if (s - q.s > 45 || q.s - s > 420 || q.s > road.len - 90 || road.toll.some((z) => Math.abs(z.d - q.s) < 30)) {
        q.on = 0;
        q.g.visible = false;
        q.snd?.stop();
        q.snd = null;
        slow.next = drove + 350 + Math.random() * 800;
      }
    }
    const day = air(dayAt());
    sky.uDawn.value = day;
    // the passes hold their fog until the sun is properly up
    // planes up and down over the airport road
    if (road?.air) {
      flights ||= makeFlights(W);
      const at = (d, off) => {
        const p = road.at(Math.min(road.len, s + d), off);
        return [p.x, 0, p.z];
      };
      flights.tick(G, dt, (n) =>
        n % 2 ? [at(380, -130), at(80, 90), 60, true] : [at(20, 90), at(320, -120), 70, false],
      );
    } else flights?.reset();
    weather.mist =
      road?.lake && !road.air
        ? 0.006
        : T() && !bus && road.zone(s) === 'mountain' && (day < 0.7 || T().route === 'tsuki')
          ? T().route === 'cedar'
            ? 0.022
            : 0.034
          : 0;
    for (const q of chunks.values()) {
      if (q.gl) q.gl.visible = day < 0.75;
      for (const j of q.gates) gate.draw(j, t);
      for (const j of q.booths) fees.draw(j, dt);
      for (const j of q.junctions) {
        const g2 = lightAt(j.d);
        for (const m of j.red) m.visible = !g2;
        for (const m of j.green) m.visible = g2;
        const ph = (t + j.d / 37) % 24,
          f = g2 ? 0 : (ph - 17) / 6,
          p3 = road.at(j.d + 1.7, 9 - 26 * f);
        j.goer.g.position.set(p3.x, 0, p3.z);
        j.goer.g.visible = f < 0.95;
      }
    }
    const wide = clamp(1.6 / cam.aspect, 1, 1.5),
      yaw = look.yaw * R3,
      pr = look.pitch * R3,
      sp = Math.abs(c.vx);
    cam3 = swing(c, cam3, c.h, dt);
    cam.up.set(0, 1, 0);
    const tow = c.name === 'tow';
    if (bus) cockpit(null, 0, G);
    else if (!tow) cockpit(c, camM, G, dt);
    else if (camM) cam.position.set(c.x + Math.sin(c.h) * 3.85, 2.05, c.z - Math.cos(c.h) * 3.85);
    if (camM) {
      const y = c.h + yaw;
      V.set(cam.position.x + Math.sin(y), cam.position.y + pr - 0.05, cam.position.z - Math.cos(y));
      cam.fov = 66 * mix(1, wide, 0.5);
    } else {
      const y = cam3 + yaw * 1.5,
        d = (tow ? 9.4 : 5.7) + sp * 0.04 + (c.camPull || 0);
      cam.position.set(c.x - Math.sin(y) * d, (tow ? 3.5 : 1.95) - pr * 1.6, c.z + Math.cos(y) * d);
      V.set(c.x + Math.sin(y) * 1.5, 0.95, c.z - Math.cos(y) * 1.5);
      cam.fov = (56 + sp * 0.3) * mix(1, wide, 0.5);
    }
    if (camM === 2) {
      if (!film || s - film.s > 22 || film.s - s > 75) {
        const d = s + (film ? 48 : 30),
          side = (film?.n || 0) % 2 ? 1 : -1,
          thin = road.zone(d) === 'narrow',
          p3 = road.at(d, side * (thin ? 2.4 : road.zone(d) === 'freeway' ? 5.9 : 3.3));
        film = { s: d, n: (film?.n || 0) + 1, x: p3.x, z: p3.z, y: [0.5, 1.6, 3.4][(film?.n || 0) % 3] };
      }
      cam.position.set(film.x, film.y, film.z);
      V.set(c.x, 0.8, c.z);
      cam.fov = Math.max(28, 62 - Math.hypot(film.x - c.x, film.z - c.z) * 0.7);
    }
    if (bus) {
      // high up, on the left, looking out and a bit ahead
      const eye = road.at(s, -LANE - 0.9),
        y = c.h - 0.55 + yaw;
      cam.position.set(eye.x, 2.45, eye.z);
      V.set(eye.x + Math.sin(y), 2.33 - pr, eye.z - Math.cos(y));
      cam.fov = 64 * mix(1, wide, 0.5);
    }
    cam.lookAt(V);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    pick(cam);
    [c, ...oncoming.filter((q) => q.on).slice(0, 3)].forEach((q, i) => {
      q.g.updateMatrixWorld(true);
      uni.uHP.value[i].set(0, 0.62, -2.3).applyMatrix4(q.g.matrixWorld);
      uni.uHD.value[i].set(0, -0.045, -1).transformDirection(q.g.matrixWorld);
      uni.uHC.value[i].set(1.7, 1.45, 1.05).multiplyScalar((i ? 0.7 : 1) * (1 - day * 0.92));
      // two blinks of your own high beams
      if (!i && flashing % 0.5 > 0.25) uni.uHC.value[0].set(5, 4.6, 3.8);
    });
    for (let i = 1 + oncoming.filter((q) => q.on).slice(0, 3).length; i < 4; i++) uni.uHC.value[i].set(0, 0, 0);
    if (!live) return;
    G.audio?.drive({
      // a bus is a low grumble, and the radio is the driver's
      rpm: bus ? 750 + sp * 40 : c.rpm,
      load: bus ? 0.25 : c.load,
      engine: bus ? 0.6 : 0.9,
      pipe: bus ? 'twin' : exhaust(S().parts),
      turbo: bus ? 0 : turbo(S()),
      radio: bus ? 0.45 : 1,
      inside: bus ? 0.55 : 1,
      v: sp,
      open: 0.6,
      squeal: 0,
      sea: road.zone(s) === 'coast' ? 0.7 : 0,
      train: Math.max((express.near || 0) * 0.7, bells.train),
      bell: bells.bell,
    });
    if (home) {
      home += dt;
      this.closing = true;
      G.prompt();
      G.goal('');
      if (home > 1.4) this.done = true;
      return;
    }
    if (G.busy || !ready) {
      cur = null;
      return;
    }
    const tr = T();
    if (!tr) return;
    tr.s = s;
    if (tr.bus) return riding(tr);
    if (t % 5 < dt) G.store();
    stuck?.step(dt, t);
    if (tr.ask && !G.busy) {
      tr.ask = 0;
      G.store();
      if (tr.tow) {
        G.talk([
          {
            who: '',
            text: `${tr.l.who}, stuck up past ${tr.l.town[1]}. About ${Math.round(TOW_METRES / 16 / 60) + 1} minutes by road.`,
            choices: [
              { text: 'Drive there', do: () => {} },
              { text: 'Skip to them', do: () => G.cut(() => put(road.len - 25), 0.6) },
              { text: 'Not tonight', do: () => goHome() },
            ],
          },
        ]);
        return;
      }
      const v = VENUES[destOf(tr)];
      G.talk([
        {
          who: '',
          text: `${v.name}, ${v.where}. About ${minutes(tr.route)} minutes by road.`,
          choices: [
            { text: 'Drive there', do: () => {} },
            { text: 'Skip straight there', do: () => atTrack() },
          ],
        },
      ]);
      return;
    }
    // somewhere to pull in
    cur = null;
    let near = null;
    const dest = road.stops.at(-1);
    for (const z of road.stops) {
      const d = z.s - s;
      if (d > -30 && d < 45 && c.vx < 11)
        cur = z.dest
          ? {
              label: z.home
                ? 'Pull in at home'
                : tr.lake
                  ? 'Pull up at the end'
                  : tr.route
                    ? tr.spur != null
                      ? z.k === 'join'
                        ? `Join the road to ${VENUES[routeSpec(tr.route).side[tr.spur][4].to].name}`
                        : `Pull in: ${STOP[z.k][1]}`
                      : `${{ fest: 'Pull in to the matsuri at', pipes: 'Pull in to pipe night at' }[meeting(tr)] || 'Pull in at'} ${VENUES[destOf(tr)].name}`
                    : tr.tow
                      ? 'Pull up and help'
                      : `Pull in and meet ${tr.l.who}`,
              act: () => (tr.spur != null ? pullIn(z) : arrive(z)),
            }
          : { label: `Pull in: ${STOP[z.k][1]}`, act: () => pullIn(z) };
      else if (d >= 45 && d < 700 && !near) near = z;
    }
    if (tr.route && tr.spur == null)
      for (const v of road.side)
        if (Math.abs(v.d - s) < 28 && c.vx < 11)
          cur = {
            label: `Turn off: ${v.name}`,
            act: () => {
              tr.spur = v.i;
              tr.main = v.d + 34;
              tr.s = 0;
              G.cut(() => begin(), 0.5);
              G.say('わき道', `Off down ${v.name}`, false);
            },
          };
    if (cur) {
    }
    if (s > dest.s + 30 && !G.busy) G.cut(() => put(dest.s - 4), 0.3);
    if (stuck?.busy) cur = null;
    if (cur) G.prompt('back', cur.label);
    else {
      G.prompt();
      if (behind)
        G.hint(
          G.padOn
            ? 'Stick right to pull out and pass'
            : matchMedia('(pointer: coarse)').matches
              ? 'Right arrow to pull out and pass'
              : 'D to pull out and pass',
        );
      else if (t < 12)
        G.hint(
          G.padOn
            ? 'RT gas, LT brake, D-pad left cruise, RB camera'
            : matchMedia('(pointer: coarse)').matches
              ? 'Hold Go. The car keeps its lane'
              : 'W gas, S brake, R cruise, C camera',
        );
      else G.hint('');
    }
    const join = dest.k === 'join' && routeSpec(tr.route).side[tr.spur]?.[4].to,
      what = dest.home
        ? 'Home'
        : tr.lake
          ? `The end of the ${tr.lake === 'air' ? 'airport' : 'lake'} road`
          : join
            ? `The road to ${VENUES[join].name}`
            : tr.route
              ? tr.spur != null
                ? `The end of ${road.name || 'the side road'}`
                : VENUES[destOf(tr)].name
              : tr.tow
                ? `${tr.l.who}, past ${tr.l.town[1]}`
                : `${tr.l.town[1]}: ${itemName(tr.l).toLowerCase()} from ${tr.l.who}`;
    const turnoff = tr.route && tr.spur == null && road.side.find((v) => v.d - s > 30 && v.d - s < 420);
    G.goal(
      turnoff
        ? `${turnoff.name[0].toUpperCase() + turnoff.name.slice(1)} turns off in ${km(turnoff.d - s)}. Slow down if you want it`
        : near
          ? `${near.dest ? (dest.home ? 'Home' : tr.route || tr.lake ? what : DEST[near.k]) : STOP[near.k][1][0].toUpperCase() + STOP[near.k][1].slice(1)} in ${km(near.s - s)}. Slow down to ${near.k === 'join' ? 'join it' : 'pull in'}`
          : t < 25
            ? `${what}. ${km(dest.s - s)} to go`
            : '',
    );
  },
  chart() {
    if (!car || !road) return null;
    const line = [];
    for (let q = Math.max(0, s - 260); q <= Math.min(road.len + 60, s + 360); q += 20) {
      const p = road.at(q);
      line.push([p.x, p.z]);
    }
    const dest = road.stops.at(-1),
      e = road.at(dest.s, -12);
    return {
      me: [car.x, car.z, car.h],
      span: 480,
      lines: [{ p: line, c: '#8d83a0', w: 7 }],
      dots: road.stops
        .filter((z) => !z.dest && Math.abs(z.s - s) < 420)
        .map((z) => {
          const p = road.at(z.s, -14);
          return [
            p.x,
            p.z,
            {
              konbini: '#5ad07a',
              rest: '#5ad0ff',
              ramen: '#ff5a4a',
              trucks: '#ffc83a',
              vends: '#e8e6de',
              taiyaki: '#ff7ac8',
              lighthouse: '#fff0a0',
              lakeside: '#7ad8d0',
              lakeend: '#fff0a0',
              planes: '#7ad8d0',
              airend: '#fff0a0',
              onsen: '#ff9ad0',
              overlook: '#fff0a0',
              parking: '#4aa8ff',
            }[z.k],
            5,
            {
              konbini: 'shop',
              rest: 'cup',
              ramen: 'food',
              trucks: 'food',
              vends: 'drink',
              taiyaki: 'food',
              lighthouse: 'star',
              lakeside: 'boat',
              lakeend: 'star',
              planes: 'plane',
              airend: 'star',
              onsen: 'bath',
              overlook: 'star',
              parking: 'p',
            }[z.k],
          ];
        })
        .concat(
          T()?.spur == null
            ? road.side
                .filter((v) => Math.abs(v.d - s) < 420)
                .map((v) => {
                  const p = road.at(v.d, -14);
                  return [p.x, p.z, '#d9a86a', 5, 'torii'];
                })
            : [],
        ),
      goal: T() ? [e.x, e.z] : null,
      label: T()
        ? `${T().leg === 'back' ? 'Home' : T().lake ? (T().lake === 'air' ? 'The airport' : 'The lake') : T().route ? (T().spur != null ? 'Side road' : bound(T()).name) : 'Pickup'} ${km(dest.s - s)}`
        : '',
    };
  },
  end: () => ({ title: '', text: '' }),
  place: () => 'road',
  amb: () =>
    road &&
    ({
      lake: 'lake',
      airport: 'airport',
      town: 'town',
      narrow: 'town',
      fields: 'fields',
      hills: 'forest',
      coast: 'coast',
      mountain: 'mountain',
    }[road.zone(s)] ??
      'city'),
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
  road: () => road && { cross: road.cross, side: road.side, check: road.check, toll: road.toll },
  skipTo() {
    const tr = T();
    if (tr?.bus) {
      this.next = busStopAt(tr);
      S().trip = null;
    } else if (tr && road) {
      if (tr.spur != null) tr.spurDone = 1;
      tr.s = tr.spur != null ? tr.s : road.len - 25;
      G.store();
      this.next = { step: 23 };
    } else this.next = { step: 4 };
  },
  go(g, to, o) {
    t = to;
    if (o.s != null) {
      put(o.s);
      stream(true);
    }
    if (o.v != null) car.vx = o.v;
    if (o.cruise != null) cruise = o.cruise;
  },
  info: () => ({
    express: express && { on: express.on, d: Math.round(express.d), s: Math.round(s) },
    t,
    s: +s?.toFixed(0),
    u: +u?.toFixed(2),
    v: car && +car.vx.toFixed(1),
    cur: cur?.label,
    len: road?.len,
    stops: road?.stops.map((z) => [Math.round(z.s), z.k]),
    zones: road?.zones.map((z) => [Math.round(z.a), z.k]),
    tunnels: road?.tunnels.map((q) => q.map(Math.round)),
    chunks: chunks?.size,
    home,
  }),
};
function pullIn(z) {
  const tr = T();
  if (z.k === 'join') return joinOn(routeSpec(tr.route).side[tr.spur][4]);
  if (tr.spur != null) {
    tr.spurDone = 1;
    const v = routeSpec(tr.route).side[tr.spur];
    visit(S(), `side:${v[3] ?? ROUTES[tr.route].seed + 100 + tr.spur}`);
  } else tr.s = z.s - 14;
  G.store();
  go({ step: 21, o: { at: z.k } });
}
// out of the far end of a way through, and onward to the other track
function joinOn(o) {
  G.cut(() => {
    S().trip = { route: o.to, leg: 'out', seed: ROUTES[o.to].seed, s: o.at, checked: 0, ask: 0 };
    G.store();
    begin();
  }, 0.6);
  G.say(VENUES[o.to].jp, `The road to ${VENUES[o.to].name}`, false);
}
function arrive(z) {
  const tr = T();
  tr.s = z.s - 14;
  G.store();
  if (z.home) {
    goHome();
    return;
  }
  if (tr.tow) {
    hookUp();
    return;
  }
  if (tr.lake) {
    G.talk([
      {
        who: '',
        text: 'That is once round.',
        choices: [
          {
            text: 'Go round again',
            do: () => {
              G.cut(() => {
                tr.s = 0;
                begin();
              }, 0.6);
            },
          },
          { text: 'Back to the loop', do: () => offLake() },
          { text: 'Sit a minute' },
        ],
      },
    ]);
    return;
  }
  if (tr.route) {
    atTrack(meeting(tr));
    return;
  }
  go({ step: 21, o: { at: `seller_${tr.l.at}` } });
}
