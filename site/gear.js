// Second Gear: used parts, every one with a tag on it. Well organised, and different every day.
import { THREE, uni, Batch, litMat, canvasTex, signMat, rng } from './common.js';
import { board, picker } from './land.js';
import { named, makePerson, extra } from './people.js';
import { walk, face } from './walk.js';
import { PARTS, GARAGE, PIPES, exhaust } from './parts.js';
import { partIcon } from './goods.js';
import { yen } from './save.js';
import { story } from './story.js';

const X = 13,
  Z = 9,
  H = 3.9;
const DEPT = {
  wheels: ['Wheels', 'ホイール', ['deep']],
  ride: ['Suspension', '足回り', ['coils', 'arms', 'brace']],
  pipes: ['Exhausts', 'マフラー', ['pipe', 'twin', 'titan', 'open']],
  power: ['Engine and drivetrain', 'エンジン', ['cooler', 'turbo', 'diff', 'brake']],
  inside: ['Interior', '内装', ['seat', 'wheel']],
  body: ['Body', '外装', ['wing']],
};
const JUNK = {
  pipes: [
    ['Exhaust for a scooter', 'Louder than your car.'],
    ['Just the tip', 'Burnt blue at the end. It would look good on a shelf.'],
    ['Silencer for a truck', 'As long as you are. It has a name painted on it.'],
  ],
  wheels: [
    ['One very good wheel', 'Only one. Somebody somewhere has the other three.'],
    ['Steel wheels with snow tires', 'For a van. The tires are from another decade.'],
    ['Center cap, gold', 'It fits nothing you know of.'],
  ],
  ride: [
    ['Springs, cut', 'Somebody used a saw. You can see where they changed their mind.'],
    ['Shocks for a small truck', 'They were red once.'],
  ],
  power: [
    ['Air filter, cone', 'It makes the noise. It does not make the power.'],
    ['Box of spark plugs', 'Forty of them. Nobody can say if they work.'],
  ],
  inside: [
    ['Curtain set', 'For the back of a wagon. Purple, with gold fringe.'],
    ['Shift knob, clear with a flower', 'A real flower, inside. You think about it for a while.'],
    ['Tape deck', 'There is still a tape in it.'],
    ['MiniDisc, no label', 'It was still inside a double-DIN player. They sell it separately.'],
  ],
  body: [
    ['Left door, no window', 'Dark red. Whoever needs this really needs it.'],
    ['Bumper for a van', 'White, mostly.'],
    ['Sticker sheet, half used', 'All the good ones are gone.'],
  ],
};
const OTHER = [
  'Nippo Alt',
  'Corvane saloon',
  'Mazuri RZ-7',
  'Skyway 32',
  'Rondo roadster',
  'a light truck',
  'an Estoril',
];
let G, b, t, cur, L, pick, walls, tash, clerk, dog, others, hand, out, stock, flags;
const S = () => G.save;

// what's on the shelves tonight: some days there's something for your car, some days there isn't
function deal() {
  const s = S(),
    key = `${s.night}.${s.ride}`;
  if (s.stock?.key === key) return s.stock;
  const r = rng(s.night * 97 + (s.ride || 's0').charCodeAt(0) * 13 + 5),
    o = { key, sold: [] };
  for (const d in DEPT) {
    o[d] = [];
    for (const id of DEPT[d][2]) {
      const mine = r() < (d === 'pipes' ? 0.72 : s.night === 1 ? 0.62 : 0.44),
        g = 'ABC'[Math.floor(r() * 3)],
        price = Math.round((PARTS[id].price * { A: 1.0, B: 0.8, C: 0.58 }[g]) / 100) * 100;
      if (mine || r() < 0.6) o[d].push({ id, g, price, car: mine ? 0 : 1 + Math.floor(r() * OTHER.length) });
    }
    const J = JUNK[d];
    J.forEach((q, i) => {
      if (d === 'inside' && i === 3 ? !s.discs.includes('md') : r() < 0.62)
        o[d].push({ junk: i, price: d === 'inside' && i === 3 ? 500 : 100 * (3 + Math.floor(r() * 30)) });
    });
    if (!o[d].length) o[d].push({ junk: 0, price: 900 });
  }
  s.stock = o;
  G.store();
  return o;
}
const room = () => (GARAGE[S().ride]?.haul ? 5 : 2),
  name = (q) => PARTS[q.id].name;
function browse(d) {
  const s = S(),
    o = deal();
  G.shop({
    title: DEPT[d][0],
    sub: `You're here in the ${GARAGE[s.ride].name}. Room for ${Math.max(0, room() - s.trunk.length)} more ${room() - s.trunk.length === 1 ? 'thing' : 'things'} to carry back.`,
    items: () =>
      o[d].map((q, i) => {
        const sold = o.sold.includes(d + i);
        if (q.junk != null) {
          const [n, x] = JUNK[d][q.junk];
          return {
            name: n,
            price: q.price,
            tag: sold ? 'Yours' : null,
            small: '',
            note: x,
            off: sold,
            why: 'You already bought it.',
            draw: junk,
            act: () => {
              if (s.cash < q.price) return `You have ${yen(s.cash)}.`;
              if (d === 'inside' && q.junk === 3) {
                s.cash -= q.price;
                s.discs.push('md');
                o.sold.push(d + i);
                G.store();
                G.audio?.coin();
                return 'A MiniDisc, blue, no name. It says NIGHT 3 in pencil. It is on your radio now.';
              }
              s.cash -= q.price;
              o.sold.push(d + i);
              G.store();
              G.audio?.coin();
              return 'You buy it. You could not explain it to anybody, but you buy it.';
            },
          };
        }
        const has = s.parts.includes(q.id) || s.trunk.includes(q.id),
          full = s.trunk.length >= room();
        return {
          name: name(q),
          price: q.price,
          tag: sold ? 'Sold to you' : null,
          small: q.car ? `Fits ${OTHER[q.car - 1]}` : `Fits yours. Grade ${q.g}`,
          note: PARTS[q.id].short,
          draw: partIcon(q.id),
          off: sold || !!q.car || has || full || s.cash < q.price,
          why: q.car
            ? "It doesn't fit your car."
            : has
              ? 'You have one of these already.'
              : full
                ? 'No more room in the car.'
                : null,
          act: () => {
            s.cash -= q.price;
            s.trunk.push(q.id);
            o.sold.push(d + i);
            G.store();
            G.audio?.coin();
            G.catchItem('gear');
            return `Yours. Kenji can help you fit it back at the shop.`;
          },
        };
      }),
  });
}
const junk = (c) => {
  c.fillStyle = '#8a6a42';
  c.fillRect(5, 11, 22, 16);
  c.fillStyle = '#a5824f';
  c.beginPath();
  c.moveTo(5, 11);
  c.lineTo(9, 6);
  c.lineTo(31, 6);
  c.lineTo(27, 11);
  c.fill();
  c.fillStyle = '#6e5230';
  c.fillRect(27, 11, 4, 14);
  c.fillStyle = '#d9d2bf';
  c.fillRect(9, 16, 9, 6);
};
function sell() {
  const s = S();
  G.shop({
    title: 'Sell something',
    sub: 'They pay about a third. They are nice about it.',
    items: () =>
      s.trunk.map((id, i) => ({
        name: PARTS[id].name,
        tag: '+' + yen(Math.round(PARTS[id].price / 300) * 100),
        small: 'In your car',
        draw: partIcon(id),
        act: () => {
          s.trunk.splice(i, 1);
          s.cash += Math.round(PARTS[id].price / 300) * 100;
          G.store();
          G.audio?.coin();
          return 'He writes a tag, ties it on, and puts it on the shelf in front of you.';
        },
      })),
  });
}
const talk = (who, ...x) => x.map((text) => ({ who, text }));
function counter() {
  const s = S();
  face(G, b, clerk.x, clerk.z, 0, 0.2);
  G.talk(
    [
      {
        who: 'Staff',
        text: 'いらっしゃい。\n"Welcome."',
        choices: [
          {
            text: 'Anything for my car today?',
            then: (() => {
              const o = deal(),
                f = Object.keys(DEPT).filter((d) =>
                  o[d].some((q, i) => q.id && !q.car && !o.sold.includes(d + i) && !s.parts.includes(q.id)),
                );
              return talk(
                'Staff',
                f.length
                  ? `Yes! Take a look at: ${f.map((d) => DEPT[d][0].toLowerCase()).join(', ')}.`
                  : '今日はないなあ。\n"Not today, sorry. We get new stuff every day, though."',
              );
            })(),
          },
          ...(s.trunk.length
            ? [
                {
                  text: 'I want to sell something',
                  do: () => {
                    later = sell;
                  },
                },
              ]
            : []),
          { text: "What's the dog called?", then: talk('Staff', 'セカンド。\n"Her name is Second."') },
          { text: 'Just looking' },
        ],
      },
    ],
    () => {
      const f = later;
      later = null;
      f?.();
    },
  );
}
let later = null;
// somebody will always start one up for you
function listen() {
  const now = exhaust(S().parts);
  G.talk([
    {
      who: 'Staff',
      text: '聞いてみる?\n"Do you want to hear one?"',
      choices: [
        ...PIPES.map((id) => ({
          text: PARTS[id].name,
          do: () => {
            rev = { t: 0, id };
            again = 1;
          },
        })),
        {
          text: now ? 'Mine, the one I have' : 'The one on my car',
          do: () => {
            rev = { t: 0, id: now };
            again = 1;
          },
        },
        { text: "That's enough" },
      ],
    },
  ]);
}
let rev = null,
  again = 0;

export const gear = {
  id: 'gear',
  view: [0, 190, -110, 110, 0, -3],
  backdrop: true,
  world: new THREE.Scene(),
  inner: new THREE.Scene(),
  closing: false,
  done: false,
  free: true,
  arrows: true,
  leftStick: true,
  noLean: true,
  quick: 1.4,
  build(g) {
    G = g;
    const w = this.world,
      q = new Batch(),
      r = rng(808),
      steel = [0.24, 0.25, 0.26],
      pal = [
        [0.5, 0.08, 0.06],
        [0.07, 0.2, 0.5],
        [0.55, 0.42, 0.05],
        [0.1, 0.1, 0.11],
        [0.55, 0.55, 0.53],
        [0.08, 0.36, 0.2],
      ];
    L = [];
    walls = [
      [-X - 1, X + 1, -Z - 1, -Z + 0.1],
      [-X - 1, -X + 0.1, -Z, Z],
      [X - 0.1, X + 1, -Z, Z],
      [-X, -1.6, Z - 0.1, Z + 1],
      [1.6, X, Z - 0.1, Z + 1],
      [-1.6, 1.6, Z + 0.7, Z + 1.5],
    ];
    const M = new THREE.Matrix4(),
      cyl = (x, y, z, r0, h, col, rx = 0, rz = 0, n = 14) =>
        q.add(
          new THREE.CylinderGeometry(r0, r0, h, n),
          M.makeRotationFromEuler(new THREE.Euler(rx, 0, rz))
            .setPosition(x, y, z)
            .clone(),
          col,
        ),
      sign = (tex, x, y, z, a, h, ry, p = 1.1) => {
        for (const back of [0, Math.PI]) {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(a, h), signMat(tex, p));
          m.position.set(x, y, z);
          m.rotation.y = ry + back;
          w.add(m);
        }
      };
    // floor, walls, lights
    q.quad([-X, 0, Z], [X, 0, Z], [X, 0, -Z], [-X, 0, -Z], [0.3, 0.31, 0.31], 0.06);
    for (let x = -X; x < X; x += 1.2) q.box(x, 0.004, 0, 0.02, 0.004, 2 * Z, [0.22, 0.23, 0.23]);
    for (let z = -Z; z < Z; z += 1.2) q.box(0, 0.004, z, 2 * X, 0.004, 0.02, [0.22, 0.23, 0.23]);
    q.quad([-X, H, -Z], [X, H, -Z], [X, H, Z], [-X, H, Z], [0.34, 0.34, 0.33], 0.1);
    q.box(0, H / 2, -Z - 0.1, 2 * X, H, 0.2, [0.4, 0.4, 0.38]);
    q.box(-X - 0.1, H / 2, 0, 0.2, H, 2 * Z, [0.4, 0.4, 0.38]);
    q.box(X + 0.1, H / 2, 0, 0.2, H, 2 * Z, [0.4, 0.4, 0.38]);
    for (const [x0, x1] of [
      [-X, -1.7],
      [1.7, X],
    ]) {
      q.box((x0 + x1) / 2, 0.4, Z + 0.1, x1 - x0, 0.8, 0.2, [0.5, 0.36, 0.04]);
      q.box((x0 + x1) / 2, 3.3, Z + 0.1, x1 - x0, 1.2, 0.2, [0.4, 0.4, 0.38]);
      for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 4) q.box(x, 1.8, Z + 0.1, 0.1, 2, 0.16, steel);
    }
    q.box(0, 3.2, Z + 0.1, 3.4, 1.4, 0.2, [0.4, 0.4, 0.38]);
    q.box(0, 0.02, Z - 0.9, 2.6, 0.03, 1.4, [0.1, 0.1, 0.11]);
    for (const x of [-1.6, 1.6]) q.box(x, 1.25, Z + 0.1, 0.12, 2.5, 0.2, steel);
    q.box(0, 0.5, Z + 9, 60, 12, 0.2, [0.02, 0.025, 0.04]);
    q.box(0, -0.02, Z + 4.6, 60, 0.04, 9, [0.06, 0.06, 0.065]);
    for (const x of [-9, -3, 3, 9])
      for (const z of [-6, -1, 4]) {
        q.box(x, H - 0.06, z, 2.6, 0.07, 0.22, [0.92, 1, 0.97], 4.5);
        if (z !== -1 || Math.abs(x) > 4) L.push({ p: [x, H - 0.4, z], c: [1.15, 1.24, 1.18], r: 4.2 });
      }
    // handwritten price cards, a drawing pin's width off whatever they belong to
    const cards = [];
    const tag = (x, y, z, red, face = 0, k = 1) =>
      cards.push([x, y, z, face, red ? 12 + Math.floor(r() * 4) : Math.floor(r() * 12), k]);
    const wheel = (x, y, z, k) => {
      const R = 0.3 + (k % 3) * 0.015,
        face = [
          [0.55, 0.55, 0.57],
          [0.5, 0.38, 0.06],
          [0.62, 0.62, 0.6],
          [0.07, 0.07, 0.075],
          [0.36, 0.04, 0.04],
        ][k % 5],
        P = (u, v, o) => [x + u, y + v, z + o];
      cyl(x, y, z, R, 0.2, [0.022, 0.022, 0.024], Math.PI / 2);
      const oo = 0.105;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 6.283,
          e = ((i + 1) / 16) * 6.283;
        q.quad(
          P(Math.cos(a) * R * 0.76, Math.sin(a) * R * 0.76, oo),
          P(Math.cos(e) * R * 0.76, Math.sin(e) * R * 0.76, oo),
          P(Math.cos(e) * R * 0.62, Math.sin(e) * R * 0.62, oo - 0.02),
          P(Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62, oo - 0.02),
          face,
          0.08,
        );
      }
      const sp = [5, 6, 3, 8, 5][k % 5];
      for (let i = 0; i < sp; i++) {
        const a = (i / sp) * 6.283 + 0.2,
          wd = sp === 3 ? 0.34 : 0.16;
        q.quad(
          P(Math.cos(a - wd) * R * 0.2, Math.sin(a - wd) * R * 0.2, oo),
          P(Math.cos(a - wd * 0.5) * R * 0.68, Math.sin(a - wd * 0.5) * R * 0.68, oo),
          P(Math.cos(a + wd * 0.5) * R * 0.68, Math.sin(a + wd * 0.5) * R * 0.68, oo),
          P(Math.cos(a + wd) * R * 0.2, Math.sin(a + wd) * R * 0.2, oo),
          face,
          0.08,
        );
      }
      q.quad(
        P(-0.07, -0.07, oo + 0.004),
        P(0.07, -0.07, oo + 0.004),
        P(0.07, 0.07, oo + 0.004),
        P(-0.07, 0.07, oo + 0.004),
        face.map((v) => v * 0.7),
        0.05,
      );
      tag(x + 0.15, y - R * 0.72, z + 0.135, k % 6 === 0);
    };
    // wheels: the whole back wall, four rows, all facing you
    for (const y of [0.42, 1.14, 1.86, 2.58]) {
      q.box(-6.4, y - 0.36, -Z + 0.55, 12.4, 0.05, 0.6, steel);
      for (let i = 0; i < 17; i++) if (r() < 0.95) wheel(-12.2 + i * 0.72, y, -Z + 0.55, Math.floor(r() * 30));
    }
    for (let x = -12.6; x < 0; x += 3.1) q.box(x, 1.45, -Z + 0.2, 0.06, 2.9, 0.06, steel);
    walls.push([-X, 0, -Z, -Z + 0.95]);
    sign(board('ホイール', 'WHEELS', '#e8c33a', '#1d1b20', 640, 150), -6.4, 3.42, -Z + 0.25, 4.0, 0.86, 0, 1.0);
    // bodywork hung on the right of it: bumpers, doors, wings, all the way up
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 4; j++) {
        const x = 1.9 + i * 2.2,
          y = 0.42 + j * 0.68,
          c = [
            [0.42, 0.42, 0.41],
            [0.35, 0.03, 0.04],
            [0.04, 0.07, 0.22],
            [0.03, 0.03, 0.032],
            [0.4, 0.3, 0.03],
            [0.05, 0.16, 0.09],
          ][Math.floor(r() * 6)];
        if ((i * 3 + j) % 7 === 3) {
          q.box(x, y, -Z + 0.4, 1.6, 0.05, 0.34, c);
          for (const e of [-0.5, 0.5]) q.box(x + e, y - 0.16, -Z + 0.35, 0.05, 0.3, 0.2, c);
        } else {
          q.box(x, y, -Z + 0.42, 1.55, 0.32, 0.24, c);
          q.box(x, y - 0.08, -Z + 0.55, 0.9, 0.13, 0.02, [0.02, 0.02, 0.022]);
          for (const e of [-1, 1]) {
            q.quad(
              [x + e * 0.78, y - 0.16, -Z + 0.54],
              [x + e * 0.92, y - 0.16, -Z + 0.2],
              [x + e * 0.92, y + 0.16, -Z + 0.2],
              [x + e * 0.78, y + 0.16, -Z + 0.54],
              c,
            );
            q.box(x + e * 0.6, y + 0.03, -Z + 0.55, 0.2, 0.09, 0.02, [0.5, 0.25, 0.04]);
          }
        }
        tag(x + 0.45, y - 0.2, -Z + 0.6, j === 1);
      }
    walls.push([0.7, X, -Z, -Z + 0.8]);
    sign(board('外装', 'BODY', '#e8c33a', '#1d1b20', 640, 150), 6.5, 3.42, -Z + 0.25, 4.0, 0.86, 0, 1.0);
    // the aisles: shelves you can just see over, everything lined up and labelled
    const shelf = (x0, x1, z, fill, top = 1.62) => {
      for (const y of [0.12, 0.62, 1.12, 1.62])
        if (y <= top) q.box((x0 + x1) / 2, y, z, x1 - x0, 0.04, 1.0, [0.45, 0.46, 0.45]);
      for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 4)
        for (const e of [-0.48, 0.48]) q.box(x, top / 2 + 0.1, z + e, 0.05, top + 0.2, 0.05, steel);
      walls.push([x0, x1, z - 0.55, z + 0.55]);
      for (const y of [0.14, 0.64, 1.14, 1.64])
        if (y <= top + 0.03)
          for (const e of [-1, 1])
            for (let x = x0 + 0.25; x < x1 - 0.2;) {
              const u = fill(x, y, z + e * 0.24, e);
              x += u;
              tag(x - u * 0.55, y - 0.005, z + e * 0.525, r() < 0.14, e < 0 ? Math.PI : 0);
            }
    };
    const box = (x, y, z, k = 1) => {
      const c = [
          [0.36, 0.26, 0.15],
          [0.5, 0.48, 0.42],
          [0.5, 0.06, 0.05],
          [0.06, 0.14, 0.34],
          [0.52, 0.4, 0.06],
        ][Math.floor(r() * 5)],
        a = 0.26 + r() * 0.12,
        h = (0.16 + r() * 0.16) * k;
      q.box(x, y + h / 2 + 0.01, z, a, h, 0.36, c);
      q.box(x, y + h * 0.55, z + 0.185 * Math.sign(z), 0.16, 0.05, 0.005, [0.6, 0.6, 0.56]);
      return a + 0.06;
    };
    const coil = (x, y, z) => {
      cyl(x, y + 0.22, z, 0.05, 0.42, [0.08, 0.08, 0.09]);
      const c = pal[Math.floor(r() * 3)];
      for (let i = 0; i < 5; i++) cyl(x, y + 0.11 + i * 0.065, z, 0.08, 0.026, c, 0, 0, 10);
      return 0.24;
    };
    shelf(-11, -2.8, -4.7, (x, y, z) =>
      y > 1.5 ? box(x, y, z) : y > 0.5 ? coil(x, y, z) : (cyl(x, y + 0.2, z, 0.16, 0.3, [0.18, 0.18, 0.19]), 0.38),
    );
    shelf(-11, -2.8, -1.95, (x, y, z) => {
      if (y > 1.5) return box(x, y, z);
      if (y > 1) {
        q.beam([x - 0.05, y + 0.09, z], [x + 0.42, y + 0.09, z], 0.05, pal[Math.floor(r() * 3)]);
        cyl(x - 0.08, y + 0.09, z, 0.06, 0.08, steel, 1.57);
        q.beam([x - 0.05, y + 0.22, z], [x + 0.42, y + 0.22, z], 0.045, pal[1]);
        return 0.6;
      }
      if (y > 0.5) {
        cyl(x, y + 0.15, z, 0.14, 0.05, [0.4, 0.4, 0.42], 1.57);
        cyl(x, y + 0.15, z + 0.03, 0.06, 0.06, [0.12, 0.12, 0.12], 1.57);
        return 0.33;
      }
      return box(x, y, z, 1.3);
    });
    // double-DIN head units, lit up so you can see that they work
    shelf(-11, -2.8, 0.8, (x, y, z, e) => {
      if (y > 1) {
        q.box(x + 0.05, y + 0.11, z, 0.26, 0.17, 0.3, [0.05, 0.05, 0.055]);
        q.box(
          x + 0.05,
          y + 0.145,
          z + e * 0.153,
          0.18,
          0.045,
          0.006,
          [
            [0.2, 0.9, 0.5],
            [0.95, 0.45, 0.1],
            [0.25, 0.55, 1],
          ][Math.floor(r() * 3)],
          0.9,
        );
        q.box(x + 0.05, y + 0.075, z + e * 0.153, 0.2, 0.025, 0.006, [0.3, 0.3, 0.3]);
        return 0.34;
      }
      if (y > 0.5) {
        const c = pal[Math.floor(r() * 6)];
        q.box(x + 0.04, y + 0.13, z, 0.28, 0.24, 0.4, c);
        q.box(x + 0.04, y + 0.13, z + e * 0.205, 0.18, 0.1, 0.01, [0.6, 0.6, 0.56]);
        return 0.36;
      }
      return box(x, y, z, 1.2);
    });
    const turbo = (x, y, z) => {
      cyl(x, y + 0.17, z, 0.15, 0.14, [0.42, 0.42, 0.44], 1.57);
      cyl(x, y + 0.17, z + 0.08, 0.06, 0.1, [0.1, 0.1, 0.1], 1.57);
      cyl(x + 0.16, y + 0.17, z - 0.06, 0.12, 0.12, [0.24, 0.14, 0.09], 1.57);
      return 0.46;
    };
    shelf(2.8, 11, -4.7, (x, y, z) => {
      if (y > 1.5) return box(x, y, z);
      if (y > 1) return turbo(x, y, z);
      if (y > 0.5) {
        q.box(x + 0.25, y + 0.18, z, 0.62, 0.3, 0.11, [0.42, 0.43, 0.44]);
        for (let i = 0; i < 7; i++) q.box(x + i * 0.085, y + 0.18, z + 0.06, 0.012, 0.27, 0.01, [0.2, 0.2, 0.21]);
        return 0.7;
      }
      q.box(x + 0.1, y + 0.2, z, 0.34, 0.36, 0.38, [0.16, 0.15, 0.14]);
      cyl(x + 0.1, y + 0.2, z + 0.2, 0.09, 0.04, [0.4, 0.4, 0.42], 1.57);
      return 0.5;
    });
    // EXHAUSTS, the best thing in the shop. A canister, its tip, and enough pipe to see where it goes
    const TINT = [
        [0.55, 0.55, 0.57],
        [0.46, 0.46, 0.48],
        [0.6, 0.6, 0.58],
        [0.36, 0.37, 0.4],
      ],
      can = (x, y, z, e, kind, k = 1) => {
        const c = TINT[kind % 4],
          R = [0.115, 0.085, 0.1, 0.13][kind % 4] * k,
          n = 16;
        if (kind % 4 === 1)
          for (const d of [-0.1, 0.1]) {
            cyl(x + d, y, z, R * 0.86, 0.5, c, 1.571, 0, n);
            cyl(x + d, y, z + e * 0.29, R * 0.6, 0.1, [0.62, 0.62, 0.64], 1.571, 0, n);
            cyl(x + d, y, z + e * 0.342, R * 0.5, 0.004, [0.012, 0.012, 0.013], 1.571, 0, n);
          }
        else {
          cyl(x, y, z, R, 0.52, c, 1.571, 0, n);
          for (const d of [-0.24, 0.24])
            cyl(
              x,
              y,
              z + d,
              R * 1.04,
              0.03,
              c.map((v) => v * 0.6),
              1.571,
              0,
              n,
            );
          cyl(
            x,
            y,
            z + e * 0.32,
            R * (kind % 4 === 3 ? 0.92 : 0.7),
            0.16,
            kind % 4 === 2 ? [0.22, 0.24, 0.52] : [0.62, 0.62, 0.64],
            1.571,
            0,
            n,
          );
          if (kind % 4 === 2) cyl(x, y, z + e * 0.27, R * 0.71, 0.05, [0.42, 0.26, 0.4], 1.571, 0, n);
          cyl(x, y, z + e * 0.402, R * (kind % 4 === 3 ? 0.8 : 0.58), 0.004, [0.012, 0.012, 0.013], 1.571, 0, n);
          q.box(
            x + R * 0.72,
            y + R * 0.72,
            z - e * 0.05,
            0.02,
            0.05,
            0.12,
            [
              [0.55, 0.05, 0.05],
              [0.05, 0.12, 0.45],
              [0.5, 0.4, 0.05],
            ][kind % 3],
            0.15,
          );
        }
        q.beam(
          [x, y, z - e * 0.26],
          [x + 0.08, y + 0.03, z - e * 0.95],
          0.055 * k,
          c.map((v) => v * 0.8),
        );
      };
    // a frame of them you walk around, mouths out on both sides
    for (const y of [0.34, 0.8, 1.26, 1.72]) {
      q.box(6.9, y - 0.17, 0.8, 8.2, 0.03, 0.5, [0.34, 0.35, 0.36]);
      for (let i = 0; i < 14; i++)
        for (const e of [-1, 1])
          if (r() < 0.93) {
            const x = 3.15 + i * 0.575,
              k = Math.floor(r() * 12);
            can(x, y, 0.8 + e * 0.36, e, k, 0.95);
            tag(x + 0.14, y - 0.17, 0.8 + e * 0.74, r() < 0.2, e < 0 ? Math.PI : 0);
          }
    }
    for (let x = 2.8; x <= 11.01; x += 8.2 / 4)
      for (const e of [-0.24, 0.24]) q.box(x, 1.02, 0.8 + e, 0.05, 2.04, 0.05, [0.5, 0.06, 0.05]);
    q.box(6.9, 2.05, 0.8, 8.3, 0.06, 0.6, [0.5, 0.06, 0.05]);
    walls.push([2.8, 11, 0.05, 1.55]);
    // the engine shelf's twin carries the long pipes, and more of them hang all the way down the middle, big ends toward the door
    shelf(2.8, 11, -1.95, (x, y, z, e) => {
      if (y > 1.5) {
        can(x + 0.1, y + 0.12, z - e * 0.1, e, Math.floor(r() * 12), 0.8);
        return 0.42;
      }
      if (y > 1) {
        cyl(x + 0.45, y + 0.1, z, 0.04, 1.0, [0.5, 0.5, 0.52], 0, 1.571);
        cyl(x + 0.5, y + 0.1, z, 0.09, 0.4, [0.44, 0.44, 0.46], 0, 1.571);
        cyl(x + 0.45, y + 0.26, z - e * 0.05, 0.04, 1.0, [0.46, 0.4, 0.42], 0, 1.571);
        return 1.1;
      }
      if (y > 0.5) {
        for (let i = 0; i < 4; i++)
          q.beam([x + i * 0.09, y + 0.06, z + 0.1], [x + 0.14 + i * 0.02, y + 0.3, z - 0.06], 0.045, [0.42, 0.3, 0.2]);
        q.box(x + 0.14, y + 0.05, z + 0.1, 0.4, 0.04, 0.08, [0.4, 0.4, 0.42]);
        return 0.55;
      }
      return box(x, y, z, 1.3);
    });
    for (const z of [3.4, 0.4, -2.6, -5.6]) {
      for (const d of [-0.5, 0.2]) q.box(0, 3.28, z + d, 5.0, 0.04, 0.04, [0.5, 0.06, 0.05]);
      for (const x of [-2.4, 2.4]) q.beam([x, 3.28, z - 0.1], [x, H, z - 0.1], 0.02, steel);
      for (let i = 0; i < 8; i++) {
        const x = -2.2 + i * 0.63;
        can(x, 2.98 + (i % 2) * 0.03, z, 1, i * 5 + Math.floor(z * 3 + 40), 1.25);
        q.beam([x, 3.05, z + 0.2], [x, 3.28, z + 0.2], 0.012, steel);
        q.beam([x, 3.05, z - 0.5], [x, 3.28, z - 0.5], 0.012, steel);
        tag(x + 0.02, 2.76, z + 0.42, i % 4 === 1, 0, 1.25);
      }
    }
    // steering wheels on a pegboard, three rows; seats in two rows, one on a rack over the other
    q.box(-X + 0.12, 1.75, -0.5, 0.06, 2.7, 9.0, [0.34, 0.26, 0.17]);
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 3; j++) {
        const z = -4.5 + i,
          y = 2.75 - j * 0.68,
          c = [
            [0.04, 0.04, 0.042],
            [0.24, 0.12, 0.05],
            [0.32, 0.03, 0.03],
            [0.05, 0.09, 0.26],
          ][(i * 2 + j) % 4];
        q.add(
          new THREE.TorusGeometry(0.19, 0.021, 7, 22),
          M.makeRotationY(Math.PI / 2)
            .setPosition(-X + 0.26, y, z)
            .clone(),
          c,
        );
        for (const a of [0.3, 2.84, 4.71])
          q.beam(
            [-X + 0.26, y, z],
            [-X + 0.26, y + Math.sin(a) * 0.18, z + Math.cos(a) * 0.18],
            0.03,
            [0.45, 0.45, 0.46],
          );
        q.box(-X + 0.29, y, z, 0.03, 0.07, 0.07, [0.5, 0.4, 0.06]);
        tag(-X + 0.2, y - 0.28, z + 0.14, 0, Math.PI / 2);
      }
    for (const [rowY, n] of [
      [0, 5],
      [1.55, 5],
    ])
      for (let i = 0; i < n; i++) {
        const x = -11.7,
          z = 4.2 + i * 0.95,
          y = rowY,
          c = pal[Math.floor(r() * 6)];
        q.box(x, y + 0.42, z, 0.5, 0.2, 0.52, c);
        q.quad(
          [x - 0.22, y + 0.45, z - 0.25],
          [x - 0.22, y + 0.45, z + 0.25],
          [x - 0.42, y + 1.25, z + 0.19],
          [x - 0.42, y + 1.25, z - 0.19],
          c,
        );
        q.quad(
          [x - 0.34, y + 0.45, z + 0.25],
          [x - 0.34, y + 0.45, z - 0.25],
          [x - 0.54, y + 1.25, z - 0.19],
          [x - 0.54, y + 1.25, z + 0.19],
          c.map((v) => v * 0.6),
        );
        for (const e of [-1, 1])
          q.quad(
            [x - 0.22, y + 0.45, z + e * 0.25],
            [x - 0.05, y + 0.62, z + e * 0.3],
            [x - 0.3, y + 1.1, z + e * 0.26],
            [x - 0.42, y + 1.25, z + e * 0.19],
            c,
          );
        q.box(x - 0.31, y + 0.95, z, 0.03, 0.12, 0.2, [0.55, 0.55, 0.52]);
        tag(x + 0.27, y + 0.42, z, i === 2, Math.PI / 2);
        q.box(x, y + 0.24, z, 0.4, 0.16, 0.4, steel);
      }
    q.box(-11.8, 1.62, 6.1, 0.9, 0.05, 4.9, [0.45, 0.46, 0.45]);
    for (const z of [3.65, 6.1, 8.55]) for (const x of [-11.38, -12.2]) q.box(x, 1.5, z, 0.06, 3.0, 0.06, steel);
    walls.push([-X, -11.1, 3.4, 8.7]);
    for (const [a, b2, x, z] of [
      ['足回り', 'SUSPENSION', -6.9, -4.7],
      ['ブレーキ', 'BRAKES, ARMS', -6.9, -1.95],
      ['オーディオ', 'AUDIO, INTERIOR', -6.9, 0.8],
      ['エンジン', 'ENGINE', 6.9, -4.7],
    ]) {
      sign(board(a, b2, '#ffffff', '#b3201c', 640, 150, 'heavy'), x, 2.75, z, 3.0, 0.7, 0);
      for (const d of [-1.3, 1.3]) q.beam([x + d, 3.1, z], [x + d, H, z], 0.02, steel);
    }
    sign(board('マフラー', 'EXHAUSTS', '#e8c33a', '#b3201c', 900, 200, 'heavy'), 6.9, 2.72, 0.8, 4.6, 1.02, 0, 1.25);
    for (const d of [-2, 2]) q.beam([6.9 + d, 3.2, 0.8], [6.9 + d, H, 0.8], 0.02, steel);
    // tyres, everywhere there was room for tyres
    const tyre = (x, z, n) => {
      for (let j = 0; j < n; j++) {
        cyl(x + (r() - 0.5) * 0.03, 0.12 + j * 0.21, z, 0.33, 0.19, [0.026, 0.026, 0.028]);
        cyl(x, 0.217 + j * 0.21, z, 0.19, 0.006, [0.008, 0.008, 0.009]);
      }
      tag(x - 0.34, 0.75, z, r() < 0.3, -Math.PI / 2);
    };
    for (let i = 0; i < 9; i++) tyre(12.45, -7.4 + i * 0.74, 6 + ((i * 5) % 4));
    walls.push([12.0, X, -8, -1.0]);
    for (let i = 0; i < 6; i++) tyre(4.0 + i * 0.72, 8.45, 3 + (i % 3));
    walls.push([3.6, 8.0, 8.05, Z]);
    for (let i = 0; i < 5; i++) tyre(-9.6 + i * 0.72, 8.45, 5 - (i % 2));
    walls.push([-10, -6.3, 8.05, Z]);
    // flags, a poster or two, arrows on the floor
    const flag = (txt, bg) =>
      canvasTex(96, 384, (c, W, h, _tk = 1) => {
        c.fillStyle = bg;
        c.fillRect(0, 0, W, h);
        c.fillStyle = '#fff';
        c.font = '400 60px "Dela Gothic One","Noto Sans JP",sans-serif';
        c.textAlign = 'center';
        [...txt].forEach((s, i) => c.fillText(s, W / 2, 78 + i * 76));

        if (_tk >= 2) {
          c.save();
          c.globalCompositeOperation = 'source-atop'; // never paint where the picture is see-through
          c.strokeStyle = 'rgba(255,255,255,0.22)';
          c.lineWidth = 2;
          c.strokeRect(2, 2, W - 4, h - 4);
          c.strokeStyle = 'rgba(0,0,0,0.28)';
          c.lineWidth = 1.5;
          c.strokeRect(5, 5, W - 10, h - 10);
          c.fillStyle = 'rgba(255,255,255,0.35)';
          for (const [_rx, _ry] of [
            [10, 10],
            [W - 13, 10],
            [10, h - 13],
            [W - 13, h - 13],
          ]) {
            c.fillRect(_rx, _ry, 3, 3);
          }
          const _g = c.createLinearGradient(0, 0, 0, h);
          _g.addColorStop(0, 'rgba(255,255,255,0.07)');
          _g.addColorStop(0.5, 'rgba(0,0,0,0)');
          _g.addColorStop(1, 'rgba(0,0,0,0.14)');
          c.fillStyle = _g;
          c.fillRect(0, 0, W, h);
          c.restore();
        }
      });
    [
      ['本日特価', '#b3201c', -2.2, 2.4],
      ['掘り出し', '#1f4fa8', 2.2, 2.4],
      ['中古部品', '#d18a12', 2.2, 8.2],
      ['大歓迎', '#17703f', -2.2, 8.2],
    ].forEach(([s, c, x, z]) => {
      sign(flag(s, c), x, 1.55, z, 0.42, 1.68, 0, 0.8);
      q.box(x - 0.23, 1.25, z, 0.025, 2.5, 0.025, [0.6, 0.6, 0.6]);
      q.box(x, 0.03, z, 0.34, 0.06, 0.34, [0.1, 0.1, 0.1]);
    });
    for (let i = 0; i < 5; i++) {
      const z = 5.4 - i * 2.4;
      q.tri([-0.3, 0.012, z + 0.3], [0.3, 0.012, z + 0.3], [0, 0.012, z - 0.25], [0.55, 0.42, 0.05]);
    }
    // the counter, with a glass case of the good head units and the small things
    q.box(8.2, 0.55, 5.2, 5.4, 1.1, 0.8, [0.5, 0.36, 0.04]);
    q.box(8.2, 1.12, 5.2, 5.6, 0.06, 0.95, [0.12, 0.12, 0.13]);
    q.box(9.6, 1.32, 5.2, 0.42, 0.34, 0.4, [0.5, 0.5, 0.48]);
    q.box(6.4, 1.2, 5.1, 0.3, 0.12, 0.22, [0.5, 0.07, 0.05]);
    walls.push([5.4, 11, 4.4, 5.75]);
    for (const y of [0.32, 0.66]) {
      q.box(7.6, y, 4.62, 3.8, 0.02, 0.36, [0.5, 0.54, 0.56], 0.12);
      for (let i = 0; i < 9; i++) {
        const x = 5.95 + i * 0.41;
        if (y > 0.5) {
          q.box(x, y + 0.1, 4.62, 0.27, 0.17, 0.2, [0.05, 0.05, 0.055]);
          q.box(
            x,
            y + 0.13,
            4.515,
            0.2,
            0.05,
            0.006,
            [
              [0.2, 0.9, 0.5],
              [0.95, 0.45, 0.1],
              [0.25, 0.55, 1],
            ][i % 3],
            1.2,
          );
        } else {
          cyl(x, y + 0.07, 4.62, 0.035, 0.07, pal[i % 6]);
          cyl(x, y + 0.12, 4.62, 0.05, 0.05, pal[i % 6]);
        }
        tag(x, y - 0.045, 4.42, i === 3, Math.PI, 0.7);
      }
    }
    for (const x of [5.7, 7.6, 9.5]) q.box(x, 0.55, 4.43, 0.03, 1.06, 0.03, [0.6, 0.6, 0.62]);
    q.box(7.6, 1.06, 4.6, 3.84, 0.03, 0.4, [0.6, 0.62, 0.64]);
    for (let i = 0; i < 6; i++) {
      const y = 0.5 + (i % 3) * 0.62,
        z = 5.2 + (i > 2 ? 1.3 : 0);
      q.box(12.6, y, z, 0.5, 0.04, 1.2, steel);
      for (let j = 0; j < 4; j++) {
        q.box(12.6, y + 0.16, z - 0.45 + j * 0.3, 0.34, 0.26, 0.24, pal[Math.floor(r() * 6)]);
      }
      tag(12.33, y - 0.02, z, 0, -Math.PI / 2);
    }
    walls.push([12.2, X, 4.4, 7.2]);
    sign(board('お買取り', 'WE BUY PARTS', '#b3201c', '#ffffff', 640, 150, 'heavy'), 8.2, 2.85, 5.3, 3.4, 0.8, 0);
    sign(
      board('セカンドギア', 'SECOND GEAR', '#e8c33a', '#1d1b20', 900, 200, 'heavy'),
      0,
      3.2,
      Z - 0.05,
      4.4,
      0.98,
      Math.PI,
      1.0,
    );
    {
      const T = canvasTex(1024, 512, (c) => {
          c.textAlign = 'center';
          for (let i = 0; i < 16; i++) {
            const x = (i % 4) * 256,
              y = (i >> 2) * 128,
              red = i > 11;
            c.fillStyle = red ? '#ffd84a' : i % 5 === 2 ? '#ffe3ea' : '#fbf6e6';
            c.fillRect(x, y, 256, 128);
            c.strokeStyle = red ? '#c8202a' : '#8a8478';
            c.lineWidth = red ? 12 : 5;
            c.strokeRect(x + 5, y + 5, 246, 118);
            c.fillStyle = red ? '#c8202a' : ['#22252e', '#1c3f94', '#22252e'][i % 3];
            c.save();
            c.translate(x + 128, y + 80);
            c.rotate((r() - 0.5) * 0.09);
            c.font = '600 82px Caveat,cursive';
            c.fillText(
              `¥${[500, 800, 1500, 2900, 3800, 4500, 6000, 7800, 9800, 12000, 15000, 24000, 980, 1980, 2980, 4980][i].toLocaleString('en-US')}`,
              0,
              8,
            );
            c.restore();
            c.strokeStyle = c.fillStyle;
            c.lineWidth = 4;
            c.beginPath();
            c.moveTo(x + 40, y + 104);
            c.lineTo(x + 206, y + 100 + (i % 3) * 3);
            c.stroke();
          }
        }),
        p = [],
        uv = [];
      for (const [x, y, z, f, i, k] of cards) {
        const a = 0.098 * k,
          h = 0.052 * k,
          cs = Math.cos(f),
          sn = Math.sin(f),
          P = (u, v) => [x + u * cs, y + v, z - u * sn],
          U = (i % 4) / 4,
          V = 1 - ((i >> 2) + 1) / 4;
        for (const [u, v, s, w2] of [
          [-a, -h, 0, 0],
          [a, -h, 1, 0],
          [a, h, 1, 1],
          [-a, -h, 0, 0],
          [a, h, 1, 1],
          [-a, h, 0, 1],
        ]) {
          p.push(...P(u, v));
          uv.push(U + s / 4, V + w2 / 4);
        }
      }
      const g2 = new THREE.BufferGeometry();
      g2.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g2.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      const m = new THREE.Mesh(g2, signMat(T, 0.85));
      m.material.side = THREE.DoubleSide;
      m.frustumCulled = false;
      w.add(m);
    }
    // the dog
    {
      const d = new Batch(),
        tan = [0.46, 0.25, 0.09],
        wh = [0.55, 0.52, 0.46],
        el = (x, y, z, a, h, c2, col) =>
          d.add(new THREE.SphereGeometry(1, 12, 9), M.makeScale(a, h, c2).setPosition(x, y, z).clone(), col);
      el(0, 0.17, 0, 0.19, 0.16, 0.34, tan);
      el(0, 0.13, -0.18, 0.15, 0.12, 0.16, wh);
      el(0, 0.36, -0.36, 0.13, 0.12, 0.13, tan);
      el(0, 0.32, -0.47, 0.065, 0.055, 0.08, wh);
      el(0, 0.335, -0.545, 0.022, 0.018, 0.016, [0.02, 0.02, 0.02]);
      for (const e of [-1, 1]) {
        d.tri([e * 0.05, 0.45, -0.34], [e * 0.13, 0.42, -0.32], [e * 0.1, 0.56, -0.33], tan);
        d.tri([e * 0.13, 0.42, -0.32], [e * 0.05, 0.45, -0.34], [e * 0.1, 0.56, -0.31], tan);
        el(e * 0.05, 0.38, -0.475, 0.014, 0.014, 0.01, [0.015, 0.012, 0.012]);
        el(e * 0.11, 0.05, -0.36, 0.05, 0.045, 0.13, wh);
      }
      d.add(new THREE.TorusGeometry(0.09, 0.045, 8, 14), M.makeRotationX(0.4).setPosition(0, 0.3, 0.3).clone(), tan);
      d.add(
        new THREE.TorusGeometry(0.115, 0.016, 6, 16),
        M.makeRotationX(1.1).setPosition(0, 0.27, -0.27).clone(),
        [0.55, 0.05, 0.04],
      );
      d.box(0.03, 0.17, -0.37, 0.09, 0.065, 0.01, [0.7, 0.68, 0.6], 0.2);
      dog = d.mesh(litMat());
      dog.position.set(4.3, 0, 6.6);
      dog.rotation.y = 2.5;
      w.add(dog);
      walls.push([4.0, 4.6, 6.3, 6.9]);
    }
    w.add(q.mesh(litMat()));
    pick = picker(L);
    tash = named('Tasha').at(4.4, -7.0, 2.4, 'hips');
    tash.g.visible = false;
    w.add(tash.g);
    clerk = makePerson({
      ...extra(3),
      smoke: 0,
      pose: 'stand',
      name: 'Staff',
      top: [0.5, 0.36, 0.04],
      hair: 'cap',
      cap: [0.5, 0.36, 0.04],
      leg: [0.05, 0.05, 0.06],
    }).at(8.2, 6.5, Math.PI, 'stand');
    clerk.h = clerk.base = 0;
    w.add(clerk.g);
    others = [
      [-7.5, -3.3, 0.1],
      [1.2, -7.2, 0],
    ].map(([x, z, h], i) => {
      const p = makePerson({ ...extra(i + 5), smoke: 0, pose: 'crossed' }).at(x, z, h);
      w.add(p.g);
      return p;
    });
  },
  enter() {
    uni.uMode.value = 1;
  },
  leave() {},
  idle() {},
  start(g) {
    G = g;
    t = 0;
    this.beat = story.here('gear');
    tash.g.visible = !!this.beat;
    b = { x: 0, z: Z - 1.6, h: 0 };
    cur = null;
    out = 0;
    flags = {};
    rev = null;
    again = 0;
    this.closing = this.done = false;
    G.foot = true;
    deal();
    if (!S().seen.includes('gear')) {
      S().seen.push('gear');
      flags.first = 1;
    }
  },
  key(k) {
    if ((k === 'use' || k === 'click') && cur && !G.busy && !out) {
      const c = cur;
      cur = null;
      G.prompt();
      c[3]();
    }
    if (k === 'home') {
      out = 0.01;
    }
  },
  frame(g, dt, st) {
    G = g;
    t += dt;
    const live = st === 'ride',
      who = G.speaker === 'Staff' ? clerk : G.speaker === 'Tasha' && tash.g.visible ? tash : null;
    if (who) face(G, b, who.x, who.z, 0, dt);
    const round = [clerk, ...others, ...(tash.g.visible ? [tash] : [])].map((p) => [p.x, p.z, 0.6]);
    walk(G, b, dt, { walls, round, still: !!out });
    if (flags.first && t > 1.6) {
      flags.first = 0;
      G.sub('Kenji', "This is Second Gear. It's all used parts, and it's really well organized.");
      G.sub('Kenji', "Some days they have stuff for your car, some days they don't.");
    }
    const spots = [
      ...(this.beat
        ? [
            [
              tash.x,
              tash.z,
              'Talk to Tasha',
              () => {
                const q = this.beat;
                G.talk(q.scene(), () => {
                  this.beat = null;
                  story.finish(q);
                });
              },
              2.8,
            ],
          ]
        : []),
      [-6.4, -Z + 1.6, 'Look at the wheels', () => browse('wheels'), 4.2],
      [6.5, -Z + 1.5, 'Look at the body parts', () => browse('body'), 4],
      [-7, -4.7, 'Look through suspension', () => browse('ride'), 3.4],
      [-7, -1.95, 'Look through brakes and arms', () => browse('ride'), 3.4],
      [7, -4.7, 'Look through engine parts', () => browse('power'), 3.4],
      [7, 1.3, 'Look at the exhausts', () => browse('pipes'), 3.4],
      [7, -0.6, 'Look at the exhausts', () => browse('pipes'), 3.4],
      [11.3, 0.8, 'Hear one', listen, 2.2],
      [2.6, 0.8, 'Hear one', listen, 1.8],
      [-7, 0.8, 'Look at the interior shelf', () => browse('inside'), 3.4],
      [-11.6, 5.6, 'Look at the seats', () => browse('inside'), 2.4],
      [8.2, 5.4, 'Talk to the staff', counter, 2.4],
      [
        4.3,
        6.6,
        'Pet the dog',
        () => {
          G.audio?.blip('Mr. Sato');
          G.sub('', 'She wags her tail. Good dog.', 4.5);
          G.catchItem('dog');
        },
        1.8,
      ],
      [
        0,
        Z,
        'Drive back to the lot',
        () => {
          out = 0.01;
        },
        1.7,
      ],
    ];
    cur = null;
    if (live && !G.busy && !out) {
      const y = b.h + (G.look.yaw * Math.PI) / 180,
        fx = Math.sin(y),
        fz = -Math.cos(y);
      let best = 0.25;
      for (const s of spots) {
        const wide = s[4] > 3,
          dx = (wide ? Math.max(-3.2, Math.min(3.2, b.x - s[0])) + s[0] : s[0]) - b.x,
          dz = s[1] - b.z,
          d = Math.hypot(dx, dz) + 0.01,
          k = (dx * fx + dz * fz) / d;
        if (d < Math.min(s[4], 2.4) && k - d * 0.12 > best) {
          best = k - d * 0.12;
          cur = s;
        }
      }
      G.prompt('use', cur?.[2]);
      G.goal(
        this.beat
          ? this.beat.there
          : S().trunk.length
            ? `In the car: ${S()
                .trunk.map((p) => PARTS[p].name.toLowerCase())
                .join(', ')}`
            : '',
      );
    } else {
      G.prompt();
      if (out) G.goal('');
    }
    if (tash.g.visible)
      tash.step(dt, t, Math.hypot(tash.x - b.x, tash.z - b.z) < 5 ? [b.x, b.z] : null, G.speaker === 'Tasha');
    for (const p of [clerk, ...others])
      p.step(
        dt,
        t + p.x,
        Math.hypot(p.x - b.x, p.z - b.z) < 4 ? [b.x, b.z] : null,
        G.speaker === 'Staff' && p === clerk,
      );
    dog.scale.y = 1 + Math.sin(t * 2.2) * 0.018;
    dog.rotation.z = Math.sin(t * 0.6) * 0.01;
    uni.uDens.value = 0.004;
    uni.uFog.value.setRGB(0.1, 0.11, 0.11);
    uni.uAmb.value.setRGB(0.17, 0.178, 0.174);
    pick(G.cam);
    for (let i = 0; i < 4; i++) uni.uHC.value[i].set(0, 0, 0);
    let e = null;
    if (rev) {
      rev.t += dt;
      const q = rev.t,
        v =
          q < 0.5
            ? 0
            : q < 1.1
              ? (q - 0.5) / 0.6
              : q < 1.5
                ? 1
                : q < 2.1
                  ? 0.35
                  : q < 2.7
                    ? 0.35 + (q - 2.1) * 1.1
                    : 1 - (q - 2.7) / 0.9;
      e = {
        rpm: 950 + Math.max(0, v) * 6200,
        load: (q > 0.5 && q < 1.5) || (q > 2.1 && q < 2.7) ? 1 : 0,
        engine: 0.9,
        pipe: rev.id,
      };
      if (q > 3.9) {
        rev = null;
        if (again && live && !G.busy) {
          again = 0;
          listen();
        }
      }
    }
    if (live)
      G.audio?.drive({ rpm: 850, load: 0, engine: 0, v: 0, open: 0, radio: rev ? 0.1 : 0.45, inside: 0.4, ...e });
    if (out) {
      out += dt;
      this.closing = true;
      if (out > 1.5) {
        this.next = { step: 4 };
        this.done = true;
      }
    }
  },
  end: () => ({ title: '', text: '' }),
  go(g, to, o) {
    t = to;
    if (o.b) Object.assign(b, o.b);
  },
  info: () => ({
    t,
    b: b && [+b.x.toFixed(1), +b.z.toFixed(1)],
    cur: cur?.[2],
    stock: G?.save.stock,
    trunk: G?.save.trunk,
  }),
};
