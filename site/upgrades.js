// Things to buy for the house and the parking space, out of a mail order catalogue. Nothing you need, all of it nice.
import { THREE, signMat, canvasTex, sodium } from './common.js';

// [id, name, price, what the catalogue says, colour of its little picture]
export const UPGRADES = [
  ['stereo', 'Stereo with tall speakers', 9000, 'For the living room. Put a disc on and turn it up.', '#444a55'],
  ['sofa', 'Big red sofa', 12000, 'Everybody will pretend it was always there.', '#a8241c'],
  ['fridge', 'Retro fridge, stocked', 8000, 'Mint green, humming, full of cold drinks.', '#8fd0b8'],
  ['posters', 'Poster set', 1500, 'Three posters. One is of a car nobody can afford.', '#e0ae22'],
  ['photos', 'Photo wall', 2000, 'A big board by the sofa for your latest twenty pictures.', '#a87c4c'],
  ['carport', 'Carport with a work light', 15000, 'A roof over the car and a tube light for late nights.', '#6b7380'],
  ['tools', 'Red tool chest and tyre rack', 7000, 'For the parking space. Looks like you know things.', '#c22a1e'],
  [
    'neon',
    'Neon sign for the parking space',
    6000,
    'Says NIGHT CLUB in two colours. It is not a night club.',
    '#ff4fa0',
  ],
];
const has = (s, id) => !!s.upg?.[id];

export function catalogue(G, bought) {
  const s = G.save;
  G.shop({
    title: 'Mail order catalogue',
    sub: 'It all turns up the same evening.',
    items: () =>
      UPGRADES.map(([id, name, price, note, col]) => ({
        name,
        price,
        note,
        tag: has(s, id) ? 'Yours' : undefined,
        off: has(s, id) || s.cash < price,
        why: has(s, id) ? 'You have that one already.' : undefined,
        draw: (c, w, h) => {
          c.fillStyle = col;
          c.fillRect(4, 6, w - 8, h - 12);
        },
        act: () => {
          s.cash -= price;
          s.upg = { ...s.upg, [id]: 1 };
          G.store();
          G.audio?.coin?.();
          bought();
          return `${name}: ordered, delivered and set up.`;
        },
      })),
  });
}

const poster = (title, line, a, b) =>
  canvasTex(192, 256, (c, w, h, _tk = 1) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.textAlign = 'center';
    c.fillStyle = '#fff';
    c.font = '900 34px "Noto Sans JP",sans-serif';
    c.fillText(title, w / 2, 46);
    c.font = '700 16px "Noto Sans JP",sans-serif';
    c.fillText(line, w / 2, h - 16);
    // a low coupe, side on
    c.fillStyle = '#111';
    c.fillRect(24, 156, 144, 26);
    c.beginPath();
    c.moveTo(56, 156);
    c.lineTo(82, 132);
    c.lineTo(122, 132);
    c.lineTo(148, 156);
    c.fill();
    for (const x of [56, 138]) {
      c.beginPath();
      c.arc(x, 184, 15, 0, 7);
      c.fill();
    }

    if (_tk >= 2) {
      c.save();
      c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
      c.strokeStyle = 'rgba(255,255,255,0.18)';
      c.lineWidth = 1.5;
      c.strokeRect(1.5, 1.5, w - 3, h - 3);
      c.strokeStyle = 'rgba(20,16,10,0.18)';
      c.lineWidth = 1;
      c.strokeRect(3.5, 3.5, w - 7, h - 7);
      const _g = c.createLinearGradient(0, 0, 0, h);
      _g.addColorStop(0, 'rgba(255,250,238,0.08)');
      _g.addColorStop(0.5, 'rgba(0,0,0,0)');
      _g.addColorStop(1, 'rgba(30,22,12,0.12)');
      c.fillStyle = _g;
      c.fillRect(0, 0, w, h);
      c.restore();
    }
  });

// add what's been bought. q: the batch, things: the group rebuilt each visit. Returns walls and spots
export function fitOut(G, q, things, { LX, CAR }) {
  const s = G.save,
    walls = [],
    spots = [],
    X = LX,
    [cx, cz] = CAR,
    box = (x, y, z, w, h, d, c, e) => q.box(X + x, y, z, w, h, d, c, e),
    plane = (tex, w, h, x, y, z, ry, glow = 0.6) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signMat(tex, glow));
      m.position.set(x, y, z);
      m.rotation.y = ry;
      things.add(m);
      return m;
    };
  if (has(s, 'stereo')) {
    box(4.72, 0.3, -1.8, 0.45, 0.6, 0.8, [0.12, 0.07, 0.04]);
    box(4.72, 0.72, -1.8, 0.4, 0.24, 0.66, [0.2, 0.21, 0.23]);
    box(4.51, 0.74, -1.8, 0.01, 0.06, 0.3, [0.2, 0.9, 0.5], 1.8);
    for (const z of [-2.42, -1.18]) {
      box(4.74, 0.55, z, 0.34, 1.1, 0.34, [0.035, 0.03, 0.03]);
      for (const y of [0.42, 0.85]) box(4.56, y, z, 0.02, 0.2, 0.2, [0.12, 0.12, 0.13]);
    }
    walls.push([X + 4.4, X + 5, -2.65, -0.95]);
    spots.push([
      X + 4.0,
      -1.8,
      'Put a disc on',
      () => {
        G.stereo = !G.stereo;
        if (G.audio && G.stereo) G.audio.station = s.radio || 'lofi';
        G.sub('', G.stereo ? 'The speakers thump. Somebody shouts turn it up.' : 'Quiet again.', 4);
      },
      1.6,
    ]);
  }
  if (has(s, 'sofa')) {
    const red = [0.4, 0.04, 0.025];
    box(-1.2, 0.26, 2.23, 2.9, 0.36, 1.0, red);
    box(
      -1.2,
      0.72,
      2.7,
      2.9,
      0.68,
      0.26,
      red.map((v) => v * 1.15),
    );
    for (const x of [-1.5, 1.5])
      box(
        -1.2 + x,
        0.46,
        2.26,
        0.24,
        0.6,
        1.06,
        red.map((v) => v * 0.8),
      );
    for (const x of [-0.68, 0.68])
      box(
        -1.2 + x,
        0.49,
        2.18,
        1.32,
        0.14,
        0.86,
        red.map((v) => v * 1.3),
      );
    box(-2.15, 0.7, 2.42, 0.44, 0.38, 0.16, [0.75, 0.7, 0.6]);
    box(-0.3, 0.7, 2.42, 0.44, 0.38, 0.16, [0.1, 0.12, 0.2]);
    spots.push([
      X - 1.2,
      1.4,
      'Sit on the sofa',
      () => G.sub('', 'You sink about a foot. Nobody is getting up for a while.', 4),
      1.3,
    ]);
  }
  if (has(s, 'fridge')) {
    const mint = [0.3, 0.62, 0.5];
    box(1.75, 0.9, -3.08, 0.74, 1.8, 0.72, mint);
    box(1.75, 1.22, -2.715, 0.7, 0.025, 0.02, [0.8, 0.8, 0.8]);
    for (const y of [1.42, 0.9]) box(1.48, y, -2.7, 0.05, 0.28, 0.04, [0.75, 0.76, 0.78]);
    spots.push([
      X + 1.75,
      -2.3,
      'Take a cold drink',
      () => {
        G.audio?.clunk?.();
        G.sub(
          '',
          ['Melon soda, so cold it hurts.', 'Barley tea. The good kind.', 'A can of coffee, sweet as anything.'][
            (s.night + (s.upg.n = (s.upg.n || 0) + 1)) % 3
          ],
          4,
        );
      },
      0.9,
    ]);
  }
  if (has(s, 'posters')) {
    plane(poster('峠', 'TOUGE NIGHTS', '#1a1440', '#c0462c'), 0.66, 0.88, X - 4.96, 1.55, 0.2, Math.PI / 2);
    plane(poster('夏', 'SUMMER MEET 02', '#0d6a8a', '#f0a030'), 0.6, 0.8, X - 3.3, 1.65, -3.44, 0);
    plane(poster('流', 'KOIZUMI SPL.', '#202024', '#7a1408'), 0.6, 0.8, X + 4.96, 1.55, 2.6, -Math.PI / 2);
  }
  if (has(s, 'photos')) {
    const tex = canvasTex(1024, 512, (c, w, h, _tk = 1) => {
      c.fillStyle = '#a87c4c';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#f0ecdf';
      c.font = '700 40px "Noto Sans JP",sans-serif';
      c.textAlign = 'center';
      if (!G.pics?.length) c.fillText('take some pictures', w / 2, h / 2);

      if (_tk >= 2) {
        c.save();
        c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
        c.strokeStyle = 'rgba(255,255,255,0.18)';
        c.lineWidth = 1.5;
        c.strokeRect(1.5, 1.5, w - 3, h - 3);
        c.strokeStyle = 'rgba(20,16,10,0.18)';
        c.lineWidth = 1;
        c.strokeRect(3.5, 3.5, w - 7, h - 7);
        const _g = c.createLinearGradient(0, 0, 0, h);
        _g.addColorStop(0, 'rgba(255,250,238,0.08)');
        _g.addColorStop(0.5, 'rgba(0,0,0,0)');
        _g.addColorStop(1, 'rgba(30,22,12,0.12)');
        c.fillStyle = _g;
        c.fillRect(0, 0, w, h);
        c.restore();
      }
    });
    (G.pics || []).slice(-20).forEach((p, i) => {
      const im = new Image();
      im.onload = () => {
        const c = tex.image.getContext('2d');
        c.save();
        c.translate(108 + (i % 5) * 202, 70 + Math.floor(i / 5) * 124);
        c.rotate((((i * 37) % 7) - 3) * 0.025);
        c.fillStyle = '#f0ecdf';
        c.fillRect(-90, -58, 180, 118);
        c.drawImage(im, -83, -52, 166, 100);
        c.restore();
        tex.needsUpdate = true;
      };
      im.src = p.s;
    });
    box(-3.45, 1.55, 3.46, 2.34, 1.2, 0.03, [0.2, 0.12, 0.07]);
    plane(tex, 2.24, 1.12, X - 3.45, 1.55, 3.43, Math.PI, 0.55);
    if (G.pics?.length) spots.push([X - 3.45, 2.6, 'Look at the photo wall', () => G.album(), 1.3]);
  }
  if (has(s, 'carport')) {
    const steel = [0.3, 0.32, 0.35];
    for (const x of [-1.9, 1.9])
      for (const z of [-3, 3]) {
        q.box(cx + x, 1.45, cz + z, 0.12, 2.9, 0.12, steel);
        walls.push([cx + x - 0.1, cx + x + 0.1, cz + z - 0.1, cz + z + 0.1]);
      }
    q.box(cx, 2.95, cz, 4.3, 0.1, 6.6, [0.16, 0.18, 0.2]);
    q.box(cx, 2.86, cz, 0.14, 0.07, 3.2, [0.85, 0.95, 1], 2.4);
  }
  if (has(s, 'tools')) {
    const red = [0.55, 0.05, 0.03];
    q.box(cx - 2.3, 0.55, cz - 2.4, 0.55, 1.1, 0.95, red);
    for (let i = 0; i < 4; i++) q.box(cx - 2.01, 0.25 + i * 0.24, cz - 2.4, 0.02, 0.03, 0.8, [0.6, 0.62, 0.65]);
    for (const y of [0.35, 1.05]) {
      q.box(cx + 2.35, y - 0.33, cz - 2.4, 0.6, 0.05, 1.5, [0.2, 0.2, 0.22]);
      for (const z of [-0.45, 0, 0.45]) q.box(cx + 2.35, y, cz - 2.4 + z, 0.52, 0.6, 0.3, [0.025, 0.025, 0.028]);
    }
    walls.push([cx - 2.6, cx - 2.0, cz - 2.9, cz - 1.9], [cx + 2.05, cx + 2.65, cz - 3.15, cz - 1.65]);
  }
  if (has(s, 'neon')) {
    const tex = canvasTex(512, 192, (c, w, h, _tk = 1) => {
      c.fillStyle = '#0a0612';
      c.fillRect(0, 0, w, h);
      c.textAlign = 'center';
      c.font = '900 84px "Noto Sans JP",sans-serif';
      c.shadowBlur = 18;
      c.shadowColor = c.fillStyle = '#ff4fa0';
      c.fillText('ナイト', w / 2, 90);
      c.shadowColor = c.fillStyle = '#38e0ff';
      c.font = '700 52px "Noto Sans JP",sans-serif';
      c.fillText('NIGHT CLUB', w / 2, 160);

      if (_tk >= 2) {
        c.save();
        c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
        c.strokeStyle = 'rgba(255,255,255,0.18)';
        c.lineWidth = 1.5;
        c.strokeRect(1.5, 1.5, w - 3, h - 3);
        c.strokeStyle = 'rgba(20,16,10,0.18)';
        c.lineWidth = 1;
        c.strokeRect(3.5, 3.5, w - 7, h - 7);
        const _g = c.createLinearGradient(0, 0, 0, h);
        _g.addColorStop(0, 'rgba(255,250,238,0.08)');
        _g.addColorStop(0.5, 'rgba(0,0,0,0)');
        _g.addColorStop(1, 'rgba(30,22,12,0.12)');
        c.fillStyle = _g;
        c.fillRect(0, 0, w, h);
        c.restore();
      }
    });
    for (const x of [-0.8, 0.8]) q.box(cx + x, 1.1, cz - 3.45, 0.08, 2.2, 0.08, [0.2, 0.2, 0.22]);
    const m = plane(tex, 2.2, 0.82, cx, 2.45, cz - 3.42, 0, 1.8);
    m.material.side = THREE.DoubleSide;
    walls.push([cx - 0.9, cx + 0.9, cz - 3.55, cz - 3.35]);
  }
  return { walls, spots, lamp: has(s, 'carport') ? { p: [cx, 2.5, cz], c: sodium(1.6), r: 6 } : null };
}
