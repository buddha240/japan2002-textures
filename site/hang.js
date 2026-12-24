// Places to hang about on foot: the night market, the RC contest, fireworks at a junction, a karaoke room, a summer night at
// the shop, and the tuner's place. Nothing to win and nothing on a clock. Every name here is made up.
import { iconFor } from './icons.js';
import { EATS, KARAOKE, HOTELS, BOOZE, karaokeRoom, eatRoom, dish } from './eats.js';
import { festival } from './festival.js';
import { FINDS, findPlace, exportPlace, nextFind } from './finds.js';
import { season } from './climate.js';
import { createSushi, priceCard } from './sushi.js';
import { booth, CALLS } from './booth.js';
import { around, across } from './backdrop.js';
import { exhaustShop } from './extras.js';
import { THREE, uni, Batch, litMat, signMat, canvasTex, glows, rng } from './common.js';
import { picker, skyDome, dawnDome, vendTex, board } from './land.js';
import { noteSun } from './mapnotes.js';
import { air, dayOf } from './sky.js';
import { ROUTES } from './routes.js';
import { METRES, itemName, has, collect, towing, rig, cargoCar } from './market.js';
import { makeCar, ownCar, TYPES, meetLook, lookKey, sidePic } from './cars.js';
import { makePerson, extra, named } from './people.js';
import { sparklers, SPOTS } from './nights.js';
import { photo } from './photo.js';
import { develop } from './extras.js';
import { boat, lighthouse } from './coast.js';
import { swan, pier, reeds, mist } from './lake.js';
import { makeBoat, makeStones } from './boat.js';
import { airliner, makeFlights } from './airport.js';
import { cockpit } from './cockpit.js';
import { walk, face } from './walk.js';
import { MACHINE, SHELF, GIFTS, GOODS, icon, partIcon } from './goods.js';
import { fir } from './green.js';
import { storefront } from './storefront.js';
import { stoneLantern } from './country.js';
import { decorate } from './decor.js';
import { PARTS, PIPES, GARAGE, swap } from './parts.js';
import { yen } from './save.js';
import { PAINT } from './look.js';
import {
  C,
  sign,
  lantern,
  bulbs,
  stall,
  van,
  vending,
  table,
  stool,
  crate,
  tires,
  toolbox,
  jack,
  cone,
  lampPost,
  ground,
  dog,
  hat,
} from './props.js';
let G, b, t, cur, out, place, me, meKey, shown;
const S = () => G.save,
  say = (who, ...x) => x.map((text) => ({ who, text })),
  pick = (a) => a[Math.floor(Math.random() * a.length)];
const built = new Map();

// ---- little things you can do
const eat = (name, price, line) => () => {
  if (S().cash < price) return G.sub('', `That's ${yen(price)}. Not tonight.`, 4);
  S().cash -= price;
  G.store();
  G.audio?.clunk?.();
  G.sub('', `${line} (${yen(price)})`, 5);
};
// soft white puffs that rise off warm water and thin out
function steam(k, x, z, rx, rz, n) {
  const map = canvasTex(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, 'rgba(255,255,255,0.8)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  return Array.from({ length: n }, () => {
    const m = new THREE.Sprite(
      new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, color: 0x8a93a6 }),
    );
    k.W.add(m);
    return { m, q: k.r(), x: x + (k.r() - 0.5) * 2 * rx, z: z + (k.r() - 0.5) * 2 * rz, v: 0.09 + k.r() * 0.08 };
  });
}
const SOAK = [
  'The water is very hot, then it is just right.',
  'Steam, stars, and somewhere below, one truck changing gear.',
  'Your shoulders remember how many hours that was.',
  'Nobody needs you to be anywhere. The car ticks as it cools.',
];
let soaking = null,
  soakT = 0;
function soak(on) {
  G.cut(() => {
    if (on) {
      soaking = { x: b.x, z: b.z, h: b.h };
      soakT = 0;
      Object.assign(b, { x: 8, z: -5, h: -0.55, eye: 0.78 });
    } else {
      Object.assign(b, { ...soaking, eye: 1.62 });
      soaking = null;
      G.sub('', 'Pink as a boiled octopus, and very awake.', 4);
    }
    G.look.yaw = 0;
    G.look.pitch = 0;
  }, 0.9);
}
// back to the pier, facing the water you were just on
function ashore() {
  boating = false;
  place.boat.moor();
  Object.assign(b, { x: -1.5, z: -8.4, h: 0, v: 0 });
  G.look.pitch = G.look.tp = 0;
}

// sitting down to a bowl: your own eyes from the stool, chopsticks going until it's gone
let dining = null,
  boating = false;
function bowlSet() {
  const g = new THREE.Group(),
    mat = (c, o) => new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), side: THREE.DoubleSide, ...o }),
    put = (geo, c, x, y, z, to = g, o) => {
      const m = new THREE.Mesh(geo, mat(c, o));
      m.position.set(x, y, z);
      to.add(m);
      return m;
    },
    disc = (r, c, x, y, z, to) => {
      const m = put(new THREE.CircleGeometry(r, 24), c, x, y, z, to);
      m.rotation.x = -Math.PI / 2;
      return m;
    },
    box = (w, h, d, c, x, y, z, to) => put(new THREE.BoxGeometry(w, h, d), c, x, y, z, to);
  put(new THREE.CylinderGeometry(0.135, 0.07, 0.095, 24, 1, true), [0.32, 0.025, 0.02], 0, 0.048, 0);
  put(new THREE.CylinderGeometry(0.14, 0.135, 0.012, 24, 1, true), [0.62, 0.55, 0.42], 0, 0.099, 0);
  const soup = new THREE.Group();
  g.add(soup);
  disc(0.127, [0.3, 0.14, 0.03], 0, 0, 0, soup);
  for (let i = 0; i < 16; i++) {
    const n = put(
      new THREE.TorusGeometry(0.022 + (i % 4) * 0.008, 0.0036, 4, 14, 4),
      [0.72, 0.54, 0.2],
      Math.sin(i * 2.4) * 0.062,
      0.003 + (i % 3) * 0.001,
      Math.cos(i * 1.7) * 0.055,
      soup,
    );
    n.rotation.set(Math.PI / 2, 0, i);
  }
  disc(0.036, [0.3, 0.12, 0.08], -0.055, 0.011, -0.02, soup);
  disc(0.028, [0.75, 0.72, 0.62], 0.05, 0.012, -0.045, soup);
  disc(0.013, [0.8, 0.38, 0.03], 0.05, 0.014, -0.045, soup);
  box(0.065, 0.085, 0.004, [0.008, 0.03, 0.015], 0.01, 0.035, -0.11, soup).rotation.x = -0.25;
  for (let i = 0; i < 9; i++)
    disc(0.008, [0.08, 0.3, 0.04], Math.sin(i * 5) * 0.07, 0.015, Math.cos(i * 3) * 0.06, soup);
  // your right hand, the sticks, and what's on them
  const hand = new THREE.Group();
  g.add(hand);
  for (const d of [0, 0.022]) {
    const stick = box(0.008, 0.008, 0.25, [0.36, 0.2, 0.08], d, 0, 0.1, hand);
    stick.rotation.x = -0.3;
  }
  const strands = new THREE.Group();
  hand.add(strands);
  for (let i = 0; i < 7; i++)
    box(0.004, 0.1, 0.004, [0.72, 0.54, 0.2], i * 0.006 - 0.008, -0.085, -0.02 + (i % 2) * 0.008, strands);
  put(new THREE.SphereGeometry(0.026, 12, 8), [0.5, 0.3, 0.19], 0.02, 0.055, 0.21, hand).scale.set(1, 0.8, 1.2);
  const arm = put(new THREE.CylinderGeometry(0.022, 0.034, 0.26, 10), [0.02, 0.035, 0.09], 0.07, 0.04, 0.33, hand);
  arm.rotation.set(1.45, 0, -0.35);
  put(new THREE.CylinderGeometry(0.028, 0.02, 0.085, 14), [0.3, 0.45, 0.55], -0.21, 0.043, -0.04, g, {
    transparent: true,
    opacity: 0.55,
  });
  const steamUp = [];
  for (let i = 0; i < 9; i++)
    steamUp.push(
      put(new THREE.SphereGeometry(0.012, 8, 6), [0.8, 0.8, 0.85], 0, 0.1, 0, g, {
        transparent: true,
        opacity: 0.1,
        depthWrite: false,
      }),
    );
  return { g, soup, hand, strands, steamUp };
}
// x: your stool, z: the middle of the counter
function dine(x, z) {
  G.cut(() => {
    const set = bowlSet();
    set.g.position.set(x, 0.996, z + 0.06);
    place.W.add(set.g);
    dining = { ...set, t: 0, was: { x: b.x, z: b.z, h: b.h } };
    Object.assign(b, { x, z: z + 0.6, h: 0, eye: 1.48 });
    G.look.yaw = 0;
    G.look.pitch = 0;
  }, 0.6);
}
function getUp() {
  G.cut(() => {
    place.W.remove(dining.g);
    Object.assign(b, { ...dining.was, eye: 1.62 });
    dining = null;
    G.sub('', 'ごちそうさまでした。 Thanks for the food.', 3);
  }, 0.5);
}
// paying for the pile and sliding off the stool
function payUp() {
  const s = place.sushi;
  G.cut(() => {
    const { n, due } = s.settle();
    S().cash -= due;
    G.store();
    Object.assign(b, { ...place.sushiWas, eye: 1.62 });
    if (n) G.audio?.coin?.();
    G.sub('', n ? `${n} plate${n > 1 ? 's' : ''}, ${yen(due)}. ごちそうさまでした。` : 'Maybe later.', 4);
  }, 0.5);
}
function eating(dt) {
  const d = dining;
  d.t += dt;
  const bites = 6,
    f = Math.min(bites, d.t / 2.1),
    k = f % 1,
    lift = f >= bites ? 0 : Math.sin(Math.min(1, k * 1.25) * Math.PI) ** 0.7,
    left = 1 - f / bites;
  // down into the soup, up toward you, and back
  d.hand.position.set(0.02 + lift * 0.02, 0.085 + lift * 0.2, 0.02 + lift * 0.2);
  d.strands.visible = f < bites && k < 0.62;
  d.soup.position.y = 0.035 + left * 0.047;
  d.soup.scale.setScalar(0.7 + left * 0.3);
  d.steamUp.forEach((p, i) => {
    const u = (d.t * 0.35 + i / 9) % 1;
    p.position.set(Math.sin(i * 4 + d.t) * 0.04, 0.1 + u * 0.22, Math.cos(i * 3 + d.t * 0.7) * 0.04);
    p.scale.setScalar(0.5 + u * 1.4);
    p.material.opacity = (1 - u) * 0.12 * (0.4 + left * 0.6);
  });
  if (f < bites && Math.floor(f) !== d.last) {
    d.last = Math.floor(f);
    G.audio?.tick?.();
  }
}
// sleep on the tatami for a few hours and drive on in daylight
function vend() {
  G.shop({
    title: 'Vending machines',
    sub: 'All lit up and humming. Red label is hot.',
    items: () =>
      MACHINE.map((id) => {
        const [name, price, note, use, hot] = GOODS[id];
        return {
          name,
          price,
          small: hot ? 'Hot' : '',
          note: use || note,
          draw: icon(id),
          off: S().cash < price,
          act: () => {
            S().cash -= price;
            S().bag[id] = (S().bag[id] || 0) + 1;
            G.store();
            G.audio?.clunk();
            return `Clunk. ${name}.`;
          },
        };
      }),
    done: () => {},
  });
}
const play = (what) => () => {
  if (S().cash < 100) return G.sub('', 'You need a hundred yen coin.', 3);
  S().cash -= 100;
  G.store();
  G.audio?.coin?.();
  G.sub(
    '',
    pick(
      what === 'claw'
        ? [
            'The claw picks it up. The claw lets it go.',
            'So close. It is sitting right on the edge.',
            'You got one! A small stuffed cat. It can ride in the back.',
            'Nothing. The claw did not even try.',
          ]
        : [
            'You lose to a nine year old. Twice.',
            'You mash every button and somehow win.',
            'Round one is yours. Round two you would rather not discuss.',
            'The kid next to you offers to teach you.',
          ],
    ),
    5,
  );
};
function tent(k, x, z) {
  for (const e of [-2.1, 2.3]) for (const f of [-1.3, 0.9]) k.q.box(x + e, 1.35, z + f, 0.07, 2.7, 0.07, C.steel);
  k.q.box(x + 0.1, 2.72, z - 0.2, 4.6, 0.07, 2.4, C.navy, 0.05);
}
// the flea market: three used parts off a blue tarp, different every night, cheap
function flea() {
  const all = Object.keys(PARTS).filter((k) => !PARTS[k].look),
    r = rng(S().night * 131 + 7),
    mine = (k) => S().parts.includes(k) || S().trunk.includes(k),
    out2 = [];
  while (out2.length < 3) {
    const k = all[Math.floor(r() * all.length)];
    if (!out2.includes(k)) out2.push(k);
  }
  G.shop({
    title: 'Parts on a blue tarp',
    sub: 'Used, cheap, no returns. What you buy goes in your trunk.',
    items: () =>
      out2.map((k) => {
        const price = Math.round((PARTS[k].price * 0.6) / 500) * 500;
        return {
          name: PARTS[k].name,
          price,
          tag: mine(k) ? 'You have one' : null,
          note: PARTS[k].short,
          draw: partIcon(k),
          off: mine(k) || S().cash < price,
          act: () => {
            S().cash -= price;
            S().trunk.unshift(k);
            G.store();
            G.audio?.coin?.();
            return 'In your trunk. Kenji or Mr. Sato can fit it at the lot.';
          },
        };
      }),
    done: () => {},
  });
}
// the tuner: finished cars for sale, or work on yours
const BUILDS = [
  {
    id: 'rx',
    name: 'Raijin RZ-7',
    note: 'Big turbo, diff, deep wheels. Midnight purple.',
    parts: ['turbo', 'diff', 'coils', 'titan', 'deep'],
    col: 0,
    look: [4, 2, 3, 3, 6, 0, 0, 3, 1],
  },
  {
    id: 'gt',
    name: 'Raijin Skyway',
    note: 'Built to hold a long slide. Wet black, gold wheels.',
    parts: ['turbo', 'diff', 'coils', 'cooler', 'arms', 'wing'],
    col: 0,
    look: [2, 2, 3, 4, 7, 0, 0, 1, 1],
  },
  {
    id: 'sd',
    name: 'Raijin saloon',
    note: 'Four doors, very low, very smooth.',
    parts: ['diff', 'coils', 'twin', 'deep', 'seat'],
    col: 0,
    look: [1, 0, 3, 0, 9, 0, 0, 0, 0],
  },
  {
    id: 'wg',
    name: 'Raijin wagon',
    note: 'Room for tools and four spare wheels.',
    parts: ['coils', 'brace', 'pipe', 'brake'],
    col: 0,
    look: [8, 2, 2, 3, 5, 0, 0, 0, 1],
  },
];
const owned = (id) => id === S().ride || !!S().garage[id];
function dealer() {
  G.shop({
    title: 'Raijin Works: cars',
    sub: 'Finished and ready to drive. Your other cars stay yours.',
    wide: 1,
    items: () =>
      BUILDS.map((v) => {
        const c = GARAGE[v.id],
          price = Math.round((c.price + v.parts.reduce((n, p) => n + PARTS[p].price, 0) * 0.8) / 1000) * 1000;
        return {
          name: v.name,
          price,
          tag: owned(v.id) ? 'You have this model' : null,
          small: v.note,
          note: c.short,
          size: [380, 130],
          draw: (x, w, h) => sidePic(x, v.id, w, h, PAINT[v.look[0]][1]),
          off: owned(v.id) || S().cash < price,
          why: owned(v.id) ? 'You already own one. It keeps its own parts.' : undefined,
          act: () => {
            const s = S();
            s.cash -= price;
            s.garage[v.id] = { parts: [...v.parts], damage: 0, col: v.col, look: [...v.look] };
            swap(s, v.id);
            G.store();
            G.audio?.coin?.();
            refit();
            return `Mr. Arai hands you the keys. The ${v.name} is yours.`;
          },
        };
      }),
    done: () => {},
  });
}
function mods() {
  G.shop({
    title: 'Raijin Works: your car',
    sub: 'New parts, fitted while you wait.',
    items: () => [
      {
        name: 'Your exhaust note',
        tag: 'Listen',
        note: 'Deep or bright, pops or quiet. No charge.',
        size: [32, 32],
        draw: partIcon('pipe'),
        act: () => {
          G.closeShop(true);
          exhaustShop(G, mods);
        },
      },
      ...Object.keys(PARTS).map((k) => {
        const s = S(),
          has = s.parts.includes(k),
          price = PARTS[k].price;
        return {
          name: PARTS[k].name,
          price,
          tag: has ? 'Fitted' : null,
          note: PARTS[k].short,
          draw: partIcon(k),
          off: has || s.cash < price,
          act: () => {
            s.cash -= price;
            if (PIPES.includes(k)) s.parts = s.parts.filter((p) => !PIPES.includes(p));
            s.parts.push(k);
            G.store();
            G.audio?.ratchet?.();
            refit();
            return `${PARTS[k].name} fitted.`;
          },
        };
      }),
    ],
    done: () => {},
  });
}

// ---- out on a trip
const trip = () => S().trip;
// through a door to somewhere else, arriving at p
const stepTo = (at, p) => () => {
  G.audio?.door?.();
  hang.next = { step: 21, o: { at, p } };
  out = 0.01;
};
// ordering at a counter. A real drink at the inn means the futon before the car
function order(text, menu, served, more = [{ text: 'Nothing for now' }]) {
  G.talk([
    {
      who: '',
      text,
      choices: menu
        .map(([name, id, price, line, strong]) => ({
          text: `${name}  ${yen(price)}`,
          do: () => {
            if (S().cash < price) return G.sub('', `That's ${yen(price)}. Not tonight.`, 4);
            S().cash -= price;
            if (strong) S().tipsy = 1;
            G.store();
            G.audio?.coin?.();
            served?.(id);
            G.sub('', line, 5);
          },
        }))
        .concat(more),
    },
  ]);
}
function sleep(line) {
  G.cut(() => {
    const tr = trip();
    if (tr) tr.rested = tr.leg || 'out';
    if (S().tipsy && place.P.door?.step === 25) S().fetch = 1; // somebody brings the car round
    delete S().tipsy;
    G.store();
    place.morning = true;
    if (place.window2) [place.window2[0].visible, place.window2[1].visible] = [false, true];
    G.sub('', line, 6);
  }, 2);
}
// out of the door of somewhere you went into
function outside() {
  const d = place.P.door;
  // in the city you step out on foot and the car waits; anywhere else you stay the night
  if (S().tipsy && d.step !== 25) return G.sub('', 'Not behind the wheel after a drink. The futon is right there.', 5);
  G.audio?.door?.();
  hang.next = { step: d.step, o: d.at ? { at: d.at, p: d.p } : { at: place.back } };
  out = 0.01;
}
// up on a bar stool: your own eyes at counter height, and whatever you ordered in front of you
let perch = null;
function sitAtBar(x, z, text, menu) {
  G.cut(() => {
    perch = { x, z, text, menu, was: { x: b.x, z: b.z, h: b.h }, t: 0, item: null };
    Object.assign(b, { x, z: z + 0.16, h: 0, eye: 1.5 });
    G.look.yaw = 0;
    G.look.pitch = 0;
  }, 0.6);
}
function slideOff() {
  G.cut(() => {
    if (perch.item) place.W.remove(perch.item);
    Object.assign(b, { ...perch.was, eye: 1.62 });
    perch = null;
  }, 0.5);
}
// a glass, a flask and cup, or a small plate
function serve(id) {
  if (perch.item) place.W.remove(perch.item);
  const g = new THREE.Group(),
    add = (geo, c, y, o, x = 0) => {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), ...o }));
      m.position.set(x, y, 0);
      g.add(m);
      return m;
    },
    cyl = (r1, r2, h, c, y, o, x) => add(new THREE.CylinderGeometry(r1, r2, h, 16), c, y, o, x);
  const DRINK = {
    highball: [0.7, 0.68, 0.4],
    tea: [0.35, 0.16, 0.03],
    soda: [0.75, 0.6, 0.15],
    beer: [0.85, 0.45, 0.03],
    beer0: [0.8, 0.5, 0.08],
  };
  const put = (geo, c, y, o, x = 0, z = 0) => {
      const m = add(geo, c, y, o, x);
      m.position.z = z;
      return m;
    },
    round = (r1, r2, h, c, y, x, z) => put(new THREE.CylinderGeometry(r1, r2, h, 16), c, y, {}, x, z);
  if (dish(id, THREE, put, round)) {
    // done
  } else if (DRINK[id]) {
    g.level = cyl(0.034, 0.028, 0.11, DRINK[id], 0.057);
    cyl(0.04, 0.033, 0.14, [0.6, 0.7, 0.8], 0.07, { transparent: true, opacity: 0.3, depthWrite: false });
    if (id.startsWith('beer')) cyl(0.035, 0.035, 0.02, [0.95, 0.92, 0.82], 0.122);
  } else if (id === 'matcha' || id === 'soup') {
    cyl(0.055, 0.038, 0.065, id === 'soup' ? [0.25, 0.05, 0.04] : [0.14, 0.2, 0.16], 0.033);
    cyl(0.048, 0.048, 0.006, id === 'soup' ? [0.2, 0.03, 0.04] : [0.18, 0.3, 0.04], 0.064);
    if (id === 'soup') cyl(0.022, 0.022, 0.012, [0.8, 0.74, 0.58], 0.07);
  } else if (id === 'dango') {
    cyl(0.085, 0.065, 0.015, [0.12, 0.14, 0.2], 0.008);
    const stick = cyl(0.004, 0.004, 0.17, [0.5, 0.36, 0.16], 0.034);
    stick.rotation.z = Math.PI / 2;
    [-0.045, 0, 0.045].forEach((x) => add(new THREE.SphereGeometry(0.022, 10, 8), [0.55, 0.26, 0.05], 0.035, {}, x));
  } else if (id === 'sake') {
    cyl(0.022, 0.038, 0.11, [0.8, 0.78, 0.7], 0.055, {}, -0.05);
    cyl(0.012, 0.02, 0.04, [0.8, 0.78, 0.7], 0.13, {}, -0.05);
    cyl(0.026, 0.018, 0.035, [0.8, 0.78, 0.7], 0.018, {}, 0.06);
  } else {
    cyl(0.085, 0.065, 0.015, [0.12, 0.14, 0.2], 0.008);
    const c = id === 'edamame' ? [0.2, 0.4, 0.06] : [0.45, 0.2, 0.04];
    for (let i = 0; i < 3; i++) {
      const s = add(new THREE.BoxGeometry(0.03, 0.025, 0.11), c, 0.03, {}, -0.045 + i * 0.045);
      s.rotation.y = 0.15 * (i - 1);
    }
  }
  g.position.set(perch.x + 0.02, 1.116, perch.z - 0.43);
  place.W.add(g);
  perch.item = g;
}
const counterTalk = () =>
  order(perch.text, perch.menu, serve, [{ text: 'Get up', do: slideOff }, { text: 'Just sit' }]);
// the bare shell of a small dim room
function pub(k, wood) {
  const q = k.q;
  ground(k, -3.6, 3.6, -3, 3, [0.11, 0.065, 0.035], 1.0);
  for (const x of [-3.65, 3.65]) q.box(x, 1.4, 0, 0.1, 2.8, 6.1, wood);
  for (const z of [-3.05, 3.05]) q.box(0, 1.4, z, 7.4, 2.8, 0.1, wood);
  q.box(0, 2.85, 0, 7.4, 0.1, 6.1, [0.05, 0.03, 0.02]);
  q.box(0, 1.1, 2.98, 1.3, 2.2, 0.03, [0.03, 0.05, 0.1], 0.3);
  for (const x of [-2.2, 2.2]) lantern(k, x, 2.25, -0.4);
  k.L.push({ p: [-1.5, 2.3, -1.4], c: [0.75, 0.42, 0.2], r: 4.5 }, { p: [1.6, 2.3, 0.6], c: [0.5, 0.3, 0.2], r: 4.5 });
}
// a counter with a shelf of bottles lit from behind. kind 0: across the little bar, 1: the inn's
function barCounter(k, x0, kind) {
  const q = k.q,
    mid = x0 + (kind ? 2.1 : 2.0),
    w = kind ? 4.2 : 4.4,
    z = kind ? -1.95 : -1.15,
    back = kind ? -3.5 : -2.9;
  q.box(mid, 0.52, z, w, 1.04, 0.45, [0.16, 0.085, 0.04]);
  q.box(mid, 1.08, z, w + 0.15, 0.07, 0.6, [0.42, 0.25, 0.11]);
  q.box(mid, 1.55, back, w - 0.3, 1.05, 0.04, [0.85, 0.52, 0.22], 0.45);
  for (const y of [1.1, 1.55, 2.0]) {
    q.box(mid, y, back + 0.1, w - 0.3, 0.04, 0.24, [0.2, 0.11, 0.05]);
    if (y < 2)
      for (let x = mid - w / 2 + 0.3, i = 0; x < mid + w / 2 - 0.2; x += 0.19, i++)
        q.box(
          x,
          y + 0.16,
          back + 0.1,
          0.09,
          0.26 + (i % 3) * 0.04,
          0.09,
          [
            [0.05, 0.22, 0.08],
            [0.35, 0.17, 0.03],
            [0.5, 0.52, 0.55],
            [0.3, 0.04, 0.03],
          ][(i + (y > 1.3 ? 2 : 0)) % 4],
          0.2,
        );
  }
  for (let i = 0; i < 4; i++)
    q.box(
      mid - w / 2 + 0.35 + (i % 2) * 0.3 + (i > 1 ? w - 1.0 : 0),
      1.16,
      z - 0.05,
      0.06,
      0.09,
      0.06,
      [0.5, 0.62, 0.7],
      0.08,
    );
}
// a phone booth you can actually use
let call = 0;
function payPhone(k, x, z, h) {
  k.L.push(booth(k.q, k.W, x, z, h));
  k.solid(x - 0.65, x + 0.65, z - 0.65, z + 0.65);
  k.spot(
    x - Math.sin(h) * 1.1,
    z + Math.cos(h) * 1.1,
    'Use the phone',
    () => G.sub('', CALLS[call++ % CALLS.length], 6),
    1.2,
  );
}
function snacks(title = 'Midnight Mart', sub = 'Road snacks.', ids = SHELF) {
  G.shop({
    title,
    sub,
    items: () =>
      ids.map((id) => {
        const [name, price, note] = GOODS[id];
        return {
          name,
          price,
          note,
          draw: icon(id),
          off: S().cash < price,
          act: () => {
            S().cash -= price;
            S().bag[id] = (S().bag[id] || 0) + 1;
            G.store();
            G.audio?.coin?.();
            return `${name}, in the bag.`;
          },
        };
      }),
    done: () => {},
  });
}
const bathroom = () =>
  G.cut(
    () =>
      G.sub(
        '',
        pick([
          'Much better.',
          'Clean, warm seat. Japan thinks of everything.',
          'There is a little button that plays running water. You press it twice.',
          'Better. Now coffee.',
        ]),
        4,
      ),
    1.4,
  );
function toilet(k, x, z) {
  const q = k.q;
  q.box(x, 1.4, z, 3.2, 2.8, 2.6, [0.45, 0.46, 0.44]);
  q.box(x, 2.9, z, 3.6, 0.2, 3.0, C.dark);
  for (const d of [-0.7, 0.7]) q.box(x + d, 1.0, z + 1.32, 0.8, 2.0, 0.05, d < 0 ? C.blue : C.red, 0.05);
  sign(k, 'お手洗い', 'TOILET', x, 2.45, z + 1.34, 2.2, 0.55, 0, '#f1ead8', '#1d2a44');
  k.L.push({ p: [x, 2.4, z + 2], c: [0.9, 1.0, 1.0], r: 4 });
  k.solid(x - 1.6, x + 1.6, z - 1.3, z + 1.35);
  k.spot(x, z + 2.0, 'Use the bathroom', bathroom, 1.8);
}
function yard(k) {
  ground(k, -16, 16, -13, 11, [0.12, 0.12, 0.125]);
  ground(k, -70, -16, -50, 50, [0.08, 0.11, 0.055], 9);
  ground(k, 16, 70, -50, 50, [0.08, 0.11, 0.055], 9);
  ground(k, -16, 16, -50, -13, [0.08, 0.11, 0.055], 8);
  ground(k, -16, 16, 11, 14, [0.11, 0.1, 0.07], 4);
  ground(k, -16, 16, 14, 21, [0.06, 0.06, 0.066], 7);
  ground(k, -16, 16, 21, 50, [0.08, 0.11, 0.055], 8);
  for (let x = -16; x < 16; x += 3) k.q.box(x + 1, 0.012, 17.5, 1.6, 0.01, 0.12, C.yellow, 0.05);
  for (let i = 0; i < 40; i++) {
    const x = -48 + k.r() * 96,
      z = -16 - k.r() * 30,
      h = 4 + k.r() * 6;
    fir(k.q, x, 0.2, z, h, 1.2 + h * 0.18, [0.028, 0.065, 0.032], k.r() * 3, 3, 8);
  }
  lampPost(k, -13, 4);
  lampPost(k, 13, 4);
}
// the near bank, the water, the far shore and its few lights
function lakeShore(k) {
  const q = k.q;
  ground(k, -16, 16, -9, 11, [0.09, 0.11, 0.065]);
  ground(k, -60, -16, -9, 50, [0.08, 0.11, 0.055], 9);
  ground(k, 16, 60, -9, 50, [0.08, 0.11, 0.055], 9);
  ground(k, -16, 16, 11, 14, [0.11, 0.1, 0.07], 4);
  ground(k, -16, 16, 14, 21, [0.06, 0.06, 0.066], 7);
  ground(k, -16, 16, 21, 50, [0.08, 0.11, 0.055], 8);
  // the water, the far shore and its few lights
  q.box(0, -0.75, -9.1, 130, 1.5, 0.3, [0.17, 0.16, 0.13]);
  q.box(0, -0.62, -42, 160, 0.1, 66, [0.05, 0.12, 0.22], 0.3);
  for (let i = 0; i < 90; i++)
    q.box(-45 + k.r() * 90, -0.56, -11 - k.r() * 55, 0.8 + k.r() * 2.4, 0.02, 0.09, [0.34, 0.44, 0.66], 0.5);
  for (let i = 0; i < 70; i++) {
    const x = -75 + i * 2.2;
    fir(q, x, -1, -74 - k.r() * 7, 7 + k.r() * 9, 2.5 + k.r(), [0.025, 0.05, 0.05], k.r() * 3, 3, 7);
  }
  for (let i = 0; i < 12; i++) q.box(-60 + k.r() * 120, 0.2, -72, 0.6, 0.5, 0.2, [1.0, 0.72, 0.36], 2.2);
  for (let i = 0; i < 26; i++) k.W.add(mist(-40 + k.r() * 80, 0.1 + k.r() * 0.8, -14 - k.r() * 45, 10 + k.r() * 16));
  for (let x = -15; x < 15; x += 1.3) if (x < -8 || x > 3) reeds(q, x, -0.6, -9.8 - k.r() * 1.2, k.r);
}
function store(k, x, z, w, jp, en, col, wall) {
  const q = k.q;
  q.box(x, 1.7, z - 1.4, w, 3.4, 3.6, wall);
  q.box(x, 3.55, z - 1.2, w + 0.6, 0.3, 4.4, C.dark);
  const wood = wall[0] > wall[2] * 1.5, // the rest area is timber
    trim = wood ? [0.2, 0.11, 0.05] : [0.42, 0.44, 0.43],
    pane = storefront(w - 1.2, 2.2, wood);
  pane.position.set(x, 1.35, z + 0.45);
  k.W.add(pane);
  // a plinth, pillars at the corners, an awning with its front edge, and things on the roof
  q.box(x, 0.14, z + 0.5, w, 0.24, 0.16, [0.2, 0.2, 0.21]);
  for (const m of [-1, 1]) q.box(x + m * (w / 2 - 0.3), 1.45, z + 0.5, 0.56, 2.9, 0.18, trim);
  q.box(x, 2.54, z + 0.85, w - 0.2, 0.09, 0.9, trim);
  q.box(x, 2.49, z + 1.3, w - 0.2, 0.14, 0.05, wood ? [0.42, 0.24, 0.1] : [0.06, 0.34, 0.17], 0.12);
  for (let d = -w / 2 + 1.2; d < w / 2 - 1; d += 2.6)
    q.box(x + d, 2.47, z + 0.9, 1.1, 0.04, 0.16, [1.0, 0.98, 0.9], 1.5);
  for (const [d, s] of [
    [-w * 0.28, 1.2],
    [w * 0.18, 0.8],
  ]) {
    q.box(x + d, 3.95, z - 1.6, s, 0.5, 0.9, [0.45, 0.46, 0.45]);
    q.box(x + d, 3.95, z - 1.13, s * 0.6, 0.34, 0.03, C.dark);
  }
  // bins, an ice chest and a mat at the door, and the light lying on the ground
  for (const [i, col] of [C.steel, C.blue, C.red].entries()) {
    q.box(x - w / 2 + 0.55 + i * 0.5, 0.45, z + 0.82, 0.42, 0.9, 0.4, col);
    q.box(x - w / 2 + 0.55 + i * 0.5, 0.78, z + 1.03, 0.22, 0.1, 0.02, C.dark);
  }
  if (!wood) {
    q.box(x + w / 2 - 1.3, 0.45, z + 0.85, 1.2, 0.9, 0.6, C.white, 0.12);
    q.box(x + w / 2 - 1.3, 0.93, z + 0.85, 1.14, 0.06, 0.56, [0.3, 0.55, 0.75], 0.5);
  }
  q.box(x + (w - 1.2) * 0.14, 0.02, z + 0.95, 1.3, 0.02, 0.8, [0.1, 0.12, 0.1]);
  q.quad(
    [x - w / 2 + 0.6, 0.016, z + 2.3],
    [x + w / 2 - 0.6, 0.016, z + 2.3],
    [x + w / 2 - 0.6, 0.016, z + 0.6],
    [x - w / 2 + 0.6, 0.016, z + 0.6],
    [0.2, 0.2, 0.19],
    0.12,
  );
  sign(k, jp, en, x, 3.0, z + 0.52, w - 1, 0.8, 0, col, '#ffffff');
  k.L.push({ p: [x, 2.4, z + 2.2], c: [0.75, 0.82, 0.86], r: 7 });
  k.solid(x - w / 2, x + w / 2, z - 3.2, z + 0.5);
}
// a shop front with a real kitchen behind the counter, so whoever serves stands inside it. z: the front face
function kitchen(q, x, z, w, h, depth, open) {
  const wall = [0.28, 0.18, 0.1],
    side = (w - open) / 2;
  q.box(x, h / 2, z - (depth + 0.9) / 2, w, h, depth - 0.9, wall); // the back of the shop
  for (const m of [-1, 1]) q.box(x + m * (open / 2 + side / 2), h / 2, z - 0.45, side, h, 0.9, wall);
  q.box(x, 0.47, z - 0.05, open, 0.94, 0.1, wall); // under the counter
  q.box(x, (2.25 + h) / 2, z - 0.45, open, h - 2.25, 0.9, wall); // over the hatch
  q.box(x, 1.6, z - 0.88, open, 1.35, 0.03, [0.34, 0.2, 0.09], 0.3); // warm back wall
  for (let i = 0; i < 4; i++)
    q.box(x - open * 0.36 + i * open * 0.24, 1.75, z - 0.82, 0.5, 0.04, 0.14, [0.12, 0.07, 0.03]);
}
function noodles(k, x, z) {
  const q = k.q;
  kitchen(q, x, z, 9, 3.4, 4, 6);
  q.box(x, 3.55, z - 1.6, 10.2, 0.25, 5.4, C.dark);
  q.box(x, 0.95, z + 0.3, 6.4, 0.09, 0.55, C.wood);
  for (let i = 0; i < 6; i++) q.box(x - 2.5 + i, 2.2, z + 0.1, 0.9, 0.55, 0.02, C.red, 0.12);
  sign(k, 'らーめん', 'まんぷく', x, 2.95, z + 0.2, 5, 0.7);
  for (let i = 0; i < 5; i++) stool(k, x - 2.4 + i * 1.2, z + 1.0, C.red);
  lantern(k, x - 3.6, 2.1, z + 0.5);
  lantern(k, x + 3.6, 2.1, z + 0.5);
  k.L.push({ p: [x, 2.3, z + 1.4], c: [1.05, 0.72, 0.4], r: 5 });
  k.solid(x - 4.5, x + 4.5, z - 4, z + 0.55);
  k.man(1, x, z - 0.45, 3.14, 'stand', null);
  const bowl = (name, price, line) => () => {
    if (S().cash >= price) dine(x, z + 0.3);
    eat(name, price, line)();
  };
  k.spot(
    x,
    z + 1.9,
    'Sit down for ramen',
    () =>
      G.talk([
        {
          who: 'Ramen man',
          text: 'いらっしゃい！\n"Sit, sit. What will it be?"',
          choices: [
            {
              text: 'Miso ramen',
              do: bowl('ramen', 700, 'Miso ramen, corn and butter on top. You do not want to get back in the car.'),
            },
            { text: 'Shoyu ramen', do: bowl('ramen', 650, 'Shoyu ramen. Clear soup, gone in four minutes.') },
            { text: 'Gyoza only', do: eat('gyoza', 350, 'Six gyoza, crisp on one side.') },
            { text: 'Just looking' },
          ],
        },
      ]),
    2.4,
  );
}
// the one you came to see
function seller(k, x, z) {
  k.man(8, x, z, 3.14, 'stand', 'Seller', () => {
    const tr = trip(),
      l = tr?.l;
    if (!l) return say('Seller', 'Nothing left to sell today. Drive safe.');
    if (tr.got)
      return say(
        'Seller',
        'Enjoy it. Come by again sometime.',
        'There is a good ramen place on the way back, if you have room.',
      );
    const what = l.kind === 'donor' ? 'parts car' : itemName(l);
    return [
      {
        who: 'Seller',
        text: `You found it! I'm ${l.who}. You drove all that way for the ${what}? ${l.line}`,
        choices: [
          {
            text: `Pay ${yen(l.price)}`,
            off: S().cash < l.price || has(S(), l),
            do: () => {
              collect(S(), l);
              tr.got = 1;
              G.store();
              G.audio?.coin?.();
              const done = () => {
                refit();
                G.sub(
                  'Seller',
                  l.kind === 'part'
                    ? "It's in your trunk. Kenji or Mr. Sato can fit it at the lot."
                    : l.kind === 'donor'
                      ? 'Strap it down. I put the good bits in your cab too.'
                      : 'Strapped down tight. It will be in your garage.',
                  6,
                );
              };
              if (l.kind === 'part') done();
              else
                G.cut(() => {
                  G.audio?.ratchet?.();
                  done();
                }, 1.6);
            },
          },
          { text: 'Not today', then: say('Seller', 'No problem. Think about it, I am not going anywhere.') },
        ],
      },
    ];
  });
}
function shelves() {
  const all = Object.keys(PARTS).filter((p) => !PARTS[p].look),
    r = rng((trip()?.seed || S().night) * 13 + 3),
    mine = (p) => S().parts.includes(p) || S().trunk.includes(p),
    out2 = [];
  while (out2.length < 4) {
    const p = all[Math.floor(r() * all.length)];
    if (!out2.includes(p)) out2.push(p);
  }
  G.shop({
    title: 'On the shelves',
    sub: 'Used. What you buy goes in your trunk.',
    items: () =>
      out2.map((p) => {
        const price = Math.round((PARTS[p].price * 0.7) / 500) * 500;
        return {
          name: PARTS[p].name,
          price,
          tag: mine(p) ? 'You have one' : null,
          note: PARTS[p].short,
          draw: partIcon(p),
          off: mine(p) || S().cash < price,
          act: () => {
            S().cash -= price;
            S().trunk.unshift(p);
            G.store();
            G.audio?.coin?.();
            return 'In your trunk.';
          },
        };
      }),
    done: () => {},
  });
}

// ---- the places. Each one fills k and says where you start and where your car is
// who leans on your window, and what they have to say
const WINDOW = {
  Kenji: [
    'Window down. Now it is a meeting.',
    'I was going to go home an hour ago. Then this song came on.',
    'Listen. You can hear a boat. Or my exhaust is coming off.',
  ],
  Tasha: [
    'scoot your seat back, you drive like a grandma',
    'i brought the good gum. do not tell dex',
    'if we sit here long enough somebody will show up with food. it always happens',
  ],
  Mio: [
    'It is nice when nobody is in a hurry.',
    'Your car smells like vanilla. I like it.',
    'The lights on the water. I could look at that for a long time.',
  ],
  Dex: [
    'man, back home you cant just sit in a parking lot like this',
    'you hungry? im always hungry. thats not really a question',
    'turn that up a little. no, little more. there',
  ],
};
// the cockpit has no door of its own, and at a standstill with somebody outside you'd see through it
let door;
function shutDoor(on) {
  if (!door) {
    const d = new Batch();
    d.box(0.8, 0.6, 0.1, 0.07, 0.62, 1.7, [0.035, 0.035, 0.04]);
    d.box(0.77, 0.925, 0.1, 0.13, 0.045, 1.7, [0.015, 0.015, 0.018]);
    d.box(0.74, 0.66, 0.2, 0.08, 0.07, 0.55, [0.06, 0.06, 0.065]);
    door = d.mesh(litMat());
    door.frustumCulled = false;
  }
  if (!on) door.parent?.remove(door);
  else if (door.parent !== mecar.g) mecar.g.add(door);
}
let mecar = null,
  seat = false,
  mate = 0;
const mates = () => Object.keys(WINDOW);
const getOut = () => {
  seat = false;
  shutDoor(false);
  cockpit(null, 0, G);
  b = { x: -1.6, z: 0.2, h: 1.57, eye: 1.62 };
};
const sit = () => {
  seat = true;
};
function chat() {
  const who = mates()[mate % mates().length];
  G.talk([
    {
      who,
      text: pick(WINDOW[who]),
      choices: [
        { text: 'Keep talking', do: () => chat() },
        {
          text: 'Somebody else wanders over',
          do: () => {
            mate++;
            chat();
          },
        },
        { text: 'Get out of the car', do: getOut },
        { text: 'Just sit' },
      ],
    },
  ]);
}

// a place to stop and let the night finish. Take as long as you like: walk about, or leave half way through
const sunriseSpot = (k, x, z) =>
  k.spot(x, z, 'Wait for the sunrise', () => {
    const tr = trip();
    if (tr?.leg === 'back') return G.sub('', 'It is getting on for evening. Mornings are on the way out.', 5);
    if (k.light > 0.8) return G.sub('', 'The sun is already up. It was a good one, by the look of it.', 5);
    k.rise = { t: 0, from: k.light, said: 0 };
    b.h = 0;
    G.look.yaw = G.look.ty = 0;
    G.look.pitch = G.look.tp = 4;
  });
const RISE = [
  [1, 'You settle in to watch. Nobody is in a hurry.'],
  [13, 'The edge of the sky goes pink behind the hills.'],
  [27, 'A crow starts up somewhere. Then a few more.'],
  [42, 'There it is.'],
];
function rising(k, dt, day) {
  const R = k.rise;
  R.t += dt;
  if (RISE[R.said] && R.t > RISE[R.said][0]) G.sub('', RISE[R.said++][1], 5);
  const f = Math.min(1, R.t / 46);
  if (f === 1 && !k.morning) {
    k.morning = k.sunrise = true;
    noteSun(G);
  }
  return Math.max(day, R.from + (1 - R.from) * f * f * (3 - 2 * f));
}

// the trunk: only what you packed at the house, to get out whenever you like
function trunk(k) {
  const have = S().goods || [],
    at = k.P.car,
    back = (d, side = 0) => [
      at[0] - Math.sin(at[2]) * d + Math.cos(at[2]) * side,
      at[1] + Math.cos(at[2]) * d + Math.sin(at[2]) * side,
    ],
    put = (id, make) => {
      (k.out ||= {})[id] ||= (() => {
        const q = new Batch();
        make(q);
        const m = q.mesh(litMat());
        m.frustumCulled = false;
        k.W.add(m);
        return m;
      })();
      k.out[id].visible = true;
    },
    // sitting down turns you to the view
    settle = (eye) => {
      b.eye = eye;
      b.h = 0;
      G.look.yaw = G.look.ty = 0;
      k.low = [b.x, b.z];
    };
  const use = {
    chairs: [
      'Set out the chairs',
      () => {
        const [cx, cz] = back(3.6);
        put('chairs', (q) => {
          for (const x of [cx - 0.7, cx + 0.7]) {
            const z = cz;
            q.box(x, 0.45, z, 0.5, 0.05, 0.46, [0.04, 0.2, 0.13]);
            q.box(x, 0.72, z + 0.22, 0.5, 0.4, 0.05, [0.04, 0.2, 0.13]);
            for (const e of [-0.22, 0.22])
              for (const f of [-0.2, 0.2]) q.box(x + e, 0.22, z + f, 0.03, 0.45, 0.03, [0.4, 0.42, 0.45]);
          }
        });
        Object.assign(b, { x: cx + 0.7, z: cz });
        settle(1.08);
        G.sub('', 'You sit. The chair leans. You let it.', 4.5);
      },
    ],
    blanket: [
      'Get the blanket out',
      () => {
        settle(1.2);
        G.sub('', 'The boot lid is still warm. You pull the blanket round your shoulders.', 4.5);
      },
    ],
    sparklers: [
      'Light the sparklers',
      () => {
        k.spark ||= sparklers(k.W);
        lightUp(k);
      },
    ],
    noodles: [
      'Make cup noodles',
      () => {
        G.audio?.hit?.(900, 0.04, 0.5, 'lowpass');
        G.sub('', 'Hot water, three minutes, lid held down with chopsticks. Best thing all week.', 5);
      },
    ],
    radio: [
      k.boom ? 'Turn the radio off' : 'Put the radio on',
      () => {
        k.boom = !k.boom;
        put('radio', (q) => {
          const [x, z] = back(2.9, 1.3);
          q.box(x, 0.16, z, 0.66, 0.3, 0.18, [0.05, 0.05, 0.07]);
          for (const e of [-0.19, 0.19]) q.box(x + e, 0.16, z + 0.095, 0.2, 0.2, 0.02, [0.3, 0.32, 0.36]);
          q.box(x, 0.36, z, 0.4, 0.03, 0.03, [0.4, 0.42, 0.45]);
        });
        k.out.radio.visible = k.boom;
        G.sub('', k.boom ? 'Somebody across the way turns theirs down to hear yours.' : 'Click. Crickets again.', 4);
      },
    ],
  };
  G.talk([
    {
      who: '',
      text: 'In the trunk, from the house.',
      choices: [
        ...have.filter((id) => use[id]).map((id) => ({ text: use[id][0], do: use[id][1] })),
        { text: 'Shut it' },
      ],
    },
  ]);
}

const PLACES = {
  under: {
    edge: [-24, 24, -20, 16],
    around: '',
    title: ['高架下', 'Under the expressway, between the pillars'],
    car: [-13, 8, 1.3],
    start: [-9.5, 7, 0.8],
    sparks: { x: 7, z: 4 },
    build(k) {
      ground(k, -24, 24, -20, 16, [0.105, 0.105, 0.11]);
      const q = k.q;
      // the road above: a deck, its beams, and a row of fat pillars with painted numbers
      q.box(0, 7.4, -6, 52, 0.9, 11, [0.16, 0.16, 0.165]);
      q.box(0, 8.3, -0.6, 52, 1.0, 0.25, C.con);
      for (let x = -24; x <= 24; x += 4) q.box(x, 6.8, -6, 0.5, 0.45, 11, [0.12, 0.12, 0.125]);
      for (const [i, x] of [-16, -4, 8, 20].entries()) {
        q.box(x, 3.5, -8.5, 1.6, 7, 1.6, C.con);
        q.box(x, 6.6, -8.5, 2.4, 0.7, 8, C.con);
        q.box(x, 0.6, -8.5, 1.68, 1.2, 1.68, [0.55, 0.42, 0.03]);
        sign(k, `P-${41 + i}`, '高架下', x, 2.6, -7.66, 1.1, 0.7, 0, '#e8e6de', '#1d2a44');
        k.solid(x - 0.85, x + 0.85, -9.35, -7.65);
      }
      // trucks going by up top, only their lamps showing over the wall
      for (let i = 0; i < 7; i++) q.box(-21 + i * 6.7 + k.r() * 2, 8.95, -0.6, 0.3, 0.14, 0.1, C.orange, 2.6);
      // azaleas along the kerb, cones closing the far lane
      q.box(0, 0.18, 12.6, 40, 0.36, 1.2, [0.08, 0.1, 0.06]);
      for (let i = 0; i < 90; i++) {
        const x = -19.5 + k.r() * 39,
          z = 12.1 + k.r() * 1.0;
        q.box(x, 0.45, z, 0.34, 0.24, 0.34, [0.04, 0.12, 0.05]);
        if (i % 2) q.box(x, 0.6, z, 0.14, 0.09, 0.14, [0.9, 0.18, 0.45], 0.5);
      }
      for (let x = 12; x <= 22; x += 2.4) cone(k, x, -2.5);
      for (const x of [-20, -2, 16]) {
        q.box(x, 6.45, -5, 1.4, 0.12, 0.35, [1.0, 0.62, 0.2], 3);
        k.L.push({ p: [x, 5.9, -5], c: [1.7, 1.0, 0.35], r: 11 });
      }
      lampPost(k, -19, 10);
      lampPost(k, 19, 10);
      vending(k, 2.8, -8.4, '#b3201c', vendTex);
      k.spot(2.8, -7.3, 'Vending machine', vend, 1.8);
      [
        ['rx', -9, -3.4, 0.12, 2],
        ['s2', -5.2, -3.2, -0.08, 5],
        ['wg', -0.8, -3.5, 0.05, 1],
        ['sd', 6, -3.0, 1.45, 4],
        ['s3', 13, 3, -1.9, 3],
      ].forEach(([n, x, z, h, look], i) =>
        k.car(n, TYPES[n].cols[i % TYPES[n].cols.length], x, z, h, i % 2 === 0, meetLook(look, n)),
      );
      k.man(5, -7.1, -1.2, 2.6, 'can', 'Girl by the pillar', () =>
        say(
          'Girl by the pillar',
          'When a truck goes over, the whole ground hums. I like it.',
          'My dad thinks I am at the library.',
        ),
      );
      k.man(12, 3.6, 0.4, -2.4, 'hips', 'Guy with a white coupe', () =>
        say('Guy with a white coupe', 'It never rains on your car here. Best spot in the city.'),
      );
      for (const [i, x, z, h, p] of [
        [0, -3.2, 0.2, 3.3, 'crossed'],
        [7, -2.0, -0.3, 3.8, 'peace'],
        [14, 9.4, -0.4, -1.2, 'pockets'],
        [2, 10.6, 4.6, -2.0, 'smoke'],
      ])
        k.man(i, x, z, h, p, null);
    },
  },
  windows: {
    edge: [-24, 24, -12, 16],
    around: 'n',
    title: ['窓を開けて', 'Side by side at the sea wall, windows down'],
    car: [0, 0, 0],
    start: [-1.6, 0.2, 1.57],
    seated: 1,
    sparks: { x: -3, z: 2.5 },
    build(k) {
      ground(k, -24, 24, -12, 16, [0.11, 0.11, 0.118]);
      ground(k, -60, 60, -80, -12.6, [0.012, 0.02, 0.038], 9);
      for (let x = -22; x <= 22; x += 2) k.q.box(x, 0.55, -12, 1.9, 0.9, 0.5, C.con);
      lampPost(k, -9, -9);
      lampPost(k, 11, -9);
      lampPost(k, -14, 9);
      // the far shore, its lights on the water, and a big wheel going round
      for (let i = 0; i < 130; i++) {
        const x = -55 + k.r() * 110,
          warm = k.r() < 0.7 ? [1.0, 0.62, 0.22] : [0.55, 0.75, 1.0];
        k.q.box(x, 0.4 + k.r() * k.r() * 5, -70 - k.r() * 8, 0.35, 0.35, 0.3, warm, 2.4);
        if (i % 4 === 0) k.q.box(x, 0.02, -48 - k.r() * 18, 0.12, 0.01, 2.6, warm, 0.8);
      }
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2,
          col = [
            [1.0, 0.25, 0.4],
            [0.3, 0.8, 1.0],
            [1.0, 0.8, 0.25],
          ][i % 3];
        k.q.box(14 + Math.cos(a) * 9, 11 + Math.sin(a) * 9, -68, 0.45, 0.45, 0.3, col, 2.6);
        if (i % 6 === 0) k.q.beam([14, 11, -68], [14 + Math.cos(a) * 9, 11 + Math.sin(a) * 9, -68], 0.08, C.steel);
      }
      k.q.beam([14, 11, -68], [10, 0.5, -68], 0.25, C.steel);
      k.q.beam([14, 11, -68], [18, 0.5, -68], 0.25, C.steel);
      vending(k, -12, -10.6, '#1c4fa0', vendTex);
      k.spot(-12, -9.6, 'Vending machine', vend, 1.8);
      k.car('s2', TYPES.s2.cols[0], 3.2, 0.1, 0, false, meetLook(2, 's2'));
      k.car('kei', TYPES.kei.cols[0], -8.5, -6, 0.3, false, meetLook(1, 'kei'));
      k.window = mates().map((n) => {
        const p = named(n);
        k.W.add(p.g);
        k.people.push(p);
        return p;
      });
    },
  },
  show: {
    title: ['夜のクルマ展', 'The night car show, in the old market hall'],
    indoor: 1,
    room: [11, 9],
    amb: [0.11, 0.1, 0.12],
    car: [7, 3.6, -0.75],
    start: [0, 7.4, 0],
    build(k) {
      const q = k.q,
        wall = [0.1, 0.1, 0.12];
      ground(k, -11, 11, -9, 9, [0.075, 0.075, 0.085], 2.2);
      q.box(0, 2.6, -9.1, 22.4, 5.2, 0.2, wall);
      q.box(0, 2.6, 9.1, 22.4, 5.2, 0.2, wall);
      for (const e of [-1, 1]) q.box(e * 11.1, 2.6, 0, 0.2, 5.2, 18.4, wall);
      q.box(0, 5.3, 0, 22.4, 0.2, 18.4, C.dark);
      for (let x = -9; x <= 9; x += 6) q.box(x, 5.0, 0, 0.18, 0.3, 18, C.steel);
      q.box(0, 1.2, 9.0, 2.4, 2.4, 0.06, [0.25, 0.32, 0.5], 0.3);
      sign(k, '夜のクルマ展', 'NIGHT CAR SHOW', 0, 4.0, -8.95, 11, 1.6, 0, '#5a0f12', '#f6e7b8', 'brush');
      // platforms with a name card, a lamp over each
      const stand = (x, z, turn = 0) => {
        q.box(x, 0.02, z, 3.4, 0.05, 5.2, [0.2, 0.02, 0.04]);
        q.box(x, 4.9, z, 1.4, 0.08, 0.3, [0.95, 0.96, 1.0], 2.6);
        k.L.push({ p: [x, 3.6, z + 0.6], c: turn ? [1.4, 1.1, 0.8] : [1.15, 1.2, 1.35], r: 6 });
      };
      const cards = [
        ['青い流星', 'S. TANAKA'],
        ['紫電', 'M. OKABE'],
        ['白雪', 'Y. HIRO'],
        ['炎', 'SANAE'],
        ['夜桜', 'R. ARAI'],
      ];
      [
        ['s3', -7.2, -4.6, 0.7, 4],
        ['rx', -0.2, -5.0, 1.57, 5],
        ['gt', 6.8, -4.6, -0.7, 2],
        ['sd', -7.2, 2.6, 0.45, 1],
        ['curvy', -0.2, 0.2, 2.4, 6],
      ].forEach(([n, x, z, h, look], i) => {
        stand(x, z, i % 2);
        const c = k.car(n, TYPES[n].cols[i % TYPES[n].cols.length], x, z, h, i !== 2, meetLook(look, n));
        c.g.position.y = 0.05;
        sign(k, cards[i][0], cards[i][1], x + 1.4, 0.75, z + 2.5, 0.9, 0.42, 0, '#f1ead8', '#1d2a44', 'mincho');
        q.box(x + 1.4, 0.28, z + 2.48, 0.05, 0.55, 0.05, C.steel);
      });
      stand(7, 3.6, 1);
      sign(k, 'ゲスト', 'YOUR CAR', 8.6, 0.75, 6.0, 0.9, 0.42, 0, '#f1ead8', '#a4231b', 'mincho');
      // the judges' table, ribbons and cups
      table(k, -7.5, 7.2, 3.0, 0.8);
      for (let i = 0; i < 4; i++) {
        q.box(-8.5 + i * 0.66, 0.95, 7.2, 0.18, 0.34 + (i % 2) * 0.12, 0.18, [0.8, 0.6, 0.15], 0.5);
        q.box(-8.5 + i * 0.66, 0.6, 7.62, 0.14, 0.24, 0.02, [C.red, C.blue, C.yellow, C.green][i], 0.3);
      }
      k.man(8, -7.5, 8.0, 0, 'hips', 'Judge', () => {
        const s = S(),
          n = s.parts.length + (s.look || []).filter(Boolean).length;
        return say(
          'Judge',
          n > 5
            ? 'Your car. Lots of work in it. We give it the craftsman ribbon.'
            : n > 1
              ? 'Your car. Tasteful. We give it the good manners ribbon.'
              : 'Your car. Very honest. We give it the daily driver ribbon.',
          'Every car here gets a ribbon. It is that kind of show.',
        );
      });
      k.man(3, -3.4, -2.2, 2.0, 'crossed', 'Owner of the purple one', () =>
        say('Owner of the purple one', 'I waxed it three times today. Please do not breathe on it.'),
      );
      k.man(12, 3.6, -2.0, -2.2, 'peace', 'Kid with a camera', () =>
        say('Kid with a camera', 'I have used two rolls of film already. My mom is going to be mad.'),
      );
      for (const [i, x, z, h, p] of [
        [5, -5.0, 3.4, -1.6, 'pockets'],
        [1, 2.6, -6.0, 2.0, 'stand'],
        [10, 4.4, 1.0, 1.7, 'can'],
        [14, 9.3, -1.6, -1.4, 'crossed'],
      ])
        k.man(i, x, z, h, p, null);
      k.spot(
        0.4,
        3.6,
        'Vote for a car',
        () =>
          G.talk([
            {
              who: '',
              text: 'A cardboard box with a slot in it. Which one gets your slip of paper?',
              choices: ['青い流星, the blue one', '紫電, the purple one', 'My own. Obviously', 'Think about it'].map(
                (text, i) => ({
                  text,
                  do:
                    i < 3
                      ? () =>
                          G.sub(
                            '',
                            i === 2 ? 'Nobody saw. Probably.' : 'In the box. The owner pretends not to watch.',
                            5,
                          )
                      : undefined,
                }),
              ),
            },
          ]),
        1.8,
      );
      k.solid(-9.2, -5.8, 6.7, 7.7);
    },
  },
  market: {
    edge: [-26, 26, -18, 16],
    around: '',
    title: ['夜市', 'The night market, behind the old rice store'],
    sparks: { x: 3, z: 1 },
    car: [-17, 9, 1.57],
    start: [-13.5, 8.5, 0.75],
    build(k) {
      ground(k, -26, 26, -18, 16);
      for (const x of [-20, -6, 8, 22]) lampPost(k, x, -15);
      lampPost(k, -22, 13);
      lampPost(k, 20, 13);
      for (const [a, c] of [
        [-13, -1],
        [-1, 11],
      ])
        bulbs(k, a, c, 3.4, -6.4);
      // ramen: a counter under a red curtain, stools along the front
      kitchen(k.q, -13, -10.9, 5.4, 3.0, 2.2, 4.4);
      k.q.box(-13, 3.1, -11.7, 5.9, 0.16, 3.0, C.dark);
      k.q.box(-13, 0.95, -10.6, 5.2, 0.09, 0.55, C.wood);
      for (let i = 0; i < 5; i++) k.q.box(-14.9 + i * 0.95, 2.12, -10.78, 0.88, 0.55, 0.02, C.red, 0.12);
      sign(k, 'らーめん', 'ふくろう', -13, 2.72, -10.7, 4.4, 0.62);
      for (let i = 0; i < 4; i++) stool(k, -14.7 + i * 1.15, -9.9, C.red);
      lantern(k, -15.9, 2.0, -10.4);
      lantern(k, -10.1, 2.0, -10.4);
      k.L.push({ p: [-13, 2.2, -9.8], c: [1.05, 0.72, 0.4], r: 4.5 });
      k.solid(-15.7, -10.3, -13.2, -10.35);
      stall(k, -5.5, -11, 'たい焼き', 'TAIYAKI', C.straw);
      for (let i = 0; i < 4; i++) {
        k.q.box(-6.2 + i * 0.45, 1.1, -10.85, 0.3, 0.06, 0.18, [0.55, 0.28, 0.05]);
        k.q.box(-6.03 + i * 0.45, 1.1, -10.85, 0.08, 0.06, 0.24, [0.55, 0.28, 0.05]);
      }
      van(k, 1.2, -11, 'たこ焼き', 'TAKOYAKI', C.yellow, C.red);
      van(k, 8.2, -11, 'うどん', 'UDON', C.white, C.navy);
      vending(k, 13.6, -11, '#b3201c', vendTex);
      vending(k, 14.85, -11, '#1c4fa0', vendTex);
      vending(k, 16.1, -11, '#e8e6de', vendTex);
      // the flea market: tarps with boxes and wheels on them
      k.q.box(17, 0.02, -2, 7, 0.03, 4, C.blue);
      for (let i = 0; i < 7; i++) crate(k, 14.5 + i * 0.85, -3.1, i % 3 ? C.wood : C.steel);
      tires(k, 20.3, -0.8, 3);
      for (let i = 0; i < 5; i++) {
        const x = 14.6 + i * 1.1;
        k.q.box(x, 0.16, -1.4, 0.55, 0.14, 0.55, C.steel);
        k.q.box(x, 0.25, -1.4, 0.22, 0.06, 0.22, C.dark);
      }
      k.q.beam([15, 0.2, -2.3], [19, 0.2, -2.3], 0.09, C.steel);
      sign(k, 'がらくた市', 'USED PARTS', 17, 1.8, -4.1, 3.2, 0.7, 0, '#f1ead8', '#1d2a44');
      k.q.box(17, 0.8, -4.15, 0.08, 1.6, 0.08, C.steel);
      k.solid(13.9, 20.8, -3.5, -1.0);
      k.L.push({ p: [17, 2.6, -1], c: [1.2, 1.05, 0.8], r: 5 });
      // fixing cars on the spot: hood off, jacks, tools, tape
      const fix = k.car('s2', [0.62, 0.48, 0.03], -14, 1.5, 1.75, false, meetLook(3, 's2'));
      jack(k, -13.2, 3.1);
      toolbox(k, -16.2, 3.0);
      tires(k, -17.6, 0.4, 2);
      k.q.box(-11.3, 0.35, 0.3, 1.2, 0.06, 1.5, C.dark);
      const taped = k.car('sedan', [0.55, 0.05, 0.04], -6.5, 1.8, 1.62, false, meetLook(6, 'sedan'));
      for (const [x, y, z, w, h] of [
        [-4.18, 0.62, 1.2, 0.03, 0.09],
        [-4.18, 0.5, 2.3, 0.03, 0.07],
        [-4.2, 0.66, 1.9, 0.03, 0.5],
      ])
        k.q.box(x, y, z, w, h, 0.34, [0.35, 0.36, 0.37], 0.1);
      toolbox(k, -4.0, 3.3);
      // picnic on the asphalt, blankets and a box of oranges
      k.q.box(4, 0.02, 4.5, 2.8, 0.03, 2.2, [0.45, 0.08, 0.1]);
      crate(k, 4.6, 4.2);
      for (let i = 0; i < 9; i++)
        k.q.box(4.4 + (i % 3) * 0.17, 0.46, 4.08 + Math.floor(i / 3) * 0.12, 0.11, 0.1, 0.11, C.orange, 0.2);
      for (const [x, z] of [
        [3.1, 5.0],
        [3.3, 3.9],
        [5.0, 5.2],
      ])
        k.q.box(x, 0.06, z, 0.5, 0.08, 0.5, C.navy);
      k.q.box(3.6, 0.14, 4.6, 0.16, 0.22, 0.16, C.steel);
      // the prize draw
      table(k, 8.5, 3.5, 1.6, 0.8);
      k.q.box(8.5, 0.93, 3.5, 0.45, 0.36, 0.45, C.white);
      sign(k, '福引き', 'ONE TURN ¥300', 8.5, 1.75, 3.1, 2.0, 0.7, 0, '#f1ead8', '#a4231b', 'pop');
      k.q.box(8.5, 0.9, 3.05, 0.06, 1.8, 0.06, C.wood);
      for (let i = 0; i < 4; i++) crate(k, 10.2, 3.2 + i * 0.02, [C.red, C.green, C.blue, C.yellow][i], i * 0.4);
      // cars parked up for the night
      [
        ['s1', 2, -10],
        ['rx', 7, -9],
        ['gt', 13, -8.5],
        ['kei', 1, 14],
        ['curvy', 0, 19],
      ].forEach(([n, x], i) =>
        k.car(
          n,
          TYPES[n].cols[(i + 1) % TYPES[n].cols.length],
          [-8, -2.6, 2.8, 12, 17][i],
          11.5,
          i % 2 ? 0.06 : -0.05,
          i % 3 === 0,
          meetLook(i + 1, n),
        ),
      );
      if (Math.random() < 0.7) {
        const d = k.car('comet', TYPES.comet.cols[0], 22.5, 6.5, -1.75, false, { shiny: 0.34 });
        const q = new Batch();
        for (const e of [-1, 1]) {
          q.quad(
            [e * 0.5, 1.16, -0.25],
            [e * 1.55, 1.75, -0.3],
            [e * 1.55, 1.75, 0.65],
            [e * 0.5, 1.16, 0.7],
            [0.36, 0.37, 0.38],
          );
          q.quad(
            [e * 0.75, 1.32, -0.18],
            [e * 1.35, 1.66, -0.2],
            [e * 1.35, 1.66, 0.55],
            [e * 0.75, 1.32, 0.6],
            [0.02, 0.025, 0.035],
          );
        }
        for (let i = 0; i < 5; i++) q.box(0, 1.06 - i * 0.035, 1.05 + i * 0.17, 1.35, 0.025, 0.07, C.dark);
        const m = q.mesh(litMat());
        m.frustumCulled = false;
        d.g.add(m);
        k.man(9, 20.8, 4.7, 2.3, 'hips', 'Man with the silver car', () =>
          say(
            'Man with the silver car',
            'Yes, the doors go up. Everybody asks.',
            "It's not fast. I just like how people look at it.",
          ),
        );
        k.flag = 'comet';
      }
      const supper = (price, line) => () => {
        if (S().cash >= price) dine(-13.55, -10.6);
        eat('ramen', price, line)();
      };
      k.man(1, -13, -11.35, 3.14, 'stand', 'Ramen man', () => [
        {
          who: 'Ramen man',
          text: 'いらっしゃい！\n"Welcome! Miso or soy tonight?"',
          choices: [
            {
              text: 'Miso ramen',
              do: supper(700, 'A big bowl of miso ramen. Your glasses would fog up, if you wore any.'),
            },
            { text: 'Soy ramen', do: supper(650, 'Soy ramen with an egg in it. Very good.') },
            { text: 'Just looking' },
          ],
        },
      ]).hide = 1;
      k.man(4, -5.5, -11.0, 3.14, 'stand', null);
      k.spot(
        -5.5,
        -10,
        'Buy taiyaki',
        eat('taiyaki', 150, 'A hot fish cake full of sweet bean. You burn your mouth a little.'),
        2.0,
      );
      k.man(12, 1.5, -11.0, 3.14, 'stand', null);
      k.spot(1.5, -9.8, 'Buy takoyaki', eat('tako', 400, 'Six takoyaki with far too much sauce. Perfect.'), 2.0);
      k.man(7, 8.5, -11.0, 3.14, 'stand', null);
      k.spot(
        8.5,
        -9.8,
        'Buy udon',
        eat('udon', 450, 'Udon off the back of a little truck. Warm all the way down.'),
        2.0,
      );
      k.spot(-13, -9.4, 'Sit at the ramen counter', () => G.talk(k.talks['Ramen man']()), 2.6);
      k.spot(14.85, -10.2, 'Vending machines', vend, 2.4);
      // the game corner
      tent(k, -20.5, -9.6);
      for (const [x, hue] of [
        [-22.2, C.blue],
        [-20.8, C.red],
      ]) {
        k.q.box(x, 0.85, -10.4, 0.9, 1.7, 0.7, hue);
        k.q.box(x, 1.25, -10.03, 0.7, 0.55, 0.04, [0.3, 0.75, 1.0], 1.4);
        k.q.box(x, 0.85, -9.95, 0.75, 0.07, 0.25, C.dark);
        k.q.box(x - 0.12, 0.94, -9.95, 0.05, 0.12, 0.05, C.red, 0.6);
        k.solid(x - 0.47, x + 0.47, -10.8, -9.85);
      }
      k.q.box(-18.9, 0.5, -10.4, 1.1, 1.0, 0.9, C.yellow);
      for (const e of [-1, 1])
        for (const f of [-1, 1]) k.q.box(-18.9 + e * 0.52, 1.45, -10.4 + f * 0.42, 0.05, 0.9, 0.05, C.steel);
      k.q.box(-18.9, 1.95, -10.4, 1.1, 0.14, 0.9, C.yellow);
      for (let i = 0; i < 9; i++)
        k.q.box(
          -19.2 + (i % 3) * 0.3,
          1.09,
          -10.6 + Math.floor(i / 3) * 0.2,
          0.18,
          0.16,
          0.16,
          [C.red, C.white, C.green][i % 3],
          0.2,
        );
      k.q.beam([-18.9, 1.9, -10.4], [-18.9, 1.55, -10.4], 0.02, C.steel);
      k.solid(-19.5, -18.3, -10.9, -9.9);
      sign(k, 'ゲーム', 'GAMES', -20.5, 3.15, -9.0, 3.0, 0.55, 0, '#1d2a44', '#ffdf6a');
      k.L.push({ p: [-20.5, 2.2, -8.8], c: [0.6, 0.9, 1.4], r: 4.5 });
      k.spot(-20.8, -9.1, 'Play the fighting game (¥100)', play('fight'), 1.7);
      k.spot(-18.9, -9.1, 'Try the claw (¥100)', play('claw'), 1.7);
      k.man(15, -22.2, -9.3, 0.0, 'work', null);
      k.man(14, 17.5, -4.4 + 1.0, 3.1, 'crossed', null);
      k.spot(17, -0.6, 'Look through the parts', flea, 2.8);
      k.man(2, -12.4, 1.0, -1.4, 'work', 'Guy fixing a car', () =>
        say(
          'Guy fixing a car',
          "Clutch. In a parking lot. Don't tell my mom.",
          'Hand me the fourteen millimeter if you see it.',
        ),
      );
      k.man(6, -4.0, 0.4, -1.2, 'hips', 'Proud owner', () =>
        say('Proud owner', 'Look at that tape. Three colors of history.', "It's ugly and I love it."),
      );
      const ears = k.man(3, 2.2, 1.0, 0.3, 'peace', 'Girl in a bear hat', () =>
        say('Girl in a bear hat', 'Peace! Did you get my good side?', "It's warm, okay? Stop laughing."),
      );
      hat(ears, 'ears', [0.3, 0.17, 0.08]);
      const santa = k.man(10, 3.6, 3.2, 2.6, 'can', 'Guy in a Santa hat', () =>
        say('Guy in a Santa hat', "It's almost Christmas. Have an orange."),
      );
      hat(santa, 'santa', C.red);
      const cow = k.man(5, 5.4, 5.6, -0.9, 'wave', 'Cow girl', () =>
        say('Cow girl', 'Moo. I lost a bet.', 'The blanket is for anyone who is cold. Sit down.'),
      );
      hat(cow, 'ears', [0.62, 0.6, 0.56]);
      k.man(8, -1.0, 6.5, 0.2, 'wave', 'Cone megaphone guy', () =>
        say('Cone megaphone guy', 'ATTENTION! Somebody left their lights on!', "It's me. It was my car."),
      );
      cone(k, -0.85, 6.0);
      k.man(13, 8.6, 2.6, 3.14, 'stand', 'Prize draw lady', () => [
        {
          who: 'Prize draw lady',
          text: 'One turn is three hundred yen. No blanks!',
          choices: [
            {
              text: 'Spin it (¥300)',
              do: () => {
                if (S().cash < 300) return G.sub('', 'Not enough yen.', 3);
                S().cash -= 300;
                const roll = pick([
                  ['A box of tissues.', 0],
                  ['A tiny keychain car.', 0],
                  ['Tape. A whole roll.', 'tape'],
                  ['A hot can of coffee.', 'coffee'],
                  ['Ring the bell! An envelope with ¥3,000.', 3000],
                  ['Work gloves.', 'gloves'],
                ]);
                if (typeof roll[1] === 'string') S().bag[roll[1]] = (S().bag[roll[1]] || 0) + 1;
                else S().cash += roll[1];
                G.store();
                G.audio?.ding?.();
                G.sub('Prize draw lady', `Clack, clack... ${roll[0]}`, 5);
              },
            },
            { text: 'No thanks' },
          ],
        },
      ]);
      // the video crew
      const cam = k.man(11, -9.5, 5.5, 2.0, 'stand', 'Video crew', () => [
        {
          who: 'Video crew',
          text: "We're making a video about night meets. Can we ask you one thing? Why cars?",
          choices: [
            { text: 'The people', then: say('Video crew', 'Good answer. Everybody says horsepower.') },
            { text: 'The noise', then: say('Video crew', 'Ha! Can you do the noise? ...Perfect, got it.') },
            {
              text: 'I just like driving at night',
              then: say('Video crew', "That's the one. That goes at the end of the tape."),
            },
          ],
        },
      ]);
      k.q.box(-9.25, 1.42, 5.32, 0.16, 0.14, 0.3, C.dark);
      k.q.box(-9.25, 1.42, 5.14, 0.07, 0.07, 0.05, [0.2, 0.4, 0.9], 1.2);
      k.man(2, -10.6, 6.0, 1.7, 'stand', null);
      k.q.beam([-10.45, 1.1, 5.95], [-9.9, 2.0, 5.6], 0.03, C.steel);
      k.q.box(-9.85, 2.05, 5.57, 0.22, 0.14, 0.14, C.dark);
      for (const [i, x, z, h, p] of [
        [0, -8.5, -8.4, 0.2, 'pockets'],
        [15, 0.2, -8.2, -0.4, 'can'],
        [6, 6.6, -8.0, 0.5, 'smoke'],
        [9, -16, -2.4, 2.8, 'crossed'],
        [12, 10.5, 9.0, 0.4, 'hips'],
      ])
        k.man(i, x, z, h, p, null);
      k.pet = dog();
      k.pet.g.position.set(1, 0, 2);
      k.W.add(k.pet.g);
    },
  },
  rc: {
    edge: [-18, 18, -14, 13],
    around: '',
    title: ['ラジドリ大会', 'RC drift day, the warehouse lot'],
    car: [-12, 9, 1.57],
    start: [-9, 7, 0.9],
    build(k) {
      ground(k, -18, 18, -14, 13);
      for (const [x, z] of [
        [-15, -11],
        [15, -11],
        [-15, 9],
        [15, 9],
      ])
        lampPost(k, x, z);
      bulbs(k, -8, 8, 3.2, -5.2);
      // the little course
      for (let i = 0; i < 44; i++) {
        const a = (i / 44) * Math.PI * 2;
        for (const [rx, rz] of [
          [7.6, 4.4],
          [4.4, 1.6],
        ])
          k.q.box(Math.cos(a) * rx, 0.03, -0.5 + Math.sin(a) * rz, 0.14, 0.06, 0.14, i % 2 ? C.white : C.red, 0.15);
      }
      for (let i = 0; i < 5; i++) cone(k, -3 + i * 1.5, -0.5);
      k.rc = ['s1', 's2', 's3', 'rx'].map((n, i) => {
        const c = makeCar(n, TYPES[n].cols[i % TYPES[n].cols.length], false, meetLook([0, 3, 2, 6][i], n));
        c.g.scale.setScalar(0.13);
        for (const s of c.shine) s.visible = false;
        c.under.visible = false;
        k.W.add(c.g);
        return { g: c.g, q: i / 4, v: 0.11 + i * 0.006 };
      });
      // the bracket, on a whiteboard
      const bm = new THREE.Mesh(
        new THREE.PlaneGeometry(3.4, 2.1),
        signMat(
          canvasTex(680, 420, (c, w, h, _tk = 1) => {
            c.fillStyle = '#eef0ec';
            c.fillRect(0, 0, w, h);
            c.strokeStyle = '#222';
            c.lineWidth = 5;
            c.fillStyle = '#1b2440';
            c.font = '900 42px "Yuji Syuku","Noto Sans JP",serif';
            c.fillText('ラジドリ大会 2002', 150, 56);
            const names = ['ケンジ', 'ミオ', 'ダイ', 'タシャ', 'ユウ', 'デックス', 'サト', 'ナオ'];
            c.font = '700 30px "Noto Sans JP",sans-serif';
            names.forEach((n, i) => {
              const y = 110 + i * 38;
              c.fillText(n, 30, y);
              c.beginPath();
              c.moveTo(160, y - 10);
              c.lineTo(220, y - 10);
              if (i % 2 === 0) c.lineTo(220, y + 28);
              c.stroke();
            });
            for (let i = 0; i < 4; i++) {
              const y = 119 + i * 76;
              c.beginPath();
              c.moveTo(220, y);
              c.lineTo(340, y);
              if (i % 2 === 0) c.lineTo(340, y + 76);
              c.stroke();
            }
            for (let i = 0; i < 2; i++) {
              const y = 157 + i * 152;
              c.beginPath();
              c.moveTo(340, y);
              c.lineTo(490, y);
              if (!i) c.lineTo(490, y + 152);
              c.stroke();
            }
            c.beginPath();
            c.moveTo(490, 233);
            c.lineTo(640, 233);
            c.stroke();
            c.fillStyle = '#b3201c';
            c.fillText('優勝？', 540, 215);

            if (_tk >= 2) {
              c.save();
              c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
              const _g = c.createLinearGradient(0, 0, 0, h);
              _g.addColorStop(0, 'rgba(255,255,255,0.06)');
              _g.addColorStop(1, 'rgba(0,0,0,0.1)');
              c.fillStyle = _g;
              c.fillRect(0, 0, w, h);
              c.restore();
            }
          }),
          0.85,
        ),
      );
      bm.position.set(10.6, 1.7, -5.4);
      bm.rotation.y = -0.45;
      k.W.add(bm);
      k.q.box(10.65, 0.35, -5.45, 0.1, 0.7, 0.1, C.steel);
      k.solid(9, 12.2, -6.3, -4.7);
      table(k, -1, -6.4, 3.2, 0.9);
      for (let i = 0; i < 3; i++) stool(k, -2 + i, -7.3);
      k.q.box(0.3, 0.92, -6.4, 0.5, 0.34, 0.35, C.blue);
      sign(k, '賞品', 'PRIZE', 0.3, 1.28, -6.2, 0.6, 0.25);
      van(k, -9, -8.6, 'たこ焼き', 'TAKOYAKI', C.yellow, C.red);
      k.car('s3', TYPES.s3.cols[0], -12, -1, 0.05, false, meetLook(2, 's3'));
      k.car('s2', [0.05, 0.14, 0.45], -12, -6, -0.08, false, meetLook(4, 's2'));
      k.car('wagon', TYPES.wagon.cols[1], 13, 3, 3.1, true);
      k.car('s1', [0.62, 0.4, 0.02], 13, 8.5, 3.15, false, meetLook(0, 's1'));
      k.man(1, -1.6, -7.3, 3.14, 'stand', 'Judge', () =>
        say(
          'Judge',
          'Points for angle. Points for style. No points for hitting my cone.',
          'My nephew is winning. That is a coincidence.',
        ),
      );
      k.man(4, 8.6, 3.4, -0.9, 'work', 'Kid with a controller', () => [
        {
          who: 'Kid with a controller',
          text: 'Want a go? Easy on the throttle.',
          choices: [
            {
              text: 'Sure',
              do: () =>
                G.sub(
                  '',
                  pick([
                    'You spin it twice and then do one beautiful slide. Everyone claps.',
                    'You drive it under the takoyaki van. It takes a while to get it out.',
                    'Three corners, no cones. The kid looks worried.',
                  ]),
                  6,
                ),
            },
            { text: "I'll watch" },
          ],
        },
      ]);
      k.man(7, -9, -8.3, 3.14, 'stand', null);
      k.spot(-9, -7.2, 'Buy takoyaki', eat('tako', 400, 'Takoyaki, burning hot, on a paper boat.'), 2.0);
      for (const [i, x, z, h, p] of [
        [0, -6.5, 4.8, 0.7, 'crossed'],
        [3, -2.0, 5.6, 0.1, 'work'],
        [9, 3.0, 5.4, -0.2, 'work'],
        [12, -9.4, 0.4, 1.7, 'peace'],
        [5, 6.0, -5.6, 3.3, 'hips'],
        [15, 11.8, -3.6, 4.5, 'can'],
      ])
        k.man(i, x, z, h, p, null);
    },
  },
  fire: {
    edge: [-24, 24, -24, 18],
    around: 'n',
    title: ['花火', 'Fireworks at the dead junction by the port'],
    sparks: { x: 3, z: 3 },
    car: [-11, 8, 1.2],
    start: [-8, 6, 0.8],
    fireworks: 1,
    build(k) {
      ground(k, -24, 24, -24, 18, [0.11, 0.11, 0.115]);
      for (let i = -22; i < 18; i += 3) {
        k.q.box(0, 0.006, i, 0.15, 0.012, 1.6, C.yellow);
        k.q.box(i, 0.006, -3, 1.6, 0.012, 0.15, C.yellow);
      }
      for (let i = 0; i < 9; i++) k.q.box(-3.6 + i * 0.9, 0.007, -8, 0.45, 0.012, 2.6, C.white);
      lampPost(k, -13, -12, 7);
      lampPost(k, 13, 7, 7);
      for (const [x, w, h] of [
        [-19, 8, 9],
        [-8, 10, 6],
        [6, 9, 12],
        [18, 9, 7],
      ]) {
        k.q.box(x, h / 2, -30, w, h, 6, [0.06, 0.06, 0.07]);
        for (let i = 0; i < 6; i++)
          if (k.r() < 0.6)
            k.q.box(
              x - w / 2 + 1 + (i * (w - 2)) / 5,
              1.5 + k.r() * (h - 2),
              -26.9,
              0.7,
              0.8,
              0.05,
              [0.75, 0.6, 0.35],
              0.7,
            );
      }
      sign(k, '港第三倉庫', '', -8, 3.6, -26.8, 7, 1.4, 0, '#2a2a2c', '#e8e4d8', 'mincho');
      k.car('s3', TYPES.s3.cols[0], 6, 1, -0.9, false, meetLook(2, 's3'));
      k.car('gt', TYPES.gt.cols[2], 9, -5, 0.3, false, meetLook(5, 'gt'));
      k.car('kei', TYPES.kei.cols[0], -10, -4, 1.7, false, meetLook(1, 'kei'));
      crate(k, -2, 2.5);
      for (let i = 0; i < 3; i++)
        k.q.beam([-2.1 + i * 0.1, 0.4, 2.45], [-2.0 + i * 0.14, 0.75, 2.4 + i * 0.05], 0.015, C.red);
      k.hands = [];
      for (const [i, x, z, h] of [
        [3, -3.2, -1.0, 0.6],
        [5, -1.0, -1.6, -0.1],
        [10, 1.4, -0.8, -0.7],
      ]) {
        k.man(i, x, z, h + 3.14 * 0, 'wave', null);
        k.hands.push([x + Math.sin(h) * 0.35, 1.05, z - Math.cos(h) * 0.35]);
      }
      k.man(8, 1.2, 2.8, -2.4, 'hips', 'Guy with a lighter', () => [
        {
          who: 'Guy with a lighter',
          text: 'I bought the big ones. Want to light one?',
          choices: [
            {
              text: 'Light it',
              do: () => {
                k.boom = 3;
                G.sub('Guy with a lighter', 'Back up, back up! ...Oh, that was a good one.', 5);
              },
            },
            { text: 'You do it', then: say('Guy with a lighter', 'Coward. Fine.') },
          ],
        },
      ]);
      k.man(13, -5.6, 3.4, 1.1, 'crossed', 'Girl on the curb', () =>
        say(
          'Girl on the curb',
          "Somebody's going to call the police.",
          "They won't. The police are over there watching too.",
        ),
      );
      for (const [i, x, z, h, p] of [
        [0, 4.0, 3.8, -0.5, 'can'],
        [7, -7.6, -1.4, 1.5, 'pockets'],
        [12, 7.4, 4.2, -0.9, 'peace'],
      ])
        k.man(i, x, z, h, p, null);
    },
  },
  karaoke: {
    title: ['カラオケ', 'Utahime karaoke, room 3'],
    indoor: 1,
    car: null,
    start: [0, 2.4, 0],
    build(k) {
      const q = k.q;
      ground(k, -3.6, 3.6, -3.4, 3.4, [0.1, 0.05, 0.08], 1.2);
      q.box(0, 1.5, -3.45, 7.4, 3, 0.1, [0.1, 0.07, 0.2]);
      q.box(0, 1.5, 3.45, 7.4, 3, 0.1, [0.1, 0.07, 0.2]);
      for (const e of [-1, 1]) q.box(e * 3.65, 1.5, 0, 0.1, 3, 7, [0.14, 0.07, 0.18]);
      q.box(0, 3.05, 0, 7.4, 0.1, 7, C.dark);
      for (const e of [-1, 1]) {
        q.box(e * 3.1, 0.3, 0, 0.9, 0.5, 4.6, C.red);
        q.box(e * 3.45, 0.75, 0, 0.25, 0.7, 4.6, C.red);
        k.solid(e > 0 ? 2.65 : -3.6, e > 0 ? 3.6 : -2.65, -2.3, 2.3);
      }
      table(k, 0, 0, 1.6, 2.2, 0.45);
      for (let i = 0; i < 6; i++)
        q.box(-0.5 + (i % 3) * 0.5, 0.58, -0.7 + i * 0.27, 0.09, 0.22, 0.09, [C.green, C.straw, C.white][i % 3], 0.2);
      q.box(0.35, 0.5, 0.75, 0.4, 0.04, 0.28, C.white, 0.5);
      k.screen = canvasTex(512, 288, () => {});
      const tv = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.46), signMat(k.screen, 1.0));
      tv.position.set(0, 1.85, -3.37);
      k.W.add(tv);
      q.box(0, 1.85, -3.41, 2.8, 1.66, 0.04, C.dark);
      for (const x of [-2, 2]) {
        q.box(x, 2.3, -3.3, 0.45, 0.7, 0.25, C.dark);
        q.box(x, 2.96, 0, 0.2, 0.05, 3.4, x < 0 ? [0.3, 0.3, 1.0] : [1.0, 0.2, 0.6], 2.0);
      }
      k.L.push(
        { p: [-2, 2.6, 0], c: [0.5, 0.5, 1.5], r: 6 },
        { p: [2, 2.6, 0], c: [1.4, 0.35, 0.8], r: 6 },
        { p: [0, 1.9, -2.6], c: [0.7, 0.8, 1.0], r: 4 },
      );
      k.man(6, -2.4, -1.3, 1.7, 'can', 'Friend with the tambourine', () =>
        say('Friend with the tambourine', 'I only play tambourine. It is a serious job.'),
      );
      k.man(3, 2.4, 0.9, -1.6, 'peace', 'Friend with the song book', () =>
        say('Friend with the song book', 'Page two hundred is all sad songs. Do not let Kenji near it.'),
      );
      k.man(11, -0.9, -2.4, 2.9, 'wave', null);
      k.man(14, 2.3, -1.4, -1.5, 'crossed', null);
      k.spot(
        0.3,
        0.9,
        'Pick a song',
        () =>
          G.talk([
            {
              who: '',
              text: 'The song book is as thick as a phone book.',
              choices: ['Night Highway', 'Sideways Heart', 'Summer Bus Stop']
                .map((n, i) => ({
                  text: n,
                  do: () => {
                    k.song = {
                      n,
                      t: 0,
                      words: [
                        ['夜の道は', 'まっすぐじゃない', 'ライトを消すな', 'もう一周！'],
                        ['ハンドル切って', '胸が横すべり', 'きみのテールを', '追いかける'],
                        ['バス停で待つ', 'ぬるいジュース', '夏が終わる', 'また来るよ'],
                      ][i],
                    };
                    G.audio?.ding?.();
                    G.sub('', `You sing "${n}". Loudly. Nobody is here to judge, except all of your friends.`, 6);
                  },
                }))
                .concat([{ text: 'Not yet' }]),
            },
          ]),
        2.2,
      );
    },
  },
  shop: {
    edge: [-13, 13, -9, 10],
    around: '',
    title: ['夏の夜', 'Behind the shop, a summer night'],
    sparks: { x: 2.5, z: -1.5 },
    car: [-8, 6, 1.4],
    start: [-5, 5, 0.8],
    build(k) {
      ground(k, -13, 13, -9, 10);
      lampPost(k, -11, -3);
      const q = k.q,
        wall = [0.34, 0.35, 0.34];
      q.box(0, 2.2, -8.6, 18, 4.4, 0.4, wall);
      for (let x = -8.8; x < 9; x += 0.45) q.box(x, 2.2, -8.38, 0.08, 4.4, 0.04, [0.28, 0.29, 0.28]);
      q.box(1, 1.3, -8.36, 7, 2.6, 0.04, [0.9, 0.68, 0.35], 0.55);
      q.box(1, 2.35, -8.3, 7.2, 1.1, 0.08, C.steel);
      for (let i = 0; i < 5; i++) q.box(1, 1.9 + i * 0.2, -8.25, 7.2, 0.03, 0.02, C.dark);
      sign(k, 'さとう自動車', 'OIL, TIRES, TEA', 1, 3.7, -8.3, 6.4, 0.9, 0, '#f1ead8', '#1d2a44', 'mincho');
      k.solid(-9, 9, -9, -8.2);
      k.L.push({ p: [1, 2.0, -7.4], c: [1.6, 1.15, 0.6], r: 6 });
      // the green sofa, the old PC, the stools
      q.box(-5.5, 0.35, -6.4, 2.6, 0.5, 1.0, C.green);
      q.box(-5.5, 0.85, -6.85, 2.6, 0.75, 0.28, C.green);
      for (const e of [-1, 1]) q.box(-5.5 + e * 1.35, 0.65, -6.4, 0.22, 0.55, 1.0, C.green);
      k.solid(-6.95, -4.05, -7.0, -5.9);
      table(k, 3.6, -6.3, 1.4, 0.8);
      q.box(3.6, 1.0, -6.45, 0.55, 0.45, 0.45, [0.55, 0.53, 0.45]);
      q.box(3.6, 1.02, -6.21, 0.42, 0.33, 0.02, [0.25, 0.55, 0.9], 1.3);
      q.box(3.6, 0.77, -6.1, 0.5, 0.04, 0.2, [0.55, 0.53, 0.45]);
      k.L.push({ p: [3.6, 1.3, -5.4], c: [0.5, 0.75, 1.2], r: 2.4 });
      stool(k, 3.6, -5.2);
      stool(k, -1.6, -4.2);
      stool(k, -0.4, -3.6, C.blue);
      stool(k, 0.9, -4.3, C.red);
      crate(k, -0.4, -5.0);
      for (let i = 0; i < 5; i++) q.box(-0.6 + i * 0.1, 0.47, -5.0 + (i % 2) * 0.1, 0.09, 0.14, 0.09, C.straw, 0.2);
      q.box(-3.3, 0.55, -5.8, 0.06, 1.1, 0.06, C.steel);
      q.box(-3.3, 1.2, -5.75, 0.5, 0.5, 0.12, C.white);
      tires(k, 7.8, -7.4, 5);
      tires(k, 8.6, -6.5, 3);
      toolbox(k, 6.2, -6.8);
      q.box(-8.2, 0.5, -7.2, 0.8, 1.0, 0.5, C.red);
      const c = k.car('s1', TYPES.s1.cols[0], 6, 0.5, -0.5, false, meetLook(0, 's1'));
      jack(k, 5.0, 1.7);
      k.car('wg', TYPES.wg.cols[0], 10.5, 4, 0.1, true);
      k.man(2, -5.9, -6.0, 3.4, 'can', 'Friend on the sofa', () =>
        say('Friend on the sofa', "Don't move. I finally got comfortable.", 'This sofa has been outside since 1998.'),
      );
      k.man(9, 3.5, -5.1, 3.14, 'work', 'Guy at the computer', () =>
        say(
          'Guy at the computer',
          'Look, somebody is selling a whole engine for twenty thousand yen.',
          "It says 'ran when parked'. Should I?",
        ),
      );
      for (const [i, x, z, h] of [
        [4, 2.6, -4.6, 3.6],
        [6, 4.6, -4.7, 2.7],
      ])
        k.man(i, x, z, h, 'crossed', null);
      k.man(0, -1.7, -3.9, 0.9, 'smoke', 'Mr. Sato', () =>
        say('Mr. Sato', '夏はいいな。\n"Summer is good."', '"Drink something. You look hot."'),
      );
      k.spot(
        -0.4,
        -5.0,
        'Take a cold bottle',
        () => G.sub('', 'Barley tea out of a bucket of ice. Nobody is counting.', 4),
        1.8,
      );
    },
  },
  // ---- places along the way on a trip. The light is whatever time of morning you get there
  konbini: {
    title: ['コンビニ', 'Midnight Mart, by the road'],
    road: 1,
    car: [-9, 6, 1.45],
    start: [-6, 5, 0.6],
    build(k) {
      yard(k);
      store(k, -1, -8, 13, 'ミッドナイトマート', 'OPEN 24 HOURS', '#0f5a2c', [0.6, 0.6, 0.56]);
      vending(k, 7.4, -5.6, '#b3201c', vendTex);
      vending(k, 8.65, -5.6, '#1c4fa0', vendTex);
      k.spot(8.0, -4.6, 'Vending machines', vend, 1.8);
      toilet(k, -10.2, -7.2);
      k.man(4, 1.4, -5.4, 3.14, 'stand', null);
      k.spot(-1, -5.0, 'Go inside', stepTo('konbiniIn'), 2.6);
      payPhone(k, 10.6, -3.4, 0.5);
      k.car('ktruck', TYPES.ktruck.cols[0], 11.5, 3, -0.3, true);
      k.man(9, -5.2, -4.6, 2.4, 'can', 'Truck driver', () =>
        say(
          'Truck driver',
          "I've been up since yesterday. The nikuman here is the reason I'm alive.",
          'Where are you headed? ...Nice day for it.',
        ),
      );
    },
  },
  rest: {
    title: ['道の駅', 'A rest area up in the hills'],
    road: 1,
    car: [-9, 6, 1.45],
    start: [-6, 5, 0.5],
    build(k) {
      yard(k);
      store(k, 0, -9, 12, '道の駅', 'REST AREA', '#14508a', [0.3, 0.2, 0.11]);
      toilet(k, -10, -8);
      for (const x of [8.2, 9.45, 10.7])
        vending(k, x, -6, x > 9 ? (x > 10 ? '#e8e6de' : '#1c4fa0') : '#b3201c', vendTex);
      k.spot(9.45, -5.0, 'Vending machines', vend, 2.0);
      k.spot(-3.6, -7.6, 'Go inside', stepTo('restIn'), 1.8);
      payPhone(k, -7.4, -4.6, -0.4);
      k.car('ktruck', TYPES.ktruck.cols[2], 12, 1.5, 0.25, true);
      for (const x of [-3.6, 4.2]) {
        table(k, x, -3.2, 1.8, 0.7, 0.7);
        stool(k, x - 0.5, -2.4);
        stool(k, x + 0.5, -2.4);
      }
      k.man(1, 1.0, -6.5, 3.14, 'stand', null);
      k.spot(
        0,
        -5.8,
        'Cup ramen at the window',
        eat('cupramen', 250, 'Cup ramen from the hot water counter. Three minutes, then nobody talks.'),
        2.4,
      );
      k.man(14, -4.6, -2.6, 1.8, 'can', 'Old man on the bench', () =>
        say(
          'Old man on the bench',
          'From here the road goes down to the sea. Take it slow and look.',
          '"Drink your coffee first. It is not going anywhere."',
        ),
      );
      k.man(7, 5.4, -2.2, -2.0, 'hips', 'Woman with a map', () =>
        say('Woman with a map', 'We are not lost. We are early somewhere else.'),
      );
    },
  },
  // ---- inside the roadside stores
  konbiniIn: {
    title: ['コンビニ', 'Midnight Mart, inside'],
    road: 1,
    indoor: 1,
    room: [6, 4.6],
    car: null,
    start: [-3, 3.6, 0.15],
    amb: [0.17, 0.18, 0.2],
    build(k) {
      const q = k.q,
        hue = [
          [0.5, 0.06, 0.04],
          [0.04, 0.14, 0.45],
          [0.05, 0.3, 0.1],
          [0.62, 0.42, 0.03],
          [0.55, 0.55, 0.52],
          [0.4, 0.08, 0.3],
        ];
      ground(k, -6, 6, -4.6, 4.6, [0.42, 0.42, 0.39], 0.9);
      for (const x of [-6.05, 6.05]) q.box(x, 1.5, 0, 0.1, 3.0, 9.3, [0.5, 0.5, 0.47]);
      for (const z of [-4.65, 4.65]) q.box(0, 1.5, z, 12.2, 3.0, 0.1, [0.5, 0.5, 0.47]);
      q.box(0, 3.05, 0, 12.2, 0.1, 9.3, [0.4, 0.4, 0.38]);
      for (const x of [-3, 1, 4.5])
        for (const z of [-2.4, 1.4]) q.box(x, 2.98, z, 1.8, 0.03, 0.26, [0.95, 0.98, 1.0], 1.5);
      // the front: windows onto the night, the door, a rack of magazines under the glass
      q.box(1.6, 1.55, 4.58, 8.0, 2.1, 0.03, [0.015, 0.025, 0.055], 0.2);
      for (let x = -2.4; x <= 5.6; x += 1.6) q.box(x, 1.55, 4.55, 0.06, 2.15, 0.04, [0.6, 0.62, 0.64]);
      q.box(-3.4, 1.15, 4.57, 1.5, 2.3, 0.03, [0.03, 0.05, 0.09], 0.3);
      for (const x of [-4.17, -3.4, -2.63]) q.box(x, 1.15, 4.53, 0.05, 2.3, 0.04, [0.6, 0.62, 0.64]);
      sign(k, 'ありがとうございました', 'THANK YOU', -3.4, 2.55, 4.5, 1.7, 0.36, Math.PI, '#0f5a2c', '#ffffff');
      q.box(2.2, 0.45, 4.3, 6.2, 0.9, 0.35, [0.3, 0.31, 0.33]);
      for (let i = 0; i < 17; i++) q.box(-0.7 + i * 0.36, 1.05, 4.18, 0.28, 0.34, 0.03, hue[(i * 5) % 6], 0.25);
      k.solid(-0.9, 5.4, 4.05, 4.6);
      // drinks behind glass along the back
      q.box(-2.3, 1.3, -4.4, 6.8, 2.3, 0.35, [0.3, 0.38, 0.45], 0.22);
      for (let row = 0; row < 4; row++) {
        const y = 0.45 + row * 0.5;
        q.box(-2.3, y - 0.14, -4.17, 6.8, 0.04, 0.12, [0.25, 0.26, 0.28]);
        for (let x = -5.55, n = row; x < 1.0; x += 0.17, n++) {
          const col = hue[(Math.floor(n / 4) + row * 2) % 6];
          q.box(x, y - 0.01, -4.17, 0.11, 0.21, 0.09, col, 0.14);
          q.box(x, y + 0.12, -4.17, 0.055, 0.07, 0.05, col, 0.14); // neck
          q.box(x, y + 0.165, -4.17, 0.06, 0.025, 0.055, [0.8, 0.8, 0.78], 0.15);
          q.box(x, y - 0.01, -4.122, 0.108, 0.075, 0.004, [0.82, 0.8, 0.74], 0.18);
          q.box(x, y - 0.01, -4.119, 0.06, 0.03, 0.004, col, 0.2);
        }
      }
      for (let x = -5.7; x <= 1.15; x += 1.36) {
        q.box(x, 1.3, -4.08, 0.08, 2.4, 0.06, [0.6, 0.62, 0.64]);
        q.box(x + 0.12, 1.25, -4.04, 0.03, 0.4, 0.04, C.dark);
      }
      sign(k, 'おのみもの', 'COLD DRINKS', -2.3, 2.72, -4.1, 4.4, 0.42, 0, '#14508a', '#ffffff');
      // the chilled case: rows of rice balls, sandwiches and boxed lunches
      q.box(3.7, 0.4, -4.2, 4.3, 0.8, 0.75, [0.55, 0.57, 0.6]);
      q.box(3.7, 1.4, -4.5, 4.3, 1.4, 0.1, [0.4, 0.46, 0.5], 0.22);
      for (let row = 0; row < 3; row++) {
        const y = 0.86 + row * 0.42,
          z = -3.98 - row * 0.17;
        q.box(3.7, y - 0.08, z - 0.05, 4.3, 0.03, 0.32, [0.6, 0.62, 0.66]);
        for (let i = 0; i < 13; i++) {
          const x = 1.75 + i * 0.32;
          if (row === 2) {
            // rice balls: a white triangle with its dark wrapper
            q.tri([x - 0.12, y - 0.06, z], [x + 0.12, y - 0.06, z], [x, y + 0.16, z], [0.85, 0.85, 0.8], 0.08);
            q.box(x, y - 0.015, z + 0.012, 0.09, 0.09, 0.01, [0.03, 0.08, 0.05], 0.1);
          } else if (row === 1) {
            q.tri([x - 0.13, y - 0.06, z], [x + 0.13, y - 0.06, z], [x + 0.13, y + 0.16, z], [0.85, 0.74, 0.52], 0.08);
            q.box(x + 0.04, y - 0.005, z + 0.012, 0.15, 0.04, 0.01, i % 2 ? [0.95, 0.72, 0.1] : [0.2, 0.45, 0.1], 0.3);
          } else {
            q.box(x, y, z, 0.27, 0.07, 0.24, [0.03, 0.03, 0.035]);
            q.box(x - 0.05, y + 0.045, z, 0.12, 0.02, 0.18, [0.88, 0.88, 0.84], 0.3);
            q.box(x + 0.07, y + 0.048, z, 0.09, 0.025, 0.17, hue[(i + 3) % 4], 0.3);
          }
        }
      }
      sign(k, 'おにぎり・お弁当', 'RICE BALLS  LUNCH', 3.7, 2.55, -4.4, 3.6, 0.5, 0, '#b3201c', '#fff6e0');
      k.solid(-5.8, 6, -4.6, -3.8);
      // two aisles
      for (const z of [-1.7, 0.9]) {
        q.box(0.6, 0.72, z, 5.0, 1.44, 0.08, [0.62, 0.62, 0.6]);
        q.box(0.6, 0.08, z, 5.0, 0.16, 0.7, [0.3, 0.31, 0.33]);
        for (let row = 0; row < 3; row++)
          for (const m of [-1, 1]) {
            const y = 0.34 + row * 0.45;
            q.box(0.6, y - 0.14, z + m * 0.2, 5.0, 0.03, 0.34, [0.55, 0.56, 0.58]);
            q.box(0.6, y - 0.14, z + m * 0.372, 5.0, 0.028, 0.008, [0.85, 0.83, 0.7], 0.2);
            for (let x = -1.75, n = row * 3; x < 3.0; x += 0.23, n++) {
              const kind = Math.floor(n / 3) + row,
                face = z + m * 0.343;
              q.box(x, y - 0.005 - (n % 3) * 0.035, face, 0.15, 0.085, 0.006, [0.86, 0.84, 0.78], 0.2);
              q.box(
                x,
                y - 0.005 - (n % 3) * 0.035,
                face + m * 0.004,
                kind % 2 ? 0.1 : 0.05,
                0.035,
                0.004,
                hue[(kind + 3) % 6],
                0.25,
              );
              q.box(x, y - 0.085, face, 0.12, 0.022, 0.006, hue[(kind + 1) % 6], 0.22);
              q.box(
                x,
                y + 0.02 - (n % 3) * 0.02,
                z + m * 0.24,
                0.19,
                0.28 - (n % 3) * 0.05,
                0.2,
                hue[(Math.floor(n / 3) + row + (z > 0 ? 2 : 0)) % 6],
                0.2,
              );
            }
          }
        k.solid(-1.95, 3.15, z - 0.4, z + 0.4);
      }
      // the counter down the left side, with the hot case, the bun steamer and the oden pot
      q.box(-4.55, 0.5, -0.5, 0.8, 1.0, 4.2, [0.62, 0.62, 0.58]);
      q.box(-4.55, 1.03, -0.5, 0.9, 0.07, 4.3, C.wood);
      q.box(-4.14, 0.75, -0.5, 0.03, 0.18, 4.2, [0.05, 0.45, 0.18], 0.7);
      q.box(-4.6, 1.22, -2.1, 0.55, 0.3, 0.8, [1.0, 0.72, 0.32], 0.8);
      for (let i = 0; i < 9; i++)
        q.box(-4.3, 1.14 + (i % 2) * 0.13, -2.4 + i * 0.075, 0.08, 0.08, 0.11, [0.55, 0.27, 0.05], 0.35);
      q.box(-4.55, 1.27, -0.95, 0.5, 0.4, 0.55, [0.75, 0.85, 0.9], 0.4);
      for (let i = 0; i < 6; i++)
        q.box(
          -4.28,
          1.16 + Math.floor(i / 3) * 0.17,
          -1.12 + (i % 3) * 0.17,
          0.05,
          0.11,
          0.13,
          [0.95, 0.93, 0.86],
          0.6,
        );
      q.box(-4.55, 1.12, 0.05, 0.6, 0.1, 0.7, [0.4, 0.42, 0.44]);
      for (let i = 0; i < 12; i++)
        q.box(
          -4.7 + (i % 3) * 0.16,
          1.18,
          -0.2 + (i % 4) * 0.16,
          0.11,
          0.05,
          0.11,
          [
            [0.75, 0.6, 0.3],
            [0.4, 0.2, 0.08],
            [0.85, 0.82, 0.7],
          ][i % 3],
          0.3,
        );
      q.box(-4.6, 1.2, 1.1, 0.35, 0.26, 0.4, [0.12, 0.12, 0.13]);
      q.box(-4.42, 1.3, 1.1, 0.02, 0.14, 0.28, [0.4, 0.9, 0.6], 1.2);
      sign(k, '揚げ物・肉まん・おでん', 'HOT FOOD', -5.95, 2.35, -1.2, 3.2, 0.55, Math.PI / 2, '#8a3a08', '#fff0d0');
      sign(k, '新発売 メロンソーダ', 'NEW', -5.95, 2.35, 2.4, 1.8, 0.5, Math.PI / 2, '#1d7a3a', '#ffffff');
      sign(k, '夜食フェア', 'MIDNIGHT SNACK FAIR', 5.95, 2.2, 0, 2.8, 0.6, -Math.PI / 2, '#f2c63a', '#7a1010');
      k.solid(-6, -4.1, -2.7, 1.7);
      for (const [x, z] of [
        [-3, -1.5],
        [2, 1.5],
        [3.5, -3],
        [0, 3],
      ])
        k.L.push({ p: [x, 2.6, z], c: [0.3, 0.33, 0.37], r: 5 });
      k.man(4, -5.3, 0.2, Math.PI / 2, 'stand', 'Clerk', () =>
        photo.waiting()
          ? [
              {
                who: 'Clerk',
                text: 'Film? We can do that. The machine is quick tonight.',
                choices: [
                  {
                    text: `Develop your film (${photo.waiting()}), ¥300`,
                    do: () => {
                      const paid = S().cash >= 300;
                      if (paid) S().cash -= 300;
                      G.sub(
                        'Clerk',
                        `${develop(G)}${paid ? ' A new film is in the camera.' : ' Pay me next time.'}`,
                        5,
                      );
                      G.store();
                    },
                  },
                  { text: 'Not tonight' },
                ],
              },
            ]
          : say(
              'Clerk',
              'いらっしゃいませ！ Welcome.',
              'Warm it up for you? It is no trouble.',
              'Long drive? The coffee is by the back wall.',
            ),
      );
      const shelf = (title, sub, ids) => () => snacks(title, sub, ids);
      k.spot(
        -3.5,
        0.5,
        'Hot food at the counter',
        shelf('Hot food', 'From the counter. Careful, it is hot.', ['chicken', 'nikuman', 'curry']),
        1.3,
      );
      k.spot(
        -2.6,
        -3.3,
        'Cold drinks',
        shelf('Cold drinks', 'The door fogs up when you open it.', ['tea', 'cola', 'soda', 'sport', 'black']),
        1.5,
      );
      k.spot(
        3.6,
        -3.2,
        'Rice balls and sandwiches',
        shelf('The chilled case', 'Made this morning.', ['salmon', 'tuna', 'sando', 'pudding']),
        1.5,
      );
      k.spot(
        0.6,
        -0.4,
        'Snacks and bits',
        shelf('The aisles', 'A bit of everything.', ['melon', 'chips', 'noodles', 'ice', 'tape', 'gloves']),
        1.4,
      );
      if (!k.P.door) k.spot(-3.4, 3.8, 'Back outside', stepTo('konbini', [-1, -5, Math.PI]), 1.4);
    },
  },
  restIn: {
    title: ['道の駅', 'Inside the rest area'],
    road: 1,
    indoor: 1,
    room: [6, 4.6],
    car: null,
    start: [0, 3.6, 0],
    amb: [0.11, 0.095, 0.08],
    build(k) {
      const q = k.q,
        wood = [0.24, 0.14, 0.06];
      ground(k, -6, 6, -4.6, 4.6, [0.23, 0.16, 0.09], 1.1);
      for (const x of [-6.05, 6.05]) q.box(x, 1.5, 0, 0.1, 3.0, 9.3, [0.5, 0.42, 0.3]);
      for (const z of [-4.65, 4.65]) q.box(0, 1.5, z, 12.2, 3.0, 0.1, [0.5, 0.42, 0.3]);
      q.box(0, 3.05, 0, 12.2, 0.1, 9.3, wood);
      for (let x = -4; x <= 4; x += 2) q.box(x, 2.92, 0, 0.18, 0.16, 9.2, [0.14, 0.08, 0.035]);
      // the door and a wide window onto the hills
      q.box(0, 1.15, 4.57, 1.6, 2.3, 0.03, [0.03, 0.05, 0.09], 0.3);
      for (const x of [-0.82, 0, 0.82]) q.box(x, 1.15, 4.53, 0.06, 2.3, 0.04, wood);
      q.box(5.98, 1.7, 1.6, 0.03, 1.4, 4.4, [0.025, 0.04, 0.09], 0.35);
      for (let z = -0.6; z <= 3.9; z += 1.1) q.box(5.95, 1.7, z, 0.04, 1.45, 0.07, wood);
      // the food window: noren curtains, lanterns, a ticket machine
      q.box(-3.2, 0.5, -3.4, 4.6, 1.0, 0.6, wood);
      q.box(-3.2, 1.03, -3.4, 4.8, 0.07, 0.75, C.wood);
      q.box(-3.2, 1.6, -4.55, 4.4, 1.1, 0.05, [0.55, 0.36, 0.16], 0.18);
      for (let i = 0; i < 5; i++) q.box(-5.0 + i * 0.9, 2.25, -3.55, 0.82, 0.5, 0.02, [0.04, 0.07, 0.24], 0.15);
      sign(k, 'お食事処', 'HOT MEALS', -3.2, 2.72, -3.5, 3.4, 0.45, 0, '#14285a', '#ffffff', 'brush');
      for (const x of [-4.6, -3.2, -1.8]) lantern(k, x, 2.0, -3.1);
      q.box(-0.4, 0.85, -4.2, 0.7, 1.7, 0.5, [0.55, 0.08, 0.05]);
      for (let i = 0; i < 12; i++)
        q.box(-0.62 + (i % 3) * 0.22, 1.5 - Math.floor(i / 3) * 0.16, -3.94, 0.17, 0.1, 0.02, [0.95, 0.9, 0.7], 0.5);
      k.solid(-5.8, 0.1, -4.6, -2.9);
      // souvenirs stacked on two tables
      for (const [x, z] of [
        [3.0, -1.6],
        [3.0, 0.8],
      ]) {
        table(k, x, z, 2.2, 1.0, 0.75);
        for (let i = 0; i < 14; i++)
          q.box(
            x - 0.9 + (i % 7) * 0.3,
            0.85 + (i % 3) * 0.04,
            z - 0.2 + Math.floor(i / 7) * 0.4,
            0.24,
            0.14 + (i % 3) * 0.07,
            0.28,
            [
              [0.55, 0.08, 0.05],
              [0.08, 0.35, 0.14],
              [0.7, 0.5, 0.08],
              [0.4, 0.1, 0.35],
              [0.75, 0.72, 0.65],
            ][(i * 3) % 5],
            0.2,
          );
        k.solid(x - 1.15, x + 1.15, z - 0.55, z + 0.55);
      }
      sign(k, 'お土産', 'SOUVENIRS', 3.6, 2.4, -4.55, 2.6, 0.6, 0, '#7a1410', '#fff0d0', 'brush');
      for (let i = 0; i < 10; i++)
        q.box(
          2.1 + i * 0.33,
          1.4 + (i % 2) * 0.45,
          -4.45,
          0.26,
          0.3,
          0.2,
          [
            [0.6, 0.1, 0.08],
            [0.1, 0.2, 0.5],
            [0.7, 0.6, 0.2],
          ][i % 3],
          0.3,
        );
      // somewhere to sit, and the machines by the wall
      for (const z of [0.2, 2.6]) {
        table(k, -3.6, z, 1.9, 0.8, 0.72);
        for (const x of [-4.2, -3.0]) for (const d of [-0.75, 0.75]) stool(k, x, z + d);
        k.solid(-4.6, -2.6, z - 0.45, z + 0.45);
      }
      for (const [x, col] of [
        [2.6, '#b3201c'],
        [3.8, '#1c4fa0'],
      ]) {
        // turned to face into the room
        q.box(x, 0.95, 4.35, 1.15, 1.9, 0.5, [0.25, 0.25, 0.27]);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.85), signMat(vendTex(col), 1.4));
        m.position.set(x, 0.95, 4.09);
        m.rotation.y = Math.PI;
        k.W.add(m);
      }
      k.spot(3.2, 3.2, 'Vending machines', vend, 1.4);
      k.solid(2.0, 4.4, 4.0, 4.6);
      for (const [x, z] of [
        [-3, -2],
        [3, -2],
        [-3, 2],
        [3, 2],
      ])
        k.L.push({ p: [x, 2.5, z], c: [0.34, 0.23, 0.12], r: 5 });
      k.man(1, -2.4, -4.0, 0 + Math.PI, 'stand', 'Cook', () =>
        say('Cook', 'Buy a ticket, give it to me. That is the whole system.', 'The broth has been on since five.'),
      );
      k.man(7, 4.8, -0.4, -Math.PI / 2, 'hips', 'Shop lady', () =>
        say('Shop lady', 'Something for the people at home? The sweets travel well.'),
      );
      k.spot(
        -3.2,
        -2.5,
        'Cup ramen at the window',
        eat('cupramen', 250, 'Cup ramen from the hot water counter. Three minutes, then nobody talks.'),
        1.4,
      );
      k.spot(-0.4, -3.5, 'Soft ice cream ticket', eat('softcream', 200, 'Soft cream, very tall. You eat fast.'), 1.1);
      k.spot(3.0, -0.4, 'Look at the souvenirs', () => snacks('Souvenirs', 'For the people at home.', GIFTS), 1.6);
      if (!k.P.door) k.spot(0, 3.9, 'Back outside', stepTo('rest', [0, -5.6, Math.PI]), 1.3);
    },
  },
  // ---- a drink, and somewhere to sleep
  bar: {
    title: ['酒場 夜空', 'Bar Yozora, six stools'],
    indoor: 1,
    door: { step: 19, label: 'Back to the street' },
    room: [3.6, 3.0],
    car: null,
    start: [0, 1.9, 0],
    amb: [0.085, 0.06, 0.05],
    build(k) {
      const q = k.q,
        wood = [0.14, 0.075, 0.035];
      pub(k, wood);
      barCounter(k, -2.0, 0);
      for (const x of [-1.8, -0.9, 0, 0.9, 1.8]) stool(k, x, -0.55, C.red);
      k.solid(-2.2, 2.2, -1.0, -0.3);
      sign(
        k,
        ...({
          barAka: ['灯り', 'AKARI'],
          barTsuta: ['蔦', 'TSUTA'],
          barNami: ['波', 'NAMI'],
          barKoi: ['鯉', 'KOI'],
          barTsuki: ['三日月', 'MIKAZUKI'],
          barShio: ['潮騒', 'SHIOSAI'],
        }[k.id] || ['夜空', 'YOZORA']),
        0,
        2.45,
        -2.93,
        1.9,
        0.6,
        0,
        '#0d1a3a',
        '#ffe6a8',
        'brush',
      );
      q.box(3.5, 1.7, 0.4, 0.05, 0.9, 1.3, [0.04, 0.06, 0.12], 0.3);
      sign(
        k,
        'ハンドルキーパーは烏龍茶',
        'DRIVERS DRINK OOLONG',
        -3.53,
        1.75,
        0.4,
        2.4,
        0.5,
        Math.PI / 2,
        '#f1ead8',
        '#1d2a44',
        'brush',
      );
      k.man(9, 0.4, -2.35, Math.PI, 'stand', 'The master', () =>
        say(
          'The master',
          'いらっしゃい。 Driving tonight? Then it is oolong, and it is good oolong.',
          'Your friends were in. They left you the bill. I am joking.',
        ),
      );
      k.man(5, -1.8, -0.55, 0.3, 'can', 'Regular', () =>
        say('Regular', 'I come for the edamame. I stay because it is warm.'),
      );
      k.spot(
        0,
        -0.1,
        'Sit at the bar',
        () =>
          sitAtBar(0, -0.55, 'What will it be?', [
            ...(k.id === 'bar' ? [] : BOOZE),
            ['Oolong tea', 'tea', 200, 'Cold oolong in a tall glass. The ice clicks.'],
            ['Ginger ale', 'soda', 200, 'Ginger ale with a lemon slice. Very fizzy.'],
            ['No-alcohol beer', 'beer0', 300, 'It looks like beer. You toast with it anyway.'],
            ['Yakitori, three sticks', 'yakitori', 350, 'Salt, a little charred. Gone too fast.'],
            ['Edamame', 'edamame', 180, 'A bowl of beans and a bowl for the shells.'],
          ]),
        1.7,
      );
    },
  },
  inn: {
    title: ['月の湯 旅館', 'The inn behind the bathhouse'],
    road: 1,
    indoor: 1,
    door: { step: 21, at: 'onsen', p: [-3.5, -6.2, 3.14], label: 'Back outside' },
    room: [6, 3.6],
    car: null,
    start: [0, 2.4, 0],
    amb: [0.1, 0.082, 0.062],
    build(k) {
      const q = k.q,
        wood = [0.18, 0.1, 0.045];
      ground(k, -6, 0.3, -3.6, 3.6, [0.2, 0.22, 0.09], 1.6);
      ground(k, 0.3, 6, -3.6, 3.6, [0.17, 0.1, 0.05], 1.0);
      for (const x of [-6.05, 6.05]) q.box(x, 1.35, 0, 0.1, 2.7, 7.3, [0.45, 0.37, 0.25]);
      for (const z of [-3.65, 3.65]) q.box(0, 1.35, z, 12.2, 2.7, 0.1, [0.45, 0.37, 0.25]);
      q.box(0, 2.75, 0, 12.2, 0.1, 7.3, wood);
      for (let x = -5; x <= 5; x += 2) q.box(x, 2.65, 0, 0.14, 0.12, 7.2, [0.1, 0.06, 0.03]);
      // the tatami room: mat edges, a futon made up, a low table, a scroll, paper screens
      for (let x = -6; x <= 0.3; x += 1.57) q.box(x, 0.006, 0, 0.05, 0.004, 7.2, [0.04, 0.07, 0.04]);
      for (const z of [-1.8, 1.8]) q.box(-2.85, 0.007, z, 6.3, 0.004, 0.05, [0.04, 0.07, 0.04]);
      q.box(-4.4, 0.09, -1.6, 1.5, 0.16, 2.7, [0.8, 0.79, 0.74]);
      q.box(-4.4, 0.2, -1.15, 1.56, 0.12, 1.85, [0.09, 0.14, 0.36]);
      q.box(-4.4, 0.24, -2.65, 0.8, 0.14, 0.42, [0.85, 0.84, 0.8]);
      k.solid(-5.2, -3.6, -3.0, -0.25);
      table(k, -2.4, 1.2, 1.3, 0.9, 0.36);
      q.box(-2.55, 0.46, 1.2, 0.16, 0.16, 0.16, [0.1, 0.16, 0.14]);
      for (const x of [-2.2, -2.0]) q.box(x, 0.43, 1.3, 0.08, 0.09, 0.08, [0.75, 0.72, 0.65]);
      k.solid(-3.1, -1.7, 0.7, 1.7);
      for (const z of [0.3, 2.1]) q.box(-2.4 + (z - 1.2), 0.08, z, 0.7, 0.1, 0.7, [0.35, 0.05, 0.06]);
      q.box(-2.2, 1.5, -3.58, 0.7, 1.7, 0.02, [0.78, 0.74, 0.62], 0.12);
      sign(k, '夢', '', -2.2, 1.7, -3.555, 0.5, 0.7, 0, '#e8e0c8', '#141414', 'brush');
      for (let z = -2.4; z <= 1.6; z += 1.0) {
        q.box(-5.98, 1.3, z, 0.02, 2.2, 0.94, [0.9, 0.82, 0.62], 0.35);
        for (let y = 0.5; y <= 2.2; y += 0.42) q.box(-5.95, y, z, 0.02, 0.025, 0.94, wood);
        q.box(-5.95, 1.3, z - 0.47, 0.03, 2.25, 0.05, wood);
      }
      q.box(-1.0, 0.55, -3.3, 0.3, 0.7, 0.3, [1.0, 0.76, 0.42], 1.0);
      // the screen between the two, slid half open
      for (const [z, d] of [
        [-2.55, 2.1],
        [2.75, 1.7],
      ]) {
        q.box(0.3, 1.2, z, 0.05, 2.4, d, [0.82, 0.76, 0.6], 0.2);
        for (let a = -d / 2; a <= d / 2; a += d / 3) q.box(0.3, 1.2, z + a, 0.08, 2.4, 0.04, wood);
        for (const y of [0.6, 1.2, 1.8, 2.4]) q.box(0.3, y, z, 0.08, 0.035, d, wood);
        k.solid(0.2, 0.4, z - d / 2, z + d / 2);
      }
      // the bar: a counter along the back with stools and bottles
      barCounter(k, 1.2, 1);
      for (const x of [2.2, 3.3, 4.4]) stool(k, x, -1.25, C.navy);
      k.solid(1.2, 5.4, -1.75, -1.0);
      lantern(k, 1.0, 2.1, -1.2);
      lantern(k, 5.4, 2.1, -1.2);
      k.L.push({ p: [-3.2, 2.2, 0], c: [0.55, 0.42, 0.26], r: 5 }, { p: [3.2, 2.2, -1.6], c: [0.6, 0.38, 0.2], r: 5 });
      k.man(14, 3.3, -3.05, Math.PI, 'stand', 'Bathhouse lady', () =>
        say(
          'Bathhouse lady',
          'At night I mind the bar. Same face, different apron.',
          'A drink means the futon before the car. House rule.',
        ),
      );
      k.spot(
        3.3,
        -0.8,
        'Sit at the bar',
        () =>
          sitAtBar(3.3, -1.25, 'The inn bar. A drink means you stay till morning.', [
            ['Cold beer', 'beer', 450, 'A frosty mug after the hot water. Your shoulders drop.', 1],
            ['Warm sake', 'sake', 400, 'A little flask and a tiny cup. Warm all the way down.', 1],
            ['Oolong tea', 'tea', 200, 'Cold oolong. The ice clicks.'],
            ['Rice crackers', 'senbei', 150, 'Soy sauce crackers, very loud in a quiet room.'],
          ]),
        1.5,
      );
      k.spot(
        -3.4,
        -0.2,
        'Sleep on the futon',
        () => sleep('You pull the quilt up. When you slide the screen open, it is morning.'),
        1.6,
      );
    },
  },
  hotelRoom: {
    title: ['ホテル月影', 'Room 407'],
    indoor: 1,
    door: { step: 19, label: 'Check out' },
    room: [3.4, 3.0],
    car: null,
    start: [1.6, 1.8, -0.5],
    amb: [0.085, 0.07, 0.066],
    build(k) {
      const q = k.q,
        wall = [0.36, 0.27, 0.26];
      ground(k, -3.4, 3.4, -3, 3, [0.13, 0.05, 0.06], 1.3);
      for (const x of [-3.45, 3.45]) q.box(x, 1.35, 0, 0.1, 2.7, 6.1, wall);
      for (const z of [-3.05, 3.05]) q.box(0, 1.35, z, 7, 2.7, 0.1, wall);
      q.box(0, 2.75, 0, 7, 0.1, 6.1, [0.3, 0.27, 0.25]);
      // the bed
      q.box(-1.7, 0.3, -1.6, 2.0, 0.5, 2.6, [0.2, 0.12, 0.07]);
      q.box(-1.7, 0.6, -1.5, 1.9, 0.16, 2.35, [0.78, 0.76, 0.72]);
      q.box(-1.7, 0.7, -1.1, 1.94, 0.06, 1.5, [0.3, 0.07, 0.12]);
      for (const x of [-2.15, -1.25]) q.box(x, 0.75, -2.45, 0.7, 0.16, 0.4, [0.85, 0.84, 0.82]);
      q.box(-1.7, 1.0, -2.95, 2.2, 1.0, 0.08, [0.18, 0.1, 0.06]);
      k.solid(-2.75, -0.65, -3, -0.25);
      q.box(-0.25, 0.3, -2.75, 0.45, 0.6, 0.45, [0.2, 0.12, 0.07]);
      q.box(-0.25, 0.85, -2.75, 0.3, 0.3, 0.3, [1.0, 0.72, 0.4], 1.4);
      // the window over the city: night, and the same window after you have slept
      const night = new THREE.Group(),
        day = new THREE.Group(),
        pane = (g, col, w, h, x, y, z) => {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col }));
          m.position.set(x, y, z);
          g.add(m);
        };
      pane(night, '#0b1230', 2.4, 1.4, 1.5, 1.6, -2.99);
      for (let i = 0; i < 70; i++)
        pane(
          night,
          ['#ffb347', '#ffe6b0', '#8ad0ff', '#ff5a6a'][i % 4],
          0.035,
          0.035,
          0.35 + k.r() * 2.3,
          0.98 + k.r() * k.r() * 0.75,
          -2.98,
        );
      pane(day, '#a9cdf0', 2.4, 1.4, 1.5, 1.6, -2.985);
      for (let i = 0; i < 12; i++) {
        const h = 0.2 + k.r() * 0.45;
        pane(day, i % 2 ? '#8fa0b4' : '#b4aea4', 0.17, h, 0.42 + i * 0.2, 0.9 + h / 2, -2.975);
      }
      day.visible = false;
      k.W.add(night, day);
      k.window2 = [night, day];
      for (const x of [0.25, 2.75]) q.box(x, 1.6, -2.93, 0.22, 1.7, 0.08, [0.3, 0.07, 0.12]);
      // a television, a tiny fridge, a kettle
      q.box(2.9, 0.4, 0.3, 0.7, 0.8, 0.9, [0.2, 0.12, 0.07]);
      q.box(2.95, 1.1, 0.3, 0.55, 0.55, 0.75, [0.12, 0.12, 0.13]);
      q.box(2.66, 1.1, 0.3, 0.02, 0.4, 0.55, [0.25, 0.5, 0.8], 0.7);
      q.box(2.9, 0.4, -0.9, 0.55, 0.75, 0.55, [0.75, 0.76, 0.76]);
      k.solid(2.5, 3.4, -1.25, 0.8);
      k.L.push(
        { p: [-0.3, 1.5, -2.2], c: [0.85, 0.55, 0.3], r: 4 },
        { p: [1.4, 2.3, 0.5], c: [0.4, 0.32, 0.3], r: 4.5 },
      );
      k.spot(
        -0.5,
        -0.4,
        'Sleep',
        () => sleep('You sleep until tomorrow evening. Somebody has left a mint on the pillow.'),
        1.7,
      );
      k.spot(
        2.2,
        -0.9,
        'The little fridge',
        eat('sport', 250, 'A cold bottle from the little fridge. Hotel prices.'),
        1.3,
      );
    },
  },
  sushi: {
    title: ['回転寿司 うおまる', 'Uomaru Sushi, round and round'],
    indoor: 1,
    door: { step: 19, label: 'Back to the street' },
    room: [3.6, 3.0],
    car: null,
    start: [0, 1.9, 0],
    amb: [0.12, 0.11, 0.095],
    build(k) {
      const q = k.q,
        pale = [0.42, 0.28, 0.13];
      ground(k, -3.6, 3.6, -3, 3, [0.16, 0.12, 0.08], 0.8);
      for (const x of [-3.65, 3.65]) q.box(x, 1.4, 0, 0.1, 2.8, 6.1, [0.5, 0.42, 0.28]);
      for (const z of [-3.05, 3.05]) q.box(0, 1.4, z, 7.4, 2.8, 0.1, [0.5, 0.42, 0.28]);
      q.box(0, 2.85, 0, 7.4, 0.1, 6.1, [0.2, 0.13, 0.07]);
      q.box(0, 1.1, 2.98, 1.3, 2.2, 0.03, [0.03, 0.05, 0.1], 0.3);
      // the counter: your ledge in front, the belt behind it
      q.box(0, 0.45, -0.93, 5.8, 0.9, 1.3, [0.2, 0.11, 0.05]);
      q.box(0, 0.905, -0.42, 5.9, 0.05, 0.32, pale);
      q.box(0, 0.902, -1.04, 5.7, 0.035, 0.84, [0.16, 0.17, 0.18]);
      q.box(0, 0.93, -1.04, 4.8, 0.03, 0.36, [0.35, 0.36, 0.38]);
      k.solid(-3.0, 3.0, -1.7, -0.2);
      for (const x of [-2, -1, 0, 1, 2]) {
        stool(k, x, 0.15, C.red);
        // tea cup, soy dish, a tub of ginger
        q.box(x - 0.34, 0.985, -0.36, 0.07, 0.11, 0.07, [0.08, 0.2, 0.14]);
        q.box(x - 0.19, 0.94, -0.37, 0.1, 0.022, 0.1, [0.82, 0.8, 0.74]);
        q.box(x - 0.19, 0.952, -0.37, 0.07, 0.006, 0.07, [0.07, 0.025, 0.01]);
      }
      sign(k, 'うおまる', 'UOMARU', -1.7, 2.35, -2.93, 2.0, 0.6, 0, '#0e3f6c', '#ffffff', 'brush');
      priceCard(k.W, 1.4, 2.35, -2.97);
      for (const x of [-2.4, 0, 2.4]) lantern(k, x, 2.3, -2.6);
      k.L.push(
        { p: [-1.5, 2.4, -0.2], c: [0.7, 0.6, 0.45], r: 4.5 },
        { p: [1.5, 2.4, -0.2], c: [0.7, 0.6, 0.45], r: 4.5 },
      );
      k.man(9, 0.6, -2.2, Math.PI, 'stand', 'Sushi chef', () =>
        say(
          'Sushi chef',
          'へい、らっしゃい！ Take what looks good. Count your plates later.',
          'Green is cheap, black is the good stuff.',
        ),
      );
      k.man(12, -2, 0.15, 0, 'sit', null);
      k.sushi = createSushi(k.W);
      k.spot(
        0,
        0.15,
        'Sit at the counter',
        () =>
          G.cut(() => {
            k.sushi.sit(0);
            k.sushiWas = { x: b.x, z: b.z, h: b.h };
            Object.assign(b, { x: 0, z: 0.2, h: 0, eye: 1.46 });
            G.look.yaw = 0;
            G.look.pitch = 0;
            G.sub('', 'Take plates as they come by. Look right, at your pile, to pay.', 6);
          }, 0.6),
        1.6,
      );
    },
  },
  // the small rest area nobody has signposted
  hideout: {
    title: ['裏パーキング', 'A little rest area, off an exit with no sign'],
    road: 1,
    car: [-8, 6, 1.45],
    start: [-4, 4.5, 0.45],
    build(k) {
      yard(k);
      vending(k, -2, -6, '#b3201c', vendTex);
      vending(k, -0.7, -6, '#1c4fa0', vendTex);
      table(k, 4, -4, 1.6, 0.8);
      stool(k, 3.4, -3.1);
      stool(k, 4.6, -3.1);
      lampPost(k, 7, -7, 8);
      [
        ['s2', 6, 4, -1.5],
        ['rx', 6, 8, -1.55],
        ['gt', -12, -3, 1.6],
        ['truck', 14, -5, 0],
      ].forEach(([n, x, z, a], i) => k.car(n, TYPES[n].cols[i % TYPES[n].cols.length], x, z, a, i === 3));
      k.man(10, 2.0, -3.4, 2.6, 'smoke', 'Regular', () =>
        say('Regular', 'Told you. Nobody checks back here.', 'Do not tell the whole internet about it.'),
      );
      k.man(5, -1.2, -4.8, 0.2, 'can', 'Girl with a warm can', () =>
        say('Girl with a warm can', 'Honestly I like this better than the big lot.'),
      );
      k.spot(-1.3, -4.8, 'Vending machines', vend, 2.0);
    },
  },
  cart_ramen: {
    title: ['屋台らーめん', 'A ramen cart off the loop'],
    loop: 1,
    car: [-8, 6, 1.45],
    start: [-4, 4.5, 0.45],
    build(k) {
      yard(k);
      noodles(k, 0, -8);
      k.man(3, 5.0, -5.2, -2.2, 'can', 'Truck driver', () =>
        say('Truck driver', 'Every run, same cart. He starts the bowl when he hears my brakes.'),
      );
    },
  },
  cart_oden: {
    title: ['おでん', 'An oden cart off the loop'],
    loop: 1,
    car: [-8, 6, 1.45],
    start: [-3, 3.5, 0.35],
    build(k) {
      yard(k);
      stall(k, 0, -6, 'おでん', 'ODEN', C.navy, 3.4);
      // the square pan, and what is sitting in it
      k.q.box(0, 1.12, -5.9, 1.6, 0.14, 0.7, C.steel);
      for (let i = 0; i < 12; i++)
        k.q.box(
          -0.65 + (i % 6) * 0.26,
          1.22,
          -6.05 + Math.floor(i / 6) * 0.3,
          0.18,
          0.1,
          0.18,
          i % 3 ? [0.75, 0.6, 0.3] : [0.5, 0.28, 0.1],
          0.2,
        );
      for (const x of [-1, 1]) stool(k, x, -4.5, C.red);
      vending(k, 4, -5.6, '#b3201c', vendTex);
      k.man(5, 0, -6.8, 3.14, 'stand', 'Oden auntie', () =>
        say(
          'Oden auntie',
          'The radish has been in since noon. Start there.',
          'Cold night. Drink the broth, I will top it up.',
        ),
      );
      k.spot(
        -0.6,
        -4.6,
        'Buy radish and egg',
        eat('', 300, 'Daikon that falls apart and an egg gone brown with broth.'),
        1.8,
      );
      k.spot(0.9, -4.6, 'Buy a cup of broth', eat('', 100, 'Both hands round the cup. Worth a hundred yen.'), 1.8);
      k.spot(4, -4.7, 'Vending machines', vend, 1.8);
    },
  },
  cart_taiyaki: {
    title: ['たい焼き', 'A taiyaki cart off the loop'],
    loop: 1,
    car: [-7, 6, 1.45],
    start: [-3, 3.5, 0.35],
    build(k) {
      yard(k);
      stall(k, 0, -6, 'たい焼き', 'TAIYAKI', C.straw, 3.0);
      for (let i = 0; i < 5; i++) k.q.box(-0.9 + i * 0.45, 1.1, -5.85, 0.3, 0.06, 0.18, [0.55, 0.28, 0.05]);
      vending(k, 4, -5.6, '#1c4fa0', vendTex);
      k.man(12, 0, -6.8, 3.14, 'stand', 'Taiyaki man', () =>
        say('Taiyaki man', 'Head first or tail first? I judge nobody. I judge a little.'),
      );
      k.spot(-0.6, -4.7, 'Buy bean taiyaki', eat('taiyaki', 150, 'Sweet bean, straight off the iron.'), 1.8);
      k.spot(0.9, -4.7, 'Buy custard taiyaki', eat('taiyaki', 170, 'Custard, hot enough to hurt. No regrets.'), 1.8);
      k.spot(4, -4.7, 'Vending machines', vend, 1.8);
    },
  },
  ramen: {
    title: ['らーめん', 'A ramen shop on its own by the road'],
    road: 1,
    car: [-8, 6, 1.45],
    start: [-4, 4.5, 0.45],
    build(k) {
      yard(k);
      noodles(k, 0, -8);
      k.man(10, 4.6, -5.0, -2.2, 'smoke', 'Regular', () =>
        say('Regular', 'Get the miso. He will pretend he does not care that you like it.'),
      );
    },
  },
  trucks: {
    title: ['屋台村', 'Food vans in a pull-off'],
    road: 1,
    car: [-10, 7, 1.45],
    start: [-6, 5, 0.6],
    build(k) {
      yard(k);
      van(k, -5, -7, 'たこ焼き', 'TAKOYAKI', C.yellow, C.red);
      van(k, 3, -7.4, 'うどん', 'UDON', C.white, C.navy);
      table(k, 8.5, -3.5, 1.6, 0.8);
      stool(k, 8.0, -2.6);
      stool(k, 9.0, -2.6);
      bulbs(k, -8, 10, 3.2, -5.2);
      k.man(12, -4.8, -7.0, 3.14, 'stand', null);
      k.spot(-5, -5.8, 'Buy takoyaki', eat('tako', 400, 'Takoyaki in the car park. Too hot, eaten anyway.'), 2.2);
      k.man(7, 3.4, -7.4, 3.14, 'stand', null);
      k.spot(3, -6.2, 'Buy udon', eat('udon', 450, 'A bowl of udon. The steam does your whole face.'), 2.2);
      const d = dog();
      d.g.position.set(5, 0, -3);
      k.W.add(d.g);
      k.pet = d;
    },
  },
  vends: {
    title: ['自販機', 'Vending machines, nothing else for miles'],
    road: 1,
    car: [-7, 6, 1.45],
    start: [-3, 3.5, 0.3],
    build(k) {
      yard(k);
      ['#b3201c', '#1c4fa0', '#e8e6de', '#b3201c'].forEach((h, i) => vending(k, -2 + i * 1.3, -5, h, vendTex));
      k.q.box(0, 2.35, -5.3, 6.4, 0.12, 1.8, [0.2, 0.2, 0.22]);
      stool(k, 4.2, -3.8, C.blue);
      k.q.box(-3.4, 0.5, -5, 0.6, 1.0, 0.6, C.steel);
      k.spot(-0.7, -4.0, 'Vending machines', vend, 2.0);
      k.spot(2.0, -4.0, 'Vending machines', vend, 2.0);
    },
  },
  taiyaki: {
    title: ['たい焼き', 'A taiyaki stand by the road'],
    road: 1,
    car: [-7, 6, 1.45],
    start: [-3, 3.5, 0.35],
    build(k) {
      yard(k);
      stall(k, 0, -6, 'たい焼き', 'TAIYAKI', C.straw, 3.0);
      vending(k, 4, -5.6, '#1c4fa0', vendTex);
      for (let i = 0; i < 5; i++) k.q.box(-0.9 + i * 0.45, 1.1, -5.85, 0.3, 0.06, 0.18, [0.55, 0.28, 0.05]);
      k.man(5, 0, -6.0, 3.14, 'stand', null);
      k.spot(0, -4.8, 'Buy taiyaki', eat('taiyaki', 150, 'Taiyaki, sweet bean, straight off the iron.'), 2.2);
      k.spot(4, -4.7, 'Vending machines', vend, 1.8);
    },
  },
  teahouse: {
    title: ['茶屋', 'A teahouse on the old road'],
    road: 1,
    car: [-8, 6, 1.45],
    start: [-4, 4.5, 0.45],
    build(k) {
      yard(k);
      const q = k.q;
      q.box(0, 1.5, -9, 8, 3.0, 4, [0.2, 0.12, 0.06]);
      q.box(0, 3.15, -8.6, 9.6, 0.3, 5.6, C.dark);
      q.box(0, 3.55, -8.8, 7.0, 0.5, 4.0, C.dark);
      q.box(0, 1.35, -6.98, 5, 1.5, 0.04, [0.9, 0.62, 0.32], 0.9);
      for (let i = -2; i <= 2; i++) q.box(i * 1.0, 2.25, -6.9, 0.86, 0.55, 0.04, [0.03, 0.06, 0.2], 0.15);
      for (const x of [-3.6, 3.6]) q.box(x, 2.2, -6.7, 0.34, 0.5, 0.34, [0.9, 0.12, 0.05], 1.8);
      for (const x of [-2.4, 2.4]) {
        q.box(x, 0.45, -5.6, 2.0, 0.12, 0.7, [0.5, 0.06, 0.04]);
        for (const d of [-0.85, 0.85]) q.box(x + d, 0.2, -5.6, 0.1, 0.4, 0.6, C.wood);
      }
      // the door, standing open, with its short blue curtain
      q.box(0, 1.05, -6.95, 1.3, 2.1, 0.04, [1.0, 0.72, 0.4], 0.7);
      for (const x of [-0.68, 0.68]) q.box(x, 1.05, -6.9, 0.07, 2.1, 0.06, C.wood);
      for (const x of [-0.42, 0, 0.42]) q.box(x, 1.88, -6.82, 0.4, 0.45, 0.02, [0.04, 0.06, 0.24], 0.2);
      sign(k, '茶屋', 'TEA', 0, 2.75, -6.66, 1.7, 0.45, 0, '#3a2410', '#ffe9b0', 'brush');
      k.solid(-4, 4, -11, -6.95);
      k.spot(0, -6.1, 'Go inside', stepTo('teahouseIn'), 1.3);
      k.man(14, -3.6, -5.0, 2.4, 'stand', null);
      k.spot(
        -2.4,
        -4.9,
        'Tea and dango on the bench',
        eat('dango', 300, 'Green tea and three dango on a stick. The cup warms your hands.'),
        1.5,
      );
      k.man(1, 5.0, -5.2, -2.3, 'can', 'Old woman resting', () =>
        say(
          'Old woman resting',
          'You young ones drive past so fast. Sit a while.',
          'The road was here before the tunnel. The view was better then.',
        ),
      );
    },
  },
  // ---- inside: tatami, a fire in the floor, and tea at the counter
  teahouseIn: {
    title: ['茶屋', 'Inside the tea house'],
    road: 1,
    indoor: 1,
    room: [4.2, 3.4],
    car: null,
    start: [0, 2.3, 0],
    amb: [0.1, 0.075, 0.05],
    build(k) {
      const q = k.q,
        wood = [0.17, 0.095, 0.042],
        dark = [0.09, 0.05, 0.025],
        paper = [0.66, 0.6, 0.46],
        mat = [0.3, 0.29, 0.13],
        iron = [0.03, 0.03, 0.032];
      ground(k, -4.2, 4.2, -3.4, 3.4, dark, 1.2);
      // straw mats with their dark edges
      for (let x = -4.2; x < 4; x += 2.1)
        for (let z = -0.2; z < 3.3; z += 1.15) {
          q.box(
            x + 1.05,
            0.012,
            z + 0.57,
            2.06,
            0.02,
            1.11,
            mat.map((v) => v * (0.9 + k.r() * 0.2)),
          );
          for (const d of [0.04, 1.1]) q.box(x + 1.05, 0.026, z + d, 2.06, 0.008, 0.06, [0.05, 0.07, 0.04]);
        }
      for (const x of [-4.25, 4.25]) q.box(x, 1.4, 0, 0.1, 2.8, 6.9, [0.42, 0.33, 0.2]);
      for (const z of [-3.45, 3.45]) q.box(0, 1.4, z, 8.6, 2.8, 0.1, [0.42, 0.33, 0.2]);
      q.box(0, 2.85, 0, 8.6, 0.1, 6.9, dark);
      for (let x = -3; x <= 3; x += 1.5) q.box(x, 2.72, 0, 0.16, 0.16, 6.8, wood);
      for (const x of [-4.15, -1.4, 1.4, 4.15]) for (const z of [-3.35, 3.35]) q.box(x, 1.4, z, 0.16, 2.8, 0.1, wood);
      // the door you came in by
      q.box(0, 1.05, 3.38, 1.3, 2.1, 0.03, [0.03, 0.05, 0.1], 0.3);
      for (const x of [-0.42, 0, 0.42]) q.box(x, 1.9, 3.33, 0.4, 0.45, 0.02, [0.04, 0.06, 0.24], 0.2);
      // paper screens along one side, lit from the moon outside
      q.box(4.18, 1.45, 0.4, 0.03, 1.7, 4.2, paper, 0.3);
      for (let z = -1.7; z <= 2.5; z += 0.6) q.box(4.15, 1.45, z, 0.02, 1.7, 0.035, wood);
      for (let y = 0.6; y <= 2.3; y += 0.42) q.box(4.15, y, 0.4, 0.02, 0.035, 4.2, wood);
      // the alcove: a scroll and one flower
      q.box(-4.12, 0.2, 1.4, 0.16, 0.4, 1.6, wood);
      q.box(-4.17, 1.6, 1.4, 0.02, 1.7, 0.7, paper, 0.25);
      sign(k, '一期一会', 'THIS ONCE', -4.15, 1.6, 1.4, 0.55, 1.2, Math.PI / 2, '#e8dfc4', '#141414', 'brush');
      q.box(-4.05, 0.55, 1.95, 0.14, 0.3, 0.14, [0.06, 0.09, 0.16]);
      q.box(-4.05, 0.85, 1.95, 0.02, 0.35, 0.02, [0.04, 0.09, 0.03]);
      q.box(-4.05, 1.04, 1.95, 0.11, 0.09, 0.11, [0.6, 0.06, 0.1], 0.3);
      // the counter, the shelves of cups and tins behind it
      q.box(-0.6, 0.5, -1.6, 4.4, 1.0, 0.55, wood);
      q.box(-0.6, 1.04, -1.55, 4.6, 0.07, 0.7, C.wood);
      for (const y of [1.45, 1.95]) {
        q.box(-0.6, y, -3.27, 4.4, 0.04, 0.24, wood);
        for (let i = 0; i < 17; i++)
          q.box(
            -2.6 + i * 0.25,
            y + 0.11,
            -3.26,
            0.13,
            0.12 + (i % 3) * 0.05,
            0.13,
            [
              [0.55, 0.52, 0.44],
              [0.06, 0.1, 0.2],
              [0.14, 0.2, 0.1],
              [0.3, 0.08, 0.05],
            ][(i * 3 + Math.round(y * 2)) % 4],
            0.12,
          );
      }
      sign(
        k,
        'お団子  抹茶  ほうじ茶',
        'DANGO  GREEN TEA  ROASTED TEA',
        -0.6,
        2.45,
        -3.24,
        3.4,
        0.45,
        0,
        '#3a2410',
        '#ffe9b0',
        'brush',
      );
      for (const x of [-1.6, -0.2, 1.0]) stool(k, x, -0.85);
      k.solid(-2.9, 1.7, -3.4, -1.25);
      // the hearth sunk in the floor, a kettle hung over it
      q.box(2.6, 0.08, -0.6, 1.2, 0.14, 1.2, wood);
      q.box(2.6, 0.155, -0.6, 0.92, 0.01, 0.92, [0.14, 0.12, 0.1]);
      for (let i = 0; i < 9; i++)
        q.box(
          2.45 + (i % 3) * 0.15 + k.r() * 0.05,
          0.18,
          -0.75 + Math.floor(i / 3) * 0.15,
          0.11,
          0.06,
          0.09,
          [0.9, 0.25 + k.r() * 0.2, 0.03],
          1.4,
        );
      q.box(2.6, 1.8, -0.6, 0.025, 1.9, 0.025, iron);
      q.box(2.6, 0.72, -0.6, 0.34, 0.24, 0.34, iron);
      q.box(2.6, 0.87, -0.6, 0.24, 0.07, 0.24, iron);
      q.box(2.83, 0.76, -0.6, 0.18, 0.05, 0.05, iron);
      k.solid(1.95, 3.25, -1.25, 0.05);
      k.L.push({ p: [2.6, 0.9, -0.6], c: [1.1, 0.5, 0.18], r: 4 });
      // low tables and flat cushions
      for (const [x, z] of [
        [-2.4, 1.0],
        [2.0, 1.9],
      ]) {
        table(k, x, z, 1.2, 0.8, 0.36);
        for (const d of [-0.75, 0.75]) q.box(x, 0.06, z + d, 0.55, 0.09, 0.5, [0.3, 0.05, 0.08]);
        q.box(x + 0.2, 0.42, z, 0.11, 0.09, 0.11, [0.1, 0.16, 0.12]);
        k.solid(x - 0.65, x + 0.65, z - 0.45, z + 0.45);
      }
      for (const x of [-2.4, 1.2]) lantern(k, x, 2.2, 0.4);
      k.L.push(
        { p: [-1.2, 2.3, -1.6], c: [0.7, 0.45, 0.22], r: 5 },
        { p: [1.0, 2.3, 1.6], c: [0.5, 0.34, 0.18], r: 5 },
      );
      // the cat, asleep by the fire
      q.box(3.55, 0.14, 0.45, 0.46, 0.2, 0.26, [0.45, 0.24, 0.08]);
      q.box(3.3, 0.2, 0.5, 0.17, 0.16, 0.17, [0.5, 0.28, 0.1]);
      for (const d of [-0.05, 0.05]) q.box(3.28, 0.3, 0.5 + d, 0.04, 0.06, 0.04, [0.45, 0.24, 0.08]);
      k.spot(
        3.4,
        0.6,
        'Stroke the cat',
        () => G.sub('', 'One eye opens. It closes again. You have been approved.', 4),
        1.2,
      );
      k.spot(
        2.6,
        0.4,
        'Warm your hands',
        () => G.sub('', 'The coals tick. The kettle is just starting to sing.', 4),
        1.1,
      );
      k.man(1, 1.35, -2.3, Math.PI, 'stand', 'Tea lady', () =>
        say(
          'Tea lady',
          'いらっしゃい。 Shoes by the door, worries too.',
          'The dango are still warm. You came at a good time.',
          'My mother ran this house. The road was dirt then.',
        ),
      );
      k.man(14, -2.4, 1.75, 0, 'can', 'Old man with tea', () =>
        say('Old man with tea', 'I walk up from the village every evening. Same cup.', 'Nice car. Loud. I like it.'),
      );
      k.spot(
        -0.2,
        -1.15,
        'Sit at the counter',
        () =>
          sitAtBar(-0.2, -1.05, 'What would you like?', [
            ['Green tea', 'matcha', 200, 'Thick green tea in a warm bowl. You hold it with both hands.'],
            ['Roasted tea', 'matcha', 150, 'Brown, smoky, very hot.'],
            ['Dango, three on a stick', 'dango', 250, 'Sweet soy glaze. It gets on your fingers.'],
            ['Sweet bean soup', 'soup', 300, 'Red bean with a toasted rice cake in it.'],
          ]),
        1.4,
      );
      k.spot(0, 2.7, 'Back outside', stepTo('teahouse', [0, -5.7, Math.PI]), 1.3);
    },
  },
  // a little shrine at the end of the road. Nothing is asked of you
  shrine: {
    title: ['神社', 'A little shrine at the end of the road'],
    road: 1,
    car: [-8, 6, 1.45],
    start: [-3.5, 5, 0.4],
    build(k) {
      yard(k);
      const q = k.q,
        red = [0.55, 0.06, 0.03],
        stone = [0.24, 0.24, 0.23],
        wood = [0.19, 0.1, 0.045],
        roof = [0.05, 0.07, 0.07],
        gold = [0.8, 0.55, 0.08];
      for (let z = 4; z > -7.6; z -= 0.8)
        q.box(
          k.r() * 0.1 - 0.05,
          0.02,
          z,
          1.7,
          0.03,
          0.72,
          stone.map((v) => v * (0.8 + k.r() * 0.4)),
        );
      sunriseSpot(k, 3.4, -1.5);
      // lanterns lit up the path, a rope with paper on it, the offering box and the wishes hung up
      for (const z of [2.4, -1.6, -5.4])
        for (const x of [-2.3, 2.3]) {
          stoneLantern(q, x, z);
          k.solid(x - 0.3, x + 0.3, z - 0.3, z + 0.3);
        }
      k.L.push({ p: [0, 1.6, -1.6], c: [0.7, 0.45, 0.2], r: 4 });
      for (let i = -5; i <= 5; i++) {
        q.box(i * 0.3, 2.62 - (i % 2 ? 0.03 : 0), -8.7, 0.31, 0.14, 0.14, [0.45, 0.34, 0.14]);
        if (i % 2 === 0)
          for (let j = 0; j < 3; j++)
            q.box(i * 0.3 + (j % 2) * 0.07, 2.47 - j * 0.11, -8.66, 0.1, 0.11, 0.01, [0.85, 0.84, 0.8], 0.25);
      }
      q.box(0, 0.78, -8.0, 1.2, 0.56, 0.55, wood);
      for (let i = 0; i < 6; i++) q.box(-0.45 + i * 0.18, 1.075, -8.0, 0.08, 0.03, 0.57, C.dark);
      for (const x of [-4.9, -3.3]) q.box(x, 0.9, -5.0, 0.09, 1.8, 0.09, wood);
      q.box(-4.1, 1.82, -5.0, 1.9, 0.1, 0.3, roof);
      for (let i = 0; i < 24; i++)
        q.box(
          -4.75 + (i % 8) * 0.19 + (i % 3) * 0.02,
          1.55 - Math.floor(i / 8) * 0.3,
          -4.97 + (i % 2) * 0.03,
          0.15,
          0.11,
          0.02,
          [0.55, 0.38, 0.18],
          0.12,
        );
      k.solid(-5.0, -3.2, -5.2, -4.8);
      // the gates
      for (const [z, s] of [
        [0.6, 1],
        [-3.6, 0.85],
      ]) {
        for (const x of [-1.6, 1.6]) {
          q.post(x * s, 1.6 * s, z, 0.17, 3.2 * s, red, 0.14, 0.145, 16);
          q.post(x * s, 0.15, z, 0.27, 0.3, C.dark, 0, 0.22, 16);
          k.solid(x * s - 0.2, x * s + 0.2, z - 0.2, z + 0.2);
        }
        q.box(0, 2.65 * s, z, 3.5 * s, 0.18, 0.16, red, 0.14);
        // the top beam, curving up toward its tips
        for (let i = 0; i < 14; i++) {
          const x0 = -2.25 + (i * 4.5) / 14,
            x1 = x0 + 4.5 / 14,
            up = (x) => 0.2 * Math.abs(x / 2.25) ** 2.6,
            seg = (y, t, d, col, e, x) => {
              const y0 = (y + up(x0)) * s,
                y1 = (y + up(x1)) * s;
              for (const [a, b] of [
                [t / 2, d / 2],
                [t / 2, -d / 2],
              ])
                q.quad(
                  [x0 * s, y0 - a, z + b],
                  [x1 * s, y1 - a, z + b],
                  [x1 * s, y1 + a, z + b],
                  [x0 * s, y0 + a, z + b],
                  col,
                  e,
                );
              for (const a of [t / 2, -t / 2])
                q.quad(
                  [x0 * s, y0 + a, z - d / 2],
                  [x1 * s, y1 + a, z - d / 2],
                  [x1 * s, y1 + a, z + d / 2],
                  [x0 * s, y0 + a, z + d / 2],
                  col,
                  e,
                );
            };
          seg(3.25, 0.22, 0.34, red, 0.14);
          seg(3.41, 0.11, 0.42, C.dark, 0);
        }
        q.box(0, 2.95 * s, z, 0.4, 0.45, 0.06, [0.05, 0.05, 0.06]);
      }
      // the shrine itself, up on its stones
      q.box(0, 0.25, -9.4, 5.0, 0.5, 3.6, stone);
      for (let i = 0; i < 2; i++) q.box(0, 0.08 + i * 0.16, -7.35 - i * 0.22, 2.2, 0.16, 0.26, stone);
      q.box(0, 1.65, -9.9, 3.6, 2.3, 2.2, wood);
      q.box(0, 1.5, -8.78, 1.6, 1.8, 0.04, [0.9, 0.6, 0.28], 0.55);
      for (let x = -0.8; x <= 0.81; x += 0.27) q.box(x, 1.5, -8.74, 0.05, 1.85, 0.03, [0.07, 0.04, 0.02]);
      for (const x of [-1.85, 1.85]) q.box(x, 1.65, -8.6, 0.18, 2.3, 0.18, red, 0.12);
      q.box(0, 2.95, -9.4, 5.2, 0.22, 4.0, roof);
      q.box(0, 3.25, -9.7, 4.2, 0.4, 2.8, roof);
      q.box(0, 3.6, -9.8, 3.0, 0.32, 1.4, roof);
      q.box(0, 3.82, -9.8, 3.4, 0.14, 0.24, gold, 0.2);
      // the straw rope with its paper, the bell and the offering box
      q.box(0, 2.62, -8.55, 3.5, 0.16, 0.16, [0.6, 0.48, 0.2], 0.12);
      for (const x of [-1.1, -0.4, 0.4, 1.1]) q.box(x, 2.38, -8.53, 0.14, 0.32, 0.02, [0.85, 0.85, 0.82], 0.3);
      q.box(0, 2.5, -8.1, 0.22, 0.2, 0.22, gold, 0.5);
      for (let i = 0; i < 9; i++)
        q.box(0, 2.3 - i * 0.14, -8.1, 0.07, 0.14, 0.07, i % 2 ? red : [0.8, 0.78, 0.7], 0.15);
      q.box(0, 0.85, -8.0, 1.2, 0.55, 0.55, wood);
      for (let x = -0.48; x <= 0.5; x += 0.16) q.box(x, 1.15, -8.0, 0.06, 0.06, 0.55, C.wood);
      sign(k, '神社', 'SHRINE', 0, 2.82, -7.36, 1.3, 0.34, 0, '#2a1a0c', '#ffe9b0', 'brush');
      k.solid(-2.5, 2.5, -11.4, -7.7);
      // two stone foxes keeping watch, stone lanterns, the wooden wishes
      for (const m of [-1, 1]) {
        const x = m * 2.6;
        q.box(x, 0.4, -6.6, 0.7, 0.8, 0.7, stone);
        q.box(x, 1.05, -6.65, 0.34, 0.5, 0.44, [0.42, 0.42, 0.4]);
        q.box(x, 1.45, -6.5, 0.28, 0.3, 0.3, [0.45, 0.45, 0.43]);
        for (const d of [-0.09, 0.09]) q.box(x + d, 1.66, -6.55, 0.07, 0.12, 0.06, [0.45, 0.45, 0.43]);
        q.box(x, 1.25, -6.33, 0.4, 0.22, 0.06, red, 0.15);
        q.beam([x, 0.9, -6.9], [x + m * 0.32, 1.6, -7.0], 0.17, [0.42, 0.42, 0.4]);
        k.solid(x - 0.4, x + 0.4, -7, -6.2);
        const lx = m * 2.3;
        q.box(lx, 0.5, -1.6, 0.26, 1.0, 0.26, stone);
        q.box(lx, 1.2, -1.6, 0.5, 0.4, 0.5, stone);
        q.box(lx, 1.2, -1.34, 0.26, 0.22, 0.02, [1.0, 0.7, 0.3], 1.8);
        q.box(lx, 1.5, -1.6, 0.72, 0.16, 0.72, stone);
        k.L.push({ p: [lx, 1.4, -1.2], c: [1.0, 0.62, 0.26], r: 5 });
        k.solid(lx - 0.3, lx + 0.3, -1.9, -1.3);
      }
      for (const x of [3.9, 5.9]) q.box(x, 0.9, -5.4, 0.1, 1.8, 0.1, wood);
      q.box(4.9, 1.8, -5.4, 2.4, 0.12, 0.3, roof);
      for (let i = 0; i < 18; i++)
        q.box(
          4.15 + (i % 6) * 0.3,
          1.5 - Math.floor(i / 6) * 0.3,
          -5.38 + (i % 2) * 0.03,
          0.22,
          0.17,
          0.02,
          C.wood.map((v) => v * (1 + k.r())),
          0.12,
        );
      k.solid(3.8, 6.0, -5.6, -5.2);
      k.L.push({ p: [0, 2.4, -7.6], c: [1.2, 0.75, 0.35], r: 6 });
      let n = 0;
      const LUCK = [
        'Great luck. Somebody will lend you exactly the tool you need.',
        'Good luck. The road will be empty when you want it.',
        'Small luck. You will find a hundred yen under the seat.',
        'Good luck. A friend is thinking about your car.',
        'Great luck. Tonight nobody has to be anywhere.',
      ];
      const pay = (yen_, line) => () => {
        if (S().cash < yen_) return G.sub('', 'Your pockets are empty. The shrine does not mind.', 4);
        S().cash -= yen_;
        G.store();
        G.audio?.coin?.();
        G.sub('', line(), 6);
      };
      k.spot(
        0,
        -7.1,
        'Toss a coin and pray (¥5)',
        pay(5, () => 'Coin in, two bows, two claps, one bow. You wish for a good night.'),
        1.5,
      );
      k.spot(
        -2.0,
        -4.6,
        'Draw a paper fortune (¥100)',
        pay(100, () => LUCK[n++ % LUCK.length]),
        1.3,
      );
      q.box(-2.2, 0.55, -5.0, 0.5, 1.1, 0.4, red, 0.12);
      k.solid(-2.45, -1.95, -5.2, -4.8);
      k.spot(
        4.9,
        -4.5,
        'Read the wooden wishes',
        () => G.sub('', '"Please let it pass inspection." "Good health, Grandma." "More boost."', 6),
        1.6,
      );
      k.man(14, 3.0, -2.6, -2.2, 'stand', 'Man with a broom', () =>
        say(
          'Man with a broom',
          'I sweep it every evening. The leaves come back every morning.',
          'Ring the bell gently. It is older than both of us.',
        ),
      );
    },
  },
  // the middle of the long night drive: a bathhouse with an outdoor pool, and nobody in a hurry
  onsen: {
    title: ['月の湯', 'A hot spring, the middle of the night'],
    road: 1,
    car: [-10, 6, 1.45],
    start: [-5, 4.5, 0.55],
    amb: [0.07, 0.075, 0.11],
    dawn: 0,
    build(k) {
      yard(k);
      const q = k.q;
      // the bathhouse: dark timber, a lit front, the two curtains
      q.box(-3.5, 1.7, -10, 10, 3.4, 4, [0.17, 0.1, 0.055]);
      q.box(-3.5, 3.55, -9.6, 11.2, 0.3, 5.6, C.dark);
      q.box(-3.5, 3.95, -9.8, 8.4, 0.5, 4.0, C.dark);
      q.box(-3.5, 1.3, -7.98, 5.4, 2.1, 0.04, [1.0, 0.7, 0.36], 0.75);
      for (let i = -3; i <= 3; i++) q.box(-3.5 + i * 0.85, 1.3, -7.95, 0.06, 2.15, 0.02, C.dark);
      for (const [dx, col, jp] of [
        [-1.25, C.navy, '男'],
        [1.25, [0.42, 0.04, 0.06], '女'],
      ]) {
        q.box(-3.5 + dx, 2.12, -7.9, 1.5, 0.8, 0.03, col, 0.2);
        sign(k, jp, '', -3.5 + dx, 2.1, -7.86, 0.6, 0.6, 0, dx < 0 ? '#08113a' : '#6c0b10', '#ffffff', 'brush');
      }
      sign(k, '月の湯 ♨', 'TSUKI NO YU HOT SPRING', -3.5, 3.05, -7.9, 5, 0.75, 0, '#2a1c3a', '#fff0d0', 'brush');
      lantern(k, -6.8, 2.2, -7.6);
      lantern(k, -0.2, 2.2, -7.6);
      k.L.push({ p: [-3.5, 2.2, -6.6], c: [1.4, 0.95, 0.5], r: 7 });
      k.solid(-8.5, 1.5, -12, -7.85);
      // the outdoor pool: warm green water inside a ring of rocks, a bamboo screen behind
      q.box(8, 0.12, -6, 6.4, 0.06, 4.6, [0.035, 0.11, 0.125], 0.18);
      // the lamp and the windows lying on the water
      for (let i = 0; i < 26; i++) {
        const near = i % 2,
          x = near ? 10.4 + k.r() * 1.2 : 5 + k.r() * 2.2,
          z = -7.8 + k.r() * 3.6;
        q.box(x, 0.155, z, 0.2 + k.r() * 0.5, 0.004, 0.035, near ? [0.9, 0.55, 0.22] : [0.7, 0.45, 0.2], 0.55);
      }
      for (let i = 0; i < 34; i++) {
        const a = (i / 34) * Math.PI * 2,
          x = 8 + Math.cos(a) * 3.5 + (k.r() - 0.5) * 0.3,
          z = -6 + Math.sin(a) * 2.6 + (k.r() - 0.5) * 0.3,
          s = 0.55 + k.r() * 0.45,
          g = 0.1 + k.r() * 0.07;
        q.box(x, s * 0.22, z, s, s * (0.45 + k.r() * 0.2), s * 0.85, [g, g * 1.02, g * 1.05]);
      }
      for (let x = 3.6; x <= 13; x += 0.22) q.box(x, 1.05, -9.6, 0.16, 2.1 + (k.r() - 0.5) * 0.12, 0.1, C.straw);
      for (let z = -9.4; z <= -3; z += 0.22) q.box(13, 1.05, z, 0.1, 2.1 + (k.r() - 0.5) * 0.12, 0.16, C.straw);
      for (const y of [0.55, 1.65]) {
        q.box(8.3, y, -9.52, 9.4, 0.09, 0.05, C.wood);
        q.box(12.92, y, -6.2, 0.05, 0.09, 6.6, C.wood);
      }
      // a stone lantern, a ladle and little buckets
      q.box(11.6, 0.35, -8.6, 0.3, 0.7, 0.3, [0.2, 0.2, 0.2]);
      q.box(11.6, 0.86, -8.6, 0.42, 0.32, 0.42, [1.0, 0.7, 0.35], 1.3);
      q.box(11.6, 1.1, -8.6, 0.75, 0.16, 0.75, [0.18, 0.18, 0.19]);
      k.lamp.push({ p: [11.6, 0.9, -8.6], c: [1.0, 0.55, 0.2], s: 1.8 });
      k.L.push({ p: [11.2, 1.2, -7.8], c: [1.2, 0.7, 0.3], r: 4.5 });
      k.L.push({ p: [6.5, 1.8, -4.2], c: [0.35, 0.55, 0.7], r: 5 });
      for (const x of [5.2, 5.6]) q.box(x, 0.15, -2.6, 0.3, 0.3, 0.3, C.wood);
      sign(k, '露天風呂', 'OUTDOOR BATH', 12.2, 1.55, -2.9, 1.7, 0.5, -0.4, '#f1ead8', '#1d2a44', 'brush');
      k.solid(4.3, 11.7, -8.7, -3.3);
      k.solid(3.5, 13.2, -9.8, -9.4);
      k.steam = steam(k, 8, -6, 3.0, 2.2, 26);
      // a bench, cold milk, and somebody who has seen every night driver there is
      q.box(1.9, 0.42, -4.6, 0.7, 0.1, 2.2, C.wood);
      for (const d of [-0.9, 0.9]) q.box(1.9, 0.2, -4.6 + d, 0.6, 0.4, 0.1, C.dark);
      k.solid(1.5, 2.3, -5.7, -3.5);
      vending(k, -10, -8, '#e8e6de', vendTex);
      k.spot(
        -10,
        -6.9,
        'Coffee milk from the cold case',
        eat('coffee', 120, 'Cold coffee milk in a glass bottle. Hand on your hip. That is the rule.'),
        1.8,
      );
      k.man(14, -6.6, -7.2, 3.14, 'stand', 'Bathhouse lady', () =>
        say(
          'Bathhouse lady',
          'こんばんは。 Good evening. The water is always warm.',
          'Wash first, then soak. The little towel does not go in the water.',
          'No hurry. The road will be there when you come out.',
        ),
      );
      k.spot(8, -2.4, 'Get in the hot water', () => soak(true), 2.4);
      k.spot(-3.5, -7.2, 'Go into the inn', stepTo('inn'), 2.4);
    },
  },
  overlook: {
    get title() {
      return ['展望台', trip()?.lake ? 'A lookout over the lake' : 'A lookout over the valley'];
    },
    road: 1,
    car: [-7, 6, 1.45],
    start: [-2, 3, 0.2],
    build(k) {
      const q = k.q,
        lake = trip()?.lake;
      if (lake) lakeShore(k);
      else yard(k);
      sunriseSpot(k, -4, -5.0);
      for (let x = -9; x <= 9; x += 1.5) q.box(x, 0.55, -8, 0.12, 1.1, 0.12, C.wood);
      for (const y of [0.7, 1.1]) q.box(0, y, -8, 18.2, 0.09, 0.1, C.wood);
      q.box(-4, 0.45, -5.8, 2.0, 0.1, 0.6, C.wood);
      for (const d of [-0.8, 0.8]) q.box(-4 + d, 0.2, -5.8, 0.1, 0.4, 0.5, C.dark);
      for (let i = 0; i < (lake ? 0 : 90); i++) {
        const x = -45 + k.r() * 90,
          z = -40 - k.r() * 40;
        q.box(x, 0.3 + k.r() * 1.2, z, 0.3, 0.3, 0.3, k.r() < 0.8 ? [1.0, 0.62, 0.2] : [0.6, 0.75, 1.0], 2.2);
      }
      vending(k, 5, -6.4, '#1c4fa0', vendTex);
      k.spot(5, -5.4, 'Vending machines', vend, 1.8);
      k.spot(
        0,
        -7.0,
        lake ? 'Look out over the lake' : 'Look out over the valley',
        () =>
          G.cut(
            () =>
              G.sub(
                '',
                pick(
                  lake
                    ? [
                        'The far shore is just a few lights.',
                        'Something jumps. Just the rings, after.',
                        'Cold air, warm can. You stay longer than you meant to.',
                      ]
                    : [
                        'Lights all the way down. Nobody says anything for a while.',
                        'You can see the road you came up. It looks small from here.',
                        'Cold air, warm can. You stay longer than you meant to.',
                      ],
                ),
                6,
              ),
            0.4,
          ),
        2.6,
      );
    },
  },
  // ---- and where the seller is
  seller_house: {
    title: ['お宅', "The seller's house"],
    road: 1,
    car: [-9, 7, 1.45],
    start: [-5, 5, 0.6],
    build(k) {
      yard(k);
      const q = k.q;
      q.box(1, 1.7, -9.5, 11, 3.4, 5, [0.36, 0.32, 0.25]);
      q.box(1, 3.6, -9.3, 12.6, 0.5, 6.4, [0.07, 0.08, 0.12]);
      q.box(1, 4.15, -9.3, 8, 0.6, 4.4, [0.07, 0.08, 0.12]);
      q.box(-1.5, 1.05, -6.97, 1.3, 2.1, 0.06, [0.25, 0.16, 0.08]);
      for (const x of [2.2, 5]) q.box(x, 1.6, -6.97, 2.0, 1.1, 0.05, [1.0, 0.78, 0.42], 0.6);
      k.solid(-4.5, 6.6, -12, -6.9);
      q.box(9.5, 2.5, -5, 3.8, 0.1, 4.6, C.steel);
      for (const x of [7.8, 11.2]) q.box(x, 1.25, -3, 0.08, 2.5, 0.08, C.steel);
      k.car('kei', TYPES.kei.cols[1], 9.5, -5.2, 0, true);
      for (let i = 0; i < 4; i++) q.box(-6.4, 0.25 + i * 0.01, -6.4 + i * 0.6, 0.45, 0.5, 0.45, [0.05, 0.2, 0.08]);
      tires(k, 6.8, -6.2, 3);
      toolbox(k, 5.6, -5.4);
      seller(k, -1.4, -5.6);
    },
  },
  seller_park: {
    title: ['駐車場', 'The parking area you agreed on'],
    road: 1,
    car: [-9, 6, 1.45],
    start: [-6, 5, 0.7],
    build(k) {
      yard(k);
      for (let x = -9; x <= 9; x += 3) k.q.box(x, 0.008, -5, 0.1, 0.012, 5, C.white);
      const c = k.car('wagon', TYPES.wagon.cols[0], 1.5, -5, 0, true);
      toilet(k, -10.2, -8);
      vending(k, 9, -7.4, '#b3201c', vendTex);
      crate(k, 3.1, -3.0);
      crate(k, 3.8, -3.2, C.blue);
      lampPost(k, -6, -8);
      table(k, 6.5, -2.0, 1.4, 0.8);
      seller(k, 2.4, -2.2);
      k.spot(9, -6.5, 'Vending machines', vend, 1.8);
    },
  },
  seller_shop: {
    title: ['中古パーツ', 'A little used parts shop'],
    road: 1,
    car: [-9, 7, 1.45],
    start: [-5, 5, 0.6],
    build(k) {
      yard(k);
      const q = k.q;
      q.box(0, 2.2, -10.2, 14, 4.4, 0.4, [0.3, 0.31, 0.33]);
      for (let x = -6.8; x < 7; x += 0.45) q.box(x, 2.2, -9.98, 0.08, 4.4, 0.04, [0.22, 0.23, 0.25]);
      for (const e of [-1, 1]) q.box(e * 7, 2.2, -8.4, 0.3, 4.4, 3.6, [0.3, 0.31, 0.33]);
      q.box(0, 4.5, -8.4, 14.6, 0.2, 4.2, C.dark);
      sign(k, '中古パーツ', 'USED PARTS AND CARS', 0, 3.8, -6.6, 7, 1.1, 0, '#14181f', '#ffcf3d', 'heavy');
      k.solid(-7.2, 7.2, -10.6, -9.9);
      k.L.push({ p: [0, 3.6, -8], c: [1.2, 1.3, 1.4], r: 9 });
      for (let y = 0.5; y < 2.6; y += 0.7)
        for (const x of [-4.5, 4.5]) {
          q.box(x, y, -9.6, 3.4, 0.06, 0.6, C.steel);
          for (let i = 0; i < 5; i++)
            q.box(
              x - 1.3 + i * 0.65,
              y + 0.18,
              -9.6,
              0.45,
              0.28,
              0.4,
              [C.wood, C.dark, C.blue, C.steel][(i + Math.round(y * 3)) % 4],
            );
        }
      k.solid(-6.3, -2.7, -10, -9.2);
      k.solid(2.7, 6.3, -10, -9.2);
      tires(k, -6.2, -7.4, 5);
      tires(k, 6.2, -7.4, 4);
      k.car('rounds', TYPES.rounds.cols[1], 9.8, -3, 0.2, true);
      k.car('curvy', TYPES.curvy.cols[0], -10.5, -3, -0.2, true);
      seller(k, 0, -7.0);
      k.spot(-4.5, -8.2, 'Look through the shelves', shelves, 2.4);
    },
  },
  lighthouse: {
    title: ['灯台', 'The lighthouse at the end of the coast road'],
    road: 1,
    car: [-7, 6, 1.45],
    start: [-2, 3, 0.2],
    build(k) {
      const q = k.q;
      ground(k, -16, 16, -9, 11, [0.14, 0.135, 0.12]);
      ground(k, -60, -16, -9, 50, [0.08, 0.11, 0.055], 9);
      ground(k, 16, 60, -9, 50, [0.08, 0.11, 0.055], 9);
      ground(k, -16, 16, 11, 14, [0.11, 0.1, 0.07], 4);
      ground(k, -16, 16, 14, 21, [0.06, 0.06, 0.066], 7);
      ground(k, -16, 16, 21, 50, [0.08, 0.11, 0.055], 8);
      // the quay edge and the sea under it
      q.box(0, -0.75, -9.1, 130, 1.5, 0.4, [0.3, 0.3, 0.28]);
      q.box(0, -1.55, -45, 160, 0.1, 72, [0.03, 0.085, 0.15], 0.14);
      for (let i = 0; i < 70; i++)
        q.box(-45 + k.r() * 90, -1.48, -11 - k.r() * 55, 0.9 + k.r() * 2, 0.02, 0.09, [0.4, 0.5, 0.7], 0.5);
      sunriseSpot(k, -4, -5.4);
      for (let x = -13; x <= 7; x += 2.5) q.box(x, 0.3, -8.6, 0.34, 0.6, 0.34, [0.34, 0.34, 0.32]);
      q.box(-4, 0.45, -6.2, 2.0, 0.1, 0.6, C.wood);
      for (const d of [-0.8, 0.8]) q.box(-4 + d, 0.2, -6.2, 0.1, 0.4, 0.5, C.dark);
      q.turn(10.5, 0, -5.8, 0, lighthouse);
      k.solid(7.5, 13.5, -8.8, -2.8);
      k.L.push({ p: [9, 7, -4], c: [1.3, 1.2, 0.85], r: 18 });
      // boats tied up, and the fleet's lights a long way out
      q.turn(-9, -1.6, -12.5, 1.5, (B) => boat(B, k.r));
      q.turn(2.5, -1.6, -13.5, 1.65, (B) => boat(B, k.r));
      for (let i = 0; i < 26; i++)
        q.box(-70 + k.r() * 140, -1.0 + k.r(), -55 - k.r() * 20, 0.35, 0.3, 0.2, [0.95, 0.97, 1.0], 2.4);
      vending(k, 5, -6.4, '#1c4fa0', vendTex);
      k.spot(5, -5.4, 'Vending machines', vend, 1.8);
      k.spot(
        0,
        -8.0,
        'Look out to sea',
        () => G.sub('', 'The beam goes round. Out there, the squid boats have every lamp on.', 6),
        1.8,
      );
      k.man(21, -11.5, -8.0, 0, 'stand', 'Old fisherman', () =>
        say(
          'Old fisherman',
          'こんばんは。 Evening. Nothing biting. That is fine.',
          'My father tied up right here. Same ring on the wall.',
          'You drove all the way out to the light? Good. People should.',
        ),
      );
    },
  },
  lakeside: {
    title: ['ボート乗り場', 'The boathouse on the lake'],
    road: 1,
    car: [-8, 6, 1.45],
    start: [-2, 3, 0.1],
    build(k) {
      const q = k.q,
        wood = [0.2, 0.12, 0.06];
      lakeShore(k);
      // the boathouse, its jetty, and the swans tied up for the night
      q.turn(9.5, 0, -6.2, 0, (B) => {
        B.box(0, 1.4, 0, 6, 2.8, 4, wood);
        B.box(0, 1.1, 2.03, 1.3, 2.2, 0.06, [0.07, 0.04, 0.025]);
        for (const x of [-1.9, 1.9]) B.box(x, 1.5, 2.04, 1.2, 0.9, 0.05, [1.0, 0.7, 0.34], 1.0);
        for (const m of [-1, 1])
          B.quad([-3.5, 2.8, m * 2.6], [3.5, 2.8, m * 2.6], [3.5, 4.3, 0], [-3.5, 4.3, 0], [0.09, 0.11, 0.14]);
        for (const x of [-3, 3]) B.tri([x, 2.8, -2], [x, 2.8, 2], [x, 4.2, 0], wood);
      });
      k.solid(6.4, 12.6, -8.4, -4.0);
      // a lamp on a pole over the swans
      lampPost(k, -6.6, -8.4);
      k.L.push({ p: [-1, 4, -12], c: [0.8, 0.85, 1.0], r: 14 });
      k.L.push({ p: [8, 2.6, -3], c: [1.2, 0.75, 0.35], r: 9 });
      q.turn(-1.5, 0, -9, Math.PI / 2, (B) => B.turn(0, 0, 0, Math.PI, (C2) => pier(C2, 8)));
      for (const [x, z, h] of [
        [-4.6, -15.6, -0.15],
        [1.4, -13.2, -0.3],
        [6.5, -12, 0.5],
      ])
        q.turn(x, -0.55, z, h, swan);
      // the one by the pier is yours to take out
      k.boat = makeBoat(k.W);
      k.stones = makeStones(k.W);
      k.spot(3.2, -8.4, 'Skip a stone', () => k.stones.throw(G, b), 2.2);
      // no walking on the water: only the bank and the pier
      k.solid(-24, -2.3, -30, -9.3);
      k.solid(-0.7, 24, -30, -9.3);
      k.solid(-2.3, -0.7, -30, -17);
      // a picnic table
      for (const x of [-10.5]) {
        q.box(x, 0.78, -3.5, 1.9, 0.08, 1.0, wood);
        for (const z of [-4.3, -2.7]) q.box(x, 0.45, z, 1.9, 0.07, 0.34, wood);
        for (const d of [-0.75, 0.75]) q.box(x + d, 0.4, -3.5, 0.1, 0.78, 1.5, [0.12, 0.07, 0.04]);
        k.solid(x - 1, x + 1, -4.4, -2.6);
      }
      sunriseSpot(k, -5.5, -7.0);
      k.spot(
        -10.5,
        -2.2,
        'Sit at the picnic table',
        () => G.sub('', 'The bench is cold for a minute. Then you do not notice.', 5),
        1.6,
      );
      k.spot(
        -1.5,
        -8.2,
        'Take a swan boat out',
        () =>
          G.cut(() => {
            boating = true;
            k.boat.board(b);
            G.look.yaw = G.look.ty = 0;
            G.look.pitch = G.look.tp = -4;
            G.sub('', 'No sign of the boat man. You leave a coin on the post.', 5);
          }, 0.6),
        1.8,
      );
      vending(k, 4.6, -4.0, '#a4231b', vendTex);
      k.spot(4.6, -3.0, 'Vending machines', vend, 1.8);
    },
  },
  tuner: {
    edge: [-15, 15, -12, 11],
    around: '',
    title: ['雷神ワークス', 'Raijin Works, tuning and sales'],
    car: [-9, 7, 1.5],
    start: [-6, 6, 0.6],
    build(k) {
      ground(k, -15, 15, -12, 11, [0.13, 0.125, 0.12]);
      lampPost(k, -13, 4);
      lampPost(k, 13, 4);
      const q = k.q,
        tin = [0.3, 0.31, 0.33];
      q.box(0, 2.4, -11.5, 22, 4.8, 0.4, tin);
      for (const e of [-1, 1]) q.box(e * 11, 2.4, -8.6, 0.4, 4.8, 5.8, tin);
      for (let x = -10.8; x < 11; x += 0.4) q.box(x, 2.4, -11.28, 0.09, 4.8, 0.05, [0.22, 0.23, 0.25]);
      q.box(0, 4.95, -8.4, 22.6, 0.2, 6.6, C.dark);
      k.solid(-11.2, 11.2, -12, -11.2);
      k.solid(-11.3, -10.8, -11.5, -5.7);
      k.solid(10.8, 11.3, -11.5, -5.7);
      sign(k, '雷神ワークス', 'RAIJIN WORKS  TUNING & SALES', 0, 4.3, -5.0, 11, 1.3, 0, '#14181f', '#ffcf3d', 'brush');
      for (const x of [-6, 0, 6]) {
        q.box(x, 4.7, -8, 2.0, 0.07, 0.2, [0.9, 0.95, 1.0], 2.4);
        k.L.push({ p: [x, 4.0, -8], c: [1.0, 1.15, 1.25], r: 8 });
      }
      // inside: a car on stands with its hood up, an engine on a hoist, shelves of bits
      k.car('rx', [0.11, 0.03, 0.2], -5.5, -8.4, 1.62, false, meetLook(5, 'rx'));
      k.car('gt', [0.02, 0.02, 0.022], 1.0, -8.4, 1.55, false, meetLook(3, 'gt'));
      for (const x of [-7.0, -4.0]) k.q.box(x, 0.12, -7.0, 0.22, 0.24, 0.22, C.yellow);
      q.box(6.0, 1.3, -8.6, 0.8, 0.55, 0.6, C.steel);
      q.box(6.0, 1.65, -8.6, 0.6, 0.18, 0.4, C.red);
      q.beam([6.0, 1.75, -8.6], [6.0, 3.3, -8.6], 0.03, C.dark);
      q.beam([6.0, 3.3, -8.6], [7.4, 2.2, -8.6], 0.1, C.yellow);
      q.box(7.5, 1.1, -8.6, 0.14, 2.2, 0.14, C.yellow);
      k.solid(5.4, 7.7, -9.1, -8.1);
      for (let y = 0.5; y < 2.8; y += 0.75) {
        q.box(9.3, y, -10.9, 2.6, 0.06, 0.6, C.steel);
        for (let i = 0; i < 4; i++)
          q.box(
            8.3 + i * 0.65,
            y + 0.2,
            -10.9,
            0.45,
            0.32,
            0.4,
            [C.wood, C.dark, C.blue, C.steel][(i + Math.round(y * 2)) % 4],
          );
      }
      tires(k, -9.8, -10.3, 6);
      tires(k, -9.0, -9.6, 4);
      // outside: one under a cover, the machine out front, stock for sale
      q.box(10.5, 0.55, 1.5, 1.9, 0.6, 4.3, [0.35, 0.36, 0.4]);
      q.box(10.5, 1.05, 1.7, 1.6, 0.45, 2.2, [0.35, 0.36, 0.4]);
      q.box(10.5, 0.14, 1.5, 1.94, 0.22, 4.34, [0.2, 0.21, 0.24]);
      k.solid(9.5, 11.5, -0.7, 3.7);
      vending(k, -11.6, -3.6, '#b3201c', vendTex);
      k.car('sd', TYPES.sd.cols[1], -2.5, 3.5, 3.25, false, meetLook(4, 'sd'));
      k.car('wg', [0.6, 0.38, 0.03], 2.5, 3.7, 3.1, false, meetLook(1, 'wg'));
      sign(k, '売約済み', 'SOLD', 2.5, 1.9, 6.2, 1.2, 0.5, 0, '#f1ead8', '#a4231b', 'pop');
      q.box(2.5, 0.85, 6.18, 0.05, 1.7, 0.05, C.wood);
      k.man(14, -1.2, -4.4, 3.14, 'crossed', 'Mr. Arai', () => [
        {
          who: 'Mr. Arai',
          text: 'いらっしゃい。\n"Welcome. Looking, or buying?"',
          choices: [
            { text: 'Show me your cars', do: () => dealer() },
            { text: 'Work on my car', do: () => mods() },
            { text: 'Just looking', then: say('Mr. Arai', 'Looking is free. Mind the oil.') },
          ],
        },
      ]);
      k.man(2, -3.4, -7.0, 0.4, 'work', 'Young mechanic', () =>
        say('Young mechanic', 'This one has been on stands since spring.', 'The owner visits it on Sundays.'),
      );
      k.spot(-11.6, -2.6, 'Vending machine', vend, 1.8);
    },
  },
};
// the airfield seen from the fence or from up on the deck: y is the ground out there
function airfield(k, y, near) {
  const q = k.q;
  ground(k, -90, 90, -120, near, [0.05, 0.075, 0.045], 9);
  for (const [z, col] of [
    [-22, [0.15, 0.3, 1]],
    [-30, [0.15, 0.3, 1]],
    [-40, [1, 0.95, 0.8]],
    [-58, [1, 0.95, 0.8]],
  ])
    for (let x = -80; x <= 80; x += 6) q.box(x, y + 0.2, z, 0.25, 0.25, 0.25, col, 6);
  q.box(0, y + 0.03, -49, 170, 0.04, 17, [0.07, 0.07, 0.078]);
  for (let x = -80; x < 80; x += 8) q.box(x, y + 0.07, -49, 4, 0.02, 0.5, [0.7, 0.7, 0.66], 0.2);
  for (let i = 0; i < 24; i++) q.box(-90 + k.r() * 180, y + 1, -112, 0.8, 0.7, 0.3, [1.0, 0.72, 0.36], 2.2);
  // the control tower
  q.box(34, y + 9, -70, 2.6, 18, 2.6, [0.45, 0.47, 0.5]);
  q.box(34, y + 19, -70, 6, 2.4, 6, [0.55, 1.0, 0.85], 1.2);
  q.box(34, y + 22, -70, 0.5, 0.5, 0.5, [1, 0.05, 0.03], 7);
  k.flights = makeFlights(k.W);
  k.plan = (n) =>
    n % 2
      ? [[-75, 0, -18], [60, 0, -50], 40, true]
      : n % 4
        ? [[62, 0, -48], [-60, 0, -10], 34, false]
        : [[-55, 0, -49], [75, 0, -49], 30, false];
}
PLACES.planes = {
  title: ['飛行機の見える丘', 'The plane spotting car park'],
  road: 1,
  car: [-8, 6, 1.45],
  start: [-2, 3, 0.1],
  build(k) {
    const q = k.q;
    ground(k, -16, 16, -9, 11, [0.12, 0.12, 0.125]);
    ground(k, -70, -16, -9, 50, [0.08, 0.11, 0.055], 9);
    ground(k, 16, 70, -9, 50, [0.08, 0.11, 0.055], 9);
    ground(k, -16, 16, 11, 14, [0.11, 0.1, 0.07], 4);
    ground(k, -16, 16, 14, 21, [0.06, 0.06, 0.066], 7);
    ground(k, -16, 16, 21, 50, [0.08, 0.11, 0.055], 8);
    airfield(k, 0, -9);
    for (let x = -13.5; x <= 14; x += 3) q.box(x, 0.012, -2.6, 0.1, 0.012, 4.6, C.white, 0.08);
    q.box(0, 0.1, -8.9, 32, 0.2, 0.3, C.yellow, 0.08);
    for (let x = -18; x <= 18; x += 2) q.box(x, 1.1, -9.4, 0.08, 2.2, 0.08, C.steel);
    for (const y of [0.6, 1.3, 2.1]) q.box(0, y, -9.4, 36, 0.05, 0.05, C.steel);
    k.solid(-24, 24, -23, -9.4);
    lampPost(k, -12, -6);
    lampPost(k, 12, 4);
    vending(k, 8, -6.4, '#1c4fa0', vendTex);
    k.spot(8, -5.4, 'Vending machines', vend, 1.8);
    q.box(-3, 0.45, -6.4, 2.0, 0.1, 0.6, C.wood);
    for (const d of [-0.8, 0.8]) q.box(-3 + d, 0.2, -6.4, 0.1, 0.4, 0.5, C.dark);
    sunriseSpot(k, 3, -7.6);
    k.spot(
      -3,
      -5.6,
      'Watch the planes',
      () =>
        G.sub(
          '',
          pick([
            'You guess where that one is going. Somewhere warm.',
            'It is very loud, then it is just a light.',
            'Someone waves at it. Nobody up there sees.',
          ]),
          6,
        ),
      2.2,
    );
  },
};
PLACES.airdeck = {
  title: ['展望デッキ', 'The viewing deck at Shiokaze Airport'],
  road: 1,
  car: [-8, 6, 1.45],
  start: [-2, 3, 0.1],
  build(k) {
    const q = k.q,
      y = -2.5;
    // the roof you're standing on, and the drop to the apron
    ground(k, -16, 16, -4, 16, [0.13, 0.13, 0.14]);
    q.box(0, -1.3, 6, 32.4, 2.5, 20, [0.2, 0.22, 0.27]);
    for (let x = -14; x <= 14; x += 4) q.box(x, -1.4, -4.05, 3.2, 1.4, 0.05, [1.0, 0.85, 0.55], 1.1);
    q.box(0, y - 0.06, -30, 180, 0.1, 40, [0.09, 0.09, 0.1]);
    for (const x of [-20, 6]) q.turn(x, y, -18, x < 0 ? -0.5 : 0.4, airliner);
    for (const [z, col] of [
      [-34, [0.15, 0.3, 1]],
      [-44, [1, 0.95, 0.8]],
      [-60, [1, 0.95, 0.8]],
    ])
      for (let x = -80; x <= 80; x += 6) q.box(x, y + 0.2, z, 0.25, 0.25, 0.25, col, 6);
    for (let i = 0; i < 80; i++)
      q.box(-90 + k.r() * 180, y + 1 + k.r(), -90 - k.r() * 40, 0.5, 0.5, 0.5, [1.0, 0.72, 0.36], 2.2);
    q.box(34, y + 11, -60, 2.6, 22, 2.6, [0.45, 0.47, 0.5]);
    q.box(34, y + 23, -60, 6, 2.4, 6, [0.55, 1.0, 0.85], 1.2);
    // painted walkway and seams across the deck
    for (let x = -13.5; x <= 14; x += 3) q.box(x, 0.012, 4.5, 0.1, 0.012, 4.6, C.white, 0.08);
    for (const z of [-2.6, -1.6]) q.box(0, 0.011, z, 31, 0.012, 0.1, C.yellow, 0.12);
    // the rail
    for (let x = -15; x <= 15; x += 1.5) q.box(x, 0.55, -3.8, 0.08, 1.1, 0.08, C.steel);
    q.box(0, 1.12, -3.8, 30.2, 0.09, 0.12, C.steel);
    for (const x of [-16, 16]) {
      q.box(x, 0.55, 6, 0.12, 1.1, 20, C.steel);
    }
    k.solid(-24, -15.6, -23, 15);
    k.solid(15.6, 24, -23, 15);
    k.solid(-24, 24, -23, -3.8);
    k.flights = makeFlights(k.W);
    k.plan = (n) =>
      n % 2 ? [[-80, -2.5, -14], [60, -2.5, -52], 36, true] : [[60, -2.5, -52], [-65, -2.5, -10], 42, false];
    lampPost(k, -12, 4);
    lampPost(k, 12, 4);
    sign(k, '潮風空港', 'SHIOKAZE AIRPORT', 10, 2.6, -3.7, 3.6, 0.9, 0, '#0b5a34', '#f4fbf4', 'brush');
    vending(k, 8, -1.0, '#a4231b', vendTex);
    k.spot(8, 0, 'Vending machines', vend, 1.8);
    sunriseSpot(k, -5, -2.6);
    k.spot(
      -1,
      -2.8,
      'Look out over the apron',
      () =>
        G.sub(
          '',
          pick([
            'Little trucks with orange lights go round the big planes.',
            'A man with two glowing sticks walks a plane backwards.',
            'You read the tail numbers for a while. No reason.',
          ]),
          6,
        ),
      2.4,
    );
  },
};
PLACES.dkMart = {
  ...PLACES.konbiniIn,
  title: ['コンビニ', 'Midnight Mart, Daikoku'],
  door: { step: 16, at: 'mart', p: [-40, -24.6, Math.PI], label: 'Back outside', x: -3.4 },
};
PLACES.dkRest = {
  ...PLACES.restIn,
  title: ['大黒', 'The rest building'],
  door: { step: 16, at: 'rest', p: [0, -23.4, Math.PI], label: 'Back outside' },
};
// the big city's own bars, sushi and hotels: the same rooms under other names
for (const s of ['spring', 'summer', 'fall', 'winter'])
  PLACES[`fest_${s}`] = festival(s, { stall, lantern, bulbs, sign, ground, C, say, eat, S, G: () => G, yard });
const carHands = {
  ground,
  // your own car, up the ramp and into the empty car deck
  hold: () => {
    hang.next = { step: 22, o: { at: 'hold' } };
    out = 0.01;
  },
  yard,
  sign,
  lantern,
  C,
  say,
  G: () => G,
  S,
  litMat,
  batch: () => new Batch(),
  group: () => new THREE.Group(),
};
for (const f of FINDS) PLACES[`find_${f.id}`] = findPlace(f, carHands);
PLACES.export = exportPlace(carHands);
const inCity = (base, jp, en) => ({ ...PLACES[base], title: [jp, en], door: { ...PLACES[base].door, step: 25 } });
for (const e of EATS) PLACES[e.at] = eatRoom(e, { pub, stool, sign, lantern, C, say, sitAtBar });
Object.assign(PLACES, {
  barAka: inCity('bar', '酒場 灯り', 'Bar Akari'),
  barTsuta: inCity('bar', '酒場 蔦', 'Bar Tsuta'),
  barNami: inCity('bar', '酒場 波', 'Bar Nami'),
  barKoi: inCity('bar', '酒場 鯉', 'Bar Koi'),
  barTsuki: inCity('bar', '酒場 三日月', 'Bar Mikazuki'),
  barShio: inCity('bar', '酒場 潮騒', 'Bar Shiosai'),
  sushiMetro: inCity('sushi', '回転寿司 うおまる', 'Uomaru Sushi, by the station'),
  ...Object.fromEntries(HOTELS.map((h) => [h.at, inCity('hotelRoom', h.names[0], `${h.name}, room 305`)])),
  ...Object.fromEntries(
    KARAOKE.map((e) => [
      e.at,
      {
        ...PLACES.karaoke,
        title: [e.names[0], e.name],
        door: { step: 25, label: 'Back to the street' },
        room: [3.6, 3.4],
        build(k) {
          PLACES.karaoke.build(k);
          karaokeRoom(k, { say, order, C });
        },
      },
    ]),
  ),
  hotelSora: inCity('hotelRoom', 'ホテル空', 'Hotel Sora, room 1103'),
  hotelHoshi: inCity('hotelRoom', 'ホテル星空', 'Hotel Hoshizora, room 802'),
  hotelMinato: inCity('hotelRoom', 'ホテル港', 'Hotel Minato, room 615'),
});
function make(id) {
  const P = PLACES[id],
    W = new THREE.Scene(),
    k = {
      W,
      q: new Batch(),
      L: [],
      lamp: [],
      r: rng(id.length * 977 + id.charCodeAt(0)),
      walls: [],
      round: [],
      spots: [],
      people: [],
      talks: {},
      cars: [],
      solid(a, c, d, e) {
        this.walls.push([a, c, d, e]);
      },
      car(n, col, x, z, h, off, ex) {
        const c = makeCar(n, col, off, ex);
        c.g.position.set(x, 0, z);
        c.g.rotation.y = -h;
        W.add(c.g);
        const s = Math.sin(h),
          co = Math.cos(h);
        for (const d of [-1.15, 0, 1.15]) this.round.push([x + s * d, z - co * d, 1.0]);
        this.cars.push(c);
        return c;
      },
      man(i, x, z, h, pose, name, lines) {
        const p = makePerson({ ...extra(i), smoke: pose === 'smoke', name: name || undefined, pose }).at(x, z, h);
        W.add(p.g);
        this.people.push(p);
        this.round.push([x, z, 0.35]);
        if (name && lines) {
          this.talks[name] = lines;
          this.spots.push([x, z, `Talk to ${name}`, () => G.talk(lines()), 2.1, p]);
        }
        return p;
      },
      spot(x, z, label, fn, r = 2) {
        this.spots.push([x, z, label, fn, r]);
      },
    };
  if (P.road && !P.indoor) {
    k.sky = dawnDome();
    W.add(k.sky.mesh);
  } else if (!P.indoor) W.add(skyDome());
  k.P = P;
  k.id = id;
  P.build(k);
  // (the shop inside has its own walls of goods)
  if (P.indoor && !/konbini|^show|Mart/.test(id)) decorate(k, id, P.room);
  if (P.road && !P.indoor) across(k.q, rng(id.length * 53 + 7), id !== 'vends');
  if (P.around !== undefined) {
    const R = rng(id.length * 71 + id.charCodeAt(0));
    around(k.q, R, P.edge, P.around);
  }
  const shot = SPOTS[id];
  if (shot) {
    // two chalk footprints to stand on
    for (const e of [-0.14, 0.14]) k.q.box(shot.x + e, 0.012, shot.z, 0.12, 0.012, 0.3, [0.9, 0.9, 0.85], 0.5);
    k.spot(
      shot.x,
      shot.z,
      'Photo spot: line up a shot',
      () => {
        G.cam.position.set(shot.x, 1.5, shot.z);
        G.cam.lookAt(shot.tx, shot.y ?? 0.9, shot.tz);
        photo.spot = id;
        photo.start();
      },
      1.5,
    );
  }
  if (P.sparks) {
    k.spark = sparklers(W);
    k.spot(P.sparks.x, P.sparks.z, 'Light a sparkler', () => lightUp(k), 1.7);
  }
  W.add(k.q.mesh(litMat()));
  W.add(glows(k.lamp, 0.001));
  if (P.fireworks) {
    const N = 420,
      g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3).fill(-99), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    k.fw = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        size: 3,
        sizeAttenuation: false,
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    k.fw.frustumCulled = false;
    k.bits = Array.from({ length: N }, () => ({ l: 0 }));
    k.next = 0;
    k.at = 1;
    W.add(k.fw);
  }
  k.pick = picker(k.L);
  k.P = P;
  k.id = id;
  return k;
}
const fwd = () => {
  const y = b.h + (G.look.yaw * Math.PI) / 180;
  return [Math.sin(y), -Math.cos(y)];
};
// where you hold yours: low and a little to the right of what you're looking at
const myHand = () => {
  const [x, z] = fwd();
  return [b.x + x * 0.6 - z * 0.12, 1.36, b.z + z * 0.6 + x * 0.12];
};
function lightUp(k) {
  const near = k.people
    .filter((p) => p.g.visible && Math.hypot(p.x - b.x, p.z - b.z) < 9)
    .slice(0, 5)
    .map((p) => {
      const d = Math.hypot(b.x - p.x, b.z - p.z) || 1;
      return [p.x + ((b.x - p.x) / d) * 0.36, 0.98, p.z + ((b.z - p.z) / d) * 0.36];
    });
  k.spark.light([myHand(), ...near]);
  G.audio?.hit?.(1400, 0.05, 0.25, 'bandpass');
  G.sub('', near.length ? 'Somebody passes the lighter around. Hold still.' : 'Hold still, or the bead falls off.', 4);
}
function burst(k) {
  const x = -14 + Math.random() * 28,
    y = 11 + Math.random() * 7,
    z = -22 - Math.random() * 8,
    col = pick([
      [1, 0.35, 0.2],
      [0.3, 1, 0.45],
      [0.4, 0.6, 1],
      [1, 0.85, 0.3],
      [1, 0.4, 0.9],
    ]);
  for (let i = 0; i < 70; i++) {
    const b2 = k.bits[k.next++ % k.bits.length],
      a = Math.random() * 6.283,
      e = Math.acos(Math.random() * 2 - 1),
      v = 3.4 + Math.random() * 1.4;
    Object.assign(b2, {
      x,
      y,
      z,
      vx: Math.sin(e) * Math.cos(a) * v,
      vy: Math.cos(e) * v + 0.6,
      vz: Math.sin(e) * Math.sin(a) * v,
      l: 1.6 + Math.random() * 0.5,
      c: col,
    });
  }
  k.flash = { p: [x, y, z], c: col.map((v) => v * 2), r: 40, t: 1 };
  G.audio?.hit?.(90, 0.22, 0.6, 'lowpass');
}
function sparks(k, dt) {
  if ((k.at -= dt) < 0) {
    k.at = 0.9 + Math.random() * 1.6;
    burst(k);
  }
  if (k.boom > 0 && (k.boomT = (k.boomT || 0) - dt) < 0) {
    k.boom--;
    k.boomT = 0.35;
    burst(k);
  }
  const p = k.fw.geometry.attributes.position,
    c = k.fw.geometry.attributes.color;
  k.bits.forEach((q, i) => {
    let lit = 0;
    if (q.l > 0) {
      q.l -= dt;
      q.vy -= 2.2 * dt;
      const drag = Math.exp(-dt * 0.9);
      q.vx *= drag;
      q.vz *= drag;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.z += q.vz * dt;
      lit = Math.max(0, Math.min(1, q.l));
    }
    if (k.hands && i >= k.bits.length - 90) {
      const h = k.hands[i % k.hands.length];
      p.setXYZ(
        i,
        h[0] + (Math.random() - 0.5) * 0.34,
        h[1] + (Math.random() - 0.5) * 0.34,
        h[2] + (Math.random() - 0.5) * 0.2,
      );
      const f = Math.random();
      c.setXYZ(i, f, f * 0.75, f * 0.35);
      return;
    }
    p.setXYZ(i, q.x || 0, lit ? q.y : -99, q.z || 0);
    c.setXYZ(i, lit * (q.c?.[0] || 0), lit * (q.c?.[1] || 0), lit * (q.c?.[2] || 0));
  });
  p.needsUpdate = c.needsUpdate = true;
}
function drawScreen(k) {
  const s = k.song,
    c = k.screen.image.getContext('2d'),
    w = 512,
    h = 288,
    grad = c.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#14104a');
  grad.addColorStop(1, '#6a1650');
  c.fillStyle = grad;
  c.fillRect(0, 0, w, h);
  c.textAlign = 'center';
  c.fillStyle = '#fff';
  c.font = '900 40px "Noto Sans JP",sans-serif';
  if (!s) {
    c.fillText('うたひめ', w / 2, 130);
    c.font = '26px "Noto Sans JP",sans-serif';
    c.fillText('曲を選んでください', w / 2, 180);
  } else {
    c.font = '26px "Noto Sans JP",sans-serif';
    c.fillText(`♪ ${s.n}`, w / 2, 44);
    const i = Math.floor(s.t / 2.6) % 4;
    c.font = '900 40px "Noto Sans JP",sans-serif';
    c.fillText(s.words[i], w / 2, 190);
    c.save();
    c.beginPath();
    c.rect(0, 140, w * ((s.t % 2.6) / 2.6), 70);
    c.clip();
    c.fillStyle = '#ffd84a';
    c.fillText(s.words[i], w / 2, 190);
    c.restore();
  }
  k.screen.needsUpdate = true;
}
function refit() {
  const tr = trip(),
    tow = !!place.P.road && towing(S()),
    s = tow ? `tow.${tr.l.key}.${tr.got}` : lookKey(S()) + (S().col || 0);
  // the car they're selling stands by them until you've paid, then it's on your flatbed
  if (place.goods) {
    place.goods.parent?.remove(place.goods);
    place.goods = null;
  }
  const show = place.id?.startsWith('seller') && tow && !tr.got;
  if (show) {
    const c = cargoCar(tr.l);
    c.g.position.set(5.2, 0, -1.6);
    c.g.rotation.y = -1.2;
    place.goods = c.g;
    place.W.add(c.g);
  }
  place.extra = show ? [-1.15, 0, 1.15].map((d) => [5.2 + Math.sin(1.2) * d, -1.6 - Math.cos(1.2) * d, 1.0]) : [];
  if (s === meKey && me?.parent === place.W) return;
  meKey = s;
  if (me) me.parent?.remove(me);
  if (tow) me = rig(tr.l, tr.got).g;
  else {
    const c = ownCar(S());
    mecar = c;
    me = c.g;
    for (const q of c.shine) q.visible = false;
  }
  const at = place.P.car;
  if (!at) return;
  me.position.set(at[0], 0, at[1]);
  me.rotation.y = -at[2];
  place.W.add(me);
}
const TIPS = {
  under: 'Walk the row. Say hello if you like',
  show: 'Have a walk round. Vote if you like',
  teahouse: 'Go in for tea if you like. Your car is behind you',
  teahouseIn: 'Sit a while',
  shrine: 'No hurry. Your car is behind you',
  onsen: 'Have a soak if you like. No hurry',
  overlook: 'Take in the view. No hurry',
  konbini: 'Snacks, coffee, bathroom. Your car is behind you',
  konbiniIn: 'Have a look round',
  lakeside: 'Take a swan boat out if you like. No hurry',
  lighthouse: 'The end of the road. Sit a while',
  planes: 'Watch them go over. No hurry',
  airdeck: 'Lean on the rail. No hurry',
  bar: 'Pull up a stool',
  inn: 'Shoes off. Take your time',
  sushi: 'Sit down. It all comes to you',
  hotelRoom: 'Kick your shoes off',
  restIn: 'Warm in here. Look around',
  rest: 'Stretch your legs. No hurry',
  ramen: 'Sit down if you are hungry',
  trucks: 'Something hot for the road',
  vends: 'Get a drink',
  taiyaki: 'Get something sweet',
  seller_house: 'Knock. Well, they are already outside',
  seller_park: 'Find the seller',
  seller_shop: 'Talk to the seller. Look around',
  market: 'Walk around. Eat something. Your car is behind you',
  rc: 'Walk around and watch the little ones slide',
  fire: 'Walk around. Look up',
  karaoke: 'Pick a song at the table',
  shop: 'Pull up a stool',
  tuner: 'Talk to Mr. Arai inside',
};
function leave() {
  const go = (text, step, o) => ({
    text,
    do: () => {
      hang.next = { step, o };
      out = 0.01;
    },
  });
  if (place.P.road) {
    const tr = trip(),
      at = place.id,
      finish = () => {
        S().trip = null;
        S().mkn = (S().mkn || 0) + 1;
        G.store();
      };
    if (!at.startsWith('seller'))
      return G.talk([
        { who: '', text: 'Back on the road?', choices: [go('Back on the road', 23), { text: 'Stay a while' }] },
      ]);
    const home = S().home ? 13 : 4;
    return G.talk([
      {
        who: '',
        text: tr?.got ? 'Head home?' : 'Leave without it?',
        choices: [
          {
            text: 'Drive home, the long way',
            do: () => {
              if (tr) {
                tr.leg = 'back';
                tr.s = 0;
                G.store();
                hang.next = { step: 23 };
              } else hang.next = { step: home };
              out = 0.01;
            },
          },
          {
            text: 'Skip straight home',
            do: () => {
              finish();
              hang.next = { step: home };
              out = 0.01;
            },
          },
          { text: 'Stay a while' },
        ],
      },
    ]);
  }
  G.talk([
    {
      who: '',
      text: 'Head off?',
      choices: [
        ...(place.P.loop && place.back ? [go('Back onto the loop', 20, { s: place.back[0], dir: place.back[1] })] : []),
        go('Drive back the long way, on the town road', 15, { from: 2500, dir: -1 }),
        go('To the lot, with everybody', 6),
        go('Downtown', 19),
        ...(place.P.car && !place.P.seated
          ? [go('Sit with the window down at the sea wall', 21, { at: 'windows' })]
          : []),
        ...(S().home ? [go('Home', 13)] : []),
        { text: 'Stay a while' },
      ],
    },
  ]);
}
export const hang = {
  id: 'hang',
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
  build() {},
  enter() {
    uni.uMode.value = 1;
  },
  leave() {
    door?.parent?.remove(door);
    if (G) cockpit(null, 0, G);
  },
  hush() {},
  idle() {},
  place: () => place?.id,
  amb() {
    const id = place?.id;
    if (id === 'teahouseIn') return 'teahouse';
    if (!id || place.P.indoor) return '';
    return (
      {
        shrine: 'shrine',
        teahouse: 'teahouse',
        onsen: 'spring',
        overlook: 'mountain',
        lighthouse: 'coast',
        lakeside: 'lake',
        planes: 'airport',
        airdeck: 'airport',
        under: 'city',
        market: 'town',
      }[id] ?? 'town'
    );
  },
  light: () => place?.light ?? 0,
  me: () => b && { x: b.x, y: 0, z: b.z, h: b.h, foot: 1, cx: place.P.car?.[0], cz: place.P.car?.[1], ch: 0 },
  start(g, o) {
    G = g;
    const at = o?.at === 'fest' ? `fest_${season(S())}` : o?.at === 'find' ? nextFind(S()) : o?.at,
      id = PLACES[at] ? at : 'market';
    if (!built.has(id)) built.set(id, make(id));
    place = built.get(id);
    place.id = id;
    this.world = place.W;
    this.indoor = !!place.P.indoor;
    t = 0;
    out = 0;
    cur = null;
    place.since = 0;
    place.later = null;
    this.closing = this.done = false;
    this.next = null;
    if (Array.isArray(o?.back)) place.back = o.back;
    if (place.window2) [place.window2[0].visible, place.window2[1].visible] = [true, false];
    G.foot = true;
    soaking = null;
    if (dining) place.W.remove(dining.g);
    if (perch?.item) place.W.remove(perch.item);
    perch = null;
    if (place?.sushi?.seated) {
      const { due } = place.sushi.settle();
      S().cash -= due;
    }
    dining = null;
    boating = false;
    place.boat?.moor();
    place.stones?.reset();
    place.flights?.reset();
    place.morning = false;
    place.rise = place.low = null;
    place.boom = false;
    for (const m of Object.values(place.out || {})) m.visible = false;
    const [x, z, h] = o?.p || place.P.start;
    b = { x, z, h, eye: 1.62 };
    if (place.song) place.song = null;
    place.spark?.stop();
    door?.parent?.remove(door);
    cockpit(null, 0, G);
    seat = !!place.P.seated;
    mate = (S().night || 0) % mates().length;
    refit();
    if (place.screen) drawScreen(place);
    if (place.pet && !place.P.road) place.pet.g.position.set(1, 0, 2);
    if (!S().seen.includes(id)) S().seen.push(id);
    G.store();
    G.say(...place.P.title, false);
  },
  key(k) {
    if (k === 'home' && !G.busy && !out && !boating)
      return place.sushi?.seated ? payUp() : perch ? slideOff() : place.P.door ? outside() : leave();
    if (G.busy || out) return;
    if (boating) {
      if (k === 'use' || k === 'click' || k === 'home') G.cut(ashore, 0.6);
      return;
    }
    if (place.sushi?.seated) {
      if (k === 'use' || k === 'click') {
        if (cur === 'pay') payUp();
        else if (cur === 'take') place.sushi.take(S().cash);
      }
      return;
    }
    if (perch) {
      if (k === 'use' || k === 'click') counterTalk();
      return;
    }
    if (dining) {
      if (k === 'use' || k === 'click') getUp();
      return;
    }
    if (soaking) {
      if (k === 'use' || k === 'click') soak(false);
      return;
    }
    if (seat && (k === 'use' || k === 'click')) return chat();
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
    const k = place,
      live = st === 'ride',
      who = k.people.find((p) => p.name && p.name === G.speaker);
    if (who) face(G, b, who.x, who.z, 0, dt);
    const at = k.P.car,
      mine = at
        ? (k.P.road && towing(S()) ? [-2.6, -1.3, 0, 1.3, 2.6] : [-1.15, 0, 1.15])
            .map((d) => [at[0] + Math.sin(at[2]) * d, at[1] - Math.cos(at[2]) * d, 1.15])
            .concat(k.extra || [])
        : [];
    const [rw, rd] = k.P.room || [3.65, 3.4];
    if (k.window)
      k.window.forEach((p, i) => {
        p.g.visible = i === mate % k.window.length;
        if (!p.g.visible) return;
        // leaning in at your window while you sit, standing by their own car once you're out
        if (seat) p.at(1.36, -0.3, -1.57).g.position.y = -0.66;
        else p.at(1.7, -1.7, -1.9).g.position.y = 0;
      });
    k.sushi?.tick(dt);
    k.stones?.tick(G, dt);
    k.flights?.tick(G, dt, k.plan, 11);
    if (boating) k.boat.row(G, b, dt);
    else if (k.sushi?.seated) {
      const y = (G.look.yaw * Math.PI) / 180,
        pr = (G.look.pitch * Math.PI) / 180 - 0.56;
      G.cam.up.set(0, 1, 0);
      G.cam.position.set(b.x, b.eye, b.z);
      G.cam.fov = 58 * G.mix(1, G.clamp(1.6 / G.cam.aspect, 1, 1.5), 0.6);
      G.cam.lookAt(b.x + Math.sin(y) * Math.cos(pr), b.eye + Math.sin(pr), b.z - Math.cos(y) * Math.cos(pr));
      G.cam.updateProjectionMatrix();
      G.cam.updateMatrixWorld();
      k.sushi.eat(dt, G.audio, (line) => G.sub('', line, 3));
    } else if (perch) {
      const y = (G.look.yaw * Math.PI) / 180,
        pr = (G.look.pitch * Math.PI) / 180 - 0.3;
      G.cam.up.set(0, 1, 0);
      G.cam.position.set(b.x, b.eye, b.z);
      G.cam.fov = 60 * G.mix(1, G.clamp(1.6 / G.cam.aspect, 1, 1.5), 0.6);
      G.cam.lookAt(b.x + Math.sin(y) * Math.cos(pr), b.eye + Math.sin(pr), b.z - Math.cos(y) * Math.cos(pr));
      G.cam.updateProjectionMatrix();
      G.cam.updateMatrixWorld();
    } else if (dining) {
      // on the stool, looking down into the bowl, free to glance about
      const y = (G.look.yaw * Math.PI) / 180,
        pr = (G.look.pitch * Math.PI) / 180 - 0.62;
      G.cam.up.set(0, 1, 0);
      G.cam.position.set(b.x, b.eye, b.z);
      G.cam.fov = 56 * G.mix(1, G.clamp(1.6 / G.cam.aspect, 1, 1.5), 0.6);
      G.cam.lookAt(b.x + Math.sin(y) * Math.cos(pr), b.eye + Math.sin(pr), b.z - Math.cos(y) * Math.cos(pr));
      G.cam.updateProjectionMatrix();
      G.cam.updateMatrixWorld();
      eating(dt);
    } else if (seat) {
      // your own eyes, from the driver's seat: a half turn to the window to start with
      cockpit(mecar, true, G, dt);
      shutDoor(true);
      const y = 0.75 + (G.look.yaw * Math.PI) / 180,
        pr = (G.look.pitch * Math.PI) / 180 - 0.04;
      G.cam.up.set(0, 1, 0);
      G.cam.fov = 66 * G.mix(1, G.clamp(1.6 / G.cam.aspect, 1, 1.5), 0.6);
      G.cam.lookAt(
        G.cam.position.x + Math.sin(y) * Math.cos(pr),
        G.cam.position.y + Math.sin(pr),
        G.cam.position.z - Math.cos(y) * Math.cos(pr),
      );
      G.cam.updateProjectionMatrix();
      G.cam.updateMatrixWorld();
      Object.assign(b, { x: 0.37, z: -0.13 });
    } else
      walk(G, b, dt, {
        walls: [
          ...k.walls,
          ...(k.P.indoor
            ? [
                [-99, -rw + 0.1, -99, 99],
                [rw - 0.1, 99, -99, 99],
                [-99, 99, -99, -rd + 0.1],
                [-99, 99, rd - 0.1, 99],
              ]
            : [
                [-99, -24, -99, 99],
                [24, 99, -99, 99],
                [-99, 99, -99, -23],
                [-99, 99, 15, 99],
              ]),
        ],
        round: [...k.round, ...mine],
        still: !!out || !!soaking,
        fov: 62,
      });
    for (const p of k.people)
      p.step(dt, t + p.x, Math.hypot(p.x - b.x, p.z - b.z) < 3 ? [b.x, b.z] : null, !!p.name && G.speaker === p.name);
    // people settle their own height as they breathe, so anybody leaning in goes down after that
    if (seat && k.window) k.window[mate % k.window.length].g.position.y = -0.5;
    if (k.pet) {
      const d = k.pet.g,
        dx = b.x - d.position.x,
        dz = b.z - d.position.z,
        far = Math.hypot(dx, dz);
      if (far > 1.6 && far < 9) {
        const v = (Math.min(far - 1.5, 1) * 1.6 * dt) / far;
        d.position.x += dx * v;
        d.position.z += dz * v;
        d.position.y = Math.abs(Math.sin(t * 11)) * 0.03;
      } else d.position.y = 0;
      if (far < 9) d.rotation.y = Math.atan2(-dx, -dz);
      k.pet.tail.rotation.z = Math.sin(t * (far < 2.5 ? 16 : 5)) * 0.7;
    }
    for (const c of k.rc || []) {
      c.q = (c.q + dt * c.v) % 1;
      const a = c.q * Math.PI * 2,
        x = Math.cos(a) * 6,
        z = -0.5 + Math.sin(a) * 3.0,
        head = Math.atan2(-Math.sin(a) * 6, -Math.cos(a) * 3.0);
      c.g.position.set(x, 0, z);
      c.g.rotation.y = -(head + 0.65 * Math.abs(Math.cos(a)) + 0.15);
    }
    if (k.fw) sparks(k, dt);
    k.anim?.(dt);
    // up out of the chair as soon as you wander off
    if (k.low && Math.hypot(b.x - k.low[0], b.z - k.low[1]) > 0.35) {
      b.eye = 1.62;
      k.low = null;
    }
    for (const p of k.steam || []) {
      p.q = (p.q + dt * p.v) % 1;
      const s = 0.5 + p.q * 1.7;
      p.m.position.set(p.x + Math.sin(t * 0.4 + p.z) * 0.3 * p.q, 0.3 + p.q * 2.4, p.z);
      p.m.scale.set(s, s * 0.8, 1);
      p.m.material.opacity = Math.sin(p.q * Math.PI) * 0.42;
    }
    if (k.spark?.live) {
      const said = k.spark.step(dt, seat ? null : myHand(), () =>
        G.audio?.hit?.(3200 + Math.random() * 2600, 0.014, 0.025, 'highpass'),
      );
      if (said) G.sub('', said, 6);
    }
    if (k.song) {
      k.song.t += dt;
      if (Math.floor(k.song.t * 8) !== Math.floor((k.song.t - dt) * 8)) drawScreen(k);
      if (k.song.t > 21) {
        k.song = null;
        drawScreen(k);
        G.audio?.ding?.();
        G.sub('', 'The machine gives you 71 points. Everyone says it is rigged.', 5);
      }
    }
    if (k.P.road && !k.P.indoor) {
      const tr = trip();
      const day = tr
        ? tr.lake
          ? 0.04
          : dayOf(tr.s / (tr.len || METRES[tr.l?.mins] || 10000), tr.leg, ROUTES[tr.route]?.night)
        : (k.P.dawn ?? 0.8);
      // after a night at the hot spring it is morning
      const slept = k.morning || (tr && tr.rested === (tr.leg || 'out'));
      let light = slept ? Math.max(0.85, day) : day;
      if (k.rise) light = rising(k, dt, light);
      k.light = light;
      k.sky.uDawn.value = air(light);
    } else {
      uni.uDens.value = k.P.indoor ? 0.006 : 0.005;
      uni.uFog.value.setRGB(0.045, 0.034, 0.04);
      uni.uAmb.value.setRGB(...(k.P.amb || (k.P.indoor ? [0.07, 0.055, 0.09] : [0.06, 0.062, 0.078])));
      uni.uSC.value.set(0, 0, 0);
    }
    const extraL = [];
    if (k.flash?.t > 0) {
      k.flash.t -= dt * 1.6;
      extraL.push({ p: k.flash.p, c: k.flash.c.map((v) => v * Math.max(0, k.flash.t)), r: k.flash.r });
    }
    // the lantern on your boat
    if (boating) extraL.push({ p: [b.x, 1.2, b.z], c: [0.9, 0.62, 0.3], r: 7 });
    k.pick(G.cam, extraL);
    for (let i = 0; i < 4; i++) uni.uHC.value[i].set(0, 0, 0);
    if (!live) return;
    G.audio?.drive({
      rpm: 850,
      load: 0,
      engine: 0,
      v: 0,
      open: k.P.indoor ? 0.1 : 1,
      radio: k.song ? 0.75 : k.boom ? 0.9 : seat ? 0.6 : 0.22,
      inside: seat ? 0.8 : 0.3,
    });
    if (out) {
      out += dt;
      G.prompt();
      G.goal('');
      this.closing = true;
      if (out > 1.2) this.done = true;
      return;
    }
    cur = null;
    if (G.busy) {
      G.prompt();
      return;
    }
    if (boating) {
      G.prompt('use', 'Pedal back to the pier');
      G.hint(t < 60 ? 'W and S pedal, A and D steer' : '');
      G.goal('');
      return;
    }
    if (k.sushi?.seated) {
      const aside = G.look.yaw > 20,
        text = k.sushi.offer(aside, S().cash);
      cur = text ? (aside ? 'pay' : 'take') : null;
      G.prompt(text ? 'use' : null, text || undefined);
      G.goal('');
      return;
    }
    if (perch) {
      G.prompt('use', 'Order, or get up');
      G.goal('');
      return;
    }
    if (dining) {
      G.prompt('use', 'Get up');
      G.goal('');
      return;
    }
    if (soaking) {
      const was = soakT;
      soakT += dt;
      for (let i = 0; i < SOAK.length; i++) if (was < 1 + i * 7 && soakT >= 1 + i * 7) G.sub('', SOAK[i], 6);
      G.prompt('use', 'Get out');
      G.goal('');
      return;
    }
    if (seat) {
      const who = mates()[mate % mates().length];
      G.prompt('use', `Talk to ${who}`);
      G.goal('');
      return;
    }
    const y = b.h + (G.look.yaw * Math.PI) / 180,
      fx = Math.sin(y),
      fz = -Math.cos(y);
    let best = 0.3;
    for (const s of [
      ...k.spots,
      ...(k.P.seated ? [[-1.5, 0.1, 'Sit with the window down', sit, 2.0]] : []),
      // round the back of your own car, if there is anything in it
      ...(k.P.car && !k.P.seated && !k.P.indoor && S().goods?.length
        ? [
            [
              k.P.car[0] - Math.sin(k.P.car[2]) * 2.6,
              k.P.car[1] + Math.cos(k.P.car[2]) * 2.6,
              'Open the trunk',
              () => trunk(k),
              1.7,
            ],
          ]
        : []),
      // inside, the way out is the door
      ...(k.P.door ? [[k.P.door.x || 0, k.P.room[1] - 0.2, k.P.door.label, outside, 1.7]] : []),
      ...(at
        ? [[at[0], at[1], 'Head off', leave, k.P.seated ? 1.4 : 3.0]]
        : k.P.road || k.P.door
          ? []
          : [[0, 3.2, 'Head off', leave, 1.8]]),
    ]) {
      if (s[5]?.hide) continue;
      const dx = s[0] - b.x,
        dz = s[1] - b.z,
        d = Math.hypot(dx, dz) + 0.01,
        q = (dx * fx + dz * fz) / d;
      if (d < s[4] && q - d * 0.1 > best) {
        best = q - d * 0.1;
        cur = s;
      }
    }
    G.prompt('use', cur?.[2]);
    if (!cur) G.hint(t > 3 && t < 11 ? TIPS[k.id] : '');
    G.goal('');
  },
  chart() {
    if (!b || !place) return null;
    const at = place.P.car,
      k = place;
    return {
      me: [b.x, b.z, b.h],
      span: k.P.indoor ? 14 : 46,
      boxes: k.walls.filter(([a, c, d, e]) => c - a < 40 && e - d < 40),
      dots: [
        ...k.spots
          .filter((q) => !q[5]?.hide)
          .map((q) => [q[0], q[1], q[5] ? '#ff7ac8' : '#ffc83a', 3, iconFor(String(q[2]))]),
        ...(at ? [[at[0], at[1], '#5ad0ff', 5, 'car']] : []),
      ],
    };
  },
  end: () => ({ title: 'Morning', text: '' }),
  go(g, to, o) {
    t = to;
    if (o.b) Object.assign(b, o.b);
    if (o.boom) place.boom = o.boom;
  },
  info: () => ({
    t,
    at: place?.id,
    b: b && [+b.x.toFixed(1), +b.z.toFixed(1)],
    cur: cur?.[2],
    out,
    spots: place?.spots.map((s) => [s[0], s[1], s[2]]),
  }),
  act: (label) => place?.spots.find((s) => s[2] === label)?.[3](),
};
