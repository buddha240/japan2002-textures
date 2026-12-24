// What you see through a lit shop window at night, all on one sheet. The top row has four kinds of small place, 512 wide each:
// 0 bar and grill, 1 books and records, 2 tailor or office, 3 cafe. Below: a store, an arcade and a parts shop, 1024 wide each
import { rng, canvasTex } from './common.js';
let sheet;
export const windows = () =>
  (sheet =
    sheet ||
    canvasTex(4096, 1536, (c) => {
      c.scale(2, 2); // painted at twice the size, so it holds up with your nose on the glass
      const R = rng(77),
        box = (x, y, w, h, f) => {
          c.fillStyle = f;
          c.fillRect(x, y, w, h);
        },
        person = (x, y, h) => {
          const top = ['#5a6a7a', '#8a4a3a', '#4a6a52', '#a89a7a', '#3a4460', '#7a5a72'][Math.floor(R() * 6)],
            hair = ['#1a1412', '#2a1c14', '#3a2a1c'][Math.floor(R() * 3)],
            m = R() < 0.5 ? 1 : -1,
            blob = (f, ...p) => {
              c.fillStyle = f;
              c.beginPath();
              c.moveTo(x + m * p[0][0] * h, y - p[0][1] * h);
              for (let k = 1; k < p.length; k++) {
                const [a, b] = p[k],
                  [d, e] = p[(k + 1) % p.length];
                c.quadraticCurveTo(x + m * a * h, y - b * h, x + ((m * (a + d)) / 2) * h, y - ((b + e) / 2) * h);
              }
              c.closePath();
              c.fill();
            },
            arm = (pts, w, f) => {
              c.strokeStyle = f;
              c.lineWidth = w * h;
              c.lineCap = c.lineJoin = 'round';
              c.beginPath();
              pts.forEach(([a, b], k) => c[k ? 'lineTo' : 'moveTo'](x + m * a * h, y - b * h));
              c.stroke();
            };
          arm(
            [
              [-0.04, 0.46],
              [-0.045, 0.24],
              [-0.05, 0.02],
            ],
            0.075,
            '#23252e',
          );
          arm(
            [
              [0.04, 0.46],
              [0.05, 0.24],
              [0.045, 0.02],
            ],
            0.075,
            '#1c1e26',
          );
          arm(
            [
              [-0.115, 0.77],
              [-0.145, 0.6],
              [-0.12, 0.45],
            ],
            0.052,
            top,
          );
          blob(
            top,
            [-0.13, 0.8],
            [-0.11, 0.835],
            [0, 0.85],
            [0.11, 0.835],
            [0.135, 0.79],
            [0.1, 0.6],
            [0.1, 0.44],
            [0, 0.43],
            [-0.1, 0.44],
            [-0.1, 0.6],
          );
          c.fillStyle = '#00000022';
          c.fillRect(x - 0.1 * h, y - 0.47 * h, 0.2 * h, 0.03 * h);
          arm(
            [
              [0.115, 0.77],
              [0.15, 0.62],
              [0.06, 0.56],
            ],
            0.05,
            top,
          );
          arm(
            [
              [0.06, 0.56],
              [0.035, 0.565],
            ],
            0.038,
            '#c89a78',
          );
          arm(
            [
              [0, 0.83],
              [0, 0.88],
            ],
            0.05,
            '#b08060',
          );
          c.fillStyle = '#c89a78';
          c.beginPath();
          c.ellipse(x + m * h * 0.006, y - h * 0.915, h * 0.046, h * 0.06, 0, 0, 7);
          c.fill();
          blob(
            hair,
            [-0.055, 0.9],
            [-0.066, 0.97],
            [-0.02, 1.0],
            [0.045, 0.985],
            [0.056, 0.935],
            [0.02, 0.952],
            [-0.018, 0.945],
            [-0.032, 0.9],
            [-0.042, 0.87],
          );
        },
        wall = (x, y, w, h, a, b) => {
          const g2 = c.createLinearGradient(0, y, 0, y + h);
          g2.addColorStop(0, a);
          g2.addColorStop(1, b);
          c.fillStyle = g2;
          c.fillRect(x, y, w, h);
        },
        pal = ['#c8322c', '#2d62c8', '#e8b83a', '#2f9a57', '#efe9dc', '#7a4a24', '#e07a2a', '#8a4ab0'],
        round = (x, y, w, h, r, f) => {
          c.fillStyle = f;
          c.beginPath();
          c.roundRect(x, y, w, h, r);
          c.fill();
        },
        item = (x, base, w, hh, col, kind) => {
          const y = base - hh;
          if (kind === 0) {
            // bottle
            round(x + 1, y + hh * 0.3, w - 2, hh * 0.7, 2.5, col);
            round(x + w * 0.33, y + 2, w * 0.34, hh * 0.34, 1, col);
            box(x + w * 0.31, y, w * 0.38, 3, '#f4f0e4');
          } else if (kind === 1) {
            // can
            round(x + 0.5, y + hh * 0.2, w - 1, hh * 0.8, 2, col);
            box(x + 1, y + hh * 0.2, w - 2, 2, '#c9ccd0');
          } else if (kind === 2) {
            // bag
            round(x, y + 2, w, hh - 2, 4, col);
            box(x + 1, y, w - 2, 3, col);
          } else round(x, y, w, hh, 1.2, col);
          box(x + 2, base - hh * 0.46, w - 4, hh * 0.2, '#fff8e8cc');
          box(x + 3, base - hh * 0.4, (w - 6) * 0.7, 1.5, '#3a302899');
          box(x + 1.5, y + hh * 0.34, 1.6, hh * 0.56, '#ffffff55');
          box(x + w - 2.5, y + hh * 0.34, 2, hh * 0.64, '#00000030');
        },
        goods = (x, y, w, rows, dy, sz) => {
          for (let k = 0; k < rows; k++) {
            const base = y + k * dy + dy - 5,
              g2 = c.createLinearGradient(0, base - dy + 4, 0, base);
            g2.addColorStop(0, '#3a2e2448');
            g2.addColorStop(0.45, '#3a2e2414');
            g2.addColorStop(1, '#3a2e2400');
            c.fillStyle = g2;
            c.fillRect(x - 3, base - dy + 4, w + 6, dy - 4);
            for (let u = x; u < x + w - sz;) {
              // a few of the same thing in a row, the way shelves are stocked
              const hh = dy * (0.45 + R() * 0.3),
                col = pal[Math.floor(R() * 8)],
                kind = Math.floor(R() * 4);
              for (let n = 2 + Math.floor(R() * 3); n > 0 && u < x + w - sz; n--, u += sz + 1.5)
                item(u, base, sz, hh, col, kind);
            }
            box(x - 3, base, w + 6, 2, '#f4f1e8');
            box(x - 3, base + 2, w + 6, 3, '#a9a498');
            for (let u = x + 6; u < x + w - 16; u += 34) box(u, base + 0.5, 11, 3.5, '#ffe27a');
          }
        },
        glass = (x, y, w, h) => {
          c.save();
          c.beginPath();
          c.rect(x, y, w, h);
          c.clip();
          for (let u = x - 60; u < x + w; u += 260) {
            const g2 = c.createLinearGradient(u, y, u + 130, y + 40);
            g2.addColorStop(0, '#ffffff00');
            g2.addColorStop(0.5, '#ffffff1c');
            g2.addColorStop(1, '#ffffff00');
            c.fillStyle = g2;
            c.beginPath();
            c.moveTo(u + 90, y);
            c.lineTo(u + 180, y);
            c.lineTo(u + 60, y + h);
            c.lineTo(u - 30, y + h);
            c.fill();
          }
          const g3 = c.createLinearGradient(0, y + h - 50, 0, y + h);
          g3.addColorStop(0, '#00000000');
          g3.addColorStop(1, '#00000040');
          c.fillStyle = g3;
          c.fillRect(x, y + h - 50, w, 50);
          c.restore();
        };
      for (let i = 0; i < 4; i++) {
        const X = i * 512;
        wall(
          X,
          0,
          512,
          256,
          ['#8a5a2c', '#a88a5c', '#6a6e74', '#7a4a34'][i],
          ['#4a2a14', '#5a4428', '#34363c', '#38201a'][i],
        );
        if (i === 0) {
          for (let k = 0; k < 9; k++) box(X + 20 + k * 54, 60, 34, 46, k % 3 ? '#efe4c4' : '#c8322c');
          box(X, 168, 512, 14, '#c89050');
          box(X, 182, 512, 74, '#5a3416');
          for (const x of [70, 180, 330, 430]) person(X + x, 256, 150, '#1c120c');
          for (const x of [110, 250, 390]) {
            c.fillStyle = '#ffd88a';
            c.beginPath();
            c.arc(X + x, 40, 17, 0, 7);
            c.fill();
          }
        }
        if (i === 1) {
          goods(X + 16, 30, 200, 4, 50, 11);
          goods(X + 300, 30, 196, 4, 50, 14);
          person(X + 262, 250, 165, '#241a12');
        }
        if (i === 2) {
          for (let k = 0; k < 4; k++) {
            box(X + 24 + k * 122, 40, 96, 120, ['#e8e6de', '#c8d8e0', '#e0d0c0', '#d0e0c8'][k]);
            round(X + 34 + k * 122, 52, 76, 70, 8, pal[(k * 2) % 8]);
            box(X + 40 + k * 122, 60, 40, 7, '#ffffff99');
            for (let n = 0; n < 4; n++) box(X + 40 + k * 122, 130 + n * 7, 40 + ((n * 23) % 36), 2.5, '#00000050');
          }
          box(X + 30, 190, 450, 12, '#c8c4b8');
          person(X + 140, 254, 155, '#15171c');
        }
        if (i === 3) {
          for (const x of [90, 256, 420]) {
            box(X + x - 48, 186, 96, 9, '#d8b080');
            box(X + x - 5, 195, 10, 60, '#2a1810');
            person(X + x - 58, 256, 118, '#1c1210');
            person(X + x + 58, 256, 118, '#241812');
            c.fillStyle = '#ffe0a0';
            c.beginPath();
            c.arc(X + x, 54, 24, Math.PI, 0);
            c.fill();
          }
        }
        glass(X, 0, 512, 256);
        box(X, 0, 512, 8, '#17171a');
        for (let k = 0; k < 5; k++) box(X + k * 126.5, 0, 6, 256, '#17171a');
        box(X + 253, 0, 132, 256, '#ffffff10');
        box(X + 372, 120, 5, 50, '#c8c8c8');
      }
      // the store: tile floor, lit ceiling, coolers at the back, a counter and someone behind it
      wall(0, 256, 1024, 256, '#e6ece8', '#a9aea6');
      for (let k = 0; k < 7; k++) {
        box(20 + k * 146, 262, 110, 12, '#ffffff');
        box(20 + k * 146, 274, 110, 3, '#c8d0cc');
      }
      box(10, 286, 310, 150, '#c4dbe4');
      goods(16, 288, 300, 4, 37, 11);
      for (let k = 0; k < 5; k++) box(10 + k * 77, 286, 4, 150, '#8fa0a8');
      goods(360, 296, 270, 4, 44, 12);
      goods(716, 296, 290, 4, 44, 14);
      wall(0, 472, 1024, 40, '#9a968a', '#6e6a60');
      // floor joints run toward the middle of the window, so the floor goes back instead of standing up
      c.strokeStyle = '#00000030';
      c.lineWidth = 1.5;
      for (let k = -2; k < 26; k++) {
        const u = k * 44;
        c.beginPath();
        c.moveTo(u + (u - 512) * 0.12, 512);
        c.lineTo(u, 472);
        c.stroke();
      }
      box(0, 488, 1024, 1.5, '#00000022');
      c.fillStyle = '#00000040';
      c.beginPath();
      c.ellipse(666, 507, 34, 5, 0, 0, 7);
      c.fill();
      person(214, 510, 180, '#28303a');
      round(0, 424, 330, 90, 3, '#7a8a86');
      box(0, 424, 330, 7, '#e8ece8');
      for (let k = 0; k < 11; k++) item(12 + k * 28, 478, 22, 28, pal[(k * 3) % 8], 2);
      round(262, 398, 48, 26, 3, '#2c3236');
      box(268, 402, 24, 14, '#7ae0b0');
      person(666, 508, 190, '#3a4652');
      glass(0, 256, 1024, 256);
      for (let k = 0; k < 9; k++) {
        box(k * 127, 256, 7, 256, '#7c8486');
        box(k * 127 + 1, 256, 2, 256, '#c8d0d0');
      }
      box(508, 256, 6, 256, '#7c8486');
      // the arcade: rows of cabinets with a picture on every screen
      wall(1024, 256, 1024, 256, '#3a1a6a', '#1a0a34');
      for (let k = 0; k < 9; k++) {
        const x = 1040 + k * 112,
          hue = ['#5af0ff', '#ff4ab8', '#ffe14d', '#7aff8a'][k % 4];
        round(x - 3, 314, 84, 198, 9, '#2a1c48');
        round(x, 318, 78, 194, 7, '#0e0a18');
        round(x + 2, 319, 74, 17, 4, ['#ff4ab8', '#5af0ff', '#ffe14d'][k % 3]);
        c.fillStyle = '#180c28';
        c.font = '900 12px sans-serif';
        c.textAlign = 'center';
        c.fillText(['SPEED', 'ドリフト', 'TAIKO', 'パズル', 'ROAD'][k % 5], x + 39, 332);
        round(x + 7, 343, 64, 60, 6, '#05040a');
        const g2 = c.createLinearGradient(0, 346, 0, 400);
        g2.addColorStop(0, hue);
        g2.addColorStop(1, '#141038');
        round(x + 10, 346, 58, 54, 4, g2);
        if (k % 2) {
          c.fillStyle = '#242030';
          c.beginPath();
          c.moveTo(x + 14, 400);
          c.lineTo(x + 34, 372);
          c.lineTo(x + 44, 372);
          c.lineTo(x + 64, 400);
          c.fill();
          box(x + 38, 380, 2, 6, '#ffffff');
          round(x + 31, 386, 16, 9, 3, '#e8322c');
        } else
          for (let n = 0; n < 12; n++)
            round(x + 14 + (n % 4) * 13, 354 + Math.floor(n / 4) * 14, 11, 11, 3, pal[(n * 5 + k) % 8]);
        for (let v = 348; v < 400; v += 3) box(x + 10, v, 58, 1, '#00000030');
        round(x + 2, 410, 74, 18, 4, '#c8322c');
        box(x + 18, 405, 3, 12, '#d8d8dc');
        round(x + 15, 401, 9, 9, 4, '#ffffff');
        for (let n = 0; n < 3; n++) round(x + 38 + n * 11, 415, 8, 6, 3, ['#ffe14d', '#5af0ff', '#7aff8a'][n]);
        box(x + 24, 448, 30, 34, '#181024');
        box(x + 30, 456, 6, 16, '#ffb040');
        box(x + 43, 456, 6, 16, '#ffb040');
      }
      for (const x of [1180, 1420, 1770]) person(x, 512, 180, '#07050c');
      glass(1024, 256, 1024, 256);
      // the parts shop: wheels on the wall, spoked
      wall(0, 512, 1024, 256, '#6a675c', '#3c3a34');
      for (let k = 0; k < 11; k++) {
        const x = 50 + k * 62,
          rim = ['#d0d0d4', '#c89a3a', '#e8e6de'][k % 3],
          disc = (r, f) => {
            c.fillStyle = f;
            c.beginPath();
            c.arc(x, 590, r, 0, 7);
            c.fill();
          };
        disc(29, '#0e0e10');
        disc(26, '#232326');
        disc(20, rim);
        disc(17, '#2a2a2e');
        c.strokeStyle = rim;
        c.lineWidth = [3, 5, 2.2][k % 3];
        for (let n = 0, m = [8, 5, 12][k % 3]; n < m; n++) {
          const t = (n / m) * Math.PI * 2 + k;
          c.beginPath();
          c.moveTo(x, 590);
          c.lineTo(x + Math.cos(t) * 18, 590 + Math.sin(t) * 18);
          c.stroke();
        }
        disc(5.5, rim);
        disc(2.5, '#3a3a3e');
        box(x - 12, 621, 24, 7, '#f0e8c8');
      }
      goods(20, 632, 420, 2, 60, 26);
      goods(560, 632, 440, 2, 60, 30);
      round(740, 548, 260, 56, 6, '#a8321c');
      c.fillStyle = '#fff2c8';
      c.font = '900 30px "Noto Sans JP", sans-serif';
      c.textAlign = 'center';
      c.fillText('中古パーツ 買取中', 870, 587);
      glass(0, 512, 1024, 256);
      for (let k = 0; k < 9; k++) box(k * 127, 512, 7, 256, '#23231f');
      // the gas station office: oil on the shelves, a price board, a counter
      wall(1024, 512, 1024, 256, '#e8e2d0', '#b4ac98');
      for (let k = 0; k < 6; k++) box(1050 + k * 170, 518, 110, 10, '#ffffff');
      goods(1050, 546, 270, 3, 52, 24);
      round(1356, 544, 250, 130, 6, '#24342c');
      c.fillStyle = '#ffe27a';
      c.font = '700 30px "Noto Sans JP", sans-serif';
      c.textAlign = 'left';
      ['レギュラー 98', 'ハイオク 109', '軽油    77'].forEach((t, i) => c.fillText(t, 1380, 584 + i * 36));
      // tyres stacked flat
      for (const x of [1720, 1850, 1970])
        for (let n = 0; n < 4; n++) {
          round(x - 56, 732 - n * 34, 112, 30, 12, '#1a1a1c');
          box(x - 46, 738 - n * 34, 92, 2, '#4a4a50');
          box(x - 46, 748 - n * 34, 92, 2, '#4a4a50');
        }
      person(1645, 740, 170, '#b8302a');
      round(1040, 690, 560, 78, 4, '#c8322c');
      box(1040, 690, 560, 9, '#f0ece0');
      glass(1024, 512, 1024, 256);
      for (let k = 0; k < 9; k++) box(1024 + k * 127, 512, 7, 256, '#6e6a62');
    }));
