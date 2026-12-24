// The lot's other work, and its other people: squid crates at the sea wall, snow to clear, and whoever else is standing around tonight.
import { THREE, Batch, litMat } from './common.js';
import { makePerson, extra } from './people.js';
import { makeCar } from './cars.js';
import { clue } from './hunt.js';
import { DISCS, get, own } from './discs.js';
import { PARTS } from './parts.js';
import { yen } from './save.js';
const L = (who, ...x) => x.map((text) => ({ who, text })),
  M = new THREE.Matrix4();
export const PALLET = [24.4, -33.2],
  VAN = [32, -31.5],
  SNOW = [
    [-4, 10.6],
    [3.5, 11.4],
    [11, 10.8],
    [0.5, -11.8],
    [-20, 27.4],
    [18.5, 27.6],
  ];
// who else is around. Three of these, a different three each night
const FOLK = [
  {
    name: 'Shin',
    i: 1,
    says: [
      () =>
        L(
          'Shin',
          "Hey, I'm shin_r from the board. Nice to finally meet you.",
          'Is that the S-13 from Mr. Sato? It looks good!',
        ),
      () => L('Shin', "I'm still looking for a better exhaust. Have you been to Second Gear yet?"),
    ],
  },
  {
    name: 'Sanae',
    i: 7,
    says: [
      () => L('Sanae', "Hi! Mine's the pink van. It was my aunt's.", "It's really slow, but I love it."),
      () => L('Sanae', "I'm learning how to weld so I can fix my own exhaust. It's harder than it looks."),
    ],
  },
  {
    name: 'Hiro',
    i: 5,
    says: [
      () => L('Hiro', "I deliver newspapers in the morning, so I'm always up at this time."),
      () => L('Hiro', "Your car sounds good! What's on it?"),
    ],
  },
  {
    name: 'Okabe',
    i: 14,
    says: [
      () => L('Okabe', 'I used to race when I was younger. Now I just come to look at the cars.'),
      () => L('Okabe', "I've been coming here for years. It's nice to see new people."),
    ],
  },
  {
    name: 'Two brothers',
    i: 9,
    says: [
      () => L('Two brothers', "We share one car. It's my turn tonight."),
      () => L('Two brothers', "We just put new coilovers in it. It's way too low now, but it looks cool."),
    ],
  },
  {
    name: 'Night nurse',
    i: 7,
    says: [
      () => L('Night nurse', 'I just finished work at the hospital. I like stopping here on the way home.'),
      () => L('Night nurse', 'Have fun tonight. And wear your seat belt!'),
    ],
  },
];
const AT = [
  [-12.6, -5.4, 0.4],
  [-11.6, -5.0, -1.3],
  [9.6, -13.4, 3.0],
];
export const NEWBIE = [-7.4, 1.6, 0.8];
export function buildOdd(W, walls) {
  const o = { crates: [], piles: [] },
    wood = [0.4, 0.29, 0.15],
    squid = [0.62, 0.55, 0.52];
  o.crate = () => {
    const q = new Batch();
    q.box(0, 0.16, 0, 0.62, 0.05, 0.42, wood);
    for (const e of [-1, 1]) {
      q.box(0, 0.28, e * 0.2, 0.62, 0.2, 0.03, wood);
      q.box(e * 0.3, 0.28, 0, 0.03, 0.2, 0.42, wood);
    }
    for (let i = 0; i < 6; i++) {
      q.add(
        new THREE.CapsuleGeometry(0.05, 0.16, 3, 8),
        M.makeRotationZ(1.57)
          .setPosition(-0.17 + (i % 3) * 0.17, 0.32, -0.09 + ((i / 3) | 0) * 0.18)
          .clone(),
        squid,
        0.02,
      );
    }
    q.box(0, 0.36, 0, 0.5, 0.03, 0.3, [0.55, 0.6, 0.66], 0.04);
    return q.mesh(litMat());
  };
  o.group = new THREE.Group();
  W.add(o.group);
  for (let i = 0; i < 4; i++) {
    const m = o.crate();
    m.position.set(PALLET[0] - 0.35 + (i % 2) * 0.72, (i >> 1) * 0.3, PALLET[1]);
    o.group.add(m);
    o.crates.push(m);
  }
  o.man = makePerson({
    ...extra(10),
    smoke: 1,
    name: 'Squid man',
    top: [0.06, 0.14, 0.3],
    leg: [0.45, 0.3, 0.04],
    shoe: [0.05, 0.05, 0.06],
    hair: 'cap',
    cap: [0.4, 0.38, 0.34],
    tall: 1.66,
  }).at(22.6, -33.4, 2.4, 'smoke');
  o.group.add(o.man.g);
  o.van = makeCar('kei', [0.5, 0.5, 0.47], true);
  o.van.g.position.set(VAN[0], 0, VAN[1]);
  o.van.g.rotation.y = -Math.PI / 2;
  o.group.add(o.van.g);
  const lamp = new Batch();
  lamp.box(23.4, 0.55, -34.4, 0.16, 0.22, 0.16, [1, 0.85, 0.6], 3);
  o.group.add(lamp.mesh(litMat()));
  o.snow = new THREE.Group();
  W.add(o.snow);
  for (const [x, z] of SNOW) {
    const q = new Batch();
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        r = i ? 0.75 : 0;
      q.add(
        new THREE.SphereGeometry(0.62 - i * 0.03, 10, 7),
        M.makeScale(1.2, 0.72, 1)
          .setPosition(Math.cos(a) * r, 0.12, Math.sin(a) * r)
          .clone(),
        [0.56, 0.59, 0.66],
      );
    }
    const m = q.mesh(litMat());
    m.position.set(x, 0, z);
    o.snow.add(m);
    o.piles.push({ m, x, z, n: 0 });
  }
  o.folk = FOLK.map((f) => {
    const p = makePerson({ ...extra(f.i), smoke: f.name === 'Okabe', name: f.name });
    p.f = f;
    W.add(p.g);
    return p;
  });
  return o;
}
// tonight's version of all that
export function setOdd(o, G, night) {
  const S = G.save,
    n = S.night,
    on = night && n > 1,
    meet = G.mode === 'meet';
  o.squid = on && !meet && S.squid !== n && n % 2 === 0 ? 0 : -1;
  o.group.visible = o.man.g.visible = o.squid >= 0;
  o.crates.forEach((m, i) => {
    m.visible = true;
    m.position.set(PALLET[0] - 0.35 + (i % 2) * 0.72, (i >> 1) * 0.3, PALLET[1]);
  });
  o.held = null;
  const sn = night && !meet && G.weatherAt('lot').snowy && S.plow !== n;
  o.snow.visible = !!sn;
  o.piles.forEach((p) => {
    p.n = sn ? 0 : 9;
    p.m.visible = !!sn;
    p.m.scale.setScalar(1);
  });
  o.folk.forEach((p, i) => {
    const k = (i - n * 2 + 600) % FOLK.length;
    p.g.visible = k < 3;
    if (k < 3)
      p.at(
        ...AT[k],
        ['pockets', 'crossed', 'smoke'][k] === 'smoke' && p.f.name !== 'Okabe'
          ? 'pockets'
          : ['pockets', 'crossed', 'smoke'][k],
      );
  });
}
export const chatFolk = (S, p) => {
  const f = p.f,
    a = f.says[(S.night >> 1) % 2]();
  return [...a, { who: f.name, text: '', choices: null }].slice(0, a.length).concat([
    {
      who: '',
      text: 'Anything else?',
      choices: [
        {
          text: "Where's everybody going tonight?",
          then: S.night > 1 ? L(f.name, clue(S, f.i)) : L(f.name, 'Probably just the docks tonight.'),
        },
        { text: 'See you around' },
      ],
    },
  ]);
};
export const newcomer = (S, name) =>
  ({
    Marcus: L('Marcus', "I can't stop eating the food from the store. It's so good."),
    Priya: L('Priya', "Mio let me sit in her car. It's so nice in there!"),
    Leo: L('Leo', "Mr. Sato says I can help out at the shop. I'm so happy."),
    Ana: L('Ana', "Everybody's been so nice. Thanks again for picking me up!"),
  })[name] || L(name, "I still can't believe I'm here.");
// a used part from somebody's shed, once every few nights
export function spare(S, n) {
  const f = ['Kenji', 'Tasha', 'Mio', 'Dex'][Math.floor(S.night / 3) % 4];
  if (S.night % 3 || S.night < 3 || n !== f || S.spare === S.night) return null;
  const have = (k) => S.parts.includes(k) || S.trunk.includes(k),
    k = Object.keys(PARTS).filter((q) => !have(q) && PARTS[q].price <= 30000)[S.night % 5];
  return k ? { k, name: PARTS[k].name } : null;
}
export const squidPay = (G) => {
  const S = G.save;
  S.squid = S.night;
  S.cash += 4000;
  const disc = !own(S, 'squid') && get(G, 'squid');
  G.store();
  G.audio?.coin();
  return [
    { who: 'Squid man', text: '助かったよ！ ほら、持ってけ。\n"Thanks for the help! Here, this is for you."' },
    {
      who: '',
      text: `${yen(4000)}, and a fresh squid.${disc ? ` He also gives you a MiniDisc: "${DISCS.squid.name}".` : ''}`,
    },
  ];
};
