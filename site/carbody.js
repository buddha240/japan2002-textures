// The body of a car, drawn the way a real one is laid out: an outline seen from above, a skirt that hangs from it all the way
// round (nose, corners, doors, tail in one piece, with the wheel arches cut out), a lid for the hood and boot, and a cabin of
// pillars and see-through glass with seats inside. Everything is worked out in metres from the nose. Our own shapes, no badges.
import { uni } from './common.js';
export const GLASS = [0.012, 0.014, 0.019, 0.2],
  BLACK = [0.012, 0.012, 0.013, 0.0],
  TRIM = [0.022, 0.022, 0.024, 0.05],
  CHROME = [0.4, 0.4, 0.42, 0.42],
  RED = [1.0, 0.035, 0.02];
const AMBER = [1, 0.45, 0.05],
  WARM = [1, 0.94, 0.8],
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  mix = (a, b, k) => a + (b - a) * k,
  ease = (a, b, v) => {
    const u = clamp((v - a) / (b - a), 0, 1);
    return u * u * (3 - 2 * u);
  };
// a smooth curve through [x, y] points that never overshoots them
function curve(K) {
  const n = K.length,
    d = [],
    m = [];
  for (let i = 0; i < n - 1; i++) d.push((K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0]));
  for (let i = 0; i < n; i++) {
    const a = d[i - 1] ?? d[0],
      b = d[i] ?? d[n - 2];
    m.push(a * b <= 0 ? 0 : (2 * a * b) / (a + b));
  }
  return (x) => {
    if (x <= K[0][0]) return K[0][1];
    if (x >= K[n - 1][0]) return K[n - 1][1];
    let i = 0;
    while (x > K[i + 1][0]) i++;
    const h = K[i + 1][0] - K[i][0],
      u = (x - K[i][0]) / h,
      a = u * u,
      b = a * u;
    return (
      (2 * b - 3 * a + 1) * K[i][1] +
      (b - 2 * a + u) * h * m[i] +
      (3 * a - 2 * b) * K[i + 1][1] +
      (b - a) * h * m[i + 1]
    );
  };
}
const steps = (a, b, n) => Array.from({ length: n }, (_, i) => mix(a, b, i / n));

export const isBox = (t) => t.H > 1.7;
// what a kind of car is like when its entry doesn't say: how round the corners are, how far the cabin leans in, and so on
const feel = (t) => {
  const box = isBox(t),
    sal = t.saloon || t.taxi || t.patrol;
  return {
    lead: t.nose + (box ? 0.02 : 0.07), // the front edge of the hood
    tail: t.deck - (box ? 0 : 0.015), // the back edge of the boot
    cf: box ? 0.3 : sal || t.flat ? 0.4 : 0.62, // how far back the front corners reach
    cr: box ? 0.16 : sal || t.flat ? 0.3 : 0.44,
    nf: box ? 3.6 : t.flat ? 3.6 : sal ? 3.1 : 2.5, // how square they are
    nr: box ? 4.5 : t.flat ? 3.8 : sal ? 3.3 : 2.8,
    wf: box ? 0.985 : 0.955, // width at the nose, waist, and tail
    wm: box || t.flat ? 1 : 0.978,
    wt: box ? 0.985 : sal || t.flat ? 0.965 : 0.93,
    edge: box ? 0.05 : t.flat ? 0.03 : sal ? 0.05 : 0.085, // how soft the shoulder is
    flare: box || t.flat || t.taxi ? 0.004 : 0.014,
    haunch: box || sal || t.flat ? 0 : 0.018,
    roofw: box ? 0.86 : t.taxi ? 0.76 : sal ? 0.73 : 0.675, // half the roof against half the car
    shelf: box ? 0.02 : t.flat ? 0.05 : 0.06,
    line: 0.62, // where the pressed line runs up the door
    press: box ? 0.006 : 0.011,
    win: box
      ? [
          [0.035, 0.36],
          [0.375, 0.66],
          [0.675, 0.965],
        ]
      : t.estate
        ? [
            [0.05, 0.4],
            [0.425, 0.7],
            [0.72, 0.95],
          ]
        : t.taxi || t.patrol || t.saloon
          ? [
              [0.055, 0.485],
              [0.515, 0.87],
            ]
          : [
              [0.06, 0.66],
              [0.69, 0.845],
            ],
    ...t.d,
  };
};

export function body(t, name, s, P, glass) {
  const D = feel(t),
    hw = t.W / 2,
    L = t.L,
    boxy = isBox(t),
    [, cwF, rfF, , , rrF, dsF] = t.f,
    zz = (f) => (f - 0.5) * L,
    cw = cwF * L,
    rf = rfF * L,
    rr = rrF * L,
    ds = Math.min(dsF * L, L - 0.05),
    [w0, w1] = t.wheels.map((f) => f * L),
    r = t.r,
    R0 = r + (t.taxi || boxy ? 0.055 : 0.042),
    fl = D.flare + (t.poke || 0) * 0.8,
    odd = t.odd ? [...t.odd, 0.05] : P;

  // ---- the lines of the car, by distance from the nose
  const width = curve([
      [0, D.wf * hw],
      [w0, hw * 0.995],
      [(w0 + w1) / 2, D.wm * hw],
      [w1, hw * 0.995],
      [L, D.wt * hw],
    ]),
    shoulder = curve([
      [0, D.lead],
      [w0 * 0.55, mix(D.lead, t.hood, 0.62)],
      [w0 + 0.12, mix(t.hood, t.cowl, 0.32)],
      [Math.max(cw + 0.12, w0 + 0.3), t.belt - 0.004],
      [(w0 + w1) / 2 + 0.2, t.belt],
      [w1, Math.max(t.belt, mix(t.belt, t.deck, 0.5)) + D.haunch],
      [L - 0.05, D.tail - (boxy ? 0 : 0.006)],
      [L, D.tail - (boxy ? 0 : 0.008)],
    ]),
    middle = curve([
      [0, D.lead + 0.006],
      [w0 * 0.55, mix(D.lead, t.hood, 0.72) + 0.012],
      [Math.max(cw * 0.68, w0 * 0.8), mix(t.hood, t.cowl, 0.45) + 0.012],
      [cw, t.cowl + 0.012],
      [Math.max(cw + 0.3, L * 0.5), t.belt + 0.012],
      [Math.max(L * 0.6, Math.min(ds, L - 0.12)), t.deck + (boxy ? 0 : 0.012)],
      [L - 0.05, D.tail + 0.01],
      [L, D.tail + 0.006],
    ]),
    under = (x) => t.sill + (boxy ? 0 : 0.03) * ease(0.5, 0, x) + (t.saloon ? 0.05 : 0.09) * ease(0.55, 0, L - x);

  // ---- the outline from above, walked from the middle of the nose, round the corner, along the side, to the middle of the tail
  const way = [];
  const corner = (a, n, i, N) => {
    const p = (i / N) * Math.PI * 0.5;
    return [Math.sin(p) ** (2 / n), a * (1 - Math.cos(p) ** (2 / n))];
  };
  for (let i = 0; i <= 60; i++) {
    const [x, q] = corner(D.cf, D.nf, i, 60);
    way.push([x * width(q), q]);
  }
  for (let i = 1; i < 80; i++) {
    const q = mix(D.cf, L - D.cr, i / 80);
    way.push([width(q), q]);
  }
  for (let i = 60; i >= 0; i--) {
    const [x, q] = corner(D.cr, D.nr, i, 60);
    way.push([x * width(L - q), L - q]);
  }
  const far = [0];
  for (let i = 1; i < way.length; i++)
    far.push(far[i - 1] + Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]));
  const E = far.at(-1),
    seek = (list, v) => {
      let a = 0,
        b = list.length - 2;
      while (a < b) {
        const k = (a + b + 1) >> 1;
        if (list[k] <= v) a = k;
        else b = k - 1;
      }
      return a;
    },
    plan = (e) => {
      const q = clamp(e, 0, E),
        i = seek(far, q),
        u = (q - far[i]) / Math.max(1e-6, far[i + 1] - far[i]);
      return [mix(way[i][0], way[i + 1][0], u), mix(way[i][1], way[i + 1][1], u)];
    },
    // which way is out
    out = (e) => {
      const a = plan(Math.max(0, e - 0.012)),
        b = plan(Math.min(E, e + 0.012)),
        x = b[1] - a[1],
        z = -(b[0] - a[0]),
        l = Math.hypot(x, z) || 1;
      return e < 0.013 ? [0, -1] : e > E - 0.013 ? [0, 1] : [x / l, z / l];
    },
    longs = way.map((q) => q[1]),
    eOf = (q) => {
      const v = clamp(q, 0, L),
        i = seek(longs, v);
      return far[i] + (far[i + 1] - far[i]) * clamp((v - longs[i]) / Math.max(1e-6, longs[i + 1] - longs[i]), 0, 1);
    };

  // ---- how far in from that outline the skin sits at each height
  const barF = D.lead - (D.bar ?? (boxy ? 0.2 : 0.15)), // top of the front bumper
    barR = t.lamps === 'low' || t.lamps === 'tall' ? 0.56 : D.tail - (D.rbar ?? (t.saloon || t.taxi ? 0.27 : 0.245)),
    lean = D.lean ?? (boxy ? 0.05 : 0.085),
    nose = (y, lo, hi) => {
      const b = clamp(barF, lo + 0.1, hi - 0.05);
      return (
        0.05 * ease(lo + 0.09, lo, y) + 0.02 * ease(b, b + 0.022, y) + lean * clamp((y - b) / (hi - b), 0, 1) ** 1.5
      );
    },
    tailIn = (y, lo, hi) =>
      0.08 * ease(lo + 0.16, lo, y) +
      0.03 * ease(barR, barR + 0.022, y) +
      (D.tuck ?? (boxy ? 0.03 : 0.012)) * clamp((y - barR) / (hi - barR), 0, 1),
    flank = (y, lo, hi) => {
      const q = (y - lo) / (hi - lo);
      return (
        0.05 * ease(0.45, 0, q) ** 1.3 +
        D.press * ease(D.line - 0.05, D.line + 0.05, q) +
        (boxy ? 0.012 : 0.022) * ease(D.line, 1, q)
      );
    };
  const inset = (e, x, y) => {
    const lo = under(x),
      hi = shoulder(x),
      f = ease(D.cf * 1.25, D.cf * 0.12, x),
      b = ease(D.cr * 1.3, D.cr * 0.1, L - x);
    let v = flank(y, lo, hi) * (1 - f) * (1 - b) + (f && nose(y, lo, hi) * f) + (b && tailIn(y, lo, hi) * b);
    for (const w of [w0, w1]) {
      const d = Math.hypot(x - w, y - r);
      if (d < R0 + 0.13) v -= fl * ease(R0 + 0.13, R0 + 0.015, d) + 0.004 * ease(R0 + 0.03, R0 + 0.012, d);
    }
    const c = f > 0.5 ? 0.028 : b > 0.5 ? 0.02 : D.edge, // the shoulder rolls over into the lid
      k = clamp((y - (hi - c)) / c, 0, 1),
      roll = mix(D.edge, f > b ? 0.028 : 0.02, Math.max(f, b));
    v += roll * (1 - Math.sqrt(1 - k * k * 0.9999));
    return v;
  };
  // a point on the skin: e along the outline, y up, o off the surface
  const skin = (e, y, o = 0) => {
    const [x, q] = plan(e),
      n = out(e),
      v = inset(e, q, y) - o;
    return [Math.max(0, x - n[0] * v), y, q - n[1] * v - L / 2];
  };
  const lidY = (x, q, xe) => {
    const u = clamp(x / Math.max(0.05, xe), 0, 1),
      a = shoulder(q),
      b = Math.max(middle(q), a + 0.004);
    let y = mix(b, a, u ** 2.4);
    if (D.bulge && q < cw) y += D.bulge * ease(0.44, 0.36, x) * ease(0.1, 0.5, q) * ease(cw, cw - 0.35, q);
    return y;
  };
  const rim = (q) => skin(eOf(q), shoulder(q))[0];

  const pair = (f) => {
    for (const m of [1, -1])
      f((to, a, b, c, d, col, emi) => {
        const M = (p) => [p[0] * m, p[1], p[2]];
        if (m > 0) to.quad(M(a), M(b), M(c), M(d), col, emi);
        else to.quad(M(d), M(c), M(b), M(a), col, emi);
      }, m);
  };
  const sheet = (G, col, to = s, emi) =>
    pair((quad) => {
      for (let i = 0; i < G.length - 1; i++)
        for (let k = 0; k < G[0].length - 1; k++) {
          const c = typeof col === 'function' ? col(i, k) : col;
          if (c) quad(to, G[i][k], G[i + 1][k], G[i + 1][k + 1], G[i][k + 1], c, emi);
        }
    });

  // ---- the skirt. Two blocks of rows meet at the height of the axles, so the arches cut in without a crack
  const ARC = uni.uFine.value > 1.5 ? 36 : 14, // ultra: rounder arches
    fan = (w) => Array.from({ length: ARC + 1 }, (_, i) => w - Math.cos((i / ARC) * Math.PI) * R0),
    seam = cw + (boxy ? 0.05 : 0.1), // where the front wing ends and the door begins
    e1 = eOf(w0 - R0),
    e2 = eOf(w0 + R0),
    e3 = eOf(w1 - R0),
    e4 = eOf(w1 + R0),
    archY = (q, w) => r + Math.sqrt(Math.max(0, R0 * R0 - (q - w) ** 2)),
    rows = [0, 0.05, 0.13, 0.24, 0.36, 0.48, 0.58, 0.66, 0.74, 0.83, 0.91, 0.955, 0.985, 1],
    upper = (e, y0) => {
      const hi = shoulder(plan(e)[1]);
      return rows.map((k) => skin(e, mix(Math.min(y0, hi - 0.03), hi, k)));
    },
    lower = (e) => {
      const lo = under(plan(e)[1]);
      return [0, 0.2, 0.45, 0.72, 1].map((k) => skin(e, mix(lo, r, k)));
    },
    tint = (list) => (i) => (plan((list[i] + list[i + 1]) / 2)[1] < seam ? odd : P);
  const runs = [
    [...steps(0, e1, 15), e1],
    [
      ...steps(e2, eOf(seam) > e2 + 0.02 ? eOf(seam) : e2 + 0.03, 2),
      ...steps(eOf(seam) > e2 + 0.02 ? eOf(seam) : e2 + 0.03, e3, 11),
      e3,
    ],
    [...steps(e4, E, 15), E],
  ];
  for (const l of runs) {
    sheet(l.map(lower), tint(l));
    sheet(
      l.map((e) => upper(e, r)),
      tint(l),
    );
    // the edge underneath turns in, and stays dark
    sheet(
      l.map((e) => {
        const p = skin(e, under(plan(e)[1]));
        return [[p[0] * 0.72, p[1] + 0.03, p[2] * 0.97], p];
      }),
      BLACK,
    );
  }
  for (const w of [w0, w1]) {
    const l = fan(w).map(eOf);
    sheet(
      l.map((e, i) => upper(e, archY(fan(w)[i], w))),
      tint(l),
    );
    // the arch turns in at its edge, then the dark of the wheel well
    const edge = [];
    for (let i = 0; i <= 4; i++) edge.push([w - R0, mix(under(w - R0), r, i / 5)]);
    fan(w).forEach((q) => edge.push([q, archY(q, w)]));
    for (let i = 4; i >= 0; i--) edge.push([w + R0, mix(under(w + R0), r, i / 5)]);
    const c = w === w0 ? odd : P;
    sheet(
      edge.map(([q, y]) => {
        const p = skin(eOf(q), y);
        return [[p[0] - 0.035, p[1], p[2]], p];
      }),
      [c[0] * 0.5, c[1] * 0.5, c[2] * 0.5, 0.02],
    );
    sheet(
      edge.map(([q, y]) => {
        const p = skin(eOf(q), y);
        return [
          [hw - 0.32, p[1], p[2]],
          [p[0] - 0.034, p[1], p[2]],
        ];
      }),
      BLACK,
    );
    pair((quad) => {
      const z0 = w - R0 - L / 2,
        z1 = w + R0 - L / 2,
        x = hw - 0.31;
      quad(s, [x, t.sill, z0], [x, t.sill, z1], [x, r + R0, z1], [x, r + R0, z0], BLACK);
    });
  }
  s.box(0, t.sill + 0.06, (w0 + w1) / 2 - L / 2, t.W * 0.72, 0.06, w1 - w0, BLACK);

  // ---- the cabin: a loop round its foot, a loop round the roof, and the columns that join them
  const roofTop = (x, q) => {
      const u = (q - rf) / Math.max(0.1, rr - rf) - 0.38;
      return (
        t.H - (u < 0 ? 0.16 : boxy ? 0.05 : 0.09) * u * u - (boxy ? 0.035 : 0.05) * Math.abs(x / (D.roofw * hw)) ** 2.6
      );
    },
    bowF = boxy ? 0.09 : 0.2,
    bowR = boxy ? 0.02 : t.saloon || t.taxi || t.estate || t.flat ? 0.09 : 0.17,
    foot = (q) => rim(q) - D.shelf - (boxy ? 0 : 0.05 * ease(rr, ds, q)),
    wr = D.roofw * hw,
    sA = cw + bowF,
    sC = Math.max(ds - bowR, sA + 0.5),
    tA = rf + bowF * 0.42,
    tC = rr - bowR * 0.3,
    c0 = 0.05,
    cols = [];
  const add = (bx, bs, tx, ts, tag) => cols.push({ b: [bx, bs], t: [tx, ts], tag });
  const wideA = foot(sA) - c0,
    wideC = foot(sC) - c0,
    topA = wr * 0.97 - c0 * 0.7,
    topC = wr * (boxy ? 0.98 : 0.93) - c0 * 0.7;
  for (const u of [0, 0.2, 0.4, 0.6, 0.78, 0.92, 0.965])
    add(wideA * u, cw + bowF * u * u, topA * u, rf + bowF * 0.42 * u * u, u < 0.92 ? 'w' : u < 0.965 ? 'k' : 'a');
  for (const [a, b] of [
    [0.3, 0.03],
    [0.75, 0.25],
  ])
    add(wideA + c0 * a, sA + c0 * b, topA + c0 * 0.7 * a, tA + c0 * b, 'a');
  {
    const q = new Set([0, 1]);
    D.win.forEach(([a, b], i) => {
      for (const k of [a - 0.012, a, mix(a, b, 0.33), mix(a, b, 0.67), b, b + 0.012]) q.add(+k.toFixed(4));
    });
    const Q = [...q].sort((a, b) => a - b);
    Q.forEach((k, i) => {
      const m = (k + (Q[i + 1] ?? 1)) / 2,
        bs = mix(sA + c0, sC - c0, k),
        ts = mix(tA + c0, tC - c0, k),
        inWin = D.win.some(([a, b]) => m > a && m < b),
        near = m > D.win[0][0] - 0.012 && m < D.win.at(-1)[1] + 0.012;
      add(
        foot(bs),
        bs,
        wr * (1 - 0.03 * (1 - ease(0, 0.3, k)) - (boxy ? 0.02 : 0.07) * ease(0.6, 1, k)),
        ts,
        inWin ? 's' : near ? 'k' : 'c',
      );
    });
  }
  for (const [a, b] of [
    [0.75, 0.25],
    [0.3, 0.03],
  ])
    add(wideC + c0 * a, sC - c0 * b, topC + c0 * 0.7 * a, tC - c0 * b, 'c');
  for (const u of [1, 0.9, 0.87, 0.65, 0.42, 0.2, 0])
    add(wideC * u, ds - bowR * u * u, topC * u, rr - bowR * 0.3 * u * u, u > 0.9 ? 'c' : u > 0.87 ? 'k' : 'r');
  const swell = (c) => (c.tag === 'w' ? 0.02 : c.tag === 'r' ? (boxy ? 0.01 : 0.025) : boxy ? 0.02 : 0.03),
    cab = (c, v) => {
      const h = swell(c) * 4 * v * (1 - v) * 0.8,
        x = mix(c.b[0], c.t[0], v),
        q = mix(c.b[1], c.t[1], v),
        k = clamp((q - rf) / (rr - rf), 0, 1),
        side = clamp(c.b[0] / wideA, 0, 1) ** 3;
      return [
        x + h * side,
        mix(lidY(c.b[0], c.b[1], rim(c.b[1])) - 0.004, roofTop(c.t[0], c.t[1]), v) + h * (1 - side) * 0.7,
        q - (1 - side) * h * (k < 0.5 ? 0.8 : -0.8) - L / 2,
      ];
    };
  const VS = [0, 0.035, 0.2, 0.4, 0.6, 0.78, 0.9, 0.925, 1],
    zone = (tag, k) => {
      if (tag === 'a' || tag === 'c') return P;
      if (tag === 'k') return k < 7 ? BLACK : P;
      if (tag === 'w') return k === 0 || k === 6 ? BLACK : k > 6 ? P : 0;
      return k === 0 || k === 6 ? BLACK : k > 6 ? P : 0;
    };
  const G = cols.map((c) => VS.map((v) => cab(c, v)));
  if (!t.open) {
    sheet(G, (i, k) => zone(cols[i].tag, k));
    sheet(
      G,
      (i, k) =>
        zone(cols[i].tag, k)
          ? 0
          : [0, 0, 0, boxy && cols[i].b[1] > mix(sA, sC, 0.36) ? 0.86 : cols[i].tag === 's' ? 0.52 : 0.4],
      glass,
    );
    // the roof, from its edge in to the middle
    sheet(
      cols.map((c) =>
        [1, 0.97, 0.88, 0.7, 0.4, 0].map((k) => [c.t[0] * k, roofTop(c.t[0] * k, c.t[1]), c.t[1] - L / 2]),
      ),
      P,
    );
  } else {
    const F = cols.filter(
        (c) => c.tag === 'w' || (c.tag === 'k' && c.b[1] < sA) || (c.tag === 'a' && c.b[1] < sA + 0.04),
      ),
      A = F.map((c) => VS.map((v) => cab(c, v)));
    sheet(A, (i, k) => (F[i].tag === 'w' && k < 6 && k ? 0 : F[i].tag === 'w' && !k ? BLACK : P));
    sheet(A, (i, k) => (F[i].tag === 'w' && k < 6 && k ? [0, 0, 0, 0.3] : 0), glass);
  }

  // ---- the lid: hood, the shelf under the side glass, boot
  const spots = [...runs[0], ...fan(w0).map(eOf), ...runs[1], ...fan(w1).map(eOf), ...runs[2]].filter(
      (e, i, l) => !i || e > l[i - 1] + 0.004,
    ),
    U = [1, 0.96, 0.88, 0.76, 0.6, 0.4, 0.2, 0];
  {
    const cut = [cw + 0.02, cw + bowF, sC, ds - 0.02].map(eOf),
      list = [...spots, ...cut].sort((a, b) => a - b),
      inner = (q) =>
        q <= cw + 0.02 || q >= ds - 0.02
          ? 0
          : q < sA
            ? wideA * Math.sqrt((q - cw) / bowF) * 0.99
            : q > sC
              ? wideC * Math.sqrt((ds - q) / bowR) * 0.99
              : foot(q) - 0.012,
      rowsL = list.map((e) => {
        const [, q0] = plan(e),
          p = skin(e, shoulder(q0)),
          q = p[2] + L / 2,
          a = inner(q);
        return U.map((u) => {
          const x = Math.max(0, mix(a, p[0], u));
          return [x, u === 1 ? p[1] : lidY(x, q0, p[0]), p[2]];
        });
      });
    sheet(rowsL, (i) => (plan((list[i] + list[i + 1]) / 2)[1] < cw + 0.06 ? odd : P));
  }

  // ---- inside: dash, seats, wheel. Right-hand drive
  {
    const INN = t.inn || [0.035, 0.035, 0.038, 0.02],
      floor = t.sill + 0.09,
      z = (q) => q - L / 2,
      half = foot((sA + sC) / 2) - 0.06,
      seat = mix(rf, rr, boxy ? 0.18 : 0.34) + 0.12,
      sy = floor + 0.2 + (boxy ? 0.25 : 0),
      top = Math.min(t.H - 0.13, sy + 0.86);
    sheet(
      [sA - 0.05, (sA + sC) / 2, sC].map((q) => [
        [foot(q) - 0.03, floor, z(q)],
        [foot(q) - 0.012, shoulder(q) + 0.002, z(q)],
      ]),
      INN,
    );
    s.box(0, floor, z((cw + ds) / 2), half * 2, 0.03, ds - cw - 0.1, BLACK);
    s.box(0, t.cowl - 0.1, z(cw + 0.3), half * 1.98, 0.17, 0.42, TRIM);
    s.box(half * 0.5, t.cowl + 0.005, z(cw + 0.36), 0.32, 0.07, 0.16, TRIM);
    const dx = half * 0.5;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 6.2832,
        b = ((i + 1) / 14) * 6.2832,
        w = (k, q) => [
          dx + Math.cos(k) * q,
          t.cowl - 0.02 + Math.sin(k) * q * 0.9,
          z(cw + 0.62) + Math.sin(k) * q * -0.35,
        ];
      s.quad(w(a, 0.17), w(b, 0.17), w(b, 0.145), w(a, 0.145), TRIM);
    }
    for (const m of [1, -1]) {
      const x = m * dx;
      s.box(x, sy - 0.06, z(seat), 0.46, 0.15, 0.48, INN);
      // the back leans, with shoulders and a headrest
      const at = (dy, w, th) =>
        [
          [-w, -th],
          [w, -th],
          [w, th],
          [-w, th],
        ].map(([a, b]) => [x + a, sy + dy, z(seat + 0.24 + dy * 0.28) + b]);
      const ring = [
        at(0, 0.23, 0.06),
        at(0.35, 0.24, 0.07),
        at(Math.max(0.42, top - sy - 0.27), 0.18, 0.05),
        at(Math.max(0.46, top - sy - 0.23), 0.12, 0.04),
        at(top - sy, 0.11, 0.035),
      ];
      for (let i = 0; i < 4; i++)
        for (let k = 0; k < 4; k++)
          s.quad(ring[i][k], ring[i][(k + 1) % 4], ring[i + 1][(k + 1) % 4], ring[i + 1][k], INN);
      s.quad(...ring[4], INN);
    }
    if (!t.open && ds - seat > 1.1) {
      const bk = Math.min(rr + (t.saloon || t.taxi ? 0.02 : -0.05), ds - 0.4);
      s.box(0, sy - 0.02, z(bk - 0.26), half * 1.8, 0.16, 0.44, INN);
      s.box(0, sy + 0.25, z(bk), half * 1.8, 0.5, 0.14, INN);
      if (!boxy && !t.estate)
        s.box(0, Math.min(t.belt - 0.02, sy + 0.5), z((bk + ds) / 2), half * 1.7, 0.03, ds - bk - 0.12, INN);
    }
    if (!t.open) {
      s.box(0, t.H - 0.16, z(rf + 0.1), 0.2, 0.05, 0.02, TRIM);
      s.box(0, t.H - 0.085, z((rf + rr) / 2 + 0.05), wr * 1.7, 0.012, rr - rf - 0.14, INN);
    } else {
      s.box(0, t.belt + 0.0, z(ds - 0.12), half * 1.75, 0.15, 0.36, TRIM);
      s.box(0, sy + 0.22, z(seat + 0.52), half * 1.7, 0.5, 0.06, BLACK);
      for (const m of [1, -1]) s.box(m * dx, t.belt + 0.14, z(seat + 0.46), 0.3, 0.2, 0.03, TRIM);
    }
    t.spot = [dx, sy, z(seat)];
  }

  // ---- drawing on the skin
  // a patch between two heights, e0 to e1 along the outline. back: measured from the middle of the tail instead of the nose
  const patch = (e0, e1, lo, hi, o, c, { n = 4, to = s, emi, back = 0 } = {}) => {
    // cut fine enough to lie on a curved bumper
    const y = (f, u) => (typeof f === 'function' ? f(u) : f),
      GR = [],
      R = clamp(Math.ceil((y(hi, 0.5) - y(lo, 0.5)) / 0.032), 1, 9);
    n = Math.max(1, Math.min(n, 2), Math.min(16, Math.ceil(Math.abs(e1 - e0) / 0.055)));
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        e = mix(e0, e1, u),
        a = [];
      for (let k = 0; k <= R; k++) a.push(skin(back ? E - e : e, mix(y(lo, u), y(hi, u), k / R), o));
      GR.push(a);
    }
    sheet(GR, c, to, emi);
  };
  const round = (e, y, a, b, o, c, { to = s, emi, back = 0, n = 18 } = {}) =>
    pair((_, m) => {
      const M = (p) => [p[0] * m, p[1], p[2]],
        at = (k, q) =>
          M(skin(back ? E - e - Math.cos(k) * a * q : e + Math.cos(k) * a * q, y + Math.sin(k) * b * q, o));
      for (let i = 0; i < n; i++) {
        const k = (i / n) * 6.2832,
          j = ((i + 1) / n) * 6.2832;
        to.tri(at(0, 0), at(k, 0.55), at(j, 0.55), c, emi);
        to.quad(at(k, 0.55), at(k, 1), at(j, 1), at(j, 0.55), c, emi);
      }
    });
  const ringOn = (e, y, a, b, q, o, c, opt = {}) =>
    pair((quad, m) => {
      const at = (k, h) =>
        skin(opt.back ? E - e - Math.cos(k) * a * h : e + Math.cos(k) * a * h, y + Math.sin(k) * b * h, o);
      for (let i = 0; i < 18; i++) {
        const k = (i / 18) * 6.2832,
          j = ((i + 1) / 18) * 6.2832;
        quad(opt.to || s, at(k, 1), at(j, 1), at(j, q), at(k, q), c, opt.emi);
      }
    });
  const run = (q0, q1, lo, hi, c, o = 0.004, n = 10) => patch(eOf(q0), eOf(q1), lo, hi, o, c, { n });
  const lineUp = (q0, y0, q1, y1, c, w = 0.0035) => {
    const GR = [];
    for (let i = 0; i <= 8; i++) {
      const e = eOf(mix(q0, q1, i / 8)),
        y = mix(y0, y1, i / 8);
      GR.push([skin(e - w, y, 0.0025), skin(e + w, y, 0.0025)]);
    }
    sheet(GR, c);
  };
  const lidAt = (x, q, o = 0.005) => [x, lidY(x, q, rim(q)) + o, q - L / 2];
  const over = (pts, c, w = 0.004, n = 5) => {
    const GR = [];
    for (let i = 0; i < pts.length - 1; i++)
      for (let k = 0; k < n + (i === pts.length - 2 ? 1 : 0); k++) {
        const u = k / n,
          x = mix(pts[i][0], pts[i + 1][0], u),
          q = mix(pts[i][1], pts[i + 1][1], u),
          dx = pts[i + 1][1] - pts[i][1],
          dq = -(pts[i + 1][0] - pts[i][0]),
          l = Math.hypot(dx, dq) || 1;
        GR.push([
          lidAt(Math.max(0, x - (dx / l) * w), q - (dq / l) * w),
          lidAt(Math.max(0, x + (dx / l) * w), q + (dq / l) * w),
        ]);
      }
    sheet(GR, c);
  };
  // the same points by fraction of the length, for stickers and plates
  const side = (f, y, o = 0.004) => skin(eOf(f * L), y, o),
    top = (f, x, o = 0.005) => {
      const q = f * L,
        a = cw + bowF * clamp(x / wideA, 0, 1) ** 2,
        b = rf + bowF * 0.42 * clamp(x / topA, 0, 1) ** 2,
        c = rr - bowR * 0.3 * clamp(x / topC, 0, 1) ** 2,
        d = ds - bowR * clamp(x / wideC, 0, 1) ** 2;
      if (t.open || q < a || q > d) return lidAt(x, clamp(q, 0.03, L - 0.03), o);
      if (q < b || q > c) {
        const v = q < b ? (q - a) / (b - a) : (d - q) / (d - c),
          h = (q < b ? 0.02 : boxy ? 0.01 : 0.025) * 4 * v * (1 - v) * 0.8;
        return [
          x,
          mix(lidY(x, q < b ? a : d, rim(q < b ? a : d)), roofTop(x, q < b ? b : c), v) + h * 1.5 + o,
          q - L / 2,
        ];
      }
      return [x, roofTop(x, q) + o, q - L / 2];
    },
    end = (x, y, back, o) => skin(back ? E - Math.abs(x) : Math.abs(x), y, o),
    arch = t.wheels.map((f) => [f - R0 / L, f + R0 / L]);
  return {
    D,
    E,
    L,
    hw,
    boxy,
    odd,
    zz,
    side,
    top,
    end,
    arch,
    R0,
    skin,
    patch,
    round,
    ringOn,
    run,
    lineUp,
    over,
    lidAt,
    lidY,
    rim,
    pair,
    sheet,
    plan,
    cab,
    cols,
    foot,
    roofTop,
    eOf,
    under,
    shoulder,
    seam,
    barF,
    barR,
    cw,
    rf,
    rr,
    ds,
    w0,
    w1,
    sA,
    sC,
    wr,
    floor: (f) => under(f * L),
  };
}

// ---- everything that goes on it: lamps, grilles, gaps between the panels, handles, mirrors, exhaust, wing
export function dress(t, name, s, b, gl, P, glass, off) {
  const B = body(t, name, s, P, glass),
    {
      D,
      E,
      L,
      hw,
      boxy,
      odd,
      skin,
      patch,
      round,
      ringOn,
      run,
      lineUp,
      over,
      lidAt,
      pair,
      sheet,
      eOf,
      under,
      shoulder,
      seam,
      barF,
      barR,
      cw,
      rf,
      rr,
      ds,
      w0,
      w1,
      R0,
    } = B,
    gap = (c) => [c[0] * 0.22, c[1] * 0.22, c[2] * 0.22, 0.02],
    G1 = gap(P),
    G0 = gap(odd),
    SMOKE = [0.012, 0.012, 0.014, 0.3],
    BOWL = [0.4, 0.41, 0.43, 0.5],
    zl = -L / 2,
    zt = L / 2,
    lead = D.lead,
    lip = under(0),
    look = t.face || { round: 'wide', bar: 'slim', pill: 'pop', square: 'quad', low: 'small', tall: 'van' }[t.lamps],
    chrome = t.taxi || boxy;
  const lit = (e, y, k = 1.5) => {
    pair((_, m) => {
      const p = skin(e, y, 0.05);
      gl.push({ p: [p[0] * m, p[1], p[2]], c: [1.3, 1.15, 0.85], s: k });
    });
  };
  // a headlamp: dark bowl, bright reflector, the bulb, a clear cover edge
  const lamp = (e0, e1, y0, y1, bulbs, o = {}) => {
    const lo = (u) => y0 + (o.lo || 0) * u,
      hi = (u) => y1 + (o.hi || 0) * u;
    patch(
      e0 - 0.008,
      e1 + 0.008,
      (u) => lo(u) - 0.008,
      (u) => hi(u) + 0.008,
      0.002,
      SMOKE,
      { n: 6 },
    );
    patch(e0, e1, lo, hi, 0.005, BOWL, { n: 6 });
    patch(
      e0,
      e1,
      (u) => mix(lo(u), hi(u), 0.08),
      (u) => mix(lo(u), hi(u), 0.92),
      0.0065,
      [0.5, 0.49, 0.45],
      { n: 6, to: b, emi: 0.35 },
    );
    for (const [e, q] of bulbs) {
      const y = mix(lo((e - e0) / (e1 - e0)), hi((e - e0) / (e1 - e0)), 0.5);
      round(e, y, q, Math.min(q, (y1 - y0) * 0.44), 0.009, WARM, { to: b, emi: 1.6 });
      round(e, y, q * 0.6, Math.min(q * 0.6, (y1 - y0) * 0.3), 0.011, WARM, { to: b, emi: 5 });
    }
    lit(bulbs[0][0], (y0 + y1) / 2);
  };
  const turn = (e0, e1, y0, y1, o = {}) => {
    patch(e0 - 0.005, e1 + 0.005, y0 - 0.005, y1 + 0.005, 0.003, SMOKE, { n: 3 });
    patch(e0, e1, y0, y1, 0.006, o.clear ? [0.6, 0.6, 0.58] : AMBER, { n: 3, to: b, emi: o.clear ? 0.4 : 0.8 });
  };
  const hole = (e0, e1, y0, y1, bars = 0, o = {}) => {
    patch(e0, e1, y0, y1, 0.003, BLACK, { n: 6, back: o.back });
    for (let i = 1; i <= bars; i++) {
      const y = mix(y0, typeof y1 === 'function' ? y1(0) : y1, i / (bars + 1));
      patch(e0, e1 - 0.01, y - 0.004, y + 0.004, 0.006, o.c || [0.05, 0.05, 0.054, 0.1], { n: 6, back: o.back });
    }
  };
  let plateY = 0;
  const top = lead - 0.022,
    fh = barF - lip;
  // the front edge of the bumper, and the gap over it
  patch(0, eOf(w0 - R0) - 0.01, barF + 0.004, barF + 0.011, 0.002, G0, { n: 14 });
  if (look === 'slim') {
    // slim lamps out at the corners, a thin slot between
    const y0 = barF + 0.022,
      e = hw * 0.4;
    lamp(
      e,
      hw * 0.93,
      y0,
      top - 0.014,
      [
        [hw * 0.62, 0.05],
        [hw * 0.8, 0.04],
      ],
      { hi: 0.014, lo: 0.012 },
    );
    turn(hw * 0.96, hw * 1.13, y0 + 0.016, top);
    hole(0, e - 0.03, y0 + 0.012, top - 0.024, 1);
    const g0 = lip + fh * 0.2,
      g1 = lip + fh * 0.66;
    hole(0, hw * 0.55, g0, g1, 0);
    patch(0, hw * 0.5, g0 + 0.03, g1 - 0.03, 0.005, [0.16, 0.165, 0.17, 0.25], { n: 4 });
    for (let i = 0; i < 4; i++)
      patch(
        0,
        hw * 0.5,
        mix(g0 + 0.035, g1 - 0.04, i / 3),
        mix(g0 + 0.035, g1 - 0.04, i / 3) + 0.006,
        0.0065,
        [0.05, 0.05, 0.055, 0.1],
        { n: 4 },
      );
    turn(hw * 0.66, hw * 0.86, g0 + fh * 0.12, g0 + fh * 0.36, { clear: 1 });
    plateY = lip + fh * 0.62;
  } else if (look === 'wide') {
    const y0 = barF + 0.018;
    lamp(
      hw * 0.46,
      hw * 0.93,
      y0,
      top - 0.004,
      [
        [hw * 0.66, 0.055],
        [hw * 0.84, 0.045],
      ],
      { hi: 0.012, lo: 0.02 },
    );
    turn(hw * 0.95, hw * 1.1, y0 + 0.022, top - 0.006);
    hole(0, hw * 0.41, y0 + 0.004, top - 0.02, 2);
    const g0 = lip + 0.05,
      g1 = barF - 0.07;
    hole(0, hw * 0.62, g0, (u) => g1 - 0.03 * u * u, 0);
    patch(0, hw * 0.55, g0 + 0.03, g1 - 0.05, 0.005, [0.2, 0.205, 0.21, 0.3], { n: 4 });
    for (let i = 0; i < 5; i++)
      patch(
        0,
        hw * 0.55,
        mix(g0 + 0.035, g1 - 0.06, i / 4),
        mix(g0 + 0.035, g1 - 0.06, i / 4) + 0.005,
        0.0065,
        [0.05, 0.05, 0.055, 0.1],
        { n: 4 },
      );
    hole(hw * 0.7, hw * 0.94, g0 + 0.02, g1 - 0.06, 1);
    plateY = g1 - 0.03;
  } else if (look === 'pop') {
    // lamps that sleep under lids and stand up at night
    const q0 = 0.2,
      q1 = 0.46,
      x0 = hw * 0.48,
      x1 = hw * 0.82,
      Q = [
        [x0, q0],
        [x1, q0 + 0.09],
        [x1, q1 + 0.04],
        [x0, q1],
      ];
    over([...Q, Q[0]], G0, 0.004, 4);
    if (!off) {
      const h = 0.115,
        U = Q.map(([x, q]) => lidAt(x, q, 0.002)),
        T = [lidAt(x0, q0, h), lidAt(x1, q0 + 0.09, h * 0.96), lidAt(x1, q1 + 0.04, 0.004), lidAt(x0, q1, 0.004)];
      pair((quad) => {
        quad(s, T[0], T[1], T[2], T[3], odd);
        quad(s, U[0], T[0], T[3], U[3], odd);
        quad(s, U[1], T[1], T[2], U[2], odd);
        quad(s, U[0], U[1], T[1], T[0], SMOKE);
        const at = (u, v, o) => {
          const a = U[0].map((k, i) => mix(k, U[1][i], u)),
            c = T[0].map((k, i) => mix(k, T[1][i], u));
          return [mix(a[0], c[0], v), mix(a[1], c[1], v), mix(a[2], c[2], v) - o];
        };
        quad(
          b,
          at(0.1, 0.14, 0.004),
          at(0.9, 0.14, 0.004),
          at(0.9, 0.84, 0.004),
          at(0.1, 0.84, 0.004),
          [0.75, 0.72, 0.64],
          1.2,
        );
        quad(b, at(0.28, 0.26, 0.008), at(0.72, 0.26, 0.008), at(0.72, 0.74, 0.008), at(0.28, 0.74, 0.008), WARM, 5);
      });
      for (const m of [1, -1])
        gl.push({ p: [(m * (x0 + x1)) / 2, U[0][1] + h * 0.5, U[0][2] - 0.05], c: [1.3, 1.15, 0.85], s: 1.5 });
    }
    const g0 = lip + 0.05,
      g1 = lip + (lead - lip) * 0.52;
    hole(0, hw * 0.48, g0, (u) => g1 - 0.05 * u ** 3, 0);
    patch(0, hw * 0.4, g0 + 0.03, g1 - 0.05, 0.005, [0.16, 0.165, 0.17, 0.25], { n: 4 });
    round(hw * 0.76, mix(g0, g1, 0.45), 0.085, 0.05, 0.003, BLACK);
    round(hw * 0.76, mix(g0, g1, 0.45), 0.045, 0.036, 0.006, [0.45, 0.45, 0.42], { to: b, emi: 0.3 });
    turn(hw * 0.62, hw * 0.95, g1 + 0.05, g1 + 0.085, { clear: name === 'cv' });
    plateY = g1 - 0.03;
  } else if (look === 'quad' || look === 'small') {
    const y0 = barF + 0.018,
      y1 = top - 0.004,
      small = look === 'small',
      C = t.saloon || t.taxi || chrome ? CHROME : TRIM,
      e = hw * (small ? 0.5 : 0.5);
    lamp(
      e,
      hw * 0.93,
      y0,
      y1,
      small
        ? [[hw * 0.72, 0.06]]
        : [
            [hw * 0.8, 0.052],
            [hw * 0.61, 0.045],
          ],
    );
    turn(hw * 0.955, hw * 1.12, y0 + 0.004, y1 - 0.004, { clear: t.d?.clear });
    hole(0, e - 0.03, y0, y1 - 0.002, 0);
    patch(0, e - 0.025, y1 - 0.012, y1, 0.008, C, { n: 6 });
    patch(0, e - 0.025, y0 - 0.002, y0 + 0.007, 0.008, C, { n: 6 });
    patch(e - 0.04, e - 0.025, y0, y1, 0.008, C, { n: 1 });
    if (!small)
      for (let i = 0; i < 9; i++)
        patch(
          (i + 0.35) * ((e - 0.05) / 9),
          (i + 0.6) * ((e - 0.05) / 9),
          y0 + 0.006,
          y1 - 0.012,
          0.0055,
          t.saloon || t.taxi ? [0.2, 0.2, 0.21, 0.3] : [0.06, 0.06, 0.065, 0.1],
          { n: 1 },
        );
    const g0 = lip + 0.05,
      g1 = lip + fh * 0.56;
    hole(0, hw * 0.6, g0, g1, 1);
    if (!small && !t.taxi) {
      round(hw * 0.78, (g0 + g1) / 2, 0.075, 0.042, 0.003, BLACK);
      round(hw * 0.78, (g0 + g1) / 2, 0.055, 0.033, 0.006, [0.5, 0.48, 0.4], { to: b, emi: 0.35 });
    }
    if (t.taxi) patch(0, eOf(w0 - R0) - 0.02, barF - 0.07, barF - 0.045, 0.012, TRIM, { n: 12 });
    plateY = Math.max(g1 - 0.02, lip + 0.14);
  } else {
    // vans: tall lamps, a bright bar across
    const y1 = lead - 0.03,
      y0 = y1 - (boxy ? 0.17 : 0.12),
      yy = Math.max(y0, barF + 0.02);
    lamp(hw * 0.58, hw * 0.95, yy, y1, [[hw * 0.76, 0.075]]);
    turn(hw * 0.97, hw * 1.1, yy, y1);
    hole(0, hw * 0.54, yy + 0.01, y1 - 0.01, 2, { c: CHROME });
    hole(0, hw * 0.62, lip + 0.06, lip + fh * 0.45, 1);
    round(hw * 0.8, lip + fh * 0.3, 0.06, 0.04, 0.005, [0.5, 0.48, 0.4], { to: b, emi: 0.35 });
    plateY = lip + fh * 0.55;
  }
  // a lip under the nose, deeper on the cars that have had work
  const kit = t.kit || 0,
    lipOut = 0.012 + kit * 0.018;
  {
    const N = 14,
      e9 = eOf(w0 - R0) - 0.01,
      row = [];
    for (let i = 0; i <= N; i++) {
      const e = (e9 * i) / N,
        fade = 1 - ease(0.75, 1, i / N) * 0.7;
      row.push([
        skin(e, lip + 0.05, 0.002),
        skin(e, lip + 0.03, lipOut * fade + 0.04 * fade),
        skin(e, lip + 0.004, lipOut * fade + 0.045 * fade),
        skin(e, lip, -0.05),
      ]);
    }
    sheet(row, kit ? odd : TRIM);
  }
  const plate = t.plate || (t.taxi ? [0.05, 0.35, 0.14] : [0.75, 0.78, 0.72]);
  const board = (y, back, e) => {
    const q = skin(back ? E : 0, y, 0.014)[2];
    b.box(0, y, q + (back ? -0.009 : 0.009), 0.336, 0.171, 0.014, plate, e);
  };
  plateY = Math.max(plateY, lip + 0.1);
  board(plateY, 0, 0.05);
  B.plates = [[plateY, 0]];

  // ---- panel gaps
  const four = t.estate || t.taxi || t.patrol || t.saloon || name === 'tash' || boxy,
    sill = t.sill,
    doorA = Math.max(seam, w0 + R0 + 0.03),
    win = D.win,
    along = (k) => mix(B.sA + 0.05, B.sC - 0.05, k),
    doorB = four ? along((win[0][1] + win[1][0]) / 2) : Math.min(along(win[0][1]) + 0.03, w1 - R0 + 0.02),
    doorC = Math.min(four ? along((win[1][1] + (win[2]?.[0] ?? win[1][1] + 0.04)) / 2) : 0, w1 + 0.1),
    doorLo = sill + 0.095,
    aboveArch = (q) =>
      Math.abs(q - w1) < R0 + 0.02 ? t.r + Math.sqrt(Math.max(0, (R0 + 0.03) ** 2 - (q - w1) ** 2)) : doorLo,
    up = (q) => shoulder(q) - 0.012;
  lineUp(doorA, doorLo, doorA - 0.02, up(doorA), G1);
  lineUp(doorB, Math.max(doorLo, aboveArch(doorB)), doorB, up(doorB), G1);
  if (four) lineUp(doorC, aboveArch(doorC), doorC + 0.02, up(doorC), G1);
  run(
    doorA,
    four && !boxy ? Math.min(doorC, w1 - R0 - 0.02) : Math.min(doorB, w1 - R0 - 0.01),
    doorLo - 0.004,
    doorLo + 0.003,
    G1,
    0.0025,
  );
  // the sill below the doors, stepped out a touch on the kitted cars
  {
    const a = w0 + R0 + 0.001,
      c = w1 - R0 - 0.001,
      o = 0.006 + kit * 0.016;
    run(a, c, sill + 0.002, sill + 0.05, TRIM, o * 0.6 + 0.004, 10);
    if (kit) {
      run(a, c, sill + 0.05, sill + 0.085, P, o, 10);
      sheet(
        [a, mix(a, c, 0.5), c].map((q) => [skin(eOf(q), sill + 0.085, o), skin(eOf(q), sill + 0.11, 0.001)]),
        P,
      );
    }
  }
  if (t.taxi || (t.saloon && !kit))
    run(
      w0 + R0 + 0.02,
      w1 - R0 - 0.02,
      sill + 0.24,
      sill + 0.275,
      t.taxi ? TRIM : [P[0] * 0.6, P[1] * 0.6, P[2] * 0.6, 0.06],
      0.01,
    );
  // handles, fuel flap, side lamps
  for (const q of four && !boxy ? [doorB - 0.21, doorC - 0.22] : [doorB - 0.22]) {
    const y = shoulder(q) - (boxy ? 0.16 : 0.115);
    run(q - 0.008, q + 0.138, y - 0.018, y + 0.018, G1, 0.002, 2);
    run(q, q + 0.13, y - 0.008, y + 0.014, chrome || t.saloon ? CHROME : P, 0.018, 2);
    run(q, q + 0.13, y - 0.013, y - 0.008, BLACK, 0.012, 2);
  }
  if (!boxy) {
    const q = w1 + (t.saloon ? 0.05 : 0.1),
      y = shoulder(q) - 0.13;
    patch(eOf(q), eOf(q + 0.13), y, y + 0.0035, 0.0025, G1);
    patch(eOf(q), eOf(q + 0.13), y + 0.1, y + 0.1035, 0.0025, G1);
    lineUp(q, y, q, y + 0.1, G1, 0.002);
    lineUp(q + 0.13, y, q + 0.13, y + 0.1, G1, 0.002);
  }
  {
    const q = mix(w0 + R0, doorA, 0.4) + 0.02,
      e = eOf(q);
    patch(e, e + 0.05, sill + 0.4, sill + 0.428, 0.006, AMBER, { n: 1, to: b, emi: 0.7 });
  }
  // hood and boot
  if (!boxy) {
    const x9 = (q) => B.rim(q) - 0.045,
      a = 0.09;
    over(
      [
        [0, a - 0.02],
        [x9(0.3) * 0.7, a + 0.02],
        [x9(0.4), 0.3],
        [x9(cw - 0.1), cw - 0.02],
      ],
      G0,
      0.0035,
    );
    if (!t.estate && !t.flat && L - ds > 0.2) {
      const h = L - 0.03;
      over(
        [
          [0, ds + 0.035],
          [B.foot(ds) - 0.02, ds - 0.02],
          [x9(h - 0.1) - 0.02, h - 0.12],
          [x9(h) - 0.02, h - 0.02],
        ],
        G1,
        0.0035,
      );
    }
    // the wipers and the dark slot they park in
    over(
      [
        [0, cw - 0.03],
        [hw * 0.72, cw + 0.05],
      ],
      BLACK,
      0.03,
    );
    s.quad(
      lidAt(-0.05, cw - 0.03, 0.02),
      lidAt(hw * 0.62, cw + 0.05, 0.03),
      lidAt(hw * 0.62, cw + 0.075, 0.03),
      lidAt(-0.05, cw - 0.012, 0.02),
      TRIM,
    );
    s.quad(
      lidAt(-hw * 0.7, cw + 0.05, 0.03).map((v, i) => (i ? v : -hw * 0.7)),
      lidAt(0.0, cw - 0.03, 0.02),
      lidAt(0, cw - 0.012, 0.02),
      lidAt(-hw * 0.7, cw + 0.075, 0.03).map((v, i) => (i ? v : -hw * 0.7)),
      TRIM,
    );
    if (t.vents)
      for (let i = 0; i < 3; i++)
        over(
          [
            [0.2, cw * 0.55 + i * 0.075],
            [0.42, cw * 0.55 + i * 0.075 + 0.02],
          ],
          BLACK,
          0.017,
        );
  }

  // ---- the tail
  const low = under(L),
    R = { back: 1 },
    yt = D.tail - 0.03;
  patch(0, E - eOf(w1 + R0) - 0.01, barR + 0.004, barR + 0.011, 0.002, G1, { n: 14, ...R });
  if (!boxy) patch(0, hw * 0.66, low + 0.002, low + 0.085, 0.004, BLACK, { n: 6, ...R });
  if (!boxy)
    for (const x of [0.2, 0.4]) patch(hw * x, hw * x + 0.012, low - 0.01, low + 0.085, 0.022, TRIM, { n: 1, ...R });
  const C0 = [0.8, 0.28, 0.03],
    C1 = [0.5, 0.5, 0.5],
    red = (e0, e1, y0, y1, emi, o = 0.008) => patch(e0, e1, y0, y1, o, RED, { n: 5, to: b, emi, ...R }),
    shine = (e, y, k) =>
      pair((_, m) => {
        const p = skin(E - e, y, 0.05);
        gl.push({ p: [p[0] * m, p[1], p[2]], c: t.silvia ? [0.42, 0.018, 0.012] : [0.75, 0.03, 0.02], s: k });
      });
  let yp;
  if (t.lamps === 'round') {
    // two rounds a side in a dark panel
    const y = mix(barR, yt, 0.54),
      q = Math.min(0.092, (yt - barR) * 0.42);
    patch(0, hw * 0.99, barR + 0.018, yt - 0.004, 0.003, t.panel ? SMOKE : [P[0] * 0.7, P[1] * 0.7, P[2] * 0.7, 0.05], {
      n: 10,
      ...R,
    });
    for (const [e, k] of [
      [hw * 0.8, 1],
      [hw * 0.53, 0.9],
    ]) {
      ringOn(e, y, q * k * 1.12, q * k * 1.12, 0.8, 0.006, [0.05, 0.05, 0.055, 0.3], R);
      round(e, y, q * k, q * k, 0.009, RED, { to: b, emi: 1.0, ...R });
      ringOn(e, y, q * k * 0.93, q * k * 0.93, 0.62, 0.012, RED, { to: b, emi: 2.1, ...R });
      round(e, y, q * k * 0.34, q * k * 0.34, 0.013, [0.6, 0.12, 0.08], { to: b, emi: 0.5, ...R });
      shine(e, y, 0.5);
    }
    yp = barR - 0.03 - 0.0855;
  } else if (t.lamps === 'bar') {
    // long lamps that wrap round the corner, with a red panel joining them
    const y0 = barR + 0.03,
      y1 = yt - 0.012,
      m = mix(y0, y1, 0.48);
    patch(0, hw * 1.12, y0 - 0.008, y1 + 0.008, 0.003, SMOKE, { n: 12, ...R });
    red(0, hw * 0.4, y0, y1, 0.16);
    red(hw * 0.42, hw * 0.93, m, y1, 0.75);
    red(hw * 0.45, hw * 0.9, m + 0.012, y1 - 0.012, 1.9, 0.011);
    red(hw * 0.42, hw * 0.68, y0, m - 0.006, 0.6);
    patch(hw * 0.7, hw * 0.93, y0, m - 0.006, 0.008, C1, { n: 3, to: b, emi: 0.25, ...R });
    patch(hw * 0.945, hw * 1.1, y0, y1, 0.008, C0, { n: 4, to: b, emi: 0.45, ...R });
    shine(hw * 0.68, mix(m, y1, 0.5), t.silvia ? 0.6 : 0.85);
    yp = barR - 0.03 - 0.0855;
  } else if (t.lamps === 'pill') {
    // rounded lamps behind one dark band
    const y = mix(barR, yt, 0.5),
      h = (yt - barR) * 0.36;
    patch(
      0,
      hw * 1.02,
      (u) => y - h * 1.25 + 0.03 * u ** 4,
      (u) => y + h * 1.25 - 0.03 * u ** 4,
      0.003,
      SMOKE,
      { n: 14, ...R },
    );
    round(hw * 0.66, y, hw * 0.29, h, 0.007, RED, { to: b, emi: 0.7, n: 24, ...R });
    round(hw * 0.74, y, hw * 0.13, h * 0.7, 0.011, RED, { to: b, emi: 2.0, ...R });
    round(hw * 0.5, y, hw * 0.08, h * 0.6, 0.011, C0, { to: b, emi: 0.5, ...R });
    shine(hw * 0.72, y, 0.75);
    yp = barR - 0.02 - 0.0855;
  } else if (t.lamps === 'square') {
    const y0 = barR + 0.034,
      y1 = yt - 0.014,
      e0 = hw * (t.flat ? 0.3 : 0.45),
      m = mix(y0, y1, 0.5);
    patch(e0 - 0.012, hw * 1.08, y0 - 0.01, y1 + 0.01, 0.003, SMOKE, { n: 8, ...R });
    red(e0 + 0.1, hw * 0.92, y0, y1, 0.65);
    red(e0 + 0.115, hw * 0.9, m + 0.008, y1 - 0.01, 1.9, 0.011);
    red(e0 + 0.115, hw * 0.9, y0 + 0.01, m - 0.008, 1.0, 0.011);
    patch(e0, e0 + 0.09, y0, y1, 0.008, C1, { n: 2, to: b, emi: 0.25, ...R });
    patch(hw * 0.935, hw * 1.065, y0, y1, 0.008, C0, { n: 3, to: b, emi: 0.45, ...R });
    if (t.saloon || t.taxi) patch(0, hw * 1.08, y1 + 0.012, y1 + 0.02, 0.007, CHROME, { n: 10, ...R });
    shine(hw * 0.74, mix(y0, y1, 0.6), 0.75);
    yp = t.flat || t.taxi ? barR - 0.02 - 0.0855 : m;
  } else {
    // vans and the little ones: stacked at the corners
    const tall = t.lamps === 'tall',
      a = tall ? 0.64 : 0.6,
      h = tall ? 0.4 : 0.26,
      e0 = hw * 0.86,
      e1 = hw * 1.02;
    patch(e0 - 0.01, e1 + 0.01, a - 0.01, a + h + 0.01, 0.003, SMOKE, { n: 3, ...R });
    red(e0, e1, a + h * 0.45, a + h, 0.8);
    red(e0 + 0.015, e1 - 0.02, a + h * 0.52, a + h * 0.93, 1.8, 0.011);
    patch(e0, e1, a + h * 0.22, a + h * 0.42, 0.008, C0, { n: 3, to: b, emi: 0.45, ...R });
    patch(e0, e1, a, a + h * 0.19, 0.008, C1, { n: 3, to: b, emi: 0.25, ...R });
    shine((e0 + e1) / 2, a + h * 0.72, 0.5);
    yp = 0.72;
    // the tailgate
    patch(hw * 0.79, hw * 0.796, barR + 0.02, D.tail - 0.01, 0.003, G1, { n: 1, ...R });
    patch(0, hw * 0.79, D.tail - 0.05, D.tail - 0.02, 0.012, chrome ? CHROME : P, { n: 6, ...R });
  }
  patch(0, 0.2, yp - 0.1, yp + 0.1, 0.004, BLACK, { n: 2, ...R });
  board(yp, 1, 0.35);
  B.plates.push([yp, 1]);
  if (!t.open) patch(0, 0.11, yt + 0.006, yt + 0.02, 0.006, [0.1, 0.01, 0.01, 0.2], { n: 1, ...R });
  // exhaust
  if (!boxy)
    for (const x of t.pipe ? [hw * 0.55] : name === 'rounds' || name === 'gt' ? [hw * 0.5, hw * 0.63] : [hw * 0.55]) {
      const q = t.pipe ? 0.08 : 0.04,
        n = 16,
        z1 = skin(E - x, low + 0.05)[2] + (t.pipe ? 0.09 : 0.035),
        z0 = z1 - 0.3,
        y = low + 0.02,
        C = (a, k, z) => [x + Math.cos(a) * k, y + Math.sin(a) * k, z];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.2832,
          c = ((i + 1) / n) * 6.2832;
        s.quad(C(a, q, z0), C(c, q, z0), C(c, q * 1.03, z1 - 0.008), C(a, q * 1.03, z1 - 0.008), CHROME);
        s.quad(C(a, q * 1.03, z1 - 0.008), C(c, q * 1.03, z1 - 0.008), C(c, q, z1), C(a, q, z1), CHROME);
        s.quad(
          C(a, q, z1),
          C(c, q, z1),
          C(c, q * 0.84, z1 - 0.004),
          C(a, q * 0.84, z1 - 0.004),
          [0.34, 0.35, 0.38, 0.4],
        );
        s.quad(
          C(a, q * 0.84, z1 - 0.004),
          C(c, q * 0.84, z1 - 0.004),
          C(c, q * 0.8, z1 - 0.12),
          C(a, q * 0.8, z1 - 0.12),
          [0.06, 0.055, 0.05, 0.1],
        );
        s.tri([x, y, z1 - 0.12], C(a, q * 0.8, z1 - 0.12), C(c, q * 0.8, z1 - 0.12), BLACK);
      }
    }

  // ---- mirrors: a rounded shell on a short foot at the front corner of the door glass. Or the small aero ones, or round ones out on the wing
  {
    const f1 = t.mirror === 2,
      aero = t.mirror === 1,
      q = f1 ? cw * 0.72 : B.sA + (boxy ? 0.02 : 0.1),
      y = shoulder(q) + (f1 ? 0.13 : boxy ? 0.2 : 0.075),
      x = B.rim(q) - (f1 ? 0.05 : 0.045),
      rx = f1 ? 0.06 : boxy ? 0.075 : aero ? 0.088 : 0.1,
      ry = f1 ? 0.045 : boxy ? 0.11 : aero ? 0.042 : 0.058,
      cx = x + (f1 ? 0.06 : 0.055) + rx,
      z = q - L / 2,
      N = 16,
      sq = (v) => Math.sign(v) * Math.abs(v) ** 0.72,
      at = (a, k, dz) => [cx + sq(Math.cos(a)) * rx * k, y + sq(Math.sin(a)) * ry * k, z + dz],
      paintIt = t.taxi && !t.patrol ? CHROME : boxy && name !== 'wagon' ? TRIM : P;
    pair((quad) => {
      const shell = [
        [1, 0.055],
        [1.02, 0.03],
        [0.96, -0.01],
        [0.78, -0.045],
        [0.45, -0.068],
        [0.01, -0.074],
      ];
      for (let i = 0; i < N; i++) {
        const a = (i / N) * 6.2832,
          c = ((i + 1) / N) * 6.2832;
        for (let k = 0; k < 5; k++)
          quad(s, at(a, ...shell[k]), at(c, ...shell[k]), at(c, ...shell[k + 1]), at(a, ...shell[k + 1]), paintIt);
        quad(s, at(a, 1, 0.055), at(c, 1, 0.055), at(c, 0.88, 0.05), at(a, 0.88, 0.05), BLACK);
        quad(s, at(a, 0.88, 0.05), at(c, 0.88, 0.05), at(c, 0.01, 0.05), at(a, 0.01, 0.05), [0.1, 0.1, 0.11, 0.6]);
      }
      const h = f1 ? 0.012 : 0.03,
        a0 = [x - 0.03, shoulder(q) - 0.01, z],
        b0 = [cx - rx * 0.5, y - ry * 0.4, z];
      for (const e of [-h, h])
        quad(
          s,
          [a0[0], a0[1], z + e],
          [b0[0], b0[1] - 0.012, z + e],
          [b0[0], b0[1] + 0.02, z + e],
          [a0[0], a0[1] + 0.05, z + e],
          f1 ? BLACK : TRIM,
        );
      quad(
        s,
        [a0[0], a0[1] + 0.05, z - h],
        [b0[0], b0[1] + 0.02, z - h],
        [b0[0], b0[1] + 0.02, z + h],
        [a0[0], a0[1] + 0.05, z + h],
        f1 ? BLACK : TRIM,
      );
    });
  }

  // ---- wing, or a small lip pressed into the boot
  if (t.wing) {
    const w = hw * 0.88,
      big = t.wing > 0.2,
      zc = zt - 0.21,
      y = t.deck + t.wing,
      sec = [
        [-0.15, 0],
        [-0.13, 0.013],
        [-0.06, 0.024],
        [0.03, 0.024],
        [0.13, 0.034],
        [0.135, 0.026],
        [0.03, 0.006],
        [-0.07, -0.004],
      ],
      bend = (x) => (big ? 0 : -0.35 * t.wing * ease(w * 0.8, w, Math.abs(x))),
      X = 15;
    for (let i = 0; i < sec.length; i++) {
      const [a, c] = sec[i],
        [d, e] = sec[(i + 1) % sec.length];
      for (let k = 0; k < X; k++) {
        const x0 = -w + (2 * w * k) / X,
          x1 = x0 + (2 * w) / X,
          sk = t.tiger ? 0.15 * (d - a) : 0;
        s.quad(
          [x0, y + c + bend(x0), zc + a],
          [x1, y + c + bend(x1), zc + a],
          [x1 + (k < X - 1 ? sk : 0), y + e + bend(x1), zc + d],
          [x0 + (k > 0 ? sk : 0), y + e + bend(x0), zc + d],
          t.tiger ? (k % 2 ? [0.012, 0.01, 0.008, 0.05] : [0.75, 0.4, 0.01, 0.08]) : P,
        );
      }
    }
    pair((quad) => {
      const x = hw * (big ? 0.56 : 0.72),
        h = big ? 0.007 : 0.028,
        y0 = t.deck - 0.015,
        A = [
          [-0.12, y0],
          [0.1, y0],
          [0.09, y + 0.005],
          [-0.06, y + 0.005],
        ];
      for (const o of [-h, h]) quad(s, ...A.map(([a, c]) => [x + o, c, zc + a]), big ? TRIM : P);
      for (const [i, j] of [
        [0, 3],
        [1, 2],
      ])
        quad(
          s,
          [x - h, A[i][1], zc + A[i][0]],
          [x + h, A[i][1], zc + A[i][0]],
          [x + h, A[j][1], zc + A[j][0]],
          [x - h, A[j][1], zc + A[j][0]],
          big ? TRIM : P,
        );
      if (big) {
        const F = [
          [-0.18, -0.07],
          [0.16, -0.07],
          [0.17, 0.06],
          [-0.1, 0.07],
          [-0.18, 0.03],
        ];
        for (const o of [0, 0.012])
          for (let i = 1; i < 4; i++) {
            const p = (k) => [w + o, y + F[k][1], zc + F[k][0]];
            quad(s, p(0), p(i), p(i + 1), p(i + 1), P);
          }
      } else
        quad(
          s,
          [w, y + bend(w), zc - 0.14],
          [w, y + bend(w), zc + 0.13],
          [w - 0.02, y0, zc + 0.12],
          [w - 0.02, y0, zc - 0.12],
          P,
        );
    });
  } else if (!boxy && !t.taxi && !t.open && !t.estate && !t.flat && !t.saloon) {
    const row = [];
    for (let i = 0; i <= 8; i++) {
      const e = E - (hw * 0.86 * i) / 8,
        p = skin(e, shoulder(L)),
        h = 0.026 * (1 - ease(0.7, 1, i / 8));
      row.push([
        [p[0], B.lidY(p[0], L - 0.12, hw) + 0.002, p[2] - 0.13],
        [p[0], p[1] + h * 0.55, p[2] - 0.05],
        [p[0], p[1] + h, p[2] + 0.002],
        [p[0], p[1] - 0.01, p[2] + 0.004],
      ]);
    }
    sheet(row, P);
  }
  if (t.saloon || t.taxi) {
    // a bright line under the side glass
    const row = [];
    for (let i = 0; i <= 14; i++) {
      const q = mix(B.sA + 0.02, B.sC - 0.12, i / 14),
        x = B.foot(q),
        y = B.lidY(x, q, B.rim(q));
      row.push([
        [x + 0.022, y + 0.002, q - L / 2],
        [x + 0.004, y + 0.016, q - L / 2],
      ]);
    }
    sheet(row, CHROME);
  }
  if (t.taxi) {
    const z = rf + 0.32 - L / 2,
      y = t.H;
    b.box(0, y + 0.085, z, 0.4, 0.13, 0.15, [1, 0.86, 0.5], 2.6);
    s.box(0, y + 0.01, z, 0.46, 0.03, 0.2, TRIM);
    gl.push({ p: [0, y + 0.09, z], c: [0.5, 0.4, 0.2], s: 1.4 });
  }
  if (name === 'wagon') {
    // curtains in the back windows
    const c = [0.13, 0.1, 0.08];
    B.cols.forEach((q, i) => {
      if (q.tag !== 's' || q.b[1] < mix(B.sA, B.sC, 0.4)) return;
      const nx = B.cols[i + 1];
      pair((quad) => {
        const at = (k, v, d) => {
          const p = B.cab(k, v);
          return [p[0] - 0.03 - d, p[1], p[2]];
        };
        for (let j = 0; j < 4; j++) {
          const m = (u) => ({
            b: [mix(q.b[0], nx.b[0], u), mix(q.b[1], nx.b[1], u)],
            t: [mix(q.t[0], nx.t[0], u), mix(q.t[1], nx.t[1], u)],
            tag: 's',
          });
          quad(
            b,
            at(m(j / 4), 0.04, (j % 2) * 0.02),
            at(m((j + 1) / 4), 0.04, ((j + 1) % 2) * 0.02),
            at(m((j + 1) / 4), 0.9, ((j + 1) % 2) * 0.02),
            at(m(j / 4), 0.9, (j % 2) * 0.02),
            c,
          );
        }
      });
    });
  }
  return B;
}

// The cab of a truck: upright, rounded at the corners, with the front wheel cut into its side. Sizes in metres; z runs back from the nose
export function cabin(s, glass, P, o) {
  const {
      w,
      z0,
      z1,
      y0,
      belt,
      top,
      lean = 0.12,
      tuck = 0.05,
      round = 0.16,
      wheel,
      r = 0.27,
      gap = 0.05,
      half = 0.62,
      post = 0.07,
    } = o,
    R0 = r + gap,
    col = [];
  const N = 7;
  for (const u of [0, 0.25, 0.5, 0.75, 1]) col.push([(w - round) * u, 0, 0]);
  for (let i = 1; i <= N; i++) {
    const a = (i / N) * Math.PI * 0.5;
    col.push([w - round + Math.sin(a) * round, round * (1 - Math.cos(a)), 1]);
  }
  const len = z1 - z0,
    cut = new Set([round + 0.02, round + post, half * len, half * len + 0.05, len - post - 0.03, len - 0.05]);
  if (wheel !== undefined) for (let i = 0; i <= 14; i++) cut.add(wheel - z0 - Math.cos((i / 14) * Math.PI) * R0);
  for (const q of [...cut].filter((q) => q > round + 0.01 && q < len - 0.02).sort((a, b) => a - b)) col.push([w, q, 2]);
  col.push([w, len - 0.03, 2], [w - 0.03, len, 3], [w * 0.75, len, 3], [w * 0.7, len, 3], [0, len, 3]);
  const at = ([x, q, k], y) => {
    const u = Math.min(1, Math.max(0, (y - belt) / (top - belt))),
      low = Math.min(1, Math.max(0, (belt - y) / (belt - y0))),
      f = 1 - Math.min(1, q / (len * 0.9)),
      bow = k < 2 ? 0.05 * (x / w) ** 2 : 0;
    return [
      x * (1 - (tuck / w) * u - 0.012 * low),
      y,
      z0 + q + lean * u * f + bow * (q < round ? 1 - q / round : 0) + 0.03 * low * f,
    ];
  };
  const sheet = (G, c, to = s) => {
    for (const m of [1, -1])
      for (let i = 0; i < G.length - 1; i++)
        for (let k = 0; k < G[0].length - 1; k++) {
          const v = typeof c === 'function' ? c(i, k) : c;
          if (!v) continue;
          const Q = [G[i][k], G[i + 1][k], G[i + 1][k + 1], G[i][k + 1]].map((p) => [p[0] * m, p[1], p[2]]);
          to.quad(...(m > 0 ? Q : Q.reverse()), v);
        }
  };
  const arch = (c) => {
    const d = c[2] === 2 && wheel !== undefined ? c[1] - (wheel - z0) : 9;
    return Math.abs(d) <= R0 + 1e-6 ? r + Math.sqrt(Math.max(0, R0 * R0 - d * d)) : r;
  };
  const inArch = (i) => {
    const q = (col[i][1] + col[i + 1][1]) / 2 + z0;
    return wheel !== undefined && col[i][2] === 2 && col[i + 1][2] === 2 && Math.abs(q - wheel) < R0;
  };
  if (y0 < r)
    sheet(
      col.map((c) => [0, 0.5, 1].map((k) => at(c, mix(y0, r, k)))),
      (i) => (inArch(i) ? 0 : P),
    );
  sheet(
    col.map((c) => [0, 0.2, 0.45, 0.75, 1].map((k) => at(c, mix(Math.max(y0, arch(c)), belt, k)))),
    P,
  );
  const V = [0, 0.05, 0.3, 0.6, 0.86, 0.9, 0.96, 1],
    see = (i) => {
      const m = (col[i][1] + col[i + 1][1]) / 2,
        k = col[i + 1][2];
      if (k === 0) return 1;
      if (k === 1) return 0;
      if (k === 2 && col[i][2] === 2)
        return (m > round + post && m < half * len) || (m > half * len + 0.05 && m < len - post - 0.03 && half < 0.9);
      return k === 3 && col[i][0] <= w * 0.72;
    },
    G = col.map((c) => V.map((v) => at(c, mix(belt, top, v))));
  sheet(G, (i, k) => (see(i) && k < 5 ? (k === 0 || k === 4 ? BLACK : 0) : P));
  sheet(G, (i, k) => (see(i) && k > 0 && k < 4 ? [0, 0, 0, 0.5] : 0), glass);
  // the roof rolls over from the top edge
  sheet(
    col.map((c) => {
      const p = at(c, top),
        zc = (z0 + z1) / 2 + lean * 0.4;
      return [
        [1, 0],
        [0.985, 0.03],
        [0.95, 0.055],
        [0.85, 0.075],
        [0.5, 0.09],
        [0, 0.095],
      ].map(([k, h]) => [p[0] * k, top + h, mix(zc, p[2], k)]);
    }),
    P,
  );
  // wheel well, floor, seats, wheel
  if (wheel !== undefined)
    for (const m of [1, -1])
      for (let i = 0; i < 14; i++) {
        const p = (k, x) => {
          const a = (k / 14) * Math.PI;
          return [m * x, r + Math.sin(a) * R0, wheel - Math.cos(a) * R0];
        };
        s.quad(p(i, w - 0.004), p(i + 1, w - 0.004), p(i + 1, w - 0.3), p(i, w - 0.3), BLACK);
        s.quad(p(i, w - 0.3), p(i + 1, w - 0.3), [m * (w - 0.3), y0, wheel], [m * (w - 0.3), y0, wheel], BLACK);
      }
  s.box(0, Math.max(y0 + 0.05, r + R0 - 0.03), (z0 + z1) / 2 + 0.05, w * 1.9, 0.04, len - 0.2, BLACK);
  s.box(0, belt - 0.08, z0 + 0.3, w * 1.86, 0.14, 0.34, TRIM);
  for (const m of [1, -1]) {
    s.box(m * w * 0.48, belt - 0.12, z1 - 0.38, w * 0.62, 0.14, 0.44, [0.05, 0.05, 0.055, 0.02]);
    s.box(m * w * 0.48, belt + 0.16, z1 - 0.17, w * 0.58, 0.5, 0.1, [0.05, 0.05, 0.055, 0.02]);
    s.box(m * w * 0.48, belt + 0.5, z1 - 0.17, w * 0.3, 0.14, 0.07, [0.05, 0.05, 0.055, 0.02]);
  }
  return at;
}
