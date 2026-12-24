// Revolving sushi: little plates come round, the colour is the price, you pay for the pile.
import { THREE, canvasTex } from './common.js';
import { yen } from './save.js';

const TIERS = {
  green: [120, [0.05, 0.3, 0.1]],
  red: [180, [0.55, 0.03, 0.02]],
  blue: [250, [0.02, 0.1, 0.45]],
  black: [400, [0.015, 0.015, 0.02]],
};
const MENU = [
  ['Egg', 'green', [0.95, 0.66, 0.08], 'nori', 'Sweet and fluffy, like a tiny cake.'],
  ['Tuna', 'red', [0.55, 0.02, 0.03], '', 'Cool, clean tuna. That is the stuff.'],
  ['Salmon', 'red', [0.9, 0.28, 0.06], 'stripe', 'Salmon, soft as anything.'],
  ['Cucumber roll', 'green', [0.2, 0.5, 0.1], 'roll', 'Crunch, crunch. Good between the rich ones.'],
  ['Shrimp', 'red', [0.92, 0.5, 0.34], 'stripe', 'Sweet shrimp. You leave the tails in a neat row.'],
  ['Squid', 'green', [0.88, 0.87, 0.84], '', 'Chewy. You are still going on it a minute later.'],
  ['Tuna roll', 'red', [0.55, 0.02, 0.03], 'roll', 'Little black wheels, gone in no time.'],
  ['Eel', 'blue', [0.28, 0.1, 0.02], 'stripe', 'Warm eel with the sticky sauce. Worth the blue plate.'],
  ['Fatty tuna', 'black', [0.92, 0.4, 0.42], 'stripe', 'It just melts. You close your eyes for a second.'],
];
const GAP = 0.42,
  SPEED = 0.16,
  ZF = -0.74,
  ZB = -1.34,
  HALF = 2.4,
  R = (ZF - ZB) / 2,
  LOOP = HALF * 4 + Math.PI * R * 2;
const mat = (c, o) => new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), ...o });
const box = (g, w, h, d, c, x, y, z) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
  m.position.set(x, y, z);
  g.add(m);
  return m;
};
const cyl = (g, r1, r2, h, c, x, y, z, o) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 18), mat(c, o));
  m.position.set(x, y, z);
  g.add(m);
  return m;
};
function plate(tier) {
  const g = new THREE.Group(),
    c = TIERS[tier][1];
  cyl(g, 0.088, 0.066, 0.016, c, 0, 0.008, 0);
  cyl(
    g,
    0.062,
    0.062,
    0.003,
    c.map((v) => v * 0.6 + 0.3),
    0,
    0.017,
    0,
  );
  return g;
}
// two pieces to a plate
function dish(n) {
  const [, tier, col, style] = MENU[n],
    g = plate(tier),
    pieces = [-0.031, 0.031].map((x) => {
      const p = new THREE.Group();
      p.position.set(x, 0.019, 0);
      g.add(p);
      if (style === 'roll') {
        cyl(p, 0.027, 0.027, 0.036, [0.01, 0.035, 0.02], 0, 0.018, 0);
        cyl(p, 0.022, 0.022, 0.038, [0.9, 0.9, 0.85], 0, 0.019, 0);
        cyl(p, 0.009, 0.009, 0.04, col, 0, 0.02, 0);
      } else {
        box(p, 0.042, 0.022, 0.066, [0.92, 0.92, 0.87], 0, 0.011, 0);
        box(p, 0.047, 0.012, 0.082, col, 0, 0.028, 0);
        if (style === 'stripe')
          for (const z of [-0.022, 0, 0.022])
            box(
              p,
              0.048,
              0.002,
              0.006,
              col.map((v) => v * 0.45 + 0.5),
              0,
              0.035,
              z,
            );
        if (style === 'nori') box(p, 0.05, 0.037, 0.016, [0.01, 0.035, 0.02], 0, 0.017, 0);
      }
      return p;
    });
  return { g, pieces, n };
}
// where on the loop: along the front toward +x, round the end, back behind, round again
function along(s, out) {
  s = ((s % LOOP) + LOOP) % LOOP;
  const zm = (ZF + ZB) / 2,
    a = HALF * 2,
    c = Math.PI * R;
  if (s < a) return out.set(s - HALF, out.y, ZF);
  s -= a;
  if (s < c) return out.set(HALF + Math.sin(s / R) * R, out.y, zm + Math.cos(s / R) * R);
  s -= c;
  if (s < a) return out.set(HALF - s, out.y, ZB);
  s -= a;
  return out.set(-HALF - Math.sin(s / R) * R, out.y, zm - Math.cos(s / R) * R);
}

export function createSushi(W) {
  const root = new THREE.Group();
  W.add(root);
  const TOP = 0.93;
  const count = Math.floor(LOOP / GAP),
    belt = Array.from({ length: count }, (_, i) => {
      const d = dish((i * 4 + Math.floor(i / 3)) % MENU.length);
      root.add(d.g);
      return { ...d, s: i * (LOOP / count) };
    });
  // the hand with chopsticks
  const hand = new THREE.Group();
  for (const d of [-0.008, 0.01]) {
    const st = box(hand, 0.007, 0.007, 0.23, [0.4, 0.22, 0.08], d, 0, 0.095);
    st.rotation.x = -0.32;
  }
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.027, 12, 8), mat([0.5, 0.3, 0.19]));
  palm.position.set(0.005, 0.055, 0.2);
  palm.scale.set(1, 0.8, 1.2);
  hand.add(palm);
  const arm = cyl(hand, 0.022, 0.033, 0.25, [0.02, 0.035, 0.09], 0.05, 0.04, 0.31);
  arm.rotation.set(1.45, 0, -0.3);
  hand.visible = false;
  root.add(hand);
  const pile = new THREE.Group();
  root.add(pile);
  let t = 0,
    meal = null,
    bill = [],
    seatX = 0;
  const v = new THREE.Vector3(0, TOP, 0),
    mine = () => new THREE.Vector3(seatX, TOP + 0.012, -0.37),
    soy = () => new THREE.Vector3(seatX - 0.19, TOP + 0.03, -0.37);
  const total = () => bill.reduce((a, n) => a + TIERS[MENU[n][1]][0], 0);
  const front = () =>
    belt.find(
      (d) => d.g.visible && Math.abs(d.g.position.z - ZF) < 0.02 && Math.abs(d.g.position.x - seatX) <= GAP / 2,
    );
  return {
    seated: false,
    root,
    tick(dt) {
      t += dt;
      for (const d of belt) {
        d.g.position.copy(along(d.s + t * SPEED, v));
        // a plate you took leaves a gap until it is round the back again
        if (!d.g.visible && d.g.position.z < ZB + 0.02) {
          d.g.visible = true;
        }
      }
    },
    sit(x) {
      seatX = x;
      this.seated = true;
      bill = [];
      pile.clear();
      meal = null;
      hand.visible = false;
    },
    // what the button would do right now; `aside` is looking over at your stack
    offer(aside, cash) {
      if (meal) return null;
      if (aside) return bill.length ? `Pay ${yen(total())} and get up` : 'Get up';
      const d = front();
      if (!d) return null;
      const [name, tier] = MENU[d.n];
      return total() + TIERS[tier][0] > cash
        ? null
        : `Take the ${name.toLowerCase()}  ${tier} plate ${yen(TIERS[tier][0])}`;
    },
    take(cash) {
      const d = front();
      if (meal || !d || total() + TIERS[MENU[d.n][1]][0] > cash) return;
      d.g.visible = false;
      const mineDish = dish(d.n);
      mineDish.g.position.copy(d.g.position);
      root.add(mineDish.g);
      meal = { ...mineDish, from: d.g.position.clone(), t: 0 };
    },
    // chopsticks: each piece into the soy, then up to you
    eat(dt, audio, sub) {
      if (!meal) return;
      meal.t += dt;
      const u = meal.t;
      if (u < 0.6) {
        meal.g.position.lerpVectors(meal.from, mine(), Math.min(1, u / 0.6));
        meal.g.position.y += Math.sin(Math.min(1, u / 0.6) * Math.PI) * 0.06;
        return;
      }
      meal.g.position.copy(mine());
      const k = Math.floor((u - 0.6) / 1.5),
        f = ((u - 0.6) % 1.5) / 1.5;
      if (k < 2) {
        const p = meal.pieces[k],
          home = new THREE.Vector3(k ? 0.031 : -0.031, 0.019, 0),
          at = home.clone().add(meal.g.position),
          dip = soy(),
          mouth = new THREE.Vector3(seatX, TOP + 0.34, -0.02),
          pos = new THREE.Vector3();
        if (f < 0.2) pos.copy(at);
        else if (f < 0.5)
          pos
            .lerpVectors(at, dip, (f - 0.2) / 0.3)
            .add(new THREE.Vector3(0, Math.sin(((f - 0.2) / 0.3) * Math.PI) * 0.07, 0));
        else pos.lerpVectors(dip, mouth, Math.min(1, (f - 0.5) / 0.45));
        hand.visible = true;
        hand.position.copy(pos).add(new THREE.Vector3(0, 0.022, 0.012));
        p.position.copy(pos).sub(meal.g.position);
        p.visible = f < 0.95;
        if (meal.k !== k) {
          meal.k = k;
          audio?.tick?.();
        }
        return;
      }
      hand.visible = false;
      // the empty plate goes on the pile
      const line = MENU[meal.n][4];
      root.remove(meal.g);
      bill.push(meal.n);
      const e = plate(MENU[meal.n][1]);
      e.position.set(
        seatX + 0.27 + Math.floor((bill.length - 1) / 10) * 0.19,
        TOP + ((bill.length - 1) % 10) * 0.019,
        -0.4,
      );
      pile.add(e);
      meal = null;
      sub(line);
    },
    // leaving: what is owed, plates cleared
    settle() {
      const owe = total(),
        n = bill.length + (meal ? 1 : 0);
      const due = owe + (meal ? TIERS[MENU[meal.n][1]][0] : 0);
      if (meal) root.remove(meal.g);
      meal = null;
      bill = [];
      pile.clear();
      hand.visible = false;
      this.seated = false;
      return { n, due };
    },
  };
}
// the price card on the wall
export function priceCard(W, x, y, z) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 0.65),
    new THREE.MeshBasicMaterial({
      map: canvasTex(512, 128, (c, _tw, _th, _tk = 1) => {
        c.fillStyle = '#f1ead8';
        c.fillRect(0, 0, 512, 128);
        c.textAlign = 'center';
        ['#14803a', '#c0201a', '#1745b0', '#141414'].forEach((col, i) => {
          c.fillStyle = col;
          c.beginPath();
          c.ellipse(64 + i * 128, 48, 48, 26, 0, 0, 7);
          c.fill();
          c.fillStyle = '#201a14';
          c.font = 'bold 32px sans-serif';
          c.fillText(['¥120', '¥180', '¥250', '¥400'][i], 64 + i * 128, 112);
        });

        if (_tk >= 2) {
          c.save();
          c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
          c.strokeStyle = 'rgba(255,255,255,0.18)';
          c.lineWidth = 1.5;
          c.strokeRect(1.5, 1.5, _tw - 3, _th - 3);
          c.strokeStyle = 'rgba(20,16,10,0.18)';
          c.lineWidth = 1;
          c.strokeRect(3.5, 3.5, _tw - 7, _th - 7);
          const _g = c.createLinearGradient(0, 0, 0, _th);
          _g.addColorStop(0, 'rgba(255,250,238,0.08)');
          _g.addColorStop(0.5, 'rgba(0,0,0,0)');
          _g.addColorStop(1, 'rgba(30,22,12,0.12)');
          c.fillStyle = _g;
          c.fillRect(0, 0, _tw, _th);
          c.restore();
        }
      }),
    }),
  );
  m.position.set(x, y, z);
  W.add(m);
}
