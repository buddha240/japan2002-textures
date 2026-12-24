// The turbo timer. After a hard run, stop somewhere and pull the key: the engine idles itself down
// while you sit on the hood, then switches off. Nobody makes you, and W gets you straight back in.
import { THREE } from './common.js';
import { person } from './char.js';

const IDLE = 40; // seconds on the timer
export const cool = { on: false, t: 0 };
let man, car, chip, from, blown;

// hard on the throttle warms it up; taking it easy lets it settle by itself
export const hot = (G) => (G.turboHeat || 0) > 0.35;
export function heat(G, c, dt) {
  const h = G.turboHeat || 0;
  G.turboHeat = Math.max(
    0,
    Math.min(1, h + (c.load > 0.6 && c.vx > 6 ? dt / 20 : c.load > 0.25 ? -dt / 240 : -dt / 160)),
  );
  G.theCar = c;
}

const button = () => {
  if (!chip) {
    chip = document.createElement('div');
    chip.id = 'turbo';
    document.body.append(chip);
  }
  return chip;
};
// parked, hot, and at the wheel
export const canCool = (G, inSeat) =>
  !cool.on && inSeat && hot(G) && G.theCar && Math.hypot(G.theCar.vx, G.theCar.vy) < 0.4;

export function coolStart(G, inside) {
  car = G.theCar;
  cool.on = true;
  cool.t = 0;
  blown = false;
  from = inside;
  man = person(G.save.me, { pose: 'sit' });
  // sat on the front of the hood, wherever this car's hood is
  car.g.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(),
    top = new THREE.Vector3(0, 5, -1.45).applyMatrix4(car.g.matrixWorld);
  ray.set(top, new THREE.Vector3(0, -1, 0));
  const hit = ray.intersectObject(car.g, true).find((q) => q.object.isMesh && q.object.visible),
    y = hit ? car.g.worldToLocal(hit.point.clone()).y : 0.85;
  man.at(0.12, -1.62, 0, 'sit');
  man.y = Math.max(0.6, Math.min(1.1, y)) - 0.82;
  man.step(0.5, 0, null, false);
  car.g.add(man.g);
  G.audio?.clunk();
}
export function coolEnd(G) {
  if (!cool.on) return;
  cool.on = false;
  car?.g.remove(man.g);
  G.turboHeat = 0;
  G.audio?.door();
  button().hidden = true;
  return from;
}

// while it runs: the camera walks round to look at you and the car, and the timer counts down
const eye = new THREE.Vector3(),
  at = new THREE.Vector3();
export function coolTick(G, dt, inSeat) {
  const el = button();
  if (!cool.on) {
    const can = canCool(G, inSeat);
    el.hidden = !can;
    if (can) {
      const text = `Turbo’s warm. Pull the key  ${G.padOn ? 'View' : 'O'}`;
      if (el.textContent !== text) el.textContent = text;
    }
    return;
  }
  cool.t += dt;
  const left = Math.max(0, IDLE - cool.t),
    off = left === 0;
  if (off && !blown) {
    blown = true;
    G.turboHeat = 0;
    G.audio?.hit(1400, 0.08, 0.5, 'bandpass');
  }
  el.hidden = false;
  const text = off
    ? `Engine off. Tick, tick.  ${G.padOn ? 'RT' : 'W'} to get back in`
    : `TURBO TIMER  0:${String(Math.ceil(left)).padStart(2, '0')}   ${G.padOn ? 'RT' : 'W'} to get back in`;
  if (el.textContent !== text) el.textContent = text;
  G.audio?.drive({
    rpm: off ? 0 : 920,
    load: 0,
    engine: off ? 0 : 0.75,
    v: 0,
    open: 1,
    radio: off ? 0 : 0.25,
    inside: 0,
    squeal: 0,
  });
  man.step(dt, cool.t + 3, null, false);
  // a slow walk from behind the car to its front corner
  const k = Math.min(1, cool.t / 5),
    s = k * k * (3 - 2 * k),
    a = 2.5 - s * 2.0 + Math.sin(cool.t * 0.07) * 0.12,
    r = 5.6 - s * 1.2;
  eye.set(Math.sin(a) * r, 1.6 - s * 0.2, -Math.cos(a) * r - 0.6 * s).applyMatrix4(car.g.matrixWorld);
  at.set(0, 0.85, -0.8 * s).applyMatrix4(car.g.matrixWorld);
  G.cam.position.copy(eye);
  G.cam.lookAt(at);
}
