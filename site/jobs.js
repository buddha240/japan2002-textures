// Driving jobs: no clock on any of them. Parts to drop off, and somebody new to pick up at the gate. Other work (squid, snow, the shop) is in lot.js
const L = (who, ...x) => x.map((text) => ({ who, text }));
const DROPS = [
  ['a radiator', 'the house with the blue bucket', 395, -1],
  ['two doors', 'the last house before the tracks', 612, 1],
  ['a box of springs', 'the house with the loud dog', 540, -1],
  ["somebody else's bumper", 'the corner house', 365, 1],
  ['a very small engine', 'the house with the bonsai', 575, 1],
];
const NEW = [
  ['Marcus', 'low_and_slow', 'Texas'],
  ['Priya', 'boost_leak', 'Manchester'],
  ['Leo', 'leo_hatchback', 'Toronto'],
  ['Ana', 'ana_two_tone', 'São Paulo'],
];
export function JOBS(S) {
  const n = S.night,
    d = DROPS[n % DROPS.length],
    w = NEW[Math.floor(n / 2) % NEW.length],
    out = [];
  if (n < 2) return out;
  if (S.dropped !== n)
    out.push({
      id: 'drop' + n,
      kind: 'drop',
      title: `Drop off ${d[0]}`,
      what: d[0],
      where: d[1],
      s: d[2],
      side: d[3],
      pay: 5000,
    });
  if (n % 2 === 0 && S.fetched !== n)
    out.push({
      id: 'new' + n,
      kind: 'fetch',
      title: 'Somebody new at the gate',
      who: w[0],
      tag: w[1],
      from: w[2],
      s: 205,
      side: -1,
      pay: 3000,
    });
  return out;
}
export const take = (G, j) => {
  G.save.job = j;
  G.store();
};
export const ask = (G, j, yes) => [
  ...(j.kind === 'drop'
    ? L('ken13', `Mr. Sato has ${j.what} for ${j.where}, on the white pole road. No rush.`)
    : L(
        'dex_ohio',
        `Somebody from the board gets here tonight. It's ${j.tag}, from ${j.from}. The bus drops them off at the main gate, but I'm working.`,
        'Could you go and pick them up?',
      )),
  {
    who: '',
    text: `${j.kind === 'drop' ? 'Take the delivery?' : 'Go and pick them up?'}`,
    choices: [
      {
        text: 'Yes, now',
        do: () => {
          take(G, j);
          yes();
        },
      },
      { text: 'Not now' },
    ],
  },
];
// what the new one says on the way, by how far you've driven
export const RIDE = (j) => [
  [40, j.who, "Thanks for picking me up! You're Nick, right?"],
  [300, j.who, 'There are vending machines everywhere! I love it.'],
  [520, j.who, "I've been reading the board for so long. It's weird to actually be here."],
  [900, j.who, 'What are those lights out there?'],
  [1010, 'Nick', "Those are squid boats. I didn't know either."],
  [1500, j.who, "I'm a little nervous to meet everybody."],
  [1620, 'Nick', "Don't be. They're all really nice."],
];
export function pay(G, j) {
  const S = G.save;
  S.cash += j.pay;
  S[j.kind === 'drop' ? 'dropped' : 'fetched'] = S.night;
  S.job = null;
  S.jobs = (S.jobs || 0) + 1;
  G.store();
  G.audio?.coin?.();
}
