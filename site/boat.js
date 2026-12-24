// A swan boat on the lake: pedal about for as long as you like, then use to come back in
import { THREE, Batch, litMat } from './common.js';
import { swan } from './lake.js';

const Y = -0.62,
  MOOR = [-4.2, -12.5, 0.2],
  // the other swans, still tied up
  TIED = [
    [-4.6, -15.6],
    [1.4, -13.2],
    [6.5, -12],
  ],
  LINES = [
    'The pedals squeak once every turn. You stop hearing it.',
    'Something plops behind you. Just rings, after.',
    'The mist opens up and closes again.',
    'You stop pedalling. The swan does not mind.',
    'Back on the bank the vending machine is very bright.',
  ];

export function makeBoat(W) {
  const q = new Batch();
  swan(q);
  const g = q.mesh(litMat());
  g.frustumCulled = false;
  W.add(g);
  // rings left on the water behind
  const geo = new THREE.RingGeometry(0.75, 0.86, 20).rotateX(-Math.PI / 2),
    rings = Array.from({ length: 6 }, () => {
      const m = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({ color: '#7d97c4', transparent: true, depthWrite: false }),
      );
      m.visible = false;
      W.add(m);
      return m;
    });
  let t = 0,
    drop = 0,
    said = 0,
    next = 0;
  const moor = () => {
    g.position.set(MOOR[0], -0.55, MOOR[1]);
    g.rotation.y = -MOOR[2];
    for (const m of rings) m.visible = false;
  };
  moor();
  return {
    moor,
    board(b) {
      Object.assign(b, { x: -1.5, z: -20, h: 0, v: 0 });
      t = drop = 0;
      next = 9;
    },
    row(G, b, dt) {
      const { keys: K, touch: T, clamp, mix, look, cam } = G,
        on = (...k) => (k.some((x) => K.has(x)) ? 1 : 0),
        live = !G.busy,
        turn = live
          ? clamp(on('d', 'ArrowRight') - on('a', 'ArrowLeft') + (T.r || 0) - (T.l || 0) + G.stick[0], -1, 1)
          : 0,
        fwd = live ? clamp(on('w', 'ArrowUp') - on('s', 'ArrowDown') + (T.g || 0) - (T.b || 0) - G.stick[1], -1, 1) : 0;
      t += dt;
      b.h += turn * 0.7 * dt;
      b.v = mix(b.v || 0, fwd * (fwd < 0 ? 0.8 : 1.7), Math.min(1, dt * 0.8));
      const fx = Math.sin(b.h),
        fz = -Math.cos(b.h);
      b.x = clamp(b.x + fx * b.v * dt, -30, 30);
      b.z = clamp(b.z + fz * b.v * dt, -52, -11.5);
      // round the pier and the tied-up boats, softly
      if (b.x > -3.6 && b.x < 0.6 && b.z > -18.8) b.z = -18.8;
      for (const [x, z] of TIED) {
        const dx = b.x - x,
          dz = b.z - z,
          d = Math.hypot(dx, dz);
        if (d < 2 && d > 0) {
          b.x = x + (dx / d) * 2;
          b.z = z + (dz / d) * 2;
        }
      }
      const bob = G.calm ? 0 : Math.sin(t * 1.7) * 0.025;
      g.position.set(b.x, Y + bob, b.z);
      g.rotation.y = -b.h;
      if (Math.abs(b.v) > 0.25 && (drop -= dt) < 0) {
        drop = 0.7;
        const r = rings.find((m) => !m.visible) || rings[0];
        r.visible = true;
        r.userData.age = 0;
        r.position.set(b.x - fx * 1.3, -0.55, b.z - fz * 1.3);
        G.audio?.hit?.(700 + Math.random() * 500, 0.02, 0.09, 'lowpass');
      }
      for (const r of rings) {
        if (!r.visible) continue;
        const a = (r.userData.age += dt);
        r.scale.setScalar(0.5 + a * 0.7);
        r.material.opacity = 0.35 * (1 - a / 4);
        if (a > 4) r.visible = false;
      }
      if (t > next) {
        next = t + 22;
        G.sub('', LINES[said++ % LINES.length], 5);
      }
      // your own eyes from the right-hand seat, under the little roof
      const y = b.h + (look.yaw * Math.PI) / 180,
        p = (look.pitch * Math.PI) / 180;
      cam.up.set(0, 1, 0);
      cam.position.set(b.x - fx * 0.35 - fz * 0.4, Y + bob + 1.38, b.z - fz * 0.35 + fx * 0.4);
      cam.fov = 64 * mix(1, clamp(1.6 / cam.aspect, 1, 1.5), 0.6);
      cam.lookAt(
        cam.position.x + Math.sin(y) * Math.cos(p),
        cam.position.y + Math.sin(p),
        cam.position.z - Math.cos(y) * Math.cos(p),
      );
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
    },
  };
}

// flat stones from the bank: how many times this one skips is down to luck
export function makeStones(W) {
  const stone = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 8, 5).scale(1, 0.45, 1),
      new THREE.MeshBasicMaterial({ color: '#8d93a0' }),
    ),
    geo = new THREE.RingGeometry(0.8, 1, 20).rotateX(-Math.PI / 2),
    rings = Array.from({ length: 10 }, () => {
      const m = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({ color: '#a9c0e8', transparent: true, depthWrite: false }),
      );
      W.add(m);
      return m;
    });
  stone.visible = false;
  W.add(stone);
  const v = new THREE.Vector3();
  let skips = 0,
    left = 0,
    n = 0;
  const reset = () => {
      stone.visible = false;
      for (const m of rings) m.visible = false;
    },
    ring = (G) => {
      const r = rings[n++ % rings.length];
      r.visible = true;
      r.userData.age = 0;
      r.position.set(stone.position.x, -0.55, stone.position.z);
      G.audio?.hit?.(900 + Math.random() * 500, 0.05, 0.08, 'lowpass');
    };
  reset();
  return {
    reset,
    // from where you stand, roughly where you're looking, always out over the water
    throw(G, b) {
      if (stone.visible) return;
      const h = G.clamp(Math.atan2(Math.sin(b.h), Math.cos(b.h)), -0.9, 0.9);
      stone.position.set(b.x + Math.sin(h) * 0.5, 0.9, b.z - Math.cos(h) * 0.5);
      v.set(Math.sin(h) * 10, 1.2, -Math.cos(h) * 10);
      left = Math.random() < 0.08 ? 0 : 1 + Math.floor(Math.random() * Math.random() * 9);
      skips = 0;
      stone.visible = true;
    },
    tick(G, dt) {
      for (const r of rings) {
        if (!r.visible) continue;
        const a = (r.userData.age += dt);
        r.scale.setScalar(0.15 + a * 0.8);
        r.material.opacity = 0.6 * (1 - a / 2.5);
        if (a > 2.5) r.visible = false;
      }
      if (!stone.visible) return;
      v.y -= 9.8 * dt;
      stone.position.addScaledVector(v, dt);
      if (stone.position.y > -0.55 || v.y > 0) return;
      // on the near bank it just lands
      if (stone.position.z > -9.3) return void (stone.visible = false);
      ring(G);
      if (skips < left) {
        skips++;
        stone.position.y = -0.55;
        v.set(v.x * 0.86, Math.max(0.7, -v.y * 0.6), v.z * 0.86);
      } else {
        stone.visible = false;
        G.sub(
          '',
          !skips
            ? 'Plunk. Straight to the bottom.'
            : skips === 1
              ? 'One skip. It counts.'
              : skips < 6
                ? `${skips} skips.`
                : `${skips} skips. Nobody saw. It happened.`,
          3,
        );
      }
    },
  };
}
