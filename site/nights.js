// Small things for a night out: hand sparklers and the photo spots. Nothing is scored and nothing runs out.
import { THREE } from './common.js';

// ---- senko hanabi: a little orange bead at the end of a paper string, spitting fine sparks until it drops
const SPARKS = 90,
  LIFE = 17;
export function sparklers(scene) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARKS * 8 * 6), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(SPARKS * 8 * 6), 3));
  const lines = new THREE.LineSegments(
    g,
    new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  lines.frustumCulled = false;
  lines.visible = false;
  scene.add(lines);
  const beadGeo = new THREE.SphereGeometry(0.009, 8, 6),
    stickGeo = new THREE.CylinderGeometry(0.0025, 0.0025, 0.22, 5),
    beadMat = new THREE.MeshBasicMaterial({ color: 0xffa040 }),
    stickMat = new THREE.MeshBasicMaterial({ color: 0x6a2418 });
  const hands = Array.from({ length: 8 }, () => {
    const bead = new THREE.Mesh(beadGeo, beadMat),
      stick = new THREE.Mesh(stickGeo, stickMat);
    bead.visible = stick.visible = false;
    scene.add(bead, stick);
    return { bead, stick, bits: Array.from({ length: SPARKS }, () => ({ l: 0 })), t: 0, ends: 0, drop: 0 };
  });
  let live = false;
  return {
    get live() {
      return live;
    },
    // at: where each bead hangs; the first one is yours
    light(at) {
      live = true;
      lines.visible = true;
      hands.forEach((h, i) => {
        h.at = at[i] ? [...at[i]] : null;
        h.t = 0;
        h.ends = LIFE * (0.65 + Math.random() * 0.45);
        h.drop = 0;
        for (const b of h.bits) b.l = 0;
        h.bead.visible = h.stick.visible = !!h.at;
        if (h.at) h.stick.position.set(h.at[0], h.at[1] + 0.11, h.at[2]);
      });
    },
    // returns the line to show once yours has dropped, and keeps yours where you are holding it
    step(dt, mine, sound) {
      if (!live) return null;
      const p = g.attributes.position,
        c = g.attributes.color;
      let said = null,
        any = false,
        n = 0;
      hands.forEach((h, i) => {
        if (i === 0 && h.at && mine && !h.drop) {
          h.at = [...mine];
          h.stick.position.set(mine[0], mine[1] + 0.11, mine[2]);
        }
        const was = h.t;
        h.t += dt;
        const burning = h.at && h.t < h.ends;
        if (h.at && was < h.ends && h.t >= h.ends) {
          h.drop = 0.001;
          if (i === 0) {
            const others = hands.slice(1).filter((q) => q.at),
              later = others.filter((q) => q.ends > h.ends).length;
            said = !others.length
              ? 'The little bead drops. That was a good one.'
              : later
                ? 'Yours drops first. Somebody says that means you pay for drinks. Nobody makes you.'
                : 'Yours lasts the longest. Everybody claps very quietly.';
          }
        }
        if (h.drop) {
          h.drop += dt;
          h.bead.position.set(h.at[0], Math.max(0.01, h.at[1] - 4.9 * h.drop * h.drop), h.at[2]);
          if (h.drop > 0.8) h.bead.visible = false;
          h.stick.visible = h.drop < 1.5;
        } else if (burning) {
          const k = h.t / h.ends;
          h.bead.position.set(h.at[0], h.at[1], h.at[2]);
          h.bead.scale.setScalar(Math.min(1, h.t / 1.5) * (1 + Math.sin(h.t * 23) * 0.12));
          // quiet at first, busy in the middle, a few last threads at the end
          const rate = h.t < 1.6 ? 0 : Math.sin(Math.min(1, k) * Math.PI) * 95;
          for (let s = 0; s < h.bits.length && Math.random() < rate * dt; s++) {
            const b = h.bits[(h.next = ((h.next || 0) + 1) % SPARKS)],
              a = Math.random() * 6.283,
              e = Math.acos(Math.random() * 2 - 1),
              v = 0.25 + Math.random() * 0.75;
            Object.assign(b, {
              x: h.at[0],
              y: h.at[1],
              z: h.at[2],
              vx: Math.sin(e) * Math.cos(a) * v,
              vy: Math.cos(e) * v,
              vz: Math.sin(e) * Math.sin(a) * v,
              l: 0.12 + Math.random() * 0.22,
            });
            if (i === 0 && Math.random() < 0.12) sound?.();
          }
          any = true;
        }
        if (h.drop && h.drop < 1.6) any = true;
        for (const b of h.bits) {
          let lit = 0;
          if (b.l > 0) {
            b.l -= dt;
            b.vy -= 1.3 * dt;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.z += b.vz * dt;
            lit = Math.max(0, Math.min(1, b.l * 6));
            any = true;
          }
          const x = b.x || 0,
            y = lit ? b.y : -99,
            z = b.z || 0;
          p.setXYZ(n, x, y, z);
          c.setXYZ(n++, lit, lit * 0.72, lit * 0.3);
          p.setXYZ(n, x - (b.vx || 0) * 0.05, y - (lit ? (b.vy || 0) * 0.05 : 0), z - (b.vz || 0) * 0.05);
          c.setXYZ(n++, lit * 0.35, lit * 0.12, 0);
        }
      });
      p.needsUpdate = c.needsUpdate = true;
      if (!any && hands.every((h) => !h.at || h.t > h.ends + 1.6)) this.stop();
      return said;
    },
    stop() {
      live = false;
      lines.visible = false;
      for (const h of hands) h.bead.visible = h.stick.visible = false;
    },
  };
}

// ---- photo spots: stand here, look there
export const SPOTS = {
  market: { x: -9.5, z: 7.5, tx: -12, tz: 1, name: 'the car with no hood' },
  fire: { x: 0, z: 7, tx: -1, tz: -10, y: 4.5, name: 'fireworks over the junction' },
  shop: { x: 0, z: 3.5, tx: -1, tz: -7, name: 'summer night at the shop' },
  under: { x: 2, z: 7, tx: -2, tz: -4, y: 2, name: 'under the expressway' },
  show: { x: 0, z: 6.5, tx: 0, tz: -2, name: 'the hall from the door' },
  rc: { x: 0, z: 7, tx: 0, tz: -1, name: 'the little drift cars' },
  tuner: { x: 0, z: 8, tx: 0, tz: -6, name: 'Raijin Works' },
  overlook: { x: 0, z: 2, tx: 0, tz: -20, name: 'the view from the lookout' },
  teahouse: { x: 4, z: 7, tx: 0, tz: -4, name: 'the old teahouse' },
};
export const SPOT_COUNT = Object.keys(SPOTS).length;
