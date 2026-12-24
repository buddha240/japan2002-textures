// The travel map: a folded paper map with a pen line that draws itself. Leg 0 is Newark to Narita, leg 1 is Haneda to Misawa.
import { THREE, uni } from './common.js';
import { VENUES } from './places.js';
import { yen } from './save.js';
import { story } from './story.js';
import { WORLD, GRID, ROUTE, JAPAN, CITY } from './mapdata.js';

const ROUTE_ = () => (leg === 3 ? [...ROUTE].reverse() : ROUTE),
  LEGS = [
    {
      secs: 21,
      notes: [
        [0.0, 'Newark. 11 in the morning', -150, 44],
        [0.2, 'still Canada', -40, -26],
        [0.4, 'STILL Canada', -60, -28],
        [0.55, 'Alaska??', -30, 34],
        [0.7, 'crossed the date line. lost a whole day', -150, 52],
        [0.86, 'here be Russia', -96, -20],
        [1.0, 'JAPAN', -46, 48],
      ],
    },
    {
      secs: 9,
      notes: [
        [0.0, 'Haneda. smaller plane', 24, 30],
        [0.5, 'an hour and a bit', 26, 4],
        [1.0, 'Misawa. "look for the dark green car"', -330, -26],
      ],
    },
    null,
    {
      secs: 21,
      notes: [
        [0.0, 'Narita. rice balls in my bag', -60, 48],
        [0.16, 'ate one', 20, 40],
        [0.32, 'ate three', -60, -26],
        [0.46, 'got the day back. do not want it', -110, 50],
        [0.64, 'left foot: brush, do not stomp', -110, -26],
        [0.84, 'still Canada', -20, 44],
        [1.0, 'Newark. exit 13A', -130, 48],
      ],
    },
  ];
const HOME = [659.5, 109.2],
  PINS = [
    ...Object.entries(VENUES).map(([id, v]) => ({ id, ...v })),
    {
      id: 'bay',
      name: 'Daikoku',
      jp: '大黒',
      at: [562, 495],
      km: 700,
      where: 'Out on the bay, past Tokyo',
      note: 'a parking area in the middle of the loops. bring a jacket. bring money',
      lot: 1,
    },
    {
      id: 'docks',
      name: 'The docks',
      jp: '港',
      at: [688, 84],
      where: 'near home',
      note: 'where it starts, every time',
    },
  ];
let pin, off, view, stickT, went;
let t, leg, cv, c, tex, paper, land, seenAt, zoom, ended;
const ease = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));

function sheet(w, h) {
  // creased, stained, read too many times
  const p = document.createElement('canvas');
  p.width = w;
  p.height = h;
  const g = p.getContext('2d');
  g.fillStyle = '#cfc4a4';
  g.fillRect(0, 0, w, h);
  let s = 5;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '70,50,20' : '255,250,225'},${r() * 0.05})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2);
  }
  if (uni.uFine.value > 0.5) {
    // subtle folded road-map creases
    for (const fx of [w * 0.33, w * 0.67]) {
      g.fillStyle = 'rgba(65,48,24,0.09)';
      g.fillRect(fx, 0, 2, h);
      g.fillStyle = 'rgba(255,250,232,0.12)';
      g.fillRect(fx + 2, 0, 1.5, h);
    }
    g.fillStyle = 'rgba(65,48,24,0.08)';
    g.fillRect(0, h * 0.5, w, 2);
    g.fillStyle = 'rgba(255,250,232,0.11)';
    g.fillRect(0, h * 0.5 + 2, w, 1.5);
  }
  for (let i = 0; i < 5; i++) {
    const x = r() * w,
      y = r() * h,
      q = 60 + r() * 160,
      k = g.createRadialGradient(x, y, q * 0.3, x, y, q);
    k.addColorStop(0, 'rgba(120,85,30,.10)');
    k.addColorStop(1, 'rgba(120,85,30,0)');
    g.fillStyle = k;
    g.fillRect(0, 0, w, h);
  }
  g.strokeStyle = 'rgba(110,70,30,.20)';
  g.lineWidth = 5;
  g.beginPath();
  g.ellipse(w * 0.86, h * 0.8, 62, 60, 0.2, 0.3, 6);
  g.stroke(); // somebody's coffee
  const fold = (x0, y0, x1, y1) => {
    const dx = x1 === x0 ? 1 : 0,
      dy = 1 - dx;
    for (const [o, col, l] of [
      [-9, 'rgba(60,45,20,.10)', 14],
      [-1, 'rgba(60,40,15,.28)', 1.5],
      [1.5, 'rgba(255,250,230,.40)', 2],
    ]) {
      g.strokeStyle = col;
      g.lineWidth = l;
      g.beginPath();
      g.moveTo(x0 + o * dx, y0 + o * dy);
      g.lineTo(x1 + o * dx, y1 + o * dy);
      g.stroke();
    }
  };
  for (const k of [0.25, 0.5, 0.75]) fold(w * k, 0, w * k, h);
  fold(0, h * 0.5, w, h * 0.5);
  return p;
}
function pen(p, w, col, dash) {
  c.save();
  c.strokeStyle = col;
  c.lineWidth = w;
  c.lineCap = c.lineJoin = 'round';
  if (dash) c.setLineDash(dash);
  c.beginPath();
  p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y));
  c.stroke();
  c.restore();
}
function word(s, x, y, size, col = '#2d3a78', a = 1, font = 'Caveat, cursive') {
  c.save();
  c.globalAlpha = a;
  c.fillStyle = col;
  c.font = `600 ${size}px ${font}`;
  c.translate(x, y);
  c.rotate(-0.035);
  c.fillText(s, 0, 0);
  c.restore();
}
function dot(x, y, r, col) {
  c.fillStyle = col;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
}

function world(k, view) {
  c.save();
  view();
  c.lineJoin = 'round';
  c.strokeStyle = 'rgba(60,90,120,.20)';
  c.lineWidth = 0.8;
  c.stroke(land.grid);
  c.fillStyle = '#b7ab7f';
  c.fill(land.world);
  c.strokeStyle = 'rgba(70,52,30,.75)';
  c.lineWidth = 1.1;
  c.stroke(land.world);
  for (const [s, x, y, z] of [
    ['P A C I F I C', 380, 420, 26],
    ['CANADA', 690, 190, 17],
    ['ALASKA', 462, 212, 13],
    ['RUSSIA', 215, 90, 17],
    ['U. S. A.', 742, 318, 17],
  ])
    word(s, x, y, z, 'rgba(70,52,30,.55)', 1, '"Noto Sans JP", sans-serif');
  const ROUTE = ROUTE_(),
    f = k * 80,
    n = Math.floor(f),
    pts = ROUTE.slice(0, n + 1);
  if (n < 80) {
    const a = ROUTE[n],
      b = ROUTE[n + 1],
      q = f - n;
    pts.push([a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]);
  }
  pen(pts, 3, 'rgba(190,34,30,.92)');
  for (let i = 0; i <= n; i += 5) dot(...ROUTE[i], i % 80 ? 3.6 : 6, '#b01c1a');
  const [x, y] = pts.at(-1),
    p = pts.at(-2) || pts.at(-1);
  if (k < 1) plane(x, y, Math.atan2(y - p[1], x - p[0]) || (leg === 3 ? 0 : Math.PI), 1);
  notes(leg, k, (q) => ROUTE[Math.round(q * 80)], 24);
  c.restore();
}
function plane(x, y, a, s) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.scale(s, s);
  c.fillStyle = '#26253a';
  c.beginPath();
  c.moveTo(13, 0);
  c.quadraticCurveTo(9, -3, 3, -2.4);
  c.lineTo(-4, -13);
  c.lineTo(-7, -13);
  c.lineTo(-3, -2.2);
  c.lineTo(-9, -1.8);
  c.lineTo(-12, -5.5);
  c.lineTo(-14, -5.5);
  c.lineTo(-12.4, 0);
  c.lineTo(-14, 5.5);
  c.lineTo(-12, 5.5);
  c.lineTo(-9, 1.8);
  c.lineTo(-3, 2.2);
  c.lineTo(-7, 13);
  c.lineTo(-4, 13);
  c.lineTo(3, 2.4);
  c.quadraticCurveTo(9, 3, 13, 0);
  c.fill();
  c.restore();
}
function notes(i, k, where, size) {
  LEGS[i].notes.forEach(([at, s, dx, dy], n) => {
    if (k < at - 0.001) return;
    seenAt[n] ??= t;
    const a = Math.min(1, (t - seenAt[n]) * 2.2),
      [x, y] = where(at);
    word(s.slice(0, Math.ceil(s.length * Math.min(1, (t - seenAt[n]) * 1.4))), x + dx, y + dy, size, '#24306e', a);
  });
}
function japan(k, view) {
  c.save();
  view();
  c.lineJoin = 'round';
  c.fillStyle = '#b7ab7f';
  c.fill(land.japan);
  c.strokeStyle = 'rgba(70,52,30,.8)';
  c.lineWidth = 1.4;
  c.stroke(land.japan);
  const city = (n, s, jp, dx, dy) => {
    const [x, y] = CITY[n];
    dot(x, y, 5, '#26253a');
    word(jp, x + dx, y + dy, 17, '#4a3a22', 1, '"Noto Sans JP", sans-serif');
    if (s) word(s, x + dx, y + dy + 14, 12, '#4a3a22', 1, '"Noto Sans JP", sans-serif');
  };
  city('narita', 'NARITA', '成田', 12, 2);
  city('misawa', 'HOME', '家', 14, 18);
  word('SEA OF JAPAN', 330, 250, 20, 'rgba(70,52,30,.45)', 1, '"Noto Sans JP", sans-serif');
  word('PACIFIC', 740, 330, 20, 'rgba(70,52,30,.45)', 1, '"Noto Sans JP", sans-serif');
  const N = CITY.narita,
    H = CITY.haneda,
    M = CITY.misawa,
    bus = [N, [(N[0] + H[0]) / 2, (N[1] + H[1]) / 2 + 7], H];
  pen(bus, 2.6, 'rgba(36,48,110,.9)', [5, 5]);
  if (leg === 1) {
    const mid = [(H[0] + M[0]) / 2 + 46, (H[1] + M[1]) / 2],
      at = (q) => [
        (1 - q) ** 2 * H[0] + 2 * q * (1 - q) * mid[0] + q * q * M[0],
        (1 - q) ** 2 * H[1] + 2 * q * (1 - q) * mid[1] + q * q * M[1],
      ],
      p = [];
    for (let i = 0; i <= 40; i++) if (i / 40 <= k) p.push(at(i / 40));
    p.push(at(k));
    pen(p, 3.4, 'rgba(190,34,30,.92)');
    for (let i = 0; i <= 10; i++) if (i / 10 <= k) dot(...at(i / 10), i % 10 ? 3.6 : 6, '#b01c1a');
    if (k < 1) {
      const a = at(k),
        b = at(Math.min(1, k + 0.02));
      plane(...a, Math.atan2(b[1] - a[1], b[0] - a[0]), 0.9);
    }
    notes(1, k, at, 25);
  } else word('then a bus. two hours, they said', N[0] + 10, N[1] + 66, 25, '#24306e', ease((t - ended - 1.6) * 1.4));
  c.restore();
}
// where to tonight: every place is a pin, and the pen draws the way there once you pick one
const route = (p) => {
  const [x0, y0] = HOME,
    [x1, y1] = p.at,
    d = Math.hypot(x1 - x0, y1 - y0),
    m = [(x0 + x1) / 2 + ((y1 - y0) / d) * d * -0.1, (y0 + y1) / 2 - ((x1 - x0) / d) * d * -0.1];
  return (q) => [
    (1 - q) ** 2 * x0 + 2 * q * (1 - q) * m[0] + q * q * x1,
    (1 - q) ** 2 * y0 + 2 * q * (1 - q) * m[1] + q * q * y1,
  ];
};
function trip(G) {
  const w = cv.width,
    h = cv.height,
    fit = Math.min(w / 1000, h / 562),
    p = PINS[pin],
    wide = w / h > 1,
    far = Math.hypot(p.at[0] - HOME[0], p.at[1] - HOME[1]),
    k = went ? ease((t - went) / 3.2) : 0,
    tx = went ? HOME[0] + (p.at[0] - HOME[0]) * (0.35 + k * 0.65) : (HOME[0] + p.at[0]) / 2,
    ty = went ? HOME[1] + (p.at[1] - HOME[1]) * (0.35 + k * 0.65) : (HOME[1] + p.at[1]) / 2,
    s = Math.max(0.62, Math.min(2.2, 330 / (far + 90)));
  const e = 1 - Math.exp(-trip.dt * 3.2);
  view ??= [tx, ty, s];
  view = [view[0] + (tx - view[0]) * e, view[1] + (ty - view[1]) * e, view[2] + (s - view[2]) * e];
  c.drawImage(paper, 0, 0, w, h);
  const cx = wide ? w * 0.6 : w / 2,
    cy = wide ? h * 0.5 : h * 0.36,
    z = fit * view[2] * (wide ? 1 : 1.3),
    at = ([x, y]) => [cx + (x - view[0]) * z, cy + (y - view[1]) * z];
  c.save();
  c.translate(cx, cy);
  c.scale(z, z);
  c.translate(-view[0], -view[1]);
  c.lineJoin = 'round';
  c.fillStyle = '#b7ab7f';
  c.fill(land.japan);
  c.strokeStyle = 'rgba(70,52,30,.8)';
  c.lineWidth = 1.4 / view[2];
  c.stroke(land.japan);
  c.restore();
  const R = route(p),
    H = at(HOME),
    line = [];
  for (let i = 0; i <= 30; i++) if (i / 30 <= k) line.push(at(R(i / 30)));
  if (went) {
    line.push(at(R(k)));
    pen(line, 3.6 * fit * 1.4, 'rgba(190,34,30,.92)');
  } else
    pen(
      Array.from({ length: 31 }, (_, i) => at(R(i / 30))),
      2.4 * fit * 1.4,
      'rgba(36,48,110,.55)',
      [7, 8],
    );
  dot(...H, 7 * fit, '#26253a');
  word('home', H[0] + 12 * fit, H[1] - 8 * fit, 24 * fit, '#24306e');
  trip.at = PINS.map((q) => at(q.at));
  PINS.forEach((q, i) => {
    const [x, y] = trip.at[i],
      on = i === pin,
      seen = G.save.seen.includes(q.id) || q.id === 'docks';
    dot(x, y, (on ? 11 + Math.sin(t * 5) * 1.6 : 6.5) * fit, on ? '#b01c1a' : seen ? '#8f3a30' : '#4a4640');
    if (on) {
      c.strokeStyle = 'rgba(176,28,26,.8)';
      c.lineWidth = 2.5 * fit;
      c.beginPath();
      c.arc(x, y, 19 * fit, 0, 7);
      c.stroke();
    }
    if (on || view[2] > 1)
      word(
        q.name,
        x + 15 * fit,
        y + (on ? 30 : 6) * fit,
        (on ? 30 : 20) * fit,
        on ? '#8a1512' : '#3a3428',
        on ? 1 : 0.75,
      );
  });
  if (went) {
    const a = R(k),
      b = R(Math.min(1, k + 0.03)),
      [x, y] = at(a),
      g = Math.atan2(b[1] - a[1], b[0] - a[0]);
    c.save();
    c.translate(x, y);
    c.rotate(g);
    c.scale(fit * 1.3, fit * 1.3);
    c.fillStyle = '#26253a';
    c.beginPath();
    c.roundRect(-13, -6, 26, 12, 4);
    c.fill();
    c.fillStyle = '#cfc4a4';
    c.fillRect(-7, -4.5, 4, 9);
    c.fillRect(3, -4.5, 5, 9);
    c.restore();
  }
  // the note somebody stuck to the corner
  const nw = (wide ? 330 : 440) * fit,
    nh = 262 * fit,
    nx = wide ? w * 0.035 : (w - nw) / 2,
    ny = wide ? h * 0.3 : h - nh - h * 0.15;
  c.save();
  c.translate(nx, ny);
  c.rotate(-0.022);
  c.fillStyle = 'rgba(40,28,10,.28)';
  c.fillRect(6 * fit, 8 * fit, nw, nh);
  c.fillStyle = '#ece4cd';
  c.fillRect(0, 0, nw, nh);
  c.fillStyle = 'rgba(200,180,120,.6)';
  c.fillRect(nw / 2 - 40 * fit, -12 * fit, 80 * fit, 24 * fit);
  const T = (x, y, z2, col, f) => {
    c.font = `${f || '600'} ${z2 * fit}px ${f ? '"Noto Sans JP", sans-serif' : 'Caveat, cursive'}`;
    c.fillStyle = col;
    c.fillText(x, 20 * fit, y * fit, nw - 36 * fit);
  };
  T(p.jp, 44, 19, '#7a2a22', '900');
  T(p.name, 82, 40, '#26253a');
  T(`${p.where}${p.km ? `. ${p.km} km` : ''}`, 110, 22, '#5a5244');
  const words = p.note.split(' '),
    lines = [''];
  c.font = `600 ${24 * fit}px Caveat, cursive`;
  for (const q of words) {
    if (c.measureText(lines.at(-1) + q).width > nw - 44 * fit) lines.push('');
    lines[lines.length - 1] += q + ' ';
  }
  lines.slice(0, 3).forEach((l, i) => T(l, 144 + i * 25, 24, '#24306e'));
  const best = G.save.best[p.id];
  T(
    best
      ? `my best: ${best.toFixed(1)}`
      : p.best
        ? `to beat: ${p.best[0][0]}, ${p.best[0][1]}`
        : p.lot
          ? 'nobody races. everybody looks'
          : p.open
            ? 'a road. nobody is counting'
            : 'ten minutes away',
    226,
    24,
    '#8a1512',
  );
  T(p.km ? `tolls ${yen(toll(p))}` : '', 250, 19, '#5a5244');
  c.restore();
  tex.needsUpdate = true;
}
const toll = (p) => (p.km ? Math.round((p.km * (p.km > 900 ? 5 : 8)) / 100) * 100 : 0);
function choose(d) {
  if (went) return;
  pin = (pin + d + PINS.length) % PINS.length;
  trip.G.audio?.tick();
}
function nearest(dx, dy) {
  if (went) return;
  const a = PINS[pin].at;
  let b = -1,
    m = 1e9;
  PINS.forEach((q, i) => {
    if (i === pin) return;
    const x = q.at[0] - a[0],
      y = q.at[1] - a[1],
      f = x * dx + y * dy,
      s = Math.abs(x * dy - y * dx);
    if (f < 3) return;
    const v = f + s * 1.6;
    if (v < m) {
      m = v;
      b = i;
    }
  });
  if (b >= 0) {
    pin = b;
    trip.G.audio?.tick();
  }
}
function go_(G) {
  if (went || t < 0.8) return;
  const p = PINS[pin],
    S = G.save,
    cost = toll(p);
  went = t;
  if (cost > S.cash) {
    if (cost) G.sub('Dex', "I'll get the tolls. Don't look at me like that. Just drive.");
  } else S.cash -= cost;
  G.store();
  G.audio?.pencil();
  G.prompt();
}
function paintMap() {
  const w = cv.width,
    h = cv.height,
    L = LEGS[leg],
    k = Math.min(1, Math.max(0, (t - 1.6) / (L.secs - 5))),
    fit = Math.min(w / 1000, h / 562);
  c.drawImage(paper, 0, 0, w, h);
  const cam = (x, y, s) => () => {
    c.translate(w / 2, h / 2);
    c.scale(fit * s, fit * s);
    c.translate(-x, -y);
  };
  if (leg === 0) {
    if (k >= 1) ended ??= t;
    const z = ended ? ease((t - ended - 0.9) / 1.5) : 0,
      e = ROUTE[80];
    zoom = z;
    if (z < 0.98) {
      c.globalAlpha = 1 - ease((z - 0.55) / 0.4);
      world(k, cam(500 + (e[0] - 500) * z, 281 + (e[1] - 281) * z, 1.02 + z * z * 5));
      c.globalAlpha = 1;
    }
    if (z > 0.55) {
      c.globalAlpha = ease((z - 0.55) / 0.4);
      japan(0, cam(CITY.narita[0] - 60, CITY.narita[1] - 30, 1.15 + z * 0.35));
      c.globalAlpha = 1;
    }
  } else if (leg === 3) {
    if (k >= 1) ended ??= t;
    world(k, cam(500, 281, 1.02));
  } else {
    const s = Math.min(1.25, 1.02 + t * 0.012);
    japan(ease(k), cam(560, 270, s));
    if (k >= 1) ended ??= t;
  }
  const d = L === LEGS[0] ? 'JUNE 2002' : leg === 3 ? 'AUGUST 2002' : '';
  if (d) {
    c.save();
    c.translate(w * 0.045, h * 0.12);
    c.rotate(-0.06);
    c.strokeStyle = c.fillStyle = 'rgba(160,34,30,.72)';
    c.lineWidth = 3 * fit;
    c.font = `900 ${30 * fit}px "Noto Sans JP", sans-serif`;
    const m = c.measureText(d).width;
    c.strokeRect(-12 * fit, -34 * fit, m + 24 * fit, 46 * fit);
    c.fillText(d, 0, 0);
    c.restore();
  }
  tex.needsUpdate = true;
}

export const map = {
  id: 'map',
  view: [0, 0.01, 0, 0, 0, 0],
  backdrop: true,
  world: new THREE.Scene(),
  inner: new THREE.Scene(),
  closing: false,
  done: false,
  noLean: true,
  items: {},
  skip: true,
  build() {
    cv = document.createElement('canvas');
    c = cv.getContext('2d');
    land = { world: new Path2D(WORLD), grid: new Path2D(GRID), japan: new Path2D(JAPAN) };
    this.fit();
    this.mat = new THREE.ShaderMaterial({
      uniforms: { t: { value: tex }, uTime: uni.uTime },
      depthTest: false,
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader:
        'varying vec2 vU; uniform sampler2D t; uniform float uTime; void main(){ vec2 e = vU - vec2(0.46, 0.56); float l = 0.62 * exp(-dot(e, e) * 2.4) + 0.05; gl_FragColor = vec4(pow(texture2D(t, vU).rgb, vec3(2.2)) * vec3(1.05, 0.93, 0.74) * l * (1.0 + 0.01 * sin(uTime * 9.0)), 1.0); }',
    });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    q.frustumCulled = false;
    this.world.add(q);
  },
  fit() {
    const a = innerWidth / innerHeight,
      h = 720;
    cv.width = Math.round(h * Math.min(2.4, Math.max(0.5, a)));
    cv.height = h;
    paper = sheet(cv.width, h);
    tex?.dispose();
    tex = new THREE.CanvasTexture(cv);
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    if (this.mat) this.mat.uniforms.t.value = tex;
  },
  enter() {
    uni.uMode.value = 1;
  },
  leave() {},
  idle() {},
  start(G, o) {
    t = 0;
    leg = o?.leg || 0;
    this.eLabel = leg === 2 ? 'Go' : 'Skip';
    went = 0;
    view = null;
    off = null;
    stickT = 0;
    trip.G = G;
    if (leg === 2)
      pin = Math.max(
        0,
        PINS.findIndex((q) => q.id === (G.save.last || 'fox')),
      );
    seenAt = [];
    ended = undefined;
    zoom = 0;
    this.closing = this.done = false;
    if (Math.abs(cv.width / cv.height - Math.min(2.4, Math.max(0.5, innerWidth / innerHeight))) > 0.02) this.fit();
    if (leg !== 2) G.prompt('skip', 'Skip');
  },
  tap() {
    if (leg !== 2) return;
    const [x, y] = [trip.G.point[0] * cv.width, trip.G.point[1] * cv.height];
    let b = -1,
      m = cv.height * 0.07;
    trip.at?.forEach((q, i) => {
      const d = Math.hypot(q[0] - x, q[1] - y);
      if (d < m) {
        m = d;
        b = i;
      }
    });
    if (b < 0) return;
    if (b === pin) go_(trip.G);
    else choose(b - pin);
  },
  key(k) {
    if (leg === 2) {
      if (k === 'use' || k === 'Enter' || k === ' ') go_(trip.G);
      else if (k === 'ArrowLeft' || k === 'a') nearest(-1, 0);
      else if (k === 'ArrowRight' || k === 'd') nearest(1, 0);
      else if (k === 'ArrowUp' || k === 'w') nearest(0, -1);
      else if (k === 'ArrowDown' || k === 's') nearest(0, 1);
      else if ((k === 'back' || k === 'Backspace') && !went) {
        this.next = { step: 4 };
        t = Math.max(t, 1);
        went = -1;
      }
      return;
    }
    if (k === 'use' || k === 'back') t = Math.max(t, 1e3);
  },
  frame(G, dt, state) {
    if (state !== 'ride') return;
    t += dt;
    if (leg === 2) {
      trip.dt = dt;
      if (went === -1) {
        this.closing = true;
        off = (off || 0) + dt;
        if (off > 1.2) this.done = true;
        return;
      }
      const [x, y] = G.stick;
      if (Math.hypot(x, y) > 0.55) {
        if (t > stickT) {
          Math.abs(x) > Math.abs(y) ? nearest(Math.sign(x), 0) : nearest(0, Math.sign(y));
          stickT = t + 0.32;
        }
      } else stickT = 0;
      trip(G);
      G.audio?.cabin?.(0.25);
      if (!went && t > 0.8)
        G.prompt(
          'use',
          matchMedia('(pointer: coarse)').matches && !G.padOn ? 'Tap the pin again to go' : 'Drive there',
        );
      if (went) {
        if (t - went > 3.4) this.closing = true;
        if (t - went > 5) {
          const p = PINS[pin];
          this.next = p.id === 'docks' ? { step: 5 } : p.id === 'bay' ? { step: 16 } : { step: 23, o: { route: p.id } };
          this.done = true;
        }
      }
      return;
    }
    if (t > 999) {
      ended ??= t;
      this.closing = true;
    }
    paintMap();
    G.audio?.cabin?.(0.8);
    const hold = leg === 0 ? 6.0 : 3.0;
    if (ended && t - ended > hold - 1.4) this.closing = true;
    if ((ended && t - ended > hold) || t > 1e3 + 1.2) this.done = true;
  },
  end: () => story.end(),
  go(G, to) {
    t = to;
    ended = undefined;
  },
  info: () => ({ t, leg, pin: PINS[pin]?.id }),
};
