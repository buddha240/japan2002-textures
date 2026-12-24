// The car stereo, and the MiniDiscs from discs.js. Two stations, both written for this game and played live by the browser: a slow lofi one and a eurobeat one.
export const STATIONS = [
  ['lofi', 'Lofi', '夜のFM 78.2'],
  ['euro', 'Eurobeat', 'ユーロ 154'],
  ['off', 'off', 'OFF'],
];
import { DISCS } from './discs.js';
export const MDS = (S) => S.discs.filter((k) => DISCS[k]).map((k) => [k, DISCS[k].name, 'MD']);
export const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const read = (s) =>
  s
    .trim()
    .split(/\s+/)
    .map((q) =>
      q === '.'
        ? 0
        : q === '-'
          ? -1
          : 12 * (+q.at(-1) + 1) +
            { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[q[0]] +
            (q[1] === '#' ? 1 : q[1] === 'b' ? -1 : 0),
    );

// eurobeat: sixteen steps to a bar
export const EURO = [
  {
    bpm: 154,
    verse: [
      [45, 'm'],
      [41, 'M'],
      [43, 'M'],
      [40, 'm'],
    ],
    chorus: [
      [41, 'M'],
      [43, 'M'],
      [40, 'm'],
      [45, 'm'],
      [41, 'M'],
      [43, 'M'],
      [45, 'm'],
      [45, 'm'],
    ],
    hook: read(`A4 . A4 C5 . A4 . G4 . A4 . C5 . D5 - .   E5 . D5 . B4 . . D5 . B4 . A4 . G4 - .   G4 . B4 . E5 - . D5 . B4 . . D5 . B4 .   C5 - . B4 - . A4 - - . E4 . G4 . A4 .
      A4 . A4 C5 . A4 . G4 . A4 . C5 . D5 - .   E5 . D5 . E5 . . G5 . E5 . D5 . B4 - .   C5 . D5 . E5 - - . A5 - . G5 - . E5 .   A5 - - - . . E5 . D5 . C5 . B4 . C5 .`),
    line: read(
      `E5 - - . C5 - . . A4 - - - . . B4 .   C5 - - . A4 - . . F4 - - - . . G4 .   D5 - - . B4 - . . G4 - - - . . A4 .   B4 - - - - . G4 . E4 - - - . . . .`,
    ),
  },
  {
    bpm: 158,
    verse: [
      [43, 'm'],
      [39, 'M'],
      [46, 'M'],
      [41, 'M'],
    ],
    chorus: [
      [39, 'M'],
      [41, 'M'],
      [38, 'm'],
      [43, 'm'],
      [39, 'M'],
      [41, 'M'],
      [46, 'M'],
      [38, 'M'],
    ],
    hook: read(`G4 . Bb4 . D5 - . C5 . Bb4 . C5 - . Bb4 .   A4 . C5 . F5 - . D#5 . D5 . C5 - . A4 .   D5 - . C5 - . A4 . . F4 . A4 . C5 . .   Bb4 - - . G4 . A4 . Bb4 . D5 . G5 - - .
      G4 . Bb4 . D5 - . C5 . Bb4 . C5 - . Bb4 .   A4 . C5 . F5 - . G5 . F5 . D5 - . C5 .   D5 - - . F5 - - . Bb5 - . A5 - . F5 .   F#5 - - - . . D5 . A4 . C5 . D5 . F#5 .`),
    line: read(
      `D5 - . Bb4 - . G4 - - - . . . A4 Bb4 .   C5 - . Bb4 - . G4 - - - . . . Bb4 C5 .   D5 - . F5 - . D5 - - - . . . C5 Bb4 .   A4 - - - - - C5 - - - A4 . . . . .`,
    ),
  },
];
const FORM = ['in', 'verse', 'verse2', 'hook', 'hook', 'break', 'hook', 'up']; // eight bars each

// lofi: eight swung steps to a bar
const LOFI = [
  {
    bpm: 76,
    ch: [
      [38, 60, 64, 65, 69],
      [43, 59, 64, 65, 69],
      [36, 59, 62, 64, 67],
      [45, 60, 62, 64, 67],
    ],
    notes: [69, 72, 74, 76, 79, 81],
  },
  {
    bpm: 72,
    ch: [
      [41, 57, 60, 64, 67],
      [40, 55, 59, 62, 66],
      [38, 57, 60, 64, 65],
      [43, 58, 62, 65, 69],
    ],
    notes: [67, 69, 72, 74, 76, 79],
  },
];

export function makeRadio(A, to, noise) {
  const out = A.createGain(),
    tone = A.createBiquadFilter(),
    low = A.createBiquadFilter(),
    squash = A.createDynamicsCompressor();
  out.gain.value = 0;
  tone.type = 'lowpass';
  tone.frequency.value = 5200;
  low.type = 'highpass';
  low.frequency.value = 75;
  squash.threshold.value = -16;
  squash.ratio.value = 5;
  squash.connect(low).connect(tone).connect(out).connect(to);
  const bus = A.createGain();
  bus.connect(squash);
  const echo = A.createDelay(3),
    back = A.createGain(),
    send = A.createGain();
  back.gain.value = 0.32;
  send.connect(echo).connect(back).connect(echo);
  echo.connect(bus);
  let kind = 'lofi',
    next = 0,
    n = 0,
    tune = 0,
    vol = 0,
    seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const syn = (type, note, t, len, v, o = {}) => {
    // one note: a voice or two, a filter that closes, and away
    const g = A.createGain(),
      f = A.createBiquadFilter(),
      a = o.a ?? 0.004;
    f.type = 'lowpass';
    f.Q.value = o.q ?? 0.8;
    f.frequency.setValueAtTime(o.cut || 4000, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    if (o.pluck) g.gain.exponentialRampToValueAtTime(0.0005, t + len);
    else {
      g.gain.setValueAtTime(v * 0.8, t + Math.max(a, len - 0.03));
      g.gain.linearRampToValueAtTime(0.0001, t + len + 0.02);
    }
    f.connect(g).connect(bus);
    if (o.echo) {
      const e = A.createGain();
      e.gain.value = o.echo;
      g.connect(e).connect(send);
    }
    for (const d of o.det || [0]) {
      const q = A.createOscillator();
      q.type = type;
      q.frequency.value = hz(note);
      q.detune.value = d;
      q.connect(f);
      q.start(t);
      q.stop(t + len + 0.05);
    }
  };
  const hit = (type, freq, t, len, v, q = 0.8) => {
    const s = A.createBufferSource(),
      f = A.createBiquadFilter(),
      g = A.createGain();
    s.buffer = noise;
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + len);
    s.connect(f).connect(g).connect(bus);
    s.start(t, Math.random() * 2);
    s.stop(t + len + 0.02);
  };
  const kick = (t, v, f0 = 150, len = 0.16) => {
    const o = A.createOscillator(),
      g = A.createGain();
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(48, t + len * 0.6);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + len + 0.02);
  };
  const crackle = (() => {
    const b = A.createBuffer(1, A.sampleRate * 4, A.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < 90; i++) {
      const p = (Math.random() * (d.length - 200)) | 0,
        v = 0.1 + Math.random() ** 3 * 0.5;
      for (let k = 0; k < 60; k++) d[p + k] += (Math.random() * 2 - 1) * v * Math.exp(-k / 12);
    }
    for (let i = 0; i < d.length; i++) d[i] += (Math.random() * 2 - 1) * 0.012;
    const s = A.createBufferSource(),
      g = A.createGain();
    s.buffer = b;
    s.loop = true;
    g.gain.value = 0;
    s.connect(g).connect(bus);
    s.start();
    return g;
  })();

  function euro(t, S) {
    const T = EURO[tune % 2],
      bar = n >> 4,
      k = n % 16,
      part = FORM[(bar >> 3) % FORM.length],
      b8 = bar % 8,
      up = part === 'up' ? 2 : 0,
      hookish = part === 'hook' || part === 'up',
      prog = hookish || part === 'break' ? T.chorus : T.verse,
      [root, q] = prog[bar % prog.length],
      third = q === 'm' ? 3 : 4,
      r = root + up,
      fill = b8 === 7;
    if (part !== 'break' || b8 > 5) {
      if (k % 4 === 0) kick(t, 0.5);
      if (k % 4 === 2 && part !== 'in') hit('highpass', 7200, t, 0.07, 0.16);
      if ((k === 4 || k === 12) && (part !== 'in' || b8 > 3)) {
        hit('bandpass', 1700, t, 0.13, 0.42);
        hit('highpass', 3000, t + 0.012, 0.09, 0.14);
      }
      hit('highpass', 9000, t, 0.022, k % 2 ? 0.035 : 0.055);
    }
    if (fill && k > 7) hit('bandpass', 1400 + k * 60, t, 0.07, 0.1 + (k - 7) * 0.026);
    if (k === 0 && b8 === 0 && part !== 'in') hit('highpass', 5200, t, 0.9, 0.22);
    if (part !== 'break' && (part !== 'in' || b8 > 3) && k % 4)
      syn('sawtooth', r - (k % 4 === 2 ? 0 : -12), t, S * 0.85, 0.2, { cut: 1300, to: 420, q: 3 });
    const chord = [r + 24, r + 24 + third, r + 31];
    if (hookish && [0, 3, 6, 10, 13].includes(k))
      for (const c of chord) syn('sawtooth', c, t, S * 1.5, 0.042, { cut: 3400, to: 1500, det: [-9, 9] });
    if (part === 'verse' || part === 'verse2' || (part === 'in' && b8 > 3))
      syn('square', chord[[0, 1, 2, 1][k % 4]] + (k % 8 > 3 ? 12 : 0), t, S * 0.8, 0.032, {
        cut: 2600,
        pluck: 1,
        echo: 0.3,
      });
    if (part === 'break' && k === 0)
      for (const c of chord) syn('sawtooth', c, t, S * 16, 0.034, { cut: 700, to: 2400, det: [-12, 0, 12], a: 0.12 });
    const m = hookish || (part === 'in' && b8 > 3) ? T.hook : part === 'verse2' || part === 'break' ? T.line : null;
    if (m) {
      const i = (bar * 16 + k) % m.length,
        v = m[i];
      if (v > 0) {
        let L = 1;
        while (m[(i + L) % m.length] === -1) L++;
        syn('sawtooth', v + up + 12 * (hookish ? 0 : 0), t, S * (L - 0.12), hookish ? 0.105 : 0.075, {
          cut: 5200,
          to: 2600,
          det: [-14, 0, 13],
          echo: 0.35,
        });
        if (hookish) syn('square', v + up - 12, t, S * (L - 0.2), 0.035, { cut: 2200 });
      }
    }
    if (++n >= FORM.length * 128) {
      n = 0;
      tune++;
    }
  }
  function lofi(t, S) {
    const T = LOFI[tune % 2],
      bar = n >> 3,
      k = n % 8,
      c = T.ch[bar % 4],
      late = (k % 2 ? S * 0.24 : 0) + rnd() * 0.012,
      u = t + late,
      rest = bar % 16 > 13;
    if (k === 0 || (k === 5 && bar % 2))
      c.slice(1).forEach((q, i) => {
        syn('sine', q, u + i * 0.018, S * (k ? 2.6 : 5.5), k ? 0.055 : 0.1, {
          cut: 1500,
          pluck: 1,
          det: [-3, 4],
          echo: 0.15,
        });
        syn('triangle', q + 12, u + i * 0.018, 0.5, 0.012, { cut: 1700, pluck: 1 });
      });
    if (k === 0 || k === 3 || (k === 6 && rnd() < 0.5))
      syn('sine', c[0] + (k === 6 ? 7 : 0), u, S * (k ? 1.4 : 2.4), 0.17, { cut: 500, a: 0.012 });
    if (bar > 1 && !rest) {
      if (k === 0 || k === 5 || (k === 3 && bar % 4 === 3)) kick(u, 0.5, 105, 0.2);
      if (k === 2 || k === 6) {
        hit('bandpass', 1250, u + 0.012, 0.15, 0.32, 0.6);
        hit('highpass', 4200, u + 0.012, 0.06, 0.05);
      }
      hit('highpass', 6200, u, 0.04, k % 2 ? 0.045 : 0.07);
    }
    if (bar > 3 && rnd() < (k % 2 ? 0.2 : 0.33) && bar % 8 < 6)
      syn('sine', T.notes[(rnd() * 6) | 0], u, S * 2.6, 0.062, {
        cut: 1900,
        pluck: 1,
        a: 0.012,
        det: [0, 6],
        echo: 0.5,
      });
    if (++n >= 64 * 8) {
      n = 0;
      tune++;
    }
  }
  // the MiniDisc: a warm, walking night-drive groove. Two bars to a chord, sixteen steps to a bar
  const CITY = [
      [41, [57, 60, 64, 67]],
      [43, [59, 62, 65, 69]],
      [40, [55, 59, 62, 67]],
      [45, [55, 60, 64, 67]],
      [38, [57, 60, 65, 69]],
      [43, [57, 60, 65, 71]],
      [36, [55, 59, 64, 67]],
      [45, [57, 61, 64, 67]],
    ],
    WALK = [0, -1, -1, 12, -1, -1, 0, -1, 7, -1, 12, -1, -1, 10, 7, 5];
  const LEAD = read(
    '. . . . E5 . D5 . C5 - . A4 . G4 A4 - - - - . . . . . D5 . C5 . B4 . G4 - . . A4 . B4 . D5 - - . B4 . G4 - . . E4 . G4 . A4 - - - . . C5 . D5 . E5 - . G5 . E5 . D5 - . C5 . A4 - - - . . . . D5 - . F5 . D5 . C5 B4 - - . . . . . G4 . B4 . D5 . E5 - - - - . . . . . E5 . C#5 . A4 - - - . . . .',
  );
  function city(t, S) {
    const bar = n >> 4,
      k = n % 16,
      [r, ch] = CITY[bar % 8],
      part = (bar >> 3) % 4,
      u = t + (k % 2 ? S * 0.1 : 0);
    if (part !== 0 || bar % 8 > 3) {
      if (k === 0 || k === 7 || k === 10) kick(u, 0.42, 120, 0.17);
      if (k === 4 || k === 12) {
        hit('bandpass', 1500, u, 0.15, 0.3);
        hit('highpass', 4000, u + 0.01, 0.08, 0.08);
      }
      hit('highpass', 8200, u, k % 4 === 2 ? 0.09 : 0.03, k % 4 === 2 ? 0.07 : 0.04);
    }
    const w = WALK[k];
    if (w >= 0) syn('sawtooth', r + w, u, S * (w === 12 ? 0.8 : 1.6), 0.17, { cut: 900, to: 260, q: 2.5 });
    if ([0, 3, 6, 11].includes(k))
      for (const c of ch)
        syn('triangle', c, u, S * (k ? 1.1 : 2.6), 0.04, { cut: 2600, pluck: 1, det: [-5, 5], echo: 0.2 });
    if (part > 1 && k % 2 === 1 && k < 12)
      syn('square', ch[(k >> 1) % 4] + 12, u, S * 0.6, 0.012, { cut: 2400, pluck: 1 });
    if (part % 2) {
      const i = (bar % 8) * 16 + k,
        v = LEAD[i % LEAD.length];
      if (v > 0) {
        let L = 1;
        while (LEAD[(i + L) % LEAD.length] === -1) L++;
        syn('sawtooth', v, u, S * L, 0.055, { cut: 2600, to: 1500, det: [-8, 7], a: 0.02, echo: 0.4 });
      }
    }
    if (++n >= 512) n = 0;
  }
  // every other disc: a chord, a bass line, a beat and a tune, read off its page in discs.js
  const BOOK = Object.fromEntries(
    Object.entries(DISCS)
      .filter(([, d]) => d.line)
      .map(([k, d]) => [k, { ...d, bs: d.b.split(' ').map((q) => (q === '.' ? null : +q)), ld: read(d.line) }]),
  );
  const disc = (D) => (t, S) => {
    const bar = n >> 4,
      k = n % 16,
      [r, ch] = D.ch[Math.floor(bar / D.bars) % D.ch.length],
      part = (bar >> 3) % 4,
      full = part || bar % 8 > 3,
      soft = D.soft ? 0.5 : 1,
      on = (q) => q[k] === 'x';
    if (full) {
      if (on(D.k)) kick(t, 0.46 * soft, 130, 0.17);
      if (on(D.s)) {
        hit('bandpass', 1550, t, 0.14, 0.32 * soft);
        hit('highpass', 3600, t + 0.01, 0.08, 0.1 * soft);
      }
    }
    if (on(D.h) && (full || !D.soft)) hit('highpass', 8000, t, 0.045, 0.06 * soft);
    const w = D.bs[k];
    if (w != null)
      syn(D.bass[0], r + w, t, S * (D.soft ? 6 : 1.5), D.bass[2], {
        cut: D.bass[1] * 1.6,
        to: D.bass[1] * 0.6,
        q: 1.6,
        a: D.soft ? 0.03 : 0.005,
      });
    if (on(D.c))
      for (const c of ch)
        syn(D.pad[0], c, t, D.len * (k ? 0.6 : 1), D.pad[2], {
          cut: D.pad[1],
          pluck: 1,
          det: D.pad[3] ? [-D.pad[3], D.pad[3]] : [0],
          echo: 0.25,
        });
    if (D.arp && part)
      syn('sawtooth', ch[(n * 2) % 3] + 12 * (1 + ((k >> 2) % 2)), t, S * 1.2, 0.022, {
        cut: 1400 + 1500 * Math.sin(bar * 0.4) ** 2,
        pluck: 1,
        echo: 0.4,
      });
    if (part % 2 || (part === 2 && bar % 8 > 3 && !D.soft)) {
      const i = (bar % 8) * 16 + k,
        v = D.ld[i % D.ld.length];
      if (v > 0) {
        let L = 1;
        while (D.ld[(i + L) % D.ld.length] === -1) L++;
        syn(D.lead[0], v, t, S * (L - 0.1), D.lead[2], {
          cut: D.lead[1],
          to: D.lead[1] * 0.6,
          det: [-6, 6],
          a: D.soft ? 0.05 : 0.01,
          echo: 0.4,
        });
      }
    }
    if (++n >= 512) n = 0;
  };
  const PLAY = { euro, lofi, md: city, ...Object.fromEntries(Object.entries(BOOK).map(([k, D]) => [k, disc(D)])) },
    pace = (k) =>
      k === 'euro'
        ? 60 / EURO[tune % 2].bpm / 4
        : k === 'md'
          ? 60 / 108 / 4
          : BOOK[k]
            ? 60 / BOOK[k].bpm / 4
            : 60 / LOFI[tune % 2].bpm / 2;
  return {
    get kind() {
      return kind;
    },
    set(k) {
      if (k === kind || (k !== 'off' && !PLAY[k])) return;
      kind = k;
      n = 0;
      next = 0;
      tune = Math.random() < 0.5 ? 0 : 1;
    },
    // v is how loud, inside is 1 in the seat and lower when you hear it from across the lot
    level(v, inside = 1) {
      vol = v;
      const on = kind === 'off' ? 0 : 1,
        t = A.currentTime;
      out.gain.setTargetAtTime(v * on * 0.42, t, 0.25);
      tone.frequency.setTargetAtTime(500 + inside * inside * (kind === 'lofi' ? 3600 : 6500), t, 0.2);
      crackle.gain.setTargetAtTime(kind === 'lofi' ? 0.1 : 0, t, 0.2);
    },
    tick() {
      if (kind === 'off' || vol < 0.004) {
        next = 0;
        return;
      }
      const S = pace(kind);
      echo.delayTime.value = S * 3;
      if (next < A.currentTime) next = A.currentTime + 0.06;
      while (next < A.currentTime + 0.32) {
        PLAY[kind](next, S);
        next += S;
      }
    },
    // for testing: write a stretch of music ahead of time
    write(k, from, secs, skip = 0) {
      kind = k;
      n = skip;
      const S = pace(k);
      echo.delayTime.value = S * 3;
      for (let t = from; t < from + secs; t += S) PLAY[k](t, S);
    },
  };
}
