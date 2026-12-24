// The bus: window, rain on the glass, curtain, the seat in front, and your own reflection.
import { THREE, LAMPS, uni, Batch, litMat, canvasTex } from './common.js';

export const PANE = { x: 1.2, z0: -1.35, z1: 0.75, y0: 2.02, y1: 3.32 };
export const EYE = new THREE.Vector3(0.6, 2.68, 0);

export function buildBus(worldTex) {
  const scene = new THREE.Scene(),
    off = { value: 0 },
    b = new Batch(),
    P = PANE;
  const wall = [0.17, 0.165, 0.155],
    rubber = [0.018, 0.018, 0.02],
    seat = [0.045, 0.06, 0.13];
  // wall around the window
  b.box(P.x + 0.06, 1.0, -0.5, 0.1, 2 * (P.y0 - 1.0), 8, wall);
  b.box(P.x + 0.06, 3.9, -0.5, 0.1, 2 * (3.9 - P.y1), 8, wall);
  b.box(P.x + 0.06, 2.6, P.z0 - 1.5, 0.1, 2.4, 3.0, wall);
  b.box(P.x + 0.06, 2.6, P.z1 + 1.5, 0.1, 2.4, 3.0, wall);
  for (const [y, h] of [
    [P.y0, 0.05],
    [P.y1, 0.05],
  ])
    b.box(P.x + 0.01, y, -0.3, 0.07, h, 2.2, rubber);
  for (const z of [P.z0, P.z1]) b.box(P.x + 0.01, 2.67, z, 0.07, 1.34, 0.05, rubber);
  b.box(P.x - 0.05, P.y0 - 0.05, -0.3, 0.16, 0.04, 2.3, [0.24, 0.23, 0.21]);
  b.box(0.95, 3.72, -0.4, 0.7, 0.06, 8, [0.12, 0.12, 0.12]);
  b.box(0.61, 3.68, -0.4, 0.03, 0.03, 8, [0.5, 0.48, 0.4]);
  // the curtain, tied back at the rear edge
  const cu = [0.16, 0.075, 0.07];
  let last = null;
  for (let i = 0; i <= 26; i++) {
    const z = P.z1 - 0.34 + i * 0.022,
      x = P.x - 0.06 - 0.028 * Math.sin(i * 1.7);
    const c = cu.map((v) => v * (0.75 + 0.35 * Math.cos(i * 1.7)));
    if (last) b.quad([last[0], 1.95, last[1]], [x, 1.95, z], [x, 3.42, z], [last[0], 3.42, last[1]], c);
    last = [x, z];
  }
  b.box(P.x - 0.075, 2.45, P.z1 - 0.08, 0.09, 0.05, 0.56, [0.35, 0.28, 0.12]);
  b.box(P.x - 0.05, 3.42, -0.3, 0.03, 0.03, 2.4, [0.4, 0.4, 0.4]);
  // the seat in front, with its white headrest cover
  const prof = [
      [1.2, 0.3],
      [1.8, 0.31],
      [2.35, 0.31],
      [2.62, 0.3],
      [2.78, 0.26],
      [2.86, 0.19],
    ],
    cx = 0.68;
  for (let i = 0; i < prof.length - 1; i++) {
    const [y, w] = prof[i],
      [Y, W] = prof[i + 1],
      c = y >= 2.35 ? [0.5, 0.49, 0.45] : seat,
      z = -1.02 - (y - 1.2) * 0.02,
      Z = -1.02 - (Y - 1.2) * 0.02;
    b.quad([cx - w, y, z], [cx + w, y, z], [cx + W, Y, Z], [cx - W, Y, Z], c);
    b.quad([cx + w, y, z], [cx + w, y, z - 0.2], [cx + W, Y, Z - 0.16], [cx + W, Y, Z], c);
    b.quad([cx - w, y, z - 0.2], [cx - w, y, z], [cx - W, Y, Z], [cx - W, Y, Z - 0.16], c);
  }
  b.quad(
    [cx - 0.19, 2.86, -1.053],
    [cx + 0.19, 2.86, -1.053],
    [cx + 0.17, 2.87, -1.2],
    [cx - 0.17, 2.87, -1.2],
    [0.5, 0.49, 0.45],
  );
  b.box(cx, 2.05, -0.99, 0.5, 0.02, 0.03, [0.3, 0.3, 0.3]);
  b.box(cx, 1.92, -0.985, 0.46, 0.24, 0.02, [0.03, 0.035, 0.05]);
  b.box(cx + 0.08, 2.03, -0.975, 0.16, 0.2, 0.01, [0.45, 0.42, 0.3]);
  const m = b.mesh(litMat(off, 0.55));
  scene.add(m);

  const boy = canvasTex(512, 512, (c, w, h, k = 1) => {
    // a soft, tired shape: head, cap of hair, headphones, shoulders
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
    c.filter = 'blur(9px)';
    c.fillStyle = '#6d6a66';
    c.beginPath();
    c.ellipse(256, 520, 178, 150, 0, 0, 7);
    c.fill();
    c.fillStyle = '#8c7a6c';
    c.fillRect(218, 318, 76, 80);
    c.fillStyle = '#b79d89';
    c.beginPath();
    c.ellipse(256, 246, 74, 98, 0, 0, 7);
    c.fill();
    c.fillStyle = '#1c1716';
    c.beginPath();
    c.ellipse(256, 176, 88, 62, 0, 0, 7);
    c.fill();
    c.fillRect(170, 176, 24, 66);
    c.fillRect(318, 176, 24, 66);
    c.filter = 'blur(6px)';
    if (k >= 2) {
      c.strokeStyle = 'rgba(220,210,198,0.22)';
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(256, 176, 86, 60, 0, Math.PI * 1.15, Math.PI * 1.85);
      c.stroke();
    }
    c.fillStyle = '#4b3b34';
    c.beginPath();
    c.ellipse(226, 240, 15, 7, 0, 0, 7);
    c.ellipse(287, 240, 15, 7, 0, 0, 7);
    c.fill();
    c.beginPath();
    c.ellipse(256, 300, 20, 5, 0, 0, 7);
    c.fill();
    c.strokeStyle = '#8b8f96';
    c.lineWidth = 11;
    c.beginPath();
    c.arc(256, 226, 102, Math.PI * 1.04, Math.PI * 1.96);
    c.stroke();
    c.fillStyle = '#5d626a';
    c.beginPath();
    c.ellipse(160, 246, 18, 32, 0, 0, 7);
    c.ellipse(352, 246, 18, 32, 0, 0, 7);
    c.fill();
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(168, 280);
    c.quadraticCurveTo(190, 420, 250, 500);
    c.stroke();
    c.filter = 'none';
  });
  const glass = new THREE.ShaderMaterial({
    uniforms: {
      ...uni,
      uOff: off,
      uWorld: { value: worldTex },
      uRes: { value: new THREE.Vector2() },
      uBoy: { value: boy },
      uWet: { value: 1 },
      uRun: { value: 0 },
      uFogged: { value: 0 },
    },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader:
      LAMPS +
      `varying vec3 vP; uniform float uOff, uWet, uRun; uniform sampler2D uWorld, uBoy; uniform vec2 uRes;
      vec3 h3(vec2 p){ vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
      // resting drops; xy is the lens bend, z how much drop is here
      vec3 still(vec2 p, float cell, float t){ vec2 i = floor(p / cell), f = p / cell - i - 0.5; vec3 r = h3(i + 17.0);
        vec2 d = f - (r.xy - 0.5) * 0.6; float life = fract(r.z * 7.0 + t * (0.03 + r.x * 0.05)); float R = (0.08 + 0.24 * r.z * r.z) * smoothstep(0.0, 0.08, life) * smoothstep(1.0, 0.75, life);
        float m = smoothstep(R, R * 0.55, length(d)); return vec3(d / max(R, 0.01) * m, m); }
      // drops the wind drags back along the glass
      vec3 run(vec2 p, float t){ float a = -0.30; p = mat2(cos(a), sin(a), -sin(a), cos(a)) * p; vec2 c = vec2(0.62, 0.052); float row = floor(p.y / c.y); vec3 rr = h3(vec2(row, 5.0));
        p.x -= t * (0.10 + 0.22 * rr.x) + rr.y * 9.0; float col = floor(p.x / c.x); vec3 r = h3(vec2(col, row)); vec2 f = vec2(p.x / c.x - col, p.y / c.y - row - 0.5);
        f.y += sin(p.x * 34.0 + r.x * 6.0) * 0.10; vec2 d = vec2((f.x - 0.86) * c.x, f.y * c.y); float on = step(r.z, 0.42);
        float m = smoothstep(0.0095, 0.005, length(d * vec2(0.8, 1.0))) * on; float tail = smoothstep(0.1, 0.86, f.x) * step(f.x, 0.86) * smoothstep(0.0055, 0.002, abs(d.y)) * on;
        return vec3(d / 0.0095 * m + vec2(0.0, d.y / 0.0055) * tail * 0.6, max(m, tail * 0.55)); }
      void main(){ vec2 q = vec2(vP.z, vP.y); vec2 uv = gl_FragCoord.xy / uRes;
        vec3 a = still(q, 0.036, uTime) + still(q + 3.7, 0.019, uTime * 1.3) * 0.8, r = run(q, uRun) + run(q * 1.35 + 5.0, uRun * 1.2) * 0.9;
        vec2 n = (a.xy + r.xy) * uWet; float wet = clamp((a.z + r.z) * uWet, 0.0, 1.0);
        vec3 c = texture2D(uWorld, clamp(uv - n * vec2(0.055, 0.075), 0.002, 0.998)).rgb;
        c = min(c, vec3(4.0)); vec3 soft = vec3(0.0); for (int i = 0; i < 4; i++) { float g = float(i) * 1.571 + 0.6; soft += min(texture2D(uWorld, uv + vec2(cos(g), sin(g)) * vec2(0.006, 0.010)).rgb, vec3(3.0)); }
        c = mix(c, soft * 0.25, 0.16 * uWet) * (1.0 - wet * 0.10);
        c += (soft * 0.05 + 0.006) * wet * smoothstep(0.2, 1.0, n.y);
        // the cabin, mirrored in the glass
        vec3 cam = cameraPosition, v = vP - cam; vec2 m = cam.zy + v.zy * 2.0 - vec2(cam.z, 2.68);
        vec3 L = lampLight(vec3(0.6, 2.7, uOff), normalize(vec3(1.0, 0.35, 0.0))); float lum = 0.030 + dot(L, vec3(0.33)) * 0.42;
        vec2 b = vec2(-m.x, m.y + 0.07) / 0.86 + 0.5; vec3 face = b.x > 0.0 && b.x < 1.0 && b.y > 0.0 && b.y < 1.0 ? pow(texture2D(uBoy, b).rgb, vec3(2.2)) : vec3(0.0);
        float edge = pow(max(1.0 - abs(normalize(v).x), 0.0), 3.0);
        c += face * (L * 0.30 + vec3(0.030, 0.034, 0.045)) * (0.9 + edge);
        float strip = smoothstep(0.05, 0.0, abs(m.y - 1.02 + 0.10 * m.x)) * step(fract(m.x * 0.8), 0.7); c += vec3(0.10, 0.11, 0.12) * strip * 0.5;
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [P.x, P.y0, P.z0, P.x, P.y0, P.z1, P.x, P.y1, P.z1, P.x, P.y0, P.z0, P.x, P.y1, P.z1, P.x, P.y1, P.z0],
      3,
    ),
  );
  const pane = new THREE.Mesh(g, glass);
  glass.side = THREE.DoubleSide;
  pane.frustumCulled = false;
  scene.add(pane);
  return { scene, off, glass };
}
