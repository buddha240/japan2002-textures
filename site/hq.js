// The optional better graphics (Pause > Graphics). The classic PS2 look never touches any of this.
// The street is drawn into its own target with a depth buffer, a half-size pass works out soft corner
// shade, sun shadows, reflections and the glow in the air round lamps, and a last pass lays that over it.

import { THREE, uni } from './common.js';

const FX = `
  uniform sampler2D t, z; uniform mat4 P, Pi, V, Vi; uniform float uRich, uDens, uDamp, uRefl;
  uniform vec4 uLP[8]; uniform vec3 uLC[8], uSC, uSD;
  float hs(vec2 p){ return fract(52.98 * fract(dot(p, vec2(0.06711, 0.00584)))); }
  vec3 vpos(vec2 u){ vec4 q = Pi * vec4(u * 2.0 - 1.0, texture2D(z, u).x * 2.0 - 1.0, 1.0); return q.xyz / q.w; }
  vec2 proj(vec3 p){ vec4 q = P * vec4(p, 1.0); return q.xy / q.w * 0.5 + 0.5; }
  bool off(vec2 u){ return u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0; }
  void main(){
    vec2 px = 1.0 / vec2(textureSize(z, 0));
    float d = texture2D(z, vU).x; vec3 p = vpos(vU); bool solid = d < 0.99999;
    float j = hs(gl_FragCoord.xy), keep = 1.0; vec3 add = vec3(0.0);
    if (solid && uRich > 0.5) {
      vec3 a = vpos(vU + vec2(px.x, 0)) - p, a2 = p - vpos(vU - vec2(px.x, 0)), b = vpos(vU + vec2(0, px.y)) - p, b2 = p - vpos(vU - vec2(0, px.y));
      vec3 n = normalize(cross(abs(a.z) < abs(a2.z) ? a : a2, abs(b.z) < abs(b2.z) ? b : b2));
      // soft contact shadow in corners and under edges
      if (-p.z < 110.0) {
        float ao = 0.0;
        for (int i = 0; i < AO; i++) {
          float k = (float(i) + j) / float(AO), ang = float(i) * 2.39996 + j * 6.283;
          vec3 q = p + n * 0.04 + (n * k + vec3(cos(ang), sin(ang), cos(ang * 1.7)) * (1.0 - k * 0.5)) * (0.12 + 1.1 * k);
          float zz = vpos(proj(q)).z;
          ao += step(q.z + 0.03, zz) * smoothstep(1.8, 0.2, zz - q.z);
        }
        keep = 1.0 - 0.6 * smoothstep(0.02, 0.75, ao / float(AO)) * (1.0 - smoothstep(40.0, 110.0, -p.z));
      }
      // long soft shadows while the sun is up
      if (dot(uSC, vec3(1.0)) > 0.05) {
        vec3 sun = normalize((V * vec4(uSD, 0.0)).xyz); float sh = 0.0;
        for (int i = 1; i < SUN; i++) {
          float l = (float(i) + j) * (5.4 / float(SUN)); vec3 q = p + n * 0.08 + sun * l; vec2 u = proj(q); if (off(u)) break;
          float zz = vpos(u).z; if (zz > q.z + 0.12 && zz - q.z < 2.5) { sh = 1.0; break; }
        }
        keep *= 1.0 - 0.4 * sh * clamp(dot(uSC, vec3(0.6)), 0.0, 1.0);
      }
      // reflections off the road and the paintwork, stronger when it's wet
      vec3 wn = normalize((Vi * vec4(n, 0.0)).xyz), v = normalize(p);
      float road = smoothstep(0.85, 0.97, wn.y), fres = 0.06 + 0.94 * pow(1.0 - clamp(dot(-v, n), 0.0, 1.0), 3.0);
      float amount = mix(0.25, mix(0.22, 0.9, uDamp) * uRefl, road);
      if (-p.z < 120.0 && amount > 0.01) {
        vec3 r = reflect(v, n), acc = vec3(0.0); float got = 0.0;
        for (int s = 0; s < RAYS; s++) {
          float js = hs(gl_FragCoord.xy + float(s) * 17.3);
          vec3 rr = normalize(r + (vec3(hs(gl_FragCoord.yx + float(s)), js, hs(gl_FragCoord.xy * 1.7 + float(s))) - 0.5) * 0.012);
          float l = 0.15 + js * 0.12, st = STEP;
          for (int i = 0; i < STEPS; i++) {
            vec3 q = p + rr * l; if (q.z > 0.0) break; vec2 u = proj(q); if (off(u)) break;
            float zz = vpos(u).z;
            if (zz > q.z + 0.02 && zz - q.z < 0.4 + st * 2.0) { acc += min(texture2D(t, u).rgb, vec3(3.0)) * smoothstep(0.0, 0.12, min(u.y, 1.0 - u.y)); got += 1.0; break; }
            l += st; st *= GROW;
          }
        }
        float k = got / float(RAYS) * fres * amount;
        add = acc / max(got, 1.0) * k; keep *= 1.0 - k;
      }
    }
    // the air itself lights up round every lamp
    vec3 ro = vec3(Vi[3]), end = (Vi * vec4(solid ? p : normalize(p) * 300.0, 1.0)).xyz, rd = end - ro; float len = length(rd); rd /= len;
    vec3 glow = vec3(0.0);
    for (int i = 0; i < 8; i++) {
      vec3 L = uLP[i].xyz - ro; float t0 = dot(L, rd), h = sqrt(max(dot(L, L) - t0 * t0, 0.0) + 0.35);
      glow += uLC[i] * (atan((len - t0) / h) - atan(-t0 / h)) / h * exp(-length(L) * 0.018);
    }
    add += min(glow * (0.009 + uDens * 0.12) * clamp(1.0 - dot(uSC, vec3(0.5)), 0.15, 1.0), vec3(0.11, 0.075, 0.06));
    gl_FragColor = vec4(add, keep);
  }`;
const LAY = `
  uniform sampler2D t, f;
  void main(){
    vec2 q = 1.0 / vec2(textureSize(f, 0));
    // blur the half-size light a little, more up and down, the way a wet road smears it
    vec4 k = texture2D(f, vU) * 0.2;
    k += (texture2D(f, vU + q * vec2(0.9, 0.9)) + texture2D(f, vU - q * vec2(0.9, 0.9)) + texture2D(f, vU + q * vec2(0.9, -0.9)) + texture2D(f, vU + q * vec2(-0.9, 0.9))) * 0.14;
    k += (texture2D(f, vU + q * vec2(0.0, 2.4)) + texture2D(f, vU - q * vec2(0.0, 2.4))) * 0.12;
    gl_FragColor = vec4(texture2D(t, vU).rgb * k.a + k.rgb, 1.0);
  }`;

export function makeHQ(pass, run) {
  let street, half, fx, lay, W, H, fine; // fine: the Ultra setting, worked out at full size with more samples
  const counts = (ultra) =>
    ultra
      ? { AO: 24, SUN: 40, RAYS: 4, STEPS: 64, STEP: '0.14', GROW: '1.065' }
      : { AO: 10, SUN: 18, RAYS: 2, STEPS: 30, STEP: '0.25', GROW: '1.13' };
  const build = () => {
    street = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, stencilBuffer: false, samples: 4 });
    street.depthTexture = new THREE.DepthTexture(16, 16, THREE.FloatType);
    half = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, depthBuffer: false });
    fx = pass(
      {
        t: { value: street.texture },
        z: { value: street.depthTexture },
        P: { value: new THREE.Matrix4() },
        Pi: { value: new THREE.Matrix4() },
        V: { value: new THREE.Matrix4() },
        Vi: { value: new THREE.Matrix4() },
        uRich: { value: 1 },
        uLP: uni.uLP,
        uLC: uni.uLC,
        uSC: uni.uSC,
        uSD: uni.uSD,
        uDens: uni.uDens,
        uDamp: uni.uDamp,
        uRefl: uni.uRefl,
      },
      FX,
    );
    fx.defines = counts(false);
    lay = pass({ t: { value: street.texture }, f: { value: half.texture } }, LAY);
  };
  return {
    size(w, h) {
      W = w;
      H = h;
    },
    ultra(on) {
      if (!!fine === on) return;
      fine = on;
      if (!street) return;
      fx.defines = counts(on);
      fx.needsUpdate = true;
      street.setSize(1, 1); // so both are sized afresh on the next frame
    },
    // where to draw the street
    target() {
      if (!street) {
        build();
        fx.defines = counts(!!fine);
      }
      if (street.width !== W || street.height !== H) {
        street.setSize(W, H);
        half.setSize(Math.max(2, W >> (fine ? 0 : 1)), Math.max(2, H >> (fine ? 0 : 1)));
      }
      return street;
    },
    // then lay the light and shade over it, into `out`
    finish(cam, rich, out) {
      const u = fx.uniforms;
      u.uRich.value = rich ? 1 : 0;
      u.P.value.copy(cam.projectionMatrix);
      u.Pi.value.copy(cam.projectionMatrixInverse);
      u.V.value.copy(cam.matrixWorldInverse);
      u.Vi.value.copy(cam.matrixWorld);
      run(fx, half);
      run(lay, out);
    },
  };
}
