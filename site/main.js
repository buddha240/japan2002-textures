// The shell every scene shares: picture, controls, talking, menus, saving. Scenes live in map.js, ride1.js, ride2.js, lot.js and ride3.js.
import { snackTake, snackSwap, snackTick } from './snack.js';
import { hosting } from './pvc.js';
import { matsuriAt } from './matsuri.js';
import { cool, canCool, coolStart, coolEnd, coolTick } from './cooldown.js';
import { mdwheel } from './mdwheel.js';
import { controls } from './controls.js';
import { CHARS, FACES } from './signs.js';
import { THREE, uni, setSharp } from './common.js';
import { makeHQ } from './hq.js';
import { makeAudio } from './audio.js';
import { map } from './map.js';
import { bus } from './ride1.js';
import { silvia } from './ride2.js';
import { lot } from './lot.js';
import { docks } from './ride3.js';
import { VENUES } from './places.js';
import { STATIONS, MDS } from './radio.js';
import { radioTick, quirk, skipIntro } from './extras.js';
import { drawDeck } from './deck.js';
import { gear } from './gear.js';
import { track } from './track.js';
import { crossing } from './crossing.js';
import { weather } from './weather.js';
import { nextSeason, setSeason, seasonName, aloft } from './seasons.js';
import { meet } from './meet.js';
import { story, bind } from './story.js';
import { load, store, fresh, NAME } from './save.js';
import { maker } from './maker.js';
import { home } from './home.js';
import { drawMap } from './papermap.js';
import { drawStamps, watchStamps } from './stamps.js';
import { riderTick } from './rider.js';
import { soba } from './soba.js';
import { boutique } from './boutique.js';
import { drive } from './road.js';
import { bay } from './bay.js';
import { hang } from './hang.js';
import { park } from './park.js';
import { trip } from './trip.js';
import { drawChart } from './chart.js';
import { dash } from './dash.js';
import { turbo } from './parts.js';
import { city } from './city.js';
import { metro } from './metro.js';
import { express } from './express.js';
import { desk } from './desk.js';
import { phone } from './phone.js';
import { style } from './style.js';
import { photo } from './photo.js';
import { tvgame } from './tvgame.js';
import { arcade } from './arcade.js';

const $ = (id) => document.getElementById(id),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  mix = (a, b, t) => a + (b - a) * t;
try {
  await Promise.race([
    Promise.all(
      ['900 40px "Noto Sans JP"', '700 40px "Noto Sans JP"', '600 40px Caveat', ...FACES].map((f) =>
        document.fonts.load(f, CHARS),
      ),
    ),
    new Promise((r) => setTimeout(r, 6000)),
  ]);
} catch {
  /* the device's own font will do */
}

const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.setClearColor(0x000000, 1);
const RT = (depth) =>
  // the stencil isn't used, but asking for one gets a 24-bit depth buffer instead of 16: thin layers like lamps and plates stop flickering
  new THREE.WebGLRenderTarget(16, 16, {
    type: THREE.HalfFloatType,
    depthBuffer: depth,
    stencilBuffer: depth,
    samples: depth ? 4 : 0,
  });
const rw = RT(true),
  rb = RT(true),
  q1 = RT(false),
  q2 = RT(false),
  q3 = RT(false),
  q4 = RT(false);
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)),
  quadScene = new THREE.Scene().add(quad);
quad.frustumCulled = false;
const pass = (u, f) =>
  new THREE.ShaderMaterial({
    uniforms: u,
    depthTest: false,
    depthWrite: false,
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'varying vec2 vU;' + f,
  });
const copy = pass({ t: { value: rw.texture } }, 'uniform sampler2D t; void main(){ gl_FragColor = texture2D(t, vU); }');
const bright = pass(
  { t: { value: null } },
  'uniform sampler2D t; void main(){ vec3 c = clamp(texture2D(t, vU).rgb, vec3(0.0), vec3(6.0)); if (!(c.r + c.g + c.b >= 0.0)) c = vec3(0.0); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.45, 1.3, l), 1.0); }',
);
const blur = pass(
  { t: { value: null }, d: { value: new THREE.Vector2() } },
  'uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = texture2D(t, vU).rgb * 0.227; c += (texture2D(t, vU + d * 1.38).rgb + texture2D(t, vU - d * 1.38).rgb) * 0.316; c += (texture2D(t, vU + d * 3.23).rgb + texture2D(t, vU - d * 3.23).rgb) * 0.070; gl_FragColor = vec4(c, 1.0); }',
);
const final = pass(
  {
    t: { value: rb.texture },
    a: { value: q1.texture },
    b: { value: q3.texture },
    uFade: { value: 0 },
    uTime: uni.uTime,
    uRes: { value: new THREE.Vector2() },
    uHQ: { value: 0 },
  },
  `
  uniform sampler2D t, a, b; uniform float uFade, uTime, uHQ; uniform vec2 uRes;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23)) + uTime * 3.1) * 43758.5); }
  void main(){ vec2 e = (vU - 0.5); vec2 o = e * dot(e, e) * 0.006;
    vec3 c = vec3(texture2D(t, vU + o).r, texture2D(t, vU).g, texture2D(t, vU - o).b);
    if (uHQ > 0.5) { // smoother, deeper, wider bloom; no banding
      c += texture2D(a, vU).rgb * 0.68 + texture2D(b, vU).rgb * 0.66;
      c *= 1.25; c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14); c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.15));
      float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(l), c, 1.08);
      c += mix(vec3(-0.008, 0.004, 0.02), vec3(0.016, 0.005, -0.012), smoothstep(0.1, 0.75, l));
      c *= 1.0 - dot(e, e) * 0.55; c += (h(floor(vU * uRes)) - 0.5) * 0.012;
      gl_FragColor = vec4(c * uFade, 1.0); return; }
    c += texture2D(a, vU).rgb * 0.55 + texture2D(b, vU).rgb * 0.50;
    c = 1.0 - exp(-c * 1.35); c = pow(c, vec3(1.0 / 2.1));
    c = mix(c, c * c * (3.0 - 2.0 * c), 0.35); c = max(c - 0.055, 0.0) * 1.10; c *= 1.0 - dot(e, e) * 0.75;
    vec2 g = floor(vU * uRes); c += (h(g) - 0.5) * 0.035;
    float d = mod(g.x + g.y * 2.0, 4.0) / 4.0 - 0.375; c = floor(c * 48.0 + 0.5 + d) / 48.0;
    gl_FragColor = vec4(c * uFade, 1.0); }`,
);
const run = (m, target) => {
  quad.material = m;
  renderer.setRenderTarget(target);
  renderer.render(quadScene, quadCam);
};

const hq = makeHQ(pass, run);
const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.06, 4200);
export const G = {
  cam,
  tex: rw.texture,
  res: new THREE.Vector2(),
  audio: null,
  time: 0,
  live: false,
  calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
  stick: [0, 0],
  stick2: [0, 0],
  trig: [0, 0],
  btn: {},
  touch: {},
  save: load(),
  store: () => store(G.save),
  sub,
  talk,
  goal,
  meter,
  prompt,
  rumble,
  cut,
  shop,
  busy: false,
  foot: false,
  padOn: false,
  keys: new Set(),
  look: { yaw: 66, pitch: -2, ty: 66, tp: -2, lean: 0, lt: 0 },
  clamp,
  mix,
  say,
  catchItem,
  caught: new Map(),
  hint: (t) => {
    $('tip').textContent = t;
    $('tip').className = t ? 'on' : '';
  },
};
bind(G);
phone.init(G);
G.mode = 'story';
document.title = $('gname').textContent = NAME;
let quality = 540,
  drop = 0; // how tall the classic picture is drawn, and how much the better ones have given up to keep moving
const gfx = () => G.save.gfx || 0; // 0 classic, 1 high, 2 high (lighter), 3 ultra
const GFX = ['PS2 classic', 'high', 'high, lighter', 'ultra (PC)'],
  TALL = [0, 1080, 720, 2160];
function nextGfx() {
  G.save.gfx = [2, 3, 1, 0][gfx()]; // classic, lighter, high, ultra, round again
  G.store();
  drop = 0;
  resize();
  gfxLabel();
}
function gfxLabel() {
  for (const id of ['gfx', 'gfx0']) $(id).textContent = `Graphics: ${GFX[gfx()]}`;
}
function resize() {
  const w = innerWidth,
    h = innerHeight,
    tall = gfx() ? TALL[gfx()] - drop : quality,
    H = Math.round(Math.min(tall, h * Math.min(devicePixelRatio, gfx() ? 2 : 1.5))),
    W = Math.max(2, Math.round((H * w) / h));
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  rw.setSize(W, H);
  rb.setSize(W, H);
  for (const [r, k] of [
    [q1, 4],
    [q2, 4],
    [q3, 14],
    [q4, 14],
  ])
    r.setSize(Math.max(2, (W / k) | 0), Math.max(2, (H / k) | 0));
  cam.aspect = w / h;
  uni.uH.value = H;
  hq.size(W, H);
  hq.ultra(gfx() === 3);
  final.uniforms.uHQ.value = gfx() ? 1 : 0;
  uni.uFine.value = gfx() === 3 ? 2 : gfx() ? 1 : 0;
  setSharp(gfx() === 3 ? 4 : gfx() === 1 ? 2 : 1);
  G.res.set(W, H);
  final.uniforms.uRes.value.set(W, H);
}
addEventListener('resize', resize);
resize();

// ---- the night, in order
const STEPS = [
  { ch: map, name: 'The flight', o: { leg: 0 } },
  { ch: bus, name: 'The night bus' },
  // there used to be a second flight here; the number is kept so saved nights still line up
  { ch: silvia, name: 'Dex picks you up', hide: 1 },
  { ch: silvia, name: 'Dex picks you up' },
  { ch: lot, name: 'The parking lot', o: { mode: 'night' } },
  { ch: docks, name: 'The docks' },
  { ch: lot, name: 'Morning', o: { mode: 'dawn' }, hide: 1 },
  // and everywhere else you can go from the lot
  { ch: gear, name: 'Second Gear' },
  { ch: track, name: 'The tracks', hide: 1 },
  { ch: map, name: 'Somewhere else', o: { leg: 2 } },
  { ch: crossing, name: 'The crossing', hide: 1 },
  { ch: map, name: 'The flight home', o: { leg: 3 }, hide: 1 },
  { ch: maker, name: 'Your character', hide: 1 },
  { ch: home, name: 'Home', keep: 1 },
  { ch: soba, name: 'Hoshiya' },
  { ch: drive, name: 'The town road' },
  { ch: bay, name: 'Daikoku' },
  { ch: desk, name: 'New Jersey', keep: 1, first: 1 },
  { ch: style, name: 'Your car', hide: 1 },
  { ch: city, name: 'Downtown' },
  { ch: express, name: 'The expressway' },
  { ch: hang, name: 'Out for the night' },
  { ch: park, name: 'Parking' },
  { ch: trip, name: 'On the road' },
  { ch: boutique, name: 'The shops' },
  { ch: metro, name: 'The big city' },
];
const LOT = 4,
  DAWN = 6,
  DESK = 17,
  HOME = 13;
let ch = bus;
const built = new Set();
function enter(c) {
  if (ch !== c || !built.has(c)) {
    ch.leave?.();
    ch = c;
    if (!built.has(c)) {
      ch.build(G);
      built.add(c);
    }
    ch.enter(G);
    const [, , , , y, p] = ch.view;
    Object.assign(G.look, { yaw: y, ty: y, pitch: p, tp: p });
  }
}
const say_ = { t: 0 };
function say(jp, en, chime = true) {
  $('jp').textContent = jp;
  $('en').textContent = en;
  $('led').className = 'on';
  say_.t = 5.5;
  if (chime) G.audio?.chime();
}
function catchItem(id) {
  if (G.caught.has(id)) return;
  G.caught.set(id, 1);
  G.save.caught = [...G.caught.keys()];
  G.store();
} // things you've seen or done, kept quietly

// ---- people talking
const key = (k) =>
    ({
      use: G.padOn ? 'A' : touchy ? 'Use' : 'E',
      back: G.padOn ? 'B' : touchy ? { onbus: 'Skip', spectate: 'Bus home' }[ch.only] || 'Out' : 'E',
      skip: G.padOn ? 'A' : touchy ? 'Skip' : 'E',
      win: G.padOn ? 'A' : touchy ? 'Window' : 'W',
      cam: G.padOn ? 'RB' : touchy ? '' : 'C',
    })[k],
  touchy = matchMedia('(pointer: coarse)').matches;
let tipKey = '';
function prompt(k, text) {
  const id = text ? k + G.padOn + text : '';
  if (id === tipKey) return;
  tipKey = id;
  const el = $('tip');
  if (!text) {
    el.className = '';
    return;
  }
  el.replaceChildren(
    Object.assign(document.createElement('b'), { textContent: key(k), className: G.padOn ? 'btn' : 'key' }),
    ' ' + text,
  );
  el.className = 'on';
}
G.hint = (t) => {
  if (t === tipKey) return;
  tipKey = t;
  if (t) $('tip').textContent = t;
  $('tip').className = t ? 'on' : '';
};
let goalT = '',
  goalAt = null;
const way = document.createElement('div'),
  wayTip = document.createElement('i'),
  wayFar = document.createElement('span'),
  wayV = new THREE.Vector3();
way.className = 'way';
way.setAttribute('aria-hidden', 'true');
way.append(wayTip, wayFar);
// at is where that is, [x, z], if it's a place: the arrow under the words points there from wherever you're looking
function goal(t, at = null) {
  goalAt = t ? at : null;
  if (t === goalT) return;
  goalT = t;
  $('goal').replaceChildren(t || '', way);
  $('goal').className = '';
  void $('goal').offsetWidth;
  if (t) $('goal').className = 'on';
}
function pointWay() {
  const d = goalAt ? Math.hypot(goalAt[0] - cam.position.x, goalAt[1] - cam.position.z) + (goalAt[2] || 0) : 0;
  way.hidden = !goalAt || d < 2.5;
  $('goal').classList.toggle('to', !way.hidden);
  if (way.hidden) return;
  cam.getWorldDirection(wayV);
  const a = Math.atan2(goalAt[0] - cam.position.x, -(goalAt[1] - cam.position.z)) - Math.atan2(wayV.x, -wayV.z);
  wayTip.style.transform = `rotate(${a.toFixed(2)}rad)`;
  const m = `${Math.round(d)} m`;
  if (wayFar.textContent !== m) wayFar.textContent = m;
} // it says it once, then lets you be. The pause screen still knows
function meter(m) {
  $('meter').hidden = !m;
  document.body.classList.toggle('meter', !!m);
  if (!m) return;
  $('mlabel').textContent = m.label;
  $('mfill').style.width = `${clamp(m.v, 0, 1) * 100}%`;
  $('mfill').style.background = m.color || '';
  $('mzone').hidden = m.lo == null;
  if (m.lo != null) {
    $('mzone').style.left = `${m.lo * 100}%`;
    $('mzone').style.width = `${(m.hi - m.lo) * 100}%`;
  }
}
// lines spoken while you're busy looking out of a window: they pass by on their own
const subs = [];
let subT = 0;
// the corner map: whatever the place can say about itself. Downtown draws its own
let chartAt = 0;
function chartTick(dt) {
  if (ch === city) return;
  const el = $('mini');
  if ((chartAt -= dt) > 0) return;
  chartAt = 0.1;
  const d = state === 'ride' || state === 'pause' ? ch.chart?.() : null;
  el.hidden = !d;
  if (d) drawChart(el, d);
}
const AMB = {
  road: 'fields',
  city: 'city',
  metro: 'city',
  bay: 'harbour',
  docks: 'harbour',
  home: 'town',
  lot: 'town',
  soba: 'town',
  park: 'town',
};
const ROADS = [drive, city, express, metro];
const FRIENDS = ['Dex', 'Kenji', 'Mio', 'Tasha']; // they belong to the story and stay out of the meetup
function sub(who, text, secs) {
  if (G.mode === 'meet' && FRIENDS.includes(who)) return;
  text = called(text);
  subs.push([who, text, secs || 1.6 + text.length * 0.055]);
}
function runSubs(dt) {
  if (subT > 0) {
    subT -= dt;
    if (subT <= 0) $('sub').className = '';
    return;
  }
  if (subs.length && !talkQ) {
    const [w, x, s] = subs.shift();
    const jp = both(x);
    $('sub').replaceChildren(
      ...(w ? [Object.assign(document.createElement('b'), { textContent: w })] : []),
      ...(jp[0] ? [Object.assign(document.createElement('small'), { textContent: jp[0] })] : []),
      jp[1],
    );
    $('sub').className = 'on';
    subT = s;
  }
}
// a real conversation: one line at a time, you choose when it moves on
let talkQ = null,
  typed = 0,
  full = '',
  choice = null;
function talk(lines, done) {
  talkQ = { q: [...lines], done };
  G.busy = true;
  G.keys.clear();
  prompt();
  subs.length = 0;
  $('sub').className = '';
  subT = 0;
  nextLine();
}
G.placeName = () =>
  ({
    lot: 'Parking lot',
    docks: 'The docks',
    home: 'Home',
    soba: 'Hoshiya',
    boutique: 'The shops',
    bay: 'Daikoku',
    gear: 'Second Gear',
    track: 'The track',
    drive: 'The road',
  })[ch.id] || '';
const called = (G.called = (x) => {
  const n = G.save.handle;
  return n && n !== 'Nick' ? x.replace(/\bNick\b/g, n).replace(/ニック/g, n) : x;
}); // everybody uses the name you gave yourself
// Japanese with its meaning: '日本語\n"English"'. The Japanese goes small on top, the English is what you read
const both = (x) => {
  const m = /^([^\n]*[\u3040-\u9fff][^\n]*)\n"([\s\S]*)"\s*$/.exec(x || '');
  return m ? [m[1], m[2]] : ['', x];
};
G.both = both;
function nextLine() {
  const l = talkQ.q.shift();
  choice = null;
  $('choices').replaceChildren();
  if (!l) {
    const d = talkQ.done;
    talkQ = null;
    G.busy = false;
    G.speaker = null;
    $('talk').hidden = true;
    d?.();
    return;
  }
  if (l.do) {
    l.do();
    return nextLine();
  }
  $('talk').hidden = false;
  $('who').textContent = l.who || '';
  $('who').hidden = !l.who;
  const jp = both(l.text);
  full = called(jp[1]);
  $('jpline').textContent = jp[0];
  $('jpline').hidden = !jp[0];
  typed = 0;
  $('line').textContent = '';
  G.speaker = l.who;
  talkQ.l = l;
  $('more').hidden = true;
}
function options(l) {
  choice = l.choices;
  $('choices').replaceChildren(
    ...l.choices.map((c) => {
      const b = Object.assign(document.createElement('button'), {
        textContent: c.text,
        className: 'plain',
        disabled: !!c.off,
      });
      b.onclick = () => {
        if (!talkQ) return;
        choice = null;
        if (c.then) talkQ.q.unshift(...c.then);
        c.do?.();
        nextLine();
      };
      return b;
    }),
  );
  $('choices').querySelector('button:not([disabled])')?.focus({ preventScroll: true });
}
function advance() {
  if (!talkQ) return;
  if (typed < full.length) {
    typed = full.length;
    return;
  }
  if (choice) {
    const f = document.activeElement;
    if (f?.parentElement === $('choices')) f.click();
    return;
  }
  nextLine();
}
function runTalk(dt) {
  if (!talkQ || choice) return;
  if (typed < full.length || $('line').textContent.length < full.length) {
    const a = Math.floor(typed);
    typed = Math.min(full.length, typed + dt * 52);
    if (Math.floor(typed) !== a && Math.floor(typed) % 3 === 0) G.audio?.blip?.(talkQ.l.who);
    $('line').textContent = full.slice(0, Math.floor(typed));
    if (typed >= full.length) {
      if (talkQ.l.choices) options(talkQ.l);
      else $('more').hidden = false;
    }
  }
}
// a shelf, a machine, a row of cars for sale: pictures with prices. o: title, sub, items() -> [{ name, price, small, note, off, draw, size, act }], wide, done
let shopQ = null;
function shop(o) {
  shopQ = o;
  G.busy = true;
  G.keys.clear();
  prompt();
  $('shop').hidden = false;
  $('shop').scrollTop = 0;
  $('sitems').className = o.wide ? 'wide' : '';
  document.body.classList.add('shopping');
  fillShop(0);
}
function fillShop(at) {
  const o = shopQ;
  $('sname').textContent = o.title;
  $('ssub').textContent = o.sub || '';
  $('scash').textContent = '¥' + G.save.cash.toLocaleString('en-US');
  $('snote').textContent = o.said || '';
  const list = o.items();
  $('sitems').replaceChildren(
    ...list.map((it, i) => {
      const b = document.createElement('button'),
        c = document.createElement('canvas'),
        [w, h] = it.size || [32, 32];
      c.width = w;
      c.height = h;
      it.draw?.(c.getContext('2d'), w, h);
      const el = (n, x) => Object.assign(document.createElement(n), { textContent: x });
      b.append(
        c,
        el('span', it.name),
        el('i', it.price == null ? it.tag || '' : it.tag || '¥' + it.price.toLocaleString('en-US')),
        el('small', it.small || ''),
      );
      b.setAttribute('aria-disabled', !!it.off);
      if (it.off) b.style.opacity = 0.5;
      b.onfocus = () => {
        if (it.note && !o.said) $('snote').textContent = it.note;
        o.said = '';
      };
      b.onclick = () => {
        if (it.off) {
          $('snote').textContent =
            it.why ||
            `That's ${it.price ? '¥' + it.price.toLocaleString('en-US') : 'not for you'}. You have ¥${G.save.cash.toLocaleString('en-US')}.`;
          return;
        }
        o.said = it.act?.() || '';
        if (shopQ === o) fillShop(i);
      };
      return b;
    }),
  );
  const all = $('sitems').children,
    keep = o.said;
  (all[Math.min(at, all.length - 1)] || $('sback')).focus({ preventScroll: !at });
  if (keep) {
    $('snote').textContent = keep;
    o.said = '';
  }
}
function closeShop(quiet) {
  const o = shopQ;
  if (!o) return;
  shopQ = null;
  G.busy = !!talkQ;
  $('shop').hidden = true;
  document.body.classList.remove('shopping');
  document.activeElement?.blur?.();
  if (!quiet) o.done?.();
}
G.closeShop = closeShop;
$('sback').onclick = () => closeShop();
// go to black, change something, come back
let cutQ = null;
function cut(f, hold = 0.5) {
  cutQ = { f, t: 0, hold, did: 0 };
  G.busy = true;
}
function runCut(dt) {
  if (!cutQ) return 1;
  const q = cutQ;
  q.t += dt;
  if (q.t < 0.6) return 1 - q.t / 0.6;
  if (!q.did) {
    q.did = 1;
    if (!talkQ) G.busy = false;
    q.f();
  }
  if (q.t < 0.6 + q.hold) return 0;
  if (q.t > 1.2 + q.hold) {
    cutQ = null;
    return 1;
  }
  return (q.t - 0.6 - q.hold) / 0.6;
}

// ---- controls
const look = G.look;
const aim = (x, y) => {
  look.ty = clamp(x, ch.view[2], ch.view[3]);
  look.tp = clamp(y, -28, 24);
};
addEventListener('pointermove', (e) => {
  G.point = [e.clientX / innerWidth, e.clientY / innerHeight];
  if (e.pointerType === 'mouse') {
    seen(false);
    aim(ch.view[0] + (e.clientX / innerWidth - 0.5) * ch.view[1], -2 - (e.clientY / innerHeight - 0.5) * 44);
  }
});
let drag = null;
$('view').addEventListener('pointerdown', (e) => {
  if (talkQ) {
    advance();
    return;
  }
  G.point = [e.clientX / innerWidth, e.clientY / innerHeight];
  if (ch.tap && state === 'ride' && !G.busy) {
    ch.tap();
    return;
  }
  if (e.pointerType === 'mouse') {
    look.lt = 1;
    if (state === 'ride') ch.key?.('click');
  } else if (!drag) drag = [e.clientX, e.clientY, look.ty, look.tp, e.pointerId];
});
$('talk').addEventListener('pointerdown', (e) => {
  if (!e.target.closest('button')) advance();
});
addEventListener('pointermove', (e) => {
  if (drag && e.pointerId === drag[4])
    aim(drag[2] - (e.clientX - drag[0]) * 0.2, drag[3] + (e.clientY - drag[1]) * 0.14);
});
for (const n of ['pointerup', 'pointercancel'])
  addEventListener(n, (e) => {
    if (e.pointerType === 'mouse') look.lt = 0;
    else if (drag && e.pointerId === drag[4]) drag = null;
  });
const seen = (p) => {
  if (G.padOn !== p) {
    G.padOn = p;
    tipKey = '~';
    document.body.classList.toggle('pad', p);
  }
};
addEventListener('keydown', (e) => {
  if (['handle', 'mname', 'awrite'].includes(e.target.id)) return;
  seen(false);
  if (e.target.closest?.('button,label,input,summary') && (e.key === ' ' || e.key === 'Enter')) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k.startsWith('Arrow') || k === ' ') e.preventDefault();
  if ((tvgame.open || arcade.open) && state === 'ride' && (k === 'Escape' || k === 'Backspace')) {
    tvgame.close();
    arcade.close();
    return;
  }
  if (photo.album) {
    const d = { ArrowUp: -2, ArrowLeft: -1, ArrowDown: 2, ArrowRight: 1 }[k];
    if (d) move(d);
    else if (k === 'Escape' || k === 'Backspace' || k === 'k') photo.back();
    return;
  }
  if (!$('stamps').hidden) {
    if (k === 'Escape' || k === 'Backspace') stampsUp(false);
    return;
  }
  if (!$('pmap').hidden) {
    if (k === 'Escape' || k === 'Backspace') mapUp(false);
    return;
  }
  if (travelling && (k === 'Escape' || k === 'Backspace')) {
    travel(false);
    return;
  }
  if (state === 'photo') {
    G.keys.add(k);
    if (e.repeat) return;
    if (k === 'e' || k === ' ' || k === 'Enter') photo.shot();
    else if (k === 'k' || k === 'Escape' || k === 'Backspace' || k === 'q') photo.stop();
    else if (k === 'f') photo.flash();
    else if (k === 'c') photo.cheese();
    else if (k === 'm') sound();
    return;
  }
  if (controls.open) {
    e.preventDefault();
    if (!e.repeat && (k === 'Escape' || k === 'Backspace')) controls.show(false);
    else if (k.startsWith('Arrow')) {
      if (k === 'ArrowUp' || k === 'ArrowDown') controls.scroll(k === 'ArrowUp' ? -60 : 60);
      else move(k === 'ArrowLeft' ? -1 : 1);
    }
    return;
  }
  if (mdwheel.open) {
    e.preventDefault();
    const d = { ArrowLeft: -1, a: -1, ArrowUp: -1, ArrowRight: 1, d: 1, ArrowDown: 1 }[k];
    if (d) mdwheel.turn(d);
    else if (!e.repeat && (k === 'Enter' || k === 'e' || k === ' ')) mdwheel.take();
    else if (!e.repeat && (k === 'Escape' || k === 'Backspace' || k === 'j')) mdwheel.shut();
    return;
  }
  if (shopQ && state === 'ride' && (k === 'Escape' || k === 'Backspace')) {
    closeShop();
    return;
  }
  if (phone.open && state === 'ride' && (k === 'Escape' || k === 'Backspace' || k === 'f')) {
    if (e.repeat) return;
    k === 'f' ? phone.shut() : phone.back();
    return;
  }
  if (state !== 'ride' || choice || shopQ || phone.open || making()) {
    const d = { ArrowUp: -2, ArrowLeft: -1, ArrowDown: 2, ArrowRight: 1 }[k];
    if (d) {
      move(d);
      return;
    }
  }
  if (shopQ && state === 'ride') {
    if (k === 'p') pause();
    return;
  }
  if (phone.open && state === 'ride') {
    if (k === 'e' && !e.repeat) document.activeElement?.closest?.('#phone') && document.activeElement.click();
    if (k === 'p') pause();
    return;
  }
  if (talkQ && state === 'ride') {
    if (!e.repeat && (k === 'e' || k === 'Enter' || k === ' ')) advance();
    if (k === 'p' || k === 'Escape') pause();
    return;
  }
  G.keys.add(k);
  if (e.repeat) return;
  if ((k === 'x' || k === 'z') && byHand()) G.shiftReq = k === 'x' ? 1 : -1;
  if (k === 'v' && !e.repeat && inSeat()) snackTake(G);
  if (k === 'b' && !e.repeat && inSeat()) snackSwap(G);
  if (k === 'o' && !e.repeat && canCool(G, inSeat())) pullKey();
  if (k === 't' && state === 'ride') yell();
  else if (k === 'k' && state === 'ride') {
    G.keys.clear();
    photo.start();
  } else if (k === 'f' && state === 'ride') phone.toggle();
  else if (k === 'm') sound();
  else if (k === 'h') phones();
  else if (k === 'g' && state === 'ride' && ROADS.includes(ch) && !G.busy) ch.key('home');
  else if (k === 'j') discWheel();
  else if (k === 'n' || k === 'p' || k === 'Escape') {
    if (!travelling) pause();
  } else if (state === 'ride' && !G.busy) {
    ch.key?.(k);
    if (k === 'e') ch.key?.(G.foot || ch.skip ? 'use' : 'back');
  }
});
for (const el of document.querySelectorAll('#touch [data-t]')) {
  const k = el.dataset.t,
    up = () => {
      G.touch[k] = 0;
    };
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    if (k === 'photo') photo.start();
    else if (k === 'spot') ch.key?.('c');
    else if (k === 'e') {
      if (talkQ) advance();
      else if (!G.busy) {
        G.touch.use = 1;
        ch.key?.(G.foot || ch.skip ? 'use' : 'back');
      }
    } else G.touch[k] = 1;
  });
  const off = () => {
    up();
    if (k === 'e') G.touch.use = 0;
  };
  el.addEventListener('pointerup', off);
  el.addEventListener('pointercancel', off);
}
addEventListener('keyup', (e) => G.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
addEventListener('blur', () => G.keys.clear());

// the controller. A is use, talk, choose and (in a car) the handbrake; B is back or out
let travelling = 0;
const making = () => !!ch.panel && !$(ch.panel).hidden,
  layer = () =>
    controls.open
      ? $('controls')
      : mdwheel.open
        ? $('mdw')
        : photo.album
          ? $('album')
          : !$('stamps').hidden
            ? $('stamps')
            : !$('pmap').hidden
              ? $('pmap')
              : travelling
                ? $('travel')
                : making() && state === 'ride'
                  ? $(ch.panel)
                  : phone.open && state === 'ride'
                    ? $('phone')
                    : shopQ && state === 'ride'
                      ? $('shop')
                      : choice
                        ? $('choices')
                        : state === 'pause'
                          ? $('paused')
                          : travelling
                            ? $('travel')
                            : state === 'end'
                              ? $('end')
                              : state === 'title'
                                ? $('title')
                                : null;
function move(d) {
  if (mdwheel.open) return mdwheel.turn(Math.sign(d));
  const l = layer();
  if (!l) return;
  const all = [...l.querySelectorAll('button,summary')].filter((b) => !b.disabled && b.offsetParent !== null),
    i = all.indexOf(document.activeElement);
  if (Math.abs(d) > 1) {
    const cols = getComputedStyle($('sitems')).gridTemplateColumns.split(' ').length;
    d =
      Math.sign(d) *
      (shopQ && l === $('shop')
        ? cols
        : l === $('album') && !$('aprints').className
          ? getComputedStyle($('aprints')).gridTemplateColumns.split(' ').length
          : making() && l === $(ch.panel)
            ? 2
            : 1);
  }
  const b = all[i < 0 ? 0 : shopQ ? clamp(i + d, 0, all.length - 1) : (i + d + all.length) % all.length];
  b?.focus();
  b?.scrollIntoView({ block: 'nearest' });
  G.audio?.tick?.();
}
const was = {};
let stickAt = 0,
  thePad = null;
function pad(dt) {
  G.stick = [0, 0];
  G.stick2 = [0, 0];
  G.trig = [0, 0];
  G.btn = {};
  let p = null;
  try {
    p = [...(navigator.getGamepads?.() || [])].find(Boolean);
  } catch {
    return;
  }
  thePad = p;
  if (!p) return;
  const ax = (i) => {
      const v = p.axes[i] || 0;
      return Math.abs(v) > 0.14 ? (v - Math.sign(v) * 0.14) / 0.86 : 0;
    },
    dn = (i) => !!p.buttons[i]?.pressed,
    hit = (i) => {
      const d = dn(i),
        r = d && !was[i];
      was[i] = d;
      return r;
    };
  const L = [ax(0), ax(1)],
    R = [ax(2), ax(3)],
    T = [p.buttons[6]?.value || 0, p.buttons[7]?.value || 0];
  if (L[0] || L[1] || R[0] || R[1] || T[0] > 0.1 || T[1] > 0.1 || p.buttons.some((b) => b.pressed)) seen(true);
  const [A, B, X, Y, RB, START, UP, DOWN, LEFT, RIGHT, LB] = [0, 1, 2, 3, 5, 9, 12, 13, 14, 15, 4].map(hit);
  if (controls.open) {
    if (R[1]) controls.scroll(R[1] * 600 * dt);
    if (L[1]) controls.scroll(L[1] * 600 * dt);
    if (LEFT || RIGHT || UP || DOWN) move(LEFT || UP ? -1 : 1);
    if (A && $('controls').contains(document.activeElement)) document.activeElement.click();
    else if (B || START) controls.show(false);
    return;
  }
  if (mdwheel.open) {
    const v = Math.abs(L[1]) > Math.abs(L[0]) ? L[1] : L[0],
      d = Math.abs(v) > 0.55 ? Math.sign(v) : 0;
    if (RIGHT || DOWN) mdwheel.turn(1);
    else if (LEFT || UP) mdwheel.turn(-1);
    else if (d && G.now > stickAt) {
      mdwheel.turn(d);
      stickAt = G.now + 0.24;
    }
    if (!d) stickAt = 0;
    if (A) mdwheel.take();
    else if (B || X || START) mdwheel.shut();
    return;
  }
  if (layer()) {
    const up = Math.abs(L[1]) > Math.abs(L[0]),
      v = up ? L[1] : L[0],
      d = Math.abs(v) > 0.55 ? Math.sign(v) * (up ? 2 : 1) : 0;
    let m = DOWN ? 2 : UP ? -2 : RIGHT ? 1 : LEFT ? -1 : 0;
    if (d && G.now > stickAt) {
      m = d;
      stickAt = G.now + 0.28;
    }
    if (!d) stickAt = 0;
    if (m) move(m);
    if (A) {
      const l = layer(),
        f = document.activeElement;
      (l.contains(f) && f.matches('button,summary')
        ? f
        : l.querySelector('.main:not([hidden]),button:not([disabled])')
      )?.click();
    }
    if (photo.album) {
      if (B) photo.back();
    } else if (phone.open && state === 'ride' && B) phone.back();
    else if (shopQ && state === 'ride' && B) closeShop();
    else if (!$('stamps').hidden && (B || START)) stampsUp(false);
    else if (!$('pmap').hidden && (B || START)) mapUp(false);
    else if (travelling && B) travel(false);
    else if (making() && B) ch.leaveNow();
    else if (state === 'pause' && (B || START)) pause();
    else if (START && state === 'ride') pause();
    return;
  }
  if (state === 'photo') {
    G.stick = L;
    G.stick2 = R;
    G.trig = T;
    G.btn = { rb: dn(5), lb: dn(4) };
    photo.keys();
    if (A) photo.shot();
    else if (B || START) photo.stop();
    else if (X) photo.flash();
    else if (Y) photo.cheese();
    return;
  }
  // View: pull the key and let the turbo timer do the rest
  if (hit(8) && canCool(G, inSeat())) pullKey();
  // the left stick clicked: a sip or a bite. Held down: something else from the bag
  const l3 = dn(10);
  if (l3 && !was[10] && inSeat()) snackHeld = G.now + 0.5;
  else if (!l3 && snackHeld) {
    snackHeld = 0;
    snackTake(G);
  }
  was[10] = l3;
  // by hand, the bumpers change gear. The driver's seat view moves to pressing the right stick
  const stick = hit(11),
    hand = byHand();
  if (hand && (RB || LB)) G.shiftReq = RB ? 1 : -1;
  if (LB && !hand && photo.can()) {
    photo.start();
    return;
  }
  if (ch.dpad && state === 'ride' && !talkQ && !G.busy && (UP || DOWN)) ch.key?.(UP ? 'ArrowUp' : 'ArrowDown');
  else if (DOWN && state === 'ride' && !talkQ && phone.can()) {
    phone.toggle();
    return;
  } else if (UP && state === 'ride' && !talkQ) yell();
  if (START) {
    pause();
    return;
  }
  if (talkQ) {
    if (A) advance();
    return;
  }
  if (state !== 'ride') return;
  // a game on a screen takes the whole controller
  if (tvgame.open || arcade.open) {
    G.stick = L;
    G.trig = T;
    G.btn = { a: dn(0), b: dn(1) };
    return;
  }
  if ((ch === city || ch === metro) && !G.busy && LEFT) ch.key('q');
  if (ch === trip && !G.busy && LEFT) ch.key('r');
  if (ch === trip && !G.busy && RIGHT) ch.key('l');
  if (ROADS.includes(ch) && !G.busy && RIGHT) ch.key('home');
  if (ch === track && !G.busy) {
    if (LEFT) ch.key('g');
    if (RIGHT) ch.key('l');
  }
  if (X) discWheel();
  if (Y) G.foot ? pause() : sound();
  if (G.busy) return;
  G.stick = L;
  G.stick2 = R;
  G.trig = T;
  G.btn = { a: dn(0), b: dn(1), rb: dn(5) };
  if (A && (G.foot || ch.skip)) ch.key?.('use');
  if (B) ch.key?.('back');
  if (hand ? stick : RB) ch.key?.('c');
  if (A && ch.windowKey && !G.foot) ch.key?.('w!');
  const x = (G.foot ? 0 : R[0]) + (ch.leftStick ? 0 : L[0]),
    y = R[1] + (ch.leftStick ? 0 : L[1]);
  if (x || y) aim(look.ty + x * 84 * dt, look.tp - y * 50 * dt);
  else if (ch.leftStick && !G.foot) aim(look.ty * Math.exp(-dt * 2.5), look.tp);
}
function rumble(strong, weak, ms) {
  if (!G.padOn) return;
  try {
    thePad?.vibrationActuator
      ?.playEffect?.('dual-rumble', {
        duration: ms,
        strongMagnitude: clamp(strong, 0, 1),
        weakMagnitude: clamp(weak, 0, 1),
      })
      ?.catch?.(() => {});
  } catch {
    /* no rumble on this one */
  }
}

// ---- flow
let state = 'title',
  fade = 0,
  cur = 0;
G.now = 0;
const show = (id, on) => {
  $(id).hidden = !on;
};
function start(i, o) {
  if (i === 2) i = 3; // a night saved on the old second flight
  cur = i;
  const st = STEPS[i],
    S = G.save;
  uni.uRefl.value = S.refl === 0 ? 0 : 1;
  uni.uSlip.value = S.slip === 0 ? 0 : 1;
  setSeason(G, S.season);
  if (!G.audio) {
    try {
      G.audio = makeAudio();
    } catch {
      G.audio = null;
    }
  }
  G.audio?.A.resume();
  const f = $('cd').files?.[0];
  if (f && G.audio && G.cd !== f) {
    G.cd = f;
    G.audio.own(f);
  }
  clearHud();
  G.keys.clear();
  enter(st.ch);
  (st.ch.roofs || [])
    .concat([
      [1, -1, 0, 0],
      [1, -1, 0, 0],
    ])
    .slice(0, 2)
    .forEach((r, j) => uni.uRoof.value[j].set(...r));
  if (G.mode === 'story' && !ch.panel) S.step = i < 12 || st.keep ? i : LOT;
  G.store();
  G.caught = new Map(S.caught.map((n) => [n, 1]));
  fade = 0;
  state = 'ride';
  G.live = true;
  G.foot = false;
  ch.start(G, { ...st.o, ...o });
  if (outside()) weather.at(spotId(), S, true);
  G.audio?.scene(ch.id);
  if (G.audio) {
    if (G.audio.station !== 'own') G.audio.station = S.radio || 'lofi';
    G.audio.music(phonesOn);
    G.audio.quirk = quirk(S);
  }
  $('w').hidden = !ch.windowKey;
  $('skip').hidden = i > 3 && i !== 11 && !ch.skipTo;
  $('home2').hidden = $('home').hidden = ch !== docks && !ch.homeable && !ROADS.includes(ch);
  $('home').textContent = $('home2').textContent = ROADS.includes(ch) ? 'Where to?' : 'Head home';
  $('yell').hidden = G.mode !== 'meet';
  $('touch').hidden = !(ch.free || ch.skip) || !touchy;
  stereoName();
  show('title', false);
  show('end', false);
  show('paused', false);
  show('hud', true);
  document.body.className = 'riding ' + ch.id + (ch === track ? ' docks' : '') + (G.padOn ? ' pad' : '');
  footWas = undefined;
  clearTimeout(start.q);
  start.q = setTimeout(() => document.body.classList.add('quiet'), 9000);
  G.audio?.fade(0.8, 3);
  document.activeElement?.blur?.();
}
const outside = () => ch.wet || (!!ch.me && !ch.indoor),
  spotId = () => (ch.wet ? 'crossing' : ch === track ? ch.place() : ch.id);
G.sky = weather.sky;
G.weatherAt = (id) => weather.at(id, G.save, true);
function clearHud() {
  controls.open && controls.show(false);
  mdwheel.shut();
  photo.stop(true);
  phone.shut();
  deckT = 0;
  $('deck').className = '';
  closeShop(true);
  talkQ = null;
  choice = null;
  cutQ = null;
  subs.length = 0;
  subT = 0;
  G.busy = false;
  G.speaker = null;
  $('talk').hidden = true;
  $('sub').className = $('led').className = $('tip').className = '';
  tipKey = '';
  goal('');
  meter(null);
  say_.t = 0;
}
function finish() {
  const next = ch.next;
  ch.next = null;
  if (next?.title) {
    quit();
    return;
  }
  if (G.mode === 'meet') {
    const n = next?.step ?? LOT;
    start(n === DAWN ? LOT : n, next?.o);
    return;
  }
  if (next) {
    start(next.step, next.o);
    return;
  }
  if (cur !== DAWN && cur !== 11) {
    start(cur === LOT ? LOT + 1 : cur > DAWN ? DAWN : cur === 1 ? 3 : cur + 1);
    return;
  }
  state = 'end';
  G.live = false;
  clearHud();
  show('hud', false);
  document.body.className = '';
  G.audio?.fade(0, 2.5);
  setTimeout(() => state === 'end' && G.audio?.music(false), 1500);
  const e = ch.end(G);
  G.save.step = G.save.home && G.save.story.end !== 'fly' ? HOME : LOT;
  G.save.night++;
  G.store();
  $('pages').replaceChildren(
    ...(G.pics || [])
      .slice(-3)
      .map((p) => Object.assign(new Image(), { src: p.src || p.s || p, alt: 'A picture you took' })),
  );
  $('ename').textContent = e.title;
  $('etext').textContent = e.text;
  $('next').textContent = e.next || 'Another night';
  show('end', true);
  $('end').scrollTop = 0;
  $('next').focus({ preventScroll: true });
}
function pause() {
  if (state === 'ride') {
    state = 'pause';
    G.audio?.hold(true);
    $('count').textContent = G.mode === 'meet' ? 'Meetup' : `Night ${G.save.night}. ${goalT ? `${goalT}.` : ''}`;
    show('paused', true);
    $('paused').scrollTop = 0;
    $('go').focus();
    extras();
  } else if (state === 'pause') {
    state = 'ride';
    G.audio?.hold(false);
    show('paused', false);
    document.activeElement?.blur?.();
    if (choice) $('choices').querySelector('button:not([disabled])')?.focus();
  }
}
function titleButtons() {
  $('alb').hidden = !photo.list.length && !photo.roll.length;
  gfxLabel();
  const S = G.save,
    on = S.step > 0 || S.night > 1;
  $('cont').hidden = !on;
  $('cont').textContent = 'Continue';
  $('contnote').hidden = !on;
  $('contnote').textContent = `Night ${S.night}, ${STEPS[S.step].name[0].toLowerCase() + STEPS[S.step].name.slice(1)}`;
  $('board').className = on ? 'plain' : 'main';
  $('board').textContent = 'New';
  const r = meet.ready();
  $('meetgo').disabled = !r;
  $('handle').value = S.handle || '';
  $('meetnote').textContent = r
    ? 'The same car, no story. You see anybody else who has this page open.'
    : 'Meetup needs the page open on claude.ai.';
}
function quit() {
  if (G.mode === 'meet') {
    meet.run = null;
    meet.set(false);
    G.mode = 'story';
  }
  state = 'title';
  G.audio?.radio.level(0);
  G.live = false;
  clearHud();
  show('paused', false);
  show('hud', false);
  show('end', false);
  show('title', true);
  document.body.className = '';
  G.audio?.hold(false);
  G.audio?.fade(0, 1);
  G.audio?.music(false);
  fade = 0;
  enter(bus);
  ch.idle(G);
  titleButtons();
}
let phonesOn = true;
function sound() {
  if (G.audio) $('snd').textContent = G.audio.mute() ? 'Sound off' : 'Sound on';
}
// the head unit, shown big for a moment when you touch it
var deckT = 0;
function deck(dt) {
  if (deckT <= 0) return;
  deckT -= dt;
  if (deckT <= 0) {
    $('deck').className = '';
    return;
  }
  drawDeck($('deck').getContext('2d'), 360, 200, G.audio?.station || 'lofi', G.time);
}
G.deck = () => {
  deckT = 3.6;
  $('deck').className = 'on';
};
const inCar = () => !['bus', 'map'].includes(ch.id),
  stereoName = () => {
    const st = [...STATIONS, ...MDS(G.save)].find((q) => q[0] === (G.audio?.station || G.save.radio || 'lofi'));
    $('hp').textContent = inCar() ? `Radio: ${st ? st[1] : 'My song'}` : `Headphones ${phonesOn ? 'on' : 'off'}`;
  };
function phones() {
  if (!inCar()) {
    phonesOn = !phonesOn;
    G.audio?.music(phonesOn);
    stereoName();
    return;
  }
  const list = stations(),
    i = list.findIndex((q) => q[0] === (G.audio?.station || 'lofi')),
    n = list[(i + 1) % list.length];
  station(n[0]);
}
function station(id) {
  if (G.audio) G.audio.station = id;
  if (id !== 'own') {
    G.save.radio = id;
    G.store();
  }
  stereoName();
  G.deck();
  G.audio?.tick();
}
const stations = () => [
  ...(G.audio?.songs ? [['own', 'My song', 'CD']] : []),
  ...STATIONS.slice(0, 2),
  ...MDS(G.save),
  STATIONS[2],
];
// the wheel of discs. Off the road there's no head unit, so the button is just your headphones
function discWheel() {
  if (mdwheel.open) return mdwheel.shut();
  if (!inCar() || state !== 'ride' || talkQ || choice || shopQ || phone.open) return phones();
  G.keys.clear();
  mdwheel.show(stations(), G.audio?.station || G.save.radio || 'lofi', station, () => G.audio?.tick?.());
}
// weather and other people, on the pause screen
function extras() {
  const was = state;
  state = 'ride';
  $('cam2').hidden = !photo.can();
  state = was;
  $('wx').textContent = weather.name(G.save);
  $('season').textContent = seasonName(G.save);
  $('wet').textContent = `Wet road reflections: ${G.save.refl === 0 ? 'off' : 'on'}`;
  uni.uRefl.value = G.save.refl === 0 ? 0 : 1;
  gfxLabel();
  $('slip').textContent = `Slippery roads: ${G.save.slip === 0 ? 'off' : 'on'}`;
  uni.uSlip.value = G.save.slip === 0 ? 0 : 1;
  $('gears').textContent = `Gears: ${G.save.gears === 'manual' ? 'manual' : 'automatic'}`;
  $('who2').hidden = !meet.on;
  $('who2').textContent = meet.count ? `Here with you: ${meet.names().join(', ')}` : 'Nobody else in this spot yet.';
}
$('gfx').onclick = () => {
  nextGfx();
  draw(); // show it behind the pause menu straight away
};
$('gfx0').onclick = nextGfx;
$('wet').onclick = () => {
  G.save.refl = G.save.refl === 0 ? 1 : 0;
  G.store();
  extras();
};
$('gears').onclick = () => {
  G.save.gears = G.save.gears === 'manual' ? 'auto' : 'manual';
  G.store();
  extras();
};
// changing gear yourself: only while a car is actually being driven
// at the wheel right now, so there's a hand free for a drink
const inSeat = () => state === 'ride' && !G.foot && !talkQ && G.now - G.driving < 0.25;
let snackHeld = 0;
// out to sit on the hood, seen from outside; getting back in puts the camera where you had it
const pullKey = () => {
  const inside = !!G.mirror;
  if (inside) ch.key?.('c');
  coolStart(G, inside);
};
const getIn = () => {
  if (coolEnd(G)) ch.key?.('c');
};
const byHand = () => state === 'ride' && G.save.gears === 'manual' && !G.foot && G.now - G.driving < 0.25;
$('slip').onclick = () => {
  G.save.slip = G.save.slip === 0 ? 1 : 0;
  G.store();
  extras();
};
$('season').onclick = () => {
  nextSeason(G);
  G.store();
  if (outside()) weather.at(spotId(), G.save);
  else weather.at('lot', G.save);
  extras();
};
$('wx').onclick = () => {
  weather.next(G.save);
  G.store();
  if (outside()) weather.at(spotId(), G.save);
  else weather.at('lot', G.save);
  extras();
};
$('mkgo').onclick = () => start(STEPS.findIndex((q) => q.ch === maker));
$('cargo').onclick = () => start(STEPS.findIndex((q) => q.ch === style));
$('meetgo').onclick = () => {
  G.save.handle = $('handle').value.trim().slice(0, 14);
  G.store();
  G.mode = 'meet';
  meet.set(true);
  start(LOT);
};
$('handle').onchange = () => {
  G.save.handle = $('handle').value.trim().slice(0, 14);
  G.store();
};
function yell() {
  if (state === 'ride' && ch.hail?.()) return;
  const w = meet.speak();
  if (w) {
    G.hint('');
    sub('You', w, 1.6);
    G.audio?.horn(410, 0.03);
  }
}
$('yell').onclick = yell;
$('joiny').onclick = () => express.answer(true);
$('joinx').onclick = () => express.answer(false);
meet.init(G).then(() => {
  extras();
  if (state === 'title') titleButtons();
});
$('board').onclick = () => {
  if (G.save.step > 0 || G.save.night > 1) {
    if ($('board').textContent !== 'Erase this save?') {
      $('board').textContent = 'Erase this save?';
      return;
    }
  }
  G.save = fresh();
  start(DESK);
};
$('cont').onclick = () => start(G.save.step);
$('next').onclick = () => start(LOT);
$('home').onclick = () => {
  if (!G.busy) ch.key?.('home');
};
$('redo').onclick = () => {
  state = 'ride';
  G.audio?.hold(false);
  start(cur);
};
$('skip').onclick = () => {
  $('paused').hidden = true;
  G.audio?.hold(false);
  state = 'ride';
  ch.skipTo?.();
  ch.hush?.();
  finish();
};
$('home2').onclick = () => {
  pause();
  ch.key('home');
};
$('menu').onclick = $('menu2').onclick = quit;
$('drift').onclick = () => {
  $('drift').blur();
  ch.key?.('g');
};
$('flash').onclick = () => {
  $('flash').blur();
  ch.key?.('l');
};
$('w').onclick = () => ch.key?.('w');
// anywhere, straight from the menu or the pause screen
const NEAR = [
  [LOT, 'Moonmart and the shop', 'Everybody hangs out here'],
  [13, 'Home', 'The house you share with Kenji and Tasha'],
  [19, 'Downtown', 'Neon, stores, the arcade and traffic'],
  [25, 'The big city', 'Towers, winding side streets, bars and hotels'],
  [21, 'Revolving sushi', 'Uomaru, pay by the plate', { at: 'sushi' }],
  [21, 'Bar Yozora', 'Six stools downtown', { at: 'bar' }],
  [21, 'Hotel Tsukikage', 'A room for the night', { at: 'hotelRoom' }],
  [20, 'The expressway', 'Around the bay at night, with exits everywhere'],
  [15, 'Town road', 'White poles, rice fields, the coast'],
  [5, 'The docks', 'Slide around'],
  [7, 'Second Gear', 'Used parts'],
  [14, 'Hoshiya', 'Yakisoba and cheese rolls'],
  [23, 'Marketplace road trip', 'Pick something for sale and drive out to get it', { market: 1 }],
  [23, 'Tow call', 'Somebody is in a ditch up the mountain. Take the flatbed', { tow: 1 }],
  [21, 'Car hunting', 'Old cars under tarps. Ask inside', { at: 'find' }],
  [21, 'Export quay', 'Drive your finds aboard the car carrier', { at: 'export' }],
  [21, 'Festival night', 'Stalls and lanterns up at the shrine, for the season', { at: 'fest' }],
  [21, 'Night market', 'Ramen, food vans, used parts, everybody', { at: 'market' }],
  [21, 'Raijin Works', 'The tuner. Buy a car, or have yours done', { at: 'tuner' }],
  [22, 'Underground garage', 'Slide between the pillars', { at: 'garage' }],
  [22, 'The car ferry', 'Drive aboard at the docks, over to the drift island', { at: 'quay' }],
  [22, 'The top deck', 'A meet on the roof of the car park', { at: 'deck' }],
  [21, 'Karaoke', 'Room three', { at: 'karaoke' }],
  [21, 'Summer night at the shop', 'Green sofa, cold drinks', { at: 'shop' }],
  [21, 'Under the expressway', 'A meet between the pillars, trucks rumbling overhead', { at: 'under' }],
  [21, 'Car show hall', 'Cars on red carpet, ribbons for everybody', { at: 'show' }],
  [21, 'Windows down', 'Parked side by side at the sea wall', { at: 'windows' }],
];
const FAR = [
    [16, 'Daikoku', 'The big parking area on the bay'],
    ...Object.entries(VENUES).map(([id, v]) => [
      8,
      v.name,
      `${v.where}, ${v.open ? 'mountain road' : 'drift track'}`,
      { id },
    ]),
    [8, 'Mame Kart Park', 'Little karts on a tiny course. Slide all night', { kart: 1 }],
    [21, 'RC drift day', 'Little cars, a bracket, takoyaki', { at: 'rc' }],
    [21, 'Fireworks', 'At the dead junction by the port', { at: 'fire' }],
  ],
  // the bus: go and watch, no car
  BUS = Object.entries(VENUES).map(([id, v]) => [
    23,
    v.name,
    `${v.where}. Ride out, then stand by the fence and watch`,
    { route: id, bus: 1 },
  ]),
  AGAIN = [
    [DESK, 'New Jersey', 'Where it starts'],
    [1, 'The night bus', 'From the airport'],
    [3, 'Dex picks you up', 'The first drive'],
  ];
function travel(on) {
  travelling = on ? state : 0;
  show('travel', !!on);
  if (!on) {
    (state === 'pause' ? $('trav2') : $('trav')).focus({ preventScroll: true });
    return;
  }
  const card = ([i, name, note, o]) => {
    // a drift track asks which kind of night, and two of them are already having a pipe night
    const meet = i === 8 && o?.pvc === undefined && !VENUES[o?.id]?.open && VENUES[o?.id];
    if (meet)
      note += matsuriAt(o.id) ? '. Drift matsuri this weekend' : hosting(o.id, G.save) ? '. Pipe night tonight' : '';
    const b = document.createElement('button');
    b.className = 'plain place';
    b.append(
      Object.assign(document.createElement('span'), { textContent: name }),
      Object.assign(document.createElement('small'), { textContent: note }),
    );
    b.onclick = () => {
      if (meet) {
        const kinds = [
          card([i, `${name}: your own car`, 'A normal night', { ...o, pvc: false, fest: false }]),
          card([
            i,
            `${name}: pipe night`,
            'Borrow a little car with pipe on the back tyres. Very slippery',
            { ...o, pvc: true, fest: false },
          ]),
          card([
            i,
            `${name}: drift matsuri`,
            'Stalls, a crowd, and trains of cars sliding together',
            { ...o, pvc: false, fest: true },
          ]),
        ];
        b.replaceWith(...kinds);
        kinds[matsuriAt(o.id) ? 2 : hosting(o.id, G.save) ? 1 : 0].focus({ preventScroll: true });
        return;
      }
      travelling = 0;
      show('travel', false);
      if (state === 'pause') {
        G.audio?.hold(false);
        ch.hush?.();
      }
      delete G.save.tipsy; // going somewhere from the menu is another night
      delete G.save.fetch;
      start(i, o);
    };
    return b;
  };
  for (const [id, list] of [
    ['tnear', NEAR],
    ['tfar', FAR],
    ['tbus', BUS],
    ['tagain', AGAIN],
  ])
    $(id).replaceChildren(...list.filter(([i]) => G.mode !== 'meet' || ![13, 7, 14].includes(i)).map(card));
  $('tagainh').hidden = $('tbush').hidden = G.mode === 'meet';
  $('travel').scrollTop = 0;
  $('travel').querySelector('summary').focus({ preventScroll: true });
}
$('trav').onclick = $('trav2').onclick = () => travel(true);
$('tback').onclick = () => travel(false);
$('ctl').onclick = $('ctl2').onclick = () => controls.show(true);
$('crd').onclick = $('crd2').onclick = () => controls.show(true, true);
$('go').onclick = $('pz').onclick = pause;
// the corner stays clear: these live on the pause screen (Start on a controller)
$('pextra').append($('ph'), $('hp'), $('snd'));
for (const b of $('pextra').children) b.classList.add('plain');
// the phone and the stereo are used out in the game, so picking them closes the pause screen first
$('pextra').addEventListener(
  'click',
  (e) => {
    if (state === 'pause' && e.target.closest('#ph,#hp')) pause();
  },
  true,
);
$('cam').onclick = () => photo.start();
$('cam2').onclick = () => {
  pause();
  photo.start();
};
$('alb2').onclick = $('alb').onclick = () => photo.show(true);
const mapUp = (on) => {
  if (on) drawMap($('pmapc'), G.save);
  show('pmap', on);
  $(on ? 'pmapx' : 'map2').focus();
};
$('map2').onclick = () => mapUp(true);
const stampsUp = (on) => {
  if (on) drawStamps($('slist'), G.save);
  show('stamps', on);
  if (on) $('stamps').scrollTop = 0;
  $(on ? 'stampsx' : 'stamps2').focus({ preventScroll: true });
};
$('stamps2').onclick = () => stampsUp(true);
$('stampsx').onclick = () => stampsUp(false);
$('pmapx').onclick = () => mapUp(false);
$('snd').onclick = sound;
$('hp').onclick = discWheel;
$('cd').onchange = () => {
  const f = $('cd').files[0];
  $('cdname').textContent = f ? f.name.replace(/\.\w+$/, '') : 'Play my own song';
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'ride') pause();
  if (document.hidden) G.keys.clear();
});

function frame(dt) {
  G.now += dt;
  if (state === 'pause') {
    pad(dt);
    return;
  }
  if (state === 'photo') {
    pad(dt);
    photo.frame(dt);
    meet.tick(dt, ch.place?.() ?? null, ch.world, ch.me?.());
    return;
  }
  pad(dt);
  if (state === 'ride') watchStamps(G.save);
  dash(state === 'ride' && !G.foot && G.now - G.driving < 0.25 ? G.dash : null, G.now, turbo(G.save));
  snackTick(G, dt, inSeat(), !!G.mirror);
  if (snackHeld && G.now > snackHeld) {
    snackHeld = 0;
    snackSwap(G);
  }
  G.time += dt;
  uni.uTime.value = G.time % 3600;
  const k = 74 * dt,
    K = G.keys;
  if (!ch.arrows) {
    if (K.has('ArrowLeft')) aim(look.ty - k, look.tp);
    if (K.has('ArrowRight')) aim(look.ty + k, look.tp);
    if (K.has('ArrowUp')) aim(look.ty, look.tp + k * 0.6);
    if (K.has('ArrowDown')) aim(look.ty, look.tp - k * 0.6);
  }
  if (state === 'title') {
    look.ty = 62 + Math.sin(G.time * 0.13) * 9;
    look.tp = -1;
  }
  const e = 1 - Math.exp(-dt * 6);
  look.yaw += (look.ty - look.yaw) * e;
  look.pitch += (look.tp - look.pitch) * e;
  look.lean +=
    ((state === 'ride' && !ch.noLean && (look.lt || G.trig[0] > 0.3 || K.has(' ')) ? 1 : 0) - look.lean) *
    (1 - Math.exp(-dt * 3.5));
  deck(dt);
  runTalk(dt);
  runSubs(dt);
  shade = runCut(dt);
  if (G.foot !== footWas || (talkQ ? 1 : 0) !== talkWas) {
    footWas = G.foot;
    talkWas = talkQ ? 1 : 0;
    const c = document.body.classList;
    c.toggle('foot', !!G.foot);
    c.toggle('talking', !!talkQ);
    const L = G.foot
      ? { e: 'Use', b: 'Back', g: 'Walk' }
      : { e: ch.skip ? ch.eLabel || 'Skip' : 'Out', b: 'Brake', g: 'Go' };
    for (const k in L) document.querySelector(`#touch [data-t=${k}]`).textContent = L[k];
  }
  // on the bus, or watching from the fence, there is no car to have controls for
  const only = ch.only || '',
    body = document.body.classList;
  body.toggle('onbus', only === 'onbus');
  body.toggle('spectate', only === 'spectate');
  const eb = document.querySelector('#touch [data-t=e]'),
    el = { onbus: 'Skip', spectate: 'Bus home' }[only] || (G.foot ? 'Use' : ch.skip ? ch.eLabel || 'Skip' : 'Out');
  if (eb.textContent !== el) eb.textContent = el;
  if (only === 'spectate') {
    if (G.touch.l) aim(look.ty - k, look.tp);
    if (G.touch.r) aim(look.ty + k, look.tp);
  }
  if (state !== 'end' || fade > 0) {
    if (G.busy || cool.on) {
      // the car just sits while you're out of it
      const k0 = G.keys,
        t0 = G.touch;
      G.keys = NONE;
      G.touch = {};
      ch.frame(G, dt, state);
      G.keys = k0;
      G.touch = t0;
    } else ch.frame(G, dt, state);
    if (cool.on && (state !== 'ride' || G.keys.has('w') || G.keys.has('ArrowUp') || G.trig[1] > 0.3 || G.touch.g))
      getIn();
    coolTick(G, dt, inSeat());
    pointWay();
    chartTick(dt);
    weather.tick(dt, state === 'ride' && outside(), G);
    // cicadas, out of doors, whenever nothing is falling or lying
    const dry = weather.sky.rain < 0.05 && weather.sky.snow < 0.05 && !weather.sky.ground;
    G.audio?.cicadas?.(state === 'ride' && outside() && dry ? (ROADS.includes(ch) ? 0.6 : 1) : 0);
    // and everything else the night does, which depends on where you are
    G.audio?.night?.(
      state === 'ride' && ((outside() && dry) || ch.amb?.() === 'teahouse') ? (ch.amb ? ch.amb() : AMB[ch.id]) : '',
      ch.light?.() ?? 0,
    );
    riderTick(
      G,
      dt,
      state === 'ride' && !G.foot && ['road', 'city', 'express', 'metro', 'trip'].includes(ch.id),
      ch.amb?.() ?? AMB[ch.id],
    );
    meet.tick(dt, state === 'ride' ? (ch.place?.() ?? null) : null, ch.world, ch.me?.());
    phone.tick(dt, state === 'ride' ? G.placeName() : '');
    radioTick(G, dt, state === 'ride' && inCar());
    // New Jersey, the flights and the night bus: hold A and you're getting into Dex's car
    const intro = state === 'ride' && G.mode === 'story' && [DESK, 0, 1, 2].includes(cur);
    if (skipIntro(intro, !!thePad?.buttons[0]?.pressed, G.padOn, dt)) {
      talkQ = null;
      start(3);
    }
  }
  const live = state === 'ride',
    q = ch.quick || 3.4;
  fade = live
    ? ch.closing
      ? Math.max(0, fade - dt / q)
      : Math.min(1, fade + dt / (ch.quick || 3))
    : state === 'title'
      ? Math.min(0.9, fade + dt / 2)
      : Math.max(0, fade - dt);
  if (live && ch.done) finish();
  if (say_.t > 0 && (say_.t -= dt) <= 0) $('led').className = '';
}
const NONE = new Set();
let shade = 1,
  footWas,
  talkWas;
// the rear view, a small second look at the same street
function mirror(m) {
  if (!m.due) return;
  m.due = 0;
  m.g.visible = false;
  renderer.autoClear = true;
  renderer.setRenderTarget(m.rt);
  renderer.render(ch.world, m.back);
  m.g.visible = true;
}
// the place name at the top has no box, so its ink follows the sky behind it: black on light, orange on dark.
// draw() calls this last, while the picture is still there to read.
const peek = Object.assign(document.createElement('canvas'), { width: 8, height: 3 }).getContext('2d', {
  willReadFrequently: true,
});
let peeked = 0;
function signInk() {
  const led = $('led');
  if (!led.classList.contains('on') || performance.now() - peeked < 300) return;
  peeked = performance.now();
  const c = renderer.domElement,
    r = led.getBoundingClientRect(),
    k = c.width / c.clientWidth;
  peek.drawImage(c, r.left * k, 16 * k, r.width * k, r.height * k, 0, 0, 8, 3);
  const d = peek.getImageData(0, 0, 8, 3).data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) sum += d[i] * 0.21 + d[i + 1] * 0.72 + d[i + 2] * 0.07;
  const light = sum / 24;
  // (two different limits, so a sky right in between doesn't flicker)
  if (light > 135) led.classList.add('ink');
  else if (light < 115) led.classList.remove('ink');
}
function draw(film, out) {
  if (G.mirror && !film) mirror(G.mirror);
  renderer.autoClear = true;
  const better = gfx() && ch.backdrop;
  renderer.setRenderTarget(better ? hq.target() : rw);
  renderer.render(ch.world, cam);
  if (weather.on) {
    renderer.autoClear = false;
    renderer.render(weather.scene, cam);
    renderer.autoClear = true;
  }
  const air = outside() && aloft(G);
  if (air) {
    renderer.autoClear = false;
    renderer.render(air, cam);
    renderer.autoClear = true;
  }
  if (better) hq.finish(cam, gfx() !== 2, rw);
  if (ch.backdrop) {
    run(copy, rb);
    renderer.autoClear = false;
    renderer.setRenderTarget(rb);
    renderer.clearDepth();
    renderer.render(ch.inner, cam);
    renderer.autoClear = true;
  } else {
    renderer.setRenderTarget(rb);
    renderer.render(ch.inner, ch.camIn);
  }
  bright.uniforms.t.value = rb.texture;
  run(bright, q1);
  const b = (from, to, x, y) => {
    blur.uniforms.t.value = from.texture;
    blur.uniforms.d.value.set(x / to.width, y / to.height);
    run(blur, to);
  };
  b(q1, q2, 1, 0);
  b(q2, q1, 0, 1);
  b(q1, q4, 1, 0);
  b(q4, q3, 0, 1);
  b(q3, q4, 1.7, 0);
  b(q4, q3, 0, 1.7);
  if (film) {
    run(film, out);
    return;
  }
  final.uniforms.uFade.value = fade * shade;
  run(final, null);
  signInk();
}
// one frame at the size of a print, handed back as pixels
function snap(film, out, w, h) {
  const H = Math.round(h * 1.25),
    W = Math.round(w * 1.25),
    a = cam.aspect;
  rw.setSize(W, H);
  rb.setSize(W, H);
  hq.size(W, H);
  uni.uH.value = H;
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
  const c = ch.backdrop ? null : ch.camIn;
  if (c) {
    c.aspect = w / h;
    c.updateProjectionMatrix();
  }
  draw(film, out);
  const px = new Uint8Array(w * h * 4);
  renderer.readRenderTargetPixels(out, 0, 0, w, h, px);
  resize();
  cam.aspect = a;
  if (c) c.aspect = a;
  return px;
}
photo.init(G, {
  chapter: () => ch,
  state: () => state,
  set: (s) => {
    state = s;
    G.keys.clear();
  },
  pass,
  rb,
  glow: [q1, q3],
  snap,
  shut: () => {
    if (state === 'title') titleButtons();
    else if (state === 'pause') $('go').focus();
  },
});
globalThis.claude
  ?.use?.('downloads')
  .then((d) => {
    if (d) photo.saver((n, s) => d.save({ filename: n, data: s }));
  })
  .catch(() => {});
let last = 0,
  slow = 0,
  ticks = 0,
  auto = true;
function loop(t) {
  if (!auto) return;
  requestAnimationFrame(loop);
  const raw = (t - last) / 1000;
  last = t;
  if (raw > 1 || raw <= 0) return;
  frame(Math.min(raw, 0.05));
  if (state !== 'pause' && !(state === 'end' && fade <= 0)) draw();
  ticks++;
  slow = mix(slow, raw, 0.03);
  if (ticks > 150 && slow > 1 / 34 && (gfx() ? TALL[gfx()] - drop > 720 : quality > 300)) {
    if (gfx()) drop += 180;
    else quality -= 100;
    ticks = 0;
    resize();
  }
} // drop detail if the machine can't keep up
enter(bus);
ch.idle(G);
$('load').remove();
titleButtons();
show('title', true);
requestAnimationFrame(loop);

// for testing: step a chapter by hand
globalThis.ride = {
  G,
  shopInfo: () => shopQ && [...$('sitems').children].map((b) => b.innerText.replace(/\n+/g, ' | ')),
  pick: (n) => {
    const b = [...$('sitems').children].find((q) => q.innerText.includes(n));
    b?.click();
    return $('snote').textContent;
  },
  gpu: () => ({ ...renderer.info.render }),
  STEPS,
  lot,
  docks,
  track,
  weather,
  meet,
  story,
  home,
  soba,
  drive,
  bay,
  city,
  metro,
  express,
  maker,
  desk,
  phone,
  style,
  photo,
  tvgame,
  arcade,
  stop() {
    auto = false;
  },
  start(i, o) {
    start(i, o);
  },
  go(to, o = {}) {
    fade = 1;
    if (o.yaw != null) look.yaw = look.ty = o.yaw;
    if (o.pitch != null) look.pitch = look.tp = o.pitch;
    look.lean = look.lt = o.lean || 0;
    ch.go(G, to, o);
  },
  step: frame,
  draw,
  advance,
  key: (k) => ch.key(k),
  talkInfo: () => talkQ && { who: $('who').textContent, line: full, choices: choice?.map((c) => c.text) },
  info: () => ({
    state,
    cur,
    fade,
    busy: G.busy,
    foot: G.foot,
    goal: goalT,
    ...ch.info(),
    caught: [...G.caught.keys()],
  }),
};
