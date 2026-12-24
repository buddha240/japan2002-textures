// Drift replays, shot the way a video magazine would have done it in 2002: cameras standing by the road, zooming
// in as you come, cutting to the next one when you've gone by. Nothing flies.
import { trail, seatCar } from './drive.js';

const F = ['x', 'y', 'z', 'h', 'r', 'vx', 'vy', 'ax', 'steer', 'spin', 'spinR', 'slip', 'rpm', 'f'];
const MOST = 110; // seconds
let tape = null, // the run being recorded
  last = null, // the last one worth watching
  now = null, // playing
  still = 0,
  box;

const snap = (c) => F.map((k) => c[k]);
const put = (c, v) => F.forEach((k, i) => (c[k] = v[i]));
function caption(on, pad) {
  if (!box) {
    box = document.createElement('div');
    box.id = 'replay';
    box.style.cssText =
      'position:fixed;inset:0;pointer-events:none;z-index:3;font-family:DotGothic16,monospace;color:#fff;text-shadow:2px 2px 0 #000';
    box.innerHTML =
      '<div style="position:absolute;left:4vw;top:6vh;font-size:clamp(16px,2.6vw,30px)"><span style="color:#ff4a3a">●</span> 再生 REPLAY</div>' +
      '<div style="position:absolute;right:4vw;top:6vh;font-size:clamp(14px,2vw,24px);color:#ffd23a">横滑りTV</div>' +
      '<div style="position:absolute;right:4vw;bottom:9vh;font-size:clamp(12px,1.5vw,18px);pointer-events:auto;cursor:pointer">E or B to stop</div>';
  }
  // nothing on screen but the picture and the channel's own captions
  const hud = document.getElementById('hud');
  if (hud) hud.style.visibility = on ? 'hidden' : '';
  if (on) {
    box.lastChild.onclick = () => replay.stop();
    box.lastChild.textContent = pad ? 'B to stop' : 'E to stop';
    document.body.append(box);
  } else box.remove();
}
export const replay = {
  get playing() {
    return !!now;
  },
  get ready() {
    return !!last && !tape;
  },
  // not watched yet
  get fresh() {
    return this.ready && !last.seen;
  },
  forget() {
    this.stop();
    tape = last = null;
  },
  // every frame out on the track. Returns true the moment a run worth watching has just ended
  record(running, cars, dt) {
    if (now) return false;
    // pulling up for a couple of seconds ends the run too
    still = Math.abs(cars[0].vx) < 0.8 ? still + dt : 0;
    if (running && still < 2 && (tape || Math.abs(cars[0].vx) > 3)) {
      tape ||= { cars: [...cars], frames: [], len: 0, at: 0 };
      tape.at += dt;
      tape.frames.push({ at: tape.at, v: tape.cars.map(snap) });
      // a very long one keeps the end of it
      while (tape.at - tape.frames[0].at > MOST) tape.frames.shift();
      tape.len = tape.at - tape.frames[0].at;
      return false;
    }
    if (!tape) return false;
    const got = tape.len > 6;
    if (got) last = tape;
    tape = null;
    return got;
  },
  play(pad) {
    if (!last) return;
    last.seen = true;
    now = { t: last.frames[0].at, i: 0, shot: null, n: 0, was: last.cars.map((c) => [snap(c), c.roll, c.pit]) };
    for (const c of last.cars) c.last = null;
    caption(true, pad);
  },
  stop() {
    if (!now) return;
    last.cars.forEach((c, i) => {
      const [v, roll, pit] = now.was[i];
      put(c, v);
      Object.assign(c, { roll, pit, last: null });
      seatCar(c, 0.016);
    });
    now = null;
    caption(false);
  },
  // move the cars to where they were, and put the right camera on your own
  step(dt, T, cam, mine, wide) {
    now.t += dt;
    const fr = last.frames;
    while (now.i < fr.length - 1 && fr[now.i].at < now.t) now.i++;
    last.cars.forEach((c, i) => {
      put(c, fr[now.i].v[i]);
      trail(c, dt);
      seatCar(c, dt);
    });
    let s = now.shot;
    const gone = s && ((mine.x - s.x) ** 2 + (mine.z - s.z) ** 2 > 48 ** 2 || now.t - s.t > 5.5);
    if (!s || (gone && now.t - s.t > 1.2)) {
      // the next camera: a bit further up the road, on the outside of whatever bend is there
      const i = Math.round(mine.f) + 16,
        o = T.at(Math.max(0, i)),
        bend = T.roll[(((Math.round(mine.f) + 10) % T.N) + T.N) % T.N] || 0,
        side = Math.abs(bend) > 0.008 ? -Math.sign(bend) : now.n % 2 ? 1 : -1,
        p = T.pt(o, side * ((side < 0 ? o.l : o.r) + 0.9));
      s = now.shot = { x: p[0], y: p[1] + [1.1, 2.6, 4.2][now.n % 3], z: p[2], t: now.t };
      now.n++;
    }
    cam.position.set(s.x, s.y, s.z);
    const dx = mine.x - s.x,
      dy = (mine.y || 0) + 0.7 - s.y,
      dz = mine.z - s.z,
      d = Math.hypot(dx, dy, dz);
    cam.up.set(0, 1, 0);
    cam.lookAt(mine.x, (mine.y || 0) + 0.7, mine.z);
    // the operator keeps you filling about the same amount of the frame
    cam.fov = Math.max(14, Math.min(58, (2 * Math.atan(5.2 / d) * 180) / Math.PI)) * wide;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    if (now.i >= fr.length - 1) this.stop();
  },
};
