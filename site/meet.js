// Other people. If you turn it on, everyone who has this page open and is in the same place shows up, with their car.
// What arrives here comes from other people's browsers, so every field is checked before it's used, and text only ever goes on a picture.
import { THREE } from './common.js';
import { ownCar, TYPES } from './cars.js';
import { person, pack, unpack } from './char.js';
import { ORDER } from './discs.js';
import { GARAGE, PARTS } from './parts.js';
import { tidy } from './look.js';
export const PHRASES = [
  'こんばんは',
  'Nice car',
  'One more?',
  'Follow me',
  'Again!',
  'Coffee?',
  'ありがとう',
  'Heading home',
];
const clean = (s) =>
    String(s ?? '')
      .replace(/[^\p{L}\p{N} _.\-!?]/gu, '')
      .trim()
      .slice(0, 14),
  n = (v, m = 5000) => (typeof v === 'number' && isFinite(v) ? Math.max(-m, Math.min(m, v)) : 0);
let room = null,
  tried = false,
  stop = null,
  list = [],
  G,
  place = null,
  sceneNow = null,
  clock = 0,
  say = -1,
  sayT = 0,
  seen = new Map();
const here = new Map();
function tagTex(name, words) {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 110;
  const x = c.getContext('2d');
  x.textAlign = 'center';
  x.font = '700 30px "Noto Sans JP", sans-serif';
  if (words) {
    const w = Math.min(310, x.measureText(words).width + 34);
    x.fillStyle = 'rgba(243,236,226,.95)';
    x.beginPath();
    x.roundRect(160 - w / 2, 2, w, 46, 10);
    x.fill();
    x.fillStyle = '#1b161e';
    x.fillText(words, 160, 36, 290);
  }
  x.font = '700 27px "Noto Sans JP", sans-serif';
  x.lineWidth = 6;
  x.strokeStyle = 'rgba(0,0,0,.8)';
  x.strokeText(name, 160, 92, 300);
  x.fillStyle = '#ffb45a';
  x.fillText(name, 160, 92, 300);
  return new THREE.CanvasTexture(c);
}
function drop(k) {
  const p = here.get(k);
  if (!p) return;
  for (const o of [p.car?.g, p.man?.g, p.tag]) if (o) sceneNow?.remove(o);
  p.tag?.material.map?.dispose();
  here.delete(k);
}
const clear = () => {
  for (const k of [...here.keys()]) drop(k);
};
function put(k, d) {
  let p = here.get(k);
  const ride = GARAGE[d.c] && Object.hasOwn(GARAGE, d.c) ? d.c : 's0',
    col = Math.abs(Math.floor(n(d.k, 9))) % TYPES[ride].cols.length,
    parts = Array.isArray(d.p) ? d.p.filter((q) => typeof q === 'string' && Object.hasOwn(PARTS, q)).slice(0, 12) : [],
    who = unpack(d.m),
    dress = tidy(d.l),
    name = clean(d.n) || 'Someone',
    look = [ride, col, ...parts, ...pack(who), ...dress, dress[7] === 5 ? name : ''].join(),
    words = Number.isInteger(d.w) && Date.now() - (p?.heard ?? 0) < 6000 ? PHRASES[d.w] || '' : '';
  if (p && p.look !== look) {
    drop(k);
    p = null;
  }
  if (!p) {
    const car = ownCar({ ride, col, parts, look: dress, handle: name }),
      man = person(who, { pose: 'pockets' }),
      tag = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false }));
    tag.scale.set(1.9, 0.65, 1);
    tag.renderOrder = 8;
    sceneNow.add(car.g, man.g, tag);
    p = { look, car, man, tag, x: n(d.x), y: n(d.y), z: n(d.z), h: n(d.h, 1e4), s: 0, heard: 0, w: null, key: '' };
    here.set(k, p);
  }
  if (d.wt !== p.wt) {
    if (p.wt !== undefined || d.wt) p.heard = Date.now();
    p.wt = d.wt;
    if (Number.isInteger(d.w) && p.heard) G.audio?.horn(380, 0.03);
  }
  p.to = {
    x: n(d.x),
    y: n(d.y, 400),
    z: n(d.z),
    h: n(d.h, 1e4),
    vx: n(d.vx, 80),
    vz: n(d.vz, 80),
    f: !!d.f,
    cx: n(d.cx),
    cz: n(d.cz),
    ch: n(d.ch, 1e4),
    s: n(d.s, 1),
    at: performance.now(),
  };
  p.name = name;
  p.r =
    Array.isArray(d.r) &&
    d.r.length === 4 &&
    d.r.every((q) => Number.isInteger(q) && q >= 0 && q < 1e6) &&
    d.r[0] < 4 &&
    d.r[1] < 2
      ? d.r
      : null;
  p.d = Number.isInteger(d.d) ? d.d & 127 : 0;
  const key = name + '|' + words;
  if (key !== p.key) {
    p.key = key;
    p.tag.material.map?.dispose();
    p.tag.material.map = tagTex(name, words);
    p.tag.material.needsUpdate = true;
  }
}
export const meet = {
  get on() {
    return G?.mode === 'meet';
  },
  get count() {
    return here.size;
  },
  names: () => [...here.values()].map((p) => p.name),
  ready: () => !!room,
  tried: () => tried,
  async init(g) {
    G = g;
    try {
      room = (await globalThis.claude?.use?.('room')) ?? null;
    } catch {
      room = null;
    }
    tried = true;
    if (room && this.on) this.join();
  },
  join() {
    if (!room || stop) return;
    stop = room.onPeers(
      (c) => {
        list = c.peers;
      },
      () => {
        room = null;
        stop = null;
        list = [];
        clear();
      },
    );
  },
  // coming in from the title screen, or leaving again
  set(v) {
    if (v) this.join();
    else {
      stop?.();
      stop = null;
      list = [];
      clear();
      room
        ?.presence(
          Object.fromEntries(
            [
              'v',
              'g',
              'n',
              'c',
              'k',
              'p',
              'x',
              'y',
              'z',
              'h',
              'vx',
              'vz',
              's',
              'f',
              'cx',
              'cz',
              'ch',
              'w',
              'wt',
              'm',
              'l',
              'r',
              'd',
            ].map((q) => [q, null]),
          ),
        )
        .catch(() => {});
      place = null;
    }
  },
  // the drag strip: [0 nothing, 1 on the line, 2 running, 3 finished], lane, time in ms, a number both sides use to pick when the arms drop
  run: null,
  rival(lane, key) {
    for (const [k, p] of here)
      if (p.r && p.r[1] !== lane && (key ? k === key : p.r[0] === 1 || p.r[0] === 2))
        return { key: k, name: p.name, r: p.r };
    return null;
  },
  // somebody standing next to you, and which discs they carry
  near(x, z) {
    let b = null,
      m = 3;
    for (const p of here.values()) {
      const q = Math.hypot(p.x - x, p.z - z);
      if (p.to?.f && q < m) {
        m = q;
        b = p;
      }
    }
    return b && { name: b.name, x: b.x, z: b.z, discs: ORDER.filter((k, i) => (b.d >> i) & 1) };
  },
  speak() {
    if (!this.on || !place) return null;
    const t = performance.now();
    say = t - sayT < 1600 ? (say + 1) % PHRASES.length : say < 0 ? 0 : say;
    sayT = t;
    return PHRASES[say];
  },
  // where: the name of the place, or null. me: what you look like to everyone else right now
  tick(dt, where, scene, me) {
    if (where !== place) this.run = null;
    if (where !== place || scene !== sceneNow) {
      clear();
      sceneNow = scene;
      if (place && !where) room?.presence({ g: null }).catch(() => {});
      place = where;
    }
    if (!room || !this.on || !place) return;
    const S = G.save;
    clock += dt;
    if (clock > 0.09 && me) {
      clock = 0;
      const r = (v) => Math.round((v || 0) * 100) / 100,
        quiet = performance.now() - sayT > 6000;
      room
        .presence({
          v: 1,
          g: place,
          n: clean(S.handle) || 'Someone',
          c: S.ride,
          k: S.col,
          p: S.parts.filter((q) => PARTS[q]?.look || q === 'coils'),
          x: r(me.x),
          y: r(me.y),
          z: r(me.z),
          h: r(me.h),
          vx: r(me.vx),
          vz: r(me.vz),
          s: r(me.s),
          f: me.foot ? 1 : 0,
          cx: r(me.cx),
          cz: r(me.cz),
          ch: r(me.ch),
          w: quiet || say < 0 ? null : say,
          wt: quiet ? 0 : Math.round(sayT),
          m: pack(S.me),
          l: tidy(S.look),
          r: this.run,
          d: ORDER.reduce((q, k, i) => q | (S.discs.includes(k) ? 1 << i : 0), 0),
        })
        .catch(() => {});
    }
    seen.clear();
    for (const p of list) {
      if (p.sameTab || p.kind !== 'viewer' || seen.size >= 15) continue;
      const d = p.presence;
      if (!d || d.v !== 1 || d.g !== place) continue;
      seen.set(p.peer, 1);
      if (here.get(p.peer)?.src !== d || here.get(p.peer)?.key.split('|')[1]) {
        put(p.peer, d);
        here.get(p.peer).src = d;
      }
    }
    for (const k of [...here.keys()]) if (!seen.has(k)) drop(k);
    for (const p of here.values()) {
      const o = p.to,
        late = Math.min(0.35, (performance.now() - o.at) / 1000),
        gx = o.x + o.vx * late,
        gz = o.z + o.vz * late,
        e = 1 - Math.exp(-dt * 9),
        far = Math.hypot(gx - p.x, gz - p.z) > 25;
      p.x = far ? gx : p.x + (gx - p.x) * e;
      p.z = far ? gz : p.z + (gz - p.z) * e;
      p.y += (o.y - p.y) * e;
      p.h += Math.atan2(Math.sin(o.h - p.h), Math.cos(o.h - p.h)) * e;
      const c = p.car.g,
        sp = Math.hypot(o.vx, o.vz);
      if (o.f) {
        c.position.set(o.cx, 0, o.cz);
        c.rotation.y = -o.ch;
      } else {
        c.position.set(p.x, p.y, p.z);
        c.rotation.y = -p.h;
        for (const [w, m] of p.car.wheels) w.rotation.x -= (m * sp * dt) / p.car.t.r;
      }
      p.man.g.visible = o.f;
      if (o.f) {
        p.man.x = p.x;
        p.man.z = p.z;
        p.man.base = p.h;
        p.man.step(dt, performance.now() / 1000, me && !me.foot ? null : me ? [me.x, me.z] : null, false);
      }
      p.tag.position.set(p.x, p.y + (o.f ? 2.15 : 2.0), p.z);
      const d = Math.hypot(p.x - G.cam.position.x, p.z - G.cam.position.z),
        k = Math.max(1, d / 9);
      p.tag.scale.set(2.5 * k, 0.86 * k, 1);
      p.tag.visible = d < 120;
    }
  },
};
