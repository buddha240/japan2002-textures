import { stopChat } from './extras.js';
// Ride the bus out and stand by the fence. No car, nothing to do: the others drive and you watch.
// You turn your head after whoever is nearest, the way you would.
import { THREE, Batch, litMat, signMat, canvasTex } from './common.js';
import { VENUES } from './places.js';

let spots, n, look, want, V, road;

export const watch = {
  begin(T, open) {
    // good places to stand are the outsides of the tightest bends, spread out along the road
    const bend = (i) => T.roll[((i % T.N) + T.N) % T.N] || 0,
      from = open ? 70 : 0,
      to = open ? T.N - 50 : T.N,
      all = [];
    for (let i = from; i < to; i++) all.push(i);
    all.sort((a, b) => Math.abs(bend(b)) - Math.abs(bend(a)));
    const got = [];
    for (const i of all) {
      if (got.every((j) => Math.min(Math.abs(i - j), open ? Infinity : T.N - Math.abs(i - j)) > T.N / 7)) got.push(i);
      if (got.length === 4) break;
    }
    road = T;
    spots = got.map((i) => {
      const o = T.at(i),
        side = -Math.sign(bend(i)) || 1,
        // on a pass there is hill or drop right past the rail, so stand just inside it
        p = T.pt(o, side * ((side < 0 ? o.l : o.r) + (open ? -0.3 : 1.4)));
      return { x: p[0], y: p[1] + (open ? 2.6 : 2.1), z: p[2], i };
    });
    n = 0;
    look = null;
    V = new THREE.Vector3();
    want = new THREE.Vector3();
  },
  next() {
    n = (n + 1) % spots.length;
    look = null;
  },
  at: () => spots[n],
  frame(cam, cars, dt, wide, turn) {
    const s = spots[n],
      far = (c) => (c.x - s.x) ** 2 + (c.z - s.z) ** 2,
      c = cars.reduce((a, b) => (far(b) < far(a) ? b : a));
    // too far off to see on a pass: watch the bend they are about to come round
    if (far(c) < 75 ** 2) want.set(c.x, (c.y || 0) + 0.7, c.z);
    else {
      const o = road.at(Math.max(0, s.i - 9));
      want.set(o.x, o.y + 0.7, o.z);
    }
    look ||= want.clone();
    // a head takes a moment to come round
    look.lerp(want, Math.min(1, dt * 5));
    cam.position.set(s.x, s.y, s.z);
    V.copy(look).sub(cam.position);
    const d = V.length();
    cam.up.set(0, 1, 0);
    cam.lookAt(look);
    cam.rotateY(turn);
    // lean in a little when they're a long way off
    cam.fov = Math.max(24, Math.min(58, (2 * Math.atan(9 / Math.max(1, d)) * 180) / Math.PI)) * wide;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    return c;
  },
};

// ---- the ride out. A window seat on the left side, which is the side with everything on it
let pane;
export function busWindow(on) {
  if (!on) return pane?.remove();
  if (!pane) {
    pane = document.createElement('div');
    pane.id = 'buswindow';
    pane.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden';
    const bit = (css) => {
      const d = document.createElement('div');
      d.style.cssText = 'position:absolute;' + css;
      pane.append(d);
    };
    // the window's rubber seal, the sliding pane's bar, the curtain tied back, and the seat in front
    bit('inset:5vh 3vw 17vh;border:6px solid #15131a;border-radius:28px;box-shadow:0 0 0 40vmax #2a2733');
    bit('left:3vw;right:3vw;top:17vh;height:8px;background:#3a3744');
    bit('left:71vw;width:12px;top:17vh;bottom:17vh;background:#3a3744');
    bit('left:2vw;top:5vh;width:6vw;height:66vh;border-radius:0 0 80% 10%;background:#6d2a34');
    bit(
      'right:-4vw;bottom:-6vh;width:30vw;height:42vh;border-radius:30px 30px 0 0;background:#2e4a6b;box-shadow:inset 0 14px 0 #e8e6de',
    );
    // a chrome grab rail on the seat in front, a stop button on the pillar, and the next-stop lamp
    bit('right:2vw;bottom:36vh;width:19vw;height:12px;border-radius:8px;background:linear-gradient(#eef1f4,#7d848c)');
    bit('left:calc(71vw - 9px);top:44vh;width:30px;height:44px;border-radius:7px;background:#d9d4c4');
    bit(
      'left:calc(71vw - 2px);top:calc(44vh + 9px);width:16px;height:16px;border-radius:50%;background:#e2452f;box-shadow:0 0 9px #ff6a4a',
    );
    bit(
      'right:8vw;top:7vh;padding:4px 14px;background:#0b0a0d;border-radius:5px;color:#ffa53a;font:16px DotGothic16,monospace',
    );
    pane.lastChild.textContent = '次は 終点';
  }
  document.getElementById('hud').before(pane);
}

// ---- the stop itself: a post with a round sign, the timetable nobody can read, and a bench
export function busSign(x, z, h = 0) {
  const g = new THREE.Group(),
    q = new Batch(),
    post = [0.34, 0.35, 0.36],
    wood = [0.2, 0.13, 0.08];
  q.box(0, 1.2, 0, 0.08, 2.4, 0.08, post);
  q.box(0, 0.06, 0, 0.5, 0.12, 0.5, [0.2, 0.2, 0.2]);
  q.box(1.35, 0.45, -0.1, 1.5, 0.08, 0.42, wood);
  q.box(1.35, 0.8, -0.32, 1.5, 0.3, 0.06, wood);
  for (const dx of [0.7, 2.0]) q.box(dx, 0.22, -0.1, 0.07, 0.44, 0.36, post);
  g.add(q.mesh(litMat()));
  const face = (w, hh, y, draw) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, hh),
      signMat(canvasTex(128, Math.round((128 * hh) / w), draw), 0.9),
    );
    m.position.set(0, y, 0.06);
    m.material.transparent = true;
    g.add(m);
  };
  face(0.62, 0.62, 2.25, (c) => {
    c.fillStyle = '#e8e4d8';
    c.beginPath();
    c.arc(64, 64, 62, 0, 7);
    c.fill();
    c.fillStyle = '#c8382a';
    c.fillRect(6, 44, 116, 40);
    c.textAlign = 'center';
    c.font = '600 30px sans-serif';
    c.fillStyle = '#fff';
    c.fillText('バス', 64, 75);
    c.font = '600 18px sans-serif';
    c.fillStyle = '#22252e';
    c.fillText('BUS STOP', 64, 108);
  });
  face(0.4, 0.55, 1.45, (c) => {
    c.fillStyle = '#e8e4d8';
    c.fillRect(0, 0, 128, 176);
    c.fillStyle = '#22252e';
    c.fillRect(8, 10, 112, 14);
    for (let y = 36; y < 166; y += 13) for (let i = 0; i < 4; i++) c.fillRect(12 + i * 28, y, 18, 3);
  });
  g.position.set(x, 0, z);
  g.rotation.y = h;
  return g;
}

// where do you want to go?
export function busStop(G, go) {
  stopChat(G, () => stopShop(G, go));
}
function stopShop(G, go) {
  G.shop({
    title: 'バス BUS STOP',
    sub: 'Ride out and watch from the fence. No car needed.',
    wide: 1,
    done: () => {},
    items: () =>
      Object.entries(VENUES).map(([id, v]) => ({
        name: v.name,
        tag: 'No fare',
        small: `${v.where}, ${v.open ? 'mountain road' : 'drift track'}`,
        // the destination board off the front of the bus
        size: [320, 90],
        draw: (x, w, h) => {
          x.fillStyle = '#10130f';
          x.fillRect(0, 0, w, h);
          x.fillStyle = '#ffb43c';
          x.font = '46px DotGothic16, monospace';
          x.textAlign = 'center';
          x.textBaseline = 'middle';
          x.fillText(v.jp, w / 2, h / 2, w - 20);
        },
        act: () => {
          G.closeShop(true);
          go({ step: 23, o: { route: id, bus: 1 } });
        },
      })),
  });
}
