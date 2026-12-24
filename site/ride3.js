// The docks at night. Inside the gate is for sliding; the road outside it is for racing. You arrive in your own tired car.
import { booth } from './booth.js';
import { cockpit } from './cockpit.js';
import { meet } from './meet.js';
import { THREE, uni, Batch, litMat, glows, rng, signMat, sodium } from './common.js';
import { groundMat, board, picker, dawnDome } from './land.js';
import { makeCar, ownCar, lookKey, makeTow, TYPES, meetLook } from './cars.js';
import { cone } from './ride2.js';
import { haze } from './air.js';
import { named, makePerson, extra } from './people.js';
import { walk, face } from './walk.js';
import { D as DR, angle, step, puffs, marks, trail, seatCar, swing, goTo, overlap, bump, against } from './drive.js';
import { tune, state, LIMP, exhaust, turbo } from './parts.js';
import { story, heading, wayHome } from './story.js';

const V = new THREE.Vector3(),
  W = new THREE.Vector3(),
  R3 = Math.PI / 180,
  EIGHT = { x: 0, z: 6, a: 31, b: 34 },
  LINE = { x: -96, end: 304, z: [87, 93] };
// where you can be: the yard, the way out through the gate, the road
const AREA = [
  [-172, 172, -50, 46],
  [-152, -108, 40, 86],
  [-190, 440, 79.5, 100.5],
];
const TUNE = {
  tash: { a: 6.6, top: 46, slide: 1.8, yaw: 1.15, angle: 0.62, loose: 10, spin: 4 },
  s1: { a: 6.3, top: 44, slide: 1.75, yaw: 1.25, angle: 0.72, loose: 9, spin: 3 },
  s2: { a: 7.3, top: 50, slide: 1.55, yaw: 1.4, angle: 0.85, loose: 15, spin: 6 },
  s3: { a: 8.8, top: 58, slide: 1.35, yaw: 1.6, angle: 1.0, loose: 24, spin: 10 },
};
let air;
let pick,
  L,
  cars,
  own,
  by,
  cast,
  starter,
  bent,
  blink,
  cur,
  talkTo,
  pull,
  body,
  seat,
  camM,
  t,
  flags,
  cones,
  people,
  smoke,
  skid,
  solids,
  dawn,
  sky,
  home,
  race,
  park,
  F0,
  cam3,
  slideT,
  best;

let G3,
  sato = 0,
  satoT = 0,
  lone = false;
// nearest spot inside the area you're allowed in, or null if you're in it already
function inside(x, z, rad) {
  let best = null,
    d = 1e9;
  for (const [x0, x1, z0, z1] of AREA) {
    const px = G3.clamp(x, x0 + rad, x1 - rad),
      pz = G3.clamp(z, z0 + rad, z1 - rad),
      q = Math.hypot(px - x, pz - z);
    if (q < 1e-6) return null;
    if (q < d) {
      d = q;
      best = [px, pz, d];
    }
  }
  return best;
}
function strain(v) {
  // it told you to stop. This is what happens if you don't
  if (tow.st) return;
  const was = flags.strain;
  flags.strain = Math.min(1, was + v);
  if (!was && flags.strain) G3.sub('Kenji', "That doesn't sound good. No more drifting, just take it home!");
  else if (was < 0.5 && flags.strain >= 0.5) G3.sub('Tasha', "Nick, your car's smoking! Take it easy.");
  if (flags.strain < 1) return;
  tow.st = 1;
  tow.t = 0;
  G3.save.damage = 1;
  G3.audio?.hit(180, 0.5, 0.5, 'lowpass');
  G3.rumble(1, 1, 500);
  flags.shake = 1;
  G3.sub('Dex', "Yep, that's not starting again.");
  G3.sub('Kenji', "Don't worry about it. I'll call a tow truck.");
  if (race?.me === own) endRace();
  if (seat !== own) take(own);
  camM = 0;
}
// the truck comes, the driver bows, the car goes on the bed, and you all ride out together
function towing(dt, G, scene) {
  tow.t += dt;
  const c = own;
  if (tow.st === 1) {
    c.vx *= Math.exp(-dt * 1.6);
    c.vy *= Math.exp(-dt * 3);
    c.r *= Math.exp(-dt * 3);
    if (tow.t > 6.5) {
      tow.st = 2;
      tow.t = 0;
      const road = c.z > 60,
        a = road ? -Math.PI / 2 : Math.atan2(-130 - c.x, -(20 - c.z)),
        far = Math.hypot(c.x + 130, c.z - 20) < 24;
      Object.assign(tow, {
        x: road ? c.x - 60 : far ? -130 : c.x + Math.sin(a) * 52,
        z: road ? 87 : far ? 78 : c.z - Math.cos(a) * 52,
        vx: 9,
        vy: 0,
        r: 0,
        spin: 0,
        steer: 0,
        rpm: 1500,
        load: 0,
      });
      tow.h = Math.atan2(c.x - tow.x, -(c.z - tow.z));
      tow.g.visible = true;
      tow.snd = G.audio?.car([44, 2, 'triangle']);
    }
  } else if (tow.st === 2) {
    const d = Math.hypot(c.x - tow.x, c.z - tow.z),
      n = [(tow.x - c.x) / d, (tow.z - c.z) / d];
    goTo(tow, c.x + n[0] * 7.4, c.z + n[1] * 7.4, tow.h, dt, 11);
    if ((d < 8.6 && tow.vx < 1.2) || tow.t > 16) {
      tow.st = 3;
      G.sub('', ''.padEnd(1), 0.1);
      driver.g.visible = true;
      const s = Math.cos(tow.h),
        q = Math.sin(tow.h);
      driver.at(tow.x + s * 1.7 + q * 2.2, tow.z + q * 1.7 - s * 2.2, tow.h, 'stand');
      G.talk(
        [
          { who: 'Driver', text: 'お待たせいたしました。\n"Thank you for waiting."' },
          {
            who: 'Driver',
            text: 'どうしました？\n"What happened?"',
            choices: [
              {
                text: 'I hit the wall',
                then: [{ who: 'Driver', text: '大丈夫、よくあります。\n"That\'s okay, it happens a lot."' }],
              },
              {
                text: "I didn't stop when they told me to",
                then: [{ who: 'Driver', text: 'ははは。楽しかったでしょう。\n"Ha ha! I bet it was fun, though."' }],
              },
            ],
          },
        ],
        () =>
          G.cut(() => {
            tow.st = 4;
            tow.t = 0;
            driver.g.visible = false;
            tow.vx = 0;
            const out = tow.z > 60;
            if (!out) {
              tow.h = Math.atan2(-130 - tow.x, -(30 - tow.z));
            } else tow.h = -Math.PI / 2;
            G.catchItem('tow');
            G.sub('Kenji', "I'll ride back with you.");
          }, 0.8),
      );
    }
  } else if (tow.st === 4) {
    if (tow.t > 1) {
      const way =
        tow.z > 72 ? [-240, 87] : tow.z > 40 || Math.hypot(tow.x + 130, tow.z - 38) < 7 ? [-130, 84] : [-130, 36];
      const [x, z] = way;
      goTo(tow, x, z, tow.h, dt, 10);
      if (tow.t > 13 || tow.x < -165) {
        G.save.towed = 1;
        G.save.damage = 1;
        G.store();
        if (!home) home = 0.01;
      }
    }
  }
  if (tow.st > 1) {
    tow.g.position.set(tow.x, 0, tow.z);
    tow.g.rotation.y = -tow.h;
    tow.beacon.visible = Math.sin(t * 9) > -0.2;
    for (const [w, m] of tow.wheels) w.rotation.x = m > 0 ? tow.spin : -tow.spin;
    const e = Math.hypot(tow.x - G.cam.position.x, tow.z - G.cam.position.z);
    tow.snd?.set(e, 0, 0, 0.2 + tow.vx * 0.03);
  }
  if (tow.st === 4) {
    c.x = tow.x - Math.sin(tow.h) * tow.back;
    c.z = tow.z + Math.cos(tow.h) * tow.back;
    c.h = tow.h;
    c.vx = c.vy = c.r = 0;
    c.steer = 0;
  }
}
function hurt(hit) {
  // only your own car keeps the marks
  const S = G3.save,
    was = state(S.damage);
  S.damage = Math.min(1, S.damage + Math.max(0, hit - 1.5) * 0.011);
  own.tune = tune(S.parts, S.damage, S);
  const now = state(S.damage);
  G3.rumble(Math.min(1, hit * 0.09), 0.4, 180);
  if (was === 'limping' && hit > 2) strain(0.3);
  if (now === was) return;
  G3.store();
  if (now === 'scuffed') G3.sub('Dex', "That'll buff out.");
  else if (now === 'hurt') G3.sub('Kenji', "Something's dragging on your car. Take it easy for a bit.");
  else {
    G3.sub('Kenji', "That's enough. Stop drifting and get it home.", 5);
    G3.catchItem('limp');
    if (race?.me === own) endRace();
  }
}
function solid(c, G) {
  // walls, containers, the edge, other cars
  const rad = 1.9;
  let hit = 0;
  const push = (nx, nz, d) => {
    c.x += nx * d;
    c.z += nz * d;
    const sh = Math.sin(c.h),
      ch = Math.cos(c.h);
    let gx = sh * c.vx + ch * c.vy,
      gz = -ch * c.vx + sh * c.vy;
    const vn = gx * nx + gz * nz;
    if (vn < 0) {
      gx -= 1.35 * vn * nx;
      gz -= 1.35 * vn * nz;
      gx *= 0.93;
      gz *= 0.93;
      c.vx = sh * gx - ch * gz;
      c.vy = ch * gx + sh * gz;
      c.r += (Math.random() - 0.5) * 0.6;
      c.dr *= 0.6;
      hit = Math.max(hit, -vn);
    }
  };
  {
    const q = inside(c.x, c.z, rad);
    if (q) push((q[0] - c.x) / q[2], (q[1] - c.z) / q[2], q[2]);
  }
  for (const box of solids) {
    const q = against(c, box);
    if (q) push(q.x, q.z, q.d);
  }
  for (const o of cars)
    if (o !== c) {
      const q = overlap(c, o);
      if (q) {
        const sh = Math.sin(o.h),
          ch = Math.cos(o.h),
          v = bump(c, q.x, q.z, q.d, sh * o.vx + ch * o.vy, -ch * o.vx + sh * o.vy);
        if (v > 0.5) {
          hit = Math.max(hit, v);
          c.dr *= 0.8;
        }
      }
    }
  for (const k of cones) {
    const dx = k.x - c.x,
      dz = k.z - c.z;
    if (dx * dx + dz * dz < 3.2 && !k.v) {
      const sh = Math.sin(c.h),
        ch = Math.cos(c.h);
      k.v = [(sh * c.vx + ch * c.vy) * 0.8 + dx, 2 + Math.random() * 2.5, (-ch * c.vx + sh * c.vy) * 0.8 + dz];
      k.w = [Math.random() * 9, Math.random() * 9];
      k.age = 0;
      G.audio?.hit(700, 0.16, 0.12);
    }
  }
  if (hit > 1.5) {
    G.audio?.hit(260, Math.min(0.5, hit * 0.05), 0.3, 'lowpass');
    flags.shake = Math.min(1, hit * 0.08);
    if (c === own && c === seat) hurt(hit);
  }
}

// the good driver: a figure eight, sideways all the way round
function showoff(c, dt) {
  c.ph = (c.ph + dt * (0.52 + 0.05 * Math.sin(t * 0.7))) % (Math.PI * 2);
  const P = (f) => [EIGHT.x + EIGHT.a * Math.sin(f), EIGHT.z + EIGHT.b * 0.5 * Math.sin(2 * f)],
    a = P(c.ph),
    b2 = P(c.ph + 0.02),
    d = P(c.ph + 0.04),
    h0 = Math.atan2(b2[0] - a[0], -(b2[1] - a[1])),
    h1 = Math.atan2(d[0] - b2[0], -(d[1] - b2[1])),
    v = (Math.hypot(b2[0] - a[0], b2[1] - a[1]) / 0.02) * 0.53,
    k = angle(h1 - h0) / 0.02;
  const want = G3.clamp(k * 0.42, -0.82, 0.82);
  c.sl = G3.mix(c.sl || 0, want, dt * 4.2);
  const mixIn = Math.min(1, (c.join = (c.join || 0) + dt * 0.5));
  c.x = G3.mix(c.x, a[0], mixIn);
  c.z = G3.mix(c.z, a[1], mixIn);
  const h = h0 + c.sl;
  c.r = angle(h - c.h) / Math.max(dt, 0.001);
  c.h = mixIn < 1 ? c.h + angle(h - c.h) * dt * 5 : h;
  c.vx = v * Math.cos(c.sl);
  c.vy = -v * Math.sin(c.sl);
  c.steer = G3.clamp(-c.sl * 0.75, -0.6, 0.6);
  c.slip = 1 + Math.abs(c.sl) * 11;
  c.spin -= (v / c.t.r) * dt;
  c.spinR = (c.spinR || 0) - 46 * dt;
  c.rpm = 5200 + 1300 * Math.sin(t * 2.1) + 500 * Math.abs(c.sl);
  c.load = 0.7 + 0.3 * Math.abs(c.sl);
  c.ax = 1.5;
}

export const docks = {
  id: 'docks',
  label: 'Next: the docks',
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
  build(G) {
    G3 = G;
    const w = this.world,
      r = rng(77),
      b = new Batch(),
      lit = [],
      P = [],
      K = [];
    L = [];
    solids = [];
    const steel = [0.2, 0.21, 0.22],
      conc = [0.3, 0.29, 0.27];
    sky = dawnDome();
    w.add(sky.mesh);
    const rect = (x0, x1, z0, z1, y, kind) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute(
        'position',
        new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3),
      );
      g.setAttribute(
        'aG',
        new THREE.Float32BufferAttribute(
          [z1, x0, kind, z1, x1, kind, z0, x1, kind, z1, x0, kind, z0, x1, kind, z0, x0, kind],
          3,
        ),
      );
      const m = new THREE.Mesh(g, groundMat());
      m.frustumCulled = false;
      w.add(m);
    };
    rect(-260, 520, -52, 150, 0, 5);
    {
      const g = new THREE.BufferGeometry(),
        x0 = -230,
        x1 = 520,
        z0 = 83,
        z1 = 97;
      g.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(
          [x0, 0.012, z1, x1, 0.012, z1, x1, 0.012, z0, x0, 0.012, z1, x1, 0.012, z0, x0, 0.012, z0],
          3,
        ),
      );
      g.setAttribute(
        'aG',
        new THREE.Float32BufferAttribute(
          [
            [x0, z1],
            [x1, z1],
            [x1, z0],
            [x0, z1],
            [x1, z0],
            [x0, z0],
          ].flatMap(([x, z]) => [(z - 90) * 0.52, x + 1200, 0]),
          3,
        ),
      );
      const m = new THREE.Mesh(g, groundMat());
      m.frustumCulled = false;
      w.add(m);
    }
    rect(-1100, 1100, -1200, -52.2, -2.6, 4);
    const paint = (x0, x1, z0, z1, c = [0.5, 0.5, 0.48], e = 0) =>
      b.quad([x0, 0.01, z1], [x1, 0.01, z1], [x1, 0.01, z0], [x0, 0.01, z0], c, e);
    // the edge, bollards, the drag strip
    b.box(0, 0.14, -51.4, 520, 0.3, 0.8, [0.42, 0.33, 0.05]);
    for (let x = -250; x < 250; x += 4) b.box(x, 0.3, -51.4, 2, 0.02, 0.82, [0.03, 0.03, 0.03]);
    b.box(0, -1.4, -51.9, 520, 2.8, 0.4, [0.16, 0.15, 0.14]);
    for (let x = -160; x <= 160; x += 16) {
      b.add(
        new THREE.CylinderGeometry(0.26, 0.34, 0.65, 12),
        new THREE.Matrix4().setPosition(x, 0.34, -49.8),
        [0.05, 0.05, 0.055],
      );
      b.add(
        new THREE.CylinderGeometry(0.4, 0.4, 0.16, 12),
        new THREE.Matrix4().setPosition(x, 0.7, -49.8),
        [0.05, 0.05, 0.055],
      );
    }
    for (const x of [LINE.x + 2.6, LINE.end])
      for (let i = 0; i < 14; i++)
        for (let j = 0; j < 2; j++)
          if ((i + j) % 2)
            b.quad(
              [x + j * 0.6, 0.03, 83.4 + (i + 1) * 0.94],
              [x + j * 0.6 + 0.6, 0.03, 83.4 + (i + 1) * 0.94],
              [x + j * 0.6 + 0.6, 0.03, 83.4 + i * 0.94],
              [x + j * 0.6, 0.03, 83.4 + i * 0.94],
              [0.62, 0.62, 0.6],
            );
    // what years of nights leave on the yard: rubber in long arcs, oil, drain covers, worn-out parking paint
    {
      const q = rng(311),
        flat = (x, z, ang, len, wid, col, y = 0.011) => {
          const c = (Math.cos(ang) * len) / 2,
            s = (Math.sin(ang) * len) / 2,
            u = (-Math.sin(ang) * wid) / 2,
            v = (Math.cos(ang) * wid) / 2;
          b.quad(
            [x - c + u, y, z - s + v],
            [x + c + u, y, z + s + v],
            [x + c - u, y, z + s - v],
            [x - c - u, y, z - s - v],
            col,
            0,
          );
        };
      const arc = (cx, cz, rx, rz, from, turn) => {
        for (const wheel of [0, 1.35])
          for (let i = 0; i < 26; i++) {
            const t0 = from + (turn * i) / 26,
              t1 = from + (turn * (i + 1)) / 26,
              at = (t) => [cx + Math.cos(t) * (rx + wheel), cz + Math.sin(t) * (rz + wheel)],
              [x0, z0] = at(t0),
              [x1, z1] = at(t1);
            if (z0 > -49 && z0 < 45)
              flat(
                (x0 + x1) / 2,
                (z0 + z1) / 2,
                Math.atan2(z1 - z0, x1 - x0),
                Math.hypot(x1 - x0, z1 - z0) + 0.05,
                0.26 * Math.sin((3.1416 * (i + 1)) / 27) + 0.05,
                [0.028, 0.026, 0.028],
              );
          }
      };
      for (const m of [-1, 1])
        for (let i = 0; i < 3; i++)
          arc(
            EIGHT.x + m * EIGHT.a * 0.6 + q() * 5,
            EIGHT.z + q() * 5,
            13 + q() * 7,
            12 + q() * 8,
            q() * 6.3,
            2 + q() * 3.5,
          );
      for (let i = 0; i < 16; i++)
        arc(-140 + q() * 280, -30 + q() * 60, 5 + q() * 9, 5 + q() * 9, q() * 6.3, 1.2 + q() * 4);
      for (let i = 0; i < 90; i++) {
        const x = -165 + q() * 330,
          z = -46 + q() * 88;
        for (let j = 0; j < 4; j++)
          flat(
            x + q() * 1.2,
            z + q() * 1.2,
            q() * 3.1,
            0.3 + q() * 1.1,
            0.2 + q() * 0.6,
            [0.04, 0.036, 0.034],
            0.012 + j * 0.0004,
          );
      }
      for (let x = -150; x <= 150; x += 25)
        for (const z of [-36, 22]) {
          flat(x + q() * 6, z + q() * 6, 0, 1.1, 1.1, [0.09, 0.085, 0.08], 0.014);
          for (let k = -2; k <= 2; k++) flat(x + q() * 0.02, z + k * 0.2, 0, 0.9, 0.06, [0.02, 0.02, 0.02], 0.016);
        }
      // bays along the sea edge and under the sheds, half of the paint gone
      for (const [z0, z1] of [
        [-48, -42.5],
        [38.5, 44],
      ])
        for (let x = -150; x <= 150; x += 3.4) {
          if (Math.abs(x) < 52 && z0 > 0) continue;
          for (let z = z0; z < z1 - 0.3; z += 0.9)
            if (q() < 0.7) flat(x, z + 0.42, 1.5708, 0.84, 0.11, [0.36, 0.36, 0.33], 0.013);
        }
    }
    // across the water: the container port, its cranes, stacks and lit sheds
    {
      const q = rng(512),
        dark = [0.045, 0.06, 0.085],
        red = [0.11, 0.05, 0.045];
      for (let x = -520; x <= 520; x += 26) {
        const h = 6 + q() * 14,
          z = -185 - q() * 30;
        b.box(x + q() * 8, h / 2 - 2.6, z, 22, h, 12, dark, 0.06);
        for (let j = 0; j < 9; j++)
          if (q() < 0.3)
            b.box(
              x - 8 + j * 2.1,
              q() * h * 0.7,
              z + 6.1,
              1.1,
              0.8,
              0.1,
              q() < 0.7 ? [1, 0.72, 0.38] : [0.7, 0.85, 1],
              1.6,
            );
      }
      for (const x of [-330, -190, -40, 110, 265]) {
        const z = -160;
        for (const e of [-11, 11]) b.box(x + e, 18, z, 2, 42, 2, red, 0.25);
        b.box(x, 36, z, 26, 2.4, 3, red, 0.25);
        b.beam([x - 34, 41, z], [x + 30, 41, z], 1.4, red);
        b.beam([x, 37, z], [x, 56, z], 1.2, red);
        for (const e of [-34, 30]) b.beam([x, 56, z], [x + e, 41, z], 0.35, red);
        b.box(x, 56.8, z, 1.4, 1.4, 1.4, [1, 0.12, 0.08], 4);
        b.box(x - 34, 41, z, 1, 1, 1, [1, 0.12, 0.08], 3);
        for (let e = -30; e <= 27; e += 9.5) b.box(x + e, 40, z + 1.2, 0.9, 0.5, 0.5, [1, 0.9, 0.6], 3);
      }
    }
    // the way out, and the road: a gate that hasn't been shut in years, lamps down one side
    for (const x of [-152.6, -107.4]) {
      b.box(x, 1.5, 46.6, 1.1, 3, 1.1, conc);
      b.box(x, 1.2, 62, 0.25, 2.4, 30, [0.26, 0.26, 0.25]);
    }
    b.box(-103, 1.1, 47.2, 10, 1.9, 0.12, steel);
    for (let i = 0; i < 12; i++) b.box(-107.6 + i * 0.85, 1.1, 47.1, 0.07, 2.0, 0.07, [0.4, 0.33, 0.05]);
    {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(4.6, 1.3),
        signMat(board('通用門', 'GATE 3', '#e9e4d4', '#20262c'), 0.7),
      );
      m.position.set(-152.4, 3.7, 46.0);
      m.rotation.y = Math.PI;
      w.add(m);
    }
    b.box(150, 0.7, 101.6, 760, 1.4, 0.3, [0.27, 0.27, 0.26]);
    b.box(150, 0.12, 82.4, 520, 0.24, 0.3, conc);
    for (let x = -170; x <= 440; x += 38) {
      b.box(x, 4.2, 102.4, 0.22, 8.4, 0.22, steel);
      b.beam([x, 8.2, 102.4], [x, 8.6, 98.6], 0.12, steel);
      b.box(x, 8.5, 98.4, 0.5, 0.14, 1.1, [1, 0.46, 0.03], 6);
      L.push({ p: [x, 8.2, 97.6], c: sodium(4.0), r: 9.5 });
      lit.push({ p: [x, 8.4, 98.2], c: sodium(1.6), s: 8 });
    }
    L.push({ p: [-130, 6, 63], c: sodium(2.5), r: 8 });
    for (let i = 0; i < 9; i++) {
      const x = 180 + i * 34,
        h = 7 + r() * 5;
      b.box(x, h / 2, 66, 28, h, 22, [0.13, 0.14, 0.145]);
      for (const v of [0.35, 0.6, 0.83])
        for (let j = 0; j < 8; j++)
          b.box(x - 12 + j * 3.4, h * v, 54.95, 1.8, 1.0, 0.1, r() < 0.2 ? [1, 0.8, 0.5] : [0.03, 0.035, 0.045], 0.3);
    }
    for (let i = 0; i < 17; i++) {
      const x = -230 + i * 44,
        h = 5 + r() * 7;
      b.box(x, h / 2, 122, 36, h, 18, [0.1, 0.105, 0.11]);
      for (let j = 0; j < 5; j++)
        if (r() < 0.25) b.box(x - 14 + j * 7, h * 0.6, 112.9, 2.2, 1.3, 0.1, [0.8, 0.95, 1], 0.4);
    }
    // sheds along the back
    [-78, -26, 26, 78, 130].forEach((x, i) => {
      b.box(x, 5, 62, 48, 10, 28, [0.16, 0.175, 0.18]);
      b.quad([x - 24.5, 10, 47.6], [x + 24.5, 10, 47.6], [x + 24.5, 13, 62], [x - 24.5, 13, 62], [0.08, 0.085, 0.09]);
      for (let k = 0; k < 24; k++) b.box(x - 23 + k * 2, 5, 47.95, 0.12, 10, 0.1, [0.11, 0.12, 0.125]);
      for (const o of [-12, 12]) {
        b.box(x + o, 2.8, 47.9, 9, 5.6, 0.2, i === 1 && o > 0 ? [0.02, 0.02, 0.022] : [0.21, 0.13, 0.09]);
        for (let k = 0; k < 9; k++) b.box(x + o - 4 + k, 2.8, 47.78, 0.06, 5.5, 0.05, [0.12, 0.08, 0.055]);
        b.box(x + o, 6.6, 47.6, 1.1, 0.2, 0.7, [1, 0.46, 0.03], 4);
        L.push({ p: [x + o, 6.2, 46.6], c: sodium(2.2), r: 7 });
        lit.push({ p: [x + o, 6.4, 47.2], c: sodium(0.9), s: 5 });
      }
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(4, 4),
        signMat(board(String(i + 1), '', '#d8d8d0', '#20262c', 256, 256), 0.2),
      );
      m.position.set(x, 7.6, 47.7);
      m.rotation.y = Math.PI;
      w.add(m);
      // a row of high windows, a few left on, and the name painted big across the wall
      for (let k = 0; k < 10; k++)
        b.box(x - 20 + k * 4.4, 8.9, 47.75, 2.2, 0.9, 0.1, r() < 0.3 ? [1, 0.82, 0.52] : [0.025, 0.03, 0.04], 0.5);
      const name = new THREE.Mesh(
        new THREE.PlaneGeometry(13, 2.4),
        signMat(
          board(
            ['北港倉庫', '丸和運輸', '第三埠頭', '火気厳禁', '安全第一'][i],
            '',
            '#c9c6b8',
            i === 3 ? '#8c1a14' : '#1c2733',
            1040,
            192,
            'heavy',
          ),
          0.3,
        ),
      );
      name.position.set(x, 6.0, 47.6);
      name.rotation.y = Math.PI;
      w.add(name);
      // a phone booth on the warehouse street
      if (i === 2) {
        L.push(booth(b, w, x + 17, 46.4, Math.PI));
        solids.push([x + 16.3, x + 17.7, 45.7, 47.1]);
      }
      // drums and pallets left along the wall
      for (let k = 0; k < 5; k++) {
        const u = x + 2 + (k % 3) * 0.75 - (i % 2) * 7,
          v = k > 2 ? 1.35 : 0.45;
        {
          const c = k % 2 ? [0.06, 0.16, 0.1] : [0.22, 0.07, 0.04],
            x0 = u + (k > 2 ? 0.35 : 0);
          b.post(x0, v, 47.1, 0.34, 0.9, c);
          for (const o of [-0.22, 0.22, 0.45])
            b.post(
              x0,
              v + o,
              47.1,
              0.355,
              0.035,
              c.map((q) => q * 0.6),
            );
        }
      }
      for (let k = 0; k < 4; k++)
        b.box(x - 2.6 - (i % 2) * 5, 0.12 + k * 0.22, 47.1, 1.3, 0.16, 1.0, [0.2, 0.13, 0.07]);
    });
    // light masts
    for (const x of [-120, -60, 0, 60, 120]) {
      const z = x % 120 === 0 ? 40 : -44;
      b.box(x, 9, z, 0.35, 18, 0.35, steel);
      solids.push([x - 0.2, x + 0.2, z - 0.2, z + 0.2]);
      for (const o of [-0.9, -0.3, 0.3, 0.9]) b.box(x + o, 18, z, 0.5, 0.4, 0.5, [1, 0.46, 0.03], 7);
      L.push({ p: [x, 17.4, z], c: sodium(7.0), r: 16 });
      lit.push({ p: [x, 18, z], c: sodium(2.4), s: 15 });
    }
    const cc = [
      [0.3, 0.08, 0.06],
      [0.06, 0.13, 0.28],
      [0.3, 0.17, 0.05],
      [0.1, 0.22, 0.15],
      [0.26, 0.26, 0.25],
    ];
    for (const [x, z, n, m] of [
      [-164, 24, 1, 3],
      [164, 24, 1, 3],
      [158, 2, 1, 2],
      [-96, 38, 4, 1],
      [104, 38, 5, 1],
    ]) {
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++)
          for (let v = 0, top = 1 + Math.floor(r() * 3.4); v < top; v++) {
            const X = x + i * 6.3,
              Z = z + j * 2.7,
              c = cc[Math.floor(r() * 5)];
            b.box(X, 1.3 + v * 2.6, Z, 6, 2.55, 2.5, c);
            for (let k = 0; k < 9; k++)
              for (const e of [-1.27, 1.27])
                b.box(
                  X - 2.7 + k * 0.67,
                  1.3 + v * 2.6,
                  Z + e,
                  0.3,
                  2.4,
                  0.06,
                  c.map((q) => q * 0.7),
                );
          }
      solids.push([x - 3, x + (n - 1) * 6.3 + 3, z - 1.3, z + (m - 1) * 2.7 + 1.3]);
    }
    // two fishing boats tied up, their lamps out for now
    for (const [x, s] of [
      [-92, 1],
      [118, -1],
    ]) {
      b.box(x, -1.0, -57.5, 26, 2.6, 5.6, [0.4, 0.41, 0.42]);
      b.box(x, -0.1, -57.5, 26.3, 0.5, 5.8, [0.06, 0.13, 0.26]);
      b.box(x + s * 5, 1.9, -57.5, 6, 3.4, 4, [0.42, 0.42, 0.42]);
      b.box(x + s * 5, 2.6, -55.45, 4.6, 1, 0.1, [0.9, 0.85, 0.6], 0.5);
      for (const y of [2.6]) b.beam([x - 12, y, -55.6], [x + 12, y, -55.6], 0.06, steel);
      for (let i = 0; i < 15; i++) {
        b.add(
          new THREE.SphereGeometry(0.21, 8, 6),
          new THREE.Matrix4().makeScale(1, 1.3, 1).setPosition(x - 11 + i * 1.6, 2.2, -55.6),
          [0.7, 0.8, 0.8],
          0.12,
        );
      }
      b.beam([x - s * 9, 0, -57.5], [x - s * 9, 7, -57.5], 0.14, steel);
      lit.push({ p: [x - s * 9, 7, -57.5], c: [1.6, 0.1, 0.06], s: 2, b: 0.4 });
    }
    const boats = [];
    for (let i = 0; i < 13; i++) {
      const x = -760 + i * 125 + r() * 60,
        z = -480 - r() * 420;
      for (let j = 0; j < 6; j++) {
        const c = r() < 0.25 ? [0.9, 1.9, 1.5] : [2.0, 2.2, 2.3];
        boats.push(
          { p: [x + j * 3.6, 2 + (j % 2), z], c, s: 13 },
          { p: [x + j * 3.6, -10 - (j % 3) * 6, z], c: c.map((v) => v * 0.09), s: 17 },
        );
      }
      boats.push({ p: [x + 10, 7, z], c: [0.2, 0.25, 0.27], s: 190 });
    }
    this.boats = glows(boats, 0.0002);
    w.add(this.boats);

    // everyone else: a row of cars with their lights on, and people
    const crowd = [];
    [
      [-46, 'sedan', 0],
      [-39, 'kei', 1],
      [-32, 'rounds', 0],
      [-22, 'curvy', 1],
      [22, 'wagon', 1],
      [30, 'slim', 0],
      [38, 'sedan', 1],
      [46, 'rounds', 3],
    ].forEach(([x, n, ci], i) => {
      const c = makeCar(n, TYPES[n].cols[ci], false, i % 2 ? undefined : meetLook(i / 2 + 1, n)),
        h = (r() - 0.5) * 0.2;
      c.g.position.set(x, 0, 34);
      c.g.rotation.y = -h;
      w.add(c.g);
      solids.push([x - 0.9, x + 0.9, 32, 36]);
      if (i % 2 === 0) {
        c.g.add(cone());
        L.push({ p: [x, 0.7, 27], c: [0.75, 0.66, 0.5], r: 5 });
      } else
        c.g.children.slice(-2).forEach((o) => {
          o.visible = false;
        });
      crowd.push(x);
    });
    people = [];
    let k = 0;
    const man = (x, z) => {
      const p = makePerson(extra(k++)).at(x, z, 0);
      w.add(p.g);
      people.push(p);
      return p;
    };
    for (const x of crowd) {
      man(x - 1.7 + r() * 0.5, 30.5 + r());
      if (r() < 0.6) man(x + 1.5 + r(), 31 + r() * 1.5);
    }
    // and the ones who came for the road
    [
      [-84, 80.9, 'sedan', 1],
      [-70, 80.9, 'rounds', 1],
      [-52, 80.9, 'kei', 0],
      [-78, 99.2, 'slim', 1],
      [-62, 99.2, 'curvy', 2],
      [-44, 99.2, 'wagon', 0],
    ].forEach(([x, z, n, ci], i) => {
      const c = makeCar(
          n,
          TYPES[n].cols[ci % TYPES[n].cols.length],
          i % 3 > 0,
          i % 2 ? undefined : meetLook(i / 2 + 4, n),
        ),
        h = z > 90 ? -1.35 : 1.75;
      c.g.position.set(x, 0, z);
      c.g.rotation.y = -h;
      w.add(c.g);
      solids.push([x - 2.2, x + 2.2, z - 0.85, z + 0.85]);
      man(x - 3.4, z + (z > 90 ? -1.1 : 1.1));
      man(x + 3.6, z + (z > 90 ? -1.2 : 1.2));
      if (i % 2) man(x + 4.6, z + (z > 90 ? -0.7 : 0.7));
    });
    starter = makePerson({
      ...extra(4),
      smoke: 0,
      name: 'Starter',
      hair: 'tail',
      top: [0.62, 0.6, 0.55],
      pose: 'drop',
    }).at(LINE.x + 9, 90, -Math.PI / 2);
    w.add(starter.g);
    cast = {};
    for (const n of ['Dex', 'Kenji', 'Mio', 'Tasha', 'Mr. Sato']) {
      cast[n] = named(n);
      w.add(cast[n].g);
    }
    cones = [];
    const cg = new Batch();
    cg.add(
      new THREE.ConeGeometry(0.17, 0.62, 10),
      new THREE.Matrix4().setPosition(0, 0.33, 0),
      [0.75, 0.16, 0.03],
      0.1,
    );
    cg.box(0, 0.02, 0, 0.42, 0.04, 0.42, [0.6, 0.12, 0.03]);
    cg.add(
      new THREE.CylinderGeometry(0.085, 0.115, 0.12, 10),
      new THREE.Matrix4().setPosition(0, 0.36, 0),
      [0.75, 0.75, 0.72],
      0.1,
    );
    const cm = litMat();
    for (const e of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 6.283,
          m = cg.mesh(cm);
        w.add(m);
        cones.push({ m, x0: e * 17.5 + Math.cos(a) * 2.6, z0: EIGHT.z + Math.sin(a) * 2.6 });
      }
    air = haze(L.filter((l) => l.p[1] > 6).map((l) => ({ p: l.p, r: 8, r0: 0.6, c: sodium(0.08) })));
    w.add(b.mesh(litMat()), glows(lit), air);
    DR.smoke = smoke = puffs(w);
    DR.skid = skid = marks(w);
    pick = picker(L);
    tow = makeTow();
    tow.g.visible = false;
    w.add(tow.g);
    driver = makePerson({
      ...extra(2),
      smoke: 0,
      pose: 'stand',
      name: 'Driver',
      hair: 'cap',
      cap: [0.45, 0.17, 0.02],
      top: [0.1, 0.14, 0.24],
      leg: [0.1, 0.14, 0.24],
    });
    driver.g.visible = false;
    w.add(driver.g);
    cars = ['s0', 's1', 's2', 's3', 'tash'].map((n) => {
      const c = makeCar(n, TYPES[n].cols[0]);
      c.name = n;
      c.beam = cone();
      c.g.add(c.beam);
      w.add(c.g);
      return c;
    });
    by = Object.fromEntries(cars.map((c) => [c.name, c]));
    own = by.s0;
    {
      const q = new Batch();
      q.box(0.34, 0.16, -2.27, 1.0, 0.16, 0.1, [0.05, 0.05, 0.055]);
      q.beam([0.75, 0.42, -2.2], [0.74, 0.18, -2.27], 0.025, [0.5, 0.45, 0.3]);
      bent = q.mesh(litMat());
      bent.rotation.z = -0.13;
      own.g.add(bent);
      blink = glows(
        [
          [-0.7, 0.55, -2.25],
          [0.7, 0.55, -2.25],
          [-0.72, 0.72, 2.28],
          [0.72, 0.72, 2.28],
        ].map((p) => ({ p, c: [2.4, 1.1, 0.1], s: 1.5, b: 1.4 })),
      );
      own.g.add(blink);
      ownKey = lookKey({ parts: [] });
    }
  },
  enter() {
    uni.uMode.value = 1;
  },
  leave() {
    this.hush();
    cockpit(null, 0, G3 || {});
  },
  hush() {
    for (const c of [...(cars || []), tow]) {
      c?.snd?.stop();
      if (c) c.snd = null;
    }
  },
  start(G) {
    t = 0;
    flags = {};
    seat = null;
    body = { x: -126, z: 40, h: 0 };
    race = null;
    dawn = 0;
    home = 0;
    camM = 0;
    slideT = 0;
    cam3 = null;
    cur = null;
    talkTo = null;
    pull = 0;
    demo = null;
    this.closing = this.done = false;
    smoke.clear();
    skid.clear();
    this.hush();
    const S = G.save;
    {
      const k = lookKey(S);
      if (k !== ownKey) {
        ownKey = k;
        this.world.remove(own.g);
        const c = ownCar(S);
        c.name = 's0';
        c.beam = cone();
        c.g.add(c.beam, bent, blink);
        this.world.add(c.g);
        cars[cars.indexOf(own)] = c;
        by.s0 = own = c;
      }
    }
    own.g.rotation.set(0, 0, 0);
    tow.st = 0;
    tow.g.visible = driver.g.visible = false;
    flags.strain = 0;
    DR.G = G;
    DR.smoke = smoke;
    DR.skid = skid;
    for (const c of cars) c.tune = TUNE[c.name];
    own.tune = tune(S.parts, S.damage, S);
    const zero = {
      vx: 0,
      vy: 0,
      r: 0,
      w: 0,
      steer: 0,
      gear: 1,
      shift: 0,
      rpm: 850,
      ax: 0,
      spin: 0,
      spinR: 0,
      slip: 0,
      load: 0,
      last: null,
      sl: 0,
      join: 0,
      hot: 0,
      dr: 0,
      inS: 0,
    };
    [
      ['s0', -130, 72, 0],
      ['s1', 11, 23.5, -0.25],
      ['s2', -12, 23.5, 0.3],
      ['s3', 0, 6, Math.PI / 2],
      ['tash', -106, 85.2, START_H],
    ].forEach(([n, x, z, h]) => {
      const c = by[n];
      Object.assign(c, zero, {
        x,
        z,
        h,
        home: [x, z, h],
        ph: 0,
        run: 0,
        rest: 0,
        away: 0,
        mode: n === 's3' ? 'show' : 'wait',
      });
      c.snd = G.audio?.car([{ s0: 64, s1: 72, s2: 76, s3: 88, tash: 62 }[n], 2, 'sawtooth']);
    });
    for (const c of cones) {
      c.x = c.x0;
      c.z = c.z0;
      c.y = 0;
      c.v = null;
      c.m.rotation.set(0, 0, 0);
    }
    cast.Dex.at(8.4, 21.6, -0.3, 'pockets');
    cast.Kenji.at(-9.4, 21.4, 0.3, 'can');
    cast.Mio.at(18.4, 24, -0.2, 'crossed');
    cast.Tasha.at(-101, 82.6, 1.9, 'hips');
    starter.pose = 'stand';
    take(own);
    own.vx = 7;
    own.gear = 1;
    flags.tell = 0;
    lone = G.mode === 'meet';
    sato = story.here('docks') ? 1 : 0;
    satoT = 0;
    cast['Mr. Sato'].at(3.6, 22.6, 0, 'smoke');
    cast['Mr. Sato'].g.visible = sato > 0;
    if (lone) {
      flags.demo = 1;
      for (const n of ['s1', 's2', 's3', 'tash']) {
        by[n].mode = 'off';
        by[n].x = 900;
        by[n].z = 900;
        by[n].snd?.stop();
        by[n].snd = null;
      }
    }
    if (story.final) {
      flags.demo = 1;
      ['s3', 's2', 'tash'].forEach((n, i) => {
        by[n].mode = 'show';
        by[n].ph = i * 2.094;
        by[n].party = i + 1;
      });
      by.tash.x = 14;
      by.tash.z = 0;
    } else for (const c of cars) c.party = 0;
  },
  chart() {
    const c = seat || body;
    if (!c) return null;
    return {
      me: [c.x, c.z, c.h],
      span: 190,
      boxes: solids,
      dots: cars.filter((q) => q !== own).map((q) => [q.x, q.z, '#ff7ac8', 3.5]),
    };
  },
  end: () => ({ title: 'Morning', text: '' }),
  key(k) {
    const G = G3;
    if (k === 'home') {
      if (!home && !tow.st && !G.busy) heading(G, docks, leave);
      return;
    }
    if (G.busy || home || tow.st) return;
    if (k === 'c' && seat) {
      camM = 1 - camM;
      return;
    }
    if (seat && k === 'back') {
      if (cur && cur.car) {
        cur.act();
        return;
      }
      if (Math.hypot(seat.vx, seat.vy) > 3) {
        tell(G, 'Slow down first', 2);
        return;
      }
      const c = seat;
      body = { x: c.x + Math.cos(c.h) * 1.9, z: c.z + Math.sin(c.h) * 1.9, h: c.h };
      c.mode = 'wait';
      c.rest = 0;
      c.join = 0;
      c.home = [c.x, c.z, c.h];
      c.vx = c.vy = 0;
      if (race && race.me === c) endRace();
      seat = null;
      G.audio?.hit(300, 0.25, 0.14, 'lowpass');
      G.look.ty = 0;
      return;
    }
    if (!seat && (k === 'use' || k === 'click') && cur) {
      const c = cur;
      cur = null;
      G.prompt();
      c.act();
    }
  },
  frame(G, dt, st) {
    const { clamp, mix, look, cam, keys: K, touch: Tc, save: S } = G,
      live = st === 'ride';
    t += dt;
    DR.t = t;
    G.foot = !seat;
    const on = (...k) => (k.some((q) => K.has(q)) ? 1 : 0),
      limp = S.damage >= LIMP;
    let steer = clamp(on('d', 'ArrowRight') - on('a', 'ArrowLeft') + (Tc.r || 0) - (Tc.l || 0) + G.stick[0], -1, 1),
      gas = Math.max(on('w', 'ArrowUp'), Tc.g || 0, G.trig[1]),
      brake = Math.max(on('s', 'ArrowDown'), Tc.b || 0, G.trig[0]),
      hand = Math.max(on(' '), Tc.hb || 0, G.btn.a ? 1 : 0);
    if (G.busy || home || tow.st) {
      steer = gas = hand = 0;
      brake = tow.st ? 0.1 : G.busy ? 1 : 0.3;
    }
    if (tow.st) towing(dt, G);
    if (seat === own && S.damage > 0.55) {
      pull = 0.1 * Math.sin(t * 0.7) + 0.07;
      steer = clamp(steer + pull * Math.min(1, own.vx / 8), -1, 1);
      if (limp) {
        if (hand && own.vx > 3) strain(dt * 0.55);
        if (gas > 0.8 && Math.abs(steer) > 0.7 && own.vx > 7) strain(dt * 0.1);
        hand *= 0.8;
      }
    }
    // cars
    for (const c of cars) {
      if (c === own && tow.st === 4) {
        c.slip = 0;
      } else if (c.mode === 'me') {
        step(
          c,
          live
            ? { steer, gas, brake, hand, line: race?.me === c && race.st < 2 }
            : { steer: 0, gas: 0, brake: 1, hand: 0 },
          dt,
        );
        solid(c, G);
        if (limp && c === own) c.dr *= 1 - Math.min(1, dt * 6);
      } else if (c.mode === 'show') {
        const close = seat && Math.hypot(seat.x - c.x, seat.z - c.z) < 11;
        if (seat && !close && Math.hypot(seat.x, seat.z - 6) < 30) c.away = 4;
        if ((c.away = (c.away || 0) - dt) > 0 || close) {
          c.join = 0;
          if (goTo(c, [0, 0, -8, 8][c.party || 0], -14, Math.PI / 2, dt, 11)) c.vx = 0;
        } else showoff(c, dt);
      } else if (c.mode === 'wait' && c !== own) {
        const still = goTo(c, ...c.home, dt, 15);
        if (c.name === 's3') {
          if (still) c.rest = (c.rest || 0) + dt;
          const [px, pz] = seat ? [seat.x, seat.z] : [body.x, body.z];
          if (c.rest > 34 && Math.hypot(c.x - px, c.z - pz) > 9 && !race && !G.busy) {
            c.mode = 'show';
            c.join = 0;
            c.rest = 0;
            c.run = 0;
          }
        }
      }
      if (c.mode === 'show' && c !== own && !c.party && (c.run = (c.run || 0) + dt) > 36) {
        c.mode = 'wait';
        c.home = [21, 22, -0.2];
        c.rest = 0;
        c.run = 0;
      }
      trail(c, dt);
      seatCar(c, dt);
      if (c.popped) {
        c.popped = 0;
        if (c === seat || c.name === 's3') G.audio?.hit(3200, 0.05, 0.25);
      }
    }
    if (tow.st === 4) {
      own.g.position.y = tow.bed;
    }
    if (tow.st) own.rpm = 0;
    bent.visible = S.damage >= 0.55;
    blink.visible = limp;
    if (S.damage >= 0.55 && Math.random() < dt * (limp ? 7 : 3))
      smoke.add(own.x + Math.sin(own.h) * 1.9, 0.8, own.z - Math.cos(own.h) * 1.9, 0, 0, 0.35);
    pass(G, dt);
    runDemo(dt, G);
    if (sato > 1) lesson(dt, G);
    for (const c of cones) {
      if (c.v) {
        c.age += dt;
        c.v[1] -= 9.8 * dt;
        c.x += c.v[0] * dt;
        c.y = (c.y || 0) + c.v[1] * dt;
        c.z += c.v[2] * dt;
        if (c.y < 0.08) {
          c.y = 0.08;
          c.v[1] *= -0.3;
          c.v[0] *= 0.8;
          c.v[2] *= 0.8;
        }
        const g = Math.min(1, Math.hypot(c.v[0], c.v[2]) * 0.5);
        c.m.rotation.x += c.w[0] * dt * g;
        c.m.rotation.z = mix(c.m.rotation.z, 1.35, dt * 4);
        if (c.age > 14) {
          c.v = null;
          c.x = c.x0;
          c.z = c.z0;
          c.y = 0;
          c.m.rotation.set(0, 0, 0);
        }
      }
      c.m.position.set(c.x, c.y || 0, c.z);
    }
    smoke.run(dt);
    // where the eyes are
    const c = seat,
      wide = clamp(1.6 / cam.aspect, 1, 1.5);
    let yaw = look.yaw * R3,
      pr = look.pitch * R3;
    flags.shake = Math.max(0, (flags.shake || 0) - dt * 2);
    const sk = G.calm ? 0 : flags.shake * 0.12,
      who = G.speaker && cast[G.speaker];
    cockpit(c, c && camM && tow.st < 2, G, dt);
    if (c) {
      cam.up.set(0, 1, 0);
      const v = Math.hypot(c.vx, c.vy),
        going = v > 4 && c.vx > 0 ? c.h + Math.atan2(c.vy, c.vx) * 0.62 : c.h;
      cam3 = swing(c, cam3, going, dt);
      if (tow.st > 1) {
        const o = tow.st === 4 ? tow : { x: (c.x + tow.x) / 2, z: (c.z + tow.z) / 2, h: tow.h },
          y = tow.st === 4 ? tow.h + 0.5 + Math.min(1.2, tow.t * 0.08) : tow.h + 2.2 + t * 0.03,
          d = tow.st === 4 ? 9.5 : 8.5;
        let cx = o.x - Math.sin(y) * d,
          cz = o.z + Math.cos(y) * d;
        const q = inside(cx, cz, 0.4);
        if (q) {
          cx = q[0];
          cz = q[1];
        }
        cam.position.set(cx, 2.3, cz);
        V.set(o.x - cx, 1.0 - 2.3, o.z - cz).normalize();
        cam.fov = 58 * mix(1, wide, 0.5);
        if (G.speaker === 'Driver') {
          V.set(driver.x - cx, 1.35 - 2.3, driver.z - cz).normalize();
          cam.fov = 34;
        }
      } else if (camM) {
        const y = c.h + yaw;
        V.set(Math.sin(y) * Math.cos(pr), Math.sin(pr - 0.05), -Math.cos(y) * Math.cos(pr));
        cam.fov = 66 * mix(1, wide, 0.5);
      } else {
        const y = cam3 + yaw * 1.5,
          d = 5.9 + v * 0.045 + (c.camPull || 0);
        let cx = c.x - Math.sin(y) * d,
          cz = c.z + Math.cos(y) * d;
        const q = inside(cx, cz, -0.6);
        if (q) {
          cx = q[0];
          cz = q[1];
        }
        cam.position.set(cx, 1.95 - pr * 1.6, cz);
        V.set(
          c.x + Math.sin(y) * 1.5 - cam.position.x,
          0.95 - cam.position.y,
          c.z - Math.cos(y) * 1.5 - cam.position.z,
        ).normalize();
        cam.fov = (56 + Math.min(16, v * 0.45)) * mix(1, wide, 0.5);
      }
      cam.position.x += (Math.random() - 0.5) * sk;
      cam.position.y += (Math.random() - 0.5) * sk;
      cam.lookAt(W.copy(cam.position).add(V));
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
    } else {
      if (who) talkTo = who;
      else if (sato === 2) talkTo = own;
      else if (!G.busy) talkTo = null;
      if (talkTo) face(G, body, talkTo.x, talkTo.z, 0, dt);
      const round = cars.map((o) => [o.x, o.z, Math.hypot(o.vx, o.vy) > 3 ? 3.2 : 1.5]);
      for (const n in cast) if (cast[n].g.visible) round.push([cast[n].x, cast[n].z, 0.62]);
      walk(G, body, dt, {
        fov:
          sato === 2 && own.mode === 'show'
            ? clamp((58 * 13) / Math.max(13, Math.hypot(own.x - body.x, own.z - body.z)), 22, 58)
            : 58,
        walls: solids,
        round,
        still: !live || home > 0,
      });
      const q = inside(body.x, body.z, 0.5);
      if (q) {
        body.x = q[0];
        body.z = q[1];
      }
    }
    // people turn to whatever is moving nearest them
    const [px, pz] = c ? [c.x, c.z] : [body.x, body.z],
      busy = cars.filter((q) => Math.hypot(q.vx, q.vy) > 2);
    for (const p of people) {
      const far = Math.hypot(p.x - px, p.z - pz);
      p.g.visible = far < 85;
      if (far > 85) continue;
      let a = null,
        d = 90;
      for (const q of busy) {
        const e = Math.hypot(q.x - p.x, q.z - p.z);
        if (e < d) {
          d = e;
          a = q;
        }
      }
      p.y = flags.cheer > 0 ? Math.abs(Math.sin(t * 7 + p.x)) * 0.1 : 0;
      if (a) p.base = Math.atan2(a.x - p.x, -(a.z - p.z));
      p.step(dt, t + p.x, a ? [a.x, a.z] : null, false);
    }
    flags.cheer = Math.max(0, (flags.cheer || 0) - dt);
    cast.Mio.g.visible = (by.s3.mode === 'wait' && Math.hypot(by.s3.vx, 0) < 0.5) || seat === by.s3;
    if (by.s3.mode === 'wait' && seat !== by.s3) {
      cast.Mio.x = by.s3.x - 2.2;
      cast.Mio.z = by.s3.z - 1.6;
    }
    cast.Tasha.g.visible = (by.tash.mode === 'wait' && Math.abs(by.tash.x + 106) < 3) || seat === by.tash;
    cast.Dex.g.visible = by.s1.mode !== 'demo';
    cast.Kenji.g.visible = by.s2.mode === 'wait' || by.s2.mode === 'race' || seat === by.s2 || !by.s2.party;
    if (lone) for (const n in cast) cast[n].g.visible = false;
    for (const n in cast)
      if (cast[n].g.visible)
        cast[n].step(
          dt,
          t,
          Math.hypot(cast[n].x - px, cast[n].z - pz) < 14 ? [px, pz] : busy[0] ? [busy[0].x, busy[0].z] : null,
          G.speaker === n,
        );
    starter.step(dt, t, null, false);
    if (driver.g.visible) driver.step(dt, t, [px, pz], G.speaker === 'Driver');
    // light; night slowly gives up
    dawn = clamp((t - 330) / 240, 0, 0.8);
    const D = dawn * dawn;
    sky.uDawn.value = dawn;
    air.visible = dawn < 0.4;
    uni.uDens.value = 0.0075 + 0.002 * D;
    uni.uFog.value.setRGB(mix(0.05, 0.26, D), mix(0.04, 0.19, D), mix(0.036, 0.17, D));
    uni.uAmb.value.setRGB(mix(0.048, 0.62, D), mix(0.05, 0.5, D), mix(0.066, 0.48, D));
    this.boats.visible = dawn < 0.75;
    pick(cam, who ? [{ p: [cam.position.x, cam.position.y + 0.5, cam.position.z], c: [0.55, 0.5, 0.44], r: 2.0 }] : []);
    const U = uni,
      order = [...cars].sort(
        (a, q) => (a === c ? -1 : Math.hypot(a.x - px, a.z - pz)) - (q === c ? -1 : Math.hypot(q.x - px, q.z - pz)),
      );
    if (tow.st > 1) order.unshift(tow);
    for (let i = 0; i < 4; i++) {
      const q = order[i],
        dim = q === own && S.damage >= 0.55 ? 0.55 : 1;
      q.g.updateMatrixWorld(true);
      U.uHP.value[i].set(dim < 1 ? -0.5 : 0, 0.62, -2.3).applyMatrix4(q.g.matrixWorld);
      U.uHD.value[i].set(0, -0.045, -1).transformDirection(q.g.matrixWorld);
      U.uHC.value[i].set(1.3 * dim, 1.12 * dim, 0.84 * dim);
    }
    if (!live) return;
    const ear = [cam.position.x, cam.position.z];
    cam.getWorldDirection(V);
    for (const q of cars) {
      const dx = q.x - ear[0],
        dz = q.z - ear[1],
        sideP = dx * -V.z + dz * V.x;
      q.snd?.set(
        q === c ? 400 : Math.hypot(dx, dz) * (q.name === 's3' ? 0.5 : 0.8),
        sideP,
        0,
        clamp((q.rpm - 900) / 5600, 0, 1),
      );
    }
    let sq = 0;
    for (const q of cars)
      sq = Math.max(sq, ((q.hot || 0) * 1) / (1 + (Math.hypot(q.x - ear[0], q.z - ear[1]) / 22) ** 2));
    const loud = c === own ? 1 : 1.15;
    G.audio?.drive({
      rpm: c ? c.rpm : 900,
      load: c ? c.load : 0,
      engine: c ? loud : 0,
      pipe: c === own ? exhaust(S.parts) : '',
      turbo: c === own && turbo(S),
      radio: c ? 1 : 0.5,
      inside: c ? 1 : clamp(1 - Math.hypot(own.x - ear[0], own.z - ear[1]) / 26, 0, 0.6),
      v: c ? Math.hypot(c.vx, c.vy) : 0,
      open: 1,
      seat: 0.5,
      sea: clamp((60 - pz) / 60, 0.15, 0.9),
      squeal: sq * 0.3,
    });
    if (c && c.hot > 0.3 && (flags.rum = (flags.rum || 0) - dt) < 0) {
      flags.rum = 0.12;
      G.rumble(0, 0.16 + c.hot * 0.22, 140);
    }
    if (home) {
      home += dt;
      G.goal('');
      G.prompt();
      this.closing = home > 0.6;
      if (home > 2.6) {
        this.done = true;
        this.hush();
        G.store();
      }
      return;
    }
    if (tow.st) {
      G.goal('');
      G.prompt();
      return;
    }
    if (c && c.x < -178 && c.z > 79) {
      if (!G.busy && !home) heading(G, docks, leave, 1);
      return;
    }
    // your own slides
    if (c) {
      const v = Math.hypot(c.vx, c.vy),
        be = Math.abs(Math.atan2(c.vy, Math.max(0.1, c.vx)));
      if (v > 6 && be > 0.26 && be < 1.9) {
        slideT += dt;
        if (slideT > 2 && !G.caught.has('mine')) {
          G.catchItem('mine');
          cheer(G, 3);
          G.sub('Mio', 'Nice! Do that again!');
        } else if (slideT > 4.5 && !flags.big) {
          flags.big = 1;
          cheer(G, 4);
          if (!flags.praise) {
            flags.praise = 1;
            G.sub('Mio', 'That was a great one!');
          }
        }
      } else {
        if (v > 4 && be > 1.9 && !flags.spun) {
          flags.spun = 1;
          G.sub('Mio', 'Look where you want to go, and stay on the gas. You were close!');
        }
        if (slideT > 0 && be < 0.12) {
          slideT = 0;
          flags.big = 0;
        }
      }
    }
    // notebook
    const spot = (id, x, y, z, reach, tight, need) => {
      if (G.caught.has(id)) return;
      W.set(x, y, z).sub(cam.position);
      const d = W.length();
      W.divideScalar(d);
      flags['s' + id] = d < reach && W.dot(V) > tight ? (flags['s' + id] || 0) + dt : 0;
      if (flags['s' + id] > need) G.catchItem(id);
    };
    cam.getWorldDirection(V);
    if (by.s3.mode === 'show' && t > 6) spot('drift', by.s3.x, 0.7, by.s3.z, 60, 0.93, 1.8);
    if (!c && body.z < 27) spot('lights', 0, 1, 34, 60, 0.86, 1.4);
    if (demo?.on === 2) {
      flags.sd = (flags.sd || 0) + dt;
      if (flags.sd > 1.5) G.catchItem('drag');
    }
    if (dawn > 0.7 && V.z < -0.6) {
      flags.dd = (flags.dd || 0) + dt;
      if (flags.dd > 1.2) G.catchItem('dawn');
    }
    if (!flags.dw && dawn > 0.3) {
      flags.dw = 1;
      G.say('夜明け', 'Almost light', false);
    }
    // what you could do here
    if (flags.tell > 0) flags.tell -= dt;
    if (G.busy) {
      cur = null;
      return;
    }
    cur = options(c, body);
    {
      const out = c && (c.z < 72 ? [-130, 76] : [-178, 87]),
        ms = cast['Mr. Sato'];
      if (limp) G.goal('The car is done for tonight. Drive out of the gate and turn right to go home', out);
      else if (sato === 1) G.goal(story.beat()?.there || '', ms && [ms.x, ms.z]);
      else
        G.goal(
          sato || !c
            ? ''
            : t < 90
              ? 'Drive in through the gate and slide around. Stop near somebody to get out and talk'
              : 'Slide as long as you like. To go home, drive out of the gate and turn right',
          sato || !c || c.z < 60 ? null : t < 90 ? [-130, 50] : out,
        );
    }
    if (flags.tell > 0) return;
    if (cur) G.prompt(c ? 'back' : 'use', cur.label);
    else if (!c && t < 30) G.hint('');
    else if (c && !race && !flags.raced && Math.hypot(c.x - LINE.x, c.z - 90) < 30 && c.x < LINE.x + 12)
      G.hint('Stop on the start line to race');
    else G.hint('');
    if (c && !flags.drove && t > 2.4) {
      flags.drove = 1;
      tell(
        G,
        G.padOn
          ? 'RT gas, LT brake, A handbrake, RB camera, B get out'
          : matchMedia('(pointer: coarse)').matches
            ? 'Go, then tap Slide in a corner'
            : 'W gas, S brake, A D steer, Space handbrake, C camera, E get out',
        9,
      );
      G.sub('Dex', "Just follow the wall and you're in. Mio's already out there.");
    }
  },
  place: () => 'docks',
  me: () =>
    own && {
      ...(seat
        ? {
            x: seat.x,
            z: seat.z,
            h: seat.h,
            vx: Math.sin(seat.h) * seat.vx + Math.cos(seat.h) * seat.vy,
            vz: -Math.cos(seat.h) * seat.vx + Math.sin(seat.h) * seat.vy,
            s: seat.steer,
          }
        : { x: body.x, z: body.z, h: body.h, foot: 1 }),
      y: 0,
      cx: own.x,
      cz: own.z,
      ch: own.h,
    },
  go(G, to, o) {
    t = to;
    if (o.at) {
      if (seat) {
        seat.mode = 'wait';
        seat.vx = 0;
        seat = null;
      }
      [body.x, body.z, body.h] = o.at;
    }
    if (o.car) {
      if (seat) seat.mode = 'wait';
      take(by[o.car]);
      if (o.pose) [seat.x, seat.z, seat.h] = o.pose;
      Object.assign(seat, { vx: 0, vy: 0, r: 0 }, o.set || {});
    }
    if (o.dmg != null) {
      G.save.damage = o.dmg;
      own.tune = tune(G.save.parts, o.dmg, G.save);
    }
  },
  info: () => ({
    t,
    seat: seat?.name,
    dmg: G3?.save.damage,
    cur: cur?.label,
    home,
    tow: tow?.st,
    strain: flags?.strain,
    race: race && { st: race.st, res: race.res, a: race.a, b: race.b },
    me: seat && {
      x: +seat.x.toFixed(1),
      z: +seat.z.toFixed(1),
      v: +Math.hypot(seat.vx, seat.vy).toFixed(1),
      be: +Math.atan2(seat.vy, seat.vx).toFixed(2),
      dr: +seat.dr.toFixed(2),
      gear: seat.gear,
    },
    cars: cars?.map((c) => [c.name, c.mode, Math.round(c.x), Math.round(c.z)].join(' ')).join(', '),
  }),
};
function tell(G, m, s) {
  G.hint(m);
  flags.tell = s;
}
function take(c) {
  const G = G3;
  seat = c;
  c.mode = 'me';
  if (demo) {
    for (const q of [by.s1, by.tash]) if (q !== c && q.mode === 'demo') q.mode = 'wait';
    demo = null;
    flags.demo = 1;
  }
  c.vx *= 0.5;
  c.vy = 0;
  c.dr = 0;
  c.inS = 0;
  c.r = 0;
  c.gear = 1;
  camM = 0;
  cam3 = null;
  G.look.ty = 0;
  G.look.tp = -2;
}
function leave() {
  const G = G3;
  G.save.damage = +G.save.damage.toFixed(3);
  G.store();
  home = 0.01;
  race = null;
}
const OWNER = { s1: "Dex's", s2: "Kenji's", s3: "Mio's", tash: "Tasha's" };
// Mr. Sato borrows your keys, once
function lend() {
  const q = story.beat();
  G3.talk(q.scene(), () => {
    G3.cut(() => {
      sato = 2;
      satoT = 0;
      flags.said = 0;
      cast['Mr. Sato'].g.visible = false;
      const m = by.s3;
      if (m.mode === 'show') {
        m.mode = 'wait';
      }
      m.home = [21, 22, -0.2];
      m.x = 21;
      m.z = 22;
      m.h = -0.2;
      m.vx = m.vy = 0;
      m.rest = -90;
      Object.assign(own, {
        mode: 'show',
        x: 6,
        z: 4,
        h: Math.PI / 2,
        vx: 6,
        vy: 0,
        ph: 0.2,
        join: 0,
        sl: 0,
        run: 0,
        away: 0,
      });
      body.x = 2.4;
      body.z = 25.6;
      body.h = 0;
      G3.look.ty = 0;
    }, 0.6);
  });
}
function lesson(dt, G) {
  satoT += dt;
  const q = story.beat();
  if (!q || sato !== 2) return;
  if (flags.said < q.watch.length && satoT > 4 + flags.said * 5.4) {
    G.sub(...q.watch[flags.said++]);
    if (flags.said === 3) cheer(G, 4);
  }
  if (satoT > 33 && !G.busy) {
    sato = 3;
    G.cut(() => {
      Object.assign(own, {
        mode: 'wait',
        x: 0.4,
        z: 24.4,
        h: -0.3,
        home: [0.4, 24.4, -0.3],
        vx: 0,
        vy: 0,
        r: 0,
        slip: 0,
        steer: 0,
        sl: 0,
        load: 0,
        rpm: 850,
        hot: 0,
      });
      const s = cast['Mr. Sato'];
      s.at(3.6, 22.6, 0, 'smoke');
      s.g.visible = true;
      body.x = 4.2;
      body.z = 25.2;
      body.h = -0.2;
      G.talk(q.after(), () => {
        sato = 4;
        story.finish(q);
      });
    }, 0.6);
  }
}
const LINES = {
  'Mr. Sato': () => [{ who: 'Mr. Sato', text: 'そろそろ帰るよ。楽しんで。\n"I\'m heading home. Have fun."' }],
  Dex: () => [
    {
      who: 'Dex',
      text: [
        "Mio's so good. I've been trying to keep up for years.",
        'You want to try my car? The keys are in it.',
        "I was only supposed to be here for two years. I've stayed for four.",
      ][(flags.dx = (flags.dx || 0) + 1) % 3],
      choices: [{ text: 'One more run' }, { text: "Let's call it a night", then: wayHome(G3, docks, leave) }],
    },
  ],
  Kenji: () => [
    {
      who: 'Kenji',
      text:
        G3.save.damage >= 0.25
          ? 'I heard that from over here! Are you okay? The car can be fixed.'
          : [
              "Turn in, pull the handbrake, then get back on the gas. That's all it is.",
              "Dex taught me most of my English. My teacher says I sound like I'm from Ohio.",
            ][(flags.kj = (flags.kj || 0) + 1) % 2],
    },
  ],
  Mio: () => [
    {
      who: 'Mio',
      text: G3.caught.has('mine')
        ? 'You can try my car if you want. Just be careful with it, please!'
        : "Go do some laps! I'll watch from here.",
    },
  ],
  Tasha: () => [
    {
      who: 'Tasha',
      text: flags.raced
        ? 'Want to go again?'
        : 'Pull up to the line and hold the handbrake and the gas. When the arms drop, let go of the handbrake. First one to the end wins.',
    },
  ],
};
function options(c, b) {
  if (c === own && (G3.save.bag?.tape || 0) > 0 && G3.save.damage >= 0.55 && Math.hypot(c.vx, c.vy) < 1.5)
    return {
      car: 1,
      label: 'Tape it back together',
      act: () => {
        const S = G3.save;
        S.bag.tape--;
        S.damage = Math.max(0.3, S.damage - 0.35);
        own.tune = tune(S.parts, S.damage, S);
        flags.strain = 0;
        G3.store();
        G3.audio?.hit(2400, 0.2, 0.5);
        G3.sub('Kenji', 'Tape? Ha! Well, it works.');
      },
    };
  if (c) {
    if (c.x < -160 && c.z > 79 && Math.abs(c.vx) < 6) return { car: 1, label: 'Head home', act: leave };
    return null;
  }
  let best = null,
    d = 2.4;
  const y = b.h + G3.look.yaw * R3;
  for (const n in cast) {
    const p = cast[n];
    if (!p.g.visible) continue;
    const q = Math.hypot(p.x - b.x, p.z - b.z),
      k = ((p.x - b.x) * Math.sin(y) - (p.z - b.z) * Math.cos(y)) / q;
    if (q < d && k > 0.4) {
      d = q;
      best = {
        label: `Talk to ${n}`,
        act: () => (n === 'Mr. Sato' && sato === 1 ? lend() : G3.talk(LINES[n](), () => {})),
      };
    }
  }
  if (best) return best;
  const n = near();
  return n
    ? {
        label: n === own ? 'Get in' : `Borrow ${OWNER[n.name]} car`,
        act: () => {
          take(n);
          G3.audio?.hit(300, 0.25, 0.14, 'lowpass');
        },
      }
    : null;
}
function near() {
  let b = null,
    d = 3.4;
  if (seat || sato === 2) return null;
  for (const c of cars) {
    const q = Math.hypot(c.x - body.x, c.z - body.z);
    if (q < d && Math.hypot(c.vx, c.vy) < 2 && c.mode !== 'demo' && c.mode !== 'race') {
      d = q;
      b = c;
    }
  }
  return b;
}
function cheer(G, n) {
  flags.cheer = 2.6;
  for (let i = 0; i < n; i++)
    setTimeout(() => G.audio?.horn(330 + Math.random() * 180, 0.045), i * 190 + Math.random() * 120);
}

// drag racing: a run to watch, then your own
let demo = null,
  tow,
  driver,
  ownKey;
const START_H = Math.PI / 2;
const RUN = { s0: [5.8, 40], tash: [6.6, 45], s1: [6.4, 41], s2: [7.6, 47], s3: [9.6, 60] }; // launch, top speed
function launch(c, dt, k = 1) {
  const [a, top] = RUN[c.name];
  const acc = a * k * Math.max(0, 1 - (c.vx / top) ** 1.4);
  c.vx += acc * dt;
  c.ax = acc;
  c.vy = Math.sin(t * 3) * 0.05;
  c.x += c.vx * dt;
  c.h += angle(START_H - c.h) * dt * 4;
  c.slip = c.vx < 11 ? 8 : 0;
  c.spin -= (c.vx / c.t.r) * dt;
  c.spinR -= ((c.vx + (c.vx < 11 ? 14 : 0)) / c.t.r) * dt;
  const g = [0, 13, 22, 32, 42, 60].findIndex((q) => c.vx < q);
  if (g !== c.gear) {
    c.gear = g;
    c.popped = 1;
  }
  c.rpm = 3800 + 3200 * ((c.vx - [0, 0, 13, 22, 32, 42][g]) / [1, 13, 9, 10, 10, 18][g]);
  c.load = 1;
}
function slow(c, dt) {
  c.vx = Math.max(0, c.vx - 8.5 * dt);
  c.ax = -8;
  c.x += c.vx * dt;
  c.slip = 0;
  c.spin -= (c.vx / c.t.r) * dt;
  c.spinR = c.spin;
  c.rpm = Math.max(900, c.rpm - 3000 * dt);
  c.load = 0;
  return c.vx < 0.1;
}
const wave = (up) => {
  starter.pose = up ? 'drop' : 'stand';
};
// the first time you come out to the road, Dex and Tasha show you how it goes
function runDemo(dt, G) {
  const a = by.s1,
    b = by.tash,
    z = seat ? seat.z : body.z,
    x = seat ? seat.x : body.x;
  if (!demo) {
    if (
      !flags.demo &&
      !race &&
      (z > 79 || (!seat && z > 66)) &&
      t > 20 &&
      seat !== a &&
      seat !== b &&
      a.mode === 'wait' &&
      b.mode === 'wait'
    ) {
      flags.demo = 1;
      demo = { on: 1, t: 0 };
      for (const [c, i] of [
        [a, 0],
        [b, 1],
      ]) {
        c.mode = 'demo';
        c.x = LINE.x;
        c.z = LINE.z[i];
        c.h = START_H;
        c.vx = c.vy = 0;
        c.rpm = 3000;
      }
      G.sub('Tasha', 'Watch this one, then you can go next!');
    }
    return;
  }
  if (race) {
    demo = null;
    return;
  }
  demo.t += dt;
  let still = 0;
  if (demo.on === 1) {
    wave(demo.t < 3.4 && demo.t > 0.8);
    for (const c of [a, b]) {
      c.rpm = 3800 + 1200 * Math.sin(t * 8 + c.z);
      c.load = 0.7;
    }
    if (demo.t > 3.4) {
      demo.on = 2;
      demo.t = 0;
    }
    return;
  }
  [a, b].forEach((c, i) => {
    if (c.x < LINE.end) launch(c, dt, i ? 1 : 0.99);
    else if (slow(c, dt)) still++;
  });
  if (still === 2 || demo.t > 34) {
    demo = null;
    a.mode = b.mode = 'wait';
    a.x = 40;
    a.z = 92;
    a.home = [-88, 95.6, -START_H];
    b.home = [-106, 85.2, START_H];
    b.x = 120;
    b.z = 88;
    a.home = [11, 23.5, -0.25];
    a.x = 11;
    a.z = 23.5;
  }
}
function endRace() {
  if (race?.op && race.op.mode === 'race') {
    race.op.mode = 'wait';
    race.op.rest = 0;
    if (race.op.name === 's3') race.op.home = [21, 22, -0.2];
    if (race.op.name === 's2') race.op.home = [-12, 23.5, 0.3];
    if (race.op.name === 'tash') race.op.home = [-106, 85.2, START_H];
  }
  race = null;
}
// the same strip with a real person in the other lane. Each page times its own car from its own green, and the two times get compared
function netRace(G, dt) {
  const c = seat,
    W2 = (st, ms = 0) => {
      meet.run = [st, race.lane, Math.min(999999, Math.round(ms)), race.tok];
    },
    stop = () => {
      race = null;
      meet.run = null;
      wave(false);
    };
  if (!race) {
    wave(false);
    if (
      c &&
      G.save.damage < LIMP &&
      Math.abs(c.x - LINE.x) < 3.4 &&
      c.z < 96.4 &&
      c.z > 83.4 &&
      Math.hypot(c.vx, c.vy) < 0.8 &&
      Math.abs(angle(c.h - START_H)) < 0.5
    ) {
      const lane = c.z > 90 ? 1 : 0;
      race = { me: c, net: 1, lane, st: 0, t: 0, tok: Math.floor(Math.random() * 100) };
      W2(1);
      c.x = LINE.x;
      c.z = LINE.z[lane];
      c.h = START_H;
      c.vx = c.vy = c.r = 0;
      tell(G, 'You are on the line. Waiting for somebody in the other lane', 12);
    }
    return;
  }
  const m = race.me;
  race.t += dt;
  if (m !== c) return stop();
  if (race.st === 0) {
    if (Math.abs(m.x - LINE.x) > 7) {
      flags.tell = 0;
      G.hint('');
      return stop();
    }
    const o = meet.rival(race.lane);
    if (o || race.t > 12) {
      race.op = null;
      race.vs = o?.key;
      race.name = o?.name;
      race.st = 1;
      race.t = 0;
      race.go = 3 + (o ? ((o.r[3] + race.tok) % 17) / 10 : 0.6);
      tell(
        G,
        `${o ? `${o.name} is in the other lane.` : 'Nobody there. Against the clock, then.'} Hold the handbrake and the gas, let go when the arms drop`,
        20,
      );
    }
  } else if (race.st === 1) {
    wave(true);
    if (m.x > LINE.x + 1.6) {
      tell(G, 'Too early! Back up to the line and try again.', 4);
      return stop();
    }
    if (race.t > race.go) {
      race.st = 2;
      race.t = 0;
      W2(2);
      flags.tell = 0;
      flags.raced = 1;
      G.hint('');
      G.audio?.hit(1500, 0.2, 0.12);
      G.rumble(0.8, 0.5, 200);
      G.catchItem('race');
      if (m.rpm > 4300) m.vx = 2.6;
    }
  } else if (race.st === 2) {
    wave(false);
    if (m.x >= LINE.end && !race.b) {
      race.b = race.t;
      W2(3, race.b * 1000);
      tell(G, `${race.b.toFixed(2)} seconds`, 3);
    }
    const o = race.vs && meet.rival(race.lane, race.vs);
    if (race.b && !race.vs) race.st = 3;
    else if (race.b && o?.r[0] === 3) {
      const a = o.r[2] / 1000,
        d = Math.abs(a - race.b).toFixed(2),
        win = race.b <= a;
      tell(G, win ? `You beat ${race.name} by ${d} seconds` : `${race.name} won by ${d} seconds`, 7);
      if (win) cheer(G, 5);
      race.st = 3;
      race.t = 0;
    }
    if (race.st === 2 && race.t > 45) stop();
    else if (race?.st === 3) race.t = 0;
  } else if (race.t > 6) stop();
}
function pass(G, dt) {
  if (lone) return netRace(G, dt);
  const c = seat;
  if (!race) {
    if (!demo) wave(false);
    if (
      c &&
      !(c === own && G.save.damage >= LIMP) &&
      Math.abs(c.x - LINE.x) < 3.4 &&
      c.z < 96.4 &&
      c.z > 83.4 &&
      Math.hypot(c.vx, c.vy) < 0.8 &&
      Math.abs(angle(c.h - START_H)) < 0.5
    ) {
      if (demo) {
        for (const q of [by.s1, by.tash]) if (q !== c) q.mode = 'wait';
        demo = null;
      }
      const lane = c.z > 90 ? 1 : 0,
        op = c === by.tash ? by.s2 : by.tash;
      race = { me: c, op, lane, st: 0, t: 0 };
      op.mode = 'race';
      op.join = 0;
      if (Math.abs(op.x - LINE.x) > 60) {
        op.x = LINE.x - 40;
        op.z = LINE.z[1 - lane];
        op.h = START_H;
      }
      c.x = LINE.x;
      c.z = LINE.z[lane];
      c.h = START_H;
      c.vx = c.vy = c.r = 0;
      tell(G, `Hold the handbrake and the gas. Let go of the handbrake when the arms drop.`, 30);
    }
    return;
  }
  const { me: m, op } = race;
  race.t += dt;
  const oz = LINE.z[1 - race.lane];
  if (race.st === 0) {
    if (Math.abs(m.x - LINE.x) > 7) {
      endRace();
      G.hint('');
      flags.tell = 0;
      return;
    }
    if (goTo(op, LINE.x, oz, START_H, dt, 24) && Math.abs(angle(op.h - START_H)) < 0.05) {
      race.st = 1;
      race.t = 0;
      race.go = 1.8 + Math.random() * 1.8;
    }
    wave(race.t > 2);
    if (race.t > 9) {
      op.x = LINE.x;
      op.z = oz;
      op.h = START_H;
    }
  } else if (race.st === 1) {
    wave(true);
    op.rpm = 4300 + 900 * Math.sin(t * 9);
    op.load = 0.8;
    op.vx = 0;
    op.slip = 0;
    if (m.x > LINE.x + 1.6) {
      tell(G, 'Too early! Back up to the line and try again.', 4);
      endRace();
      return;
    }
    if (race.t > race.go) {
      race.st = 2;
      race.t = 0;
      race.x0 = m.x;
      flags.tell = 0;
      flags.raced = 1;
      G.hint('');
      G.audio?.hit(1500, 0.2, 0.12);
      G.rumble(0.8, 0.5, 200);
      G.catchItem('race');
      if (m.rpm > 4300) m.vx = 2.6;
    }
  } else if (race.st === 2) {
    wave(false);
    if (op.x < LINE.end) {
      if (race.t > 0.35) launch(op, dt, 0.88);
    } else {
      race.a ??= race.t;
      slow(op, dt);
    }
    if (m.x >= LINE.end) race.b ??= race.t;
    if (race.b && race.a && !race.res) {
      race.res = race.b < race.a ? 'win' : 'loss';
      const d = Math.abs(race.a - race.b).toFixed(2);
      tell(G, race.res === 'win' ? `You won by ${d} seconds` : `${d} seconds behind. So close`, 6);
      G.sub(
        op === by.tash ? 'Tasha' : 'Kenji',
        race.res === 'win' ? 'You got me! Nice one!' : 'I win! That was close. Want to go again?',
      );
      if (race.res === 'win') cheer(G, 5);
      race.t = 0;
      race.st = 3;
    }
    if (race.t > 45) endRace();
  } else {
    if (op.x >= LINE.end) slow(op, dt);
    if (race.t > 5) endRace();
  }
}
