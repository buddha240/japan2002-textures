import { uni } from './common.js';
// A folded paper map in the glovebox. It starts nearly blank and you draw it by driving: nothing to finish, nothing counted
import { makeRoad } from './trip.js';
import { ROUTES, routeLen, routeSpec } from './routes.js';
import { VENUES } from './places.js';
import { BIN, LOOP } from './mapnotes.js';
const W = 900,
  H = 900,
  CX = 450,
  CY = 460,
  RL = 112, // the loop
  K = 0.019, // pixels to a metre going out from it
  TAU = Math.PI * 2,
  JP = '"Noto Sans JP","Hiragino Sans","Yu Gothic",sans-serif',
  PEN = 'Kalam,"Comic Sans MS","Segoe Print",cursive';
// the exits, clockwise from the north, as the signs on the loop have them
const EXITS = [
  ['cedar'],
  ['hawk'],
  ['crow'],
  ['tsuki'],
  ['rainbow'],
  ['fox'],
  ['bay', '大黒', 'Daikoku'],
  ['docks', '港', 'The docks'],
  ['town', '繁華街', 'Downtown'],
  ['west'],
  ['far'],
  ['purple'],
];
// a ring road is never a true circle: squared off at the corners, a little wider than it is tall, and uneven
const bend = (a) =>
    RL *
    ((0.95 + 0.028 * Math.sin(a * 3 + 1) + 0.018 * Math.sin(a * 5)) / (Math.sin(a) ** 4 + Math.cos(a) ** 4) ** 0.25 -
      1),
  angleOf = (i) => ((i + 0.5) / 12) * TAU,
  onLoop = (a, r = RL) => [CX + Math.sin(a) * (r + bend(a)), CY - Math.cos(a) * (r + bend(a))];
// where each road goes on paper, from just off its exit to the track. None runs straight into the ring: like
// real ones they peel off it, run along for a bit and turn
const COURSE = {
  cedar: [
    [492, 300],
    [545, 270],
    [548, 215],
    [522, 182],
  ],
  hawk: [
    [590, 362],
    [612, 310],
    [672, 298],
    [668, 232],
  ],
  crow: [
    [598, 440],
    [622, 402],
    [668, 386],
  ],
  tsuki: [
    [605, 522],
    [665, 512],
    [722, 556],
    [795, 548],
  ],
  rainbow: [
    [590, 572],
    [612, 615],
    [662, 612],
    [672, 648],
  ],
  fox: [
    [508, 612],
    [486, 660],
    [498, 702],
    [538, 746],
  ],
  west: [
    [302, 432],
    [272, 390],
    [192, 402],
    [100, 374],
  ],
  far: [
    [338, 328],
    [284, 320],
    [252, 252],
    [170, 180],
  ],
  purple: [
    [406, 304],
    [354, 278],
    [358, 222],
    [378, 196],
  ],
};
// a smooth line through those points, as a list you can ask "how far along?"
function course(pts) {
  const out = [{ x: pts[0][0], y: pts[0][1], s: 0 }];
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1] || pts[i], pts[i], pts[i + 1], pts[i + 2] || pts[i + 1]];
    for (let k = 1; k <= 12; k++) {
      const t = k / 12,
        [x, y] = [0, 1].map(
          (n) =>
            0.5 *
            (2 * p1[n] +
              (p2[n] - p0[n]) * t +
              (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * t * t +
              (3 * p1[n] - p0[n] - 3 * p2[n] + p3[n]) * t * t * t),
        ),
        was = out.at(-1);
      out.push({ x, y, s: was.s + Math.hypot(x - was.x, y - was.y) });
    }
  }
  return {
    len: out.at(-1).s,
    // the point d pixels along, and which way the line is heading there
    at(d) {
      let i = 1;
      while (i < out.length - 1 && out[i].s < d) i++;
      const a = out[i - 1],
        b = out[i],
        n = b.s - a.s || 1,
        t = (d - a.s) / n;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dx: (b.x - a.x) / n, dy: (b.y - a.y) / n };
    },
  };
}
// a short link drawn with a bend in it, not ruled
const curve = (a, b, bow) => {
  const m = [(a[0] + b[0]) / 2 - (b[1] - a[1]) * bow, (a[1] + b[1]) / 2 + (b[0] - a[0]) * bow];
  return Array.from({ length: 13 }, (_, k) => {
    const t = k / 12;
    return [0, 1].map((n) => (1 - t) ** 2 * a[n] + 2 * t * (1 - t) * m[n] + t * t * b[n]);
  });
};
// where a road parts into its two slip roads, this far out from the ring
const SPLIT = 26,
  split = (i) => {
    const p = onLoop(angleOf(i)),
      next = COURSE[EXITS[i][0]]?.[0] || onLoop(angleOf(i), RL + 60),
      d = Math.hypot(next[0] - p[0], next[1] - p[1]);
    return [0, 1].map((n) => p[n] + ((next[n] - p[n]) / d) * SPLIT);
  };
const roads = new Map();
// a real road laid along its course, with its own wiggles kept
function shape(id) {
  if (roads.has(id)) return roads.get(id);
  const i = EXITS.findIndex((e) => e[0] === id),
    R = ROUTES[id],
    len = routeLen(id),
    q = makeRoad(R.seed, len, 'track', routeSpec(id)),
    path = course([split(i), ...COURSE[id]]),
    end = q.at(len),
    k = Math.min(K, 300 / len),
    place = (p) => {
      const f = p.z / end.z,
        c = path.at(f * path.len),
        over = (p.x - end.x * f) * k * 0.45;
      return [c.x - c.dy * over, c.y + c.dx * over];
    },
    spurs = R.side.map((v, n) => {
      const o = v[4],
        sq = makeRoad(v[3] ?? R.seed + 100 + n, o.len, v[2], {
          zones: [{ a: 0, b: 1e9, k: o.zones[0][0] }],
          spur: 1,
        }),
        from = q.at(v[0]),
        side = n % 2 ? -1 : 1, // which way it leaves, on paper
        turn = from.h + side * 1.25,
        cos = Math.cos(turn),
        sin = Math.sin(turn);
      return {
        kind: v[2],
        o,
        len: o.len,
        at: (d) => {
          const p = sq.at(d);
          return place({ x: from.x + p.x * cos - p.z * sin, z: from.z + p.x * sin + p.z * cos });
        },
      };
    }),
    road = { len, spurs, at: (d) => place(q.at(d)) };
  roads.set(id, road);
  return road;
}
export function drawMap(cv, S) {
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d'),
    M = S.map || {},
    seen = (key) => new Set(M[key] || []),
    ink = '#3b342c';
  let r = 7;
  const rand = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  // the paper: cream, speckled, creased where it folds
  c.fillStyle = '#e9dfc4';
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = `rgba(110,90,55,${rand() * 0.12})`;
    c.fillRect(rand() * W, rand() * H, 2, 2);
  }
  for (const x of [W / 3, (W * 2) / 3]) {
    c.fillStyle = 'rgba(90,70,40,0.13)';
    c.fillRect(x - 1, 0, 2, H);
    c.fillStyle = 'rgba(255,255,255,0.4)';
    c.fillRect(x + 1, 0, 2, H);
  }
  c.fillStyle = 'rgba(90,70,40,0.1)';
  c.fillRect(0, H / 2, W, 2);
  c.lineCap = c.lineJoin = 'round';
  const line = (pts, w, col, dash = []) => {
      c.beginPath();
      c.setLineDash(dash);
      pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
      c.lineWidth = w;
      c.strokeStyle = col;
      c.stroke();
      c.setLineDash([]);
    },
    text = (t, x, y, size = 20, col = ink, font = PEN) => {
      c.font = `${size}px ${font}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const half = c.measureText(t).width / 2;
      x = Math.max(half + 8, Math.min(W - half - 8, x));
      c.fillStyle = col;
      c.fillText(t, x, Math.max(14, Math.min(H - 14, y)));
    },
    // a road as a printed map draws one: an edge down each side and a colour between
    paved = (runs, w, fill, edge = ink) => {
      for (const pts of runs) line(pts, w, edge);
      for (const pts of runs) line(pts, w * 0.5, fill);
    },
    // the stretches of one road you have been down
    driven = (road, key, w, fill, edge) => {
      const bins = [...seen(key)],
        runs = [];
      for (const b of bins) {
        const pts = [];
        for (let d = b * BIN; d <= Math.min(road.len, (b + 1) * BIN) + 1; d += 25)
          pts.push(road.at(Math.min(road.len, d)));
        if (pts.length > 1) runs.push(pts);
      }
      paved(runs, w, fill, edge);
      return bins.length;
    },
    furthest = (key) => Math.max(-1, ...seen(key)) * BIN + BIN;
  // the lie of the land, printed faintly: the sea along the south-west and hills up country
  c.beginPath();
  c.moveTo(0, 622);
  c.bezierCurveTo(70, 600, 110, 660, 190, 648);
  c.bezierCurveTo(260, 640, 285, 640, 325, 606);
  c.bezierCurveTo(345, 590, 350, 625, 390, 622);
  c.bezierCurveTo(450, 618, 475, 660, 462, 705);
  c.bezierCurveTo(448, 750, 478, 780, 452, 820);
  c.bezierCurveTo(430, 855, 468, 875, 460, H);
  c.lineTo(0, H);
  c.closePath();
  c.fillStyle = 'rgba(128,166,184,0.42)';
  c.fill();
  c.lineWidth = 2;
  c.strokeStyle = 'rgba(70,110,135,0.55)';
  c.stroke();
  for (const [x, y] of [
    [62, 205],
    [96, 290],
    [258, 112],
    [262, 215],
    [628, 104],
    [690, 180],
    [772, 214],
    [788, 318],
    [852, 640],
    [770, 748],
    [636, 790],
  ])
    for (const [dx, dy, h] of [
      [-18, 6, 13],
      [2, -4, 19],
      [22, 8, 11],
    ])
      line(
        [
          [x + dx - h, y + dy + h * 0.6],
          [x + dx, y + dy - h * 0.6],
          [x + dx + h, y + dy + h * 0.6],
        ],
        2,
        'rgba(110,120,70,0.45)',
      );
  text('ドライブマップ', 120, 36, 26, ink, JP);
  text('where we have been', 120, 64, 18);
  // north
  line(
    [
      [835, 85],
      [835, 35],
    ],
    3,
    ink,
  );
  line(
    [
      [826, 50],
      [835, 35],
      [844, 50],
    ],
    3,
    ink,
  );
  text('北', 835, 102, 18, ink, JP);
  // the loop
  paved(
    [...seen('loop')].map((b) => [0, 1, 2, 3, 4].map((k) => onLoop(((b + k / 4) / LOOP) * TAU))),
    13,
    '#e07a55',
    '#8f3423',
  );
  if (seen('loop').size) text('環状線', CX, CY - 12, 22, '#a3402c', JP);
  // every exit as it drives: down the off ramp, a flat bit with a stop sign, and the on ramp back up
  const ramps = (a, to, fill, spread = 0.2, edge) => {
    const flat = spread < 0.15 ? 2 : 6,
      t = [Math.cos(a) * flat, Math.sin(a) * flat],
      down = (side) => {
        const from = onLoop(a + side * spread),
          m = onLoop(a + side * spread * 0.55, RL + SPLIT * (spread < 0.15 ? 0.65 : 0.8)),
          end = [to[0] + side * t[0], to[1] + side * t[1]];
        return Array.from({ length: 13 }, (_, k) => {
          const f = k / 12;
          return [0, 1].map((n) => (1 - f) ** 2 * from[n] + 2 * f * (1 - f) * m[n] + f * f * end[n]);
        });
      };
    paved([[...down(-1), ...down(1).reverse()]], 6, fill, edge);
  };
  // the stop sign: a little red triangle, point down
  const stop = ([x, y]) => {
    c.beginPath();
    c.moveTo(x - 6, y - 5);
    c.lineTo(x + 6, y - 5);
    c.lineTo(x, y + 6);
    c.closePath();
    c.fillStyle = '#c01f1a';
    c.fill();
    c.lineWidth = 1.5;
    c.strokeStyle = '#fbf6e8';
    c.stroke();
  };
  const loopNear = (i) => [...seen('loop')].some((b) => Math.abs(b - ((i + 0.5) / 12) * LOOP) < 2);
  EXITS.forEach(([id, jp, en], i) => {
    const a = angleOf(i),
      isTrack = !!ROUTES[id];
    if (!isTrack) {
      if (!loopNear(i)) return;
      if (id === 'bay') {
        // Daikoku: its own island in the bay, with the big parking area on it
        const [x, y] = onLoop(a, RL + 96);
        ramps(a, split(i), '#fbf6e8');
        line(curve(split(i), onLoop(a, RL + 66), 0.2), 5, ink);
        stop(split(i));
        for (const [rx, ry, col] of [
          [56, 42, '#9db6c4'],
          [40, 29, '#c9c795'],
        ]) {
          c.beginPath();
          c.ellipse(x, y, rx, ry, 0, 0, TAU);
          c.fillStyle = col;
          c.fill();
        }
        c.fillStyle = '#2f5a80';
        c.fillRect(x - 11, y - 22, 22, 22);
        text('P', x, y - 10, 18, '#f4fbff');
        text(jp, x, y + 14, 21, ink, JP);
        text(en, x, y + 57, 18);
        return;
      }
      const p = onLoop(a, RL + 40),
        part = onLoop(a, RL + 22);
      ramps(a, part, '#fbf6e8');
      line([part, p], 4, ink);
      stop(part);
      text(jp, p[0] + Math.sin(a) * 26, p[1] - Math.cos(a) * 18 - 8, 19, ink, JP);
      text(en, p[0] + Math.sin(a) * 26, p[1] - Math.cos(a) * 18 + 12, 16);
      return;
    }
    if (!seen(id).size && !loopNear(i) && !S.map?.[`${id}/0`]) return;
    const road = shape(id);
    // the sign at the exit is enough to pencil in the start of it
    if (loopNear(i)) ramps(a, split(i), '#f4d27a');
    if (loopNear(i))
      line(
        [0, 0.02, 0.04, 0.06].map((f) => road.at(f * road.len)),
        3,
        ink,
      );
    driven(road, id, 8, '#f4d27a');
    if (loopNear(i)) stop(split(i));
    road.spurs.forEach((sp, n) => {
      const key = `${id}/${n}`;
      if (!driven(sp, key, 5, '#fbf6e8', '#6d5a3e')) return;
      if (furthest(key) < sp.len - 250) return;
      const end = sp.at(sp.len);
      if (sp.kind === 'shrine') {
        line(
          [
            [end[0] - 9, end[1] - 8],
            [end[0] + 9, end[1] - 8],
          ],
          3,
          '#b0382a',
        );
        line(
          [
            [end[0] - 6, end[1] - 3],
            [end[0] + 6, end[1] - 3],
          ],
          2,
          '#b0382a',
        );
        line(
          [
            [end[0] - 5, end[1] - 8],
            [end[0] - 5, end[1] + 7],
          ],
          2,
          '#b0382a',
        );
        line(
          [
            [end[0] + 5, end[1] - 8],
            [end[0] + 5, end[1] + 7],
          ],
          2,
          '#b0382a',
        );
      } else if (sp.kind === 'lighthouse') {
        line(
          [
            [end[0], end[1] + 8],
            [end[0], end[1] - 8],
          ],
          6,
          '#2f5a80',
        );
        line(
          [
            [end[0] - 10, end[1] - 10],
            [end[0] - 16, end[1] - 14],
          ],
          2,
          '#e8792a',
        );
        line(
          [
            [end[0] + 10, end[1] - 10],
            [end[0] + 16, end[1] - 14],
          ],
          2,
          '#e8792a',
        );
        text('灯台', end[0], end[1] + 22, 15, '#2f5a80', JP);
      } else if (sp.kind === 'teahouse') text('茶', ...end, 18, '#3f6b3a', JP);
      else if (sp.kind === 'join' && ROUTES[sp.o.to]) {
        const to = shape(sp.o.to).at(sp.o.at),
          mx = (end[0] + to[0]) / 2,
          my = (end[1] + to[1]) / 2;
        line([end, [mx + (my - CY) * 0.05, my - (mx - CX) * 0.05], to], 2.5, '#6d5a3e', [7, 6]);
      }
    });
    // the track gets its name once you have been all the way up
    const far = road.at(road.len),
      there = furthest(id) >= road.len - 300;
    if (there) {
      // a little chequered flag where the track is
      const [fx, fy] = [far[0] - 2, far[1] + 4];
      line(
        [
          [fx, fy],
          [fx, fy - 22],
        ],
        2.5,
        ink,
      );
      for (let u = 0; u < 4; u++)
        for (let v = 0; v < 3; v++) {
          c.fillStyle = (u + v) % 2 ? '#fbf6e8' : ink;
          c.fillRect(fx + 1 + u * 4.5, fy - 22 + v * 4.5, 4.5, 4.5);
        }
    }
    if (there) {
      // clear of the flag: above it for the north side of the map, below the road's end for the south
      const at = [far[0] + (id === 'rainbow' ? 26 : 0), far[1] + (far[1] < CY ? -42 : id === 'rainbow' ? 44 : 26)],
        v = VENUES[id];
      text(v.jp, at[0], at[1] - 9, 18, ink, JP);
      text(v.name, at[0], at[1] + 12, 17);
    }
  });
  // the lake, off to the south-east between Rainbow and Fox Hill
  const lakeA = (5 / 12) * TAU,
    lakeAt = (bin) => {
      const [x, y] = onLoop(lakeA, RL + 124),
        t = lakeA + Math.PI + ((bin + 0.5) / 20) * TAU;
      return [x + Math.sin(t) * 44, y - Math.cos(t) * 36];
    };
  if (seen('lake').size) {
    ramps(lakeA, onLoop(lakeA, RL + 22), '#fbf6e8', 0.12);
    line(curve(onLoop(lakeA, RL + 22), onLoop(lakeA, RL + 92), -0.3), 3, ink);
    stop(onLoop(lakeA, RL + 22));
    c.beginPath();
    c.ellipse(...onLoop(lakeA, RL + 124), 36, 28, 0, 0, TAU);
    c.fillStyle = '#9db6c4';
    c.fill();
    paved(
      [...seen('lake')].map((b) => [lakeAt(b - 0.5), lakeAt(b), lakeAt(b + 0.5)]),
      7,
      '#fbf6e8',
      '#6d5a3e',
    );
    const [x, y] = onLoop(lakeA, RL + 124);
    text('湖', x, y, 22, '#2f5a80', JP);
  }
  // the airport, out past Crow Pass and Tsukimi Ridge
  const airA = (3 / 12) * TAU,
    airAt = (bin) => {
      const [x, y] = onLoop(airA, RL + 150),
        t = airA + Math.PI + ((bin + 0.5) / 20) * TAU;
      // long and square-cornered, round the runway
      const sq = (v) => Math.sign(v) * Math.abs(v) ** 0.4;
      return [x + sq(Math.sin(t)) * 48, y - sq(Math.cos(t)) * 30];
    };
  if (seen('air').size) {
    ramps(airA, onLoop(airA, RL + 22), '#fbf6e8', 0.12);
    line(curve(onLoop(airA, RL + 22), onLoop(airA, RL + 106), -0.25), 3, ink);
    stop(onLoop(airA, RL + 22));
    paved(
      [...seen('air')].map((b) => [airAt(b - 0.5), airAt(b), airAt(b + 0.5)]),
      7,
      '#fbf6e8',
      '#6d5a3e',
    );
    const [x, y] = onLoop(airA, RL + 150);
    line(
      [
        [x - 26, y + 14],
        [x + 26, y - 14],
      ],
      7,
      '#777',
    );
    text('空港', x, y - 14, 18, '#2f5a80', JP);
  }
  // the big city, off its own exit between the docks and downtown
  const cityA = (8 / 12) * TAU;
  if (S.seen?.includes('metro') || S.map?.city) {
    const [x, y] = onLoop(cityA, RL + 122);
    ramps(cityA, onLoop(cityA, RL + 22), '#fbf6e8', 0.12);
    line(curve(onLoop(cityA, RL + 22), onLoop(cityA, RL + 100), 0.3), 3, ink);
    stop(onLoop(cityA, RL + 22));
    for (const [dx, h] of [
      [-26, 22],
      [-13, 36],
      [0, 28],
      [13, 44],
      [26, 24],
    ]) {
      c.fillStyle = '#8a8172';
      c.fillRect(x + dx - 5, y + 14 - h, 10, h);
    }
    text('大都会', x, y + 28, 19, ink, JP);
    text('The big city', x, y + 47, 16);
  }
  // over the water from the docks: the car ferry and its island
  if (S.seen?.includes('isle')) {
    const a = angleOf(7),
      from = onLoop(a, RL + 70),
      [x, y] = onLoop(a, RL + 268);
    c.beginPath();
    c.ellipse(x, y, 84, 66, 0, 0, TAU);
    c.fillStyle = '#9db6c4';
    c.fill();
    c.beginPath();
    c.ellipse(x, y, 52, 38, -0.3, 0, TAU);
    c.fillStyle = '#c9c795';
    c.fill();
    line([from, [x + 40, y - 40]], 3, '#2f5a80', [10, 8]);
    // the lighthouse on its hill
    line(
      [
        [x + 24, y - 6],
        [x + 24, y - 30],
      ],
      6,
      '#c2553f',
    );
    text('風見島', x - 8, y + 4, 21, ink, JP);
    text('Kazami Island', x, y + 82, 17);
    text('うみかぜ丸 car ferry', x + 96, y - 28, 14, '#2f5a80', JP);
  }
  // the long way across, between one track and another
  for (const key of Object.keys(M))
    if (key.startsWith('link:')) {
      const [a, b] = key.slice(5).split('~');
      if (!ROUTES[a] || !ROUTES[b]) continue;
      const p = shape(a).at(Math.max(0, routeLen(a) - 3500)),
        q = shape(b).at(Math.max(0, routeLen(b) - 3500)),
        mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      line([p, [mid[0] + (mid[0] - CX) * 0.3, mid[1] + (mid[1] - CY) * 0.3], q], 3, '#4a5f8a', [12, 8]);
    }
  // the spot on the paper that goes with a stretch of road
  const spot = ([key, bin] = []) => {
    if (!key) return null;
    if (key === 'lake') return lakeAt(bin);
    if (key === 'air') return airAt(bin);
    if (key === 'loop') return onLoop(((bin + 0.5) / LOOP) * TAU);
    const [id, n] = key.split('/');
    if (!EXITS.some((e) => e[0] === id) || !ROUTES[id]) return null;
    const road = n == null ? shape(id) : shape(id).spurs[n];
    return road.at(Math.min(road.len, (bin + 0.5) * BIN));
  };
  // where you have watched the sun come up
  for (const q of M.suns || []) {
    const p = spot(q);
    if (!p) continue;
    const [x, y] = [p[0] - 16, p[1] - 16];
    c.beginPath();
    c.arc(x, y, 6, 0, TAU);
    c.fillStyle = '#e8792a';
    c.fill();
    for (let k = 0; k < 8; k++) {
      const [dx, dy] = [Math.sin((k / 8) * TAU), Math.cos((k / 8) * TAU)];
      line(
        [
          [x + dx * 9, y + dy * 9],
          [x + dx * 13, y + dy * 13],
        ],
        2,
        '#e8792a',
      );
    }
  }
  // where you are
  const p = spot(M.here);
  if (p) {
    line(
      [
        [p[0] - 8, p[1] - 8],
        [p[0] + 8, p[1] + 8],
      ],
      4,
      '#d3261a',
    );
    line(
      [
        [p[0] + 8, p[1] - 8],
        [p[0] - 8, p[1] + 8],
      ],
      4,
      '#d3261a',
    );
  }
  if (!Object.keys(M).length) text('Nothing on it yet. Go for a drive.', CX, CY, 28);
  if (uni.uFine.value > 0.5) {
    c.save();
    for (const fx of [W * 0.33, W * 0.67]) {
      c.fillStyle = 'rgba(60,44,22,0.07)';
      c.fillRect(fx, 0, 2, H);
      c.fillStyle = 'rgba(255,250,236,0.10)';
      c.fillRect(fx + 2, 0, 2, H);
    }
    c.fillStyle = 'rgba(60,44,22,0.06)';
    c.fillRect(0, H * 0.5, W, 2);
    c.restore();
  }
}
