// A double-DIN head unit, the kind with a CD slot, a MiniDisc slot and far too many lights.
import { DISCS, ORDER } from './discs.js';
import { uni } from './common.js';
export const SRC = {
  lofi: ['FM', '78.2', 'NIGHT FM'],
  euro: ['CD', 'TR 04', 'SUPER EURO MIX'],
  own: ['CD', 'TR 01', 'MY SONG'],
  off: ['', '', ''],
  ...Object.fromEntries(ORDER.map((k, i) => [k, ['MD', `TR 0${1 + ((i * 3 + 2) % 7)}`, DISCS[k].deck]])),
};
export function drawDeck(c, w, h, src, t) {
  const [kind, num, name] = SRC[src] || SRC.off,
    on = src !== 'off',
    k = w / 360;
  c.save();
  c.scale(k, h / 200);
  const R = (x, y, a, b, r, f) => {
      c.fillStyle = f;
      c.beginPath();
      c.roundRect(x, y, a, b, r);
      c.fill();
    },
    lit = on ? '#ff9a2e' : '#3a2410';
  R(0, 0, 360, 200, 10, '#0b0b0d');
  R(5, 5, 350, 190, 7, '#1d1d21');
  c.fillStyle = '#ffffff14';
  c.fillRect(8, 6, 344, 2);
  if (uni.uFine.value > 0.5) {
    c.fillStyle = 'rgba(255,255,255,0.025)';
    for (let by = 10; by < 192; by += 4) c.fillRect(8, by, 344, 1);
  }
  R(70, 14, 220, 7, 3, '#020203');
  if (src === 'euro' || src === 'own') R(120, 15, 120, 4, 2, '#8c96a8'); // the CD slot
  R(62, 28, 236, 88, 5, '#02080c');
  const g = c.createLinearGradient(0, 28, 0, 116);
  g.addColorStop(0, on ? '#06324a' : '#03090d');
  g.addColorStop(1, on ? '#03131f' : '#03090d');
  R(65, 31, 230, 82, 4, g);
  if (on) {
    c.fillStyle = '#7fe6ff';
    c.font = '700 15px "DotGothic16", monospace';
    c.textBaseline = 'alphabetic';
    c.fillText(kind, 73, 50);
    c.font = '700 25px "DotGothic16", monospace';
    c.fillText(num, 106, 54);
    c.font = '700 13px "DotGothic16", monospace';
    const s = name + '   ';
    const o = Math.floor(t * 4) % s.length;
    c.fillText(name.length > 9 ? (s + s).slice(o, o + 11) : name, 200, 50);
    for (let i = 0; i < 22; i++) {
      const e =
          Math.abs(Math.sin(t * (src === 'euro' ? 5.1 : 2.1) + i * 1.9) * Math.sin(t * (1.3 + i * 0.21) + i)) *
          (1 - i * 0.018),
        n = 1 + Math.floor(e * 7);
      for (let j = 0; j < n; j++) {
        c.fillStyle = j > 5 ? '#ff5a4a' : j > 3 ? '#ffd24a' : '#48d6ff';
        c.fillRect(74 + i * 9.8, 106 - j * 6.4, 8, 4.6);
      }
    }
  }
  R(70, 124, 150, 20, 4, '#020203');
  R(74, 128, 142, 11, 2, DISCS[src] ? '#3d6fc4' : '#0c0c0f');
  if (DISCS[src]) R(120, 129, 60, 9, 1, '#d9dde6');
  c.fillStyle = lit;
  c.font = '700 9px sans-serif';
  c.fillText('MD', 230, 137);
  c.fillText('LP2', 254, 137);
  c.fillText('▲', 281, 138);
  for (const x of [32, 328]) {
    c.fillStyle = '#0c0c0e';
    c.beginPath();
    c.arc(x, 72, 23, 0, 7);
    c.fill();
    c.strokeStyle = lit;
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(x, 72, 23, 0, 7);
    c.stroke();
    c.fillStyle = '#2d2d33';
    c.beginPath();
    c.arc(x, 72, 18, 0, 7);
    c.fill();
    if (uni.uFine.value > 0.5) {
      c.save();
      c.strokeStyle = 'rgba(255,255,255,0.18)';
      c.lineWidth = 1;
      c.beginPath();
      c.arc(x, 72, 17, Math.PI * 1.1, Math.PI * 1.85);
      c.stroke();
      c.restore();
    }
    c.strokeStyle = '#e8e8ea';
    c.beginPath();
    c.moveTo(x, 58);
    c.lineTo(x, 66);
    c.stroke();
  }
  for (let i = 0; i < 6; i++) {
    R(22 + i * 54, 154, 46, 24, 3, '#2a2a30');
    c.fillStyle = lit;
    c.font = '700 13px sans-serif';
    c.textAlign = 'center';
    c.fillText(i + 1, 45 + i * 54, 171);
  }
  c.textAlign = 'left';
  for (const [x, s] of [
    [14, 'SRC'],
    [310, 'EQ'],
  ]) {
    R(x, 122, 38, 20, 3, '#2a2a30');
    c.fillStyle = lit;
    c.font = '700 10px sans-serif';
    c.fillText(s, x + 8, 136);
  }
  if (uni.uFine.value > 0.5) {
    const gl = c.createLinearGradient(65, 31, 180, 113);
    gl.addColorStop(0, 'rgba(255,255,255,0.10)');
    gl.addColorStop(0.45, 'rgba(255,255,255,0)');
    R(65, 31, 230, 82, 4, gl);
  }
  c.restore();
}
