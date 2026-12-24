// たぬきオク, the used-parts auctions on your phone. Parts only, and they come to you: for a whole car, or to meet
// whoever is selling, there is the marketplace. Every seller and screen name is made up.
import { rng } from './common.js';
import { PARTS } from './parts.js';
import { yen } from './save.js';

const WHO = [
  'tanuki_77',
  'yuki-s13',
  'MT_only',
  'garage.kuma',
  'hachinohe_boy',
  'sideways99',
  'nekomata',
  'oyaji_tuner',
];
// what shape it says it is in, and what that does to the price
const SHAPE = [
  ['ジャンク', 'Junk', 0.3, 'Sold as junk. No returns. It did work once.'],
  ['中古', 'Used', 0.55, 'Came off a running car. Some scratches.'],
  ['美品', 'Very clean', 0.72, 'Kept in the house. My wife wants it gone.'],
];
const price = (n) => Math.max(500, Math.round(n / 500) * 500);

// eight lots a night, the same ones until tomorrow
export function lots(S) {
  const r = rng(S.night * 1291 + 17),
    pick = (a) => a[Math.floor(r() * a.length)],
    ids = Object.keys(PARTS);
  if (S.auc?.n !== S.night) S.auc = { n: S.night, bid: {}, won: [] };
  r();
  const out = [];
  while (out.length < 8 && ids.length) {
    const id = ids.splice(Math.floor(r() * ids.length), 1)[0],
      [jp, shape, k, say] = pick(SHAPE),
      worth = PARTS[id].price * k,
      start = price(worth * (0.45 + r() * 0.2));
    out.push({
      key: id,
      id,
      jp,
      shape,
      say,
      who: pick(WHO),
      rival: pick(WHO),
      now: S.auc.bid[id] || start,
      top: price(worth * (0.6 + r() * 0.45)), // where the other bidder gives up
      buy: price(worth * 1.2),
      step: price(PARTS[id].price * 0.05),
      bids: 1 + Math.floor(r() * 9),
    });
  }
  return out;
}
export const mine = (S, id) => S.parts.includes(id) || S.trunk.includes(id);
function win(S, l, cost) {
  S.cash -= cost;
  S.trunk.unshift(l.id);
  S.auc.won.push(l.key);
  return `落札！ Yours for ${yen(cost)}. The courier already dropped it off. It is in your trunk.`;
}
// bid the next step up. Somebody may go higher; nothing is paid until you win
export function bid(S, l) {
  const next = l.now + l.step;
  if (S.cash < next) return `That would be ${yen(next)}. You have ${yen(S.cash)}.`;
  if (next >= l.top) return win(S, l, next);
  S.auc.bid[l.key] = next + l.step;
  return `${l.rival} went higher. Now ${yen(next + l.step)}.`;
}
export function buyNow(S, l) {
  if (S.cash < l.buy) return `It is ${yen(l.buy)} to buy now. You have ${yen(S.cash)}.`;
  return win(S, l, l.buy);
}
