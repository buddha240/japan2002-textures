// Downtown after dark: the little bar, and the hotel with the parking garage beside it.
import { THREE, signMat } from './common.js';
import { board } from './land.js';
import { makeCar, TYPES } from './cars.js';

export function nightLot({ W, q, put, at, a, L, posts, kind, names, noren }) {
  const s0 = at(0, 0),
    s1 = at(0, 10),
    face = Math.atan2(s0.x - s1.x, s0.z - s1.z); // signs look out at the street
  const sign = (jp, en, bg, fg, u, y, v, w, h, style = 'brush') => {
    const p = at(u, v),
      m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        signMat(board(jp, en, bg, fg, Math.round((192 * w) / h), 192, style), 1.25),
      );
    m.position.set(p.x, y, p.z);
    m.rotation.y = face;
    W.add(m);
  };
  const box = (u, v, fn) => {
      const p = at(u, v);
      put(p.x, p.z, a, fn);
    },
    lit = (u, y, v, c, r) => {
      const p = at(u, v);
      L.push({ p: [p.x, y, p.z], c, r });
    },
    wall = (u, v, r) => {
      const p = at(u, v);
      posts.push([p.x, p.z, r]);
    };
  const dark = [0.05, 0.045, 0.05];
  if (kind === 'bar') {
    // a narrow timber front with a blue curtain, red lanterns and one warm window
    box(0, 17.6, (b) => {
      b.box(0, 2.1, -1.6, 10, 4.2, 5.4, [0.12, 0.07, 0.045]);
      b.box(0, 4.35, -1.4, 10.6, 0.3, 6, dark);
      b.box(-2.6, 1.5, 1.13, 3.0, 1.4, 0.04, [1.0, 0.62, 0.26], 0.9);
      for (let x = -4; x <= -1.2; x += 0.55) b.box(x, 1.5, 1.17, 0.07, 1.5, 0.03, dark);
      b.box(1.4, 1.15, 1.13, 1.6, 2.3, 0.04, [0.9, 0.55, 0.25], 0.5);
      for (let i = 0; i < 4; i++) b.box(0.8 + i * 0.4, 2.05, 1.2, 0.36, 0.6, 0.02, [0.03, 0.05, 0.2], 0.12);
      for (const x of [0.1, 2.8, 3.9]) {
        b.box(x, 2.25, 1.35, 0.42, 0.56, 0.42, [0.95, 0.12, 0.05], 1.7);
        for (const y of [1.93, 2.57]) b.box(x, y, 1.35, 0.26, 0.06, 0.26, dark);
      }
      for (let i = 0; i < 3; i++)
        b.box(3.8, 0.28 + i * 0.52, 1.5, 0.6, 0.48, 0.45, i % 2 ? [0.5, 0.36, 0.05] : [0.35, 0.22, 0.06]);
    });
    sign(...(names || ['酒場 夜空', 'BAR YOZORA']), '#0d1a3a', '#ffe6a8', 0, 3.45, 16.35, 6.4, 1.1);
    for (const u of [-8, 8]) box(u, 17, (b) => b.box(0, 1.4, 0, 3, 2.8, 4, [0.16, 0.15, 0.14]));
    lit(-2.5, 1.8, 14.8, [1.3, 0.7, 0.3], 6);
    lit(2.5, 2.3, 14.8, [1.4, 0.25, 0.12], 5);
    return;
  }
  if (kind === 'food') {
    // a small shop front: a coloured curtain over a lit doorway, and a window onto the counter
    box(0, 17.6, (b) => {
      b.box(0, 2.1, -1.6, 10, 4.2, 5.4, [0.2, 0.16, 0.12]);
      b.box(0, 4.35, -1.3, 10.6, 0.3, 6.2, dark);
      b.box(-2.3, 1.5, 1.13, 4.2, 1.6, 0.04, [1.0, 0.82, 0.5], 0.8);
      for (let x = -4.4; x <= -0.2; x += 1.05) b.box(x, 1.5, 1.17, 0.08, 1.7, 0.03, dark);
      b.box(2.4, 1.15, 1.13, 2.2, 2.3, 0.04, [1.0, 0.75, 0.4], 0.6);
      for (let i = 0; i < 4; i++) b.box(1.53 + i * 0.58, 2.0, 1.2, 0.52, 0.75, 0.02, noren, 0.25);
      b.box(-2.3, 2.55, 1.6, 4.8, 0.1, 1.0, noren, 0.1);
      for (const x of [0.6, 4.2]) b.box(x, 2.2, 1.35, 0.42, 0.56, 0.42, [0.95, 0.14, 0.05], 1.7);
      b.box(4.6, 0.5, 2.0, 0.6, 1.0, 0.5, [0.6, 0.55, 0.4], 0.35);
    });
    sign(...names, '#2a130a', '#ffd98a', 0, 3.45, 16.35, 7.4, 1.15);
    for (const u of [-8, 8]) box(u, 17, (b) => b.box(0, 1.6, 0, 3, 3.2, 4, [0.16, 0.15, 0.14]));
    lit(-2.5, 1.8, 14.8, [1.3, 0.85, 0.45], 7);
    lit(2.8, 2.3, 14.8, [1.3, 0.45, 0.2], 5);
    return;
  }
  if (kind === 'garage') {
    // the mouth of a ramp going down, under somebody's building
    box(0, 17.6, (b) => {
      b.box(-6, 4, -1, 5, 8, 5, [0.2, 0.2, 0.21]);
      b.box(6, 4, -1, 5, 8, 5, [0.2, 0.2, 0.21]);
      b.box(0, 5.8, -1, 7, 4.4, 5, [0.2, 0.2, 0.21]);
      b.box(0, 1.8, -3.4, 7, 3.6, 0.2, [0.02, 0.018, 0.015]);
      for (let z = -3; z < 1; z += 1.2) b.box(0, 3.45, z, 1.6, 0.08, 0.2, [1, 0.62, 0.15], 2.6);
      for (let i = 0; i < 14; i++)
        b.box(-3.25 + i * 0.5, 3.5, 1.55, 0.5, 0.3, 0.08, i % 2 ? dark : [0.9, 0.65, 0.05], 0.35);
      for (const x of [-3.4, 3.4]) b.box(x, 0.6, 1.8, 0.25, 1.2, 0.6, [0.9, 0.65, 0.05], 0.3);
      for (const x of [-6, 6])
        for (let y = 3.2; y < 7.5; y += 1.8) b.box(x, y, 1.53, 3.6, 0.9, 0.04, [0.9, 0.8, 0.6], 0.3);
    });
    sign(...names, '#0d3f8a', '#ffffff', 0, 4.6, 16.0, 6.6, 1.5, 'heavy');
    sign('P', '空', '#1f9a4a', '#ffffff', 5.6, 2.4, 15.9, 1.8, 1.8, 'heavy');
    lit(0, 2.8, 16.5, [1.3, 0.8, 0.25], 7);
    lit(0, 3.0, 13.5, [0.5, 0.7, 1.2], 6);
    return;
  }
  if (kind === 'sushi') {
    // a bright wide front: you can see the plates going round through the glass
    box(0, 17.6, (b) => {
      b.box(0, 2.2, -1.6, 15, 4.4, 5.4, [0.55, 0.5, 0.4]);
      b.box(0, 4.6, -1.0, 15.6, 0.45, 6.6, [0.04, 0.2, 0.4]);
      b.box(-2.6, 1.5, 1.13, 8.4, 2.2, 0.04, [1.0, 0.86, 0.6], 0.85);
      b.box(-2.6, 0.95, 1.18, 8.2, 0.1, 0.05, [0.2, 0.12, 0.06]);
      for (let i = 0; i < 11; i++)
        b.box(
          -6.4 + i * 0.76,
          1.06,
          1.2,
          0.34,
          0.09,
          0.05,
          [
            [0.1, 0.55, 0.2],
            [0.85, 0.1, 0.06],
            [0.1, 0.25, 0.8],
          ][i % 3],
          0.5,
        );
      for (let x = -6.8; x <= 1.6; x += 2.1) b.box(x, 1.5, 1.2, 0.09, 2.3, 0.04, dark);
      b.box(4.6, 1.2, 1.13, 2.4, 2.4, 0.04, [1.0, 0.82, 0.55], 0.55);
      for (let i = 0; i < 4; i++) b.box(3.7 + i * 0.6, 2.15, 1.2, 0.54, 0.6, 0.02, [0.04, 0.12, 0.4], 0.15);
    });
    sign(...(names || ['回転寿司 うおまる', 'UOMARU SUSHI  ¥120〜']), '#0e3f6c', '#ffffff', 0, 3.55, 16.3, 10, 1.4);
    lit(-3, 2.0, 14.5, [1.3, 1.05, 0.7], 8);
    lit(4.5, 2.2, 14.5, [1.1, 0.8, 0.5], 5);
    return;
  }
  // the hotel: a tall block with its windows mostly dark, and a lit doorway
  box(-7.5, 19, (b) => {
    b.box(0, 11, -0.4, 13, 22, 6, [0.3, 0.27, 0.25]);
    for (let j = 0; j < 7; j++)
      for (let i = -2; i <= 2; i++) {
        const on = (i * 7 + j * 5 + 40) % 6 < 2;
        b.box(i * 2.4, 4.6 + j * 2.5, 2.63, 1.5, 1.4, 0.04, on ? [1.0, 0.78, 0.45] : [0.03, 0.04, 0.06], on ? 0.55 : 0);
        b.box(i * 2.4, 3.82 + j * 2.5, 2.7, 1.7, 0.1, 0.2, [0.45, 0.42, 0.38]);
      }
    b.box(0, 1.4, 2.64, 6, 2.8, 0.05, [1.0, 0.82, 0.55], 0.75);
    for (const x of [-3, -1, 1, 3]) b.box(x, 1.4, 2.68, 0.09, 2.8, 0.04, dark);
    b.box(0, 3.0, 3.6, 7, 0.2, 2.2, [0.35, 0.08, 0.06]);
    for (const x of [-3.2, 3.2]) b.box(x, 1.5, 4.5, 0.12, 3.0, 0.12, [0.6, 0.5, 0.25]);
  });
  sign(...(names || ['ホテル月影', 'HOTEL TSUKIKAGE']), '#2a1030', '#ffd9f0', -7.5, 3.85, 14.2, 8, 1.2);
  sign('ご休憩・ご宿泊', '', '#3a0d12', '#fff0d0', -7.5, 23, 16.2, 10, 1.6, 'pop');
  lit(-7.5, 2.4, 13.5, [1.4, 1.0, 0.7], 8);
  // the garage: two open decks on pillars, strip lights underneath, cars asleep at the back
  const con = [0.34, 0.335, 0.31];
  box(7.6, 15, (b) => {
    for (const y of [3.15, 6.15]) {
      b.box(0, y, 0, 14, 0.3, 13.6, con);
      b.box(0, y + 0.55, 6.75, 14, 0.8, 0.14, con);
      for (const x of [-6.95, 6.95]) b.box(x, y + 0.55, 0, 0.14, 0.8, 13.6, con);
      b.box(0, y, 6.83, 14, 0.3, 0.02, [0.95, 0.75, 0.05], 0.3);
    }
    for (const x of [-6.7, 0, 6.7]) for (const z of [-6.5, 6.4]) if (x || z < 0) b.box(x, 3, z, 0.4, 6, 0.4, con);
    for (const x of [-3.5, 3.5])
      for (const z of [-3.5, 2.5]) b.box(x, 2.97, z, 1.8, 0.05, 0.16, [0.85, 0.95, 1.0], 2.2);
    b.box(0, 1.5, -6.8, 14, 3.0, 0.2, [0.2, 0.2, 0.19]);
  });
  sign('駐車場', 'PARKING  P', '#0e3f8c', '#ffffff', 7.6, 4.1, 8.0, 6, 1.2, 'plain');
  for (const u of [0.9, 14.3]) for (const v of [8.6, 15, 21.4]) wall(u, v, 0.4);
  for (const u of [-3.5, 3.5]) lit(7.6 + u, 2.6, 15, [0.9, 1.0, 1.1], 6);
  ['wagon', 'curvy'].forEach((n, i) => {
    const c = makeCar(n, TYPES[n].cols[i], true),
      p = at(4.6 + i * 6.2, 18.4);
    c.g.position.set(p.x, 0, p.z);
    c.g.rotation.y = -a + Math.PI;
    for (const o of c.shine) o.visible = false;
    W.add(c.g);
    wall(4.6 + i * 6.2, 18.4, 1.3);
  });
}
