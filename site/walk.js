// Being on foot: walking, turning, not going through things. Shared by the parking lot and the docks.
import { THREE } from './common.js';
const V = new THREE.Vector3(),
  W = new THREE.Vector3(),
  R = Math.PI / 180;
export const isHeld = (G) => G.keys.has('e') || G.keys.has(' ') || G.btn.a || G.touch.use || G.look.lt;
export function walk(G, b, dt, o = {}) {
  // b: x z h v s bob. o: walls [x0 x1 z0 z1], round [x z r], still
  const { keys: K, touch: T, clamp, mix, look, cam } = G,
    on = (...k) => (k.some((q) => K.has(q)) ? 1 : 0),
    live = !o.still && !G.busy;
  const turn = live
      ? clamp(on('d', 'ArrowRight') - on('a', 'ArrowLeft') + (T.r || 0) - (T.l || 0), -1, 1) * 2.1 + G.stick2[0] * 2.7
      : 0,
    fwd = live ? clamp(on('w', 'ArrowUp') - on('s', 'ArrowDown') + (T.g || 0) - (T.b || 0) - G.stick[1], -1, 1) : 0,
    side = live ? G.stick[0] : 0,
    run = on('Shift') || G.trig[1] > 0.4 ? 1.7 : 1;
  b.h += turn * dt;
  b.v = mix(b.v || 0, fwd * 2.7 * run, Math.min(1, dt * 8));
  b.s = mix(b.s || 0, side * 2.3 * run, Math.min(1, dt * 8));
  const y = b.h + look.yaw * R,
    sn = Math.sin(y),
    cs = Math.cos(y);
  b.x += (sn * b.v + cs * b.s) * dt;
  b.z += (-cs * b.v + sn * b.s) * dt;
  for (let n = 0; n < 2; n++) {
    for (const [x0, x1, z0, z1] of o.walls || []) {
      const px = clamp(b.x, x0, x1),
        pz = clamp(b.z, z0, z1),
        dx = b.x - px,
        dz = b.z - pz,
        d = Math.hypot(dx, dz);
      if (d < 0.38) {
        if (d > 0.0001) {
          b.x = px + (dx / d) * 0.38;
          b.z = pz + (dz / d) * 0.38;
        } else {
          const e = [b.x - x0, x1 - b.x, b.z - z0, z1 - b.z],
            i = e.indexOf(Math.min(...e));
          if (i === 0) b.x = x0 - 0.38;
          if (i === 1) b.x = x1 + 0.38;
          if (i === 2) b.z = z0 - 0.38;
          if (i === 3) b.z = z1 + 0.38;
        }
      }
    }
    for (const [x, z, r] of o.round || []) {
      const dx = b.x - x,
        dz = b.z - z,
        d = Math.hypot(dx, dz);
      if (d < r && d > 0) {
        b.x = x + (dx / d) * r;
        b.z = z + (dz / d) * r;
      }
    }
  }
  const sp = Math.hypot(b.v, b.s);
  b.bob = (b.bob || 0) + sp * dt * 2.6;
  if (Math.sin(b.bob) < 0 !== b.foot) {
    b.foot = Math.sin(b.bob) < 0;
    if (sp > 0.6) G.audio?.hit(520, 0.035, 0.07);
  }
  const pr = look.pitch * R,
    wide = clamp(1.6 / cam.aspect, 1, 1.5);
  cam.up.set(0, 1, 0);
  cam.position.set(b.x, (b.eye || 1.62) + (G.calm ? 0 : Math.sin(b.bob * 2) * 0.02), b.z);
  V.set(sn * Math.cos(pr), Math.sin(pr), -cs * Math.cos(pr));
  cam.fov = (o.fov || 58) * mix(1, wide, 0.6);
  cam.lookAt(W.copy(cam.position).add(V));
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  return V;
}
const ang = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// turn to somebody or something, gently
export function face(G, b, x, z, pitch, dt) {
  const a = Math.atan2(x - b.x, -(z - b.z)),
    q = Math.min(1, dt * 4.5);
  b.h += ang(a - (b.h + G.look.yaw * R)) * q;
  G.look.ty *= 1 - q;
  G.look.tp += (pitch - G.look.tp) * q;
}
