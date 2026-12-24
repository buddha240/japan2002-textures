// What the weather usually does in each part of Japan, month by month, and one day picked from it.
// Temperatures (average for the day), days with rain or snow, and hours of sun are 1991-2020 normals from the Japan Meteorological Agency, for the city
// nearest each place. Snowfall and fog near home are from Misawa Air Base's own weather page: 22, 24 and 21 days with fog in June, July and August.
import { rng } from './common.js';
// 'today' follows the date you're playing. 'story' plays the summer of 2002, one night after another from June 10
export const DATES = 'today';
const DAYS = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31],
  NAMES = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
const C = {
  hachinohe: {
    t: [-0.7, -0.2, 3.1, 8.6, 13.5, 16.7, 20.7, 22.6, 19.4, 13.5, 7.3, 1.7],
    wet: [8.8, 8.3, 9.3, 9.7, 11.2, 10.1, 12.1, 11.9, 11.4, 10.1, 9.8, 8.4],
    snow: [10.4, 9.9, 5.9, 0.5, 0, 0, 0, 0, 0, 0, 0.7, 6.1],
    sun: [126, 131, 166, 187, 199, 168, 150, 160, 148, 156, 130, 124],
    fog: [0, 0, 0, 3, 11, 22, 24, 21, 4, 0, 0, 0],
    lie: [0.85, 0.85, 0.4, 0, 0, 0, 0, 0, 0, 0, 0.08, 0.5],
  },
  fukushima: {
    t: [1.9, 2.5, 5.9, 11.7, 17.2, 20.7, 24.3, 25.5, 21.6, 15.6, 9.5, 4.3],
    wet: [10.6, 8.6, 9.2, 8.2, 9.7, 11.9, 15.2, 12.4, 12.0, 9.7, 7.7, 10.8],
    sun: [132, 145, 175, 190, 193, 141, 125, 149, 123, 134, 128, 119],
  },
  sendai: {
    t: [2.0, 2.4, 5.5, 10.7, 15.6, 19.2, 22.9, 24.4, 21.2, 15.7, 9.8, 4.5],
    wet: [7.6, 7.2, 9.1, 9.2, 10.2, 12.3, 15.5, 12.7, 13.0, 9.6, 7.4, 7.9],
    sun: [149, 155, 179, 194, 192, 144, 126, 145, 128, 147, 143, 136],
  },
  utsunomiya: {
    t: [2.8, 3.8, 7.4, 12.8, 17.8, 21.2, 24.8, 26.0, 22.4, 16.7, 10.6, 5.1],
    wet: [4.3, 5.5, 9.6, 11.2, 12.4, 14.9, 16.0, 13.8, 13.6, 11.4, 7.1, 4.7],
    sun: [212, 193, 194, 185, 175, 119, 119, 141, 120, 140, 166, 197],
  },
  mito: {
    t: [3.3, 4.1, 7.4, 12.3, 17.0, 20.3, 24.2, 25.6, 22.1, 16.6, 10.8, 5.6],
    wet: [5.5, 6.0, 10.5, 11.3, 12.2, 13.0, 12.5, 9.4, 11.8, 12.0, 8.0, 5.9],
    sun: [195, 174, 183, 184, 186, 138, 151, 179, 139, 141, 154, 178],
  },
  maebashi: {
    t: [3.7, 4.5, 7.9, 13.4, 18.6, 22.1, 25.8, 26.8, 22.9, 17.1, 11.2, 6.1],
    wet: [3.5, 4.4, 8.3, 9.0, 10.6, 14.5, 16.6, 14.0, 13.4, 9.9, 6.1, 3.8],
    sun: [213, 201, 211, 205, 197, 139, 146, 168, 135, 156, 181, 202],
  },
  hiroshima: {
    t: [5.4, 6.2, 9.5, 14.8, 19.6, 23.2, 27.2, 28.5, 24.7, 18.8, 12.9, 7.5],
    wet: [6.8, 8.3, 10.6, 9.9, 9.7, 11.9, 11.6, 8.6, 9.6, 7.1, 6.9, 7.6],
    sun: [139, 140, 177, 192, 211, 155, 173, 207, 167, 179, 153, 141],
  },
  kumamoto: {
    t: [6.0, 7.4, 10.9, 15.8, 20.5, 23.7, 27.5, 28.4, 25.2, 19.6, 13.5, 8.0],
    wet: [8.1, 9.0, 11.4, 10.7, 10.4, 15.2, 13.3, 11.3, 10.4, 7.2, 8.3, 8.3],
    sun: [133, 141, 170, 184, 194, 131, 177, 206, 176, 187, 154, 143],
  },
  tokyo: {
    t: [5.4, 6.1, 9.4, 14.3, 18.8, 21.9, 25.7, 26.9, 23.3, 18.0, 12.5, 7.7],
    wet: [5.3, 6.1, 10.3, 10.9, 11.1, 12.8, 12.0, 9.4, 12.3, 11.8, 8.2, 5.8],
  },
};
// where each place in the game is, and how much colder it is up on a mountain
const AT = {
  fox: ['fukushima', -2],
  rainbow: ['sendai'],
  cedar: ['utsunomiya', -1],
  purple: ['mito', -1],
  west: ['hiroshima', -3],
  far: ['kumamoto', -1],
  crow: ['hachinohe', -4],
  hawk: ['maebashi', -6],
  tsuki: ['hachinohe', -3],
  bay: ['tokyo'],
};
// the season can be chosen from the pause screen; otherwise it is whatever it is in Japan today
const PICKED = { spring: [3, 5], summer: [7, 10], fall: [10, 18], winter: [0, 2] };
let chosen = '';
export const SEASONS = [
  ['', 'Today'],
  ['spring', 'Spring'],
  ['summer', 'Summer'],
  ['fall', 'Autumn'],
  ['winter', 'New Year'],
];
export const pickSeason = (v) => (chosen = PICKED[v] ? v : '');
export function today(S) {
  if (chosen) return [new Date(Date.now() + 9 * 3600e3).getUTCFullYear(), ...PICKED[chosen]];
  if (DATES === 'story') {
    const d = new Date(2002, 5, 9 + (S?.night || 1));
    return [2002, d.getMonth(), d.getDate()];
  }
  const p = new Date(Date.now() + 9 * 3600e3);
  return [p.getUTCFullYear(), p.getUTCMonth(), p.getUTCDate()];
} // the date in Japan
export const season = (S) =>
  ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'fall', 'fall', 'fall', 'winter'][
    today(S)[1]
  ];
// frogs and cicadas know what month it is
export const warm = () => {
  const m = today()[1];
  return m > 3 && m < 9 ? 1 : 0;
};
export function typical(id, S, day = today(S)) {
  const [y, m, d] = day,
    [city, up = 0] = AT[id] || ['hachinohe'],
    c = C[city],
    k = (d - 0.5) / DAYS[m] - 0.5,
    n = (m + (k < 0 ? 11 : 1)) % 12,
    f = Math.abs(k),
    v = (a) => a[m] * (1 - f) + a[n] * f;
  const r = rng(y * 372 + m * 31 + d + city.charCodeAt(0) * 9973 + city.length * 577);
  for (let i = 0; i < 5; i++) r();
  const roll = r(),
    a = r(),
    b = r(),
    e = r(),
    lie = r(); // one roll for each city and day, so a day is the same everywhere near it
  let temp = v(c.t) + (a + b - 1) * 7 + up;
  const wet = v(c.wet) / DAYS[m],
    snowy = c.snow ? (v(c.snow) / DAYS[m]) * (up ? 1.4 : 1) : 0,
    fog = c.fog ? (v(c.fog) / DAYS[m]) * 0.5 : 0,
    sun = c.sun ? v(c.sun) / (DAYS[m] * 6.5) : 0.8,
    when = `${NAMES[m]} ${d}`;
  const ground = c.lie ? (up ? Math.min(1, v(c.lie) * 1.2) : v(c.lie)) > lie : temp < 0 && wet > 0.25 && lie < 0.5,
    out = (o) => ({
      cloud: 0.15 + e * 0.5 * (1.5 - sun),
      wind: b * (m < 3 || m > 10 ? 2.4 : 1.2),
      ground: ground ? 1 : 0,
      ...o,
      temp: Math.round(temp),
      when,
    });
  if (c.snow ? roll < snowy : roll < wet && temp < 1.5) {
    temp = Math.min(temp, 1);
    return out({ snow: 0.35 + e * 0.6, cloud: 0.95, ground: 1 });
  }
  if (roll < (c.snow ? snowy + Math.max(0, wet - snowy) : wet)) {
    temp = Math.max(temp, 2);
    return out({ rain: 0.3 + e * 0.6, cloud: 0.97, ground: 0 });
  }
  if (roll > 1 - fog) return out({ fog: 0.004 + e * 0.006, cloud: 0.8, ground: 0, wind: 0.2 });
  return out(e > sun * 1.2 ? { cloud: 0.85 } : {});
}
