// The festival ground up at the shrine. What is on depends on the season: blossom viewing, a summer matsuri,
// maples lit up at night, or the first visit of the New Year. Nothing to win, nothing to finish.
import { fir, leaves } from './green.js';

const NAME = {
  spring: ['花見', 'Blossom viewing at the shrine'],
  summer: ['夏祭り', 'Summer festival at the shrine'],
  fall: ['紅葉', 'Maples lit up at the shrine'],
  winter: ['初詣', 'New Year at the shrine'],
};
// what the stalls sell: [sign, English, button, price, what happens]
const STALLS = {
  spring: [
    ['だんご', 'DANGO', 'Buy dango', 150, 'Three colours on a stick, a petal stuck to the pink one.'],
    ['弁当', 'BENTO', 'Buy a bento', 500, 'You eat it on the blue sheet with your shoes off.'],
    ['さくら茶', 'BLOSSOM TEA', 'Buy blossom tea', 200, 'A salted blossom opens up in the cup.'],
    ['たこ焼き', 'TAKOYAKI', 'Buy takoyaki', 400, 'Too hot. Eaten anyway.'],
  ],
  summer: [
    ['かき氷', 'SHAVED ICE', 'Buy shaved ice', 250, 'Blue syrup. Your tongue matches.'],
    ['焼きそば', 'YAKISOBA', 'Buy yakisoba', 450, 'In a plastic tray with a rubber band round it.'],
    ['金魚すくい', 'GOLDFISH', 'Try the goldfish scoop', 200, 'goldfish'],
    ['射的', 'CORK GUN', 'Try the cork gun', 300, 'cork'],
  ],
  fall: [
    ['焼きいも', 'SWEET POTATO', 'Buy a sweet potato', 300, 'Out of the hot stones, split open and steaming.'],
    ['甘栗', 'CHESTNUTS', 'Buy chestnuts', 350, 'You get half the shells off and give up on the rest.'],
    ['甘酒', 'AMAZAKE', 'Buy amazake', 200, 'Sweet, thick and warm. No kick to it.'],
    ['焼きとうもろこし', 'GRILLED CORN', 'Buy grilled corn', 350, 'Soy sauce, a little burnt, perfect.'],
  ],
  winter: [
    ['甘酒', 'AMAZAKE', 'Buy amazake', 200, 'Sweet and hot. Your fingers come back.'],
    ['年越しそば', 'NEW YEAR NOODLES', 'Buy noodles', 400, 'Long noodles for a long year.'],
    ['お守り', 'CHARMS', 'Buy a road safety charm', 800, 'A little red charm. It goes on the mirror, everyone agrees.'],
    ['たい焼き', 'TAIYAKI', 'Buy taiyaki', 150, 'Tail first. There is an argument about it.'],
  ],
};
const TALK = {
  spring: [
    'Get there early for a good spot. We did not. This is a fine spot.',
    'A petal landed in my drink. That is supposed to be lucky.',
    'Next week they will all be gone. So, tonight.',
  ],
  summer: [
    'The fireworks start when they start. Nobody knows. Sit anywhere.',
    'I have had three shaved ices and I cannot feel my face.',
    'My grandmother tied this yukata. I am not allowed to sit down.',
  ],
  fall: [
    'They light the maples from underneath. It is cheating and I love it.',
    'Finally cool enough to stand next to an engine.',
    'Eat something hot, then walk up to the shrine. That is the order.',
  ],
  winter: [
    'あけましておめでとう。 Happy New Year, you and your car.',
    'The queue for the bell is the best part. Everybody is half asleep.',
    'I drew bad luck, tied it to the fence, and drew again. Good luck now.',
  ],
};
const LUCK = ['大吉, great luck.', '中吉, fair luck.', '小吉, small luck.', '吉, good luck.', '末吉, luck later on.'];
const WISH = [
  'You ring the bell, clap twice and wish for dry roads.',
  'You ring the bell and wish for everybody to get home all right.',
  'You ring the bell and wish for cheap tyres.',
  'You ring the bell and forget what you were going to wish. Still counts.',
];

export function festival(season, h) {
  const { stall, lantern, bulbs, sign, ground, C, say, eat, S, G, yard } = h;
  return {
    title: NAME[season],
    road: 1,
    car: [-9, 8, 1.3],
    start: [-5, 6, 0.55],
    amb: [0.085, 0.072, 0.08],
    fireworks: season === 'summer' ? 1 : 0,
    build(k) {
      yard(k);
      const q = k.q,
        stone = [0.3, 0.29, 0.27],
        red = [0.6, 0.07, 0.03],
        wood = [0.2, 0.11, 0.05];
      // the stone path up to the shrine, the gate over it
      ground(
        k,
        -2,
        2,
        -13,
        6,
        stone.map((v) => v * 0.55),
        1.3,
      );
      for (const x of [-2.3, 2.3]) {
        q.box(x, 2.1, 2, 0.34, 4.2, 0.34, red);
        k.solid(x - 0.2, x + 0.2, 1.8, 2.2);
      }
      q.box(0, 4.35, 2, 6.2, 0.3, 0.45, red);
      q.box(0, 4.55, 2, 6.5, 0.14, 0.55, C.dark);
      q.box(0, 3.6, 2, 4.9, 0.18, 0.24, red);
      // the shrine, up two steps, with its rope bell and coin box
      q.box(0, 0.15, -15.5, 8, 0.3, 4.4, stone);
      q.box(0, 1.9, -16.4, 6, 3.2, 2.4, wood);
      q.box(0, 3.75, -15.8, 8.4, 0.35, 4.6, [0.05, 0.1, 0.08]);
      q.box(0, 4.2, -16.1, 6, 0.55, 3, [0.05, 0.1, 0.08]);
      q.box(0, 1.5, -15.18, 2.2, 2.2, 0.04, [1.0, 0.72, 0.36], 0.55);
      for (const x of [-2.4, 2.4]) q.box(x, 1.9, -14.2, 0.24, 3.2, 0.24, red);
      q.box(0, 2.3, -14.3, 0.07, 1.9, 0.07, [0.7, 0.6, 0.45], 0.12);
      q.box(0, 3.25, -14.3, 0.36, 0.3, 0.36, [0.85, 0.6, 0.12], 0.5);
      q.box(0, 0.65, -14.4, 1.3, 0.55, 0.7, wood);
      for (let i = 0; i < 9; i++) q.box(-0.56 + i * 0.14, 0.95, -14.4, 0.05, 0.04, 0.7, C.dark);
      k.solid(-3.2, 3.2, -18, -14);
      for (const x of [-3.4, 3.4]) lantern(k, x, 2.6, -14.0);
      k.L.push({ p: [0, 2.8, -12.8], c: [1.0, 0.7, 0.4], r: 6 });
      // lantern strings and four stalls
      for (const z of [-1.5, -7.5]) {
        bulbs(k, -9.5, -2.6, 3.3, z);
        bulbs(k, 2.6, 9.5, 3.3, z);
      }
      for (const x of [-2.6, 2.6]) for (let z = -11; z <= 0; z += 3.6) lantern(k, x, 1.5, z);
      STALLS[season].forEach(([jp, en, button, price, line], i) => {
        const x = i % 2 ? 6 : -6,
          z = i < 2 ? -3 : -9;
        stall(k, x, z, jp, en, i % 3 ? C.navy : C.red, 3.0);
        for (let n = 0; n < 8; n++)
          q.box(x - 1.2 + n * 0.34, 1.13, z + 0.1, 0.2, 0.14, 0.2, n % 2 ? [0.7, 0.35, 0.1] : [0.6, 0.55, 0.4], 0.12);
        k.man(3 + i * 2, x, z - 0.8, 3.14, 'stand', null);
        const act =
          line === 'goldfish' || line === 'cork'
            ? () => {
                if (S().cash < price) return G().sub('', `That's ¥${price}. Not tonight.`, 4);
                S().cash -= price;
                const win = Math.random() < 0.4;
                G().audio?.[win ? 'ding' : 'clunk']?.();
                G().store();
                G().sub(
                  '',
                  line === 'goldfish'
                    ? win
                      ? 'Got one. It goes home in a bag with a string.'
                      : 'The paper scoop breaks at once. The man gives you the look.'
                    : win
                      ? 'The cork knocks over a box of caramels. Yours now.'
                      : 'The cork sails wide. The prize does not even wobble.',
                  5,
                );
              }
            : eat('', price, line);
        k.spot(x, z + 1.2, `${button} (¥${price})`, act, 1.9);
      });
      // the trees are the point of spring and autumn
      const crown =
        season === 'spring'
          ? [
              [0.85, 0.42, 0.55],
              [0.95, 0.62, 0.7],
            ]
          : season === 'fall'
            ? [
                [0.6, 0.07, 0.02],
                [0.8, 0.32, 0.02],
              ]
            : null;
      for (const [i, [x, z]] of [
        [-12, -1],
        [12, -2],
        [-11, -8],
        [11.5, -9],
        [-7, -15],
        [7.5, -15.5],
        [-13, -13],
        [13, -13],
        [13, 5],
      ].entries()) {
        q.box(x, 1.2, z, 0.34, 2.4, 0.34, wood);
        k.solid(x - 0.3, x + 0.3, z - 0.3, z + 0.3);
        if (crown) {
          for (let n = 0; n < 4; n++)
            leaves(
              q,
              x + Math.cos(n * 1.7 + i) * 1.1,
              2.7 + (n % 2) * 0.7,
              z + Math.sin(n * 1.7 + i) * 0.9,
              1.3,
              crown[(n + i) % 2],
              n,
            );
          if (i % 2 === 0)
            k.L.push({ p: [x, 0.6, z + 1.2], c: season === 'spring' ? [1.0, 0.6, 0.7] : [1.3, 0.55, 0.2], r: 5 });
          for (let n = 0; n < 40; n++)
            q.box(
              x + Math.cos(n * 2.4) * (0.3 + (n % 8) * 0.3),
              0.015,
              z + Math.sin(n * 1.7) * (0.3 + (n % 7) * 0.3),
              0.1,
              0.01,
              0.08,
              crown[n % 2],
            );
        } else if (season === 'summer') fir(q, x, 0.6, z, 5, 1.6, [0.03, 0.08, 0.04], i, 3, 8);
        else
          for (let n = 0; n < 5; n++) {
            const a = n * 1.26 + i,
              tip = [x + Math.cos(a) * 1.4, 3.4 + (n % 3) * 0.4, z + Math.sin(a) * 1.0];
            q.beam([x, 2.0, z], tip, 0.09, wood);
            q.beam(
              [tip[0], tip[1] + 0.06, tip[2]],
              [(tip[0] + x) / 2, (tip[1] + 2) / 2 + 0.08, (tip[2] + z) / 2],
              0.07,
              [0.75, 0.78, 0.85],
            );
          }
      }
      if (season === 'spring')
        for (const [x, z] of [
          [-9, 1.5],
          [8.5, 0.5],
        ]) {
          q.box(x, 0.02, z, 3.2, 0.02, 2.4, [0.03, 0.12, 0.55], 0.12);
          for (let n = 0; n < 5; n++)
            q.box(x - 0.8 + n * 0.4, 0.1, z + (n % 2) * 0.3 - 0.2, 0.22, 0.14, 0.22, n % 2 ? C.white : C.red, 0.1);
          k.man(8 + Math.round(x > 0), x - 1.0, z - 0.6, 2.4, 'can', null);
        }
      if (season === 'winter') {
        // a brazier to stand round, and the rail where the bad fortunes get tied
        q.box(-8, 0.4, 2, 0.8, 0.8, 0.8, [0.1, 0.09, 0.09]);
        q.box(-8, 0.92, 2, 0.6, 0.3, 0.6, [1.0, 0.4, 0.05], 2.2);
        k.L.push({ p: [-8, 1.5, 2], c: [1.5, 0.7, 0.2], r: 5 });
        k.solid(-8.5, -7.5, 1.5, 2.5);
        k.spot(-8, 3.2, 'Warm your hands', () => G().sub('', 'Front warm, back frozen. You turn round.', 4), 1.7);
      }
      for (let i = 0; i < 26; i++)
        q.box(4.6 + i * 0.12, 1.1 - (i % 2) * 0.08, -12.6, 0.07, 0.24, 0.03, [0.85, 0.83, 0.75], 0.2);
      q.box(6.1, 1.25, -12.62, 3.3, 0.05, 0.05, wood);
      sign(k, 'おみくじ', 'FORTUNES ¥100', 6.1, 1.85, -12.6, 1.8, 0.5);
      let draws = 0;
      k.spot(
        6,
        -11.6,
        'Draw a fortune (¥100)',
        () => {
          if (S().cash < 100) return G().sub('', 'No hundred yen coin. Fortune waits.', 4);
          S().cash -= 100;
          G().store();
          G().audio?.coin?.();
          G().sub('', `You shake the box and get a slip: ${LUCK[(S().night + draws++) % LUCK.length]}`, 5);
        },
        1.8,
      );
      let wishes = 0;
      k.spot(
        0,
        -13.2,
        'Ring the bell',
        () => {
          G().audio?.ding?.();
          G().sub('', WISH[wishes++ % WISH.length], 5);
        },
        1.8,
      );
      [
        [2, -3.2, 3.8, 0.4, 'peace'],
        [5, 3.0, -5.5, -1.2, 'crossed'],
        [11, -1.0, -10, 0.2, 'pockets'],
      ].forEach(([who, x, z, face, pose], i) => {
        const name = ['Girl with a camera', 'Old man', 'Guy from the lot'][i];
        k.man(who, x, z, face, pose, name, () => say(name, TALK[season][i]));
      });
      for (const [who, x, z, face] of [
        [4, 3.8, -1, -1.9],
        [9, -3.6, -6.5, 1.5],
        [0, 1.2, -11.6, 0],
      ])
        k.man(who, x, z, face, 'stand', null);
    },
  };
}
