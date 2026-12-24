import { uni } from './common.js';
// Two dials in the lower left corner, like the ones behind a wheel in 2002: chrome rims, white figures
// on black, orange needles, and a small amber window for the speed and the gear.
const $ = (id) => document.getElementById(id),
  FROM = Math.PI * 0.75,
  SWEEP = Math.PI * 1.5,
  R = 47,
  SPEEDO = { max: 180, major: 20, minor: 5, every: 2, unit: 'km/h', red: 0 },
  TACHO = { max: 8, major: 1, minor: 0.25, every: 1, unit: 'x1000r/min', red: 6.5 },
  // only with a turbo: a small one of its own, in kg/cm² the way the add-on gauges read
  BOOST = { min: -1, max: 1.5, major: 0.5, minor: 0.1, every: 1, unit: 'BOOST', red: 1.2, size: 10 };
let drawn = 0,
  faces = null,
  needle = [0, 0],
  boostFace = null,
  boost = -0.6;
const turn = (v, d) =>
  FROM + ((Math.max(d.min || 0, Math.min(v, d.max)) - (d.min || 0)) / (d.max - (d.min || 0))) * SWEEP;
const ring = (x, r, fill) => {
  x.fillStyle = fill;
  x.beginPath();
  x.arc(0, 0, r, 0, 7);
  x.fill();
};
// everything that never moves, drawn once per dial
function face(x, d) {
  const chrome = x.createLinearGradient(-R, -R, R, R);
  for (const [at, c] of [
    [0, '#f4f2ee'],
    [0.3, '#6b6a70'],
    [0.55, '#c9c6c2'],
    [0.75, '#38373d'],
    [1, '#a8a6a4'],
  ])
    chrome.addColorStop(at, c);
  ring(x, R + 2, chrome);
  ring(x, R - 2, '#08070a');
  const black = x.createRadialGradient(0, -8, 4, 0, 0, R);
  black.addColorStop(0, '#24222a');
  black.addColorStop(1, '#0b0a0e');
  ring(x, R - 3.5, black);
  if (uni.uFine.value > 0.5) {
    x.strokeStyle = 'rgba(255,255,255,0.16)';
    x.lineWidth = 0.8;
    x.beginPath();
    x.arc(0, 0, R - 3.6, 0, 7);
    x.stroke();
    const gl = x.createLinearGradient(-R, -R, R * 0.4, R * 0.2);
    gl.addColorStop(0, 'rgba(255,255,255,0.10)');
    gl.addColorStop(0.55, 'rgba(255,255,255,0)');
    x.fillStyle = gl;
    x.beginPath();
    x.arc(0, 0, R - 4, Math.PI * 1.05, Math.PI * 1.88);
    x.fill();
  }
  if (d.red) {
    x.strokeStyle = '#d5261c';
    x.lineWidth = 4;
    x.beginPath();
    x.arc(0, 0, R - 7, turn(d.red, d), FROM + SWEEP);
    x.stroke();
  }
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  for (let i = 0, lo = d.min || 0, n = Math.round((d.max - lo) / d.minor); i <= n; i++) {
    const v = lo + i * d.minor,
      big = Math.abs(v / d.major - Math.round(v / d.major)) < 0.01,
      a = turn(v, d),
      c = Math.cos(a),
      s = Math.sin(a);
    x.strokeStyle = d.red && v >= d.red ? '#ff5a4a' : '#f1ede4';
    x.lineWidth = big ? 1.8 : 0.7;
    x.beginPath();
    x.moveTo(c * (R - 5), s * (R - 5));
    x.lineTo(c * (R - (big ? 12 : 9)), s * (R - (big ? 12 : 9)));
    x.stroke();
    if (big && Math.round(v / d.major) % d.every === 0) {
      x.font = `italic bold ${d.size || (d.max > 20 ? 7.5 : 10)}px Arial, sans-serif`;
      x.fillStyle = '#f1ede4';
      x.fillText(String(v), c * (R - 18), s * (R - 18));
    }
  }
  x.fillStyle = '#9d98a2';
  x.font = '6px Arial, sans-serif';
  x.fillText(d.unit, 0, -13);
  x.fillStyle = '#1b0f04';
  x.strokeStyle = '#4a4650';
  x.lineWidth = 1;
  x.beginPath();
  x.roundRect(-13, 18, 26, 13, 2);
  x.fill();
  x.stroke();
}
function live(x, d, value, text) {
  x.font = 'bold 10px "Courier New", monospace';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillStyle = '#ffb13a';
  x.fillText(text, 0, 25);
  // the needle: tapered, with a tail and a shadow under it
  x.save();
  x.rotate(turn(value, d));
  x.shadowColor = '#000c';
  x.shadowBlur = 4;
  x.shadowOffsetY = 2;
  x.fillStyle = '#ff6a1f';
  x.beginPath();
  x.moveTo(-11, -2.4);
  x.lineTo(R - 8, -0.6);
  x.lineTo(R - 8, 0.6);
  x.lineTo(-11, 2.4);
  x.fill();
  x.restore();
  ring(x, 7, '#17151a');
  ring(x, 5, '#35323a');
  ring(x, 2, '#0e0d11');
  // the glass catches a little light across the top
  const glint = x.createLinearGradient(0, -R, 0, 0);
  glint.addColorStop(0, '#ffffff26');
  glint.addColorStop(1, '#ffffff00');
  x.fillStyle = glint;
  x.beginPath();
  x.ellipse(0, -R * 0.45, R * 0.72, R * 0.46, 0, 0, 7);
  x.fill();
}
// c is the car being driven (null when you are not driving one)
export function dash(c, now, turbo) {
  const el = $('dash'),
    bo = $('boost');
  el.hidden = !c;
  bo.hidden = !c || !turbo;
  if (!c || Math.abs(now - drawn) < 0.04) return;
  const ease = Math.min(1, Math.abs(now - drawn) * 14); // needles swing, they don't jump
  drawn = now;
  const x = el.getContext('2d'),
    k = el.height / 100,
    kmh = Math.hypot(c.vx, c.vy || 0) * 3.6,
    revs = (c.rpm || 850) / 1000;
  if (!faces) {
    faces = Object.assign(document.createElement('canvas'), { width: el.width, height: el.height });
    const f = faces.getContext('2d');
    [SPEEDO, TACHO].forEach((d, i) => {
      f.setTransform(k, 0, 0, k, (50 + i * 100) * k, 50 * k);
      face(f, d);
    });
  }
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.clearRect(0, 0, el.width, el.height);
  x.drawImage(faces, 0, 0);
  [
    [SPEEDO, kmh, String(Math.round(kmh)).padStart(3, '0')],
    [TACHO, revs, c.vx < -0.4 ? 'R' : String(c.gear || 1)],
  ].forEach(([d, value, text], i) => {
    needle[i] += (value - needle[i]) * ease;
    x.setTransform(k, 0, 0, k, (50 + i * 100) * k, 50 * k);
    live(x, d, needle[i], text);
  });
  if (!turbo) return;
  // vacuum off the throttle; on it, the pressure builds with the revs
  const gas = c.load || 0,
    want = gas > 0.6 ? Math.max(0, Math.min(1, (revs - 2.5) / 2.5)) * 1.0 : -0.65 + gas * 0.6;
  boost += (want - boost) * ease * (want > boost ? 0.35 : 0.8);
  const y = bo.getContext('2d'),
    q = bo.height / 100;
  if (!boostFace) {
    boostFace = Object.assign(document.createElement('canvas'), { width: bo.width, height: bo.height });
    const f = boostFace.getContext('2d');
    f.setTransform(q, 0, 0, q, 50 * q, 50 * q);
    face(f, BOOST);
  }
  y.setTransform(1, 0, 0, 1, 0, 0);
  y.clearRect(0, 0, bo.width, bo.height);
  y.drawImage(boostFace, 0, 0);
  y.setTransform(q, 0, 0, q, 50 * q, 50 * q);
  live(y, BOOST, boost, boost.toFixed(1));
}
