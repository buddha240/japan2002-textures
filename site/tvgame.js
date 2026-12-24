// The console under the living room TV: a little top-down drift game inside the drift game. Slide for points, lap after lap.
// Nothing runs out and there is nothing to lose: switch it off when you like.
const W = 320,
  H = 240,
  HALF = 17,
  F = 'DotGothic16, monospace';
const TRACKS = [
  {
    name: 'Back Lot',
    pts: [
      [60, 190],
      [250, 190],
      [285, 150],
      [270, 70],
      [215, 45],
      [180, 100],
      [130, 105],
      [105, 50],
      [50, 55],
      [32, 130],
    ],
  },
  {
    name: 'Harbor',
    pts: [
      [45, 195],
      [150, 200],
      [180, 150],
      [235, 145],
      [285, 185],
      [292, 70],
      [245, 42],
      [60, 40],
      [35, 75],
      [130, 95],
      [125, 130],
      [40, 140],
    ],
  },
  {
    name: 'Snake Hill',
    pts: [
      [52, 208],
      [262, 208],
      [296, 182],
      [262, 158],
      [110, 154],
      [78, 130],
      [110, 106],
      [262, 102],
      [296, 72],
      [262, 42],
      [62, 40],
      [26, 70],
      [24, 176],
    ],
  },
];
let G, keys, touch, box, cv, x, marks, car, line, track, chain, lap, total, at, half, t, note, noteT, rivals;
const curve = (P) => {
  const out = [],
    n = P.length;
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [P[(i + n - 1) % n], P[i], P[(i + 1) % n], P[(i + 2) % n]];
    for (let k = 0; k < 12; k++) {
      const s = k / 12;
      out.push(
        [0, 1].map(
          (q) =>
            0.5 *
            (2 * b[q] +
              (c[q] - a[q]) * s +
              (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * s * s +
              (3 * b[q] - a[q] - 3 * c[q] + d[q]) * s * s * s),
        ),
      );
    }
  }
  return out;
};
const scores = () => (G.save.tv ||= [0, 0, 0]);
function load(i) {
  track = i;
  line = curve(TRACKS[i].pts);
  const [a, b] = [line[0], line[1]];
  car = { x: a[0], y: a[1], h: Math.atan2(b[1] - a[1], b[0] - a[0]), vx: 0, vy: 0 };
  chain = lap = total = at = half = 0;
  t = 0;
  note = 'GAS: W or up.  SLIDE: space';
  noteT = 4;
  marks.getContext('2d').clearRect(0, 0, W, H);
}
function build() {
  box = document.createElement('div');
  box.id = 'tvgame';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'The game on the TV');
  box.style.cssText =
    'position:fixed;inset:0;z-index:5;display:flex;flex-direction:column;gap:10px;align-items:center;justify-content:center;background:rgba(5,6,10,.86)';
  cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  cv.style.cssText =
    'width:min(94vw,calc(76vh*4/3));image-rendering:pixelated;border:10px solid #23232a;border-radius:14px;background:#000';
  const row = document.createElement('div');
  row.className = 'row';
  const btn = (text, f) => {
    const b = document.createElement('button');
    b.textContent = text;
    b.className = 'plain';
    b.onclick = () => {
      b.blur();
      f();
    };
    return b;
  };
  row.append(
    btn('Next track', () => load((track + 1) % TRACKS.length)),
    btn('Turn it off', () => tvgame.close()),
  );
  box.append(cv, row);
  x = cv.getContext('2d');
  marks = document.createElement('canvas');
  marks.width = W;
  marks.height = H;
}
// whoever is home has a best lap to chase
const FRIENDS = [
  ['Kenji', 500],
  ['Tasha', 1000],
  ['Mio', 2000],
];
function step(dt) {
  // while you're busy with the pad the game hides the keys from everything else, so these are the real ones
  const K = keys,
    on = (...k) => (k.some((q) => K.has(q)) ? 1 : 0),
    T = touch,
    steer = Math.max(
      -1,
      Math.min(1, on('d', 'ArrowRight') - on('a', 'ArrowLeft') + (T.r || 0) - (T.l || 0) + G.stick[0]),
    ),
    gas = Math.max(on('w', 'ArrowUp'), T.g || 0, G.trig[1]),
    brake = Math.max(on('s', 'ArrowDown'), T.b || 0, G.trig[0]),
    loose = on(' ') || G.btn.a ? 1 : 0;
  t += dt;
  noteT -= dt;
  let fx = Math.cos(car.h),
    fy = Math.sin(car.h),
    fwd = car.vx * fx + car.vy * fy,
    side = -car.vx * fy + car.vy * fx;
  const speed = Math.hypot(car.vx, car.vy);
  car.h += steer * (loose ? 4.2 : 3.0) * Math.min(1, speed / 40) * dt;
  fx = Math.cos(car.h);
  fy = Math.sin(car.h);
  fwd = car.vx * fx + car.vy * fy;
  side = -car.vx * fy + car.vy * fx;
  fwd += (gas * 110 - brake * 140 - fwd * 0.75) * dt;
  fwd = Math.max(-20, fwd);
  side *= Math.exp(-(loose ? 0.9 : 3.2) * dt);
  car.vx = fx * fwd - fy * side;
  car.vy = fy * fwd + fx * side;
  car.x = Math.max(4, Math.min(W - 4, car.x + car.vx * dt));
  car.y = Math.max(4, Math.min(H - 4, car.y + car.vy * dt));
  // where you are round the lap, and whether that is still on the road
  let best = 1e9,
    j = at;
  for (let i = 0; i < line.length; i++) {
    const d = Math.hypot(line[i][0] - car.x, line[i][1] - car.y);
    if (d < best) {
      best = d;
      j = i;
    }
  }
  const off = best > HALF + 2,
    n = line.length;
  if (off) {
    const k = Math.exp(-2.4 * dt);
    car.vx *= k;
    car.vy *= k;
  }
  if (j > n * 0.4 && j < n * 0.6) half = 1;
  if (half && at > n * 0.85 && j < n * 0.15) {
    total += Math.round(chain);
    chain = 0;
    const S = scores(),
      got = total,
      beaten = FRIENDS.filter(([, s]) => got >= s && S[track] < s).map(([who]) => who);
    if (got > S[track]) {
      S[track] = got;
      G.store();
    }
    note = beaten.length ? `You passed ${beaten.at(-1)}'s score!` : `Lap ${++lap}: ${got}`;
    noteT = 3;
    total = 0;
    half = 0;
  }
  at = j;
  const slip = speed > 28 ? Math.abs(Math.atan2(side, Math.abs(fwd))) : 0,
    sliding = slip > 0.22 && !off;
  if (sliding) chain += dt * speed * slip * (2 + Math.min(3, chain / 400));
  else if (chain) {
    if (off) {
      chain = 0;
      note = 'Off the road. Never mind.';
      noteT = 2;
    } else if (slip < 0.1) {
      total += Math.round(chain);
      chain = 0;
    }
  }
  if (slip > 0.22) {
    const m = marks.getContext('2d');
    m.fillStyle = 'rgba(12,12,14,.5)';
    for (const e of [-2.5, 2.5]) m.fillRect(car.x - fx * 4 - fy * e - 1, car.y - fy * 4 + fx * e - 1, 2, 2);
  }
  G.audio?.drive?.({ rpm: 1500 + speed * 45, load: gas, engine: 0.12, v: 0, open: 0, radio: 0.2, inside: 0.6 });
  draw();
}
function draw() {
  x.fillStyle = '#1f4a2b';
  x.fillRect(0, 0, W, H);
  const path = () => {
    x.beginPath();
    line.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
    x.closePath();
  };
  x.lineJoin = 'round';
  x.lineCap = 'butt';
  path();
  x.strokeStyle = '#d8d8d0';
  x.lineWidth = HALF * 2 + 6;
  x.stroke();
  x.strokeStyle = '#b3261e';
  x.setLineDash([7, 7]);
  x.stroke();
  x.setLineDash([]);
  x.strokeStyle = '#4a4b52';
  x.lineWidth = HALF * 2;
  x.stroke();
  x.drawImage(marks, 0, 0);
  const [a, b] = [line[0], line[2]],
    h = Math.atan2(b[1] - a[1], b[0] - a[0]);
  x.save();
  x.translate(a[0], a[1]);
  x.rotate(h);
  for (let i = -HALF; i < HALF; i += 4)
    for (let k = 0; k < 2; k++) {
      x.fillStyle = (Math.floor((i + HALF) / 4) + k) % 2 ? '#eee' : '#111';
      x.fillRect(k * 3 - 3, i, 3, 4);
    }
  x.restore();
  x.save();
  x.translate(car.x, car.y);
  x.rotate(car.h);
  x.fillStyle = 'rgba(0,0,0,.35)';
  x.fillRect(-6, -2, 13, 8);
  x.fillStyle = '#e9e7df';
  x.fillRect(-7, -4, 14, 8);
  x.fillStyle = '#232634';
  x.fillRect(-2, -3, 6, 6);
  x.fillStyle = '#ff3b2a';
  x.fillRect(-7, -4, 2, 2);
  x.fillRect(-7, 2, 2, 2);
  x.fillStyle = '#ffe79a';
  x.fillRect(5, -4, 2, 2);
  x.fillRect(5, 2, 2, 2);
  x.restore();
  const text = (s, px, py, col = '#fff', size = 11, align = 'left') => {
    x.font = `${size}px ${F}`;
    x.textAlign = align;
    x.fillStyle = '#000';
    x.fillText(s, px + 1, py + 1);
    x.fillStyle = col;
    x.fillText(s, px, py);
  };
  const best = scores()[track],
    next = FRIENDS.find(([, s]) => s > best);
  text('横滑り 2  SIDEWAYS 2', 6, 13, '#ffd23a');
  text(TRACKS[track].name, W - 6, 13, '#fff', 11, 'right');
  text(`LAP ${total + Math.round(chain)}`, 6, H - 18);
  text(`BEST ${best}`, 6, H - 6, '#9fd0ff');
  text(next ? `${next[0]} ${next[1]}` : 'Nobody can touch you', W - 6, H - 6, '#ffb4c8', 11, 'right');
  if (chain > 20) text(`+${Math.round(chain)}`, car.x, car.y - 11, '#ffd23a', 12, 'center');
  if (noteT > 0) text(note, W / 2, H / 2, '#fff', 13, 'center');
}
export const tvgame = {
  open: false,
  start(g) {
    G = g;
    if (!box) build();
    document.body.append(box);
    this.open = true;
    G.busy = true;
    keys = G.keys;
    touch = G.touch;
    G.keys.clear();
    G.prompt();
    G.hint('');
    load(track || 0);
    draw();
  },
  step(dt) {
    // B on the pad, or Q, turns it off
    if (G.btn.b || keys.has('q')) return this.close();
    step(Math.min(0.05, dt));
  },
  close() {
    if (!this.open) return;
    this.open = false;
    box.remove();
    G.busy = false;
    keys.clear();
    this.done?.(scores());
  },
  info: () => ({ car: car && { x: car.x, y: car.y, h: car.h }, chain, total, lap, track, line, best: G && scores() }),
};
