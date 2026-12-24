// The town road, driven by you: Dex's road from the first night, both ways. A calm drive. The car keeps to its lane when you let go of the wheel.
// Used for deliveries, for picking somebody up at the gate, for getting to the restaurant or the house, and for cruising together in the meetup.
import { whereTo } from './where.js';
import { cockpit } from './cockpit.js';
import { THREE, uni } from './common.js';
import { at, bend, picker, ZONE } from './land.js';
import { silvia, road, cone } from './ride2.js';
import { makeCar, ownCar, TYPES } from './cars.js';
import { makePerson, extra } from './people.js';
import { D, angle, step, puffs, marks, seatCar, swing, overlap, bump } from './drive.js';
import { tune, exhaust, turbo } from './parts.js';
import { warm } from './climate.js';
import { RIDE, pay } from './jobs.js';
import { yen } from './save.js';
import { burn, gauge, low } from './fuel.js';
import { police } from './city.js';
import { MACHINE, GOODS, icon } from './goods.js';
const V = new THREE.Vector3(),
  W = new THREE.Vector3(),
  R3 = Math.PI / 180,
  LANE = 1.62,
  LOT = 2440,
  HOUSE = 485,
  LO = 26,
  HI = 3040;
let G,
  land,
  car,
  pick,
  hid,
  oncoming,
  t,
  s,
  u,
  dir,
  camM,
  cam3,
  flags,
  plan,
  cur,
  home,
  cross,
  arm,
  trainX,
  rider,
  drove,
  heard,
  smoke,
  skid,
  tilt;
const say = (who, ...x) => x.map((text) => ({ who, text })),
  STOPS = () => [
    { s: land.soba, name: 'Park at Hoshiya', step: 14 },
    { s: HOUSE, name: 'Pull into the driveway', step: 13, own: 1 },
    { s: ZONE.vend, name: 'Buy a drink from the machines', act: drinks },
    { s: LOT, name: 'Turn in at the parking lot', step: 4 },
  ];
// where the car is along the road: the nearest bit to where it was a moment ago
function locate(c, all) {
  let best = s,
    d = 1e9;
  for (let q = all ? 0 : s - 14; q <= (all ? 3200 : s + 14); q += all ? 6 : 1) {
    const p = at(q),
      e = (p.x - c.x) ** 2 + (p.z - c.z) ** 2;
    if (e < d) {
      d = e;
      best = q;
    }
  }
  const p = at(best),
    f = (c.x - p.x) * Math.sin(p.h) - (c.z - p.z) * Math.cos(p.h);
  s = best + f;
  const o = at(s);
  u = (c.x - o.x) * Math.cos(o.h) + (c.z - o.z) * Math.sin(o.h);
  return o;
}
function put(q, d) {
  s = q;
  dir = d;
  u = -LANE * d;
  const p = at(q, -LANE * d);
  Object.assign(car, { x: p.x, z: p.z, h: p.h + (d < 0 ? Math.PI : 0), vx: 5, vy: 0, r: 0, dr: 0 });
  cam3 = null;
}
function goal() {
  const j = plan.job;
  if (j)
    return j.kind === 'drop'
      ? flags.done
        ? ''
        : `Take ${j.what} to ${j.where}`
      : rider && !rider.wait
        ? `Take ${j.who} to the parking lot`
        : 'Pick up somebody new at the main gate';
  return flags.cruise
    ? ''
    : plan.to
      ? ''
      : t < 20
        ? `Stop at Hoshiya${G.save.home ? ', your house' : ''} or the parking lot whenever you like`
        : low(G.save)
          ? 'Low on gas. There are stations in town'
          : '';
}
export const drive = {
  id: 'road',
  view: [0, 190, -110, 110, 0, -3],
  backdrop: true,
  inner: new THREE.Scene(),
  world: null,
  closing: false,
  done: false,
  free: true,
  arrows: true,
  leftStick: true,
  noLean: true,
  homeable: true,
  quick: 1.2,
  build(g) {
    silvia.build(g);
    this.world = silvia.world;
    land = road().land;
    pick = picker(land.lights);
    smoke = puffs(new THREE.Scene());
    skid = marks(new THREE.Scene());
    oncoming = ['kei', 'truck', 'sedan', 'wagon', 'taxi'].map((n, i) => {
      const c = makeCar(n, TYPES[n].cols[i % TYPES[n].cols.length]);
      c.g.add(cone());
      return c;
    });
    {
      const c = makeCar('hatch', TYPES.hatch.cols[0]);
      c.g.add(cone());
      c.egg = 1;
      oncoming.push(c);
    }
    {
      const c = makeCar('taxi', [0.62, 0.62, 0.61], false, { taxi: 0, patrol: 1, lamps: 'square', H: 1.42 });
      police(c);
      c.g.add(cone());
      oncoming.push(c);
    }
  },
  enter() {
    uni.uMode.value = 1;
  },
  leave() {
    this.hush();
    cockpit(null, 0, G || {});
    hid?.forEach((o) => {
      o.visible = true;
    });
    hid = null;
    if (car) {
      this.world.remove(car.g);
      car = null;
    }
    for (const c of oncoming || []) this.world.remove(c.g);
    if (rider) {
      this.world.remove(rider.g);
      rider = null;
    }
    if (land) {
      land.train.visible = false;
      land.blink.forEach((o) => {
        o.visible = false;
      });
    }
  },
  hush() {
    gauge(null);
    for (const c of oncoming || []) {
      c.snd?.stop();
      c.snd = null;
    }
  },
  // o: from (metres), dir (+1 toward the docks), job, to, cruise
  start(g, o) {
    if (car) this.leave();
    G = g;
    t = 0;
    home = 0;
    cross = 0;
    arm = 0;
    cur = null;
    cam3 = null;
    camM = 0;
    tilt = 0;
    rider = null;
    drove = 0;
    heard = 0;
    flags = { cruise: G.mode === 'meet' };
    plan = { ...o, job: G.mode === 'meet' ? null : o?.job || G.save.job };
    this.closing = this.done = false;
    this.next = null;
    G.look.ty = 0;
    Object.assign(D, { G, smoke, skid, t: 0 });
    hid = road().cars.filter((q) => q.visible);
    hid.forEach((q) => {
      q.visible = false;
    });
    car = ownCar(G.save);
    car.beam = cone();
    car.g.add(car.beam);
    this.world.add(car.g);
    const T = tune(G.save.parts, G.save.damage, G.save);
    T.top = Math.min(T.top, 27);
    T.a = Math.min(T.a, 5.6);
    T.loose = 0;
    Object.assign(car, {
      vx: 5,
      vy: 0,
      r: 0,
      steer: 0,
      gear: 1,
      shift: 0,
      rpm: 1200,
      ax: 0,
      spin: 0,
      spinR: 0,
      slip: 0,
      load: 0,
      dr: 0,
      inS: 0,
      tune: T,
    });
    const from = plan.from ?? (plan.job ? 1150 : flags.cruise ? LOT - Math.random() * 60 : LOT);
    put(from, plan.dir ?? (plan.job || !plan.from ? -1 : 1));
    if (plan.job) {
      G.save.job = plan.job;
      G.store();
    }
    oncoming.forEach((c, i) => {
      c.at = c.egg ? 220 + Math.random() * 500 : c.cop ? 160 + Math.random() * 700 : 90 + i * 210;
      c.v = c.egg ? 9 : 11 + i;
      c.on = 0;
      c.g.visible = false;
      this.world.add(c.g);
    });
    if (plan.job?.kind === 'fetch') {
      const j = plan.job,
        p = at(j.s, 4.7);
      rider = makePerson({ ...extra(j.who.length * 3), smoke: 0, name: j.who, pose: 'wave' }).at(
        p.x,
        p.z,
        p.h - Math.PI / 2,
      );
      rider.wait = 1;
      this.world.add(rider.g);
    }
    if (!flags.cruise)
      G.say('北へ', plan.job ? 'The coast road, back toward town' : 'The road with the white poles', false);
  },
  skipTo() {
    const j = plan.job;
    if (j) {
      pay(G, j);
      if (j.kind === 'fetch') {
        joined(j.who);
        G.catchItem('newkid');
      }
    }
    this.next = { step: 4 };
  },
  key(k) {
    if (k === 'home') {
      if (!home && !G.busy) whereTo(G, 'road', go);
      return;
    }
    if (G.busy || home) return;
    if (k === 'c') camM = 1 - camM;
    if (k === 'back' && cur) {
      const c = cur;
      cur = null;
      G.prompt();
      c.act();
    }
  },
  frame(g, dt, st) {
    G = g;
    const { clamp, mix, look, cam, keys: K, touch: Tc } = G,
      live = st === 'ride',
      c = car;
    if (!c) return;
    t += dt;
    D.t = t;
    G.foot = false;
    const on = (...k) => (k.some((q) => K.has(q)) ? 1 : 0);
    let steer = clamp(on('d', 'ArrowRight') - on('a', 'ArrowLeft') + (Tc.r || 0) - (Tc.l || 0) + G.stick[0], -1, 1),
      gas = Math.max(on('w', 'ArrowUp'), Tc.g || 0, G.trig[1]),
      brake = Math.max(on('s', 'ArrowDown'), Tc.b || 0, G.trig[0]);
    if (G.busy || home) {
      steer = 0;
      gas = home ? 0.4 : 0;
      brake = G.busy ? 1 : 0;
      if (G.busy && c.vx < 0.6) {
        brake = 0;
        c.vx = c.vy = c.r = 0;
      }
    }
    // the lane: let go and it follows the road. Corners it can't take, it slows down for
    const p = at(s),
      facing = Math.cos(angle(c.h - p.h)) >= 0 ? 1 : -1;
    if (Math.abs(angle(c.h - p.h - (facing < 0 ? Math.PI : 0))) < 0.8) dir = facing;
    const L = 5 + Math.abs(c.vx) * 0.45,
      aim = at(s + dir * L, -LANE * dir),
      help = clamp(
        ((((angle(Math.atan2(aim.x - c.x, -(aim.z - c.z)) - c.h) * 2 * 2.47) / L) * (1 + Math.abs(c.vx) * 0.028)) /
          0.6) *
          1.15,
        -1,
        1,
      );
    if (c.vx > 0.5) steer = clamp(steer * 0.8 + help * (1 - Math.abs(steer) * 0.75), -1, 1);
    let k = 0;
    for (let q = 0; q < 46; q += 8) k = Math.max(k, Math.abs(bend(s + dir * q)) / (1 + q * 0.012));
    const lim = Math.min(s < 640 ? 14 : 25, Math.sqrt(4.6 / Math.max(k, 0.002)));
    if (c.vx > lim) {
      gas = 0;
      brake = Math.max(brake, Math.min(0.6, (c.vx - lim) * 0.25));
    }
    // the crossing: once each drive, if you come up to it
    const X = ZONE.cross,
      toX = (X - s) * dir - 6;
    if (!cross && toX > 20 && toX < 95 && drove > 60) {
      cross = 1;
      trainX = 96;
    }
    if (cross === 1) {
      arm = Math.min(1, arm + dt / 2.2);
      if (toX < 34 && (c.vx < 1 || arm >= 1)) trainX -= 17 * dt;
      if (trainX < -96) cross = 2;
      if (toX > 0 && toX < (c.vx * c.vx) / 9 + 7) {
        brake = 1;
        gas = 0;
      }
      if (toX > -1 && toX < 1) c.vx = Math.min(c.vx, 0);
    } else arm = Math.max(0, arm - dt / 2.2);
    land.arms.forEach((m) => {
      m.rotation.z = m.userData.dir * (1 - arm) * 1.42;
    });
    land.blink.forEach((q, i) => {
      q.visible = cross === 1 && Math.floor(t * 2.17) % 2 === i;
    });
    {
      const a = land.train.userData.a;
      land.train.visible = cross === 1 && trainX < 80;
      land.train.position.set(a.x + Math.cos(a.h) * trainX, 0, a.z + Math.sin(a.h) * trainX);
    }
    const s0 = s;
    step(c, live ? { steer, gas, brake, hand: 0 } : { steer: 0, gas: 0, brake: 1, hand: 0 }, dt);
    c.dr = 0;
    c.vy *= Math.exp(-dt * 6);
    const o = locate(c);
    drove += Math.abs(s - s0);
    if (live) burn(G, Math.abs(s - s0), dt);
    const wall = s < 640 ? 3.0 : s > 1800 ? 3.2 : 3.4,
      over = Math.abs(u) - wall;
    if (over > 0) {
      const e = Math.sign(u);
      c.x -= Math.cos(o.h) * e * over;
      c.z -= Math.sin(o.h) * e * over;
      c.vx *= Math.exp(-dt * 1.5);
      u = wall * e;
    }
    seatCar(c, dt);
    // the ones coming the other way
    for (const q of oncoming) {
      if (!q.on && drove > q.at && !(q.egg && (dir > 0 || flags.egg))) {
        q.on = 1;
        q.s = s + dir * 210;
        q.d = -dir;
        q.now = q.v;
        if (oncoming.some((e) => e !== q && e.on && Math.abs(e.s - q.s) < 16)) {
          q.on = 0;
          q.at = drove + 30;
          continue;
        }
        if (q.s < 30 || q.s > 3080) {
          q.on = 0;
          q.at = drove + 120;
          continue;
        }
        if (q.egg) flags.egg = 1;
        q.g.visible = true;
        q.snd = live ? G.audio?.car(q.t.snd) : null;
      }
      if (!q.on) continue;
      const near = (X - q.s) * q.d;
      let go = q.v;
      if (cross === 1 && near > 5) go = Math.min(go, Math.max(0, (near - 6.5) * 0.9));
      for (const e of oncoming)
        if (e !== q && e.on && e.d === q.d) {
          const d = (e.s - q.s) * q.d - (e.t.L + q.t.L) / 2;
          if (d > -3 && d < 22 && (e.s - q.s) * q.d > 0) go = Math.min(go, Math.max(0, (e.now ?? e.v) + (d - 3) * 0.6));
        }
      q.now = mix(q.now ?? q.v, go, Math.min(1, dt * 4));
      q.s += q.d * q.now * dt;
      q.spin = (q.spin || 0) - (q.now * dt) / q.t.r;
      const p2 = at(q.s, -LANE * q.d);
      q.g.position.set(p2.x, 0, p2.z);
      q.g.rotation.y = -(p2.h + (q.d < 0 ? Math.PI : 0));
      for (const [w, m] of q.wheels) w.rotation.x = m > 0 ? q.spin : -q.spin;
      const gap = Math.hypot(p2.x - c.x, p2.z - c.z);
      q.snd?.set(gap, 0, 12, 0.35);
      if (q.egg && gap < 16 && !flags.saw) {
        flags.saw = 1;
        G.catchItem('egg');
        G.sub('', 'A little boxy hatchback goes by, heading the other way.', 4);
      }
      if ((q.s - s) * dir < -60 || q.s < 20 || q.s > 3090) {
        q.on = 0;
        q.g.visible = false;
        q.snd?.stop();
        q.snd = null;
        q.at = drove + 260 + Math.random() * 300;
      }
    }
    for (const q of oncoming) {
      if (!q.on) continue;
      const h = -q.g.rotation.y,
        o = overlap(c, { x: q.g.position.x, z: q.g.position.z, h, t: q.t });
      if (o) {
        bump(c, o.x, o.z, o.d, Math.sin(h) * q.now, -Math.cos(h) * q.now);
        q.now *= 0.9;
        locate(c);
      }
    }
    if (rider?.g.visible) rider.step(dt, t, [c.x, c.z], G.speaker === rider.name);
    // eyes
    const wide = clamp(1.6 / cam.aspect, 1, 1.5),
      yaw = look.yaw * R3,
      pr = look.pitch * R3,
      sp = Math.abs(c.vx);
    cam3 = swing(c, cam3, c.h, dt);
    cam.up.set(0, 1, 0);
    const talkTo = rider?.g.visible && G.speaker === rider.name ? rider : null;
    cockpit(c, camM && !talkTo, G, dt);
    if (talkTo) {
      const a = Math.atan2(c.x - talkTo.x, -(c.z - talkTo.z));
      cam.position.set(talkTo.x + Math.sin(a) * 2.3, 1.5, talkTo.z - Math.cos(a) * 2.3);
      V.set(talkTo.x, 1.38, talkTo.z);
      cam.fov = 44 * mix(1, wide, 0.5);
    } else if (camM) {
      const y = c.h + yaw;
      V.set(cam.position.x + Math.sin(y), cam.position.y + pr - 0.05, cam.position.z - Math.cos(y));
      cam.fov = 66 * mix(1, wide, 0.5);
    } else {
      const y = cam3 + yaw * 1.5,
        d = 5.7 + sp * 0.04 + (c.camPull || 0);
      cam.position.set(c.x - Math.sin(y) * d, 1.95 - pr * 1.6, c.z + Math.cos(y) * d);
      V.set(c.x + Math.sin(y) * 1.5, 0.95, c.z - Math.cos(y) * 1.5);
      cam.fov = (56 + sp * 0.3) * mix(1, wide, 0.5);
    }
    cam.lookAt(V);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    // light, the same air as the first night
    const Z = ZONE,
      town = clamp(1 - (s - 260) / 300, 0, 1),
      pt = clamp((s - Z.port + 120) / 160, 0, 1);
    uni.uDens.value = s < 640 ? 0.015 : s < Z.coast ? 0.022 : 0.013;
    uni.uFog.value.setRGB(
      0.02 + 0.022 * town + 0.03 * pt,
      0.024 + 0.018 * town + 0.018 * pt,
      0.031 + 0.018 * town + 0.004 * pt,
    );
    uni.uAmb.value.setRGB(0.052, 0.06, 0.08);
    uni.uSC.value.set(0, 0, 0);
    pick(cam, talkTo ? [{ p: [cam.position.x, 2.0, cam.position.z], c: [0.7, 0.62, 0.52], r: 2.2 }] : []);
    [c, ...oncoming.filter((q) => q.on).slice(0, 3)].forEach((q, i) => {
      q.g.updateMatrixWorld(true);
      uni.uHP.value[i].set(0, 0.62, -2.3).applyMatrix4(q.g.matrixWorld);
      uni.uHD.value[i].set(0, -0.045, -1).transformDirection(q.g.matrixWorld);
      uni.uHC.value[i].set(1.7, 1.45, 1.05).multiplyScalar(talkTo ? 0.3 : i ? 0.7 : 1);
    });
    for (let i = 1 + oncoming.filter((q) => q.on).slice(0, 3).length; i < 4; i++) uni.uHC.value[i].set(0, 0, 0);
    if (!live) return;
    G.audio?.drive({
      rpm: c.rpm,
      load: c.load,
      engine: 0.9,
      pipe: exhaust(G.save.parts),
      turbo: turbo(G.save),
      radio: 1,
      inside: 1,
      v: sp,
      open: 0.6,
      squeal: 0,
      bell: cross === 1 ? clamp(1 - Math.abs(toX) / 100, 0.15, 1) : 0,
      train: cross === 1 ? Math.exp(-(((trainX + 12) / 34) ** 2)) * clamp(1 - toX / 90, 0, 1) : 0,
      frogs: warm() * clamp((s - 700) / 160, 0, 1) * clamp((Z.coast - s) / 160, 0, 1),
      sea: clamp((s - Z.coast + 40) / 120, 0, 1),
    });
    if (home) {
      home += dt;
      this.closing = true;
      G.prompt();
      G.goal('');
      if (home > 1.5) this.done = true;
      return;
    }
    if (G.busy) {
      cur = null;
      return;
    }
    // things to stop for
    const j = plan.job;
    cur = null;
    if (c.vx < 3) {
      if (j?.kind === 'drop' && !flags.done && Math.abs(s - j.s) < 16)
        cur = { label: `Hand over ${j.what}`, act: drop };
      else if (rider?.wait && Math.abs(s - j.s) < 14) cur = { label: 'Open the passenger door', act: fetch };
      else
        for (const q of STOPS())
          if (Math.abs(s - q.s) < 15 && (!q.own || G.save.home) && (!flags.cruise || q.step !== 13))
            cur = rider
              ? q.step === 4
                ? { label: q.name, act: arrive }
                : null
              : { label: q.name, act: q.act || (() => go({ step: q.step })) };
      if (!cur && c.vx < 2 && drove > 25) cur = { label: 'Turn around', act: () => G.cut(() => put(s, -dir), 0.2) };
    }
    if (((dir > 0 && s > HI - 30) || (dir < 0 && s < LO + 30)) && !flags.end) {
      flags.end = 1;
      const back = () => {
        G.cut(() => {
          put(dir > 0 ? HI - 60 : LO + 60, -dir);
          flags.end = 0;
        }, 0.2);
      };
      if (rider || plan.job) {
        back();
        return;
      }
      if (dir < 0) {
        go({ step: 19, o: { at: [62, -330, Math.PI] } });
        return;
      }
      G.talk([
        {
          who: '',
          text: 'This is the harbor gate.',
          choices: [
            ...(flags.cruise ? [] : [{ text: 'Go in to the docks', do: () => go({ step: 5 }) }]),
            { text: 'Turn around', do: back },
          ],
        },
      ]);
      return;
    }
    if (rider && !rider.wait)
      for (const [d, w, x] of RIDE(j))
        if (d > heard && drove - flags.from > d) {
          heard = d;
          G.sub(w, x);
        }
    if (cur) G.prompt('back', cur.label);
    else if (t < 9)
      G.hint(
        G.padOn
          ? 'RT gas, LT brake. The car keeps its lane, RB camera'
          : matchMedia('(pointer: coarse)').matches
            ? 'Hold Go. The car keeps its lane'
            : 'W gas, S brake. The car keeps its lane, C camera',
      );
    else {
      const e = j && ((j.kind === 'drop' && !flags.done) || rider?.wait) ? j.s : rider ? LOT : null,
        far = e == null ? 1e9 : (e - s) * dir;
      G.hint(
        far > 0 && far < 120 && c.vx > 3
          ? rider && !rider.wait
            ? 'The lot is just ahead. Slow down'
            : 'Just ahead. Slow down'
          : e != null && far < -30
            ? 'You drove past. Stop to turn around'
            : '',
      );
    }
    G.goal(goal());
  },
  chart() {
    if (!car) return null;
    const p = [];
    for (let q = Math.max(0, s - 320); q <= s + 320; q += 16) {
      const a = at(q);
      p.push([a.x, a.z]);
    }
    const j = plan?.job,
      g = j && ((j.kind === 'drop' && !flags.done) || rider?.wait) ? at(j.s) : rider ? at(LOT) : null;
    return {
      me: [car.x, car.z, car.h],
      span: 520,
      lines: [{ p, c: '#8d83a0', w: 7 }],
      dots: STOPS()
        .filter((q) => !q.own || G.save.home)
        .map((q) => {
          const a = at(q.s, -7);
          return [a.x, a.z, '#ffc83a', 4, q.own ? 'home' : { 14: 'food', 4: 'p' }[q.step] || 'drink'];
        }),
      goal: g ? [g.x, g.z] : null,
    };
  },
  end: () => ({ title: '', text: '' }),
  place: () => 'road',
  me: () =>
    car && {
      x: car.x,
      y: 0,
      z: car.z,
      h: car.h,
      vx: Math.sin(car.h) * car.vx,
      vz: -Math.cos(car.h) * car.vx,
      s: car.steer,
    },
  go(g, to, o) {
    t = to;
    if (o.s != null) put(o.s, o.dir ?? dir);
    if (o.v != null) car.vx = o.v;
  },
  info: () => ({
    t,
    s: +s?.toFixed(0),
    u: +u?.toFixed(2),
    dir,
    v: car && +car.vx.toFixed(1),
    cur: cur?.label,
    cross,
    rider: rider && rider.name,
    job: plan?.job?.id,
    drove: drove | 0,
    home,
  }),
};
const joined = (n) => {
  const S = G.save;
  S.crew = [...(S.crew || []).filter((q) => q !== n), n];
  G.store();
};
function go(n) {
  drive.next = n;
  home = 0.01;
}
function drop() {
  const j = plan.job;
  flags.done = 1;
  pay(G, j);
  plan.job = null;
  G.talk([
    { who: '', text: `"Oh, that's for me! Thank you so much." They pay you ${yen(j.pay)}.` },
    {
      who: '',
      text: 'Where to now?',
      choices: [
        { text: 'Keep driving' },
        { text: 'Hoshiya, to eat', do: () => go({ step: 14 }) },
        { text: 'Back to the lot', do: () => go({ step: 4 }) },
        ...(G.save.home ? [{ text: 'Home', do: () => go({ step: 13 }) }] : []),
      ],
    },
  ]);
}
function fetch() {
  const j = plan.job;
  G.talk(
    [
      ...say(j.who, 'Hi! Are you Nick, from the board?'),
      {
        who: j.who,
        text: `I'm ${j.who}. I just got in from ${j.from}.`,
        choices: [
          { text: 'Welcome! Hop in', then: say(j.who, 'Thanks!') },
          { text: 'How was the flight?', then: say(j.who, 'So long! But I made it.') },
        ],
      },
    ],
    () => {
      G.cut(() => {
        rider.wait = 0;
        rider.g.visible = false;
        flags.from = drove;
        put(s, 1);
        car.vx = 0;
      }, 0.6);
    },
  );
}
function arrive() {
  const j = plan.job;
  G.talk(
    [
      ...say(j.who, "Wow, look at all the cars! Thanks for the ride. Here's some gas money."),
      { who: '', text: `${j.who} gives you ${yen(j.pay)}.` },
    ],
    () => {
      pay(G, j);
      joined(j.who);
      G.catchItem('newkid');
      go({ step: 4 });
    },
  );
}
function drinks() {
  G.shop({
    title: 'Vending machines',
    sub: 'In the middle of nowhere, and all lit up. Red label is hot.',
    items: () =>
      MACHINE.map((id) => {
        const [name, price, note, use, hot] = GOODS[id];
        return {
          name,
          price,
          small: hot ? 'Hot' : '',
          note: use || note,
          draw: icon(id),
          off: G.save.cash < price,
          act: () => {
            G.save.cash -= price;
            G.save.bag[id] = (G.save.bag[id] || 0) + 1;
            G.store();
            G.audio?.clunk();
            return `Clunk. ${name}.`;
          },
        };
      }),
    done: () => {},
  });
}
