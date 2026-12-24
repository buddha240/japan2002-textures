// The MiniDiscs. Each one is a tune of its own, written for this game and played live by radio.js. Friends copy them for each other.
// b: bass, steps of a bar as semitones from the chord's root (. is silence). c: when the chord is struck. k s h: kick, snare, hat. bars: how long a chord lasts
export const DISCS = {
  md: { name: 'NIGHT 3', deck: 'NIGHT 3', from: 'Second Gear, in a jar by the seats' },
  blue: {
    name: 'BLUE HOUR',
    deck: 'BLUE HOUR',
    from: 'Tasha',
    bpm: 84,
    bars: 2,
    ch: [
      [33, [57, 60, 64, 67]],
      [29, [57, 60, 64, 65]],
      [36, [55, 60, 64, 67]],
      [31, [55, 59, 62, 69]],
    ],
    b: '0 . . . . . 0 . 12 . . . 7 . . .',
    c: 'x.......x.......',
    k: 'x.....x...x.....',
    s: '....x.......x...',
    h: 'x.x.x.x.x.x.x.x.',
    bass: ['sawtooth', 420, 0.16],
    pad: ['triangle', 1500, 0.036, 7],
    lead: ['sawtooth', 1700, 0.045],
    len: 1.0,
    line: 'E5 - - - D5 - C5 - - - . . . . . . . . A4 - C5 - D5 - E5 - - - - - . . C5 - - - A4 - G4 - - - - - . . . . . . E4 - G4 - A4 - C5 - - - - - . . G5 - - - E5 - D5 - - - . . . . . . . . C5 - D5 - E5 - G5 - - - - - . . D5 - - - B4 - G4 - - - - - - - . . . . . . . . . . . . . . . .',
  },
  zone: {
    name: 'SCHOOL ZONE',
    deck: 'SCHOOL ZONE',
    from: 'Kenji',
    bpm: 150,
    bars: 1,
    ch: [
      [36, [60, 64, 67]],
      [31, [59, 62, 67]],
      [33, [57, 60, 64]],
      [29, [57, 60, 65]],
    ],
    b: '0 . 12 . 0 . 12 . 0 . 12 . 0 12 7 .',
    c: '..x...x...x...x.',
    k: 'x...x...x...x...',
    s: '....x.......x..x',
    h: '..x...x...x...x.',
    bass: ['square', 900, 0.09],
    pad: ['square', 2600, 0.016, 0],
    lead: ['square', 5000, 0.045],
    len: 0.6,
    line: 'G5 . E5 . C5 . E5 . G5 - . A5 . G5 . . D5 . B4 . G4 . B4 . D5 - . E5 . D5 . . C5 . E5 . A5 . G5 . E5 - . C5 . D5 . . F5 . E5 . D5 . C5 . D5 - - . G4 . . . G5 . E5 . C5 . E5 . G5 - . C6 . B5 . . B5 . G5 . D5 . G5 . B5 - . A5 . G5 . . E5 . A5 . E5 . C5 . D5 - . E5 . F5 . . E5 . D5 . B4 . D5 . C5 - - - . . . .',
  },
  gate: {
    name: 'GATE B',
    deck: 'GATE B',
    from: 'Mio',
    bpm: 138,
    bars: 2,
    ch: [
      [33, [57, 60, 64]],
      [29, [57, 60, 65]],
      [31, [55, 59, 62]],
      [28, [55, 59, 64]],
    ],
    b: '. . 0 0 . . 0 0 . . 0 0 . . 0 12',
    c: 'x..x..x..x..x.x.',
    k: 'x...x...x...x...',
    s: '....x.......x...',
    h: '..x...x...x...x.',
    bass: ['sawtooth', 700, 0.15],
    pad: ['sawtooth', 2100, 0.022, 9],
    lead: ['sawtooth', 3600, 0.04],
    arp: 1,
    len: 0.8,
    line: 'A4 - - - - - - - C5 - - - B4 - - - E5 - - - - - - - - - - - D5 - - - C5 - - - - - - - A4 - - - C5 - - - D5 - - - - - - - - - - - . . . . B4 - - - - - - - D5 - - - G5 - - - E5 - - - - - - - - - - - D5 - - - B4 - - - - - - - G4 - - - B4 - - - E4 - - - - - - - - - - - . . . .',
  },
  squid: {
    name: 'SQUID BOAT',
    deck: 'SQUID BOAT',
    from: 'the man with the squid boat',
    bpm: 126,
    bars: 1,
    ch: [
      [38, [57, 62, 65]],
      [38, [57, 62, 65]],
      [36, [55, 60, 64]],
      [33, [57, 61, 64]],
    ],
    b: '0 . . 0 . . 7 . 0 . . 0 7 . 5 .',
    c: '..x...x...x...x.',
    k: 'x.....x.x.......',
    s: '....x..x....x...',
    h: 'x.xxx.xxx.xxx.xx',
    bass: ['triangle', 800, 0.24],
    pad: ['sawtooth', 1800, 0.022, 4],
    lead: ['square', 2400, 0.045],
    len: 0.5,
    line: 'A5 . A5 . G5 . A5 - F5 - . . D5 - . . F5 . G5 . A5 . F5 . D5 - - - . . . . G5 . G5 . F5 . G5 - E5 - . . C5 - . . E5 . F5 . E5 . C#5 . A4 - - - . . . . D5 . F5 . A5 . D6 - C6 - A5 . F5 - . . A5 . G5 . F5 . D5 . F5 - - - . . . . E5 . G5 . C6 . G5 - E5 - . . G5 - . . A5 . G5 . E5 . C#5 . D5 - - - . . . .',
  },
  rain: {
    name: 'RAIN, SIDE A',
    deck: 'RAIN SIDE A',
    from: 'Dex',
    bpm: 66,
    bars: 2,
    ch: [
      [36, [59, 64, 67, 71]],
      [33, [60, 64, 67, 71]],
      [29, [57, 60, 64, 67]],
      [31, [57, 62, 65, 71]],
    ],
    b: '0 . . . . . . . 7 . . . . . . .',
    c: 'x.....x.........',
    k: 'x.........x.....',
    s: '........x.......',
    h: '..x...x...x...x.',
    bass: ['sine', 300, 0.22],
    pad: ['sine', 1200, 0.06, 5],
    lead: ['triangle', 1400, 0.05],
    len: 2.4,
    soft: 1,
    line: 'B5 - - - . . . . G5 - - - . . . . . . E5 - - - . . D5 - - - - - . . . . . . C5 - - - E5 - - - . . . . G5 - - - - - . . . . . . . . . . A5 - - - . . . . G5 - - - . . . . . . E5 - - - . . C5 - - - - - . . . . . . D5 - - - F5 - - - . . . . B4 - - - - - . . . . . . . . . .',
  },
  bay: {
    name: 'BAYLINE 0:40',
    deck: 'BAYLINE 0:40',
    from: 'a van at Daikoku',
    bpm: 124,
    bars: 2,
    ch: [
      [34, [57, 61, 65, 68]],
      [39, [55, 58, 61, 65]],
      [32, [55, 60, 63, 67]],
      [36, [58, 61, 64, 67]],
    ],
    b: '0 . . 0 . . 12 . . . 0 . 10 . 7 .',
    c: '...x..x....x..x.',
    k: 'x...x...x...x...',
    s: '....x.......x...',
    h: '..x...x...x..xx.',
    bass: ['sawtooth', 520, 0.17],
    pad: ['triangle', 2400, 0.042, 6],
    lead: ['sine', 3000, 0.07],
    len: 0.9,
    line: 'F5 - - - . . Ab5 - . . F5 - Eb5 - . . Db5 - - - - - . . C5 - . . Db5 - Eb5 - - - . . . . . . Bb4 - . . Db5 - . . F5 - Eb5 - - - . . . . . . . . . . C5 - - - . . Eb5 - . . G5 - Ab5 - . . G5 - - - Eb5 - . . C5 - - - . . . . Bb4 - . . C5 - . . E5 - . . G5 - F5 - E5 - - - . . . . . . . . . .',
  },
};
export const ORDER = Object.keys(DISCS),
  HAS = { Dex: 'rain', Tasha: 'blue', Kenji: 'zone', Mio: 'gate' };
export const own = (S, id) => S.discs.includes(id);
export function get(G, id) {
  const S = G.save;
  if (!DISCS[id] || own(S, id)) return false;
  S.discs.push(id);
  G.audio?.ding?.();
  G.store();
  return true;
}
// a friend copies you a disc if you have one they haven't heard yet
export function trade(G, who) {
  const S = G.save,
    id = HAS[who],
    L = (...x) => x.map((text) => ({ who, text }));
  if (!id) return null;
  const D = DISCS[id];
  if (own(S, id))
    return L(
      {
        Dex: "You still have that disc I gave you? It's so good when it rains.",
        Tasha: 'I love that one for driving home.',
        Kenji: 'Do you like that disc? I listen to it every day.',
        Mio: 'That one is great on the mountain road.',
      }[who],
    );
  const give = S.discs.find((q) => !(S.copied ||= {})[who + q]);
  if (!give)
    return L(
      {
        Dex: "We all trade MiniDiscs. Bring me one and I'll copy one of mine for you.",
        Tasha: "If you find any MiniDiscs, let's trade!",
        Kenji: "I've got a really fun one. Bring me a disc and we'll trade.",
        Mio: "I have some good music. Let's trade when you have a disc.",
      }[who],
      'They have some old ones at Second Gear, near the seats.',
    );
  return [
    {
      who,
      text: `${DISCS[give].name}? ${{ Dex: "I've never heard it. Sure, let's trade! Mine's really relaxing.", Tasha: 'Ooh, I want that. Here, you can have this one.', Kenji: 'Yes, trade! Mine sounds like a video game.', Mio: 'I want to hear that! Here, this one is good for the highway.' }[who]}`,
      choices: [
        {
          text: `Trade for ${D.name}`,
          do: () => {
            S.copied[who + give] = 1;
            get(G, id);
            G.sub('', `${D.name}. It's on the radio now, with the others.`, 4);
          },
        },
        { text: 'Not now' },
      ],
    },
  ];
}
