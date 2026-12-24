// Driving at a track or down a mountain. Seven places share this; places.js says where the road goes and venue.js builds it.
import { cockpit } from './cockpit.js';
import { THREE, uni } from './common.js';
import { picker } from './land.js';
import { ownCar, makeCar, TYPES } from './cars.js';
import { cone } from './ride2.js';
import { named, makePerson, extra, CAST } from './people.js';
import { story, heading, wayHome } from './story.js';
import { onward } from './routes.js';
import { D, angle, step, puffs, marks, trail, seatCar, swing, overlap, bump } from './drive.js';
import { warm } from './climate.js';
import { tune, LIMP, exhaust, turbo } from './parts.js';
import { found } from './hunt.js';
import { VENUES, STEP } from './places.js';
import { buildVenue } from './venue.js';
import { yen } from './save.js';
import { slide } from './slide.js';
import { visit } from './stamps.js';
import { trains, festDress, matsuriAt } from './matsuri.js';
import { person } from './char.js';
import { replay } from './replay.js';
import { watch } from './watch.js';
import { banks } from './snow.js';
import { KART, KART_TUNE, KART_COLS, makeKart, tyreWalls } from './kart.js';
import { RING_TUNE, RING_COLS, hosting, ringUp, dressUp } from './pvc.js';

const V3 = new THREE.Vector3(),
  W3 = new THREE.Vector3(),
  R3 = Math.PI / 180,
  made = new Map();
const RIDE = { Mio: 's3', Kenji: 's2', Dex: 's1', Tasha: 'tash' };
let beat,
  lone,
  host,
  G,
  v,
  id,
  T,
  own,
  pals,
  cast,
  t,
  flags,
  cam3,
  camM,
  home,
  run,
  F,
  pick,
  cur,
  slideT,
  lap,
  seat,
  ring,
  folk,
  kart,
  fest,
  soft;

// somebody to sit in a kart: a friend by name, or you
const driver = (who) => {
  if (typeof who !== 'string') return { tall: 1.72, p: person(who, { smoke: 0, pose: 'kart' }) };
  const o = typeof who === 'string' && CAST[who] ? { ...CAST[who], name: who } : extra(2);
  return { tall: o.tall, p: makePerson({ ...o, smoke: 0, pose: 'kart' }) };
};

// the three ways to run at the matsuri
const ways = () =>
  [
    ['tail', 'Tag on the back of a train', 'They are just ahead. Stick to the last bumper.'],
    ['lead', 'Lead them', 'Off you go. Five cars will copy whatever you do.'],
    ['run', 'Run by myself', 'The trains come round on their own.'],
  ]
    .filter(([m]) => m !== fest.line.mode)
    .map(([m, text, hint]) => ({
      text,
      do: () =>
        G.cut(() => {
          fest.line.join(m, own);
          G.hint(hint);
        }, 0.4),
    }));

// where you are on the line: nearest point, how far to the side, how high
function locate(c, all) {
  const P = T.P,
    N = T.N;
  let b = 0,
    d = 1e18;
  const go = (i) => {
    const j = v.open ? Math.max(0, Math.min(N - 1, i)) : ((i % N) + N) % N,
      o = P[j],
      q = (o.x - c.x) ** 2 + (o.z - c.z) ** 2;
    if (q < d) {
      d = q;
      b = j;
    }
  };
  if (all || c.i == null) for (let i = 0; i < N; i++) go(i);
  else for (let k = -10; k <= 10; k++) go(c.i + k);
  const o = P[b],
    sh = Math.sin(o.h),
    ch = Math.cos(o.h),
    dx = c.x - o.x,
    dz = c.z - o.z,
    f = (dx * sh - dz * ch) / STEP,
    n = T.at(b + (f >= 0 ? 1 : -1)),
    k = Math.min(1, Math.abs(f));
  c.i = b;
  c.f = b + f;
  c.u = dx * ch + dz * sh;
  c.o = o;
  c.y = o.y + (n.y - o.y) * k;
  c.g_ = o.g;
  return o;
}
function hurt(hit) {
  G.rumble(Math.min(0.5, hit * 0.05), 0.2, 120);
  if (run) run.hit += 1;
  slide.hurt(hit);
} // a wall only marks the car in drift mode
function edges(c) {
  const o = c.o,
    lim = c.u < 0 ? o.l - 1.0 : o.r - 1.0,
    over = Math.abs(c.u) - lim;
  const push = (nx, nz, d) => {
    c.x += nx * d;
    c.z += nz * d;
    const sh = Math.sin(c.h),
      ch = Math.cos(c.h);
    let gx = sh * c.vx + ch * c.vy,
      gz = -ch * c.vx + sh * c.vy;
    const vn = gx * nx + gz * nz;
    if (vn < 0) {
      gx -= 1.32 * vn * nx;
      gz -= 1.32 * vn * nz;
      gx *= 0.95;
      gz *= 0.95;
      c.vx = sh * gx - ch * gz;
      c.vy = ch * gx + sh * gz;
      c.dr *= 0.7;
    }
    return Math.max(0, -vn);
  };
  let hit = 0;
  for (const p of [...pals, ...slide.parked(), ...(fest ? fest.line.cars : [])]) {
    const q = overlap(c, p);
    if (!q) continue;
    const sh = Math.sin(p.h),
      ch = Math.cos(p.h);
    hit = Math.max(hit, bump(c, q.x, q.z, q.d, sh * p.vx + ch * p.vy, -ch * p.vx + sh * p.vy));
    c.dr *= 0.95;
    p.bump = 1;
  } // then the walls, which win
  if (over > 0) {
    const e = Math.sign(c.u);
    hit = Math.max(hit, push(-Math.cos(o.h) * e, -Math.sin(o.h) * e, over));
  }
  if (v.open) {
    if (c.i < 3) push(Math.sin(o.h), -Math.cos(o.h), 0.3);
    if (c.i > T.N - 4) push(-Math.sin(o.h), Math.cos(o.h), 0.3);
  }
  if (hit > 1.5 && soft)
    G.audio?.hit(240, 0.12, 0.2, 'lowpass'); // the loaner just bounces
  else if (hit > 1.5) {
    G.audio?.hit(260, Math.min(0.5, hit * 0.05), 0.3, 'lowpass');
    flags.shake = Math.min(1, hit * 0.08);
    hurt(hit);
  }
  c.grass = Math.abs(c.u) > o.w + 0.5;
  if (c.grass) {
    const k = Math.exp(-0.7 * F);
    c.vx *= k;
    c.vy *= Math.exp(-0.3 * F);
    if (Math.abs(c.vx) > 5 && Math.random() < F * 24) D.smoke.add(c.x, c.y + 0.2, c.z, 0, 0, 0.7);
  }
}
// how fast each bit of road can be taken, looked at once
function paces() {
  const n = T.N,
    S = T.P.map((o, i) =>
      Math.min(v.open ? 19 : 31, Math.sqrt((v.open ? 7.4 : 8.6) / Math.max(0.0035, Math.abs(T.roll[i])))),
    ),
    nx = (i) => (v.open ? Math.min(n - 1, i) : i % n);
  for (let q = 0; q < 2; q++)
    for (let i = n - 1; i >= 0; i--) S[i] = Math.min(S[i], Math.sqrt(S[nx(i + 1)] ** 2 + 2 * 6.0 * STEP));
  for (let q = 0; q < 2; q++)
    for (let i = 1; i < n; i++) S[i] = Math.min(S[i], Math.sqrt(S[i - 1] ** 2 + 2 * 4.6 * STEP));
  T.pace = S;
}
function pal(p, dt) {
  const n = T.N,
    wrap = (q) => (v.open ? Math.max(0, Math.min(n - 1.01, q)) : ((q % n) + n) % n),
    i = Math.floor(wrap(p.f)),
    f = wrap(p.f) - i,
    a = T.at(i),
    b = T.at(i + 1);
  let want = T.pace[i] * p.skill;
  let gap = p.f - own.f;
  if (!v.open) gap = ((((gap + n / 2) % n) + n) % n) - n / 2;
  if (p.show) {
    // driving for the people at the fence: everybody keeps their distance, and at the top of a pass they start again
    gap = 99;
    want *= 1.04;
    // only a few cars for a long pass, so they turn back out of sight and come by again
    const i0 = watch.at().i;
    if (v.open && (p.f > i0 + 50 || p.f < i0 - 75)) p.f = i0 - 55;
    for (const q of pals)
      if (q !== p) {
        let d = q.f - p.f;
        if (!v.open) d = ((((d + n / 2) % n) + n) % n) - n / 2;
        if (d > 0 && d * STEP < 14) want = Math.min(want, Math.max(0, q.v + (d * STEP - 8) * 0.6));
      }
    p.round = 0;
  } else if (p.battle) {
    want *= p.boost || 1;
    if (p.f > n - 14 && v.open) want = 0;
  } else if (p.lead) {
    want *= G.clamp(1.35 - (gap * STEP) / 60, 0.45, 1.25);
    if (gap < 0) want = T.pace[i] * 1.25;
    if (!flags.off) want = 0;
    if (p.f > n - 22) want = 0;
  } else {
    const back = -gap * STEP;
    let round = 0;
    if (gap < 0 && back < 34 && own.vx < 5) round = own.u > 0 ? own.u - 3.3 : own.u + 3.3; // you've stopped: go around, don't push
    if (gap < 0 && back < 16 && Math.abs(p.off - own.u) < 2.5)
      want = Math.min(want, Math.max(0, own.vx + (back - 7) * 0.6));
    for (const q of pals)
      if (q !== p) {
        let d = q.f - p.f;
        if (!v.open) d = ((((d + n / 2) % n) + n) % n) - n / 2;
        d *= STEP;
        if (d > 0 && d < 16 && Math.abs(p.off - q.off) < 2.2) want = Math.min(want, Math.max(0, q.v + (d - 7) * 0.6));
      }
    p.round = round;
    if (gap >= 0 && gap < 5 && own.vx < p.v) want = Math.max(want, 7);
  }
  if (p.bump) {
    p.bump = 0;
    if (gap < 0) p.v = Math.min(p.v, Math.max(0, own.vx - 0.5));
    p.off = G.clamp(p.off + (p.off >= own.u ? 1 : -1) * dt * 4, -a.w + 1, a.w - 1);
  } // they give you room
  p.v = G.mix(p.v, want, Math.min(1, dt * (want < p.v ? 2.6 : 1.1)));
  p.f = wrap(p.f + (p.v * dt) / STEP);
  const kA = T.roll[Math.floor(wrap(p.f + 4))],
    inside = G.clamp(kA * 90, -1, 1) * (a.w - 2.0);
  p.off = G.mix(
    p.off,
    v.open
      ? G.clamp(kA * 60, -1, 1) * 0.8 - 1.3 * (Math.abs(kA) < 0.02 ? 1 : 0)
      : p.round
        ? G.clamp(p.round, 1.2 - a.w, a.w - 1.2)
        : inside + p.lane,
    dt * (p.round ? 2.2 : 0.9),
  );
  const sl = Math.abs(kA) > 0.012 && p.v > 7 ? G.clamp(kA * (v.open ? 16 : 26), -0.8, 0.8) * p.wild : 0;
  p.sl = G.mix(p.sl || 0, sl, dt * 3.4);
  const h0 = a.h + angle(b.h - a.h) * f,
    x = a.x + (b.x - a.x) * f + Math.cos(h0) * p.off,
    z = a.z + (b.z - a.z) * f + Math.sin(h0) * p.off;
  const h = h0 + p.sl;
  p.r = angle(h - p.h) / Math.max(dt, 0.001);
  p.x = x;
  p.z = z;
  p.y = a.y + (b.y - a.y) * f;
  p.g_ = a.g;
  p.o = a;
  p.h = h;
  p.vx = p.v * Math.cos(p.sl);
  p.vy = -p.v * Math.sin(p.sl);
  p.steer = G.clamp(-p.sl * 0.75 + kA * 4, -0.6, 0.6);
  p.slip = Math.abs(p.sl) > 0.1 ? 1 + Math.abs(p.sl) * 9 : 0;
  p.spin -= (p.v / p.t.r) * dt;
  p.spinR -= (p.v / p.t.r + Math.abs(p.sl) * 40) * dt;
  p.rpm = 2600 + p.v * 150 + Math.abs(p.sl) * 2200;
  p.load = 0.6;
}
function lean(c) {
  const g = Math.atan(c.g_ || 0),
    d = angle((c.o?.h || 0) - c.h);
  c.g.rotation.x += g * Math.cos(d);
  c.g.rotation.z += g * Math.sin(d);
}

// the judged bit: from the line, once round. Angle first, then speed, and nobody likes a wall
function judge(dt) {
  const c = own,
    N = T.N,
    sp = Math.hypot(c.vx, c.vy),
    be = sp > 4 ? Math.abs(Math.atan2(c.vy, Math.max(0.1, c.vx))) : 0,
    s0 = 14;
  let rel = (((c.f - s0) % N) + N) % N;
  const along = Math.cos(angle(c.h - c.o.h)) * c.vx > 0;
  if (!run) {
    if (along && lap != null && lap > N * 0.9 && rel < N * 0.1 && sp > 3 && G.save.damage < LIMP) {
      run = { sum: 0, need: 0, hit: 0, off: 0, max: 0, far: 0, big: 0 };
      if (!flags.judged) {
        flags.judged = 1;
        G.sub('Judge', 'よし、行こう！\n"All right, let\'s go!"');
      }
    }
    lap = rel;
    return;
  }
  const d = rel - run.far;
  if (d > 0 && d < 20) {
    const k = Math.abs(T.roll[c.i]),
      w = k > 0.011 ? d : d * 0.12;
    run.need += w;
    const a = G.clamp((be - 0.1) / 0.36, 0, 1),
      q = a * (0.55 + 0.45 * Math.min(1, sp / (T.pace[c.i] * 0.72)));
    run.sum += w * q;
    if (c.grass) run.off += d;
    run.max = Math.max(run.max, be);
    run.far = rel;
  }
  if (be > 1.9 && sp > 3) run.spun = 1;
  if (rel > N * 0.94 && run.far > N * 0.8) score();
  else if (run.far > 30 && rel < run.far - 60) {
    run = null;
  }
  lap = rel;
}
const now = () =>
  run
    ? G.clamp(
        100 * Math.pow(run.sum / Math.max(1, run.need), 0.6) -
          Math.min(20, run.hit * 4) -
          Math.min(15, run.off * 0.08) -
          (run.spun ? 6 : 0),
        0,
        99.5,
      )
    : 0;
function score() {
  const pts = Math.round(now() * 10) / 10,
    S = G.save,
    old = S.best[id] || 0,
    place = 1 + v.best.filter(([, q]) => q > pts).length,
    of = v.best.length + 1,
    pay = [30000, 15000, 5000][place - 1] || 0,
    was = S.paid[id] || 0,
    cash = Math.max(0, pay - was);
  if (pts > old) S.best[id] = pts;
  if (cash) {
    S.cash += cash;
    S.paid[id] = pay;
    G.audio?.coin();
  }
  G.store();
  const r = run;
  run = null;
  G.say(
    `${pts.toFixed(1)} 点`,
    `${['1st', '2nd', '3rd'][place - 1] || place + 'th'} of ${of}${cash ? `. ${yen(cash)} in an envelope` : pts > old && old ? '. Your best here' : ''}`,
    true,
  );
  const above = v.best.filter(([, q]) => q > pts).at(-1)?.[0],
    line =
      place === 1
        ? ['Mio', '...Okay. Again. I was not ready.']
        : r.hit > 1
          ? ['Kenji', 'Good angle. Next time, a little less wall.']
          : r.spun
            ? ['Mio', 'You spun. Everybody spins. Everybody does not stop to look at it.']
            : pts > 70
              ? ['Tasha', `Hey, that was real. ${above} is looking at you funny.`]
              : pts > 40
                ? ['Kenji', 'More speed going in. The angle comes by itself.']
                : pts > 12
                  ? ['Dex', 'I got lower than that once. Once.']
                  : ['Mio', 'That was driving. Very nice driving. Now slide it.'];
  G.sub(...line);
  if (place <= 3) G.catchItem('envelope');
  G.catchItem('track');
  flags.cheer = 3;
  for (let i = 0; i < (pts > 50 ? 5 : 2); i++)
    setTimeout(() => G.audio?.horn(330 + Math.random() * 180, 0.04), i * 170);
}
const shape = (c, w, h, l, q) => {
  const P = VENUES[q].pts,
    X = P.map((p) => p[0]),
    Z = P.map((p) => p[1]),
    x0 = Math.min(...X),
    x1 = Math.max(...X),
    z0 = Math.min(...Z),
    z1 = Math.max(...Z),
    k = Math.min((w * 0.8) / (x1 - x0), (h * 0.8) / (z1 - z0)),
    p = P.map(([x, z]) => [w / 2 + (x - (x0 + x1) / 2) * k, h / 2 + (z - (z0 + z1) / 2) * k]);
  if (!VENUES[q].open) p.push(p[0]);
  l(p, 3.2);
};

const HELLO = {
  fox: [
    ['Kenji', 'Welcome to Fox Hill! This is the one I kept telling you about.'],
    ['Mio', 'The last corner is close to the wall, so take it easy there at first.'],
  ],
  rainbow: [
    ['Tasha', "I love this place. It's a real circuit!"],
    ['Kenji', 'There is a big drop after the hill, so brake early.'],
  ],
  cedar: [
    ['Mio', "It's a small track, so the corners come up fast. Follow me!"],
    ['Dex', 'It smells so good out here in the trees.'],
  ],
  purple: [
    ['Tasha', 'They have lights here, so we can stay late.'],
    ['Kenji', "It's flat and wide. Good place to practice."],
  ],
  west: [
    ['Dex', "Man, that was a long drive. Let's have some fun."],
    ['Mio', 'It goes up the hill, then down the other side. Watch your speed there.'],
  ],
  far: [
    ['Mio', "We made it! I can't believe how far we drove."],
    ['Kenji', 'My grandma lives near here. We should stop by after.'],
  ],
  tsuki: [
    ['Tasha', 'You drove all night! The sun came up just for you.'],
    ['Kenji', 'Did you stop at the hot spring? You look way too relaxed.'],
  ],
  crow: [
    ['Mio', "Follow me down. Stay on your side when there's a car coming."],
    ['Mio', "If you fall behind, don't worry. I'll wait at the bottom."],
  ],
  hawk: [
    ['Kenji', "This is my favorite road. There's never anybody here."],
    ['Kenji', "I'll go first. Just follow my lights."],
  ],
};
export const track = {
  id: 'track',
  view: [0, 190, -110, 110, 0, -4],
  backdrop: true,
  world: new THREE.Scene(),
  inner: new THREE.Scene(),
  closing: false,
  done: false,
  free: true,
  get only() {
    return seat ? 'spectate' : '';
  },
  arrows: true,
  leftStick: true,
  noLean: true,
  homeable: true,
  build() {},
  enter() {
    uni.uMode.value = 1;
  },
  leave() {
    replay.stop();
    this.hush();
    slide.hide();
    cockpit(null, 0, G || {});
    uni.uSC.value.set(0, 0, 0);
  },
  hush() {
    for (const c of [own, ...(pals || [])]) {
      c?.snd?.stop();
      if (c) c.snd = null;
    }
  },
  start(g, o) {
    if (o?.id && !o.came) g.save.came = null;
    G = g;
    this.hush();
    // came by bus, just to watch
    seat = !!o?.watch;
    kart = !!o?.kart;
    id = kart ? 'kart' : o?.id && VENUES[o.id] ? o.id : VENUES[id] ? id : G.save.last || 'fox';
    v = kart ? KART : VENUES[id];
    lone = G.mode === 'meet';
    beat = seat || kart ? null : story.here(id);
    // karts are treated like a ring night: borrowed, nothing to damage, nothing judged
    ring = kart || (!v.open && !seat && (o?.pvc ?? (!beat && hosting(id, G.save))));
    fest = !kart && !v.open && !seat && (o?.fest ?? (!beat && o?.pvc === undefined && matsuriAt(id)));
    if (fest) ring = false;
    if (ring || fest) beat = null;
    soft = ring || fest; // nothing gets damaged and nothing is judged
    if (fest) visit(G.save, 'matsuri');
    else if (ring && !kart) visit(G.save, 'pipes');
    host = o?.host || beat?.go.o?.host || v.host;
    if (!kart) {
      G.save.last = id;
      visit(G.save, id);
    } else visit(G.save, 'kart');
    G.store();
    if (!made.has(id)) {
      const m = buildVenue(id, v);
      m.smoke = puffs(m.scene);
      m.skid = marks(m.scene);
      m.pick = picker(m.L);
      m.bank = banks(m, v.open);
      m.scene.add(m.bank);
      made.set(id, m);
      while (made.size > 2) {
        const k = made.keys().next().value,
          old = made.get(k);
        made.delete(k);
        old.scene.traverse((q) => {
          q.geometry?.dispose?.();
        });
      }
    }
    T = made.get(id);
    this.world = T.scene;
    paces();
    D.G = G;
    D.smoke = T.smoke;
    D.skid = T.skid;
    T.smoke.clear();
    T.skid.clear();
    pick = T.pick;
    for (const q of T.movers || []) T.scene.remove(q);
    T.movers = [];
    const add = (c) => {
        c.beam = cone();
        c.beam.visible = !T.day;
        if (T.day)
          c.shine.forEach((q) => {
            q.visible = false;
          });
        c.g.add(c.beam);
        T.scene.add(c.g);
        T.movers.push(c.g);
        return c;
      },
      zero = {
        vx: 0,
        vy: 0,
        r: 0,
        steer: 0,
        gear: 1,
        shift: 0,
        rpm: 900,
        ax: 0,
        spin: 0,
        spinR: 0,
        slip: 0,
        load: 0,
        last: null,
        hot: 0,
        dr: 0,
        inS: 0,
        u: 0,
        y: 0,
      };
    const s0 = v.open ? 7 : T.N - 16,
      a = T.at(s0),
      side = v.open ? -1.6 : 1.5,
      p = T.pt(a, side);
    own = add(
      kart
        ? makeKart(KART_COLS[0], driver(G.save.me))
        : ring
          ? ringUp(makeCar('kei', RING_COLS[2]), TYPES.kei.r)
          : ownCar(G.save),
    );
    Object.assign(own, zero, {
      x: p[0],
      z: p[2],
      h: a.h,
      vx: 5,
      name: 'own',
      i: null,
      tune: kart
        ? KART_TUNE
        : ring
          ? RING_TUNE
          : fest
            ? { ...tune(G.save.parts, 0, G.save), loose: 30, slide: 1.4 }
            : tune(G.save.parts, G.save.damage, G.save),
    });
    locate(own, 1);
    const all = ['Mio', 'Kenji', 'Dex', 'Tasha'].filter((n) => n !== v.host),
      who = fest
        ? []
        : seat
          ? v.open
            ? [...new Set([host, 'Mio', 'Kenji'])]
            : all
          : lone
            ? []
            : v.open
              ? [host]
              : all.slice(0, 2);
    pals = who.map((n, i) => {
      // at the ring meet everybody gets the same little car
      const c = add(
        kart
          ? makeKart(KART_COLS[i + 1], driver(n))
          : ring
            ? ringUp(makeCar('kei', RING_COLS[[1, 3, 4, 0][i]]), TYPES.kei.r)
            : makeCar(RIDE[n], TYPES[RIDE[n]].cols[0]),
      );
      return Object.assign(c, zero, {
        name: n,
        f: v.open ? s0 + 9 + i * 22 : s0 - 30 - i * 26 + T.N,
        v: 0,
        off: side,
        lane: i ? -0.8 : 0.6,
        lead: v.open && !seat,
        show: seat,
        skill: { Mio: 0.96, Kenji: 0.9, Tasha: 0.86, Dex: 0.8 }[n] * (ring ? 0.8 : 1),
        wild: ring ? 2 : { Mio: 1.15, Kenji: 1, Tasha: 0.8, Dex: 0.6 }[n],
        x: 0,
        z: 0,
        h: a.h,
        sl: 0,
      });
    });
    // the rest of them stand by the pit wall
    cast =
      v.open || lone
        ? []
        : [v.host, 'Mr. Sato']
            .slice(0, 1)
            .concat(who.length ? [] : [])
            .map((n, i) => {
              const o2 = T.at(T.N - 9 - i * 3),
                q = T.pt(o2, o2.w + 2.2),
                m = named(n).at(q[0], q[2], o2.h - Math.PI / 2, 'crossed');
              m.y = q[1];
              T.scene.add(m.g);
              T.movers.push(m.g);
              return m;
            });
    if (beat?.id === 'library' && cast[0]) {
      const k = cast[0],
        h = k.base ?? k.h,
        m = makePerson({
          ...extra(9),
          smoke: 0,
          name: "Kenji's mother",
          tall: 1.52,
          slim: 1,
          hair: 'bob',
          hairCol: [0.09, 0.08, 0.08],
          top: [0.3, 0.2, 0.24],
          leg: [0.16, 0.14, 0.12],
        }).at(k.x + Math.cos(h) * 1.0 - Math.sin(h) * 0.35, k.z + Math.sin(h) * 1.0 + Math.cos(h) * 0.35, h, 'crossed');
      m.y = k.y;
      T.scene.add(m.g);
      T.movers.push(m.g);
      cast.push(m);
    }
    folk = [];
    fest &&= { line: trains(T, add, zero) };
    if (fest) {
      const dress = festDress(T);
      folk = dress.folk;
      for (const q of dress.things) {
        T.scene.add(q);
        T.movers.push(q);
      }
    }
    if (kart) {
      for (const c of [own, ...pals]) c.beam.visible = false;
      const walls = tyreWalls(T);
      T.scene.add(walls);
      T.movers.push(walls);
    }
    if (ring) {
      const dress = dressUp(T, kart);
      folk = dress.folk;
      for (const q of dress.things) {
        T.scene.add(q);
        T.movers.push(q);
      }
      // your own car waits by the wall until you hand the keys back
      const mine = add(ownCar(G.save)),
        at = dress.spot(T.N - 25, 3.4);
      mine.g.position.set(at.x, at.y, at.z);
      mine.g.rotation.y = -at.h;
      mine.beam.visible = false;
    }
    for (const c of [own, ...pals])
      c.snd = c === own ? null : G.audio?.car([{ Dex: 72, Kenji: 76, Mio: 88, Tasha: 62 }[c.name], 2, 'sawtooth']);
    t = 0;
    flags = {};
    cam3 = null;
    camM = 0;
    home = 0;
    run = null;
    replay.forget();
    cur = null;
    slideT = 0;
    lap = null;
    own.g.visible = !seat;
    if (seat) watch.begin(T, v.open);
    if (seat && v.open) pals.forEach((p, j) => (p.f = watch.at().i - 20 - j * 16));
    this.closing = this.done = false;
    G.look.ty = 0;
    for (const p2 of pals) pal(p2, 0.001);
    slide.begin({
      G,
      v,
      id,
      T,
      own,
      pals,
      cast,
      host,
      beat,
      lone: lone || soft, // no drift mode on a soft night, so nothing to damage
      flags,
      add,
      zero,
      locate,
      pal,
      leave,
      cam: () => {
        cam3 = null;
        run = null;
        lap = null;
      },
    });
    if (v.open) flags.off = 0;
    // nothing to drive, so nothing about driving on the screen
    if (seat) document.getElementById('drift').hidden = document.getElementById('flash').hidden = true;
    {
      const w = G.weatherAt(id);
      G.say(
        ring && !kart ? '塩ビナイト' : v.jp,
        `${ring && !kart ? 'Pipe night at ' : ''}${v.name}, ${v.where}. ${w.text[0].toUpperCase()}${w.text.slice(1)}`,
        false,
      );
    }
  },
  key(k) {
    if (seat) {
      if (k === 'home') busHome();
      if (G.busy || home) return;
      if (k === 'c') {
        watch.next();
        if (v.open) pals.forEach((p, j) => (p.f = watch.at().i - 20 - j * 16));
      }
      if (k === 'back') busHome();
      return;
    }
    if (k === 'home') {
      if (!home && !G.busy && !slide.towing()) heading(G, track, leave);
      return;
    }
    if (replay.playing) {
      if (['back', 'use', 'click', 'home'].includes(k)) replay.stop();
      return;
    }
    if (G.busy || home) return;
    if (k === 'g') slide.toggle();
    if (k === 'l') slide.flash();
    if (k === 'c' && !kart) camM = 1 - camM;
    if (kart) camM = 0;
    if (k === 'back' && cur) cur.act();
  },
  frame(g, dt, st) {
    G = g;
    F = dt;
    const { clamp, mix, look, cam, keys: K, touch: Tc, save: S } = G,
      live = st === 'ride',
      c = own;
    t += dt;
    D.t = t;
    G.foot = false;
    const on = (...k) => (k.some((q) => K.has(q)) ? 1 : 0),
      limp = !soft && S.damage >= LIMP;
    let steer = clamp(on('d', 'ArrowRight') - on('a', 'ArrowLeft') + (Tc.r || 0) - (Tc.l || 0) + G.stick[0], -1, 1),
      gas = Math.max(on('w', 'ArrowUp'), Tc.g || 0, G.trig[1]),
      brake = Math.max(on('s', 'ArrowDown'), Tc.b || 0, G.trig[0]),
      hand = Math.max(on(' '), Tc.hb || 0, G.btn.a ? 1 : 0);
    if (G.busy || home) {
      steer = gas = hand = 0;
      brake = G.busy ? 1 : 0.2;
    }
    if (!soft && S.damage > 0.55)
      steer = clamp(steer + (0.1 * Math.sin(t * 0.7) + 0.07) * Math.min(1, c.vx / 8), -1, 1);
    if (limp) hand *= 0.5;
    // watching the last run back: nothing is being driven
    const tv = replay.playing;
    const towed = slide.towing();
    if (towed) {
      steer = gas = hand = 0;
      brake = 0.15;
    } else if (live && !tv && !seat) slide.push(dt, { steer, gas, hand });
    if (towed < 4 && !tv && !seat) {
      step(c, live ? { steer, gas, brake, hand } : { steer: 0, gas: 0, brake: 1, hand: 0 }, dt);
      locate(c);
      const gr = -9.8 * (c.g_ || 0) * 0.8 * Math.cos(angle(c.o.h - c.h));
      if (Math.abs(c.vx) > 0.4 || !brake) c.vx += gr * dt;
      edges(c);
      locate(c);
      if (limp) c.dr *= 1 - Math.min(1, dt * 6);
    }
    if (live && !tv && !seat) slide.tow(dt);
    if (towed >= 4) locate(c);
    if (v.open && !flags.off && ((t > 4 && c.vx > 3) || t > 9)) flags.off = 1;
    if (!tv) for (const p of pals) pal(p, dt);
    if (fest && !tv) fest.line.step(dt, c);
    for (const q of tv ? [] : seat ? pals : [c, ...pals, ...(fest ? fest.line.cars : [])]) {
      trail(q, dt);
      seatCar(q, dt);
      lean(q);
      if (q.popped) {
        q.popped = 0;
        if (q === c) G.audio?.hit(3200, 0.05, 0.25);
      }
    }
    T.smoke.run(dt);
    if (!seat && !soft && S.damage >= 0.55 && Math.random() < dt * 5)
      T.smoke.add(c.x + Math.sin(c.h) * 1.9, c.y + 0.8, c.z - Math.cos(c.h) * 1.9, 0, 0, 0.35);
    T.bank.visible = uni.uSnow.value > 0.05;
    // eyes
    const wide = clamp(1.6 / cam.aspect, 1, 1.5),
      yaw = look.yaw * R3,
      pr = look.pitch * R3,
      sp = Math.hypot(c.vx, c.vy),
      going = sp > 4 && c.vx > 0 ? c.h + Math.atan2(c.vy, c.vx) * 0.62 : c.h,
      tilt = Math.atan(c.g_ || 0) * Math.cos(angle(c.o.h - c.h));
    cam3 = swing(c, cam3, going, dt);
    flags.shake = Math.max(0, (flags.shake || 0) - dt * 2);
    const sk = G.calm ? 0 : flags.shake * 0.12;
    flags.tilt = mix(flags.tilt ?? tilt, tilt, dt * 3);
    cam.up.set(0, 1, 0);
    if (towed) camM = 0;
    cockpit(
      c,
      !tv && camM && !towed && !((G.speaker && cast.some((p) => p.name === G.speaker)) || (G.busy && flags.who)),
      G,
      dt,
    );
    if (camM) {
      const y = c.h + yaw,
        q = pr - 0.05 + flags.tilt;
      V3.set(Math.sin(y) * Math.cos(q), Math.sin(q), -Math.cos(y) * Math.cos(q));
      cam.fov = 66 * mix(1, wide, 0.5);
    } else {
      flags.side = mix(flags.side || 0, towed > 1 ? 1.9 : 0, Math.min(1, dt * 1.2));
      const y = cam3 + yaw * 1.5 + flags.side,
        d = (kart ? 4.1 : 5.9) + sp * 0.045 + (c.camPull || 0) + flags.side * 1.8,
        cy = c.y + (kart ? 1.6 : 1.95) - pr * 1.6 - Math.sin(flags.tilt) * d * 0.75;
      cam.position.set(c.x - Math.sin(y) * d, cy, c.z + Math.cos(y) * d);
      const q = { x: cam.position.x, z: cam.position.z, i: c.i };
      locate(q);
      const lim = (q.u < 0 ? q.o.l : q.o.r) - 0.4;
      if (Math.abs(q.u) > lim && !(Math.abs(yaw + flags.side) > 0.8)) {
        const e = Math.sign(q.u) * (Math.abs(q.u) - lim);
        cam.position.x -= Math.cos(q.o.h) * e;
        cam.position.z -= Math.sin(q.o.h) * e;
      }
      cam.position.y = Math.max(cam.position.y, q.y + 0.9);
      V3.set(
        c.x + Math.sin(y) * 1.5 - cam.position.x,
        c.y + 0.95 - cam.position.y,
        c.z - Math.cos(y) * 1.5 - cam.position.z,
      ).normalize();
      cam.fov = (56 + Math.min(16, sp * 0.45)) * mix(1, wide, 0.5);
    }
    // somebody is talking to you: look at them, not at your own bumper
    {
      const who = cast.find((p) => p.name === G.speaker);
      if (who) flags.who = who;
      else if (!G.busy) flags.who = null;
      const q = flags.who;
      if (q) {
        const a = Math.atan2(c.x - q.x, -(c.z - q.z)),
          d = 2.3;
        cam.position.set(q.x + Math.sin(a) * d, q.y + 1.5, q.z - Math.cos(a) * d);
        V3.set(q.x - Math.cos(a) * 0.1 - cam.position.x, 1.36 - 1.5 + 0.02, q.z - cam.position.z).normalize();
        cam.fov = 44 * mix(1, wide, 0.5);
      }
    }
    if (tv) replay.step(live ? dt : 0, T, cam, c, mix(1, wide, 0.5));
    else if (seat) watch.frame(cam, pals, dt, mix(1, wide, 0.5), -look.yaw);
    else {
      cam.position.x += (Math.random() - 0.5) * sk;
      cam.position.y += (Math.random() - 0.5) * sk;
      cam.lookAt(W3.copy(cam.position).add(V3));
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
    }
    for (const p of cast) p.step(dt, t + p.x, [c.x, c.z], G.speaker === p.name);
    for (const p of folk) p.step(dt, t + p.x, [c.x, c.z]);
    if (live && fest && !flags.lent && t > 1.2 && !G.busy && !home) {
      flags.lent = 1;
      const who = cast[0]?.name || 'Organiser';
      G.talk(
        [
          {
            who,
            text: 'Matsuri weekend! Everybody runs in trains. Get in one.',
            choices: ways(),
          },
        ],
        () => {},
      );
    }
    if (live && ring && !flags.lent && t > 1.2 && !G.busy && !home) {
      flags.lent = 1;
      const who = cast[0]?.name || 'Organiser';
      G.talk(
        kart
          ? [
              { who, text: 'Park yours by the wall. The blue kart is yours tonight.' },
              { who, text: 'Old tyres, cold track. Flick the wheel and it goes sideways.' },
            ]
          : [
              { who, text: 'You drove all the way here in that? Leave it by the wall. Take my little one tonight.' },
              { who, text: 'There is drain pipe on the back tyres. It slides if you even look at a corner.' },
              { who, text: 'No charge. Just bring the keys back.' },
            ],
        () => {
          G.hint(
            G.padOn
              ? 'Steer and the back comes out. Keep the gas on to pull it straight'
              : 'Turn and the back comes out. Hold W and straighten the wheel to pull out of it',
          );
        },
      );
    }
    // light
    const Y = T.K,
      grey = Math.max(0, (G.sky?.cloud || 0) - Y.cloud) * 0.9,
      dim = 1 - 0.9 * grey,
      lum = (Y.hi.reduce((q, x) => q + x, 0) / 3) * 0.5 + (Y.lo.reduce((q, x) => q + x, 0) / 3) * 0.35,
      dull = (q) => q.map((x) => mix(x, lum, grey)),
      lo = dull(Y.lo),
      hi = dull(Y.hi);
    T.sky.u.uLo.value.set(...lo);
    T.sky.u.uHi.value.set(...hi);
    T.sky.u.uCl.value = mix(Y.cloud, 0.95, grey);
    uni.uDens.value = Y.dens;
    uni.uFog.value.setRGB(...lo);
    uni.uAmb.value.setRGB(...Y.amb);
    uni.uSC.value.set(...Y.sun.map((q) => q * dim));
    uni.uSD.value.set(...Y.at).normalize();
    pick(cam);
    const U = uni,
      order = seat ? pals : [c, ...pals];
    for (let i = 0; i < 4; i++) {
      const q = order[i];
      if (!q || T.day) {
        U.uHC.value[i].set(0, 0, 0);
        continue;
      }
      q.g.updateMatrixWorld(true);
      U.uHP.value[i].set(0, 0.62, -2.3).applyMatrix4(q.g.matrixWorld);
      U.uHD.value[i].set(0, -0.045, -1).transformDirection(q.g.matrixWorld);
      {
        const z = flags.who ? 0.3 : 1;
        U.uHC.value[i].set(2.9 * z, 2.5 * z, 1.9 * z);
      }
    }
    if (!live) return;
    if (seat) {
      // standing by the fence: hear them go past, and go home whenever you like
      cam.getWorldDirection(V3);
      let sq = 0;
      for (const q of pals) {
        const dx = q.x - cam.position.x,
          dz = q.z - cam.position.z,
          d = Math.hypot(dx, dz);
        q.snd?.set(d * 0.7, dx * -V3.z + dz * V3.x, 0, clamp((q.rpm - 900) / 5600, 0, 1));
        sq = Math.max(sq, (q.hot || 0) / (1 + (d / 22) ** 2));
      }
      G.audio?.drive({ rpm: 850, load: 0, engine: 0, v: 0, open: 0, radio: 0.2, inside: 0.3, squeal: sq * 0.3 });
      G.meter(null);
      if (home) {
        home += dt;
        G.goal('');
        G.prompt();
        this.closing = home > 0.4;
        if (home > 2) {
          this.done = true;
          this.hush();
          G.store();
        }
        return;
      }
      if (t > 2 && !flags.hi) {
        flags.hi = 1;
        G.hint(
          G.padOn
            ? 'RB for another spot, B to take the bus home'
            : matchMedia('(pointer: coarse)').matches
              ? 'Drag to look around. Move changes spot'
              : 'C for another spot, E to take the bus home',
        );
      }
      if (!G.busy) G.prompt('back', 'Take the bus home');
      G.goal('');
      return;
    }
    if (tv) {
      G.prompt();
      G.goal('');
      G.hint('');
      G.meter(null);
      G.audio?.drive({ rpm: c.rpm, load: 0.6, engine: 0.7, v: Math.hypot(c.vx, c.vy), radio: 1, open: 0.8, inside: 0 });
      return;
    }
    slide.frame(dt);
    // a drift run, a battle or a scored lap goes on the tape as you drive it
    if (replay.record(!!(slide.active() || run || slide.on), [c, ...pals], dt) && c.vx > 1)
      G.sub('', 'Pull up and stop to watch that back.', 5);
    cam.getWorldDirection(V3);
    let sq = c.hot || 0;
    for (const q of pals) {
      const dx = q.x - cam.position.x,
        dz = q.z - cam.position.z,
        d = Math.hypot(dx, dz);
      q.snd?.set(d * 0.7, dx * -V3.z + dz * V3.x, 0, clamp((q.rpm - 900) / 5600, 0, 1));
      sq = Math.max(sq, (q.hot || 0) / (1 + (d / 22) ** 2));
    }
    G.audio?.drive({
      rpm: c.rpm,
      load: c.load,
      engine: 1,
      pipe: exhaust(S.parts),
      turbo: turbo(S),
      radio: 1,
      inside: 1,
      v: sp,
      open: 0.8,
      seat: c.grass ? 1.6 : 0.6,
      squeal: sq * 0.3,
      frogs: v.sky === 'fog' ? 0.4 * warm() : 0,
      bugs: T.day && !uni.uSnow.value ? 0.5 * warm() : 0,
    });
    if (c.hot > 0.3 && (flags.rum = (flags.rum || 0) - dt) < 0) {
      flags.rum = 0.12;
      G.rumble(0, 0.16 + c.hot * 0.22, 140);
    }
    if (home) {
      home += dt;
      G.goal('');
      G.prompt();
      G.meter(null);
      this.closing = home > 0.4;
      if (home > 2) {
        this.next ||= { step: 6 };
        this.done = true;
        this.hush();
        G.store();
      }
      return;
    }
    if (t > 2 && !flags.hi) {
      flags.hi = 1;
      (soft ? [] : beat?.hello || HELLO[id]).forEach(([w, x]) => G.sub(w, x));
      if (found(G, id)) {
        G.sub('', 'You found the meet! You win ¥6,000.', 5);
      }
      G.hint(
        G.padOn
          ? 'RT gas, LT brake, A handbrake, RB camera'
          : matchMedia('(pointer: coarse)').matches
            ? 'Go, then tap Slide in a corner'
            : 'W gas, S brake, A D steer, Space handbrake, C camera',
      );
    }
    if (t > 11 && !flags.g && !lone && !soft && !slide.active()) {
      flags.g = 1;
      G.hint(
        G.padOn
          ? 'D-pad left: drift mode. D-pad right: flash your lights at somebody'
          : matchMedia('(pointer: coarse)').matches
            ? 'Drift mode and Flash lights are on the bar below'
            : 'G drift mode, L flash your lights at somebody',
      );
    }
    if (G.busy) {
      cur = null;
      return;
    }
    if (slide.towing()) {
      G.goal('');
      G.prompt();
      G.meter(null);
      cur = null;
      return;
    }
    if (slide.active()) {
      G.prompt();
      G.goal('');
      cur = null;
      return;
    }
    if (soft) G.meter(null);
    else if (!v.open) judge(dt);
    else {
      const p = pals[0];
      if (own.i > T.N - 26 && c.vx < 2.5 && !flags.end) {
        flags.end = 1;
        if (!lone) {
          const m = named(host),
            z = {
              x: c.x + Math.sin(c.h) * 4.4 + Math.cos(c.h) * 1.5,
              z: c.z - Math.cos(c.h) * 4.4 + Math.sin(c.h) * 1.5,
              i: c.i,
            };
          locate(z);
          m.at(z.x, z.z, c.h + Math.PI - 0.3, 'crossed');
          m.y = z.y;
          T.scene.add(m.g);
          T.movers.push(m.g);
          cast.push(m);
        }
        G.catchItem(id === 'crow' ? 'pass' : 'ridge');
        if (lone) flags.talked = 1;
        else if (beat) {
          const q = beat;
          beat = null;
          G.talk(q.scene(), () => {
            flags.talked = 1;
            story.finish(q);
          });
        } else
          G.talk(
            id === 'crow'
              ? [
                  {
                    who: 'Mio',
                    text:
                      G.save.damage > 0.5
                        ? 'You touched the rail. I heard it. The mountain heard it.'
                        : 'You stayed on your side. Most people do not, the first time.',
                  },
                  { who: 'Mio', text: 'Want a coffee? My treat.' },
                ]
              : [
                  { who: 'Kenji', text: 'Look how high up we are. You can see the clouds below us.' },
                  { who: 'Kenji', text: 'I come up here all the time. I love this road.' },
                ],
            () => {
              flags.talked = 1;
            },
          );
      }
    }
    const be = Math.abs(Math.atan2(c.vy, Math.max(0.1, c.vx)));
    if (sp > 6 && be > 0.26 && be < 1.9) {
      slideT += dt;
      if (slideT > 2) G.catchItem('mine');
    } else if (be < 0.12) slideT = 0;
    const at = cast.find((p) => Math.hypot(p.x - c.x, p.z - c.z) < (beat ? 10 : 7.5));
    cur =
      c.vx < 1.5 && at
        ? {
            label: `Talk to ${at.name}`,
            act: () => {
              if (beat) {
                const q = beat;
                beat = null;
                return G.talk(q.scene(), () => story.finish(q));
              }
              G.talk(
                [
                  {
                    who: at.name === "Kenji's mother" ? 'Kenji' : at.name,
                    text: fest
                      ? 'Get in a train. Nose to tail is the whole point.'
                      : ring
                        ? kart
                          ? 'You were sideways the whole back half. Go again.'
                          : 'How is it? Terrible, right? Go again as long as you like.'
                        : limp
                          ? 'That is not a car anymore. That is a story. Come on, home.'
                          : `Best today? ${S.best[id] ? S.best[id].toFixed(1) + '. ' : 'Nothing yet. '}${v.best[0][0]} has ${v.best[0][1]}.`,
                    choices: [
                      ...(!soft && S.damage >= 0.55 && !flags.taped
                        ? [
                            {
                              text: 'Can anybody fix this?',
                              do: () => {
                                flags.taped = 1;
                                S.damage = 0.4;
                                own.tune = tune(S.parts, S.damage, S);
                                G.store();
                                G.audio?.hit(2400, 0.2, 0.5);
                                G.sub('', 'A few people come over with tools and help you fix it up.', 6);
                              },
                            },
                          ]
                        : []),
                      ...(v.open || beat || kart || fest
                        ? []
                        : [
                            {
                              text: ring ? 'Give the keys back and drive my own' : 'Borrow a pipe night car',
                              do: () => {
                                track.next = { step: 8, o: { id, pvc: !ring } };
                                leave();
                              },
                            },
                          ]),
                      ...(v.open || lone || limp || soft
                        ? []
                        : [
                            { text: 'Drift contest, by myself', do: () => slide.contest(false) },
                            ...(pals.length
                              ? [{ text: `Drift contest, tandem with ${pals[0].name}`, do: () => slide.contest(true) }]
                              : []),
                          ]),
                      ...(fest ? ways() : []),
                      { text: 'One more lap' },
                      // nobody is judging anything on a soft night
                      ...(soft
                        ? []
                        : [
                            {
                              text: 'What do they look for?',
                              then: [{ who: at.name, text: 'Mostly angle and speed. And try not to hit anything.' }],
                            },
                          ]),
                      ...(G.mode === 'meet' || kart
                        ? []
                        : [
                            {
                              text: 'Drive on to another track',
                              then: onward(id, (next) => {
                                track.next = next;
                                leave();
                              }),
                            },
                          ]),
                      ...(replay.ready ? [{ text: 'Watch that last run', do: () => replay.play(G.padOn) }] : []),
                      { text: "Let's go home", then: wayHome(G, track, leave) },
                    ],
                  },
                ],
                () => {},
              );
            },
          }
        : replay.fresh && c.vx < 1.5
          ? { label: 'Watch the replay', act: () => replay.play(G.padOn) }
          : flags.talked && c.vx < 2
            ? { label: 'Head home', act: leave }
            : null;
    if (t > 8) {
      if (cur) G.prompt('back', cur.label);
      else G.hint('');
    }
    G.meter(run ? { label: `Judges ${now().toFixed(0)}`, v: now() / 100 } : null);
    G.goal(
      soft
        ? ''
        : limp && slide.on
          ? 'Stop drifting and take it home. Keep at it and you will need a tow'
          : limp
            ? 'The car is done for tonight. Stop next to somebody and talk to go home'
            : v.open
              ? flags.end || lone
                ? ''
                : `Follow ${host}`
              : beat
                ? beat.there
                : run
                  ? ''
                  : t < 25 && !S.best[id]
                    ? 'Slide one lap from the start line for a score'
                    : S.best[id]
                      ? `Your best here: ${S.best[id].toFixed(1)}. To go home, stop next to somebody and talk`
                      : 'Stop next to somebody to talk, or to go home',
    );
  },
  place: () => id,
  me: () =>
    own && {
      x: own.x,
      y: own.y,
      z: own.z,
      h: own.h,
      vx: Math.sin(own.h) * own.vx + Math.cos(own.h) * own.vy,
      vz: -Math.cos(own.h) * own.vx + Math.sin(own.h) * own.vy,
      s: own.steer,
    },
  chart() {
    if (!own || !T) return null;
    const p = T.P.filter((_, i) => i % 3 === 0).map((o) => [o.x, o.z]);
    if (!v.open) p.push(p[0]);
    return {
      me: seat ? [watch.at().x, watch.at().z, G.look.yaw] : [own.x, own.z, own.h],
      span: 340,
      lines: [{ p, c: '#8d83a0', w: 6 }],
      dots: pals.map((c) => [c.x, c.z, '#ff7ac8', 3.5]),
    };
  },
  end: () => ({ title: 'Morning', text: '' }),
  go(g, to, o) {
    t = to;
    if (o.f != null) {
      const a = T.at(o.f),
        p = T.pt(a, o.u || 0);
      Object.assign(own, { x: p[0], z: p[2], h: a.h + (o.turn || 0), vx: 0, vy: 0, r: 0, i: null }, o.set || {});
      locate(own, 1);
      cam3 = null;
    }
    if (o.off) flags.off = 1;
  },
  info: () => ({
    t,
    id,
    i: own?.i,
    u: own && +own.u.toFixed(1),
    v: own && +Math.hypot(own.vx, own.vy).toFixed(1),
    y: own && +own.y.toFixed(1),
    dmg: G?.save.damage,
    run: run && { s: +now().toFixed(1), far: +run.far.toFixed(0), hit: run.hit },
    pals: pals?.map((p) => [p.name, p.f | 0, +p.v.toFixed(1)].join(' ')),
    N: T?.N,
    home,
    trains:
      fest &&
      own &&
      fest.line.cars.map((q) => [q.train, Math.round(Math.hypot(q.x - own.x, q.z - own.z)), Math.round(q.v)]),
  }),
  T: () => T,
  own: () => own,
  palsList: () => pals,
};
function busHome() {
  // the same road back, from the window
  track.next = { step: 23, o: { route: id, bus: 1, back: 1 } };
  home = 0.01;
}
function leave() {
  replay.stop();
  G.save.damage = +G.save.damage.toFixed(3);
  G.store();
  home = 0.01;
  run = null;
}
