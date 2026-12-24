// The cut to the map: your car waits at the crossing, the train fills the picture, and when it's gone you're looking at paper.
import { warm } from './climate.js';
import { THREE, uni } from './common.js';
import { picker, at, ZONE } from './land.js';
import { silvia, road } from './ride2.js';
import { ownCar } from './cars.js';
import { cone } from './ride2.js';
let G, t, car, pick, land, hid;
const STOP = ZONE.cross - 9,
  V = new THREE.Vector3();
export const crossing = {
  id: 'crossing',
  view: [0, 40, -20, 20, 0, -2],
  backdrop: true,
  inner: new THREE.Scene(),
  world: null,
  closing: false,
  done: false,
  wet: true,
  noLean: true,
  skip: true,
  quick: 0.35,
  items: {},
  build(g) {
    silvia.build(g);
    this.world = silvia.world;
    land = road().land;
    pick = picker(land.lights);
  },
  enter() {
    uni.uMode.value = 1;
  },
  leave() {
    this.hush();
    hid?.forEach((o) => {
      o.visible = true;
    });
    hid = null;
    if (car) {
      this.world.remove(car.g);
      car = null;
    }
    if (land) {
      land.train.visible = false;
      land.blink.forEach((o) => {
        o.visible = false;
      });
    }
  },
  hush() {},
  start(g, o) {
    G = g;
    t = 0;
    this.o = o;
    this.closing = this.done = false;
    hid = road().cars.filter((q) => q.visible);
    hid.forEach((q) => {
      q.visible = false;
    });
    if (car) this.world.remove(car.g);
    car = ownCar(G.save);
    car.g.add(cone());
    this.world.add(car.g);
    G.prompt('skip', 'Skip');
  },
  key(k) {
    if (k === 'use' || k === 'back') t = Math.max(t, 50);
  },
  frame(g, dt, st) {
    t += dt;
    const { cam } = g,
      s = STOP - 46 * Math.exp(-t * 0.95) * (1 - Math.min(1, t / 6) * 0.2) - 1,
      p = at(s, 0),
      sp = 44 * Math.exp(-t * 0.95),
      a = land.train.userData.a,
      x = 40 - (t - 3.6) * 15;
    car.g.position.set(p.x + Math.cos(p.h) * -1.7, 0, p.z + Math.sin(p.h) * -1.7);
    car.g.rotation.y = -p.h;
    for (const [w, m] of car.wheels) w.rotation.x -= (m * sp * dt) / 0.3;
    const arm = Math.min(1, Math.max(0, (t - 0.6) / 2.2));
    land.arms.forEach((m) => {
      m.rotation.z = m.userData.dir * (1 - arm) * 1.42;
    });
    land.blink.forEach((q, i) => {
      q.visible = Math.floor(t * 2.17) % 2 === i;
    });
    land.train.visible = t > 2;
    land.train.position.set(a.x + Math.cos(a.h) * x, 0, a.z + Math.sin(a.h) * x);
    const c = at(ZONE.cross + 6.5 - Math.min(1.2, t * 0.2), 1.6),
      q = at(STOP - 1, -1.2);
    cam.up.set(0, 1, 0);
    cam.position.set(c.x, 1.25, c.z);
    V.set(q.x, 1.0, q.z);
    cam.lookAt(V);
    cam.fov = 46 * Math.min(1.5, Math.max(1, 1.6 / cam.aspect));
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    uni.uDens.value = 0.012;
    uni.uFog.value.setRGB(0.03, 0.034, 0.042);
    uni.uAmb.value.setRGB(0.05, 0.056, 0.074);
    pick(cam);
    car.g.updateMatrixWorld(true);
    for (let i = 1; i < 4; i++) uni.uHC.value[i].set(0, 0, 0);
    uni.uHP.value[0].set(0, 0.62, -2.3).applyMatrix4(car.g.matrixWorld);
    uni.uHD.value[0].set(0, -0.045, -1).transformDirection(car.g.matrixWorld);
    uni.uHC.value[0].set(1.3, 1.12, 0.84);
    if (st !== 'ride') return;
    const near = Math.exp(-(((x + 9) / 26) ** 2));
    g.audio?.drive({
      rpm: 850 + sp * 60,
      load: 0.05,
      engine: 0.7,
      v: sp * 0.3,
      open: 0.7,
      radio: 0.6,
      inside: 0.5,
      bell: 1,
      train: near,
      frogs: warm() * 0.2,
    });
    if (x < 1.5 || t > 50) this.closing = true;
    if (x < -4 || t > 50.5) {
      this.next = { step: this.o?.to ?? 9, o: { leg: 2 } };
      this.done = true;
    }
  },
  end: () => ({ title: '', text: '' }),
  go(g, to) {
    t = to;
  },
  info: () => ({ t }),
};
