// "Where to?": the optional shortcut list while you drive. Getting in the car no longer asks; the road you take does the deciding
import { JOBS, ask } from './jobs.js';

export function whereTo(G, here, leave, keep) {
  const S = G.save,
    meet = G.mode === 'meet',
    go = (text, step, o) => ({ text, do: () => leave({ step, o }) }),
    say = (text, choices) => [{ who: '', text, choices: [...choices, { text: 'Keep driving', do: keep }] }];
  const stops = [
    go('Hoshiya, to eat', 14),
    go('Second Gear, for parts', 7),
    go('The night market', 21, { at: 'market' }),
    go('The car show hall', 21, { at: 'show' }),
    go('The meet under the expressway', 21, { at: 'under' }),
    go('Windows down at the sea wall', 21, { at: 'windows' }),
    go('Raijin Works, the tuner', 21, { at: 'tuner' }),
    go('Drift in the underground garage', 22, { at: 'garage' }),
    go("Mr. Sato's garage, for paint", 18, { back: S.home && !meet ? 13 : 4 }),
  ];
  const job = !meet && !S.job && here === 'road' ? JOBS(S)[0] : null;
  G.talk(
    say('Where to?', [
      ...(S.home && !meet ? [go('Home', 13)] : []),
      go('The lot and the shop', 4),
      go('The docks', 5),
      go('The tracks and farther off', 10),
      go('Marketplace road trip', 23, { market: 1 }),
      go('Tow call, up the mountain', 23, { tow: 1 }),
      ...(here === 'city' ? [] : [go('Downtown', 19)]),
      ...(here === 'express' ? [] : [go('The expressway', 20)]),
      go('The big city', 25),
      { text: 'Shops and hangouts', then: say('Which one?', stops) },
      ...(job ? [{ text: job.title, then: ask(G, job, () => leave({ step: 15, o: { job } })) }] : []),
    ]),
  );
}
