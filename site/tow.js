// The tow truck job: somebody has put their car in a ditch up in the mountains. Drive the flatbed up, winch it out, take them home.
// No clock on it. They are glad to see you whenever you get there.
import { THREE } from './common.js';
import { TYPES, makeCar, meetLook } from './cars.js';
import { makePerson, extra } from './people.js';
import { yen } from './save.js';

const CALLS = [
  ['Man with a kei car', 'kei', 'A tanuki ran out. I went around it. The ditch did not go around me.', 8000, 'Kumomi'],
  ['Girl with a coupe', 's2', 'Wet leaves. I was not even going fast. Please believe me.', 9000, 'Fujisaka'],
  ['Office worker', 'sedan', 'I was looking at the view. It was a very good view.', 10000, 'Kirikoshi'],
  ['Old farmer', 'wg', 'Thirty years on this road. First time. Do not tell my wife.', 7000, 'Karasuzawa'],
  ['Student with a fastback', 's3', 'I tried to drift it like in the videos. I am done with videos.', 11000, 'Miyama'],
  ['Night shift nurse', 'curvy', 'I dozed for one second. I am lucky it was just the ditch.', 12000, 'Shiomi'],
];
export const TOW_METRES = 4200;
export const TOW_ZONES = {
  zones: [
    { a: 0, b: 600, k: 'town' },
    { a: 600, b: 1400, k: 'fields' },
    { a: 1400, b: 1900, k: 'narrow' },
    { a: 1900, b: 1e9, k: 'mountain' },
  ],
};
export function newTow(S) {
  const n = (S.tows || 0) + (S.night || 0) * 3,
    [who, id, line, pay, town] = CALLS[n % CALLS.length];
  return {
    tow: 1,
    leg: 'out',
    seed: 301 + (n % 11),
    s: 0,
    ask: 1,
    l: { kind: 'tow', id, who, line, pay, town: ['', town], at: 'ditch', mins: 10, key: `tow${n}` },
  };
}
export const paid = (l) => `${l.who} pays you ${yen(l.pay)} and bows twice.`;

// the car in the ditch, with its owner beside it. road.at(distance, sideways) gives the spot
export function stranded(W, road, l) {
  const d = road.len,
    p = road.at(d, -4.5),
    c = makeCar(l.id, TYPES[l.id].cols[1 % TYPES[l.id].cols.length], true, meetLook(2, l.id));
  c.under.visible = false;
  c.g.rotation.order = 'YXZ';
  c.g.position.set(p.x, -0.28, p.z);
  c.g.rotation.set(-0.07, -p.h + 0.42, 0.2);
  W.add(c.g);
  const q = road.at(d + 3.4, -3.8),
    man = makePerson({ ...extra(l.pay / 1000), smoke: 0, pose: 'wave' }).at(q.x, q.z, p.h + 2.6);
  W.add(man.g);
  let winch = null;
  return {
    car: c,
    man,
    get busy() {
      return !!winch;
    },
    // pull it up onto the bed of the truck, over a few seconds
    winch(truck, done) {
      man.g.visible = false;
      winch = { t: 0, from: c.g.position.clone(), turn: c.g.quaternion.clone(), truck, done };
    },
    step(dt, t) {
      if (man.g.visible) man.step(dt, t, null, false);
      if (!winch) return;
      winch.t += dt;
      const k = Math.min(1, winch.t / 5),
        e = k * k * (3 - 2 * k),
        { truck } = winch;
      truck.g.updateMatrixWorld(true);
      const to = truck.g.localToWorld(new THREE.Vector3(0, truck.bed, truck.back));
      c.g.position.lerpVectors(winch.from, to, e);
      // up first, then along, so it clears the tail of the bed
      c.g.position.y += Math.sin(e * Math.PI) * 0.9;
      c.g.quaternion.slerpQuaternions(winch.turn, truck.g.quaternion, e);
      if (k === 1) {
        const f = winch.done;
        winch = null;
        f();
      }
    },
    remove() {
      W.remove(c.g, man.g);
    },
  };
}
