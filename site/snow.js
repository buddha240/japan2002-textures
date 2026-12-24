// Low banks of snow along both edges of a track or a pass. They rise as the snow builds up and sink as it melts.
import { THREE, uni, LAMPS } from './common.js';
let mat;
export function banks(T, open) {
  mat ||= new THREE.ShaderMaterial({
    uniforms: uni,
    side: THREE.DoubleSide,
    vertexShader:
      'attribute float aH; uniform float uSnow; varying vec3 vW; varying float vK; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); float k = 0.75 + 0.25 * sin(w.x * 0.9) * sin(w.z * 1.3); w.y += aH * uSnow * k - 0.03; vW = w.xyz; vK = k; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader:
      LAMPS +
      'varying vec3 vW; varying float vK; void main(){ vec3 c = vec3(0.60, 0.63, 0.68) * (0.86 + 0.14 * vK) * (uAmb + lampLight(vW, vec3(0.0, 1.0, 0.0)) * 1.25); gl_FragColor = vec4(fog(c, length(cameraPosition - vW), 0.004), 1.0); }',
  });
  const pos = [],
    h = [],
    N = T.N,
    last = open ? N - 1 : N;
  for (let i = 0; i < last; i++)
    for (const e of [-1, 1]) {
      const row = (o) => {
          const w = e < 0 ? o.l : o.r;
          return [
            [T.pt(o, e * (w - 0.25)), 0],
            [T.pt(o, e * (w + 0.35)), 0.42],
            [T.pt(o, e * (w + 1.15)), 0],
          ];
        },
        a = row(T.at(i)),
        b = row(T.at(i + 1));
      for (let k = 0; k < 2; k++)
        for (const [p, y] of [a[k], a[k + 1], b[k + 1], a[k], b[k + 1], b[k]]) {
          pos.push(p[0], p[1], p[2]);
          h.push(y);
        }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aH', new THREE.Float32BufferAttribute(h, 1));
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  m.visible = false;
  return m;
}
