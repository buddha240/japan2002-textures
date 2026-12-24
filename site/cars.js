// Cars as you'd half-see them from a bus: made-up shapes of the kinds that were on the road in 2002. No badges.
import { loadMesh } from './routes.js';
import { THREE, LAMPS, uni, glows, canvasTex, litMat, Batch, shade } from './common.js';
import { BLACK, TRIM, RED, dress, cabin } from './carbody.js';
import { PAINT, RIM, RIMC, STEP_LOW, tidy, stock, stickers, GLOWC } from './look.js';

export const paint = new THREE.ShaderMaterial({
  uniforms: uni,
  side: THREE.DoubleSide,
  vertexShader: `attribute vec4 aC; varying vec4 vC; varying vec3 vW, vN; void main(){ vC = aC; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader:
    LAMPS.replace('exp(-d * uDens)', 'exp(-d * uDens) * smoothstep(1.8, 4.5, d)') +
    `varying vec4 vC; varying vec3 vW, vN;
    float hs(float x){ return fract(sin(x * 91.7) * 43758.5); }
    // what lies along the horizon, bent into the paint: a hard line between sky and road, and the lights of wherever you are sliding past
    vec3 around(vec3 r, vec3 p, float dark){ float y = r.y, up = smoothstep(-0.03, 0.05, y); vec3 sky = uFog * 1.1 + min(uAmb, vec3(0.45)) * 0.75; vec3 c = mix(uFog * 0.22 + uAmb * 0.10, mix(sky * 1.25, sky * 0.35, smoothstep(0.0, 0.8, y)), up);
      vec2 g = p.xz + r.xz / (length(r.xz) + 0.001) * 26.0; float a = (g.x + g.y * 0.73) * 0.16, i = floor(a), k = fract(a), h = hs(i); float w = smoothstep(0.0, 0.12, k) * smoothstep(0.75, 0.55, k) * step(0.45, h), top = 0.10 + 0.32 * hs(i + 7.0);
      c += mix(vec3(1.0, 0.62, 0.28), vec3(0.45, 0.62, 1.0), step(0.78, h)) * w * smoothstep(0.02, 0.07, y) * smoothstep(top, top * 0.55, y) * 0.55 * dark; return c; }
    void main(){ vec3 V = cameraPosition - vW; float d = length(V); V /= d; vec3 n = normalize(vN); if (dot(n, V) < 0.0) n = -n;
      float f = vC.a + (1.0 - vC.a) * pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 4.0) * step(0.001, vC.a);
      vec3 r = reflect(-V, n); float down = 0.62 + 0.38 * smoothstep(-0.7, 0.5, n.y);
      vec3 c = vC.rgb * (uAmb * 1.4 * down + lampLight(vW, n) * 1.25 * mix(down, 1.0, 0.5)) + min(env(vW, r, 0.25), vec3(6.0)) * f * (1.0 - 0.75 * smoothstep(0.25, 0.8, uAmb.g));
      c += (uFog * 1.6 + uSC * 0.10) * f * exp(-abs(r.y - 0.03) * 9.0) * step(0.5, uMode);
      float day = smoothstep(0.12, 0.45, uAmb.g); c += min(uAmb * 0.9 + uFog * 0.5, vec3(0.20 + 0.4 * day)) * (smoothstep(0.05, 0.75, r.y) + day * smoothstep(-0.02, 0.06, r.y) * smoothstep(0.7, 0.0, r.y) * 0.9) * (f + 0.05 * day * step(0.001, vC.a));                 // a soft sky lying along the upper faces
      float dk = 1.0 - smoothstep(0.10, 0.32, uAmb.g); c += around(r, vW, dk) * f * mix(0.16, 1.0, dk) * step(0.5, uMode) * smoothstep(120.0, 40.0, d);
      // better graphics: each lamp glints as a hard point in the lacquer and glass, with a sheen along the shoulders
      if (uFine > 0.5) { vec3 g = vec3(0.0); for (int i = 0; i < 8; i++) { vec3 L = uLP[i].xyz - vW; float l = length(L) + 0.01, a = max(dot(r, L / l), 0.0); g += uLC[i] * (pow(a, 260.0) * 0.9 + pow(a, 24.0) * 0.025) / (1.0 + l * 0.04); }
        c += min(g, vec3(1.4)) * step(0.001, vC.a) + (uFog * 1.5 + uAmb * 0.8) * (smoothstep(0.0, 0.07, r.y) * smoothstep(0.34, 0.12, r.y)) * (0.08 + f * 0.6) * step(0.001, vC.a); }
      // snow settles on roofs, hoods and boots
      if (uSnow > 0.02 && !under(vW)) { float s = smoothstep(0.02, 1.0, uSnow) * 0.9 * smoothstep(0.74, 0.95, n.y); c = mix(c, vec3(0.60, 0.63, 0.68) * (uAmb + lampLight(vW, vec3(0.0, 1.0, 0.0)) * 1.25), s); }
      gl_FragColor = vec4(fog(c, d, 0.004), 1.0); }`,
});
// Window glass: you can see in, a little, and the lamps slide over it. Drawn last, over the seats
const pane = new THREE.ShaderMaterial({
  uniforms: uni,
  side: THREE.DoubleSide,
  transparent: true,
  depthWrite: false,
  premultipliedAlpha: true,
  vertexShader: paint.vertexShader,
  fragmentShader:
    LAMPS +
    `varying vec4 vC; varying vec3 vW, vN;
    void main(){ vec3 V = cameraPosition - vW; float d = length(V); V /= d; vec3 n = normalize(vN); if (dot(n, V) < 0.0) n = -n;
      float f = 0.05 + 0.95 * pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 4.0); vec3 r = reflect(-V, n);
      float day = smoothstep(0.12, 0.45, uAmb.g);
      vec3 sky = mix(uFog * 0.9 + min(uAmb, vec3(0.5)) * 0.35, uFog * 0.5 + min(uAmb, vec3(0.6)) * 0.9, smoothstep(0.0, 0.7, r.y)) * smoothstep(-0.12, 0.05, r.y);
      vec3 c = min(env(vW, r, 0.2), vec3(5.0)) * f * (1.0 - 0.6 * day) + sky * (f * 1.1 + 0.05 * day);
      float a = clamp(vC.a + f * 0.5, 0.0, 0.95), k = exp(-d * (uMode > 0.5 ? max(uDens, 0.0001) : 0.004));
      gl_FragColor = vec4(c * k + uFog * a * (1.0 - k), a); }`,
});
export { GLASS, BLACK, TRIM } from './carbody.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class Shape {
  p = [];
  c = [];
  tri(a, b, d, col) {
    this.p.push(...a, ...b, ...d);
    for (let i = 0; i < 3; i++) this.c.push(...col);
  }
  quad(a, b, c, d, col) {
    this.tri(a, b, c, col);
    this.tri(a, c, d, col);
  }
  box(x, y, z, w, h, l, col) {
    const X = [x - w / 2, x + w / 2],
      Y = [y - h / 2, y + h / 2],
      Z = [z - l / 2, z + l / 2],
      P = (i, j, k) => [X[i], Y[j], Z[k]];
    this.quad(P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1), col);
    this.quad(P(1, 0, 0), P(0, 0, 0), P(0, 1, 0), P(1, 1, 0), col);
    this.quad(P(1, 0, 1), P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), col);
    this.quad(P(0, 0, 0), P(0, 0, 1), P(0, 1, 1), P(0, 1, 0), col);
    this.quad(P(0, 1, 1), P(1, 1, 1), P(1, 1, 0), P(0, 1, 0), col);
  }
  disc(x, y, z, r, col, n = 18) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832,
        b = ((i + 1) / n) * 6.2832;
      this.tri(
        [x, y, z],
        [x, y + Math.cos(a) * r, z + Math.sin(a) * r],
        [x, y + Math.cos(b) * r, z + Math.sin(b) * r],
        col,
      );
    }
  }
  geo(crease = 0.8) {
    // smooth across gentle angles, sharp across hard ones
    const p = this.p,
      n = p.length / 9,
      fn = new Float32Array(n * 3),
      keys = new Float64Array(n * 3),
      at = new Map(),
      out = new Float32Array(n * 9);
    for (let i = 0; i < n; i++) {
      const o = i * 9,
        a = p[o + 3] - p[o],
        b = p[o + 4] - p[o + 1],
        c = p[o + 5] - p[o + 2],
        d = p[o + 6] - p[o],
        e = p[o + 7] - p[o + 1],
        f = p[o + 8] - p[o + 2],
        x = b * f - c * e,
        y = c * d - a * f,
        z = a * e - b * d,
        l = Math.hypot(x, y, z) || 1;
      fn[i * 3] = x / l;
      fn[i * 3 + 1] = y / l;
      fn[i * 3 + 2] = z / l;
      if (l < 1e-9) continue; // folded flat: it has no say in the shading
      for (let k = 0; k < 3; k++) {
        const q = o + k * 3,
          key =
            (Math.round(p[q] * 1000) + 16384) * 1073741824 +
            (Math.round(p[q + 1] * 1000) + 16384) * 32768 +
            Math.round(p[q + 2] * 1000) +
            16384;
        keys[i * 3 + k] = key;
        const w = at.get(key);
        if (w) w.push(i);
        else at.set(key, [i]);
      }
    }
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 3; k++) {
        const u = fn[i * 3],
          v = fn[i * 3 + 1],
          w = fn[i * 3 + 2];
        let x = 0,
          y = 0,
          z = 0;
        for (const j of at.get(keys[i * 3 + k]) || []) {
          const a = fn[j * 3],
            b = fn[j * 3 + 1],
            c = fn[j * 3 + 2];
          if (u * a + v * b + w * c > crease) {
            x += a;
            y += b;
            z += c;
          }
        }
        const l = Math.hypot(x, y, z) || 1,
          o = i * 9 + k * 3;
        out[o] = x / l;
        out[o + 1] = y / l;
        out[o + 2] = z / l;
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
    g.setAttribute('aC', new THREE.Float32BufferAttribute(this.c, 4));
    return g;
  }
}

// Fractions run nose (0) to tail (1). Heights in metres.
export const TYPES = {
  rounds: {
    note: 'two round lights each side.\nLOW. loud.',
    L: 4.6,
    W: 1.79,
    H: 1.34,
    nose: 0.66,
    hood: 0.84,
    cowl: 0.93,
    belt: 0.92,
    deck: 0.94,
    sill: 0.17,
    f: [0.05, 0.315, 0.455, 0.655, 0.685, 0.725, 0.875],
    wheels: [0.175, 0.755],
    r: 0.33,
    lamps: 'round',
    wing: 0.24,
    snd: [58, 3, 'sawtooth'],
    speed: 9,
    hang: 1,
    cols: [
      [0.05, 0.09, 0.3],
      [0.42, 0.43, 0.45],
      [0.1, 0.1, 0.115],
      [0.6, 0.6, 0.6],
    ],
    kit: 1,
  },
  slim: {
    note: 'skinny. one long red light\nall the way across. want.',
    L: 4.47,
    W: 1.69,
    H: 1.27,
    nose: 0.6,
    hood: 0.78,
    cowl: 0.87,
    belt: 0.86,
    deck: 0.87,
    sill: 0.17,
    f: [0.04, 0.315, 0.468, 0.63, 0.65, 0.705, 0.875],
    wheels: [0.182, 0.753],
    r: 0.31,
    lamps: 'bar',
    wing: 0,
    snd: [66, 2, 'sawtooth'],
    speed: 7,
    hang: 1,
    cols: [
      [0.62, 0.62, 0.6],
      [0.36, 0.03, 0.03],
      [0.3, 0.36, 0.4],
      [0.05, 0.05, 0.055],
    ],
  },
  s1: {
    silvia: 1,
    L: 4.47,
    W: 1.69,
    H: 1.28,
    nose: 0.59,
    hood: 0.77,
    cowl: 0.86,
    belt: 0.85,
    deck: 0.87,
    sill: 0.17,
    f: [0.04, 0.315, 0.468, 0.63, 0.65, 0.705, 0.875],
    wheels: [0.182, 0.753],
    r: 0.31,
    lamps: 'bar',
    wing: 0,
    snd: [66, 2, 'sawtooth'],
    cols: [[0.006, 0.02, 0.013]],
  },
  s2: {
    silvia: 1,
    L: 4.47,
    W: 1.7,
    H: 1.25,
    nose: 0.56,
    hood: 0.74,
    cowl: 0.83,
    belt: 0.82,
    deck: 0.84,
    sill: 0.12,
    f: [0.04, 0.315, 0.468, 0.63, 0.65, 0.705, 0.875],
    wheels: [0.182, 0.753],
    r: 0.32,
    lamps: 'bar',
    wing: 0.13,
    deep: 0.05,
    snd: [70, 2, 'sawtooth'],
    cols: [[0.24, 0.24, 0.235]],
    kit: 1,
  },
  s3: {
    silvia: 1,
    L: 4.5,
    W: 1.82,
    H: 1.21,
    nose: 0.52,
    hood: 0.7,
    cowl: 0.79,
    belt: 0.78,
    deck: 0.8,
    sill: 0.08,
    f: [0.04, 0.315, 0.468, 0.63, 0.65, 0.705, 0.875],
    wheels: [0.182, 0.753],
    r: 0.33,
    lamps: 'bar',
    wing: 0.34,
    deep: 0.1,
    pipe: 1,
    snd: [76, 2, 'sawtooth'],
    cols: [[0.24, 0.022, 0.05]],
    kit: 2,
    vents: 1,
  },
  // the black one that was always parked: three wide spokes, no badge
  sb: {
    silvia: 1,
    three: 1,
    L: 4.47,
    W: 1.69,
    H: 1.27,
    nose: 0.58,
    hood: 0.76,
    cowl: 0.85,
    belt: 0.84,
    deck: 0.86,
    sill: 0.15,
    f: [0.04, 0.315, 0.468, 0.63, 0.65, 0.705, 0.875],
    wheels: [0.182, 0.753],
    r: 0.32,
    lamps: 'bar',
    wing: 0,
    deep: 0.06,
    snd: [66, 2, 'sawtooth'],
    cols: [[0.004, 0.004, 0.005]],
  },
  // yours: tired, one panel from another car. And Tasha's, which is mostly other cars
  s0: {
    silvia: 1,
    L: 4.47,
    W: 1.69,
    H: 1.3,
    nose: 0.61,
    hood: 0.79,
    cowl: 0.88,
    belt: 0.87,
    deck: 0.89,
    sill: 0.19,
    f: [0.04, 0.315, 0.468, 0.63, 0.65, 0.705, 0.875],
    wheels: [0.182, 0.753],
    r: 0.3,
    lamps: 'bar',
    wing: 0,
    odd: [0.03, 0.03, 0.032],
    snd: [64, 2, 'sawtooth'],
    cols: [[0.085, 0.125, 0.165]],
  },
  tash: {
    silvia: 1,
    L: 4.62,
    W: 1.72,
    H: 1.35,
    nose: 0.66,
    hood: 0.84,
    cowl: 0.93,
    belt: 0.92,
    deck: 0.94,
    sill: 0.14,
    f: [0.05, 0.3, 0.425, 0.55, 0.575, 0.74, 0.87],
    wheels: [0.175, 0.76],
    r: 0.32,
    lamps: 'round',
    wing: 0,
    odd: [0.3, 0.13, 0.02],
    snd: [62, 3, 'sawtooth'],
    cols: [[0.2, 0.2, 0.19]],
  },
  curvy: {
    note: 'all curves. sounded like\nan angry bee',
    L: 4.29,
    W: 1.76,
    H: 1.23,
    nose: 0.54,
    hood: 0.74,
    cowl: 0.83,
    belt: 0.84,
    deck: 0.86,
    sill: 0.15,
    f: [0.05, 0.35, 0.5, 0.62, 0.64, 0.68, 0.93],
    wheels: [0.175, 0.755],
    r: 0.32,
    lamps: 'pill',
    wing: 0.17,
    snd: [92, 1.5, 'square'],
    speed: 11,
    hang: 0,
    cols: [
      [0.55, 0.42, 0.03],
      [0.45, 0.03, 0.03],
      [0.62, 0.62, 0.62],
      [0.03, 0.08, 0.1],
    ],
  },
  sedan: {
    saloon: 1,
    note: '4 doors but slammed??\nshiny deep wheels',
    L: 4.66,
    W: 1.76,
    H: 1.4,
    nose: 0.7,
    hood: 0.83,
    cowl: 0.9,
    belt: 0.9,
    deck: 0.915,
    sill: 0.13,
    f: [0.04, 0.285, 0.405, 0.505, 0.53, 0.71, 0.825],
    wheels: [0.18, 0.765],
    r: 0.33,
    lamps: 'square',
    wing: 0,
    snd: [60, 3, 'sawtooth'],
    speed: 6,
    hang: 1,
    cols: [
      [0.62, 0.61, 0.57],
      [0.08, 0.08, 0.09],
      [0.28, 0.27, 0.31],
    ],
  },
  taxi: {
    note: 'taxi. light on the roof and\nlace on the seats',
    L: 4.7,
    W: 1.7,
    H: 1.52,
    nose: 0.76,
    hood: 0.92,
    cowl: 0.98,
    belt: 0.97,
    deck: 0.98,
    sill: 0.22,
    f: [0.03, 0.29, 0.39, 0.55, 0.575, 0.76, 0.84],
    wheels: [0.17, 0.77],
    r: 0.31,
    lamps: 'square',
    taxi: 1,
    snd: [48, 2, 'triangle'],
    speed: 3.4,
    hang: 0,
    cols: [
      [0.03, 0.07, 0.05],
      [0.55, 0.4, 0.04],
      [0.04, 0.04, 0.045],
    ],
  },
  kei: {
    note: 'tiny van!! yellow plate.\nhow does it go this fast',
    L: 3.39,
    W: 1.47,
    H: 1.88,
    nose: 0.86,
    hood: 0.98,
    cowl: 1.05,
    belt: 1.07,
    deck: 1.08,
    sill: 0.25,
    f: [0.03, 0.08, 0.24, 0.53, 0.56, 0.955, 0.985],
    wheels: [0.14, 0.8],
    r: 0.26,
    lamps: 'low',
    plate: [0.8, 0.6, 0.05],
    snd: [88, 1.5, 'square'],
    speed: 2.6,
    hang: 0,
    cols: [
      [0.62, 0.62, 0.62],
      [0.45, 0.47, 0.48],
      [0.25, 0.34, 0.36],
    ],
  },
  wagon: {
    note: 'box on wheels. curtains in\nthe back like a hotel',
    L: 4.75,
    W: 1.8,
    H: 1.92,
    nose: 0.8,
    hood: 1.02,
    cowl: 1.1,
    belt: 1.1,
    deck: 1.11,
    sill: 0.2,
    f: [0.04, 0.17, 0.32, 0.55, 0.575, 0.955, 0.985],
    wheels: [0.17, 0.79],
    r: 0.32,
    lamps: 'tall',
    snd: [54, 2, 'triangle'],
    speed: 4.2,
    hang: 0,
    cols: [
      [0.6, 0.6, 0.61],
      [0.05, 0.05, 0.06],
      [0.22, 0.23, 0.3],
    ],
  },
  // the ones you can buy
  kb: {
    L: 3.29,
    W: 1.4,
    H: 1.39,
    nose: 0.68,
    hood: 0.86,
    cowl: 0.95,
    belt: 0.93,
    deck: 0.86,
    sill: 0.17,
    f: [0.04, 0.24, 0.4, 0.6, 0.62, 0.9, 0.97],
    wheels: [0.16, 0.84],
    r: 0.27,
    lamps: 'low',
    plate: [0.8, 0.6, 0.05],
    wing: 0,
    snd: [90, 1.5, 'square'],
    own: 1,
    cols: [
      [0.55, 0.55, 0.54],
      [0.45, 0.03, 0.03],
      [0.05, 0.13, 0.3],
      [0.5, 0.42, 0.1],
    ],
  },
  sd: {
    saloon: 1,
    L: 4.66,
    W: 1.75,
    H: 1.39,
    nose: 0.68,
    hood: 0.81,
    cowl: 0.89,
    belt: 0.89,
    deck: 0.915,
    sill: 0.13,
    f: [0.04, 0.29, 0.41, 0.54, 0.565, 0.715, 0.83],
    wheels: [0.18, 0.765],
    r: 0.33,
    lamps: 'square',
    wing: 0,
    deep: 0.07,
    snd: [60, 3, 'sawtooth'],
    own: 1,
    cols: [
      [0.58, 0.57, 0.53],
      [0.16, 0.05, 0.18],
      [0.05, 0.05, 0.055],
      [0.06, 0.13, 0.1],
    ],
    kit: 1,
  },
  wg: {
    L: 4.74,
    W: 1.75,
    H: 1.4,
    nose: 0.66,
    hood: 0.83,
    cowl: 0.92,
    belt: 0.91,
    deck: 0.9,
    sill: 0.14,
    f: [0.05, 0.29, 0.41, 0.55, 0.575, 0.9, 0.975],
    wheels: [0.175, 0.76],
    r: 0.33,
    lamps: 'square',
    wing: 0,
    estate: 1,
    snd: [58, 3, 'sawtooth'],
    own: 1,
    cols: [
      [0.1, 0.12, 0.16],
      [0.56, 0.56, 0.55],
      [0.22, 0.03, 0.04],
      [0.05, 0.1, 0.07],
    ],
  },
  cv: {
    L: 3.95,
    W: 1.68,
    H: 1.2,
    nose: 0.56,
    hood: 0.74,
    cowl: 0.84,
    belt: 0.82,
    deck: 0.8,
    sill: 0.15,
    f: [0.05, 0.36, 0.49, 0.6, 0.62, 0.72, 0.8],
    wheels: [0.175, 0.775],
    r: 0.3,
    lamps: 'pill',
    wing: 0,
    open: 1,
    snd: [78, 2, 'sawtooth'],
    own: 1,
    cols: [
      [0.42, 0.03, 0.03],
      [0.56, 0.56, 0.55],
      [0.03, 0.1, 0.07],
      [0.04, 0.12, 0.34],
    ],
  },
  rx: {
    L: 4.29,
    W: 1.79,
    H: 1.22,
    nose: 0.53,
    hood: 0.73,
    cowl: 0.82,
    belt: 0.83,
    deck: 0.85,
    sill: 0.13,
    f: [0.05, 0.35, 0.5, 0.62, 0.64, 0.68, 0.93],
    wheels: [0.175, 0.755],
    r: 0.33,
    lamps: 'pill',
    wing: 0.17,
    deep: 0.06,
    snd: [92, 1.5, 'square'],
    own: 1,
    cols: [
      [0.55, 0.42, 0.03],
      [0.45, 0.03, 0.03],
      [0.55, 0.55, 0.55],
      [0.03, 0.04, 0.05],
    ],
    kit: 1,
    vents: 1,
  },
  gt: {
    L: 4.55,
    W: 1.79,
    H: 1.32,
    nose: 0.64,
    hood: 0.82,
    cowl: 0.91,
    belt: 0.9,
    deck: 0.915,
    sill: 0.14,
    f: [0.05, 0.315, 0.455, 0.655, 0.685, 0.725, 0.875],
    wheels: [0.175, 0.755],
    r: 0.34,
    lamps: 'round',
    wing: 0.24,
    deep: 0.05,
    snd: [58, 3, 'sawtooth'],
    own: 1,
    cols: [
      [0.22, 0.22, 0.24],
      [0.05, 0.08, 0.28],
      [0.56, 0.56, 0.55],
      [0.08, 0.08, 0.085],
    ],
    kit: 1,
    panel: 1,
  },
  // a stainless wedge that turns up at meets now and then, and a small boxy hatchback that passes you on the way home
  comet: {
    flat: 1,
    L: 4.27,
    W: 1.86,
    H: 1.15,
    nose: 0.55,
    hood: 0.76,
    cowl: 0.85,
    belt: 0.87,
    deck: 0.9,
    sill: 0.16,
    f: [0.03, 0.33, 0.49, 0.63, 0.65, 0.7, 0.92],
    wheels: [0.18, 0.765],
    r: 0.31,
    lamps: 'square',
    wing: 0,
    snd: [58, 2, 'sawtooth'],
    own: 1,
    cols: [[0.36, 0.37, 0.38]],
  },
  hatch: {
    flat: 1,
    L: 3.9,
    W: 1.62,
    H: 1.38,
    nose: 0.7,
    hood: 0.84,
    cowl: 0.94,
    belt: 0.91,
    deck: 0.88,
    sill: 0.19,
    f: [0.04, 0.27, 0.41, 0.58, 0.6, 0.87, 0.97],
    wheels: [0.165, 0.81],
    r: 0.29,
    lamps: 'square',
    wing: 0,
    snd: [74, 2, 'sawtooth'],
    own: 1,
    cols: [[0.6, 0.6, 0.57]],
  },
  // the little white workhorse: cab over the front wheels and a flat bed with drop sides
  ktruck: {
    note: 'tiny truck. carries everything.\nevery farm has one',
    L: 3.39,
    W: 1.47,
    H: 1.82,
    kt: 1,
    r: 0.27,
    wheels: [0.15, 0.79],
    plate: [0.8, 0.6, 0.05],
    snd: [90, 1.5, 'square'],
    speed: 2.4,
    hang: 0,
    cols: [
      [0.62, 0.62, 0.6],
      [0.45, 0.47, 0.48],
      [0.22, 0.34, 0.38],
    ],
  },
  truck: {
    note: "TRUCK COVERED IN LIGHTS.\nwhy don't we have these",
    L: 11.4,
    W: 2.45,
    H: 3.6,
    truck: 1,
    r: 0.48,
    snd: [34, 3, 'sawtooth'],
    speed: 2.8,
    hang: 0,
    cols: [
      [0.45, 0.05, 0.05],
      [0.05, 0.1, 0.35],
    ],
  },
};

export const TRAFFIC = Object.keys(TYPES).filter((k) => !TYPES[k].silvia && !TYPES[k].own && !TYPES[k].kt);

// Wheel styles. Each spoke is a wedge with a face and two sides, so it catches the light as it turns.
export const RIMS = {
  five: 'Five spoke',
  six: 'Six spoke',
  mesh: 'Mesh',
  eight: 'Eight spoke',
  three: 'Three wide spokes',
  steel: 'Steel with a cap',
};
export const RIMCOL = {
  silver: [0.42, 0.42, 0.44, 0.35],
  bronze: [0.24, 0.13, 0.05, 0.28],
  white: [0.62, 0.62, 0.6, 0.1],
  black: [0.02, 0.02, 0.022, 0.18],
  gold: [0.46, 0.3, 0.07, 0.35],
  red: [0.36, 0.03, 0.03, 0.14],
};
const wheelMade = new Map();
function wheelGeo(r, w, deep, style = 'five', col = RIMCOL.silver) {
  const fine = uni.uFine.value > 1.5,
    key = [r, w, deep, style, col, fine].join();
  if (wheelMade.has(key)) return wheelMade.get(key);
  const s = new Shape(),
    n = fine ? 72 : 34,
    x0 = w / 2,
    P = (x, q, t) => [x, Math.cos(t) * q, Math.sin(t) * q],
    TYRE = [0.013, 0.013, 0.014, 0.012],
    rim = r * 0.74;
  const band = (a, b, c, m = n) => {
    for (let i = 0; i < m; i++) {
      const u = (i / m) * 6.2832,
        v = ((i + 1) / m) * 6.2832;
      s.quad(P(a[0], a[1], u), P(b[0], b[1], u), P(b[0], b[1], v), P(a[0], a[1], v), c);
    }
  };
  band([-x0, r * 0.9], [-x0 + 0.022, r], TYRE);
  band([-x0 + 0.022, r], [x0 - 0.022, r], TYRE);
  band([x0 - 0.022, r], [x0 + 0.004, r * 0.9], TYRE);
  band([x0 + 0.004, r * 0.9], [x0 - 0.006, rim], TYRE);
  const LIP =
    style === 'steel' ? [0.05, 0.05, 0.052, 0.12] : col[0] + col[1] < 0.3 || style === 'mesh' ? RIMCOL.silver : col;
  band([x0 - 0.006, rim], [x0 - 0.004, rim * 0.95], LIP);
  band([x0 - 0.004, rim * 0.95], [x0 - deep - 0.012, rim * 0.9], LIP);
  band([x0 - deep - 0.012, rim * 0.9], [-x0 * 0.4, rim * 0.88], [0.05, 0.05, 0.052, 0.08]);
  s.disc(-x0 * 0.4, 0, 0, rim * 0.88, BLACK, n);
  s.disc(x0 - deep - 0.075, 0, 0, rim * 0.66, [0.2, 0.2, 0.21, 0.3], n);
  if (style !== 'steel') {
    // brake caliper tucked behind the spokes at the rear edge of the rotor
    const calX = x0 - deep - 0.056,
      calCol = [0.26, 0.05, 0.04, 0.18],
      rIn = rim * 0.44,
      rOut = rim * 0.67;
    for (let i = 0; i < 4; i++) {
      const u = 0.22 + (i / 4) * 0.72,
        v = 0.22 + ((i + 1) / 4) * 0.72;
      s.quad(P(calX, rIn, u), P(calX, rOut, u), P(calX, rOut, v), P(calX, rIn, v), calCol);
      s.quad(P(calX - 0.022, rOut, u), P(calX, rOut, u), P(calX, rOut, v), P(calX - 0.022, rOut, v), calCol);
    }
  }
  const face = x0 - deep - 0.004,
    spoke = (a, r0, r1, w0, w1, x1 = face, hub = face - 0.012, th = 0.03) => {
      const c = Math.cos(a),
        d = Math.sin(a),
        Q = (x, u, v) => [x, c * u - d * v, d * u + c * v];
      const up = 0.007;
      s.quad(Q(hub, r0, -w0), Q(x1, r1, -w1), Q(x1 + up, r1, 0), Q(hub + up, r0, 0), col);
      s.quad(Q(hub + up, r0, 0), Q(x1 + up, r1, 0), Q(x1, r1, w1), Q(hub, r0, w0), col);
      for (const m of [1, -1])
        s.quad(
          Q(hub, r0, w0 * m),
          Q(x1, r1, w1 * m),
          Q(x1 - th, r1, w1 * m * 1.25),
          Q(hub - th, r0, w0 * m * 1.25),
          col,
        );
    };
  const R = rim * 0.93,
    hubDisc = (q, c, x = face - 0.004) => {
      s.disc(x, 0, 0, q, c, 18);
    };
  if (style === 'three') for (let i = 0; i < 3; i++) spoke(i * 2.0944, r * 0.1, R, r * 0.27, r * 0.2);
  else if (style === 'six') for (let i = 0; i < 6; i++) spoke(i * 1.0472, r * 0.1, R, r * 0.075, r * 0.085);
  else if (style === 'eight') for (let i = 0; i < 8; i++) spoke(i * 0.7854, r * 0.1, R, r * 0.045, r * 0.055);
  else if (style === 'mesh')
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.2832;
      for (const m of [1, -1]) {
        const u = a,
          v = a + m * 0.35,
          c0 = [face - 0.012, Math.cos(u) * r * 0.14, Math.sin(u) * r * 0.14],
          c1 = [face, Math.cos(v) * R, Math.sin(v) * R],
          k = r * 0.026,
          tx = -Math.sin(a),
          ty = Math.cos(a),
          o = (p, h, dx = 0) => [p[0] - dx, p[1] + tx * h, p[2] + ty * h];
        s.quad(o(c0, -k), o(c1, -k), o(c1, k), o(c0, k), col);
        s.quad(o(c0, k), o(c1, k), o(c1, k * 1.2, 0.025), o(c0, k * 1.2, 0.025), col);
      }
    }
  else if (style === 'steel') {
    s.disc(face - 0.02, 0, 0, R, [0.05, 0.05, 0.052, 0.1], n);
    band([face - 0.018, r * 0.5], [face + 0.006, r * 0.36], [0.26, 0.26, 0.27, 0.3]);
    s.disc(face + 0.006, 0, 0, r * 0.36, [0.26, 0.26, 0.27, 0.3], n);
    s.disc(face + 0.01, 0, 0, r * 0.12, [0.34, 0.34, 0.35, 0.35], 12);
    for (let i = 0; i < 10; i++) {
      const a = i * 0.6283;
      s.disc(face - 0.012, Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, r * 0.055, BLACK, 7);
    }
  } else for (let i = 0; i < 5; i++) spoke(i * 1.2566, r * 0.1, R, r * 0.115, r * 0.075);
  if (style !== 'steel') {
    band([face - 0.02, r * 0.21], [face - 0.004, r * 0.19], col, 18);
    hubDisc(r * 0.19, col);
    hubDisc(r * 0.085, TRIM, face + 0.003);
    hubDisc(r * 0.095, [0.26, 0.26, 0.28, 0.32], face + 0.001);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2566 + 0.3,
        ly = Math.cos(a) * r * 0.138,
        lz = Math.sin(a) * r * 0.138;
      s.disc(face - 0.001, ly, lz, r * 0.021, BLACK, 6);
      s.disc(face + 0.002, ly, lz, r * 0.013, [0.36, 0.36, 0.38, 0.38], 6);
    }
  }
  const g = s.geo(0.8);
  wheelMade.set(key, g);
  return g;
}
const rimOf = (t, name) =>
  t.rim ||
  (t.three
    ? 'three'
    : {
        taxi: 'steel',
        kei: 'steel',
        ktruck: 'steel',
        wagon: 'eight',
        curvy: 'three',
        rx: 'five',
        sedan: 'mesh',
        sd: 'mesh',
        s2: 'six',
        s3: 'five',
        rounds: 'five',
        gt: 'six',
        cv: 'eight',
        wg: 'five',
        s0: 'steel',
        kb: 'eight',
      }[name]) ||
  'five';

// Number plates: made-up numbers, white for most, yellow for the little cars, green for taxis
let plateSkin;
const PLATES = [
    '20-02',
    '13-86',
    '47-11',
    '・5-55',
    '31-08',
    '86-32',
    '・7-20',
    '24-15',
    '38-60',
    '61-04',
    '12-07',
    '55-91',
  ],
  KANA = 'すみさにのはまゆらかたけ';
// glowing plates: the characters light up green, the plate behind them stays dim, and the seal catches amber
function plateSheet(lit) {
  return canvasTex(1024, 384, (c, w, h, k = 1) => {
    for (let i = 0; i < 12; i++) {
      const x = (i % 4) * 256,
        y = Math.floor(i / 4) * 128,
        [bg, ink] = lit
          ? ['#1b2b25', '#4dffa6']
          : i < 8
            ? ['#e9ebe4', '#0d5136']
            : i < 10
              ? ['#f0c526', '#15150f']
              : ['#0c6a42', '#eef2ec'];
      c.fillStyle = bg;
      c.fillRect(x, y, 256, 128);
      c.strokeStyle = lit ? '#54625c' : ink;
      c.lineWidth = 3;
      c.strokeRect(x + 6, y + 6, 244, 116);
      c.fillStyle = ink;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.shadowColor = lit ? '#12e07a' : 'transparent';
      for (let pass = 0; pass < (lit ? 2 : 1); pass++) {
        c.shadowBlur = lit ? 12 : 0;
        c.font = '700 32px "Noto Sans JP", sans-serif';
        c.fillText('八戸 ' + [33, 50, 34, 56, 33, 58, 51, 300, 50, 41, 500, 55][i], x + 128, y + 30);
        c.font = '700 30px "Noto Sans JP", sans-serif';
        c.fillText(KANA[i], x + 30, y + 82);
        c.font = '700 66px "Noto Sans JP", "Arial Narrow", sans-serif';
        c.fillText(PLATES[i], x + 146, y + 84, 190);
      }
      if (lit) {
        c.shadowColor = '#ff9a20';
        c.fillStyle = '#ffb030';
        c.beginPath();
        c.arc(x + 34, y + 30, 11, 0, 7);
        c.fill();
      }
      if (k >= 2) {
        c.shadowBlur = 0;
        c.shadowColor = 'transparent';
        // Stamped outer bezel highlight and inner recess
        c.strokeStyle = lit ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.55)';
        c.lineWidth = 2;
        c.strokeRect(x + 3, y + 3, 250, 122);
        c.strokeStyle = 'rgba(0,0,0,0.28)';
        c.lineWidth = 1.5;
        c.strokeRect(x + 9, y + 9, 238, 110);
        // Mounting bolts and silver tamper seal cap
        for (const [bx, r0] of [
          [x + 48, 7],
          [x + 208, 4.5],
        ]) {
          c.fillStyle = 'rgba(0,0,0,0.32)';
          c.beginPath();
          c.arc(bx + 1, y + 25, r0, 0, 7);
          c.fill();
          c.fillStyle = '#b9c0c4';
          c.beginPath();
          c.arc(bx, y + 24, r0, 0, 7);
          c.fill();
          c.fillStyle = '#eef2f5';
          c.beginPath();
          c.arc(bx - 1.5, y + 22.5, r0 * 0.4, 0, 7);
          c.fill();
        }
        // Subtle road-dust wear along bottom edge
        const dust = c.createLinearGradient(0, y + 104, 0, y + 128);
        dust.addColorStop(0, 'rgba(35,30,24,0)');
        dust.addColorStop(1, 'rgba(35,30,24,0.18)');
        c.fillStyle = dust;
        c.fillRect(x, y + 104, 256, 24);
      }
    }
  });
}
let litSkin;
function plateMat(lit) {
  return new THREE.ShaderMaterial({
    uniforms: { ...uni, uT: { value: plateSheet(lit) } },
    side: THREE.DoubleSide,
    vertexShader:
      'attribute float aG; varying vec2 vU; varying vec3 vW, vN; varying float vG; void main(){ vU = uv; vG = aG; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader:
      LAMPS +
      'uniform sampler2D uT; varying vec2 vU; varying vec3 vW, vN; varying float vG; void main(){ vec3 t = pow(texture2D(uT, vU).rgb, vec3(2.2)); gl_FragColor = vec4(fog(t * (min(uAmb + lampLight(vW, normalize(vN)), vec3(0.95)) + vG), distance(cameraPosition, vW), 0.004), 1.0); }',
  });
}
function plates(B, t, id) {
  const skin = t.litPlate ? (litSkin = litSkin || plateMat(true)) : (plateSkin = plateSkin || plateMat(false));
  let n = 0;
  for (const c of id) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  n = t.plate ? 8 + (n % 2) : t.taxi ? 10 + (n % 2) : t.silvia && id[1] === '0' ? 0 : 1 + (n % 7);
  const p = [],
    u = [],
    g = [],
    nn = [],
    u0 = (n % 4) / 4,
    v1 = 1 - Math.floor(n / 4) / 3;
  for (const [y, back] of B.plates) {
    const m = back ? 1 : -1,
      V = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([a, b]) => {
        const q = B.end(0, y, back, 0.016);
        return [a * 0.165 * m, y + b * 0.0825, q[2], u0 + (a + 1) / 8, v1 - (1 - b) / 6];
      });
    for (const i of [0, 1, 2, 0, 2, 3]) {
      p.push(V[i][0], V[i][1], V[i][2]);
      u.push(V[i][3], V[i][4]);
      nn.push(0, 0, m);
      g.push(t.litPlate ? 2.2 : back ? 0.3 : 0.03);
    }
  }
  const o = new THREE.BufferGeometry();
  for (const [k, a, w] of [
    ['position', p, 3],
    ['uv', u, 2],
    ['normal', nn, 3],
    ['aG', g, 1],
  ])
    o.setAttribute(k, new THREE.Float32BufferAttribute(a, w));
  return new THREE.Mesh(o, skin);
}

// whoever is driving: head, shoulders and hands, seen through the glass. Hidden until the car moves
const drivers = new Map();
function driver(t, id) {
  let n = 0;
  for (const c of id) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  const [x, y, z] = t.spot || [0.35, 0.45, 0],
    top = [
      [0.06, 0.07, 0.16],
      [0.3, 0.29, 0.27],
      [0.05, 0.05, 0.055],
      [0.22, 0.05, 0.05],
    ][n % 4],
    key = n % 4;
  if (!drivers.has(key)) {
    const b = new Batch(),
      ball = new THREE.SphereGeometry(1, 10, 8),
      put = (a, c, d, w, h, l, col) => b.add(ball, new THREE.Matrix4().makeScale(w, h, l).setPosition(a, c, d), col),
      skin = [0.42, 0.28, 0.2],
      hair = [0.02, 0.016, 0.014];
    put(0, 0.3, 0.13, 0.2, 0.3, 0.13, top);
    put(0, 0.68, 0.12, 0.076, 0.11, 0.09, skin);
    put(0, 0.72, 0.145, 0.086, 0.1, 0.092, hair);
    b.beam([0, 0.5, 0.14], [0, 0.62, 0.13], 0.09, skin);
    for (const m of [1, -1]) {
      b.beam([m * 0.18, 0.46, 0.12], [m * 0.21, 0.26, -0.08], 0.085, top);
      b.beam([m * 0.21, 0.26, -0.08], [m * 0.13, 0.36, -0.34], 0.07, top);
      put(m * 0.13, 0.37, -0.36, 0.035, 0.035, 0.035, skin);
    }
    drivers.set(key, b.mesh(litMat(undefined, 1, 0.004, 0)));
  }
  const d = drivers.get(key),
    m = new THREE.Mesh(d.geometry, d.material),
    room = Math.min(1, (t.H - 0.1 - y) / 0.84);
  m.scale.setScalar(Math.max(0.8, room));
  m.position.set(x, y, z);
  m.userData.body = m.userData.who = 1;
  m.visible = false;
  return m;
}

const bodyMade = new Map(); // everybody else's cars are built once and shared. Yours is built again when you change it
// off: parked, with nothing lit
export function makeCar(name, col, off, extra) {
  const t = extra ? { ...TYPES[name], ...extra } : TYPES[name],
    g = new THREE.Group(),
    hw = t.W / 2,
    wheels = [],
    zz = (f) => (f - 0.5) * t.L;
  const id = [name, col, off ? 1 : 0, JSON.stringify(extra || 0)].join('|');
  let made = bodyMade.get(id);
  if (!made) {
    const s = new Shape(),
      b = new Batch(),
      w = new Shape(),
      gl = [],
      P = [...col, t.shiny ?? 0.075];
    let B;
    if (t.truck) truck(t, s, b, gl, P, w);
    else if (t.kt) keiTruck(t, s, b, gl, P, name + col, w);
    else B = dress(t, name, s, b, gl, P, w, off);
    if (off) {
      b.e = b.e.map((v) => Math.min(0.1, v * 0.05));
      gl.length = 0;
      gl.push({ p: [0, -9, 0], c: [0, 0, 0], s: 0.1 });
    }
    made = {
      geo: s.geo(),
      lit: b.mesh(litMat(undefined, 1, 0.004, 0)),
      glass: w.p.length ? w.geo() : null,
      gl,
      B,
      plate: B?.plates && plates(B, t, name + col),
    };
    if (!extra) bodyMade.set(id, made);
  }
  const wheel = (wg, x, z, m) => {
    const w = new THREE.Mesh(wg, paint);
    w.position.set(m * x, t.r, z);
    if (m < 0) w.rotation.y = Math.PI;
    g.add(w);
    wheels.push([w, m]);
  };
  if (!t.truck) {
    const wg = wheelGeo(t.r, 0.22, t.deep || (t.lamps === 'square' && !t.taxi ? 0.07 : 0.03), rimOf(t, name), t.rimCol);
    for (const f of t.wheels) for (const m of [1, -1]) wheel(wg, hw - 0.112 + (t.poke || 0), zz(f), m);
  }
  g.add(new THREE.Mesh(made.geo, paint), new THREE.Mesh(made.lit.geometry, made.lit.material));
  for (const m of g.children.slice(-2)) m.userData.body = 1;
  if (made.glass) {
    const m = new THREE.Mesh(made.glass, pane);
    m.userData.body = 1;
    m.renderOrder = 3;
    g.add(m);
  }
  if (made.plate) g.add(new THREE.Mesh(made.plate.geometry, made.plate.material));
  if (t.truck) {
    const wg = wheelGeo(t.r, 0.3, 0.04, 'steel');
    for (const z of [-4.2, 2.6, 3.8]) for (const m of [1, -1]) wheel(wg, 1.08, z, m);
    const art = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 2.2), artMat());
    art.position.set(-1.262, 2.35, 1.6);
    art.rotation.y = -Math.PI / 2;
    g.add(art);
  }
  if (t.stick && made.B) {
    const m = stickers(made.B, t, t.stick.l, t.stick.name, col);
    if (m) {
      m.userData.body = 1;
      g.add(m);
    }
  }
  const under = shade(t.W + 0.75, t.L + 0.7, 0.8);
  if (t.glow && !off) g.add(underglow(t));
  if (made.B && !t.truck) g.add(driver(t, id));
  g.add(under, glows(made.gl, 0.0045, 0.35), streaks(t));
  if (off) g.children.at(-1).visible = false;
  // how fast it is going as drawn, so the camera knows which lamps to smear
  g.userData.size = t;
  const body = g.children.find((o) => o.userData.body);
  const who = g.children.find((o) => o.userData.who);
  if (body)
    body.onBeforeRender = () => {
      const now = uni.uTime.value,
        e = g.matrixWorld.elements,
        m = g.userData.moved;
      if (!m) g.userData.moved = { x: e[12], z: e[14], at: now, vx: 0, vz: 0 };
      else if (now - m.at > 0.008) {
        const dt = now - m.at;
        m.vx = dt < 0.25 ? (e[12] - m.x) / dt : 0;
        m.vz = dt < 0.25 ? (e[14] - m.z) / dt : 0;
        m.x = e[12];
        m.z = e[14];
        m.at = now;
        // somebody is at the wheel once it has moved. They stay put at a red light
        if (who) {
          if (dt < 0.25 && Math.hypot(m.vx, m.vz) > 0.8) m.drove = now;
          who.visible = m.drove !== undefined && now - m.drove < (g.userData.own ? 1.5 : 25);
        }
      }
    };
  g.traverse((o) => {
    o.frustumCulled = false;
  });
  return { g, wheels, t, name, col, under, shine: g.children.slice(-2) };
}

// neon under the sills: a pool of its own colour on the road, brightest just past the edge of the car
const pools = new Map();
function underglow(t) {
  const key = t.glow.join() + t.W + t.L;
  let made = pools.get(key);
  if (!made) {
    const v = document.createElement('canvas');
    v.width = 128;
    v.height = 256;
    const c = v.getContext('2d');
    c.filter = 'blur(12px)';
    c.strokeStyle = '#fff';
    c.lineWidth = 17;
    c.beginPath();
    c.roundRect(30, 30, 68, 196, 26);
    c.stroke();
    c.globalAlpha = 0.45;
    c.fillStyle = '#fff';
    c.fillRect(32, 32, 64, 192);
    const tex = new THREE.CanvasTexture(v);
    made = [
      new THREE.PlaneGeometry(t.W * 1.9, t.L * 1.35).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: tex,
        color: new THREE.Color(...t.glow).multiplyScalar(1.15),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    ];
    pools.set(key, made);
  }
  const m = new THREE.Mesh(...made);
  m.position.y = 0.035;
  m.renderOrder = 2;
  return m;
}
// what other people have done to theirs, for meets: a handful of looks handed out by number, about half the cars in a row
const DONE = [
  { art: 1, glow: 1 },
  { rear: 1, doors: 1 },
  { art: 4, tiger: 1, roof: 2 },
  { rear: 4, glow: 3 },
  { doors: 2, roof: 1, glow: 2 },
  { art: 3, rear: 5 },
  { art: 2, glow: 4, doors: 1 },
  { roof: 3, rear: 2, tiger: 1 },
];
export function meetLook(i, name) {
  const q = DONE[((i % DONE.length) + DONE.length) % DONE.length],
    l = tidy([]),
    x = { stick: { l, name: '' } };
  l[10] = q.art || 0;
  l[11] = q.rear || 0;
  l[12] = q.roof || 0;
  l[14] = q.doors || 0;
  if (q.glow) x.glow = GLOWC[q.glow];
  if (q.tiger) {
    x.tiger = 1;
    x.wing = TYPES[name].wing || 0.17;
  }
  return x;
}
// your own car, with whatever you've bolted to it
export const lookKey = (S) =>
  [
    S.ride || 's0',
    S.col || 0,
    S.kit?.side || 0,
    ...S.parts.filter((p) => ['deep', 'wing', 'coils'].includes(p)),
    ...tidy(S.look),
    S.look?.[7] === 5 ? S.handle || '' : '',
    ...(S.load || []),
    S.rider || '',
  ].join();
export function ownCar(S) {
  const n = S.ride || 's0',
    t = TYPES[n],
    x = {},
    has = (p) => S.parts.includes(p),
    l = tidy(S.look),
    [paintId, hood, rim, rimc, low] = l;
  let col = t.cols[(S.col || 0) % t.cols.length];
  if (has('deep')) {
    x.deep = 0.11;
    x.r = t.r + 0.01;
  }
  if (has('wing')) x.wing = 0.27;
  const drop = (has('coils') ? 0.045 : 0) + low * STEP_LOW;
  if (drop) for (const k of ['H', 'nose', 'hood', 'cowl', 'belt', 'deck', 'sill']) x[k] = t[k] - drop;
  if (drop) x.sill = Math.max(0.05, x.sill);
  if (paintId) {
    col = PAINT[paintId][1];
    x.shiny = PAINT[paintId][2];
  }
  if (hood === 1) x.odd = null;
  if (hood === 2) x.odd = [0.018, 0.018, 0.02];
  if (rim) {
    x.rim = RIM[rim];
    if (!has('deep') && rim !== 6) x.deep = Math.max(t.deep || 0, 0.045);
  }
  if (rimc) x.rimCol = RIMCOL[RIMC[rimc]];
  if (!stock(l)) x.stick = { l, name: S.handle || '' };
  if (l[13]) x.glow = GLOWC[l[13]];
  if (l[16]) x.litPlate = 1;
  if (l[15]) {
    x.tiger = 1;
    x.wing = x.wing || t.wing || 0.17;
  }
  if (S.kit?.side) x.mirror = S.kit.side;
  const c = makeCar(n, col, false, x);
  c.g.userData.own = 1;
  if (S.load?.length) c.g.add(loadMesh(S.load, t));
  // somebody from the house, in the other seat
  if (S.rider && !t.truck) {
    const p = driver(t, S.rider);
    p.position.x = -p.position.x;
    p.visible = true;
    c.g.add(p);
  }
  // the lamps' glow stays last, which is how parked cars find it to put it out
  c.g.add(...c.shine);
  return c;
}

// A small Japanese recovery truck: the cab sits over the front wheels and the whole bed slides back and tilts
// A flatbed done up the way the art-truck crowd does it: chrome everywhere, a tall visor, a tower behind the cab and lights all round.
// Our own design. No real badges, names or pictures
export function makeTow(col = [0.075, 0.022, 0.23]) {
  const g = new THREE.Group(),
    s = new Shape(),
    b = new Batch(),
    gl = [],
    W = [...col, 0.35],
    CH = [0.34, 0.36, 0.42, 0.75],
    CD = [0.12, 0.13, 0.17, 0.55],
    steel = [0.2, 0.21, 0.22, 0.1],
    wheels = [];
  const PINK = [1, 0.1, 0.55],
    BLUE = [0.12, 0.35, 1],
    CYAN = [0.2, 0.95, 1],
    GRN = [0.2, 1, 0.35],
    VIO = [0.6, 0.18, 1],
    WHT = [0.9, 0.95, 1],
    AMB = [1, 0.55, 0.08];
  // a lit strip: a bright bar with a few soft points along it
  const strip = (a, c, col2, n = 5, size = 0.55, blink = 0) => {
    b.beam(
      a,
      c,
      0.038,
      col2.map((v) => v * 0.8),
      1.0,
    );
    for (let i = 0; i < n; i++) {
      const k = n === 1 ? 0.5 : i / (n - 1);
      gl.push({
        p: a.map((v, j) => v + (c[j] - v) * k),
        c: col2.map((v) => v * 0.55),
        s: size * 0.75,
        b: blink,
        o: -i / n,
      });
    }
  };
  const pn = new Shape();
  cabin(s, pn, W, {
    w: 0.94,
    z0: -3.05,
    z1: -1.4,
    y0: 0.38,
    belt: 1.14,
    top: 2.05,
    lean: 0.3,
    tuck: 0.03,
    round: 0.14,
    wheel: -2.35,
    r: 0.3,
    gap: 0.05,
    half: 0.9,
    post: 0.05,
  });
  for (const m of [1, -1]) {
    s.quad([m * 0.955, 1.1, -3.01], [m * 0.955, 1.1, -1.38], [m * 0.955, 1.17, -1.38], [m * 0.955, 1.17, -3.0], CH);
    // mirrors on long chrome arms
    b.beam([m * 0.94, 1.45, -2.9], [m * 1.28, 1.75, -3.2], 0.04, CH);
    b.beam([m * 0.94, 2.0, -2.7], [m * 1.28, 1.95, -3.2], 0.04, CH);
    s.box(m * 1.3, 1.62, -3.22, 0.1, 0.62, 0.2, CH);
    // the long side of the bed: tank, skirt, rail and its lights
    s.box(m * 0.9, 0.52, -0.55, 0.34, 0.44, 1.2, CH);
    s.box(m * 0.98, 0.46, 0.85, 0.05, 0.28, 1.3, CD);
    s.box(m * 1.0, 0.86, 1.0, 0.08, 0.18, 5.0, CH);
    strip([m * 1.055, 0.93, -1.45], [m * 1.055, 0.93, 3.45], m > 0 ? CYAN : CYAN, 9, 0.6, 0.8);
    strip([m * 1.055, 0.78, -1.45], [m * 1.055, 0.78, 3.45], PINK, 9, 0.5, 0.8);
    for (let i = 0; i < 6; i++) {
      b.box(m * 1.0, 0.54, 0.35 + i * 0.22, 0.04, 0.07, 0.07, AMB, 3);
      gl.push({ p: [m * 1.04, 0.54, 0.35 + i * 0.22], c: AMB.map((v) => v * 0.8), s: 0.3 });
    }
    // underneath
    for (let i = 0; i < 5; i++) gl.push({ p: [m * 0.85, 0.12, -2.6 + i * 1.45], c: VIO.map((v) => v * 0.55), s: 1.7 });
    // the tower behind the cab
    s.box(m * 0.92, 1.9, -1.26, 0.16, 2.05, 0.14, CH);
    strip([m * 1.02, 1.05, -1.26], [m * 1.02, 2.9, -1.26], GRN, 6, 0.55, 0.9);
    // the visor's wings and the roof horns
    s.quad([m * 0.96, 2.12, -2.75], [m * 1.22, 2.3, -3.18], [m * 1.22, 2.78, -3.28], [m * 0.96, 2.55, -2.6], CH);
    b.beam([m * 0.5, 2.46, -1.6], [m * 0.62, 2.72, -2.6], 0.09, CH);
    // ramps, folded short at the back so the load shows
    s.box(m * 0.66, 1.03, 3.52, 0.46, 0.36, 0.07, CD);
    for (let i = 0; i < 2; i++) s.box(m * 0.66, 0.96 + i * 0.14, 3.57, 0.4, 0.04, 0.03, CH);
    strip([m * 0.92, 0.9, 3.58], [m * 0.92, 1.2, 3.58], BLUE, 3, 0.5, 0.8);
    b.box(m * 0.68, 0.74, -3.34, 0.3, 0.16, 0.04, [1, 0.94, 0.8], 5);
    gl.push({ p: [m * 0.68, 0.74, -3.42], c: [1.4, 1.2, 0.9], s: 1.5 });
    b.box(m * 0.72, 0.6, 3.52, 0.3, 0.12, 0.03, RED, 3);
    gl.push({ p: [m * 0.72, 0.6, 3.58], c: [0.6, 0.02, 0.02], s: 0.9 });
  }
  // the big front bumper in tiers, pointed in the middle
  s.box(0, 0.4, -3.14, 2.3, 0.22, 0.34, CH);
  s.box(0, 0.62, -3.12, 2.14, 0.14, 0.28, CD);
  s.box(0, 0.88, -3.09, 1.86, 0.16, 0.12, CH);
  s.box(0, 0.3, -3.36, 1.2, 0.12, 0.2, CH);
  for (let i = -4; i <= 4; i++) s.box(i * 0.24, 0.4, -3.32, 0.04, 0.24, 0.03, CD);
  strip([-1.1, 0.27, -3.3], [1.1, 0.27, -3.3], BLUE, 7, 0.7, 0.9);
  strip([-1.0, 0.53, -3.28], [1.0, 0.53, -3.28], WHT, 6, 0.4);
  strip([-0.85, 0.99, -3.16], [0.85, 0.99, -3.16], PINK, 5, 0.45, 0.7);
  for (const m of [1, -1]) strip([0, 1.02, -3.08], [m * 0.8, 1.14, -3.06], CYAN, 3, 0.4);
  // the visor: deep, tall and leaning out over the glass
  s.quad([-0.98, 2.1, -2.8], [0.98, 2.1, -2.8], [1.16, 2.24, -3.34], [-1.16, 2.24, -3.34], CD);
  s.quad([-1.16, 2.24, -3.34], [1.16, 2.24, -3.34], [1.1, 2.56, -3.4], [-1.1, 2.56, -3.4], CH);
  s.quad([-1.1, 2.56, -3.4], [1.1, 2.56, -3.4], [0.9, 2.62, -2.2], [-0.9, 2.62, -2.2], W);
  s.box(0, 2.34, -2.2, 1.8, 0.45, 0.1, CH);
  strip([-1.12, 2.25, -3.37], [1.12, 2.25, -3.37], VIO, 9, 0.6, 1.0);
  strip([-1.06, 2.56, -3.43], [1.06, 2.56, -3.43], WHT, 7, 0.55, 0.8);
  for (let i = -3; i <= 3; i++) {
    b.box(i * 0.3, 2.4, -3.4, 0.14, 0.14, 0.04, [CYAN, PINK, AMB][(i + 3) % 3], 3);
    gl.push({ p: [i * 0.3, 2.4, -3.45], c: [CYAN, PINK, AMB][(i + 3) % 3], s: 0.45, b: 1.2, o: i / 7 });
  }
  strip([-0.85, 2.66, -2.25], [0.85, 2.66, -2.25], PINK, 5, 0.6, 1.1);
  s.box(0, 1.3, -1.38, 1.9, 0.9, 0.06, CH);
  s.box(0, 2.86, -1.26, 2.05, 0.16, 0.16, CH);
  s.box(0, 2.45, -1.26, 1.7, 0.6, 0.08, CD);
  strip([-1.0, 2.97, -1.26], [1.0, 2.97, -1.26], CYAN, 7, 0.65, 1.0);
  s.box(0, 0.9, -3.06, 1.5, 0.16, 0.02, BLACK);
  s.box(0, 0.84, 1.0, 1.98, 0.08, 5.0, [0.3, 0.31, 0.31, 0.12]);
  s.box(0, 0.62, 0.8, 0.9, 0.22, 4.4, BLACK);
  for (let i = 0; i < 12; i++) s.box(0, 0.888, -1.2 + i * 0.4, 1.7, 0.015, 0.05, steel);
  s.box(0, 1.02, -1.1, 0.42, 0.24, 0.3, steel);
  strip([-0.95, 0.86, 3.54], [0.95, 0.86, 3.54], VIO, 6, 0.55, 0.8);
  b.box(0, 2.72, -1.9, 1.24, 0.13, 0.26, [0.5, 0.36, 0.03]);
  g.add(new THREE.Mesh(s.geo(), paint), b.mesh(litMat(undefined, 1, 0.004, 0)), new THREE.Mesh(pn.geo(), pane));
  g.children.at(-1).renderOrder = 3;
  // painted cab sides and the name board on the tower
  const flat = (tex, w, h, x, y, z, ry, glow = 0.3) => {
    const q = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.ShaderMaterial({
        uniforms: { ...uni, uT: { value: tex } },
        side: THREE.DoubleSide,
        vertexShader:
          'varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader:
          LAMPS +
          `varying vec2 vU; varying vec3 vW; uniform sampler2D uT; void main(){ gl_FragColor = vec4(fog(pow(texture2D(uT, vU).rgb, vec3(2.2)) * (${glow.toFixed(2)} + lampLight(vW, vec3(0, 1, 0))), distance(cameraPosition, vW), 0.004), 1.0); }`,
      }),
    );
    q.position.set(x, y, z);
    q.rotation.y = ry;
    g.add(q);
  };
  const art = canvasTex(384, 160, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#2a1166');
    gr.addColorStop(0.5, '#d8354f');
    gr.addColorStop(0.85, '#ffb347');
    c.fillStyle = gr;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff1c0';
    c.beginPath();
    c.arc(w * 0.72, h * 0.62, 34, 0, 7);
    c.fill();
    for (let r = 0; r < 3; r++)
      for (let i = -1; i < 10; i++) {
        const x = i * 44 + (r % 2) * 22,
          y = h - 34 + r * 13;
        for (const [q, cl] of [
          [23, '#fff'],
          [19, '#0d4fa8'],
          [13, '#fff'],
          [9, '#1b78d6'],
        ]) {
          c.fillStyle = cl;
          c.beginPath();
          c.arc(x, y + 14, q, 0, 7);
          c.fill();
        }
      }
    c.strokeStyle = '#ffd54a';
    c.lineWidth = 8;
    c.strokeRect(4, 4, w - 8, h - 8);
    c.font = '900 50px "Noto Sans JP", sans-serif';
    c.textAlign = 'center';
    c.lineWidth = 8;
    c.strokeStyle = '#7a0a1c';
    c.strokeText('流れ星', 130, 62);
    c.fillStyle = '#fff';
    c.fillText('流れ星', 130, 62);
  });
  const board2 = canvasTex(384, 96, (c, w, h) => {
    c.fillStyle = '#8a0c14';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#ffd54a';
    c.lineWidth = 8;
    c.strokeRect(5, 5, w - 10, h - 10);
    c.fillStyle = '#fff6d8';
    c.font = '900 56px "Noto Sans JP", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('北海流星丸', w / 2, h / 2 + 2);
  });
  for (const m of [1, -1]) flat(art, 0.52, 0.42, m * 0.962, 0.86, -1.73, (m * Math.PI) / 2, 0.45);
  flat(board2, 1.6, 0.4, 0, 2.45, -1.31, Math.PI, 0.7);
  flat(board2, 1.6, 0.4, 0, 2.45, -1.21, 0, 0.7);
  const wg = wheelGeo(0.3, 0.2, 0.02, 'steel'),
    wh = [
      [-2.35, 0.3],
      [1.7, 0.3],
      [2.35, 0.3],
    ];
  for (const [z] of wh)
    for (const m of [1, -1]) {
      const w = new THREE.Mesh(wg, paint);
      w.position.set(m * 0.84, 0.3, z);
      if (m < 0) w.rotation.y = Math.PI;
      g.add(w);
      wheels.push([w, m]);
    }
  const spin = glows([-0.45, 0.45].map((x) => ({ p: [x, 2.78, -1.9], c: [3.2, 1.7, 0.2], s: 3.2, b: 1.1 }))),
    lights = glows(gl, 0.0045);
  g.add(lights, spin);
  g.traverse((o) => {
    o.frustumCulled = false;
  });
  return {
    g,
    wheels,
    t: { r: 0.3, L: 6.6, W: 2.2, H: 2.9, snd: [44, 3, 'sawtooth'] },
    bed: 0.9,
    back: 1.05,
    beacon: spin,
    lights,
    name: 'tow',
  };
}

// Light on the wet road: red behind, white ahead.
let sm;
function streaks(t) {
  sm =
    sm ||
    new THREE.ShaderMaterial({
      uniforms: uni,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: `attribute vec3 color; varying vec3 vC, vW; varying vec2 vU; void main(){ vC = color; vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader:
        LAMPS +
        `varying vec3 vC, vW; varying vec2 vU; void main(){ float e = pow(max(1.0 - abs(vU.x * 2.0 - 1.0), 0.0), 1.5) * pow(clamp(1.0 - vU.y, 0.0, 1.0), 2.0) * smoothstep(0.0, 0.22, vU.y); float w = 0.75 + 0.25 * sin(vW.z * 9.0) * sin(vW.x * 13.0); gl_FragColor = vec4(vC * e * w * (1.0 - tun(vW.z) * 0.6) * (0.35 + uDamp * 1.95), 1.0); }`,
    });
  const p = [],
    c = [],
    u = [];
  const q = (x0, x1, z0, z1, wide, col) => {
    const y = 0.02;
    const V = [
      [x0, y, z0, 0, 0],
      [x1, y, z0, 1, 0],
      [x1 + wide, y, z1, 1, 1],
      [x0 - wide, y, z1, 0, 1],
    ];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      p.push(V[i][0], V[i][1], V[i][2]);
      c.push(...col);
      u.push(V[i][3], V[i][4]);
    }
  };
  const h = t.W / 2;
  for (const m of [1, -1]) {
    q(m * h * 0.7 - 0.5, m * h * 0.7 + 0.5, t.L / 2 - 0.9, t.L / 2 + 4.4, 0.35, [0.55, 0.018, 0.01]);
    q(m * h * 0.6 - 0.7, m * h * 0.6 + 0.7, -t.L / 2, -t.L / 2 - 15, 1.6, [0.3, 0.26, 0.19]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  return new THREE.Mesh(g, sm);
}

function keiTruck(t, s, b, gl, P, key, pane) {
  const hw = t.W / 2,
    zn = -t.L / 2,
    cab = zn + 1.12,
    trim = [0.05, 0.05, 0.055];
  // cab: a tub to the waist, pillars and glass above, a roof
  cabin(s, pane, P, {
    w: hw,
    z0: zn,
    z1: cab,
    y0: 0.3,
    belt: 1.03,
    top: 1.72,
    lean: 0.17,
    tuck: 0.07,
    round: 0.13,
    wheel: (t.wheels[0] - 0.5) * t.L,
    r: t.r,
    half: 0.94,
    post: 0.05,
  });
  for (const m of [1, -1]) {
    b.box(m * (hw + 0.07), 1.2, zn + 0.12, 0.05, 0.2, 0.14, trim);
    b.box(m * (hw - 0.26), 0.76, zn - 0.002, 0.27, 0.19, 0.03, trim);
    b.box(m * (hw - 0.26), 0.76, zn - 0.012, 0.2, 0.12, 0.03, [1, 0.94, 0.8], 4);
    gl.push({ p: [m * (hw - 0.26), 0.76, zn - 0.05], c: [1.3, 1.15, 0.85], s: 1.3 });
    b.box(m * (hw - 0.12), 0.6, t.L / 2 + 0.012, 0.14, 0.12, 0.02, [0.9, 0.03, 0.02], 2.6);
    gl.push({ p: [m * (hw - 0.12), 0.6, t.L / 2 + 0.05], c: [0.6, 0.02, 0.02], s: 0.5 });
  }
  s.box(0, 0.4, zn + 0.01, t.W * 0.86, 0.15, 0.1, TRIM);
  for (const m of [1, -1]) b.box(m * (hw - 0.055), 0.76, zn + 0.09, 0.05, 0.14, 0.05, [1, 0.45, 0.05], 0.6);
  b.box(0, 0.62, zn - 0.014, 0.5, 0.06, 0.02, trim);
  b.box(0, 0.52, zn - 0.02, 0.33, 0.165, 0.01, t.plate, 0.5);
  b.box(0, 0.42, t.L / 2 + 0.02, 0.33, 0.165, 0.01, t.plate, 0.5);
  // the frame, the bed, its three drop sides and the guard rail behind the cab
  s.box(0, 0.42, 0.3, t.W - 0.3, 0.16, t.L - 1.0, BLACK);
  const z0 = cab + 0.04,
    z1 = t.L / 2,
    mid = (z0 + z1) / 2,
    len = z1 - z0;
  s.box(0, 0.64, mid, t.W, 0.07, len, P);
  for (const m of [1, -1]) s.box(m * (hw - 0.02), 0.82, mid, 0.04, 0.3, len, P);
  s.box(0, 0.82, z1 - 0.02, t.W, 0.3, 0.04, P);
  for (const x of [-hw + 0.08, -0.22, 0.22, hw - 0.08]) b.box(x, 1.2, z0 + 0.03, 0.03, 0.46, 0.03, [0.4, 0.41, 0.43]);
  b.box(0, 1.44, z0 + 0.03, t.W - 0.12, 0.035, 0.035, [0.4, 0.41, 0.43]);
  // what's in the back depends on whose it is
  const load = [...key].reduce((n, q) => n + q.charCodeAt(0), 0) % 3;
  if (load === 1)
    for (const [x, z, col] of [
      [-0.35, 0.2, [0.55, 0.36, 0.04]],
      [0.2, 0.35, [0.04, 0.2, 0.45]],
      [-0.1, 0.9, [0.55, 0.36, 0.04]],
    ])
      b.box(x, 0.83, z, 0.48, 0.3, 0.42, col);
  if (load === 2) {
    for (let i = 0; i < 3; i++) b.box(0.25, 0.74 + i * 0.17, 0.95, 0.56, 0.16, 0.56, [0.025, 0.025, 0.028]);
    b.box(-0.35, 0.78, 0.55, 0.3, 0.2, 1.3, [0.3, 0.2, 0.1]);
  }
}
function truck(t, s, b, gl, P, pane) {
  const chrome = [0.45, 0.45, 0.47, 0.45],
    w = 1.22;
  cabin(s, pane, P, {
    w: 1.2,
    z0: -5.62,
    z1: -3.5,
    y0: 0.42,
    belt: 1.75,
    top: 2.85,
    lean: 0.16,
    tuck: 0.05,
    round: 0.2,
    wheel: -4.2,
    r: t.r,
    gap: 0.09,
    half: 0.62,
    post: 0.08,
  });
  s.box(0, 0.62, -5.6, 2.5, 0.5, 0.5, chrome);
  s.box(0, 2.35, 1.6, 2.5, 2.5, 8.2, [0.5, 0.5, 0.5, 0.1]);
  s.box(0, 0.75, 0.6, 2.3, 0.35, 9, BLACK);
  s.box(0, 0.72, 0, 2.44, 0.28, 5, chrome);
  s.box(0, 3.2, -4.8, 2.3, 0.5, 0.9, P);
  const hue = [
    [1, 0.35, 0.05],
    [0.1, 0.9, 0.3],
    [0.15, 0.4, 1],
    [1, 0.1, 0.35],
    [0.7, 0.2, 1],
  ];
  for (let i = 0; i < 22; i++)
    for (const m of [1, -1])
      for (const [y, k] of [
        [1.0, 0],
        [3.62, 1],
      ]) {
        const z = -2.4 + i * 0.385,
          c = hue[(i + k * 2) % 5];
        gl.push({ p: [m * (w + 0.05), y, z], c: c.map((v) => v * 1.5), s: 0.85, b: 0.8, o: -i / 11 });
      }
  for (let i = 0; i < 9; i++)
    gl.push({ p: [-1 + i * 0.25, 3.52, -5.3], c: hue[i % 5].map((v) => v * 1.6), s: 0.9, b: 0.8, o: i / 5 });
  for (const m of [1, -1]) {
    for (let i = 0; i < 6; i++)
      gl.push({ p: [m * 1.23, 1.05 + i * 0.35, -3.6], c: [1.4, 0.75, 0.2], s: 0.8, b: 0.8, o: i / 6 });
    for (let i = 0; i < 4; i++) {
      b.box(m * (0.45 + i * 0.2), 0.85, 5.72, 0.16, 0.16, 0.04, RED, 3.2);
      gl.push({ p: [m * (0.45 + i * 0.2), 0.85, 5.78], c: [0.6, 0.02, 0.02], s: 0.8 });
    }
    b.box(m * 0.85, 0.85, -5.66, 0.4, 0.2, 0.06, [1, 0.94, 0.8], 5);
    gl.push({ p: [m * 0.85, 0.85, -5.8], c: [1.4, 1.25, 0.95], s: 1.8 });
  }
}
let am;
function artMat() {
  // the painted side: a sunset, waves and cranes, our own picture
  if (am) return am;
  const tex = canvasTex(1024, 300, (c, w, h, k = 1) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#2a1166');
    g.addColorStop(0.45, '#d8354f');
    g.addColorStop(0.75, '#ffb347');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff1c0';
    c.beginPath();
    c.arc(w * 0.68, h * 0.62, 78, 0, 7);
    c.fill();
    c.fillStyle = '#3a2a72';
    c.beginPath();
    c.moveTo(60, h);
    c.lineTo(300, 70);
    c.lineTo(345, 92);
    c.lineTo(385, 66);
    c.lineTo(640, h);
    c.fill();
    c.fillStyle = '#fff';
    c.beginPath();
    c.moveTo(253, 118);
    c.lineTo(300, 70);
    c.lineTo(345, 92);
    c.lineTo(385, 66);
    c.lineTo(440, 122);
    c.lineTo(400, 108);
    c.lineTo(365, 136);
    c.lineTo(330, 106);
    c.lineTo(290, 138);
    c.fill();
    for (let r = 0; r < 4; r++)
      for (let i = -1; i < 16; i++) {
        const x = i * 76 + (r % 2) * 38,
          y = h - 62 + r * 22;
        for (const [q, col] of [
          [40, '#fff'],
          [34, '#0d4fa8'],
          [24, '#fff'],
          [18, '#1b78d6'],
        ]) {
          c.fillStyle = col;
          c.beginPath();
          c.arc(x, y + 24, q, 0, 7);
          c.fill();
        }
      }
    if (k >= 2) {
      // Corrugated box-truck panel seams and rivets
      for (let sx = 128; sx < w; sx += 128) {
        c.fillStyle = 'rgba(0,0,0,0.22)';
        c.fillRect(sx, 12, 2, h - 24);
        c.fillStyle = 'rgba(255,255,255,0.14)';
        c.fillRect(sx + 2, 12, 1.5, h - 24);
        for (let ry = 28; ry < h - 20; ry += 36) {
          c.fillStyle = 'rgba(255,245,220,0.35)';
          c.fillRect(sx - 4, ry, 2.5, 2.5);
          c.fillRect(sx + 5, ry, 2.5, 2.5);
        }
      }
    }
    c.strokeStyle = '#ffd54a';
    c.lineWidth = 12;
    c.strokeRect(6, 6, w - 12, h - 12);
    if (k >= 2) {
      c.strokeStyle = '#fff5c0';
      c.lineWidth = 2;
      c.strokeRect(13, 13, w - 26, h - 26);
    }
    c.font = '900 92px "Noto Sans JP", sans-serif';
    c.fillStyle = '#fff';
    c.strokeStyle = '#7a0a1c';
    c.lineWidth = 12;
    c.strokeText('北の夜風', 560, 122);
    c.fillText('北の夜風', 560, 122);
  });
  return (am = new THREE.ShaderMaterial({
    uniforms: { ...uni, uT: { value: tex } },
    side: THREE.DoubleSide,
    vertexShader: `varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader:
      LAMPS +
      `varying vec2 vU; varying vec3 vW; uniform sampler2D uT; void main(){ vec3 a = pow(texture2D(uT, vU).rgb, vec3(2.2)); gl_FragColor = vec4(fog(a * (0.38 + lampLight(vW, vec3(-1, 0, 0))), distance(cameraPosition, vW), 0.004), 1.0); }`,
  }));
}

// The same car as a flat picture from the side, in its own paint: for shop lists, posters and message boards
export function sidePic(c, name, w, h, col = 0) {
  const t = TYPES[name],
    rgb = Array.isArray(col) ? col : t.cols[col] || t.cols[0],
    id = [name, rgb, w, h].join('|');
  let pic = sidePics.get(id);
  if (!pic) {
    pic = carPic(makeCar(name, rgb, true), Math.round(w * 2), Math.round(h * 2));
    if (sidePics.size > 40) sidePics.clear();
    sidePics.set(id, pic);
  }
  c.fillStyle = 'rgba(0,0,0,.35)';
  c.beginPath();
  c.ellipse(w / 2, h - 14, pic.half / 2, 6, 0, 0, 7);
  c.fill();
  c.drawImage(pic, 0, 0, w, h);
}
const sidePics = new Map();
// The real model, turned a little towards you and drawn dot by dot onto a small canvas, so shop lists show the same car
function carPic(car, W, H) {
  const { t, g } = car,
    cs = Math.cos(0.42),
    sn = Math.sin(0.42),
    k = Math.min((W - 40) / (t.L * cs + t.W * sn), (H - 44) / (t.H + 0.3)),
    cv = Object.assign(document.createElement('canvas'), { width: W, height: H }),
    x = cv.getContext('2d'),
    img = x.createImageData(W, H),
    lin = new Float32Array(W * H * 3),
    deep = new Float32Array(W * H).fill(-1e9),
    v = new THREE.Vector3(),
    m = new THREE.Matrix4(),
    sun = new THREE.Vector3(0.1, 0.72, 0.68).normalize();
  g.position.set(0, 0, 0);
  g.updateMatrixWorld(true);
  // seen from the passenger's side: across the picture, up it, and towards you
  const flat = ([X, Y, Z]) => [Z * cs - X * sn, Y + (X * cs + Z * sn) * 0.09, -X * cs - Z * sn];
  const draw = (o, glass) => {
    const a = o.geometry.attributes,
      ix = o.geometry.index,
      hue = a.aC || a.color,
      n = ix ? ix.count : a.position.count,
      P = [[], [], []];
    m.copy(o.matrixWorld);
    for (let i = 0; i < n; i += 3) {
      let q = 0;
      for (let j = 0; j < 3; j++) {
        q = ix ? ix.getX(i + j) : i + j;
        const f = flat(v.fromBufferAttribute(a.position, q).applyMatrix4(m).toArray());
        P[j] = [W / 2 + f[0] * k, H - 28 - f[1] * k, f[2]];
        const e = flat(v.fromBufferAttribute(a.normal, q).transformDirection(m).toArray()),
          s = e[2] < 0 ? -1 : 1,
          up = e[1] * s,
          lit = 0.42 + 0.5 * Math.max(0, up * sun.y + e[2] * s * sun.z + e[0] * s * sun.x),
          shine = glass
            ? 0.05 + 0.2 * Math.max(0, up)
            : (hue.itemSize > 3 && hue.getW(q) > 0 ? 0.3 : 0.05) * Math.max(0, up) ** 2;
        for (const G of ['getX', 'getY', 'getZ']) P[j].push(hue[G](q) * lit * 1.6 + shine);
      }
      const [A, B, C] = P,
        area = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
      if (Math.abs(area) < 1e-6) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(A[0], B[0], C[0]) - 0.5)),
        x1 = Math.min(W - 1, Math.floor(Math.max(A[0], B[0], C[0]) - 0.5)),
        y0 = Math.max(0, Math.ceil(Math.min(A[1], B[1], C[1]) - 0.5)),
        y1 = Math.min(H - 1, Math.floor(Math.max(A[1], B[1], C[1]) - 0.5));
      for (let y = y0; y <= y1; y++)
        for (let X = x0; X <= x1; X++) {
          const r = X + 0.5,
            u = y + 0.5,
            b = ((r - A[0]) * (C[1] - A[1]) - (u - A[1]) * (C[0] - A[0])) / area,
            d = ((B[0] - A[0]) * (u - A[1]) - (B[1] - A[1]) * (r - A[0])) / area,
            e = 1 - b - d;
          if (b < 0 || d < 0 || e < 0) continue;
          const at = y * W + X,
            z = A[2] * e + B[2] * b + C[2] * d;
          if (z <= deep[at]) continue;
          deep[at] = z;
          const keep = glass ? 0.45 : 0;
          for (let p = 0; p < 3; p++)
            lin[at * 3 + p] = lin[at * 3 + p] * keep + (A[3 + p] * e + B[3 + p] * b + C[3 + p] * d) * (glass ? 0.6 : 1);
        }
    }
  };
  const parts = g.children.filter(
    (o) =>
      o.isMesh &&
      !o.userData.who &&
      o.geometry.attributes.normal &&
      (o.geometry.attributes.aC || o.geometry.attributes.color),
  );
  for (const o of parts) if (o.material !== pane) draw(o);
  for (const o of parts) if (o.material === pane) draw(o, true);
  let lo = W,
    hi = 0;
  for (let i = 0; i < W * H; i++) {
    if (deep[i] < -1e8) continue;
    lo = Math.min(lo, i % W);
    hi = Math.max(hi, i % W);
    for (let p = 0; p < 3; p++) img.data[i * 4 + p] = Math.min(1, lin[i * 3 + p]) ** (1 / 2.2) * 255;
    img.data[i * 4 + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  cv.half = (hi - lo) / 2;
  return cv;
}
