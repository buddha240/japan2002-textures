// Under the lights in Mr. Sato's garage: paint, wheels, how low it sits, stickers. All of it is free and all of it can be changed back.
import { THREE, uni, Batch, litMat, rng, glows } from './common.js';
import { ownCar } from './cars.js';
import { FIELDS, STEP_LOW, tidy, PAINT } from './look.js';
import { cockpit } from './cockpit.js';
import { KIT, MOVE, kitOf, SOLD } from './kit.js';
const $ = (id) => document.getElementById(id);
let G,
  t,
  car,
  turn,
  spin,
  back,
  sag = 0,
  high = 0;
const LINE = 'Change anything you like. It is all free.';
function wreck(g) {
  g?.traverse((o) => {
    if (o.isMesh && o.material?.uniforms?.uT) {
      o.material.uniforms.uT.value?.dispose?.();
      o.material.dispose();
      o.geometry.dispose();
    }
  });
}
function dress() {
  if (car) {
    cockpit(null, false, G);
    style.world.remove(car.g);
    wreck(car.g);
  }
  car = ownCar(G.save);
  car.shine.forEach((o) => {
    o.visible = false;
  });
  style.world.add(car.g);
  const h = tidy(G.save.look)[4] * STEP_LOW;
  sag += h - high;
  high = h;
  settle();
}
// the body and everything on it moves down to where it sits now; the wheels stay where they are
function settle() {
  const wheels = new Set(car.wheels.map(([w]) => w));
  for (const o of car.g.children) if (!wheels.has(o)) o.position.y = sag;
}
// sitting in it: the same kind of list for what's inside, and arrows to slide things around the dash
let seat = false,
  moving = 'fresh';
function inside() {
  const K = kitOf(G.save),
    keep = () => {
      G.save.kit = K;
      G.store();
    },
    btn = (text, key, label, f) => {
      const q = Object.assign(document.createElement('button'), {
        textContent: text,
        className: 'plain',
        onclick: () => {
          f();
          G.audio?.tick?.();
          rows();
          $('srows').querySelector(`[data-k="${key}"]`)?.focus({ preventScroll: true });
        },
      });
      q.dataset.k = key;
      q.setAttribute('aria-label', label);
      return q;
    },
    line = (name, a, v, ...b) => {
      const row = document.createElement('div');
      row.append(
        Object.assign(document.createElement('b'), { textContent: name }),
        ...a,
        Object.assign(document.createElement('span'), { textContent: v }),
        ...b,
      );
      return row;
    };
  const owned = (id, v) => !SOLD.includes(id) || !v || G.save.closet?.includes(`${id}:${v}`);
  const out = KIT.filter(([id, , list]) => !SOLD.includes(id) || list.some((_, v) => v && owned(id, v))).map(
    ([id, name, list]) => {
      const step = (d) => {
        do K[id] = (K[id] + d + list.length) % list.length;
        while (!owned(id, K[id]));
        keep();
        if (MOVE[id] && K[id]) moving = id;
        if (id === 'side') dress();
      };
      return line(
        name,
        [btn('◀', id + 'l', `${name}, previous`, () => step(-1))],
        list[K[id]],
        btn('▶', id + 'r', `${name}, next`, () => step(1)),
      );
    },
  );
  const on = Object.keys(MOVE).filter((id) => K[id]);
  if (!on.length) return out;
  if (!on.includes(moving)) moving = on[0];
  const nudge = (x, z) => {
      const p = K.pos[moving];
      K.pos[moving] = [p[0] + x, p[1] + z];
      keep();
    },
    pick = (d) => {
      moving = on[(on.indexOf(moving) + d + on.length) % on.length];
    },
    name = KIT.find((q) => q[0] === moving)[1];
  return [
    line(
      'Move on the dash',
      [btn('◀', 'pickl', 'Move something else, previous', () => pick(-1))],
      name,
      btn('▶', 'pickr', 'Move something else, next', () => pick(1)),
    ),
    line(
      'Side to side',
      [btn('◀', 'ml', `${name} left`, () => nudge(-0.025, 0))],
      '',
      btn('▶', 'mr', `${name} right`, () => nudge(0.025, 0)),
    ),
    line(
      'Front to back',
      [btn('▲', 'mf', `${name} farther away`, () => nudge(0, -0.02))],
      '',
      btn('▼', 'mc', `${name} closer`, () => nudge(0, 0.02)),
    ),
    ...out,
  ];
}
function view(on) {
  seat = on;
  if (!on) {
    cockpit(null, false, G);
    G.cam.clearViewOffset();
    G.cam.near = 0.1;
  }
  turn = on ? 0 : 0.6;
  spin = on ? 0 : 1;
  if (on) {
    car.g.rotation.y = 0;
    sag = 0;
    settle();
  }
  $('sin').textContent = on ? 'Outside' : 'Inside the car';
  $('sspin').hidden = $('sback2').hidden = $('srand').hidden = on;
  rows();
}
function rows() {
  if (seat) {
    $('srows').replaceChildren(...inside());
    return;
  }
  const l = tidy(G.save.look),
    set = () => {
      G.save.look = l;
      G.store();
      dress();
    };
  $('srows').replaceChildren(
    ...FIELDS.map(([name, list], k) => {
      if (k === 9 && l[5] !== 1) return null;
      const row = document.createElement('div'),
        v = Object.assign(document.createElement('span'), { textContent: list[l[k]] }),
        b = (d) => {
          const q = Object.assign(document.createElement('button'), {
            textContent: k === 4 ? (d < 0 ? '▲' : '▼') : d < 0 ? '◀' : '▶',
            className: 'plain',
          });
          q.dataset.k = k + (d > 0 ? 'r' : 'l');
          q.setAttribute(
            'aria-label',
            `${name}, ${k === 4 ? (d < 0 ? 'higher' : 'lower') : d < 0 ? 'previous' : 'next'}`,
          );
          q.onclick = () => {
            if (k === 4) {
              turn = Math.PI / 2;
              spin = 0;
              if (l[4] + d < 0 || l[4] + d >= list.length) return;
            }
            l[k] = (l[k] + d + list.length) % list.length;
            set();
            v.textContent = list[l[k]];
            G.audio?.[k === 0 || k === 1 ? 'sweep' : k > 4 ? 'tick' : 'ratchet']?.();
            if (k === 5) {
              rows();
              $('srows')
                .querySelector(`[data-k="5${d > 0 ? 'r' : 'l'}"]`)
                ?.focus();
            }
          };
          return q;
        };
      row.append(Object.assign(document.createElement('b'), { textContent: name }), b(-1), v, b(1));
      return row;
    }).filter(Boolean),
  );
}
export const style = {
  id: 'style',
  panel: 'styler',
  view: [0, 120, -60, 60, 0, -2],
  backdrop: true,
  world: new THREE.Scene(),
  inner: new THREE.Scene(),
  closing: false,
  done: false,
  noLean: true,
  arrows: true,
  quick: 0.8,
  items: {},
  build(g) {
    G = g;
    const q = new Batch(),
      r = rng(8),
      tin = [0.21, 0.23, 0.23],
      wood = [0.15, 0.1, 0.07],
      GL = [];
    for (let x = -9; x < 9; x += 3)
      for (let z = -7; z < 7; z += 3.5) {
        const k = 0.9 + r() * 0.2;
        q.quad([x, 0, z + 3.5], [x + 3, 0, z + 3.5], [x + 3, 0, z], [x, 0, z], [0.17 * k, 0.165 * k, 0.155 * k]);
      }
    q.box(0, 2.4, 6.6, 18, 4.8, 0.2, tin);
    q.box(-8.6, 2.4, 0, 0.2, 4.8, 14, tin);
    q.box(8.6, 2.4, 0, 0.2, 4.8, 14, tin);
    q.box(0, 2.4, -6.8, 18, 4.8, 0.2, tin);
    for (let x = -8; x < 8.6; x += 0.5) {
      q.box(x, 2.4, 6.47, 0.05, 4.8, 0.05, [0.17, 0.19, 0.19]);
      q.box(x, 2.4, -6.67, 0.05, 4.8, 0.05, [0.17, 0.19, 0.19]);
    }
    q.box(0, 4.8, 0, 18, 0.1, 14, [0.09, 0.09, 0.095]);
    for (const x of [-2.6, 2.6])
      for (const z of [-2.4, 2.4]) {
        q.box(x, 3.9, z, 0.22, 0.06, 2.6, [0.95, 1, 0.96], 5);
        GL.push({ p: [x, 3.85, z], c: [0.5, 0.55, 0.5], s: 4 });
      }
    // a turntable he made out of a truck axle
    q.add(
      new THREE.CylinderGeometry(2.7, 2.75, 0.07, 40),
      new THREE.Matrix4().setPosition(0, 0.0, 0),
      [0.12, 0.12, 0.125],
    );
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * 6.2832;
      q.box(
        Math.cos(a) * 2.68,
        0.036,
        Math.sin(a) * 2.68,
        0.14,
        0.012,
        0.14,
        i % 2 ? [0.6, 0.45, 0.05] : [0.04, 0.04, 0.04],
      );
    }
    for (const [z, s] of [
      [5.9, 1],
      [-6.1, -1],
    ]) {
      q.box(-3.5, 0.9, z, 6, 0.08, 0.9, wood);
      for (const x of [-6.3, -3.5, -0.7]) q.box(x, 0.45, z, 0.1, 0.9, 0.8, wood);
      for (let i = 0; i < 11; i++) {
        const p = PAINT[1 + (i % 15)][1];
        q.add(
          new THREE.CylinderGeometry(0.11, 0.11, 0.24, 12),
          new THREE.Matrix4().setPosition(-6 + i * 0.32, 1.06, z + (i % 2) * 0.16 * -s),
          p,
        );
        q.add(
          new THREE.CylinderGeometry(0.115, 0.115, 0.02, 12),
          new THREE.Matrix4().setPosition(-6 + i * 0.32, 1.19, z + (i % 2) * 0.16 * -s),
          [0.4, 0.4, 0.4],
        );
      }
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++)
          q.add(
            new THREE.TorusGeometry(0.24, 0.085, 8, 18),
            new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(2.4 + i * 0.75, 0.09 + j * 0.17, z),
            [0.022, 0.022, 0.024],
          );
      q.box(6.4, 1.0, z, 1.6, 2.0, 0.7, [0.4, 0.06, 0.05]);
      for (let i = 0; i < 6; i++) q.box(6.4, 0.3 + i * 0.3, z - 0.36 * s, 1.4, 0.04, 0.02, [0.5, 0.5, 0.52]);
    }
    this.world.add(q.mesh(litMat()), glows(GL));
    $('sdone').onclick = () => this.leaveNow();
    $('sin').onclick = () => view(!seat);
    $('sspin').onclick = () => {
      turn += Math.PI / 2;
      spin = 0;
    };
    $('sback2').onclick = () => {
      G.save.look = tidy([]);
      G.store();
      dress();
      rows();
    };
    $('srand').onclick = () => {
      const l = FIELDS.map(([, x]) => Math.floor(Math.random() * x.length));
      if (Math.random() < 0.5) l[8] = 0;
      if (Math.random() < 0.4) l[6] = 0;
      G.save.look = l;
      G.store();
      dress();
      rows();
    };
  },
  enter() {
    uni.uMode.value = 1;
  },
  leave() {
    $('styler').hidden = true;
    if (seat) view(false);
  },
  hush() {},
  idle() {},
  start(g, o) {
    G = g;
    t = 0;
    turn = 0.6;
    spin = 1;
    back = o?.back ?? null;
    sag = 0;
    high = tidy(g.save.look)[4] * STEP_LOW;
    this.o = o;
    this.closing = this.done = false;
    this.next = null;
    if (seat) view(false);
    dress();
    rows();
    $('styler').hidden = false;
    G.busy = false;
    $('sline').textContent = LINE;
    setTimeout(() => $('srows').querySelector('button')?.focus({ preventScroll: true }), 50);
  },
  leaveNow() {
    $('styler').hidden = true;
    this.closing = true;
    t = 900;
  },
  key(k) {
    if (k === 'back' || k === 'Escape') this.leaveNow();
  },
  frame(g, dt, st) {
    t += dt;
    const { cam, look } = g,
      side = cam.aspect > 1.05;
    if (seat) {
      this.sit(g, dt, st);
      return;
    }
    if (spin && t > 2) turn += dt * 0.22 * spin;
    car.g.rotation.y +=
      Math.atan2(Math.sin(turn - car.g.rotation.y), Math.cos(turn - car.g.rotation.y)) * Math.min(1, dt * 4);
    car.g.position.y = 0.036;
    if (sag) {
      sag = Math.abs(sag) < 0.0003 ? 0 : sag * Math.exp(-dt * 5);
      settle();
    }
    const d = (side ? 7.2 : 6.9) + (spin ? 0 : 1.3),
      a = -look.yaw * 0.006,
      y = 1.55 - look.pitch * 0.03;
    cam.up.set(0, 1, 0);
    cam.fov = side ? 40 : 76;
    cam.position.set(Math.sin(a) * d, Math.max(0.3, y), Math.max(-6.45, -Math.cos(a) * d * 0.86));
    cam.lookAt(0, side ? 0.62 : -2.0, 0);
    if (side) cam.translateX(1.45);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    uni.uDens.value = 0.002;
    uni.uFog.value.setRGB(0.1, 0.105, 0.11);
    uni.uAmb.value.setRGB(0.2, 0.21, 0.21);
    uni.uSC.value.set(0, 0, 0);
    for (let i = 0; i < 4; i++) uni.uHC.value[i].set(0, 0, 0);
    for (let i = 0; i < 8; i++) uni.uLC.value[i].set(0, 0, 0);
    [
      [-2.6, -2.4],
      [2.6, -2.4],
      [-2.6, 2.4],
      [2.6, 2.4],
    ].forEach(([x, z], i) => {
      uni.uLP.value[i].set(x, 3.8, z, 3.6);
      uni.uLC.value[i].set(0.85, 0.92, 0.84);
    });
    uni.uLP.value[4].set(0, 1.4, -6.0, 3);
    uni.uLC.value[4].set(0.45, 0.4, 0.33);
    if (st === 'ride') g.audio?.drive({ rpm: 850, load: 0, engine: 0, v: 0, open: 0, radio: 0.5, inside: 0.6 });
    if (t > 900.7) {
      this.next = back == null ? { title: 1 } : { step: back, o: this.o?.ret || {} };
      this.done = true;
    }
  },
  // the view from behind the wheel, shifted over so the list doesn't cover the dash
  sit(g, dt, st) {
    const { cam, look } = g,
      W = innerWidth,
      H = innerHeight,
      side = W > H * 1.05;
    car.g.rotation.y = 0;
    car.g.position.y = 0.036;
    car.g.updateMatrixWorld(true);
    cockpit(car, 1, g, dt);
    cam.up.set(0, 1, 0);
    cam.fov = side ? 62 : 80;
    cam.near = 0.05;
    cam.lookAt(
      cam.position.x - 0.3 - Math.sin((look.yaw * Math.PI) / 180) * 1.4,
      cam.position.y - 0.36 - look.pitch * 0.012,
      cam.position.z - 1.3,
    );
    cam.setViewOffset(W, H, side ? W * 0.17 : 0, side ? 0 : H * 0.2, W, H);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    uni.uDens.value = 0.002;
    uni.uFog.value.setRGB(0.1, 0.105, 0.11);
    uni.uAmb.value.setRGB(0.34, 0.35, 0.36);
    if (st === 'ride') g.audio?.drive({ rpm: 850, load: 0, engine: 0, v: 0, open: 0, radio: 0.5, inside: 1 });
    if (t > 900.7) {
      view(false);
      this.next = back == null ? { title: 1 } : { step: back, o: this.o?.ret || {} };
      this.done = true;
    }
  },
  end: () => ({ title: '', text: '' }),
  go(g, to, o) {
    if (o?.turn != null) {
      turn = o.turn;
      spin = 0;
      car.g.rotation.y = turn;
    }
    if (o?.look) {
      G.save.look = o.look;
      dress();
      rows();
    }
    t = to;
  },
  info: () => ({ t, look: G?.save.look, back }),
};
