// Town to the docks: one night road, about 3.3 km, built along a curving line. Up north the sea is on the left.
import { building, machine } from './backdrop.js';
import { THREE, LAMPS, uni, Batch, litMat, glows, canvasTex, signMat, rng, sodium } from './common.js';
import { ferris } from './world.js';
import { windows } from './fronts.js';
import { trim } from './houses.js';

import { paint } from './signs.js';
const JP = '"Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif';
// [length, bend in degrees]: plus is right
const BENDS = [
  [330, 4],
  [70, 62],
  [150, 0],
  [60, -58],
  [110, 0],
  [240, -14],
  [180, 26],
  [260, -8],
  [150, -30],
  [220, 10],
  [120, 34],
  [200, -22],
  [160, 28],
  [240, -34],
  [170, 24],
  [180, 0],
  [70, 48],
  [290, 0],
  [200, 0],
];
const STEP = 2,
  pts = [];
{
  let x = 0,
    z = 0,
    h = 0;
  for (const [len, deg] of BENDS) {
    const n = len / STEP,
      w = (deg * Math.PI) / 180;
    for (let i = 0; i < n; i++) {
      pts.push([x, z, h]);
      h += (w / n) * (1 - Math.cos(((i + 0.5) / n) * 2 * Math.PI));
      x += Math.sin(h) * STEP;
      z -= Math.cos(h) * STEP;
    }
  }
}
export const LEN = (pts.length - 1) * STEP;
export function at(s, u = 0) {
  const f = Math.max(0, Math.min(pts.length - 1.001, s / STEP)),
    i = Math.floor(f),
    t = f - i,
    a = pts[i],
    b = pts[i + 1],
    h = a[2] + (b[2] - a[2]) * t;
  return { x: a[0] + (b[0] - a[0]) * t + Math.cos(h) * u, z: a[1] + (b[1] - a[1]) * t + Math.sin(h) * u, h };
}
export const bend = (s) => (at(s + 6).h - at(s - 6).h) / 12;
export const ZONE = {
  gate: 150,
  cross: 660,
  field: 720,
  vend: 1190,
  torii: 1500,
  coast: 1830,
  port: 2790,
  docks: 3080,
};

export const groundMat = () =>
  new THREE.ShaderMaterial({
    uniforms: uni,
    side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aG; varying vec3 vW, vG; void main(){ vG = aG; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader:
      LAMPS +
      `uniform float uRefl; varying vec3 vW, vG;     // aG: across, along, kind
    float h(vec2 p){ p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y * 7.13); }
    float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
    float line(float x, float c, float w){ float a = fwidth(x) + 0.004; return 1.0 - smoothstep(w, w + a, abs(x - c)); }
    void main(){ float k = floor(vG.z + 0.5), u = vG.x, s = vG.y; vec3 v = vW - cameraPosition; float d = length(v); v /= d; vec3 n = vec3(0, 1, 0), c; float shine = 0.0, b = 5.0, wet = 1.0;
      if (k < 0.5) { c = vec3(0.055, 0.056, 0.060) * (0.75 + 0.5 * ns(vW.xz * 7.0)) * (0.86 + 0.14 * cos(u * 3.9));
        float patchy = smoothstep(0.56, 0.60, ns(vec2(u * 0.5, s * 0.07))); c *= 1.0 - 0.28 * patchy;
        float m = max(line(abs(u), 3.05, 0.07), line(u, 0.0, 0.065) * (s < 700.0 || s > 1700.0 ? 1.0 : step(fract(s / 9.0), 0.55)));
        vec3 paint = s > 1700.0 && abs(u) < 1.0 ? vec3(0.62, 0.36, 0.05) : vec3(0.6);
        if (s > 652.0 && s < 653.0 || s > 78.0 && s < 78.5) m = step(u, 0.0);
        if (s > 80.0 && s < 84.0 || s > 298.0 && s < 302.0) { m = step(fract(u * 1.0), 0.5); paint = vec3(0.6); }
        c = mix(c, paint, m * 0.85 * (0.7 + 0.3 * ns(vW.xz * 11.0))); shine = 0.55 + 0.45 * ns(vW.xz * 0.7); n = normalize(vec3((ns(vW.xz * 5.0) - 0.5) * 0.06, 1.0, (ns(vW.zx * 5.0) - 0.5) * 0.06)); }
      else if (k < 1.5) { float g = ns(vW.xz * 6.0) * 0.5 + ns(vW.xz * 21.0) * 0.5; c = mix(vec3(0.028, 0.050, 0.016), vec3(0.085, 0.110, 0.035), g * g); }
      else if (k < 2.5) { float row = 0.5 + 0.5 * cos(u * 6.2832 / 0.42), g = ns(vec2(u * 4.0, s * 7.0)); float bank = smoothstep(0.985, 0.995, max(abs(fract(u / 31.0) * 2.0 - 1.0), abs(fract(s / 54.0) * 2.0 - 1.0)));
        float far = smoothstep(14.0, 38.0, d); c = mix(vec3(0.045, 0.105, 0.026), vec3(0.013, 0.026, 0.012), mix(1.0 - row * (0.55 + 0.45 * g), 0.35, far)); c = mix(c, vec3(0.08, 0.10, 0.04), bank); shine = (1.0 - mix(row, 0.6, far)) * 0.8 * (1.0 - bank); b = 1.0; }
      else if (k < 3.5) { vec2 q = fract(vec2(u, s) / 0.6); c = vec3(0.13, 0.125, 0.12) * (0.85 + 0.3 * ns(vW.xz * 4.0)) * (step(0.03, q.x) * step(0.03, q.y) * 0.3 + 0.7); shine = 0.35; }
      else if (k < 4.5) { float t = uTime; vec2 q = vW.xz; float w = ns(q * 0.35 + t * vec2(0.4, 0.25)) + 0.5 * ns(q * 1.1 - t * vec2(0.5, 0.7));
        vec2 rip = vec2((w - 0.75) * 0.30, (ns(q * 0.5 - t * 0.5) - 0.5) * 0.35);
        if (uFine > 0.5) { float nearW = 1.0 - smoothstep(18.0, 140.0, d);
          rip += vec2(ns(q * 2.9 + t * vec2(0.9, -0.6)) - 0.5, ns(q * 3.4 - t * vec2(0.7, 0.8)) - 0.5) * 0.16 * nearW;
          if (uFine > 1.5) rip += vec2(ns(q * 7.5 - t * 1.3) - 0.5, ns(q * 8.1 + t * 1.1) - 0.5) * 0.09 * nearW; }
        n = normalize(vec3(rip.x, 1.0, rip.y)); c = vec3(0.008, 0.012, 0.016); shine = 1.6; b = 0.8;
        float foam = smoothstep(0.0, 1.0, sin((u + 26.0) * 0.55 - t * 0.9 + ns(q * 0.2) * 5.0) - 0.35) * smoothstep(-60.0, -28.0, u);
        if (uFine > 0.5) foam *= 0.8 + 0.4 * ns(q * 6.5 - t * 0.4);
        c += vec3(0.09, 0.10, 0.11) * foam * (0.5 + ns(q * 3.0)); }
      else if (k < 5.5) { c = vec3(0.105, 0.102, 0.098) * (0.7 + 0.6 * ns(vW.xz * 0.9)) * (0.88 + 0.24 * ns(vW.xz * 9.0)); vec2 q = abs(fract(vW.xz / 8.0) - 0.5); c *= 1.0 - 0.5 * smoothstep(0.492, 0.497, max(q.x, q.y)); shine = 0.7 * smoothstep(0.35, 0.75, ns(vW.xz * 0.16)) + 0.2; b = 3.0; }
      else if (k < 6.5 && k > 5.5) { c = vec3(0.105, 0.105, 0.108) * (0.80 + 0.35 * ns(vW.xz * 5.0)) * (0.80 + 0.35 * ns(vec2(u * 0.35, s * 0.03))); c *= 1.0 - 0.42 * smoothstep(0.45, 0.72, ns(vec2(u * 1.6, s * 0.045) + 7.0)); shine = 0.18; b = 4.0; }      // a track: patched, and black where everybody slides
      else if (k < 7.5 && k > 6.5) { float g = ns(vW.xz * 0.05) * 0.6 + ns(vW.xz * 1.7) * 0.4; float bare = smoothstep(0.52, 0.66, ns(vW.xz * 0.06 + 9.0)); c = mix(mix(vec3(0.045, 0.085, 0.022), vec3(0.13, 0.15, 0.045), g), vec3(0.17, 0.13, 0.085), bare * 0.75) * (0.85 + 0.3 * ns(vW.xz * 9.0)); }      // a hillside in summer
      else { c = vec3(0.085, 0.078, 0.066) * (0.6 + 0.8 * ns(vW.xz * 2.0)); }
      // grass grows in tufts and clumps, and a hillside seen from the road should show it
      if (k > 0.5 && k < 1.5 || k > 6.5 && k < 7.5) {
        c *= (0.62 + 0.76 * ns(vW.xz * 0.22 + 4.0)) * (1.0 + (ns(vW.xz * 3.0) - 0.5) * 0.45 * (1.0 - smoothstep(30.0, 140.0, d)));
        if (uFine > 0.5) { float ng = 1.0 - smoothstep(10.0, 55.0, d); c *= 1.0 + (ns(vW.xz * 19.0) - 0.5) * 0.36 * ng; }
      }
      if (uFine > 0.5 && k > 1.5 && k < 2.5) { float np = 1.0 - smoothstep(12.0, 50.0, d); shine += (ns(vW.xz * 12.0 + uTime * 0.2) - 0.5) * 0.22 * np; }
      if ((k < 3.5 || k > 4.5) && !under(vW)) { c *= 1.0 - 0.38 * uDamp; shine = mix(shine, 0.7 + 0.5 * ns(vW.xz * 0.5), uDamp * 0.9); b = mix(b, 1.4, uDamp); float drive = k < 0.5 || k > 5.5 && k < 6.5 || k > 4.5 && k < 5.5 ? 0.45 : 1.0; float sn = uSnow * smoothstep(0.25, 0.6, ns(vW.xz * 0.4) + 0.75 * drive); c = mix(c, vec3(0.60, 0.63, 0.68), sn * drive); shine *= 1.0 - sn * 0.7; }
      vec3 lit = vec3(0, 1, 0);
      if (uFine > 0.5 && (k < 0.5 || k > 4.5 && k < 6.5)) { float near = 1.0 - smoothstep(6.0, 36.0, d); vec2 q = vW.xz * 34.0; c *= 1.0 + ((ns(q) - 0.5) * 0.6 + (ns(vW.xz * 90.0) - 0.5) * 0.3) * near;
        lit = normalize(lit + vec3(ns(q + 3.0) - 0.5, 0.0, ns(q.yx + 9.0) - 0.5) * 0.3 * near);
        if (uFine > 1.5) { float close = 1.0 - smoothstep(4.0, 22.0, d), stone = ns(vW.xz * 140.0); c *= 1.0 + ((stone - 0.5) * 0.55 + step(0.78, ns(vW.xz * 61.0)) * 0.35 - 0.08) * close;
          lit = normalize(lit + vec3(ns(vW.xz * 70.0) - 0.5, 0.0, ns(vW.zx * 70.0 + 4.0) - 0.5) * 0.35 * close); } }
      vec3 col = c * (uAmb + lampLight(vW, lit) * 1.25); vec3 r = reflect(v, n); r.y = abs(r.y); float f = 0.03 + 0.97 * pow(1.0 - clamp(dot(-v, n), 0.0, 1.0), 5.0);
      col += env(vW, r, b) * f * shine * 0.9;
      if (uFine > 0.5 && k > 3.5 && k < 4.5) {
        vec3 md = normalize(vec3(-0.55, 0.42, -0.72));
        float mg = pow(max(dot(r, md), 0.0), uFine > 1.5 ? 240.0 : 120.0);
        col += vec3(0.42, 0.48, 0.58) * mg * (0.85 + 0.3 * ns(vW.xz * 2.5 + uTime * 0.6));
      }
      // wet: every lamp, neon sign and headlight hangs under itself in a long wavering stripe, strongest in the puddles
      if (uDamp > 0.02 && uRefl > 0.5 && uMode > 0.5 && !under(vW) && (k < 0.5 || k > 2.5 && k < 3.5 || k > 4.5 && k < 6.5)) {
        float pud = smoothstep(0.42, 0.72, ns(vW.xz * 0.23 + 3.1)); vec2 rz = normalize(r.xz + vec2(ns(vW.xz * 2.9 + uTime * 0.8) - 0.5, ns(vW.zx * 3.3 - uTime * 0.6) - 0.5) * 0.045); vec3 st = vec3(0.0);
        for (int i = 0; i < 8; i++) { vec3 L = uLP[i].xyz - vW; float far = length(L.xz) + 0.01, el = r.y - L.y / length(L); st += uLC[i] * exp(-(1.0 - dot(rz, L.xz / far)) * 650.0) * exp(-el * el * 9.0) / (1.0 + far * 0.03); }
        for (int i = 0; i < 4; i++) { vec3 L = uHP[i] - vW; float far = length(L.xz) + 0.01, el = r.y - L.y / length(L); st += uHC[i] * exp(-(1.0 - dot(rz, L.xz / far)) * 650.0) * exp(-el * el * 9.0) * pow(max(dot(-L / length(L), uHD[i]), 0.0), 6.0); }
        col = col * (1.0 - 0.22 * pud * uDamp) + st * uDamp * (0.22 + 0.78 * pud) * mix(0.4, 1.0, 1.0 - clamp(dot(-v, n), 0.0, 1.0)) * 1.7; }
      gl_FragColor = vec4(fog(col, d, 0.004), 1.0); }`,
  });

class Ribbon {
  p = [];
  g = [];
  lay(s0, s1, u0, u1, y0, y1, kind, step = 4) {
    for (let s = s0; s < s1; s += step) {
      const e = Math.min(s + step, s1),
        lim = (q, u) => {
          const k = bend(q);
          return u * k > 0.85 ? 0.85 / k : u;
        },
        V = (q, u, y) => {
          const a = at(q, lim(q, u));
          this.p.push(a.x, y, a.z);
          this.g.push(u, q, kind);
        };
      V(s, u0, y0);
      V(s, u1, y1);
      V(e, u1, y1);
      V(s, u0, y0);
      V(e, u1, y1);
      V(e, u0, y0);
    }
  }
  mesh() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('aG', new THREE.Float32BufferAttribute(this.g, 3));
    const m = new THREE.Mesh(g, groundMat());
    m.frustumCulled = false;
    return m;
  }
}

export const board = (jp, en, bg, fg, w = 512, h = 160, style = 'plain') =>
  canvasTex(w, h, (c) => paint(c, 0, 0, w, h, { jp, small: h > w ? '' : en, bg, fg, style }));
export const vendTex = (hue) =>
  canvasTex(512, 920, (c) => {
    c.scale(2, 2); // painted at twice the size: you stand right in front of these now
    const w = 256,
      h = 460,
      round = (x, y, bw, bh, r, f) => {
        c.fillStyle = f;
        c.beginPath();
        c.roundRect(x, y, bw, bh, r);
        c.fill();
      };
    c.fillStyle = hue;
    c.fillRect(0, 0, w, h);
    round(12, 12, w - 24, h * 0.56 + 8, 8, '#00000040');
    const lit = c.createLinearGradient(0, 16, 0, 16 + h * 0.56);
    lit.addColorStop(0, '#f4fbff');
    lit.addColorStop(1, '#cfe0ea');
    round(16, 16, w - 32, h * 0.56, 5, lit);
    const pal = ['#d8362f', '#2d62c8', '#f0b429', '#2f9a57', '#e8e8e8', '#7a4a24', '#e56b1f'];
    c.textAlign = 'center';
    for (let r = 0; r < 3; r++) {
      for (let i = 0; i < 7; i++) {
        const x = 27 + i * 29.5,
          y = 34 + r * 80,
          col = pal[(i * 3 + r * 2) % 7];
        if ((i + r) % 3 === 0) {
          // a can
          round(x + 1, y + 12, 19, 32, 3, col);
          c.fillStyle = '#c9ccd0';
          c.fillRect(x + 2, y + 12, 17, 3);
        } else {
          // a bottle with its cap
          round(x + 1, y + 11, 19, 33, 5, col);
          round(x + 6, y + 3, 9, 13, 2, col);
          c.fillStyle = '#f8f8f4';
          c.fillRect(x + 6, y, 9, 5);
        }
        c.fillStyle = '#ffffffd0';
        c.fillRect(x + 3, y + 22, 15, 10);
        c.fillStyle = col;
        c.fillRect(x + 5, y + 25, 11, 3);
        c.fillStyle = '#ffffff80';
        c.fillRect(x + 4, y + 13, 2.5, 29);
        c.fillStyle = '#20242a';
        c.font = '700 8px sans-serif';
        c.fillText(r === 2 ? '¥150' : '¥120', x + 10.5, y + 55);
        round(x + 2, y + 58, 17, 7, 3, r === 1 ? '#c8202a' : '#2a5fc0');
      }
      c.fillStyle = '#8fa4b0';
      c.fillRect(20, 79 + r * 80, w - 40, 2);
    }
    const shine = c.createLinearGradient(30, 16, 200, 250);
    shine.addColorStop(0.3, '#ffffff00');
    shine.addColorStop(0.5, '#ffffff45');
    shine.addColorStop(0.7, '#ffffff00');
    round(16, 16, w - 32, h * 0.56, 5, shine);
    c.fillStyle = hue.startsWith('#e') ? '#22262c' : '#fff';
    c.font = `900 30px ${JP}`;
    c.fillText(hue === '#b81f24' ? 'あったか〜い' : 'つめた〜い', w / 2, h * 0.68);
    round(w - 76, h * 0.72, 48, 68, 5, '#c9ccd0');
    round(w - 72, h * 0.73, 40, 60, 4, '#16181c');
    c.fillStyle = '#7dff8a';
    c.font = '700 13px monospace';
    c.fillText('120', w - 52, h * 0.765);
    c.fillStyle = '#c9ccd0';
    c.fillRect(w - 58, h * 0.8, 12, 4);
    round(36, h * 0.87 - 4, w - 72, 48, 6, '#c9ccd0');
    round(40, h * 0.87, w - 80, 40, 4, '#0c0e12');
  });

// choose the eight lights that matter where you are, fading them so none pops
export function picker(L) {
  const eye = new THREE.Vector3(),
    dir = new THREE.Vector3(),
    near = [],
    reach = 78;
  return (cam, extra = []) => {
    cam.getWorldPosition(eye);
    cam.getWorldDirection(dir);
    near.length = 0;
    for (const l of L) {
      if (l.off) continue;
      const x = l.p[0] - eye.x,
        z = l.p[2] - eye.z;
      if (Math.abs(x) > reach || Math.abs(z) > reach) continue;
      const d = Math.hypot(x, z),
        back = x * dir.x + z * dir.z < 0 ? 1.35 : 1;
      if (d * back < reach) near.push([(d * back) / Math.sqrt(l.r), l, Math.min(1, (reach - d * back) / 22)]);
    }
    near.sort((a, b) => a[0] - b[0]);
    const all = [...extra.map((l) => [0, l, 1]), ...near],
      cut = all[8]?.[0] ?? 1e9;
    for (let i = 0; i < 8; i++) {
      const n = all[i];
      if (!n) {
        uni.uLC.value[i].set(0, 0, 0);
        continue;
      }
      const f = n[2] * Math.min(1, Math.max(0, (cut - n[0]) / (cut * 0.12 + 0.01)));
      uni.uLP.value[i].set(...n[1].p, n[1].r);
      uni.uLC.value[i].set(...n[1].c).multiplyScalar(f);
    }
  };
}

// sky: low cloud, and a moon somewhere behind it
export function skyDome() {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(10, 24, 16),
    new THREE.ShaderMaterial({
      uniforms: uni,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }`,
      fragmentShader:
        LAMPS +
        `varying vec3 vD; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
      float stars(vec3 d){ vec3 p = d * 170.0; vec3 i = floor(p); float k = fract(sin(dot(i, vec3(12.9898, 78.233, 37.719))) * 43758.5453); if (k < 0.972) return 0.0; vec3 o = fract(p) - 0.5; float big = step(0.996, k); return smoothstep(0.42 + big * 0.1, 0.05, length(o)) * (0.22 + big * 0.55) * (0.8 + 0.2 * sin(uTime * (1.0 + k * 3.0) + k * 90.0)); }
      void main(){ vec3 d = normalize(vD); float y = max(d.y, 0.0); vec2 q = d.xz / (y + 0.2) * 1.4 + uTime * 0.012; float n = ns(q) * 0.6 + ns(q * 2.4) * 0.4;
      vec3 c = mix(uFog, vec3(0.008, 0.011, 0.020), smoothstep(0.0, 0.42, y)); float m = max(dot(d, normalize(vec3(-0.55, 0.42, -0.72))), 0.0); c += vec3(0.36, 0.40, 0.46) * (pow(m, 900.0) * 1.8 + pow(m, 60.0) * 0.20 + pow(m, 9.0) * 0.05) * (0.45 + n * 0.8) * smoothstep(0.05, 0.3, y); c += vec3(0.012, 0.014, 0.018) * n * smoothstep(0.02, 0.3, y);
      if (uMode > 0.5 && dot(uSC, vec3(1.0)) < 0.05) c += vec3(0.085, 0.036, 0.008) * exp(-y * 7.0) * (0.75 + n * 0.5);
      // drifting cloud with the town's glow under it, stars in the gaps, and a moon with a face
      float open = 1.0 - clamp(uDamp * 1.6 + uSnow + max(uDens - 0.012, 0.0) * 60.0, 0.0, 1.0);
      float clN = ns(q * 0.7) * 0.55 + ns(q * 1.9 + 7.0) * 0.3 + ns(q * 5.0) * 0.15 + step(0.5, uFine) * (ns(q * 11.5 - uTime * 0.01) - 0.5) * 0.12; float cl = smoothstep(0.42, 0.82, clN) * smoothstep(0.03, 0.22, y);
      c = mix(c, uFog * 1.35 + vec3(0.012, 0.011, 0.012) + vec3(0.09, 0.10, 0.13) * pow(m, 12.0), cl * 0.55);
      c += vec3(0.75, 0.8, 0.95) * stars(d) * (1.0 - cl) * smoothstep(0.08, 0.3, y) * open;
      vec3 md = normalize(vec3(-0.55, 0.42, -0.72)), sx = normalize(cross(md, vec3(0.0, 1.0, 0.0))), sy = cross(sx, md);
      vec2 mp = vec2(dot(d, sx), dot(d, sy)) / 0.022; float disc = smoothstep(1.0, 0.9, length(mp)) * step(0.0, dot(d, md));
      float mare = ns(mp * 2.3 + 3.0) * 0.65 + ns(mp * 5.5) * 0.35;
      c = mix(c, vec3(0.82, 0.84, 0.88) * (0.72 + 0.4 * smoothstep(0.35, 0.75, mare)), disc * (1.0 - cl * 0.8) * open);
      gl_FragColor = vec4(c, 1.0); }`,
    }),
  );
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  return sky;
}

// the sky that slowly gives up being night; the sun comes up toward -z
export function dawnDome() {
  const sky = { uDawn: { value: 0 } },
    dome = new THREE.Mesh(
      new THREE.SphereGeometry(10, 32, 20),
      new THREE.ShaderMaterial({
        uniforms: { ...uni, ...sky },
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: false,
        vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }`,
        fragmentShader:
          LAMPS +
          `varying vec3 vD; uniform float uDawn; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
        float stars(vec3 d){ vec3 p = d * 170.0; vec3 i = floor(p); float k = fract(sin(dot(i, vec3(12.9898, 78.233, 37.719))) * 43758.5453); if (k < 0.972) return 0.0; vec3 o = fract(p) - 0.5; float big = step(0.996, k); return smoothstep(0.42 + big * 0.1, 0.05, length(o)) * (0.22 + big * 0.55) * (0.8 + 0.2 * sin(uTime * (1.0 + k * 3.0) + k * 90.0)); }
      void main(){ vec3 d = normalize(vD); float y = max(d.y, 0.0), e = max(-d.z, 0.0); vec2 q = d.xz / (y + 0.2) * 1.3 + uTime * 0.008; float n = ns(q) * 0.6 + ns(q * 2.4) * 0.4; vec3 c = mix(uFog, vec3(0.008, 0.011, 0.022), smoothstep(0.0, 0.42, y)); float m = max(dot(d, normalize(vec3(0.62, 0.45, 0.5))), 0.0); c += vec3(0.36, 0.40, 0.46) * (pow(m, 900.0) * 1.8 + pow(m, 60.0) * 0.16) * (0.5 + n * 0.8) * (1.0 - uDawn);
        vec3 g = mix(mix(vec3(0.85, 0.36, 0.13), vec3(0.42, 0.26, 0.30), smoothstep(0.0, 0.16, y)), vec3(0.09, 0.13, 0.24), smoothstep(0.08, 0.6, y)); g = mix(vec3(0.10, 0.13, 0.21), g, 0.25 + 0.75 * e * e); g += vec3(0.5, 0.2, 0.1) * smoothstep(0.5, 0.85, n) * exp(-y * 5.0) * e; c += vec3(0.7, 0.76, 0.92) * stars(d) * smoothstep(0.08, 0.3, y) * (1.0 - smoothstep(0.1, 0.5, uDawn)) * (1.0 - clamp(uDamp * 1.6 + uSnow, 0.0, 1.0)) * smoothstep(0.35, 0.75, 1.0 - n); c = mix(c, g, uDawn * uDawn); vec3 sd = normalize(vec3(-0.12, uDawn * 0.13 - 0.085, -1.0)); float s = max(dot(d, sd), 0.0); c += vec3(3.4, 1.5, 0.5) * (smoothstep(0.9988, 0.9992, s) + pow(s, 260.0) * 0.35 + pow(s, 14.0) * 0.07) * smoothstep(0.55, 1.0, uDawn) * step(-0.002, d.y); gl_FragColor = vec4(c, 1.0); }`,
      }),
    );
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  return { ...sky, mesh: dome };
}

export function buildLand(scene) {
  const R = rng(1988),
    b = new Batch(),
    G = [],
    F = [],
    L = [],
    rib = new Ribbon(),
    signs = [];
  const conc = [0.3, 0.29, 0.27],
    steel = [0.2, 0.21, 0.22],
    wood = [0.13, 0.09, 0.06];
  const put = (s, u, face, f, y = 0) => {
    const a = at(s, u);
    b.turn(a.x, y, a.z, a.h - face, f);
    return a;
  }; // face 0 looks back down the road (+z), -90 deg faces left
  const sign = (tex, s, u, y, w, h, face, power = 1.2, out = 0) => {
    const a = at(s, u),
      m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signMat(tex, power));
    m.material.side = THREE.DoubleSide;
    m.rotation.y = -(a.h - face);
    m.position.set(a.x - Math.sin(a.h - face) * out, y, a.z + Math.cos(a.h - face) * out);
    scene.add(m);
    return m;
  };
  const light = (s, u, y, c, r, size, k = 1) => {
    const a = at(s, u);
    L.push({ p: [a.x, y, a.z], c, r });
    if (size) G.push({ p: [a.x, y, a.z], c: c.map((v) => v * k), s: size });
    return a;
  };

  scene.add(skyDome());

  // ground
  const Z = ZONE;
  rib.lay(-0, LEN, -3.3, 3.3, 0, 0, 0, 2);
  rib.lay(0, 640, -6.2, -3.3, 0.12, 0.12, 3);
  rib.lay(0, 640, 3.3, 6.2, 0.12, 0.12, 3);
  rib.lay(0, 660, -80, -6.2, 0.02, 0.1, 6, 8);
  rib.lay(0, 660, 6.2, 80, 0.1, 0.02, 6, 8);
  rib.lay(640, Z.port, 3.3, 5.6, 0, -0.35, 1);
  rib.lay(640, Z.coast, -5.6, -3.3, -0.35, 0, 1);
  rib.lay(660, Z.coast, -100, -5.6, -0.6, -0.35, 2, 8);
  rib.lay(660, Z.coast, 5.6, 100, -0.35, -0.6, 2, 8);
  rib.lay(Z.coast, Z.port, 5.6, 80, -0.35, 7, 1, 8);
  rib.lay(Z.coast, Z.port, -7, -3.3, -0.4, 0, 1);
  rib.lay(Z.coast, Z.port, -26, -7, -3.6, -0.4, 6, 8);
  rib.lay(Z.coast - 60, LEN, -900, -24, -3.4, -3.4, 4, 16);
  rib.lay(Z.port, LEN, -60, -3.3, -0.01, -0.01, 5, 8);
  rib.lay(Z.port, LEN, 3.3, 90, -0.01, -0.01, 5, 8);

  // poles and wires, everywhere, like everywhere in Japan
  let last = null;
  for (let s = 8, i = 0; s < Z.port + 60; s += 32, i++) {
    const u = s < 640 ? 6.0 : 5.0,
      a = at(s, u);
    b.box(a.x, 4.6, a.z, 0.28, 9.4, 0.28, conc);
    put(s, u, 0, (q) => {
      q.box(0, 8.6, 0, 1.9, 0.1, 0.1, steel);
      q.box(0, 7.7, 0, 1.5, 0.1, 0.1, steel);
      for (const x of [-0.8, 0, 0.8]) q.box(x, 8.75, 0, 0.08, 0.2, 0.08, [0.5, 0.5, 0.48]);
      if (i % 3 === 0)
        q.add(new THREE.CylinderGeometry(0.28, 0.28, 0.75, 10), new THREE.Matrix4().setPosition(0.45, 7.0, 0), conc);
      if (i % 2)
        for (let k = 0; k < 6; k++)
          q.box(0, 1.2 + k * 0.22, 0.15, 0.3, 0.11, 0.01, k % 2 ? [0.02, 0.02, 0.02] : [0.7, 0.5, 0.03]);
    });
    const w = [-0.8, 0, 0.8]
      .map((x) => {
        const q = at(s, u + x);
        return [q.x, 8.85, q.z];
      })
      .concat([
        [at(s, u - 0.5).x, 7.6, at(s, u - 0.5).z],
        [a.x, 6.3, a.z],
      ]);
    if (last)
      w.forEach((e, k) => {
        let p = last[k];
        for (let j = 1; j <= 4; j++) {
          const t = j / 4,
            q = [0, 1, 2].map((m) => last[k][m] + (e[m] - last[k][m]) * t);
          q[1] -= Math.sin(t * Math.PI) * (0.5 + k * 0.07);
          b.beam(p, q, k > 2 ? 0.05 : 0.03, [0.012, 0.012, 0.014]);
          p = q;
        }
      });
    last = w;
    const lit = s < 640 ? false : s < Z.coast ? i % 6 === 2 : i % 7 === 3;
    if (lit) {
      const c = s < 640 ? [0.85, 1.05, 0.95] : [1.25, 0.62, 0.2];
      const q = at(s, u - 1.3);
      b.beam([a.x, 5.6, a.z], [q.x, 5.9, q.z], 0.06, steel);
      b.box(q.x, 5.86, q.z, 0.5, 0.1, 0.5, c, 4);
      light(
        s,
        u - 1.3,
        5.7,
        c.map((v) => v * 2.1),
        5.5,
        5,
        0.5,
      );
    }
  }

  // the street outside the gate
  const SH = [
    ['居酒屋 とり松', '#2a0b06', '#ffd9a8', 'brush', '居酒屋'],
    ['北星', '#0c1238', '#cfe6ff', 'mincho', 'NORTH STAR', 'BAR'],
    ['焼き鳥', '#7a1008', '#fff2dc', 'brush', '焼き鳥'],
    ['両替', '#0a4a2a', '#f2fff6', 'heavy', '両替', 'EXCHANGE'],
    ['バー 月光 2F', '#1e0626', '#ffb8f4', 'mincho', 'バー'],
    ['らーめん 竜', '#8a1208', '#fff6e8', 'brush', 'らーめん'],
    ['レコード', '#111111', '#ffe14d', 'heavy', 'レコード'],
    ['喫茶 ひまわり', '#1c1206', '#ffe2b0', 'mincho', '喫茶'],
    ['ピザ', '#06281a', '#ffd0b8', 'pop', 'ピザ', 'PIZZA'],
    ['スナック 愛', '#3a0830', '#ffc4e4', 'mincho', 'スナック'],
    ['仕立て屋', '#e9e4d4', '#1a2a48', 'mincho', '仕立て'],
    ['酒の大野', '#f0e6cc', '#7a1408', 'brush', '酒'],
  ];
  // the yakisoba and cheese roll place. Drawn from scratch, with a made-up name; how it looked in 2002 is a guess
  const u0 = (side) => side * 6.6,
    diner = (s, u, f) => {
      const brick = [0.17, 0.035, 0.035],
        alu = [0.42, 0.44, 0.44],
        wall = [0.52, 0.42, 0.28];
      put(s, u, f, (q) => {
        q.box(0, 4.75, -4.6, 8.8, 3.1, 9, [0.2, 0.19, 0.17]);
        q.box(0, 3.35, 0.35, 8.8, 0.22, 1.5, [0.25, 0.24, 0.22]);
        q.box(0, 1.6, -5.8, 8.8, 3.2, 6.4, [0.2, 0.19, 0.17]);
        for (const x of [-2.6, 1.8]) {
          q.box(x, 5.1, -0.06, 2.2, 1.3, 0.08, [0.03, 0.035, 0.05]);
          q.box(x, 5.1, -0.02, 0.07, 1.3, 0.08, alu);
        }
        // brick with a window in it, tall tiles around a sliding door
        const face = (x0, x1, y0, y1, t) => {
          const tw = t ? 0.145 : 0.3,
            th = t ? 0.62 : 0.1;
          q.box(
            (x0 + x1) / 2,
            (y0 + y1) / 2,
            -0.12,
            x1 - x0,
            y1 - y0,
            0.16,
            t ? [0.16, 0.13, 0.09] : [0.09, 0.03, 0.03],
          );
          let c = 0;
          for (let x = x0; x < x1 - 0.01; x += tw, c++)
            for (let y = y0 - (t ? ((c * 0.37) % 1) * th : 0), n = 0; y < y1; y += th, n++) {
              const a = Math.max(y, y0),
                e = Math.min(y + th, y1),
                o = t ? 0 : (n % 2) * 0.15,
                xa = Math.max(x0, x + o),
                xb = Math.min(x1, x + o + tw);
              if (e - a < 0.03 || xb - xa < 0.03) continue;
              const v = 0.8 + R() * 0.4;
              q.quad(
                [xa + 0.01, a + 0.01, -0.03],
                [xb - 0.01, a + 0.01, -0.03],
                [xb - 0.01, e - 0.01, -0.03],
                [xa + 0.01, e - 0.01, -0.03],
                (t ? (R() < 0.35 ? [0.5, 0.22, 0.07] : [0.52, 0.33, 0.14]) : brick).map((m) => m * v),
              );
            }
        };
        face(-4.4, -0.9, 0, 0.95);
        face(-4.4, -4.0, 0.95, 2.35);
        face(-1.5, -0.9, 0.95, 2.35);
        face(-4.4, -0.9, 2.35, 3.2);
        face(-0.9, -0.3, 0, 2.5, 1);
        face(2.5, 3.6, 0, 2.5, 1);
        face(-0.9, 3.6, 2.4, 3.2, 1);
        face(3.6, 4.4, 0, 3.2);
        for (const [x0, x1, y0, y1, n] of [
          [-4.0, -1.5, 0.95, 2.35, 3],
          [-0.3, 2.5, 0.05, 2.4, 2],
        ]) {
          for (const y of [y0, y1]) q.box((x0 + x1) / 2, y, -0.02, x1 - x0, 0.08, 0.14, alu);
          for (let i = 0; i <= n; i++) q.box(x0 + ((x1 - x0) * i) / n, (y0 + y1) / 2, -0.02, 0.08, y1 - y0, 0.14, alu);
        }
        // inside: pine walls, a counter, the kitchen behind a window, hanging lamps
        q.box(0, 1.6, -2.55, 8.6, 3.2, 0.06, wall, 0.55);
        q.box(0, 0.02, -1.3, 8.6, 0.04, 2.5, [0.35, 0.16, 0.09], 0.3);
        q.box(0, 3.18, -1.3, 8.6, 0.04, 2.5, wall, 0.3);
        for (let i = 0; i < 22; i++) q.box(-4.2 + i * 0.4, 1.6, -2.51, 0.02, 3.2, 0.02, [0.24, 0.17, 0.1], 0.4);
        q.box(1.2, 0.55, -2.0, 2.6, 1.1, 0.7, [0.42, 0.4, 0.36], 0.4);
        q.box(1.2, 1.12, -2.0, 2.7, 0.06, 0.8, [0.6, 0.58, 0.5], 0.5);
        q.box(1.4, 1.75, -2.49, 1.7, 0.85, 0.04, [0.75, 0.85, 0.85], 1.0);
        q.box(1.4, 1.75, -2.45, 0.06, 0.9, 0.04, alu, 0.4);
        q.box(1.8, 1.65, -2.44, 0.34, 0.6, 0.03, [0.15, 0.17, 0.3], 0.4);
        q.add(
          new THREE.SphereGeometry(0.13, 8, 6),
          new THREE.Matrix4().setPosition(1.8, 2.05, -2.42),
          [0.5, 0.35, 0.26],
          0.5,
        );
        q.box(0.05, 1.1, -2.4, 0.8, 2.1, 0.08, [0.34, 0.17, 0.08], 0.5);
        for (let i = 0; i < 12; i++)
          q.box(
            -3.8 + (i % 4) * 0.62,
            1.35 + Math.floor(i / 4) * 0.36,
            -2.47,
            0.5,
            0.24,
            0.02,
            [
              [0.7, 0.7, 0.65],
              [0.2, 0.35, 0.6],
              [0.65, 0.5, 0.15],
              [0.55, 0.15, 0.12],
            ][(i * 5) % 4],
            0.45,
          );
        for (const [x, y] of [
          [0.75, 2.5],
          [1.25, 2.4],
          [-2.8, 2.45],
        ]) {
          q.add(
            new THREE.SphereGeometry(0.13, 10, 8),
            new THREE.Matrix4().makeScale(1, 0.85, 1).setPosition(x, y, -1.2),
            [1, 0.88, 0.62],
            4,
          );
          q.beam([x, y, -1.2], [x, 3.2, -1.2], 0.015, [0.05, 0.05, 0.05]);
        }
        for (const x of [-3.3, -2.2]) {
          q.add(
            new THREE.SphereGeometry(0.12, 8, 6),
            new THREE.Matrix4().setPosition(x, 1.32, -1.3),
            [0.05, 0.04, 0.035],
            0.3,
          );
          q.box(x, 0.98, -1.3, 0.42, 0.5, 0.26, [0.12, 0.15, 0.25], 0.3);
        }
        q.box(1.1, 0.03, 0.55, 1.6, 0.05, 0.8, [0.35, 0.1, 0.06]);
      });
      const T = canvasTex(1024, 230, (c, w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#ffb01e');
        g.addColorStop(1, '#f07a10');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
        c.strokeStyle = '#ffe9b0aa';
        c.lineWidth = 2;
        for (let i = 0; i < 26; i++) {
          let x = R() * w,
            y = R() * h;
          c.beginPath();
          c.moveTo(x, y);
          for (let j = 0; j < 4; j++) {
            x += (R() - 0.5) * 130;
            y += (R() - 0.5) * 80;
            c.lineTo(x, y);
          }
          c.stroke();
        }
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.lineJoin = 'round';
        c.font = `900 40px ${JP}`;
        c.fillStyle = '#fff6e0';
        c.fillText('ほしや  HOSHIYA  焼きそば', w / 2, 40);
        c.font = '900 116px Rockwell, "Roboto Slab", "Courier New", serif';
        c.lineWidth = 20;
        c.strokeStyle = '#6d2412';
        c.strokeText('Cheese Rolls', w / 2 + 5, 146, w - 70);
        c.fillStyle = '#19a3b4';
        c.lineWidth = 5;
        c.strokeStyle = '#8fe4ea';
        c.fillText('Cheese Rolls', w / 2, 140, w - 70);
        c.strokeText('Cheese Rolls', w / 2, 140, w - 70);
        c.strokeStyle = '#2a1c14';
        c.lineWidth = 12;
        c.strokeRect(0, 0, w, h);
      });
      sign(T, s + 0.9, u, 2.86, 5.2, 1.16, f, 1.7, 0.22);
      sign(board('焼きそば', '', '#ffe9b0', '#7a1408', 128, 420, 'brush'), s + 4.3, u + 0.7, 4.7, 0.95, 3.0, 0, 1.5);
      light(s + 1, u + 1.7, 1.7, [2.6, 1.7, 0.85], 3.4, 0);
      {
        const a = at(s + 0.9, u + 0.6);
        G.push({ p: [a.x, 2.9, a.z], c: [0.3, 0.15, 0.03], s: 11 });
      }
    };
  let SOBA = 0,
    k = 0;
  const WP = [],
    WU = [];
  for (const side of [-1, 1])
    for (let s = side < 0 ? 40 : 14; s < 318;) {
      const w = 7 + R() * 5,
        h = 4 + Math.floor(R() * 3) * 2.8,
        mid = s + w / 2,
        col = [
          [0.2, 0.19, 0.17],
          [0.15, 0.13, 0.12],
          [0.24, 0.22, 0.2],
          [0.12, 0.14, 0.17],
        ][k % 4],
        fc = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      if (side > 0 && mid > 118 && mid < 190) {
        s = 192;
        continue;
      }
      const soba = false;
      if (side < 0 && s > 258 && !SOBA) {
        SOBA = s + 4.5;
        diner(SOBA, u0(side), fc);
        s += 9;
        continue;
      }
      const [jp, bg, fg, st, vert, en = ''] = soba
          ? ['焼きそば', '#7a1408', '#ffe9b0', 'brush', '焼きそば']
          : SH[k % 12],
        open = soba || R() < 0.72,
        u = side * 6.6,
        fcol = new THREE.Color(fg);
      put(mid, u, fc, (q) => {
        q.box(0, h / 2, -4.6, w - 0.3, h, 9, col);
        q.box(0, h + 0.15, -4.6, w - 0.1, 0.3, 9.2, [0.07, 0.07, 0.075]);
        if (open) {
          const spare = new Batch();
          for (const e of [-1, 1]) q.box(e * (w / 2 - 0.78), 1.25, 0, 0.1, 2.2, 0.1, wood);
          q.box(0, 2.33, 0, w - 1.5, 0.08, 0.1, wood);
          for (let j = 0; j < 6; j++) {
            const px = (R() - 0.5) * (w - 2.4),
              pc = [
                [0.5, 0.1, 0.08],
                [0.1, 0.2, 0.45],
                [0.6, 0.5, 0.2],
                [0.55, 0.52, 0.46],
                [0.08, 0.3, 0.18],
              ][Math.floor(R() * 5)];
            spare.box(px, 1.0 + R() * 0.8, 0.0, 0.35 + R() * 0.3, 0.5 + R() * 0.2, 0.03, pc, 0.15);
          }
          for (let j = 0; j < 2; j++)
            if (R() < 0.7) {
              const px = (R() - 0.5) * (w - 3);
            }
          q.box(0, 0.38, 0, w - 1.6, 0.5, 0.06, [0.07, 0.045, 0.03]);
          if (k % 3 === 0)
            for (let j = 0; j < 4; j++) {
              q.quad(
                [-1.4 + j * 0.72, 1.75, 0.06],
                [-0.74 + j * 0.72, 1.75, 0.06],
                [-0.74 + j * 0.72, 2.35, 0.06],
                [-1.4 + j * 0.72, 2.35, 0.06],
                [0.16, 0.05, 0.05],
                0.4,
              );
              q.add(
                new THREE.SphereGeometry(0.2, 8, 6),
                new THREE.Matrix4().makeScale(1, 1.25, 1).setPosition(-1.5 + j * 1.0, 2.55, 0.35),
                [1, 0.16, 0.07],
                1.5,
              );
            }
        } else for (let j = 0; j < 9; j++) q.box(0, 0.25 + j * 0.27, -0.03, w - 1.4, 0.2, 0.06, [0.17, 0.18, 0.19]);
        q.quad(
          [-w / 2 + 0.3, 2.65, 0.75],
          [w / 2 - 0.3, 2.65, 0.75],
          [w / 2 - 0.3, 3.0, -0.05],
          [-w / 2 + 0.3, 3.0, -0.05],
          [0.16, 0.05, 0.05],
        );
        for (let f = 1; f * 2.8 + 1 < h - 0.8; f++)
          for (let j = 0; j < Math.floor(w / 2.4); j++)
            q.box(
              -w / 2 + 1.5 + j * 2.4,
              f * 2.8 + 1.7,
              -0.05,
              1.4,
              1.1,
              0.06,
              R() < 0.4 ? [1, 0.8, 0.5] : [0.03, 0.035, 0.05],
              R() < 0.4 ? 0.55 : 0,
            );
        q.box(w / 2 - 0.6, 3.6, 0.2, 0.8, 0.6, 0.35, [0.3, 0.3, 0.29]);
      });
      if (open) {
        const a = at(mid, u),
          t = a.h - fc,
          cs = Math.cos(t),
          sn = Math.sin(t),
          K = [0, 2, 0, 2, 0, 3, 1, 3, 3, 0, 2, 1][k % 12],
          X = (d, o) => [a.x + cs * d - sn * o, a.z + sn * d + cs * o];
        const V = [
          [-1, 0.62, 0, 0.68],
          [1, 0.62, 1, 0.68],
          [1, 2.3, 1, 1],
          [-1, 2.3, 0, 1],
        ].map(([d, y, U, W]) => {
          const p = X((d * (w - 1.6)) / 2, 0.02);
          return [p[0], y, p[1], (K + U) / 4, 1 - (((1 - W) / 0.32) * 0.86) / 3];
        });
        for (const n of [0, 1, 2, 0, 2, 3]) {
          WP.push(V[n][0], V[n][1], V[n][2]);
          WU.push(V[n][3], V[n][4]);
        }
      }
      if (soba) {
        sign(
          board('焼きそば・チーズロール', '', '#ffe9b0', '#7a1408', 640, 150, 'brush'),
          mid,
          u,
          2.35,
          3.6,
          0.72,
          fc,
          1.6,
          0.8,
        );
        sign(
          board('焼きそば', '', bg, fg, 128, 420, 'brush'),
          mid + w / 2 - 0.4,
          u - side * 0.7,
          4.7,
          0.95,
          3.0,
          0,
          1.7,
        );
        light(mid, u - side * 1.8, 1.8, [2.4, 1.5, 0.7], 3.6, 0);
      }
      if (open) {
        sign(board(jp, en, bg, fg, 640, 160, st), mid, u, 3.45, Math.min(w - 1.2, 5.2), 1.3, fc, 1.5, 0.12);
        if (k % 2)
          sign(board(vert, '', bg, fg, 128, 420, st), mid + w / 2 - 0.4, u - side * 0.7, 4.7, 0.95, 3.0, 0, 1.5);
        light(mid, u - side * 1.4, 2.6, [fcol.r * 0.8 + 0.5, fcol.g * 0.5 + 0.3, fcol.b * 0.5 + 0.12], 3.4, 0);
        {
          const a = at(mid, u - side * 0.5);
          G.push({ p: [a.x, 3.4, a.z], c: [fcol.r * 0.22, fcol.g * 0.22, fcol.b * 0.22], s: 11 });
        }
      }
      s += w;
      k++;
    }
  {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(WP, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(WU, 2));
    const m = new THREE.Mesh(g, signMat(windows(), 0.95));
    m.material.side = THREE.DoubleSide;
    m.frustumCulled = false;
    scene.add(m);
  }
  // the gate itself: booth, canopy, fence
  put(154, 13, -Math.PI / 2, (q) => {
    q.box(0, 5.0, 0, 30, 0.5, 8, [0.34, 0.34, 0.33]);
    for (const x of [-13, -4, 5, 13]) q.box(x, 2.5, 0, 0.5, 5, 0.5, conc);
    for (const x of [-4, 5]) {
      q.box(x, 1.5, 0, 2, 3, 3.4, [0.3, 0.31, 0.32]);
      q.box(x, 1.9, 1.72, 1.6, 1.1, 0.05, [0.85, 1, 0.95], 1.6);
    }
    for (let i = 0; i < 8; i++)
      q.box(-9.5 + i * 0.5, 1.0, 3.2, 0.5, 0.14, 0.1, i % 2 ? [0.6, 0.05, 0.04] : [0.65, 0.65, 0.62], 0.25);
  });
  sign(board('正門', 'MAIN GATE', '#123a6a', '#ffffff'), 154, 8.9, 5.9, 8, 2.4, -Math.PI / 2, 1.0);
  for (const s of [142, 154, 166]) light(s, 12, 4.6, [1.7, 1.95, 1.8], 6, 5, 0.6);
  for (let s = 118; s < 190; s += 3)
    if (s < 138 || s > 170)
      put(s, 7, 0, (q) => {
        q.box(0, 1.4, 0, 0.07, 2.8, 0.07, steel);
        for (let j = 0; j < 6; j++) q.box(0, 0.4 + j * 0.42, 1.5, 0.02, 0.02, 3, steel);
        q.beam([0, 2.8, 0], [0.35, 3.1, 0], 0.05, steel);
      });

  // houses past the shops
  const house = (s, u, f) => {
    const w = 7 + R() * 4,
      d = 7 + R() * 3,
      two = R() < 0.6,
      h = two ? 5.4 : 3.0,
      lit = R();
    const col = [
        [0.22, 0.2, 0.17],
        [0.17, 0.17, 0.18],
        [0.24, 0.22, 0.19],
      ][Math.floor(R() * 3)],
      tile = [
        [0.05, 0.055, 0.075],
        [0.09, 0.045, 0.035],
        [0.05, 0.07, 0.06],
      ][Math.floor(R() * 3)];
    put(s, u, f, (q) => {
      q.box(0, h / 2, 0, w, h, d, col);
      const e = 0.7;
      q.quad(
        [-w / 2 - e, h - 0.1, d / 2 + e],
        [w / 2 + e, h - 0.1, d / 2 + e],
        [w / 2 + e, h + 1.9, 0],
        [-w / 2 - e, h + 1.9, 0],
        tile,
      );
      q.quad(
        [w / 2 + e, h - 0.1, -d / 2 - e],
        [-w / 2 - e, h - 0.1, -d / 2 - e],
        [-w / 2 - e, h + 1.9, 0],
        [w / 2 + e, h + 1.9, 0],
        tile,
      );
      for (const x of [-1, 1]) q.tri([(x * w) / 2, h, d / 2], [(x * w) / 2, h, -d / 2], [(x * w) / 2, h + 1.7, 0], col);
      for (const [x, y, on] of [
        [-w / 4, 1.5, lit < 0.5],
        [w / 4, 1.5, lit > 0.7],
        ...(two
          ? [
              [-w / 4, 4.1, lit > 0.6],
              [w / 4, 4.1, lit < 0.25],
            ]
          : []),
      ]) {
        q.box(x, y, d / 2 + 0.02, 1.8, 1.2, 0.06, on ? [1, 0.74, 0.42] : [0.025, 0.03, 0.04], on ? 0.8 : 0);
        q.box(x, y, d / 2 + 0.07, 0.06, 1.2, 0.04, [0.2, 0.2, 0.2]);
      }
      q.box(0, 0.6, d / 2 + 2.6, w + 1, 1.2, 0.15, [0.17, 0.165, 0.155]);
      q.box(0, 1.23, d / 2 + 2.6, w + 1.04, 0.07, 0.24, [0.24, 0.235, 0.22]);
      trim(q, {
        w,
        d,
        y: h - 0.08,
        rise: 1.98,
        e: 0.7,
        tile,
        col,
        jp: 1,
        win: [
          [-w / 4, 1.5, 1.8, 1.2, lit < 0.5],
          [w / 4, 1.5, 1.8, 1.2, lit > 0.7],
          ...(two
            ? [
                [-w / 4, 4.1, 1.8, 1.2, lit > 0.6],
                [w / 4, 4.1, 1.8, 1.2, lit < 0.25],
              ]
            : []),
        ],
      });
    });
    if (lit < 0.5) light(s, u - Math.sign(u) * (d / 2 + 1.2), 1.7, [0.75, 0.48, 0.24], 2.6, 0);
  };
  // most of them look like the ones on base: one floor, low roof, a carport, a bit of lawn, no wall
  const ranch = (s, u, f, mine) => {
    const w = 11 + R() * 2,
      d = 7,
      h = 2.7,
      on = R() < 0.45,
      col = [
        [0.38, 0.37, 0.33],
        [0.3, 0.33, 0.34],
        [0.36, 0.31, 0.24],
        [0.33, 0.35, 0.29],
      ][Math.floor(R() * 4)],
      tile = [
        [0.07, 0.07, 0.075],
        [0.1, 0.07, 0.055],
      ][Math.floor(R() * 2)],
      wd = [0.42, 0.42, 0.4];
    put(s, u, f, (q) => {
      q.box(0, h / 2 + 0.2, 0, w, h, d, col);
      for (let k = 0; k < 6; k++)
        q.box(
          0,
          0.55 + k * 0.4,
          d / 2 + 0.01,
          w,
          0.03,
          0.02,
          col.map((c) => c * 0.75),
        );
      const e = 0.6,
        y = h + 0.2;
      q.quad(
        [-w / 2 - e, y - 0.05, d / 2 + e],
        [w / 2 + e, y - 0.05, d / 2 + e],
        [w / 2 + e, y + 1.15, 0],
        [-w / 2 - e, y + 1.15, 0],
        tile,
      );
      q.quad(
        [w / 2 + e, y - 0.05, -d / 2 - e],
        [-w / 2 - e, y - 0.05, -d / 2 - e],
        [-w / 2 - e, y + 1.15, 0],
        [w / 2 + e, y + 1.15, 0],
        tile,
      );
      for (const x of [-1, 1])
        q.tri([(x * w) / 2, y, d / 2], [(x * w) / 2, y, -d / 2], [(x * w) / 2, y + 1.05, 0], col);
      q.box(-w / 4, 1.65, d / 2 + 0.03, 2.8, 1.35, 0.06, on ? [1, 0.76, 0.46] : [0.025, 0.03, 0.04], on ? 0.8 : 0);
      for (const x of [-1.45, 0, 1.45]) q.box(-w / 4 + x, 1.65, d / 2 + 0.08, 0.08, 1.45, 0.05, wd);
      q.box(1.2, 1.3, d / 2 + 0.03, 0.95, 2.1, 0.06, [0.16, 0.05, 0.04]);
      q.box(1.2, 0.12, d / 2 + 0.6, 1.6, 0.24, 1.2, conc);
      q.box(2.0, 2.05, d / 2 + 0.1, 0.12, 0.2, 0.12, [1, 0.8, 0.5], on || mine ? 3 : 0);
      q.box(w / 4 + 0.9, 1.75, d / 2 + 0.03, 1.5, 1.0, 0.06, [0.025, 0.03, 0.04]);
      q.box(w / 2 + 1.9, 2.55, 0.4, 3.8, 0.14, 6.4, tile);
      for (const z of [-2.6, 3.4]) q.box(w / 2 + 3.6, 1.25, z, 0.12, 2.5, 0.12, wd);
      q.box(w / 2 + 1.9, 0.03, 3.6, 3.2, 0.03, 7, [0.24, 0.235, 0.22]);
      q.box(-w / 2 + 1, 0.5, d / 2 + 3.3, 0.08, 1.0, 0.08, wd);
      q.box(-w / 2 + 1, 1.05, d / 2 + 3.3, 0.22, 0.22, 0.45, [0.4, 0.4, 0.4]);
      trim(q, {
        w,
        d,
        y: h + 0.16,
        rise: 1.21,
        e: 0.6,
        tile,
        col,
        door: 1.2,
        bush: 5,
        win: [
          [-w / 4, 1.65, 2.8, 1.35, on],
          [w / 4 + 0.9, 1.75, 1.5, 1.0, 0],
        ],
      });
    });
    if (on || mine) light(s, u - Math.sign(u) * (d / 2 + 1.0), 2.0, [0.95, 0.66, 0.36], 2.8, 0);
  };
  for (let s = 345; s < 640; s += 17.5)
    for (const v of [-1, 1]) {
      const f = v < 0 ? Math.PI / 2 : -Math.PI / 2,
        black = v < 0 && s === 467.5;
      if (black) ranch(s, -14.5, f, 1);
      else if (R() < 0.72) ranch(s + R() * 2, v * 14.5, f);
      else house(s + R() * 3, v * 13.5, f);
    }
  // the white poles down both sides of the main street. How they really looked is a guess
  for (let s = 22, i = 0; s < 640; s += 18, i++)
    for (const v of [-1, 1]) {
      if (v > 0 && s > 118 && s < 192) continue;
      const u = v * 3.95,
        wh = [0.62, 0.62, 0.6];
      put(s, u, v < 0 ? Math.PI / 2 : -Math.PI / 2, (q) => {
        q.add(new THREE.CylinderGeometry(0.07, 0.1, 5.2, 8), new THREE.Matrix4().setPosition(0, 2.6, 0), wh, 0.05);
        q.add(new THREE.CylinderGeometry(0.17, 0.2, 0.5, 8), new THREE.Matrix4().setPosition(0, 0.35, 0), wh, 0.05);
        q.box(0, 5.15, 0.35, 0.07, 0.07, 1.0, wh, 0.05);
        q.box(0, 4.55, 0, 1.0, 0.05, 0.05, wh, 0.05);
        if (s < 330) q.box(0.32, 4.1, 0, 0.42, 0.8, 0.02, i % 2 ? [0.1, 0.16, 0.42] : [0.45, 0.07, 0.07], 0.1);
        q.add(new THREE.SphereGeometry(0.2, 10, 8), new THREE.Matrix4().setPosition(0, 5.0, 0.8), [1, 0.46, 0.03], 3.6);
      });
      if ((i + (v > 0 ? 1 : 0)) % 2) light(s, v * 3.1, 4.9, sodium(2.1), 4.6, 3.6, 0.5);
      else {
        const a = at(s, v * 3.1);
        G.push({ p: [a.x, 5.0, a.z], c: sodium(0.95), s: 3 });
      }
    }

  for (const [s, u] of [
    [905, 30],
    [1010, -34],
    [1330, 40],
    [1420, -28],
    [1660, 27],
    [1700, -40],
    [1735, 24],
  ])
    house(s, u, u < 0 ? Math.PI / 2 : -Math.PI / 2);

  // out past the shops the town thins into farms. [how far down the road, how far off it (+ is right), what]
  const FARMS = [
      [690, 17, 'shop'],
      [735, -19, 'house'],
      [772, 24, 'house'],
      [800, -30, 'shed'],
      [846, 18, 'house'],
      [884, -18, 'flats'],
      [948, -22, 'house'],
      [966, 19, 'shed'],
      [1060, 18, 'shop'],
      [1088, 34, 'house'],
      [1120, -20, 'house'],
      [1150, -38, 'house'],
      [1232, 22, 'house'],
      [1262, -17, 'shed'],
      [1286, -31, 'house'],
      [1372, -19, 'shop'],
      [1392, 24, 'house'],
      [1455, -33, 'house'],
      [1556, -21, 'house'],
      [1590, 18, 'shed'],
      [1618, -37, 'flats'],
      [1760, -18, 'house'],
      [1790, 20, 'house'],
      // along the coast only the hill side has room
      [1925, 17, 'house'],
      [1948, 22, 'shed'],
      [2120, 16, 'shop'],
      [2275, 18, 'house'],
      [2300, 24, 'house'],
      [2326, 17, 'house'],
      [2520, 19, 'shed'],
      [2650, 17, 'house'],
      [2682, 23, 'house'],
    ],
    R2 = rng(2002);
  for (const [s, u, kind] of FARMS) {
    const a = at(s, u),
      front = at(s, 0);
    building(b, R2, kind, a.x, s < Z.coast ? -0.45 : 0.35, a.z, front.x, front.z);
    light(s, u - Math.sign(u) * 6, 1.8, [0.7, 0.46, 0.24], 3, 0);
    if (kind === 'shop') {
      const m = at(s + 7, u - Math.sign(u) * 4);
      machine(b, m.x, s < Z.coast ? -0.45 : 0.3, m.z, front.x, front.z);
      G.push({ p: [m.x, 1.3, m.z], c: [0.3, 0.36, 0.44], s: 7 });
    }
  }
  // trees keep off the doorsteps
  const roomy = (s, u) => !FARMS.some(([fs, fu]) => Math.abs(fs - s) < 11 && Math.abs(fu - u) < 10);

  // drink machines
  const VT = [vendTex('#b81f24'), vendTex('#e9e9ec'), vendTex('#1f4fa8')];
  const vend = (s, u, f, n) => {
    for (let i = 0; i < n; i++) {
      const a = at(s, u),
        o = (i - (n - 1) / 2) * 1.12,
        x = a.x + Math.cos(a.h - f) * o,
        z = a.z + Math.sin(a.h - f) * o;
      b.turn(x, 0, z, a.h - f, (q) =>
        q.box(
          0,
          0.95,
          -0.4,
          1.02,
          1.9,
          0.74,
          [
            [0.45, 0.05, 0.05],
            [0.5, 0.5, 0.5],
            [0.05, 0.12, 0.4],
          ][i % 3],
        ),
      );
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 1.8), signMat(VT[i % 3], 1.9));
      m.position.set(x - Math.sin(a.h - f) * 0.02, 0.96, z + Math.cos(a.h - f) * 0.02);
      m.rotation.y = -(a.h - f);
      scene.add(m);
    }
    const v = Math.sign(u);
    light(s, u - v * 0.9, 1.4, [1.7, 2.0, 2.3], 3.6, 0);
    const a = at(s, u - v * 0.3);
    G.push({ p: [a.x, 1.3, a.z], c: [0.3, 0.36, 0.44], s: 10 });
  };
  vend(233, -6.2, Math.PI / 2, 2);
  vend(420, 6.2, -Math.PI / 2, 1);
  vend(Z.vend, -6.0, Math.PI / 2 - 0.35, 4);
  put(Z.vend, -6.4, Math.PI / 2 - 0.35, (q) => {
    q.box(0, 0.02, 0.5, 6.4, 0.1, 3.4, conc);
    q.quad([-2.9, 2.35, 0.9], [2.9, 2.35, 0.9], [2.9, 2.7, -1], [-2.9, 2.7, -1], [0.2, 0.21, 0.22]);
    for (const x of [-2.7, 2.7]) q.box(x, 1.2, -0.9, 0.09, 2.5, 0.09, steel);
    q.box(3.4, 0.45, 0.4, 0.55, 0.9, 0.55, [0.08, 0.2, 0.32]);
    q.box(-3.7, 0.25, 0.8, 1.3, 0.5, 0.5, [0.15, 0.3, 0.4]);
  });

  // the railway crossing
  const X = Z.cross;
  put(X, 0, 0, (q) => {
    for (const z of [-0.55, 0.55]) q.box(0, 0.03, z, 160, 0.1, 0.08, [0.4, 0.38, 0.36]);
    q.box(0, 0.0, 0, 160, 0.03, 2.6, [0.1, 0.095, 0.09]);
    for (const [x, z] of [
      [-4.1, 3.4],
      [4.1, -3.4],
    ]) {
      for (let j = 0; j < 9; j++)
        q.box(x, 0.2 + j * 0.4, z, 0.16, 0.4, 0.16, j % 2 ? [0.03, 0.03, 0.03] : [0.75, 0.55, 0.03], 0.12);
      for (const e of [-1, 1]) q.beam([x - 0.7 * e, 3.5, z], [x + 0.7 * e, 4.2, z], 0.2, [0.75, 0.55, 0.03], 0.15);
      q.box(x, 2.75, z, 1.1, 0.12, 0.12, [0.05, 0.05, 0.05]);
      for (const e of [-0.42, 0.42])
        q.add(
          new THREE.CylinderGeometry(0.24, 0.24, 0.08, 14),
          new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(x + e, 2.75, z + 0.05),
          [0.04, 0.03, 0.03],
        );
    }
  });
  const cg = [[], []];
  for (const [u, d] of [
    [-4.1, 3.5],
    [4.1, -3.3],
  ])
    [-0.42, 0.42].forEach((e, i) => {
      const a = at(X - d, u + e);
      cg[i].push({ p: [a.x, 2.75, a.z], c: [2.6, 0.1, 0.05], s: 2.6 });
    });
  const blink = cg.map((g) => glows(g));
  scene.add(...blink);
  const arms = [
    [-4.1, 2.6, 1],
    [4.1, -2.6, -1],
  ].map(([u, d, dir]) => {
    const q = new Batch();
    for (let i = 0; i < 8; i++)
      q.box(dir * (0.35 + i * 0.45), 0, 0, 0.45, 0.09, 0.09, i % 2 ? [0.03, 0.03, 0.03] : [0.8, 0.6, 0.04], 0.25);
    const m = q.mesh(litMat()),
      a = at(X - d, u);
    m.position.set(a.x, 1.0, a.z);
    m.rotation.order = 'YXZ';
    m.rotation.y = -a.h;
    m.userData.dir = dir;
    scene.add(m);
    return m;
  });
  const train = new THREE.Group();
  {
    const q = new Batch(),
      lamps = [];
    for (let c = 0; c < 2; c++) {
      const x = c * 18.6;
      q.box(x, 2.3, 0, 18, 2.6, 2.7, [0.42, 0.39, 0.3], 0.05);
      q.box(x, 1.45, 0, 18.04, 0.55, 2.74, [0.09, 0.24, 0.13], 0.05);
      q.box(x, 3.72, 0, 17.6, 0.3, 2.3, [0.15, 0.15, 0.15]);
      q.box(x, 0.65, 0, 16, 0.6, 2.2, [0.03, 0.03, 0.03]);
      for (const z of [-1.38, 1.38])
        for (let i = 0; i < 9; i++)
          q.box(
            x - 7.6 + i * 1.9,
            2.75,
            z,
            i % 4 === 1 ? 0.8 : 1.45,
            i % 4 === 1 ? 1.4 : 0.95,
            0.05,
            [1, 0.88, 0.66],
            0.8,
          );
      lamps.push({ p: [x, 2.6, 1.5], c: [0.4, 0.35, 0.25], s: 9 });
    }
    q.box(-9.05, 2.8, 0, 0.05, 0.9, 2.2, [0.6, 0.7, 0.7], 0.6);
    for (const z of [-0.8, 0.8])
      lamps.push({ p: [-9.2, 1.4, z], c: [2.4, 2.2, 1.7], s: 4 }, { p: [27.8, 1.4, z], c: [1.6, 0.08, 0.05], s: 1.6 });
    train.add(q.mesh(litMat()), glows(lamps));
    const a = at(X);
    train.rotation.y = -a.h;
    train.userData.a = a;
    train.visible = false;
    scene.add(train);
  }

  // shrine gate and pines in the fields
  put(Z.torii, 9.5, -Math.PI / 2, (q) => {
    const red = [0.44, 0.06, 0.025];
    for (const x of [-1.9, 1.9]) {
      q.add(new THREE.CylinderGeometry(0.17, 0.2, 4.6, 12), new THREE.Matrix4().setPosition(x, 2.1, 0), red);
      q.add(
        new THREE.CylinderGeometry(0.26, 0.26, 0.5, 12),
        new THREE.Matrix4().setPosition(x, 0.0, 0),
        [0.02, 0.02, 0.02],
      );
    }
    q.box(0, 3.5, 0, 4.7, 0.26, 0.2, red);
    q.beam([-2.9, 4.62, 0], [0, 4.42, 0], 0.3, red);
    q.beam([0, 4.42, 0], [2.9, 4.62, 0], 0.3, red);
    q.beam([-3.05, 4.84, 0], [0, 4.64, 0], 0.2, [0.02, 0.02, 0.022]);
    q.beam([0, 4.64, 0], [3.05, 4.84, 0], 0.2, [0.02, 0.02, 0.022]);
    q.box(0, 3.98, 0.1, 0.5, 0.7, 0.1, [0.05, 0.05, 0.05]);
    for (const x of [-2.7, 2.7]) {
      q.box(x, 0.4, 1.4, 0.5, 1.3, 0.5, conc);
      q.box(x, 1.25, 1.4, 0.46, 0.42, 0.46, [1, 0.66, 0.3], 1.3);
      q.box(x, 1.6, 1.4, 0.85, 0.16, 0.85, conc);
    }
    for (let j = 0; j < 9; j++) q.box(0, -0.25 + j * 0.13, -2 - j * 0.6, 2.8, 0.2, 0.7, conc);
  });
  for (const v of [-2.7, 2.7]) light(Z.torii + v, 8.1, 1.3, [1.1, 0.6, 0.25], 2.8, 2.4, 0.4);
  const pine = (s, u, h) => {
    const a = at(s, u),
      y = u < 0 && s > Z.coast ? -1 : 0;
    b.beam([a.x, y - 0.6, a.z], [a.x + h * 0.12, y + h * 0.8, a.z + h * 0.05], 0.3, [0.06, 0.045, 0.035]);
    for (let i = 0; i < 5; i++) {
      const r = h * (0.25 - i * 0.03);
      b.add(
        new THREE.ConeGeometry(r, h * 0.2, 7),
        new THREE.Matrix4()
          .makeRotationY(i * 1.3)
          .setPosition(
            a.x + h * 0.12 * (0.45 + i * 0.14) + (R() - 0.5) * r * 0.7,
            y + h * (0.46 + i * 0.13),
            a.z + (R() - 0.5) * r * 0.7,
          ),
        [0.022, 0.042, 0.024],
      );
    }
  };
  for (let i = 0; i < 16; i++) {
    const s = Z.torii - 12 + R() * 26,
      u = 13 + R() * 14,
      h = 8 + R() * 6;
    if (roomy(s, u)) pine(s, u, h);
  }
  for (let i = 0; i < 90; i++) {
    const s = Z.coast + 30 + R() * 900,
      u = 9 + R() * 30,
      h = 6 + R() * 6;
    if (roomy(s, u)) pine(s, u, h);
  }
  for (let i = 0; i < 14; i++) pine(Z.coast + R() * 60, -8 - R() * 5, 6 + R() * 5);

  // coast: guard rail, reflectors, squid boats burning on the horizon
  for (let s = Z.coast; s < Z.port - 10; s += 4) {
    const a = at(s, -3.9),
      e = at(s + 4, -3.9);
    for (const y of [0.55, 0.75]) b.beam([a.x, y, a.z], [e.x, y, e.z], 0.13, [0.52, 0.53, 0.52]);
    b.box(a.x, 0.4, a.z, 0.12, 0.8, 0.12, [0.45, 0.46, 0.46]);
    if (s % 12 === Z.coast % 12) G.push({ p: [a.x, 0.95, a.z], c: [0.9, 0.42, 0.08], s: 0.22 });
  }
  for (let s = 730; s < Z.port; s += 24)
    for (const u of [-3.6, 3.6])
      if (u > 0 || s < Z.coast) {
        const a = at(s, u);
        b.box(a.x, 0.4, a.z, 0.08, 0.9, 0.08, [0.6, 0.6, 0.58]);
        G.push({ p: [a.x, 0.75, a.z], c: u < 0 ? [0.7, 0.32, 0.06] : [0.5, 0.52, 0.5], s: 0.2 });
      }
  const CAPE = (() => {
      const p = at(Math.min(Z.port + 260, LEN), -430),
        a = at(LEN, -30),
        d = Math.hypot(p.x - a.x, p.z - a.z);
      return {
        w: [p.x, p.z],
        a: [a.x, a.z],
        x: (p.x - a.x) / d,
        z: (p.z - a.z) / d,
        at: d,
        len: d + 150,
        turn: -p.h + 0.5,
      };
    })(),
    clear = (x, z) => {
      const dx = x - CAPE.a[0],
        dz = z - CAPE.a[1],
        d = Math.max(0, Math.min(CAPE.len, dx * CAPE.x + dz * CAPE.z));
      return Math.hypot(dx - CAPE.x * d, dz - CAPE.z * d);
    };
  const boats = [];
  for (let i = 0; i < 17; i++) {
    const s = 1900 + i * 95 + R() * 50,
      a = at(Math.min(s, LEN), -380 - R() * 420),
      n = 5 + Math.floor(R() * 4);
    if (clear(a.x, a.z) < 520) continue;
    for (let j = 0; j < n; j++) {
      const c = R() < 0.25 ? [0.9, 1.9, 1.5] : [2.0, 2.2, 2.3];
      boats.push({ p: [a.x + (j - n / 2) * 3.4, 1.5 + (j % 2), a.z + (j - n / 2) * 2], c, s: 13 });
      boats.push({
        p: [a.x + (j - n / 2) * 3.4, -9 - (j % 3) * 5, a.z + (j - n / 2) * 2],
        c: c.map((v) => v * 0.1),
        s: 16,
      });
    }
    boats.push({ p: [a.x, 6, a.z], c: [0.22, 0.27, 0.29], s: 190 });
  }
  const boatPts = glows(boats, 0.0002);
  scene.add(boatPts);
  // the next town along the bay: a point of land with streets, windows and the wheel standing in the middle of it
  ferris(scene, CAPE.w[0], -2, CAPE.w[1], CAPE.turn, 0.9);
  {
    const town = [],
      O = [3.4, 1.6, 0.42],
      Y = -1.5,
      put = (d, back) => [CAPE.a[0] + CAPE.x * d - CAPE.z * back, CAPE.a[1] + CAPE.z * d + CAPE.x * back],
      W = [
        [2.9, 2.0, 1.0],
        [2.8, 2.4, 1.6],
        [1.6, 2.2, 2.5],
      ];
    for (let d = 0; d < CAPE.len; d += 13) {
      const [x, z] = put(d, -14);
      town.push({ p: [x, Y + 3, z], c: O, s: 10 }, { p: [x, Y - 7, z], c: O.map((v) => v * 0.16), s: 11 });
    }
    for (let i = 0; i < 110; i++) {
      const d = R() * CAPE.len,
        e = 6 + R() * 120,
        [x, z] = put(d, e),
        tall = Math.abs(d - CAPE.at) > 45 && R() < 0.35,
        w = 2 + Math.floor(R() * 4),
        h = tall ? 4 + Math.floor(R() * 6) : 1 + Math.floor(R() * 2),
        c = W[Math.floor(R() * 3)];
      for (let q = 0; q < w; q++)
        for (let k = 0; k < h; k++)
          if (R() < 0.62) town.push({ p: [x + CAPE.x * q * 3.4, Y + 3 + k * 3.6, z + CAPE.z * q * 3.4], c, s: 5 });
      if (tall && h > 7) town.push({ p: [x, Y + 5 + h * 3.6, z], c: [1.8, 0.12, 0.06], s: 4 });
    }
    for (let i = 0; i < 9; i++) {
      const [x, z] = put((CAPE.len * (i + 0.5)) / 9, 50);
      town.push({ p: [x, 14, z], c: [0.34, 0.21, 0.12], s: 190 });
    }
    scene.add(glows(town, 0.0002));
  }

  // port: warehouses, gate, light masts
  const wh = (s, u, w, d, h, f, n) => {
    put(s, u, f, (q) => {
      q.box(0, h / 2, -d / 2, w, h, d, [0.17, 0.185, 0.19]);
      q.quad([-w / 2, h, 0], [w / 2, h, 0], [w / 2, h + 2, -d / 2], [-w / 2, h + 2, -d / 2], [0.09, 0.095, 0.1]);
      for (let i = 0; i < w / 2; i++) q.box(-w / 2 + i * 2, h / 2, 0.05, 0.12, h, 0.1, [0.12, 0.13, 0.135]);
      for (const x of [-w / 4, w / 4]) {
        q.box(x, 2.3, 0.1, w / 4, 4.6, 0.12, [0.2, 0.13, 0.09]);
        q.box(x, 5.6, 0.3, 1.0, 0.2, 0.5, [1, 0.62, 0.25], 4);
      }
    });
    sign(board(n, '', '#d8d8d0', '#20262c', 256, 256), s, u, h - 2.2, 2.6, 2.6, f, 0.25, 0.14);
    light(s, u - Math.sign(u) * 1.4, 5.4, [1.6, 0.85, 0.32], 6.5, 4, 0.5);
  };
  wh(2835, 14, 40, 24, 9, -Math.PI / 2, '1');
  wh(2885, 14, 40, 24, 9, -Math.PI / 2, '2');
  wh(2935, 14, 40, 24, 9, -Math.PI / 2, '3');
  wh(2850, -13, 34, 14, 7, Math.PI / 2, '5');
  for (const s of [2800, 2900, 2990, 3070]) {
    const a = at(s, -9);
    b.box(a.x, 7, a.z, 0.3, 14, 0.3, steel);
    for (const e of [-0.6, 0, 0.6]) b.box(a.x + e, 14, a.z, 0.5, 0.35, 0.4, [1, 0.62, 0.25], 6);
    light(s, -9, 13.6, [4.2, 2.3, 0.9], 13, 10, 0.4);
  }
  const cc = [
    [0.3, 0.08, 0.06],
    [0.06, 0.13, 0.28],
    [0.3, 0.17, 0.05],
    [0.1, 0.22, 0.15],
  ];
  for (let i = 0; i < 24; i++)
    for (let v = 0, top = 1 + Math.floor(R() * 3); v < top; v++) {
      const a = at(2962 + Math.floor(i / 3) * 7 + (i > 11 ? 60 : 0), 13 + (i % 3) * 3);
      b.turn(a.x, 1.3 + v * 2.6, a.z, a.h, (q) => {
        q.box(0, 0, 0, 2.5, 2.55, 6, cc[(i + v) % 4]);
        for (let j = 0; j < 9; j++)
          q.box(
            1.27,
            0,
            -2.7 + j * 0.67,
            0.06,
            2.4,
            0.3,
            cc[(i + v) % 4].map((c) => c * 0.7),
          );
      });
    }
  put(Z.port, 0, 0, (q) => {
    for (const x of [-4.4, 4.4]) {
      q.box(x, 1.2, 0, 0.6, 2.4, 0.6, conc);
      q.box(x * 1.9, 0.9, 0, 7.6, 1.8, 0.2, [0.2, 0.2, 0.195]);
    }
  });
  for (let i = 0; i < 16; i++) {
    const a = at(2960 + i * 14, -23);
    b.add(
      new THREE.CylinderGeometry(0.28, 0.34, 0.6, 10),
      new THREE.Matrix4().setPosition(a.x, 0.3, a.z),
      [0.05, 0.05, 0.055],
    );
  }
  // a parked line of cars and onlookers waits here; ride2 adds them

  scene.add(rib.mesh(), b.mesh(litMat()), glows(G));

  // the jet: two hot dots and a lot of noise
  const jet = new THREE.Group();
  {
    const q = new Batch(),
      c = [0.1, 0.11, 0.12];
    q.box(0, 0, 0, 1.6, 1.5, 14, c, 0.1);
    q.quad([0, 0, -2], [-5, 0, 3], [-5, 0, 4.6], [0, 0, 4.6], c);
    q.quad([0, 0, -2], [5, 0, 3], [5, 0, 4.6], [0, 0, 4.6], c);
    q.quad([0, 0.6, 3], [0, 4, 6], [0, 4, 7.4], [0, 0.6, 7], c);
    jet.add(
      q.mesh(litMat()),
      glows(
        [
          { p: [0, 0, 8], c: [3.4, 1.5, 0.5], s: 12 },
          { p: [0, 0, 13], c: [1.0, 0.35, 0.4], s: 12 },
          { p: [-5, 0, 4], c: [2, 0.1, 0.1], s: 3, b: 1 },
          { p: [5, 0, 4], c: [0.1, 1.6, 0.4], s: 3, b: 1 },
        ],
        0.0006,
      ),
    );
    jet.visible = false;
    scene.add(jet);
  }

  return { soba: SOBA, lights: L, blink, arms, train, jet, light: picker(L) };
}
