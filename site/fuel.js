// Gas. It only matters a little: a small gauge, stations to stop at, and a spare can in the trunk if you never do. Running low never costs you anything.
import { yen } from './save.js';
const LITRES = 45,
  PRICE = 100,
  RANGE = 15000; // a full tank is about fifteen kilometres of driving around
const $ = (id) => document.getElementById(id);
export const level = (S) => S.gas ?? 0.7,
  price = (S) => Math.round((1 - level(S)) * LITRES) * PRICE;
let shown = -1,
  warned = 0;
export function gauge(S) {
  const el = $('gas');
  if (!S) {
    if (!el.hidden) {
      el.hidden = true;
      shown = -1;
    }
    return;
  }
  el.hidden = false;
  const p = Math.round(level(S) * 40);
  if (p === shown) return;
  shown = p;
  el.className = p < 7 ? 'low' : '';
  $('gfill').style.width = `${p * 2.5}%`;
}
export function burn(G, metres, dt) {
  const S = G.save;
  S.gas = Math.max(0, level(S) - metres / RANGE);
  gauge(S);
  warned = Math.max(0, warned - dt);
  if (S.gas < 0.15 && !warned) {
    warned = 240;
    G.sub('', 'Getting low on gas.', 3);
  }
  if (S.gas <= 0.01) {
    S.gas = 0.2;
    G.store();
    G.sub('', 'The tank is empty, but there is a spare can in the trunk. Good for a while.', 5);
  }
}
export const low = (S) => level(S) < 0.15;
// the attendants do everything: fill it, wipe the windows, wave you out
export function fillUp(G, done) {
  const S = G.save,
    cost = price(S),
    who = 'Attendant',
    full = () =>
      G.cut(() => {
        S.gas = 1;
        G.store();
        gauge(S);
        G.audio?.clunk?.();
        G.sub(who, 'ありがとうございました！\n"Thank you very much!"', 3);
        done?.();
      }, 1.0);
  if (cost < 300) {
    G.talk([{ who, text: '満タンですよ。お気をつけて！\n"You\'re already full. Drive safe!"' }]);
    return;
  }
  G.talk([
    {
      who,
      text: 'いらっしゃいませ！ 満タンですか？\n"Welcome! Fill it up?"',
      choices: [
        {
          text: `Yes, please (${yen(Math.min(cost, S.cash))})`,
          do: () => {
            if (S.cash < cost) G.sub(who, "Don't worry about the rest. Pay me next time!", 4);
            S.cash -= Math.min(cost, S.cash);
            full();
          },
        },
        {
          text: 'Just the windows, thanks',
          then: [{ who, text: 'はい、きれいになりました！\n"There you go, all clean!"' }],
        },
        { text: 'Not right now' },
      ],
    },
  ]);
}
