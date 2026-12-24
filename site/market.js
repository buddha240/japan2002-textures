// The marketplace: somebody out there has a thing for sale, and going to get it is the whole point of the day. All fiction.
import { rng } from './common.js';
import { PARTS, GARAGE } from './parts.js';
import { partIcon } from './goods.js';
import { sidePic, makeCar, makeTow, TYPES } from './cars.js';
import { yen } from './save.js';
const SELLERS = [
  'Hiroshi',
  'Yumi',
  'old man Kubo',
  'Taka',
  'Mrs. Endo',
  'Ryo',
  'the Suzuki brothers',
  'Aki',
  'Mr. Honda from the rice shop',
  'Nana',
];
const TOWNS = [
  ['白鳥', 'Shiratori'],
  ['風町', 'Kazemachi'],
  ['松ヶ浜', 'Matsugahama'],
  ['北沢', 'Kitazawa'],
  ['赤石', 'Akaishi'],
  ['星野', 'Hoshino'],
  ['鶴岬', 'Tsurumisaki'],
  ['大滝', 'Otaki'],
];
const AT = { house: 'at their house', park: 'at a parking area', shop: 'at a little shop with more for sale' };
const WHY = {
  donor: [
    'Does not run. Take whatever is good off it.',
    'Rear end got hit. The rest is fine.',
    'It has been in the weeds two years.',
  ],
  project: [
    'I ran out of time. You finish it.',
    'Ran when parked. That was 1999.',
    'Needs love. And a lot of other things.',
  ],
  part: [
    'Came off my old car. Works fine.',
    'Bought it, never fitted it.',
    'My wife says it leaves the kitchen this week.',
    'Pulled it before the car went to scrap.',
    'Good condition. Cash only please.',
  ],
  car: [
    'I have too many cars. My neighbors agree.',
    'Moving to Osaka. Cannot take it.',
    "It was my brother's. He got a minivan.",
  ],
};
export const MINS = {
  10: 'About 10 minutes each way',
  20: 'About 20 minutes each way',
  30: 'About 30 minutes each way',
};
export const METRES = { 10: 11000, 20: 21000, 30: 31000 };
const price = (n) => Math.round(n / 500) * 500;
// four listings a night, the same ones until tomorrow: parts, a car that runs, a project car and a parts car
export function listings(S) {
  const r = rng(S.night * 577 + (S.mkn || 0) * 7919 + 3),
    pick = (a) => a[Math.floor(r() * a.length)],
    out = [];
  r();
  const parts = Object.keys(PARTS),
    cars = Object.keys(GARAGE).filter((c) => c !== 's0' && c !== S.ride && !S.garage[c]),
    used = new Set();
  const some = () => {
    let id = pick(parts);
    while (used.has(id)) id = pick(parts);
    used.add(id);
    return id;
  };
  const kinds = [
    'part',
    'part',
    cars.length ? (r() < 0.5 ? 'car' : 'project') : 'donor',
    r() < 0.6 ? 'donor' : cars.length ? (r() < 0.5 ? 'car' : 'project') : 'part',
  ];
  kinds.forEach((kind, i) => {
    const l = { key: `${S.night}.${S.mkn || 0}.${i}`, kind };
    if (kind === 'part') {
      l.id = some();
      l.price = price(PARTS[l.id].price * (0.45 + r() * 0.25));
    } else if (kind === 'donor') {
      l.id = pick(['sedan', 'kei', 'wagon', 'sd', 'curvy', 'rounds', 'slim']);
      l.parts = [some(), some(), some()];
      l.price = price(l.parts.reduce((n, p) => n + PARTS[p].price, 0) * 0.45);
    } else {
      l.id = pick(cars);
      l.price = price(GARAGE[l.id].price * (kind === 'car' ? 0.55 + r() * 0.2 : 0.22 + r() * 0.12));
    }
    Object.assign(l, {
      who: pick(SELLERS),
      at: kind === 'part' ? pick(['house', 'park', 'shop']) : pick(['house', 'park', 'shop']),
      mins: [10, 20, 20, 30][Math.floor(r() * 4)],
      town: pick(TOWNS),
      line: pick(WHY[kind]),
    });
    out.push(l);
  });
  return out;
}
export const itemName = (l) =>
  l.kind === 'part'
    ? PARTS[l.id].name
    : l.kind === 'car'
      ? GARAGE[l.id].name
      : l.kind === 'project'
        ? `Project ${GARAGE[l.id].name}`
        : 'Parts car';
export const has = (S, l) =>
  l.kind === 'donor'
    ? false
    : l.kind === 'part'
      ? S.parts.includes(l.id) || S.trunk.includes(l.id)
      : l.id === S.ride || !!S.garage[l.id];
export const towing = (S) => !!S.trip?.l && S.trip.l.kind !== 'part';
// hand it over: a part rides in your trunk, a car goes on the flatbed and ends up in your garage, a parts car gets stripped into your trunk
export function collect(S, l) {
  S.cash -= l.price;
  if (l.kind === 'part') S.trunk.unshift(l.id);
  else if (l.kind === 'donor') S.trunk.unshift(...l.parts.filter((p) => !S.parts.includes(p) && !S.trunk.includes(p)));
  else S.garage[l.id] = { parts: [], damage: l.kind === 'project' ? 0.85 : 0, col: l.kind === 'project' ? 0 : 1 };
}
// what the car for sale looks like: a runner is clean, a project is in primer, a parts car is faded and has lost a few things
export function cargoCar(l) {
  const t = TYPES[l.id],
    col =
      l.kind === 'car' || l.kind === 'tow'
        ? t.cols[1 % t.cols.length]
        : l.kind === 'project'
          ? [0.16, 0.165, 0.17]
          : [0.2, 0.11, 0.06];
  const c = makeCar(
    l.id,
    col,
    true,
    l.kind === 'car' || l.kind === 'tow'
      ? undefined
      : { odd: l.kind === 'project' ? [0.22, 0.07, 0.03] : [0.14, 0.15, 0.17], shiny: 0.02 },
  );
  c.under.visible = false;
  return c;
}
// your flatbed, with the car on it once it is yours
export function rig(l, loaded) {
  const t = makeTow();
  if (loaded && l && l.kind !== 'part') {
    const c = cargoCar(l);
    c.g.position.set(0, t.bed, t.back);
    t.g.add(c.g);
    t.load = c;
  }
  return t;
}
// the listings. go() is called once you've picked one
export function openMarket(G, go, done) {
  const S = G.save;
  G.shop({
    title: 'For sale: the marketplace',
    sub: `You have ${yen(S.cash)}. Pick one and drive out to get it. You pay when you get there. For a whole car you take the flatbed.`,
    wide: 1,
    done,
    items: () =>
      listings(S).map((l) => ({
        name: itemName(l),
        price: l.price,
        tag: S.trip?.l?.key === l.key ? 'On your way' : has(S, l) ? 'You have it' : null,
        small: `${l.who}, ${l.town[1]}, ${AT[l.at]}. ${MINS[l.mins]}.`,
        note:
          l.kind === 'donor'
            ? `${l.line} Comes off it: ${l.parts.map((p) => PARTS[p].name.toLowerCase()).join(', ')}.`
            : l.line,
        size: [380, 130],
        draw:
          l.kind === 'part'
            ? (x, w, h) => {
                x.translate(w / 2 - 54, h / 2 - 54);
                x.scale(3.4, 3.4);
                partIcon(l.id)(x, 32, 32);
              }
            : (x, w, h) =>
                sidePic(
                  x,
                  l.id,
                  w,
                  h,
                  l.kind === 'car' ? 1 : l.kind === 'project' ? [0.16, 0.165, 0.17] : [0.2, 0.11, 0.06],
                ),
        off: has(S, l),
        act: () => {
          S.trip = { l, leg: 'out', seed: Math.floor(Math.random() * 1e6), s: 0, got: 0 };
          G.store();
          G.closeShop(true);
          go();
        },
      })),
  });
}
