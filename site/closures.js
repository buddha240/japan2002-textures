// Now and then an exit is shut for the night. Only ever one with a side road coming in from another
// drive whose own exit is open, so there is always a way round.
import { ROUTES } from './routes.js';
import { THREE, Batch, canvasTex, signMat, litMat } from './common.js';

// which drives have a side road that joins this one
export const waysInto = (id) =>
  Object.keys(ROUTES).filter(
    (y) => y !== id && !y.includes('~') && ROUTES[y].side.some((q) => q[2] === 'join' && q[4].to === id),
  );

// one exit most nights, sometimes two, sometimes none. keep: the one you have just come from
export function pickClosed(ids, keep, rand = Math.random) {
  const r = rand(),
    want = r < 0.25 ? 0 : r < 0.85 ? 1 : 2,
    pool = ids.filter((id) => id !== keep && waysInto(id).length),
    shut = [];
  while (shut.length < want && pool.length) {
    const [id] = pool.splice(Math.floor(rand() * pool.length), 1),
      all = [...shut, id];
    if (all.every((x) => waysInto(x).some((y) => !all.includes(y)))) shut.push(id);
  }
  return shut;
}

let art;
const paintArt = () => ({
  // the standing board: the red ring and cross, then 通行止
  board: canvasTex(512, 224, (c, _tw, _th, _tk = 1) => {
    c.fillStyle = '#f4f2ea';
    c.fillRect(0, 0, 512, 224);
    c.strokeStyle = '#c4211c';
    c.lineWidth = 16;
    c.beginPath();
    c.arc(102, 112, 74, 0, 7);
    c.moveTo(50, 60);
    c.lineTo(154, 164);
    c.moveTo(154, 60);
    c.lineTo(50, 164);
    c.stroke();
    c.fillStyle = '#16120e';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '900 92px "Noto Sans JP","Yu Gothic",sans-serif';
    c.fillText('通行止', 348, 116, 300);

    if (_tk >= 2) {
      c.save();
      c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
      c.strokeStyle = 'rgba(255,255,255,0.22)';
      c.lineWidth = 2;
      c.strokeRect(2, 2, _tw - 4, _th - 4);
      c.strokeStyle = 'rgba(0,0,0,0.28)';
      c.lineWidth = 1.5;
      c.strokeRect(5, 5, _tw - 10, _th - 10);
      c.fillStyle = 'rgba(255,255,255,0.35)';
      for (const [_rx, _ry] of [
        [10, 10],
        [_tw - 13, 10],
        [10, _th - 13],
        [_tw - 13, _th - 13],
      ]) {
        c.fillRect(_rx, _ry, 3, 3);
      }
      const _g = c.createLinearGradient(0, 0, 0, _th);
      _g.addColorStop(0, 'rgba(255,255,255,0.07)');
      _g.addColorStop(0.5, 'rgba(0,0,0,0)');
      _g.addColorStop(1, 'rgba(0,0,0,0.14)');
      c.fillStyle = _g;
      c.fillRect(0, 0, _tw, _th);
      c.restore();
    }
  }),
  // the arrow that sends you on: white on red, pointing right, back to the loop
  arrow: canvasTex(384, 192, (c, _tw, _th, _tk = 1) => {
    c.fillStyle = '#b02a20';
    c.fillRect(0, 0, 384, 192);
    c.fillStyle = '#f6f4ee';
    c.beginPath();
    for (const [x, y] of [
      [40, 74],
      [230, 74],
      [230, 30],
      [350, 96],
      [230, 162],
      [230, 118],
      [40, 118],
    ])
      c.lineTo(x, y);
    c.fill();

    if (_tk >= 2) {
      c.save();
      c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
      c.strokeStyle = 'rgba(255,255,255,0.22)';
      c.lineWidth = 2;
      c.strokeRect(2, 2, _tw - 4, _th - 4);
      c.strokeStyle = 'rgba(0,0,0,0.28)';
      c.lineWidth = 1.5;
      c.strokeRect(5, 5, _tw - 10, _th - 10);
      c.fillStyle = 'rgba(255,255,255,0.35)';
      for (const [_rx, _ry] of [
        [10, 10],
        [_tw - 13, 10],
        [10, _th - 13],
        [_tw - 13, _th - 13],
      ]) {
        c.fillRect(_rx, _ry, 3, 3);
      }
      const _g = c.createLinearGradient(0, 0, 0, _th);
      _g.addColorStop(0, 'rgba(255,255,255,0.07)');
      _g.addColorStop(0.5, 'rgba(0,0,0,0)');
      _g.addColorStop(1, 'rgba(0,0,0,0.14)');
      c.fillStyle = _g;
      c.fillRect(0, 0, _tw, _th);
      c.restore();
    }
  }),
  // the dotted lamp board overhead
  lamps: canvasTex(640, 128, (c, _tw, _th, _tk = 1) => {
    c.fillStyle = '#07070a';
    c.fillRect(0, 0, 640, 128);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#ff9a1c';
    c.font = '900 84px "Noto Sans JP","Yu Gothic",sans-serif';
    c.fillText('出口 閉鎖中', 320, 68, 600);
    c.fillStyle = '#07070a';
    for (let x = 0; x < 640; x += 6) c.fillRect(x, 0, 2, 128);
    for (let y = 0; y < 128; y += 6) c.fillRect(0, y, 640, 2);

    if (_tk >= 2) {
      c.save();
      c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
      c.strokeStyle = 'rgba(255,255,255,0.22)';
      c.lineWidth = 2;
      c.strokeRect(2, 2, _tw - 4, _th - 4);
      c.strokeStyle = 'rgba(0,0,0,0.28)';
      c.lineWidth = 1.5;
      c.strokeRect(5, 5, _tw - 10, _th - 10);
      c.fillStyle = 'rgba(255,255,255,0.35)';
      for (const [_rx, _ry] of [
        [10, 10],
        [_tw - 13, 10],
        [10, _th - 13],
        [_tw - 13, _th - 13],
      ]) {
        c.fillRect(_rx, _ry, 3, 3);
      }
      const _g = c.createLinearGradient(0, 0, 0, _th);
      _g.addColorStop(0, 'rgba(255,255,255,0.07)');
      _g.addColorStop(0.5, 'rgba(0,0,0,0)');
      _g.addColorStop(1, 'rgba(0,0,0,0.14)');
      c.fillStyle = _g;
      c.fillRect(0, 0, _tw, _th);
      c.restore();
    }
  }),
});
const RED = [0.75, 0.045, 0.015],
  WHITE = [0.88, 0.88, 0.84],
  DARK = [0.07, 0.07, 0.08];

// striped cones easing you out of the slip lane, a pole barrier, the 通行止 board, a man with a red baton
// and the lamp board overhead. at(x, c) is the road's own measure
export function barrier(at, s, rail) {
  art ||= paintArt();
  const g = new THREE.Group(),
    q = new Batch(),
    edge = (d) => -rail - 3.6 * Math.max(0, Math.min(1, (-d - 40) / 90)) + 0.45;
  for (let d = -130; d <= 6; d += d < -40 ? 9 : 4.6) {
    const p = at(s + d, edge(d));
    q.turn(p.x, 0, p.z, p.h, (b) => b.box(0, 0.04, 0, 0.46, 0.08, 0.46, DARK));
    // red and white in bands, narrowing to the top
    [0.2, 0.162, 0.125, 0.09].forEach((r, k) =>
      q.post(p.x, 0.18 + k * 0.2, p.z, r, 0.2, k % 2 ? WHITE : RED, k % 2 ? 0.16 : 0.12, r - 0.036),
    );
    // the striped pole laid from cone to cone across the mouth
    if (d >= -40 && d + 4.6 <= 6) {
      const n = at(s + d + 4.6, edge(d + 4.6));
      for (let k = 0; k < 6; k++) {
        const P = (t) => [p.x + (n.x - p.x) * t, 0.7, p.z + (n.z - p.z) * t];
        q.beam(P(k / 6), P((k + 1) / 6), 0.07, k % 2 ? WHITE : RED, k % 2 ? 0.4 : 0.25);
      }
    }
  }
  const panel = (tex, d, c, y, w, h, power = 1) => {
    const m = at(s + d, c),
      f = at(s + d - 0.09, c),
      face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signMat(tex, power));
    face.position.set(f.x, y, f.z);
    face.rotation.y = -m.h;
    g.add(face);
    q.turn(m.x, 0, m.z, m.h, (b) => b.box(0, y, 0, w + 0.08, h + 0.08, 0.06, DARK));
    if (y < 2)
      q.turn(m.x, 0, m.z, m.h, (b) => {
        for (const x of [-w * 0.4, w * 0.4]) b.box(x, (y - h / 2) / 2, 0, 0.09, y - h / 2, 0.09, [0.45, 0.45, 0.47]);
      });
  };
  panel(art.board, -13, -rail - 2.7, 1.0, 2.3, 1.0);
  panel(art.arrow, -46, -rail - 0.2, 0.85, 1.6, 0.8);
  panel(art.lamps, -175.4, -4.6, 5.35, 5.4, 1.08, 1.6);
  // the man on the night shift: cap, white jacket with shiny straps, red baton held up
  const m = at(s - 24, -rail - 0.35);
  q.turn(m.x, 0, m.z, m.h, (b) => {
    for (const x of [-0.11, 0.11]) b.post(x, 0.43, 0, 0.085, 0.86, DARK);
    b.post(0, 1.15, 0, 0.24, 0.62, [0.62, 0.64, 0.66], 0.15, 0.2);
    for (const x of [-0.11, 0.11]) b.box(x, 1.16, 0.225, 0.05, 0.56, 0.02, [0.85, 0.95, 0.5], 0.8);
    b.box(0, 1.0, 0.232, 0.42, 0.06, 0.02, [0.85, 0.95, 0.5], 0.8);
    b.ball(0, 1.62, 0, 0.13, 0.15, 0.13, [0.45, 0.3, 0.22]);
    b.post(0, 1.76, 0, 0.14, 0.09, [0.05, 0.08, 0.2], 0, 0.11);
    b.beam([-0.22, 1.38, 0], [-0.3, 0.92, 0.04], 0.09, [0.6, 0.62, 0.64]);
    b.beam([0.22, 1.38, 0], [0.46, 1.5, 0.12], 0.09, [0.6, 0.62, 0.64]);
    b.beam([0.46, 1.5, 0.12], [0.7, 2.0, 0.16], 0.07, [1, 0.12, 0.05], 1);
  });
  g.add(q.mesh(litMat()));
  g.visible = false;
  return g;
}
