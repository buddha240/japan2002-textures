import { uni } from './common.js';
// Game City's two machines that aren't the drift cabinet: a claw you steer and a corner of gashapon.
// Nothing is timed. A turn is a coin; walk away whenever you like.
import { PURI_COST, BACK_NAMES, newShot, sheet, sticker } from './purikura.js';
import { photo } from './photo.js';
const W = 320,
  H = 240,
  F = 'DotGothic16, monospace';
export const PLUSH = [
  ['a brown bear', '#8a5a36'],
  ['a white rabbit', '#ece8e0'],
  ['a penguin', '#2a3450'],
  ['an orange cat', '#e08a32'],
  ['a pink octopus', '#e8769a'],
  ['a green dinosaur', '#4a9a58'],
];
export const GACHA = [
  {
    name: 'Summer Creatures',
    hue: '#2f7a4a',
    of: [
      ['a tiny rhinoceros beetle', '#5a3418', 'beetle'],
      ['a tiny cicada', '#6a7a3a', 'cicada'],
      ['a tiny kappa', '#56a858', 'kappa'],
      ['a tiny tanuki', '#8a6a48', 'tanuki'],
      ['a tiny goldfish', '#e8642a', 'fish'],
    ],
  },
  {
    name: 'Lucky Friends',
    hue: '#2a5fc0',
    of: [
      ['a tiny lucky cat', '#f4f1e8', 'cat'],
      ['a tiny frog', '#56b060', 'frog'],
      ['a tiny daruma', '#c8322c', 'daruma'],
      ['a tiny shiba', '#d89448', 'cat'],
      ['a tiny panda', '#e8e8e8', 'panda'],
    ],
  },
];
let G, box, cv, x, keys, game, held, s;
const coin = (n) => {
  if (G.save.cash < n) {
    s.note = 'Not enough yen.';
    G.audio?.clunk?.();
    return false;
  }
  G.save.cash -= n;
  G.store();
  G.audio?.coin?.();
  return true;
};
const disc = (px, py, r, f, ry = r) => {
  x.fillStyle = f;
  x.beginPath();
  x.ellipse(px, py, r, ry, 0, 0, 7);
  x.fill();
};
const rect = (px, py, w, h, f, r = 0) => {
  x.fillStyle = f;
  x.beginPath();
  x.roundRect(px, py, w, h, r);
  x.fill();
};
const text = (t, px, py, col = '#fff', size = 11, align = 'center') => {
  x.font = `${size}px ${F}`;
  x.textAlign = align;
  x.fillStyle = '#000';
  x.fillText(t, px + 1, py + 1);
  x.fillStyle = col;
  x.fillText(t, px, py);
};
// ---- the plush toys
function plush(i, px, py) {
  const col = PLUSH[i][1],
    pale = i === 2 ? '#f4f1e8' : '#ffffff55';
  if (i === 1) for (const e of [-6, 6]) disc(px + e, py - 27, 4, col, 11);
  else if (i !== 2 && i !== 4) for (const e of [-9, 9]) disc(px + e, py - 20, 5, col);
  if (i === 4) for (const e of [-13, -5, 5, 13]) disc(px + e, py + 8, 4, col, 8);
  else disc(px, py + 4, 13, col, 12);
  disc(px, py - 12, 12, col);
  disc(px, i === 2 ? py + 3 : py - 8, i === 2 ? 8 : 6, pale, i === 2 ? 10 : 4);
  for (const e of [-4, 4]) disc(px + e, py - 14, 1.8, '#15131a');
  if (i === 2 || i === 0) disc(px, py - 9, 2.6, i === 2 ? '#f0a030' : '#3a2418');
  if (i === 5) for (let k = 0; k < 3; k++) disc(px + 11 + k, py - 16 + k * 9, 3, '#e8c84a');
}
// ---- the little ones out of the capsules
export function trinket(c, kind, col, px, py, k = 1) {
  const o = x;
  x = c;
  c.save();
  c.translate(px, py);
  c.scale(k, k);
  const line = (pts, col2, w) => {
    c.strokeStyle = col2;
    c.lineWidth = w;
    c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    pts.forEach(([u, v], k) => c[k ? 'lineTo' : 'moveTo'](u, v));
    c.stroke();
  };
  if (kind === 'beetle') {
    for (const e of [-1, 1])
      for (const v of [-2, 4, 9])
        line(
          [
            [e * 6, v],
            [e * 12, v + 2],
            [e * 13, v + 5],
          ],
          '#2a1808',
          1.6,
        );
    disc(0, 4, 8, col, 9);
    disc(0, -5, 6, '#3c2210', 4);
    line(
      [
        [0, -6],
        [0, -13],
        [-4, -16],
      ],
      '#3c2210',
      2.6,
    );
    line(
      [
        [0, -13],
        [4, -16],
      ],
      '#3c2210',
      2.6,
    );
    line(
      [
        [0, -1],
        [0, 12],
      ],
      '#2a1808',
      1,
    );
    disc(-3, 2, 1.6, '#ffffff55', 4);
  } else if (kind === 'cicada') {
    c.fillStyle = '#d8ecf0cc';
    for (const e of [-1, 1]) {
      c.beginPath();
      c.ellipse(e * 8, 4, 5, 12, -e * 0.45, 0, 7);
      c.fill();
      line(
        [
          [e * 2, -4],
          [e * 10, 13],
        ],
        '#5a6a60',
        0.7,
      );
    }
    disc(0, 2, 5.5, col, 10);
    disc(0, -8, 8, col, 4.5);
    for (const e of [-7, 7]) disc(e, -9, 2.4, '#2a1c10');
    for (const v of [3, 6, 9])
      line(
        [
          [-4, v],
          [4, v],
        ],
        '#3a4420',
        1,
      );
  } else if (kind === 'kappa') {
    disc(0, 1, 11, col, 11);
    disc(0, -9, 8, '#e8e6c8', 3.2);
    for (let k = -4; k <= 4; k++)
      line(
        [
          [k * 2, -9],
          [k * 2.7, -5],
        ],
        '#2c5a30',
        1.6,
      );
    for (const e of [-4, 4]) disc(e, -1, 1.8, '#15131a');
    c.fillStyle = '#f0c030';
    c.beginPath();
    c.moveTo(-6, 3);
    c.lineTo(0, 1);
    c.lineTo(6, 3);
    c.lineTo(0, 9);
    c.fill();
  } else if (kind === 'tanuki') {
    for (const e of [-7, 7]) disc(e, -10, 4, col);
    disc(0, 0, 11, col, 11);
    for (const e of [-4.5, 4.5]) disc(e, -2, 4, '#3a2818', 3);
    for (const e of [-4, 4]) disc(e, -2, 1.3, '#ffffff');
    disc(0, 5, 6, '#e8d8b8', 4.5);
    disc(0, 3, 2, '#2a1810', 1.4);
  } else if (kind === 'fish') {
    disc(-2, 0, 11, col, 8);
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(7, 0);
    c.lineTo(15, -7);
    c.lineTo(15, 7);
    c.fill();
    disc(-7, -2, 1.6, '#3a2410');
  } else {
    if (kind !== 'daruma') for (const e of [-7, 7]) disc(e, -10, 4.5, kind === 'panda' ? '#15131a' : col);
    disc(0, 1, 11, col, 11);
    if (kind === 'daruma') disc(0, -1, 7, '#f0d8c0', 6);
    if (kind === 'panda') for (const e of [-4, 4]) disc(e, -1, 3.4, '#15131a');
    for (const e of [-4, 4]) disc(e, -1, 1.5, kind === 'panda' ? '#fff' : '#15131a');
    disc(0, 4, 2, kind === 'frog' ? '#1c3a20' : '#8a3a30', 1.2);
  }
  c.restore();
  x = o;
}
// ---- the claw
function newClaw() {
  const at = [92, 140, 188, 236, 284],
    got = () => Math.floor(Math.random() * PLUSH.length);
  return { x: 40, y: 46, phase: 'idle', toys: at.map((px) => ({ i: got(), x: px + Math.random() * 14 - 7 })), t: 0 };
}
function claw(dt, steer, press) {
  const g = game;
  if (g.phase === 'idle') {
    s.note = 'Press to put in ¥100';
    if (press && coin(100)) {
      g.phase = 'aim';
      s.note = 'Left and right to line it up, press to drop';
    }
  } else if (g.phase === 'aim') {
    g.x = Math.max(34, Math.min(296, g.x + steer * 70 * dt));
    if (press) {
      g.phase = 'down';
      s.note = '';
      G.audio?.tick?.();
    }
  } else if (g.phase === 'down') {
    g.y += 80 * dt;
    if (g.y >= 158) {
      const near = g.toys.reduce((a, b) => (Math.abs(b.x - g.x) < Math.abs((a?.x ?? 999) - g.x) ? b : a), null),
        off = near ? Math.abs(near.x - g.x) : 99;
      // dead centre holds most of the time; after a few misses it holds for sure
      g.tries = (g.tries || 0) + 1;
      if (off < 11) {
        g.carry = near;
        g.toys.splice(g.toys.indexOf(near), 1);
        const sure = off < 7 && (g.tries > 3 || Math.random() < 0.7);
        g.drop = sure ? null : 60 + Math.random() * 160;
      }
      g.phase = 'up';
      G.audio?.clunk?.();
    }
  } else if (g.phase === 'up') {
    g.y -= 70 * dt;
    if (g.y <= 46) {
      g.y = 46;
      g.phase = 'home';
    }
  } else if (g.phase === 'home') {
    g.x -= 70 * dt;
    if (g.carry && g.drop != null && g.x < g.drop) {
      g.carry.x = g.x;
      g.toys.push(g.carry);
      g.carry = null;
      s.note = 'It slipped!';
      G.audio?.clunk?.();
    }
    if (g.x <= 34) {
      g.x = 34;
      if (g.carry) {
        const i = g.carry.i;
        (G.save.plush ||= []).push(i);
        G.store();
        g.tries = 0;
        s.note = `You got ${PLUSH[i][0]}!`;
        G.audio?.ding?.();
        g.won = i;
        if (g.toys.length < 2) g.toys = newClaw().toys;
      } else if (!s.note) s.note = 'Nothing this time.';
      g.carry = null;
      g.phase = 'after';
      g.t = 2.2;
    }
  } else if ((g.t -= dt) < 0 || press) {
    g.phase = 'idle';
    g.won = null;
    g.x = 40;
  }
  // the cabinet
  rect(0, 0, W, H, '#2a1448');
  rect(12, 22, 296, 182, '#bfe0ee', 4);
  rect(12, 22, 296, 14, '#e8406a');
  rect(16, 36, 288, 3, '#8a98a8');
  rect(14, 150, 44, 54, '#1a0c2e');
  text('OUT', 36, 164, '#ffd23a', 10);
  for (let k = 0; k < 40; k++) disc(66 + k * 6, 198 + (k % 3) * 2, 6, ['#f0a0b8', '#a0d0f0', '#f4e090'][k % 3]);
  for (const t of g.toys) plush(t.i, t.x, 184);
  const y = g.y;
  rect(g.x - 1.5, 36, 3, y - 40, '#6a7688');
  rect(g.x - 9, y - 6, 18, 8, '#d8dce4', 2);
  const open = g.phase === 'aim' || g.phase === 'down' || g.phase === 'idle' ? 15 : 9;
  if (g.carry) plush(g.carry.i, g.x, y + 26);
  x.strokeStyle = '#aab2c0';
  x.lineWidth = 3;
  for (const e of [-1, 1]) {
    x.beginPath();
    x.moveTo(g.x + e * 6, y);
    x.lineTo(g.x + e * open, y + 10);
    x.lineTo(g.x + e * (open - 6), y + 22);
    x.stroke();
  }
  if (g.won != null) plush(g.won, 36, 190);
  text('UFOキャッチャー', W / 2, 16, '#ffd23a', 13);
}
// ---- the sticker photo booth
function newPuri() {
  const v = document.createElement('canvas');
  v.width = 640;
  v.height = 480;
  return { v, c: v.getContext('2d'), back: 0, phase: 'idle', t: 0, was: 0, n: 0, stuck: 0 };
}
function puri(dt, steer, press) {
  const g = game;
  if (g.phase === 'idle') {
    if (steer && !g.was) {
      g.back = (g.back + (steer > 0 ? 1 : BACK_NAMES.length - 1)) % BACK_NAMES.length;
      G.audio?.tick?.();
    }
    s.note = `${BACK_NAMES[g.back]}: left and right to change, press to go (¥${PURI_COST})`;
    if (press && coin(PURI_COST)) {
      const mates = ['Kenji', 'Mio', 'Tasha', 'Dex'].sort(() => Math.random() - 0.5).slice(0, 2);
      g.shot = newShot(g.back, mates);
      g.phase = 'count';
      g.t = 0;
      g.n = 0;
      s.note = `${mates[0]} and ${mates[1]} squeeze in`;
    }
    sheet(g.c, newShot(g.back, ['Mio']), 1);
  } else if (g.phase === 'count') {
    g.t += dt;
    if (g.t > 1.8) {
      g.t = 0;
      g.n++;
      g.flash = 1;
      G.audio?.shutter?.();
      if (g.n === 4) {
        g.phase = 'stick';
        g.stuck = 0;
        s.note = 'Press to stick something on. Left or right when it looks right';
      }
    }
    sheet(g.c, g.shot, g.n);
  } else if (g.phase === 'stick') {
    if (press && g.stuck < 12) {
      sticker(g.c, g.stuck++);
      G.audio?.tick?.();
    } else if (steer && !g.was) {
      const kept = photo.add(g.v.toDataURL('image/jpeg', 0.86), 'Sticker photos at Game City', 'meet');
      g.phase = 'done';
      s.note = kept ? 'Printed. It is in your album.' : 'Printed, but the album is full.';
      G.audio?.ding?.();
    }
  } else if (press) g.phase = 'idle';
  g.was = steer ? 1 : 0;
  rect(0, 0, W, H, '#3a1440');
  x.drawImage(g.v, 40, 14, 240, 180);
  if (g.phase === 'count') {
    text(String(3 - Math.min(2, Math.floor(g.t / 0.6))), W / 2, 210, '#ffd23a', 16);
    if (g.flash > 0) {
      g.flash -= dt * 4;
      rect(40, 14, 240, 180, `rgba(255,255,255,${Math.max(0, g.flash)})`);
    }
  }
}
// ---- gashapon
function newGacha() {
  return { pick: 0, phase: 'idle', t: 0, was: 0 };
}
function gacha(dt, steer, press) {
  const g = game,
    have = (G.save.gacha ||= []);
  if (g.phase === 'idle') {
    if (steer && !g.was) {
      g.pick = 1 - g.pick;
      G.audio?.tick?.();
    }
    if (press && coin(200)) {
      // you never get to pick, but it leans toward ones you haven't got
      const n = GACHA[g.pick].of.length;
      let k = Math.floor(Math.random() * n);
      if (have.includes(g.pick * 10 + k) && Math.random() < 0.6) k = Math.floor(Math.random() * n);
      g.got = g.pick * 10 + k;
      g.phase = 'turn';
      g.t = 0;
      s.note = '';
    } else if (!s.note) s.note = 'Left and right to choose, press to turn (¥200)';
  } else if (g.phase === 'turn') {
    g.t += dt;
    if (g.t > 1) {
      g.phase = 'drop';
      g.t = 0;
      G.audio?.clunk?.();
    }
  } else if (g.phase === 'drop') {
    g.t += dt;
    if (g.t > 0.8) {
      g.phase = 'open';
      const [name] = GACHA[g.pick].of[g.got % 10],
        had = have.includes(g.got);
      have.push(g.got);
      G.store();
      s.note = had ? `${name[0].toUpperCase()}${name.slice(1)}. You have this one.` : `New: ${name}!`;
      G.audio?.ding?.();
    }
  } else if (press) {
    g.phase = 'idle';
    s.note = '';
  }
  g.was = steer ? 1 : 0;
  rect(0, 0, W, H, '#14304a');
  text('ガシャポン', W / 2, 16, '#ffd23a', 13);
  GACHA.forEach((set, m) => {
    const px = 40 + m * 140,
      on = g.pick === m;
    if (on) rect(px - 6, 24, 112, 182, '#ffd23a', 10);
    rect(px - 2, 28, 104, 174, set.hue, 8);
    rect(px + 6, 46, 88, 76, '#dff0f8', 6);
    for (let k = 0; k < 16; k++) {
      const cx = px + 18 + (k % 4) * 21 + (Math.floor(k / 4) % 2) * 5,
        cy = 62 + Math.floor(k / 4) * 17;
      disc(cx, cy, 9, ['#f06070', '#60a0f0', '#f0c040', '#60c080'][(k * 3 + m) % 4]);
      disc(cx, cy + 3, 9, '#ffffffcc', 5);
    }
    text(set.name, px + 50, 40, '#fff', 11);
    const mine = new Set(have.filter((v) => Math.floor(v / 10) === m)).size;
    text(`${mine} of ${set.of.length}`, px + 50, 134, '#fff', 10);
    const turn = on && g.phase === 'turn' ? g.t * Math.PI * 4 : 0;
    disc(px + 50, 158, 16, '#e8e6de');
    x.save();
    x.translate(px + 50, 158);
    x.rotate(turn);
    rect(-13, -4, 26, 8, '#8a8880', 3);
    x.restore();
    rect(px + 34, 180, 32, 20, '#0c0c12', 4);
  });
  if (g.phase === 'drop' || g.phase === 'open') {
    const px = 90 + g.pick * 140;
    if (g.phase === 'drop') disc(px, 180 + Math.min(1, g.t / 0.5) * 12, 10, '#f06070');
    else {
      rect(96, 52, 128, 120, '#101828', 12);
      rect(100, 56, 120, 112, '#f4f1e8', 10);
      const [, col, kind] = GACHA[g.pick].of[g.got % 10];
      trinket(x, kind, col, W / 2, 112, 3.2);
    }
  }
}
function build() {
  box = document.createElement('div');
  box.id = 'arcade';
  box.setAttribute('role', 'dialog');
  box.style.cssText =
    'position:fixed;inset:0;z-index:5;display:flex;flex-direction:column;gap:10px;align-items:center;justify-content:center;background:rgba(5,6,10,.86)';
  cv = document.createElement('canvas');
  cv.width = W * 2;
  cv.height = H * 2;
  cv.style.cssText = 'width:min(94vw,calc(70vh*4/3));border:10px solid #23232a;border-radius:14px;background:#000';
  const row = document.createElement('div');
  row.className = 'row';
  const btn = (label, f) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.className = 'plain';
    b.onclick = () => {
      b.blur();
      f();
    };
    return b;
  };
  row.append(
    btn('◀', () => (arcade.nudge = -1)),
    btn('Press', () => (arcade.tap = true)),
    btn('▶', () => (arcade.nudge = 1)),
    btn('Walk away', () => arcade.close()),
  );
  box.append(cv, row);
  x = cv.getContext('2d');
  x.scale(2, 2);
}
export const arcade = {
  open: false,
  nudge: 0,
  tap: false,
  start(g, kind) {
    G = g;
    if (!box) build();
    box.setAttribute(
      'aria-label',
      kind === 'claw' ? 'Claw machine' : kind === 'puri' ? 'Photo booth' : 'Capsule machines',
    );
    document.body.append(box);
    this.open = true;
    this.kind = kind;
    G.busy = true;
    keys = G.keys;
    G.keys.clear();
    G.prompt();
    G.hint('');
    G.btn = {};
    G.stick = [0, 0];
    s = { note: '' };
    game = kind === 'claw' ? newClaw() : kind === 'puri' ? newPuri() : newGacha();
    held = true;
    this.step(0);
  },
  step(dt) {
    if (!this.open) return;
    if (G.btn.b || keys.has('q')) return this.close();
    const on = (...k) => (k.some((q) => keys.has(q)) ? 1 : 0),
      down = on(' ', 'e', 'Enter') || (G.btn.a ? 1 : 0),
      press = this.tap || (down && !held);
    held = !!down;
    let steer = Math.max(-1, Math.min(1, on('d', 'ArrowRight') - on('a', 'ArrowLeft') + (G.stick[0] || 0)));
    if (Math.abs(steer) < 0.3) steer = 0;
    // a click of an arrow moves it a good step
    if (this.nudge) {
      steer = this.nudge;
      dt = Math.max(dt, 0.12);
      this.nudge = 0;
    }
    this.tap = false;
    (this.kind === 'claw' ? claw : this.kind === 'puri' ? puri : gacha)(Math.min(0.15, dt), steer, press);
    // a long line goes onto two, so it never runs off the screen
    x.font = `11px ${F}`;
    const words = String(s.note || '').split(' '),
      lines = [''];
    for (const w of words) {
      const t = lines.at(-1) ? `${lines.at(-1)} ${w}` : w;
      if (lines.at(-1) && x.measureText(t).width > W - 16) lines.push(w);
      else lines[lines.length - 1] = t;
    }
    lines.forEach((l, i) => text(l, W / 2, (lines.length > 1 ? 215 : 222) + i * 14, '#fff', 11));
    text(`¥${G.save.cash.toLocaleString('en-US')}`, W - 14, 16, '#9fffb0', 11, 'right');
    if (uni.uFine.value > 0.5) {
      x.fillStyle = 'rgba(0,0,0,0.08)';
      for (let sy = 0; sy < H; sy += 3) x.fillRect(0, sy, W, 1);
    }
  },
  close() {
    if (!this.open) return;
    this.open = false;
    box.remove();
    G.busy = false;
    keys.clear();
  },
  info: () => ({ game, note: s?.note }),
};
