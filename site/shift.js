// Helping out at Mr. Sato's for as long as you like. Cars turn up when they turn up, each one wants something else, and nobody minds if you walk off.
import { makeCar, TYPES, RIMCOL } from './cars.js';
import { makePerson, extra } from './people.js';
import { PARTS } from './parts.js';
import { PUMP, BAY } from './lotworld.js';
import { yen } from './save.js';
const X = PUMP[0] + 2.6,
  Z = PUMP[1],
  ROAD = 23.2;
// the way in off the street, and the way out round the end of the pump: [x, z] every half metre or so
const line = (a, b, n) =>
    Array.from({ length: n }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]),
  arc = (cx, cz, r, a0, a1, n) =>
    Array.from({ length: n }, (_, i) => {
      const a = a0 + ((a1 - a0) * i) / n;
      return [cx + Math.cos(a) * r, cz + Math.sin(a) * r];
    }),
  PI = Math.PI;
const IN = [
  ...line([78, ROAD], [X + 5, ROAD], 90),
  ...arc(X + 5, ROAD + 5, 5, -PI / 2, -PI, 16),
  ...line([X, ROAD + 5], [X, Z], 10),
  [X, Z],
];
const OUT = [
  ...line([X, Z], [X, Z + 4.6], 8),
  ...arc(X - 2.7, Z + 4.6, 2.7, 0, PI, 18),
  ...line([X - 5.4, Z + 4.6], [X - 5.4, ROAD + 4], 24),
  ...arc(X - 9.4, ROAD + 4, 4, 0, -PI / 2, 14),
  ...line([X - 9.4, ROAD], [-130, ROAD], 120),
];
const J = (jp, en) => `${jp}\n"${en}"`;
// who drives what, and whether they come in for wheels and parts. The second set of wheels is what goes on
const WHO = [
  {
    car: 'taxi',
    col: 0,
    look: { hair: 'cap', cap: [0.05, 0.06, 0.12], top: [0.1, 0.12, 0.2], tall: 1.63 },
    chat: ['Quiet night. Just how I like it.', 'I had a guy ask to go to Osaka once. I said get the train.'],
  },
  {
    car: 'kei',
    col: 0,
    look: extra(2),
    chat: ["It's slow, but it fits everywhere.", "I've got tomatoes in the back. Do you want one?"],
  },
  {
    car: 'kb',
    col: 0,
    look: extra(8),
    chat: [
      "It's my mom's. Don't tell her I took it on the expressway.",
      'It only takes a little. That is why I love it.',
    ],
  },
  {
    car: 'wagon',
    col: 0,
    look: extra(5),
    chat: ["We're driving to the beach. The kids are asleep, finally.", 'Is that store across the street any good?'],
  },
  {
    car: 'wg',
    col: 0,
    look: extra(11),
    chat: ['I drove up from Sendai. Nice roads at night.', 'Good music on tonight, huh?'],
  },
  {
    car: 'slim',
    col: 0,
    look: extra(7),
    tune: 1,
    rim: { rim: 'mesh', deep: 0.11, rimCol: RIMCOL.gold },
    chat: ['I got it from my cousin. It leaks a bit.', "Is that your S-13? It's cool."],
  },
  {
    car: 'curvy',
    col: 1,
    look: extra(4),
    tune: 1,
    rim: { rim: 'five', deep: 0.1, rimCol: RIMCOL.white },
    chat: ['Yeah, it drinks a lot. Worth it, though.', 'Listen to it when I leave.'],
  },
  {
    car: 'sedan',
    col: 0,
    look: extra(13),
    tune: 1,
    rim: { rim: 'five', deep: 0.12, rimCol: RIMCOL.bronze },
    chat: ['Everybody said four doors was a bad idea.', 'Are you going to the docks later?'],
  },
  {
    car: 'rounds',
    col: 0,
    look: extra(10),
    tune: 1,
    rim: { rim: 'six', deep: 0.1, rimCol: RIMCOL.gold },
    chat: ["I've wanted one since I was a kid.", 'Sorry about the noise.'],
  },
];
const PLANS = [['gas'], ['gas', 'glass'], ['gas', 'air'], ['wash'], ['bulb'], ['check'], ['gas', 'check'], ['air']],
  TUNE = [['wheels'], ['part'], ['part'], ['wheels'], ['gas'], ['wash']];
const PAY = { gas: 800, glass: 300, air: 500, wash: 1200, bulb: 900, check: 700, wheels: 4000, part: 3500 };
const OFF = ['twin', 'seat', 'wheel', 'arms', 'brace', 'pipe', 'open', 'wing', 'brake', 'cooler']; // what might come off one of theirs
const pick = (a) => a[Math.floor(Math.random() * a.length)];
let q = null,
  guests,
  seen = [],
  wait,
  A;
export const shift = {
  on: false,
  floor: 0,
  oil: 0,
  made: 0,
  n: 0,
  get guest() {
    return q;
  },
  get waiting() {
    return !!q && q.st === 'wait';
  },
  get people() {
    return guests.map((g) => g.man);
  },
  build(w) {
    guests = WHO.map((k) => {
      const col = TYPES[k.car].cols[k.col],
        c = makeCar(k.car, col);
      c.k = k;
      c.stock = c.wheels.map(([m]) => m.geometry);
      if (k.rim) c.fresh = makeCar(k.car, col, false, k.rim).wheels.map(([m]) => m.geometry);
      c.g.visible = false;
      c.man = makePerson({
        smoke: 0,
        pose: 'pockets',
        name: 'Driver',
        ...k.look,
        ...(k.look.pose === 'smoke' ? { pose: 'pockets', smoke: 0 } : {}),
      });
      c.man.g.visible = false;
      w.add(c.g, c.man.g);
      return c;
    });
  },
  reset() {
    this.on = false;
    this.oil = this.floor = this.made = this.n = 0;
    seen = [];
    wait = 0;
    this.clear();
  },
  clear() {
    if (q) {
      q.g.visible = q.man.g.visible = false;
      q.snd?.stop();
      q.snd = null;
    }
    q = null;
  },
  begin(a) {
    A = a;
    this.reset();
    this.on = true;
    wait = 2.5;
  },
  stop() {
    this.on = false;
    this.oil = this.floor = 0;
    if (q && q.st === 'wait') this.away();
  },
  come(car, plan) {
    const S = A.S(),
      left = guests.filter((g) => !seen.includes(g.k.car));
    q = car ? guests.find((g) => g.k.car === car) : pick(left);
    seen = [...seen, q.k.car].slice(-5);
    const list = q.k.tune ? TUNE : PLANS;
    q.plan =
      plan || (this.n ? pick(list.filter((p) => p.join() !== this.last)) : q.k.tune ? ['part'] : ['gas', 'glass']);
    this.last = q.plan.join();
    this.n++;
    q.off = null;
    if (S.trunk.length < 5) {
      const free = (k) => !S.parts.includes(k) && !S.trunk.includes(k);
      if (q.plan[0] === 'wheels') q.off = free('deep') ? 'deep' : null;
      if (q.plan[0] === 'part') q.off = pick(OFF.filter(free)) || null;
    }
    if (q.plan[0] === 'part') q.job = q.off || pick(OFF);
    Object.assign(q, { st: 'in', i: 0, v: 9, x: IN[0][0], z: IN[0][1], h: -PI / 2, y: 0, wt: 0 });
    q.wheels.forEach(([m], i) => {
      m.geometry = q.stock[i];
      m.visible = true;
    });
    q.g.visible = true;
    q.man.g.visible = false;
    q.snd = A.G.audio?.car?.(q.t.snd || [60, 2, 'sawtooth']);
  },
  away() {
    q.st = 'out';
    q.i = 0;
    q.v = 0;
    q.man.g.visible = false;
    q.snd ||= A.G.audio?.car?.(q.t.snd || [60, 2, 'sawtooth']);
  },
  // one step of whoever is here. b is you: they stop and wait if you're in the way
  step(dt, b, live, busy, spin) {
    if (!q) {
      if (this.on && live && !busy && (wait -= dt) < 0) this.come();
      return;
    }
    if (q.st === 'in' || q.st === 'out') {
      const P = q.st === 'in' ? IN : OUT;
      let left = 0;
      for (let i = q.i; i < P.length - 1 && left < 14; i++)
        left += Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]);
      const fx = Math.sin(q.h),
        fz = -Math.cos(q.h),
        ax = b.x - q.x,
        az = b.z - q.z,
        on = ax * fx + az * fz,
        side = Math.abs(ax * fz - az * fx),
        block = on > 0 && on < 5.4 && side < 1.7;
      const road = Math.abs(q.z - ROAD) < 0.4,
        soon = q.st === 'in' && q.x < X + 16,
        want = block ? 0 : Math.min(road && !soon ? 10 : 3.6, q.st === 'in' ? 0.5 + left * 0.9 : 99);
      q.v += Math.max(-7 * dt, Math.min(2.6 * dt, want - q.v));
      if (block && q.v < 0.3) q.v = 0;
      if (block && on < 4.6 && live && !busy) {
        const e = ax * -fz + az * fx,
          m = (Math.abs(e) < 0.15 ? (q.x < X + 3 && fz > 0 ? -1 : 1) : Math.sign(e)) * 1.9 * dt;
        b.x += -fz * m;
        b.z += fx * m;
      }
      let go = q.v * dt;
      while (go > 0 && q.i < P.length - 1) {
        const n = P[q.i + 1],
          d = Math.hypot(n[0] - q.x, n[1] - q.z);
        if (d <= go) {
          q.x = n[0];
          q.z = n[1];
          q.i++;
          go -= d;
        } else {
          q.x += ((n[0] - q.x) / d) * go;
          q.z += ((n[1] - q.z) / d) * go;
          go = 0;
        }
      }
      const n = P[Math.min(P.length - 1, q.i + 3)];
      if (Math.hypot(n[0] - q.x, n[1] - q.z) > 0.2 && q.v > 0.05) {
        const a = Math.atan2(n[0] - q.x, -(n[1] - q.z));
        q.h += Math.atan2(Math.sin(a - q.h), Math.cos(a - q.h)) * Math.min(1, dt * 7);
      }
      spin(q, q.v, dt);
      q.snd?.set(Math.hypot(q.x - b.x, q.z - b.z), 0, q.v, 0.3);
      if (q.i >= P.length - 1) {
        if (q.st === 'out') {
          this.clear();
          wait = 5 + Math.random() * 9;
          if (this.on) {
            if (!this.oil && this.n % 3 === 2) {
              this.oil = 1;
              A.G.sub('Kenji', "There's another van on the lift. It needs oil, if you feel like it.", 4);
            } else if (!this.floor && this.n % 4 === 3) {
              this.floor = 1;
              A.mess();
            }
          }
          return;
        }
        q.st = 'wait';
        q.wt = 0;
        q.h = PI;
        q.v = 0;
        q.snd?.stop();
        q.snd = null;
        q.man.at(X + 3.0, Z - 1.9, -1.2, 'pockets');
        q.man.g.visible = true;
      }
    } else if (q.st === 'wait' && live && !busy) {
      q.wt += dt;
      if (q.wt > 90 && Math.hypot(b.x - q.x, b.z - q.z) > 9) {
        A.G.sub('Kenji', "I got that one, don't worry.", 3);
        this.away();
      }
    }
    q.g.position.set(q.x, q.y, q.z);
    q.g.rotation.y = -q.h;
  },
  serve() {
    const { speak, G } = A,
      c = q,
      ask = [],
      [p] = c.plan,
      litres = pick([15, 20, 25, 30]);
    c.litres = Math.random() < 0.45 ? 0 : litres;
    c.full = 18 + Math.random() * 16;
    c.st = 'busy';
    const say = (jp, en) => ask.push({ who: 'Driver', text: J(jp, en) });
    if (c.plan.includes('gas'))
      c.litres
        ? say(`レギュラー、${c.litres}リットル。`, `Regular, ${c.litres} liters.`)
        : say('満タンで。', 'Fill it up, please.');
    if (p === 'wash') say('洗車、お願いできる？', 'Could you give it a wash?');
    if (p === 'bulb') say('ライトが片方切れちゃって。', 'One of my headlights went out.');
    if (p === 'wheels') say('新しいホイール、付けてくれる？', 'I got new wheels! Could you put them on for me?');
    if (p === 'part') {
      const n = PARTS[c.job].name.toLowerCase();
      say(
        '部品の交換、頼める？',
        `I got a new part for it. Could you take the old ${n.replace(/^used /, '')} off and put this one on?`,
      );
    }
    if (c.plan.includes('air'))
      say('空気も見てくれる？', p === 'air' ? 'Could you check my tires?' : 'Could you check the tires too?');
    if (c.plan.includes('check'))
      say('オイルも見てもらえる？', p === 'check' ? 'Could you check the oil?' : 'And could you check the oil?');
    ask.at(-1).choices = [
      {
        text: 'Sure!',
        do: () => {
          c.todo = [...c.plan];
          if (p === 'wheels' || p === 'part')
            G.cut(() => {
              c.x = BAY[0];
              c.z = BAY[1];
              c.h = 0;
              c.y = 0.34;
              c.man.at(14.2, 38.4, 1.1, 'crossed');
              A.kenji(1);
              A.b.x = 15.0;
              A.b.z = 42.3;
              this.next();
            }, 0.6);
          else this.next();
        },
      },
      {
        text: 'Give me a minute',
        do: () => {
          c.st = 'wait';
          c.wt = 0;
        },
      },
    ];
    speak('Driver', ask);
  },
  next() {
    const c = q,
      j = c.todo.shift();
    if (!j) return this.paid();
    A.work({
      ...TASK[j](c),
      end: () => {
        c.busy = 0;
        this.next();
      },
      stop() {
        A.G.audio?.pour(0);
        c.wheels.forEach(([m]) => {
          m.visible = true;
        });
        if (c.y) A.G.cut(() => shift.home(), 0.4);
        c.st = 'wait';
        c.wt = 0;
      },
    });
  },
  home() {
    const c = q;
    Object.assign(c, { x: X, z: Z, h: PI, y: 0 });
    c.man.at(X + 3.0, Z - 1.9, -1.2, 'pockets');
    A.kenji(0);
    A.b.x = X + 4.4;
    A.b.z = Z - 0.6;
    A.b.h = -1.6;
  },
  paid() {
    const c = q,
      S = A.S(),
      sum = c.plan.reduce((s, k) => s + PAY[k], 0),
      bye = () => {
        this.made += sum;
        c.st = 'bye';
        A.after(0.6, () => {
          if (q === c) this.away();
        });
      },
      cash = () => {
        A.earn(sum);
        bye();
      },
      end = () => {
        const nice = { who: 'Driver', text: pick(c.k.chat) };
        if (c.off) {
          const n = PARTS[c.off].name.toLowerCase();
          A.speak('Driver', [
            nice,
            {
              who: 'Driver',
              text: `That's great, thanks! It's ${yen(sum)}, right? Or you can keep the old ${n.replace(/^used /, '')} if you want ${/wheels|arms/.test(n) ? 'them' : 'it'}.`,
              choices: [
                {
                  text: `Keep the old ${n.replace(/^used /, '')}`,
                  do: () => {
                    S.trunk.push(c.off);
                    A.G.store();
                    A.G.audio?.coin();
                    this.made -= sum;
                    bye();
                    A.after(1.4, () =>
                      A.G.sub(
                        'Kenji',
                        `${pick(['Nice score!', "Hey, that's a good one."])} Talk to me if you want to fit it on your car.`,
                        4,
                      ),
                    );
                  },
                },
                { text: `Take the money (${yen(sum)})`, do: cash },
              ],
            },
          ]);
        } else
          A.speak(
            'Driver',
            [
              nice,
              {
                who: 'Driver',
                text: J('ありがとう。', pick(['Thanks! Have a good night.', 'Thanks a lot!', 'Perfect, thank you!'])),
              },
            ],
            cash,
          );
      };
    if (c.y)
      A.G.cut(() => {
        this.home();
        A.after(0.3, end);
      }, 0.6);
    else end();
  },
};
const meter = (m) => A.G.meter(m),
  clunk = () => {
    A.G.audio?.clunk();
    A.G.rumble(0.5, 0.2, 90);
  },
  tap = (snd = 'ratchet') => {
    A.swing();
    A.G.audio?.[snd]?.();
    A.G.rumble(0.1, 0.3, 60);
  };
const TASK = {
  gas(c) {
    let v = 0;
    const w = c.litres;
    return {
      x: X - 1.45,
      z: Z - 1.6,
      look: [X - 0.4, Z - 1.2],
      pitch: -14,
      tool: 'nozzle',
      label: w ? `Hold to pump, stop at ${w} liters` : 'Hold to fill it up',
      run(dt, held) {
        if (held && !(!w && v >= c.full)) {
          v += dt * (w && v > w - 4 ? 3 : 7);
          A.G.audio?.pour(0.8, v / 40);
        } else A.G.audio?.pour(0);
        if (w)
          meter({
            label: `${v.toFixed(1)} liters`,
            v: v / (w * 1.25),
            lo: (w - 1) / (w * 1.25),
            hi: (w + 1.2) / (w * 1.25),
          });
        else meter({ label: `${v.toFixed(1)} liters`, v: v / c.full });
        if (w ? (!held && v >= w - 1) || v > w * 1.25 : v >= c.full) {
          A.G.audio?.pour(0);
          clunk();
          return true;
        }
        return false;
      },
    };
  },
  glass() {
    let n = 0;
    return {
      x: X,
      z: Z + 3.3,
      look: [X, Z],
      pitch: -8,
      tool: 'cloth',
      label: 'Wipe the glass',
      run(dt, held, hit) {
        meter({ label: 'Windshield', v: n / 5 });
        if (hit) {
          n++;
          tap('sweep');
        }
        return n >= 5;
      },
    };
  },
  air(c) {
    let k = 0,
      v = 0.15 + Math.random() * 0.3,
      hold = 0;
    const zs = [1.3, -1.3],
      at = (o) => {
        o.z = Z + zs[k];
        o.look = [X + 0.6, Z + zs[k]];
      };
    const o = {
      x: X + 2.3,
      pitch: -33,
      tool: 'nozzle',
      label: 'Hold for air, stop in the green',
      run(dt, held) {
        if (hold > 0) {
          hold -= dt;
          return hold <= 0 && k >= 2;
        }
        if (held) {
          v += dt * 0.34;
          A.G.audio?.pour(0.4, v);
        } else A.G.audio?.pour(0);
        if (v > 1) v = 0.55;
        meter({ label: k ? 'Back tire' : 'Front tire', v, lo: 0.66, hi: 0.86 });
        if (!held && v >= 0.66 && v <= 0.86) {
          clunk();
          A.G.audio?.pour(0);
          if (++k < 2) {
            v = 0.15 + Math.random() * 0.3;
            at(this);
            hold = 0.5;
          } else {
            hold = 0.3;
          }
        } else if (!held && v > 0.86) {
          v = 0.5;
          A.G.sub('Kenji', 'A bit too much. I let some out.', 2);
        }
        return false;
      },
    };
    at(o);
    return o;
  },
  wash() {
    const P = [
      [X, Z + 3.4],
      [X + 2.3, Z],
      [X, Z - 3.4],
    ];
    let k = 0,
      n = 0,
      v = 0;
    const o = {
      x: P[0][0],
      z: P[0][1],
      look: [X, Z],
      pitch: -12,
      tool: 'cloth',
      label: 'Scrub',
      run(dt, held, hit) {
        if (k < 3) {
          meter({ label: ['The front', 'The side', 'The back'][k], v: n / 4 });
          if (hit) {
            n++;
            tap('sweep');
          }
          if (n >= 4) {
            n = 0;
            k++;
            if (k < 3) [this.x, this.z] = P[k];
            else {
              this.tool = 'nozzle';
              this.label = 'Hold to rinse it off';
            }
          }
          return false;
        }
        if (held) {
          v += dt * 0.5;
          A.G.audio?.pour(1, 0.4);
        } else A.G.audio?.pour(0);
        meter({ label: 'Rinse', v });
        if (v >= 1) {
          A.G.audio?.pour(0);
          return true;
        }
        return false;
      },
    };
    return o;
  },
  bulb() {
    let n = 0;
    const L = ['Open the hood', 'Pull the old bulb out', 'Push the new one in', 'Close the hood'];
    return {
      x: X + 0.4,
      z: Z + 3.2,
      look: [X + 0.5, Z + 1.6],
      pitch: -16,
      tool: 'wrench',
      label: L[0],
      run(dt, held, hit) {
        meter({ label: 'Headlight', v: n / 4 });
        if (hit) {
          n++;
          n === 1 || n === 4 ? clunk() : tap();
          this.label = L[Math.min(3, n)];
        }
        return n >= 4;
      },
    };
  },
  check() {
    let n = 0,
      v = 0;
    const low = Math.random() < 0.6,
      L = ['Pull the dipstick', 'Wipe it off', 'Dip it again'];
    return {
      x: X,
      z: Z + 3.2,
      look: [X, Z + 1.6],
      pitch: -14,
      tool: 'cloth',
      label: L[0],
      run(dt, held, hit) {
        if (n < 3) {
          meter({ label: 'Oil', v: n / 3 });
          if (hit) {
            n++;
            tap('sweep');
            this.label = L[n] || '';
            if (n === 3) {
              if (!low) {
                A.G.sub('Kenji', "Looks good. It doesn't need any.", 2.5);
                return true;
              }
              A.G.sub('Kenji', "It's a bit low. Top it up.", 2.5);
              this.tool = 'oil';
              this.label = 'Hold to pour, stop at the mark';
              v = 0.3;
            }
          }
          return false;
        }
        if (held) {
          v += dt * 0.26;
          A.G.audio?.pour(1, v);
        } else A.G.audio?.pour(0);
        meter({ label: 'Oil', v, lo: 0.7, hi: 0.88 });
        if (v > 1) v = 0.6;
        return !held && v >= 0.7 && v <= 0.88;
      },
    };
  },
  wheels(c) {
    let k = 0,
      st = 0,
      n = 0,
      v = 0;
    const ids = [1, 3],
      zz = [-1.3, 1.3],
      at = (o) => {
        o.z = BAY[1] + zz[k] + 0.1;
        o.look = [BAY[0], BAY[1] + zz[k]];
      };
    const o = {
      x: 14.9,
      pitch: -33,
      tool: 'wrench',
      label: 'Loosen the nuts',
      run(dt, held, hit) {
        const w = c.wheels[ids[k]][0],
          name = k ? 'Back wheel' : 'Front wheel';
        if (st === 0) {
          meter({ label: name, v: n / 4 });
          if (hit) {
            n++;
            tap();
            if (n >= 4) {
              st = 1;
              this.label = 'Pull the old wheel off';
            }
          }
        } else if (st === 1) {
          meter({ label: name, v: 1 });
          if (hit) {
            w.visible = false;
            clunk();
            st = 2;
            this.label = 'Put the new one on';
          }
        } else if (st === 2) {
          if (hit) {
            w.geometry = c.fresh[ids[k]];
            w.visible = true;
            clunk();
            st = 3;
            v = 0;
            this.label = 'Hold to tighten, let go in the green';
          }
        } else {
          if (held) {
            v += dt * 0.5;
            if (Math.floor(v * 12) !== Math.floor((v - dt * 0.5) * 12)) tap();
          }
          meter({ label: name, v, lo: 0.62, hi: 0.88 });
          if (v > 1) {
            v = 0;
            A.G.sub('Kenji', 'Too tight. Back it off and try again.', 2);
          }
          if (!held && v >= 0.62 && v <= 0.88) {
            clunk();
            k++;
            if (k > 1) {
              for (const i of [0, 2]) c.wheels[i][0].geometry = c.fresh[i];
              A.G.sub('Kenji', 'I did the other side. Looks good!', 2.5);
              return true;
            }
            st = n = 0;
            this.label = 'Loosen the nuts';
            at(this);
          } else if (!held && v > 0) v = Math.max(0, v - dt * 0.3);
        }
        return false;
      },
    };
    at(o);
    A.G.sub('Kenji', "I'll do the other side.", 2.5);
    return o;
  },
  part(c) {
    let st = 0,
      n = 0,
      v = 0;
    const name = PARTS[c.job].name;
    return {
      x: 15.35,
      z: 41.9,
      look: [16.9, 42.0],
      pitch: -14,
      tool: 'wrench',
      label: 'Undo the bolts',
      run(dt, held, hit) {
        if (st === 0) {
          meter({ label: `Old: ${name}`, v: n / 4 });
          if (hit) {
            n++;
            tap();
            if (n >= 4) {
              st = 1;
              clunk();
              this.label = 'Hold to bolt the new one in, let go in the green';
              n = 0;
              A.G.sub('Kenji', 'Got it. Hand me the new one.', 2);
            }
          }
          return false;
        }
        if (held) {
          v += dt * 0.55;
          if (Math.floor(v * 12) !== Math.floor((v - dt * 0.55) * 12)) tap();
        }
        meter({ label: `New one, bolt ${n + 1} of 2`, v, lo: 0.6, hi: 0.88 });
        if (v > 1) {
          v = 0;
          A.G.sub('Kenji', 'Too tight. Try again.', 2);
        }
        if (!held && v >= 0.6 && v <= 0.88) {
          clunk();
          v = 0;
          n++;
        }
        return n >= 2;
      },
    };
  },
};
