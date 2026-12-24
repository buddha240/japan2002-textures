// Old cars half under tarps beside people's houses. Ask nicely, buy if you like, keep it or ship it off from the
// export quay. Six of them, no clock, nobody else is looking. Every name is made up.
import { trim } from './houses.js';
import { GARAGE } from './parts.js';
import { TYPES, makeCar } from './cars.js';

// [id, owner, where, car type, paint, asking price, what a buyer overseas pays, the story, the house's walls and roof]
export const FINDS = [
  [
    'f1',
    'Mrs. Endo',
    'behind the rice shop',
    's1',
    1,
    4000,
    6500,
    'My son drove it to Osaka once and came back by train. Eight years ago, that was.',
    [0.55, 0.5, 0.4],
    [0.07, 0.09, 0.13],
  ],
  [
    'f2',
    'Old man Kubo',
    'up the orchard lane',
    'ktruck',
    0,
    3000,
    4800,
    'It hauled apples longer than you have been alive. My knees gave out before it did.',
    [0.3, 0.19, 0.1],
    [0.12, 0.05, 0.04],
  ],
  [
    'f3',
    'Mr. Suzuki',
    'by the shrine steps',
    'sd',
    2,
    7000,
    11000,
    'I washed it every Sunday until the grandchildren. Now I wash grandchildren.',
    [0.45, 0.46, 0.44],
    [0.05, 0.1, 0.08],
  ],
  [
    'f4',
    'The barber',
    'next to the barber pole',
    'kei',
    3,
    2500,
    4000,
    'Small car, small price. It smells a little of hair tonic.',
    [0.6, 0.56, 0.5],
    [0.1, 0.1, 0.11],
  ],
  [
    'f5',
    'Widow Hoshino',
    'at the end of the sea road',
    'gt',
    4,
    14000,
    23000,
    'He called it his other wife. I would like her out of the garden, please.',
    [0.22, 0.2, 0.18],
    [0.04, 0.05, 0.08],
  ],
  [
    'f6',
    'Nana’s uncle',
    'past the bus shelter',
    'wagon',
    5,
    5000,
    8200,
    'The roof leaked into the boot. The frogs were very happy.',
    [0.4, 0.42, 0.5],
    [0.14, 0.09, 0.04],
  ],
].map(([id, who, where, car, col, ask, pays, story, wall, roof]) => ({
  id,
  who,
  where,
  car,
  col,
  ask,
  pays,
  story,
  wall,
  roof,
}));

// where each one has got to: nothing, 'mine' or 'gone'
const stateOf = (s, id) => s.finds?.[id];
const set = (G, id, v) => {
  G.save.finds = { ...G.save.finds, [id]: v };
  G.store();
};
// the next one to go and look at
export const nextFind = (s) => {
  const left = FINDS.filter((f) => !stateOf(s, f.id));
  return `find_${(left.length ? left[(s.night || 0) % left.length] : FINDS[0]).id}`;
};
const name = (type) =>
  GARAGE[type]?.name ||
  { s1: 'old coupe', ktruck: 'kei truck', kei: 'little kei car', wagon: 'old wagon' }[type] ||
  'old car';

export function findPlace(f, h) {
  const { yard, sign, lantern, C, say, G, S } = h;
  return {
    title: ['掘り出し物', `${f.who}, ${f.where}`],
    road: 1,
    car: [-9, 7, 1.35],
    start: [-5, 5, 0.6],
    build(k) {
      yard(k);
      const q = k.q;
      q.turn(3.5, 0, -10, 0, (b) => {
        b.box(0, 1.4, 0, 8, 2.8, 5, f.wall);
        for (const m of [-1, 1])
          b.quad([-4.4, 2.78, m * 2.9], [4.4, 2.78, m * 2.9], [4.4, 4.38, 0], [-4.4, 4.38, 0], f.roof);
        for (const x of [-4, 4]) b.tri([x, 2.8, 2.5], [x, 2.8, -2.5], [x, 4.3, 0], f.wall);
        trim(b, {
          w: 8,
          d: 5,
          y: 2.8,
          rise: 1.6,
          e: 0.4,
          tile: f.roof,
          col: f.wall,
          win: [
            [-2.4, 1.5, 1.4, 1.1, 1],
            [2.4, 1.5, 1.4, 1.1, 0],
          ],
          door: 0,
          jp: 1,
          bush: 3,
        });
        b.box(0, 1.1, 2.53, 0.9, 2.2, 0.04, [0.9, 0.62, 0.3], 0.5);
      });
      k.solid(-0.6, 7.6, -13, -7.2);
      lantern(k, 2.6, 2.2, -7.2);
      k.L.push({ p: [3.5, 2.6, -6.5], c: [1.0, 0.7, 0.42], r: 6 }, { p: [-3.5, 3.2, -3], c: [0.55, 0.6, 0.75], r: 7 });
      // the car, nose out, with a tarp thrown over the back of it
      const x = -4,
        z = -7,
        car = makeCar(f.car, TYPES[f.car].cols[f.col % TYPES[f.car].cols.length], false);
      car.g.position.set(x, 0, z);
      car.g.rotation.y = Math.PI;
      const cover = h.group(),
        tarp = h.batch(),
        blue = [0.04, 0.14, 0.45];
      tarp.box(x, 1.36, z - 1.0, 1.9, 0.1, 2.2, blue, 0.06);
      for (const m of [-1, 1])
        tarp.box(
          x + m * 0.98,
          0.95,
          z - 1.1,
          0.05,
          0.85,
          2.3,
          blue.map((v) => v * 0.8),
          0.05,
        );
      tarp.box(
        x,
        0.95,
        z - 2.3,
        1.95,
        0.85,
        0.06,
        blue.map((v) => v * 0.7),
        0.05,
      );
      for (const [dx, dz] of [
        [0.4, -0.3],
        [-0.5, -1.5],
      ])
        tarp.box(x + dx, 1.48, z + dz, 0.25, 0.14, 0.25, [0.3, 0.28, 0.25]);
      cover.add(tarp.mesh(h.litMat()));
      k.W.add(car.g, cover);
      // weeds round the wheels
      for (let i = 0; i < 40; i++)
        q.box(
          x + Math.cos(i * 2.4) * (1.1 + (i % 4) * 0.2),
          0.12,
          z + Math.sin(i * 1.7) * 2.5,
          0.07,
          0.24 + (i % 3) * 0.07,
          0.07,
          [0.06, 0.13, 0.04],
        );
      const wall = [x - 1.0, x + 1.0, z - 2.3, z + 2.3];
      k.walls.push(wall);
      const sync = () => {
        const here = !stateOf(S(), f.id);
        car.g.visible = cover.visible = here;
      };
      sync();
      k.anim = sync;
      sign(k, '裏の車', 'ASK INSIDE', -1.2, 1.1, -7.4, 1.2, 0.34);
      const ask = () => {
        const s = S(),
          had = stateOf(s, f.id);
        if (had) return G().talk(say(f.who, 'The garden looks very big now. Thank you for taking it.'));
        G().talk([
          ...say(f.who, f.story),
          {
            who: f.who,
            text: `You want it? ¥${f.ask.toLocaleString('en-US')}, and you take it away.`,
            choices: [
              {
                text: `Buy it  ¥${f.ask.toLocaleString('en-US')}`,
                do: () => {
                  if (S().cash < f.ask)
                    return G().sub(f.who, 'Come back when you have it. It is not going anywhere.', 5);
                  S().cash -= f.ask;
                  set(G(), f.id, 'mine');
                  G().audio?.coin?.();
                  G().sub('', `Yours. A friend drags it to the export quay for you: the ${name(f.car)}.`, 6);
                },
              },
              { text: 'Just looking' },
            ],
          },
        ]);
      };
      k.man(f.id.charCodeAt(1) % 12, 0.8, -6.4, 2.6, 'crossed', null);
      k.spot(0.8, -5.4, `Ask ${f.who}`, ask, 2.0);
      k.spot(
        x + 1.9,
        z,
        'Look under the tarp',
        () =>
          G().sub(
            '',
            stateOf(S(), f.id)
              ? 'A square of yellow grass.'
              : `Dust, a parking sticker from 1996, and a very solid ${name(f.car)}.`,
            5,
          ),
        1.8,
      );
    },
  };
}

// the export quay: what you bought waits here beside the car carrier, and drives up her ramp
export function exportPlace(h) {
  const { ground, sign, C, G, S, say, hold } = h;
  return {
    title: ['輸出岸壁', 'The export quay, at the car carrier'],
    road: 1,
    car: [-11, 8, 1.3],
    start: [-6, 6, 0.55],
    build(k) {
      // bare quay, and the harbour all round behind the ship
      ground(k, -20, 24, -15.4, 14, [0.17, 0.17, 0.18], 4);
      ground(k, -60, 70, -70, -15.4, [0.015, 0.035, 0.07], 8);
      ground(k, -60, -20, -15.4, 40, [0.05, 0.07, 0.06], 8);
      ground(k, 24, 70, -15.4, 40, [0.05, 0.07, 0.06], 8);
      ground(k, -20, 24, 14, 40, [0.06, 0.06, 0.07], 8);
      const q = k.q,
        yellow = [0.75, 0.48, 0.03],
        hull = [0.05, 0.07, 0.14];
      // a car carrier along the back: a tall slab-sided ship with a door in her side and a ramp down to the quay
      const hi = [0.3, 0.33, 0.38],
        red = [0.4, 0.04, 0.02];
      // hull either side of the door, and over it
      for (const [x0, x1] of [
        [-17, -0.5],
        [4.5, 21],
      ])
        q.box((x0 + x1) / 2, 4.2, -19, x1 - x0, 8.4, 7, hi);
      q.box(2, 6.3, -19, 5, 4.2, 7, hi);
      q.box(2, 0.3, -19, 5, 0.6, 7, hull);
      q.box(2, 2.4, -22.4, 5, 3.6, 0.2, [0.16, 0.14, 0.1], 0.5); // the lit car deck inside
      for (const x of [0.4, 3.6]) q.box(x, 4.05, -18.5, 0.15, 0.1, 5, [1, 0.9, 0.7], 2.2);
      q.box(-8.75, 0.5, -15.45, 16.5, 1.0, 0.06, red);
      q.box(12.75, 0.5, -15.45, 16.5, 1.0, 0.06, red);
      q.box(2, 7.2, -15.45, 38, 0.9, 0.06, hull);
      // bridge up front, funnel aft, a row of small lights
      q.box(17, 9.6, -19, 7, 2.4, 6.5, [0.72, 0.72, 0.68]);
      q.box(17, 9.9, -15.7, 6.2, 0.7, 0.06, [1, 0.85, 0.55], 1.2);
      q.box(-12, 9.9, -20, 2.4, 3.0, 2.4, red);
      for (let x = -15; x < 20; x += 2.4)
        if (x < -1 || x > 5) q.box(x, 6.2, -15.45, 0.3, 0.3, 0.04, [1, 0.85, 0.55], 1.6);
      sign(k, '日豪汽船', 'RORO CAR CARRIER', -8, 4.6, -15.4, 7, 1.5, 0, '#e8e6de', '#122a5a', 'heavy');
      // the ramp: up from the quay into the door
      q.quad([0, 0.02, -9], [4, 0.02, -9], [4, 0.62, -15.5], [0, 0.62, -15.5], [0.2, 0.21, 0.23]);
      for (let i = 0; i < 9; i++) {
        const z = -9.5 - i * 0.68,
          y = 0.04 + ((-9 - z) / 6.5) * 0.6;
        q.box(2, y, z, 3.6, 0.03, 0.08, [0.4, 0.4, 0.42]);
      }
      for (const x of [0, 4]) {
        q.beam([x, 0.5, -9.2], [x, 1.15, -15.4], 0.09, yellow);
        for (let i = 0; i < 4; i++) q.beam([x, 0, -9.4 - i * 2], [x, 0.55 + i * 0.2, -9.4 - i * 2], 0.07, yellow);
      }
      k.solid(-17, 0, -23, -15.4);
      k.solid(4, 21, -23, -15.4);
      k.solid(0, 4, -23, -16.5);
      for (const x of [-9, 0, 9]) k.L.push({ p: [x, 8, -11], c: [0.75, 0.72, 0.65], r: 12 });
      for (const x of [-12, 12]) {
        q.box(x, 4, -10.5, 0.2, 8, 0.2, [0.3, 0.32, 0.34]);
        k.solid(x - 0.2, x + 0.2, -10.7, -10.3);
        k.lamp.push({ p: [x, 8, -10.5], c: [1.8, 1.7, 1.5], s: 4 });
      }
      for (let x = -12; x <= 12; x += 3) if (x < -1 || x > 5) q.box(x, 0.012, -9.5, 1.6, 0.012, 0.16, yellow, 0.1);
      sign(k, '輸出', 'EXPORT YARD', -12.5, 2.2, -9, 3.2, 0.8);
      // your cars, in a row
      const cars = FINDS.map((f, i) => {
        const c = makeCar(f.car, TYPES[f.car].cols[f.col % TYPES[f.car].cols.length], false);
        k.W.add(c.g);
        return { f, c, x: -7.5 + i * 3, z: -6 };
      });
      let lift = null;
      const place = () => {
        for (const v of cars) {
          v.c.g.visible = stateOf(S(), v.f.id) === 'mine' || lift?.v === v;
          if (lift?.v !== v) v.c.g.position.set(v.x, 0, v.z);
        }
      };
      place();
      // pulling up, you are asked what you came for
      const drift = () => hold(),
        ask = () =>
          G().talk([
            {
              who: 'Shipping clerk',
              text: 'Evening. Sending a car away, or taking yours aboard for a slide?',
              choices: [
                { text: 'Export a car', do: () => (k.later = desk) },
                { text: 'Drift inside the ship', do: drift },
                { text: 'Just looking' },
              ],
            },
          ]);
      // out of the row, up to the foot of the ramp, then drive aboard under her own power
      k.anim = (dt) => {
        place();
        // a moment after arriving, and after a choice has closed, so one box never eats the next
        const was = k.since || 0;
        k.since = was + dt;
        if (was < 0.8 && k.since >= 0.8) ask();
        else if (k.later && !G().busy) {
          const f = k.later;
          k.later = null;
          f();
        }
        if (!lift) return;
        lift.t += dt;
        const { v, path } = lift;
        let d = lift.t * lift.t < 4 ? (lift.t * lift.t * 3.2) / 4 : (lift.t - 1) * 3.2,
          i = 0;
        while (i < path.length - 2 && d > Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1])) {
          d -= Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]);
          i++;
        }
        const [ax, az] = path[i],
          [bx, bz] = path[i + 1],
          len = Math.hypot(bx - ax, bz - az),
          f = Math.min(1, d / len),
          x = ax + (bx - ax) * f,
          z = az + (bz - az) * f;
        v.c.g.position.set(x, Math.max(0, Math.min(1, (-9 - z) / 6.5)) * 0.6, z);
        // turn towards where it is going, a little at a time, and tip up on the ramp
        const want = -Math.atan2(bx - ax, -(bz - az)),
          now = v.c.g.rotation.y;
        v.c.g.rotation.y = now + Math.atan2(Math.sin(want - now), Math.cos(want - now)) * Math.min(1, dt * 4);
        v.c.g.rotation.x = z < -9.5 && z > -15.5 ? 0.092 : 0;
        if (i === path.length - 2 && f >= 1) {
          lift = null;
          v.c.g.rotation.set(0, 0, 0);
          set(G(), v.f.id, 'gone');
          G().audio?.hit?.(70, 0.3, 2.0, 'lowpass');
          G().sub('', 'Down in the car deck somebody straps it to the floor. Bon voyage.', 5);
        }
      };
      const desk = () => {
        if (lift) return;
        const s = S(),
          mine = cars.filter((v) => stateOf(s, v.f.id) === 'mine');
        if (!mine.length)
          return G().talk(
            say('Shipping clerk', 'Nothing of yours on the quay. Old cars hide in people’s gardens. Go and look.'),
          );
        G().talk([
          {
            who: 'Shipping clerk',
            text: 'Which one is leaving Japan? Or take one home, if you have the keys for it.',
            choices: [
              ...mine.flatMap((v) => [
                {
                  text: `Ship the ${name(v.f.car)}  ¥${v.f.pays.toLocaleString('en-US')}`,
                  do: () => {
                    lift = {
                      v,
                      t: 0,
                      path: [
                        [v.x, v.z],
                        [v.x, -7.5],
                        [2, -7.8],
                        [2, -10],
                        [2, -20.5],
                      ],
                    };
                    S().cash += v.f.pays;
                    G().store();
                    G().sub('', `Off it drives. A buyer in New Zealand wires ¥${v.f.pays.toLocaleString('en-US')}.`, 7);
                  },
                },
                ...(GARAGE[v.f.car] && v.f.car !== s.ride && !s.garage[v.f.car]
                  ? [
                      {
                        text: `Keep the ${name(v.f.car)}`,
                        do: () => {
                          S().garage[v.f.car] = { parts: [], damage: 0, col: v.f.col % TYPES[v.f.car].cols.length };
                          set(G(), v.f.id, 'gone');
                          G().sub('', 'It goes behind the shop with your others.', 6);
                        },
                      },
                    ]
                  : []),
              ]),
              { text: 'Not yet' },
            ],
          },
        ]);
      };
      k.man(8, -10, -6.5, 2.2, 'crossed', null);
      k.spot(-10, -5.2, 'Talk to the shipping clerk', ask, 2.2);
      k.spot(2, -10, 'Drive up the ramp', ask, 2.2);
      k.man(6, 6, -10, -2.6, 'can', 'Stevedore', () =>
        say('Stevedore', 'Five thousand cars on a ship like this. Park them a fist apart. Nobody breathes out.'),
      );
    },
  };
}
