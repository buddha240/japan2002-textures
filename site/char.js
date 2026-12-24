// Who you are. Chosen at the mirror, seen by other people in the meetup. Everything is a number picked from these lists, so nothing odd can come in from outside.
import { makePerson } from './people.js';
const C = (h) => [1, 3, 5].map((i) => +((parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2).toFixed(3));
export const LOOK = {
  skin: [
    'Skin',
    ['#f0cdb0', '#e2b48f', '#cf9c74', '#b98058', '#946242', '#6f4630', '#4d2f21'].map((h, i) => [
      `${i + 1} of 7`,
      C(h),
    ]),
  ],
  hair: [
    'Hair',
    [
      ['Short', 'short'],
      ['Spiky', 'spiky'],
      ['Bob', 'bob'],
      ['Ponytail', 'tail'],
      ['Cap', 'cap'],
    ],
  ],
  hairCol: [
    'Hair color',
    [
      ['Black', C('#201c1b')],
      ['Dark brown', C('#4a2f20')],
      ['Tea brown', C('#8a5a34')],
      ['Bleached', C('#dcbf78')],
      ['Red', C('#a63a26')],
      ['Gray', C('#a3a3a3')],
      ['Blue', C('#2f55b0')],
    ],
  ],
  cap: [
    'Cap color',
    [
      ['Black', C('#24242a')],
      ['Red', C('#b02a2a')],
      ['Navy', C('#28386a')],
      ['White', C('#d8d6d0')],
      ['Green', C('#2c6a48')],
    ],
  ],
  top: [
    'Top',
    [
      ['Black', C('#2c2b30')],
      ['White', C('#d6d2c8')],
      ['Red', C('#ac2f2f')],
      ['Navy', C('#2e4277')],
      ['Olive', C('#5e6a3a')],
      ['Orange', C('#cc6a24')],
      ['Purple', C('#5e3f8e')],
      ['Sky', C('#6ea2cc')],
    ],
  ],
  shirt: [
    'Shirt',
    [
      ['Closed', null],
      ['White', C('#d8d6d0')],
      ['Black', C('#202024')],
      ['Red', C('#b8322c')],
      ['Yellow', C('#d8ac30')],
    ],
  ],
  sleeves: [
    'Sleeves',
    [
      ['Long', true],
      ['Short', false],
    ],
  ],
  leg: [
    'Pants',
    [
      ['Jeans', C('#3f5a86')],
      ['Black', C('#28282c')],
      ['Khaki', C('#8f8260')],
      ['Gray', C('#77777a')],
      ['Work blue', C('#33507e')],
    ],
  ],
  wide: [
    'Cut',
    [
      ['Straight', 0],
      ['Baggy', 1],
    ],
  ],
  shoe: [
    'Shoes',
    [
      ['White', C('#c8c8c4')],
      ['Black', C('#222226')],
      ['Red', C('#b8322c')],
      ['Blue', C('#3560a8')],
    ],
  ],
  tall: ['Height', [150, 156, 162, 168, 172, 176, 182, 188, 195].map((q) => [`${q} cm`, q / 100])],
  slim: [
    'Build',
    [
      ['Regular', 0],
      ['Slim', 1],
    ],
  ],
  glasses: [
    'Glasses',
    [
      ['None', 0],
      ['Yes', 1],
    ],
  ],
  // from the shop downtown: only what you have bought shows up in the mirror
  jacket: [
    'Jacket',
    [
      ['None', 0],
      ['Souvenir', 1],
      ['Track', 2],
      ['Pit crew', 3],
    ],
  ],
  acc: [
    'Extra',
    [
      ['None', 0],
      ['Silver chain', 1],
      ['Sunglasses', 2],
      ['Headphones', 3],
      ['Towel', 4],
    ],
  ],
};
export const BOUGHT = ['jacket', 'acc'];
export const KEYS = Object.keys(LOOK),
  START = {
    skin: 1,
    hair: 0,
    hairCol: 1,
    cap: 0,
    top: 3,
    shirt: 1,
    sleeves: 0,
    leg: 0,
    wide: 1,
    shoe: 0,
    tall: 4,
    slim: 0,
    glasses: 0,
    jacket: 0,
    acc: 0,
  };
const at = (k, v) => {
  const n = LOOK[k][1].length;
  return Number.isInteger(v) && v >= 0 && v < n ? v : START[k];
};
export const pick = (me, k) => at(k, me?.[k]);
// one small number for each, in the order of KEYS, for sending to other players
export const pack = (me) => KEYS.map((k) => pick(me, k)),
  unpack = (a) => Object.fromEntries(KEYS.map((k, i) => [k, at(k, Array.isArray(a) ? a[i] : null)]));
export const person = (me, o = {}) =>
  makePerson({
    ...Object.fromEntries(KEYS.map((k) => [k, LOOK[k][1][pick(me, k)][1]])),
    pose: 'stand',
    name: '',
    ...o,
  });
export const clean = (s) =>
  String(s ?? '')
    .replace(/[^\p{L}\p{N} _.\-!?]/gu, '')
    .trim()
    .slice(0, 14);
