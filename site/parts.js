// Used parts, what they do to the car, and what a beating does to it.
export const PARTS = {
  diff: {
    name: 'Two-way diff',
    price: 16000,
    short: 'Both back wheels push together. It slides sooner and holds the slide longer.',
    fx: { slide: -0.36, loose: 7, spin: 2 },
  },
  coils: {
    name: 'Used coilovers',
    price: 14000,
    short: 'Lower and stiffer. It turns quicker and you can hold more angle.',
    fx: { yaw: 0.26, angle: 0.18, slide: -0.08 },
    low: 0.05,
  },
  pipe: {
    name: 'Big exhaust',
    price: 12000,
    short: 'More pull at the top. Everybody will hear you coming.',
    fx: { a: 1.2, top: 5, loose: 2 },
    slot: 'exhaust',
  },
  twin: {
    name: 'Twin quiet exhaust',
    price: 10000,
    short: 'Two small pipes, one low hum. Nice and quiet.',
    fx: { a: 0.8, top: 3, loose: 1 },
    slot: 'exhaust',
  },
  titan: {
    name: 'Titanium exhaust',
    price: 24000,
    short: 'Light, loud and high. It pops when you let off the gas.',
    fx: { a: 1.5, top: 6, loose: 2 },
    slot: 'exhaust',
  },
  open: {
    name: 'Straight pipe',
    price: 7000,
    short: 'No muffler at all. Extremely loud.',
    fx: { a: 1.35, top: 5, loose: 3 },
    slot: 'exhaust',
  },
  seat: {
    name: 'Bucket seat',
    price: 9000,
    short: 'Holds you in place. Small slides are easier to catch.',
    fx: { yaw: 0.1, angle: 0.05 },
  },
  wheel: { name: 'Small steering wheel', price: 6000, short: 'Quicker steering.', fx: { yaw: 0.12 } },
  brake: {
    name: 'Hydraulic handbrake',
    price: 13000,
    short: 'Makes it easier to start a slide.',
    fx: { slide: -0.14, loose: 2 },
  },
  arms: {
    name: 'Long front arms',
    price: 11000,
    short: 'The front wheels turn further, so you can hang it out further.',
    fx: { angle: 0.2 },
  },
  cooler: {
    name: 'Front intercooler',
    price: 18000,
    short: 'Cold air, more pull. It fills the whole front bumper.',
    fx: { a: 0.8, top: 3 },
  },
  turbo: {
    name: 'Bigger turbo',
    price: 34000,
    short: 'A lot more power, but it takes a moment to kick in.',
    fx: { a: 1.7, top: 7, loose: 3, spin: 1.5 },
  },
  brace: {
    name: 'Strut brace',
    price: 5000,
    short: 'A bar across the engine. The nose stops flexing.',
    fx: { yaw: 0.06 },
  },
  deep: {
    name: 'Deep wheels',
    price: 22000,
    short: 'Extra wide wheels. They look great.',
    look: 'deep',
    fx: { slide: 0.03 },
  },
  wing: { name: 'Rear wing', price: 8000, short: 'Mostly for looks.', look: 'wing', fx: {} },
};
// only one exhaust fits at a time. exhaust() says which one is on, and audio.js knows what each sounds like
export const PIPES = Object.keys(PARTS).filter((k) => PARTS[k].slot === 'exhaust'),
  exhaust = (parts) => parts.find((k) => PARTS[k]?.slot === 'exhaust') || '';
// who has a turbo to hear: the two fast ones, or anything you've bolted the big one to
export const turbo = (S) => S.parts.includes('turbo') || ['rx', 'gt'].includes(S.ride);
const BASE = { a: 5.4, top: 40, slide: 1.95, yaw: 1.12, angle: 0.62, loose: 7.5, spin: 2.6 };
// every car you can own. fx is added to the tired S-13's numbers
export const GARAGE = {
  s0: { name: 'Sylvan S-13', body: 'coupe', short: 'Yours. A bit rough, but it runs.', fx: {} },
  kb: {
    name: 'Nippo Alt',
    body: 'kei',
    price: 38000,
    short: 'Yellow plate, 660cc, room for four wheels if you fold the seats. Made for parts runs.',
    fx: { a: -1.0, top: -11, slide: 0.35, yaw: 0.22, loose: -4, spin: -1 },
    haul: 1,
  },
  sd: {
    name: 'Corvane GT saloon',
    body: 'sedan',
    price: 68000,
    short: 'Four doors, long wheelbase, the smoothest slide in the lot.',
    fx: { a: 0.5, top: 4, slide: -0.22, yaw: -0.1, angle: 0.14, loose: 3 },
  },
  wg: {
    name: 'Estoril touring',
    body: 'wagon',
    price: 62000,
    short: 'Long car, slow slide. Kenji loves this one.',
    fx: { a: 0.3, top: 3, slide: -0.12, yaw: -0.14, angle: 0.1, loose: 2 },
    haul: 1,
  },
  cv: {
    name: 'Rondo roadster',
    body: 'convertible',
    price: 56000,
    short: 'No roof, not much power, turns the second you think about it.',
    fx: { a: -0.2, top: -1, slide: -0.05, yaw: 0.3, angle: 0.02 },
  },
  rx: {
    name: 'Mazuri RZ-7',
    body: 'coupe',
    price: 128000,
    short: 'All curves. Sounds like nothing else.',
    fx: { a: 2.0, top: 9, slide: -0.28, yaw: 0.3, angle: 0.18, loose: 6, spin: 3 },
  },
  gt: {
    name: 'Sylvan Skyway 32',
    body: 'coupe',
    price: 142000,
    short: 'Two round lights each side. The one from the posters.',
    fx: { a: 2.4, top: 12, slide: -0.16, yaw: 0.1, angle: 0.12, loose: 5, spin: 2 },
  },
};
export const LIMP = 0.9; // past this it's time to go home
export function tune(parts, dmg = 0, S = {}) {
  const T = { ...BASE },
    add = (fx) => {
      for (const k in fx) T[k] += fx[k];
    };
  add(GARAGE[S.ride || 's0'].fx);
  for (const p of parts) add(PARTS[p]?.fx || {});
  for (const p of S.perks || []) add({ Mio: { angle: 0.05, slide: -0.04 }, Tasha: { a: 0.35 } }[p] || {});
  T.slide = Math.max(1.15, T.slide);
  T.spin = Math.max(1.2, T.spin);
  T.loose = Math.max(3, T.loose);
  if (dmg >= LIMP) {
    T.a *= 0.45;
    T.top = 11;
    T.loose = 0;
  } else if (dmg > 0.25) T.a *= 1 - (dmg - 0.25) * 0.3;
  return T;
}
export const state = (d) => (d >= LIMP ? 'limping' : d >= 0.55 ? 'hurt' : d >= 0.25 ? 'scuffed' : 'fine');
export const bill = (d) => Math.round(d * 90) * 100; // what Mr. Sato charges, in yen
// each car keeps its own parts and its own dents
export function swap(S, id) {
  S.garage ||= {};
  S.garage[S.ride || 's0'] = { parts: S.parts, damage: S.damage, col: S.col || 0, look: S.look || null };
  const g = S.garage[id] || { parts: [], damage: 0, col: 0 };
  S.ride = id;
  S.parts = g.parts;
  S.damage = g.damage;
  S.col = g.col;
  S.look = g.look || null;
}
