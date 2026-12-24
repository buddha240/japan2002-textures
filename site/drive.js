// How a car moves, slides, smokes and leaves rubber. Shared by the docks, the tracks and the mountain.
import { heat } from './cooldown.js';
import { THREE, LAMPS, uni } from './common.js';

export const D = { G: null, t: 0, smoke: null, skid: null }; // the scene that's running fills this in
export const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// Handling built for sliding: grip until you upset it, then an angle you steer with the wheel and hold with the gas.
export function step(c, inp, dt) {
  // slippery roads: snow a lot, rain a little. All zero with the switch off or on a dry road
  const on = uni.uSlip.value,
    ice = on * Math.min(1, uni.uSnow.value * 1.15),
    damp = on * uni.uDamp.value,
    bite = 1 - 0.34 * ice - 0.11 * damp,
    stop = 1 - 0.45 * ice - 0.2 * damp;
  const T =
      ice + damp < 0.02
        ? c.tune
        : { ...c.tune, slide: c.tune.slide * (1 - 0.45 * ice - 0.22 * damp), loose: c.tune.loose + 6 * ice + 2 * damp },
    { clamp, mix } = D.G,
    t = D.t,
    n = 4,
    h = dt / n,
    cut = [0, 11.5, 20, 29, 39, 99];
  const rev = inp.brake > 0 && c.vx < 0.4 && inp.gas < 0.1 && !inp.line,
    line = inp.line && inp.hand > 0.5;
  // gears. The box changes early on a light foot and holds on to the revs on a heavy one.
  // By hand: you ask, it changes. Nothing stalls, and it drops to first by itself when you stop
  const manual = D.G.save?.gears === 'manual',
    upAt = cut[c.gear] * (0.66 + 0.34 * clamp(inp.gas, 0, 1)),
    change = (d) => {
      c.gear += d;
      c.shift = 0.3;
      if (d > 0) c.popped = 1;
    };
  D.G.driving = D.G.now;
  D.G.gearNow = c.gear;
  D.G.dash = c;
  c.load = inp.gas;
  const req = D.G.shiftReq || 0;
  D.G.shiftReq = 0;
  if (c.shift > 0) c.shift -= dt;
  else if (manual) {
    if (req > 0 && c.gear < 5) change(1);
    // no dropping into a gear the engine can't take at this speed
    else if (req < 0 && c.gear > 1 && c.vx < cut[c.gear - 1] + 3) change(-1);
    else if (c.gear > 1 && c.vx < 1) c.gear = 1;
  } else if (c.dr < 0.35 || c.vx > cut[c.gear] + 4) {
    if (c.vx > upAt && c.gear < 5) change(1);
    else if (c.gear > 1 && c.vx < cut[c.gear - 1] * 0.66 - 1.5) change(-1);
  }
  // by hand: too tall a gear pulls weakly, and a gear held too long just bounces off the limiter
  const pull = !manual ? 1 : c.vx > cut[c.gear] + 1 ? 0 : c.gear > 1 && c.vx < cut[c.gear - 1] * 0.55 ? 0.5 : 1;
  // the wheel goes on gently at speed and comes back quickly
  {
    const held = Math.abs(inp.steer) > Math.abs(c.inS || 0) && inp.steer * (c.inS || 0) >= 0,
      quick = held && c.dr < 0.3 ? 9 - 4 * Math.min(1, Math.abs(c.vx) / 22) : 10;
    c.inS = mix(c.inS || 0, inp.steer, 1 - Math.exp(-dt * quick));
  }
  let lat = 0;
  for (let i = 0; i < n; i++) {
    const V = Math.hypot(c.vx, c.vy),
      beta = V > 1.5 ? Math.atan2(c.vy, Math.max(0.2, Math.abs(c.vx))) : 0,
      ab = Math.abs(beta),
      sideways = ab > 0.1 && V > 3.5;
    let want = 0;
    if (inp.hand > 0.5 && !line && (Math.abs(c.inS) > 0.15 || sideways)) want = 1;
    else if (inp.gas > 0.5 && sideways && c.dr > 0.3) want = 1;
    else if (
      inp.gas > 0.8 - 0.22 * ice - 0.06 * damp &&
      Math.abs(c.inS) > 0.75 - 0.25 * ice - 0.08 * damp &&
      V > 5 &&
      V < T.loose
    )
      want = 0.9;
    // pipe on the back tyres: any turn of the wheel lets the back go
    if (T.pvc && V > 3.5 && (Math.abs(c.inS) > 0.28 || inp.hand > 0.5 || (sideways && inp.gas > 0.3))) want = 1;
    c.dr += (want - c.dr) * h * (want > c.dr ? 5.5 : inp.gas > 0.3 ? 1.6 : 2.6);
    const drive =
        c.shift > 0 || line
          ? 0
          : inp.gas * pull * T.a * Math.max(0, 1 - (Math.max(0, c.vx) / T.top) ** 1.35) * (1 - 0.12 * c.dr),
      slow =
        (inp.hand > 0.5 ? (inp.gas > 0.3 && !line ? 1.4 : 5.5) : 0) +
        (rev ? 0 : inp.brake * 8.8 * stop) +
        0.35 +
        (1 - inp.gas) * 0.9;
    const k = mix(10 * bite, T.slide, c.dr),
      cap = mix(10.5, T.pvc ? 6 : 8.2, c.dr) * bite;
    lat = clamp(-k * c.vy, -cap, cap);
    const ax =
      drive -
      slow * Math.tanh(c.vx * 2.5) +
      (rev ? -4.2 * inp.brake * (c.vx > -7 ? 1 : 0) : 0) +
      Math.abs(lat) * Math.min(ab, 0.9) * 0.98 * c.dr * inp.gas;
    const dirn = c.vx < -0.3 ? -1 : 1,
      gripR =
        Math.sign(c.vx) *
        Math.min((Math.abs(c.vx) * Math.tan(0.6 / (1 + V * 0.028))) / 2.47, (9.8 * bite) / Math.max(3, V)) *
        (T.turn || 1) *
        c.inS *
        (0.75 + 0.25 * Math.abs(c.inS)),
      bm = inp.hand > 0.5 ? 1.25 : T.angle,
      over = ab > bm ? (beta - Math.sign(beta) * bm) * 5 : 0,
      spool = Math.min(1, (V + inp.gas * 3) / 6);
    const slideR =
      (lat / Math.max(3, V)) * 0.94 * dirn +
      c.inS * T.yaw * spool +
      over +
      beta * (1 - inp.gas) * 1.7 +
      // and the front wheels drag it straight again when you stop turning and stay on the gas
      (T.pvc ? beta * inp.gas * (1 - Math.abs(c.inS)) * 1.8 : 0);
    const rT = mix(gripR, slideR, c.dr);
    c.r += (rT - c.r) * h * mix(12, 5.5, c.dr);
    c.ax = mix(c.ax, ax, 0.05);
    const vx = c.vx + (ax + c.vy * c.r) * h,
      vy = c.vy + (lat - c.vx * c.r) * h;
    c.vx = vx;
    c.vy = vy;
    c.h += c.r * h;
    const sh = Math.sin(c.h),
      ch = Math.cos(c.h);
    c.x += (sh * c.vx + ch * c.vy) * h;
    c.z += (-ch * c.vx + sh * c.vy) * h;
  }
  const V = Math.hypot(c.vx, c.vy),
    beta = V > 1.5 ? Math.atan2(c.vy, Math.max(0.2, Math.abs(c.vx))) : 0,
    light = !line && inp.gas > 0.7 && c.vx < T.spin && c.vx > -0.5 ? 1 : 0;
  c.steer = mix(
    c.steer,
    clamp(mix(c.inS * 0.5, beta * 0.95 + c.inS * 0.16, c.dr), -0.68, 0.68),
    1 - Math.exp(-dt * 12),
  );
  c.slip =
    c.dr * (2.2 + Math.abs(beta) * 9 + inp.gas * 2) +
    light * 7 +
    (inp.hand > 0.5 && V > 2 ? 3 : 0) +
    (inp.brake > 0.8 && V > 8 && !rev ? 2.5 : 0);
  const low = [0, 0, 8, 15, 23, 32][c.gear],
    road = 1500 + 5600 * clamp((Math.abs(c.vx) - low * 0.55) / (cut[c.gear] - low * 0.55), 0, 1),
    target = line
      ? 900 + inp.gas * 6300
      : c.shift > 0
        ? c.rpm * 0.7
        : Math.max(
            900,
            mix(
              road * (0.55 + 0.45 * Math.min(1, inp.gas + V / 14)),
              5400 + 1500 * inp.gas + 260 * Math.sin(t * 31),
              Math.max(c.dr * inp.gas, light * 0.7),
            ),
          );
  c.rpm += (clamp(target, 850, 7400) - c.rpm) * (1 - Math.exp(-dt * (line ? 3.2 : 13)));
  if (line && c.rpm > 7050) c.rpm = 6600;
  if (manual && !pull && inp.gas > 0.5 && c.rpm > 7000) c.rpm = 6500;
  // the foot comes off for the change, so you hear it: pull, lift, drop, pull
  c.load = c.shift > 0 ? 0.05 : inp.gas;
  heat(D.G, c, dt);
  c.spin -= (c.vx / c.t.r) * dt;
  c.spinR -= (inp.hand > 0.5 ? 0 : c.vx / c.t.r + (c.dr * inp.gas + light) * 32) * dt;
}
export function puffs(scene) {
  const n = 420,
    g = new THREE.BufferGeometry(),
    p = new Float32Array(n * 3).fill(-99),
    d = new Float32Array(n * 3);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('aD', new THREE.BufferAttribute(d, 3));
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: uni,
      transparent: true,
      depthWrite: false,
      vertexShader:
        LAMPS +
        `attribute vec3 aD; uniform float uH; varying vec3 vC; varying float vA; varying float vR; void main(){ vec4 v = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = clamp(aD.x * uH * projectionMatrix[1][1] * 0.5 / max(-v.z, 0.3), 1.0, 420.0); vec3 l = lampLight(position, vec3(0.0, 1.0, 0.0)) + lampLight(position, normalize(cameraPosition - position)); vC = fog((uAmb * 1.6 + l * 0.42) * 0.62, -v.z, 0.004); vA = aD.y * smoothstep(0.5, 3.0, -v.z); vR = aD.z; }`,
      fragmentShader: `varying vec3 vC; varying float vA; varying float vR; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); } void main(){ vec2 q = gl_PointCoord - 0.5; float d = length(q) * 2.0; float a = smoothstep(1.0, 0.0, d + (ns(q * 5.0 + vR * 40.0) - 0.5) * 0.7); a *= a; if (a < 0.004) discard; gl_FragColor = vec4(vC, a * vA); }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 5;
  scene.add(m);
  const live = Array.from({ length: n }, () => null);
  let k = 0;
  return {
    add(x, y, z, vx, vz, s = 1) {
      live[k] = { x, y, z, vx, vz, a: 0, s, l: 1.6 + Math.random() * 1.7, r: Math.random() };
      k = (k + 1) % n;
    },
    clear() {
      live.fill(null);
    },
    run(dt) {
      live.forEach((q, i) => {
        if (!q || (q.a += dt) > q.l) {
          if (q) {
            live[i] = null;
            p[i * 3 + 1] = -99;
            d[i * 3 + 1] = 0;
          }
          return;
        }
        const u = q.a / q.l;
        q.vx *= 1 - 1.6 * dt;
        q.vz *= 1 - 1.6 * dt;
        q.x += (q.vx + 0.7) * dt;
        q.z += (q.vz + 0.25) * dt;
        q.y += (0.35 + 0.5 * u) * dt;
        p.set([q.x, q.y, q.z], i * 3);
        d.set([(0.7 + u * 4.6) * q.s, 0.34 * Math.min(1, q.a * 9) * (1 - u) ** 1.4 * Math.min(1, q.s), q.r], i * 3);
      });
      g.attributes.position.needsUpdate = g.attributes.aD.needsUpdate = true;
    },
  };
}
export function marks(scene) {
  const n = 2600,
    p = new Float32Array(n * 18),
    g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Mesh(
    g,
    new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      side: THREE.DoubleSide,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 1;
  scene.add(m);
  let k = 0;
  return {
    add(a, b2, w) {
      const dx = b2[0] - a[0],
        dz = b2[1] - a[1],
        l = Math.hypot(dx, dz);
      if (l < 0.05 || l > 3) return;
      const nx = (-dz / l) * w,
        nz = (dx / l) * w,
        y = 0.014 + (a[2] || 0) * 1.0,
        Y = 0.014 + (b2[2] || 0),
        A = [a[0] - nx, y, a[1] - nz],
        B = [a[0] + nx, y, a[1] + nz],
        C = [b2[0] + nx, Y, b2[1] + nz],
        D = [b2[0] - nx, Y, b2[1] - nz];
      p.set([...A, ...B, ...C, ...A, ...C, ...D], k * 18);
      k = (k + 1) % n;
      g.attributes.position.needsUpdate = true;
    },
    clear() {
      p.fill(0);
      g.attributes.position.needsUpdate = true;
    },
  };
}

export function trail(c, dt) {
  // smoke and rubber from the back tyres
  const sh = Math.sin(c.h),
    ch = Math.cos(c.h),
    hot = Math.min(1, Math.max(0, (c.slip - 2.6) / 6));
  c.hot = D.G.mix(c.hot || 0, hot, Math.min(1, dt * 9));
  const w = [-0.72, 0.72].map((o) => [c.x - sh * 1.2 + ch * o, c.z + ch * 1.2 + sh * o, c.y || 0]);
  if (hot > 0.04) {
    if (c.last) w.forEach((q, i) => D.skid.add(c.last[i], q, 0.1));
    c.emit = (c.emit || 0) + hot * dt * 34;
    while (c.emit > 1) {
      c.emit--;
      const q = w[Math.random() < 0.5 ? 0 : 1];
      D.smoke.add(
        q[0],
        0.18 + (c.y || 0),
        q[1],
        (sh * c.vx + ch * c.vy) * 0.22 + (Math.random() - 0.5) * 1.6,
        (-ch * c.vx + sh * c.vy) * 0.22 + (Math.random() - 0.5) * 1.6,
        0.5 + hot * 0.75,
      );
    }
    c.last = w;
  } else c.last = null;
}
// the camera behind you swings round like it has some weight, and drops back a little when you pull away
export function swing(c, cam, to, dt) {
  if (cam === null) {
    c.camW = 0;
    c.camPull = 0;
    return to;
  }
  const n = 2,
    h = Math.min(dt, 0.05) / n;
  for (let i = 0; i < n; i++) {
    c.camW = (c.camW || 0) + (angle(to - cam) * 42 - (c.camW || 0) * 12.4) * h;
    cam += c.camW * h;
  }
  c.camPull =
    (c.camPull || 0) + (Math.max(-0.45, Math.min(0.6, (c.ax || 0) * 0.085)) - (c.camPull || 0)) * Math.min(1, dt * 3);
  return cam;
}
export function seatCar(c, dt) {
  const lean = D.G.clamp(c.r * c.vx * 0.0055, -0.07, 0.07);
  c.roll = D.G.mix(c.roll || 0, lean, dt * 6);
  c.pit = D.G.mix(c.pit || 0, D.G.clamp((c.ax || 0) * 0.0055, -0.04, 0.045), dt * 6);
  c.g.position.set(c.x, c.y || 0, c.z);
  c.g.rotation.order = 'YXZ';
  c.g.rotation.set(c.pit, -c.h, c.roll);
  c.wheels.forEach(([w, m], i) => {
    const front = i < 2;
    w.rotation.order = 'YXZ';
    w.rotation.y = (m > 0 ? 0 : Math.PI) - (front ? c.steer || 0 : 0);
    const s = front ? c.spin : (c.spinR ?? c.spin);
    w.rotation.x = m > 0 ? s : -s;
  });
}

export function goTo(c, x, z, h, dt, sp = 8) {
  const dx = x - c.x,
    dz = z - c.z,
    d = Math.hypot(dx, dz);
  c.slip = 0;
  if (d < 0.5) {
    c.x = D.G.mix(c.x, x, dt * 4);
    c.z = D.G.mix(c.z, z, dt * 4);
    c.h += angle(h - c.h) * Math.min(1, dt * 3);
    c.vx = c.vy = 0;
    c.r = 0;
    c.rpm = D.G.mix(c.rpm, 850, dt * 4);
    c.load = 0;
    return true;
  }
  const v = Math.min(sp, 0.8 + d * 0.9),
    H = Math.atan2(dx, -dz),
    e = angle(H - c.h);
  c.h += D.G.clamp(e, -1.6 * dt, 1.6 * dt);
  const k = Math.max(0.25, Math.cos(e));
  c.vx = D.G.mix(c.vx, v * k, dt * 3);
  c.vy = 0;
  c.steer = D.G.clamp(e, -0.5, 0.5);
  const q = d < 4 ? H : c.h;
  c.x += Math.sin(q) * c.vx * dt;
  c.z -= Math.cos(q) * c.vx * dt;
  c.spin -= (c.vx / c.t.r) * dt;
  c.spinR = c.spin;
  c.rpm = 1200 + c.vx * 190;
  c.load = 0.25;
  return false;
}

// ---- solid cars. Each one is a row of circles down its length, so nothing slips through the middle of another
const row = (q) => {
  const L = q.t?.L || 4.5,
    r = (q.t?.W || 1.7) / 2 + 0.03,
    half = Math.max(0, L / 2 - r),
    n = Math.max(3, Math.ceil((half * 2) / r) + 1),
    sh = Math.sin(q.h),
    ch = Math.cos(q.h);
  return {
    r,
    p: Array.from({ length: n }, (_, i) => {
      const a = -half + (2 * half * i) / (n - 1);
      return [q.x + sh * a, q.z - ch * a];
    }),
  };
};
// how far car a has to move to be clear of car b, and which way: { x, z, d }, or null if they aren't touching
export function overlap(a, b) {
  if (Math.abs(a.x - b.x) > 14 || Math.abs(a.z - b.z) > 14) return null;
  const A = row(a),
    B = row(b);
  let best = null;
  for (const [ax, az] of A.p)
    for (const [bx, bz] of B.p) {
      const dx = ax - bx,
        dz = az - bz,
        d = Math.hypot(dx, dz),
        deep = A.r + B.r - d;
      if (deep > 0 && d > 0.001 && (!best || deep > best.d)) best = { x: dx / d, z: dz / d, d: deep };
    }
  return best;
}
// a soft bump: move out of it and lose the speed that was carrying you in. ovx, ovz is how the other one is moving. Returns how hard it was
export function bump(c, nx, nz, d, ovx = 0, ovz = 0) {
  c.x += nx * d;
  c.z += nz * d;
  const sh = Math.sin(c.h),
    ch = Math.cos(c.h);
  let gx = sh * c.vx + ch * c.vy,
    gz = -ch * c.vx + sh * c.vy;
  const vn = (gx - ovx) * nx + (gz - ovz) * nz;
  if (vn >= 0) return 0;
  gx -= 1.15 * vn * nx;
  gz -= 1.15 * vn * nz;
  gx *= 0.97;
  gz *= 0.97;
  c.vx = sh * gx - ch * gz;
  c.vy = ch * gx + sh * gz;
  return -vn;
}
// the same car against something square: a wall, a container, a parked thing [x0, x1, z0, z1]
export function against(c, box) {
  const [x0, x1, z0, z1] = box;
  if (c.x < x0 - 4 || c.x > x1 + 4 || c.z < z0 - 4 || c.z > z1 + 4) return null;
  const A = row(c);
  let best = null;
  for (const [px, pz] of A.p) {
    const qx = Math.max(x0, Math.min(x1, px)),
      qz = Math.max(z0, Math.min(z1, pz)),
      dx = px - qx,
      dz = pz - qz,
      d = Math.hypot(dx, dz);
    let hit = null;
    if (d > 0.001) {
      if (d < A.r) hit = { x: dx / d, z: dz / d, d: A.r - d };
    } else {
      const out = [
        [px - x0, -1, 0],
        [x1 - px, 1, 0],
        [pz - z0, 0, -1],
        [z1 - pz, 0, 1],
      ].sort((a, b) => a[0] - b[0])[0];
      hit = { x: out[1], z: out[2], d: out[0] + A.r };
    }
    if (hit && (!best || hit.d > best.d)) best = hit;
  }
  return best;
}
