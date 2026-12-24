// A lit shop window at night, painted: ceiling tubes, stocked shelves, the drinks cooler, the counter,
// magazines along the glass, the door and the posters.
import { THREE, canvasTex, signMat, rng } from './common.js';

const PAL = ['#c8382f', '#2b5fb4', '#e3a92c', '#2f8a55', '#e9e6dc', '#8a5a30', '#e2702c', '#7a4a9c', '#2a9aa8'];
const cache = new Map();

function paint(wood) {
  return (c, w, h, k = 1) => {
    const r = rng(wood ? 71 : 37),
      pick = () => PAL[Math.floor(r() * PAL.length)],
      box = (x, y, bw, bh, col) => {
        c.fillStyle = col;
        c.fillRect(x, y, bw, bh);
      };
    const back = c.createLinearGradient(0, 0, 0, h);
    back.addColorStop(0, wood ? '#f1d9a8' : '#eef4ee');
    back.addColorStop(1, wood ? '#a97e4c' : '#b9c4bd');
    box(0, 0, w, h, back);
    // ceiling and its tubes, running away from the glass
    box(0, 0, w, h * 0.13, wood ? '#6b4a2a' : '#cfd6d2');
    for (let x = 60; x < w; x += 170) {
      if (k >= 2) {
        const g = c.createRadialGradient(x + 46, h * 0.062, 6, x + 46, h * 0.062, 66);
        g.addColorStop(0, wood ? 'rgba(255,226,166,0.32)' : 'rgba(255,255,255,0.28)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        box(x - 20, 0, 132, h * 0.15, g);
      }
      box(x, h * 0.04, 92, h * 0.045, wood ? '#ffe2a6' : '#ffffff');
    }
    if (k >= 2 && wood) {
      for (let y = h * 0.14; y < h; y += 7) {
        box(0, y, w, 1, 'rgba(90,56,24,0.08)');
      }
    }
    // shelves along the back wall: bottles, cups, packets
    const shelves = (x0, x1, y0, rows, step) => {
      for (let j = 0; j < rows; j++) {
        const y = y0 + j * step;
        for (let x = x0; x < x1;) {
          const kind = r(),
            col = pick(),
            bw = kind < 0.45 ? 7 : 11 + r() * 12,
            bh = kind < 0.45 ? step * 0.72 : step * (0.4 + r() * 0.3),
            n = 2 + Math.floor(r() * 4);
          for (let i = 0; i < n && x + bw < x1; i++, x += bw + 2) {
            box(x, y + step - 5 - bh, bw, bh, col);
            if (kind < 0.45) box(x + 2, y + step - 9 - bh, 3, 4, '#f2f2f2');
            box(x + 1, y + step - 5 - bh * 0.6, bw - 2, bh * 0.22, '#ffffffaa');
          }
          x += 4;
        }
        box(x0, y + step - 5, x1 - x0, 4, wood ? '#5a3a1e' : '#7d857f');
        if (k >= 2) {
          for (let px = x0 + 6; px < x1 - 14; px += 22) {
            box(px, y + step - 4.5, 10, 2.6, '#f6f2e4');
            box(px + 1, y + step - 3.6, 6, 0.9, '#c8382f');
          }
        }
      }
    };
    // the cooler at the far left, cold and blue behind its doors
    const cw = wood ? 0 : w * 0.2;
    if (cw) {
      box(6, h * 0.17, cw, h * 0.73, '#d6ecfa');
      shelves(12, cw - 4, h * 0.19, 4, h * 0.17);
      for (let x = 6; x <= cw + 6; x += cw / 3) box(x - 3, h * 0.16, 6, h * 0.76, '#5d6a70');
    }
    shelves(cw + 26, w * 0.7, h * 0.18, 3, h * 0.15);
    // the counter, the hot case and somebody behind it
    const cx = w * 0.74;
    shelves(cx, w - 14, h * 0.17, 2, h * 0.14);
    c.fillStyle = '#3a2c26';
    c.beginPath();
    c.arc(cx + 92, h * 0.47, h * 0.055, 0, 7);
    c.fill();
    box(cx + 74, h * 0.52, 36, h * 0.16, wood ? '#8c2f24' : '#1f6b45');
    box(cx, h * 0.64, w * 0.22, h * 0.28, wood ? '#7a5330' : '#e4e1d8');
    box(cx, h * 0.64, w * 0.22, 7, wood ? '#4a2f18' : '#2a7a52');
    box(cx + 150, h * 0.5, 66, h * 0.14, '#ffc873');
    for (let i = 0; i < 9; i++) box(cx + 155 + (i % 3) * 20, h * 0.53 + Math.floor(i / 3) * 9, 14, 6, '#a5641f');
    // a low gondola in front
    box(cw + 40, h * 0.6, w * 0.36, h * 0.34, wood ? '#6b4a2a' : '#8b948f');
    shelves(cw + 44, cw + 36 + w * 0.36, h * 0.6, 2, h * 0.15);
    // magazines in the window
    for (let x = cw + 20; x < w * 0.45; x += 27) {
      box(x, h * 0.78, 24, h * 0.16, pick());
      box(x + 3, h * 0.8, 18, 6, '#ffffff');
      box(x + 5, h * 0.85, 14, h * 0.06, '#00000040');
    }
    // posters taped up high
    const words = wood ? ['そば', 'だんご', '地酒', '名産'] : ['おでん', '肉まん', '新発売', 'ATM'];
    c.font = '900 24px "Noto Sans JP",sans-serif';
    c.textAlign = 'center';
    words.forEach((s, i) => {
      const x = w * (0.24 + i * 0.19) + (r() - 0.5) * 30;
      box(x - 42, h * 0.14, 84, h * 0.17, i % 2 ? '#fff7e6' : '#c8382f');
      c.fillStyle = i % 2 ? '#c8382f' : '#fff7e6';
      c.fillText(s, x, h * 0.255);
    });
    // the door, in the middle
    const dx = w * 0.62,
      dw = 118;
    box(dx, h * 0.13, dw, h * 0.87, '#ffffff22');
    c.strokeStyle = wood ? '#4a2f18' : '#56605c';
    c.lineWidth = 9;
    c.strokeRect(dx, h * 0.13, dw, h * 0.86);
    c.strokeRect(dx + dw / 2, h * 0.13, 1, h * 0.86);
    box(dx + dw / 2 - 16, h * 0.55, 5, h * 0.12, '#30363a');
    box(dx + dw / 2 + 12, h * 0.55, 5, h * 0.12, '#30363a');
    if (wood)
      for (let i = 0; i < 4; i++) {
        box(dx + 2 + i * 29, h * 0.13, 27, h * 0.27, '#1e3a68');
        c.fillStyle = '#eef';
        c.fillText('ゆの里'[i] ?? '♨', dx + 15 + i * 29, h * 0.3);
      }
    else {
      box(dx + 20, h * 0.42, dw - 40, 20, '#2a7a52');
      c.fillStyle = '#fff';
      c.font = '700 14px "Noto Sans JP",sans-serif';
      c.fillText('いらっしゃいませ', dx + dw / 2, h * 0.42 + 15);
    }
    // window frames and the night lying on the glass
    c.fillStyle = wood ? '#4a2f18' : '#56605c';
    for (let x = 0; x <= w; x += w / 8) if (Math.abs(x - dx - dw / 2) > dw * 0.7) c.fillRect(x - 3, 0, 6, h);
    c.fillRect(0, 0, w, 6);
    c.fillRect(0, h - 12, w, 12);
    for (const [a, wd] of [
      [0.08, 90],
      [0.4, 40],
      [0.82, 120],
    ]) {
      c.fillStyle = '#ffffff17';
      c.beginPath();
      c.moveTo(w * a, h);
      c.lineTo(w * a + h * 0.7, 0);
      c.lineTo(w * a + h * 0.7 + wd, 0);
      c.lineTo(w * a + wd, h);
      c.fill();
    }
    if (k >= 2) {
      box(0, 6, w, 1.5, 'rgba(255,255,255,0.14)');
      box(0, h - 13, w, 1.2, 'rgba(255,255,255,0.12)');
    }
  };
}

// a pane of it, w by h, facing +z
export function storefront(w, h, wood) {
  const key = !!wood;
  if (!cache.has(key)) cache.set(key, signMat(canvasTex(1280, 256, paint(key)), 1.05));
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), cache.get(key));
}
