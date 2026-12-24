// Inside Hoshiya: yakisoba and cheese rolls. A made-up version of a place that was real. Order at the counter, sit, eat. Friends turn up.
import { THREE, uni, Batch, litMat, signMat, canvasTex, rng } from './common.js';
import { picker, board } from './land.js';
import { named, makePerson, extra } from './people.js';
import { walk, face } from './walk.js';
import { icon } from './goods.js';
import { clue } from './hunt.js';
import { story } from './story.js';
const HX = 4.4,
  HZ = 3.4,
  H = 2.75,
  M = new THREE.Matrix4(),
  JP = '"Noto Sans JP",sans-serif',
  TABLE = [-1.9, 0.5];
let G, W, L, walls, pick, b, t, cur, out, cook, pals, seat, plate, bites, flags, steam, others, fire;
const S = () => G.save,
  say = (who, ...x) => x.map((text) => ({ who, text }));
const MENU = {
  yaki: ['Yakisoba', 450, 'Fried noodles with cabbage, pork and red ginger.'],
  rolls: ['Cheese rolls', 380, 'Crispy outside, melted cheese inside.'],
  both: ['One of each', 780, 'Yakisoba and a cheese roll.'],
  soda: ['Melon soda', 250, 'Green, sweet and cold.'],
};
// conversations over food. Different ones on different nights
const EATS = [
  (a, o) => [
    say(
      a,
      {
        Kenji: 'I always get the same thing here. One yakisoba, two cheese rolls.',
        Tasha: "I've been thinking about these cheese rolls all day.",
        Mio: "Let's eat before it gets cold.",
        Dex: 'I found this place my first week here. I come almost every night now.',
      }[a],
    ),
    say(
      o,
      {
        Kenji: "It's so good, right?",
        Tasha: 'Are you going to finish that?',
        Mio: "It's really good tonight.",
        Dex: "I keep asking her what's in the sauce. She won't tell me.",
      }[o],
    ),
  ],
  (a, o) => [
    say(
      a,
      {
        Kenji: 'Can you get yakisoba in New Jersey?',
        Tasha: "What's your favorite food here so far?",
        Mio: 'I was so hungry.',
        Dex: 'Are we going to the docks after this?',
      }[a],
    ),
    say(
      o,
      {
        Kenji: 'I could eat this every day.',
        Tasha: "I'm getting another cheese roll. Anybody else?",
        Mio: "Let's get one more to share.",
        Dex: "I'm so full. I don't think I can drive.",
      }[o],
    ),
  ],
  (a, o) => [
    say(
      a,
      {
        Kenji: 'My parents used to bring me here when I was little.',
        Tasha: 'I love all the old photos on the wall.',
        Mio: 'My dad and I used to come here in the winter.',
        Dex: 'I brought everybody from work here once. She ran out of food.',
      }[a],
    ),
    say(
      o,
      {
        Kenji: 'Next time we should bring everybody.',
        Tasha: "It's always so nice in here.",
        Mio: "Do you want my last roll? I can't finish it.",
        Dex: "I'm really going to miss this place when I go home.",
      }[o],
    ),
  ],
];
export const soba = {
  id: 'soba',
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
    L = [];
    walls = [
      [-HX - 5, -HX, -9, 9],
      [HX, HX + 5, -9, 9],
      [-9, 9, -9, -HZ],
      [-9, 9, HZ, 9],
      [-0.2, HX, -2.1, -1.0],
      [-HX, -HX + 0.7, -3, 3.0],
    ];
    const q = new Batch(),
      r = rng(262),
      pine = [0.5, 0.36, 0.19],
      dark = [0.2, 0.11, 0.06],
      red = [0.34, 0.09, 0.05],
      sign = (T, x, y, z, w, h, ry, p) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signMat(T, p));
        m.position.set(x, y, z);
        m.rotation.y = ry;
        W.add(m);
      };
    q.box(0, -0.03, 0, 2 * HX, 0.06, 2 * HZ, [0.24, 0.13, 0.09]);
    for (let x = -4; x <= 4; x += 0.8) q.box(x, 0.003, 0, 0.02, 0.004, 2 * HZ, [0.12, 0.06, 0.04]);
    q.quad([-HX, H, -HZ], [HX, H, -HZ], [HX, H, HZ], [-HX, H, HZ], [0.36, 0.28, 0.18]);
    for (const [x, z, w, d] of [
      [0, -HZ - 0.05, 2 * HX, 0.1],
      [0, HZ + 0.05, 2 * HX, 0.1],
      [-HX - 0.05, 0, 0.1, 2 * HZ],
      [HX + 0.05, 0, 0.1, 2 * HZ],
    ])
      q.box(x, H / 2, z, w, H, d, pine);
    for (let i = 0; i < 24; i++) {
      const x = -HX + 0.18 + i * 0.37;
      for (const z of [-HZ + 0.005, HZ - 0.005]) q.box(x, H / 2, z, 0.02, H, 0.02, [0.26, 0.17, 0.09]);
    }
    for (let i = 0; i < 18; i++) {
      const z = -HZ + 0.18 + i * 0.38;
      for (const x of [-HX + 0.005, HX - 0.005]) q.box(x, H / 2, z, 0.02, H, 0.02, [0.26, 0.17, 0.09]);
    }
    // the way in, the window onto the road, the noren
    q.box(2.8, 1.05, HZ - 0.03, 1.8, 2.1, 0.05, [0.03, 0.035, 0.05], 0.3);
    for (const x of [1.9, 2.8, 3.7]) q.box(x, 1.05, HZ - 0.06, 0.07, 2.1, 0.06, [0.42, 0.44, 0.44]);
    q.box(-1.9, 1.5, HZ - 0.03, 2.8, 1.2, 0.05, [0.035, 0.04, 0.06], 0.4);
    for (const x of [-3.3, -1.9, -0.5]) q.box(x, 1.5, HZ - 0.06, 0.06, 1.3, 0.06, [0.42, 0.44, 0.44]);
    for (let i = 0; i < 4; i++)
      q.quad(
        [2.0 + i * 0.42, 1.65, HZ - 0.12],
        [2.38 + i * 0.42, 1.65, HZ - 0.12],
        [2.38 + i * 0.42, 2.15, HZ - 0.12],
        [2.0 + i * 0.42, 2.15, HZ - 0.12],
        [0.45, 0.16, 0.03],
      );
    // counter, hot plate, the kitchen window behind
    q.box(2.1, 0.5, -1.55, 4.5, 1.0, 0.75, dark);
    q.box(2.1, 1.02, -1.55, 4.6, 0.06, 0.95, [0.44, 0.28, 0.13]);
    q.box(1.2, 1.07, -1.75, 1.2, 0.04, 0.5, [0.06, 0.06, 0.065]);
    for (const x of [0.4, 1.4, 2.4, 3.4]) {
      q.add(new THREE.CylinderGeometry(0.17, 0.17, 0.07, 14), M.makeTranslation(x, 0.62, -0.72), red);
      q.add(new THREE.CylinderGeometry(0.03, 0.05, 0.6, 8), M.makeTranslation(x, 0.3, -0.72), [0.3, 0.3, 0.31]);
    }
    q.box(3.2, 1.18, -1.6, 0.34, 0.28, 0.3, [0.45, 0.45, 0.43]);
    q.box(2.5, 1.12, -1.35, 0.09, 0.16, 0.09, [0.35, 0.05, 0.03]);
    q.box(2.65, 1.1, -1.35, 0.08, 0.12, 0.08, [0.5, 0.42, 0.12]);
    q.box(1.8, 1.65, -HZ + 0.04, 3.6, 1.1, 0.04, [0.42, 0.46, 0.42], 0.16);
    for (const x of [0, 0.9, 1.8, 2.7, 3.6]) q.box(x, 1.65, -HZ + 0.08, 0.05, 1.15, 0.04, dark);
    q.box(1.8, 0.6, -3.05, 4.4, 1.2, 0.5, [0.42, 0.42, 0.42]);
    q.box(1.2, 2.62, -2.5, 1.5, 0.22, 0.8, [0.38, 0.38, 0.39]);
    for (let i = 0; i < 9; i++)
      q.box(
        0 + i * 0.42,
        1.28,
        -3.1,
        0.22,
        0.14 + (i % 3) * 0.05,
        0.22,
        [
          [0.5, 0.5, 0.48],
          [0.4, 0.1, 0.06],
          [0.12, 0.2, 0.35],
        ][i % 3],
      );
    // tables along the left. Yours is the one by the window
    const table = (x, z) => {
      q.box(x, 0.7, z, 1.5, 0.05, 0.85, [0.46, 0.3, 0.15]);
      q.box(x, 0.35, z, 0.1, 0.7, 0.1, dark);
      q.box(x, 0.03, z, 0.7, 0.05, 0.4, dark);
      for (const e of [-1, 1]) {
        q.box(x, 0.42, z + e * 0.8, 1.5, 0.09, 0.42, red);
        q.box(x, 0.75, z + e * 1.02, 1.5, 0.7, 0.07, red);
      }
      q.box(x - 0.62, 0.79, z, 0.09, 0.13, 0.09, [0.4, 0.05, 0.03]);
      q.box(x - 0.52, 0.78, z + 0.05, 0.05, 0.1, 0.05, [0.05, 0.05, 0.05]);
      q.box(x - 0.62, 0.8, z - 0.16, 0.1, 0.14, 0.1, [0.5, 0.5, 0.47]);
    };
    table(...TABLE);
    table(-1.9, -1.9);
    walls.push([-2.65, -1.15, TABLE[1] - 1.06, TABLE[1] + 1.06], [-2.65, -1.15, -3, -0.84]);
    // menu strips, a calendar, framed photos, a television nobody watches
    ['焼きそば 450', 'チーズロール 380', 'セット 780', 'メロンソーダ 250', '大盛り +100', 'ビール 500'].forEach(
      (s, i) =>
        sign(
          canvasTex(96, 420, (c, w, h, _tk = 1) => {
            c.fillStyle = i === 1 ? '#ffe14d' : '#f7f0dc';
            c.fillRect(0, 0, w, h);
            c.strokeStyle = '#b3201c';
            c.lineWidth = 6;
            c.strokeRect(6, 6, w - 12, h - 12);
            c.fillStyle = '#22252e';
            const a = [...s.split(' ')[0]],
              z = Math.min(52, 300 / a.length);
            c.font = `900 ${z}px ${JP}`;
            c.textAlign = 'center';
            a.forEach((x, k) => c.fillText(x === 'ー' ? '|' : x, w / 2, 56 + k * z));
            c.fillStyle = '#b3201c';
            c.font = `900 30px ${JP}`;
            c.fillText(s.split(' ')[1], w / 2, h - 22);

            if (_tk >= 2) {
              c.save();
              c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
              c.strokeStyle = 'rgba(255,255,255,0.18)';
              c.lineWidth = 1.5;
              c.strokeRect(1.5, 1.5, w - 3, h - 3);
              c.strokeStyle = 'rgba(20,16,10,0.18)';
              c.lineWidth = 1;
              c.strokeRect(3.5, 3.5, w - 7, h - 7);
              const _g = c.createLinearGradient(0, 0, 0, h);
              _g.addColorStop(0, 'rgba(255,250,238,0.08)');
              _g.addColorStop(0.5, 'rgba(0,0,0,0)');
              _g.addColorStop(1, 'rgba(30,22,12,0.12)');
              c.fillStyle = _g;
              c.fillRect(0, 0, w, h);
              c.restore();
            }
          }),
          HX - 0.02,
          1.75,
          -2.6 + i * 0.44,
          0.26,
          1.12,
          -Math.PI / 2,
          0.9,
        ),
    );
    for (let i = 0; i < 9; i++) {
      const z = -2.7 + (i % 5) * 0.62,
        y = 1.45 + Math.floor(i / 5) * 0.52;
      q.box(-HX + 0.03, y, z, 0.03, 0.36, 0.46, dark);
      q.box(
        -HX + 0.05,
        y,
        z,
        0.01,
        0.29,
        0.39,
        [
          [0.5, 0.48, 0.42],
          [0.25, 0.33, 0.45],
          [0.48, 0.38, 0.2],
          [0.35, 0.36, 0.34],
        ][i % 4],
        0.08,
      );
      for (let k = 0; k < 3; k++) q.box(-HX + 0.058, y - 0.05, z - 0.11 + k * 0.1, 0.004, 0.12, 0.05, [0.12, 0.1, 0.1]);
    }
    sign(board('ほしや', 'HOSHIYA', '#f07a10', '#fff6e0', 512, 160), 2.9, 2.44, -HZ + 0.07, 1.3, 0.36, 0, 0.8);
    q.box(-3.9, 2.35, -2.9, 0.6, 0.46, 0.5, [0.06, 0.06, 0.065]);
    q.box(-3.87, 2.36, -2.63, 0.44, 0.33, 0.01, [0.3, 0.55, 0.85], 0.9);
    for (const [x, z] of [
      [-1.9, 0.5],
      [-1.9, -1.9],
      [1.0, -1.1],
      [3.0, -1.1],
    ]) {
      q.add(
        new THREE.CylinderGeometry(0.06, 0.22, 0.18, 16, 1, true),
        M.makeTranslation(x, 1.98, z),
        [0.5, 0.16, 0.05],
        0.12,
      );
      q.add(new THREE.SphereGeometry(0.075, 10, 8), M.makeTranslation(x, 1.92, z), [1, 0.84, 0.55], 2.6);
      q.beam([x, 2.05, z], [x, H, z], 0.015, [0.05, 0.05, 0.05]);
      L.push({ p: [x, 1.86, z], c: [0.62, 0.42, 0.22], r: 2.3 });
    }
    L.push({ p: [1.8, 1.9, -2.7], c: [0.42, 0.45, 0.42], r: 2.0 });
    W.add(q.mesh(litMat()));
    pick = picker(L);
    cook = makePerson({
      ...extra(2),
      smoke: 0,
      name: 'Obasan',
      tall: 1.55,
      hair: 'bob',
      hairCol: [0.2, 0.2, 0.2],
      top: [0.5, 0.48, 0.44],
      shirt: [0.5, 0.14, 0.05],
      leg: [0.12, 0.12, 0.14],
      pose: 'work',
    }).at(1.3, -2.35, Math.PI);
    W.add(cook.g);
    others = [
      [-2.3, -2.78, Math.PI, 7],
      [3.3, -0.72, 0.1, 10],
    ].map(([x, z, h, i]) => {
      const p = makePerson({ ...extra(i), smoke: 0, pose: 'work' }).at(x, z, h);
      p.y = i === 10 ? -0.24 : -0.44;
      W.add(p.g);
      return p;
    });
  },
  enter() {
    uni.uMode.value = 1;
  },
  leave() {},
  hush() {},
  idle() {},
  place: () => 'soba',
  me: () => b && { x: b.x, y: 0, z: b.z, h: b.h, foot: 1, cx: 0, cz: 40, ch: 0 },
  start(g) {
    G = g;
    t = 0;
    out = 0;
    seat = 0;
    bites = 0;
    cur = null;
    flags = { n: 0 };
    this.closing = this.done = false;
    this.next = null;
    G.foot = true;
    b = { x: 2.8, z: 2.6, h: 0 };
    if (plate) W.remove(plate);
    plate = null;
    for (const p of pals || []) W.remove(p.g);
    pals = [];
    if (!S().seen.includes('soba')) S().seen.push('soba');
    after = [];
  },
  key(k) {
    if ((k === 'use' || k === 'click') && !G.busy && !out) {
      if (seat && plate && bites > 0) return bite();
      if (cur) {
        const c = cur;
        cur = null;
        G.prompt();
        c[3]();
      }
    } else if (k === 'back' && seat && !G.busy && !bites) stand();
  },
  frame(g, dt, st) {
    G = g;
    t += dt;
    const live = st === 'ride';
    if (live && !G.busy && after.length) {
      after[0][0] -= dt;
      if (after[0][0] <= 0) after.shift()[1]();
    }
    const who = G.speaker === 'Obasan' ? cook : pals.find((p) => p.name === G.speaker);
    if (who) face(G, b, who.x, who.z, seat ? -6 : 0, dt);
    else if (seat && !G.busy) {
      const q = Math.min(1, dt * 3);
      b.h += Math.atan2(Math.sin(0 - b.h), Math.cos(0 - b.h)) * q;
      G.look.tp += (-22 - G.look.tp) * (bites ? q : 0);
    }
    if (seat) {
      b.x += (TABLE[0] - b.x) * Math.min(1, dt * 5);
      b.z += (TABLE[1] + 0.8 - b.z) * Math.min(1, dt * 5);
    }
    b.eye = G.mix(b.eye || 1.62, seat ? 1.22 : 1.62, Math.min(1, dt * 5));
    walk(G, b, dt, {
      walls: seat ? [] : walls,
      round: seat ? [] : [[others[1].x, others[1].z, 0.45]],
      still: !!seat || !!out,
      fov: 62,
    });
    const spots = seat
      ? [[TABLE[0], TABLE[1], 'Get up', stand, 9]]
      : [
          [1.6, -1.2, 'Order something', order, 2.0],
          [TABLE[0], TABLE[1] + 0.5, 'Sit down', sit, 2.4],
          [
            2.8,
            HZ,
            'Go back out',
            () =>
              G.talk([
                {
                  who: '',
                  text: 'Where to?',
                  choices: [
                    { text: 'The parking lot', do: () => go({ step: 4 }) },
                    ...(S().home ? [{ text: 'Home', do: () => go({ step: 13 }) }] : []),
                    { text: 'Drive for a while', do: () => go({ step: 15, o: { from: 290, dir: 1 } }) },
                    { text: 'Stay' },
                  ],
                },
              ]),
            1.5,
          ],
          [
            -HX,
            -1.4,
            'Look at the photos',
            () =>
              G.sub(
                '',
                [
                  'Old photos of customers. There is one of Kenji as a little kid.',
                  'Old photos of the restaurant from the seventies.',
                ][S().night % 2],
                5,
              ),
            1.7,
          ],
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
          k = seat ? 1 : (dx * fx + dz * fz) / d;
        if (d < s[4] && k - d * 0.15 > best) {
          best = k - d * 0.15;
          cur = s;
        }
      }
      if (seat && bites > 0 && plate) G.prompt('use', bites > 6 ? 'Eat' : 'Another bite');
      else G.prompt(seat && flags.wait ? '' : 'use', seat && flags.wait ? '' : cur?.[2]);
      G.goal(
        flags.wait && !seat
          ? 'Sit down at the table. Your food is coming'
          : !flags.n && t < 25
            ? 'Order at the counter'
            : '',
      );
    } else G.prompt();
    if (plate)
      plate.children.forEach((m) => {
        if (m.userData.steam) {
          m.position.y = 0.9 + ((t * 0.12 + m.userData.steam) % 0.4);
          m.material.opacity = 0.16 * (1 - ((t * 0.12 + m.userData.steam) % 0.4) / 0.4);
        }
      });
    cook.step(
      dt,
      t * (flags.wait ? 1.6 : 1),
      Math.hypot(cook.x - b.x, cook.z - b.z) < 2.6 ? [b.x, b.z] : null,
      G.speaker === 'Obasan',
    );
    others.forEach((p, i) => p.step(dt, t + i * 4, null, i && Math.floor(t / 5) % 3 === 0));
    for (const p of pals) p.step(dt, t, seat ? [b.x, b.z] : null, G.speaker === p.name);
    uni.uDens.value = 0.003;
    uni.uFog.value.setRGB(0.07, 0.045, 0.025);
    uni.uAmb.value.setRGB(0.1, 0.078, 0.06);
    uni.uSC.value.set(0, 0, 0);
    pick(G.cam, seat ? [{ p: [TABLE[0], 1.5, TABLE[1] - 0.1], c: [0.2, 0.16, 0.11], r: 1.4 }] : []);
    for (let i = 0; i < 4; i++) uni.uHC.value[i].set(0, 0, 0);
    if (live) {
      G.audio?.drive({ rpm: 850, load: 0, engine: 0, v: 0, open: 0, radio: 0.35, inside: 0.35 });
      if ((fire = (fire || 0) - dt) < 0) {
        fire = 0.12 + Math.random() * 0.3;
        if (flags.wait) G.audio?.hit?.(3800, 0.02 + Math.random() * 0.02, 0.12);
      }
    }
    if (out) {
      out += dt;
      this.closing = true;
      if (out > 1.4) this.done = true;
    }
  },
  end: () => ({ title: '', text: '' }),
  go(g, to, o) {
    t = to;
    if (o.b) Object.assign(b, o.b);
    if (o.act) ({ order: () => serve(o.id || 'both'), sit, bite })[o.act]();
  },
  info: () => ({
    t,
    b: b && [+b.x.toFixed(1), +b.z.toFixed(1)],
    cur: cur?.[2],
    seat,
    bites,
    plate: !!plate,
    pals: pals?.map((p) => p.name),
  }),
};
let after = [];
function go(n) {
  soba.next = n;
  out = 0.01;
}
function stand() {
  seat = 0;
  b.x = TABLE[0] + 1.3;
  b.z = TABLE[1] + 0.9;
  b.h = 1.2;
  G.look.ty = 0;
}
function sit() {
  seat = 1;
  b.h = 0;
  G.look.ty = 0;
  if (!pals.length && G.mode !== 'meet') {
    const f = story.on || S().night > 1 || S().met.length > 3 ? ['Kenji', 'Tasha', 'Mio', 'Dex'] : [],
      n = S().night;
    if (f.length) {
      const a = f[n % 4],
        o = f[(n + 1 + ((n >> 2) % 2)) % 4];
      pals = [
        [a, -0.36],
        [o, 0.36],
      ].map(([k, x]) => {
        const p = named(k).at(TABLE[0] + x, TABLE[1] - 0.8, Math.PI, 'stand');
        p.y = -0.44;
        p.name = k;
        W.add(p.g);
        return p;
      });
      G.audio?.door();
      G.sub(
        a,
        {
          Kenji: 'I saw your car! Move, move.',
          Tasha: "Scoot. I'm starving.",
          Mio: 'You found the good table.',
          Dex: "Thought that was your car. Order for me, I'm buying. Kidding. You're buying.",
        }[a],
      );
    }
  }
}
function order() {
  face(G, b, cook.x, cook.z, 0, 0.2);
  if (plate || flags.wait) {
    G.talk(say('Obasan', '食べてからね。\n"Finish that one first, okay?"'));
    return;
  }
  G.shop({
    title: 'Hoshiya',
    sub: 'Yakisoba and cheese rolls.',
    items: () =>
      Object.entries(MENU).map(([id, [name, price, note]]) => ({
        name,
        price,
        small: '',
        note,
        draw: foodIcon(id),
        off: S().cash < price,
        act: () => {
          S().cash -= price;
          G.store();
          G.audio?.coin();
          G.closeShop(true);
          serve(id);
        },
      })),
    done: () => {},
  });
}
function serve(id) {
  flags.wait = id;
  flags.n++;
  G.sub(
    'Obasan',
    flags.n > 1 ? 'まだ食べるの？\n"You\'re still hungry?"' : 'はいよ！ 座って、座って。\n"Coming up! Sit, sit."',
    3.2,
  );
  after.push([
    4.5,
    () => {
      flags.wait = null;
      plate = dish(id);
      W.add(plate);
      bites = id === 'soda' ? 4 : id === 'both' ? 9 : 7;
      flags.full = bites;
      flags.id = id;
      G.audio?.clunk();
      G.sub('Obasan', id === 'soda' ? 'どうぞ。\n"Here you go."' : '熱いよ。\n"Careful, it\'s hot."', 2.4);
    },
  ]);
}
function dish(id) {
  const g = new THREE.Group(),
    q = new Batch(),
    r = rng(5),
    [X, Z] = TABLE,
    y = 0.735,
    cyl = (x, yy, z, a, b2, h, c, e) =>
      q.add(new THREE.CylinderGeometry(a, b2, h, 22), M.makeTranslation(X + x, y + yy, Z + z), c, e),
    stage = [];
  if (id === 'yaki' || id === 'both') {
    const x = id === 'both' ? -0.2 : 0;
    cyl(x, 0.012, 0.18, 0.17, 0.12, 0.024, [0.55, 0.54, 0.5]);
    const n = new Batch();
    for (let i = 0; i < 150; i++) {
      const a = r() * 6.28,
        d = Math.sqrt(r()) * 0.115,
        h = 0.03 + (0.115 - d) * 0.42 * r(),
        a2 = a + 0.7 + r();
      n.beam(
        [X + x + Math.cos(a) * d, y + h, Z + 0.18 + Math.sin(a) * d],
        [X + x + Math.cos(a2) * d * 0.7, y + h + 0.012, Z + 0.18 + Math.sin(a2) * d * 0.7],
        0.0065,
        [
          [0.36, 0.17, 0.05],
          [0.44, 0.23, 0.08],
          [0.29, 0.13, 0.04],
        ][i % 3],
      );
    }
    for (let i = 0; i < 16; i++) {
      const a = r() * 6.28,
        d = r() * 0.1;
      n.box(
        X + x + Math.cos(a) * d,
        y + 0.065 - d * 0.2,
        Z + 0.18 + Math.sin(a) * d,
        0.028,
        0.006,
        0.018,
        [
          [0.42, 0.5, 0.18],
          [0.46, 0.26, 0.18],
        ][i % 2],
      );
    }
    for (let i = 0; i < 12; i++)
      n.beam(
        [X + x + (r() - 0.5) * 0.04, y + 0.085, Z + 0.18 + (r() - 0.5) * 0.04],
        [X + x + (r() - 0.5) * 0.06, y + 0.092, Z + 0.18 + (r() - 0.5) * 0.06],
        0.006,
        [0.62, 0.05, 0.1],
      );
    const m = n.mesh(litMat());
    m.userData.eat = 1;
    stage.push(m);
  }
  if (id === 'rolls' || id === 'both') {
    const x = id === 'both' ? 0.22 : 0;
    q.box(X + x, y + 0.01, Z + 0.2, 0.3, 0.02, 0.19, [0.2, 0.1, 0.05]);
    for (let i = 0; i < 3; i++) {
      const n = new Batch(),
        px = X + x - 0.088 + i * 0.088,
        pz = Z + 0.2;
      n.add(
        new THREE.CapsuleGeometry(0.033, 0.075, 5, 12),
        M.makeRotationX(Math.PI / 2)
          .setPosition(px, y + 0.055, pz)
          .clone(),
        [0.6, 0.33, 0.09],
      );
      n.add(
        new THREE.CapsuleGeometry(0.024, 0.06, 4, 10),
        M.makeRotationX(Math.PI / 2)
          .setPosition(px, y + 0.068, pz)
          .clone(),
        [0.72, 0.45, 0.14],
      );
      n.add(
        new THREE.SphereGeometry(0.02, 10, 8),
        M.makeTranslation(px, y + 0.052, pz + 0.072).clone(),
        [0.8, 0.56, 0.1],
        0.12,
      );
      n.beam([px, y + 0.046, pz + 0.085], [px + 0.004, y + 0.022, pz + 0.098], 0.014, [0.8, 0.56, 0.1], 0.1);
      const m = n.mesh(litMat());
      m.userData.roll = i;
      stage.push(m);
    }
  }
  if (id === 'soda') {
    cyl(0, 0.09, 0.2, 0.036, 0.028, 0.18, [0.1, 0.62, 0.2], 0.35);
    for (let i = 0; i < 4; i++)
      q.box(
        X + (i % 2) * 0.026 - 0.013,
        y + 0.168,
        Z + 0.19 + (i >> 1) * 0.022,
        0.022,
        0.02,
        0.02,
        [0.7, 0.85, 0.75],
        0.2,
      );
    q.beam([X, y + 0.05, Z + 0.2], [X + 0.03, y + 0.27, Z + 0.21], 0.008, [0.7, 0.1, 0.1]);
  }
  q.beam([X + 0.02, y + 0.012, Z + 0.33], [X + 0.24, y + 0.012, Z + 0.34], 0.007, [0.45, 0.3, 0.14]);
  q.beam([X + 0.02, y + 0.012, Z + 0.345], [X + 0.24, y + 0.012, Z + 0.352], 0.007, [0.45, 0.3, 0.14]);
  g.add(q.mesh(litMat()), ...stage);
  if (id !== 'soda')
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(0.1, 0.12),
        new THREE.MeshBasicMaterial({ map: puff(), transparent: true, opacity: 0.1, depthWrite: false }),
      );
      m.position.set(X + (id === 'both' && i % 2 ? 0.2 : id === 'both' ? -0.2 : 0) + (i - 3) * 0.02, 0.9, Z + 0.2);
      m.userData.steam = i * 0.067 + 0.001;
      m.renderOrder = 4;
      g.add(m);
    }
  return g;
}
let pf;
const puff = () =>
  (pf ||= canvasTex(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,240,220,.8)');
    g.addColorStop(1, 'rgba(255,240,220,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  }));
const foodIcon = (id) => (c) => {
  const O = (col, x, y, a, b2) => {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y, a, b2, 0, 0, 7);
    c.fill();
  };
  if (id === 'soda') return icon('soda')(c);
  const y = (x, k) => {
      O('#d9d6cb', x, 22, 11 * k, 5 * k);
      O('#7a4216', x, 18, 8 * k, 5 * k);
      O('#9c5a22', x - 1, 16, 6 * k, 3 * k);
      O('#c8202a', x, 14, 2.5 * k, 1.5 * k);
    },
    r = (x, k) => {
      for (let i = 0; i < 3; i++) {
        O('#b06a20', x - 7 * k + i * 7 * k, 19, 3.6 * k, 6 * k);
        O('#d8923a', x - 7 * k + i * 7 * k, 17, 2.4 * k, 4 * k);
        O('#ffd24a', x - 7 * k + i * 7 * k, 24, 2 * k, 1.5 * k);
      }
    };
  if (id === 'yaki') y(16, 1.2);
  if (id === 'rolls') r(16, 1.25);
  if (id === 'both') {
    y(10, 0.8);
    r(23, 0.75);
  }
};
function bite() {
  bites--;
  G.audio?.hit?.(900, 0.06, 0.08);
  const k = bites / flags.full,
    eat = plate.children.filter((m) => m.userData.eat),
    roll = plate.children.filter((m) => m.userData.roll != null);
  eat.forEach((m) => {
    m.scale.set(1, 1, 1);
    m.scale.y = 0.05 + 0.95 * k;
    m.position.y = 0.735 * (1 - m.scale.y);
  });
  roll.forEach((m, i) => {
    m.visible = i < Math.ceil(k * roll.length);
  });
  const a = pals[0]?.name,
    o = pals[1]?.name;
  if (bites === flags.full - 1)
    G.sub(
      '',
      {
        yaki: "That's really good.",
        rolls: 'So much cheese.',
        both: 'They go great together.',
        soda: 'Cold and sweet.',
      }[flags.id],
      3,
    );
  else if (bites === flags.full - 3 && a && !flags.said) {
    flags.said = 1;
    const [p, q] = EATS[(S().night >> 1) % EATS.length](a, o);
    G.talk([...p, ...q]);
  } else if (bites === 2 && a && S().night > 1 && flags.said === 1) {
    flags.said = 2;
    G.talk([
      ...say(
        'Obasan',
        '今夜はどこか行くの？\n"Are you going to the meet tonight? Some customers were talking about it."',
      ),
      { who: '', text: clue(S(), 3) },
    ]);
  }
  if (bites <= 0) {
    W.remove(plate);
    plate = null;
    if (flags.id !== 'soda') {
      G.catchItem('rolls');
      S().ate = (S().ate || 0) + 1;
      G.store();
    }
    after.push([0.6, () => G.sub('Obasan', 'また来てね。\n"Come again soon!"', 2.5)]);
  }
}
