// Shared by everything that is lit: the highway lamps are worked out in the shader, so light sweeps over
// the road, the cars and the inside of the bus together.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';
export { THREE };

export const TUNNEL = [-2450, -2950]; // the bus drives toward -z
export const uni = {
  uTime: { value: 0 },
  uFog: { value: new THREE.Color(0.03, 0.022, 0.03) },
  uH: { value: 480 },
  // Up north the road isn't lit by a row of lamps: uMode 1 uses the nearest few lights, headlights and thick fog instead.
  uMode: { value: 0 },
  uDens: { value: 0 },
  uAmb: { value: new THREE.Color(0.05, 0.045, 0.06) },
  uLP: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) },
  uLC: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) },
  uHP: { value: Array.from({ length: 4 }, () => new THREE.Vector3()) },
  uHD: { value: Array.from({ length: 4 }, () => new THREE.Vector3(0, 0, -1)) },
  uHC: { value: Array.from({ length: 4 }, () => new THREE.Vector3()) },
  // daylight at the tracks, and what the sky is doing: uSC is the sun's colour (black at night), uSD points at it
  uSC: { value: new THREE.Vector3() },
  uSD: { value: new THREE.Vector3(0.4, 0.8, 0.4).normalize() },
  uDamp: { value: 0 },
  uSnow: { value: 0 },
  uRefl: { value: 1 },
  uSlip: { value: 1 },
  // 1 with better graphics on: finer grain on surfaces, glints on paint
  uFine: { value: 0 },
  // the trees: 0 green, 1 cherry blossom, 2 autumn
  uLeaf: { value: 0 },
  // two roofs that keep the weather off: x0, x1, z0, z1
  uRoof: { value: [new THREE.Vector4(1, -1, 0, 0), new THREE.Vector4(1, -1, 0, 0)] },
};

export const LAMPS = /* glsl */ `
  uniform float uTime, uMode, uDens; uniform vec3 uFog, uAmb; uniform vec4 uLP[8]; uniform vec3 uLC[8]; uniform vec3 uHP[4]; uniform vec3 uHD[4]; uniform vec3 uHC[4]; uniform vec3 uSC, uSD; uniform float uDamp, uSnow, uFine; uniform vec4 uRoof[2];
  bool under(vec3 p){ for (int i = 0; i < 2; i++) { vec4 r = uRoof[i]; if (p.y < 3.2 && p.x > r.x && p.x < r.y && p.z > r.z && p.z < r.w) return true; } return false; }
  const vec3 SOD = vec3(1.0, 0.47, 0.13);
  float tun(float z){ if (uMode > 0.5) return 0.0; return (1.0 - smoothstep(-2454.0, -2446.0, z)) * smoothstep(-2954.0, -2946.0, z); }
  vec3 nearLight(vec3 p, vec3 n){
    vec3 c = vec3(0.0);
    for (int i = 0; i < 8; i++) { vec3 L = uLP[i].xyz - p; float d2 = dot(L, L), r = uLP[i].w; c += uLC[i] * (uLC[i].b < uLC[i].r * 0.1 ? 1.45 : 1.0) * max(dot(n, L) / sqrt(d2 + 0.01) * 0.75 + 0.25, 0.0) / (1.0 + d2 / (r * r) + d2 * d2 / (r * r * r * r * 4.0)); }
    for (int i = 0; i < 4; i++) { vec3 v = p - uHP[i]; float d = length(v) + 0.01; v /= d; float a = dot(v, uHD[i]);
      c += uHC[i] * (smoothstep(0.86, 0.99, a) + 0.35 * smoothstep(0.55, 0.95, a)) * max(dot(n, -v) * 0.65 + 0.35, 0.0) / (1.0 + d * d * 0.0022) * smoothstep(0.0, 1.5, d); }
    return c + uSC * max(dot(n, uSD) * 0.88 + 0.12, 0.0);
  }
  vec3 lampLight(vec3 p, vec3 n){
    if (uMode > 0.5) return nearLight(p, n);
    float t = tun(p.z); float s = 0.0;
    float k = floor(p.z / 40.0);
    for (int i = 0; i < 2; i++) {
      vec3 L = vec3(10.2, 9.0, (k + float(i)) * 40.0) - p; float d2 = dot(L, L);
      s += 190.0 * max(dot(n, L) / sqrt(d2) * 0.8 + 0.2, 0.0) / (20.0 + d2 * d2 * 0.01) * (1.0 - t);
    }
    k = floor(p.z / 8.0);
    for (int i = 0; i < 2; i++) for (int j = 0; j < 2; j++) {
      vec3 L = vec3(j == 0 ? 9.0 : -2.8, 5.3, (k + float(i)) * 8.0) - p; float d2 = dot(L, L);
      s += 30.0 * max(dot(n, L) / sqrt(d2) * 0.7 + 0.3, 0.0) / (7.0 + d2) * t;
    }
    return SOD * s;
  }
  // What a shiny surface sees: the glow of the sky and the lamps sliding by. b is how blurry.
  vec3 env(vec3 p, vec3 r, float b){
    if (uMode > 0.5) {
      vec3 c = mix(uFog * 1.5, uFog * 0.45, clamp(r.y * 1.4, 0.0, 1.0)) * (r.y > 0.0 ? 1.0 : 0.35);
      for (int i = 0; i < 8; i++) { vec3 L = uLP[i].xyz - p; float d = length(L); float k = max(dot(r, L / d), 0.0); c += uLC[i] * 2.2 / (1.0 + b) * exp(-(1.0 - k) * mix(700.0, 45.0, clamp(b / 6.0, 0.0, 1.0))) * exp(-d * uDens); }
      c += uSC * 5.0 / (1.0 + b) * exp(-(1.0 - max(dot(r, uSD), 0.0)) * mix(900.0, 40.0, clamp(b / 6.0, 0.0, 1.0)));
      return c;
    }
    float t = tun(p.z);
    vec3 c = mix(vec3(0.10, 0.055, 0.045), vec3(0.018, 0.016, 0.03), clamp(r.y * 2.0, 0.0, 1.0)) * (1.0 - t * 0.6);
    if (r.y > 0.02) {
      vec2 h = p.xz + r.xz * ((9.0 - p.y) / r.y);
      float dz = (fract(h.y / 40.0 + 0.5) - 0.5) * 40.0, dx = h.x - 10.2;
      c += SOD * 9.0 / (1.0 + b) * exp(-dx * dx / (0.8 + b) - dz * dz / (1.2 + b * 14.0)) * (1.0 - t);
      h = p.xz + r.xz * ((5.4 - p.y) / r.y);
      dz = (fract(h.y / 8.0 + 0.5) - 0.5) * 8.0; dx = min(abs(h.x - 9.0), abs(h.x + 2.8));
      c += SOD * 4.0 / (1.0 + b * 0.6) * exp(-dx * dx / (0.12 + b * 0.5) - dz * dz / (2.0 + b * 3.0)) * t;
    }
    return c;
  }
  // low sodium lamps on tarmac, seen at a slant: a long orange smear from each one toward you
  vec3 sheen(vec3 p, vec3 v){ vec3 c = vec3(0.0), r = reflect(-v, vec3(0.0, 1.0, 0.0));
    for (int i = 0; i < 8; i++) { if (uLC[i].b >= uLC[i].r * 0.1) continue; vec3 L = uLP[i].xyz - p; float d = length(L) + 0.01; L /= d;
      vec2 a = normalize(r.xz + vec2(1e-4)), b = normalize(L.xz + vec2(1e-4)); float side = max(dot(a, b), 0.0), up = r.y - L.y;
      c += uLC[i] * pow(side, 260.0) * exp(-up * up * 14.0) * 0.16 / (1.0 + d * d * 0.0012); }
    return c; }
  vec3 fog(vec3 c, float d, float k){ if (uMode > 0.5) k = max(uDens * clamp(k * 250.0, 0.12, 1.0), 0.0001); return mix(uFog, c, exp(-d * k)); }
`;

// Painted boxes and panels. aEmi above 0 makes a part glow.
// Surface texture for everything built out of plain colour: soft grain, picked by what the colour is meant to be.
const GRIT = /* glsl */ `
  float gh(vec2 p){ p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y * 7.13); }
  float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(gh(i), gh(i + vec2(1, 0)), f.x), mix(gh(i + vec2(0, 1)), gh(i + 1.0), f.x), f.y); }
  float grit(vec3 p, vec3 n, vec3 col, float d){
    vec3 a = abs(n); bool flat_ = a.y > 0.7;
    vec2 q = flat_ ? p.xz : vec2(a.x > a.z ? p.z : p.x, p.y);
    float near = 1.0 - smoothstep(14.0, 42.0, d), mid = 1.0 - smoothstep(60.0, 180.0, d);
    float speck = (gn(q * 11.0) - 0.5) * near * 0.7, patchy = (gn(q * 0.9) - 0.5) * mid;
    float hi = max(col.r, max(col.g, col.b)), lo = min(col.r, min(col.g, col.b));
    if (col.g > col.r * 1.12 && col.g > col.b * 1.35)     // leaves and grass
      return 1.0 + (gn(q * 5.0) - 0.5) * 0.45 * (1.0 - smoothstep(30.0, 110.0, d)) + patchy * 0.45 + (gn(q * 0.11) - 0.5) * 0.5;
    if (col.r > col.g * 1.18 && col.g > col.b * 1.12 && hi < 0.45)     // wood and earth: grain lying flat
      return 1.0 + (gn(vec2(q.x * 1.3, q.y * 17.0)) - 0.5) * 0.45 * near + patchy * 0.2
        + step(1.5, uFine) * ((gn(vec2(q.x * 3.0, q.y * 95.0 + gn(q * 2.0) * 9.0)) - 0.5) * 0.4 - 0.2 * (1.0 - smoothstep(0.004, 0.012, fract(q.y / 0.16)))) * (1.0 - smoothstep(5.0, 24.0, d));
    if (hi - lo < hi * 0.3 && hi < 0.7) {     // concrete, plaster, tarmac
      float v = 1.0 + speck * 0.2 + patchy * 0.28;
      if (flat_ && hi < 0.4) v += ((gn(q * 23.0) - 0.5) * 0.2 + (gn(q * 4.7 + 2.0) - 0.5) * 0.12) * (1.0 - smoothstep(6.0, 30.0, d));
      v += min(uFine, 1.0) * ((gn(q * 37.0) - 0.5) * 0.24 * (1.0 - smoothstep(5.0, 22.0, d)) + (gn(q * 3.3) - 0.5) * 0.2 * mid);
      if (uFine > 1.5) { // ultra: grit you can see the stones in, and hairline cracks
        float close = 1.0 - smoothstep(4.0, 26.0, d);
        v += ((gn(q * 110.0) - 0.5) * 0.22 + (gn(q * 61.0 + 11.0) - 0.5) * 0.16) * close;
        v *= 1.0 - 0.22 * (1.0 - smoothstep(0.003, 0.014, abs(gn(q * 2.1 + gn(q * 7.0)) - 0.5))) * step(0.62, gn(q * 0.5 + 5.0)) * close;
      }
      if (!flat_) {
        float seam = max(1.0 - smoothstep(0.006, 0.022, fract(q.y / 1.2)), 1.0 - smoothstep(0.003, 0.012, fract(q.x / 2.4)));
        v *= 1.0 - 0.15 * seam * near;
        v *= 1.0 + (gh(floor(q / vec2(2.4, 1.2))) - 0.5) * 0.16 * mid;
        v *= 1.0 - 0.14 * smoothstep(0.55, 0.85, gn(vec2(q.x * 5.0, q.y * 0.45))) * mid;     // rain streaks
        if (uFine > 0.5) {
          float fineSeam = 1.0 - smoothstep(0.002, 0.009, fract(q.y / 0.6));
          v *= 1.0 - 0.08 * fineSeam * near;
        }
      }
      if (flat_ && hi < 0.4) {     // resurfaced patches and the odd crack in the tarmac
        v *= 1.0 - 0.16 * smoothstep(0.66, 0.69, gn(q * 0.23 + 7.0)) * mid;
        v *= 1.0 - 0.15 * (1.0 - smoothstep(0.002, 0.012, abs(gn(q * 0.6 + 3.0) - 0.5))) * step(0.58, gn(q * 0.17)) * near;
      }
      return v;
    }
    return 1.0 + speck * 0.1 + patchy * 0.12;     // paint
  }
`;
export const litMat = (offset = { value: 0 }, dim = 1, haze = 0.004, grit = 1) =>
  new THREE.ShaderMaterial({
    uniforms: { ...uni, uOff: offset },
    side: THREE.DoubleSide,
    vertexShader: `attribute vec3 color; attribute float aEmi; varying vec3 vC, vW, vN, vP; varying float vE; uniform float uOff;
    void main(){ vC = color; vP = ${grit === 2 ? '(modelMatrix * vec4(position, 1.0)).xyz' : 'position'}; vE = aEmi; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); vW = w.xyz + vec3(0.0, 0.0, uOff); }`,
    fragmentShader:
      LAMPS +
      GRIT +
      `varying vec3 vC, vW, vN, vP; varying float vE; uniform float uOff, uLeaf;
    void main(){ vec3 cam = cameraPosition + vec3(0.0, 0.0, uOff); vec3 n = normalize(vN); if (dot(n, cam - vW) < 0.0) n = -n;
    if (vE < -0.5) { // water: two sets of ripples crossing, the sky lying on them, and every lamp broken up into moving glints
      vec3 V = cam - vW; float d = length(V); V /= d; float t = uTime; vec2 q = vW.xz; float near = 1.0 - smoothstep(30.0, 220.0, d);
      vec2 a = q * 0.45 + t * vec2(0.45, 0.28), b = q * 1.35 - t * vec2(0.5, 0.75);
      vec2 g = vec2(gn(a + vec2(0.3, 0.0)) - gn(a - vec2(0.3, 0.0)), gn(a + vec2(0.0, 0.3)) - gn(a - vec2(0.0, 0.3))) * 0.55
             + vec2(gn(b + vec2(0.3, 0.0)) - gn(b - vec2(0.3, 0.0)), gn(b + vec2(0.0, 0.3)) - gn(b - vec2(0.0, 0.3))) * 0.3 * near;
      vec3 w = normalize(vec3(-g.x * 0.55, 1.0, -g.y * 0.55)), r = reflect(-V, w); r.y = abs(r.y);
      float f = 0.04 + 0.96 * pow(1.0 - clamp(dot(V, w), 0.0, 1.0), 5.0);
      vec3 sky = (uFog * 1.5 + uAmb * 0.7) / (1.0 + dot(uSC, vec3(0.6))) + uSC * 0.05;
      vec3 c = vC * (uAmb * 0.5 + 0.06) + sky * (f * 0.9 + 0.08) + sky * (g.x + g.y) * 0.25 * near;
      // the moon (the sun at dawn) lays a path across it, from the far shore to your feet, in broken pieces
      bool day = dot(uSC, vec3(1.0)) > 0.05; vec3 m = normalize(day ? uSD : vec3(-0.55, 0.42, -0.72)); // the night one matches the moon in skyDome
      float az = max(dot(normalize(r.xz + vec2(1e-4)), normalize(m.xz)), 0.0);
      float path = pow(az, 90.0) * 0.8 + pow(az, 14.0) * 0.2;
      float glit = smoothstep(0.52, 0.80, gn(q * vec2(0.8, 0.8) + t * vec2(0.9, 0.5)) * 0.55 + gn(q * 2.6 - t * vec2(0.6, 1.1)) * 0.45);
      glit = mix(0.3, glit, near); // too far to pick out the pieces: they run together
      c += (vec3(0.42, 0.50, 0.70) + uSC * 0.5) * path * (0.10 + glit * 0.95 + max(g.x - g.y, 0.0) * 0.25) * (day ? 0.3 : 1.0);
      for (int i = 0; i < 8; i++) { vec3 L = uLP[i].xyz - vW; float l = length(L) + 0.01; c += uLC[i] * pow(max(dot(r, L / l), 0.0), 60.0) * 1.3 / (1.0 + l * 0.04); }
      c += vec3(0.35, 0.45, 0.65) * step(0.78, gn(q * vec2(0.9, 2.6) + t * vec2(0.7, -0.4))) * step(0.6, gn(q * 0.13 - t * 0.12)) * 0.22 * near;
      // far out it melts into the haze, so it meets the sky without a line
      float melt = smoothstep(45.0, 260.0, d); vec3 hz = uFog + (day ? vec3(0.0) : vec3(0.42, 0.50, 0.70) * path * glit * 0.10);
      gl_FragColor = vec4(mix(fog(c, d, ${haze.toFixed(5)}), hz, melt), 1.0); return; }
    vec3 base = mix(vC, vec3(0.62, 0.65, 0.70), (under(vW) ? 0.0 : uSnow) * step(vE, 0.05) * smoothstep(0.45, 0.8, vN.y));
    // dark greens standing well off the ground are leaves: in spring and autumn some trees turn
    if (uLeaf > 0.5 && vE < 0.01 && vC.g > 0.02 && vC.g < 0.17 && vC.g > vC.r * 1.6 && vC.b < vC.g * 0.85 && vW.y > 1.0) {
      float h = fract(sin(dot(floor(vP.xz / 6.0), vec2(12.9898, 78.233))) * 43758.5453);
      if (h < (uLeaf < 1.5 ? 0.45 : 0.7)) {
        float t = fract(h * 13.0);
        vec3 leaf = uLeaf < 1.5 ? vec3(7.5, 3.8, 4.8) : t < 0.4 ? vec3(5.5, 0.8, 0.25) : t < 0.75 ? vec3(6.5, 2.4, 0.2) : vec3(6.0, 4.2, 0.4);
        base = leaf * vC.g;
      }
    }
    ${grit ? 'if (vE < 0.05) base *= grit(vP, normalize(vN), vC, distance(cam, vW));' : ''}
    vec3 c = base * (uAmb + lampLight(vW, n) * ${dim.toFixed(2)}) + vC * vE;
    float tar = max(vC.r, max(vC.g, vC.b));
    if (uMode > 0.5 && vE < 0.05 && vN.y > 0.9 && abs(vW.y) < 30.0 && tar < 0.2) c += sheen(vW, normalize(cam - vW)) * (0.75 + 0.5 * gn(vP.xz * 7.0)) * (1.0 - uSnow);
    // a soft shade where walls and posts meet the ground
    if (vE < 0.05 && abs(vN.y) < 0.5) c *= mix(0.62, 1.0, smoothstep(0.0, 1.1, abs(vW.y)));
    gl_FragColor = vec4(fog(c, distance(cam, vW), ${haze.toFixed(5)}), 1.0); }`,
  });

const rounds = new Map(),
  spot = new THREE.Matrix4(),
  sphere = new THREE.SphereGeometry(1, 18, 12).toNonIndexed();
export class Batch {
  p = [];
  n = [];
  c = [];
  e = [];
  tri(a, b, c, col, emi = 0) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
      l = Math.hypot(...n) || 1;
    for (const q of [a, b, c]) {
      this.p.push(...q);
      this.n.push(n[0] / l, n[1] / l, n[2] / l);
      this.c.push(...col);
      this.e.push(emi);
    }
  }
  quad(a, b, c, d, col, emi) {
    this.tri(a, b, c, col, emi);
    this.tri(a, c, d, col, emi);
  }
  box(x, y, z, w, h, d, col, emi) {
    // centre and full size. Posts, poles, legs and bottles (square across and taller than wide) come out round
    if (w === d && ((w <= 0.42 && h >= w * 4 && h >= 0.3) || (w <= 0.2 && h >= w * 1.3 && h < 1)))
      return this.post(x, y, z, w * 0.54, h, col, emi);
    const [a, b, e, f, g, i] = [x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - d / 2, z + d / 2];
    this.quad([a, e, i], [b, e, i], [b, f, i], [a, f, i], col, emi);
    this.quad([b, e, g], [a, e, g], [a, f, g], [b, f, g], col, emi);
    this.quad([b, e, i], [b, e, g], [b, f, g], [b, f, i], col, emi);
    this.quad([a, e, g], [a, e, i], [a, f, i], [a, f, g], col, emi);
    this.quad([a, f, i], [b, f, i], [b, f, g], [a, f, g], col, emi);
  }
  beam(a, b, t, col, emi) {
    // a thin bar between two points
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const s = new THREE.Vector3()
      .crossVectors(d, Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0))
      .normalize()
      .multiplyScalar(t / 2);
    const u = new THREE.Vector3()
      .crossVectors(d, s)
      .normalize()
      .multiplyScalar(t / 2);
    const P = (q, i, j) => [q[0] + s.x * i + u.x * j, q[1] + s.y * i + u.y * j, q[2] + s.z * i + u.z * j];
    for (const [i, j, k, l] of [
      [1, 1, -1, 1],
      [-1, 1, -1, -1],
      [-1, -1, 1, -1],
      [1, -1, 1, 1],
    ])
      this.quad(P(a, i, j), P(b, i, j), P(b, k, l), P(a, k, l), col, emi);
  }
  // an upright round post, r across its foot and r2 at its top
  post(x, y, z, r, h, col, emi = 0, r2 = r, n = r < 0.04 ? 8 : r < 0.12 ? 12 : r < 0.4 ? 16 : 24) {
    const key = `${n}|${(r2 / r).toFixed(2)}`;
    let geo = rounds.get(key);
    if (!geo) rounds.set(key, (geo = new THREE.CylinderGeometry(r2 / r, 1, 1, n).toNonIndexed()));
    this.add(geo, spot.makeScale(r, h, r).setPosition(x, y, z), col, emi);
  }
  // a ball, or with different sizes an egg: rx, ry, rz are radii
  ball(x, y, z, rx, ry, rz, col, emi = 0) {
    this.add(sphere, spot.makeScale(rx, ry, rz).setPosition(x, y, z), col, emi);
  }
  add(geo, m, col, emi = 0) {
    // any three.js shape, moved into place
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m),
      p = g.attributes.position.array,
      n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i++) {
      this.p.push(p[i]);
      this.n.push(n[i]);
    }
    // (squashing a shape squashes its normals too: set them back to length one)
    for (let i = this.n.length - p.length; i < this.n.length; i += 3) {
      const l = Math.hypot(this.n[i], this.n[i + 1], this.n[i + 2]) || 1;
      this.n[i] /= l;
      this.n[i + 1] /= l;
      this.n[i + 2] /= l;
    }
    for (let i = 0; i < p.length / 3; i++) {
      this.c.push(...col);
      this.e.push(emi);
    }
  }
  turn(x, y, z, h, f) {
    // build something facing its own way, then turn it by h and put it at x, y, z
    const a = this.p.length;
    f(this);
    const c = Math.cos(h),
      s = Math.sin(h);
    for (let i = a; i < this.p.length; i += 3) {
      const [X, Z] = [this.p[i], this.p[i + 2]];
      this.p[i] = X * c - Z * s + x;
      this.p[i + 1] += y;
      this.p[i + 2] = X * s + Z * c + z;
      const [N, M] = [this.n[i], this.n[i + 2]];
      this.n[i] = N * c - M * s;
      this.n[i + 2] = N * s + M * c;
    }
  }
  // Sloping faces that meet at a gentle angle (hills, banks, curved walls, bodywork) are shaded as one
  // surface instead of a row of flat facets. Corners sharper than about 35 degrees stay crisp
  soften() {
    const { p, n } = this,
      seen = new Map(),
      found = [];
    for (let i = 0; i < n.length; i += 9) {
      const x = n[i],
        y = n[i + 1],
        z = n[i + 2];
      // only faces that are still flat-shaded and not square to the world (boxes and roads are left alone)
      if (Math.abs(x) > 0.999 || Math.abs(y) > 0.999 || Math.abs(z) > 0.999) continue;
      if (n[i + 3] !== x || n[i + 4] !== y || n[i + 5] !== z || n[i + 6] !== x || n[i + 7] !== y) continue;
      for (let j = i; j < i + 9; j += 3) {
        const key = `${Math.round(p[j] * 50)},${Math.round(p[j + 1] * 50)},${Math.round(p[j + 2] * 50)}`;
        let list = seen.get(key);
        if (!list) seen.set(key, (list = []));
        list.push(x, y, z);
        found.push(j, list, x, y, z);
      }
    }
    for (let i = 0; i < found.length; i += 5) {
      const [j, list, x, y, z] = found.slice(i, i + 5);
      let a = 0,
        b = 0,
        c = 0;
      for (let k = 0; k < list.length; k += 3)
        if (list[k] * x + list[k + 1] * y + list[k + 2] * z > 0.82) {
          a += list[k];
          b += list[k + 1];
          c += list[k + 2];
        }
      const l = Math.hypot(a, b, c) || 1;
      n[j] = a / l;
      n[j + 1] = b / l;
      n[j + 2] = c / l;
    }
  }
  mesh(mat) {
    this.soften();
    const g = new THREE.BufferGeometry(),
      f = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
    f('position', this.p, 3);
    f('normal', this.n, 3);
    f('color', this.c, 3);
    f('aEmi', this.e, 1);
    const m = new THREE.Mesh(g, mat);
    m.frustumCulled = false;
    return m;
  }
  tiles(mat, size) {
    // the same thing cut into squares of the map: what is behind you is never drawn, and near ones go first and hide the rest
    this.soften(); // across the whole thing first, so there are no seams between squares
    const cut = new Map(),
      out = new THREE.Group();
    for (let i = 0; i < this.e.length; i += 3) {
      const x = (this.p[i * 3] + this.p[i * 3 + 3] + this.p[i * 3 + 6]) / 3,
        z = (this.p[i * 3 + 2] + this.p[i * 3 + 5] + this.p[i * 3 + 8]) / 3,
        k = Math.floor(x / size) + ',' + Math.floor(z / size);
      let b = cut.get(k);
      if (!b) cut.set(k, (b = new Batch()));
      for (let j = i * 3; j < i * 3 + 9; j++) {
        b.p.push(this.p[j]);
        b.n.push(this.n[j]);
        b.c.push(this.c[j]);
      }
      b.e.push(this.e[i], this.e[i + 1], this.e[i + 2]);
    }
    for (const b of cut.values()) {
      const m = b.mesh(mat);
      const G = m.geometry;
      G.computeBoundingSphere();
      const c = G.boundingSphere.center.clone();
      G.translate(-c.x, -c.y, -c.z);
      m.position.copy(c);
      m.frustumCulled = true;
      out.add(m);
    }
    return out;
  }
}

// Soft lights. size is in metres; blink above 0 pulses at that many times a second.
// street, highway and parking lamps are low-pressure sodium: one deep amber-orange, and nothing else in it
export const NA = [1, 0.42, 0.015],
  sodium = (k) => NA.map((v) => v * k);
// day: how much of it is left in full daylight
export function glows(list, kfog = 0.0035, day = 1) {
  const g = new THREE.BufferGeometry(),
    f = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
  f(
    'position',
    list.flatMap((l) => l.p),
    3,
  );
  f(
    'color',
    list.flatMap((l) => l.c),
    3,
  );
  f(
    'aS',
    list.flatMap((l) => [l.s, l.b || 0, l.o || 0]),
    3,
  );
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: uni,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 color, aS; varying vec3 vC; varying float vS; uniform float uTime, uH, uMode, uDens; uniform vec3 uAmb;
      void main(){ vec4 v = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * v;
      float b = aS.y > 0.0 ? smoothstep(0.1, 0.6, sin((uTime * aS.y + aS.z) * 6.2832) * 0.5 + 0.5) : 1.0;
      vS = color.b < color.r * 0.05 && color.g > color.r * 0.3 && aS.x >= 2.5 ? 1.0 : 0.0; // a sodium street lamp
      gl_PointSize = clamp(aS.x * (1.0 + vS * 0.7) * uH * projectionMatrix[1][1] * 0.5 / max(-v.z, 0.1), 1.6 + vS * 5.0, 220.0 + vS * 140.0);
      vC = color * b * mix(1.0, ${day.toFixed(2)}, smoothstep(0.15, 0.42, uAmb.g)) * exp(v.z * (uMode > 0.5 ? uDens * ${Math.min(1, kfog * 180).toFixed(4)} : ${kfog.toFixed(5)})); }`,
      fragmentShader: `varying vec3 vC; varying float vS; void main(){ vec2 p = (gl_PointCoord - 0.5) * 2.0; float d = length(p); if (d > 1.0) discard;
      float e = d * (1.0 + vS * 0.7); // the lamp is the same size; the glow round it reaches further
      float a = exp(-e * e * 26.0) * 1.6 + pow(max(1.0 - e, 0.0), 3.0) * 0.22;
      if (vS > 0.5) { float rays = 0.0; for (int i = 0; i < 3; i++) { float t = float(i) * 1.0472 + 0.35; vec2 u = vec2(cos(t), sin(t)); float across = dot(p, vec2(-u.y, u.x)); rays += exp(-across * across * 2600.0); }
        a += rays * pow(1.0 - d, 2.0) * 0.55 + pow(1.0 - d, 2.0) * 0.16; }
      gl_FragColor = vec4(vC * a, 1.0); }`,
    }),
  );
  m.frustumCulled = false;
  return m;
}

// Every painted picture is remembered, so the better graphics levels can paint it again, larger.
const painted = [];
let sharp = 1;
function repaint({ c, t, w, h, draw }) {
  // never past 2048 along a side, however keen the setting
  const k = Math.max(1, Math.min(sharp, Math.floor(2048 / Math.max(w, h))));
  if (c.width !== w * k) {
    c.width = w * k;
    c.height = h * k;
    const x = c.getContext('2d');
    x.setTransform(k, 0, 0, k, 0, 0);
    draw(x, w, h, k);
    t.dispose(); // the card needs a new one: it has changed size
    t.needsUpdate = true;
  }
  t.anisotropy = sharp > 1 ? 16 : 4;
}
// paint one of them again, when what it shows has changed
export function redraw(tex) {
  const p = painted.find((q) => q.t === tex);
  if (!p) return;
  const k = p.c.width / p.w,
    x = p.c.getContext('2d');
  x.setTransform(k, 0, 0, k, 0, 0);
  p.draw(x, p.w, p.h, k);
  tex.needsUpdate = true;
}
// 1 as ever, 2 for high, 4 for ultra
export function setSharp(k) {
  if (k === sharp) return;
  sharp = k;
  painted.forEach(repaint);
}
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h, 1);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  const p = { c, t, w, h, draw };
  painted.push(p);
  if (sharp > 1) repaint(p);
  return t;
}
export const signMat = (tex, power = 1) =>
  new THREE.ShaderMaterial({
    uniforms: { ...uni, uT: { value: tex }, uP: { value: power } },
    vertexShader: `varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader:
      LAMPS +
      `varying vec2 vU; varying vec3 vW; uniform sampler2D uT; uniform float uP;
    void main(){ vec4 t = texture2D(uT, gl_FrontFacing ? vU : vec2(1.0 - vU.x, vU.y)); if (t.a < 0.4) discard; gl_FragColor = vec4(fog(pow(t.rgb, vec3(2.2)) * uP, distance(cameraPosition, vW), 0.003), 1.0); }`,
  });
// The dark patch under a car or a pair of feet. w and l in metres
let shadeMat;
export function shade(w, l, a = 0.72) {
  shadeMat =
    shadeMat ||
    new THREE.ShaderMaterial({
      uniforms: uni,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      vertexShader:
        'attribute float aA; varying vec2 vU; varying float vA; void main(){ vU = uv * 2.0 - 1.0; vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader:
        'varying vec2 vU; varying float vA; void main(){ vec2 q = pow(abs(vU), vec2(3.0)); float d = pow(q.x + q.y, 0.3333); gl_FragColor = vec4(0.0, 0.0, 0.0, vA * smoothstep(1.0, 0.45, d)); }',
    });
  const g = new THREE.PlaneGeometry(w, l);
  g.rotateX(-Math.PI / 2);
  g.setAttribute('aA', new THREE.Float32BufferAttribute([a, a, a, a], 1));
  const m = new THREE.Mesh(g, shadeMat);
  m.position.y = 0.018;
  m.renderOrder = 1;
  m.frustumCulled = false;
  return m;
}
export function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// a tuft of long grass: a few thin blades leaning apart, seen from both sides and lit like the ground they grow from
export function tuft(q, x, y, z, s, turn, col) {
  const from = q.n.length;
  for (let k = 0; k < 4; k++) {
    const a = turn + k * 1.7,
      c = Math.cos(a) * s,
      d = Math.sin(a) * s,
      l = [x + c * 0.2 - d * 0.07, y, z + d * 0.2 + c * 0.07],
      r = [x + c * 0.2 + d * 0.07, y, z + d * 0.2 - c * 0.07],
      t = [x + c * 0.55, y + s * (k % 2 ? 0.8 : 1), z + d * 0.55];
    q.tri(l, r, t, col);
    q.tri(r, l, t, col);
  }
  for (let i = from; i < q.n.length; i += 3) q.n.splice(i, 3, 0, 1, 0);
}
