// Three little shops under one roof downtown: clothes and things to wear, gifts and souvenirs, and bits for inside the car.
// You walk in, the clerk says hello, you buy something or you don't. Every name is made up.
import { THREE, uni, Batch, litMat, signMat, rng } from './common.js';
import { picker, board } from './land.js';
import { makePerson, extra } from './people.js';
import { walk, face } from './walk.js';
import { GOODS, GIFTS, icon } from './goods.js';
import { yen } from './save.js';
const HX = 4,
  HZ = 3.2,
  H = 2.8;
export const SHOPS = {
  wear: {
    name: 'Blue Crane',
    jp: '古着と小物 青鶴',
    en: 'BLUE CRANE',
    hue: '#1c3a78',
    wall: [0.3, 0.33, 0.4],
    hello: 'いらっしゃい。\n"Hi. Try anything you like."',
  },
  gift: {
    name: 'Sunday Gifts',
    jp: 'おみやげ 日曜堂',
    en: 'SUNDAY GIFTS',
    hue: '#b8322c',
    wall: [0.5, 0.42, 0.3],
    hello: 'こんばんは。\n"Good evening. Something for somebody?"',
  },
  auto: {
    name: 'Cabin Club',
    jp: '車の小物 キャビンクラブ',
    en: 'CABIN CLUB',
    hue: '#e2a01c',
    wall: [0.3, 0.3, 0.3],
    hello: 'まいど。\n"Hey there. Make that car feel like yours."',
  },
};
// things to wear. Once bought they're in the mirror at home for good
const WEAR = [
  ['jacket', 1, 'Embroidered souvenir jacket', 6800, 'Shiny navy, a gold tiger on the back.'],
  ['jacket', 2, 'Track jacket', 3900, 'Red, two white stripes.'],
  ['jacket', 3, 'Pit crew jacket', 5200, 'Orange, a team patch nobody can place.'],
  ['acc', 1, 'Silver chain', 2400, 'A little heavy. That is the point.'],
  ['acc', 2, 'Sunglasses', 1500, 'Worn at night, obviously.'],
  ['acc', 3, 'Headphones', 3200, 'Big ones, around your ears.'],
  ['acc', 4, 'Towel around the neck', 500, 'The working look.'],
];
// things for the cabin. They show from the driver's seat (C)
const CABIN = [
  ['hang', 1, 'Lucky charm', 600, 'Hangs from the mirror. Road safety, it says.'],
  ['hang', 2, 'Red tassel', 900, 'Swings when you do.'],
  ['hang', 3, 'CD on a string', 100, 'Supposedly confuses speed cameras. It does not.'],
  ['tissue', 1, 'Quilted tissue box', 1200, 'Lives on the dash.'],
  ['tissue', 2, 'Blue velvet tissue box', 1800, 'The fancy one.'],
];
const BACK = { gift: 'mail something home' };
let G, W, L, walls, pick, b, t, cur, out, clerk, id, from, rooms;
const S = () => G.save;
export const owns = (s, key, n) => !!s.closet?.includes(`${key}:${n}`);

function goods([key, n, name, price, note]) {
  const s = S(),
    cabin = key === 'hang' || key === 'tissue',
    have = owns(s, key, n),
    on = cabin ? s.kit?.[key] === n : s.me?.[key] === n;
  return {
    name,
    price: have ? 0 : price,
    tag: on ? (cabin ? 'In the car' : 'Wearing it') : have ? 'Yours' : '',
    small: '',
    note,
    off: !have && s.cash < price,
    why: 'Not enough yen',
    act: () => {
      if (!have) {
        s.cash -= price;
        (s.closet ||= []).push(`${key}:${n}`);
        G.audio?.coin();
      }
      if (cabin) (s.kit ||= {})[key] = on ? 0 : n;
      else (s.me ||= {})[key] = on ? 0 : n;
      G.store();
      return on ? `${name}, off.` : cabin ? `${name}, in the car.` : `${name}, on.`;
    },
  };
}
function gift(k) {
  const [name, price, , note] = GOODS[k],
    s = S();
  return {
    name,
    price,
    tag: s.bag[k] ? `x${s.bag[k]}` : '',
    small: '',
    note,
    draw: icon(k),
    off: s.cash < price,
    why: 'Not enough yen',
    act: () => {
      s.cash -= price;
      s.bag[k] = (s.bag[k] || 0) + 1;
      G.store();
      G.audio?.coin();
      return `${name}, wrapped and in your bag.`;
    },
  };
}
function counter() {
  face(G, b, clerk.x, clerk.z, 0, 0.2);
  G.shop({
    title: SHOPS[id].name,
    sub:
      id === 'wear'
        ? `You have ${yen(S().cash)}. Change back any time at your mirror.`
        : id === 'gift'
          ? `You have ${yen(S().cash)}. Give these to friends, or mail one home.`
          : `You have ${yen(S().cash)}. See them from the driver's seat.`,
    items: () => (id === 'gift' ? GIFTS.map(gift) : (id === 'wear' ? WEAR : CABIN).map(goods)),
    done: () => {},
  });
}
const POSTAGE = 500;
function post() {
  const s = S(),
    have = GIFTS.filter((k) => s.bag[k] > 0);
  if (!have.length) return G.sub('Clerk', 'Buy something first and I will box it up.', 3.5);
  G.shop({
    title: 'Mail something home',
    sub: `Airmail to New Jersey, ${yen(POSTAGE)} a box.`,
    items: () =>
      GIFTS.filter((k) => s.bag[k] > 0).map((k) => ({
        name: GOODS[k][0],
        tag: `x${s.bag[k]}`,
        price: POSTAGE,
        small: '',
        draw: icon(k),
        off: s.cash < POSTAGE,
        why: 'Not enough yen for postage',
        act: () => {
          s.cash -= POSTAGE;
          if (!--s.bag[k]) delete s.bag[k];
          (s.mailed ||= []).push(k);
          G.store();
          G.audio?.clunk();
          return 'Boxed, stamped and on its way. Check your mailbox at home.';
        },
      })),
    done: () => {},
  });
}
function leave() {
  boutique.next = { step: 19, o: { at: from } };
  out = 0.01;
}

// one room for each shop, built the first time you walk in
function room(key) {
  const shop = SHOPS[key],
    g = new THREE.Group(),
    q = new Batch(),
    r = rng(key.length * 311),
    lamps = [],
    floor = [0.24, 0.15, 0.08],
    wood = [0.2, 0.11, 0.05],
    steel = [0.35, 0.36, 0.38],
    ink = () =>
      [
        [0.5, 0.06, 0.04],
        [0.05, 0.12, 0.4],
        [0.6, 0.4, 0.05],
        [0.05, 0.25, 0.1],
        [0.6, 0.6, 0.56],
        [0.03, 0.03, 0.035],
        [0.3, 0.08, 0.3],
      ][Math.floor(r() * 7)];
  q.box(0, -0.03, 0, 2 * HX, 0.06, 2 * HZ, floor);
  q.quad([-HX, H, -HZ], [HX, H, -HZ], [HX, H, HZ], [-HX, H, HZ], [0.34, 0.33, 0.3]);
  for (const [x, z, w, d] of [
    [0, -HZ - 0.05, 2 * HX, 0.1],
    [0, HZ + 0.05, 2 * HX, 0.1],
    [-HX - 0.05, 0, 0.1, 2 * HZ],
    [HX + 0.05, 0, 0.1, 2 * HZ],
  ])
    q.box(x, H / 2, z, w, H, d, shop.wall);
  // the counter, the till
  q.box(1.9, 0.5, -1.7, 2.2, 1.0, 0.6, wood);
  q.box(2.4, 1.13, -1.7, 0.4, 0.26, 0.3, [0.4, 0.4, 0.37]);
  // the door
  q.box(2.6, 1.1, HZ - 0.02, 1.2, 2.2, 0.04, [0.05, 0.07, 0.12]);
  for (const x of [2.0, 3.2]) q.box(x, 1.1, HZ - 0.05, 0.07, 2.25, 0.05, steel);
  if (key === 'wear') {
    for (const [x, z] of [
      [-2.2, -1.2],
      [-2.2, 0.9],
    ]) {
      q.box(x, 1.55, z, 2.0, 0.04, 0.04, steel);
      for (const e of [-1, 1]) q.box(x + e, 0.78, z, 0.04, 1.55, 0.04, steel);
      for (let i = 0; i < 13; i++) {
        const c = ink(),
          X = x - 0.9 + i * 0.15;
        q.box(X, 1.14, z, 0.07, 0.72, 0.46, c);
        q.box(X, 1.52, z, 0.02, 0.06, 0.22, steel);
      }
    }
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 3; j++) q.box(-1.5 + i * 0.42, 1.0 + j * 0.45, -HZ + 0.18, 0.32, 0.12, 0.28, ink());
    for (let j = 0; j < 3; j++) q.box(-0.45, 0.9 + j * 0.45, -HZ + 0.16, 2.6, 0.04, 0.34, wood);
  } else {
    for (const x of [-3.7, -2.2, -0.7]) {
      const deep = x < -3 ? 0 : 1;
      for (let j = 0; j < 4; j++) {
        const y = 0.45 + j * 0.42,
          w = deep ? 0.55 : 0.4;
        q.box(x, y, -0.4, w, 0.04, 3.6, wood);
        for (let i = 0; i < 11; i++) {
          const z = -2.05 + i * 0.33,
            s = 0.1 + r() * 0.14;
          if (key === 'gift' && i % 3 === 0) {
            q.add(new THREE.SphereGeometry(0.09, 10, 8), new THREE.Matrix4().makeTranslation(x, y + 0.11, z), ink());
          } else q.box(x, y + 0.02 + s / 2, z, deep ? 0.3 : 0.2, s, 0.2, ink());
        }
      }
      for (const z of [-2.2, 1.4]) q.box(x, 0.95, z, deep ? 0.55 : 0.4, 1.9, 0.05, wood);
    }
    for (let i = 0; i < 7; i++) {
      // along the back: paper lanterns in one, hanging trinkets in the other
      const x = -3.2 + i * 0.55;
      if (key === 'gift')
        q.add(
          new THREE.SphereGeometry(0.17, 12, 10),
          new THREE.Matrix4().makeTranslation(x, 2.35, -2.7),
          [0.8, 0.1, 0.05],
          0.8,
        );
      else {
        q.box(x, 2.3, -HZ + 0.06, 0.015, 0.4, 0.015, steel);
        q.box(x, 2.02, -HZ + 0.08, 0.12, 0.18, 0.04, ink());
      }
    }
  }
  for (const x of [-2, 1.8]) {
    q.box(x, H - 0.04, -0.2, 1.3, 0.04, 0.24, [1, 0.97, 0.9], 2.2);
    lamps.push({ p: [x, H - 0.4, -0.2], c: [0.62, 0.56, 0.46], r: 3.2 });
  }
  g.add(q.mesh(litMat()));
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 0.7),
    signMat(board(shop.jp, shop.en, shop.hue, '#fff6e0', 512, 150), 0.95),
  );
  sign.position.set(1.6, 2.25, -HZ + 0.02);
  g.add(sign);
  const who = makePerson({
    ...extra(key === 'wear' ? 1 : key === 'gift' ? 4 : 6),
    smoke: 0,
    name: 'Clerk',
    pose: 'stand',
  }).at(1.9, -2.3, Math.PI);
  g.add(who.g);
  return { g, lamps, who };
}

export const boutique = {
  id: 'boutique',
  view: [0, 190, -110, 110, 0, -4],
  backdrop: true,
  world: new THREE.Scene(),
  inner: new THREE.Scene(),
  closing: false,
  done: false,
  free: true,
  arrows: true,
  leftStick: true,
  noLean: true,
  quick: 1.2,
  indoor: true,
  build(g) {
    G = g;
    W = this.world;
    rooms = {};
  },
  enter() {
    uni.uMode.value = 1;
  },
  leave() {},
  hush() {},
  idle() {},
  place: () => 'boutique',
  me: () => b && { x: b.x, y: 0, z: b.z, h: b.h, foot: 1, cx: 0, cz: 40, ch: 0 },
  start(g, o) {
    G = g;
    id = SHOPS[o?.id] ? o.id : 'wear';
    from = o?.at;
    t = 0;
    out = 0;
    cur = null;
    this.closing = this.done = false;
    this.next = null;
    G.foot = true;
    b = { x: 2.4, z: 2.0, h: -0.55 };
    for (const k in rooms) rooms[k].g.visible = false;
    rooms[id] ||= room(id);
    ({ lamps: L, who: clerk } = rooms[id]);
    if (!rooms[id].g.parent) W.add(rooms[id].g);
    rooms[id].g.visible = true;
    pick = picker(L);
    walls = [
      [-HX - 5, -HX, -9, 9],
      [HX, HX + 5, -9, 9],
      [-9, 9, -9, -HZ],
      [-9, 9, HZ, 9],
      [0.8, 3.0, -HZ, -1.4],
      ...(id === 'wear'
        ? [
            [-3.3, -1.1, -1.45, -0.95],
            [-3.3, -1.1, 0.65, 1.15],
          ]
        : [-3.7, -2.2, -0.7].map((x) => [x - 0.3, x + 0.3, -2.25, 1.45])),
    ];
    G.sub('Clerk', SHOPS[id].hello, 3.5);
  },
  key(k) {
    if ((k === 'use' || k === 'click') && !G.busy && !out && cur) {
      const c = cur;
      cur = null;
      G.prompt();
      c[3]();
    }
  },
  frame(g, dt, st) {
    G = g;
    t += dt;
    const live = st === 'ride';
    walk(G, b, dt, { walls, still: !!out, fov: 62 });
    const spots = [
      [1.7, -1.3, 'Look at what they sell', counter, 2.1],
      ...(BACK[id] ? [[3.1, -1.3, 'Mail something home', post, 1.8]] : []),
      [2.6, HZ, 'Go back out', leave, 1.7],
    ];
    cur = null;
    if (live && !G.busy && !out) {
      const y = b.h + (G.look.yaw * Math.PI) / 180,
        fx = Math.sin(y),
        fz = -Math.cos(y);
      let best = 0.3;
      for (const s of spots) {
        const dx = s[0] - b.x,
          dz = s[1] - b.z,
          d = Math.hypot(dx, dz) + 0.01,
          k = (dx * fx + dz * fz) / d;
        if (d < s[4] && k - d * 0.15 > best) {
          best = k - d * 0.15;
          cur = s;
        }
      }
      if (cur) G.prompt('use', cur[2]);
      else G.prompt();
      G.goal(t < 15 ? 'Have a look around. The counter is by the clerk' : '');
    } else G.prompt();
    clerk.step(dt, t, [b.x, b.z], G.speaker === 'Clerk');
    uni.uDens.value = 0.003;
    uni.uFog.value.setRGB(0.06, 0.05, 0.045);
    uni.uAmb.value.setRGB(0.13, 0.12, 0.11);
    uni.uSC.value.set(0, 0, 0);
    pick(G.cam, []);
    for (let i = 0; i < 4; i++) uni.uHC.value[i].set(0, 0, 0);
    if (live) G.audio?.drive({ rpm: 850, load: 0, engine: 0, v: 0, open: 0, radio: 0.4, inside: 0.4 });
    if (out) {
      out += dt;
      this.closing = true;
      if (out > 1.0) this.done = true;
    }
  },
  end: () => ({ title: '', text: '' }),
  go(g, to, o) {
    t = to;
    if (o.b) Object.assign(b, o.b);
    if (o.act) ({ counter, post, leave })[o.act]();
  },
  info: () => ({ t, id, b: b && [+b.x.toFixed(1), +b.z.toFixed(1)], cur: cur?.[2] }),
};
