// The Bayshore Route at night, Narita side to Haneda, squeezed into 3.4 km. x is right, the bus drives toward -z.
import { THREE, LAMPS, uni, Batch, litMat, glows, canvasTex, signMat, rng, TUNNEL, sodium } from './common.js';

const JP = '"Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif';
const GROUND = -9;

const skyMat = () =>
  new THREE.ShaderMaterial({
    uniforms: uni,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }`,
    fragmentShader:
      LAMPS +
      `varying vec3 vD;
    float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
    float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
    void main(){ vec3 d = normalize(vD); float y = max(d.y, 0.0);
      vec3 c = mix(vec3(0.115, 0.058, 0.050), vec3(0.020, 0.017, 0.040), pow(clamp(y * 2.6, 0.0, 1.0), 0.55));
      vec2 q = d.xz / (y + 0.16) * 1.3 + uTime * 0.004; float n = ns(q) * 0.55 + ns(q * 2.3) * 0.3 + ns(q * 5.1) * 0.15 + step(0.5, uFine) * (ns(q * 11.3 - uTime * 0.006) - 0.5) * 0.12;
      c += vec3(0.075, 0.036, 0.034) * smoothstep(0.42, 0.85, n) * exp(-y * 2.2);
      if (d.y < 0.0) c = vec3(0.010, 0.009, 0.015) + c * 0.22;
      gl_FragColor = vec4(c, 1.0); }`,
  });

const roadMat = () =>
  new THREE.ShaderMaterial({
    uniforms: uni,
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader:
      LAMPS +
      `varying vec3 vW;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
    float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
    float line(float x, float c, float w){ float a = fwidth(x) + 0.01; return 1.0 - smoothstep(w, w + a, abs(x - c)); }
    void main(){ vec3 p = vW, v = p - cameraPosition; float d = length(v); float t = tun(p.z);
      float wet = (0.55 + 0.45 * ns(p.xz * vec2(1.1, 0.12))) * (1.0 - t * 0.85);
      float track = 0.8 + 0.2 * cos((p.x) * 6.2832 / 1.8);
      vec3 c = vec3(0.050, 0.048, 0.052) * (0.8 + 0.4 * ns(p.xz * 9.0)) * mix(1.0, track, 0.5);
      float dash = step(fract(p.z / 20.0), 0.4);
      float m = max(max(line(p.x, 1.8, 0.075), line(p.x, 5.4, 0.075)) * dash, max(line(p.x, -1.9, 0.1), line(p.x, 9.1, 0.1)));
      m = max(m, max(max(line(p.x, 14.8, 0.075), line(p.x, 18.4, 0.075)) * dash, line(p.x, 11.2, 0.1)));
      c = mix(c, vec3(0.62), m * 0.85);
      float joint = 1.0 - smoothstep(0.08, 0.2, abs(fract(p.z / 50.0 + 0.5) - 0.5) * 50.0); c *= 1.0 - joint * 0.7;
      vec3 col = c * (vec3(0.05, 0.045, 0.06) + lampLight(p, vec3(0, 1, 0)) * 1.5);
      vec3 r = reflect(v / d, normalize(vec3((ns(p.xz * 3.0) - 0.5) * 0.05, 1.0, (ns(p.zx * 2.1) - 0.5) * 0.08)));
      float f = 0.03 + 0.97 * pow(1.0 - clamp(r.y, 0.0, 1.0), 5.0);
      col += env(p, r, 6.0) * f * wet * 1.7;
      gl_FragColor = vec4(fog(col, d, 0.006), 1.0); }`,
  });

// (local: the windows stay square to a building that has been turned to face a road)
export const towerMat = (flip, local) =>
  new THREE.ShaderMaterial({
    uniforms: uni,
    side: flip ? THREE.DoubleSide : THREE.FrontSide,
    vertexShader: `attribute vec4 aB; varying vec3 vP, vN, vW; flat varying vec4 vB; uniform float uTime;
    void main(){ vB = aB; vec4 w = instanceMatrix * vec4(position, 1.0); vN = normal;
      ${local ? 'vP = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)) - vec3(0.0, 9.0, 0.0);' : 'vP = w.xyz;'}
      ${flip ? 'w.y = -18.6 - w.y; w.x += sin(w.y * 0.8 + uTime * 1.3 + w.z * 0.1) * 0.8;' : ''} vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader:
      LAMPS +
      `varying vec3 vP, vN, vW; flat varying vec4 vB;  // aB: seed, window size, share lit, warmth
    float h(vec3 p){ return fract(sin(dot(p, vec3(12.98, 78.23, 37.7))) * 43758.5); }
    void main(){ float d = distance(cameraPosition, vW); vec3 c = vec3(0.020, 0.018, 0.024) + vec3(0.03, 0.014, 0.008) * exp(-(vP.y + 9.0) * 0.05);
      if (abs(vN.y) < 0.5) { vec2 q = vec2(abs(vN.x) > 0.5 ? vP.z : vP.x, vP.y) / vec2(vB.y, vB.y * 0.95);
        vec2 i = floor(q), f = fract(q), a = fwidth(q); float k = h(vec3(i, vB.x)), row = h(vec3(i.y, vB.x, 3.0));
        float on = step(k, vB.z * (0.5 + row)); float wd = smoothstep(0.12, 0.12 + a.x, f.x) * (1.0 - smoothstep(0.86 - a.x, 0.86, f.x))
          * smoothstep(0.28, 0.28 + a.y, f.y) * (1.0 - smoothstep(0.82 - a.y, 0.82, f.y));
        float far = smoothstep(0.45, 1.1, max(a.x, a.y));
        vec3 tint = mix(vec3(0.62, 0.86, 1.0), vec3(1.0, 0.72, 0.38), step(h(vec3(i, vB.x + 7.0)), vB.w));
        float lamp = on * wd * (0.35 + 0.75 * h(vec3(i, vB.x + 2.0)));
        ${
          local
            ? `// close to, a window is a window: glazing bars, a blind part way down, light pooling low, a sill
        float near = 1.0 - smoothstep(0.02, 0.09, max(a.x, a.y)), blind = h(vec3(i, vB.x + 11.0));
        float bars = max(1.0 - smoothstep(0.012, 0.012 + a.x, abs(f.x - 0.49)), (1.0 - smoothstep(0.009, 0.009 + a.y, abs(f.y - 0.64))) * step(0.5, blind));
        float shade = mix(1.0, 0.42 + 0.1 * step(0.5, fract(f.y * 26.0)), step(0.82 - 0.45 * blind, f.y) * step(0.35, blind));
        lamp *= mix(1.0, (1.0 - 0.75 * bars) * shade * (1.12 - 0.55 * (f.y - 0.28)), near);
        c += vec3(0.05, 0.043, 0.04) * near * step(0.1, f.x) * step(f.x, 0.88) * step(0.25, f.y) * step(f.y, 0.28);
        c *= 1.0 - 0.22 * near * (step(f.y, 0.03) + step(f.x, 0.015));`
            : ''
        }
        c += tint * mix(lamp, vB.z * 0.22, far); }
      ${flip ? 'c *= 0.30 * exp((vW.y + 9.0) * 0.022);' : ''}
      gl_FragColor = vec4(fog(c, d, 0.0011), 1.0); }`,
  });

function towers(list) {
  const g = new THREE.BoxGeometry(1, 1, 1);
  g.translate(0, 0.5, 0);
  const at = new Float32Array(list.length * 4),
    M = new THREE.Matrix4();
  const make = (flip) => {
    const m = new THREE.InstancedMesh(g, towerMat(flip), list.length);
    m.frustumCulled = false;
    return m;
  };
  const a = make(false),
    b = make(true);
  list.forEach((t, i) => {
    M.makeScale(t.w, t.h, t.d).setPosition(t.x, GROUND, t.z);
    a.setMatrixAt(i, M);
    b.setMatrixAt(i, M);
    at.set([t.seed, t.cell, t.lit, t.warm], i * 4);
  });
  g.setAttribute('aB', new THREE.InstancedBufferAttribute(at, 4));
  return [a, b];
}

// the same wheel for the edge of any city: lights at night, a steel ring and little cabins by day
export function ferris(scene, x, y, z, turn, k = 1, day = 0) {
  const g = new THREE.Group(),
    R = 50,
    q = new THREE.MeshBasicMaterial({
      color: new THREE.Color().setRGB(...(day ? [0.5, 0.53, 0.58] : [0.03, 0.03, 0.045])),
      fog: false,
    }),
    add = (geo, f, m = q) => {
      const o = new THREE.Mesh(geo, m);
      f?.(o);
      g.add(o);
      return o;
    };
  add(new THREE.TorusGeometry(R, 0.7, 5, 64));
  add(new THREE.TorusGeometry(R * 0.86, 0.45, 5, 64));
  for (let i = 0; i < 16; i++)
    add(new THREE.BoxGeometry(0.5, R, 0.5), (o) => {
      const a = (i / 16) * 6.283;
      o.position.set((-Math.sin(a) * R) / 2, (Math.cos(a) * R) / 2, 0);
      o.rotation.z = a;
    });
  for (const e of [-1, 1])
    add(new THREE.BoxGeometry(2, 66, 2), (o) => {
      o.position.set(e * 13, -30, 0);
      o.rotation.z = e * 0.42;
    });
  const cabin = new THREE.SphereGeometry(1.9, 7, 5),
    tint = [
      [0.75, 0.16, 0.14],
      [0.85, 0.62, 0.12],
      [0.16, 0.45, 0.62],
      [0.8, 0.8, 0.76],
    ].map(
      (c) =>
        new THREE.MeshBasicMaterial({
          color: new THREE.Color().setRGB(...c.map((v) => v * (day ? 1 : 0.12))),
          fog: false,
        }),
    );
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * 6.283;
    add(cabin, (o) => o.position.set(Math.cos(a) * (R + 2.4), Math.sin(a) * (R + 2.4), 0), tint[i % 4]);
  }
  if (!day) g.add(lights());
  g.position.set(x, y + 58 * k, z);
  g.rotation.y = turn;
  g.scale.setScalar(k);
  g.traverse((o) => {
    o.frustumCulled = false;
  });
  scene.add(g);
  return g;
}
function lights() {
  const pos = [],
    dat = [],
    R = 50;
  for (let k = 0; k < 64; k++)
    for (let j = 1; j <= 16; j++) {
      const a = (k / 64) * Math.PI * 2,
        r = (R * j) / 16;
      pos.push(Math.cos(a) * r, Math.sin(a) * r, 0);
      dat.push(k / 64, j / 16);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aD', new THREE.Float32BufferAttribute(dat, 2));
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: uni,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec2 aD; uniform float uTime, uH; varying vec3 vC;
      vec3 hue(float h){ return clamp(abs(fract(h + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); }
      void main(){ vec4 v = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = clamp(2.6 * uH * projectionMatrix[1][1] * 0.5 / -v.z, 1.5, 12.0);
      float p = floor(uTime / 7.0), k = mod(p, 3.0); float w = k < 0.5 ? aD.y - uTime * 0.35 : k < 1.5 ? aD.x * 2.0 + aD.y * 0.7 - uTime * 0.2 : floor(aD.x * 8.0) / 8.0 + uTime * 0.12;
      float on = k < 0.5 ? smoothstep(0.15, 0.5, fract(w * 1.5)) : 0.9; vC = (hue(w * 0.8) * 1.1 + 0.08) * on * (aD.y > 0.97 ? 1.6 : 0.75); }`,
      fragmentShader: `varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC * max(1.0 - d, 0.0) * 1.3, 1.0); }`,
    }),
  );
  return m;
}
function wheel(scene) {
  // the big Ferris wheel by the bay, all colour
  const m = lights();
  m.position.set(250, 52, -2190);
  m.rotation.y = -0.75;
  m.frustumCulled = false;
  scene.add(m);
  const r = m.clone();
  r.scale.y = -0.8;
  r.position.y = -62;
  r.material = m.material.clone();
  r.material.uniforms = uni;
  r.material.fragmentShader = `varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC * max(1.0 - d, 0.0) * 0.28, 1.0); }`;
  scene.add(r);
}

const greenSign = (jp, en, km) =>
  canvasTex(768, 384, (c, w, h, _tk = 1) => {
    c.fillStyle = '#0b6b45';
    c.beginPath();
    c.roundRect(4, 4, w - 8, h - 8, 26);
    c.fill();
    c.strokeStyle = '#eef6ee';
    c.lineWidth = 9;
    c.beginPath();
    c.roundRect(18, 18, w - 36, h - 36, 18);
    c.stroke();
    c.fillStyle = '#f4fbf4';
    c.textAlign = 'center';
    c.font = `900 128px ${JP}`;
    c.fillText(jp, w / 2, 172, w - 90);
    c.font = `700 66px ${JP}`;
    c.fillText(en, w / 2, 262, w - 90);
    c.font = `700 58px ${JP}`;
    c.fillText(km, w / 2, 338);

    if (_tk >= 2) {
      c.save();
      c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
      c.strokeStyle = 'rgba(255,255,255,0.22)';
      c.lineWidth = 2;
      c.strokeRect(2, 2, w - 4, h - 4);
      c.strokeStyle = 'rgba(0,0,0,0.28)';
      c.lineWidth = 1.5;
      c.strokeRect(5, 5, w - 10, h - 10);
      c.fillStyle = 'rgba(255,255,255,0.35)';
      for (const [_rx, _ry] of [
        [10, 10],
        [w - 13, 10],
        [10, h - 13],
        [w - 13, h - 13],
      ]) {
        c.fillRect(_rx, _ry, 3, 3);
      }
      const _g = c.createLinearGradient(0, 0, 0, h);
      _g.addColorStop(0, 'rgba(255,255,255,0.07)');
      _g.addColorStop(0.5, 'rgba(0,0,0,0)');
      _g.addColorStop(1, 'rgba(0,0,0,0.14)');
      c.fillStyle = _g;
      c.fillRect(0, 0, w, h);
      c.restore();
    }
  });
export const neon = (txt, bg, fg, vertical) =>
  canvasTex(vertical ? 128 : 512, vertical ? 512 : 160, (c, w, h, _tk = 1) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.fillStyle = fg;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.strokeStyle = fg;
    c.lineWidth = 6;
    c.strokeRect(8, 8, w - 16, h - 16);
    if (vertical) {
      const s = Math.min(100, (h - 40) / txt.length);
      c.font = `900 ${s}px ${JP}`;
      [...txt].forEach((ch, i) => c.fillText(ch, w / 2, h / 2 + (i - (txt.length - 1) / 2) * s));
    } else {
      c.font = `900 100px ${JP}`;
      c.fillText(txt, w / 2, h / 2 + 6, w - 50);
    }

    if (_tk >= 2) {
      c.save();
      c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
      c.strokeStyle = 'rgba(255,255,255,0.22)';
      c.lineWidth = 2;
      c.strokeRect(2, 2, w - 4, h - 4);
      c.strokeStyle = 'rgba(0,0,0,0.28)';
      c.lineWidth = 1.5;
      c.strokeRect(5, 5, w - 10, h - 10);
      c.fillStyle = 'rgba(255,255,255,0.35)';
      for (const [_rx, _ry] of [
        [10, 10],
        [w - 13, 10],
        [10, h - 13],
        [w - 13, h - 13],
      ]) {
        c.fillRect(_rx, _ry, 3, 3);
      }
      const _g = c.createLinearGradient(0, 0, 0, h);
      _g.addColorStop(0, 'rgba(255,255,255,0.07)');
      _g.addColorStop(0.5, 'rgba(0,0,0,0)');
      _g.addColorStop(1, 'rgba(0,0,0,0.14)');
      c.fillStyle = _g;
      c.fillRect(0, 0, w, h);
      c.restore();
    }
  });

export function buildWorld(scene) {
  const R = rng(2002),
    b = new Batch(),
    dist = new Batch(),
    lights = [],
    far = [],
    T = [];
  const conc = [0.3, 0.29, 0.28],
    steel = [0.2, 0.21, 0.22],
    dark = [0.05, 0.05, 0.055];
  const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), skyMat());
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  scene.add(sky);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(26, 4300, 1, 60).rotateX(-Math.PI / 2), roadMat());
  road.position.set(9.6, 0, -1700);
  road.frustumCulled = false;
  scene.add(road);

  const inT = (z) => z < TUNNEL[0] && z > TUNNEL[1];
  // lamps, kerbs, median
  for (let z = 200; z > -3700; z -= 40) {
    if (inT(z)) continue;
    b.box(10.2, 4.5, z, 0.16, 9, 0.16, steel);
    b.beam([8.6, 9.15, z], [11.8, 9.15, z], 0.1, steel);
    for (const x of [8.5, 11.9]) {
      b.box(x, 9.1, z, 0.9, 0.12, 0.34, [1, 0.46, 0.03], 9);
      lights.push({ p: [x, 9.0, z], c: sodium(1.6), s: 5.5 });
    }
  }
  for (let z = 200; z > -3700; z -= 10) {
    if (inT(z)) continue;
    b.box(10.2, 0.42, z - 5, 0.5, 0.84, 10, conc);
    b.box(22.3, 0.5, z - 5, 0.3, 1.0, 10, conc);
    if (z < -700) {
      b.box(22.3, 1.35, z - 5, 0.06, 0.06, 10, steel);
      b.box(22.3, 1.15, z, 0.07, 0.5, 0.07, steel);
    }
    lights.push({ p: [9.93, 0.95, z], c: [0.9, 0.42, 0.08], s: 0.32 });
  }
  // the inland stretch: sound walls with gaps, trees and roofs behind
  for (let z = 160; z > -700; z -= 4) {
    const g = ((-z % 210) + 210) % 210;
    if (g > 150) continue;
    b.box(22.5, 1.9, z, 0.18, 1.8, 3.9, [0.24, 0.27, 0.26]);
    b.box(22.5, 3.5, z, 0.1, 1.4, 3.8, [0.1, 0.15, 0.16]);
    b.box(22.45, 2.3, z - 2, 0.24, 4.2, 0.18, steel);
  }
  for (let i = 0; i < 260; i++) {
    const z = 160 - R() * 900,
      x = 30 + R() * 90,
      h = 5 + R() * 9;
    b.box(x, GROUND + h / 2 + 4, z, 4 + R() * 5, h, 4 + R() * 5, [0.022, 0.034, 0.022]);
  }
  for (let i = 0; i < 230; i++)
    T.push({
      x: 45 + R() * 260,
      z: 220 - R() * 980,
      w: 8 + R() * 8,
      d: 8 + R() * 10,
      h: 9 + R() * 9,
      seed: R() * 99,
      cell: 2.6,
      lit: 0.1 + R() * 0.1,
      warm: 0.8,
    });
  // apartments and hotels
  for (let i = 0; i < 150; i++) {
    const x = 42 + R() * 230;
    T.push({
      x,
      z: -640 - R() * 830,
      w: 14 + R() * 26,
      d: 14 + R() * 40,
      h: 18 + R() * (x > 90 ? 62 : 26),
      seed: R() * 99,
      cell: 3.1,
      lit: 0.16 + R() * 0.26,
      warm: 0.35 + R() * 0.6,
    });
  }
  // the city across the water, all the way along
  for (let i = 0; i < 640; i++) {
    const z = 900 - R() * 5600,
      bay = z < -1480 && z > -2560,
      x = (bay ? 1020 : 620) + Math.pow(R(), 1.4) * 1700,
      tall = Math.exp(-(((z + 2300) / 1000) ** 2));
    T.push({
      x,
      z,
      w: 30 + R() * 50,
      d: 30 + R() * 50,
      h: 30 + R() * (60 + (bay && x < 1650 ? 40 : 150) * tall),
      seed: R() * 99,
      cell: 7 + R() * 3,
      lit: 0.2 + R() * 0.34,
      warm: 0.3 + R() * 0.5,
    });
  }
  for (let i = 0; i < 15; i++) {
    const z = -1800 - R() * 620,
      x = 110 + R() * 200;
    if (Math.abs(z + 2190) < 85 && x < 340) continue;
    T.push({
      x,
      z,
      w: 26 + R() * 40,
      d: 26 + R() * 40,
      h: 16 + R() * 34,
      seed: R() * 99,
      cell: 3.8,
      lit: 0.22 + R() * 0.3,
      warm: 0.3,
    });
  }
  for (const t of T)
    if (t.h > 58)
      for (const [dx, dz] of [
        [-1, -1],
        [1, 1],
      ])
        far.push({
          p: [t.x + (dx * t.w) / 2, GROUND + t.h + 1, t.z + (dz * t.d) / 2],
          c: [1.6, 0.07, 0.05],
          s: t.x > 500 ? 9 : 4,
          b: 0.42,
          o: R() < 0.7 ? 0 : R(),
        });
  scene.add(...towers(T));

  // neon along the hotel stretch
  const N = [
    ['ホテル', '#170613', '#ff5fa8', 1],
    ['カメラ', '#0a1030', '#ffe14d', 1],
    ['焼肉', '#2a0505', '#ff5a3c', 1],
    ['パチンコ', '#1a0626', '#5df2ff', 1],
    ['24時間営業', '#06180f', '#7dff9a', 0],
    ['ビール', '#1c1503', '#ffd23c', 1],
    ['中古車', '#071433', '#ffffff', 0],
    ['カラオケ', '#220728', '#ff7af0', 1],
    ['タイヤ', '#200404', '#ffb03c', 0],
    ['ラーメン', '#250703', '#ff8a4a', 1],
  ];
  N.forEach(([t, bg, fg, v], i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(v ? 4.2 : 14, v ? 16.8 : 4.4), signMat(neon(t, bg, fg, v), 1.5)),
      z = -690 - i * 76,
      x = 34 + ((i * 37) % 23);
    m.position.set(x, 7 + ((i * 53) % 9), z);
    m.rotation.y = -Math.PI / 2 + 0.55;
    scene.add(m);
    b.box(x + 4, GROUND + 9, z - 3, 1, 18, 1, steel);
    const c = new THREE.Color(fg);
    lights.push({ p: [x - 1, m.position.y, z + 0.6], c: [c.r * 0.35, c.g * 0.35, c.b * 0.35], s: 26 });
  });

  // overhead signs
  for (const [z, jp, en, km] of [
    [-330, '東京', 'Tokyo', '32km'],
    [-1180, '湾岸線', 'Bayshore Route', '東京港トンネル'],
    [-1850, '横浜', 'Yokohama', '11km'],
    [-3130, '出口', 'Exit', '150m'],
  ]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 3.8), signMat(greenSign(jp, en, km), 1.0));
    m.position.set(5, 7.7, z + 0.2);
    scene.add(m);
    b.box(-3, 4, z, 0.3, 9.6, 0.3, steel);
    b.box(9.8, 4, z, 0.3, 9.6, 0.3, steel);
    b.box(3.4, 6.2, z, 13, 0.18, 0.18, steel);
    b.box(3.4, 8.9, z, 13, 0.18, 0.18, steel);
    for (let i = 0; i < 9; i++)
      b.beam([-3 + i * 1.42, i % 2 ? 6.2 : 8.9, z], [-3 + (i + 1) * 1.42, i % 2 ? 8.9 : 6.2, z], 0.08, steel);
  }

  // river bridge: a truss outside the far lanes, water below
  const blue = [0.3, 0.37, 0.42],
    z0 = -1420,
    z1 = -1740;
  for (let z = z0; z > z1; z -= 16) {
    const top = 9 + 6 * Math.sin(((z - z0) / (z1 - z0)) * Math.PI),
      nt = 9 + 6 * Math.sin(((z - 16 - z0) / (z1 - z0)) * Math.PI);
    b.beam([23, 0, z], [23, top, z], 0.42, blue);
    b.beam([23, top, z], [23, nt, z - 16], 0.55, blue);
    b.beam([23, 0, z], [23, nt, z - 16], 0.32, blue);
    if (z % 32 === 0 || ((z0 - z) / 16) % 2 === 0) lights.push({ p: [23, top + 0.4, z], c: [0.5, 0.85, 1.3], s: 3 });
  }
  // the white suspension bridge across the bay
  const P = (z) => {
    const u = (z + 2020) / 285;
    return Math.abs(u) <= 1 ? 34 + 72 * u * u : Math.max(106 - (Math.abs(u) - 1) * 210, 34);
  };
  for (let z = -1580; z >= -2460; z -= 9) {
    far.push({ p: [800, P(z), z], c: [1.7, 1.9, 2.2], s: 9 });
    if (z % 2 === 0) far.push({ p: [800, 32, z], c: [1.6, 1.1, 0.6], s: 8 });
    far.push({ p: [800, -44, z], c: [0.16, 0.16, 0.18], s: 8 });
  }
  for (const z of [-1735, -2305]) for (const x of [792, 808]) dist.box(x, 48, z, 9, 118, 9, [0.75, 0.8, 0.85], 1.5);
  dist.box(800, 30, -2020, 12, 4, 900, [0.4, 0.42, 0.46], 0.9);
  // the orange tower, far off
  {
    const tx = 1500,
      tz = -2560,
      w = (y) => 46 * Math.pow(1 - y / 333, 2.1) + 2.2,
      or = [1, 0.4, 0.1];
    for (let y = 0; y < 320; y += 16)
      for (const [i, j] of [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ]) {
        const a = w(y),
          c = w(y + 16);
        dist.beam([tx + a * i, y - 9, tz + a * j], [tx + c * i, y + 7, tz + c * j], 6, or, 2.2 + y * 0.004);
        if (y < 240) dist.beam([tx - a, y - 9, tz + a * j], [tx - a, y - 9, tz - a * j], 4, or, 1.6);
      }
    dist.box(tx, 141, tz, 34, 13, 34, [1, 0.8, 0.5], 2);
    dist.box(tx, 236, tz, 17, 9, 17, [1, 0.8, 0.5], 2);
    far.push(
      { p: [tx, 330, tz], c: [2, 0.2, 0.1], s: 16, b: 0.4 },
      { p: [tx - 20, 120, tz], c: [0.5, 0.2, 0.05], s: 260 },
    );
  }
  wheel(scene);

  // tunnel
  const [a, e] = TUNNEL,
    tile = [0.62, 0.6, 0.55],
    up = [0.2, 0.19, 0.18];
  for (let z = a; z > e; z -= 10) {
    b.box(10.4, 1.5, z - 5, 0.3, 3.0, 9.96, tile);
    b.box(10.4, 4.3, z - 5, 0.3, 2.6, 10, up);
    b.box(-3.9, 3, z - 5, 0.3, 6, 10, up);
    b.box(10.22, 3.02, z - 5, 0.1, 0.12, 10, [0.75, 0.6, 0.12]);
    b.box(3.2, 5.85, z - 5, 14.6, 0.2, 10, [0.13, 0.12, 0.12]);
  }
  for (let z = a - 4; z > e; z -= 8)
    for (const x of [9.0, -2.8]) b.box(x, 5.55, z + 4 - ((z + 4) % 8), 0.34, 0.12, 2.2, [1, 0.5, 0.16], 7);
  for (let z = a - 60; z > e; z -= 100) {
    b.box(10.2, 2.35, z, 0.06, 0.5, 1.1, [0.15, 1, 0.5], 1.4);
    lights.push({ p: [10, 2.35, z], c: [0.1, 0.5, 0.25], s: 2.4 });
    for (const y of [4.9]) b.box(3.4, y + 0.1, z - 30, 1.1, 1.0, 4, steel);
  }
  b.box(17, 7, a + 0.5, 40, 3, 1, conc);
  b.box(24, 3, a + 0.5, 27, 6, 1, conc);
  b.box(17, 7, e - 0.5, 40, 3, 1, conc);
  b.box(60, -2, (a + e) / 2, 70, 15, e - a + 2, [0.03, 0.03, 0.035]);

  // container port: cranes, stacks, floodlights
  const rw = [
    [0.62, 0.1, 0.07],
    [0.62, 0.6, 0.57],
  ];
  for (let i = 0; i < 6; i++) {
    const x = 108 + (i % 2) * 26,
      z = -3040 - i * 78,
      y = GROUND;
    for (const dz of [-9, 9])
      for (const dx of [-11, 11])
        for (let k = 0; k < 5; k++) b.box(x + dx, y + 5 + k * 9, z + dz, 1.5, 9, 1.5, rw[k % 2], 0.32);
    for (const dz of [-9, 9]) {
      b.beam([x - 11, y + 24, z + dz], [x + 11, y + 24, z + dz], 1.3, rw[0], 0.32);
      b.beam([x - 11, y + 24, z + dz], [x + 11, y + 45, z + dz], 0.9, rw[1], 0.3);
    }
    const upr = i % 3 === 1;
    b.beam([x + 34, y + 46, z], [x - 12, y + 46, z], 2.4, rw[0], 0.4);
    b.beam([x - 12, y + 46, z], upr ? [x - 34, y + 88, z] : [x - 58, y + 46, z], 2.2, rw[1], 0.4);
    b.beam([x, y + 45, z], [x, y + 66, z], 1.6, rw[0], 0.35);
    b.beam([x, y + 66, z], upr ? [x - 26, y + 74, z] : [x - 46, y + 47, z], 0.5, rw[1], 0.4);
    b.beam([x, y + 66, z], [x + 32, y + 47, z], 0.5, rw[1], 0.4);
    far.push(
      { p: [x, y + 68, z], c: [2.2, 0.1, 0.06], s: 6, b: 0.5, o: i * 0.3 },
      { p: [upr ? x - 34 : x - 58, y + (upr ? 89 : 48), z], c: [2.2, 0.1, 0.06], s: 5, b: 0.5, o: i * 0.3 },
    );
    for (const dx of [-30, -6, 20])
      if (!upr || dx > -20) far.push({ p: [x + dx, y + 44, z], c: [1.5, 1.6, 1.5], s: 7 });
  }
  const cc = [
    [0.35, 0.08, 0.06],
    [0.06, 0.14, 0.32],
    [0.36, 0.2, 0.05],
    [0.1, 0.25, 0.16],
    [0.3, 0.3, 0.3],
  ];
  for (let i = 0; i < 420; i++) {
    const lv = Math.floor(R() * 4);
    b.box(
      44 + Math.floor(R() * 7) * 6,
      GROUND + 1.3 + lv * 2.6,
      -2985 - Math.floor(R() * 42) * 13,
      2.5,
      2.5,
      12,
      cc[Math.floor(R() * 5)],
      0.22,
    );
  }
  for (let z = -3000; z > -3560; z -= 70) {
    b.box(37, 4, z, 0.4, 26, 0.4, steel);
    far.push({ p: [37, 17.5, z], c: [2.0, 2.0, 1.7], s: 12 });
  }

  // opposite carriageway: a loop of headlights
  const opp = [];
  for (let i = 0; i < 26; i++) {
    const x = [13, 16.6, 20.2][i % 3],
      z = -i * 27 - R() * 14,
      warm = R() < 0.6,
      c = warm ? [2.0, 1.6, 1.05] : [1.5, 1.75, 2.2];
    for (const s of [-0.62, 0.62]) {
      opp.push({ p: [x + s, 0.68, z], c, s: 2.4 });
      opp.push({ p: [x + s, -0.35, z], c: c.map((v) => v * 0.16), s: 3.2 });
    }
  }
  const onc = [glows(opp, 0.008), glows(opp, 0.008)];
  scene.add(...onc);
  // same cars seen as dark shapes behind their lights
  const ob = new Batch();
  for (let i = 0; i < 26; i++) {
    const p = opp[i * 4].p;
    ob.box(p[0] + 0.62, 0.62, p[2] - 2.2, 1.65, 0.75, 4.3, [0.12, 0.12, 0.14]);
    ob.box(p[0] + 0.62, 1.2, p[2] - 2.5, 1.35, 0.5, 2.2, [0.03, 0.03, 0.04]);
  }
  const obm = [ob.mesh(litMat()), ob.mesh(litMat())];
  scene.add(...obm);

  // a plane on its way down to Haneda
  const plane = new THREE.Group();
  plane.add(
    glows(
      [
        { p: [0, 0, -14], c: [3, 3, 2.7], s: 26 },
        { p: [-15, 0, 4], c: [2, 0.1, 0.1], s: 7 },
        { p: [15, 0, 4], c: [0.1, 1.8, 0.5], s: 7 },
        { p: [0, -2, 0], c: [2.6, 0.1, 0.1], s: 11, b: 1.1 },
        { p: [0, 5, 16], c: [2, 2, 2.2], s: 9, b: 1.0, o: 0.5 },
      ],
      0.001,
    ),
  );
  {
    const pb = new Batch();
    pb.box(0, 0, 0, 4, 4, 38, [0.4, 0.4, 0.42], 0.1);
    pb.box(0, -0.6, 2, 34, 0.6, 6, [0.4, 0.4, 0.42], 0.08);
    pb.box(0, 5, 16, 0.6, 8, 5, [0.5, 0.2, 0.2], 0.15);
    for (let i = 0; i < 22; i++) pb.box(-2.05, 0.7, -13 + i * 1.25, 0.1, 0.5, 0.5, [1, 0.85, 0.6], 1.2);
    plane.add(pb.mesh(litMat()));
  }
  scene.add(plane);

  scene.add(dist.mesh(litMat(undefined, 0, 0.0005)), b.mesh(litMat()), glows(lights), glows(far, 0.0006));

  return (s, time) => {
    sky.position.set(0, 0, 0);
    const span = 26 * 27 + 14,
      shift = (time * 24 + 0) % span,
      base = -s;
    [0, 1].forEach((i) => {
      let z = shift + Math.floor((base + 60 - shift) / span) * span + (i - 0) * span;
      onc[i].position.z = obm[i].position.z = z;
      onc[i].visible = obm[i].visible = base > TUNNEL[0] + 8 || base < TUNNEL[1];
    });
    const u = (s - 2960) / 420;
    plane.visible = u > -0.2;
    plane.position.set(330 - u * 40, 118 - u * 78, -2860 - u * 760);
  };
}
