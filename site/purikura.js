// The sticker photo booth at Game City: pick a backdrop, pull three faces, stick things on, and it goes in the album.
export const PURI_COST = 300;
const BACKS = [
  ['Bubblegum', '#ffb7d5', '#ff7fb8'],
  ['Summer sky', '#aee2ff', '#5cb8f5'],
  ['Melon soda', '#d6ffb0', '#86d860'],
  ['Night stars', '#33276a', '#120c32'],
];
const WORDS = ['夏 2002', 'ずっと友達', '最高！', 'また来よう', 'なかよし', 'ドライブ部'];
const POSE = ['peace', 'wink', 'tongue', 'surprise'];
// you, and the four who might squeeze in with you
const LOOKS = {
  You: { skin: '#f1c9a5', hair: '#3a2a20', style: 'short', top: '#2a3450' },
  Kenji: { skin: '#e8bd92', hair: '#4a2a12', style: 'spiky', top: '#1c2740' },
  Mio: { skin: '#f6d2b4', hair: '#2a1a16', style: 'long', top: '#e8e0d0' },
  Tasha: { skin: '#d09a78', hair: '#6a3018', style: 'tail', top: '#d8701c' },
  Dex: { skin: '#a8724e', hair: '#14161c', style: 'cap', top: '#4a5838' },
};
const pick = (a) => a[Math.floor(Math.random() * a.length)];

function heart(x, cx, cy, r, col) {
  x.fillStyle = col;
  x.beginPath();
  x.moveTo(cx, cy + r);
  x.bezierCurveTo(cx - r * 2, cy - r * 0.2, cx - r * 0.7, cy - r * 1.5, cx, cy - r * 0.4);
  x.bezierCurveTo(cx + r * 0.7, cy - r * 1.5, cx + r * 2, cy - r * 0.2, cx, cy + r);
  x.fill();
}
function star(x, cx, cy, r, col) {
  x.fillStyle = col;
  x.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2,
      q = i % 2 ? r * 0.45 : r;
    x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q);
  }
  x.fill();
}
const dot = (x, cx, cy, r, col, ry = r) => {
  x.fillStyle = col;
  x.beginPath();
  x.ellipse(cx, cy, r, ry, 0, 0, 7);
  x.fill();
};
const line = (x, pts, w, col) => {
  x.strokeStyle = col;
  x.lineWidth = w;
  x.lineCap = x.lineJoin = 'round';
  x.beginPath();
  pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
  x.stroke();
};

// one head and shoulders, drawn big-eyed the way the booth likes to make you
function face(x, name, cx, cy, k, pose, tilt) {
  const L = LOOKS[name];
  x.save();
  x.translate(cx, cy);
  x.scale(k, k);
  x.rotate(tilt);
  if (L.style === 'long') dot(x, 0, 8, 37, L.hair, 46);
  if (L.style === 'tail') dot(x, 36, 6, 13, L.hair, 30);
  x.fillStyle = L.top;
  x.beginPath();
  x.roundRect(-40, 34, 80, 60, 22);
  x.fill();
  dot(x, 0, 30, 10, L.skin, 14);
  dot(x, 0, 0, 31, L.skin, 34);
  // hair
  x.fillStyle = L.hair;
  x.beginPath();
  x.ellipse(0, -10, 34, 29, 0, Math.PI, 0);
  x.fill();
  if (L.style === 'spiky') for (let i = -3; i <= 3; i++) star(x, i * 9, -31 + Math.abs(i) * 3, 11, L.hair);
  else if (L.style === 'cap') {
    x.fillStyle = '#1a1c28';
    x.beginPath();
    x.ellipse(0, -15, 34, 25, 0, Math.PI, 0);
    x.fill();
    x.fillRect(-34, -18, 76, 7);
  } else for (let i = -2; i <= 2; i++) dot(x, i * 12, -16 + Math.abs(i) * 2, 9, L.hair, 7);
  // eyes and mouth
  for (const s of [-1, 1]) {
    if (pose === 'wink' && s > 0)
      line(
        x,
        [
          [5, 1],
          [12, -3],
          [19, 1],
        ],
        3,
        '#241810',
      );
    else {
      dot(x, s * 12, 0, pose === 'surprise' ? 8 : 6.5, '#241810', pose === 'surprise' ? 10 : 8);
      dot(x, s * 12 - 2, -3, 2.6, '#ffffff');
    }
    dot(x, s * 19, 12, 6, '#ff6a7a55', 4);
  }
  if (pose === 'surprise') dot(x, 0, 20, 5, '#7a2a20', 7);
  else {
    line(
      x,
      [
        [-9, 16],
        [0, 22],
        [9, 16],
      ],
      3,
      '#7a2a20',
    );
    if (pose === 'tongue') dot(x, 4, 23, 4.5, '#ff6a7a', 5.5);
  }
  // the hand that is doing the peace sign
  if (pose === 'peace' || pose === 'wink') {
    line(
      x,
      [
        [34, 46],
        [36, 24],
        [31, 2],
      ],
      7,
      L.skin,
    );
    line(
      x,
      [
        [36, 24],
        [44, 3],
      ],
      7,
      L.skin,
    );
    dot(x, 35, 28, 9, L.skin);
  }
  x.restore();
}

export function newShot(back, mates) {
  const poses = POSE.slice().sort(() => Math.random() - 0.5);
  return { back, who: ['You', ...mates], poses };
}
function frame(x, shot, i, px, py, w, h) {
  const [, a, b] = BACKS[shot.back];
  x.save();
  x.beginPath();
  x.roundRect(px, py, w, h, 14);
  x.clip();
  const g = x.createLinearGradient(px, py, px, py + h);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  x.fillStyle = g;
  x.fillRect(px, py, w, h);
  for (let j = 0; j < 14; j++) {
    const sx = px + ((j * 73 + i * 41) % w),
      sy = py + ((j * 47 + i * 29) % (h * 0.8));
    if (shot.back === 3) star(x, sx, sy, 3 + (j % 3) * 2, '#fff6b0aa');
    else dot(x, sx, sy, 3 + (j % 4) * 2, '#ffffff55');
  }
  const n = shot.who.length,
    k = (w / 320) * (n > 2 ? 0.94 : 1.12);
  shot.who.forEach((name, j) => {
    const cx = px + w * ((j + 0.5) / n),
      cy = py + h * (0.56 + ((j + i) % 2) * 0.07);
    face(x, name, cx, cy, k, shot.poses[(i + j) % 4], ((j - (n - 1) / 2) * -0.12 * ((i % 2) + 1)) / 1.5);
  });
  x.restore();
}
// the printed sheet: four frames, a few words and stickers. `n` is how many frames are taken so far
export function sheet(x, shot, n, W = 640, H = 480) {
  x.fillStyle = '#fffaf2';
  x.fillRect(0, 0, W, H);
  const w = (W - 36) / 2,
    h = (H - 66) / 2;
  for (let i = 0; i < 4; i++) {
    const px = 12 + (i % 2) * (w + 12),
      py = 12 + Math.floor(i / 2) * (h + 10);
    if (i < n) frame(x, shot, i, px, py, w, h);
    else {
      x.fillStyle = '#e4dccf';
      x.beginPath();
      x.roundRect(px, py, w, h, 14);
      x.fill();
    }
  }
  x.font = '22px DotGothic16, monospace';
  x.textAlign = 'center';
  x.fillStyle = '#d4488a';
  x.fillText('GAME CITY ♡ プリントシール', W / 2, H - 14);
}
// one sticker: a word, a heart or a star, somewhere on the sheet
export function sticker(x, i, W = 640, H = 480) {
  const px = 100 + Math.random() * (W - 200),
    py = 50 + Math.random() * (H - 120);
  x.save();
  x.translate(px, py);
  x.rotate(Math.random() * 0.5 - 0.25);
  if (i % 3 === 0) {
    x.font = '38px "Mochiy Pop One", DotGothic16, sans-serif';
    x.textAlign = 'center';
    x.lineJoin = 'round';
    x.lineWidth = 9;
    x.strokeStyle = '#fff';
    const word = pick(WORDS);
    x.strokeText(word, 0, 0);
    x.fillStyle = pick(['#e8307a', '#2a6ae0', '#f07a10', '#20a060']);
    x.fillText(word, 0, 0);
  } else if (i % 3 === 1) {
    heart(x, 0, 0, 22, '#fff');
    heart(x, 0, 0, 16, pick(['#ff3a7a', '#ff7ab0', '#c060f0']));
  } else {
    star(x, 0, 0, 27, '#fff');
    star(x, 0, 0, 20, pick(['#ffd020', '#40c8ff', '#ff9030']));
  }
  x.restore();
}
export const BACK_NAMES = BACKS.map((b) => b[0]);
