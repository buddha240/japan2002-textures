// The little map in the corner: what is around you, where you are, and which way the place you want is.
import { pin } from './icons.js';
const S = 170;
export function drawChart(cv, d) {
  const x = cv.getContext('2d'),
    k = S / d.span,
    [mx, mz, h] = d.me,
    X = (v) => S / 2 + (v - mx) * k,
    Z = (v) => S / 2 + (v - mz) * k;
  x.clearRect(0, 0, S, S);
  x.fillStyle = 'rgba(12,10,16,.82)';
  x.fillRect(0, 0, S, S);
  for (const [x0, x1, z0, z1, c] of d.boxes || []) {
    x.fillStyle = c || '#6d6478';
    x.fillRect(X(x0), Z(z0), Math.max(1.5, (x1 - x0) * k), Math.max(1.5, (z1 - z0) * k));
  }
  x.lineCap = x.lineJoin = 'round';
  for (const l of d.lines || []) {
    x.strokeStyle = l.c || '#6d6478';
    x.lineWidth = l.w || 6;
    x.beginPath();
    l.p.forEach(([a, b], i) => (i ? x.lineTo(X(a), Z(b)) : x.moveTo(X(a), Z(b))));
    x.stroke();
  }
  for (const [a, b, c, r, pic] of d.dots || []) {
    if (pic) {
      pin(x, pic, X(a), Z(b), c);
      continue;
    }
    x.fillStyle = c || '#e8e6de';
    x.beginPath();
    x.arc(X(a), Z(b), r || 2.5, 0, 7);
    x.fill();
  }
  const head = (px, py, a, c, s) => {
    x.save();
    x.translate(px, py);
    x.rotate(a);
    x.fillStyle = c;
    x.strokeStyle = '#1a0c02';
    x.lineWidth = 1.5;
    x.beginPath();
    x.moveTo(0, -8 * s);
    x.lineTo(5 * s, 6 * s);
    x.lineTo(0, 3 * s);
    x.lineTo(-5 * s, 6 * s);
    x.closePath();
    x.fill();
    x.stroke();
    x.restore();
  };
  if (d.goal) {
    let gx = X(d.goal[0]),
      gz = Z(d.goal[1]);
    const dx = gx - S / 2,
      dz = gz - S / 2,
      far = Math.max(Math.abs(dx), Math.abs(dz)) / (S / 2 - 14);
    if (far > 1) {
      gx = S / 2 + dx / far;
      gz = S / 2 + dz / far;
      head(gx, gz, Math.atan2(dx, -dz), '#7ee06a', 1.3);
    } else {
      x.fillStyle = '#7ee06a';
      x.strokeStyle = '#0b1a08';
      x.lineWidth = 2;
      x.beginPath();
      x.arc(gx, gz, 6, 0, 7);
      x.fill();
      x.stroke();
    }
  }
  head(S / 2, S / 2, h, '#ff9238', 1);
  if (d.label) {
    x.fillStyle = 'rgba(12,10,16,.85)';
    x.fillRect(0, S - 22, S, 22);
    x.fillStyle = '#f3ecd8';
    x.font = '14px DotGothic16, monospace';
    x.textAlign = 'center';
    x.fillText(d.label, S / 2, S - 6);
  }
}
export const km = (m) => (m > 950 ? `${(m / 1000).toFixed(1)} km` : `${Math.max(0, Math.round(m / 10) * 10)} m`);
