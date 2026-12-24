// Places to eat and drink in the big city, and the garages under it. Every name is made up.
// Each shop: where its lot is (x, z, a), what hangs outside, and what is on the counter.
const food = (at, x, z, a, name, jp, noren, extra) => ({
  kind: 'food',
  at,
  x,
  z,
  a,
  name,
  names: [jp, name.toUpperCase()],
  noren,
  ...extra,
});
const RED = [0.4, 0.03, 0.02],
  NAVY = [0.03, 0.05, 0.2],
  GREEN = [0.03, 0.16, 0.07],
  WHITE = [0.6, 0.57, 0.5],
  BROWN = [0.18, 0.09, 0.03];
export const EATS = [
  food('eatMaruya', -272, -12, 0, 'Teppan Maruya', '鉄板 まるや', RED, {
    kit: 'teppan',
    board: '焼きそば',
    hello: 'Sit, sit. The iron is hot. You picked a good night for noodles.',
    regular: 'Ask for the egg on top. He likes being asked.',
    menu: [
      ['Yakisoba', 'yakisoba', 450, 'Noodles off the iron, sauce still spitting.'],
      ['Yakisoba with egg', 'yakisobaEgg', 550, 'A fried egg on top, yolk going everywhere.'],
      ['Okonomiyaki', 'okonomi', 600, 'Cut in squares with the little spatula.'],
      ['Ginger ale', 'soda', 200, 'Ginger ale with a lemon slice.'],
    ],
  }),
  food('eatTatsu', -120.5, -170.6, 2.046, 'Yakisoba Tatsu', '焼きそば たつ', NAVY, {
    kit: 'teppan',
    board: 'ソース焼そば',
    hello: 'いらっしゃい。 One size. It is the big one.',
    regular: 'I have been coming eleven years. He has not learned my name.',
    menu: [
      ['Sauce yakisoba', 'yakisoba', 400, 'Plain and perfect, red ginger on the side.'],
      ['Salt yakisoba', 'shio', 450, 'Lemon, salt, a lot of cabbage.'],
      ['Oolong tea', 'tea', 200, 'Cold oolong. The ice clicks.'],
    ],
  }),
  food('eatRyu', 131.4, 196.1, -0.556, 'Ramen Ryuya', 'らーめん 龍や', RED, {
    kit: 'pots',
    board: 'らーめん',
    hello: 'Shoulders off the counter, bowl coming through.',
    regular: 'Miso. Do not think about it. Miso.',
    menu: [
      ['Shoyu ramen', 'ramen', 550, 'Clear soup, soft egg, the steam all over your face.'],
      ['Miso ramen', 'miso', 650, 'Thick and sweet and much too hot.'],
      ['Gyoza, five', 'gyoza', 300, 'Crisp on one side, soft on the other.'],
    ],
  }),
  food('eatKumo', -288.1, -332.5, -0.253, 'Ramen Kumo', '中華そば くも', WHITE, {
    kit: 'pots',
    board: '中華そば',
    hello: 'Quiet tonight. More pork for you, then.',
    regular: 'After one in the morning there is a queue. Do not tell people.',
    menu: [
      ['Salt ramen', 'ramen', 500, 'Light soup, thin noodles, gone in minutes.'],
      ['Extra pork ramen', 'miso', 750, 'You cannot see the noodles for the pork.'],
      ['Rice ball', 'riceball', 120, 'Salted, still warm from the hand.'],
    ],
  }),
  food('eatTori', 348.1, -66.5, -2.089, 'Yakitori Torimasa', '焼鳥 とりまさ', RED, {
    kit: 'grill',
    board: '焼鳥',
    hello: 'Salt or sauce? Say salt. I am joking, say what you like.',
    regular: 'The smoke gets in your jacket. My wife knows where I was.',
    menu: [
      ['Yakitori, three sticks', 'yakitori', 350, 'Salt, a little charred. Gone too fast.'],
      ['Rice ball, grilled', 'riceball', 180, 'Soy sauce, crunchy outside.'],
      ['Edamame', 'edamame', 180, 'A bowl of beans and a bowl for the shells.'],
      ['Highball', 'highball', 450, 'Whisky and fizz in a big mug. No driving after this.', 1],
    ],
  }),
  food('eatAka', 366.7, -239.3, 2.092, 'Izakaya Akatsuki', '居酒屋 あかつき', BROWN, {
    kit: 'grill',
    board: '居酒屋',
    hello: 'Welcome in! Shoes stay on, we are not fancy.',
    regular: 'Order the fried chicken. Then order it again.',
    menu: [
      ['Fried chicken', 'karaage', 420, 'Lemon squeezed over. Everyone argues about the lemon.'],
      ['Draft beer', 'beer', 500, 'Cold, with a proper head on it. The car stays put tonight.', 1],
      ['Yakitori, three sticks', 'yakitori', 350, 'Sweet sauce, sticky fingers.'],
      ['Ginger ale', 'soda', 200, 'Very fizzy.'],
    ],
  }),
  food('eatCurry', 324, 187.1, -1.319, 'Curry Hinode', 'カレー 日の出', [0.7, 0.4, 0.02], {
    kit: 'pots',
    board: 'カレー',
    hello: 'How hot? Three is hot. Five is a mistake.',
    regular: 'I tried five once. We do not talk about it.',
    menu: [
      ['Pork cutlet curry', 'curry', 650, 'Crunchy cutlet, thick brown curry, pickles.'],
      ['Plain curry', 'curry', 450, 'A mound of rice and a lake of curry.'],
      ['Oolong tea', 'tea', 200, 'You needed that.'],
    ],
  }),
  food('eatGyoza', -12, 370, -Math.PI / 2, 'Gyoza Hokushin', 'ぎょうざ 北辰亭', RED, {
    kit: 'pans',
    board: '餃子',
    hello: 'Five or ten? Ten. You look like ten.',
    regular: 'Vinegar and pepper, no soy. Try it once.',
    menu: [
      ['Gyoza, ten', 'gyoza', 450, 'A crisp skirt holding them all together.'],
      ['Fried rice', 'curry', 500, 'Out of the wok in about a minute.'],
      ['Ginger ale', 'soda', 200, 'Very fizzy.'],
    ],
  }),
  food('eatNiku', -375.9, 170.3, 1.973, 'Yakiniku Gyuta', '焼肉 牛太', BROWN, {
    kit: 'grill',
    board: '焼肉',
    hello: 'You cook, I bring. That is the deal.',
    regular: 'Turn it once. Only once. People cannot help themselves.',
    menu: [
      ['Short rib plate', 'karubi', 900, 'It hisses on the grill and you eat it too soon.'],
      ['Tongue with salt', 'karubi', 800, 'Lemon and green onion. Better than it sounds.'],
      ['Rice ball', 'riceball', 150, 'Something to put under all that meat.'],
      ['Oolong tea', 'tea', 200, 'Cold in a tall glass.'],
    ],
  }),
  food('eatUdon', -12, -512, -Math.PI / 2, 'Udon Shirakawa', 'うどん 白川', NAVY, {
    kit: 'pots',
    board: '手打うどん',
    hello: 'I made these this afternoon. Chew them properly.',
    regular: 'Slurp it. He gets worried if you are quiet.',
    menu: [
      ['Plain udon', 'udon', 350, 'Thick white noodles in clear broth.'],
      ['Tempura udon', 'tempura', 550, 'A prawn sticking out of the bowl.'],
      ['Rice ball', 'riceball', 120, 'Plum inside. Sour.'],
    ],
  }),
  food('eatKissa', 12, 544, Math.PI / 2, 'Cafe Komorebi', '純喫茶 こもれび', GREEN, {
    kit: 'coffee',
    board: '珈琲',
    hello: 'Take your time. The last customer took until spring.',
    regular: 'They still have the old table game in the back. I am winning.',
    menu: [
      ['Blend coffee', 'coffee', 350, 'Small cup, very strong, a tiny jug of cream.'],
      ['Melon soda with ice cream', 'soda', 450, 'Bright green, a cherry on top somewhere.'],
      ['Thick toast', 'toast', 300, 'Butter melting into the squares.'],
      ['Napolitan spaghetti', 'napolitan', 600, 'Ketchup red, on a hot iron plate.'],
    ],
  }),
];
const bar = (at, x, z, a, name, jp) => ({ kind: 'bar', at, x, z, a, name, names: ['酒場 ' + jp, name.toUpperCase()] });
export const BARS = [
  bar('barKoi', -12, -278, -Math.PI / 2, 'Bar Koi', '鯉'),
  bar('barTsuki', 207.2, 349.8, -0.464, 'Bar Mikazuki', '三日月'),
  bar('barShio', 199.1, -432.4, -2.69, 'Bar Shiosai', '潮騒'),
];
const garage = (at, x, z, a, name, jp, extra) => ({
  kind: 'garage',
  at,
  x,
  z,
  a,
  name,
  names: [jp, 'PARKING B1'],
  ...extra,
});
export const GARAGES = [
  garage('cgSakura', -104.1, 211.8, 0.491, 'the Sakura Building garage', 'さくらビル', {
    n: 1,
    stripe: [0.8, 0.25, 0.35],
    line: 'My aunt has an office upstairs. She thinks I park here to visit.',
  }),
  garage('cgMinami', 149.6, -244.3, 1.802, 'the South Exit garage', '南口駐車場', {
    n: 2,
    stripe: [0.1, 0.5, 0.8],
    line: 'Cheapest one by the station. That is the whole review.',
  }),
  garage('cgTaiyo', -415.3, -129.2, -2.968, 'the Taiyo Plaza garage', '太陽プラザ', {
    n: 3,
    stripe: [0.9, 0.55, 0.02],
    line: 'The plaza closed at eight. Nobody told the garage.',
  }),
  garage('cgKita', -239.9, 376, 2.709, 'the North Tower garage', '北タワー', {
    n: 4,
    stripe: [0.1, 0.6, 0.3],
    line: 'Smooth floor down here. You did not hear it from me.',
  }),
  garage('cgMidori', 526, 12, Math.PI, 'the Midori Hall garage', 'みどり会館', {
    n: 5,
    stripe: [0.55, 0.3, 0.8],
    line: 'Far end of the avenue. Quiet. That is why we like it.',
  }),
];

// the room behind a shop's curtain. h: the helpers that build rooms (hang.js)
export function eatRoom(e, h) {
  const { pub, stool, sign, lantern, C, say, sitAtBar } = h;
  return {
    title: [e.names[0], e.name],
    indoor: 1,
    door: { step: 25, label: 'Back to the street' },
    room: [3.6, 3.0],
    car: null,
    start: [0, 1.9, 0],
    amb: [0.07, 0.052, 0.043],
    build(k) {
      const q = k.q,
        wood = [0.2, 0.11, 0.05];
      pub(k, e.kit === 'coffee' ? [0.11, 0.055, 0.03] : wood);
      // the counter, and the kitchen along the back wall with its lit hatch
      q.box(
        0,
        0.52,
        -1.15,
        4.4,
        1.04,
        0.45,
        e.noren.map((c) => c * 0.5),
      );
      q.box(0, 1.08, -1.15, 4.55, 0.07, 0.6, [0.3, 0.17, 0.07]);
      q.box(0, 0.45, -2.55, 4.4, 0.9, 0.7, [0.22, 0.23, 0.25]);
      q.box(0, 1.7, -2.93, 3.6, 0.85, 0.04, [0.32, 0.2, 0.1], 0.12);
      kitchen(q, e.kit, C);
      for (let i = 0; i < 6; i++) q.box(-1.5 + i * 0.6, 2.15, -1.3, 0.55, 0.42, 0.02, e.noren, 0.12);
      for (const x of [-1.8, -0.9, 0, 0.9, 1.8]) stool(k, x, -0.55, C.red);
      k.solid(-2.2, 2.2, -1.5, -0.3);
      sign(k, e.board, e.name.toUpperCase(), 0, 2.56, -2.93, 2.2, 0.55, 0, '#f1ead8', '#7a1408', 'brush');
      e.menu.forEach(([name, , price], i) =>
        sign(
          k,
          `¥${price}`,
          name.toUpperCase(),
          -3.53,
          1.95 - i * 0.34,
          -0.4,
          1.3,
          0.3,
          Math.PI / 2,
          '#f1ead8',
          '#1d2a44',
        ),
      );
      for (const x of [-3.0, 3.0]) lantern(k, x, 2.1, -1.6);
      k.L.push({ p: [0, 2.2, -1.8], c: [0.45, 0.3, 0.17], r: 3 });
      k.man(9, 0.7, -1.82, Math.PI, 'stand', 'The cook', () => say('The cook', e.hello));
      k.man(5, -1.8, -0.55, 0.3, 'can', 'Regular', () => say('Regular', e.regular));
      k.spot(0, -0.1, 'Sit at the counter', () => sitAtBar(0, -0.55, 'What will it be?', e.menu), 1.7);
    },
  };
}
function kitchen(q, kit, C) {
  const z = -2.5;
  if (kit === 'teppan') {
    q.box(-0.4, 0.94, z, 2.6, 0.06, 0.65, [0.07, 0.07, 0.08]);
    for (let i = 0; i < 40; i++)
      q.box(
        -1.5 + (i % 10) * 0.09 + (i % 3) * 0.02,
        0.99 + (i % 4) * 0.012,
        z - 0.15 + ((i * 7) % 11) * 0.025,
        0.14,
        0.012,
        0.012,
        [0.5, 0.25, 0.05],
        0.2,
      );
    for (const x of [-0.1, 0.45]) q.box(x, 0.99, z, 0.4, 0.05, 0.4, [0.35, 0.13, 0.03], 0.15);
  } else if (kit === 'grill') {
    q.box(-0.2, 0.96, z, 2.4, 0.12, 0.4, [0.08, 0.06, 0.05]);
    q.box(-0.2, 1.03, z, 2.3, 0.02, 0.3, [0.9, 0.24, 0.03], 1.2);
    for (let i = 0; i < 14; i++) {
      q.box(-1.25 + i * 0.16, 1.08, z, 0.015, 0.012, 0.44, [0.6, 0.45, 0.2]);
      q.box(-1.25 + i * 0.16, 1.1, z, 0.05, 0.04, 0.2, [0.4, 0.17, 0.04], 0.1);
    }
  } else if (kit === 'coffee') {
    for (let i = 0; i < 4; i++) {
      const x = -1.3 + i * 0.5;
      q.box(x, 0.98, z, 0.16, 0.15, 0.16, [0.2, 0.08, 0.02], 0.2);
      q.box(x, 1.13, z, 0.04, 0.16, 0.04, C.steel);
      q.box(x, 1.26, z, 0.14, 0.12, 0.14, [0.5, 0.6, 0.7], 0.25);
    }
    q.box(1.4, 1.1, z, 0.55, 0.4, 0.4, [0.3, 0.02, 0.02], 0.1);
  } else {
    for (const x of [-1.3, -0.5, 0.3]) {
      q.box(x, 1.08, z, 0.55, kit === 'pans' ? 0.1 : 0.38, 0.5, C.steel);
      q.box(x, kit === 'pans' ? 1.14 : 1.28, z, 0.46, 0.02, 0.42, [0.55, 0.42, 0.18], 0.25);
      q.box(x, 0.91, z + 0.36, 0.3, 0.05, 0.02, [1, 0.35, 0.05], 1.4);
    }
  }
  for (let i = 0; i < 5; i++) q.box(0.95 + i * 0.22, 0.96, z, 0.17, 0.11, 0.17, [0.7, 0.68, 0.62]);
}

// what arrives on the counter. add(geometry, colour, height, options, x, z), cyl(top, bottom, height, colour, y, x, z)
export function dish(id, THREE, add, cyl) {
  const plate = (r = 0.11) => cyl(r, r * 0.75, 0.015, [0.55, 0.55, 0.52], 0.008);
  const bowl = (soup) => {
    cyl(0.095, 0.055, 0.075, [0.28, 0.04, 0.03], 0.038);
    cyl(0.085, 0.085, 0.006, soup, 0.077);
  };
  const ball = (r, c, x, y, z, sy = 1) => add(new THREE.SphereGeometry(r, 10, 8), c, y, {}, x, z).scale.set(1, sy, 1);
  const noodles = (c, y, n = 7) => {
    for (let i = 0; i < n; i++) {
      const m = add(
        new THREE.TorusGeometry(0.02 + (i % 3) * 0.012, 0.004, 5, 14),
        c,
        y + i * 0.002,
        {},
        Math.sin(i * 2.4) * 0.035,
        Math.cos(i * 2.4) * 0.035,
      );
      m.rotation.x = Math.PI / 2;
    }
  };
  if (id === 'yakisoba' || id === 'yakisobaEgg' || id === 'shio' || id === 'napolitan') {
    plate();
    const c = id === 'shio' ? [0.75, 0.62, 0.28] : id === 'napolitan' ? [0.75, 0.12, 0.02] : [0.42, 0.2, 0.03];
    noodles(c, 0.022);
    noodles(c, 0.034, 5);
    ball(0.014, [0.7, 0.03, 0.04], 0.07, 0.028, 0.02);
    ball(0.012, [0.15, 0.4, 0.05], -0.03, 0.045, 0.01, 0.5);
    if (id === 'yakisobaEgg') {
      ball(0.042, [0.9, 0.88, 0.8], 0, 0.047, 0, 0.2);
      ball(0.018, [0.95, 0.55, 0.02], 0, 0.057, 0, 0.6);
    }
  } else if (id === 'okonomi') {
    plate();
    cyl(0.085, 0.09, 0.03, [0.5, 0.26, 0.06], 0.03);
    cyl(0.065, 0.065, 0.004, [0.16, 0.05, 0.02], 0.047);
    for (let i = -2; i <= 2; i++)
      add(new THREE.BoxGeometry(0.006, 0.004, 0.11), [0.9, 0.85, 0.65], 0.051, {}, i * 0.022, 0);
  } else if (id === 'ramen' || id === 'miso' || id === 'udon' || id === 'tempura') {
    bowl(id === 'miso' ? [0.55, 0.28, 0.05] : [0.6, 0.4, 0.1]);
    if (id === 'udon' || id === 'tempura') noodles([0.85, 0.83, 0.75], 0.08);
    else {
      noodles([0.85, 0.65, 0.2], 0.079, 4);
      ball(0.022, [0.9, 0.88, 0.8], 0.04, 0.085, 0, 0.5);
      ball(0.01, [0.95, 0.55, 0.02], 0.04, 0.095, 0);
      cyl(0.03, 0.03, 0.008, [0.45, 0.18, 0.1], 0.084, -0.035, 0.02);
      add(new THREE.BoxGeometry(0.06, 0.07, 0.004), [0.01, 0.04, 0.02], 0.105, {}, 0, -0.075);
    }
    if (id === 'tempura') {
      const t = add(new THREE.CylinderGeometry(0.012, 0.022, 0.15, 8), [0.85, 0.55, 0.1], 0.11, {}, 0.02, 0);
      t.rotation.z = 1.1;
    }
  } else if (id === 'gyoza') {
    plate();
    for (let i = 0; i < 5; i++) ball(0.022, [0.82, 0.68, 0.36], -0.066 + i * 0.033, 0.03, 0, 0.7);
  } else if (id === 'curry') {
    plate();
    ball(0.05, [0.9, 0.9, 0.85], -0.038, 0.022, 0, 0.6);
    cyl(0.05, 0.055, 0.014, [0.28, 0.12, 0.01], 0.022, 0.045);
    ball(0.01, [0.7, 0.03, 0.04], 0.02, 0.03, 0.065);
  } else if (id === 'karubi') {
    cyl(0.12, 0.1, 0.035, [0.06, 0.06, 0.07], 0.018);
    cyl(0.095, 0.095, 0.004, [0.7, 0.18, 0.02], 0.037);
    for (let i = 0; i < 4; i++)
      add(new THREE.BoxGeometry(0.032, 0.012, 0.09), [0.36, 0.08, 0.04], 0.048, {}, -0.058 + i * 0.038, 0);
  } else if (id === 'karaage') {
    plate();
    for (let i = 0; i < 5; i++)
      ball(
        0.028,
        [0.55, 0.27, 0.04],
        Math.sin(i * 2.5) * 0.045,
        0.036 + (i === 4) * 0.028,
        Math.cos(i * 2.5) * 0.045,
        0.8,
      );
    ball(0.018, [0.9, 0.8, 0.05], 0.085, 0.025, 0.02, 0.6);
  } else if (id === 'riceball') {
    plate(0.08);
    const m = add(new THREE.CylinderGeometry(0.052, 0.052, 0.04, 3), [0.9, 0.9, 0.85], 0.045, {}, 0, 0);
    m.rotation.x = -Math.PI / 2;
    add(new THREE.BoxGeometry(0.04, 0.035, 0.046), [0.01, 0.04, 0.02], 0.033, {}, 0, 0);
  } else if (id === 'toast') {
    plate();
    add(new THREE.BoxGeometry(0.11, 0.045, 0.11), [0.7, 0.45, 0.12], 0.038, {}, 0, 0);
    add(new THREE.BoxGeometry(0.035, 0.012, 0.035), [0.95, 0.82, 0.25], 0.066, {}, 0, 0);
  } else if (id === 'coffee') {
    plate(0.075);
    cyl(0.038, 0.03, 0.05, [0.7, 0.7, 0.68], 0.04);
    cyl(0.032, 0.032, 0.004, [0.08, 0.03, 0.01], 0.066);
  } else return false;
  return true;
}

// karaoke bars, loud with people who have had a few
const kara = (at, x, z, a, name, jp) => ({
  kind: 'food',
  at,
  x,
  z,
  a,
  name,
  names: [jp, name.toUpperCase()],
  noren: [0.22, 0.04, 0.3],
});
export const KARAOKE = [
  kara('karaHibiki', -39.5, -137, 0.344, 'Karaoke Hibiki', 'カラオケ ひびき'),
  kara('karaYume', 326.9, 111.5, -2.71, 'Snack Yume', 'スナック 夢'),
  kara('karaDon', -203.1, 341.4, -0.452, 'Karaoke Donguri', 'カラオケ どんぐり'),
];
// extra hotels, so nobody is ever far from a bed
const hotel = (at, x, z, a, name, jp) => ({ kind: 'hotel', at, x, z, a, name, names: [jp, name.toUpperCase()] });
export const HOTELS = [
  hotel('hotelTsuru', 251, 329.1, -0.384, 'Hotel Tsuru', 'ホテル鶴'),
  hotel('hotelNagi', 229, -370.9, -0.444, 'Hotel Nagi', 'ホテル凪'),
  hotel('hotelKaede', -308.4, 136.2, -2.816, 'Hotel Kaede', 'ホテル楓'),
];

// what has a kick in it: the last number marks it, and after one the car stays where it is
export const BOOZE = [
  ['Draft beer', 'beer', 500, 'Cold, with a proper head on it. The car stays put tonight.', 1],
  ['Sake, warm', 'sake', 450, 'Poured for you, because that is the rule. No driving now.', 1],
];
export function karaokeRoom(k, h) {
  const { say, order, C } = h;
  const drunk = (who, x, z, face, pose, name, ...lines) => {
    k.man(who, x, z, face, pose, name, () => say(name, ...lines));
    // a necktie round the head: the sign of a good night
    k.q.box(x, 1.66, z, 0.27, 0.05, 0.27, C.red, 0.15);
    k.q.box(x + 0.15, 1.56, z, 0.03, 0.2, 0.06, C.red, 0.15);
  };
  drunk(
    2,
    -1.7,
    1.6,
    2.2,
    'can',
    'Salaryman',
    'I am not drunk. The floor is drunk.',
    'Sing with me. I only know the middle part.',
  );
  drunk(
    7,
    1.7,
    -2.0,
    -2.7,
    'peace',
    'His boss',
    'Tomorrow none of this happened.',
    'You are a very good friend. What was your name?',
  );
  k.man(12, 2.3, 2.2, -2.4, 'wave', 'Mama-san', () =>
    say('Mama-san', 'No keys leave with a drink in you. I know every taxi in town.'),
  );
  k.spot(
    -0.6,
    2.2,
    'Order a drink',
    () =>
      order('What will it be?', [
        ...BOOZE,
        ['Oolong tea', 'tea', 200, 'Cold oolong. You can still drive on this one.'],
        ['Edamame', 'edamame', 180, 'Somebody else eats most of them.'],
      ]),
    1.6,
  );
}
