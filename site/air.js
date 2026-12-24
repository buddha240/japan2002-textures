// Small things in the night air: the haze under a lamp, the moths that live in it, and shop flags that flap a bit. One draw each, all moved by the shader.
import { THREE, LAMPS, uni, canvasTex } from './common.js';

// list: { p: [x, y, z] (the lamp), r: radius on the ground, c: colour }
export function haze(list) {
  const p = [],
    c = [],
    u = [],
    n = 20;
  for (const {
    p: [x, y, z],
    r,
    c: col,
    r0 = 0.25,
  } of list)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832,
        b = ((i + 1) / n) * 6.2832,
        V = [
          [a, r0, y, 0],
          [b, r0, y, 0],
          [b, r, 0.02, 1],
          [a, r, 0.02, 1],
        ];
      for (const k of [0, 1, 2, 0, 2, 3]) {
        const [t, q, h, v] = V[k];
        p.push(x + Math.cos(t) * q, h, z + Math.sin(t) * q);
        c.push(...col);
        u.push(Math.cos(t), v, Math.sin(t));
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setAttribute('aU', new THREE.Float32BufferAttribute(u, 3));
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: uni,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader:
        'attribute vec3 color, aU; varying vec3 vC, vU, vW; void main(){ vC = color; vU = aU; vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime, uFine; varying vec3 vC, vU, vW; void main(){ vec2 v = normalize(cameraPosition.xz - vW.xz); float e = abs(dot(normalize(vU.xz), v)); float wisp = uFine > 0.5 ? (0.9 + 0.1 * sin(vW.y * 4.2 - uTime * 0.6 + vU.z * 5.0)) : 1.0; float k = e * e * pow(clamp(1.0 - vU.y, 0.0, 1.0), 1.6) * (0.85 + 0.15 * sin(vW.y * 1.3 + uTime * 0.25 + vU.x * 3.0)) * wisp; gl_FragColor = vec4(vC * k, 1.0); }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 3;
  return m;
}

// at: [[x, y, z, how many]]. They only come out when it's warm: set .visible
export function moths(at) {
  const p = [],
    s = [];
  for (const [x, y, z, n] of at)
    for (let i = 0; i < n; i++) {
      p.push(x, y, z);
      s.push(i * 1.7 + x, 0.4 + ((i * 0.37) % 1), i);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 3));
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: uni,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 aS; uniform float uTime, uH; varying float vF; void main(){ float t = uTime * (1.1 + aS.y) + aS.x * 5.0, r = 0.35 + aS.y * 0.8; vec3 q = position + vec3(sin(t * 1.3) * r + sin(t * 5.1) * 0.12, -0.35 + sin(t * 1.9 + aS.x) * 0.4 + sin(t * 7.3) * 0.06, cos(t * 1.1 + aS.z) * r); vF = 0.55 + 0.45 * sin(uTime * 38.0 + aS.x * 9.0); vec4 v = modelViewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = max(1.5, uH * 0.045 / -v.z); }`,
      fragmentShader:
        'varying float vF; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(vec3(1.0, 0.86, 0.6) * vF * 0.7, 1.0); }',
    }),
  );
  m.frustumCulled = false;
  return m;
}

// tall cloth flags on poles outside a shop. at: [[x, z, turn]]
export function flags(at, draw) {
  const p = [],
    u = [],
    q = [],
    n = 8,
    W = 0.52,
    H = 1.7,
    Y = 0.55;
  for (const [x, z, a] of at)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 4; j++) {
        const V = (k, l) => {
          const s = (k / 4) * W;
          p.push(x + Math.cos(a) * s, Y + (l / n) * H, z - Math.sin(a) * s);
          u.push(k / 4, l / n);
          q.push(-Math.sin(a), -Math.cos(a), x);
        };
        V(j, i);
        V(j + 1, i);
        V(j + 1, i + 1);
        V(j, i);
        V(j + 1, i + 1);
        V(j, i + 1);
      }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 3));
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...uni, uT: { value: canvasTex(128, 420, draw) } },
      side: THREE.DoubleSide,
      vertexShader: `attribute vec3 aQ; varying vec2 vU; varying vec3 vW; uniform float uTime; void main(){ vU = uv; float w = uv.x * (0.10 + 0.05 * sin(uTime * 0.7 + aQ.z)); vec3 q = position + vec3(aQ.x, 0.0, aQ.y) * w * sin(uTime * 4.0 + uv.x * 5.0 + uv.y * 4.0 + aQ.z * 2.0); vec4 v = modelMatrix * vec4(q, 1.0); vW = v.xyz; gl_Position = projectionMatrix * viewMatrix * v; }`,
      fragmentShader:
        LAMPS +
        `varying vec2 vU; varying vec3 vW; uniform sampler2D uT; void main(){ vec2 k = gl_FrontFacing ? vU : vU; vec3 a = pow(texture2D(uT, k).rgb, vec3(2.2)); if (uFine > 0.5) { float fold = 0.92 + 0.12 * sin(vU.x * 16.0 + vU.y * 6.0 + uTime * 3.2); a *= fold; } vec3 V = normalize(cameraPosition - vW); gl_FragColor = vec4(fog(a * (uAmb * 1.5 + lampLight(vW, normalize(vec3(V.x, 0.4, V.z)))), distance(cameraPosition, vW), 0.004), 1.0); }`,
    }),
  );
  m.frustumCulled = false;
  return m;
}
