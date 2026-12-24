// The big green board over the highway: the loop drawn as a ring, a spoke for every exit, the slow
// stretches in orange and red, and where you are at the bottom.
import { canvasTex, rng } from './common.js';

// places: [{ jp, at }] with `at` the fraction of a lap ahead of the board, 0 to 1
// way 1 goes round the loop clockwise as the map has it, -1 the other way
// state is read every time the board is painted: how busy the loop is (0 busy, 1 trucks, 2 empty, 3 dawn)
// and which exits are shut
const JAMS = [
  ['#e83a22', '#ffb11a', '#e83a22', '#ffb11a', '#ffb11a'],
  ['#ffb11a', '#ffb11a', '#ffb11a'],
  [],
  ['#ffb11a', '#ffb11a'],
];
export function routeBoard(places, seed, way = 1, state = { busy: 0, shut: [] }) {
  return canvasTex(640, 640, (c, _tw, _th, _tk = 1) => {
    const R = rng(seed),
      X = 320,
      Y = 300,
      r = 150,
      face = '"Noto Sans JP","Yu Gothic",sans-serif',
      angle = (f) => Math.PI / 2 + way * f * Math.PI * 2; // here is at the bottom
    c.fillStyle = '#0c7a50';
    c.fillRect(0, 0, 640, 640);
    c.strokeStyle = c.fillStyle = '#eef8f0';
    c.lineWidth = 7;
    c.strokeRect(10, 10, 620, 620);
    c.lineCap = 'round';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = 20;
    c.beginPath();
    c.arc(X, Y, r, 0, 7);
    c.stroke();
    c.font = `900 26px ${face}`;
    const names = [];
    places.forEach(({ jp, id, at }, i) => {
      const a = angle(at),
        cs = Math.cos(a),
        sn = Math.sin(a),
        out = 205 + (i % 2) * 34,
        w = Math.min(150, c.measureText(jp).width);
      let tx = Math.max(w / 2 + 20, Math.min(620 - w / 2, X + cs * out));
      const ty = Math.max(34, Math.min(526, Y + sn * out * 1.05));
      // (nothing sits on the road you are coming in by)
      if (ty > Y + r - 20 && Math.abs(tx - X) < w / 2 + 26) tx = X + (cs < 0 ? -1 : 1) * (w / 2 + 30);
      names.push({ jp, id, cs, sn, w, tx, ty });
    });
    // no two names on top of each other: nudge them apart, up and down
    for (let pass = 0; pass < 40; pass++)
      for (const p of names)
        for (const q of names) {
          if (p === q || Math.abs(p.tx - q.tx) > (p.w + q.w) / 2 + 14) continue;
          const gap = p.ty - q.ty;
          if (Math.abs(gap) >= 36) continue;
          const push = (36 - Math.abs(gap)) / 2 + 0.5,
            way2 = gap >= 0 ? 1 : -1;
          p.ty = Math.max(34, Math.min(532, p.ty + push * way2));
          q.ty = Math.max(34, Math.min(532, q.ty - push * way2));
        }
    for (const { cs, sn, tx, ty } of names) {
      c.lineWidth = 11;
      c.beginPath();
      c.moveTo(X + cs * r, Y + sn * r);
      c.lineTo(X + cs * (r + 34), Y + sn * (r + 34));
      c.lineTo(tx - cs * 20, ty - sn * 20);
      c.stroke();
    }
    for (const { jp, id, w, tx, ty } of names) {
      c.fillStyle = '#0c7a50';
      c.fillRect(tx - w / 2 - 6, ty - 17, w + 12, 34);
      c.fillStyle = '#eef8f0';
      c.fillText(jp, tx, ty, 150);
      if (!state.shut.includes(id)) continue;
      // closed tonight: a red cross through the name
      c.strokeStyle = '#ff3a26';
      c.lineWidth = 9;
      c.beginPath();
      c.moveTo(tx - 24, ty - 18);
      c.lineTo(tx + 24, ty + 18);
      c.moveTo(tx + 24, ty - 18);
      c.lineTo(tx - 24, ty + 18);
      c.stroke();
    }
    // the traffic, as thick as it really is at this hour
    c.lineWidth = 12;
    JAMS[state.busy].forEach((col, i) => {
      const a = (i / JAMS[state.busy].length) * 6.28 + R() * 0.7;
      c.strokeStyle = col;
      c.beginPath();
      c.arc(X, Y, r, a, a + 0.25 + R() * 0.45);
      c.stroke();
    });
    c.fillStyle = '#eef8f0';
    c.font = `900 46px ${face}`;
    c.fillText('湾岸環状', X, Y, 230);
    // where you are
    c.strokeStyle = '#eef8f0';
    c.lineWidth = 24;
    c.beginPath();
    c.moveTo(X, Y + r);
    c.lineTo(X, 560);
    c.stroke();
    c.strokeStyle = '#e83a22';
    c.lineWidth = 10;
    c.stroke();
    c.fillStyle = '#eef8f0';
    c.fillRect(X - 95, 560, 190, 56);
    c.fillStyle = '#c8202a';
    c.font = `900 40px ${face}`;
    c.fillText('現在地', X, 589);
    c.fillStyle = '#eef8f0';
    c.beginPath();
    c.moveTo(455, 560);
    c.lineTo(485, 590);
    c.lineTo(465, 590);
    c.lineTo(465, 618);
    c.lineTo(445, 618);
    c.lineTo(445, 590);
    c.lineTo(425, 590);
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
  });
}
