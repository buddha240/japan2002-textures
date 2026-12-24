// The game's name, in one place: the title screen and the browser tab read it from here
export const NAME = 'Japan.2002';
// The night so far, kept in this browser. Anything that can't be read starts a fresh night.
const KEY = 'summer2002';
export const fresh = () => ({
  v: 1,
  step: 0,
  night: 1,
  cash: 10000,
  car: 0,
  parts: [],
  damage: 0,
  caught: [],
  met: [],
  flags: {},
  ride: 's0',
  col: 0,
  garage: {},
  bag: {},
  caps: [],
  plush: [],
  gacha: [],
  perks: [],
  trunk: [],
  rider: '',
  seen: [],
  discs: [],
  me: {},
  home: 0,
  job: null,
  found: 0,
  best: {},
  paid: {},
  wx: 'date',
  meet: 0,
  handle: '',
  lowv: 1,
  story: { n: 0, st: 0, last: 1, end: '', bye: [] },
});
// ride height used to be five settings; it is thirteen small steps now
const steps = (s) => {
  if (!s.lowv) {
    for (const l of [s.look, ...Object.values(s.garage || {}).map((g) => g.look)])
      if (Array.isArray(l) && l[4]) l[4] = Math.min(12, l[4] * 3);
    s.lowv = 1;
  }
  return s;
};
export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s?.v === 1 && steps(s))
      return {
        ...fresh(),
        ...s,
        home: s.night > 1 ? 1 : s.home || 0,
        discs: Array.isArray(s.discs) ? s.discs : s.md ? ['md'] : [],
        wx: ['clear', 'rain', 'snow'].includes(s.wx) ? s.wx : 'date',
      };
  } catch {
    /* no saving here, the night still plays */
  }
  return fresh();
}
export function store(s) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* same */
  }
}
export const yen = (n) => '¥' + n.toLocaleString('en-US');
