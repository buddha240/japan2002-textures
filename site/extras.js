// Small things that fill a night: the drift magazine and the posters that come with the car ones, somebody to
// talk to at the bus stop, the late-night DJ, your own exhaust note, and film that goes to the drugstore.
// Every name, magazine and station here is made up.
import { THREE, canvasTex, signMat } from './common.js';
import { VENUES } from './places.js';
import { season } from './climate.js';
import { photo } from './photo.js';

// ---- the magazine rack at Moon Mart
export const MAGS = {
  silvia: ['シルビア天国', 'Silvia Heaven', '#b3261a', 'Twenty pages of one corner.'],
  wheels: ['ホイール大全', 'Wheel Almanac', '#1f4fa8', 'Every wheel ever made, by somebody who counted.'],
  touge: ['峠の夜', 'Nights on the Pass', '#1d3a34', 'Blurry pictures. Very good blurry pictures.'],
  wagon: ['ワゴン族', 'Wagon People', '#5a2d82', 'They fit four tires in the back and are proud of it.'],
};
const pics = new Map();
const picture = (src) => {
  if (!pics.has(src)) pics.set(src, Object.assign(new Image(), { src }));
  return pics.get(src);
};
// a poster or a cover: a big name, a car shape, a price nobody reads
export function cover(k, x, w, h) {
  const [jp, name, col] = MAGS[k];
  x.fillStyle = col;
  x.fillRect(0, 0, w, h);
  x.fillStyle = '#f3ece2';
  x.textAlign = 'center';
  x.font = `900 ${w / 6.6}px "Noto Sans JP",sans-serif`;
  x.fillText(jp, w / 2, h * 0.17, w - 10);
  x.fillStyle = '#14121a';
  const y = h * 0.6;
  x.beginPath();
  x.moveTo(w * 0.08, y);
  for (const [a, b] of [
    [0.12, -0.08],
    [0.33, -0.1],
    [0.45, -0.2],
    [0.68, -0.2],
    [0.8, -0.1],
    [0.93, -0.08],
    [0.93, 0],
  ])
    x.lineTo(w * a, y + h * b);
  x.fill();
  for (const a of [0.27, 0.74]) {
    x.beginPath();
    x.arc(w * a, y, w * 0.085, 0, 7);
    x.fillStyle = '#14121a';
    x.fill();
    x.beginPath();
    x.arc(w * a, y, w * 0.045, 0, 7);
    x.fillStyle = '#d9d6cc';
    x.fill();
  }
  x.fillStyle = '#ffd23a';
  x.font = `700 ${w / 11}px sans-serif`;
  x.fillText(name.toUpperCase(), w / 2, h * 0.84, w - 10);
}
const scores = (S) =>
  Object.entries(VENUES)
    .filter(([id]) => S.best[id])
    .map(([id, v]) => {
      const mine = S.best[id],
        above = v.best.filter(([, q]) => q > mine).length;
      return {
        name: v.name,
        text: `${mine.toFixed(1)}. ${above ? `Number ${above + 1} this month` : 'Top of the page'}`,
      };
    });
function driftMag(G) {
  const S = G.save,
    list = G.pics || [],
    best = list.length ? list[(S.night * 7) % list.length] : null,
    img = best && picture(best.s);
  const show = () =>
    G.shop({
      title: '月刊ヨコスベリ SIDEWAYS MONTHLY',
      sub: best ? 'Photo of the month, and this month’s scores.' : 'This month’s scores. Send in a photo some time.',
      wide: 1,
      done: () => {},
      items: () => [
        ...(best
          ? [
              {
                name: `Photo of the month: “${best.c || 'no title'}”`,
                tag: 'Yours!',
                small: 'They printed your picture.',
                size: [320, 215],
                draw: (x, w, h) => {
                  const put = () => x.drawImage(img, 0, 0, w, h);
                  img.complete ? put() : img.addEventListener('load', put, { once: true });
                },
                act: () => 'You read your own name three times.',
              },
            ]
          : []),
        ...(scores(S).length ? scores(S) : [{ name: 'No scores yet', text: 'Run a scored lap at any track.' }]).map(
          (q) => ({
            name: q.name,
            tag: '',
            small: q.text,
            size: [320, 215],
            draw: (x, w, h) => {
              x.fillStyle = '#f3ece2';
              x.fillRect(0, 0, w, h);
              x.fillStyle = '#b3261a';
              x.textAlign = 'center';
              x.font = '900 84px "Noto Sans JP",sans-serif';
              x.fillText(q.text.split('. ')[0], w / 2, h / 2 + 8);
              x.fillStyle = '#14121a';
              x.font = '700 30px "Noto Sans JP",sans-serif';
              x.fillText(q.name, w / 2, h - 34, w - 20);
            },
            act: () => q.text,
          }),
        ),
      ],
    });
  show();
}
export function rack(G) {
  const S = G.save;
  S.mags ||= [];
  G.shop({
    title: 'Magazine rack',
    sub: 'The drift monthly is free to read standing up. Buy a car magazine and its poster goes on your wall.',
    done: () => {},
    items: () => [
      {
        name: '月刊ヨコスベリ',
        tag: 'Read it',
        small: 'Scores and the photo of the month',
        size: [96, 130],
        draw: (x, w, h) => {
          x.fillStyle = '#14121a';
          x.fillRect(0, 0, w, h);
          x.fillStyle = '#ff4a3a';
          x.font = '900 22px "Noto Sans JP",sans-serif';
          x.textAlign = 'center';
          x.fillText('月刊', w / 2, 44);
          x.fillStyle = '#ffd23a';
          x.fillText('横滑り', w / 2, 74);
        },
        act: () => {
          G.closeShop(true);
          driftMag(G);
        },
      },
      ...Object.entries(MAGS).map(([k, [jp, name, , line]]) => {
        const has = S.mags.includes(k);
        return {
          name: jp,
          price: 600,
          tag: has ? 'Poster is up' : null,
          small: name,
          note: line,
          size: [96, 130],
          draw: (x, w, h) => cover(k, x, w, h),
          off: has || S.cash < 600,
          why: has ? 'You have that one.' : null,
          act: () => {
            S.cash -= 600;
            S.mags.push(k);
            G.store();
            G.audio?.coin?.();
            return `${line} The poster goes up at home.`;
          },
        };
      }),
    ],
  });
}
export function magPosters(S, into, X) {
  (S.mags || []).forEach((k, i) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.5, 0.68),
      signMat(
        canvasTex(192, 260, (x, w, h) => cover(k, x, w, h)),
        0.6,
      ),
    );
    m.position.set(X - 2.9 + i * 0.62, 1.5, -3.47);
    into.add(m);
  });
}

// ---- somebody at the bus stop, once a night
const AT_STOP = [
  [
    'Old woman',
    'バス、遅いねえ。\n"The bus is slow tonight. It is always slow tonight."',
    'Do you ride it a lot?',
    'Forty years. I have never once seen it early.',
  ],
  [
    'Tasha',
    'Wait, you’re taking the bus? Bring me back a can of something.',
    'What kind?',
    'Surprise me. Not the corn soup. Okay, maybe the corn soup.',
  ],
  [
    'Man in a suit',
    'You are going to see the cars? I used to have one. A white one.',
    'What happened to it?',
    'I got married. It is a very nice marriage. It was a very nice car.',
  ],
  [
    'Kenji',
    'Saving your tires, huh? Smart. Watch how Mio goes into the first corner.',
    'What does she do?',
    'No idea. That’s why I want you to watch.',
  ],
  ['School kid', 'My brother drifts. My mom says he does not.', 'Which one is right?', 'I have seen the tires.'],
];
export function stopChat(G, then) {
  const S = G.save;
  if (S.stopChat === S.night) return then();
  S.stopChat = S.night;
  G.store();
  const [who, hello, ask, back] = AT_STOP[S.night % AT_STOP.length];
  G.talk(
    [
      {
        who,
        text: hello,
        choices: [{ text: ask, then: [{ who, text: back }] }, { text: 'Just nod' }],
      },
    ],
    then,
  );
}

// ---- the late show. Captions only: between songs somebody talks too quietly for the hour
const DJ = {
  any: [
    'This is Night Line, 78.2. If you are driving, good. If you are parked and pretending to drive, also good.',
    'A listener writes: “I washed my car and now I don’t want to drive it.” We have all been there.',
    'That was a song. This is me. Next is another song.',
    'The vending machine by our studio has been out of warm cocoa since Monday. We are still broadcasting.',
    'If you pass somebody tonight, flash your lights. It costs nothing.',
  ],
  winter: ['Cold one tonight. Let it warm up, and yourself too.', 'Year’s nearly out. Return your library things.'],
  spring: ['The blossoms are out. Park under one and act surprised in the morning.'],
  summer: ['Festival weekend. Somebody is carrying a goldfish home at walking pace.'],
  fall: ['Leaves on the mountain roads. Pretty, and slippery, like my old co-host.'],
};
const FRIENDS = ['Kenji', 'Tasha', 'Mio', 'Dex', 'Mr. Sato'];
let wait = 45,
  said = 0,
  asked = null;
export function request(G, who) {
  asked = who;
  wait = 6;
  G.sub('', `You send the request line a message for ${who}.`, 3);
}
// where a Japanese night station makes sense: not on the way over, and not across the table from somebody
const ON_AIR = ['road', 'trip', 'city', 'express', 'track', 'lot', 'bay', 'park', 'docks'];
export function radioTick(G, dt, inCar) {
  const st = G.audio?.station || G.save.radio || 'lofi';
  if (!inCar || !ON_AIR.includes(G.audio?.id) || st === 'off' || st === 'own' || G.busy) return;
  if ((wait -= dt) > 0) return;
  wait = 110 + Math.random() * 90;
  if (asked) {
    G.sub('DJ', `This next one goes out to ${asked}, from somebody who says you know who.`, 6);
    asked = null;
    return;
  }
  const s = season(G.save),
    list = [...DJ.any, ...DJ[s]];
  G.sub('DJ', list[(G.save.night * 3 + said++) % list.length], 7);
}
export const friends = FRIENDS;

// ---- your own exhaust note, set up at the tuner and tried out before you leave
export const NOTES = {
  deep: ['Deep', { cut: 0.7, low: 1.5 }],
  stock: ['As it came', { cut: 1, low: 1 }],
  bright: ['Bright', { cut: 1.45, low: 0.7 }],
};
export const quirk = (S) => ({ ...NOTES[S.note || 'stock'][1], pop: S.pops ? 0.7 : 0 });
export function exhaustShop(G, again) {
  const S = G.save;
  const tryIt = () => {
    G.audio && (G.audio.quirk = quirk(S));
    G.audio?.rev?.();
  };
  G.shop({
    title: 'Raijin Works: your exhaust note',
    sub: 'Pick how it sounds. Listen as many times as you like. No charge for fussing.',
    done: again,
    items: () => [
      ...Object.entries(NOTES).map(([k, [name]]) => ({
        name,
        tag: (S.note || 'stock') === k ? 'On the car' : 'Try it',
        size: [2, 2],
        act: () => {
          S.note = k;
          G.store();
          tryIt();
          return `${name}. Mr. Arai blips the throttle.`;
        },
      })),
      {
        name: 'Pops and crackles',
        tag: S.pops ? 'On' : 'Off',
        size: [2, 2],
        act: () => {
          S.pops = !S.pops;
          G.store();
          tryIt();
          return S.pops ? 'It pops when you lift now.' : 'Quiet when you lift.';
        },
      },
      {
        name: 'Listen again',
        tag: '♪',
        size: [2, 2],
        act: () => {
          tryIt();
          return 'He revs it. A dog answers from somewhere.';
        },
      },
    ],
  });
}

// ---- the drugstore end of a disposable camera
export function develop(G) {
  const n = photo.develop();
  return n ? `${n} ${n === 1 ? 'print' : 'prints'} back. They are in your album.` : 'Nothing on the roll yet.';
}

// ---- hold A to skip the way over, straight to Dex's car
const HOLD = 1.4;
let keyDown = 0,
  touchDown = 0,
  held = 0,
  armed = false,
  hint;
if (typeof addEventListener === 'function') {
  const isIt = (e) => e.key === 'e' || e.key === 'E' || e.key === 'Enter';
  addEventListener('keydown', (e) => isIt(e) && (keyDown = 1));
  addEventListener('keyup', (e) => isIt(e) && (keyDown = 0));
  addEventListener('blur', () => (keyDown = touchDown = 0));
}
// on: we are somewhere in the intro. Returns true once it has been held long enough
export function skipIntro(on, padA, padOn, dt) {
  if (!on) {
    hint?.remove();
    held = 0;
    armed = false;
    return false;
  }
  if (!hint) {
    hint = document.createElement('div');
    hint.id = 'skipintro';
    hint.style.cssText =
      'position:fixed;top:max(14px,2vh);right:max(14px,2vw);z-index:4;font:15px/1.4 DotGothic16,monospace;color:#fff;background:#000a;padding:6px 12px 9px;cursor:pointer;user-select:none;touch-action:none';
    hint.append(document.createElement('span'), document.createElement('div'));
    hint.lastChild.style.cssText = 'height:4px;margin-top:4px;background:#ff9a3c;width:0';
    hint.onpointerdown = () => (touchDown = 1);
    hint.onpointerup = hint.onpointerleave = hint.onpointercancel = () => (touchDown = 0);
  }
  if (!hint.isConnected) document.body.append(hint);
  hint.firstChild.textContent = `Hold ${padOn ? 'A' : 'E'} to skip the intro`;
  const down = keyDown || touchDown || padA;
  // a button still down from the menu doesn't count
  if (!down) armed = true;
  held = down && armed ? held + dt : 0;
  hint.lastChild.style.width = `${Math.min(1, held / HOLD) * 100}%`;
  if (held < HOLD) return false;
  held = 0;
  armed = false;
  return true;
}
