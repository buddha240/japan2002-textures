// The house on the road with the white poles, shared with Kenji and Tasha: a carport, a living room everybody ends up in, and your own room with an old PC.
// It's home from the first morning on. Everything on your shelves is something you found.
import { loadUp } from './routes.js';
import { RIDERS } from './rider.js';
import { busSign, busStop } from './watch.js';
import { magPosters } from './extras.js';
import { seasonal } from './seasons.js';
import { catalogue, fitOut } from './upgrades.js';
let greet;
import { tvgame } from './tvgame.js';
import { fir } from './green.js';
import { THREE, uni, Batch, litMat, signMat, canvasTex, glows, rng, sodium } from './common.js';
import { ownRoom, sharedRoom } from './decor.js';
import { groundMat, picker, skyDome, board } from './land.js';
import { makeCar, ownCar, lookKey, TYPES } from './cars.js';
import './ride2.js';
import { named, makePerson, extra } from './people.js';
import './char.js';
import { walk, face } from './walk.js';
import { exhaust } from './parts.js';
import { VENUES } from './places.js';
import { DISCS } from './discs.js';
import { CAPS, GOODS } from './goods.js';
import { PLUSH, GACHA } from './arcade.js';
import { story } from './story.js';
import { warm } from './climate.js';
import { openBoard } from './board.js';
import { JOBS } from './jobs.js';
const RX = 200,
  LX = 240,
  CAR = [8.3, 1.6],
  M4 = new THREE.Matrix4();
let G,
  W,
  L,
  walls,
  pick,
  b,
  t,
  cur,
  me,
  meKey,
  black,
  bg,
  lamp,
  things,
  fit = { walls: [], spots: [] },
  out,
  lamps,
  pals = [],
  man,
  sleep,
  flags,
  snow,
  tv,
  screen,
  sun;
const S = () => G.save,
  said = (who, ...x) => x.map((text) => ({ who, text })),
  inside = () => b.x > 150;
const poster = (v) => {
  const P = v.pts,
    X = P.map((p) => p[0]),
    Z = P.map((p) => p[1]),
    x0 = Math.min(...X),
    x1 = Math.max(...X),
    z0 = Math.min(...Z),
    z1 = Math.max(...Z),
    k = Math.min(190 / (x1 - x0), 190 / (z1 - z0));
  return canvasTex(256, 360, (c, w, h, _tk = 1) => {
    c.fillStyle = v.open ? '#1d3a34' : ['#b3401a', '#1f4fa8', '#e8c33a', '#5a2d82'][v.name.length % 4];
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#f3ece2';
    c.fillRect(14, 14, w - 28, 250);
    c.strokeStyle = '#1b161e';
    c.lineWidth = 9;
    c.lineJoin = 'round';
    c.beginPath();
    P.forEach(([x, z], i) =>
      c[i ? 'lineTo' : 'moveTo'](w / 2 + (x - (x0 + x1) / 2) * k, 139 + (z - (z0 + z1) / 2) * k),
    );
    if (!v.open) c.closePath();
    c.stroke();
    c.fillStyle = '#f3ece2';
    c.textAlign = 'center';
    c.font = '900 30px "Noto Sans JP",sans-serif';
    c.fillText(v.name.toUpperCase(), w / 2, 306, w - 24);
    c.font = '700 24px "Noto Sans JP",sans-serif';
    c.fillText(v.jp, w / 2, 340, w - 24);

    if (_tk >= 2) {
      c.save();
      c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
      c.strokeStyle = 'rgba(255,255,255,0.18)';
      c.lineWidth = 1.5;
      c.strokeRect(1.5, 1.5, w - 3, h - 3);
      c.strokeStyle = 'rgba(20,16,10,0.18)';
      c.lineWidth = 1;
      c.strokeRect(3.5, 3.5, w - 7, h - 7);
      const _g = c.createLinearGradient(0, 0, 0, h);
      _g.addColorStop(0, 'rgba(255,250,238,0.08)');
      _g.addColorStop(0.5, 'rgba(0,0,0,0)');
      _g.addColorStop(1, 'rgba(30,22,12,0.12)');
      c.fillStyle = _g;
      c.fillRect(0, 0, w, h);
      c.restore();
    }
  });
};
// your car in the carport, with whoever is sitting in it
function parkMine() {
  const k = lookKey(S());
  if (k !== meKey) {
    meKey = k;
    if (me) W.remove(me.g);
    me = ownCar(S());
    W.add(me.g);
  }
  me.g.position.set(CAR[0], 0.03, CAR[1]);
  me.g.rotation.y = Math.PI;
  // no lamps lit on a parked car
  for (const q of me.shine) q.visible = false;
}
// only the people you share the house with, and only if you fancy company
function askAlong() {
  const take = (n) => () => {
    S().rider = n;
    G.store();
    parkMine();
    if (n) G.sub(n, 'Give me one second. Shoes.', 3.5);
  };
  G.talk([
    {
      who: '',
      text: S().rider ? `${S().rider} is in the passenger seat.` : 'Who is coming out tonight?',
      choices: [
        ...RIDERS.filter((n) => n !== S().rider).map((n) => ({ text: n, do: take(n) })),
        { text: 'Just me', do: take('') },
      ],
    },
  ]);
}

export const home = {
  id: 'home',
  view: [0, 190, -110, 110, 0, -3],
  backdrop: true,
  world: new THREE.Scene(),
  inner: new THREE.Scene(),
  closing: false,
  done: false,
  free: true,
  arrows: true,
  leftStick: true,
  noLean: true,
  quick: 1.2,
  build(g) {
    G = g;
    W = this.world;
    L = [];
    walls = [];
    const q = new Batch(),
      r = rng(4711),
      white = [0.62, 0.62, 0.6],
      conc = [0.27, 0.265, 0.25],
      GL = [],
      put = (x, z, h, f) => q.turn(x, 0, z, h, f);
    // the ground: road, gravel, lawn. aG is across, along, kind
    const P = [],
      A = [],
      flat = (x0, x1, z0, z1, k, y = 0) => {
        for (const [x, z] of [
          [x0, z1],
          [x1, z1],
          [x1, z0],
          [x0, z1],
          [x1, z0],
          [x0, z0],
        ]) {
          P.push(x, y, z);
          A.push(z - 12, x + 400, k);
        }
      };
    flat(-160, 160, 8.6, 15.4, 0);
    flat(-160, 160, 15.4, 17, 3, 0.02);
    flat(-160, 160, 7, 8.6, 3, 0.02);
    flat(-160, 160, -60, 7, 1);
    flat(-160, 160, 17, 90, 1);
    flat(6.1, 10.5, -4, 8.7, 5, 0.03);
    flat(0.6, 2.8, -0.4, 7, 5, 0.03);
    flat(-17.5, -13, 15.4, 27, 5, 0.03);
    const ge = new THREE.BufferGeometry();
    ge.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    ge.setAttribute('aG', new THREE.Float32BufferAttribute(A, 3));
    const gm = new THREE.Mesh(ge, groundMat());
    gm.frustumCulled = false;
    W.add(gm, skyDome());
    // houses like the ones on base. Yours is the one with the light on
    const ranch = (x, z, h, col, lit, port) => {
      put(x, z, h, (o) => {
        const w = 12,
          d = 7,
          H = 2.7,
          y = H + 0.2,
          e = 0.6,
          tile = [0.07, 0.07, 0.075],
          wd = [0.42, 0.42, 0.4];
        o.box(0, H / 2 + 0.2, 0, w, H, d, col);
        for (let k = 0; k < 13; k++) {
          const Y = 0.42 + k * 0.2,
            dk = col.map((c) => c * 0.7);
          o.box(0, Y, d / 2 + 0.008, w, 0.022, 0.016, dk);
          for (const m of [-1, 1]) o.box(m * (w / 2 + 0.008), Y, 0, 0.016, 0.022, d, dk);
        }
        o.box(
          0,
          0.12,
          0,
          w + 0.06,
          0.3,
          d + 0.06,
          conc.map((c) => c * 0.75),
        );
        for (const m of [-1, 1])
          for (const n of [-1, 1]) o.box((m * w) / 2, H / 2 + 0.2, (n * d) / 2, 0.16, H, 0.16, wd);
        o.quad(
          [-w / 2 - e, y - 0.05, d / 2 + e],
          [w / 2 + e, y - 0.05, d / 2 + e],
          [w / 2 + e, y + 1.15, 0],
          [-w / 2 - e, y + 1.15, 0],
          tile,
        );
        o.quad(
          [w / 2 + e, y - 0.05, -d / 2 - e],
          [-w / 2 - e, y - 0.05, -d / 2 - e],
          [-w / 2 - e, y + 1.15, 0],
          [w / 2 + e, y + 1.15, 0],
          tile,
        );
        for (const s of [-1, 1])
          o.tri([(s * w) / 2, y, d / 2], [(s * w) / 2, y, -d / 2], [(s * w) / 2, y + 1.05, 0], col);
        for (const m of [-1, 1])
          for (let k = 0; k < 9; k++) {
            const at = (u) => [y - 0.04 + 1.2 * u, m * (d / 2 + e) * (1 - u)],
              [y0, z0] = at(k / 9),
              [y1, z1] = at((k + 0.86) / 9),
              c = tile.map((v) => v * (1.35 + ((k * 7) % 4) * 0.16)),
              A = [-m * (w / 2 + e), y0 + 0.012, z0],
              B = [m * (w / 2 + e), y0 + 0.012, z0],
              C = [m * (w / 2 + e), y1 + 0.012, z1],
              E = [-m * (w / 2 + e), y1 + 0.012, z1];
            o.quad(A, B, C, E, c);
          }
        o.box(
          0,
          y + 1.16,
          0,
          w + 2 * e,
          0.07,
          0.34,
          tile.map((v) => v * 1.7),
        );
        for (const m of [-1, 1]) {
          o.box(0, y - 0.11, m * (d / 2 + e), w + 2 * e, 0.13, 0.1, wd);
          for (const n of [-1, 1])
            o.beam([m * (w / 2 + e), y - 0.08, n * (d / 2 + e)], [m * (w / 2 + e), y + 1.12, 0], 0.07, wd);
        }
        for (const X of [-w / 2 + 0.16, w / 2 - 0.16]) {
          o.box(X, 1.35, d / 2 + 0.09, 0.08, 2.5, 0.08, wd);
          o.beam([X, 2.6, d / 2 + 0.09], [X, y - 0.14, d / 2 + e], 0.05, wd);
        }
        o.beam([-2.4, y + 0.7, -0.9], [-2.4, y + 1.7, -0.9], 0.06, [0.3, 0.3, 0.29]);
        o.box(3.3, y + 1.1, -1.0, 0.5, 1.1, 0.5, [0.2, 0.1, 0.075]);
        o.box(3.3, y + 1.68, -1.0, 0.62, 0.09, 0.62, conc);
        o.box(-3, 1.65, d / 2 + 0.03, 2.8, 1.35, 0.06, lit ? [1, 0.76, 0.46] : [0.025, 0.03, 0.04], lit ? 0.8 : 0);
        for (const s of [-1.45, 0, 1.45]) o.box(-3 + s, 1.65, d / 2 + 0.08, 0.08, 1.45, 0.05, wd);
        o.box(1.7, 1.3, d / 2 + 0.03, 0.95, 2.1, 0.06, port ? [0.1, 0.24, 0.2] : [0.16, 0.05, 0.04]);
        o.box(2.05, 1.25, d / 2 + 0.08, 0.05, 0.14, 0.05, [0.5, 0.42, 0.1]);
        o.box(1.7, 0.12, d / 2 + 0.6, 1.6, 0.24, 1.2, conc);
        o.box(2.5, 2.05, d / 2 + 0.1, 0.12, 0.2, 0.12, [1, 0.8, 0.5], lit ? 3 : 0);
        o.box(4.2, 1.75, d / 2 + 0.03, 1.5, 1.0, 0.06, [0.025, 0.03, 0.04]);
        for (const [cx, cy, ww, hh] of [
          [-3, 1.65, 2.8, 1.35],
          [4.2, 1.75, 1.5, 1.0],
        ]) {
          for (const m of [-1, 1]) {
            o.box(cx, cy + m * (hh / 2 + 0.04), d / 2 + 0.07, ww + 0.22, 0.09, 0.09, wd);
            o.box(cx + m * (ww / 2 + 0.05), cy, d / 2 + 0.07, 0.1, hh, 0.09, wd);
            o.box(
              cx + m * (ww / 2 + 0.3),
              cy,
              d / 2 + 0.04,
              0.34,
              hh + 0.12,
              0.05,
              port ? [0.07, 0.16, 0.14] : [0.1, 0.1, 0.11],
            );
            for (let k = 0; k < 7; k++)
              o.box(
                cx + m * (ww / 2 + 0.3),
                cy - hh / 2 + 0.1 + (k * hh) / 7,
                d / 2 + 0.07,
                0.26,
                0.025,
                0.015,
                [0.03, 0.05, 0.05],
              );
          }
          o.box(cx, cy - hh / 2 - 0.1, d / 2 + 0.12, ww + 0.3, 0.05, 0.18, wd);
        }
        if (lit) {
          for (const m of [-1, 1]) o.box(-3 + m * 1.12, 1.65, d / 2 + 0.065, 0.5, 1.33, 0.02, [0.66, 0.46, 0.28], 0.22);
          o.box(-3, 2.18, d / 2 + 0.066, 2.76, 0.26, 0.02, [0.62, 0.42, 0.26], 0.2);
          o.box(-2.5, 1.18, d / 2 + 0.066, 0.26, 0.34, 0.02, [0.2, 0.11, 0.06], 0.05);
        } else
          for (let k = 0; k < 9; k++) o.box(-3, 1.08 + k * 0.145, d / 2 + 0.065, 2.7, 0.1, 0.01, [0.075, 0.078, 0.08]);
        for (let k = 0; k < 6; k++)
          o.box(4.2, 1.34 + k * 0.165, d / 2 + 0.065, 1.44, 0.11, 0.01, [0.085, 0.085, 0.083]);
        for (const m of [-1, 1]) o.box(1.7 + m * 0.53, 1.3, d / 2 + 0.06, 0.1, 2.2, 0.1, wd);
        o.box(1.7, 2.41, d / 2 + 0.06, 1.18, 0.11, 0.1, wd);
        for (const [Y, hh] of [
          [0.72, 0.62],
          [1.7, 0.86],
        ])
          for (const m of [-1, 1])
            o.box(1.7 + m * 0.21, Y, d / 2 + 0.064, 0.3, hh, 0.015, port ? [0.07, 0.17, 0.145] : [0.11, 0.035, 0.03]);
        o.box(1.7, 0.255, d / 2 + 0.62, 0.8, 0.025, 0.5, [0.09, 0.07, 0.05]);
        o.box(5.35, 0.5, d / 2 + 0.36, 0.8, 0.6, 0.34, [0.36, 0.36, 0.34]);
        for (let k = 0; k < 5; k++) o.box(5.28, 0.32 + k * 0.09, d / 2 + 0.535, 0.48, 0.03, 0.01, [0.1, 0.1, 0.1]);
        o.beam([5.7, 0.7, d / 2 + 0.2], [5.7, 2.3, d / 2 + 0.05], 0.05, wd);
        for (const [bx, s] of [
          [-5.3, 0.46],
          [-4.55, 0.38],
          [-3.7, 0.43],
          [-2.85, 0.36],
          [-2.05, 0.41],
        ])
          o.add(
            new THREE.IcosahedronGeometry(s, 1),
            M4.makeScale(1.05, 0.85, 0.72).setPosition(bx, s * 0.62, d / 2 + 0.52),
            [0.03 + s * 0.02, 0.085 + ((s * 31) % 1) * 0.03, 0.035],
          );
        o.box(w / 2 + 2.2, 2.65, 0.4, 4.6, 0.14, 7.4, tile);
        for (const s of [-3.0, 3.9]) o.box(w / 2 + 4.3, 1.3, s, 0.12, 2.6, 0.12, wd);
      });
      if (lit)
        L.push({
          p: [x + Math.cos(h) * 2.5 - Math.sin(h) * 4.4, 2.0, z + Math.sin(h) * 2.5 + Math.cos(h) * 4.4],
          c: [1.15, 0.8, 0.44],
          r: 3.0,
        });
    };
    ranch(0, -4, 0, [0.36, 0.34, 0.27], 1, 1);
    ranch(-30, -4, 0, [0.3, 0.33, 0.34], 0);
    ranch(30, -4, 0, [0.33, 0.35, 0.29], 1);
    ranch(-58, -4, 0, [0.38, 0.37, 0.33], 0);
    ranch(60, -4, 0, [0.38, 0.37, 0.33], 0);
    ranch(-7, 30, Math.PI, [0.33, 0.35, 0.36], 0);
    ranch(24, 30, Math.PI, [0.36, 0.31, 0.24], 1);
    ranch(-38, 30, Math.PI, [0.38, 0.37, 0.33], 1);
    ranch(54, 30, Math.PI, [0.3, 0.33, 0.34], 0);
    walls.push(
      [-6, 6, -7.5, -0.4],
      [4.95, 5.75, -0.4, 0.06],
      [-5.8, -1.7, -0.4, 0.35],
      [6, 10.6, -8, -2.6],
      [-160, 160, 17.4, 19],
      [-160, -12, -10, 8.2],
      [14, 160, -10, 8.2],
      [-12, 14, -12, -9],
    );
    for (let x = -154; x < 160; x += 18)
      for (const z of [8.05, 15.95]) {
        const s = z < 12 ? 1 : -1;
        q.add(new THREE.CylinderGeometry(0.07, 0.1, 5.2, 8), M4.makeTranslation(x, 2.6, z), white, 0.05);
        q.add(new THREE.CylinderGeometry(0.17, 0.2, 0.5, 8), M4.makeTranslation(x, 0.35, z), white, 0.05);
        q.box(x, 5.15, z + s * 0.35, 0.07, 0.07, 1.0, white, 0.05);
        q.box(x, 4.55, z, 1.0, 0.05, 0.05, white, 0.05);
        q.add(new THREE.SphereGeometry(0.2, 10, 8), M4.makeTranslation(x, 5.0, z + s * 0.8), [1, 0.46, 0.03], 3.6);
        GL.push({ p: [x, 5.0, z + s * 0.8], c: sodium(0.95), s: 3 });
        if (Math.abs(x) < 70) {
          L.push({ p: [x, 4.8, z + s * 0.8], c: sodium(2.1), r: 4.6 });
          walls.push([x - 0.14, x + 0.14, z - 0.14, z + 0.14]);
        }
      }
    // mailbox with your number on it, a hose, a tyre with a plant in it, a broom
    q.box(4.4, 0.5, 6.5, 0.08, 1.0, 0.08, [0.4, 0.4, 0.38]);
    q.box(4.4, 1.08, 6.5, 0.26, 0.24, 0.46, [0.5, 0.06, 0.05]);
    {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(0.22, 0.2),
        signMat(
          canvasTex(64, 64, (c) => {
            c.fillStyle = '#e8e4d8';
            c.fillRect(0, 0, 64, 64);
            c.fillStyle = '#22252e';
            c.font = '600 42px Caveat,cursive';
            c.textAlign = 'center';
            c.fillText('13', 32, 46);
          }),
          0.7,
        ),
      );
      m.position.set(4.4, 1.08, 6.74);
      W.add(m);
    }
    q.add(
      new THREE.TorusGeometry(0.3, 0.12, 8, 16),
      M4.makeRotationX(Math.PI / 2)
        .setPosition(-0.6, 0.12, 0.6)
        .clone(),
      [0.03, 0.03, 0.032],
    );
    for (let i = 0; i < 9; i++)
      q.tri(
        [-0.6 + Math.cos(i) * 0.05, 0.15, 0.6],
        [-0.6 + Math.cos(i * 1.4) * 0.12, 0.15, 0.6 + Math.sin(i * 1.4) * 0.12],
        [-0.6 + Math.cos(i * 1.4) * 0.3, 0.6 + (i % 3) * 0.1, 0.6 + Math.sin(i * 1.4) * 0.3],
        [0.05, 0.16, 0.05],
      );
    q.beam([0.3, 0.05, -0.2], [0.24, 1.35, -0.42], 0.03, [0.42, 0.28, 0.12]);
    q.box(0.3, 0.12, -0.18, 0.34, 0.2, 0.08, [0.42, 0.33, 0.1]);
    q.add(new THREE.TorusGeometry(0.2, 0.03, 6, 14), M4.makeTranslation(3.05, 0.78, -0.42), [0.05, 0.28, 0.16]);
    for (let i = 0; i < 46; i++) {
      const x = (r() - 0.5) * 230,
        z = i % 2 ? -16 - r() * 40 : 44 + r() * 30,
        h = 6 + r() * 6;
      q.beam([x, 0, z], [x + 0.3, h * 0.8, z], 0.28, [0.06, 0.045, 0.035]);
      fir(q, x, h * 0.18, z, h * 0.86, h * 0.27, [0.022, 0.042, 0.024], x);
    }
    L.push({ p: [8.3, 2.4, 1.2], c: [1.5, 1.35, 1.1], r: 3.4 });
    q.box(8.3, 2.55, 1.2, 0.9, 0.05, 0.16, [0.95, 1, 0.9], 3.5);

    // ---- inside. The room is 8 by 6: tatami, a low table, the kitchen along the back, the desk under the window
    const X = RX,
      wall = [0.44, 0.4, 0.31],
      wood = [0.2, 0.12, 0.07],
      hx = 4,
      hz = 3,
      H = 2.45;
    q.box(X, -0.03, 0, 8, 0.06, 6, [0.33, 0.33, 0.17]);
    for (let i = -1; i < 2; i++) q.box(X + i * 2, 0.004, 0, 0.06, 0.008, 6, [0.07, 0.1, 0.05]);
    for (const z of [-1, 1]) q.box(X, 0.004, z, 8, 0.008, 0.05, [0.07, 0.1, 0.05]);
    q.quad([X - hx, H, -hz], [X + hx, H, -hz], [X + hx, H, hz], [X - hx, H, hz], [0.36, 0.27, 0.17]);
    for (let i = 0; i < 9; i++) q.box(X - 4 + i, H - 0.02, 0, 0.04, 0.03, 6, wood);
    q.box(X, H / 2, -hz - 0.05, 8, H, 0.1, wall);
    q.box(X, H / 2, hz + 0.05, 8, H, 0.1, wall);
    q.box(X - hx - 0.05, H / 2, 0, 0.1, H, 6, wall);
    q.box(X + hx + 0.05, H / 2, 0, 0.1, H, 6, wall);
    for (const z of [-hz + 0.02, hz - 0.02]) {
      q.box(X, 0.05, z, 8, 0.1, 0.04, wood);
      q.box(X, 1.95, z, 8, 0.07, 0.05, wood);
      for (const x of [-3.96, -1.3, 1.3, 3.96]) q.box(X + x, H / 2, z, 0.1, H, 0.06, wood);
    }
    // the door and the step where the shoes go
    q.box(X + 3.0, 0.01, 2.35, 1.6, 0.06, 1.2, [0.24, 0.235, 0.22]);
    q.box(X + 3.0, 1.02, hz - 0.03, 0.95, 2.05, 0.06, [0.1, 0.24, 0.2]);
    q.box(X + 3.35, 1.0, hz - 0.08, 0.05, 0.14, 0.05, [0.5, 0.42, 0.1]);
    for (const [x, c] of [
      [2.6, [0.6, 0.6, 0.58]],
      [3.5, [0.05, 0.05, 0.055]],
    ])
      for (const e of [-0.06, 0.06]) q.box(X + x + e, 0.08, 2.45, 0.09, 0.08, 0.27, c);
    // window: night outside, a curtain, the desk and the PC
    q.box(X - 1.9, 1.35, hz - 0.03, 2.2, 1.1, 0.04, [0.02, 0.03, 0.06], 0.4);
    for (const x of [-3.0, -1.9, -0.8]) q.box(X + x, 1.35, hz - 0.06, 0.06, 1.2, 0.05, wood);
    for (const x of [-3.15, -0.65])
      for (let i = 0; i < 4; i++)
        q.box(X + x + i * 0.07 - 0.1, 1.3, hz - 0.12 - (i % 2) * 0.04, 0.08, 1.4, 0.05, [0.26, 0.1, 0.07]);
    q.box(X - 1.9, 0.7, 2.55, 1.7, 0.05, 0.75, [0.3, 0.2, 0.11]);
    for (const x of [-2.68, -1.12]) q.box(X + x, 0.35, 2.55, 0.05, 0.7, 0.7, [0.26, 0.17, 0.09]);
    const beige = [0.5, 0.47, 0.38];
    q.box(X - 2.0, 0.76, 2.62, 0.44, 0.07, 0.42, beige);
    q.box(X - 2.0, 1.0, 2.66, 0.46, 0.42, 0.4, beige);
    q.box(
      X - 2.0,
      1.0,
      2.8,
      0.32,
      0.3,
      0.2,
      beige.map((v) => v * 0.8),
    );
    q.box(X - 1.42, 0.95, 2.66, 0.2, 0.44, 0.46, beige);
    q.box(X - 1.42, 1.08, 2.42, 0.15, 0.03, 0.01, [0.2, 0.2, 0.2]);
    q.box(X - 1.42, 0.86, 2.42, 0.02, 0.02, 0.01, [0.2, 1, 0.3], 2);
    q.box(
      X - 2.0,
      0.74,
      2.32,
      0.46,
      0.03,
      0.17,
      beige.map((v) => v * 0.92),
    );
    q.box(X - 1.62, 0.745, 2.32, 0.07, 0.035, 0.11, beige);
    q.box(X - 1.15, 0.79, 2.4, 0.16, 0.13, 0.12, [0.09, 0.09, 0.1]);
    screen = canvasTex(256, 192, () => {});
    {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.28), signMat(screen, 1.5));
      m.position.set(X - 2.0, 1.01, 2.455);
      m.rotation.y = Math.PI;
      W.add(m);
    }
    q.box(X - 2.0, 0.24, 1.75, 0.5, 0.12, 0.5, [0.12, 0.16, 0.34]);
    // the kitchen, one ring, one pan
    q.box(X - 0.2, 0.42, -2.68, 3.2, 0.84, 0.6, [0.4, 0.38, 0.33]);
    q.box(X - 0.2, 0.86, -2.68, 3.24, 0.05, 0.64, [0.5, 0.51, 0.52]);
    q.box(X - 0.7, 0.87, -2.66, 0.6, 0.05, 0.42, [0.12, 0.12, 0.13]);
    q.beam([X - 0.7, 0.88, -2.9], [X - 0.7, 1.12, -2.9], 0.03, [0.6, 0.6, 0.62]);
    q.beam([X - 0.7, 1.12, -2.9], [X - 0.7, 1.1, -2.68], 0.03, [0.6, 0.6, 0.62]);
    q.box(X + 0.6, 0.92, -2.68, 0.5, 0.07, 0.36, [0.45, 0.45, 0.44]);
    q.add(
      new THREE.CylinderGeometry(0.13, 0.11, 0.06, 14),
      M4.makeTranslation(X + 0.6, 0.99, -2.68),
      [0.04, 0.04, 0.042],
    );
    q.beam([X + 0.7, 1.0, -2.6], [X + 0.95, 1.02, -2.4], 0.025, [0.05, 0.05, 0.05]);
    q.box(X - 0.2, 1.75, -2.82, 3.2, 0.55, 0.34, [0.36, 0.3, 0.22]);
    for (let i = 0; i < 4; i++) q.box(X - 1.4 + i * 0.8, 1.75, -2.64, 0.74, 0.5, 0.02, [0.42, 0.35, 0.26]);
    q.box(X + 1.85, 0.75, -2.65, 0.62, 1.5, 0.62, [0.48, 0.52, 0.48]);
    q.box(X + 1.85, 1.08, -2.33, 0.6, 0.02, 0.02, [0.2, 0.2, 0.2]);
    q.box(X + 2.1, 1.25, -2.31, 0.03, 0.22, 0.03, [0.6, 0.6, 0.6]);
    q.box(X + 1.85, 1.62, -2.65, 0.44, 0.24, 0.36, [0.5, 0.5, 0.48]);
    // mirror, futon, table, television
    q.box(X + hx - 0.05, 1.35, -0.6, 0.05, 1.5, 0.7, wood);
    q.box(X + hx - 0.08, 1.35, -0.6, 0.02, 1.4, 0.6, [0.42, 0.48, 0.5], 0.12);
    q.quad(
      [X + hx - 0.095, 1.0, -0.8],
      [X + hx - 0.095, 1.0, -0.72],
      [X + hx - 0.095, 1.95, -0.4],
      [X + hx - 0.095, 1.95, -0.5],
      [0.6, 0.66, 0.68],
      0.2,
    );
    q.box(X - 3.1, 0.07, -1.6, 1.3, 0.12, 2.3, [0.52, 0.5, 0.46]);
    q.box(X - 3.1, 0.15, -1.25, 1.34, 0.08, 1.6, [0.16, 0.24, 0.4]);
    q.box(X - 3.1, 0.17, -2.45, 0.5, 0.1, 0.3, [0.58, 0.57, 0.54]);
    q.box(X + 0.4, 0.34, 0.3, 1.2, 0.05, 0.8, [0.26, 0.14, 0.07]);
    for (const x of [-0.5, 0.5]) for (const z of [-0.3, 0.3]) q.box(X + 0.4 + x, 0.17, 0.3 + z, 0.06, 0.32, 0.06, wood);
    for (const [x, z] of [
      [0.4, 1.0],
      [0.4, -0.5],
    ])
      q.box(X + x, 0.04, z, 0.55, 0.07, 0.5, [0.34, 0.09, 0.06]);
    q.add(
      new THREE.CylinderGeometry(0.035, 0.03, 0.09, 10),
      M4.makeTranslation(X + 0.7, 0.41, 0.15),
      [0.12, 0.26, 0.22],
    );
    q.box(X + 0.1, 0.37, 0.4, 0.21, 0.015, 0.28, [0.5, 0.08, 0.06]);
    q.box(X - 3.55, 0.22, 0.75, 0.6, 0.44, 0.9, [0.13, 0.08, 0.05]);
    q.box(X - 3.55, 0.74, 0.75, 0.52, 0.56, 0.66, [0.06, 0.06, 0.065]);
    tv = new THREE.Mesh(
      new THREE.PlaneGeometry(0.52, 0.4),
      signMat(
        canvasTex(256, 192, (c, w, h, _tk = 1) => {
          const g2 = c.createLinearGradient(0, 0, 0, h);
          g2.addColorStop(0, '#2a4c9a');
          g2.addColorStop(1, '#7fb0e0');
          c.fillStyle = g2;
          c.fillRect(0, 0, w, h);
          c.fillStyle = '#fff';
          c.font = '900 34px "Noto Sans JP",sans-serif';
          c.textAlign = 'center';
          c.fillText('あしたの天気', w / 2, 52);
          for (let i = 0; i < 4; i++) {
            c.fillStyle = ['#ffd24a', '#dfe7ef', '#ffd24a', '#8fb7e8'][i];
            c.beginPath();
            c.arc(38 + i * 60, 110, 18, 0, 7);
            c.fill();
            c.fillStyle = '#fff';
            c.font = '700 20px sans-serif';
            c.fillText(['札幌', '仙台', '東京', '福岡'][i], 38 + i * 60, 158);
          }

          if (_tk >= 2) {
            c.save();
            c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
            c.strokeStyle = 'rgba(255,255,255,0.18)';
            c.lineWidth = 1.5;
            c.strokeRect(1.5, 1.5, w - 3, h - 3);
            c.strokeStyle = 'rgba(20,16,10,0.18)';
            c.lineWidth = 1;
            c.strokeRect(3.5, 3.5, w - 7, h - 7);
            const _g = c.createLinearGradient(0, 0, 0, h);
            _g.addColorStop(0, 'rgba(255,250,238,0.08)');
            _g.addColorStop(0.5, 'rgba(0,0,0,0)');
            _g.addColorStop(1, 'rgba(30,22,12,0.12)');
            c.fillStyle = _g;
            c.fillRect(0, 0, w, h);
            c.restore();
          }
        }),
        1.3,
      ),
    );
    tv.position.set(X - 3.285, 0.76, 0.75);
    tv.rotation.y = Math.PI / 2;
    W.add(tv);
    // shelves for what you find
    for (const y of [0.9, 1.3, 1.7]) q.box(X + hx - 0.2, y, 1.0, 0.34, 0.03, 1.5, [0.28, 0.18, 0.1]);
    for (const z of [0.27, 1.73]) q.box(X + hx - 0.2, 0.95, z, 0.34, 1.6, 0.03, [0.28, 0.18, 0.1]);
    lamp = { p: [X + 0.2, 1.95, 0.1], c: [1.45, 1.22, 0.86], r: 3.4 };
    L.push(lamp, { p: [X - 2.0, 1.05, 2.2], c: [0.16, 0.24, 0.34], r: 1.0 });
    q.add(
      new THREE.CylinderGeometry(0.3, 0.34, 0.12, 20),
      M4.makeTranslation(X + 0.2, 2.18, 0.1),
      [1, 0.92, 0.74],
      1.6,
    );
    q.beam([X + 0.2, 2.24, 0.1], [X + 0.2, H, 0.1], 0.02, wood);
    q.beam([X + 0.2, 2.1, 0.1], [X + 0.2, 1.75, 0.1], 0.01, [0.6, 0.6, 0.55]);
    walls.push(
      [X - 9, X - hx, -9, 9],
      [X + hx, X + 9, -9, 9],
      [X - 9, X + 9, -9, -hz],
      [X - 9, X + 9, hz, 9],
      [X - 1.8, X + 1.4, -3, -2.36],
      [X + 1.5, X + 2.2, -3, -2.3],
      [X - 2.75, X - 1.05, 2.18, 3],
      [X - 0.2, X + 1.0, -0.1, 0.7],
      [X - 4, X - 3.25, 0.3, 1.2],
      [X + 3.62, X + 4, 0.2, 1.8],
    );
    living(q);
    ownRoom(q, W, RX);
    sharedRoom(q, W, LX);
    W.add(busSign(11.2, 7.7, Math.PI));
    greet = seasonal(G, -9.6, 6.0);
    W.add(greet.g);
    walls.push([-10.8, -8.4, 5.7, 6.4]);
    walls.push([11.0, 11.4, 7.5, 7.9], [9.1, 10.5, 7.55, 8.05]);
    W.add(q.mesh(litMat()), glows(GL));
    pick = picker(L);
    {
      const c = makeCar('sb', TYPES.sb.cols[0], true);
      c.g.position.set(-15.2, 0.05, 22.4);
      c.g.rotation.y = 0.04;
      c.g.children.slice(-2).forEach((o) => {
        o.visible = false;
      });
      W.add(c.g);
      L.push({ p: [-15.2, 3.4, 19.4], c: [1.5, 1.3, 1.0], r: 2.6 });
    }
    for (const [n, x, z, h] of [
      ['s1', -3.2, 9.9, Math.PI / 2],
      ['tash', -9.2, 9.9, Math.PI / 2],
    ]) {
      const c = makeCar(n, TYPES[n].cols[0], true);
      c.g.position.set(x, 0.0, z);
      c.g.rotation.y = -h;
      W.add(c.g);
      walls.push([x - 2.2, x + 2.2, z - 0.9, z + 0.9]);
    }
    man = makePerson({
      ...extra(8),
      smoke: 0,
      name: 'Neighbor',
      tall: 1.55,
      hair: 'short',
      hairCol: [0.45, 0.45, 0.45],
      top: [0.26, 0.2, 0.3],
      pose: 'stand',
    }).at(14.8, 7.2, -1.3);
    W.add(man.g);
    lamps = 1;
  },
  // what's on the shelves and the walls depends on what you've done
  furnish() {
    if (things) {
      W.remove(things);
      things.traverse((o) => {
        o.geometry?.dispose?.();
      });
    }
    things = new THREE.Group();
    W.add(things);
    const q = new Batch(),
      s = S(),
      X = RX;
    [...new Set(s.caps)].forEach((i, k) => {
      const h = CAPS[i][1],
        c = [1, 3, 5].map((n) => (parseInt(h.slice(n, n + 2), 16) / 255) ** 2.2),
        z = 0.4 + k * 0.17;
      q.box(X + 3.8, 1.75, z, 0.1, 0.06, 0.07, c);
      q.box(X + 3.8, 1.8, z, 0.06, 0.05, 0.06, c);
    });
    // along the top of the shelf: what you won with the claw, and what came out of the capsules
    const lin = (h) => [1, 3, 5].map((n) => (parseInt(h.slice(n, n + 2), 16) / 255) ** 2.2);
    if (s.plush?.length) q.box(X + 3.8, 2.13, 1.1, 0.34, 0.03, 1.6, [0.28, 0.18, 0.1]);
    [...new Set(s.plush || [])].forEach((i, k) => {
      const c = lin(PLUSH[i][1]),
        z = 0.45 + k * 0.24;
      q.box(X + 3.8, 2.21, z, 0.13, 0.13, 0.15, c);
      q.box(X + 3.8, 2.33, z, 0.11, 0.11, 0.11, c);
      for (const e of [-0.045, 0.045]) q.box(X + 3.8, 2.41, z + e, 0.04, 0.06, 0.035, c);
    });
    [...new Set(s.gacha || [])].forEach((v, k) => {
      const c = lin(GACHA[Math.floor(v / 10)].of[v % 10][1]);
      q.box(X + 3.72, 1.77, 0.45 + k * 0.14, 0.07, 0.08, 0.07, c);
    });
    s.discs.forEach((id, k) => {
      q.box(
        X + 3.8,
        1.35,
        0.42 + k * 0.09,
        0.09,
        0.09,
        0.02,
        [
          [0.08, 0.2, 0.5],
          [0.1, 0.35, 0.45],
          [0.5, 0.42, 0.06],
          [0.3, 0.08, 0.4],
          [0.5, 0.18, 0.06],
          [0.3, 0.32, 0.36],
          [0.06, 0.38, 0.2],
        ][k % 7],
        0.1,
      );
    });
    const n = Object.values(s.best).length;
    for (let k = 0; k < Math.min(6, n); k++) {
      q.add(
        new THREE.CylinderGeometry(0.035, 0.02, 0.09, 8),
        M4.makeTranslation(X + 3.8, 0.99, 0.42 + k * 0.2),
        [0.5, 0.36, 0.05],
        0.1,
      );
      q.box(X + 3.8, 0.93, 0.42 + k * 0.2, 0.06, 0.03, 0.06, [0.1, 0.08, 0.07]);
    }
    if (s.parts.includes('deep') || s.trunk.length)
      for (let k = 0; k < 3; k++)
        q.add(
          new THREE.CylinderGeometry(0.31, 0.31, 0.2, 14),
          M4.makeTranslation(-5.2, 0.12 + k * 0.21, 0.15),
          [0.03, 0.03, 0.032],
        );
    if (s.caught.includes('knob')) {
      q.add(new THREE.SphereGeometry(0.03, 10, 8), M4.makeTranslation(X - 1.2, 0.78, 2.3), [0.5, 0.5, 0.5]);
    }
    // the last eight pictures you took, on a cork board by the mirror
    if (G.pics?.length) {
      const tex = canvasTex(1024, 512, (c, w, h, _tk = 1) => {
          c.fillStyle = '#a87c4c';
          c.fillRect(0, 0, w, h);
          for (let i = 0; i < 1500; i++) {
            c.fillStyle = i % 2 ? '#8f6539' : '#bd9160';
            c.fillRect((i * 97.3) % w, (i * 53.7) % h, 3, 3);
          }

          if (_tk >= 2) {
            c.save();
            c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
            c.strokeStyle = 'rgba(255,255,255,0.18)';
            c.lineWidth = 1.5;
            c.strokeRect(1.5, 1.5, w - 3, h - 3);
            c.strokeStyle = 'rgba(20,16,10,0.18)';
            c.lineWidth = 1;
            c.strokeRect(3.5, 3.5, w - 7, h - 7);
            const _g = c.createLinearGradient(0, 0, 0, h);
            _g.addColorStop(0, 'rgba(255,250,238,0.08)');
            _g.addColorStop(0.5, 'rgba(0,0,0,0)');
            _g.addColorStop(1, 'rgba(30,22,12,0.12)');
            c.fillStyle = _g;
            c.fillRect(0, 0, w, h);
            c.restore();
          }
        }),
        l = G.pics.slice(-8),
        m = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.83), signMat(tex, 0.5));
      l.forEach((p, i) => {
        const im = new Image();
        im.onload = () => {
          const c = tex.image.getContext('2d');
          c.save();
          c.translate(132 + (i % 4) * 253, 132 + (i >> 2) * 248);
          c.rotate((((i * 37) % 7) - 3) * 0.022);
          c.fillStyle = '#f0ecdf';
          c.fillRect(-116, -88, 232, 178);
          c.drawImage(im, -108, -80, 216, 144);
          c.fillStyle = ['#c8322c', '#2f6fb0', '#e0ae22'][i % 3];
          c.beginPath();
          c.arc(0, -84, 8, 0, 7);
          c.fill();
          c.restore();
          tex.needsUpdate = true;
        };
        im.src = p.s;
      });
      m.position.set(X + 3.96, 1.5, -1.95);
      m.rotation.y = -Math.PI / 2;
      things.add(m);
      q.box(X + 3.975, 1.5, -1.95, 0.02, 0.89, 1.72, [0.2, 0.12, 0.07]);
    }
    fit = fitOut(G, q, things, { LX, CAR });
    things.add(q.mesh(litMat()));
    magPosters(s, things, LX);
    s.seen
      .filter((k) => VENUES[k])
      .slice(0, 8)
      .forEach((k, i) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.64), signMat(poster(VENUES[k]), 0.55));
        if (i < 4) {
          m.position.set(X - 3.97, 1.62, -2.3 + i * 0.62);
          m.rotation.y = Math.PI / 2;
        } else {
          m.position.set(X + 0.1 + (i - 4) * 0.62, 1.38, 2.96);
          m.rotation.y = Math.PI;
        }
        things.add(m);
      });
    const x = screen.image.getContext('2d');
    x.fillStyle = '#0c1c38';
    x.fillRect(0, 0, 256, 192);
    x.fillStyle = '#2f5aa8';
    x.fillRect(0, 0, 256, 26);
    x.fillStyle = '#fff';
    x.font = '700 17px sans-serif';
    x.fillText('sideways-talk BBS', 8, 19);
    const j = JOBS(s);
    [
      'TONIGHT: where??',
      ...j.map((q2) => q2.title),
      'For sale: 1 part',
      'WHOSE IS THE BLACK ONE',
      'corn soup???',
      'first post ever',
    ]
      .slice(0, 7)
      .forEach((k, i) => {
        x.fillStyle = i < 1 + j.length ? '#ffd27a' : '#b9c8e8';
        x.font = '15px sans-serif';
        x.fillText('> ' + k, 8, 48 + i * 21);
      });
    screen.needsUpdate = true;
  },
  enter() {
    uni.uMode.value = 1;
  },
  leave() {
    this.hush();
    tvgame.done = null;
    tvgame.close();
  },
  hush() {
    me?.snd?.stop();
  },
  idle() {},
  roofs: [
    [RX - 5, LX + 7, -5, 5],
    [-6.7, 11, -8.2, 0.2],
  ],
  me: () => b && { x: b.x, y: 0, z: b.z, h: b.h, foot: 1, cx: CAR[0], cz: CAR[1], ch: Math.PI },
  get indoor() {
    return !!b && inside();
  },
  start(g, o) {
    G = g;
    t = 0;
    out = 0;
    sleep = 0;
    cur = null;
    flags = {};
    this.closing = this.done = false;
    G.foot = true;
    if (!S().home) {
      S().home = 1;
      G.store();
    }
    if (!S().seen.includes('home')) {
      S().seen.push('home');
      flags.first = 1;
    }
    b = o?.in ? { x: RX + 3, z: 2.2, h: 0 } : o?.late ? { x: LX + 3.6, z: 2.3, h: -0.6 } : { x: 6.0, z: 6.6, h: -0.5 };
    // whoever rode with you heads in when you get home
    if (S().rider && !o?.late) {
      const n = S().rider;
      S().rider = '';
      G.store();
      setTimeout(() => G.sub(n, 'Thanks for the ride. I am putting the kettle on.', 4), 2600);
    }
    parkMine();
    snow = G.weatherAt('home').snowy && S().shoveled !== S().night ? 3 : 0;
    flags.late = o?.late ? 1 : 0;
    for (const p of pals) W.remove(p.g);
    const who = S().story.bye?.includes('Dex') && S().story.end === 'fly' ? HOME[0] : HOME[S().night % HOME.length];
    pals = who.map((n, i) => {
      const [x, z, h, y] = SPOT[i],
        p = named(n).at(LX + x, z, h, y ? 'work' : 'can');
      p.y = y;
      p.n = n;
      W.add(p.g);
      return p;
    });
    this.furnish();
    lamps = 1;
  },
  key(k) {
    if (k !== 'use' && k !== 'click') return;
    if (cur && !G.busy && !out && !sleep) {
      const c = cur;
      cur = null;
      G.prompt();
      c[3]();
    }
  },
  frame(g, dt, st) {
    G = g;
    t += dt;
    const live = st === 'ride',
      X = RX,
      lounge = b.x > 220,
      who = pals.find((p) => p.n === G.speaker) || (G.speaker === 'Neighbor' ? man : null);
    // with the pad in your hands the room can wait
    if (tvgame.open && live) tvgame.step(dt);
    if (who) face(G, b, who.x, who.z, who.y ? -30 : 0, dt);
    walk(G, b, dt, {
      walls: [...walls, ...fit.walls, [CAR[0] - 0.85, CAR[0] + 0.85, CAR[1] - 2.2, CAR[1] + 2.2]],
      round: pals.map((p) => [p.x, p.z, 0.6]),
      still: !!out || !!sleep,
      fov: inside() ? 64 : 58,
    });
    if (flags.first && t > 1.8) {
      flags.first = 0;
      G.sub('', 'Home.', 4);
      G.catchItem('house');
    }
    const go = (to) => () => {
        out = 0.01;
        this.to = to;
      },
      at = (x, z, h) => () => {
        G.audio?.door?.();
        G.cut(() => {
          b.x = x;
          b.z = z;
          b.h = h;
          G.look.ty = 0;
        }, 0.2);
      },
      spots = lounge
        ? [
            [LX + 3.6, 3.5, 'Go outside', at(1.7, 0.7, Math.PI), 1.5],
            [LX - 5, 1.6, 'Your room', at(X + 3, 2.0, 0), 1.6],
            [
              LX - 5,
              -1.2,
              "Tasha's room",
              () =>
                G.sub(
                  '',
                  pals.some((p) => p.n === 'Tasha')
                    ? 'Boxes of car parts, all the way to the ceiling.'
                    : 'The door is closed. She is still at work.',
                  3.5,
                ),
              1.4,
            ],
            [
              LX + 5,
              -0.4,
              "Kenji's room",
              () =>
                G.sub(
                  '',
                  pals.some((p) => p.n === 'Kenji')
                    ? 'Drift posters on every wall, and one very neat desk.'
                    : 'The door is closed. Kenji is out.',
                  3.5,
                ),
              1.4,
            ],
            ...fit.spots,
            [LX - 1.2, 0.3, 'Flip through the catalogue', () => catalogue(G, () => this.furnish()), 1.5],
            [LX - 1.6, -2.9, 'Play the drift game', game, 1.9],
            [
              LX + 2.2,
              -3.0,
              'Look in the fridge',
              () =>
                G.sub(
                  '',
                  [
                    'Leftover curry. The note says "help yourself! - Kenji"',
                    'Three kinds of soda and one egg.',
                    "A pudding with Tasha's name on it. Better not.",
                    'Barley tea and half a melon.',
                  ][S().night % 4],
                  4.5,
                ),
              1.5,
            ],
            [
              LX + 3.6,
              -3.0,
              'Make some food',
              () => {
                G.audio?.sweep();
                G.sub(
                  '',
                  ['You make fried rice for everybody.', 'You make instant yakisoba.', 'You heat up some curry.'][
                    (S().night + (flags.cook = (flags.cook || 0) + 1)) % 3
                  ],
                  4,
                );
              },
              1.4,
            ],
            ...pals.map((p) => [p.x, p.z, `Talk to ${p.n}`, () => G.talk(chat(p.n)), 2.1]),
          ]
        : inside()
          ? [
              [X + 3, 3, 'Go to the living room', at(LX - 4.2, 1.6, Math.PI / 2), 1.5],
              [X - 2.0, 2.6, 'Use the PC', pc, 1.7],
              [
                X + 3.9,
                -0.6,
                'Look in the mirror',
                () => {
                  this.next = { step: 12, o: { back: 13 } };
                  this.closing = true;
                  out = 5;
                },
                1.6,
              ],
              ...(G.pics?.length ? [[X + 3.9, -1.95, 'Look at your pictures', () => G.album(), 1.3]] : []),
              [X - 3.1, -1.4, 'Go to bed', bed, 1.9],
              [X - 3.5, 0.75, 'Watch the weather', weather, 1.5],
              [
                X + 1.85,
                -2.6,
                'Look in the fridge',
                () =>
                  G.sub(
                    '',
                    [
                      'Barley tea, eggs and leftover curry.',
                      'Somebody left you a pudding with your name on it.',
                      'Mostly cans of coffee.',
                    ][S().night % 3],
                    5,
                  ),
                1.5,
              ],
              [
                X + 0.6,
                -2.7,
                'Cook something',
                () => {
                  G.audio?.sweep();
                  G.sub(
                    '',
                    [
                      'You make egg over rice.',
                      'You make instant yakisoba. Not as good as Hoshiya, but not bad.',
                      'You make curry and rice.',
                    ][(S().night + (flags.cook = (flags.cook || 0) + 1)) % 3],
                    4.5,
                  );
                },
                1.5,
              ],
              [X + 3.8, 1.0, 'Look at the shelf', shelf, 1.7],
              [
                X + 0.2,
                0.3,
                'Pull the lamp cord',
                () => {
                  lamps = 1 - lamps;
                  G.audio?.clunk();
                },
                1.0,
              ],
            ]
          : [
              [1.7, -0.5, 'Go inside', at(LX + 3.6, 2.3, -0.6), 1.7],
              [CAR[0], CAR[1] - 2.5, 'Load the car', () => loadUp(G, () => {}), 1.5],
              [CAR[0] - 2.6, CAR[1] - 0.4, S().rider ? `Talk to ${S().rider}` : 'Ask someone along', askAlong, 1.6],
              [CAR[0], CAR[1], 'Get in', go({ step: 15, o: { from: 485, dir: 1 } }), 2.8],
              [4.4, 6.5, 'Check the mailbox', mail, 1.6],
              ...(greet ? [[-9.6, 5.3, greet.label, greet.act, 2.4]] : []),
              [
                11.6,
                7.0,
                'Wait for the bus',
                () =>
                  busStop(G, (to) => {
                    this.next = to;
                    this.closing = true;
                    out = 1;
                  }),
                2.2,
              ],
              [
                man.x,
                man.z,
                'Talk to the neighbor',
                () =>
                  G.talk(
                    [
                      ...said(
                        'Neighbor',
                        [
                          'こんばんは。いい音ね。\n"Good evening. Your car sounds nice."',
                          '主人もこういう車に乗ってたの。\n"My husband used to have a car like this."',
                          '雪かき、上手になったわね。\n"Thank you for clearing the snow."',
                        ][S().night % 3],
                      ),
                    ],
                    () => {},
                  ),
                2.0,
              ],
              [
                -15.2,
                17.2,
                'Look at the black one',
                () => {
                  G.sub('', 'The black S13 with the three-spoke wheels. Nobody knows whose it is.', 6);
                  flags.black = 1;
                },
                3.2,
              ],
              ...(snow
                ? [
                    [
                      8.3,
                      6.6,
                      `Shovel the driveway`,
                      () => {
                        snow--;
                        G.audio?.sweep();
                        if (!snow) {
                          S().shoveled = S().night;
                          G.store();
                          G.sub('Neighbor', 'うちもお願いしていい?\n"Could you do ours too? I\'ll pay you."', 5);
                          S().cash += 1500;
                          G.audio?.coin();
                        }
                      },
                      2.6,
                    ],
                  ]
                : []),
            ];
    cur = null;
    if (live && !G.busy && !out && !sleep) {
      const y = b.h + (G.look.yaw * Math.PI) / 180,
        fx = Math.sin(y),
        fz = -Math.cos(y);
      let best = 0.3;
      for (const s of spots) {
        const dx = s[0] - b.x,
          dz = s[1] - b.z,
          d = Math.hypot(dx, dz) + 0.01,
          k = (dx * fx + dz * fz) / d + (d < 0.8 ? 0.4 : 0);
        if (d < s[4] && k - d * 0.15 > best) {
          best = k - d * 0.15;
          cur = s;
        }
      }
      G.prompt('use', cur?.[2]);
      if (!cur && t < 8) G.hint('');
      G.goal(
        S().job
          ? `Job for tonight: ${S().job.title.toLowerCase()}. Get in your car and drive the town road`
          : flags.late
            ? 'Go to bed when you are tired. Your room is on the left'
            : S().flags.p === 5 && inside()
              ? 'Everybody is at the parking lot tonight. Your car is outside'
              : '',
      );
    } else {
      G.prompt();
      if (out) G.goal('');
    }
    for (const p of pals)
      p.step(dt, t + p.x, Math.hypot(p.x - b.x, p.z - b.z) < 3.5 ? [b.x, b.z] : null, G.speaker === p.n);
    man.step(dt, t, Math.hypot(man.x - b.x, man.z - b.z) < 6 ? [b.x, b.z] : null, G.speaker === 'Neighbor');
    if (!inside() && b.z > 9 && t > 12) G.catchItem('drive');
    const In = inside();
    lamp.c = lamps ? [1.45, 1.22, 0.86] : [0.1, 0.1, 0.13];
    if (In) {
      uni.uDens.value = 0.002;
      uni.uFog.value.setRGB(0.04, 0.035, 0.03);
      const k = lamps ? 1 : 0.35;
      uni.uAmb.value.setRGB(0.15 * k, 0.135 * k, 0.12 * k + 0.02);
    } else {
      uni.uDens.value = 0.01;
      uni.uFog.value.setRGB(0.036, 0.036, 0.046);
      uni.uAmb.value.setRGB(0.05, 0.056, 0.074);
    }
    uni.uSC.value.set(0, 0, 0);
    pick(G.cam);
    for (let i = 0; i < 4; i++) uni.uHC.value[i].set(0, 0, 0);
    if (live) {
      G.audio?.drive({
        rpm: out && !this.next ? 1400 + out * 1600 : 850,
        load: out ? 0.5 : 0,
        engine: out && !this.next ? 0.8 : 0,
        pipe: exhaust(S().parts),
        v: 0,
        open: In ? 0.1 : 1,
        radio: In ? (G.stereo ? 1 : 0.3) : 0.08,
        inside: 0.5,
        frogs: warm() * (In ? 0.12 : 0.5),
      });
      if (In !== this.was) {
        this.was = In;
        G.audio?.door();
      }
    }
    if (sleep) {
      sleep += dt;
      if (sleep > 1) this.closing = true;
      if (sleep > 3) {
        S().night++;
        G.store();
        this.next = { step: 13, o: { in: 1 } };
        this.done = true;
      }
    }
    if (out) {
      out += dt;
      this.closing = true;
      if (out > 1.5) {
        this.next ||= this.to;
        this.done = true;
      }
    }
  },
  end: () => ({ title: '', text: '' }),
  go(g, to, o) {
    t = to;
    if (o.b) Object.assign(b, o.b);
    if (o.in) Object.assign(b, { x: RX + 2.6, z: 1.8, h: -0.7 });
  },
  info: () => ({ t, b: b && [+b.x.toFixed(1), +b.z.toFixed(1)], cur: cur?.[2], pals: pals.map((p) => p.n), snow }),
};
function pc() {
  G.audio?.tick?.();
  openBoard(
    G,
    () => {},
    (j) => {
      out = 0.01;
      home.to = { step: 15, o: { job: j } };
    },
  );
}
function bed() {
  G.talk([
    {
      who: '',
      text: 'Call it a night?',
      choices: [
        {
          text: 'Sleep until tomorrow night',
          do: () => {
            sleep = 0.01;
          },
        },
        { text: 'Not tired' },
      ],
    },
  ]);
}
function weather() {
  const w = G.weatherAt('home'),
    a = G.weatherAt('far'),
    c = G.weatherAt('bay');
  G.sub('', `The weather on TV. Here: ${w.text}. Tokyo: ${c.text}. Down south: ${a.text}.`, 6);
  G.weatherAt('home');
}
function shelf() {
  const s = S(),
    n = new Set(s.caps).size,
    tr = Object.entries(s.best).map(([k, v]) => `${VENUES[k].name} ${v.toFixed(1)}`);
  G.talk(
    said(
      '',
      n
        ? `Top shelf: ${n} of 8 capsule toys, all lined up.`
        : 'Top shelf: empty. You can get capsule toys at Moonmart.',
      ...((s.plush || []).length || (s.gacha || []).length
        ? [
            `From Game City: ${new Set(s.plush).size} of ${PLUSH.length} plush toys, ${new Set(s.gacha).size} of ${GACHA.length * 5} gashapon.`,
          ]
        : []),
      s.discs.length
        ? `Middle: ${s.discs.map((d) => DISCS[d].name).join(', ')}.`
        : 'Middle: room for MiniDiscs. You have none yet.',
      tr.length ? `Bottom: your best runs, with little trophies. ${tr.join('. ')}.` : 'Bottom: room for trophies.',
    ),
  );
}
function mail() {
  const s = S(),
    sent = s.mailed?.shift();
  if (sent) {
    G.store();
    G.audio?.clunk();
    G.talk([
      {
        who: '',
        text: `A letter from Mom. "The ${GOODS[sent][0].toLowerCase()} got here. Your dad keeps picking it up to look at it. We miss you. Eat something green."`,
      },
    ]);
    return;
  }
  const k = (s.flags.mail = (s.flags.mail || 0) + 1);
  G.audio?.clunk();
  G.talk(
    [
      [{ who: '', text: 'A box from Mom! Socks, peanut butter and a card.' }],
      said('', 'A postcard from one of the tracks.'),
      said('', 'A flyer for a pizza place.'),
      said('', 'A flyer from Second Gear, with a picture of their dog on it.'),
    ][(k - 1) % 4],
  );
}
// the drift game on the living room TV. Whoever is home has something to say when you put the pad down
function game() {
  const p = pals[S().night % pals.length],
    before = Math.max(...(S().tv || [0]));
  G.audio?.tick?.();
  tvgame.done = (best) => {
    if (!p) return;
    const better = Math.max(...best) > before;
    G.sub(
      p.n,
      better
        ? {
            Kenji: 'Nice! That is a new best on our console.',
            Tasha: "Okay, that one doesn't count. Do it again later!",
            Mio: 'You are pretty good at this.',
            Dex: "Man, I can't get anywhere near that.",
          }[p.n]
        : {
            Kenji: 'My turn? One more race.',
            Tasha: 'Leave the pad on the table, I want a go.',
            Mio: 'It is harder than it looks.',
            Dex: 'That game cheats. I am telling you.',
          }[p.n],
      4,
    );
  };
  tvgame.start(G);
}
const HOME = [
    ['Kenji', 'Tasha'],
    ['Tasha', 'Mio'],
    ['Kenji', 'Dex'],
    ['Tasha', 'Kenji', 'Mio'],
  ],
  SPOT = [
    [-0.6, -0.55, Math.PI, -0.78],
    [2.6, -1.9, 2.6, 0],
    [-3.0, 0.2, 1.6, 0],
  ];
function chat(n) {
  const s = S(),
    k = `h${n}`,
    i = (flags[k] = (flags[k] ?? s.night) + 1) % 3,
    q = (text, ...c) => ({ who: n, text, choices: c }),
    late = flags.late;
  if (late && i === 0)
    return said(
      n,
      {
        Kenji: "I'm so tired. I'm going to bed soon.",
        Tasha: 'That was fun tonight! Get some sleep.',
        Mio: "It got too late to drive home, so I'm sleeping on the sofa.",
        Dex: "I'm crashing on your sofa tonight. Hope that's okay!",
      }[n],
    );
  return {
    Kenji: [
      said(n, 'Hey! There is curry in the fridge if you are hungry.'),
      [
        q(
          'Are you going to the lot tonight?',
          { text: 'Yeah, soon', then: said(n, "Great, I'll see you there!") },
          { text: 'I might stay in', then: said(n, 'Okay! Relax a little.') },
        ),
      ],
      said(n, "My mom made too much food again, so there's plenty for everybody."),
    ],
    Tasha: [
      said(n, "Sorry about all the car parts in the hallway. I'll move them. Probably."),
      [
        q(
          "I'm making coffee. Do you want some?",
          { text: 'Yes, please!', then: said(n, 'Coming right up.') },
          { text: "No, I'm good", then: said(n, 'More for me!') },
        ),
      ],
      said(n, 'I love living here. It beats the dorms by a lot.'),
    ],
    Mio: [
      said(n, 'I just stopped by to say hi. Your house is always so fun.'),
      said(n, 'Your car looks good in the carport. I like it.'),
      said(n, 'Do you want to go for a drive later?'),
    ],
    Dex: [
      said(n, "You guys have the best house. Mine's just a dorm room."),
      said(n, 'I brought snacks! They are on the table.'),
      said(n, 'Hoshiya later? I could really go for some cheese rolls.'),
    ],
  }[n][i];
}
// the living room everybody shares, 10 by 7: sofa, low table, the TV with a game console under it, three doors
function living(q) {
  const X = LX,
    hx = 5,
    hz = 3.5,
    H = 2.5,
    wall = [0.46, 0.43, 0.36],
    wood = [0.22, 0.13, 0.07],
    floor = [0.3, 0.19, 0.1],
    box = (x, y, z, w, h, d, c, e) => q.box(X + x, y, z, w, h, d, c, e),
    door = (x, z, side, c) => {
      const w = side ? 0.06 : 0.95,
        d = side ? 0.95 : 0.06;
      box(x, 1.02, z, w, 2.05, d, c);
      box(x + (side ? -Math.sign(x) * 0.02 : 0), 2.08, z, w + 0.04, 0.08, d + (side ? 0.14 : 0), wood);
      box(x - (side ? Math.sign(x) * 0.05 : 0.35), 1.0, z + (side ? 0.35 : -0.05), 0.05, 0.12, 0.05, [0.5, 0.42, 0.1]);
    };
  box(0, -0.03, 0, 10, 0.06, 7, floor);
  for (let i = 0; i < 24; i++)
    box(
      0,
      0.003,
      -3.4 + i * 0.29,
      10,
      0.006,
      0.012,
      floor.map((v) => v * 0.55),
    );
  q.quad([X - hx, H, -hz], [X + hx, H, -hz], [X + hx, H, hz], [X - hx, H, hz], [0.42, 0.4, 0.36]);
  box(0, H / 2, -hz - 0.05, 10, H, 0.1, wall);
  box(0, H / 2, hz + 0.05, 10, H, 0.1, wall);
  box(-hx - 0.05, H / 2, 0, 0.1, H, 7, wall);
  box(hx + 0.05, H / 2, 0, 0.1, H, 7, wall);
  for (const z of [-hz + 0.02, hz - 0.02]) box(0, 0.06, z, 10, 0.12, 0.04, wood);
  for (const x of [-hx + 0.02, hx - 0.02]) box(x, 0.06, 0, 0.04, 0.12, 7, wood);
  door(3.6, hz - 0.03, 0, [0.1, 0.24, 0.2]);
  door(-hx + 0.03, 1.6, 1, [0.36, 0.24, 0.13]);
  door(-hx + 0.03, -1.2, 1, [0.36, 0.24, 0.13]);
  door(hx - 0.03, -0.4, 1, [0.36, 0.24, 0.13]);
  const tag = (text, x, z, r, bg) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.16),
      signMat(
        canvasTex(256, 96, (c, w, h, _tk = 1) => {
          c.fillStyle = bg;
          c.fillRect(0, 0, w, h);
          c.fillStyle = '#fff';
          c.font = '700 48px "Noto Sans JP",sans-serif';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(text, w / 2, h / 2 + 3);

          if (_tk >= 2) {
            c.save();
            c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
            c.strokeStyle = 'rgba(255,255,255,0.18)';
            c.lineWidth = 1.5;
            c.strokeRect(1.5, 1.5, w - 3, h - 3);
            c.strokeStyle = 'rgba(20,16,10,0.18)';
            c.lineWidth = 1;
            c.strokeRect(3.5, 3.5, w - 7, h - 7);
            const _g = c.createLinearGradient(0, 0, 0, h);
            _g.addColorStop(0, 'rgba(255,250,238,0.08)');
            _g.addColorStop(0.5, 'rgba(0,0,0,0)');
            _g.addColorStop(1, 'rgba(30,22,12,0.12)');
            c.fillStyle = _g;
            c.fillRect(0, 0, w, h);
            c.restore();
          }
        }),
        0.6,
      ),
    );
    m.position.set(X + x, 1.62, z);
    m.rotation.y = r;
    W.add(m);
  };
  tag('exit13a', -hx + 0.07, 1.6, Math.PI / 2, '#2c5a50');
  tag('TASHA', -hx + 0.07, -1.2, Math.PI / 2, '#b8541c');
  tag('ken13', hx - 0.07, -0.4, -Math.PI / 2, '#2d62c8');
  // rug, low table with everybody's stuff on it, cushions, the sofa
  box(-1.2, 0.012, 0.35, 3.8, 0.02, 2.9, [0.26, 0.09, 0.07]);
  box(-1.2, 0.024, 0.35, 3.5, 0.01, 2.6, [0.38, 0.3, 0.2]);
  box(-1.2, 0.36, 0.25, 1.5, 0.05, 0.85, [0.28, 0.16, 0.08]);
  for (const x of [-0.65, 0.65]) for (const z of [-0.33, 0.33]) box(-1.2 + x, 0.18, 0.25 + z, 0.07, 0.34, 0.07, wood);
  for (const [x, z, c] of [
    [-1.6, 0.1, [0.62, 0.08, 0.06]],
    [-0.8, 0.35, [0.08, 0.35, 0.15]],
    [-1.0, 0.05, [0.6, 0.58, 0.5]],
  ])
    q.add(new THREE.CylinderGeometry(0.034, 0.034, 0.12, 10), M4.makeTranslation(X + x, 0.445, z), c);
  box(-1.35, 0.4, 0.4, 0.3, 0.03, 0.22, [0.75, 0.6, 0.15]);
  box(-0.62, 0.395, 0.1, 0.21, 0.02, 0.29, [0.1, 0.2, 0.5]);
  const sofa = [0.1, 0.17, 0.2];
  box(-1.2, 0.24, 2.25, 2.7, 0.3, 0.95, sofa);
  box(
    -1.2,
    0.62,
    2.68,
    2.7,
    0.62,
    0.22,
    sofa.map((v) => v * 1.15),
  );
  for (const x of [-1.42, 1.42])
    box(
      -1.2 + x,
      0.4,
      2.28,
      0.2,
      0.52,
      1.0,
      sofa.map((v) => v * 1.1),
    );
  for (const x of [-0.65, 0.65])
    box(
      -1.2 + x,
      0.43,
      2.2,
      1.26,
      0.13,
      0.82,
      sofa.map((v) => v * 1.35),
    );
  box(-2.1, 0.62, 2.45, 0.42, 0.36, 0.14, [0.55, 0.28, 0.06]);
  // TV corner
  box(-1.6, 0.24, -3.12, 2.0, 0.46, 0.55, [0.15, 0.09, 0.055]);
  box(-1.6, 0.84, -3.12, 0.92, 0.72, 0.5, [0.05, 0.05, 0.055]);
  box(-0.85, 0.52, -2.98, 0.34, 0.09, 0.26, [0.03, 0.03, 0.035]);
  box(-0.76, 0.545, -2.845, 0.05, 0.02, 0.01, [0.2, 0.4, 1], 2);
  q.beam([X - 0.85, 0.5, -2.8], [X - 1.0, 0.03, -1.6], 0.015, [0.03, 0.03, 0.03]);
  box(-1.0, 0.05, -1.55, 0.18, 0.05, 0.12, [0.05, 0.05, 0.055]);
  box(-2.35, 0.62, -3.1, 0.12, 0.3, 0.3, [0.3, 0.12, 0.08]);
  {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 0.56),
      signMat(
        canvasTex(256, 192, (c, w, h, _tk = 1) => {
          const g = c.createLinearGradient(0, 0, 0, 100);
          g.addColorStop(0, '#1a1440');
          g.addColorStop(1, '#d0603a');
          c.fillStyle = g;
          c.fillRect(0, 0, w, 100);
          c.fillStyle = '#1d3320';
          c.fillRect(0, 96, w, 96);
          c.fillStyle = '#4a4a52';
          c.beginPath();
          c.moveTo(118, 96);
          c.lineTo(138, 96);
          c.lineTo(230, 192);
          c.lineTo(26, 192);
          c.fill();
          c.fillStyle = '#fff';
          for (let i = 0; i < 4; i++) c.fillRect(126 - i, 104 + i * 24, 3 + i * 2, 10 + i * 3);
          c.fillStyle = '#c8322c';
          c.fillRect(104, 142, 48, 20);
          c.fillStyle = '#111';
          c.fillRect(110, 134, 36, 10);
          c.fillRect(104, 160, 10, 7);
          c.fillRect(142, 160, 10, 7);
          c.fillStyle = '#ffe14d';
          c.font = '900 20px sans-serif';
          c.fillText('LAP 2/3', 10, 24);
          c.fillText('1st', 212, 24);

          if (_tk >= 2) {
            c.save();
            c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
            c.strokeStyle = 'rgba(255,255,255,0.18)';
            c.lineWidth = 1.5;
            c.strokeRect(1.5, 1.5, w - 3, h - 3);
            c.strokeStyle = 'rgba(20,16,10,0.18)';
            c.lineWidth = 1;
            c.strokeRect(3.5, 3.5, w - 7, h - 7);
            const _g = c.createLinearGradient(0, 0, 0, h);
            _g.addColorStop(0, 'rgba(255,250,238,0.08)');
            _g.addColorStop(0.5, 'rgba(0,0,0,0)');
            _g.addColorStop(1, 'rgba(30,22,12,0.12)');
            c.fillStyle = _g;
            c.fillRect(0, 0, w, h);
            c.restore();
          }
        }),
        1.4,
      ),
    );
    m.position.set(X - 1.6, 0.87, -2.865);
    W.add(m);
  }
  // kitchen corner
  box(3.1, 0.43, -3.15, 2.0, 0.86, 0.62, [0.42, 0.4, 0.35]);
  box(3.1, 0.88, -3.15, 2.04, 0.05, 0.66, [0.5, 0.51, 0.52]);
  box(3.6, 0.95, -3.15, 0.52, 0.08, 0.38, [0.45, 0.45, 0.44]);
  q.add(new THREE.CylinderGeometry(0.14, 0.12, 0.14, 14), M4.makeTranslation(X + 3.6, 1.05, -3.15), [0.35, 0.06, 0.05]);
  box(3.1, 1.85, -3.3, 2.0, 0.55, 0.36, [0.4, 0.3, 0.2]);
  for (const x of [2.45, 3.1, 3.75]) box(x, 1.85, -3.11, 0.6, 0.5, 0.02, [0.48, 0.37, 0.25]);
  box(1.75, 0.85, -3.1, 0.68, 1.7, 0.66, [0.58, 0.6, 0.6]);
  box(1.75, 1.18, -2.765, 0.66, 0.02, 0.02, [0.2, 0.2, 0.2]);
  for (const [x, y, c] of [
    [1.62, 1.45, [0.8, 0.7, 0.1]],
    [1.85, 1.4, [0.2, 0.5, 0.8]],
    [1.72, 0.9, [0.8, 0.3, 0.2]],
  ])
    box(x, y, -2.762, 0.12, 0.14, 0.01, c);
  // Tasha's parts, a stack of tyres, a spare bumper on the wall, shoes by the door
  for (let k = 0; k < 3; k++)
    q.add(
      new THREE.TorusGeometry(0.24, 0.09, 8, 18),
      M4.makeRotationX(Math.PI / 2)
        .setPosition(X - 4.4, 0.1 + k * 0.18, -2.9)
        .clone(),
      [0.03, 0.03, 0.032],
    );
  box(-3.6, 0.2, -3.1, 0.6, 0.4, 0.5, [0.38, 0.27, 0.14]);
  box(-3.6, 0.55, -3.12, 0.5, 0.3, 0.42, [0.34, 0.24, 0.12]);
  box(-3.5, 1.95, -3.44, 1.5, 0.26, 0.08, [0.55, 0.2, 0.03]);
  box(-3.5, 1.93, -3.39, 0.9, 0.08, 0.03, [0.03, 0.03, 0.03]);
  box(3.6, 0.01, 3.0, 1.5, 0.05, 0.9, [0.24, 0.235, 0.22]);
  for (const [x, c] of [
    [3.05, [0.6, 0.6, 0.58]],
    [3.35, [0.5, 0.08, 0.06]],
    [3.9, [0.05, 0.05, 0.055]],
    [4.2, [0.1, 0.2, 0.45]],
  ])
    for (const e of [-0.06, 0.06]) box(x + e, 0.08, 3.2, 0.09, 0.08, 0.26, c);
  box(0.9, 1.5, hz - 0.03, 2.2, 1.1, 0.04, [0.02, 0.03, 0.06], 0.4);
  for (const x of [-0.2, 0.9, 2.0]) box(x, 1.5, hz - 0.06, 0.06, 1.2, 0.05, wood);
  for (const y of [0.95, 2.05]) box(0.9, y, hz - 0.06, 2.26, 0.06, 0.05, wood);
  Object.values(VENUES)
    .slice(0, 2)
    .forEach((v, i) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.86), signMat(poster(v), 0.6));
      m.position.set(X + 4.96, 1.55, 1.0 + i * 0.8);
      m.rotation.y = -Math.PI / 2;
      W.add(m);
    });
  L.push(
    { p: [X - 1.0, 2.1, 0.3], c: [1.7, 1.42, 1.0], r: 3.6 },
    { p: [X + 3.0, 2.1, -1.6], c: [1.0, 0.95, 0.8], r: 2.8 },
    { p: [X - 1.6, 1.0, -2.3], c: [0.3, 0.22, 0.26], r: 1.2 },
  );
  q.add(
    new THREE.CylinderGeometry(0.32, 0.32, 0.09, 22),
    M4.makeTranslation(X - 1.0, H - 0.05, 0.3),
    [1, 0.94, 0.8],
    1.7,
  );
  q.add(
    new THREE.CylinderGeometry(0.16, 0.16, 0.06, 16),
    M4.makeTranslation(X + 3.0, H - 0.04, -1.6),
    [1, 0.96, 0.86],
    1.6,
  );
  walls.push(
    [X - 9, X - hx, -9, 9],
    [X + hx, X + 9, -9, 9],
    [X - 9, X + 9, -9, -hz],
    [X - 9, X + 9, hz, 9],
    [X - 2.7, X + 0.3, 1.75, 3.5],
    [X - 1.95, X - 0.45, -0.18, 0.68],
    [X - 2.7, X - 0.6, -3.5, -2.82],
    [X + 1.4, X + 4.15, -3.5, -2.78],
    [X - 5, X - 3.25, -3.5, -2.6],
  );
}
