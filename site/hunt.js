// Where is everybody tonight? One track is the right one each night. Locals, the clerk, the board and the PC each know a piece of it.
// Nothing runs out: guess wrong and you've still had a drive.
import { rng } from './common.js';
import { VENUES } from './places.js';
const IDS = Object.keys(VENUES).filter((k) => !VENUES[k].open);
const CLUES = {
  fox: [
    'It has a last corner really close to the wall.',
    "It's in Fukushima, up on a hill.",
    'The sign has a fox on it.',
  ],
  rainbow: [
    "It's a real circuit, so bring a helmet.",
    'You can see a Ferris wheel from the track.',
    "It's in Miyagi. There's a big hill in the middle.",
  ],
  cedar: [
    "It's the one with trees all around it.",
    "It's a small track in Tochigi.",
    "It's out in the woods. The whole place smells like cedar.",
  ],
  purple: [
    'You can see a mountain with two peaks from there.',
    "It's the one that has lights, so it runs late.",
    "It's in Ibaraki. Really flat track.",
  ],
  west: [
    "It's a long drive, way out west.",
    "It's near Hiroshima.",
    'The track goes up a hill and down the other side.',
  ],
  tsuki: [
    'You have to drive all night for this one.',
    "There's a hot spring on the way there.",
    "It's up in the mountains of Akita.",
  ],
  far: ['There are palm trees at this one!', "It's the one farthest away.", "It's down in Kumamoto."],
};
const N = (S) => S.night || 1,
  r = (n) => {
    const q = rng(n * 7919 + 17);
    q();
    q();
    return q();
  };
export const tonight = (S) => {
  const a = Math.floor(r(N(S)) * IDS.length),
    y = Math.floor(r(N(S) - 1) * IDS.length);
  return IDS[a === y ? (a + 1) % IDS.length : a];
}; // rarely the same place twice running
export const clue = (S, i) => CLUES[tonight(S)][(i + N(S)) % 3];
// you got there. A little prize money, once a night
export function found(G, id) {
  const S = G.save;
  if (G.mode === 'meet' || S.night < 2 || id !== tonight(S) || S.found === S.night) return false;
  S.found = S.night;
  S.hunts = (S.hunts || 0) + 1;
  S.cash += 6000;
  G.store();
  G.audio?.coin?.();
  return true;
}
