// How your car looks, as ten small numbers per car: paint, hood, wheels, their color, how low, stickers. 0 is always "as it came".
// The numbers are all that's saved or sent to other people, so nothing odd can come in from outside.
import { THREE, LAMPS, uni, rng } from './common.js';
const C = (h) => [1, 3, 5].map((i) => +((parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2 * 0.92).toFixed(3));
// name, color, how shiny
export const PAINT = [
  ['As it came'],
  ['Chalk white', C('#dedbd2'), 0.07],
  ['Wet black', C('#17171a'), 0.13],
  ['Gunmetal', C('#5a5f66'), 0.2],
  ['Midnight purple', C('#3d2560'), 0.22],
  ['Harbor blue', C('#1f4f94'), 0.16],
  ['Ice blue', C('#9cc4d6'), 0.1],
  ['Lime', C('#8fb82a'), 0.1],
  ['Moonmart yellow', C('#e0ae22'), 0.08],
  ['Persimmon', C('#cf5a1c'), 0.1],
  ['Lantern red', C('#a8201c'), 0.11],
  ['Pudding', C('#d8b77a'), 0.08],
  ['Bubblegum', C('#d77a9c'), 0.1],
  ['Primer gray', C('#8a8a86'), 0.012],
  ['Forest green', C('#1f4a34'), 0.16],
  ['Champagne', C('#b7a88a'), 0.22],
];
export const HOOD = ['As it came', 'Same as the car', 'Black'],
  RIM = ['As they came', 'five', 'six', 'mesh', 'eight', 'three', 'steel'],
  RIMC = ['silver', 'bronze', 'white', 'black', 'gold', 'red'];
// how low it sits, in small steps of STEP_LOW metres
export const STEP_LOW = 0.006,
  LOW = Array.from({ length: 13 }, (_, i) => (i ? `${i * 6} mm down` : 'Stock')),
  SIDE = ['Nothing', 'Race number', 'Color band', 'Brush stripe', 'Lightning', 'Waves'],
  TOP = ['Nothing', 'Two stripes', 'One wide stripe', 'Checkers'],
  GLASSB = ['Nothing', 'SIDEWAYS TALK', 'EXIT 13A', '横滑り', '夜遊び', 'Your name'],
  BITS = ['None', 'A few', 'All of them'];
export const ART = ['Nothing', 'Big wave', 'Skeleton', 'Flames', 'Tiger'],
  KANJI = ['Nothing', '夜走り', '一期一会', '風神', '仲間', '暴れ馬'],
  GLOW = ['Off', 'Blue', 'Green', 'Purple', 'Red', 'White'],
  GLOWC = [null, [0.08, 0.3, 1.0], [0.08, 1.0, 0.25], [0.62, 0.1, 1.0], [1.0, 0.05, 0.04], [0.8, 0.9, 1.0]],
  DOORS = ['Nothing', 'Shop sponsors', 'Team name'],
  WING = ['As it came', 'Tiger stripes'];
export const FIELDS = [
  ['Paint', PAINT.map((q) => q[0])],
  ['Hood', HOOD],
  [
    'Wheels',
    ['As they came', 'Five spoke', 'Six spoke', 'Mesh', 'Eight spoke', 'Three wide spokes', 'Steel with a cap'],
  ],
  ['Wheel color', ['Silver', 'Bronze', 'White', 'Black', 'Gold', 'Red']],
  ['Ride height', LOW],
  ['Side', SIDE],
  ['Stripes', TOP],
  ['Windshield', GLASSB],
  ['Small stickers', BITS],
  ['Number', Array.from({ length: 100 }, (_, i) => String(i))],
  ['Hood art', ART],
  ['Back glass', KANJI],
  ['Roof kanji', KANJI],
  ['Underglow', GLOW],
  ['Door decals', DOORS],
  ['Wing', WING],
  ['Number plate', ['Standard', 'Glowing']],
];
export const tidy = (a) =>
  FIELDS.map(([, l], i) =>
    Array.isArray(a) && Number.isInteger(a[i]) && a[i] >= 0 && a[i] < l.length ? a[i] : i === 9 ? 13 : 0,
  );
export const stock = (a) => tidy(a).every((v, i) => i === 9 || i === 16 || !v);

const JP = '900 1px "Noto Sans JP", sans-serif',
  font = (n) => JP.replace('1px', `${n}px`);
// painted hoods: drawn here from scratch, on the bit of the sheet that goes over the bonnet (0..512 across, 512..768 down)
function hoodArt(c, kind, col, ink, hot) {
  const r = rng(kind * 7 + 3);
  c.save();
  c.translate(0, 512);
  c.beginPath();
  c.rect(0, 0, 512, 256);
  c.clip();
  c.lineCap = c.lineJoin = 'round';
  if (kind === 1) {
    c.fillStyle = '#14305e';
    c.fillRect(0, 0, 512, 256);
    for (let k = 0; k < 4; k++) {
      const y = 60 + k * 54,
        f = ['#1d4f8c', '#2a72b0', '#4a9ccc', '#8cc8e0'][k];
      c.fillStyle = f;
      c.beginPath();
      c.moveTo(0, 256);
      c.lineTo(0, y);
      for (let x = 0; x < 540; x += 128) {
        const s = x + (k % 2) * 60;
        c.bezierCurveTo(s + 40, y - 58, s + 112, y - 52, s + 96, y - 4);
        c.bezierCurveTo(s + 84, y - 30, s + 56, y - 22, s + 128, y);
      }
      c.lineTo(512, 256);
      c.fill();
      c.strokeStyle = '#f2f0e8';
      c.lineWidth = 6;
      c.stroke();
    }
    for (let i = 0; i < 60; i++) {
      c.fillStyle = '#f2f0e8';
      c.beginPath();
      c.arc(r() * 512, r() * 110, 1.5 + r() * 4, 0, 7);
      c.fill();
    }
  }
  if (kind === 2) {
    c.fillStyle = '#17161a';
    c.fillRect(0, 0, 512, 256);
    const bone = '#e8e2cc';
    c.fillStyle = bone;
    c.beginPath();
    c.ellipse(256, 100, 84, 76, 0, 0, 7);
    c.fill();
    c.fillRect(210, 140, 92, 54);
    c.fillStyle = '#17161a';
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(256 + s * 36, 108, 24, 27, s * 0.3, 0, 7);
      c.fill();
    }
    c.beginPath();
    c.moveTo(256, 130);
    c.lineTo(244, 154);
    c.lineTo(268, 154);
    c.fill();
    for (let i = 0; i < 6; i++) c.fillRect(220 + i * 15, 170, 3, 26);
    c.strokeStyle = bone;
    c.lineWidth = 12;
    for (const s of [-1, 1])
      for (let k = 0; k < 4; k++) {
        c.beginPath();
        c.moveTo(256 + s * 104, 70 + k * 44);
        c.quadraticCurveTo(256 + s * 180, 40 + k * 44, 256 + s * 236, 84 + k * 46);
        c.stroke();
      }
  }
  if (kind === 3) {
    for (const [f, k] of [
      ['#b81c10', 1],
      ['#ef6a10', 0.74],
      ['#ffc41c', 0.46],
    ]) {
      c.fillStyle = f;
      c.beginPath();
      c.moveTo(60, 0);
      c.lineTo(452, 0);
      for (let i = 6; i >= 0; i--) {
        const x = 70 + i * 62,
          len = (110 + ((i * 3) % 4) * 38) * k;
        c.quadraticCurveTo(x + 44, len * 0.5, x + 10 + Math.sin(i) * 24, len);
        c.quadraticCurveTo(x, len * 0.45, x - 28, 18);
      }
      c.fill();
    }
  }
  if (kind === 4) {
    c.fillStyle = '#e8a414';
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = '#17120c';
    for (let i = 0; i < 9; i++)
      for (const s of [0, 1]) {
        const y = i * 32 + (s ? 12 : 0),
          x = s ? 512 : 0,
          m = s ? -1 : 1,
          len = 130 + r() * 110;
        c.beginPath();
        c.moveTo(x, y - 14);
        c.quadraticCurveTo(x + m * len * 0.5, y + 4, x + m * len, y + 30 - r() * 20);
        c.quadraticCurveTo(x + m * len * 0.45, y + 16, x, y + 12);
        c.fill();
      }
  }
  c.restore();
}
// every sticker on one sheet: the side of the car on top, the long stripe under it, the windshield strip, then the hood, roof and back glass
export function sheet(l, name, col) {
  const [, , , , , side, top, banner, bits, num, art, rear, roof, , doors] = l;
  if (!side && !top && !banner && !bits && !art && !rear && !roof && !doors) return null;
  const v = document.createElement('canvas');
  v.width = 1024;
  v.height = 1024;
  const c = v.getContext('2d'),
    lum = col[0] * 0.3 + col[1] * 0.6 + col[2] * 0.1,
    ink = lum > 0.16 ? '#17161a' : '#e9e6dc',
    hot = lum > 0.16 && col[0] > col[2] * 1.6 ? '#1c3f8c' : '#d2372a';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if (side === 1) {
    c.fillStyle = '#ece9df';
    c.beginPath();
    c.arc(430, 128, 92, 0, 7);
    c.fill();
    c.strokeStyle = '#17161a';
    c.lineWidth = 7;
    c.beginPath();
    c.arc(430, 128, 84, 0, 7);
    c.stroke();
    c.fillStyle = '#17161a';
    c.font = font(num > 9 ? 104 : 124);
    c.fillText(num, 430, 136);
  }
  if (side === 2) {
    c.fillStyle = ink;
    c.fillRect(0, 140, 1024, 116);
    c.fillStyle = hot;
    c.fillRect(0, 122, 1024, 10);
  }
  if (side === 3) {
    const r = rng(4);
    for (let i = 0; i < 46; i++) {
      const y = 60 + i * 2.6,
        a = 20 + r() * 80,
        b = 1000 - r() * 260 - i * 3;
      c.globalAlpha = 1;
      c.fillStyle = r() < 0.12 ? '#0000' : hot;
      c.fillRect(a, y + r() * 2, b - a, 2.8);
    }
    c.fillStyle = ink;
    c.font = font(96);
    c.fillText('走', 800, 126);
  }
  if (side === 4) {
    c.fillStyle = hot;
    const z = (d, k) => {
      c.beginPath();
      [
        [20, 150],
        [420, 60],
        [380, 118],
        [700, 46],
        [640, 108],
        [1010, 40],
        [610, 178],
        [660, 130],
        [330, 206],
        [390, 150],
        [20, 150],
      ].forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x + d, y + d * k));
      c.closePath();
      c.fill();
    };
    z(0, 0);
    c.strokeStyle = ink;
    c.lineWidth = 6;
    c.stroke();
  }
  if (side === 5) {
    for (let k = 0; k < 3; k++) {
      c.fillStyle = [hot, ink, '#5fa3c4'][k];
      c.beginPath();
      c.moveTo(0, 256);
      for (let x = 0; x <= 1024; x += 16) c.lineTo(x, 128 + k * 42 + Math.sin(x / 74 + k * 1.4) * 26 - x * 0.02);
      c.lineTo(1024, 256);
      c.fill();
    }
  }
  if (bits) {
    const S = [
        ['Moonmart', '#4a1d7a', '#ffd23c'],
        ['SECOND GEAR', '#1b4e9b', '#ffe14d'],
        ['佐藤自動車', '#e9e4d4', '#a3201a'],
        ['Hoshiya', '#e07a1c', '#2a1208'],
        ['NIGHT OIL', '#17161a', '#e9e6dc'],
        ['イカ', '#3f7fb5', '#fff'],
        ['TOUGE CLUB', '#c8322c', '#fff'],
        ['ken13', '#e9e6dc', '#17161a'],
      ],
      n = bits === 1 ? 4 : 8;
    for (let i = 0; i < n; i++) {
      const x = i % 2 ? 838 : 118,
        y = 34 + (i >> 1) * 50 + (i % 2) * 6,
        w = 150;
      c.save();
      c.translate(x, y);
      c.rotate((((i * 37) % 7) - 3) * 0.012);
      c.fillStyle = S[i][1];
      c.fillRect(-w / 2, -19, w, 38);
      c.fillStyle = S[i][2];
      c.font = font(24);
      c.fillText(S[i][0], 0, 1, w - 10);
      c.restore();
    }
  }
  if (top === 1) {
    c.fillStyle = ink;
    c.fillRect(0, 274, 1024, 38);
    c.fillRect(0, 332, 1024, 38);
  }
  if (top === 2) {
    c.fillStyle = hot;
    c.fillRect(0, 278, 1024, 88);
    c.fillStyle = ink;
    c.fillRect(0, 268, 1024, 5);
    c.fillRect(0, 371, 1024, 5);
  }
  if (top === 3) {
    for (let i = 0; i < 64; i++)
      for (let j = 0; j < 6; j++)
        if ((i + j) % 2) {
          c.fillStyle = ink;
          c.fillRect(i * 16, 272 + j * 16, 16, 16);
        }
  }
  const w = GLASSB[banner];
  if (banner) {
    c.fillStyle = banner === 3 ? '#a8201c' : banner === 4 ? '#3d2560' : '#ece9df';
    c.fillRect(0, 392, 1024, 112);
    c.fillStyle = banner === 3 || banner === 4 ? '#f2ecdc' : '#17161a';
    c.font = font(78);
    c.fillText(banner === 5 ? (name || 'Nick').toUpperCase() : w, 512, 452, 960);
  }
  if (doors === 1) {
    const S = [
      ['佐藤自動車', '#f4f1e4', '#a3201a'],
      ['SECOND GEAR', '#e2a01c', '#16120c'],
      ['三日月タイヤ', '#17161a', '#f0b810'],
      ['BOON', '#1f4fa8', '#ffffff'],
      ['らーめん 竜', '#8a1208', '#fff6e8'],
    ];
    S.forEach(([s, bg, fg], i) => {
      const x = 250 + (i % 3) * 190 + (i > 2 ? 95 : 0),
        y = i > 2 ? 190 : 128;
      c.fillStyle = bg;
      c.fillRect(x, y, 176, 52);
      c.fillStyle = fg;
      c.font = font(30);
      c.fillText(s, x + 88, y + 28, 164);
    });
  }
  if (doors === 2) {
    c.save();
    c.translate(520, 150);
    c.transform(1, 0, -0.28, 1, 0, 0);
    c.font = font(108);
    c.lineJoin = 'round';
    c.lineWidth = 16;
    c.strokeStyle = ink === '#17161a' ? '#e9e6dc' : '#17161a';
    c.strokeText('TEAM 夜遊び', 0, 0, 560);
    c.fillStyle = ink;
    c.fillText('TEAM 夜遊び', 0, 0, 560);
    c.fillStyle = hot;
    c.fillRect(-290, 66, 580, 12);
    c.restore();
  }
  if (art) hoodArt(c, art, col, ink, hot);
  // lettering for the roof and the back glass, white vinyl with a thin dark edge
  const word = (s, x, y, w, h, fill) => {
    c.save();
    c.font = `400 ${h}px "Yuji Syuku", "Noto Sans JP", serif`;
    c.lineJoin = 'round';
    c.lineWidth = h * 0.09;
    c.strokeStyle = '#000a';
    c.strokeText(s, x, y, w);
    c.fillStyle = fill;
    c.fillText(s, x, y, w);
    c.restore();
  };
  if (roof) word(KANJI[roof], 768, 648, 470, 180, ink);
  if (rear) word(KANJI[rear], 512, 836, 980, 118, '#f2f0e8');
  const t = new THREE.CanvasTexture(v);
  t.anisotropy = 4;
  t.colorSpace = THREE.NoColorSpace;
  return t;
}
const mat = (tex) =>
  new THREE.ShaderMaterial({
    uniforms: { ...uni, uT: { value: tex } },
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    vertexShader:
      'varying vec2 vU; varying vec3 vW, vN; void main(){ vU = uv; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader:
      LAMPS +
      'varying vec2 vU; varying vec3 vW, vN; uniform sampler2D uT; void main(){ vec4 q = texture2D(uT, vU); if (q.a < 0.5) discard; vec3 V = cameraPosition - vW; float d = length(V); V /= d; vec3 n = normalize(vN); if (dot(n, V) < 0.0) n = -n; float f = 0.06 + 0.94 * pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 4.0); vec3 c = pow(q.rgb, vec3(2.2)) * (uAmb * 1.1 + min(lampLight(vW, n), vec3(1.1)) * 0.8) + env(vW, reflect(-V, n), 0.25) * f; gl_FragColor = vec4(fog(c, d, 0.004), 1.0); }',
  });
// lay the sheet over the skin of the car. B is what body() in cars.js hands back
export function stickers(B, t, l, name, col) {
  const tex = sheet(l, name, col);
  if (!tex) return null;
  const p = [],
    u = [],
    [, cw, rf, , , rr, ds] = t.f,
    quad = (a, b, c, d, U) => {
      for (const i of [0, 1, 2, 0, 2, 3]) {
        p.push(...[a, b, c, d][i]);
        u.push(U[i][0], 1 - U[i][1]);
      }
    },
    lerp = (a, b, k) => a + (b - a) * k;
  if (l[5] || l[8]) {
    const f0 = B.arch[0][1] + 0.004,
      f1 = B.arch[1][0] - 0.004,
      y0 = t.sill + 0.1,
      y1 = t.belt - 0.03,
      X = 12,
      Y = 6;
    for (const m of [1, -1])
      for (let i = 0; i < X; i++)
        for (let j = 0; j < Y; j++) {
          const P = (a, b) => {
              const q = B.side(lerp(f0, f1, a / X), lerp(y0, y1, b / Y), 0.007);
              return [q[0] * m, q[1], q[2]];
            },
            U = (a, b) => [m > 0 ? 1 - a / X : a / X, (1 - b / Y) * 0.25];
          quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), [
            U(i, j),
            U(i + 1, j),
            U(i + 1, j + 1),
            U(i, j + 1),
          ]);
        }
  }
  if (l[6]) {
    const zones = B.boxy
      ? [
          [0.02, cw - 0.012],
          [rf + 0.01, 0.97],
        ]
      : t.open
        ? [
            [0.02, cw - 0.015],
            [ds + 0.02, 0.975],
          ]
        : [
            [0.02, cw - 0.015],
            [rf + 0.006, rr - 0.004],
            [ds + 0.016, 0.972],
          ];
    for (const [a, b] of zones) {
      const X = 8,
        Y = 4;
      for (let i = 0; i < X; i++)
        for (let j = 0; j < Y; j++) {
          const P = (k, n) => {
              const x = lerp(-0.27, 0.27, n / Y),
                q = B.top(lerp(a, b, k / X), Math.abs(x), 0.008);
              return [x, q[1], q[2]];
            },
            U = (k, n) => [lerp(a, b, k / X), (268 + (n / Y) * 108) / 1024];
          quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), [
            U(i, j),
            U(i + 1, j),
            U(i + 1, j + 1),
            U(i, j + 1),
          ]);
        }
    }
  }
  if (l[7]) {
    const a = lerp(cw, rf, 0.8),
      b = lerp(cw, rf, 0.985),
      X = 8,
      w = B.hw * (B.boxy ? 0.66 : 0.56);
    for (let i = 0; i < X; i++) {
      const P = (k, f) => {
          const x = lerp(w, -w, k / X),
            q = B.top(f, Math.abs(x), 0.009);
          return [x, q[1], q[2]];
        },
        U = (k, v) => [k / X, (v ? 392 : 504) / 1024];
      quad(P(i, a), P(i + 1, a), P(i + 1, b), P(i, b), [U(i, 0), U(i + 1, 0), U(i + 1, 1), U(i, 1)]);
    }
  }
  // a panel along the top of the car: from f0 to f1 of its length, w wide each side, showing the sheet from (u0, v0) to (u1, v1); back to front if it's read from behind
  const panel = (f0, f1, w, u0, v0, u1, v1, behind) => {
    const X = 8,
      Y = 8;
    for (let i = 0; i < X; i++)
      for (let j = 0; j < Y; j++) {
        const P = (k, n) => {
            const x = lerp(-w, w, n / Y),
              q = B.top(lerp(f0, f1, k / X), Math.abs(x), 0.009);
            return [x, q[1], q[2]];
          },
          U = (k, n) => [lerp(u0, u1, behind ? n / Y : 1 - n / Y) / 1024, lerp(v0, v1, k / X) / 1024];
        quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), [U(i, j), U(i + 1, j), U(i + 1, j + 1), U(i, j + 1)]);
      }
  };
  if (l[10]) panel(0.035, cw - 0.015, B.hw * 0.72, 0, 512, 512, 768, false);
  if (l[12] && !t.open)
    panel(B.boxy ? rf + 0.04 : rf + 0.012, B.boxy ? 0.85 : rr - 0.012, B.hw * 0.56, 512, 512, 1024, 768, true);
  if (l[11] && !t.open && !B.boxy) panel(rr + 0.006, ds - 0.004, B.hw * 0.55, 0, 768, 1024, 904, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  g.computeVertexNormals();
  return new THREE.Mesh(g, mat(tex));
}
