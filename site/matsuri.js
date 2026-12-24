// Drift matsuri: the same tracks, stalls and lanterns by the pit wall, and trains of cars sliding
// nose to tail. Tag on the back, or lead and they copy your line. No scores, no damage
import { THREE, Batch, litMat, canvasTex } from './common.js';
import { VENUES, STEP } from './places.js';
import { makeCar } from './cars.js';
import { makePerson, extra } from './people.js';
import { angle } from './drive.js';

// Friday to Sunday one drift track holds it, a different one each week
export function matsuriAt(id, now = new Date()) {
  if (![5, 6, 0].includes(now.getDay())) return false;
  const ids = Object.keys(VENUES).filter((k) => !VENUES[k].open),
    week = Math.floor((now / 86400000 + 3) / 7);
  return ids[week % ids.length] === id;
}

const PAINTS = [
  [0.75, 0.52, 0.04],
  [0.55, 0.05, 0.05],
  [0.7, 0.7, 0.68],
  [0.06, 0.16, 0.5],
  [0.05, 0.05, 0.06],
  [0.75, 0.25, 0.03],
  [0.08, 0.38, 0.25],
  [0.35, 0.08, 0.45],
  [0.75, 0.35, 0.5],
];
const RIDES = ['s1', 's2', 's3', 'tash', 's2', 's1', 's3', 's2', 'tash'];
const GAP = 6.5; // nose to nose

export function trains(T, add, zero) {
  const n = T.N,
    wrap = (q) => ((q % n) + n) % n,
    sizes = [5, 4];
  let k = 0;
  const all = sizes.map((size, t) => ({
    f: t ? n * 0.55 : n * 0.2,
    v: 14,
    mode: 'run',
    cars: Array.from({ length: size }, (_, i) => {
      const name = RIDES[k],
        c = add(makeCar(name, PAINTS[k++]));
      return Object.assign(c, zero, { train: t, place: i, h: 0, v: 14, off: 0, sl: 0 });
    }),
  }));
  let path = [];

  // one car on the racing line, sideways, at node f
  function onLine(c, f, v, dt, snap) {
    const i = Math.floor(wrap(f)),
      u = wrap(f) - i,
      a = T.at(i),
      b = T.at(i + 1),
      kA = T.roll[Math.floor(wrap(f + 4))],
      corner = Math.abs(kA) > 0.012,
      // flat out sideways in the bends, and flicking the tail about on the straights
      sl = corner ? Math.max(-1, Math.min(1, kA * 36)) : 0.34 * Math.sin(f * 0.17),
      want = corner ? Math.max(-1, Math.min(1, kA * 90)) * (a.w - 1.7) : 1.2 * Math.sin(f * 0.085);
    c.sl = snap ? sl : c.sl + (sl - c.sl) * Math.min(1, dt * 4);
    c.off = snap ? want : c.off + (want - c.off) * Math.min(1, dt * 2);
    const h0 = a.h + angle(b.h - a.h) * u;
    put(
      c,
      a.x + (b.x - a.x) * u + Math.cos(h0) * c.off,
      a.z + (b.z - a.z) * u + Math.sin(h0) * c.off,
      h0 + c.sl,
      v,
      dt,
    );
    c.y = a.y + (b.y - a.y) * u;
    c.o = a;
    c.g_ = a.g;
  }
  function put(c, x, z, h, v, dt) {
    c.r = angle(h - c.h) / Math.max(dt, 0.001);
    c.x = x;
    c.z = z;
    c.h = h;
    c.v = v;
    c.vx = v * Math.cos(c.sl);
    c.vy = -v * Math.sin(c.sl);
    c.steer = Math.max(-0.6, Math.min(0.6, -c.sl * 0.75));
    c.slip = Math.abs(c.sl) > 0.1 ? 1 + Math.abs(c.sl) * 9 : 0;
    c.spin -= (v / c.t.r) * dt;
    c.spinR -= (v / c.t.r + Math.abs(c.sl) * 40) * dt;
    c.rpm = 2600 + v * 150 + Math.abs(c.sl) * 2200;
    c.load = 0.6;
  }

  const F = {
    cars: all.flatMap((t) => t.cars),
    get mode() {
      return all[0].mode;
    },
    // 'lead': they come in behind you and follow your line. 'tail': they go, you tag on. 'run': they just go
    join(mode, own) {
      const t = all[0];
      t.mode = mode;
      if (mode === 'lead') {
        path = [];
        // the road behind you, so there is somewhere for them to be straight away
        for (let d = 45; d >= 1; d--) {
          const a = T.at(Math.floor(wrap(own.f - d))),
            p = T.pt(a, own.u);
          path.push({ x: p[0], z: p[2], h: a.h, y: a.y, s: -d * STEP });
        }
        path.push({ x: own.x, z: own.z, h: own.h, y: own.y, s: 0 });
      }
      // nose just ahead of you
      if (mode === 'tail') {
        t.f = own.f + ((t.cars.length - 1) * GAP + 7) / STEP;
        t.v = 6;
      }
      t.cars.forEach((c, i) => {
        if (mode === 'tail') onLine(c, t.f - (i * GAP) / STEP, t.v, 0.016, true);
      });
      if (mode === 'lead') F.step(0.016, own, true);
    },
    step(dt, own, snap) {
      for (const t of all) {
        if (t.mode === 'lead') {
          const last = path.at(-1),
            d = Math.hypot(own.x - last.x, own.z - last.z);
          if (d > 0.6) path.push({ x: own.x, z: own.z, h: own.h, y: own.y, s: last.s + d });
          if (path.length > 600) path.splice(0, 100);
          const now = path.at(-1).s,
            v = Math.hypot(own.vx, own.vy);
          let j = path.length - 1;
          for (const c of t.cars) {
            const s = now - (c.place + 1) * GAP;
            while (j > 0 && path[j - 1].s > s) j--;
            const a = path[Math.max(0, j - 1)],
              b = path[j],
              u = Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s || 1)));
            const h = a.h + angle(b.h - a.h) * u;
            c.sl = Math.max(-0.9, Math.min(0.9, angle(h - Math.atan2(b.x - a.x, a.z - b.z))));
            put(c, a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u, h, v, snap ? 1 : dt);
            c.y = a.y + (b.y - a.y) * u;
            c.o = T.at(Math.floor(wrap(own.f)));
            c.g_ = 0;
          }
          continue;
        }
        const i = Math.floor(wrap(t.f));
        let want = T.pace[i] * 0.86;
        if (t.mode === 'tail') {
          // how far you are behind their last car: they wait for you, and pull away a little if you are close
          let gap = t.f - ((t.cars.length - 1) * GAP) / STEP - own.f;
          gap = (((((gap + n / 2) % n) + n) % n) - n / 2) * STEP;
          // match your speed, a car length or two ahead, and slow right down if you drop back
          if (gap > -12) want = Math.max(2, Math.min(T.pace[i] * 1.05, Math.hypot(own.vx, own.vy) + (7 - gap) * 0.7));
        }
        t.v += (want - t.v) * Math.min(1, dt * (t.mode === 'tail' ? 2.6 : 1.6));
        t.f = wrap(t.f + (t.v * dt) / STEP);
        for (const c of t.cars) onLine(c, t.f - (c.place * GAP) / STEP, t.v, dt, snap);
      }
    },
  };
  for (const t of all) for (const c of t.cars) onLine(c, t.f - (c.place * GAP) / STEP, t.v, 0.016, true);
  return F;
}

let cloth; // painted once: every painted picture is kept for repainting
function banner() {
  const t = (cloth ||= canvasTex(512, 128, (c, w, h, k = 1) => {
    c.fillStyle = '#a4231b';
    c.fillRect(0, 0, w, h);
    if (k >= 2) {
      c.fillStyle = 'rgba(255,248,230,0.06)';
      for (let y = 0; y < h; y += 3) c.fillRect(0, y, w, 1);
      c.fillStyle = 'rgba(0,0,0,0.08)';
      for (let x = 0; x < w; x += 3) c.fillRect(x, 0, 1, h);
      c.strokeStyle = 'rgba(255,246,224,0.38)';
      c.lineWidth = 3;
      c.strokeRect(5, 5, w - 10, h - 10);
      c.fillStyle = '#d8d0c0';
      for (const [gx, gy] of [
        [14, 14],
        [w - 14, 14],
        [14, h - 14],
        [w - 14, h - 14],
      ]) {
        c.beginPath();
        c.arc(gx, gy, 4, 0, 7);
        c.fill();
      }
    }
    c.fillStyle = '#fff6e0';
    c.textAlign = 'center';
    c.font = '900 66px sans-serif';
    c.fillText('ドリフト祭り', 256, 72);
    c.font = '700 30px sans-serif';
    c.fillText('DRIFT MATSURI', 256, 114);
  }));
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(6, 1.5),
    new THREE.MeshBasicMaterial({ map: t, color: 0xc8c8c8, side: THREE.DoubleSide }),
  );
}

// stalls, lantern strings, a banner and a crowd, down the side of the main straight
export function festDress(T) {
  const b = new Batch(),
    things = [],
    folk = [];
  const spot = (i, off) => {
    const o = T.at((i + T.N) % T.N),
      p = T.pt(o, o.w + off);
    return { x: p[0], y: p[1], z: p[2], h: o.h };
  };
  const ROOF = [
    [0.7, 0.08, 0.05],
    [0.08, 0.2, 0.55],
    [0.75, 0.5, 0.05],
    [0.1, 0.38, 0.2],
  ];
  [-6, -15, -24, -33].forEach((i, k) => {
    const s = spot(T.N + i, 4.4);
    b.turn(s.x, s.y, s.z, s.h, (q) => {
      for (const x of [-0.9, 0.9]) for (const z of [-1.4, 1.4]) q.box(x, 1.15, z, 0.09, 2.3, 0.09, [0.28, 0.2, 0.12]);
      q.box(0, 2.42, 0, 2.3, 0.22, 3.3, ROOF[k], 0.25);
      for (let z = -1.4; z <= 1.4; z += 0.56) q.box(-1.16, 2.16, z, 0.03, 0.32, 0.28, [0.8, 0.8, 0.74], 0.35);
      q.box(-0.75, 0.9, 0, 0.6, 0.12, 2.8, [0.36, 0.24, 0.12]);
      q.box(-0.75, 0.45, 0, 0.5, 0.8, 2.7, ROOF[k], 0.1);
      for (let z = -1; z <= 1; z += 0.5) q.box(-0.75, 1.02, z, 0.3, 0.12, 0.3, [0.6, 0.3, 0.08], 0.3);
      q.box(0.4, 1.3, 0, 0.1, 1.2, 2.2, [1.0, 0.72, 0.36], 0.7);
    });
  });
  for (let i = -48; i <= 2; i += 2) {
    const s = spot(T.N + i, 2.9);
    if (i % 12 === 0) b.box(s.x, s.y + 1.7, s.z, 0.1, 3.4, 0.1, [0.25, 0.2, 0.15]);
    b.box(s.x, s.y + 3.05 - (i % 4 ? 0.12 : 0), s.z, 0.3, 0.42, 0.3, [1.0, 0.25, 0.08], 1.7);
  }
  things.push(b.mesh(litMat(undefined, 1, 0.004, 0)));
  const sign = banner(),
    at = spot(T.N - 41, 3.8);
  sign.position.set(at.x, at.y + 2.6, at.z);
  sign.rotation.y = -at.h + Math.PI / 2;
  things.push(sign);
  const poses = ['can', 'hips', 'pockets', 'crossed', 'stand', 'peace'];
  for (let i = 0; i < 14; i++) {
    const s = spot(T.N - 4 - i * 3, 2.0 + (i % 3) * 0.45),
      m = makePerson({ ...extra(i + 1), smoke: 0 }).at(s.x, s.z, s.h - Math.PI / 2, poses[i % poses.length]);
    m.y = s.y;
    things.push(m.g);
    folk.push(m);
  }
  return { things, folk };
}
