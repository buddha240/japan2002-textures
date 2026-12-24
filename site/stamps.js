// The stamp book: everywhere you have been, kept quietly. A stamp turns up the first time. Nothing to win,
// nothing to finish. The list is made from the same data as the places, so it keeps up by itself
import { ROUTES } from './routes.js';
import { VENUES } from './places.js';
import { EATS, BARS, KARAOKE, HOTELS, GARAGES } from './eats.js';

// a side road is known by the number its bends are made from, the same on every drive that passes it
const sides = (kind, mark) =>
  Object.values(ROUTES)
    .filter((q) => !q.link)
    .flatMap((q) => {
      const r = Object.keys(ROUTES).find((k) => ROUTES[k] === q);
      return (q.side || []).flatMap((v, i) =>
        v[2] === kind ? [[`side:${v[3] ?? q.seed + 100 + i}`, mark, `${VENUES[r].name}, ${v[1]}`]] : [],
      );
    });
// id (what goes in save.seen), the character on the stamp, its name
const BOOK = [
  ['Shrines', '神', sides('shrine', '神')],
  ['Teahouses', '茶', sides('teahouse', '茶')],
  [
    'Tracks and passes',
    '走',
    [...Object.entries(VENUES).map(([id, v]) => [id, '走', v.name]), ['kart', '豆', 'Mame Kart Park']],
  ],
  [
    'Meets and nights',
    '会',
    [
      ['bay', '大', 'Daikoku'],
      ['market', '市', 'The night market'],
      ['under', '架', 'Under the expressway'],
      ['show', '展', 'The night car show'],
      ['windows', '窓', 'Windows down at the sea wall'],
      ['rc', '走', 'RC drift day'],
      ['fire', '花', 'Fireworks'],
      ['shop', '夏', 'A summer night behind the shop'],
      ['pipes', '塩', 'Pipe night'],
      ['matsuri', '祭', 'Drift matsuri'],
      ['hideout', '裏', 'The rest area with no sign'],
      ['tuner', '雷', 'Raijin Works'],
    ],
  ],
  [
    'Festivals at the shrine',
    '祭',
    [
      ['fest_spring', '春', 'Blossom viewing'],
      ['fest_summer', '夏', 'Summer festival'],
      ['fest_fall', '秋', 'Maples lit up'],
      ['fest_winter', '冬', 'New Year'],
    ],
  ],
  [
    'Sights and drives',
    '旅',
    [
      ['overlook', '展', 'A lookout'],
      ['onsen', '湯', 'The hot spring'],
      ['inn', '宿', 'The inn behind the bathhouse'],
      ['lighthouse', '灯', 'The lighthouse'],
      ['lakeside', '舟', 'The boathouse on the lake'],
      ['drive_lake', '湖', 'Once round the lake'],
      ['drive_air', '空', 'The airport loop'],
      ['quay', '船', 'The ferry berth'],
      ['isle', '島', 'Kazami Island'],
      ['island', '島', 'The drift lot on the Daikoku island'],
      ['export', '港', 'The export quay'],
      ['hold', '積', 'Down in a cargo hold'],
    ],
  ],
  [
    'Stops on the road',
    '休',
    [
      ['konbini', '店', 'Midnight Mart'],
      ['rest', '駅', 'A rest area in the hills'],
      ['ramen', '麺', 'The ramen shop by the road'],
      ['trucks', '屋', 'The food vans'],
      ['vends', '缶', 'The vending machines'],
      ['taiyaki', '鯛', 'The taiyaki stand'],
      ['cart_ramen', '麺', 'Ramen cart off the loop'],
      ['cart_oden', '煮', 'Oden cart off the loop'],
      ['cart_taiyaki', '鯛', 'Taiyaki cart off the loop'],
    ],
  ],
  [
    'Town and the big city',
    '街',
    [
      ['city', '街', 'Downtown'],
      ['express', '環', 'The bay loop'],
      ['metro', '都', 'The big city'],
      ['bar', '酒', 'Bar Yozora'],
      ['barAka', '酒', 'Bar Akari'],
      ['barTsuta', '酒', 'Bar Tsuta'],
      ['barNami', '酒', 'Bar Nami'],
      ...BARS.map((e) => [e.at, '酒', e.name]),
      ['sushi', '寿', 'Uomaru Sushi'],
      ['sushiMetro', '寿', 'Uomaru, by the station'],
      ['karaoke', '歌', 'Utahime karaoke'],
      ...KARAOKE.map((e) => [e.at, '歌', e.name]),
      ...EATS.map((e) => [e.at, '食', e.name]),
      ['hotelRoom', '泊', 'Hotel Tsukikage'],
      ['hotelSora', '泊', 'Hotel Sora'],
      ['hotelHoshi', '泊', 'Hotel Hoshizora'],
      ['hotelMinato', '泊', 'Hotel Minato'],
      ...HOTELS.map((e) => [e.at, '泊', e.name]),
      ['garage', '地', 'Under the department store'],
      ['deck', '屋', 'The top deck'],
      ...GARAGES.map((e) => [e.at, '地', e.name.replace(/^the /, 'The ')]),
    ],
  ],
];
const NAMES = new Map(BOOK.flatMap(([, , list]) => list.map(([id, mark, name]) => [id, [mark, name]])));

const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls, textContent: text ?? '' });
// a stamp is never square on the page
const tilt = (id) => ([...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 17) - 8;

// going in through the door counts the same as pulling up
const SAME = { konbiniIn: 'konbini', restIn: 'rest', dkMart: 'bay', dkRest: 'bay' };
export function drawStamps(box, S) {
  const seen = new Set(S.seen.map((id) => SAME[id] || id)),
    got = [...NAMES.keys()].filter((id) => seen.has(id)).length;
  box.replaceChildren(el('p', 'sum', `${got} of ${NAMES.size} so far. No rush.`));
  for (const [title, , list] of BOOK) {
    // a button, so arrows and a controller can get down the page
    const head = el('button', 'plain shead', `${title}  ${list.filter(([id]) => seen.has(id)).length}/${list.length}`),
      grid = el('div', 'sgrid');
    for (const [id, mark, name] of list) {
      const cell = el('div', seen.has(id) ? 'stamp got' : 'stamp'),
        ring = el('i', '', seen.has(id) ? mark : '');
      if (seen.has(id)) ring.style.transform = `rotate(${tilt(id)}deg)`;
      cell.append(ring, el('small', '', name));
      grid.append(cell);
    }
    box.append(head, grid);
  }
}

// a small quiet stamp in the corner the first time you go somewhere
let save, count, toast, timer;
export function watchStamps(S) {
  if (S !== save) {
    save = S;
    count = S.seen.length;
    return;
  }
  if (S.seen.length === count) return;
  const fresh = S.seen.slice(count).filter((id) => NAMES.has(id));
  count = S.seen.length;
  if (!fresh.length) return;
  const [mark, name] = NAMES.get(fresh.at(-1));
  toast ||= document.body.appendChild(el('div', ''));
  toast.id = 'stamped';
  toast.replaceChildren(el('i', '', mark), el('small', '', name));
  toast.className = 'on';
  clearTimeout(timer);
  timer = setTimeout(() => (toast.className = ''), 3500);
}
export function visit(S, id) {
  if (!S.seen.includes(id)) S.seen.push(id);
}
