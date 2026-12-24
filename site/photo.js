// A plastic camera from the Moonmart counter: 27 flashes, no focus, no screen on the back. The night holds still while you walk around it.
// The pictures live under their own key, so starting the story over never throws them out.
import { cockpit } from './cockpit.js';
import { THREE, uni } from './common.js';
import { everyone } from './people.js';
import { SPOT_COUNT } from './nights.js';
const $ = (id) => document.getElementById(id),
  KEY = 'japan2002.album',
  ROLL = 48, // sleeves in the album
  SHOTS = 24, // on one film
  POSES = ['peace', 'wave', 'crossed', 'peace', 'hips', 'drop', 'peace', 'can'];
let G,
  api,
  home,
  was,
  held,
  flash = true,
  yaw,
  pitch,
  fov,
  cheese = 0,
  free,
  reach,
  inside,
  shotT = 0,
  posed = [],
  sheetAt = -1;
const FAR = {
  lot: 16,
  docks: 26,
  track: 26,
  road: 14,
  bay: 16,
  home: 5,
  gear: 4,
  soba: 2.2,
  crossing: 7,
  silvia: 0,
  bus: 0,
  hang: 16,
  park: 14,
};
// list is what has been printed. roll is what is still in the camera
export const photo = { open: false, album: false, list: [], roll: [] };
// the tabs in the front of the album
const TABS = [
  ['all', 'Everything'],
  ['drift', 'Drift events'],
  ['road', 'Road trips'],
  ['meet', 'Meets'],
  ['town', 'Around town'],
];
let tab = 'all';
function tabNow(ch) {
  const id = ch.id,
    at = id === 'hang' ? ch.info().at || '' : '';
  if (id === 'track' || id === 'docks' || at === 'rc') return 'drift';
  if (id === 'trip' || id === 'express' || at.startsWith('seller')) return 'road';
  if (['lot', 'bay', 'park', 'hang'].includes(id)) return 'meet';
  return 'town';
}
const keep = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(photo.list));
    localStorage.setItem(KEY + '.roll', JSON.stringify(photo.roll));
    return true;
  } catch {
    return false;
  }
};
const stamp = () => {
  const d = new Date();
  return `'02 ${String(d.getMonth() + 1).padStart(2, ' ')} ${String(d.getDate()).padStart(2, ' ')}`;
};
// cheap film: soft corners, a washed-out brown night sky, lamps blown greenish with little stars on them, and grain you can feel
const FILM =
  'uniform sampler2D t, a, b; uniform float uSeed, uLeak, uFlash; uniform vec2 uCut; float h(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23)) + uSeed) * 43758.5); } float gr(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }' +
  'void main(){ vec2 e = vU - 0.5; float r2 = dot(e, e); vec2 o = e * r2; vec3 c = vec3(0.0); for (int i = 0; i < 5; i++) { float k = (float(i) - 2.0) * 0.012 * smoothstep(0.08, 0.5, r2); vec2 q = vU + e * k; c += vec3(texture2D(t, q + o * 0.022).r, texture2D(t, q).g, texture2D(t, q - o * 0.018).b); } c /= 5.0; c += texture2D(a, vU).rgb * 0.75 + texture2D(b, vU).rgb * 0.55;' +
  'c = 1.0 - exp(-c * 1.75); c = pow(c, vec3(0.49, 0.475, 0.50)); float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(l), c, 0.92); c = mix(c, smoothstep(-0.03, 0.98, c), 0.62); c = c * vec3(1.04, 1.0, 0.87) + mix(vec3(0.030, 0.052, 0.046), vec3(0.03, 0.012, 0.0), l); c += vec3(0.115, 0.082, 0.055) * smoothstep(0.42, 0.02, l) * (0.55 + 0.45 * uFlash); vec3 st = vec3(0.0); for (int i = 1; i < 9; i++) { float k = float(i) * 0.0065; vec2 u = vec2(k, k * 0.42), w = vec2(-k * 0.28, k * 1.5); st += (max(texture2D(a, vU + u).rgb - 0.55, 0.0) + max(texture2D(a, vU - u).rgb - 0.55, 0.0) + max(texture2D(a, vU + w).rgb - 0.55, 0.0) + max(texture2D(a, vU - w).rgb - 0.55, 0.0)) * (1.0 - float(i) / 9.0); } c += st * vec3(0.16, 0.20, 0.13); float hot = smoothstep(0.72, 0.98, l); c = mix(c, c * vec3(0.93, 1.04, 0.84), hot * 0.8); c *= 1.0 - smoothstep(0.10, 0.62, r2) * 0.62;' +
  'c += vec3(1.0, 0.33, 0.06) * uLeak * smoothstep(0.42, 0.0, vU.x + 0.10 * sin(vU.y * 5.0 + uSeed)) * 0.55; vec2 g = vU * uCut; float n = (gr(g * 0.62) - 0.5) * 0.62 + (gr(g * 0.31 + 9.0) - 0.5) * 0.30 + (h(g) - 0.5) * 0.20; c += n * mix(0.25, 0.10, l) * vec3(1.0, 0.95, 1.12); gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0); }';
let film, rt;
const PW = 720,
  PH = 480;
const inWorld = (g) => {
    for (let q = g; q; q = q.parent) {
      if (!q.visible) return false;
      if (q === api.chapter().world) return true;
    }
    return false;
  },
  near = (r) =>
    everyone.filter((p) => {
      const d = Math.hypot(p.x - G.cam.position.x, p.z - G.cam.position.z);
      return d < r && d > 0.4 && inWorld(p.g);
    });
// which cars were moving when the camera came out, and how fast
let moving = [];
const passing = () => {
  const all = [],
    out = [];
  let mx = 0,
    mz = 0;
  api.chapter().world.traverse((o) => {
    const m = o.userData.moved;
    if (m && inWorld(o) && uni.uTime.value - m.at < 0.5) {
      if (o.userData.own) {
        mx = m.vx;
        mz = m.vz;
      } else all.push([o, m]);
    }
  });
  // smeared by how fast they pass you: the car you are panning with stays sharp
  for (const [o, m] of all) {
    const vx = m.vx - mx,
      vz = m.vz - mz,
      s = Math.hypot(vx, vz);
    if (s > 4 && s < 90) out.push({ o, vx, vz });
  }
  return out;
};
function trails(cam) {
  const lines = [],
    q = new THREE.Vector3();
  for (const { o, vx, vz } of moving) {
    const t = o.userData.size;
    if (!t || q.setFromMatrixPosition(o.matrixWorld).distanceTo(cam.position) > 70) continue;
    for (const [end, y, col] of [
      [-1, 0.66, '255,226,170'],
      [1, 0.78, '255,46,28'],
    ])
      for (const side of [-1, 1]) {
        const a = o.localToWorld(new THREE.Vector3(side * t.W * 0.36, y, (end * t.L) / 2)),
          pts = [];
        for (let i = 0; i <= 10; i++) {
          q.set(a.x - vx * i * 0.035, a.y, a.z - vz * i * 0.035).project(cam);
          if (q.z > 1 || Math.abs(q.x) > 2 || Math.abs(q.y) > 2) break;
          pts.push([((q.x + 1) / 2) * PW, ((1 - q.y) / 2) * PH]);
        }
        if (pts.length > 1) lines.push({ pts, col });
      }
  }
  return lines;
}
// how much of the screen the picture takes: a 3 to 2 frame in the middle
const frameH = () => {
  const a = innerWidth / innerHeight;
  return Math.min(0.8, (0.94 * a) / 1.5);
};
function aim() {
  const { cam } = G;
  cam.up.set(0, 1, 0);
  cam.fov = fov;
  cam.rotation.set(pitch, yaw, 0, 'YXZ');
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  const c = held.camIn;
  if (c) {
    c.quaternion.copy(held.q0).multiply(cam.quaternion);
    c.fov = fov;
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  }
}
function info(x) {
  $('fmsg').textContent = x || '';
}
const left = () => {
  $('fleft').textContent =
    photo.list.length + photo.roll.length >= ROLL
      ? 'Album full'
      : G.save.quickFilm
        ? `${ROLL - photo.list.length} left`
        : photo.roll.length >= SHOTS
          ? 'Film finished'
          : `${SHOTS - photo.roll.length} of ${SHOTS} on the film`;
};
photo.can = () =>
  api.state() === 'ride' &&
  !G.busy &&
  !api.chapter().panel &&
  !['map', 'desk', 'maker'].includes(api.chapter().id) &&
  !api.chapter().closing;
photo.start = () => {
  if (!photo.can()) return;
  const { cam } = G,
    ch = api.chapter();
  photo.open = true;
  cockpit(null, 0, G);
  moving = passing();
  document.activeElement?.blur?.();
  api.set('photo');
  const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ');
  yaw = e.y;
  pitch = Math.max(-1.3, Math.min(1.3, e.x));
  fov = 50;
  home = cam.position.clone();
  reach = FAR[ch.id] ?? 8;
  inside = !!ch.indoor || ['gear', 'soba'].includes(ch.id);
  free = reach > 0;
  held = { fov: cam.fov, camIn: ch.backdrop ? null : ch.camIn, near: cam.near };
  if (held.camIn) {
    held.q0 = held.camIn.quaternion.clone().multiply(cam.quaternion.clone().invert());
    held.inQ = held.camIn.quaternion.clone();
    held.inF = held.camIn.fov;
  }
  posed = [];
  aim();
  $('finder').hidden = false;
  document.body.classList.add('photo');
  left();
  $('fsay').hidden = !near(12).length;
  info(
    free
      ? matchMedia('(pointer: coarse)').matches
        ? 'Drag to look around. Nobody minds waiting.'
        : 'Walk around. Nobody minds waiting.'
      : 'Lean over and point it at something.',
  );
  $('fflash').textContent = `Flash ${flash ? 'on' : 'off'}`;
  keys();
  G.audio?.wind?.();
};
const keys = () => {
  const p = G.padOn;
  $('ftake').textContent = p ? 'A  Take it' : 'Take it';
  $('fsay').textContent = p ? 'Y  Say cheese' : 'Say cheese';
  $('fout').textContent = p ? 'B  Put it away' : 'Put it away';
};
photo.stop = (quiet) => {
  if (!photo.open) return;
  photo.open = false;
  photo.spot = null;
  $('finder').hidden = true;
  document.body.classList.remove('photo');
  G.cam.fov = held.fov;
  G.cam.updateProjectionMatrix();
  if (held.camIn) {
    held.camIn.quaternion.copy(held.inQ);
    held.camIn.fov = held.inF;
    held.camIn.updateProjectionMatrix();
  }
  for (const [p, pose, base] of posed) {
    p.pose = pose;
    p.base = base;
    p.fun = 0;
  }
  posed = [];
  if (!quiet) api.set('ride');
};
photo.cheese = () => {
  if (!photo.open) return;
  const c = G.cam.position;
  cheese++;
  near(12).forEach((p, i) => {
    if (p.path.length) return;
    if (!p.fun) posed.push([p, p.pose, p.base]);
    p.fun = 1;
    p.pose = POSES[(cheese + i * 3) % POSES.length];
    p.base = Math.atan2(c.x - p.x, -(c.z - p.z));
    p.step(3, G.time + i, null, false);
    p.step(3, G.time + i, [c.x, c.z], false);
  });
  G.audio?.blip?.('Tasha');
  info(['Cheese.', 'はい、チーズ！', 'One more. Somebody blinked.', 'Everybody act normal.'][cheese % 4]);
};
photo.flash = () => {
  flash = !flash;
  $('fflash').textContent = `Flash ${flash ? 'on' : 'off'}`;
  G.audio?.tick?.();
};
photo.zoom = (d) => {
  fov = Math.max(18, Math.min(75, fov + d));
};
photo.turn = (x, y) => {
  yaw -= x;
  pitch = Math.max(-1.35, Math.min(1.35, pitch - y));
};
photo.frame = (dt) => {
  shotT -= dt;
  const K = G.keys,
    S = G.stick,
    R = G.stick2,
    T = G.trig,
    sl = fov / 50,
    k = 1.5 * sl * dt;
  photo.turn(
    ((K.has('ArrowRight') ? 1 : 0) - (K.has('ArrowLeft') ? 1 : 0) + R[0] * 1.3) * k,
    ((K.has('ArrowDown') ? 1 : 0) - (K.has('ArrowUp') ? 1 : 0) + R[1]) * k,
  );
  photo.zoom(
    ((K.has('-') || K.has('z') ? 1 : 0) - (K.has('=') || K.has('+') || K.has('x') ? 1 : 0) + T[0] - T[1]) * dt * 30,
  );
  if (free) {
    const t = G.touch,
      x = (K.has('d') ? 1 : 0) - (K.has('a') ? 1 : 0) + S[0],
      f = (K.has('w') ? 1 : 0) - (K.has('s') ? 1 : 0) - S[1] + (t.fg ? 1 : 0) - (t.fb ? 1 : 0),
      u = (K.has('r') ? 1 : 0) - (K.has('v') ? 1 : 0) + (G.btn.rb ? 1 : 0) - (G.btn.lb ? 1 : 0),
      v = (inside ? 1.6 : 3.4) * dt,
      p = G.cam.position;
    p.x += (Math.cos(yaw) * x - Math.sin(yaw) * f) * v;
    p.z += (-Math.sin(yaw) * x - Math.cos(yaw) * f) * v;
    p.y += u * v * 0.6;
    const dx = p.x - home.x,
      dz = p.z - home.z,
      d = Math.hypot(dx, dz);
    if (d > reach) {
      p.x = home.x + (dx / d) * reach;
      p.z = home.z + (dz / d) * reach;
    }
    p.y = Math.max(home.y - 3, 0.22, Math.min(inside ? Math.min(home.y + 0.6, 2.4) : home.y + 4, p.y));
  }
  aim();
  const h = frameH();
  if (was !== h) {
    was = h;
    $('fframe').style.height = `${h * 100}vh`;
    $('fframe').style.width = `${h * 150}vh`;
  }
  if (shotT < -0 && !$('fprint').hidden && shotT < -2.6) $('fprint').hidden = true;
};
// a picture that was made somewhere else (the sticker booth)
photo.add = (s, c, t) => {
  if (photo.list.length + photo.roll.length >= ROLL) return false;
  photo.list.push({ s, c, d: stamp(), t });
  keep();
  return true;
};
photo.shot = () => {
  if (!photo.open || shotT > 0) return;
  if (photo.list.length + photo.roll.length >= ROLL) {
    info('The album is full. Take one out and there is room for this.');
    return;
  }
  if (!G.save.quickFilm && photo.roll.length >= SHOTS) {
    info('That film is finished. Any konbini counter will develop it, and put a new one in.');
    return;
  }
  shotT = 0.9;
  const { cam } = G,
    f0 = fov,
    U = uni,
    L = [7, 6].map((i) => [i, U.uLP.value[i].clone(), U.uLC.value[i].clone()]);
  film ||= api.pass(
    {
      t: { value: api.rb.texture },
      a: { value: api.glow[0].texture },
      b: { value: api.glow[1].texture },
      uSeed: { value: 0 },
      uLeak: { value: 0 },
      uFlash: { value: 1 },
      uCut: { value: new THREE.Vector2(PW, PH) },
    },
    FILM,
  );
  rt ||= new THREE.WebGLRenderTarget(PW, PH, { depthBuffer: false });
  film.uniforms.uSeed.value = Math.random() * 60;
  film.uniforms.uFlash.value = flash ? 1 : 0;
  film.uniforms.uLeak.value = Math.random() < 0.16 ? 0.5 + Math.random() * 0.5 : 0;
  if (flash) {
    const d = cam.getWorldDirection(new THREE.Vector3()),
      p = cam.position;
    U.uLP.value[7].set(p.x + Math.cos(yaw) * 0.12, p.y + 0.1, p.z - Math.sin(yaw) * 0.12, 4.8);
    U.uLC.value[7].set(2.6, 2.62, 2.7);
    U.uLP.value[6].set(p.x + d.x * 0.3, p.y + 0.1, p.z + d.z * 0.3, 1.6);
    U.uLC.value[6].set(0.6, 0.6, 0.65);
  }
  fov = (2 * Math.atan(Math.tan((f0 * Math.PI) / 360) * frameH()) * 180) / Math.PI;
  aim();
  const px = api.snap(film, rt, PW, PH),
    lines = trails(cam);
  fov = f0;
  aim();
  for (const [i, a, b] of L) {
    U.uLP.value[i].copy(a);
    U.uLC.value[i].copy(b);
  }
  const v = document.createElement('canvas');
  v.width = PW;
  v.height = PH;
  const c = v.getContext('2d'),
    im = c.createImageData(PW, PH);
  for (let y = 0; y < PH; y++) im.data.set(px.subarray((PH - 1 - y) * PW * 4, (PH - y) * PW * 4), y * PW * 4);
  c.putImageData(im, 0, 0);
  // whatever was driving past leaves its lamps smeared across the frame
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.lineCap = c.lineJoin = 'round';
  for (const { pts, col } of lines)
    for (const [wide, al] of [
      [11, 0.1],
      [5, 0.22],
      [2, 0.6],
    ])
      for (let i = 1; i < pts.length; i++) {
        c.strokeStyle = `rgba(${col},${al * (1 - i / pts.length)})`;
        c.lineWidth = wide;
        c.beginPath();
        c.moveTo(...pts[i - 1]);
        c.lineTo(...pts[i]);
        c.stroke();
      }
  c.restore();
  c.font = '26px DotGothic16, monospace';
  c.textAlign = 'right';
  c.shadowColor = '#ff5a10';
  c.shadowBlur = 9;
  c.fillStyle = '#ffb45e';
  c.fillText(stamp(), PW - 34, PH - 28);
  c.fillText(stamp(), PW - 34, PH - 28);
  const s = v.toDataURL('image/jpeg', 0.7),
    n = near(14)
      .map((p) => p.name)
      .filter((q) => ['Dex', 'Kenji', 'Mio', 'Tasha', 'Mr. Sato'].includes(q));
  const onRoll = !G.save.quickFilm;
  (onRoll ? photo.roll : photo.list).push({
    s,
    c:
      (G.placeName() ||
        { silvia: "Dex's car", bus: 'The night bus', crossing: 'The crossing' }[api.chapter().id] ||
        'Japan') + (n.length && cheese && posed.length ? `, ${[...new Set(n)].join(', ')}` : ''),
    d: stamp(),
    t: tabNow(api.chapter()),
  });
  const ok = keep();
  left();
  G.audio?.shutter?.();
  $('fpop').className = '';
  void $('fpop').offsetWidth;
  $('fpop').className = flash ? 'on' : 'soft';
  // a disposable camera doesn't show you anything until it has been to the counter
  $('fprint').hidden = onRoll;
  $('fprint').className = '';
  void $('fprint').offsetWidth;
  $('fprint').className = 'on';
  $('fprint').replaceChildren(Object.assign(new Image(), { src: s, alt: 'The picture you just took' }));
  G.rumble?.(0.2, 0.5, 90);
  info(
    ok
      ? onRoll
        ? 'Click. It is on the film. Any konbini develops it.'
        : ''
      : "This browser has no room left, so this one won't be there next time.",
  );
  if (photo.spot) {
    const got = (G.save.spots ||= []);
    if (!got.includes(photo.spot)) got.push(photo.spot);
    G.store();
    if (ok) info(`Photo spot got: ${got.length} of ${SPOT_COUNT}.`);
  }
  shotT = 0.35;
};
// the album: prints in plastic sleeves, with whatever you write under them
photo.show = (on, at = -1) => {
  photo.album = on;
  $('album').hidden = !on;
  $('fprint').hidden = true;
  if (!on) {
    document.activeElement?.blur?.();
    api.shut?.();
    return;
  }
  sheetAt = at;
  const l = photo.list,
    box = $('aprints'),
    b = (t, f, c = 'plain') => {
      const q = Object.assign(document.createElement('button'), { textContent: t, className: c });
      q.onclick = f;
      return q;
    };
  $('acount').textContent = l.length
    ? `${l.length} of ${ROLL} sleeves`
    : 'Nothing in it yet. Press K, or Camera, whenever something looks good.';
  const shown = l.map((p, i) => [p, i]).filter(([p]) => tab === 'all' || p.t === tab);
  if (photo.roll.length)
    $('acount').textContent += `  ${photo.roll.length} on the film: develop it at any konbini counter.`;
  const quick = b(G.save.quickFilm ? 'Prints: right away' : 'Prints: at a konbini', () => {
    G.save.quickFilm = !G.save.quickFilm;
    if (G.save.quickFilm) photo.develop();
    G.store();
    photo.show(true);
  });
  quick.id = 'aquick';
  $('aquick')?.remove();
  if (at < 0) $('aback').before(quick);
  $('atabs').hidden = !l.length || at >= 0;
  $('atabs').replaceChildren(
    ...TABS.map(([k, name]) => {
      const n = k === 'all' ? l.length : l.filter((p) => p.t === k).length,
        q = b(
          `${name} ${n}`,
          () => {
            tab = k;
            photo.show(true);
            $('atabs').querySelector('[aria-pressed=true]')?.focus({ preventScroll: true });
          },
          k === tab ? 'main' : 'plain',
        );
      q.setAttribute('aria-pressed', k === tab);
      return q;
    }),
  );
  // Previous and Next stay inside the tab you are looking at
  const step = (d) => {
    const ids = shown.map(([, i]) => i),
      j = ids.indexOf(at);
    photo.show(true, ids.length ? ids[(j + d + ids.length) % ids.length] : at);
  };
  if (at >= 0 && l[at]) {
    const p = l[at],
      i = Object.assign(new Image(), { src: p.s, alt: p.c }),
      w = Object.assign(document.createElement('input'), { value: p.c, maxLength: 44, id: 'awrite' });
    w.setAttribute('aria-label', 'Write on it');
    w.onchange = () => {
      p.c = w.value.trim();
      keep();
    };
    const f = document.createElement('figure');
    f.className = 'big';
    f.append(i, w);
    const row = document.createElement('div');
    row.className = 'row';
    let sure = 0;
    row.append(
      b('Back', () => photo.show(true), 'main'),
      b('Previous', () => step(-1)),
      b('Next', () => step(1)),
      b(`Tab: ${TABS.find(([k]) => k === p.t)[1]}`, () => {
        const next = TABS.findIndex(([k]) => k === p.t) + 1;
        p.t = TABS[next < TABS.length ? next : 1][0];
        tab = tab === 'all' ? 'all' : p.t;
        keep();
        photo.show(true, at);
      }),
      ...(api.save ? [b('Save to my computer', () => api.save(`japan2002-${at + 1}.jpg`, p.s))] : []),
      b('Take it out', (e) => {
        if (!sure) {
          sure = 1;
          e.target.textContent = 'Sure? Tap again';
          return;
        }
        l.splice(at, 1);
        keep();
        photo.show(true);
      }),
    );
    box.className = 'one';
    box.replaceChildren(f, row);
    row.children[0].focus({ preventScroll: true });
  } else {
    box.className = '';
    box.replaceChildren(
      ...shown
        .map(([p, i]) => {
          const q = b('', () => photo.show(true, i), 'print');
          q.style.rotate = `${(((i * 41) % 7) - 3) * 0.6}deg`;
          q.append(
            Object.assign(new Image(), { src: p.s, alt: '' }),
            Object.assign(document.createElement('span'), { textContent: p.c }),
          );
          return q;
        })
        .reverse(),
    );
    (box.querySelector('button') || $('aback')).focus({ preventScroll: true });
  }
};
photo.waiting = () => photo.roll.length;
photo.develop = () => {
  const n = photo.roll.length;
  if (!n) return 0;
  photo.list.push(...photo.roll.splice(0));
  keep();
  return n;
};
photo.back = () => (sheetAt >= 0 ? photo.show(true) : photo.show(false));
photo.init = (g, a) => {
  G = g;
  api = a;
  try {
    const clean = (l) =>
      (Array.isArray(l) ? l : [])
        .filter((p) => typeof p?.s === 'string' && p.s.startsWith('data:image/jpeg'))
        .map((p) => ({
          s: p.s,
          c: String(p.c || ''),
          d: String(p.d || ''),
          // pictures from before there were tabs start under Around town; you can move them
          t: TABS.some(([k]) => k !== 'all' && k === p.t) ? p.t : 'town',
        }))
        .slice(0, ROLL);
    photo.list.push(...clean(JSON.parse(localStorage.getItem(KEY))));
    photo.roll.push(...clean(JSON.parse(localStorage.getItem(KEY + '.roll'))));
  } catch {
    /* an empty album is fine */
  }
  G.pics = photo.list;
  G.album = () => photo.show(true);
  $('ftake').onclick = photo.shot;
  $('fflash').onclick = photo.flash;
  $('fsay').onclick = photo.cheese;
  $('fout').onclick = () => photo.stop();
  $('falbum').onclick = () => photo.show(true);
  $('aback').onclick = () => photo.show(false);
  $('fin').onclick = () => photo.zoom(-7);
  $('fzo').onclick = () => photo.zoom(7);
  let d = null;
  const V = $('fdrag');
  V.onpointerdown = (e) => {
    d = [e.clientX, e.clientY];
    V.setPointerCapture(e.pointerId);
  };
  V.onpointermove = (e) => {
    if (!d) return;
    const s = (0.0034 * fov) / 50;
    photo.turn(-(e.clientX - d[0]) * s, -(e.clientY - d[1]) * s);
    d = [e.clientX, e.clientY];
  };
  V.onpointerup = V.onpointercancel = () => {
    d = null;
  };
  V.onwheel = (e) => {
    e.preventDefault();
    photo.zoom(Math.sign(e.deltaY) * 3);
  };
};
photo.keys = keys;
photo.saver = (f) => {
  api.save = async (n, s) => {
    try {
      await f(n, await (await fetch(s)).blob());
    } catch {
      /* they said no */
    }
  };
};
