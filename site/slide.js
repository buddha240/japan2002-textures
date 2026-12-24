// Drift mode, out at the tracks and on the two passes. Off, you are only driving and nothing marks the car. On, walls count,
// your friends tell you when to stop, and if you don't, the tow truck comes. Battles and the drift contest switch it on for you.
import { TYPES, makeCar, makeTow, meetLook } from './cars.js';
import { makePerson, extra } from './people.js';
import { seatCar, angle } from './drive.js';
import { tune, state, LIMP } from './parts.js';
import { STEP } from './places.js';

const $ = (id) => document.getElementById(id);
// one friendly rival on each mountain
const RIVALS = {
  crow: {
    name: 'Nao',
    car: 'sedan',
    col: 1,
    who: 1,
    look: 3,
    hi: "I'm Nao. If you want to go down together, flash your lights.",
  },
  hawk: {
    name: 'Goro',
    car: 'curvy',
    col: 2,
    who: 4,
    look: 6,
    hi: "Goro. I'm up here most mornings. Flash me if you feel like it.",
  },
};
export const slide = { on: false };
let X,
  G,
  tow,
  driver,
  rival,
  man,
  st,
  lamps = 0;

const names = () => {
  const a = X.pals[0]?.name || X.host || 'Kenji',
    b = X.pals[1]?.name || (a === 'Tasha' ? 'Kenji' : 'Tasha');
  return [a, b];
};
const buttons = () => {
  const here = !!X && !X.lone;
  $('drift').hidden = $('flash').hidden = !here;
  $('drift').textContent = `Drift mode: ${slide.on ? 'on' : 'off'}`;
};
slide.hide = () => {
  $('drift').hidden = $('flash').hidden = true;
  tow?.snd?.stop();
  if (tow) tow.snd = null;
  X = null;
  slide.on = false;
  st = null;
};
slide.begin = (ctx) => {
  X = ctx;
  G = X.G;
  slide.on = false;
  st = { strain: 0, tow: 0, t: 0, run: null, was: false, hi: 0 };
  rival = man = tow = driver = null;
  lamps = 0;
  const q = X.v.open && !X.lone && !X.beat && RIVALS[X.id];
  if (q) {
    const f = 52,
      a = X.T.at(f),
      u = -(a.l - 1.25),
      p = X.T.pt(a, u);
    rival = X.add(makeCar(q.car, TYPES[q.car].cols[q.col % TYPES[q.car].cols.length], false, meetLook(q.look, q.car)));
    Object.assign(rival, X.zero, {
      name: q.name,
      q,
      x: p[0],
      y: p[1],
      z: p[2],
      h: a.h,
      o: a,
      g_: a.g,
      f,
      off: u,
      lane: 0,
      v: 0,
      rpm: 0,
      skill: 0.95,
      wild: 1,
      sl: 0,
    });
    seatCar(rival, 0.016);
    const m = X.T.pt(X.T.at(f - 2), -(X.T.at(f - 2).l - 0.45));
    man = makePerson({ ...extra(q.who), name: q.name, smoke: 0 }).at(m[0], m[2], a.h + Math.PI / 2, 'crossed');
    man.y = m[1];
    X.T.scene.add(man.g);
    X.T.movers.push(man.g);
    X.cast.push(man);
  }
  buttons();
};
slide.parked = () => (rival && !X.pals.includes(rival) ? [rival] : []);
slide.active = () => st?.run;
slide.towing = () => st?.tow || 0;

slide.toggle = () => {
  if (!X || X.lone || st.tow) return;
  slide.on = !slide.on;
  G.audio?.tick?.();
  if (!slide.on && st.run) end(null);
  buttons();
  G.hint(
    slide.on
      ? 'Drift mode is on. Walls mark the car now, so listen to your friends'
      : 'Drift mode is off. Just driving, nothing marks the car',
  );
};

// ---- damage, the same way the docks do it
slide.hurt = (hit) => {
  if (st?.run) st.run.chain = 0;
  if (!slide.on || st.tow) return;
  const S = G.save,
    own = X.own,
    was = state(S.damage);
  S.damage = Math.min(1, S.damage + Math.max(0, hit - 1.5) * 0.011);
  own.tune = tune(S.parts, S.damage, S);
  const now = state(S.damage),
    [a, b] = names();
  if (was === 'limping' && hit > 2) strain(0.3);
  if (now === was) return;
  G.store();
  if (now === 'scuffed') G.sub(b, "That'll buff out.");
  else if (now === 'hurt') G.sub(a, "Something's dragging on your car. Take it easy for a bit.");
  else {
    G.sub(a, "That's enough. Stop drifting and get it home.", 5);
    G.catchItem('limp');
    if (st.run) end(null);
  }
};
function strain(v) {
  if (st.tow) return;
  const was = st.strain,
    [a, b] = names();
  st.strain = Math.min(1, was + v);
  if (!was && st.strain) G.sub(a, "That doesn't sound good. No more drifting, just take it home!");
  else if (was < 0.5 && st.strain >= 0.5) G.sub(b, "Your car's smoking! Take it easy.");
  if (st.strain < 1) return;
  st.tow = 1;
  st.t = 0;
  if (st.run) end(null);
  G.save.damage = 1;
  G.store();
  G.audio?.hit(180, 0.5, 0.5, 'lowpass');
  G.rumble(1, 1, 500);
  X.flags.shake = 1;
  G.sub(a, "Don't worry about it. I'll call a tow truck.", 5);
}
// ignoring them: handbrake, or hard on the gas and the wheel, with a car that's had enough
slide.push = (dt, inp) => {
  if (!slide.on || st.tow || G.save.damage < LIMP) return;
  const c = X.own;
  if (inp.hand && c.vx > 3) strain(dt * 0.55);
  if (inp.gas > 0.8 && Math.abs(inp.steer) > 0.7 && c.vx > 7) strain(dt * 0.1);
};

// ---- the tow truck comes down the road behind you
const along = (f, u) => {
  const n = X.T.N,
    i = Math.max(0, Math.min(n - 1.01, X.v.open ? f : ((f % n) + n) % n)),
    a = X.T.at(Math.floor(i)),
    b = X.T.at(Math.floor(i) + 1),
    k = i % 1,
    h = a.h + angle(b.h - a.h) * k;
  return {
    x: a.x + (b.x - a.x) * k + Math.cos(h) * u,
    y: a.y + (b.y - a.y) * k,
    z: a.z + (b.z - a.z) * k + Math.sin(h) * u,
    h,
    slope: a.g,
  };
};
function seatTruck(dt) {
  const p = along(tow.f, tow.u);
  Object.assign(tow, p);
  tow.g.position.set(p.x, p.y, p.z);
  tow.g.rotation.order = 'YXZ';
  tow.g.rotation.set(Math.atan(p.slope || 0), -p.h, 0);
  tow.beacon.visible = Math.sin(st.t * 9) > -0.2;
  tow.spin -= (tow.v * dt) / 0.4;
  for (const [w, m] of tow.wheels) w.rotation.x = m > 0 ? tow.spin : -tow.spin;
  const cam = G.cam.position;
  tow.snd?.set(Math.hypot(p.x - cam.x, p.z - cam.z), 0, 0, 0.2 + tow.v * 0.03);
}
slide.tow = (dt) => {
  if (!st?.tow) return;
  const c = X.own;
  st.t += dt;
  if (st.tow === 1) {
    c.vx *= Math.exp(-dt * 1.4);
    c.vy *= Math.exp(-dt * 3);
    c.r *= Math.exp(-dt * 3);
    if (st.t > 6) {
      st.tow = 2;
      st.t = 0;
      tow = makeTow();
      Object.assign(tow, { f: c.f - 30, u: c.u, v: 10, spin: 0 });
      X.T.scene.add(tow.g);
      X.T.movers.push(tow.g);
      tow.snd = G.audio?.car([44, 2, 'triangle']);
      seatTruck(dt);
    }
  } else if (st.tow === 2) {
    const want = Math.max(0, c.f - 4.4),
      d = (want - tow.f) * STEP;
    tow.v = Math.min(11, 0.8 + Math.abs(d) * 0.7);
    tow.f += (Math.sign(d) * Math.min(Math.abs(d), tow.v * dt)) / STEP;
    seatTruck(dt);
    if (Math.abs(d) < 0.4 || st.t > 16) {
      st.tow = 3;
      tow.v = 0;
      const p = along(tow.f + 1, tow.u + (tow.u > 0 ? -1.9 : 1.9));
      driver = makePerson({
        ...extra(2),
        smoke: 0,
        pose: 'stand',
        name: 'Driver',
        hair: 'cap',
        cap: [0.45, 0.17, 0.02],
        top: [0.1, 0.14, 0.24],
        leg: [0.1, 0.14, 0.24],
      }).at(p.x, p.z, p.h, 'stand');
      driver.y = p.y;
      X.T.scene.add(driver.g);
      X.T.movers.push(driver.g);
      X.cast.push(driver);
      G.talk(
        [
          { who: 'Driver', text: 'お待たせいたしました。\n"Thank you for waiting."' },
          {
            who: 'Driver',
            text: 'どうしました？\n"What happened?"',
            choices: [
              {
                text: 'I hit the wall',
                then: [{ who: 'Driver', text: '大丈夫、よくあります。\n"That\'s okay, it happens a lot."' }],
              },
              {
                text: "I didn't stop when they told me to",
                then: [{ who: 'Driver', text: 'ははは。楽しかったでしょう。\n"Ha ha! I bet it was fun, though."' }],
              },
            ],
          },
        ],
        () =>
          G.cut(() => {
            st.tow = 4;
            st.t = 0;
            driver.g.visible = false;
            G.catchItem('tow');
            G.sub(names()[0], "I'll ride back with you.");
          }, 0.8),
      );
    }
  } else {
    if (st.tow === 4) {
      tow.v = Math.min(9, st.t * 3);
      tow.f += (tow.v * dt) / STEP;
    }
    seatTruck(dt);
    if (st.tow === 4) {
      c.x = tow.x - Math.sin(tow.h) * tow.back;
      c.z = tow.z + Math.cos(tow.h) * tow.back;
      c.y = tow.y + tow.bed;
      c.h = tow.h;
      c.g_ = tow.slope;
      c.vx = c.vy = c.r = c.steer = 0;
      c.rpm = 0;
      if (st.t > 9 && !st.gone) {
        st.gone = 1;
        G.save.towed = 1;
        G.save.damage = 1;
        G.store();
        X.leave();
      }
    }
  }
};

// ---- flashing your lights at somebody, and what follows
slide.flash = () => {
  if (!X || X.lone || st.tow) return;
  lamps = 0.9;
  G.audio?.tick?.();
  const c = X.own;
  if (st.run)
    return G.hint(
      st.run.kind === 'battle' ? 'To call it off, turn drift mode off' : 'Enjoy the lap. Turn drift mode off to stop',
    );
  const near = [...slide.parked(), ...X.pals]
    .map((p) => [Math.hypot(p.x - c.x, p.z - c.z), p])
    .sort((a, b) => a[0] - b[0])[0];
  if (!near || near[0] > 30 || X.beat) return G.hint('Get close to somebody, then flash your lights');
  const p = near[1];
  if (p === rival && !X.pals.includes(p)) {
    X.pals.push(p);
    man.g.visible = false;
    X.cast.splice(X.cast.indexOf(man), 1);
    p.snd = G.audio?.car([80, 2, 'sawtooth']);
    p.rpm = 2000;
  }
  start('battle', p);
  G.sub(p.name, p.q ? "All right. Let's go!" : 'Oh, you want to go? Okay, go!');
};
const wrap = (d) => (X.v.open ? d : ((d + X.T.N * 1.5) % X.T.N) - X.T.N / 2);
function start(kind, p, tandem) {
  const was = st.run ? st.was : slide.on;
  st.was = was;
  slide.on = true;
  buttons();
  st.run = {
    kind,
    p,
    tandem,
    t: 0,
    last: X.own.f,
    lastP: p?.f,
    far: 0,
    gap: p ? wrap(X.own.f - p.f) * STEP : 0,
    heat: 0,
    beat: 0,
    pts: 0,
    chain: 0,
    long: 0,
    off: 0,
  };
  if (p) p.battle = true;
}
// the contest: one lap, points for every slide, more the longer you hold it
slide.contest = (tandem) => {
  if (!X || X.lone || X.v.open || st.tow || G.save.damage >= LIMP) return;
  const c = X.own,
    put = (q, f, u) => {
      const a = along(f, u);
      Object.assign(q, { x: a.x, z: a.z, y: a.y, h: a.h, f, i: null });
    };
  put(c, 8, 1.2);
  Object.assign(c, { vx: 6, vy: 0, r: 0, dr: 0 });
  X.locate(c, 1);
  const lead = tandem ? X.pals[0] : null;
  X.pals.forEach((p, i) => {
    const f = p === lead ? 15 : 8 + X.T.N * (0.45 + i * 0.12);
    Object.assign(p, { f: f % X.T.N, v: p === lead ? 7 : p.v, sl: 0 });
    X.pal(p, 0.001);
  });
  X.cam();
  start('contest', lead, !!lead);
  G.say(
    lead ? '追走' : '単走',
    lead
      ? `Tandem. Stay close to ${lead.name} and slide together`
      : 'Single. One lap, hold each slide as long as you like',
    true,
  );
};
function end(how) {
  const r = st.run;
  if (!r) return;
  st.run = null;
  if (r.p) r.p.battle = false;
  slide.on = st.was;
  buttons();
  G.meter(null);
  if (how == null) return;
  const S = G.save;
  if (r.kind === 'battle') {
    const n = r.p.name;
    if (how > 6) {
      G.say('勝ち', `You beat ${n}`, true);
      G.sub(n, 'Ha, you got me. That was fun.');
      (S.beat ||= {})[n] = 1;
    } else if (how < -6) {
      G.say('また今度', `${n} got away this time`, true);
      G.sub(n, 'That was close. Flash me again whenever.');
    } else {
      G.say('引き分け', `Dead even with ${n}`, true);
      G.sub(n, 'Neck and neck. Again sometime?');
    }
  } else {
    const key = `${X.id}.${r.tandem ? 2 : 1}`,
      pts = Math.round(r.pts),
      old = (S.con ||= {})[key] || 0;
    if (pts > old) S.con[key] = pts;
    G.say(
      `${pts} 点`,
      `Longest slide ${r.long.toFixed(1)} seconds${pts > old && old ? '. Your best here' : old ? `. Your best is ${old}` : ''}`,
      true,
    );
    G.sub(
      names()[0],
      r.long > 4
        ? 'That long one was so good!'
        : pts > 200
          ? 'Nice. Hold it a little longer next time.'
          : 'Good start. Pull the handbrake going in.',
    );
  }
  slide.on = st.was;
  G.store();
  buttons();
  G.audio?.horn(380, 0.04);
}

slide.frame = (dt) => {
  if (!X) return;
  lamps = Math.max(0, lamps - dt);
  const c = X.own,
    on = lamps > 0 && Math.sin(lamps * 22) > 0;
  if (c.beam) c.beam.visible = on ? X.T.day : !X.T.day;
  if (rival && !X.pals.includes(rival) && !st.hi && Math.hypot(rival.x - c.x, rival.z - c.z) < 26) {
    st.hi = 1;
    G.sub(rival.name, rival.q.hi, 6);
  }
  const r = st.run;
  if (!r || G.busy) return;
  r.t += dt;
  const N = X.T.N,
    sp = Math.hypot(c.vx, c.vy),
    be = sp > 4 ? Math.abs(Math.atan2(c.vy, Math.max(0.1, c.vx))) : 0,
    sliding = sp > 6 && be > 0.24 && be < 1.9 && !c.grass;
  const d = wrap(c.f - r.last);
  r.last = c.f;
  r.far += d;
  let pd = 0;
  if (r.p) {
    pd = wrap(r.p.f - r.lastP);
    r.lastP = r.p.f;
    r.gap += (d - pd) * STEP;
  }
  const p = r.p,
    apart = p ? Math.hypot(p.x - c.x, p.z - c.z) : 1e9;
  if (p)
    p.boost =
      r.kind === 'contest' ? G.clamp(1 - (-r.gap - 10) / 60, 0.55, 1) : r.gap < -18 ? 0.9 : r.gap > 18 ? 1.12 : 1;
  const done = X.v.open ? c.i > N - 30 : r.far >= N;
  if (r.kind === 'battle') {
    r.heat = G.clamp(r.heat + dt * (Math.abs(r.gap) < 14 ? (sliding ? 0.16 : 0.08) : -0.06), 0, 1);
    if (r.heat > 0.55 && (r.beat -= dt) < 0) {
      r.beat = 1.05 - r.heat * 0.55;
      G.rumble(0.05 + r.heat * 0.2, 0.05, 90);
    }
    const m = Math.abs(r.gap).toFixed(0);
    G.meter({
      label: `${Math.abs(r.gap) < 3 ? 'Side by side' : r.gap > 0 ? `You lead by ${m} m` : `${p.name} leads by ${m} m`}${r.heat > 0.75 ? '  熱い！' : ''}`,
      v: 0.5 + r.gap / 110,
      lo: 0.49,
      hi: 0.51,
      color: `hsl(${30 - r.heat * 26} 100% ${58 - r.heat * 8}%)`,
    });
    if (Math.abs(r.gap) > 55 || done) end(r.gap);
  } else {
    if (sliding) {
      r.off = 0;
      r.chain += dt;
      r.long = Math.max(r.long, r.chain);
      r.pts +=
        dt * G.clamp(be / 0.6, 0.3, 1) * sp * (1 + Math.min(r.chain, 6) / 3) * (r.tandem && apart < 12 ? 1.5 : 1);
    } else if ((r.off += dt) > 0.4) r.chain = 0;
    G.meter({
      label: `${Math.round(r.pts)} 点${r.chain > 0.6 ? `  sliding ${r.chain.toFixed(1)} s` : r.tandem && apart < 12 ? '  close!' : ''}`,
      v: r.far / N,
    });
    if (done) end(0);
  }
};
