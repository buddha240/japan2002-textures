// The mirror: make your own character. Opened from the title screen, or from the mirror in the house.
import { THREE, uni, Batch, litMat } from './common.js';
import { LOOK, KEYS, BOUGHT, pick, person, clean } from './char.js';
const $ = (id) => document.getElementById(id);
let G,
  t,
  man,
  turn,
  back,
  pose = 0;
const POSES = ['stand', 'pockets', 'hips', 'crossed', 'wave'];
function dress() {
  if (man) maker.world.remove(man.g);
  man = person(G.save.me, { pose: POSES[pose] }).at(0, 0, Math.PI);
  maker.world.add(man.g);
}
const owned = (k, v) => !BOUGHT.includes(k) || !v || G.save.closet?.includes(`${k}:${v}`);
function rows() {
  const me = (G.save.me ||= {});
  $('mrows').replaceChildren(
    ...KEYS.filter(
      (k) =>
        (k !== 'cap' || pick(me, 'hair') === 4) && (!BOUGHT.includes(k) || LOOK[k][1].some((_, v) => v && owned(k, v))),
    ).map((k) => {
      const [name, list] = LOOK[k],
        row = document.createElement('div'),
        v = Object.assign(document.createElement('span'), { textContent: list[pick(me, k)][0] }),
        move = (d) => {
          let v2 = pick(me, k);
          do v2 = (v2 + d + list.length) % list.length;
          while (!owned(k, v2));
          me[k] = v2;
          G.store();
          dress();
          G.audio?.tick?.();
          if (k === 'hair') {
            rows();
            $('mrows')
              .querySelector(`[data-k=${k}${d > 0 ? 1 : 0}]`)
              ?.focus();
          } else v.textContent = list[me[k]][0];
        };
      const b = (d) => {
        const q = Object.assign(document.createElement('button'), {
          textContent: d < 0 ? '◀' : '▶',
          className: 'plain',
        });
        q.dataset.k = k + (d > 0 ? 1 : 0);
        q.setAttribute('aria-label', `${name}, ${d < 0 ? 'previous' : 'next'}`);
        q.onclick = () => move(d);
        return q;
      };
      row.append(Object.assign(document.createElement('b'), { textContent: name }), b(-1), v, b(1));
      return row;
    }),
  );
}
export const maker = {
  id: 'maker',
  panel: 'maker',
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
    const q = new Batch();
    q.box(0, 1.6, 2.2, 16, 5.6, 0.1, [0.34, 0.3, 0.24]);
    q.box(0, 0.45, 2.12, 16, 0.9, 0.08, [0.2, 0.12, 0.07]);
    q.box(0, -0.03, 0.4, 16, 0.06, 5, [0.3, 0.28, 0.15]);
    for (let i = -3; i < 7; i++) q.box(-2.7 + i * 1.8, 0.004, 0.4, 0.05, 0.006, 5, [0.06, 0.09, 0.05]);
    q.box(-1.9, 1.75, 2.13, 1.0, 1.4, 0.02, [0.1, 0.06, 0.05]);
    q.box(-1.9, 1.75, 2.115, 0.9, 1.3, 0.02, [0.5, 0.46, 0.36], 0.1);
    q.box(-1.9, 1.6, 2.1, 0.62, 0.16, 0.02, [0.1, 0.22, 0.2], 0.2);
    q.box(-1.88, 1.71, 2.1, 0.3, 0.1, 0.02, [0.1, 0.22, 0.2], 0.2);
    for (const x of [-2.1, -1.68]) q.box(x, 1.51, 2.09, 0.11, 0.11, 0.02, [0.03, 0.03, 0.03]);
    q.box(1.9, 0.4, 1.75, 1.3, 0.8, 0.6, [0.24, 0.15, 0.08]);
    q.box(1.7, 0.95, 1.75, 0.3, 0.3, 0.3, [0.4, 0.4, 0.38]);
    q.box(2.2, 0.9, 1.75, 0.16, 0.2, 0.16, [0.5, 0.08, 0.06]);
    this.world.add(q.mesh(litMat()));
    $('mdone').onclick = () => this.leaveNow();
    $('mpose').onclick = () => {
      pose = (pose + 1) % POSES.length;
      dress();
    };
    $('mspin').onclick = () => {
      turn += Math.PI / 2;
    };
    $('mname').onchange = $('mname').oninput = () => {
      G.save.handle = clean($('mname').value);
      G.store();
    };
    $('mrand').onclick = () => {
      const me = (G.save.me ||= {});
      for (const k of KEYS) {
        const all = LOOK[k][1].map((_, v) => v).filter((v) => owned(k, v));
        me[k] = all[Math.floor(Math.random() * all.length)];
      }
      G.store();
      dress();
      rows();
    };
  },
  enter() {
    uni.uMode.value = 1;
  },
  leave() {
    $('maker').hidden = true;
  },
  hush() {},
  start(g, o) {
    G = g;
    t = 0;
    turn = 0;
    back = o?.back ?? null;
    this.closing = this.done = false;
    dress();
    rows();
    $('mname').value = G.save.handle || '';
    $('maker').hidden = false;
    G.busy = false;
    setTimeout(() => $('mrows').querySelector('button')?.focus({ preventScroll: true }), 50);
  },
  leaveNow() {
    G.save.handle = clean($('mname').value);
    G.store();
    $('maker').hidden = true;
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
    man.base += Math.atan2(Math.sin(turn - man.base), Math.cos(turn - man.base)) * Math.min(1, dt * 5);
    man.step(dt, t, null, false);
    const h = man.tall * 1.72,
      d = side ? 3.1 : 4.4;
    cam.up.set(0, 1, 0);
    cam.fov = 42;
    cam.position.set((side ? -0.8 : 0) - look.yaw * 0.012, 1.25 + look.pitch * 0.01, -d);
    cam.lookAt(side ? -0.8 : 0, side ? h * 0.53 : h * 0.22, 0);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    uni.uDens.value = 0.002;
    uni.uFog.value.setRGB(0.05, 0.04, 0.03);
    uni.uAmb.value.setRGB(0.2, 0.18, 0.16);
    uni.uSC.value.set(0, 0, 0);
    for (let i = 0; i < 4; i++) uni.uHC.value[i].set(0, 0, 0);
    for (let i = 0; i < 8; i++) uni.uLC.value[i].set(0, 0, 0);
    uni.uLP.value[0].set(0.8, 2.6, -1.8, 3.4);
    uni.uLC.value[0].set(1.5, 1.3, 1.05);
    uni.uLP.value[1].set(-1.8, 1.8, 0.8, 2.6);
    uni.uLC.value[1].set(0.6, 0.5, 0.42);
    if (st === 'ride') g.audio?.drive({ rpm: 850, load: 0, engine: 0, v: 0, open: 0, radio: 0.3, inside: 0.5 });
    if (t > 900.7) {
      this.next = back == null ? { title: 1 } : { step: back, o: { in: 1 } };
      this.done = true;
    }
  },
  end: () => ({ title: '', text: '' }),
  go(g, to) {
    t = to;
  },
  info: () => ({ t, me: G?.save.me, back }),
};
