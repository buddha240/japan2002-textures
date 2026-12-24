// What the sky is doing. Each day's weather is picked from what is usual there at that time of year (climate.js) and stays the same all day.
import { THREE, LAMPS, uni, rng } from './common.js';
import { typical } from './climate.js';
const MODES = [
  ['date', 'Time of year'],
  ['clear', 'Clear'],
  ['rain', 'Rain'],
  ['snow', 'Snow'],
  ['fog', 'Fog'],
  ['typhoon', 'Typhoon night'],
];
// the colour thick fog takes on at night, and how long to the next flash
const PALE = new THREE.Color(0.085, 0.095, 0.115);
let mist = 0,
  flash = 0,
  until = 9;
const sky = { rain: 0, snow: 0, cloud: 0.2, fog: 0, ground: 0, wind: 0, storm: 0 },
  goal = { ...sky };
let scene,
  drops,
  splashes,
  flakes,
  label = '',
  on = false;
const N = 1500,
  F = 1100;
let wave = 40,
  lie = 0; // lie: how much snow has settled, 0 to 1. It carries from place to place
function build() {
  scene = new THREE.Scene();
  const head =
      LAMPS +
      'uniform float uAmt, uWind; varying float vA; varying vec3 vC; const vec3 B = vec3(30.0, 16.0, 30.0); vec3 wrapd(vec3 q){ vec3 c = cameraPosition; return mod(q - c + B * 0.5, B) - B * 0.5 + c; }\n',
    U = () => ({ ...uni, uAmt: { value: 0 }, uWind: { value: 0 }, uStorm: { value: 0 } });
  const g = new THREE.BufferGeometry(),
    a = new Float32Array(N * 6),
    e = new Float32Array(N * 4),
    r = rng(5);
  for (let i = 0; i < N; i++) {
    const p = [r(), r(), r()];
    a.set([...p, ...p], i * 6);
    const k = r();
    e.set([0, k, 1, k], i * 4);
  }
  g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  g.setAttribute('aE', new THREE.BufferAttribute(e, 2));
  drops = new THREE.LineSegments(
    g,
    new THREE.ShaderMaterial({
      uniforms: U(),
      transparent: true,
      depthWrite: false,
      vertexShader:
        head +
        'attribute vec2 aE; uniform float uStorm; void main(){ vec3 v = vec3(uWind, -13.0 - aE.y * 3.0, uWind * 0.4); vec3 p = wrapd(position * B + v * uTime); vec3 l = uAmb + lampLight(p, vec3(0.0, 1.0, 0.0)) * 0.55; p -= v * (0.045 + uStorm * 0.04) * aE.x; vec4 q = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * q; float o = aE.y < uAmt && !under(p) ? 1.0 : 0.0; vA = o * (0.34 + uStorm * 0.4) * smoothstep(0.4, 2.0, -q.z) * smoothstep(15.0, 6.0, -q.z) * (1.0 - aE.x * 0.7); vC = l * 1.1 + 0.03; }',
      fragmentShader:
        'varying float vA; varying vec3 vC; void main(){ if (vA < 0.004) discard; gl_FragColor = vec4(vC, vA); }',
    }),
  );
  const h = new THREE.BufferGeometry(),
    b = new Float32Array(F * 3);
  for (let i = 0; i < b.length; i++) b[i] = r();
  h.setAttribute('position', new THREE.BufferAttribute(b, 3));
  flakes = new THREE.Points(
    h,
    new THREE.ShaderMaterial({
      uniforms: U(),
      transparent: true,
      depthWrite: false,
      vertexShader:
        head +
        'uniform float uH; void main(){ vec3 s = position; vec3 p = s * B + vec3(uWind * 0.5 * uTime + sin(uTime * 0.9 + s.y * 40.0) * 0.5, -(0.9 + s.x * 0.8) * uTime, cos(uTime * 0.7 + s.x * 50.0) * 0.5); p = wrapd(p); vec3 l = uAmb + lampLight(p, vec3(0.0, 1.0, 0.0)) * 0.6; vec4 q = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * q; gl_PointSize = clamp((0.030 + s.z * 0.030) * uH * projectionMatrix[1][1] * 0.5 / max(-q.z, 0.3), 1.2, 9.0); vA = (fract(s.z * 7.0 + s.x) < uAmt && !under(p) ? 0.85 : 0.0) * smoothstep(0.5, 1.6, -q.z) * smoothstep(15.0, 9.0, -q.z); vC = l * 1.3 + 0.05; }',
      fragmentShader:
        'uniform float uFine; varying float vA; varying vec3 vC; void main(){ vec2 o = (gl_PointCoord - 0.5) * 2.0; float d = length(o); if (uFine > 0.5) d *= 1.0 + 0.18 * cos(atan(o.y, o.x) * 6.0); float a = vA * smoothstep(1.0, 0.45, d); if (a < 0.01) discard; gl_FragColor = vec4(vC, a); }',
    }),
  );
  // drops landing: little rings that open on the ground round the camera
  const s = new THREE.BufferGeometry(),
    at = new Float32Array(900 * 3);
  for (let i = 0; i < at.length; i++) at[i] = r();
  s.setAttribute('position', new THREE.BufferAttribute(at, 3));
  splashes = new THREE.Points(
    s,
    new THREE.ShaderMaterial({
      uniforms: U(),
      transparent: true,
      depthWrite: false,
      vertexShader:
        head +
        'uniform float uH; void main(){ float t = uTime * (1.6 + position.y) + position.z * 9.0, turn = floor(t); float age = fract(t); vec2 c = fract(position.xz + vec2(turn * 0.381, turn * 0.719)); vec3 p = wrapd(vec3(c.x * B.x, 0.0, c.y * B.z)); p.y = 0.03; vec3 l = uAmb + lampLight(p, vec3(0.0, 1.0, 0.0)) * 0.7; vec4 q = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * q; gl_PointSize = clamp((0.03 + age * 0.12) * uH * projectionMatrix[1][1] * 0.5 / max(-q.z, 0.5), 1.0, 22.0); vA = (position.y < uAmt && cameraPosition.y < 5.0 && !under(p) ? (1.0 - age) * 0.5 : 0.0) * smoothstep(16.0, 6.0, -q.z); vC = l * 1.2 + 0.05; }',
      fragmentShader:
        'uniform float uFine; varying float vA; varying vec3 vC; void main(){ vec2 o = (gl_PointCoord - 0.5) * 2.0; o.y *= 2.3; float d = length(o); float ring = smoothstep(1.0, 0.8, d) * smoothstep(0.45, 0.75, d); if (uFine > 0.5) ring = max(ring, 0.55 * smoothstep(0.52, 0.4, d) * smoothstep(0.18, 0.34, d)); float a = vA * ring; if (a < 0.01) discard; gl_FragColor = vec4(vC, a); }',
    }),
  );
  for (const m of [drops, flakes, splashes]) {
    m.frustumCulled = false;
    scene.add(m);
  }
}
const words = (w) =>
  w.snow > 0.05
    ? 'snow'
    : w.rain > 0.6
      ? 'heavy rain'
      : w.rain > 0.05
        ? 'rain'
        : w.fog > 0.004
          ? 'fog'
          : w.cloud > 0.7
            ? 'cloudy'
            : w.cloud > 0.35
              ? 'some cloud'
              : 'clear';
export const weather = {
  sky,
  // thickness of the fog up on a pass, set by whoever is driving there
  mist: 0,
  get scene() {
    return scene;
  },
  get on() {
    return on;
  },
  MODES,
  mode: (S) => (MODES.some((q) => q[0] === S.wx) ? S.wx : 'date'),
  name(S) {
    const m = MODES.find((q) => q[0] === this.mode(S));
    return `Weather: ${m[1]}${label && m[0] === 'date' ? ` (${label})` : ''}`;
  },
  next(S) {
    const i = MODES.findIndex((q) => q[0] === this.mode(S));
    S.wx = MODES[(i + 1) % MODES.length][0];
  },
  // where you are decides which reading counts
  at(id, S, now) {
    const m = this.mode(S),
      base = { rain: 0, snow: 0, cloud: 0.2, fog: 0, ground: 0, wind: 0, storm: 0 },
      w =
        m === 'rain'
          ? { rain: 0.8, cloud: 1, wind: 1 }
          : m === 'snow'
            ? { snow: 0.9, cloud: 0.95, ground: 1 }
            : m === 'fog'
              ? { fog: 0.022, cloud: 0.85, wind: 0.2 }
              : m === 'typhoon'
                ? { rain: 1, cloud: 1, wind: 8, fog: 0.004, storm: 1 }
                : m === 'clear'
                  ? {}
                  : typical(id, S);
    Object.assign(goal, base, w);
    const deg = w.temp == null ? '' : `, ${w.temp}°C`;
    label = `${words(goal)}${deg}, like ${w.when || 'today'}`;
    if (now) {
      Object.assign(sky, goal);
      if (goal.ground) lie = Math.max(lie, 0.3);
    }
    return { text: words(goal) + deg, snowy: goal.ground > 0 || goal.snow > 0, rainy: goal.rain > 0 };
  },
  tick(dt, out, G) {
    if (!scene) build();
    on = false;
    if (!out) {
      uni.uDamp.value = uni.uSnow.value = 0;
      G.audio?.rain?.(0);
      this.mist = mist = 0;
      return;
    }
    const e = 1 - Math.exp(-dt * 0.5);
    for (const k in goal) if (k in sky) sky[k] += ((goal[k] || 0) - sky[k]) * e; // six minutes of falling snow covers everything; it melts in about two and a half, faster in rain
    lie =
      goal.snow > 0.05
        ? Math.min(1, Math.max(lie, goal.ground ? 0.3 : 0) + (dt * sky.snow) / 320)
        : goal.ground
          ? lie + Math.sign(0.55 - lie) * Math.min(Math.abs(0.55 - lie), dt / 200)
          : Math.max(0, lie - dt / (goal.rain > 0.05 ? 70 : 150));
    uni.uDamp.value = Math.min(1, sky.rain * 1.6 + (goal.snow > 0.05 || goal.ground ? 0 : lie * 0.8)) * (1 - lie);
    // showers come and go; the road stays wet between them
    wave = (wave + dt) % 6283;
    const shower = 0.62 + 0.38 * Math.max(-1, Math.min(1, 1.6 * Math.sin(wave / 17) + 0.6 * Math.sin(wave / 7.3))),
      rain = sky.rain * (shower + (1 - shower) * sky.storm);
    uni.uSnow.value = lie;
    mist += (this.mist - mist) * (1 - Math.exp(-dt * 0.4));
    const thick = sky.fog + mist;
    uni.uDens.value += thick + sky.rain * 0.0025 + sky.snow * 0.005;
    // fog at night is pale where the lamps catch it, not black
    if (thick > 0.006 && uni.uFog.value.r < PALE.r) uni.uFog.value.lerp(PALE, Math.min(0.7, (thick - 0.006) * 45));
    // the typhoon: gusts that come and go, and now and then the whole sky lights up
    if (sky.storm > 0.5) {
      until -= dt;
      if (until < 0) {
        until = 7 + Math.random() * 14;
        flash = 1;
        setTimeout(() => G.audio?.hit?.(95, 0.3, 2.2, 'lowpass'), 500 + Math.random() * 1500);
      }
    }
    flash = Math.max(0, flash - dt * 3);
    if (flash) {
      const f = flash * (Math.sin(flash * 22) > -0.2 ? 0.16 : 0.03);
      uni.uAmb.value.r += f;
      uni.uAmb.value.g += f;
      uni.uAmb.value.b += f * 1.25;
      uni.uFog.value.r += f * 0.6;
      uni.uFog.value.g += f * 0.6;
      uni.uFog.value.b += f * 0.85;
    }
    drops.material.uniforms.uAmt.value = rain;
    splashes.material.uniforms.uAmt.value = rain;
    flakes.material.uniforms.uAmt.value = sky.snow;
    drops.material.uniforms.uStorm.value = sky.storm;
    const gust = sky.wind * (1 + sky.storm * 0.45 * Math.sin(wave * 1.3) * Math.sin(wave * 0.47));
    for (const m of [drops, flakes]) m.material.uniforms.uWind.value = gust;
    drops.visible = rain > 0.02;
    splashes.visible = drops.visible;
    flakes.visible = sky.snow > 0.02;
    on = drops.visible || flakes.visible;
    G.audio?.rain?.(rain);
  },
};
