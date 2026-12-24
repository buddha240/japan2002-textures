// Things you can buy and carry: the store, the drink machines, the capsule machine. Little pictures drawn small and blown up.
export const GOODS = {
  salmon: ['Salmon rice ball', 110, 'Rice, seaweed and salmon. Really good.'],
  tuna: ['Tuna mayo rice ball', 110, 'Tuna and mayo. You go back for another one.'],
  sando: ['Egg sandwich', 210, 'Super soft bread, no crust.'],
  chicken: ['Fried chicken', 160, 'Hot, salty and crispy.'],
  nikuman: ['Steamed meat bun', 110, 'Soft and steaming hot.'],
  curry: ['Curry bread', 120, 'A fried bun with curry inside.'],
  melon: ['Melon bread', 105, "Sweet, with a crunchy top. It doesn't taste like melon."],
  noodles: ['Cup noodles', 148, 'The store has hot water, so you eat it outside.'],
  pudding: ['Custard pudding', 130, 'Sweet, with caramel on the bottom.'],
  ice: ['Soda ice bar', 63, 'Blue soda flavor. Perfect after a hot day.'],
  chips: ['Seaweed chips', 138, 'Salty seaweed chips.'],
  tea: ['Barley tea', 147, 'Cold barley tea. Kind of toasty.'],
  tape: ['Duct tape', 298, '', 'Holds a bumper on. Use it at the docks when something is dragging.'],
  gloves: ['Work gloves', 198, '', 'Rubber palms. Bolts are easier to feel.'],
  coffee: ['Hot coffee', 120, 'Sweet, hot coffee in a can.', '', 1],
  black: ['Black coffee, cold', 120, 'Cold black coffee.'],
  soda: ['Melon soda', 120, 'Bright green and very sweet.'],
  soup: ['Corn soup', 120, 'Hot corn soup in a can. Surprisingly good.', '', 1],
  lemon: ['Hot lemon', 120, 'Hot, sweet and lemony.', '', 1],
  milk: ['Royal milk tea', 120, 'Sweet milk tea, nice and warm.', '', 1],
  sport: ['Sports drink', 150, 'Tastes better than it sounds.'],
  cola: ['Cola', 120, 'Cold cola. Same as home.'],
  // gifts and souvenirs. Not for eating
  keychain: ['Lucky cat keychain', 380, '', 'One paw up, asking for money.'],
  chime: ['Glass wind chime', 850, '', 'Sounds like August.'],
  sweets: ['Box of matcha sweets', 1200, '', 'Twelve, each in its own wrapper.'],
  fan: ['Paper fan', 600, '', 'Painted with a wave.'],
  daruma: ['Little daruma', 900, '', 'Color in one eye and make a wish.'],
  postcards: ['Postcard set', 300, '', 'Mountains and bullet trains.'],
};
export const SHELF = [
    'salmon',
    'tuna',
    'sando',
    'chicken',
    'nikuman',
    'curry',
    'melon',
    'noodles',
    'pudding',
    'ice',
    'chips',
    'tea',
    'tape',
    'gloves',
  ],
  MACHINE = ['coffee', 'milk', 'lemon', 'soup', 'black', 'soda', 'cola', 'sport'];
export const GIFTS = ['keychain', 'chime', 'sweets', 'fan', 'daruma', 'postcards'];
export const CAPS = [
  ['A tiny coupe', '#2c5a50'],
  ['A tiny taxi', '#c9a227'],
  ['A tiny van', '#d7d7d2'],
  ['A tiny truck with lights', '#b0302a'],
  ['A tiny fish', '#3f7fb5'],
  ['A tiny vending machine', '#c8322c'],
  ['A tiny shrine gate', '#c4482a'],
  ['A tiny squid. Gold', '#e2b52c'],
];
// what each friend is really after, and what comes of it
export const GIFT = {
  Dex: ['coffee', "Hey, thanks! I needed this. Here, take this, it's been sitting in my car."],
  Kenji: ['soup', "Corn soup! That's my favorite. Thanks! Let me fix that dent for you."],
  Mio: [
    'melon',
    "Oh, I love melon bread! Thank you. Here's a tip: when it slides, look where you want to go. Your hands will follow.",
  ],
  Tasha: [
    'chicken',
    "Is that chicken? You're the best! Okay, race tip: don't floor it at the start. Squeeze the gas slowly.",
  ],
  'Mr. Sato': ['pudding', 'お、プリンか。ありがとう。\n"Oh, pudding! Thank you."'],
};
export const MEH = {
  Dex: 'Hey, thanks, man!',
  Kenji: 'For me? Thank you!',
  Mio: 'Thanks! Want to split it?',
  Tasha: "Aw, thanks! You didn't have to.",
  'Mr. Sato': 'ありがとう。\n"Thank you."',
};

// the pictures, on a 32 by 32 grid
const R = (c, col, ...r) => {
    c.fillStyle = col;
    for (const [x, y, w, h] of r) c.fillRect(x, y, w, h);
  },
  P = (c, col, ...p) => {
    c.fillStyle = col;
    c.beginPath();
    p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y));
    c.fill();
  },
  O = (c, col, x, y, a, b = a) => {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y, a, b, 0, 0, 7);
    c.fill();
  };
const can = (a, b, hot) => (c) => {
    R(c, '#c9ced2', [10, 4, 12, 24]);
    R(c, a, [10, 7, 12, 18]);
    R(c, b, [10, 13, 12, 6]);
    R(c, '#ffffff66', [12, 5, 2, 22]);
    R(c, '#00000033', [19, 5, 3, 22]);
    if (hot) R(c, '#c8202a', [10, 25, 12, 2]);
  },
  bottle = (a, b) => (c) => {
    R(c, '#eeeeee', [14, 2, 5, 3]);
    R(c, a, [13, 5, 7, 4], [11, 8, 11, 21]);
    R(c, b, [11, 13, 11, 8]);
    R(c, '#ffffff66', [13, 9, 2, 18]);
  };
const ball = (dot) => (c) => {
  P(c, '#f3f1ea', [16, 4], [28, 26], [4, 26]);
  P(c, '#d9d6cb', [16, 4], [28, 26], [22, 26]);
  R(c, '#1c2620', [11, 17, 10, 10]);
  O(c, dot, 16, 13, 2.4);
};
const DRAW = {
  salmon: ball('#f08050'),
  tuna: ball('#c9a37a'),
  sando: (c) => {
    P(c, '#f6f0e0', [4, 24], [28, 24], [28, 8]);
    P(c, '#f2c63a', [7, 22], [28, 22], [28, 11]);
    P(c, '#fdf9ee', [10, 20], [28, 20], [28, 13]);
    R(c, '#e6ddc4', [4, 24, 24, 2]);
  },
  chicken: (c) => {
    P(c, '#c8322c', [8, 16], [24, 16], [22, 29], [10, 29]);
    O(c, '#b9702a', 13, 13, 5, 6);
    O(c, '#cf8a3a', 19, 11, 5, 6);
    O(c, '#e0a552', 17, 9, 2);
  },
  nikuman: (c) => {
    O(c, '#e9e2d2', 16, 19, 12, 9);
    O(c, '#f7f2e6', 15, 17, 10, 7);
    R(c, '#cfc6b0', [15, 10, 2, 5], [11, 12, 2, 4], [20, 12, 2, 4]);
  },
  curry: (c) => {
    O(c, '#8f4d1c', 16, 18, 13, 8);
    O(c, '#b9682a', 15, 16, 11, 6);
    R(c, '#dba052', [9, 14, 2, 1], [14, 13, 2, 1], [20, 15, 2, 1], [12, 18, 2, 1]);
  },
  melon: (c) => {
    O(c, '#c9983f', 16, 19, 12, 9);
    O(c, '#dfc067', 16, 17, 11, 8);
    c.strokeStyle = '#a97a2a';
    for (let i = -2; i < 3; i++) {
      c.beginPath();
      c.moveTo(16 + i * 5, 10);
      c.lineTo(16 + i * 4, 25);
      c.moveTo(6, 17 + i * 3);
      c.lineTo(26, 17 + i * 3);
      c.stroke();
    }
  },
  noodles: (c) => {
    P(c, '#efe9dc', [6, 8], [26, 8], [23, 29], [9, 29]);
    R(c, '#c8322c', [7, 13, 18, 8]);
    R(c, '#f2c63a', [9, 16, 14, 2]);
    R(c, '#d8d2c4', [5, 6, 22, 3]);
  },
  pudding: (c) => {
    P(c, '#efc95a', [10, 12], [22, 12], [26, 26], [6, 26]);
    P(c, '#7a3a14', [10, 9], [22, 9], [23, 14], [9, 14]);
    O(c, '#d8d8da', 16, 27, 14, 3);
    P(c, '#efc95a', [7, 23], [25, 23], [26, 26], [6, 26]);
  },
  ice: (c) => {
    R(c, '#69b9e6', [10, 3, 12, 19]);
    R(c, '#a7daf3', [11, 4, 3, 16]);
    R(c, '#d9b98a', [14, 22, 4, 8]);
  },
  chips: (c) => {
    P(c, '#2f7a4a', [7, 4], [25, 4], [27, 29], [5, 29]);
    R(c, '#f2e6b0', [9, 11, 14, 6]);
    O(c, '#d9b23a', 16, 22, 5, 3);
  },
  tea: bottle('#a8682a', '#2f6a3a'),
  tape: (c) => {
    O(c, '#8d9196', 16, 16, 12);
    O(c, '#5f6468', 16, 16, 8);
    O(c, '#1b1720', 16, 16, 6);
  },
  gloves: (c) => {
    R(c, '#e9e6dc', [8, 13, 13, 15], [8, 4, 3, 10], [12, 3, 3, 10], [16, 4, 3, 10], [21, 14, 4, 8]);
    R(c, '#c8322c', [8, 26, 13, 3]);
    R(c, '#3f7fb5', [10, 15, 9, 8]);
  },
  coffee: can('#5a3216', '#d9b23a', 1),
  black: can('#1c1c20', '#c9ced2'),
  soda: can('#2f9a57', '#ffffff'),
  soup: can('#e9b52a', '#f7efcf', 1),
  lemon: can('#f0d23a', '#ffffff', 1),
  milk: can('#c9a37a', '#ffffff', 1),
  sport: bottle('#d7e9f5', '#2d62c8'),
  cola: can('#c8202a', '#ffffff'),
  keychain: (c) => {
    O(c, '#d9b23a', 16, 6, 4);
    O(c, '#f7f2e6', 16, 15, 7);
    O(c, '#f7f2e6', 16, 24, 8, 6);
    P(c, '#f7f2e6', [10, 12], [10, 6], [15, 10]);
    P(c, '#f7f2e6', [22, 12], [22, 6], [17, 10]);
    R(c, '#c8322c', [10, 20, 12, 2]);
    R(c, '#1b1720', [13, 14, 2, 2], [18, 14, 2, 2]);
  },
  chime: (c) => {
    R(c, '#8d9196', [15, 2, 2, 7]);
    O(c, '#9fd8ee', 16, 13, 9, 7);
    O(c, '#c8322c', 13, 12, 2);
    R(c, '#8d9196', [15, 20, 2, 3]);
    R(c, '#f7efcf', [13, 22, 6, 9]);
  },
  sweets: (c) => {
    R(c, '#2f6a3a', [4, 9, 24, 17]);
    R(c, '#e9e2d2', [4, 15, 24, 5]);
    R(c, '#c9983f', [14, 9, 4, 17]);
  },
  fan: (c) => {
    P(c, '#f3f1ea', [16, 26], [3, 13], [9, 6], [16, 4], [23, 6], [29, 13]);
    P(c, '#2d62c8', [16, 26], [6, 15], [12, 13], [18, 16], [26, 15]);
    R(c, '#7a4a24', [15, 23, 2, 7]);
  },
  daruma: (c) => {
    O(c, '#c8202a', 16, 18, 12, 11);
    O(c, '#f7efcf', 16, 15, 8, 6);
    R(c, '#1b1720', [11, 13, 3, 3]);
    R(c, '#d9b23a', [13, 22, 6, 4]);
  },
  postcards: (c) => {
    R(c, '#e9e6dc', [5, 7, 22, 15], [7, 11, 22, 15]);
    P(c, '#3f7fb5', [8, 24], [16, 14], [22, 24]);
    O(c, '#c8322c', 24, 15, 2);
  },
};
export const icon = (id) => (c) => DRAW[id]?.(c);
export const capIcon = (i, have) => (c) => {
  O(c, '#2a2530', 16, 17, 13);
  if (!have) {
    R(c, '#6b5a72', [14, 9, 5, 2], [18, 11, 2, 4], [15, 14, 3, 3], [15, 20, 3, 2]);
    return;
  }
  O(c, '#ffffff22', 16, 17, 13);
  const k = CAPS[i][1];
  if (i < 4) {
    R(c, k, [6, 16, 20, 6], [i === 2 || i === 3 ? 7 : 11, 11, i > 1 ? 18 : 10, 6]);
    R(c, '#111', [9, 21, 4, 4], [19, 21, 4, 4]);
    R(c, '#9fd0e8', [12, 13, 4, 3]);
  } else if (i === 4) {
    O(c, k, 15, 17, 9, 5);
    P(c, k, [22, 17], [28, 12], [28, 22]);
    R(c, '#fff', [9, 15, 2, 2]);
  } else if (i === 5) {
    R(c, k, [10, 7, 12, 20]);
    R(c, '#eaf6ff', [12, 9, 8, 9]);
    R(c, '#111', [12, 22, 8, 3]);
  } else if (i === 6) R(c, k, [8, 10, 3, 17], [21, 10, 3, 17], [5, 8, 22, 3], [8, 14, 16, 2]);
  else {
    P(c, k, [16, 5], [23, 14], [9, 14]);
    R(c, k, [11, 13, 10, 8], [10, 21, 2, 6], [14, 21, 2, 7], [18, 21, 2, 7], [21, 21, 2, 6]);
    R(c, '#111', [13, 16, 2, 2], [18, 16, 2, 2]);
  }
};
// used parts, same idea
const PART = {
  diff: (c) => {
    O(c, '#8b8f94', 16, 16, 11);
    O(c, '#5a5e63', 16, 16, 5);
    for (let i = 0; i < 6; i++) O(c, '#2c2f33', 16 + Math.cos(i * 1.047) * 8, 16 + Math.sin(i * 1.047) * 8, 1.5);
  },
  coils: (c) => {
    for (const x of [9, 22]) {
      R(c, '#5a5e63', [x - 1, 2, 3, 28]);
      for (let i = 0; i < 6; i++) R(c, i % 2 ? '#e2b52c' : '#c4941c', [x - 4, 7 + i * 3, 9, 2]);
    }
  },
  pipe: (c) => {
    R(c, '#a9adb2', [2, 13, 12, 5]);
    O(c, '#c9ced2', 20, 16, 9, 6);
    O(c, '#1b1720', 27, 16, 2, 5);
  },
  twin: (c) => {
    for (const y of [10, 22]) {
      R(c, '#a9adb2', [2, y - 1, 10, 3]);
      O(c, '#b4b8bd', 19, y, 8, 4.5);
      O(c, '#1b1720', 26, y, 1.5, 3);
    }
  },
  titan: (c) => {
    R(c, '#a9adb2', [2, 14, 10, 4]);
    O(c, '#b9bcc4', 18, 16, 9, 6);
    R(c, '#8a5a9a', [23, 11, 2, 10]);
    R(c, '#4a62b8', [25, 11, 3, 10]);
    O(c, '#1b1720', 28, 16, 1.6, 4.5);
  },
  open: (c) => {
    P(c, '#b4b8bd', [1, 24], [22, 13], [24, 18], [3, 29]);
    O(c, '#1b1720', 24, 15, 3, 4);
    R(c, '#c8322c', [27, 9, 4, 1], [28, 14, 4, 1], [27, 20, 4, 1]);
  },
  seat: (c) => {
    P(c, '#8a1f24', [11, 3], [21, 3], [24, 18], [8, 18]);
    R(c, '#6b161a', [7, 18, 18, 8]);
    R(c, '#1b1720', [13, 6, 2, 2], [18, 6, 2, 2]);
  },
  wheel: (c) => {
    O(c, '#26262a', 16, 16, 13);
    O(c, '#4a4450', 16, 16, 9);
    R(c, '#26262a', [5, 14, 22, 4], [14, 16, 4, 11]);
    O(c, '#c8322c', 16, 16, 3);
  },
  brake: (c) => {
    P(c, '#c8322c', [14, 3], [19, 3], [20, 24], [13, 24]);
    R(c, '#8b8f94', [8, 23, 17, 5]);
    O(c, '#2c2f33', 23, 21, 3);
  },
  arms: (c) => {
    R(c, '#3f7fb5', [4, 9, 24, 4], [4, 20, 24, 4]);
    for (const x of [5, 27]) {
      O(c, '#8b8f94', x, 11, 3);
      O(c, '#8b8f94', x, 22, 3);
    }
  },
  cooler: (c) => {
    R(c, '#9a9ea3', [3, 9, 26, 14]);
    R(c, '#6b6f74', ...Array.from({ length: 8 }, (_, i) => [5 + i * 3, 10, 1, 12]));
    R(c, '#7d8186', [1, 11, 3, 6], [28, 15, 3, 6]);
  },
  turbo: (c) => {
    O(c, '#8b8f94', 14, 17, 11);
    O(c, '#5a5e63', 14, 17, 6);
    O(c, '#c9ced2', 14, 17, 3);
    R(c, '#7a4a2a', [20, 4, 8, 11]);
  },
  brace: (c) => {
    R(c, '#c9ced2', [5, 14, 22, 4]);
    O(c, '#5a5e63', 6, 17, 5);
    O(c, '#5a5e63', 26, 17, 5);
  },
  deep: (c) => {
    O(c, '#1b1b1e', 16, 16, 14);
    O(c, '#d3d6d9', 16, 16, 11);
    O(c, '#3a3a40', 16, 16, 8);
    for (let i = 0; i < 5; i++) O(c, '#d3d6d9', 16 + Math.cos(i * 1.257) * 5, 16 + Math.sin(i * 1.257) * 5, 2);
  },
  wing: (c) => {
    P(c, '#d8d8d4', [2, 10], [30, 7], [30, 12], [2, 15]);
    R(c, '#5a5e63', [8, 13, 2, 11], [22, 11, 2, 12]);
  },
};
export const partIcon = (id) => (c) => PART[id]?.(c);
