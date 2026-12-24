// The parking lot, the store and the garage: where the night starts, where the money comes from, and where it ends up in the morning.
import { THREE, uni, Batch, litMat } from './common.js';
import { buildLot, LIFT, BAY, PUMP, STORE, SHOP } from './lotworld.js';
import { makeCar, ownCar, lookKey, TYPES, sidePic } from './cars.js';
import { cone } from './ride2.js';
import { named, makePerson, extra } from './people.js';
import { walk, face, isHeld } from './walk.js';
import { PARTS, GARAGE, swap, state, bill, exhaust } from './parts.js';
import { yen } from './save.js';
import { story } from './story.js';
import { warm } from './climate.js';
import { buildOdd, setOdd, chatFolk, newcomer, spare, squidPay, NEWBIE, VAN, PALLET } from './oddjobs.js';
import { clue } from './hunt.js';
import { trade, get, DISCS } from './discs.js';
import { meet as others } from './meet.js';
import { JOBS, ask } from './jobs.js';
import { price } from './fuel.js';
import { shift } from './shift.js';
import { GOODS, SHELF, MACHINE, CAPS, GIFT, MEH, icon, capIcon, GIFTS } from './goods.js';
import { busSign, busStop } from './watch.js';
import { rack, develop } from './extras.js';
import { photo } from './photo.js';
import { seasonal, storeCat } from './seasons.js';
let greet, cat;
import { season } from './climate.js';

const NAMES = ['Dex', 'Kenji', 'Mio', 'Tasha', 'Mr. Sato'],
  CAR = { Dex: 's1', Kenji: 's2', Mio: 's3', Tasha: 'tash' },
  PARK = { Dex: [-5.6, 7.4], Kenji: [2.8, 7.4], Mio: [8.4, 7.4], Tasha: [14, 7.4] },
  APRON = [17.4, 31.6],
  WALL = [15, -35.4];
const DIRT = [
    [6.0, 37.6],
    [10.9, 38.2],
    [15.0, 37.4],
    [19.0, 38.6],
    [13.2, 44.2],
  ],
  PAY = 8000,
  DOCKS = "Let's go to the docks! Hop in and follow us.";
let G,
  W,
  P,
  C,
  me,
  b,
  t,
  mode,
  task,
  spots,
  cur,
  lookAt,
  talkTo,
  hand,
  tool,
  swing,
  dirt,
  customer,
  driver,
  lifted,
  pass,
  leaving,
  fin,
  tipT,
  press,
  dawn,
  body,
  odd,
  solo,
  crew,
  crewKey;
let rev = -1,
  queue = [];
const after = (sec, f) => queue.push([sec, f]); // things that happen a moment later, on the game's own clock
const S = () => G.save,
  mf = {},
  M = () => G.mode === 'meet',
  F = () => (M() ? mf : G.save.flags); // the meetup never touches the story
const L = (who, ...text) => text.map((q) => ({ who, text: q }));

// ---- things you hold
function buildHand() {
  const g = new THREE.Group(),
    mat = litMat(undefined, 1.1),
    skin = [0.46, 0.31, 0.23],
    sl = [0.1, 0.1, 0.12],
    M = new THREE.Matrix4(),
    ball = new THREE.SphereGeometry(1, 10, 8),
    out = {};
  const make = (n, f) => {
    const q = new Batch();
    f(q);
    const m = q.mesh(mat);
    m.visible = false;
    g.add(m);
    out[n] = m;
  };
  const fist = (q, x, y, z) => {
    q.add(ball, M.makeScale(0.045, 0.05, 0.055).setPosition(x, y, z), skin);
    q.beam([x, y - 0.02, z + 0.03], [x + 0.16, y - 0.26, z + 0.34], 0.085, sl);
  };
  make('broom', (q) => {
    q.beam([0.3, -0.02, -0.55], [-0.02, -1.15, -1.25], 0.03, [0.42, 0.28, 0.12]);
    q.box(-0.03, -1.22, -1.28, 0.44, 0.17, 0.1, [0.42, 0.33, 0.1]);
    fist(q, 0.27, -0.12, -0.62);
    fist(q, 0.17, -0.46, -0.84);
  });
  make('wrench', (q) => {
    q.beam([0.24, -0.26, -0.5], [0.05, -0.1, -0.86], 0.028, [0.45, 0.45, 0.47]);
    q.add(new THREE.TorusGeometry(0.035, 0.014, 6, 10), M.makeTranslation(0.04, -0.09, -0.88), [0.5, 0.5, 0.52]);
    fist(q, 0.24, -0.26, -0.5);
  });
  make('oil', (q) => {
    q.box(0.13, -0.12, -0.7, 0.13, 0.26, 0.17, [0.5, 0.38, 0.04]);
    q.beam([0.07, -0.02, -0.76], [-0.05, -0.06, -0.86], 0.04, [0.08, 0.08, 0.08]);
    fist(q, 0.22, -0.16, -0.62);
  });
  make('nozzle', (q) => {
    q.beam([0.22, -0.24, -0.5], [0.1, -0.13, -0.8], 0.06, [0.5, 0.05, 0.03]);
    q.beam([0.1, -0.13, -0.8], [0.03, -0.2, -0.94], 0.026, [0.5, 0.5, 0.52]);
    q.beam([0.23, -0.26, -0.48], [0.5, -0.8, -0.5], 0.03, [0.03, 0.03, 0.03]);
    fist(q, 0.22, -0.25, -0.5);
  });
  make('cloth', (q) => {
    q.box(0.1, -0.08, -0.62, 0.22, 0.15, 0.03, [0.5, 0.5, 0.46]);
    fist(q, 0.12, -0.1, -0.58);
  });
  make('can', (q) => {
    q.add(
      new THREE.CylinderGeometry(0.031, 0.031, 0.12, 12),
      M.makeTranslation(0.24, -0.24, -0.52),
      [0.36, 0.18, 0.05],
    );
    fist(q, 0.27, -0.26, -0.5);
  });
  make('crate', (q) => {
    q.box(0, -0.34, -0.62, 0.6, 0.2, 0.4, [0.4, 0.29, 0.15]);
    q.box(0, -0.24, -0.62, 0.52, 0.03, 0.32, [0.55, 0.6, 0.66], 0.05);
    for (let i = 0; i < 3; i++)
      q.add(ball, M.makeScale(0.06, 0.035, 0.12).setPosition(-0.16 + i * 0.16, -0.22, -0.62), [0.62, 0.55, 0.52]);
    fist(q, 0.3, -0.36, -0.52);
    q.add(ball, M.makeScale(0.045, 0.05, 0.055).setPosition(-0.3, -0.36, -0.52), skin);
  });
  g.visible = false;
  return { g, out };
}

// ---- moving the story along
const goal = () => {
  const f = F(),
    n = ['Dex', 'Kenji', 'Mio', 'Tasha'].filter((q) => !S().met.includes(q));
  if (mode === 'dawn')
    return f.fixed || story.final
      ? 'Go sit on the sea wall behind the store and watch the sun come up'
      : 'Talk to Mr. Sato. He wants to look at the car';
  if (f.p === 0) return n.length ? `Say hello: ${n.join(', ')}` : '';
  if (f.p === 1) return 'Follow Dex across the street and look at the car';
  if (f.p === 2 && f.shift) {
    const w = [];
    if (!f.shift.sweep) w.push('sweep the floor');
    if (!f.shift.oil) w.push('change the oil');
    if (!f.shift.pump) w.push('serve the taxi');
    return w.length ? `Help in the shop: ${w.join(', ')}` : 'Tell Mr. Sato you are done';
  }
  if (shift.on && f.p === 5)
    return shift.waiting
      ? 'Somebody is at the pump. Go see what they need'
      : shift.guest?.st === 'busy'
        ? ''
        : shift.floor
          ? 'Sweep the floor, or wait for the next car'
          : shift.oil
            ? 'Change the oil on the lift, or wait for the next car'
            : 'Cars will come by when they come by. Leave whenever you want';
  if (f.p === 3) return `Pick one used part from the shelf at the back of the shop. You have ${yen(S().cash)}`;
  if (f.p === 4) return 'Talk to Kenji to fit your new part';
  if (M()) return '';
  if (f.p === 5 && story.goal()) return story.goal();
  if (f.p === 5)
    return S().night > 1
      ? [
          'Nowhere to be tonight. Get in your car when you want to go somewhere',
          'Full tank, no plan. Get in your car and drive',
          'Get in your car and drive wherever. Or stay and hang out',
          'Hang out as long as you like. Your car is in front of the shop',
        ][S().night % 4]
      : 'Get in your car, in front of the shop, to go to the docks';
  return '';
};
// the same, as a place to point at
const nearest = (list) =>
  list.sort((p, q) => Math.hypot(p[0] - b.x, p[1] - b.z) - Math.hypot(q[0] - b.x, q[1] - b.z))[0] || null;
const goalSpot = () => {
  const f = F(),
    of = (n) => (P[n] ? [P[n].x, P[n].z] : null),
    car = [me.x, me.z];
  if (M()) return null;
  if (mode === 'dawn') return f.fixed || story.final ? wallSpot() : of('Mr. Sato');
  if (f.p === 0) return nearest(['Dex', 'Kenji', 'Mio', 'Tasha'].filter((q) => !S().met.includes(q)).map(of));
  if (f.p === 1) return P.Dex.path.length ? of('Dex') : car;
  if (f.p === 2 && f.shift)
    return (
      nearest([
        ...(f.shift.sweep ? [] : dirt.filter((d) => !d.gone).map((d) => [d.x, d.z])),
        ...(f.shift.oil ? [] : [[LIFT[0], LIFT[1] - 0.6]]),
        ...(f.shift.pump ? [] : [[PUMP[0] + 1.6, PUMP[1]]]),
      ]) || of('Mr. Sato')
    );
  if (shift.on && f.p === 5)
    return shift.waiting
      ? [PUMP[0] + 5.6, PUMP[1] - 1.9]
      : shift.floor
        ? nearest(dirt.filter((d) => !d.gone).map((d) => [d.x, d.z]))
        : shift.oil
          ? [LIFT[0], LIFT[1] - 0.6]
          : null;
  if (f.p === 3) return [17.4, 45.6];
  if (f.p === 4) return of('Kenji');
  if (f.p !== 5) return null;
  const w = story.goal() && story.who();
  return w ? of(w) : car;
};
// the ways round: the gap in the railing by the street, and the side of the store. Points at the next turn, counts the whole walk
const wallSpot = () => [Math.max(10, Math.min(22, b.x)), WALL[1] - 1];
const far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]),
  route = (to) => {
    if (!to) return null;
    const me = [b.x, b.z],
      pts = [];
    let z = b.z,
      x = b.x;
    if (z > 14.6 !== to[1] > 14.6) {
      pts.push([-1.5, 14.6]);
      x = -1.5;
      z = 14;
    }
    if (to[1] < -26 && z > -26 && z < 14.6) {
      if (x < -9.5 && z < -14) pts.push([-12.5, -28]);
      else {
        if (z > 4 && x < 15.5) {
          pts.push([-1.5, 2.5]);
          x = -1.5;
          z = 2;
        }
        if (x < 16) pts.push([18.2, 0.5]);
        pts.push([19.5, -27]);
      }
    }
    const near = pts.findIndex((p) => far(p, me) > 2.2),
      way = near < 0 ? [to] : [...pts.slice(near), to];
    let d = 0;
    for (let i = 1; i < way.length; i++) d += far(way[i - 1], way[i]);
    return [way[0][0], way[0][1], d];
  };
// everybody goes and sits down, and says so
function toWall() {
  G.sub('Tasha', "Come on, the sun's almost up. Come sit on the sea wall with us. It's right behind the store.");
  [
    ['Tasha', 12.4],
    ['Dex', 13.6],
    ['Mio', 16.6],
    ['Kenji', 18],
  ].forEach(([n, x], i) =>
    P[n].go(
      [
        [-2 + i * 0.4, 27],
        [-2 + i * 0.4, 2.6],
        [18 + i * 0.4, 1],
        [19.5 + i * 0.5, -27],
        [x, -34.9],
      ],
      0,
      'can',
    ),
  );
}
const phase = (n) => {
  F().p = n;
  G.store();
  place();
};
function place() {
  // where everybody is, given how far the night has got
  const f = F(),
    at = (n, x, z, h, pose) => P[n].at(x, z, h, pose),
    shop = f.p >= 2 || mode === 'dawn';
  at('Dex', ...(shop ? [14.6, 30.2, 1.9] : [-3.6, 2.9, 0.3]), 'pockets');
  at('Kenji', ...(shop ? [13.4, 37.4, 0.2] : [1.0, 3.0, -0.2]), shop ? 'hips' : 'can');
  at('Mio', 6.7, 3.6, 0.2, 'crossed');
  at('Tasha', 12.3, 3.2, -0.3, 'hips');
  at('Mr. Sato', 11.0, 34.4, 0.1, 'smoke');
  if (mode === 'dawn') {
    at('Dex', 14.7, 29.6, 1.6, 'can');
    at('Tasha', 13.2, 28.6, 1.9, 'hips');
    at('Mio', 20.4, 29.4, -1.6, 'crossed');
    at('Mr. Sato', 15.0, 32.2, 1.5, 'smoke');
    at('Kenji', 19.9, 33.2, -1.7, 'hips');
  }
  if (mode === 'dawn' && story.final)
    WALLED.forEach(([n, x]) => at(n, x, -34.9, 0, n === 'Mr. Sato' ? 'smoke' : 'can'));
  me.x = APRON[0];
  me.z = APRON[1];
  me.h = 0;
  for (const n in PARK) {
    const c = C[n];
    [c.x, c.z] = PARK[n];
    c.h = 0;
  }
}
const WALLED = [
  ['Tasha', 12.4],
  ['Dex', 13.6],
  ['Mio', 16.6],
  ['Kenji', 18],
  ['Mr. Sato', 19.6],
];
const earn = (n) => {
    S().cash += n;
    G.store();
    G.audio?.coin();
  },
  spend = (n) => {
    if (S().cash < n) {
      G.sub('', `You have ${yen(S().cash)}. Not enough.`, 2.4);
      return false;
    }
    S().cash -= n;
    G.store();
    G.audio?.coin();
    return true;
  };
const speak = (who, lines, done) => {
  talkTo = who;
  G.talk(lines, () => {
    talkTo = null;
    done?.();
  });
};
const meet = (n) => {
  if (!S().met.includes(n)) {
    S().met.push(n);
    G.store();
  }
};

const HELLO = {
  Dex: () =>
    L(
      'Dex',
      "Go say hi to everybody. They've been excited about this all week.",
      "Half of us are from the base and half are from town. You'll like them.",
    ),
  Kenji: () => [
    ...L('Kenji', "Hey, you're exit13a from the message board! I'm ken13. It's so good to finally meet you!"),
    {
      who: 'Kenji',
      text: 'What do you drive back in New Jersey?',
      choices: [
        { text: "My mom's wagon", then: L('Kenji', "Wagons are cool! We'll find you something fun here.") },
        { text: 'Nothing yet', then: L('Kenji', "Really? Then let's find you a car!") },
        {
          text: 'I kind of lied about having a car',
          then: L('Kenji', "Ha! Don't worry, nobody cares. Let's find you one."),
        },
      ],
    },
  ],
  Tasha: () => [
    ...L(
      'Tasha',
      "You made it! I'm Tasha. The orange and gray one is mine.",
      "It's built out of like five different cars, but it's fast.",
    ),
    {
      who: 'Tasha',
      text: 'So are you more into drifting or drag racing?',
      choices: [
        { text: 'Drag racing', then: L('Tasha', 'Yes! Finally. Find me on the road outside the docks later.') },
        { text: 'Drifting', then: L('Tasha', "You'll get along with Mio, then. But try a race with me too.") },
        { text: "I've never done either", then: L('Tasha', "That's fine! You can try both tonight.") },
      ],
    },
  ],
  Mio: () => [
    ...L('Mio', "Hi, I'm Mio. You asked me a lot of questions on the board."),
    {
      who: 'Mio',
      text: 'Did you get to practice any of it?',
      choices: [
        {
          text: 'In a snowy parking lot',
          then: L('Mio', "That's a good way to learn. Come to the docks tonight and I'll show you more."),
        },
        { text: 'Not really', then: L('Mio', "That's okay. There's lots of room at the docks. I'll show you.") },
      ],
    },
  ],
};
const LATER = {
  Dex: () =>
    F().p < 2
      ? L('Dex', 'Go meet the others first. Then I want to show you something.')
      : F().p === 2
        ? L('Dex', "Take your time. We'll head to the docks when you're done.")
        : F().p < 5
          ? L('Dex', 'Grab whatever looks fun. You can always swap it later.')
          : L('Dex', DOCKS),
  Kenji: () =>
    F().p === 2
      ? L('Kenji', "Need help with the oil? The van's up on the lift.")
      : F().p === 3
        ? L('Kenji', 'The diff makes it easier to slide. The coilovers help it turn. The exhaust just sounds good.')
        : L('Kenji', "Are you ready? I can't wait to see you drive."),
  Tasha: () =>
    F().p >= 5
      ? L('Tasha', 'If you want to race, stop at the start line outside the docks.')
      : L('Tasha', "We're all going to the docks later. You're coming, right?"),
  Mio: () =>
    F().p >= 5
      ? L('Mio', "Turn in, pull the handbrake, then stay on the gas. You'll get it.")
      : L('Mio', "I'm just letting the car warm up."),
};
function chat(n) {
  if (n === 'Kenji' && ready()) return fit();
  const own = mode === 'night' && F().p === 5 && !M() ? story.ask(n, leave) : null;
  if (own) {
    if (n === 'Mr. Sato') own.at(-1).choices?.push({ text: 'Something else', do: () => after(0.05, sato) });
    return speak(n, own);
  }
  if (n === 'Mr. Sato') return sato();
  if (mode === 'dawn')
    return speak(
      n,
      {
        Dex: L('Dex', 'What a night. I have work in two hours, though.'),
        Kenji: L('Kenji', "I'm so tired. That was really fun."),
        Mio: L('Mio', 'You got a lot better tonight.'),
        Tasha: L('Tasha', 'Same time tomorrow?'),
      }[n],
    );
  if (S().met.includes(n)) return speak(n, later(n));
  speak(n, HELLO[n](), () => {
    meet(n);
    G.catchItem('lot');
    if (F().p === 0 && ['Dex', 'Kenji', 'Mio', 'Tasha'].every((q) => S().met.includes(q))) follow();
  });
}
function follow() {
  F().p = 1;
  G.store();
  G.sub('Dex', 'Hey Nick, come across the street with me. I want to show you something.');
  P.Dex.go(
    [
      [-2, 6],
      [-2, 15],
      [-1.4, 27.5],
      [12, 29.2],
      [14.6, 29.4],
    ],
    2.2,
    'pockets',
  );
  P.Kenji.go(
    [
      [0, 5],
      [-0.6, 15],
      [0, 28.4],
      [11, 31],
      [13.4, 37.4],
    ],
    0.2,
    'hips',
  );
}
function theCar() {
  P['Mr. Sato'].at(15.2, 32.6, 1.4, 'smoke');
  speak(
    'Dex',
    [
      ...L(
        'Dex',
        "It's a Sylvan S-13, same as mine. It's a bit rough, but it runs.",
        "This is Mr. Sato. It's his shop, and he's selling the car.",
      ),
      { who: 'Mr. Sato', text: '八万円。\n"Eighty thousand yen."' },
      ...L('Dex', "He knows you don't have that much. He said you can pay it off by helping out here."),
      {
        who: 'Mr. Sato',
        text: '店を手伝ってくれればいい。どうだ？\n"Just help me out around the shop. What do you say?"',
        choices: [
          { text: "It's a deal!", then: [{ who: 'Mr. Sato', text: 'よし、決まりだ。\n"Great. It\'s yours."' }] },
          {
            text: 'What if I break it?',
            then: [{ who: 'Mr. Sato', text: 'ここで直せばいい。\n"Then we\'ll fix it here."' }],
          },
        ],
      },
      ...L(
        'Kenji',
        "I work here too, so I'll help you. Tonight it's just the floor, an oil change and one taxi that needs gas.",
      ),
    ],
    () => {
      G.catchItem('mine0');
      F().shift = {};
      phase(2);
    },
  );
}
// the taxi at the pump and the dirt on the floor, wherever this shift has got to
function freshShift() {
  const f = F();
  customer.go = f.shift?.pump || (f.p > 2 && !f.shift) ? 2 : 0;
  customer.x = PUMP[0] + 2.6;
  customer.z = PUMP[1];
  customer.h = 0;
  customer.v = 0;
  dirt.forEach((d) => {
    d.n = 0;
    d.gone = !!f.shift?.sweep;
    d.m.visible = !d.gone;
    d.m.scale.setScalar(1);
  });
}
function sato() {
  const f = F(),
    s = S();
  if (mode === 'dawn') return morning();
  if (f.p === 2 && f.shift?.sweep && f.shift?.oil && f.shift?.pump)
    return speak(
      'Mr. Sato',
      [
        { who: 'Mr. Sato', text: 'おつかれさん。助かったよ。\n"Good work. Thanks for the help."' },
        { who: 'Mr. Sato', text: `はい、八千円。\n"Here\'s eight thousand yen."` },
        ...(s.night === 1
          ? L('Kenji', 'Nice! Now you can buy something for your car. The used parts are on the shelf in the back.')
          : []),
      ],
      () => {
        earn(PAY);
        G.catchItem('work');
        f.shift = null;
        f.worked = s.night;
        phase(s.night === 1 && !s.parts.length ? 3 : 5);
      },
    );
  if (f.p === 2)
    return speak('Mr. Sato', [
      {
        who: 'Mr. Sato',
        text: 'ゆっくりでいいよ。\n"Take your time."',
        ...(s.night > 1
          ? {
              choices: [
                { text: 'Okay', do: () => {} },
                {
                  text: "I'm done for tonight, sorry",
                  do: () =>
                    after(0.05, () => {
                      f.shift = null;
                      phase(5);
                      G.sub('Mr. Sato', '"No problem. Have fun."', 3);
                    }),
                },
              ],
            }
          : {}),
      },
    ]);
  if (f.p < 2) return speak('Mr. Sato', [{ who: 'Mr. Sato', text: 'いらっしゃい。\n"Welcome."' }]);
  const o = [];
  if (f.p === 5 && !M() && shift.on)
    o.push({
      text: "I'm done for tonight",
      do: () => {
        const n = shift.made;
        shift.stop();
        after(0.05, () =>
          speak('Mr. Sato', [
            {
              who: 'Mr. Sato',
              text: n
                ? `おつかれさん。\n"Thanks for the help. You made ${yen(n)} tonight."`
                : 'はいよ。\n"No problem. Have fun."',
            },
          ]),
        );
      },
    });
  if (f.p === 5 && !M() && !shift.on) o.push({ text: 'Help out for a while', do: work });
  if ((s.gas ?? 0.7) < 0.9)
    o.push({
      text: `Fill up the car (${yen(price(s))})`,
      off: s.cash < price(s),
      do: () => {
        if (spend(price(s))) {
          s.gas = 1;
          G.store();
          G.sub('Mr. Sato', '満タンだ。\n"All filled up."', 3);
        }
      },
    });
  if (s.damage > 0.05)
    o.push({
      text: `Fix the car (${yen(fee(s.damage))})`,
      off: s.cash < fee(s.damage),
      do: () => {
        if (spend(fee(s.damage))) {
          s.damage = 0;
          G.store();
          looks();
        }
      },
    });
  if (s.damage > 0.3)
    o.push({
      text: 'Beat it straight yourself (free)',
      do: () => {
        s.damage = 0.3;
        G.store();
        looks();
        G.sub('', 'You hammer the panels straight again. It looks okay.', 4);
      },
    });
  if (f.p === 5) {
    o.push({ text: 'What cars do you have?', do: () => after(0.05, yard) });
    if (!M())
      o.unshift({ text: 'Paint, wheels and stickers (free)', do: () => leave({ step: 18, o: { back: 4 } }, 1) });
  }
  o.push({ text: 'Nothing, thanks' });
  speak(
    'Mr. Sato',
    o.length > 1
      ? [{ who: 'Mr. Sato', text: 'どうした？\n"What do you need?"', choices: o }]
      : [{ who: 'Mr. Sato', text: '気をつけてな。\n"Drive safe."' }],
  );
}
// helping out, for as long as you feel like it: shift.js sends the cars, this lends it the lot's own things
function work() {
  shift.begin({
    G,
    S,
    b,
    after,
    earn: (n) => {
      earn(n);
    },
    speak: (who, lines, done) => {
      P.Driver = shift.guest?.man || driver;
      speak(who, lines, done);
    },
    work: (o) => {
      task = o;
    },
    swing: () => {
      swing = 1;
    },
    kenji: (on) => (on ? P.Kenji.at(18.9, 42.6, -1.75, 'work') : P.Kenji.at(13.4, 37.4, 0.2, 'hips')),
    mess,
  });
  mess();
  shift.floor = Math.random() < 0.5 ? 1 : 0;
  if (!shift.floor)
    dirt.forEach((d) => {
      d.gone = 1;
      d.m.visible = false;
    });
  shift.oil = shift.floor ? 0 : 1;
  G.sub('Mr. Sato', 'たすかるよ。\n"Thanks. Stay as long as you like, and go whenever you like."', 5);
}
function mess() {
  const keep = Math.floor(Math.random() * 5);
  dirt.forEach((d, i) => {
    d.n = 0;
    d.gone = i === keep || i === (keep + 2) % 5;
    d.m.visible = !d.gone;
    d.m.scale.setScalar(1);
  });
}
// the row of cars behind the shop. Some are for sale, and any you own live here
function yard() {
  const s = S(),
    owned = (id) => id === s.ride || !!s.garage[id] || id === 's0';
  G.shop({
    title: 'Behind the shop',
    sub: 'Every car keeps its own parts and its own dents.',
    wide: 1,
    items: () =>
      Object.keys(GARAGE).map((id) => {
        const c = GARAGE[id],
          mine = owned(id),
          now = id === s.ride,
          n = now ? s.parts.length : s.garage[id]?.parts.length || 0;
        return {
          name: `${c.name}, ${c.body}`,
          price: c.price,
          tag: now ? 'You are driving this one' : mine ? 'Yours. Take it tonight' : null,
          small: mine
            ? `${n} ${n === 1 ? 'part' : 'parts'} fitted, ${state(now ? s.damage : s.garage[id]?.damage || 0)}`
            : c.short,
          note: c.short,
          size: [380, 130],
          draw: (x, w, h) => sidePic(x, id, w, h, now ? s.col : s.garage[id]?.col || 0),
          off: now ? false : !mine && s.cash < c.price,
          act: () => {
            if (now) {
              if (id === 's0') return 'This is the one you are driving.';
              s.col = (s.col + 1) % TYPES[id].cols.length;
              if (s.look) s.look[0] = 0;
              G.store();
              refit(lot.world);
              return 'Painted. Pick it again for another color.';
            }
            if (!mine) {
              if (!spend(c.price)) return;
              s.garage[id] = { parts: [], damage: 0, col: 0 };
            }
            swap(s, id);
            s.trunk = s.trunk.slice(0, 5);
            G.store();
            refit(lot.world);
            looks();
            return mine ? `The ${c.name} it is.` : 'Mr. Sato hands you the keys.';
          },
        };
      }),
  });
}
function shelf() {
  const s = S(),
    f = F(),
    have = ['diff', 'coils', 'pipe'].filter((k) => !s.parts.includes(k) && !s.trunk.includes(k)),
    here = s.night === 1 ? have : have.filter((k, i) => (s.night * 5 + i * 3) % 4 !== 1);
  if (f.p < 3) {
    G.sub('', f.p < 2 ? 'Used parts for all kinds of cars.' : 'Finish the shift first, then pick a part.', 3);
    return;
  }
  if (f.p === 4) {
    G.sub('Kenji', "Let's fit the one you've got first.");
    return;
  }
  if (!here.length)
    return speak(
      'Kenji',
      L(
        'Kenji',
        have.length
          ? 'Nothing for your car today. Try again tomorrow.'
          : "You've already got everything he had for your car!",
      ),
    );
  speak('Kenji', [
    {
      who: 'Kenji',
      text: `What do you want? You have ${yen(s.cash)}.`,
      choices: [
        ...here.map((k) => ({
          text: `${PARTS[k].name} (${yen(PARTS[k].price)})`,
          off: s.cash < PARTS[k].price,
          then: [
            {
              who: 'Kenji',
              text: PARTS[k].short,
              choices: [
                {
                  text: 'Take it',
                  do: () => {
                    if (spend(PARTS[k].price)) {
                      if (f.p === 5) s.trunk.unshift(k);
                      else {
                        f.fit = k;
                        phase(4);
                      }
                      G.store();
                    }
                  },
                },
                { text: 'Look again', do: () => after(0.05, shelf) },
              ],
            },
          ],
        })),
        { text: 'Not now' },
      ],
    },
  ]);
}
// a part waiting to go on: the first one from the shelf, or whatever you brought back
const ready = () => (F().p === 4 && F().fit) || (F().p === 5 && mode === 'night' && S().trunk[0]) || null;
function fit() {
  const k = ready();
  G.cut(() => {
    [me.x, me.z] = BAY;
    P.Kenji.at(18.9, 42.6, -1.75, 'work');
    b.x = 15.0;
    b.z = 42.3;
    let n = 0,
      v = 0,
      was = false,
      wait = 0;
    G.sub(
      'Kenji',
      {
        diff: "This one's heavy. I'll hold it, you tighten the bolts.",
        coils: 'Four bolts on top. Tight, but not too tight.',
        pipe: "It hangs on four bolts. I'll hold it up for you.",
      }[PARTS[k].slot === 'exhaust' ? 'pipe' : k] || 'Just four bolts. Easy.',
    );
    task = {
      x: 15.35,
      z: 41.9,
      look: [16.9, 42.0],
      pitch: -14,
      tool: 'wrench',
      stay: 1,
      label: 'Hold to tighten, let go in the green',
      run(dt, held) {
        if (wait > 0) {
          wait -= dt;
          G.meter({ label: `Bolt ${Math.min(4, n + 1)} of 4`, v, lo: S().bag.gloves ? 0.56 : 0.62, hi: 0.86 });
          if (wait <= 0) v = 0;
          return n >= 4 && wait <= 0;
        }
        if (held) {
          v += dt * (0.42 + n * 0.06);
          if (Math.floor(v * 14) !== Math.floor((v - dt * 0.45) * 14)) {
            G.audio?.ratchet();
            G.rumble(0.1, 0.3, 60);
            swing = 1;
          }
        }
        if ((was && !held) || v >= 1) {
          if (v > 0.86) {
            G.sub('Kenji', ["That's too tight. Back it off and try again.", 'A little softer this time.'][n % 2], 2.2);
            v = 0;
            G.audio?.clunk();
          } else if (v >= (S().bag.gloves ? 0.56 : 0.62)) {
            n++;
            wait = 0.7;
            G.audio?.clunk();
            G.rumble(0.7, 0.2, 120);
            if (n < 4) G.sub('Kenji', ['Good!', 'Nice. Next one.', 'Last one.'][n - 1], 1.2);
          } else if (v > 0.1) G.sub('Kenji', "A little more, it's still loose.", 1.6);
        }
        was = held && v > 0;
        G.meter({ label: `Bolt ${Math.min(4, n + 1)} of 4`, v, lo: S().bag.gloves ? 0.56 : 0.62, hi: 0.86 });
        return false;
      },
      end() {
        const old = PARTS[k].slot && S().parts.find((q) => PARTS[q]?.slot === PARTS[k].slot);
        if (old) {
          const n = Math.round(PARTS[old].price / 300) * 100;
          S().parts = S().parts.filter((q) => q !== old);
          S().cash += n;
          after(2.4, () => G.sub('', `Mr. Sato buys the old part for ${yen(n)}.`, 4));
        }
        S().parts.push(k);
        if (PARTS[k].slot === 'exhaust')
          after(0.4, () => {
            rev = 0;
          });
        S().trunk = S().trunk.filter((q) => q !== k);
        F().fit = null;
        refit(lot.world);
        G.catchItem('part');
        G.store();
        G.cut(() => {
          phase(5);
          b.x = 15.4;
          b.z = 34.4;
          b.h = 0.6;
          P.Kenji.at(13.6, 32.6, 1.2, 'hips');
          looks();
          after(0.1, () =>
            speak('Kenji', [
              ...L(
                'Kenji',
                {
                  diff: "All done! It'll slide a lot easier now. Just stay on the gas.",
                  coils: "All done! It sits lower and it'll turn a lot better.",
                  pipe: 'Start it up! ... Oh, that sounds great!',
                  twin: 'Start it up! ... Nice and quiet. I like it.',
                  titan: 'Start it up! ... Wow, listen to that!',
                  open: "Start it up! ... Whoa, that's loud! I love it!",
                }[k] || PARTS[k].short,
              ),
              ...(S().night === 1 && S().parts.length === 1 ? L('Dex', DOCKS) : []),
            ]),
          );
        });
      },
    };
  }, 0.7);
}

// ---- the three jobs
function sweep(i) {
  const d = dirt[i];
  if (swing > 0.35) return;
  swing = 1;
  tool = 'broom';
  d.n++;
  G.audio?.sweep();
  d.m.scale.setScalar(Math.max(0.01, 1 - d.n / 3));
  if (d.n >= 3) {
    d.gone = 1;
    d.m.visible = false;
    const left = dirt.filter((q) => !q.gone).length;
    if (!left && shift.on) {
      shift.floor = 0;
      earn(1000);
      shift.made += 1000;
      after(0.5, () => {
        tool = null;
        G.sub('Mr. Sato', 'きれいになったな。\n"Nice and clean. Here, ¥1,000."', 3);
      });
    } else if (!left) {
      F().shift.sweep = 1;
      G.store();
      after(0.5, () => {
        tool = null;
        if (!F().knob) {
          F().knob = 1;
          speak(
            '',
            [
              { who: '', text: 'You find an old shift knob under the last pile of dirt.' },
              { who: 'Mr. Sato', text: 'お、そんなところに。やるよ。\n"Oh, there it is! You can keep it."' },
            ],
            () => G.catchItem('knob'),
          );
        }
      });
    } else if (left === 3 && !shift.on) G.sub('Kenji', "There's some under the bench too.");
  }
}
function oil() {
  let st = 0,
    v = 0,
    n = 0,
    wait = 0;
  const say = (x) => G.sub('Kenji', x);
  if (!shift.on || !shift.made) say('Take out the drain bolt first. Then the filter, then new oil.');
  task = {
    x: LIFT[0],
    z: LIFT[1] - 2.0,
    look: LIFT,
    pitch: 6,
    tool: 'wrench',
    label: 'Loosen the drain bolt',
    run(dt, held, hit) {
      if (st === 0) {
        G.meter({ label: 'Drain bolt', v: n / 5 });
        if (hit) {
          n++;
          swing = 1;
          G.audio?.ratchet();
          G.rumble(0.1, 0.4, 80);
          if (n >= 5) {
            st = 1;
            n = 0;
            this.label = '';
            this.tool = null;
            G.audio?.pour(1);
          }
        }
      } else if (st === 1) {
        v += dt / 6;
        G.audio?.pour(1 - v, v);
        G.meter({ label: 'Draining', v });
        if (v > 0.3 && !n) {
          n = 1;
          say("Wow, that's really black. This was overdue.");
        }
        if (v >= 1) {
          st = 2;
          v = n = 0;
          G.audio?.pour(0);
          this.tool = 'wrench';
          this.label = 'Twist the new filter on';
        }
      } else if (st === 2) {
        G.meter({ label: 'Filter', v: n / 4 });
        if (hit) {
          n++;
          swing = 1;
          G.audio?.ratchet();
          if (n >= 4) {
            st = 3;
            this.tool = 'oil';
            this.label = 'Hold to pour, stop at the mark';
          }
        }
      } else if (st === 3) {
        if (held) {
          v += dt * 0.24;
          G.audio?.pour(1, v);
        } else G.audio?.pour(0);
        G.meter({ label: 'New oil', v, lo: 0.74, hi: 0.88 });
        if (v > 1) {
          v = 0.6;
          G.audio?.pour(0);
          say("Whoa, too much! I'll drain a little. Try again.");
          wait = 0.8;
        }
        if (wait > 0) {
          wait -= dt;
          return false;
        }
        if (!held && v >= 0.74 && v <= 0.88) {
          G.audio?.clunk();
          return true;
        }
        if (!held && v > 0.88) {
          say("A little too much. I'll take some out.");
          v = 0.66;
        }
      }
      return false;
    },
    end() {
      G.audio?.pour(0);
      if (shift.on) {
        shift.oil = 0;
        earn(2500);
        shift.made += 2500;
        G.sub('Kenji', 'Perfect! That one pays ¥2,500.');
        return;
      }
      if (!F().shift) return;
      F().shift.oil = 1;
      G.store();
      G.sub('Kenji', "Perfect! That's the oil done.");
    },
    stop() {
      G.audio?.pour(0);
    },
  };
}
function pump() {
  const want = [20, 25, 30][S().night % 3];
  driver.g.visible = true;
  driver.at(PUMP[0] + 4.3, PUMP[1] - 0.4, -1.3, 'pockets');
  speak('Driver', [{ who: 'Driver', text: `レギュラー、${want}リットル。\n"Regular. ${want} liters."` }], () => {
    let v = 0,
      st = 0,
      n = 0;
    task = {
      x: PUMP[0] + 1.15,
      z: PUMP[1] + 3.1,
      look: [PUMP[0] + 2.4, PUMP[1] + 1.5],
      pitch: -12,
      tool: 'nozzle',
      label: `Hold to pump, stop at ${want} liters`,
      run(dt, held, hit) {
        if (st === 0) {
          if (held) {
            v += dt * (v > want - 5 ? 2.6 : 5.5);
            G.audio?.pour(0.8, v / 40);
          } else G.audio?.pour(0);
          G.meter({
            label: `${v.toFixed(1)} liters`,
            v: v / (want * 1.25),
            lo: (want - 1) / (want * 1.25),
            hi: (want + 1) / (want * 1.25),
          });
          if ((!held && v >= want - 1) || v > want * 1.25) {
            this.over = v > want + 1;
            st = 1;
            G.audio?.pour(0);
            G.audio?.clunk();
            this.x = PUMP[0] + 2.6;
            this.z = PUMP[1] - 3.3;
            this.look = [PUMP[0] + 2.6, PUMP[1]];
            this.pitch = -8;
            this.tool = 'cloth';
            this.label = 'Wipe the glass';
            G.sub(
              'Driver',
              this.over ? "That's a bit more than I asked for, but that's okay." : "That's perfect. Are you new here?",
            );
          }
        } else {
          G.meter({ label: 'Windshield', v: n / 6 });
          if (hit) {
            n++;
            swing = 1;
            G.audio?.sweep();
            if (n === 3)
              G.sub('Driver', 'I drive past the docks at night sometimes. There are always cars drifting down there.');
            if (n >= 6) return true;
          }
        }
        return false;
      },
      end() {
        F().shift.pump = 1;
        G.store();
        const tip = this.over ? 0 : 500;
        speak(
          'Driver',
          [{ who: 'Driver', text: tip ? 'Thanks a lot. Here, get yourself a coffee.' : 'Thanks. Have a good night.' }],
          () => {
            if (tip) earn(tip);
            customer.go = 1;
            driver.g.visible = false;
          },
        );
      },
      stop() {
        G.audio?.pour(0);
      },
    };
  });
}

// ---- the store
const drinkUp = (id) => {
  if (MACHINE.includes(id)) {
    G.hold = 14;
    tool = 'can';
    tipT = 14;
    G.catchItem('can');
  }
  G.sub('', GOODS[id][2], 4.5);
};
const keep = (id) => {
  const B = S().bag;
  B[id] = (B[id] || 0) + 1;
  G.store();
};
const goods = (list, pay) => () =>
  list.map((id) => {
    const [name, price, , use, hot] = GOODS[id],
      n = S().bag[id] || 0;
    return {
      name,
      price,
      small: [hot && 'Hot', n && `${n} in your bag`].filter(Boolean).join('. '),
      note: use || '',
      draw: icon(id),
      off: S().cash < price,
      act: () => {
        if (!spend(price)) return;
        keep(id);
        return pay(id);
      },
    };
  });
function counter() {
  speak('Clerk', [
    {
      who: 'Clerk',
      text: 'いらっしゃいませ。\n"Welcome."',
      choices: [
        {
          text: 'Shop',
          do: () =>
            after(0.05, () =>
              G.shop({
                title: 'Moonmart',
                sub: 'Everything goes in your bag. Eat it outside, or give it to somebody.',
                items: goods(SHELF, (id) => `${GOODS[id][0]}, in the bag.`),
                done: () => G.sub('Clerk', 'ありがとうございました。', 2),
              }),
            ),
        },
        ...eatChoice(),
        ...(photo.waiting()
          ? [
              {
                text: `Develop your film (${photo.waiting()}), ¥300`,
                do: () => {
                  const paid = spend(300);
                  G.sub('Clerk', `${develop(G)}${paid ? '' : ' Pay me next time.'}`, 4);
                },
              },
            ]
          : []),
        ...(!M() && F().p === 5 && S().night > 1
          ? [
              {
                text: 'Heard anything tonight?',
                then: L('Clerk', `Some of your friends were in here talking about a meet. ${clue(S(), 0)}`),
              },
            ]
          : []),
        { text: 'Just saying hi', then: L('Clerk', 'Hi! Have a good night.') },
      ],
    },
  ]);
}
const food = () => Object.keys(S().bag).filter((k) => S().bag[k] > 0 && GOODS[k]?.[2]),
  eatChoice = () =>
    food().length
      ? [
          {
            text: 'Eat something',
            do: () =>
              after(0.05, () =>
                bag('Your bag', 'What are you having?', (id) => {
                  G.closeShop(true);
                  drinkUp(id);
                }),
              ),
          },
        ]
      : [];
function bag(title, sub, pick, all) {
  const B = S().bag;
  G.shop({
    title,
    sub,
    items: () =>
      (all ? Object.keys(B).filter((k) => B[k] > 0) : food()).map((id) => ({
        name: GOODS[id][0],
        tag: `x${B[id]}`,
        small: '',
        draw: icon(id),
        act: () => {
          B[id]--;
          G.store();
          return pick(id);
        },
      })),
  });
}
function vending() {
  G.shop({
    title: 'Drink machines',
    sub: 'Red label is hot, all year round. If the four numbers match, the next one is free.',
    items: goods(MACHINE, (id) => {
      G.audio?.clunk();
      const f = F();
      f.cans = (f.cans || 0) + 1;
      if (f.cans % 7 === 3) {
        keep(id);
        G.audio?.ding();
        return `7 7 7 7! Another ${GOODS[id][0].toLowerCase()} drops for free. You look around for somebody to tell.`;
      }
      const temp = ['summer', 'spring'].includes(season(S())) && f.cans % 2 ? 'Ice cold' : 'Warm',
        regular =
          f.regular === S().night
            ? ''
            : ' The man in slippers nods at you. He buys the same can, hot in winter and cold in summer, every night.';
      f.regular = S().night;
      return `Clunk. ${temp} in your hand: ${GOODS[id][0].toLowerCase()}. The numbers say 7 7 7 ${1 + ((f.cans * 3) % 6)}.${regular}`;
    }),
    done: () => {
      if (food().some((k) => MACHINE.includes(k)))
        speak('', [
          {
            who: '',
            text: 'Open one now?',
            choices: [...eatChoice().map((c) => ({ ...c, text: 'Yes' })), { text: 'Keep them' }],
          },
        ]);
    },
  });
}
// whatever somebody left in the little flap
function coinReturn() {
  const f = F();
  if (f.coin === S().night) return G.sub('', 'Nothing more in there tonight.', 2.5);
  f.coin = S().night;
  const got = [0, 10, 10, 50, 0, 100][(S().night * 5) % 6];
  S().cash += got;
  G.store();
  if (got) G.audio?.coin?.();
  G.sub('', got ? `¥${got} somebody forgot. Today is your day.` : 'Just a bottle cap. Somebody’s idea of a joke.', 4);
}
function capsules() {
  const C2 = S().caps;
  let last = -1;
  G.shop({
    title: 'Capsule machine',
    sub: '¥200 a turn. Eight to collect. You never get to pick.',
    items: () => [
      {
        name: 'Turn the handle',
        price: 200,
        small: `${new Set(C2).size} of 8 found`,
        draw: capIcon(0, 0),
        off: S().cash < 200,
        act: () => {
          if (!spend(200)) return;
          let k = Math.floor(Math.random() * 8);
          if (k === 7 && Math.random() < 0.6) k = 2;
          if (k === last || (C2.includes(k) && Math.random() < 0.4)) k = Math.floor(Math.random() * 8);
          last = k;
          const had = C2.includes(k);
          C2.push(k);
          G.store();
          G.audio?.clunk();
          if (new Set(C2).size === 8) G.catchItem('caps');
          return had ? `${CAPS[k][0]}. Again. You have ${C2.filter((q) => q === k).length}.` : `${CAPS[k][0]}!`;
        },
      },
      ...CAPS.map(([n], i) => {
        const q = C2.filter((x) => x === i).length;
        return {
          name: q ? n : '???',
          tag: q > 1 ? `x${q}` : '',
          small: '',
          draw: capIcon(i, q),
          off: !q,
          why: "You don't have this one yet.",
          act: () => (q > 1 ? 'You could trade one, if anybody else was buying these.' : 'It sits in your palm.'),
        };
      }),
    ],
  });
}
function give(n) {
  bag(
    `Something for ${n}`,
    'What do you hand over?',
    (id) => {
      G.closeShop(true);
      const [want, line] = GIFT[n],
        s = S();
      if (id !== want || s.perks.includes(n)) {
        speak(
          n,
          L(
            n,
            GIFTS.includes(id)
              ? `${GOODS[id][0]}? I'm keeping this. Thank you!`
              : id === want
                ? "Oh, thank you! You didn't have to."
                : MEH[n],
          ),
        );
        return;
      }
      s.perks.push(n);
      G.store();
      speak(n, L(n, line), () => {
        if (n === 'Dex') {
          earn(2000);
          G.sub('', 'Dex gave you ¥2,000.');
        }
        if (n === 'Kenji') {
          s.damage = Math.max(0, s.damage - 0.3);
          G.sub('', 'Kenji knocked some dents out of your car.');
        }
        if (n === 'Mio') G.sub('', 'You can hold a little more angle now.');
        if (n === 'Tasha') G.sub('', 'You leave the line a little harder now.');
        if (n === 'Mr. Sato') G.sub('', 'Mr. Sato takes ten percent off repairs from now on.');
        G.store();
      });
    },
    true,
  );
}
const gifts = () => Object.values(S().bag).some((v) => v > 0);
const later = (n) => {
  const s = S(),
    sp = F().p === 5 && !M() && mode === 'night' ? spare(s, n) : null;
  if (sp)
    return [
      ...L(
        n,
        {
          Kenji: `I found a spare part at home: ${sp.name.toLowerCase()}. I don't need it anymore.`,
          Tasha: `I was cleaning out the shed and found this: ${sp.name.toLowerCase()}. It should fit your car.`,
          Mio: `I have a spare part here: ${sp.name.toLowerCase()}. It still works fine.`,
          Dex: `I've had this in my room for a year: ${sp.name.toLowerCase()}. I'm never going to use it.`,
        }[n],
      ),
      {
        who: n,
        text: 'Do you want it?',
        choices: [
          {
            text: 'Yes. Thank you',
            do: () => {
              s.spare = s.night;
              s.trunk.push(sp.k);
              G.store();
              G.sub('', `${sp.name}, in your trunk. Kenji can fit it.`, 4);
            },
          },
          { text: 'Keep it for now' },
        ],
      },
    ];
  const q = (F().p === 5 && story.small(n)) || LATER[n](),
    c = [];
  if (gifts()) c.push({ text: 'Got you something', do: () => after(0.05, () => give(n)) });
  if (F().p === 5 && n !== 'Mr. Sato' && s.night > 1)
    c.push({ text: 'Trade a MiniDisc', do: () => after(0.05, () => speak(n, trade(G, n))) });
  if (c.length && !q[q.length - 1].choices) q[q.length - 1].choices = [{ text: 'Later' }, ...c];
  return q;
};
// the paper board outside the store
function notices() {
  const s = S(),
    free = F().p === 5 && !M(),
    o = [];
  if (free && s.night > 1)
    o.push({
      text: 'A note about tonight',
      then: [
        { who: '', text: `Somebody left a note about tonight's meet. ${clue(s, 1)}` },
        { who: '', text: 'You can pick a track on the map from your car.' },
      ],
    });
  if (free)
    for (const j of JOBS(s))
      o.push({
        text: j.title,
        do: () =>
          after(0.05, () =>
            speak(
              '',
              ask(G, j, () => leave({ step: 15, o: { job: j } }, 1)),
            ),
          ),
      });
  o.push({
    text: 'Read all the rest',
    then: [
      { who: '', text: 'Drift event at Fox Hill Circuit in July. Everybody welcome.' },
      { who: '', text: 'Second Gear, used car parts. Open late.' },
      { who: '', text: 'Lost cat, black, very friendly.' },
    ],
  });
  speak('', [{ who: '', text: 'The notice board outside the store.', choices: o }]);
}
// close to home: no convoy, just you
function town() {
  const s = S(),
    go = (text, to) => ({ text, do: () => leave(to, 1) });
  return speak('', [
    {
      who: '',
      text: 'Where to?',
      choices: [
        go('Hoshiya, to eat', { step: 14 }),
        go('Drive around downtown', { step: 19 }),
        go('Drive the town road', { step: 15 }),
        go('Marketplace road trip', { step: 23, o: { market: 1 } }),
        go('Tow call, up the mountain', { step: 23, o: { tow: 1 } }),
        go('The night market', { step: 21, o: { at: 'market' } }),
        go('The car show hall', { step: 21, o: { at: 'show' } }),
        go('The meet under the expressway', { step: 21, o: { at: 'under' } }),
        go('Park up at the sea wall, windows down', { step: 21, o: { at: 'windows' } }),
        go('Raijin Works, the tuner', { step: 21, o: { at: 'tuner' } }),
        go('Drift in the underground garage', { step: 22, o: { at: 'garage' } }),
        ...(s.home && !M() ? [go('Home', { step: 13 })] : []),
        ...(M()
          ? []
          : JOBS(s)
              .slice(0, 1)
              .map((j) => ({
                text: j.title,
                do: () =>
                  after(0.05, () =>
                    speak(
                      '',
                      ask(G, j, () => leave({ step: 15, o: { job: j } }, 1)),
                    ),
                  ),
              }))),
        { text: 'Stay here' },
      ],
    },
  ]);
}
function shovel(p) {
  if (swing > 0.35) return;
  swing = 1;
  tool = 'broom';
  p.n++;
  G.audio?.sweep();
  p.m.scale.setScalar(Math.max(0.01, 1 - p.n / 4));
  if (p.n < 4) return;
  p.m.visible = false;
  if (odd.piles.some((q) => q.n < 4)) return;
  after(0.6, () => {
    tool = null;
    S().plow = S().night;
    earn(3000);
    G.sub(
      'Clerk',
      '雪、ありがとう。これ、店長から。\n"The snow! Thank you. This is from the manager. Here is ¥3,000."',
      5,
    );
  });
}
function lift() {
  const i = 3 - odd.squid,
    m = odd.crates[i];
  odd.held = m;
  m.visible = false;
  tool = 'crate';
  tipT = 0;
  G.audio?.hit?.(240, 0.08, 0.12, 'lowpass');
}
function load() {
  const i = odd.squid++,
    m = odd.held;
  odd.held = null;
  tool = null;
  m.visible = true;
  m.position.set(VAN[0] - 2.15, 0.02 + (i >> 1) * 0.3, VAN[1] - 0.36 + (i % 2) * 0.72 - 0.0);
  m.rotation.y = Math.PI / 2;
  G.audio?.clunk();
  if (odd.squid === 1) G.sub('Squid man', 'そこでいいよ。ありがとう。\n"Right there is good. Thanks."', 3);
  if (odd.squid >= 4) after(0.6, () => speak('Squid man', squidPay(G)));
}
function phone() {
  if (F().called === S().night) {
    G.sub('', 'You already called home tonight.', 3);
    return;
  }
  speak('', [
    {
      who: '',
      text: "A green telephone. It's morning in New Jersey.",
      choices: [
        {
          text: 'Call home',
          then: (story.on && story.call()) || [
            ...L('Mom', 'Hi, honey! You made it! How was the flight?'),
            {
              who: 'Mom',
              text: 'And your friends? Are they nice?',
              choices: [
                { text: "Yeah, they're great", then: L('Mom', 'Good. Have fun, and call me on Sunday.') },
                { text: "Long flight, but I'm good", then: L('Mom', 'Get some sleep! Love you.') },
              ],
            },
          ],
          do: () => {
            F().called = S().night;
            G.store();
          },
        },
        { text: 'Not now' },
      ],
    },
  ]);
}
const READ = [
  "A drift magazine. You can't read it, but the pictures are great.",
  'A road map of northern Japan.',
  'Used car ads. There are a lot of Sylvans for sale.',
];

// ---- morning
function looks() {
  const q = state(S().damage);
  body.scale.y = 1;
  me.tilt = q === 'limping' ? 0.03 : q === 'hurt' ? 0.015 : 0;
}
const fee = (d) => Math.round((bill(d) * (S().perks.includes('Mr. Sato') ? 0.9 : 1)) / 100) * 100;
function morning() {
  const s = S(),
    d = s.damage,
    cost = fee(d),
    half = Math.round(cost * 0.004) * 100,
    f = F();
  if (f.fixed) return speak('Mr. Sato', [{ who: 'Mr. Sato', text: '早く寝ろよ。\n"Get some sleep."' }]);
  const ok = () => {
    f.fixed = 1;
    G.store();
    looks();
  };
  if (s.towed) {
    s.towed = 0;
    return speak(
      'Mr. Sato',
      [
        {
          who: 'Mr. Sato',
          text: 'レッカーか。派手にやったな。\n"You came back on a tow truck? You really went for it."',
        },
        ...L('Kenji', "The driver is Mr. Sato's cousin, so the tow is free."),
        ...L('Tasha', 'Happens to all of us. Did you have fun?'),
      ],
      () => {
        G.store();
        after(0.05, morning);
      },
    );
  }
  if (d < 0.08)
    return speak(
      'Mr. Sato',
      [
        [{ who: 'Mr. Sato', text: '傷ひとつないな。\n"Not a scratch on it. Nice."' }, ...L('Kenji', 'Good job!')],
        [
          { who: 'Mr. Sato', text: '車は大丈夫そうだな。\n"The car looks fine."' },
          ...L('Kenji', "Then there's nothing to fix today."),
        ],
        [{ who: 'Mr. Sato', text: '問題なし。おつかれ。\n"No problems here. Get some rest."' }],
        [
          { who: 'Mr. Sato', text: '今日は壊さなかったな。\n"No damage tonight. Nice."' },
          ...L('Tasha', 'First time for everything!'),
        ],
      ][(s.night - 1) % 4],
      () => {
        ok();
        toWall();
      },
    );
  speak(
    'Mr. Sato',
    [
      {
        who: 'Mr. Sato',
        text: `${d >= 0.9 ? 'これはひどいな。' : 'ぶつけたな。'}\n${d >= 0.9 ? '"Wow, this is bad. But we can fix it."' : '"You hit something, huh? Let me take a look."'}`,
      },
      {
        who: 'Kenji',
        text: `New panels cost ${yen(cost)}. Used ones in the wrong color are ${yen(half)}. You have ${yen(s.cash)}.`,
        choices: [
          {
            text: `Fix it right (${yen(cost)})`,
            off: s.cash < cost,
            do: () => {
              spend(cost);
              s.damage = 0;
              ok();
            },
          },
          {
            text: `Used panels (${yen(half)})`,
            off: s.cash < half,
            do: () => {
              spend(half);
              s.damage = Math.min(0.15, d);
              ok();
            },
          },
          {
            text: 'Fix it yourself (free)',
            do: () => {
              s.damage = Math.min(0.3, d * 0.5);
              ok();
              G.sub('', 'You and Kenji hammer the panels straight again.', 4);
            },
          },
          ...(d < 0.55 ? [{ text: 'Leave it like that', do: ok }] : []),
        ],
      },
    ],
    () => {
      if (f.fixed) toWall();
    },
  );
}
function sunrise() {
  fin = 0.01;
  WALLED.slice(0, story.final ? 5 : 4).forEach(([n, x]) => P[n].at(x, -34.9, 0, 'can'));
  task = {
    x: WALL[0] + 0.6,
    z: WALL[1] + 4.6,
    look: [WALL[0] - 6, -200],
    pitch: 1,
    still: 1,
    label: '',
    run: () => false,
  };
  after(2.6, () =>
    speak(
      'Dex',
      story.wall() || [
        ...L('Dex', 'So, what did you think of your first night?'),
        ...L('Tasha', "We have to take you to Second Gear. It's a huge used parts store."),
        ...L('Mio', "And the tracks. There's a good one called Fox Hill."),
        ...L(
          'Kenji',
          'This is going to be a great summer!',
          "Oh, and you don't need a hotel. Tasha and I share a house on the white pole road, and there's a free room.",
        ),
        ...L('Tasha', "It's yours if you want it. Come on, let's go home."),
      ],
      () => {
        if (!S().home) {
          S().home = 1;
          G.store();
        }
        const q = S().story;
        if (!story.told || q.st !== 1 || !q.end) {
          G.catchItem('sun');
          fin = 1;
          return;
        }
        G.catchItem('wall');
        if (q.end !== 'stay') {
          lot.next = { step: 11 };
          over();
          fin = 1;
          return;
        }
        G.cut(() => {
          b.x = -10.4;
          b.z = -13.9;
          b.h = 0;
          G.look.ty = 0;
          task = { x: -10.4, z: -13.9, look: [-10.6, -15.4], pitch: 0, still: 1, label: '', run: () => false };
          after(1.2, () =>
            speak('', story.cancel(), () => {
              G.catchItem('ticket');
              over();
              fin = 1;
            }),
          );
        }, 0.8);
      },
    ),
  );
}
// the last night is over, whichever way it went. The lot stays open after it
function over() {
  const q = S().story;
  q.st = 2;
  q.last = S().night;
  G.store();
}

function leave(to, alone) {
  // out of the lot and into the dark, one after another
  lot.next = to || null;
  solo = alone;
  G.cut(() => {
    shift.reset();
    leaving = 0.01;
    for (const c of pass)
      if (c.on) {
        c.on = 0;
        c.at = 40;
        c.g.visible = false;
        c.snd?.stop();
        c.snd = null;
      }
    cur = null;
    G.prompt();
    task = null;
    tool = null;
    G.hold = 0;
    (solo
      ? []
      : [
          ['Mio', 14],
          ['Kenji', 5],
          ['Dex', -4],
          ['Tasha', -13],
        ]
    ).forEach(([n, x]) => {
      const c = C[n];
      c.x = x;
      c.z = 19.8;
      c.h = Math.PI / 2;
      c.v = 6;
      P[n].g.visible = false;
    });
    me.x = -24;
    me.z = 19.8;
    me.h = Math.PI / 2;
    me.v = 6;
    b.x = 6;
    b.z = 16.6;
    b.h = Math.PI / 2 - 0.22;
    G.look.ty = 0;
  }, 0.4);
}

function findSpots() {
  const f = F(),
    s = [],
    add = (x, z, r, label, act, y = 1.4) => s.push({ x, z, r, label, act, y });
  if (leaving || fin) return s;
  for (const n of NAMES) {
    const p = P[n];
    if (p.path.length || !p.g.visible || (mode === 'dawn' && p.z < -30)) continue;
    add(p.x, p.z, 2.3, n === 'Kenji' && ready() ? `Fit the ${PARTS[ready()].name.toLowerCase()}` : `Talk to ${n}`, () =>
      chat(n),
    );
  }
  if (mode === 'dawn') {
    if (f.fixed || story.final) add(Math.max(8, Math.min(24, b.x)), WALL[1] - 1, 4.5, 'Sit on the wall', sunrise, 0.8);
  } else {
    if (f.p === 1 && Math.hypot(b.x - me.x, b.z - me.z) < 5.5) add(me.x, me.z, 4.5, 'Look at the car', theCar, 0.8);
    if (f.p === 2 && f.shift) {
      if (!f.shift.sweep)
        dirt.forEach((d, i) => {
          if (!d.gone) add(d.x, d.z, 2.0, 'Sweep', () => sweep(i), 0.1);
        });
      if (!f.shift.oil) add(LIFT[0], LIFT[1] - 0.6, 2.6, 'Change the oil', oil, 1.5);
      if (!f.shift.pump) add(PUMP[0] + 1.6, PUMP[1], 3.4, 'Serve the taxi', pump, 1);
    }
    if (f.p === 5 && shift.on) {
      if (shift.waiting) add(PUMP[0] + 5.6, PUMP[1] - 1.9, 3.2, 'Ask what they need', () => shift.serve(), 1.4);
      if (shift.floor)
        dirt.forEach((d, i) => {
          if (!d.gone) add(d.x, d.z, 2.0, 'Sweep', () => sweep(i), 0.1);
        });
      if (shift.oil) add(LIFT[0], LIFT[1] - 0.6, 2.6, 'Change the oil', oil, 1.5);
    }
    if (f.p >= 2) add(17.4, 45.6, 2.6, 'Look at the used parts', shelf, 1.2);
    if (f.p === 5)
      add(
        me.x + 0.9,
        me.z,
        2.5,
        'Get in',
        () =>
          !M() && S().night > 1 && !story.final && !(story.beat() && S().story.st === 1)
            ? leave({ step: 15 }, 1)
            : speak(M() ? '' : 'Dex', [
                {
                  who: M() ? '' : 'Dex',
                  text: M() ? 'Where to?' : 'Where do you want to go?',
                  choices: [
                    ...(!M() && story.beat() && S().story.st === 1
                      ? [{ text: `Go with ${story.beat().who}`, do: () => leave(story.beat().go) }]
                      : []),
                    { text: 'To the docks', do: () => leave() },
                    { text: 'Around town', do: () => after(0.05, town) },
                    { text: 'Second Gear, for parts', do: () => leave({ step: 7 }) },
                    { text: 'Somewhere far', do: () => leave({ step: 10 }) },
                    { text: 'Not yet' },
                  ],
                },
              ]),
        1,
      );
  }
  add(
    4.0,
    -16.3,
    1.9,
    'Hot can of coffee, ¥120',
    () => {
      if (spend(120)) drinkUp('coffee');
    },
    1,
  );
  add(6.0, -19.2, 1.9, 'Talk to the clerk', counter);
  add(3.6, -14.5, 1.7, 'Turn the capsule machine', capsules, 1);
  add(-5.6, -15.6, 1.8, 'Read a magazine', () => rack(G), 1);
  add(11.5, -15.4, 2.2, 'Look at the drinks', vending, 1.2);
  add(13.3, -15.4, 1.5, 'Check the coin return', coinReturn, 0.9);
  if (greet) add(-13.5, 33.4, 2.8, greet.label, greet.act, 1.3);
  if (cat) add(-13.4, -14.3, 1.6, 'Pet the cat', cat.act, 0.4);
  add(-10.6, -15.2, 1.8, 'Use the telephone', phone, 1.3);
  add(1.75, -14.9, 1.9, 'Read the notice board', notices);
  if (mode === 'night' && !M())
    add(
      0.9,
      33.4,
      2.4,
      'Wait for the bus',
      () =>
        F().p === 5 && !shift.on
          ? busStop(G, (to) =>
              G.cut(() => {
                lot.next = to;
                lot.done = true;
              }, 0.4),
            )
          : G.sub('', 'The timetable says later tonight. Finish up here first.', 4),
      1.4,
    );
  if (M()) {
    const q = others.near(b.x, b.z),
      k = q?.discs.find((d) => !S().discs.includes(d));
    if (k)
      add(q.x, q.z, 3, `Copy a disc from ${q.name}`, () => {
        if (get(G, k))
          G.sub(
            '',
            `${q.name} has "${DISCS[k].name}". You sit on the curb while it copies. It plays the whole way through.`,
            5,
          );
      });
  }
  for (const p of odd.folk)
    if (p.g.visible)
      add(
        p.x,
        p.z,
        2.1,
        `Talk to ${p.f.name === 'Two brothers' || p.f.name === 'Night nurse' ? 'the ' + p.f.name.toLowerCase() : p.f.name}`,
        () => speak(p.f.name, chatFolk(S(), p)),
      );
  if (crew?.g.visible)
    add(crew.x, crew.z, 2.1, `Talk to ${crew.name}`, () => speak(crew.name, newcomer(S(), crew.name)));
  if (f.p === 5 && odd.squid >= 0 && odd.squid < 4) {
    if (odd.held) add(VAN[0] - 1.8, VAN[1], 2.6, 'Put it by the van', load, 0.5);
    else {
      add(PALLET[0], PALLET[1], 2.3, odd.squid ? 'Next crate' : 'Carry a crate', lift, 0.5);
      add(odd.man.x, odd.man.z, 1.7, 'Talk to the squid man', () =>
        speak('Squid man', [
          { who: 'Squid man', text: '腰がな……。四箱だけ、頼む。\n"My back... Just four boxes. Please."' },
          { who: '', text: 'His boat is one of the lights out there. The crates go by the little white van.' },
        ]),
      );
    }
  }
  if (f.p === 5 && odd.snow.visible)
    for (const p of odd.piles) if (p.n < 4) add(p.x, p.z, 2.6, 'Clear the snow', () => shovel(p), 0.3);
  return s;
}

let meKey;
function refit(w) {
  const k = lookKey(S());
  if (k === meKey) return;
  meKey = k;
  if (me) w.remove(me.g);
  me = ownCar(S());
  me.beam = cone();
  me.g.add(me.beam);
  w.add(me.g);
}
export const lot = {
  id: 'lot',
  view: [0, 190, -110, 110, 0, -3],
  backdrop: true,
  world: new THREE.Scene(),
  inner: new THREE.Scene(),
  closing: false,
  done: false,
  free: true,
  arrows: true,
  leftStick: true,
  noLean: true,
  quick: 1.7,
  build(g) {
    G = g;
    const w = this.world;
    W = buildLot(w);
    P = {};
    C = {};
    body = new THREE.Group();
    for (const n of NAMES) {
      P[n] = named(n);
      w.add(P[n].g);
    }
    P.Clerk = named('Clerk').at(7.3, -19.2, -Math.PI / 2);
    w.add(P.Clerk.g);
    driver = makePerson({
      ...extra(3),
      smoke: 0,
      pose: 'stand',
      name: 'Driver',
      skin: [0.38, 0.26, 0.18],
      top: [0.1, 0.12, 0.2],
      hair: 'cap',
      cap: [0.05, 0.06, 0.12],
      tall: 1.63,
    });
    w.add(driver.g);
    P.Driver = driver;
    odd = buildOdd(w);
    P['Squid man'] = odd.man;
    for (const p of odd.folk) P[p.f.name] = p;
    for (const n in CAR) {
      const c = (C[n] = makeCar(CAR[n], TYPES[CAR[n]].cols[0]));
      c.beam = cone();
      c.g.add(c.beam);
      w.add(c.g);
    }
    refit(w);
    const still = (n, ci, x, z, h, y = 0) => {
      const c = makeCar(n, TYPES[n].cols[ci], true);
      c.g.position.set(x, y, z);
      c.g.rotation.y = -h;
      c.g.children.slice(-2).forEach((o) => {
        o.visible = false;
      });
      w.add(c.g);
      c.under.visible = !y;
      if (!y) W.walls.push([x - 0.95, x + 0.95, z - 2.3, z + 2.3]);
      return c;
    };
    still('sedan', 0, -14, -9.8, 0);
    still('wagon', 1, -11.2, -9.9, 0);
    still('curvy', 0, 14, -9.8, 0);
    still('ktruck', 0, 25.2, 32, 0.0);
    lifted = still('kei', 1, LIFT[0], LIFT[1], Math.PI, 1.68);
    customer = makeCar('taxi', TYPES.taxi.cols[0]);
    w.add(customer.g);
    shift.build(w);
    pass = ['truck', 'sedan', 'ktruck', 'rounds'].map((n) => {
      const c = makeCar(n, TYPES[n].cols[0]);
      c.g.add(cone());
      c.g.visible = false;
      w.add(c.g);
      return c;
    });
    dirt = DIRT.map(([x, z], i) => {
      const q = new Batch(),
        a = i * 7 + 1;
      for (let k = 0; k < 14; k++)
        q.box(
          Math.sin(a + k * 2.4) * 0.05 * (k % 7),
          0.05 + (k % 3) * 0.012,
          Math.cos(a + k * 1.7) * 0.05 * (k % 6),
          0.12,
          0.03,
          0.05,
          [
            [0.1, 0.08, 0.06],
            [0.22, 0.19, 0.14],
            [0.05, 0.05, 0.05],
          ][k % 3],
        );
      q.add(new THREE.ConeGeometry(0.26, 0.09, 9), new THREE.Matrix4().setPosition(0, 0.07, 0), [0.1, 0.085, 0.065]);
      const m = q.mesh(litMat());
      m.position.set(x, 0, z);
      w.add(m);
      return { m, x, z, n: 0 };
    });
    hand = buildHand();
    w.add(hand.g);
    w.add(busSign(0.9, 34.2, Math.PI));
    greet = seasonal(G, -13.5, 34.4);
    w.add(greet.g);
    W.walls.push([-14.6, -12.4, 34.1, 34.9]);
    cat = storeCat(G, -13.4, -14.3);
    w.add(cat.g);
    W.walls.push([0.7, 1.1, 34.0, 34.4], [-1.2, 0.3, 34.1, 34.6]);
  },
  enter() {
    uni.uMode.value = 1;
  },
  leave() {
    G.trip = null;
    this.hush();
  },
  hush() {
    for (const c of [...Object.values(C || {}), me, customer, shift.guest, ...(pass || [])]) {
      c?.snd?.stop();
      if (c) c.snd = null;
    }
  },
  idle() {},
  start(g, o) {
    G = g;
    mode = o?.mode || 'night';
    const f = F();
    t = 0;
    queue = [];
    task = null;
    tool = null;
    swing = 0;
    cur = null;
    press = 0;
    leaving = 0;
    fin = 0;
    tipT = 0;
    lookAt = null;
    talkTo = null;
    this.closing = this.done = false;
    this.hush();
    G.foot = true;
    if (M()) Object.assign(mf, { p: 5, worked: 0 });
    f.p ??= 0;
    if (mode === 'dawn') f.fixed = 0;
    else if (!M() && S().night > 1 && f.last !== S().night) {
      f.p = 5;
      f.last = S().night;
    }
    if (f.p === 1) f.p = 0;
    if (!M() && f.p === 0 && S().met.length === 4) S().met = S().met.filter((q) => q !== 'Dex');
    refit(this.world);
    for (const n in P) P[n].g.visible = !M() || n === 'Mr. Sato' || n === 'Clerk';
    setOdd(odd, G, mode === 'night');
    {
      const n = S().crew?.at(-1);
      if (n && n !== crewKey) {
        if (crew) {
          this.world.remove(crew.g);
          delete P[crewKey];
        }
        crewKey = n;
        crew = P[n] = makePerson({ ...extra(n.length * 3), smoke: 0, name: n, pose: 'wave' });
        this.world.add(crew.g);
      }
      if (crew) {
        crew.g.visible = !M() && mode === 'night';
        crew.at(...NEWBIE, 'pockets');
      }
    }
    for (const n in C) C[n].g.visible = !M();
    if (M() && S().towed) {
      S().towed = 0;
      G.store();
      after(1.5, () => G.sub('', 'The tow truck driver waved off your money and honked twice.', 4));
    }
    driver.g.visible = false;
    P.Driver = driver;
    shift.reset();
    freshShift();
    place();
    looks();
    pass.forEach((c, i) => {
      c.at = 6 + i * 17;
      c.g.visible = false;
    });
    b =
      mode === 'dawn'
        ? { x: 17.8, z: 26.2, h: Math.PI + 0.25 }
        : f.p >= 2
          ? { x: 9.0, z: 30.5, h: 2.6 }
          : { x: -7.4, z: 3.4, h: 0.55 };
    me.hot = f.p >= 5 ? 1 : 0;
    if (mode === 'dawn' && story.final)
      after(2.0, () => G.sub('Dex', "Leave the car here. Everybody's already over at the sea wall.", 5));
    else if (mode === 'dawn') after(2.4, morning);
    else if (f.p === 0 && !S().met.length) this.hello = 1;
    if (mode === 'night' && !M() && S().night > 1 && f.hi !== S().night)
      after(1.5, () => {
        f.hi = S().night;
        const e = S().story.end,
          first = e && !f.back;
        if (first) f.back = 1;
        G.sub(
          'Dex',
          first
            ? e === 'fly'
              ? "You're back! It's so good to see you."
              : 'Hey, neighbor!'
            : ['Hey, good to see you!', "Hey! Everybody's here already."][S().night % 2],
        );
      });
  },
  key(k) {
    if (k !== 'use' && k !== 'click' && k !== 'back') return;
    if (G.busy) return;
    if (k === 'back') {
      if (task && !task.stay && !task.still) {
        task.stop?.();
        task = null;
        tool = null;
        G.meter(null);
      }
      return;
    }
    if (task) {
      press = 1;
      return;
    }
    if (cur) {
      const c = cur;
      cur = null;
      G.prompt();
      c.act();
    }
  },
  frame(g, dt, st) {
    G = g;
    const live = st === 'ride',
      { cam, clamp, mix } = G;
    t += dt;
    cat?.step(t);
    G.trip = mode === 'night' && F().p === 5 && !leaving && !M() ? (to) => leave(to, 1) : null;
    dawn = mode === 'dawn' ? Math.min(0.96, 0.6 + t * 0.004 + (fin ? Math.min(0.2, fin * 0.03) : 0)) : 0;
    const D = dawn * dawn;
    if (live && !G.busy && queue.length) {
      for (const q of queue) q[0] -= dt;
      const i = queue.findIndex((q) => q[0] <= 0);
      if (i >= 0) queue.splice(i, 1)[0][1]();
    }
    if (this.hello && t > 2.2 && !G.busy) {
      this.hello = 0;
      speak(
        'Dex',
        [
          ...L('Dex', "So this is where we hang out. It's just a store parking lot, but everybody comes here."),
          ...L('Dex', "That's Kenji, Mio and Tasha over there. Go say hi!"),
        ],
        () => meet('Dex'),
      );
    }
    // you walk faster than they do: once you're ahead of them and the store hides the wall, they're already sitting there
    if (mode === 'dawn' && F().fixed && !fin && b.z < 3 && b.x < 8 && b.z > -14) {
      const y = b.h + (G.look.yaw * Math.PI) / 180;
      for (const [n, x] of WALLED)
        if (P[n].path.length && (P[n].x - b.x) * Math.sin(y) - (P[n].z - b.z) * Math.cos(y) < -0.5)
          P[n].at(x, -34.9, 0, 'can');
    }
    if (F().p === 1 && t > 1 && P.Dex.path.length === 0 && P.Dex.z < 20) follow();
    // on foot, or busy with something, or looking at whoever is talking
    const who = G.speaker && P[G.speaker] ? P[G.speaker] : null;
    if (who) lookAt = who;
    else if (!G.busy) lookAt = null;
    const round = [];
    for (const n in P) if (P[n].g.visible) round.push([P[n].x, P[n].z, 0.62]);
    if (odd.group.visible) round.push([PALLET[0], PALLET[1], 0.8]);
    const cars = [
        me,
        ...(odd.group.visible ? [{ x: VAN[0], z: VAN[1], h: Math.PI / 2 }] : []),
        ...(M() ? [] : Object.values(C)),
        ...(customer.go < 2 ? [customer] : []),
        ...(shift.guest ? [shift.guest] : []),
      ],
      walls = [...W.walls];
    if (!leaving)
      for (const c of cars)
        walls.push(
          Math.abs(Math.sin(c.h)) > 0.7
            ? [c.x - 2.25, c.x + 2.25, c.z - 0.85, c.z + 0.85]
            : [c.x - 0.85, c.x + 0.85, c.z - 2.25, c.z + 2.25],
        );
    if (task) {
      const q = Math.min(1, dt * 5);
      b.x += (task.x - b.x) * q;
      b.z += (task.z - b.z) * q;
      if (!who || fin) face(G, b, ...task.look, task.pitch, dt);
    }
    if (lookAt && !leaving && !fin) face(G, b, lookAt.x, lookAt.z, 0, dt);
    if (leaving) {
      G.look.ty = 0;
      G.look.tp = -1;
    }
    walk(G, b, dt, {
      walls: task || leaving ? [] : walls,
      round: task || leaving ? [] : round,
      still: !!task || !!leaving,
    });
    if (live && !G.busy) {
      if (task) {
        G.prompt(task.label ? 'use' : '', task.label);
        const tk = task,
          held = isHeld(G);
        if (tk.run(dt, held, press)) {
          task = null;
          tool = null;
          G.meter(null);
          tk.end?.();
        }
        press = 0;
      } else if (!leaving) {
        const y = b.h + (G.look.yaw * Math.PI) / 180,
          fx = Math.sin(y),
          fz = -Math.cos(y);
        let best = 0;
        cur = null;
        for (const s of findSpots()) {
          const dx = s.x - b.x,
            dz = s.z - b.z,
            d = Math.hypot(dx, dz) + 0.01;
          if (d > s.r) continue;
          const k = (dx * fx + dz * fz) / d,
            v = (k + (d < 0.9 ? 0.6 : 0)) * 1.4 - d / s.r;
          if (k > 0.35 - (d < 0.9 ? 1 : 0) && v > best - 0.4 && (!cur || v > best)) {
            best = v;
            cur = s;
          }
        }
        if (cur) G.prompt('use', cur.label);
        else if (t < 9 && F().p === 0)
          G.hint(
            G.padOn
              ? 'Left stick walks, right stick looks'
              : matchMedia('(pointer: coarse)').matches
                ? 'Go walks, arrows turn, drag to look'
                : 'W A S D to walk and turn, mouse to look',
          );
        else G.hint('');
      }
    } else {
      G.prompt();
      press = 0;
    }
    if (live) {
      const q = leaving || fin || (G.busy && !task) ? '' : goal();
      G.goal(q, q && route(goalSpot()));
    }
    // hands
    swing = Math.max(0, swing - dt * 2.4);
    const T = task ? task.tool : tool;
    if (tipT > 0 && (tipT -= dt) <= 0 && tool === 'can') tool = null;
    hand.g.visible = !!T && !who;
    for (const k in hand.out) hand.out[k].visible = k === T;
    const sw = Math.sin(swing * Math.PI);
    hand.g.position.copy(cam.position);
    hand.g.quaternion.copy(cam.quaternion);
    if (T === 'broom') hand.g.translateX(-sw * 0.35);
    else if (T === 'cloth') hand.g.translateX(Math.sin(swing * 6.28) * 0.22);
    else {
      hand.g.translateY(-sw * 0.09 + Math.sin(t * 1.6) * 0.004);
    }
    for (const n in P)
      if (P[n].g.visible)
        P[n].step(dt, t, Math.hypot(P[n].x - b.x, P[n].z - b.z) < 9 && !fin ? [b.x, b.z] : null, G.speaker === n);
    // cars: the ones going by, the taxi, everybody leaving
    pass.forEach((c, i) => {
      if ((c.at -= dt) < 0 && !c.on && !leaving) {
        c.on = 1;
        c.dir = i % 2 ? 1 : -1;
        c.x = -c.dir * 150;
        c.g.visible = true;
        c.snd = live ? G.audio?.car(c.t.snd) : null;
      }
      if (!c.on) return;
      c.x += c.dir * 13.5 * dt;
      c.g.position.set(c.x, 0, c.dir > 0 ? 19.8 : 23.2);
      c.g.rotation.y = (-c.dir * Math.PI) / 2;
      spin(c, 13.5, dt);
      c.snd?.set(Math.hypot(c.x - b.x, 20 - b.z), 0, 13, 0.35);
      if (Math.abs(c.x) > 155 && c.x * c.dir > 0) {
        c.on = 0;
        c.at = 26 + Math.random() * 30;
        c.g.visible = false;
        c.snd?.stop();
        c.snd = null;
      }
    });
    if (shift.guest || shift.on) {
      shift.step(dt, b, live, G.busy || !!task || !!leaving, spin);
      const q = shift.guest;
      if (q && q.man.g.visible) {
        P.Driver = q.man;
      }
      if (q && q.st !== 'wait')
        pass.forEach((c, i) => {
          if (!c.on && !(i % 2)) c.at = Math.max(c.at, 4);
        });
    }
    if (customer.go === 1) {
      customer.v = Math.min(9, customer.v + dt * 2.5);
      if (customer.z > 23.4) {
        customer.z -= customer.v * dt;
      } else {
        customer.h += (-Math.PI / 2 - customer.h) * dt * 3;
        customer.x -= customer.v * dt;
      }
      if (customer.x < -120) customer.go = 2;
    }
    customer.g.visible = customer.go !== 2 && (F().p === 2 || customer.go === 1);
    customer.g.position.set(customer.x, 0, customer.z);
    customer.g.rotation.y = -customer.h;
    spin(customer, customer.go === 1 ? customer.v : 0, dt);
    if (leaving) {
      leaving += dt;
      for (const c of solo ? [me] : [...Object.values(C), me]) {
        c.v = Math.min(17, c.v + dt * 3.2);
        c.x += c.v * dt;
      }
      if (leaving > (solo ? 3.4 : 5.2)) this.closing = true;
      if (leaving > (solo ? 5.0 : 7.2)) {
        this.done = true;
        this.hush();
      }
    }
    for (const n in C) {
      const c = C[n];
      c.g.position.set(c.x, 0, c.z);
      c.g.rotation.y = -c.h;
      c.beam.visible = (!!leaving && !solo) || n === 'Kenji';
      if (leaving && !solo) spin(c, c.v, dt);
    }
    me.g.position.set(me.x, me.z > 38 ? 0.34 : 0, me.z);
    me.g.rotation.order = 'YXZ';
    me.g.rotation.set(0, -me.h, me.tilt || 0);
    me.beam.visible = !!leaving;
    if (leaving) spin(me, me.v, dt);
    me.g.children.slice(-3, -1).forEach((o) => {
      o.visible = !!leaving || (F().p === 5 && mode === 'night');
    });
    if (fin >= 1) {
      fin += dt;
      if (fin > 5) this.closing = true;
      if (fin > 7) this.done = true;
    }
    // light
    W.sky.uDawn.value = dawn;
    W.air.visible = dawn < 0.4;
    W.bugs.visible = !!warm();
    uni.uDens.value = 0.0085;
    uni.uFog.value.setRGB(mix(0.036, 0.3, D), mix(0.034, 0.21, D), mix(0.04, 0.19, D));
    uni.uAmb.value.setRGB(mix(0.05, 0.58, D), mix(0.053, 0.48, D), mix(0.07, 0.46, D));
    W.boats.visible = dawn < 0.7;
    W.pick(
      cam,
      who
        ? [{ p: [cam.position.x, cam.position.y + 0.5, cam.position.z], c: [0.55, 0.5, 0.44], r: 2.0 }]
        : task?.tool && task.look === LIFT
          ? [{ p: [LIFT[0], 0.7, LIFT[1] - 1.3], c: [1.5, 1.4, 1.1], r: 1.6 }]
          : odd.group.visible && b.z < -24
            ? [
                { p: [23.4, 1.2, -33.6], c: [1.5, 1.1, 0.6], r: 3.4 },
                { p: [31, 2.4, -30], c: [0.8, 0.7, 0.5], r: 4 },
              ]
            : [],
    );
    const U = uni,
      on = pass.filter((c) => c.on),
      sq = shift.guest && ['in', 'out'].includes(shift.guest.st) ? [shift.guest] : [],
      lit = leaving
        ? [me, ...(M() || solo ? [] : [C.Tasha, C.Dex, C.Kenji])]
        : [M() ? null : C.Kenji, ...sq, ...on.slice(0, 2)];
    for (let i = 0; i < 4; i++) {
      const q = lit[i];
      if (!q || dawn > 0.9) {
        U.uHC.value[i].set(0, 0, 0);
        continue;
      }
      q.g.updateMatrixWorld(true);
      U.uHP.value[i].set(0, 0.62, -2.3).applyMatrix4(q.g.matrixWorld);
      U.uHD.value[i].set(0, -0.045, -1).transformDirection(q.g.matrixWorld);
      U.uHC.value[i].set(1.0, 0.88, 0.66);
    }
    if (live) {
      const near = M() ? 90 : Math.hypot(b.x - C.Kenji.x, b.z - C.Kenji.z);
      let rv = null;
      if (rev >= 0) {
        rev += dt;
        const q = rev,
          v =
            q < 0.7
              ? 0
              : q < 1.2
                ? (q - 0.7) * 1.4
                : q < 1.8
                  ? 0.3
                  : q < 2.5
                    ? 0.3 + (q - 1.8)
                    : Math.max(0, 1 - (q - 2.5) / 0.9);
        rv = { rpm: 950 + v * 5600, load: (q > 0.7 && q < 1.2) || (q > 1.8 && q < 2.5) ? 1 : 0, engine: 0.95 };
        if (q > 3.6) rev = -1;
      }
      G.audio?.drive({
        pipe: leaving || rv ? exhaust(S().parts) : '',
        rpm: leaving ? 2600 + leaving * 500 : 850,
        load: leaving ? 0.5 : 0,
        engine: leaving ? 0.9 : 0.5 / (1 + near * near * 0.02),
        v: 0,
        open: 1,
        radio: leaving ? 1 : 0.7 / (1 + near * near * 0.02),
        inside: leaving ? 1 : 0.45,
        frogs: mode === 'dawn' ? 0 : warm() * 0.45,
        sea: clamp((-b.z + 6) / 30, 0.1, 0.8),
        ...rv,
      });
      const inside = b.z < -15 && b.z > -25 && Math.abs(b.x) < 9;
      if (inside !== this.in) {
        this.in = inside;
        G.audio?.door();
      }
    }
  },
  chart() {
    if (!b) return null;
    const dots = [];
    for (const n in P) if (P[n].g.visible) dots.push([P[n].x, P[n].z, '#ff7ac8', 3]);
    dots.push([me.x, me.z, '#5ad0ff', 5]);
    return { me: [b.x, b.z, b.h], span: 64, boxes: W.walls.filter(([a, c, d, e]) => c - a < 50 && e - d < 50), dots };
  },
  end: () =>
    S().story.end && S().story.st === 2 && S().story.last === S().night
      ? story.end()
      : {
          title: 'Morning',
          text:
            S().night > 1
              ? `Night ${S().night} is over. Everybody is heading home to get some sleep.`
              : 'That was your first night in Japan. You already have a car and four friends.',
        },
  roofs: [
    [STORE.x0 - 0.3, STORE.x1 + 0.3, STORE.z0 - 0.3, STORE.z1 + 1.0],
    [SHOP.x0, SHOP.x1, SHOP.z0, SHOP.z1],
  ],
  place: () => (mode === 'night' && F().p >= 2 && !leaving ? 'lot' : null),
  me: () => b && { x: b.x, y: 0, z: b.z, h: b.h, foot: 1, cx: me.x, cz: me.z, ch: me.h },
  go(g, to, o) {
    t = to;
    if (o.b) Object.assign(b, o.b);
    if (o.p != null) {
      F().p = o.p;
      if (o.p === 2) F().shift ||= {};
      place();
    }
  },
  shift,
  work: () => work(),
  info: () => ({
    guest: shift.guest && [
      shift.guest.k.car,
      shift.guest.st,
      +shift.guest.x.toFixed(1),
      +shift.guest.z.toFixed(1),
      +shift.guest.h.toFixed(2),
      shift.guest.plan.join(),
    ],
    made: shift.made,
    t,
    mode,
    p: F().p,
    shift: { ...F().shift },
    b: [+b.x.toFixed(1), +b.z.toFixed(1)],
    cur: cur?.label,
    task: task?.label,
    cash: S().cash,
    parts: S().parts,
    leaving,
    fin,
    talk: G.busy,
  }),
  // for testing: stand in front of something and look at it
  stand(label) {
    const s = findSpots().find((q) => q.label.startsWith(label));
    if (!s) return false;
    const d = Math.min(1.5, s.r * 0.6),
      a = [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ]
        .map(([x, z]) => [s.x + x * d, s.z + z * d])
        .find(
          ([x, z]) => !W.walls.some((q) => x > q[0] - 0.3 && x < q[1] + 0.3 && z > q[2] - 0.3 && z < q[3] + 0.3),
        ) || [s.x, s.z + d];
    b.x = a[0];
    b.z = a[1];
    b.h = Math.atan2(s.x - b.x, -(s.z - b.z));
    G.look.ty = G.look.yaw = 0;
    return true;
  },
};
function spin(c, v, dt) {
  c.spin = (c.spin || 0) - (v * dt) / c.t.r;
  for (const [w, m] of c.wheels) w.rotation.x = m > 0 ? c.spin : -c.spin;
}
