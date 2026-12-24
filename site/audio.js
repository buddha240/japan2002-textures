import { makeRadio } from './radio.js';
import { rng } from './common.js';
// Every sound is made here, live: the bus, the wet road, the tunnel, and each car as it goes by.
export function makeAudio() {
  const A = new (window.AudioContext || window.webkitAudioContext)(),
    out = A.createGain(),
    comp = A.createDynamicsCompressor();
  out.gain.value = 0;
  out.connect(comp).connect(A.destination);
  const noise = A.createBuffer(1, A.sampleRate * 3, A.sampleRate),
    nd = noise.getChannelData(0);
  let b = 0;
  for (let i = 0; i < nd.length; i++) {
    b = b * 0.6 + (Math.random() * 2 - 1) * 0.4;
    nd[i] = b * 1.6;
  }
  const N = (type, f, q, g, to) => {
    const s = A.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    s.start(0, Math.random() * 2);
    const l = A.createBiquadFilter();
    l.type = type;
    l.frequency.value = f;
    l.Q.value = q;
    const v = A.createGain();
    v.gain.value = g;
    s.connect(l).connect(v).connect(to);
    return { f: l.frequency, g: v.gain };
  };
  const O = (type, f, g, to) => {
    const o = A.createOscillator();
    o.type = type;
    o.frequency.value = f;
    const v = A.createGain();
    v.gain.value = g;
    o.connect(v).connect(to);
    o.start();
    return { f: o.frequency, g: v.gain, o };
  };
  // tunnel echo
  const ir = A.createBuffer(2, A.sampleRate * 1.8, A.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.6);
  }
  const verb = A.createConvolver();
  verb.buffer = ir;
  const vg = A.createGain();
  vg.gain.value = 0;
  verb.connect(vg).connect(out);
  const world = A.createBiquadFilter();
  world.type = 'lowpass';
  world.frequency.value = 1500;
  world.connect(out);
  world.connect(verb);
  const cab = A.createGain();
  cab.connect(out);
  const carG = A.createGain();
  carG.gain.value = 0;
  carG.connect(out);
  const lp = A.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 170;
  lp.connect(cab);
  const e1 = O('sawtooth', 41, 0.16, lp),
    e2 = O('triangle', 61.8, 0.16, lp),
    e3 = O('sine', 20.5, 0.14, lp);
  const road = N('lowpass', 260, 0.4, 0.34, cab),
    wet = N('bandpass', 2300, 0.5, 0.03, cab),
    roar = N('bandpass', 520, 0.6, 0.0, world);
  // what's on your headphones: slow, quiet, slightly worn
  const music = A.createGain();
  music.gain.value = 0.0;
  const mf = A.createBiquadFilter();
  mf.type = 'lowpass';
  mf.frequency.value = 2100;
  music.connect(mf).connect(out);
  const mv = A.createGain();
  mv.gain.value = 0.35;
  mf.connect(verb2()).connect(mv).connect(out);
  function verb2() {
    const c = A.createConvolver();
    c.buffer = ir;
    return c;
  }
  const hz = (n) => 440 * 2 ** ((n - 69) / 12),
    chords = [
      [50, 57, 61, 64, 66],
      [47, 54, 57, 62, 66],
      [43, 50, 54, 57, 62],
      [45, 52, 55, 59, 64],
    ],
    tune = [73, 0, 69, 66, 0, 64, 0, 0, 69, 0, 66, 62, 0, 0, 64, 0];
  let step = 0,
    next = 0,
    own = null;
  const key = (n, t, v, len) => {
    const o = A.createOscillator(),
      o2 = A.createOscillator(),
      g = A.createGain();
    o.type = 'sine';
    o2.type = 'triangle';
    o.frequency.value = hz(n);
    o2.frequency.value = hz(n) * 2.003;
    const g2 = A.createGain();
    g2.gain.value = 0.12;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(g);
    o2.connect(g2).connect(g);
    g.connect(music);
    o.start(t);
    o2.start(t);
    o.stop(t + len);
    o2.stop(t + len);
    o.detune.value = (Math.random() - 0.5) * 9;
  };
  const seq = () => {
    if (!['bus', 'map'].includes(api.id)) {
      radio.tick();
      return;
    }
    if (own) return;
    const S = 0.4;
    while (next < A.currentTime + 0.3) {
      if (next < A.currentTime) next = A.currentTime + 0.05;
      const bar = Math.floor(step / 8) % 4,
        k = step % 8,
        c = chords[bar];
      if (k === 0) c.forEach((n, i) => key(n, next + i * 0.022, i ? 0.05 : 0.1, 3.4));
      if (k === 5) key(c[2] + 12, next, 0.03, 1.6);
      const m = tune[step % 16];
      if (m && step > 31 && step % 64 < 48) key(m, next, 0.055, 1.9);
      if (step > 15 && k % 2) {
        const s = A.createBufferSource(),
          g = A.createGain(),
          f = A.createBiquadFilter();
        s.buffer = noise;
        f.type = 'highpass';
        f.frequency.value = 6500;
        g.gain.setValueAtTime(0.035, next);
        g.gain.exponentialRampToValueAtTime(0.0006, next + 0.05);
        s.connect(f).connect(g).connect(music);
        s.start(next, Math.random());
        s.stop(next + 0.06);
      }
      step++;
      next += S;
    }
  };

  // ---- a four cylinder is a string of bangs, not a tone. Each loop below is two seconds of them at one engine speed:
  // no two quite alike in size or timing, a pipe ringing briefly after each, and a puff of air in every one.
  const REFS = [900, 2400, 4800],
    strokes = new Map();
  const stroke = (ref) => {
    if (strokes.has(ref)) return strokes.get(ref);
    const sr = A.sampleRate,
      rate = ref / 30,
      cycles = Math.round(rate),
      len = Math.round((cycles / rate) * 2 * sr),
      buf = A.createBuffer(1, len, sr),
      d = buf.getChannelData(0),
      R = rng(ref),
      lumpy = ref < 1500 ? 1 : ref < 3500 ? 0.45 : 0.22,
      gap = len / (cycles * 2),
      CYL = [1, 0.72, 0.9, 0.66];
    for (let k = 0; k < cycles * 2; k++) {
      const at = k * gap + (R() - 0.5) * gap * 0.07 * lumpy,
        amp = (1 - lumpy * (1 - CYL[k % 4])) * (1 + (R() - 0.5) * 0.34 * lumpy),
        f = 78 + (R() - 0.5) * 9 + (k % 4) * 3,
        tail = Math.min(sr * 0.085, gap * 3);
      let z = 0;
      for (let i = 0; i < tail; i++) {
        const x = i / sr,
          up = Math.min(1, x * 900);
        z = z * 0.72 + (R() * 2 - 1) * 0.28;
        d[(((Math.round(at) + i) % len) + len) % len] +=
          amp *
          up *
          (Math.sin(x * f * 6.2832) * Math.exp(-x * 62) +
            0.55 * Math.sin(x * f * 2.37 * 6.2832 + 1.1) * Math.exp(-x * 105) +
            z * 0.7 * Math.exp(-x * 190));
      }
      const tap = Math.round(at + gap * 0.55);
      for (let i = 0; i < sr * 0.004; i++)
        d[(tap + i + len) % len] += (R() - 0.5) * 0.04 * lumpy * Math.exp((-i / sr) * 1400);
    } // the valves, faintly
    let mean = 0;
    for (const v of d) mean += v;
    mean /= len;
    let sq = 0;
    for (let i = 0; i < len; i++) {
      d[i] -= mean;
      sq += d[i] * d[i];
    }
    const g = 0.34 / Math.sqrt(sq / len);
    for (let i = 0; i < len; i++) d[i] = Math.tanh(d[i] * g);
    strokes.set(ref, buf);
    return buf;
  };
  const play = (ref, to) => {
    const s = A.createBufferSource(),
      g = A.createGain();
    s.buffer = stroke(ref);
    s.loop = true;
    g.gain.value = 0;
    s.connect(g).connect(to);
    s.start(0, Math.random() * 1.5);
    return { s, g: g.gain, ref };
  };

  // ---- up north: an engine you sit behind, frogs, a crossing bell, a train, the sea, a jet
  const loop = (sec, fill) => {
    const buf = A.createBuffer(1, (A.sampleRate * sec) | 0, A.sampleRate);
    fill(buf.getChannelData(0), A.sampleRate);
    const s = A.createBufferSource();
    s.buffer = buf;
    s.loop = true;
    s.start();
    return s;
  };
  const lane = (src, to, hz) => {
    const g = A.createGain();
    g.gain.value = 0;
    if (hz) {
      const f = A.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = hz;
      src.connect(f).connect(g).connect(to);
      g.f = f.frequency;
    } else src.connect(g).connect(to);
    return g;
  };
  let north = null;
  const outside = A.createBiquadFilter();
  outside.type = 'lowpass';
  outside.frequency.value = 900;
  outside.connect(carG);
  const echo = A.createGain();
  echo.gain.value = 0.16;
  outside.connect(echo).connect(verb);
  function buildNorth() {
    const ef = A.createBiquadFilter();
    ef.type = 'lowpass';
    ef.frequency.value = 500;
    ef.Q.value = 0.8;
    const boom = A.createBiquadFilter();
    boom.type = 'peaking';
    boom.frequency.value = 110;
    boom.Q.value = 0.9;
    boom.gain.value = 3;
    const eg = A.createGain();
    eg.gain.value = 0;
    boom.connect(ef).connect(eg).connect(carG);
    const revs = REFS.map((ref) => play(ref, boom)),
      spool = N('bandpass', 1500, 0.45, 0, outside),
      hum = N('lowpass', 210, 0.4, 0, carG),
      wind = N('bandpass', 700, 0.4, 0, carG);
    // the part of an exhaust that isn't low: the same bangs again, only their crackle
    const rf = A.createBiquadFilter();
    rf.type = 'bandpass';
    rf.frequency.value = 1500;
    rf.Q.value = 0.8;
    const rg = A.createGain();
    rg.gain.value = 0;
    rf.connect(rg).connect(carG);
    for (const r of revs) {
      const tap = A.createGain();
      tap.gain.value = 1;
      r.s.connect(tap);
      r.tap = tap.gain;
      tap.gain.value = 0;
      tap.connect(rf);
    }
    const frogs = lane(
      loop(7, (d, sr) => {
        for (let k = 0; k < 150; k++) {
          const f = 850 + (k % 11) * 95 + Math.random() * 30,
            v = 0.1 + Math.random() * 0.12,
            n = 3 + (k % 4),
            p0 = Math.random() * d.length;
          for (let j = 0; j < n; j++)
            for (let i = 0; i < sr * 0.045; i++) {
              const q = ((p0 + j * sr * 0.066 + i) | 0) % d.length,
                e = Math.sin((i / (sr * 0.045)) * Math.PI);
              d[q] +=
                Math.sign(Math.sin((i / sr) * f * 6.2832)) * e * e * v * 0.35 +
                Math.sin((i / sr) * f * 12.566) * e * v * 0.4;
            }
        }
      }),
      outside,
    );
    const bell = lane(
      loop(0.92, (d, sr) => {
        for (const [o, f] of [
          [0, 705],
          [0.46, 640],
        ])
          for (let i = 0; i < sr * 0.45; i++) {
            const x = i / sr;
            d[(o * sr + i) | 0] +=
              (Math.sin(x * f * 6.2832) +
                0.6 * Math.sin(x * f * 2.76 * 6.2832) +
                0.3 * Math.sin(x * f * 5.4 * 6.2832)) *
              Math.exp(-x * 11) *
              0.4;
          }
      }),
      outside,
    );
    const train = lane(
      loop(1.1, (d, sr) => {
        let z = 0;
        for (let i = 0; i < d.length; i++) {
          z = z * 0.93 + (Math.random() - 0.5) * 0.3;
          d[i] = z;
        }
        for (const o of [0, 0.13, 0.55, 0.68])
          for (let i = 0; i < sr * 0.09; i++)
            d[(o * sr + i) | 0] +=
              (Math.random() - 0.5) * 1.4 * Math.exp((-i / sr) * 45) +
              Math.sin((i / sr) * 95 * 6.2832) * Math.exp((-i / sr) * 30) * 0.8;
      }),
      outside,
    );
    const bugs = lane(
      loop(6, (d, sr) => {
        let y1 = 0,
          y2 = 0;
        const R = Math.exp((-Math.PI * 1100) / sr),
          C = 2 * R * Math.cos((6.2832 * 4300) / sr);
        for (let i = 0; i < d.length; i++) {
          const x = i / sr,
            w = (0.5 - 0.5 * Math.cos(x * 1.0472)) * 0.7 + 0.3,
            y = (Math.random() * 2 - 1) * 0.22 + C * y1 - R * R * y2;
          y2 = y1;
          y1 = y;
          d[i] = y * (0.55 + 0.45 * Math.sin(x * 62 * 6.2832)) * w * 0.1;
        }
      }),
      outside,
    ); // cicadas: rough air, no pure tone
    const sq = N('bandpass', 1150, 5, 0, outside),
      sq2 = N('bandpass', 1730, 7, 0, outside);
    const sea = N('lowpass', 480, 0.3, 0, outside),
      jet = N('lowpass', 300, 0.7, 0, carG),
      jet2 = N('bandpass', 1900, 0.5, 0, outside);
    return { rf, rg, sq, sq2, bugs, revs, boom, spool, ef, eg, hum, wind, frogs, bell, train, sea, jet, jet2 };
  }

  const radio = makeRadio(A, out, noise);
  // higurashi, a real recording (see README.md). Fetched only once there is a night to hear them in
  let higurashi, hg;
  // small sounds for hands and menus
  const tone = (f, v, len, type = 'sine', to = out, at = 0, f2) => {
    const t = A.currentTime + at,
      o = A.createOscillator(),
      g = A.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0006, t + len);
    o.connect(g).connect(to);
    o.start(t);
    o.stop(t + len + 0.02);
  };
  let bed,
    nightKind = '',
    nightAt = 0;
  const many = (n, f) => {
    for (let i = 0; i < n; i++) f(i);
  };
  const ONCE = {
    // a wind bell under the eaves
    chime: () =>
      many(3, (i) => tone(2100 + Math.random() * 900, 0.012, 1.6, 'sine', out, i * (0.12 + Math.random() * 0.3))),
    owl: () =>
      [0, 0.55, 0.8].forEach((at, i) => tone(i ? 370 : 410, 0.022, i === 1 ? 0.18 : 0.4, 'sine', out, at, 340)),
    dog: () => [0, 0.32].forEach((at) => tone(520, 0.009, 0.13, 'sawtooth', out, at, 260)),
    horn: () => [110, 165].forEach((f) => tone(f, 0.02, 2.6, 'triangle', out)),
    buoy: () => many(2, (i) => tone(660, 0.014, 1.4, 'sine', out, i * 1.1)),
    crossing: () => many(10, (i) => tone(i % 2 ? 620 : 705, 0.006, 0.22, 'square', out, i * 0.46)),
    scooter: () => {
      tone(95, 0.01, 2.4, 'sawtooth', out, 0, 210);
      tone(210, 0.008, 2.2, 'sawtooth', out, 2.3, 80);
    },
    bird: () => many(4, (i) => tone(2600 + Math.random() * 900, 0.01, 0.09, 'sine', out, i * 0.14, 3900)),
    crow: () => many(3, (i) => tone(720, 0.008, 0.24, 'sawtooth', out, i * 0.42, 540)),
  };
  const SOUNDS = {
    mountain: { crickets: 0.5, wind: 1, now: ['owl'] },
    forest: { crickets: 1, wind: 0.4, now: ['owl'] },
    fields: { crickets: 1, wind: 0.3, now: ['dog', 'crossing'] },
    coast: { waves: 1, wind: 0.4, now: ['buoy'] },
    harbour: { waves: 0.6, hum: 0.5, now: ['horn', 'buoy'] },
    town: { hum: 0.5, crickets: 0.3, now: ['dog', 'crossing', 'scooter'] },
    city: { hum: 1, now: ['scooter', 'crossing'] },
    shrine: { crickets: 0.6, wind: 0.5, now: ['chime', 'chime', 'owl'] },
    teahouse: { crickets: 0.3, now: ['chime'] },
    lake: { waves: 0.3, crickets: 0.9, now: ['owl', 'buoy'] },
    airport: { wind: 0.5, hum: 0.3, crickets: 0.4, now: ['buoy'] },
    spring: { water: 1, crickets: 0.5, now: ['owl'] },
  };
  const plane = N('lowpass', 420, 0.3, 0, out),
    pour = N('bandpass', 900, 1.6, 0, out),
    VOICE = { Dex: 150, Tasha: 235, Kenji: 175, Mio: 250, 'Mr. Sato': 118, Clerk: 220 };

  // what each exhaust does to the same engine: loudness, how open it is, how much low end, rasp and where it sits, and whether it pops when you lift
  const PIPE = {
    '': { v: 1, cut: 1, low: 0.3, q: 1.2, rasp: 0, hz: 1500, pop: 0 },
    pipe: { v: 1.5, cut: 1.25, low: 0.46, q: 1.8, rasp: 0.05, hz: 900, pop: 0.4 },
    twin: { v: 1.15, cut: 0.8, low: 0.44, q: 0.8, rasp: 0, hz: 700, pop: 0 },
    titan: { v: 1.35, cut: 1.7, low: 0.16, q: 2.4, rasp: 0.2, hz: 2300, pop: 0.8 },
    open: { v: 1.85, cut: 1.9, low: 0.5, q: 1.1, rasp: 0.26, hz: 1500, pop: 1.2 },
  };
  const puff = (t, f, v) => {
    const s = A.createBufferSource(),
      q = A.createBiquadFilter(),
      g = A.createGain();
    s.buffer = noise;
    q.type = 'bandpass';
    q.Q.value = 0.7;
    q.frequency.setValueAtTime(f, t);
    q.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.09);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0006, t + 0.12);
    s.connect(q).connect(g).connect(carG);
    s.start(t, Math.random());
    s.stop(t + 0.14);
  };
  let drizzle = null,
    patter = null;
  const api = {
    cabin(v) {
      plane.g.setTargetAtTime(v * 0.3, A.currentTime, 0.4);
    },
    pour(v, full = 0) {
      pour.g.setTargetAtTime(v * 0.3, A.currentTime, 0.05);
      pour.f.setTargetAtTime(600 + full * 900, A.currentTime, 0.1);
    },
    key() {
      for (let i = 0; i < 3; i++)
        setTimeout(() => api.hit(2100 + Math.random() * 900, 0.05, 0.03, 'bandpass', out), i * 70);
    },
    // dialing up: our own tones, a long answer, then the hiss
    modem() {
      [
        [697, 1336],
        [770, 1209],
        [770, 1477],
        [697, 1209],
        [852, 1336],
        [941, 1336],
        [697, 1477],
      ].forEach((q, i) => q.forEach((f) => tone(f, 0.018, 0.09, 'sine', out, 0.9 + i * 0.13)));
      tone(2050, 0.022, 0.9, 'sine', out, 2.6);
      tone(1180, 0.02, 0.5, 'square', out, 3.4, 1900);
      tone(620, 0.014, 0.7, 'sawtooth', out, 3.8, 2400);
      setTimeout(() => {
        api.hit(1800, 0.09, 0.8, 'bandpass', out);
        setTimeout(() => api.hit(3000, 0.07, 0.9, 'bandpass', out), 500);
      }, 4200);
    },
    buzz(n = 0) {
      if (n === 3) return;
      const q =
        [
          [
            [1568, 0],
            [2093, 0.12],
          ],
          [
            [2637, 0],
            [3136, 0.06],
            [2637, 0.12],
            [3520, 0.18],
          ],
          [
            [784, 0],
            [1175, 0.22],
            [988, 0.44],
          ],
        ][n] || [];
      q.forEach(([f, at]) => tone(f, 0.035, n === 2 ? 0.7 : 0.1, n === 2 ? 'sine' : 'square', out, at));
    },
    flip(on) {
      api.hit(on ? 2600 : 1500, 0.1, 0.05, 'bandpass', out);
      tone(on ? 1175 : 880, 0.02, 0.06, 'square', out, 0.05);
    },
    blip(who) {
      tone((VOICE[who] || 190) * (0.94 + Math.random() * 0.12), 0.022, 0.05, 'triangle');
    },
    shutter() {
      tone(2600, 0.05, 0.018, 'square');
      setTimeout(() => tone(900, 0.06, 0.03, 'square'), 45);
      setTimeout(() => {
        for (let i = 0; i < 9; i++) setTimeout(() => tone(1500 + i * 25, 0.022, 0.012, 'square'), i * 34);
      }, 420);
    },
    wind() {
      for (let i = 0; i < 6; i++) setTimeout(() => tone(1400 + i * 30, 0.022, 0.012, 'square'), i * 36);
    },
    tick() {
      tone(760, 0.03, 0.04, 'square');
    },
    coin() {
      tone(1320, 0.05, 0.09, 'triangle');
      tone(1760, 0.05, 0.22, 'triangle', out, 0.08);
    },
    door() {
      tone(987, 0.05, 0.5, 'triangle');
      tone(784, 0.05, 0.7, 'triangle', out, 0.22);
    },
    cicadas(v) {
      if (!higurashi) {
        if (!v) return;
        higurashi = new Audio('higurashi.mp3');
        higurashi.loop = true;
        hg = A.createGain();
        hg.gain.value = 0;
        A.createMediaElementSource(higurashi).connect(hg).connect(out);
      }
      if (v && higurashi.paused) higurashi.play().catch(() => {});
      hg.gain.setTargetAtTime(v * 0.14, A.currentTime, 1.5);
    },
    // what the night sounds like depends on where you are. Everything fades across, and now and then something goes by
    night(kind, light = 0) {
      const t = A.currentTime,
        P = SOUNDS[kind] || {};
      if (!bed) {
        if (!SOUNDS[kind]) return;
        // crickets: three of them, chirping at their own pace
        const buf = A.createBuffer(1, A.sampleRate * 4, A.sampleRate),
          d = buf.getChannelData(0),
          sr = A.sampleRate;
        for (const [f, every, v] of [
          [4300, 0.5, 0.5],
          [3850, 0.8, 0.35],
          [4800, 1.0, 0.2],
        ])
          for (let at = Math.random() * 0.3; at < 3.8; at += every)
            for (let pulse = 0; pulse < 3; pulse++)
              for (let i = 0, p0 = ((at + pulse * 0.04) * sr) | 0, n = (0.025 * sr) | 0; i < n; i++)
                d[(p0 + i) % d.length] += Math.sin((i / sr) * f * 6.2832) * Math.sin((i / n) * Math.PI) * v;
        const s = A.createBufferSource(),
          g = A.createGain();
        s.buffer = buf;
        s.loop = true;
        g.gain.value = 0;
        s.connect(g).connect(out);
        s.start();
        bed = {
          crickets: g.gain,
          wind: N('lowpass', 320, 0.4, 0, out).g,
          waves: N('lowpass', 560, 0.3, 0, out).g,
          water: N('bandpass', 1750, 2.5, 0, out).g,
          hum: N('lowpass', 150, 0.7, 0, out).g,
        };
      }
      const set = (g, v, tc = 1.2) => g.setTargetAtTime(v, t, tc);
      set(bed.crickets, (P.crickets || 0) * 0.02 * (1 - light * 0.7));
      set(bed.wind, (P.wind || 0) * (0.05 + 0.025 * Math.sin(t * 0.37)));
      set(bed.waves, (P.waves || 0) * (0.09 + 0.07 * Math.sin(t * 0.7) * Math.sin(t * 0.23 + 1)), 0.4);
      set(bed.water, (P.water || 0) * (0.018 + 0.006 * Math.sin(t * 7.3) * Math.sin(t * 3.1)), 0.3);
      set(bed.hum, (P.hum || 0) * 0.11);
      if (!SOUNDS[kind]) return;
      if (kind !== nightKind) [nightKind, nightAt] = [kind, t + 2 + Math.random() * 4];
      if (t < nightAt) return;
      nightAt = t + 6 + Math.random() * 13;
      // first light brings the birds, wherever you are
      const list = light > 0.45 ? ['bird', 'bird', 'crow'] : P.now;
      if (list?.length) ONCE[list[(Math.random() * list.length) | 0]]();
    },
    rain(v) {
      drizzle ||= N('highpass', 2600, 0.3, 0, out);
      patter ||= N('bandpass', 700, 0.5, 0, out);
      const t = A.currentTime;
      drizzle.g.setTargetAtTime(v * 0.045, t, 0.5);
      patter.g.setTargetAtTime(v * 0.05, t, 0.5);
    },
    ratchet() {
      for (let i = 0; i < 5; i++) setTimeout(() => api.hit(3800, 0.1, 0.03, 'bandpass', out), i * 38);
    },
    clunk() {
      tone(120, 0.2, 0.16, 'triangle', out, 0, 60);
      api.hit(900, 0.14, 0.08, 'bandpass', out);
    },
    sweep() {
      api.hit(2600, 0.07, 0.26, 'bandpass', out);
    },
    // a swallow or a crunch
    sip() {
      api.hit(700, 0.09, 0.22, 'bandpass', out);
      tone(210, 0.05, 0.09, 'sine', out, 0.42, 120);
      tone(190, 0.045, 0.09, 'sine', out, 0.66, 105);
    },
    bite() {
      api.hit(2300, 0.12, 0.09, 'bandpass', out);
      for (const at of [260, 470, 660])
        setTimeout(() => api.hit(1200 + Math.random() * 600, 0.05, 0.06, 'bandpass', out), at);
    },
    ding() {
      tone(1568, 0.05, 0.8);
    },
    scene(id) {
      api.id = id;
      plane.g.setTargetAtTime(0, A.currentTime, 0.3);
      pour.g.setTargetAtTime(0, A.currentTime, 0.1);
      cab.gain.setTargetAtTime(id === 'bus' ? 1 : 0, A.currentTime, 0.1);
      carG.gain.setTargetAtTime(id === 'bus' ? 0 : 1, A.currentTime, 0.1);
      if (id === 'bus') {
        world.frequency.value = 1500;
        vg.gain.value = 0.05;
      } else {
        north ||= buildNorth();
        roar.g.value = 0;
        vg.gain.setTargetAtTime(0.35, A.currentTime, 0.2);
        world.frequency.value = 1300;
      }
    },
    hold(on) {
      on ? A.suspend() : A.resume();
      if (own && (api.driving ? api.station === 'own' : api.musicOn)) on ? own.pause() : own.play().catch(() => {});
    },
    // rpm and load drive the engine; open is how far the window is down
    rev() {
      api.revUntil = A.currentTime + 2.4;
    },
    drive(o) {
      const t = A.currentTime,
        n = north,
        Q = api.quirk || { cut: 1, low: 1, pop: 0 };
      // somebody at the tuner is blipping the throttle for you
      if (api.revUntil > t) {
        const k = 1 - (api.revUntil - t) / 2.4;
        o = { ...o, engine: 1, load: k < 0.6 ? 1 : 0, rpm: 1200 + 4800 * Math.max(0, Math.sin(Math.PI * k)) };
      }
      const P0 = PIPE[o.pipe || ''] || PIPE[''],
        X = { ...P0, cut: P0.cut * Q.cut, low: P0.low * Q.low, pop: P0.pop + Q.pop },
        up = Math.min(1, o.rpm / 6500),
        eng = (o.engine ?? 1) * X.v;
      // whichever loop was made nearest this engine speed is the one you hear, sped up or slowed to match
      const rpm = Math.max(600, o.rpm),
        at = Math.log(rpm);
      n.revs.forEach((r, i) => {
        const here = Math.log(r.ref),
          prev = Math.log(REFS[i - 1] || r.ref),
          next = Math.log(REFS[i + 1] || r.ref);
        const w =
          at <= here
            ? i
              ? Math.max(0, (at - prev) / (here - prev))
              : 1
            : i < REFS.length - 1
              ? Math.max(0, (next - at) / (next - here))
              : 1;
        r.s.playbackRate.setTargetAtTime(rpm / r.ref, t, 0.03);
        r.g.setTargetAtTime(Math.sin((w * Math.PI) / 2), t, 0.05);
        r.tap.setTargetAtTime(Math.sin((w * Math.PI) / 2), t, 0.05);
      });
      n.boom.gain.setTargetAtTime(1 + X.low * 12, t, 0.1);
      n.ef.Q.setTargetAtTime(X.q * 0.7, t, 0.1);
      n.ef.frequency.setTargetAtTime((300 + o.load * 750 + o.rpm * 0.11 + o.open * 500) * X.cut, t, 0.06);
      n.eg.gain.setTargetAtTime((0.13 + o.load * 0.15 + o.open * 0.05 + up * up * o.load * 0.07) * eng, t, 0.06);
      n.rf.frequency.setTargetAtTime(X.hz * (0.6 + up * 0.6), t, 0.06);
      n.rg.gain.setTargetAtTime(X.rasp * 0.3 * (0.25 + o.load * 0.75) * (0.15 + up * up) * (o.engine ?? 1), t, 0.05);
      if (X.pop && o.engine && api.was > 0.5 && o.load < 0.15 && o.rpm > 3600 && t > (api.popAt || 0)) {
        api.popAt = t + 1.1;
        for (let i = 0, k = 2 + Math.floor(Math.random() * 3 * X.pop); i < k; i++)
          setTimeout(
            () => api.hit(260 + Math.random() * 500, 0.2 * X.pop * Math.min(1, o.engine), 0.09, 'lowpass'),
            60 + i * (70 + Math.random() * 70),
          );
      }
      api.was = o.load;
      // a turbo is only air: nothing at all without one, a breath that builds under a hard right foot, a soft flutter when you lift
      const dts = Math.min(0.1, Math.max(0, t - (api.spAt ?? t))),
        want =
          o.turbo && o.engine !== 0
            ? Math.max(0, (o.load - 0.65) / 0.35) * Math.max(0, Math.min(1, (o.rpm - 2800) / 2600))
            : 0;
      api.spAt = t;
      let sp = api.sp || 0;
      if (o.turbo && o.load < 0.2 && sp > 0.4) {
        for (let i = 0; i < 4; i++)
          puff(t + 0.02 + i * 0.085, 1500 - i * 190, 0.075 * sp * (1 - i * 0.2) * (o.engine ?? 1));
        sp = 0;
      }
      sp += (want - sp) * (1 - Math.exp(-dts / (want > sp ? 0.8 : 0.15)));
      api.sp = sp;
      n.spool.f.setTargetAtTime(900 + sp * 1100, t, 0.15);
      n.spool.g.setTargetAtTime(0.05 * sp * sp * (o.engine ?? 1), t, 0.1);
      n.hum.g.setTargetAtTime(Math.min(0.07, o.v * 0.003) * (o.seat ?? 1), t, 0.2);
      n.wind.g.setTargetAtTime(o.open * o.v * 0.0025, t, 0.2);
      outside.frequency.setTargetAtTime(700 + o.open * 9000, t, 0.12);
      world.frequency.setTargetAtTime(900 + o.open * 6000, t, 0.12);
      const k = 0.5 + o.open * 0.5;
      n.bugs.gain.setTargetAtTime(0, t, 0.8); // the made-up cicadas stay quiet now there are real ones
      n.frogs.gain.setTargetAtTime((o.frogs || 0) * 0.3 * k, t, 0.6);
      n.bell.gain.setTargetAtTime((o.bell || 0) * 0.34, t, 0.12);
      n.train.gain.setTargetAtTime((o.train || 0) * 0.9, t, 0.15);
      n.sea.g.setTargetAtTime((o.sea || 0) * (0.16 + 0.09 * Math.sin(t * 0.8)) * k, t, 0.4);
      n.jet.g.setTargetAtTime((o.jet || 0) * 1.1, t, 0.15);
      n.jet.f.setTargetAtTime(180 + (o.jet || 0) * 900, t, 0.2);
      n.jet2.g.setTargetAtTime((o.jet || 0) * 0.28, t, 0.15);
      const q = o.squeal || 0;
      n.sq.g.setTargetAtTime(q * 0.9, t, 0.05);
      n.sq2.g.setTargetAtTime(q * 0.6, t, 0.05);
      n.sq.f.setTargetAtTime(980 + q * 260 + Math.sin(t * 23) * 40, t, 0.05);
      api.tune(o.radio ?? 1, o.inside ?? 1);
      seq();
    },
    hit(f = 1800, v = 0.1, len = 0.18, type = 'bandpass', to = carG) {
      const t = A.currentTime,
        s = A.createBufferSource(),
        q = A.createBiquadFilter(),
        g = A.createGain();
      s.buffer = noise;
      q.type = type;
      q.frequency.setValueAtTime(f, t);
      q.frequency.exponentialRampToValueAtTime(Math.max(60, f * 0.35), t + len);
      g.gain.setValueAtTime(v, t);
      g.gain.exponentialRampToValueAtTime(0.0006, t + len);
      s.connect(q).connect(g).connect(to);
      s.start(t, Math.random());
      s.stop(t + len + 0.02);
    },
    A,
    muted: false,
    fade(v, s = 1.5) {
      out.gain.cancelScheduledValues(A.currentTime);
      out.gain.setTargetAtTime(api.muted ? 0 : v, A.currentTime, s / 3);
      api.level = v;
    },
    mute() {
      api.muted = !api.muted;
      out.gain.setTargetAtTime(api.muted ? 0 : api.level, A.currentTime, 0.08);
      if (own) own.muted = api.muted;
      return api.muted;
    },
    update(s, tunnel, speed) {
      const t = A.currentTime,
        w = Math.sin(t * 0.7) * 0.4 + Math.sin(t * 0.23) * 0.6;
      e1.f.setTargetAtTime(41 + w, t, 0.3);
      e2.f.setTargetAtTime(61.8 + w * 1.4, t, 0.3);
      roar.g.setTargetAtTime(tunnel * 0.3, t, 0.25);
      vg.gain.setTargetAtTime(0.05 + tunnel * 0.55, t, 0.3);
      wet.g.setTargetAtTime(0.034 * (1 - tunnel), t, 0.4);
      road.f.setTargetAtTime(260 + tunnel * 200, t, 0.3);
      seq();
    },
    thump(v = 1) {
      const t = A.currentTime;
      for (const [d, k] of [
        [0, 1],
        [0.21, 0.75],
      ]) {
        const o = A.createOscillator(),
          g = A.createGain();
        o.frequency.setValueAtTime(74, t + d);
        o.frequency.exponentialRampToValueAtTime(36, t + d + 0.12);
        g.gain.setValueAtTime(0.0001, t + d);
        g.gain.linearRampToValueAtTime(0.3 * v * k, t + d + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0008, t + d + 0.2);
        o.connect(g).connect(cab);
        o.start(t + d);
        o.stop(t + d + 0.22);
      }
    },
    chime() {
      const t = A.currentTime + 0.1;
      [659.3, 523.3, 587.3, 392].forEach((f, i) => {
        const o = A.createOscillator(),
          g = A.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0, t + i * 0.42);
        g.gain.linearRampToValueAtTime(0.1, t + i * 0.42 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0008, t + i * 0.42 + 1.3);
        o.connect(g).connect(cab);
        o.start(t + i * 0.42);
        o.stop(t + i * 0.42 + 1.4);
      });
    },
    horn(f = 410, v = 0.05) {
      const t = A.currentTime;
      for (const k of [1, 1.26]) {
        const o = A.createOscillator(),
          g = A.createGain();
        o.type = 'square';
        o.frequency.value = f * k;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(v, t + 0.02);
        g.gain.setValueAtTime(v, t + 0.16);
        g.gain.linearRampToValueAtTime(0, t + 0.2);
        o.connect(g).connect(outside);
        o.start(t);
        o.stop(t + 0.22);
      }
    },
    pencil() {
      const t = A.currentTime;
      for (let i = 0; i < 7; i++) {
        const s = A.createBufferSource(),
          f = A.createBiquadFilter(),
          g = A.createGain(),
          u = t + i * 0.11 + Math.random() * 0.03;
        s.buffer = noise;
        f.type = 'bandpass';
        f.frequency.value = 3300 + Math.random() * 1600;
        f.Q.value = 1.4;
        g.gain.setValueAtTime(0.0001, u);
        g.gain.linearRampToValueAtTime(0.075, u + 0.03);
        g.gain.linearRampToValueAtTime(0.0001, u + 0.09);
        s.connect(f).connect(g).connect(out);
        s.start(u, Math.random());
        s.stop(u + 0.1);
      }
    },
    car(snd) {
      const [f] = snd,
        g = A.createGain(),
        pan = A.createStereoPanner(),
        l = A.createBiquadFilter(),
        ref = f < 50 ? 900 : 2400,
        base = ref / 30;
      g.gain.value = 0;
      l.type = 'lowpass';
      l.frequency.value = 700;
      l.Q.value = 0.8;
      l.connect(g).connect(pan).connect(world);
      const a = play(ref, l),
        n = N('bandpass', 1500, 0.5, 0.35, g);
      a.g.value = 0.9;
      return {
        set(d, rel, vel, push) {
          const t = A.currentTime,
            dop = 1 - Math.max(-0.3, Math.min(0.3, ((rel > 0 ? -1 : 1) * vel) / 90));
          a.s.playbackRate.setTargetAtTime((f * (1 + push * 0.75) * dop) / base, t, 0.12);
          l.frequency.setTargetAtTime(500 + push * 1300, t, 0.15);
          g.gain.setTargetAtTime(((0.5 + push * 0.7) * 5) / (6 + d * d * 0.09), t, 0.1);
          pan.pan.setTargetAtTime(Math.max(-0.8, Math.min(0.8, rel / 25)), t, 0.1);
        },
        stop() {
          g.gain.setTargetAtTime(0, A.currentTime, 0.2);
          setTimeout(() => {
            a.s.stop();
            pan.disconnect();
          }, 900);
        },
      };
    },
    radio,
    station: 'lofi',
    get driving() {
      return api.id !== 'bus' && api.id !== 'map';
    },
    // in a car the stereo decides; on the bus it's your headphones
    tune(v, inside) {
      const s = api.station;
      radio.set(s === 'own' ? 'off' : s);
      radio.level(v, inside);
      if (own) {
        const play = s === 'own';
        own.volume = 0.3 * Math.max(0, Math.min(1, v * inside));
        if (play && own.paused && A.state === 'running') own.play().catch(() => {});
        else if (!play && !own.paused) own.pause();
      }
    },
    get songs() {
      return !!own;
    },
    music(on) {
      api.musicOn = on;
      if (api.driving) {
        music.gain.setTargetAtTime(0, A.currentTime, 0.2);
        return;
      }
      radio.level(0);
      if (own) own.volume = 0.55;
      music.gain.setTargetAtTime(on && !own ? 0.8 : 0, A.currentTime, 0.4);
      if (own) on ? own.play().catch(() => {}) : own.pause();
    },
    own(file) {
      if (own) own.pause();
      own = new Audio(URL.createObjectURL(file));
      own.volume = 0.55;
      own.loop = true;
      own.muted = api.muted;
      api.station = 'own';
      api.music(true);
    },
  };
  return api;
}
