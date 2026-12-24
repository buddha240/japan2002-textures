// Chapter 1: the bus from Narita to Haneda.
import { THREE, uni, TUNNEL } from './common.js';
import { buildWorld } from './world.js';
import { makeCar, TYPES, TRAFFIC } from './cars.js';
import { buildBus, EYE } from './bus.js';

const END = 3400,
  SPEED = 25,
  V = new THREE.Vector3(),
  F = new THREE.Vector3();
const thinks = [
  [430, 'Fourteen hours on a plane. Almost there.', 5],
  [800, 'flightline_dex: ride the bus to the last stop. look for the dark green car', 6.5],
  [1760, 'You have been talking to these people online for a year. Tonight you finally meet them.', 6.5],
  [3060, 'Your first time in Japan.', 5],
];
const says = [
  [90, 'ご乗車ありがとうございます', 'Thank you for riding'],
  [1230, '湾岸線を走行中', 'On the Bayshore Route'],
  [2960, 'まもなく 終点です', 'The last stop is coming up'],
];
let thought = 0,
  stepWorld,
  inside,
  s = 1010,
  said = 0,
  thumpAt = 0,
  jt = -9,
  wetNow = 1,
  bag = [],
  nextCar = 1.5;
const cars = [],
  pool = new Map();

function spawn(G, name, at = 24) {
  if (!name) {
    if (!bag.length) bag = [...TRAFFIC].sort(() => Math.random() - 0.5);
    name = bag.pop();
  }
  const t = TYPES[name],
    lane = name === 'truck' || name === 'kei' || name === 'taxi' ? 3.6 : Math.random() < 0.62 ? 3.6 : 7.25;
  if (cars.some((c) => c.x === lane && Math.abs(c.rel - at) < 9 + c.t.L / 2 + t.L / 2)) {
    bag.push(name);
    return false;
  }
  const ci = Math.floor(Math.random() * t.cols.length),
    k = name + ci,
    car = pool.get(k)?.pop() || makeCar(name, t.cols[ci]);
  car.key = k;
  car.x = lane;
  car.rel = at + t.L / 2;
  car.v = car.want = t.speed * (0.85 + Math.random() * 0.4);
  car.push = 0.2;
  car.hang = t.hang && Math.random() < 0.7 ? 2.6 + Math.random() * 2.6 : 0;
  car.hangAt = -1.5 - Math.random() * 3;
  car.spin = 0;
  car.seen = 0;
  car.sway = Math.random() * 9;
  car.snd = G.live ? G.audio?.car(t.snd) : null;
  bus.world.add(car.g);
  cars.push(car);
  return true;
}
function drop(c) {
  bus.world.remove(c.g);
  c.snd?.stop();
  c.snd = null;
  cars.splice(cars.indexOf(c), 1);
  if (!pool.has(c.key)) pool.set(c.key, []);
  pool.get(c.key).push(c);
}
function traffic(G, dt, live) {
  nextCar -= dt;
  if (nextCar < 0 && live && cars.length < 9) nextCar = spawn(G) ? 2.0 + Math.random() * 2.6 : 0.6;
  for (const c of [...cars]) {
    let want = c.want,
      push = 0.25;
    if (c.hang > 0 && c.rel < c.hangAt + 2) {
      want = 0.25;
      c.hang -= dt;
      push = 0.12;
      if (c.hang <= 0) c.want = c.t.speed * 1.5 + 3;
    } else if (c.want > c.t.speed * 1.45) push = G.clamp(1 - (c.v / c.want) * 0.35, 0.3, 1);
    for (const o of cars)
      if (o !== c && o.x === c.x && o.rel < c.rel) {
        const gap = c.rel - o.rel - (o.t.L + c.t.L) / 2;
        if (gap < 14) want = Math.min(want, o.v + (gap - 7) * 0.5);
      }
    c.v += G.clamp(want - c.v, -5 * dt, 3.2 * dt);
    c.push = G.mix(c.push, push, dt * 2);
    c.rel -= c.v * dt;
    c.spin -= ((SPEED + c.v) * dt) / c.t.r;
    c.g.position.set(c.x + Math.sin(G.time * 0.5 + c.sway) * 0.09, Math.sin(G.time * 7 + c.sway) * 0.004, c.rel - s);
    for (const [w, m] of c.wheels) w.rotation.x = m > 0 ? c.spin : -c.spin;
    c.snd?.set(Math.hypot(c.x, c.rel), c.rel, c.v, c.push);
    if (c.rel < -230) drop(c);
  }
}

export const bus = {
  id: 'bus',
  view: [70, 104, 24, 122, 66, -2],
  backdrop: false,
  world: new THREE.Scene(),
  inner: null,
  camIn: null,
  closing: false,
  done: false,
  build(G) {
    stepWorld = buildWorld(this.world);
    inside = buildBus(G.tex);
    this.inner = inside.scene;
    this.camIn = G.cam.clone();
    inside.glass.uniforms.uRes.value = G.res;
  },
  enter() {
    uni.uMode.value = 0;
    uni.uFog.value.setRGB(0.03, 0.022, 0.03);
    uni.uAmb.value.setRGB(0.05, 0.045, 0.06);
  },
  leave() {
    for (const c of [...cars]) drop(c);
  },
  idle() {
    s = 1010;
    this.closing = this.done = false;
  },
  start() {
    for (const c of [...cars]) drop(c);
    bag = [];
    nextCar = 3;
    s = 0;
    said = 0;
    thought = 0;
    thumpAt = 0;
    this.closing = this.done = false;
  },
  end: (G) => ({ title: 'Last stop', text: 'Look for the dark green car.' }),
  frame(G, dt, state) {
    const { look, cam, time, calm, clamp, mix } = G,
      riding = state === 'ride';
    s += SPEED * dt;
    if (state === 'title' && s > 1400) s = 760;
    if (state === 'end') s = Math.min(s, END + 5);
    this.closing = s > END - 95;
    this.done = riding && s >= END;
    const m = calm ? 0 : 1,
      bob = m * (Math.sin(time * 9.1) * 0.0016 + Math.sin(time * 1.7) * 0.006),
      jolt = m * Math.exp(-Math.max(0, time - jt) * 9) * Math.sin((time - jt) * 38) * 0.01;
    const y = (look.yaw * Math.PI) / 180,
      p = (look.pitch * Math.PI) / 180;
    V.set(Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p));
    const wide = clamp(1.6 / cam.aspect, 1, 1.5),
      fov = mix(58, 40, look.lean) * mix(1, wide, 0.6);
    for (const [c, z] of [
      [cam, -s],
      [this.camIn, 0],
    ]) {
      c.aspect = cam.aspect;
      c.fov = fov;
      c.position.set(EYE.x + look.lean * 0.22, EYE.y + bob + jolt, z);
      c.up.set(m * Math.sin(time * 0.8) * 0.004, 1, 0);
      c.lookAt(c.position.x + V.x, c.position.y + V.y, c.position.z + V.z);
      c.updateProjectionMatrix();
      c.updateMatrixWorld();
    }
    const tn = s > -TUNNEL[0] && s < -TUNNEL[1] ? 1 : 0,
      ripple = s > 1420 && s < 1740 ? 16 : 50;
    if (s - thumpAt >= ripple) {
      thumpAt = Math.floor(s / ripple) * ripple;
      jt = time;
      if (riding) G.audio?.thump(ripple === 16 ? 0.6 : 0.9);
    }
    const u = inside.glass.uniforms;
    wetNow += ((tn ? 0.12 : 1) - wetNow) * dt * 0.35;
    u.uWet.value = wetNow;
    u.uRun.value += dt * (0.5 + 0.5 * wetNow);
    inside.off.value = -s;
    if (state !== 'end') {
      stepWorld(s, time);
      traffic(G, dt, s < END - 130);
    }
    if (riding) {
      G.audio?.update(s, tn, SPEED);
      if (said < says.length && s > says[said][0]) {
        const [, j, en] = says[said++];
        G.say(j, en);
      }
      if (thought < thinks.length && s > thinks[thought][0]) {
        const [, x, q] = thinks[thought++];
        G.sub('', x, q);
      }
      if (s > 60 && s < 330)
        G.hint(G.padOn ? 'Look around with either stick' : 'Move the mouse or drag to look around');
      else G.hint('');
    }
  },
  go(G, to, o) {
    s = to;
    for (const c of [...cars]) drop(c);
    (o.cars || []).forEach(([n, x, r, ci]) => {
      const c = makeCar(n, TYPES[n].cols[ci || 0]);
      Object.assign(c, { key: n + 't', x, rel: r, v: 0, want: 0, push: 0, hang: 0, spin: 0, seen: 0, sway: 0 });
      this.world.add(c.g);
      cars.push(c);
    });
    nextCar = o.traffic ? 1 : 99;
    thumpAt = s;
  },
  info: () => ({ s, cars: cars.length }),
};
