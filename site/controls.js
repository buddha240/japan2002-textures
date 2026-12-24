// The Controls screen: every key, or the Xbox buttons when a controller is there.
const KEYS = [
  [
    'Driving',
    [
      ['W / ↑', 'Gas'],
      ['S / ↓', 'Brake and reverse'],
      ['A D / ← →', 'Steer'],
      ['Space', 'Handbrake'],
      ['C', 'Driver’s seat view'],
      ['Z / X', 'Gear down and up, with manual gears (pause screen)'],
      ['Mouse', 'Look around'],
      ['V / B', 'Sip or bite from your bag, and pick something else'],
      ['O', 'After a hard run, stopped: pull the key and let the turbo timer idle'],
      ['J', 'MiniDisc wheel'],
      ['H', 'Next station'],
    ],
  ],
  ['The first night’s ride', [['W', 'Roll your window down']]],
  [
    'Menus',
    [
      ['Mouse or Tab', 'Move'],
      ['Enter', 'Pick'],
      ['Esc', 'Back'],
    ],
  ],
  [
    'Driving around',
    [
      ['G', 'Where to? A shortcut list, if you want one'],
      ['Q / E', 'Get out and walk downtown, once you have stopped'],
    ],
  ],
  [
    'On a road trip',
    [
      ['R', 'Cruise: hold your speed'],
      ['L', 'Flash your lights to say hello'],
      ['C', 'Roadside camera'],
      ['E', 'Pull in, when you have slowed down'],
    ],
  ],
  [
    'At the tracks and passes',
    [
      ['G', 'Drift mode on or off'],
      ['L', 'Flash your lights to challenge'],
      ['E', 'Talk, watch the replay, or head home'],
    ],
  ],
  [
    'Bus and watching',
    [
      ['E', 'Skip the ride, or take the bus home'],
      ['C', 'Another spot at the fence'],
    ],
  ],
  [
    'On foot',
    [
      ['W A S D / arrows', 'Walk'],
      ['Mouse', 'Look'],
      ['E', 'Use and talk'],
    ],
  ],
  [
    'Any time',
    [
      ['K', 'Take out the camera'],
      ['F', 'Flip phone'],
      ['T', 'Say hi (Meetup)'],
      ['M', 'Sound on or off'],
      ['P / Esc', 'Pause'],
      ['Hold E', 'Skip the intro'],
    ],
  ],
  [
    'With the camera out',
    [
      ['E / Space', 'Take it'],
      ['W A S D', 'Walk'],
      ['Arrows', 'Aim'],
      ['R / V', 'Up and down'],
      ['X / Z', 'Zoom in and out'],
      ['F', 'Flash on or off'],
      ['C', 'Say cheese'],
      ['K / Esc', 'Put it away'],
    ],
  ],
];
const PAD = [
  [
    'Driving',
    [
      ['RT', 'Gas'],
      ['LT', 'Brake and reverse'],
      ['Left stick', 'Steer'],
      ['A', 'Handbrake'],
      ['RB', 'Driver’s seat view'],
      ['Right stick', 'Look around'],
      ['LB / RB', 'With manual gears: down and up'],
      ['Press the left stick', 'Sip or bite from your bag. Hold for something else'],
      ['View', 'After a hard run, stopped: pull the key for the turbo timer'],
      ['Right stick click', 'With manual gears: driver’s seat view'],
      ['X', 'MiniDisc wheel'],
    ],
  ],
  ['The first night’s ride', [['A', 'Roll your window down']]],
  [
    'Menus',
    [
      ['Left stick or D-pad', 'Move'],
      ['A', 'Pick'],
      ['B', 'Back'],
    ],
  ],
  [
    'Driving around',
    [
      ['D-pad right', 'Where to? A shortcut list, if you want one'],
      ['B or D-pad left', 'Get out and walk downtown, once you have stopped'],
    ],
  ],
  [
    'On a road trip',
    [
      ['D-pad left', 'Cruise: hold your speed'],
      ['D-pad right', 'Flash your lights to say hello'],
      ['RB', 'Roadside camera'],
      ['B', 'Pull in, when you have slowed down'],
    ],
  ],
  [
    'At the tracks and passes',
    [
      ['D-pad left', 'Drift mode on or off'],
      ['D-pad right', 'Flash your lights to challenge'],
      ['B', 'Talk, watch the replay, or head home'],
    ],
  ],
  [
    'Bus and watching',
    [
      ['B', 'Skip the ride, or take the bus home'],
      ['RB', 'Another spot at the fence'],
    ],
  ],
  [
    'On foot',
    [
      ['Left stick', 'Walk'],
      ['Right stick', 'Look'],
      ['A', 'Use and talk'],
      ['B', 'Back'],
    ],
  ],
  [
    'Any time',
    [
      ['LB', 'Take out the camera'],
      ['D-pad down', 'Flip phone'],
      ['D-pad up', 'Say hi (Meetup)'],
      ['Y', 'Sound on or off (pause, on foot)'],
      ['Start', 'Pause'],
      ['Hold A', 'Skip the intro'],
    ],
  ],
  [
    'With the camera out',
    [
      ['A', 'Take it'],
      ['Left stick', 'Walk'],
      ['Right stick', 'Aim'],
      ['LB / RB', 'Down and up'],
      ['LT / RT', 'Zoom out and in'],
      ['X', 'Flash on or off'],
      ['Y', 'Say cheese'],
      ['B', 'Put it away'],
    ],
  ],
];
// a drawing of the controller, labelled for driving
function picture() {
  const note = (x, y, t, to, anchor = 'start') =>
    `<path d="M${anchor === 'start' ? x - 6 : x + 6} ${y - 4}L${to}" stroke="#ffb45a" fill="none"/><text x="${x}" y="${y}" text-anchor="${anchor}">${t}</text>`;
  const ball = (x, y, r, t, c = '#e8e0d0') =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="#14121a" stroke="#e8e0d0"/><text x="${x}" y="${y + 4}" text-anchor="middle" fill="${c}">${t}</text>`;
  const bar = (x, y, t) =>
    `<rect x="${x}" y="${y}" width="56" height="17" rx="7" fill="#14121a" stroke="#e8e0d0"/><text x="${x + 28}" y="${y + 13}" text-anchor="middle">${t}</text>`;
  return (
    '<svg viewBox="0 0 640 300" role="img" aria-label="Xbox controller, labelled for driving" style="width:100%;max-width:640px;display:block;margin:0 auto;font:13px sans-serif;fill:#f2ead8">' +
    '<path d="M232 78Q320 62 408 78Q452 90 464 170Q478 250 440 254Q414 254 388 206Q320 196 252 206Q226 254 200 254Q162 250 176 170Q188 90 232 78Z" fill="#2a2730" stroke="#e8e0d0" stroke-width="2"/>' +
    bar(214, 36, 'LT') +
    bar(370, 36, 'RT') +
    bar(214, 58, 'LB') +
    bar(370, 58, 'RB') +
    ball(236, 118, 22, 'L') +
    ball(360, 168, 22, 'R') +
    ball(280, 166, 19, '✚') +
    ball(404, 100, 11, 'Y', '#ffd23a') +
    ball(382, 122, 11, 'X', '#6ab4ff') +
    ball(426, 122, 11, 'B', '#ff6a5a') +
    ball(404, 144, 11, 'A', '#6ad06a') +
    ball(298, 112, 9, '') +
    ball(342, 112, 9, '≡') +
    note(152, 40, 'Brake and reverse', '214 44', 'end') +
    note(152, 66, 'Camera', '214 66', 'end') +
    note(152, 116, 'Steer', '214 118', 'end') +
    note(152, 196, 'D-pad: road actions', '262 172', 'end') +
    note(488, 40, 'Gas', '426 44') +
    note(488, 66, 'Driver’s seat view', '426 66') +
    note(488, 92, 'Sound on or off', '416 98') +
    note(488, 118, 'Get out or back', '438 120') +
    note(488, 144, 'Handbrake', '416 144') +
    note(488, 170, 'MiniDisc wheel: X', '382 134') +
    note(488, 208, 'Look around', '378 180') +
    note(320, 286, 'Start: pause (radio, phone, camera)', '342 122', 'middle') +
    '</svg>'
  );
}
// who made the things this game did not make itself
const CREDITS = [
  [
    'The game',
    [
      ['Japan.2002', 'A dedication to a summer in Japan, stretched a little'],
      ['Sound', 'Engines, music and effects are played live by the code, except the cicada'],
      ['Names', 'Every shop, road, car and person in it is made up'],
    ],
  ],
  [
    'Evening cicada',
    [
      ['Recording', '“Tanna japonensis v01.ogg” by Σ64, Wikimedia Commons'],
      ['Licence', 'CC BY 4.0, creativecommons.org/licenses/by/4.0'],
      ['Source', 'commons.wikimedia.org/wiki/File:Tanna_japonensis_v01.ogg'],
      ['Author', 'ja.wikipedia.org/wiki/利用者:Σ64'],
      ['Changes', 'Trimmed, low and high frequencies cut, made mono, looped, made quieter'],
    ],
  ],
  [
    'Built with',
    [
      ['three.js', 'MIT licence, © three.js authors'],
      ['Map', 'Coastlines from Natural Earth, public domain'],
    ],
  ],
  [
    'Typefaces (SIL Open Font License)',
    [
      ['Caveat', '© The Caveat Project Authors'],
      ['DotGothic16', '© The DotGothic16 Project Authors'],
      ['Noto Sans JP', '© Google and Adobe'],
      ['Yuji Syuku', '© The Yuji Project Authors'],
      ['Dela Gothic One', '© The Dela Gothic Project Authors'],
      ['Mochiy Pop One', '© The Mochiy Pop Project Authors'],
      ['Shippori Mincho', '© The Shippori Mincho Project Authors'],
    ],
  ],
];
const $ = (id) => document.getElementById(id),
  plugged = () => {
    try {
      return [...(navigator.getGamepads?.() || [])].some(Boolean);
    } catch {
      return false;
    }
  };
let pick = null,
  from = null,
  was = null; // pick: what you chose to look at, if you chose
export const controls = { open: false };
function draw() {
  const pad = credits ? 'credits' : (pick ?? plugged());
  if (was === pad) return;
  was = pad;
  $('controls').querySelector('h2').textContent = credits ? 'Credits' : 'Controls';
  $('ckind').textContent = credits ? '' : pad ? 'Xbox controller' : 'Keyboard and mouse';
  $('cswap').textContent = pad ? 'Show keyboard' : 'Show controller';
  $('cswap').hidden = credits;
  $('clist').classList.toggle('credits', credits);
  const art = document.createElement('div');
  art.style.cssText = 'width:100%;grid-column:1/-1;flex-basis:100%';
  if (pad && !credits) art.innerHTML = picture();
  $('clist').replaceChildren(
    ...(pad && !credits ? [art] : []),
    ...(credits ? CREDITS : pad ? PAD : KEYS).map(([title, rows]) => {
      const s = document.createElement('section'),
        h = document.createElement('h3'),
        dl = document.createElement('dl');
      h.textContent = title;
      for (const [k, what] of rows) {
        const dt = document.createElement('dt'),
          dd = document.createElement('dd');
        dt.textContent = k;
        dd.textContent = what;
        dl.append(dt, dd);
      }
      s.append(h, dl);
      return s;
    }),
  );
}
let credits = false;
controls.show = (on, showCredits) => {
  if (on) credits = !!showCredits;
  controls.open = on;
  $('controls').hidden = !on;
  if (on) {
    from = document.activeElement;
    pick = null;
    was = null;
    draw();
    $('controls').scrollTop = 0;
    $('cback').focus({ preventScroll: true });
  } else from?.focus?.({ preventScroll: true });
};
controls.scroll = (d) => {
  $('controls').scrollTop += d;
};
$('cback').onclick = () => controls.show(false);
$('cswap').onclick = () => {
  pick = !(pick ?? plugged());
  draw();
};
for (const e of ['gamepadconnected', 'gamepaddisconnected'])
  addEventListener(e, () => {
    pick = null;
    if (controls.open) draw();
  });
