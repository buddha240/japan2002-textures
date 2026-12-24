// The message board on the old PC, and the paper one outside the store. All fiction. It loads slowly, like it did.
import { clue, tonight } from './hunt.js';
import { PARTS } from './parts.js';
import { partIcon } from './goods.js';
import { VENUES } from './places.js';
import { rng } from './common.js';
import { yen } from './save.js';
import { JOBS, ask } from './jobs.js';
const post = (who, ...x) => x.map((text) => ({ who, text })),
  face = (col, hot) => (c) => {
    c.fillStyle = '#0c1c38';
    c.fillRect(2, 5, 28, 22);
    c.fillStyle = col;
    c.fillRect(4, 7, 24, 5);
    c.fillStyle = '#cfd8e8';
    for (let i = 0; i < 4; i++) c.fillRect(5, 14 + i * 3, 20 - ((i * 7) % 9), 1);
    if (hot) {
      c.fillStyle = '#ff5a3a';
      c.fillRect(24, 3, 6, 6);
    }
  };
const OLD = [
  [
    'first post ever, be nice',
    'exit13a',
    () => [
      ...post('exit13a', 'hi. ive never driven a drift car. how do you hold a slide?'),
      ...post('mio', 'which part are you stuck on?'),
      ...post('exit13a', 'all of it'),
      ...post('mio', 'haha ok. find an empty lot and start there. ask me anything'),
    ],
  ],
  [
    'whose is the black one?',
    'tasha_drops',
    () => [
      ...post(
        'tasha_drops',
        'black S-13, three spoke wheels, on the white pole road. its always parked there. does anybody know whose it is?',
      ),
      ...post('ken13', 'I knocked once but nobody was home. I love those wheels.'),
      ...post('dex_ohio', 'no idea but its the nicest one in town'),
    ],
  ],
  [
    'kenji hit my mailbox (photos)',
    'dex_ohio',
    () => [
      ...post('dex_ohio', 'he was backing out and took the whole thing out'),
      ...post('ken13', 'I said sorry! I will fix it this weekend.'),
    ],
  ],
  [
    'corn soup in a can??',
    'exit13a',
    () => [
      ...post('exit13a', 'do the vending machines really have hot corn soup?'),
      ...post('ken13', 'Yes, and it is really good. You have to try it.'),
    ],
  ],
  [
    'best food in town',
    'shin_r',
    () => [
      ...post('shin_r', 'Hoshiya. yakisoba and cheese rolls. the one with the orange sign'),
      ...post('tasha_drops', 'i go there like every day'),
      ...post('mio', 'go early, the rolls sell out'),
    ],
  ],
  [
    'what was your first car',
    'sanae',
    () => [
      ...post('sanae', 'mine was a pink kei van from my aunt. i still have it'),
      ...post('okabe', 'how fast does it go?'),
      ...post('sanae', 'not very haha'),
    ],
  ],
];
const FRESH = [
  ['anybody up?', 'hiro_k', 'cant sleep. anyone want to go for a drive?'],
  ['lost a glove', 'ken13', 'Did anybody find a work glove at the lot? Black, left hand.'],
  ['best tires for rain?', 'tasha_drops', 'mine are terrible. what does everybody use'],
  ['new corn bread at moonmart', 'dex_ohio', 'go get one before they sell out'],
  ['got my car back', 'mio', 'new clutch is in. see everybody tonight'],
  ['brake dust everywhere', 'shin_r', 'how do you all keep your wheels so clean?'],
  ['the dog at second gear', 'sanae', 'i went for a part and stayed an hour petting the dog'],
];
// one used part for sale each night, from somebody out there, cheaper than the shop
export function sale(S) {
  const r = rng(S.night * 331 + 9);
  r();
  const ids = Object.keys(PARTS),
    id = ids[Math.floor(r() * ids.length)],
    cut = 0.55 + r() * 0.25;
  return {
    id,
    price: Math.round((PARTS[id].price * cut) / 500) * 500,
    who: ['shin_r', 'sanae', 'hiro_k', 'okabe'][Math.floor(r() * 4)],
  };
}
export function openBoard(G, done, go) {
  const S = G.save,
    again = (l, f) => {
      G.closeShop(true);
      G.talk(l, () => {
        f?.();
        if (!G.busy) openBoard(G, done, go);
      });
    };
  let leave = null;
  G.shop({
    title: 'sideways-talk BBS',
    sub: 'Everybody from town and the base is on here.',
    done,
    items: () => {
      const q = sale(S),
        had = S.sale === S.night,
        f = FRESH[S.night % FRESH.length],
        jobs = JOBS(S),
        out = [];
      out.push({
        name: 'TONIGHT: where??',
        tag: 'sticky',
        small: 'by okabe',
        draw: face('#c8372e', 1),
        act: () => {
          again([
            ...post('okabe', 'theres a meet tonight. no track names on here please, but ask around'),
            ...post('sanae', clue(S, 0)),
            ...post(
              'hiro_k',
              S.found === S.night
                ? `good to see you at ${VENUES[tonight(S)].name}!`
                : 'the clerk at the store might know too',
            ),
          ]);
        },
      });
      for (const j of jobs)
        out.push({
          name: j.title,
          tag: yen(j.pay),
          small: S.job?.id === j.id ? 'You said yes to this one' : 'Work wanted',
          draw: face('#2f8a4e', 1),
          act: () => {
            G.closeShop(true);
            G.talk(
              ask(G, j, () => {
                leave = j;
              }),
              () => {
                if (leave && go) go(j);
                else openBoard(G, done, go);
              },
            );
          },
        });
      out.push({
        name: `For sale: ${PARTS[q.id].name.toLowerCase()}`,
        price: q.price,
        small: had ? 'Sold. To you' : `by ${q.who}, meets you at the lot`,
        note: PARTS[q.id].short,
        draw: partIcon(q.id),
        off: had || S.cash < q.price,
        why: had ? 'You already bought it.' : `You have ${yen(S.cash)}.`,
        act: () => {
          S.cash -= q.price;
          S.trunk.push(q.id);
          S.sale = S.night;
          G.store();
          G.audio?.coin?.();
          return `${q.who}: "thanks! i left it by your car". Fit it at Mr. Sato's.`;
        },
      });
      out.push({
        name: f[0],
        tag: 'new',
        small: `by ${f[1]}`,
        draw: face('#3a6fc4'),
        act: () => {
          again(post(f[1], f[2]));
        },
      });
      for (const [t, by, l] of OLD)
        out.push({
          name: t,
          tag: '',
          small: `by ${by}`,
          draw: face('#5a5f70'),
          act: () => {
            again(l());
          },
        });
      return out;
    },
  });
}
