// The long drives to the tracks. Each one is the same road every time, so you can learn it. Every name is made up.
import { THREE, Batch, litMat, canvasTex, rng } from './common.js';
import { VENUES } from './places.js';

// zones in order: town, freeway, fields, narrow (village lanes), coast, hills, mountain
export const ROUTES = {
  crow: {
    seed: 61,
    pass: 'cedar',
    zones: [
      ['town', 1500],
      ['narrow', 900],
      ['fields', 1600],
      ['mountain', 3000],
    ],
    side: [
      [
        2700,
        'the shrine road',
        'shrine',
        null,
        {
          len: 1900,
          hairpins: 1,
          zones: [
            ['narrow', 260],
            ['mountain', 1640],
          ],
        },
      ],
      [
        1900,
        'the back way to Hawk Ridge',
        'join',
        null,
        {
          len: 2600,
          to: 'hawk',
          at: 5900,
          hairpins: 1,
          zones: [
            ['narrow', 260],
            ['mountain', 1940],
            ['fields', 400],
          ],
        },
      ],
    ],
  },
  hawk: {
    seed: 47,
    pass: 'gorge',
    zones: [
      ['town', 1200],
      ['freeway', 2500],
      ['fields', 1800],
      ['narrow', 800],
      ['hills', 1500],
      ['mountain', 3500],
    ],
    side: [
      [
        4600,
        'the river road',
        'shrine',
        null,
        {
          len: 1800,
          hairpins: 1,
          zones: [
            ['narrow', 260],
            ['mountain', 1540],
          ],
        },
      ],
      [
        8300,
        'the old pass road',
        'teahouse',
        null,
        {
          len: 2200,
          hairpins: 1,
          zones: [
            ['narrow', 260],
            ['mountain', 1940],
          ],
        },
      ],
      [
        6300,
        'the ridge way to Crow Pass',
        'join',
        null,
        {
          len: 2600,
          to: 'crow',
          at: 3300,
          hairpins: 1,
          zones: [
            ['narrow', 260],
            ['mountain', 1940],
            ['fields', 400],
          ],
        },
      ],
      [
        3900,
        'the timber way to Cedar',
        'join',
        null,
        {
          len: 2600,
          to: 'cedar',
          at: 5900,
          hairpins: 1,
          zones: [
            ['narrow', 260],
            ['mountain', 1940],
            ['fields', 400],
          ],
        },
      ],
    ],
  },
  fox: {
    seed: 23,
    zones: [
      ['town', 1200],
      ['freeway', 3000],
      ['fields', 2500],
      ['narrow', 900],
      ['hills', 2000],
    ],
    side: [
      [
        5100,
        'the orchard road',
        'teahouse',
        null,
        {
          len: 2000,
          zones: [
            ['fields', 400],
            ['hills', 1000],
            ['narrow', 600],
          ],
        },
      ],
      [
        7300,
        'the seaside way to Rainbow',
        'join',
        null,
        {
          len: 2400,
          to: 'rainbow',
          at: 5400,
          zones: [
            ['narrow', 300],
            ['coast', 1700],
            ['fields', 400],
          ],
        },
      ],
    ],
  },
  rainbow: {
    seed: 29,
    zones: [
      ['town', 1200],
      ['freeway', 2500],
      ['coast', 2500],
      ['fields', 2000],
      ['hills', 1500],
    ],
    side: [
      [
        7000,
        'the lighthouse road',
        'shrine',
        null,
        {
          len: 2000,
          zones: [
            ['narrow', 300],
            ['coast', 1700],
          ],
        },
      ],
      [
        7700,
        'the hill way to Fox Hill',
        'join',
        null,
        {
          len: 2400,
          to: 'fox',
          at: 6000,
          zones: [
            ['narrow', 420],
            ['hills', 1580],
            ['fields', 400],
          ],
        },
      ],
      [
        4800,
        'the fishing village road',
        'teahouse',
        null,
        {
          len: 1700,
          zones: [
            ['fields', 400],
            ['hills', 700],
            ['narrow', 600],
          ],
        },
      ],
      // past the last of it, the road just carries on up the water
      [9500, 'the coast road', 'lighthouse', null, { len: 4500, shore: 1, zones: [['coast', 4500]] }],
      [
        5900,
        'the inland way to Tsukimi',
        'join',
        null,
        {
          len: 2600,
          to: 'tsuki',
          at: 17500,
          zones: [
            ['narrow', 300],
            ['hills', 1900],
            ['fields', 400],
          ],
        },
      ],
    ],
  },
  cedar: {
    seed: 37,
    pass: 'forest',
    zones: [
      ['town', 1200],
      ['freeway', 3000],
      ['fields', 1500],
      ['narrow', 1200],
      ['mountain', 2500],
      ['hills', 1500],
    ],
    side: [
      [
        5000,
        'the cedar road',
        'shrine',
        null,
        {
          len: 2000,
          hairpins: 1,
          zones: [
            ['narrow', 260],
            ['mountain', 1740],
          ],
        },
      ],
      [
        6400,
        'the woods way to Purple Peak',
        'join',
        null,
        {
          len: 2800,
          to: 'purple',
          at: 6400,
          hairpins: 1,
          zones: [
            ['narrow', 260],
            ['mountain', 2140],
            ['fields', 400],
          ],
        },
      ],
      [
        10500,
        'the charcoal village road',
        'teahouse',
        null,
        {
          len: 1700,
          zones: [
            ['fields', 400],
            ['hills', 700],
            ['narrow', 600],
          ],
        },
      ],
      [
        4300,
        'the charcoal way to Hawk Ridge',
        'join',
        null,
        {
          len: 2600,
          to: 'hawk',
          at: 5900,
          hairpins: 1,
          zones: [
            ['narrow', 260],
            ['mountain', 1940],
            ['fields', 400],
          ],
        },
      ],
    ],
  },
  purple: {
    seed: 41,
    pass: 'reservoir',
    zones: [
      ['town', 1200],
      ['freeway', 3500],
      ['fields', 2500],
      ['narrow', 900],
      ['mountain', 3000],
    ],
    side: [
      [
        5800,
        'the reservoir road',
        'shrine',
        null,
        {
          len: 2100,
          hairpins: 1,
          zones: [
            ['narrow', 260],
            ['mountain', 1840],
          ],
        },
      ],
      [
        7500,
        'the forest way to Cedar',
        'join',
        null,
        {
          len: 2800,
          to: 'cedar',
          at: 6150,
          hairpins: 1,
          zones: [
            ['narrow', 260],
            ['mountain', 2140],
            ['fields', 400],
          ],
        },
      ],
      [
        5000,
        'the farm way to Far Hills',
        'join',
        null,
        {
          len: 2600,
          to: 'far',
          at: 10800,
          zones: [
            ['narrow', 300],
            ['hills', 1300],
            ['fields', 800],
          ],
        },
      ],
    ],
  },
  west: {
    seed: 53,
    pass: 'village',
    zones: [
      ['town', 1500],
      ['freeway', 5000],
      ['coast', 3000],
      ['fields', 2500],
      ['mountain', 3000],
      ['narrow', 1000],
    ],
    side: [
      [
        9900,
        'the harbor lane',
        'shrine',
        null,
        {
          len: 1600,
          zones: [
            ['narrow', 300],
            ['coast', 1300],
          ],
        },
      ],
      [
        11900,
        'the old pass road',
        'teahouse',
        null,
        {
          len: 2300,
          hairpins: 1,
          zones: [
            ['narrow', 260],
            ['mountain', 2040],
          ],
        },
      ],
      [
        7900,
        'the shore way to Far Hills',
        'join',
        null,
        {
          len: 2400,
          to: 'far',
          at: 8500,
          zones: [
            ['narrow', 300],
            ['coast', 1700],
            ['fields', 400],
          ],
        },
      ],
      // past the last of it, the road just carries on up the water
      [15800, 'the coast road', 'lighthouse', null, { len: 4500, shore: 1, zones: [['coast', 4500]] }],
    ],
  },
  // the long one: an hour, overnight, with a hot spring in the middle of it
  tsuki: {
    seed: 83,
    pass: 'onsen',
    night: 1,
    onsen: 28800, // exactly half way, whichever way you're going
    zones: [
      ['town', 1800],
      ['freeway', 9000],
      ['fields', 4500],
      ['narrow', 1500],
      ['hills', 4000],
      ['mountain', 6000],
      ['narrow', 4000],
      ['hills', 4200],
      ['coast', 9000],
      ['freeway', 6000],
      ['fields', 3000],
      ['mountain', 4600],
    ],
    side: [
      [
        11400,
        'the dam road',
        'shrine',
        null,
        {
          len: 1900,
          hairpins: 1,
          zones: [
            ['narrow', 260],
            ['mountain', 1640],
          ],
        },
      ],
      [
        23500,
        'the old pass road',
        'teahouse',
        null,
        {
          len: 2400,
          hairpins: 1,
          zones: [
            ['narrow', 260],
            ['mountain', 2140],
          ],
        },
      ],
      [
        43000,
        'the lantern road',
        'shrine',
        null,
        {
          len: 1800,
          zones: [
            ['narrow', 420],
            ['hills', 1380],
          ],
        },
      ],
      [
        33300,
        'the river village road',
        'teahouse',
        null,
        {
          len: 1700,
          zones: [
            ['fields', 400],
            ['hills', 700],
            ['narrow', 600],
          ],
        },
      ],
      [
        13500,
        'the valley way to Rainbow',
        'join',
        null,
        {
          len: 2600,
          to: 'rainbow',
          at: 5200,
          zones: [
            ['narrow', 300],
            ['hills', 1900],
            ['coast', 400],
          ],
        },
      ],
    ],
  },
  far: {
    seed: 71,
    zones: [
      ['town', 1500],
      ['freeway', 5000],
      ['coast', 4000],
      ['fields', 3000],
      ['narrow', 1200],
      ['hills', 2500],
    ],
    side: [
      [
        11000,
        'the palm road',
        'shrine',
        null,
        {
          len: 1600,
          zones: [
            ['narrow', 300],
            ['coast', 1300],
          ],
        },
      ],
      [
        15000,
        'the hot spring road',
        'teahouse',
        null,
        {
          len: 2000,
          zones: [
            ['fields', 400],
            ['hills', 1000],
            ['narrow', 600],
          ],
        },
      ],
      [
        9200,
        'the shore way to Highland West',
        'join',
        null,
        {
          len: 2400,
          to: 'west',
          at: 8500,
          zones: [
            ['narrow', 300],
            ['coast', 1700],
            ['fields', 400],
          ],
        },
      ],
      [
        12200,
        'the upland way to Purple Peak',
        'join',
        null,
        {
          len: 2600,
          to: 'purple',
          at: 5200,
          zones: [
            ['narrow', 300],
            ['hills', 1300],
            ['fields', 800],
          ],
        },
      ],
    ],
  },
};
export const routeLen = (id) => ROUTES[id].zones.reduce((a, [, n]) => a + n, 0);
export const minutes = (id) => Math.round(routeLen(id) / 16 / 60);
export const routeSpec = (id) => {
  let a = 0;
  return {
    zones: ROUTES[id].zones.map(([k, n], i, all) => {
      const q = { a, b: i === all.length - 1 ? 1e9 : a + n, k };
      a += n;
      return q;
    }),
    side: ROUTES[id].side,
    night: ROUTES[id].night,
    onsen: ROUTES[id].onsen,
    pass: ROUTES[id].pass,
    check: Math.round(routeLen(id) * 0.62),
  };
};

// ---- what you throw in the car before you go. None of it is needed; it is just nice to have along
export const GEAR_UP = [
  ['tires', 'Spare tires', 'Four old ones, for when these are gone.'],
  ['tools', 'Toolbox', 'Sockets, tape, zip ties. Mostly tape.'],
  ['jack', 'Floor jack', 'Heavy. Somebody always needs it.'],
  ['cooler', 'Cooler', 'Cans of coffee and tea on ice.'],
];
// and what goes in the trunk, for wherever you end up stopping. Only what you packed is there when you open it
export const GOODS = [
  ['chairs', 'Folding chairs', 'Two of them. One leans.'],
  ['blanket', 'Old blanket', 'Smells of the closet. Very warm.'],
  ['sparklers', 'Sparklers', 'A summer pack from the corner shop.'],
  ['noodles', 'Thermos and cup noodles', 'Hot water from the kettle. Three flavours.'],
  ['radio', 'Radio cassette', 'Eight batteries and one good speaker.'],
];
export function loadUp(G, done) {
  const S = G.save;
  S.load = S.load || [];
  S.goods = S.goods || [];
  G.shop({
    title: 'Load the car',
    sub: 'Take what you like. Gear rides on the roof, the rest goes in the trunk.',
    done,
    items: () => [
      ...GEAR_UP.map(([id, name, note]) => {
        const on = S.load.includes(id);
        return {
          name,
          note,
          small: on ? 'In the car' : 'At home',
          tag: on ? 'Take it out' : 'Load it',
          draw: (x, w, h) => icon(x, id, w, h),
          act: () => {
            S.load = on ? S.load.filter((q) => q !== id) : [...S.load, id];
            G.store();
            G.audio?.clunk?.();
            return on ? `${name} back in the shed.` : `${name}, loaded.`;
          },
        };
      }),
      ...GOODS.map(([id, name, note]) => {
        const on = S.goods.includes(id);
        return {
          name,
          note,
          small: on ? 'In the trunk' : 'At home',
          tag: on ? 'Take it out' : 'Pack it',
          draw: (x, w, h) => icon(x, id, w, h),
          act: () => {
            S.goods = on ? S.goods.filter((q) => q !== id) : [...S.goods, id];
            G.store();
            G.audio?.clunk?.();
            return on ? `${name} back indoors.` : `${name}, in the trunk.`;
          },
        };
      }),
    ],
  });
}
function icon(x, id, w, h) {
  x.scale(w / 32, h / 32);
  const box = (a, b, c, d, col) => {
    x.fillStyle = col;
    x.fillRect(a, b, c, d);
  };
  if (id === 'chairs') {
    box(7, 6, 3, 22, '#c9c9c9');
    box(7, 8, 14, 8, '#2f6b4f');
    box(8, 18, 18, 4, '#2f6b4f');
    box(23, 20, 3, 8, '#c9c9c9');
  } else if (id === 'blanket') {
    box(5, 10, 22, 16, '#8a3b32');
    for (const y of [13, 19]) box(5, y, 22, 2, '#d8c9a0');
  } else if (id === 'sparklers') {
    for (const a of [9, 15, 21]) box(a, 12, 2, 17, '#b9a98c');
    for (const [a, b] of [
      [10, 9],
      [16, 6],
      [22, 10],
    ])
      box(a - 3, b - 1, 6, 3, '#ffcf3d');
  } else if (id === 'noodles') {
    box(5, 6, 9, 22, '#8a8f98');
    box(5, 4, 9, 4, '#b3261e');
    box(17, 15, 11, 13, '#eee');
    box(17, 19, 11, 4, '#e8792a');
  } else if (id === 'radio') {
    box(3, 11, 26, 15, '#3a3a44');
    for (const a of [6, 19]) box(a, 16, 7, 7, '#8a8f98');
    box(8, 6, 16, 2, '#8a8f98');
    box(12, 13, 8, 3, '#ffb45a');
  } else if (id === 'tires') {
    x.strokeStyle = '#23232a';
    x.lineWidth = 5;
    for (const [a, b] of [
      [11, 20],
      [21, 20],
      [16, 11],
    ]) {
      x.beginPath();
      x.arc(a, b, 5.5, 0, 7);
      x.stroke();
    }
  } else if (id === 'tools') {
    box(4, 13, 24, 13, '#b3261e');
    box(11, 8, 10, 3, '#888');
    box(11, 8, 2, 6, '#888');
    box(19, 8, 2, 6, '#888');
    box(4, 17, 24, 2, '#7a130e');
  } else if (id === 'jack') {
    box(3, 22, 24, 5, '#1c4fa0');
    box(8, 15, 14, 4, '#c9c9c9');
    box(22, 6, 3, 17, '#666');
    box(5, 26, 4, 4, '#222');
    box(21, 26, 4, 4, '#222');
  } else {
    box(5, 12, 22, 16, '#2a7fb8');
    box(4, 9, 24, 5, '#eee');
    box(12, 6, 8, 3, '#eee');
  }
}
// the same things strapped to a little rack on the roof
export function loadMesh(load, t) {
  const b = new Batch(),
    y = t.H + 0.05,
    z = t.L * 0.04,
    dark = [0.03, 0.03, 0.035],
    steel = [0.22, 0.23, 0.25];
  for (const x of [-0.5, 0.5]) b.box(x, y, z, 0.05, 0.05, 1.3, steel);
  for (const d of [-0.5, 0.5]) b.box(0, y, z + d, 1.1, 0.04, 0.05, steel);
  if (load.includes('tires'))
    for (let i = 0; i < 2; i++) {
      for (const [dx, dz] of [
        [-0.29, 0.34],
        [0.29, 0.34],
      ]) {
        b.box(dx, y + 0.12 + i * 0.2, z + dz, 0.54, 0.17, 0.54, dark);
        b.box(dx, y + 0.21 + i * 0.2, z + dz, 0.26, 0.02, 0.26, [0.1, 0.1, 0.11]);
      }
    }
  if (load.includes('tools')) {
    b.box(-0.24, y + 0.16, z - 0.2, 0.46, 0.22, 0.28, [0.45, 0.04, 0.02]);
    b.box(-0.24, y + 0.3, z - 0.2, 0.2, 0.05, 0.05, steel);
  }
  if (load.includes('jack')) {
    b.box(0.28, y + 0.1, z - 0.25, 0.28, 0.12, 0.62, [0.04, 0.1, 0.35]);
    b.box(0.28, y + 0.19, z - 0.45, 0.04, 0.04, 0.5, steel);
  }
  if (load.includes('cooler')) {
    b.box(0, y + 0.18, z - 0.52, 0.42, 0.28, 0.26, [0.03, 0.22, 0.42]);
    b.box(0, y + 0.34, z - 0.52, 0.46, 0.06, 0.3, [0.6, 0.6, 0.58]);
  }
  return b.mesh(litMat());
}

// ---- the road signs: a place name for each stretch, in Japanese with English under it
const NAMES = {
  tsuki: [
    ['風町', 'Kazemachi'],
    ['北道', 'Kitamichi'],
    ['白田', 'Shirota'],
    ['杉の里', 'Suginosato'],
    ['霧越', 'Kirigoe'],
    ['熊沢', 'Kumazawa'],
    ['湯の里', 'Yunosato'],
    ['星原', 'Hoshihara'],
    ['青浜', 'Aohama'],
    ['灯台町', 'Todaimachi'],
    ['朝野', 'Asano'],
    ['月見峠', 'Tsukimi Pass'],
  ],
  crow: [
    ['風町', 'Kazemachi'],
    ['小径村', 'Komichi'],
    ['田代', 'Tashiro'],
    ['烏沢', 'Karasuzawa'],
  ],
  hawk: [
    ['風町', 'Kazemachi'],
    ['大橋', 'Ohashi'],
    ['稲原', 'Inahara'],
    ['石垣', 'Ishigaki'],
    ['雲見', 'Kumomi'],
    ['鷹見台', 'Takamidai'],
  ],
  fox: [
    ['風町', 'Kazemachi'],
    ['白浜', 'Shirahama'],
    ['稲原', 'Inahara'],
    ['桜井戸', 'Sakuraido'],
    ['狐塚', 'Kitsunezuka'],
  ],
  rainbow: [
    ['風町', 'Kazemachi'],
    ['新港', 'Shinminato'],
    ['松ヶ浜', 'Matsugahama'],
    ['青田', 'Aota'],
    ['虹ヶ丘', 'Nijigaoka'],
  ],
  cedar: [
    ['風町', 'Kazemachi'],
    ['光野', 'Hikarino'],
    ['稲原', 'Inahara'],
    ['杉宿', 'Sugijuku'],
    ['深山', 'Miyama'],
    ['杉の里', 'Suginosato'],
  ],
  purple: [
    ['風町', 'Kazemachi'],
    ['光野', 'Hikarino'],
    ['稲原', 'Inahara'],
    ['藤坂', 'Fujisaka'],
    ['紫峰', 'Shiho'],
  ],
  west: [
    ['風町', 'Kazemachi'],
    ['中央', 'Chuo'],
    ['潮見', 'Shiomi'],
    ['広田', 'Hirota'],
    ['霧越', 'Kirikoshi'],
    ['西高原', 'Nishikogen'],
  ],
  far: [
    ['風町', 'Kazemachi'],
    ['中央', 'Chuo'],
    ['南浜', 'Minamihama'],
    ['椰子原', 'Yashihara'],
    ['湯の里', 'Yunosato'],
    ['遠丘', 'Tooka'],
  ],
};
// ---- straight from one track to another. Each pair has one road: the part you already know around one track, a long
// run of expressway, then the part you know around the other. Driven the other way it is the very same road, reversed
export const TRACKS = Object.keys(ROUTES);
export const linkId = (a, b) => (TRACKS.indexOf(a) < TRACKS.indexOf(b) ? `${a}~${b}` : `${b}~${a}`);
// the last few stretches before a track, three and a half kilometres or so of them
function tail(id) {
  const z = ROUTES[id].zones;
  let i = z.length,
    n = 0;
  while (i > 0 && n < 3500) n += z[--i][1];
  return { from: i, at: routeLen(id) - n, len: n, zones: z.slice(i), names: NAMES[id].slice(i) };
}
TRACKS.forEach((a, i) =>
  TRACKS.slice(i + 1).forEach((b, j) => {
    const A = tail(a),
      B = tail(b),
      p = VENUES[a].at,
      q = VENUES[b].at,
      mid = Math.round((1500 + Math.hypot(p[0] - q[0], p[1] - q[1]) * 14) / 100) * 100,
      id = `${a}~${b}`,
      // the side roads you know, where they fall on this stretch
      side = [
        ...ROUTES[a].side
          .map(([d, n, k, , o], s) => [routeLen(a) - d, n, k, ROUTES[a].seed + 100 + s, o, d])
          .filter((q) => q[5] > A.at + 150),
        ...ROUTES[b].side
          .map(([d, n, k, , o], s) => [A.len + mid + d - B.at, n, k, ROUTES[b].seed + 100 + s, o, d])
          .filter((q) => q[5] > B.at + 150),
      ].map((q) => q.slice(0, 5));
    ROUTES[id] = {
      seed: 200 + i * 8 + j,
      zones: [...[...A.zones].reverse(), ['freeway', mid], ...B.zones],
      side,
      link: [a, b],
      span: [A.len, mid, B.at],
    };
    NAMES[id] = [...[...A.names].reverse(), ['中央道', 'Chuo Junction'], ...B.names];
  }),
);
export function onward(from, go) {
  return [
    {
      who: '',
      text: 'Which one? It is the same road every time.',
      choices: [
        ...TRACKS.filter((to) => to !== from).map((to) => ({
          text: `${VENUES[to].name}, about ${minutes(linkId(from, to))} min`,
          do: () => go({ step: 23, o: { route: linkId(from, to), from } }),
        })),
        { text: 'Not yet' },
      ],
    },
  ];
}
// which place comes next from d metres out from home, and how far; on the way home the next place is behind you on the way out
export function nextPlace(id, d, back) {
  const len = routeLen(id),
    starts = [];
  let a = 0;
  for (const [, n] of ROUTES[id].zones) {
    starts.push(a);
    a += n;
  }
  const list = NAMES[id]
      .map((name, i) => ({
        name,
        at: back ? len - starts[i] - ROUTES[id].zones[i][1] * 0.5 : starts[i] + ROUTES[id].zones[i][1] * 0.5,
      }))
      .sort((p, q) => p.at - q.at),
    n = list.find((q) => q.at > d + 150);
  return n ? { jp: n.name[0], en: n.name[1], left: n.at - d } : null;
}
const roadSigns = new Map();
export function roadSign(green, rows) {
  const far = (m) => `${m < 950 ? Math.max(100, Math.round(m / 100) * 100) + ' m' : Math.round(m / 1000) + ' km'}`;
  // painted once for each thing a sign can say: every painted picture is kept for repainting
  const key = JSON.stringify([green, rows.map(([jp, en, m]) => [jp, en, far(m)])]);
  if (roadSigns.has(key)) return roadSigns.get(key);
  const sign = canvasTex(512, 256, (x, w, h, k = 1) => {
    x.fillStyle = green ? '#0f5a2c' : '#14508a';
    x.fillRect(0, 0, w, h);
    if (k >= 2) {
      const r = rng((green ? 19 : 43) + rows.length * 13);
      // subtle retro-reflective prismatic sheeting grain
      x.fillStyle = 'rgba(255,255,255,0.035)';
      for (let py = 0; py < h; py += 6) {
        for (let px = py % 12 ? 3 : 0; px < w; px += 6) x.fillRect(px, py, 2, 2);
      }
      // horizontal metal panel joint behind the divider
      x.fillStyle = 'rgba(0,0,0,0.22)';
      x.fillRect(0, 126, w, 2);
      // faint rain streaks running down from the top lip
      for (let i = 0; i < 18; i++) {
        const sx = 12 + r() * (w - 24),
          len = 24 + r() * 75;
        const g = x.createLinearGradient(0, 0, 0, len);
        g.addColorStop(0, `rgba(10,16,12,${0.12 + r() * 0.1})`);
        g.addColorStop(1, 'rgba(10,16,12,0)');
        x.fillStyle = g;
        x.fillRect(sx, 0, 2 + r() * 3, len);
      }
    }
    x.strokeStyle = '#fff';
    x.lineWidth = 6;
    x.strokeRect(9, 9, 494, 238);
    x.fillStyle = '#fff';
    x.fillRect(16, 128, 480, 3);
    rows.forEach(([jp, en, m], i) => {
      const y = 16 + i * 120;
      x.textBaseline = 'alphabetic';
      x.textAlign = 'left';
      x.font = '700 62px "Noto Sans JP", sans-serif';
      x.fillText(jp, 30, y + 64, 300);
      x.font = '600 30px "Noto Sans JP", sans-serif';
      x.fillText(en, 30, y + 100, 320);
      x.textAlign = 'right';
      x.font = '700 50px "Noto Sans JP", sans-serif';
      x.fillText(far(m), 484, y + 80);
    });
    if (k >= 2) {
      // recessed inner shadow along the painted white border
      x.strokeStyle = 'rgba(0,0,0,0.22)';
      x.lineWidth = 1.5;
      x.strokeRect(12.5, 12.5, 487, 231);
    }
  });
  roadSigns.set(key, sign);
  return sign;
}
