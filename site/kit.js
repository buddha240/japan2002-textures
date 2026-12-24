// The things people put in their cars: wheel, shift knob, mirrors, gauges and boxes on the dash, and the air freshener.
// All of it is free, all of it can be moved or taken off again. Every name is made up.
import { THREE } from './common.js';

export const KIT = [
  ['wheel', 'Steering wheel', ['Stock', 'Deep three spoke', 'Wood rim', 'Red, snap off']],
  ['knob', 'Shift knob', ['Stock', 'Alloy ball', 'Tall white', 'Clear with bubbles', 'Wood']],
  ['mirror', 'Rear mirror', ['Stock', 'Wide']],
  ['side', 'Side mirrors', ['Stock', 'Round aero', 'Racing stalks']],
  ['boost', 'Boost gauge', ['Off', 'On']],
  ['temp', 'Water temp gauge', ['Off', 'On']],
  ['timer', 'Turbo timer', ['Off', 'On']],
  ['ecu', 'Engine computer', ['Off', 'On']],
  ['fresh', 'Air freshener', ['None', 'Blue stripe', 'Red stripe', 'Green stripe']],
  ['hang', 'Hanging from the mirror', ['Nothing', 'Lucky charm', 'Red tassel', 'CD on a string']],
  ['tissue', 'Tissue box', ['None', 'Quilted', 'Blue velvet']],
];
// these two are bought downtown first
export const SOLD = ['hang', 'tissue'];
// the ones that sit on the dash and can be moved: where each starts, [across, front to back]
export const MOVE = {
  boost: [0.1, -0.66],
  temp: [0.63, -0.66],
  timer: [-0.04, -0.68],
  ecu: [-0.19, -0.66],
  fresh: [-0.42, -0.7],
  tissue: [-0.3, -0.68],
};
const num = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : 0),
  lim = (v, a, b) => Math.max(a, Math.min(b, v));
export function kitOf(S) {
  const k = S.kit || {},
    out = Object.fromEntries(KIT.map(([id, , l]) => [id, num(k[id], l.length)]));
  out.pos = {};
  for (const [id, d] of Object.entries(MOVE)) {
    const p = k.pos?.[id];
    out.pos[id] =
      Array.isArray(p) && p.every(Number.isFinite) ? [lim(p[0], -0.66, 0.68), lim(p[1], -0.92, -0.62)] : [...d];
  }
  return out;
}
// how high the top of the dash is at a spot, including the hood over the gauges
const PROF = [
    [-1.2, 0.8],
    [-1.05, 0.845],
    [-0.86, 0.872],
    [-0.7, 0.872],
    [-0.62, 0.855],
    [-0.585, 0.82],
  ],
  COWL = [
    [-0.9, 0.868],
    [-0.8, 0.94],
    [-0.7, 0.968],
    [-0.62, 0.97],
    [-0.6, 0.962],
  ];
const along = (t, z) => {
  if (z <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++)
    if (z <= t[i][0]) return t[i - 1][1] + ((t[i][1] - t[i - 1][1]) * (z - t[i - 1][0])) / (t[i][0] - t[i - 1][0]);
  return t[t.length - 1][1];
};
export function dashY(x, z) {
  let y = along(PROF, z);
  const a = Math.abs(x - 0.37) / 0.245;
  if (a < 1 && z > -0.9 && z < -0.6) y = Math.max(y, 0.858 + (along(COWL, z) - 0.858) * (1 - a ** 5));
  return y;
}

// every face that lights up is drawn on one small sheet: four across, 128 each
export function faces() {
  const v = Object.assign(document.createElement('canvas'), { width: 512, height: 128 }),
    c = v.getContext('2d'),
    tex = new THREE.CanvasTexture(v);
  const dial = (x, name, unit, u, lit, ticks) => {
    c.save();
    c.translate(x + 64, 64);
    c.fillStyle = '#05070a';
    c.beginPath();
    c.arc(0, 0, 62, 0, 7);
    c.fill();
    c.strokeStyle = lit;
    c.lineWidth = 3;
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * (0.75 + 0.15 * i);
      c.beginPath();
      c.moveTo(Math.cos(a) * (i % 5 ? 49 : 43), Math.sin(a) * (i % 5 ? 49 : 43));
      c.lineTo(Math.cos(a) * 56, Math.sin(a) * 56);
      c.stroke();
    }
    c.fillStyle = lit;
    c.textAlign = 'center';
    c.font = '700 13px sans-serif';
    c.fillText(ticks[0], -28, 36);
    c.fillText(ticks[1], 28, 36);
    c.font = '700 17px "Noto Sans JP", sans-serif';
    c.fillText(name, 0, -16);
    c.font = '600 11px sans-serif';
    c.fillText(unit, 0, 54);
    const a = Math.PI * (0.75 + 1.5 * lim(u, 0, 1));
    c.strokeStyle = '#ff5a2a';
    c.lineWidth = 6;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-Math.cos(a) * 9, -Math.sin(a) * 9);
    c.lineTo(Math.cos(a) * 46, Math.sin(a) * 46);
    c.stroke();
    c.fillStyle = '#22262b';
    c.beginPath();
    c.arc(0, 0, 9, 0, 7);
    c.fill();
    c.restore();
  };
  const draw = (d) => {
    c.clearRect(0, 0, 512, 128);
    dial(0, 'ブースト', 'kg/cm²', d.boost, '#ffb45e', ['-1', '2']);
    dial(128, '水温', '°C', d.temp, '#8fe6ff', ['40', '120']);
    c.fillStyle = '#05080a';
    c.fillRect(256, 0, 128, 128);
    c.fillStyle = '#ff6a3a';
    c.textAlign = 'center';
    c.font = '48px "DotGothic16", monospace';
    c.fillText(d.timer, 320, 72);
    c.fillStyle = '#9aa4ae';
    c.font = '700 13px sans-serif';
    c.fillText('AFTERIDLE  T-2', 320, 104);
    c.fillText('ターボタイマー', 320, 30);
    c.fillStyle = '#062018';
    c.fillRect(384, 0, 128, 128);
    c.fillStyle = '#7fffb8';
    c.textAlign = 'left';
    c.font = '16px "DotGothic16", monospace';
    [
      ['RPM', d.rpm],
      ['km/h', d.kmh],
      ['AIR%', d.air],
      ['IGN°', d.ign],
    ].forEach(([k, n], i) => {
      c.textAlign = 'left';
      c.fillText(k, 394, 26 + i * 23);
      c.textAlign = 'right';
      c.fillText(String(n), 502, 26 + i * 23);
    });
    c.textAlign = 'center';
    c.font = '700 11px sans-serif';
    c.fillText('KAZE-TEC  F-CON', 448, 119);
    tex.needsUpdate = true;
  };
  return { tex, draw };
}
// the brushed top of the cassette air freshener, with its rows of little holes
export function lid(stripe) {
  const v = Object.assign(document.createElement('canvas'), { width: 256, height: 152 }),
    c = v.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, 152);
  g.addColorStop(0, '#c9ccd1');
  g.addColorStop(1, '#8b9096');
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 152);
  for (let y = 0; y < 152; y += 2) {
    c.fillStyle = `rgba(255,255,255,${0.05 + ((y * 37) % 11) / 90})`;
    c.fillRect(0, y, 256, 1);
  }
  c.fillStyle = stripe;
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < 13; i++) {
      c.beginPath();
      c.arc(62 + i * 14 + (r % 2) * 7, 18 + r * 13, 4, 0, 7);
      c.fill();
    }
  c.font = 'italic 900 34px sans-serif';
  c.fillText('YZ-7', 18, 104);
  c.fillStyle = '#3a3d42';
  c.font = 'italic 700 20px sans-serif';
  c.fillText('yozora', 160, 102);
  c.font = '10px sans-serif';
  c.fillText('CASSETTE AIR  よぞら', 20, 126);
  const t = new THREE.CanvasTexture(v);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}
