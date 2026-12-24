// What makes a room look lived in: panelling and floorboards, paper menu strips, a calendar, a clock,
// and the small things left on a counter.
import { THREE, canvasTex, signMat, rng } from './common.js';

const tex = new Map();
const painted = (key, w, h, draw) => {
  if (!tex.has(key)) tex.set(key, signMat(canvasTex(w, h, draw), 0.75));
  return tex.get(key);
};
const FONT = '"Yuji Syuku","Noto Sans JP",serif';

const strips = (key, items) =>
  painted(key, 512, 256, (c, w, h, k = 1) => {
    const each = w / items.length,
      r = rng(items.length * 91 + 17);
    items.forEach(([word, price], i) => {
      const x = i * each + 4,
        lift = (i % 3) * 3,
        sw = each - 8,
        sh = h - 14;
      if (k >= 2) {
        c.fillStyle = 'rgba(0,0,0,0.24)';
        c.fillRect(x + 2, 8 + lift, sw, sh);
      }
      c.fillStyle = i === 2 ? '#f4d46a' : '#efe6cf';
      c.fillRect(x, 6 + lift, sw, sh);
      if (k >= 2) {
        const age = c.createLinearGradient(x, 6 + lift, x, 6 + lift + sh);
        age.addColorStop(0, 'rgba(130,96,48,0.12)');
        age.addColorStop(0.5, 'rgba(130,96,48,0)');
        age.addColorStop(1, 'rgba(110,78,36,0.16)');
        c.fillStyle = age;
        c.fillRect(x, 6 + lift, sw, sh);
        for (let f = 0; f < 45; f++) {
          c.fillStyle = r() < 0.5 ? 'rgba(95,72,42,0.12)' : 'rgba(255,252,240,0.22)';
          c.fillRect(x + r() * sw, 6 + lift + r() * sh, 1 + r() * 4, 0.8);
        }
      }
      c.fillStyle = '#a3241a';
      c.fillRect(x, 6 + lift, sw, 9);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#1c120c';
      const size = Math.min(each * 0.62, 170 / word.length);
      c.font = `700 ${size}px ${FONT}`;
      [...word].forEach((ch, idx) => c.fillText(ch, x + each / 2 - 4, 36 + lift + idx * size * 1.02));
      c.fillStyle = '#a3241a';
      c.font = `700 ${each * 0.3}px ${FONT}`;
      c.fillText(price, x + each / 2 - 4, h - 26);
      if (k >= 2) {
        c.fillStyle = 'rgba(232,216,162,0.68)';
        c.fillRect(x + sw / 2 - 7, 2 + lift, 14, 10);
      }
    });
  });
const calendar = () =>
  painted('cal', 256, 320, (c, w, h) => {
    c.fillStyle = '#f4f1e6';
    c.fillRect(0, 0, w, h);
    const sky = c.createLinearGradient(0, 0, 0, 150);
    sky.addColorStop(0, '#5fa4dc');
    sky.addColorStop(1, '#cfe8f4');
    c.fillStyle = sky;
    c.fillRect(10, 10, w - 20, 140);
    c.fillStyle = '#3f6b45';
    c.beginPath();
    c.moveTo(10, 150);
    c.lineTo(110, 60);
    c.lineTo(160, 112);
    c.lineTo(195, 88);
    c.lineTo(246, 150);
    c.fill();
    c.fillStyle = '#a3241a';
    c.font = `700 34px ${FONT}`;
    c.textAlign = 'center';
    c.fillText('2002  八月', w / 2, 186);
    c.font = '600 18px sans-serif';
    for (let d = 1; d <= 31; d++) {
      const i = d + 3; // the first was a Thursday
      c.fillStyle = i % 7 === 0 ? '#a3241a' : '#26303c';
      c.fillText(d, 28 + (i % 7) * 33, 214 + Math.floor(i / 7) * 24);
    }
  });
const clock = () =>
  painted('clock', 128, 128, (c) => {
    c.fillStyle = '#3a2414';
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = '#f2eee0';
    c.beginPath();
    c.arc(64, 64, 56, 0, 7);
    c.fill();
    c.strokeStyle = '#222';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283;
      c.lineWidth = i % 3 ? 2 : 5;
      c.beginPath();
      c.moveTo(64 + Math.cos(a) * 46, 64 + Math.sin(a) * 46);
      c.lineTo(64 + Math.cos(a) * 54, 64 + Math.sin(a) * 54);
      c.stroke();
    }
    c.lineWidth = 6; // twenty five to one
    c.beginPath();
    c.moveTo(64, 64);
    c.lineTo(76, 34);
    c.moveTo(64, 64);
    c.lineTo(30, 86);
    c.stroke();
  });
const poster = (key, top, big, under, bg, ink) =>
  painted(key, 256, 360, (c, w, h) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = ink;
    c.lineWidth = 6;
    c.strokeRect(12, 12, w - 24, h - 24);
    c.fillStyle = ink;
    c.textAlign = 'center';
    c.font = `700 30px ${FONT}`;
    c.fillText(top, w / 2, 58);
    c.font = `900 ${Math.min(150, 220 / big.length)}px ${FONT}`;
    c.fillText(big, w / 2, 210);
    c.font = `700 24px ${FONT}`;
    c.fillText(under, w / 2, h - 40);
  });

const MENU = [
    ['枝豆', '¥180'],
    ['焼き鳥', '¥350'],
    ['冷奴', '¥220'],
    ['唐揚げ', '¥400'],
    ['おにぎり', '¥150'],
    ['味噌汁', '¥120'],
  ],
  FISH = [
    ['まぐろ', '¥250'],
    ['いか', '¥120'],
    ['えび', '¥180'],
    ['たまご', '¥120'],
    ['穴子', '¥250'],
    ['鉄火巻', '¥180'],
  ],
  SWEET = [
    ['団子', '¥200'],
    ['抹茶', '¥300'],
    ['かき氷', '¥250'],
    ['ようかん', '¥180'],
    ['麦茶', '¥100'],
    ['せんべい', '¥150'],
  ];

export function decorate(k, id, room = [3.6, 3.4]) {
  const q = k.q,
    r = rng(id.length * 97 + id.charCodeAt(0)),
    [hx, hz] = room,
    pub = /^(eat|bar)/.test(id),
    modern = /konbini|karaoke|hotel/.test(id),
    wood = modern ? [0.2, 0.2, 0.22] : [0.15, 0.08, 0.036],
    lip = modern ? [0.34, 0.34, 0.36] : [0.3, 0.17, 0.07];
  const hang = (mat, w, h, x, y, z, turn) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z);
    m.rotation.y = turn;
    k.W.add(m);
  };
  const left = (mat, w, h, y, z) => hang(mat, w, h, -hx + 0.012, y, z, Math.PI / 2),
    right = (mat, w, h, y, z) => hang(mat, w, h, hx - 0.012, y, z, -Math.PI / 2),
    front = (mat, w, h, x, y) => hang(mat, w, h, x, y, hz - 0.02, Math.PI);

  // skirting and a cornice all round; panelling to the waist where the room is wooden
  const along = (y, t, d, col, e = 0) => {
    for (const s of [-1, 1]) {
      q.box(0, y, s * (hz - d / 2), hx * 2, t, d, col, e);
      q.box(s * (hx - d / 2), y, 0, d, t, hz * 2, col, e);
    }
  };
  along(0.07, 0.14, 0.05, wood);
  along(2.62, 0.09, 0.06, wood);
  if (!modern && id !== 'inn') {
    along(0.92, 0.07, 0.07, lip);
    for (let x = -hx + 0.3; x < hx; x += 0.62)
      for (const s of [-1, 1]) q.box(x, 0.5, s * (hz - 0.015), 0.04, 0.8, 0.03, wood);
    for (let z = -hz + 0.3; z < hz; z += 0.62)
      for (const s of [-1, 1]) q.box(s * (hx - 0.015), 0.5, z, 0.03, 0.8, 0.04, wood);
  }
  // seams between the floorboards
  if (pub || id === 'restIn' || id === 'sushi')
    for (let z = -hz + 0.35; z < hz; z += 0.35) {
      q.box(0, 0.004, z, hx * 2, 0.003, 0.014, [0.035, 0.02, 0.012]);
      for (let x = -hx + r() * 2; x < hx; x += 1.7 + r())
        q.box(x, 0.0045, z + 0.17, 0.014, 0.003, 0.34, [0.035, 0.02, 0.012]);
    }

  if (pub || id === 'sushi' || id === 'restIn' || id === 'teahouseIn') {
    const items = id === 'sushi' ? FISH : id === 'teahouseIn' ? SWEET : MENU,
      mat = strips(id === 'sushi' ? 'fish' : id === 'teahouseIn' ? 'sweet' : 'menu', items);
    for (const side of [left, right]) side(mat, 1.5, 0.75, 1.75, -hz * 0.66);
    front(mat, 1.5, 0.75, -hx * 0.62, 1.7);
  }
  if (id === 'karaoke') {
    front(poster('k1', '今夜も', '歌おう', 'フリータイム ¥980', '#1c1440', '#ff6ab4'), 0.75, 1.05, -1.9, 1.6);
    front(poster('k2', 'ドリンク', '飲放題', '一時間 ¥500', '#10243a', '#7fe0ff'), 0.75, 1.05, 1.9, 1.6);
    q.box(0, 2.86, 0.2, 0.03, 0.3, 0.03, [0.4, 0.4, 0.42]);
    for (let i = 0; i < 60; i++) {
      const a = r() * 6.283,
        b = Math.acos(r() * 2 - 1),
        s = 0.2;
      q.box(
        Math.sin(b) * Math.cos(a) * s,
        2.6 + Math.cos(b) * s,
        0.2 + Math.sin(b) * Math.sin(a) * s,
        0.055,
        0.055,
        0.055,
        [0.7, 0.75, 0.85],
        r() < 0.3 ? 1.6 : 0.25,
      );
    }
    for (let i = 0; i < 46; i++) {
      const z = -hz + 0.4 + r() * (hz * 2 - 0.8);
      q.box(
        (i % 2 ? 1 : -1) * (hx - 0.02),
        1.4 + r() * 1.1,
        z,
        0.02,
        0.045,
        0.045,
        i % 3 ? [0.5, 0.5, 1.0] : [1, 0.4, 0.7],
        1.3,
      );
    }
  } else if (id === 'hotelRoom') {
    left(calendar(), 0.45, 0.56, 1.55, 0.9);
    right(poster('h1', 'ホテル月影', '静', 'おやすみなさい', '#e8dfc8', '#1d2a44'), 0.6, 0.85, 1.65, 1.6);
    q.box(hx - 0.14, 2.3, -1.6, 0.22, 0.3, 0.95, [0.72, 0.72, 0.7]); // air conditioner
    for (let i = 0; i < 4; i++) q.box(hx - 0.255, 2.2 + i * 0.035, -1.6, 0.01, 0.012, 0.8, [0.2, 0.2, 0.2]);
    for (const x of [-0.55, -0.4]) q.box(x, 0.04, -0.2, 0.11, 0.05, 0.26, [0.8, 0.78, 0.72]); // slippers
  } else {
    right(calendar(), 0.48, 0.6, 1.55, hz * 0.55);
    left(clock(), 0.42, 0.42, 2.2, hz * 0.5);
    front(poster('b1', '夏だ！', '生ビール', '冷えてます', '#f2c53d', '#1d2a44'), 0.6, 0.85, hx * 0.62, 1.65);
  }
  // the small things on a counter: chopstick pots, sauce bottles, glasses, little plates
  if (pub)
    for (const x of [-1.55, -0.6, 0.45, 1.5]) {
      const z = -1.05,
        y = 1.115;
      q.box(x, y + 0.06, z - 0.08, 0.08, 0.12, 0.08, [0.12, 0.05, 0.03]);
      for (let i = 0; i < 4; i++)
        q.box(x - 0.025 + i * 0.017, y + 0.16, z - 0.08, 0.009, 0.1, 0.009, [0.55, 0.38, 0.16]);
      q.box(x + 0.13, y + 0.06, z - 0.08, 0.055, 0.12, 0.055, [0.1, 0.03, 0.02]);
      q.box(x + 0.13, y + 0.135, z - 0.08, 0.035, 0.03, 0.035, [0.7, 0.08, 0.05]);
      if (r() < 0.7) {
        q.box(x + 0.34, y + 0.075, z + 0.02, 0.085, 0.15, 0.085, [0.55, 0.36, 0.1], 0.3);
        q.box(x + 0.34, y + 0.165, z + 0.02, 0.09, 0.03, 0.09, [0.85, 0.84, 0.8], 0.25);
      }
      q.box(x + 0.02, y + 0.008, z + 0.09, 0.2, 0.012, 0.14, [0.7, 0.68, 0.6], 0.08);
    }
}

const hanger = (W, X) => (mat, w, h, x, y, z, turn) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(X + x, y, z);
  m.rotation.y = turn;
  W.add(m);
};
const car1 = () => poster('p1', '全国ドリフト選手権', '峠', '2002 夏', '#1a1440', '#ffb45a'),
  car2 = () => poster('p2', '北港ミーティング', '夜会', '毎週土曜', '#e8dfc8', '#8c1a14');
// a jacket on a hook, against a wall that faces +x
function jacket(box, x, z, col) {
  box(x, 1.72, z, 0.04, 0.05, 0.3, [0.14, 0.08, 0.04]);
  box(x + 0.03, 1.32, z, 0.09, 0.72, 0.52, col);
  for (const e of [-0.32, 0.32])
    box(
      x + 0.03,
      1.34,
      z + e,
      0.08,
      0.66,
      0.13,
      col.map((v) => v * 0.85),
    );
  box(
    x + 0.08,
    1.4,
    z,
    0.008,
    0.56,
    0.03,
    col.map((v) => v * 0.5),
  );
}
// cups, a stack of car magazines, a fan: the clutter of somebody actually living there
function clutter(box, q, X) {
  const cup = (x, y, z) => {
      box(x, y + 0.06, z, 0.1, 0.12, 0.1, [0.8, 0.76, 0.66]);
      box(x, y + 0.07, z, 0.105, 0.045, 0.105, [0.62, 0.07, 0.04]);
      box(x, y + 0.125, z, 0.11, 0.01, 0.11, [0.85, 0.84, 0.8]);
    },
    pile = (x, z, n) => {
      const cols = [
        [0.55, 0.08, 0.05],
        [0.08, 0.18, 0.5],
        [0.75, 0.6, 0.1],
        [0.7, 0.68, 0.62],
        [0.1, 0.1, 0.11],
      ];
      for (let i = 0; i < n; i++)
        box(x + (i % 2) * 0.02, 0.02 + i * 0.022, z - (i % 3) * 0.015, 0.22, 0.02, 0.3, cols[i % 5]);
    },
    fan = (x, z) => {
      box(x, 0.04, z, 0.34, 0.06, 0.34, [0.55, 0.62, 0.66]);
      box(x, 0.42, z, 0.05, 0.72, 0.05, [0.6, 0.66, 0.7]);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 6.283;
        q.beam(
          [X + x + Math.cos(a) * 0.22, 0.95 + Math.sin(a) * 0.22, z],
          [X + x + Math.cos(a + 0.393) * 0.22, 0.95 + Math.sin(a + 0.393) * 0.22, z],
          0.012,
          [0.7, 0.74, 0.76],
        );
        if (i % 4 === 0)
          q.beam([X + x, 0.95, z], [X + x + Math.cos(a) * 0.19, 0.95 + Math.sin(a) * 0.19, z], 0.07, [0.2, 0.45, 0.7]);
      }
      box(x, 0.95, z, 0.09, 0.09, 0.1, [0.6, 0.66, 0.7]);
    };
  return { cup, pile, fan };
}

// your own one room
export function ownRoom(q, W, X) {
  const box = (x, y, z, w, h, d, c, e) => q.box(X + x, y, z, w, h, d, c, e),
    hang = hanger(W, X),
    { cup, pile, fan } = clutter(box, q, X);
  hang(car1(), 0.62, 0.87, -2.9, 1.45, -2.93, 0);
  hang(calendar(), 0.44, 0.55, 3.0, 1.45, -2.93, 0);
  hang(clock(), 0.36, 0.36, 0.55, 2.16, 2.93, Math.PI);
  hang(car2(), 0.55, 0.78, 0.55, 1.35, 2.93, Math.PI);
  jacket(box, -3.94, -1.9, [0.05, 0.09, 0.22]);
  jacket(box, -3.94, -1.0, [0.2, 0.2, 0.19]);
  pile(-3.6, 1.7, 9);
  pile(1.5, 2.6, 5);
  pile(0.75, 0.55, 2);
  cup(0.75, 0.365, 0.45);
  cup(-0.05, 0.365, 0.1);
  fan(3.45, 2.2);
  // moving boxes not quite unpacked, and the bag from the flight
  box(3.5, 0.22, -2.45, 0.7, 0.44, 0.6, [0.36, 0.25, 0.13]);
  box(3.55, 0.6, -2.5, 0.55, 0.32, 0.48, [0.4, 0.28, 0.15]);
  box(3.5, 0.45, -2.14, 0.72, 0.02, 0.1, [0.6, 0.5, 0.3]);
  box(2.95, 0.17, 1.35, 0.4, 0.3, 0.8, [0.07, 0.14, 0.1]);
  for (const z of [1.18, 1.52]) box(2.95, 0.33, z, 0.42, 0.03, 0.06, [0.03, 0.03, 0.03]);
  // on the kitchen: a kettle, a rice cooker, bottles
  box(0.05, 0.98, -2.7, 0.2, 0.19, 0.2, [0.6, 0.62, 0.64]);
  box(0.18, 1.01, -2.7, 0.1, 0.03, 0.04, [0.6, 0.62, 0.64]);
  box(1.18, 1.0, -2.7, 0.32, 0.23, 0.3, [0.76, 0.76, 0.72]);
  box(1.18, 1.13, -2.7, 0.26, 0.04, 0.24, [0.3, 0.3, 0.32]);
  for (const [x, c] of [
    [-1.55, [0.06, 0.22, 0.08]],
    [-1.4, [0.35, 0.17, 0.03]],
  ]) {
    box(x, 1.01, -2.8, 0.09, 0.24, 0.09, c);
    box(x, 1.16, -2.8, 0.035, 0.07, 0.035, c);
  }
}

// the living room everybody shares
export function sharedRoom(q, W, X) {
  const box = (x, y, z, w, h, d, c, e) => q.box(X + x, y, z, w, h, d, c, e),
    hang = hanger(W, X),
    { cup, pile, fan } = clutter(box, q, X),
    wood = [0.22, 0.13, 0.07],
    r = rng(1313);
  // beams overhead, a rail round the walls
  for (const x of [-2.5, 0, 2.5]) box(x, 2.47, 0, 0.14, 0.08, 7, wood);
  for (const z of [-3.47, 3.47]) box(0, 2.2, z, 10, 0.06, 0.05, wood);
  for (const x of [-4.97, 4.97]) box(x, 2.2, 0, 0.05, 0.06, 7, wood);
  hang(clock(), 0.36, 0.36, -0.35, 1.95, -3.44, 0);
  hang(calendar(), 0.42, 0.52, -0.35, 1.3, -3.44, 0);
  // a rack of MiniDiscs, magazines and one trophy from somewhere
  for (const x of [0.12, 1.22]) box(x, 0.75, -3.25, 0.04, 1.5, 0.36, [0.3, 0.31, 0.34]);
  for (const y of [0.3, 0.72, 1.14, 1.5]) box(0.67, y, -3.25, 1.12, 0.03, 0.36, [0.34, 0.2, 0.1]);
  for (const y of [0.32, 0.74, 1.16])
    for (let x = 0.18; x < 1.14;) {
      const w = 0.025 + r() * 0.04,
        h = 0.17 + r() * 0.14;
      if (r() < 0.86)
        box(
          x + w / 2,
          y + h / 2,
          -3.23,
          w,
          h,
          0.22,
          [
            [0.55, 0.08, 0.05],
            [0.08, 0.18, 0.5],
            [0.75, 0.6, 0.1],
            [0.65, 0.63, 0.58],
            [0.1, 0.35, 0.18],
          ][Math.floor(r() * 5)],
        );
      x += w + 0.008;
    }
  box(0.45, 1.56, -3.25, 0.12, 0.09, 0.12, wood);
  box(0.45, 1.69, -3.25, 0.09, 0.17, 0.09, [0.85, 0.62, 0.15], 0.4);
  jacket(box, -4.94, -2.35, [0.3, 0.07, 0.05]);
  pile(-2.6, -0.9, 8);
  pile(-1.75, 0.45, 2);
  cup(-1.65, 0.385, 0.45);
  cup(-0.75, 0.385, 0.05);
  fan(4.4, 3.0);
  // the kitchen counter: kettle, rice cooker, a drying rack
  box(2.35, 1.04, -3.15, 0.34, 0.26, 0.32, [0.76, 0.76, 0.72]);
  box(2.35, 1.19, -3.15, 0.28, 0.04, 0.26, [0.3, 0.3, 0.32]);
  box(2.75, 1.01, -3.2, 0.2, 0.2, 0.2, [0.6, 0.62, 0.64]);
  for (let i = 0; i < 4; i++) box(2.95 + i * 0.09, 1.03, -3.05, 0.02, 0.24, 0.24, [0.75, 0.76, 0.74]);
}
