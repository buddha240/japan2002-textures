// A flip phone with a charm on it. Friends text about nothing much, somebody has a part for sale, somebody could use a hand.
// Nothing in here is late, counts down or asks where you've been. Read it or don't. All fiction.
import { clue } from './hunt.js';
import { sale } from './board.js';
import { PARTS } from './parts.js';
import { JOBS, take } from './jobs.js';
import { capIcon, CAPS } from './goods.js';
import { yen } from './save.js';
import { SPOT_COUNT } from './nights.js';
import { partIcon } from './goods.js';
import { lots, mine, bid, buyNow } from './auction.js';
import { request, friends } from './extras.js';
let beeped = 0;
import { VENUES } from './places.js';
const $ = (id) => document.getElementById(id);
let G,
  view = 'home',
  at = 0,
  gap = 14,
  got = 0,
  night = 0,
  toast = 0,
  ring = 0;

// [who, when it can come, the text, [[what you type, what comes back]...]]. Each of these comes once
const ONCE = [
  [
    'Dex',
    (s) => s.flags.p === 5,
    'hey its dex. found you an old phone at work so we can text you. everybody has your number now',
    [
      ['thank you!!', 'no problem. see you tonight'],
      ['whose was it', 'been in the lost and found for a year. its yours now'],
    ],
  ],
  [
    'Tasha',
    (s) => s.flags.p === 5,
    'hey its tasha! testing',
    [
      ['it works!', 'awesome. now i can bug you all the time'],
      ['hi tasha', 'hiii'],
    ],
  ],
  [
    'Kenji',
    (s) => s.flags.p === 5,
    "Hey, it's Kenji. Save my number! (^_^)",
    [
      ['got it', 'Cool. Text me if you need anything.'],
      ['(^_^)', 'You learned it already!'],
    ],
  ],
  [
    'Mio',
    (s) => s.flags.p === 5 && s.night > 1,
    "It's Mio. You did well last night.",
    [
      ['thanks! i kept spinning', 'Everybody does at first. It gets easier.'],
      ['are you going tonight?', 'Yes, see you there.'],
    ],
  ],
  [
    'Dex',
    (s) => s.damage > 0.3,
    'saw your car this morning. what did you hit lol',
    [
      ['the wall', 'yeah that wall gets everybody'],
      ['dont ask', 'haha ok'],
    ],
  ],
  [
    'Tasha',
    (s) => s.damage > 0.6,
    'your poor bumper!! want help putting it back on?',
    [
      ['yes please', 'ok ill bring zip ties'],
      ['i kind of like it', 'honestly me too'],
    ],
  ],
  [
    'Mr. Sato',
    (s) => s.night > 1,
    '仕事があるなら、いつでも来い。\n"If you need money, there is always work at the shop."',
    [['thank you!', 'おう。\n"Anytime."']],
  ],
  [
    'Kenji',
    (s) => s.night > 2,
    'Random question. Are school buses really yellow in America?',
    [
      ['yeah they are', 'Cool. I thought that was only in movies.'],
      ['more like orange', 'Really? Now I want to see one.'],
    ],
  ],
  [
    'Mio',
    (s) => s.night > 2,
    'Really nice night out. A few of us are at the sea wall if you want to come.',
    [
      ['on my way', 'Okay, see you soon.'],
      ['maybe later', 'No problem.'],
    ],
  ],
  [
    'Tasha',
    (s) => s.night > 2,
    'i miss american cereal so much. did you bring any',
    [
      ['i have one box left', 'I WILL TRADE YOU ANYTHING'],
      ['sorry, i ate it', 'noooo'],
    ],
  ],
  [
    'Dex',
    (s) => s.night > 3,
    'moon mart has a new corn bread. its actually really good',
    [
      ['ill try it', 'get two'],
      ['corn in bread?', 'trust me'],
    ],
  ],
  [
    'Mom',
    (s) => s.night > 2,
    'Hi honey, your aunt showed me how to text! Are you eating enough? Love, Mom',
    [
      ['yes, the food is so good', 'Good! Send pictures. Love, Mom'],
      ['miss you mom', 'Miss you too. Love, Mom'],
    ],
  ],
  [
    'Mom',
    (s) => s.night > 5,
    'I saw a car like yours on the turnpike today and thought of you. Love, Mom',
    [['really? what color', 'Green! I waved at them. Love, Mom']],
  ],
  [
    'Kenji',
    (s) => s.hunts > 0,
    'You found the meet! Everybody was asking about your car.',
    [['what did you tell them', "I said it's from Mr. Sato's shop. He'll be happy."]],
  ],
  [
    'Tasha',
    (s) => s.parts.includes('open'),
    'was that you driving by?? that exhaust is so loud i love it',
    [
      ['sorry haha', 'dont be sorry its great'],
      ['yep that was me', 'knew it'],
    ],
  ],
  [
    'Mio',
    (s) => s.parts.includes('wing'),
    'I saw the new wing. It looks good.',
    [
      ['thanks!', 'Did Kenji help you put it on?'],
      ['does it do anything?', 'Not really, but it looks good.'],
    ],
  ],
  [
    'Kenji',
    (s) => s.ride && s.ride !== 's0',
    'You got a new car?? I need to see it tonight!',
    [['ill bring it', 'Nice! Can I drive it?']],
  ],
  [
    'Dex',
    (s) => s.home,
    'hows the new house? need any furniture? theres always free stuff on base',
    [
      ['a couch would be great', 'ill find you one'],
      ['im good, thanks', 'cool, let me know'],
    ],
  ],
  [
    'Tasha',
    (s) => s.home,
    'whos turn is it to do the dishes',
    [
      ['kenjis', 'thats what he said about you lol'],
      ['mine, sorry', 'its ok i already did them'],
    ],
  ],
  [
    'Mio',
    (s) => s.plow,
    'Thanks for clearing the snow at the store. That was nice of you.',
    [['no problem', 'I owe you a coffee.']],
  ],
  [
    'Squid man',
    (s) => s.squid,
    'イカ、うまかったか？\n"How was the squid?"',
    [['it was great!', 'よかった。また来いよ。\n"Good! Come by again."']],
  ],
  [
    'Kenji',
    (s) => s.flags.p === 5 && !G.pics?.length,
    'Did you find the camera in your bag? Press K, or Camera, and take some pictures tonight!',
    [['will do', 'Get one of my car, please!']],
  ],
  [
    'Kenji',
    (s) => G.pics?.length > 2,
    'I got your photos developed. Some of them are really good!',
    [['can i see?', "I'll bring them tonight."]],
  ],
  [
    'Tasha',
    (s) => G.pics?.length > 5,
    'can i have a copy of the one with my car',
    [
      ['of course', 'youre the best'],
      ['which one?', 'all of them haha'],
    ],
  ],
  ['Dex', (s) => s.look?.slice(5, 9).some(Boolean), 'the stickers look good. way faster now', [['obviously', 'haha']]],
  [
    'Kenji',
    (s) => s.look?.[0],
    'I like the new paint! What color is that?',
    [['whatever mr sato had', 'Ha, same with mine.']],
  ],
  [
    'Tasha',
    (s) => (s.spots || []).length >= SPOT_COUNT,
    'you found every photo spot?? ok you are officially the photographer now',
    [['pay me in snacks', 'deal']],
  ],
  [
    'Mr. Sato',
    (s) => s.night > 2,
    '山で落ちた車があったら、トラックで行ってくれるか？\n"People go in the ditch up in the mountains. Take the flatbed when you like. Tow call, on your phone."',
    [['sure, i can do that', '助かる。\n"That helps."']],
  ],
];
// and these come around again, a different handful every night
const ANY = [
  ['Tasha', 'anybody want food later?'],
  ['Dex', 'just got off work. heading to the lot in a bit'],
  ['Kenji', "I'm at Moon Mart. Does anybody want anything?"],
  ['Mio', 'I put new tires on today. I want to try them tonight.'],
  ['Tasha', 'gonna be a little late, washing the car'],
  ['Dex', 'anyone else going to the docks tonight?'],
  ['Kenji', "I'm finished at the shop! See you soon."],
  ['Mio', "I'm at the sea wall with a coffee. Come by if you want."],
  ['Tasha', 'turn on the radio, this song is so good'],
  ['Dex', 'no plans tonight. just gonna drive around. come with if you want'],
  ['Kenji', "There's a cat sleeping on my car. I guess I'll be late."],
  ['Mio', "It's so clear out tonight. Good night for a drive."],
  ['Tasha', 'dex just stalled in front of everybody lol'],
  ['Dex', 'do not listen to tasha'],
  ['Kenji', "I just washed my car, so it's probably going to rain."],
  ['Mio', 'I drove down to the beach. The road is really empty tonight.'],
  ['Tasha', 'i had way too much coffee. who wants to race'],
  ['Dex', 'hoshiya before the docks? im starving'],
  ['Kenji', 'Yes to Hoshiya!'],
  ['Mio', 'Be careful near the harbor, the road is a bit wet.'],
];
const SKY = {
  snow: [
    ['Mio', "It's snowing. Go slow on the way over."],
    ['Kenji', "It's snowing! We have to go to the docks!"],
  ],
  rain: [
    ['Tasha', 'its raining! drifting is gonna be so easy tonight'],
    ['Dex', 'raining pretty good. drive safe'],
  ],
};
// somebody wants you to come out. Go tonight, another night, or never
const INVITES = [
  ['Kenji', 'There is a night car show at the old market hall. Want to come look?', 'show'],
  ['Tasha', 'night market tonight!! i need taiyaki. you in?', 'market'],
  ['Dex', 'some guys are setting off fireworks by the port. bring your lighter, theres sparklers', 'fire'],
  ['Mio', 'I am parked at the sea wall with the window down. Pull up next to me if you like.', 'windows'],
  ['Mr. Sato', '店の裏で冷たいお茶を飲んでる。\n"Cold tea behind the shop. Come sit."', 'shop'],
  ['Kenji', 'Karaoke at Utahime, room three. You have to sing one.', 'karaoke'],
  ['Dex', 'rc drift day at the warehouse. i entered. dont laugh', 'rc'],
  ['Tasha', 'everyone is parked under the expressway. it smells like flowers and exhaust', 'under'],
];
const S = () => G.save,
  F = () => S().flags,
  box = () => (S().texts ||= []);
const read = (m) => {
  if (m.k === 'o') {
    const q = ONCE[m.i];
    return { who: q[0], text: q[2], re: q[3] || [] };
  }
  if (m.k === 'i') {
    const q = INVITES[m.i];
    return { who: q[0], text: q[1], at: q[2], re: [] };
  }
  if (m.k === 'a') {
    const q = ANY[m.i];
    return { who: q[0], text: q[1], re: [] };
  }
  if (m.k === 'w') {
    const q = SKY[m.w]?.[m.i];
    return { who: q?.[0] || 'Dex', text: q?.[1] || '', re: [] };
  }
  if (m.k === 'm')
    return {
      who: 'Dex',
      text: `theres a meet somewhere tonight. somebody told me: ${clue({ ...S(), night: m.n }, 2)}`,
      re: [],
    };
  const j = JOBS({ ...S(), night: m.n, dropped: 0, fetched: 0 })[m.i];
  return j
    ? {
        who: j.kind === 'drop' ? 'Kenji' : 'Dex',
        job: m.n === S().night && JOBS(S()).find((q) => q.id === j.id),
        text:
          j.kind === 'drop'
            ? `Mr. Sato needs ${j.what} dropped off at ${j.where}. It pays ${yen(j.pay)}. Do you want to do it?`
            : `somebody from the board lands tonight, ${j.tag} from ${j.from}. can you pick them up at the gate? ${yen(j.pay)} for gas`,
        re: [],
      }
    : { who: 'Kenji', text: "Never mind, it's taken care of!", re: [] };
};
function pickNext() {
  const s = S(),
    b = box(),
    had = (k, i) => b.some((m) => m.k === k && m.i === i && (k === 'o' || m.n === s.night)),
    n = s.night,
    sky = G.weatherAt?.('lot');
  const once = ONCE.map((q, i) => i).filter((i) => !(s.heard ||= []).includes(i) && ONCE[i][1](s));
  if (once.length && (got % 2 === 0 || once[0] < 3)) {
    s.heard.push(once[0]);
    return { k: 'o', i: once[0] };
  }
  if (n > 1 && got >= 1 && !b.some((m) => m.k === 'i' && m.n === n)) return { k: 'i', i: (n - 2) % INVITES.length };
  if (n > 1) {
    const j = JOBS(s);
    for (let i = 0; i < j.length; i++) if (!had('j', i)) return { k: 'j', i };
    if (!had('m', 0)) return { k: 'm', i: 0 };
  }
  const w = sky?.snowy ? 'snow' : sky?.rainy ? 'rain' : '';
  if (w && !b.some((m) => m.k === 'w' && m.n === n)) return { k: 'w', w, i: n % 2 };
  const i = (n * 7 + got * 3) % ANY.length;
  return had('a', i) ? null : { k: 'a', i };
}
// numbers instead of words, the way it was done before everybody had a phone: who, the code, what it means
const PAGES = [
  ['Kenji', '0840', 'おはよう. Good morning.'],
  ['Tasha', '4649', 'よろしく. Be good to me.'],
  ['Dex', '10105', '今どこ. Where are you?'],
  ['Mio', '0833', 'おやすみ. Good night.'],
  ['Kenji', '724106', '何してる. What are you doing?'],
  ['Tasha', '39', 'サンキュー. Thank you.'],
  ['Dex', '889', 'はやく. Hurry up.'],
];
// one or two beeps a night
function beep() {
  const s = S(),
    i = (s.night + (s.pages?.length || 0)) % PAGES.length;
  s.pages = [...(s.pages || []), i].slice(-8);
  s.pageNew = 1;
  G.store();
  G.audio?.buzz?.(1);
  $('ptoast').replaceChildren(
    Object.assign(document.createElement('b'), { textContent: 'Pager' }),
    ` ${PAGES[i][1]}  (${PAGES[i][0]})`,
  );
  $('ptoast').className = 'on';
  toast = 5;
}
function arrive() {
  const m = pickNext();
  if (!m) {
    got = 9;
    return;
  }
  m.n = S().night;
  m.r = 0;
  box().push(m);
  if (box().length > 40) box().shift();
  got++;
  G.store();
  const q = read(m);
  G.audio?.buzz?.(S().ring || 0);
  G.rumble(0, 0.25, 220);
  $('ptoast').replaceChildren(
    Object.assign(document.createElement('b'), { textContent: q.who }),
    ' ' + cut(G.called(G.both(q.text)[1])),
  );
  $('ptoast').className = 'on';
  toast = 5;
  dot();
}
const cut = (x) => (x.length > 60 ? x.slice(0, 57).replace(/\s\S*$/, '') + '...' : x);
const fresh = () => box().filter((m) => !m.r).length,
  dot = () => {
    $('ph').classList.toggle('new', fresh() > 0);
  };
const el = (n, o, ...kids) => {
    const e = Object.assign(document.createElement(n), o);
    e.append(...kids);
    return e;
  },
  btn = (text, f, cls = '') => el('button', { textContent: text, className: cls, onclick: f });
const TUNES = ['Beep', 'Chirp', 'Slow bell', 'Off'];
function show(v, arg) {
  view = v;
  const L = $('plist'),
    s = S(),
    b = box();
  let kids = [],
    back = 'home';
  if (v === 'home') {
    back = null;
    const n = fresh();
    kids = [
      btn(`Texts${n ? `   ${n} new` : ''}`, () => show('list')),
      btn('Tonight', () => show('tonight')),
      btn('For sale', () => show('sale')),
      btn('Auctions  たぬきオク', () => show('auc')),
      ...(G.trip ? [btn('Bus to a track', () => show('bus'))] : []),
      ...(G.trip
        ? [
            btn(S().trip?.tow ? 'Tow call: carry on' : S().trip ? 'Road trip: carry on' : 'Marketplace', () => {
              phone.shut();
              G.trip({ step: 23, o: S().trip?.tow ? { tow: 1 } : { market: 1 } });
            }),
            ...(S().trip?.tow
              ? []
              : [
                  btn('Tow call', () => {
                    phone.shut();
                    G.trip({ step: 23, o: { tow: 1 } });
                  }),
                ]),
          ]
        : []),
      ...(G.pics?.length
        ? [
            btn(`Photos   ${G.pics.length}`, () => {
              phone.shut();
              G.album?.();
            }),
          ]
        : []),
      btn(`Pager${s.pageNew ? '   new' : ''}`, () => show('pager')),
      btn('Radio request line', () => show('request')),
      btn(`Ring: ${TUNES[s.ring || 0]}`, () => {
        s.ring = ((s.ring || 0) + 1) % 4;
        G.store();
        G.audio?.buzz?.(s.ring);
        show('home', 'ring');
      }),
      btn('Close', () => phone.shut()),
    ];
  }
  if (v === 'list')
    kids = b.length
      ? [...b].reverse().map((m) => {
          const q = read(m);
          return btn(
            `${m.r ? '' : '● '}${q.who}: ${G.called(G.both(q.text)[1])}`,
            () => {
              m.r = 1;
              G.store();
              dot();
              show('one', m);
            },
            'cutoff',
          );
        })
      : [el('p', { textContent: 'No texts yet.' })];
  if (v === 'one') {
    back = 'list';
    const q = read(arg),
      a = arg.a != null && q.re[arg.a];
    kids = [el('h3', { textContent: q.who }), el('p', { textContent: G.called(G.both(q.text)[1]) })];
    if (a)
      kids.push(el('p', { className: 'me', textContent: a[0] }), el('p', { textContent: G.called(G.both(a[1])[1]) }));
    else
      q.re.forEach((x, i) =>
        kids.push(
          btn(
            x[0],
            () => {
              arg.a = i;
              G.store();
              G.audio?.key?.();
              show('one', arg);
            },
            're',
          ),
        ),
      );
    if (q.at && arg.n === S().night && G.trip)
      kids.push(
        btn(
          'On my way',
          () => {
            phone.shut();
            G.trip({ step: 21, o: { at: q.at } });
          },
          're',
        ),
      );
    else if (q.at) kids.push(el('p', { textContent: 'It is in Travel whenever you feel like it.' }));
    if (q.job)
      kids.push(
        btn(
          G.trip ? "Sure. I'll go now" : "Sure, I'll get to it",
          () => {
            if (G.trip) {
              take(G, q.job);
              phone.shut();
              G.trip({ step: 15, o: { job: q.job } });
            } else {
              G.audio?.key?.();
              kids.at(-1)?.remove?.();
              L.append(
                el('p', { textContent: 'No rush! You can start it from "Around town" at the lot, or from the board.' }),
              );
            }
          },
          're',
        ),
      );
  }
  if (v === 'tonight') {
    const j = JOBS(s);
    kids = [
      el('p', {
        textContent:
          s.night > 1
            ? `There is a meet at one of the tracks. ${clue(s, 2)}`
            : 'Hanging out at the lot, then the docks.',
      }),
      ...(j.length ? [el('p', { textContent: `Jobs: ${j.map((q) => q.title.toLowerCase()).join('; ')}.` })] : []),
      el('p', { textContent: `Photo spots found: ${(s.spots || []).length} of ${SPOT_COUNT}.` }),
      el('p', { textContent: 'Or just go for a drive.' }),
    ];
  }
  if (v === 'sale') {
    const q = sale(s),
      had = s.sale === s.night;
    kids = [
      el('h3', { textContent: `${PARTS[q.id].name}, ${yen(q.price)}` }),
      el('p', { textContent: had ? 'Sold. To you.' : `From ${q.who}. ${PARTS[q.id].short}` }),
    ];
    if (!had)
      kids.push(
        btn(
          s.cash < q.price ? `You have ${yen(s.cash)}. Another night` : "I'll take it",
          () => {
            if (s.cash < q.price) return;
            s.cash -= q.price;
            s.trunk.push(q.id);
            s.sale = s.night;
            G.store();
            G.audio?.coin?.();
            show('sale');
          },
          're',
        ),
      );
  }
  if (v === 'pager') {
    s.pageNew = 0;
    G.store();
    const l = s.pages || [];
    kids = [
      el('h3', { textContent: 'ポケベル PAGER' }),
      ...(l.length
        ? [...l].reverse().map((i) => el('p', { textContent: `${PAGES[i][0]}  ${PAGES[i][1]}\n${PAGES[i][2]}` }))
        : [el('p', { textContent: 'No numbers yet.' })]),
    ];
  }
  if (v === 'request')
    kids = [
      el('h3', { textContent: 'Night Line 78.2' }),
      el('p', { textContent: 'Who is the next song for?' }),
      ...friends.map((n) =>
        btn(n, () => {
          phone.shut();
          request(G, n);
        }),
      ),
    ];
  if (v === 'bus')
    kids = [
      el('h3', { textContent: 'バス BUS' }),
      el('p', { textContent: 'Ride out and watch from the fence. No car needed.' }),
      ...Object.entries(VENUES).map(([id, q]) =>
        btn(
          q.name,
          () => {
            phone.shut();
            G.trip?.({ step: 23, o: { route: id, bus: 1 } });
          },
          'cutoff',
        ),
      ),
    ];
  if (v === 'auc') {
    kids = [
      el('h3', { textContent: 'たぬきオク TANUKI AUCTION' }),
      el('p', { textContent: `Used parts, sent to you. You have ${yen(s.cash)}.` }),
      ...lots(s).map((q) =>
        btn(
          `${PARTS[q.id].name}  ${s.auc.won.includes(q.key) ? '落札 won' : mine(s, q.id) ? 'have it' : yen(q.now)}`,
          () => show('lot', q.key),
          'cutoff',
        ),
      ),
    ];
  }
  if (v === 'lot') {
    back = 'auc';
    const q = lots(s).find((l) => l.key === arg.key || l.key === arg),
      pic = el('canvas', { width: 64, height: 64 });
    pic.style.cssText = 'width:56px;height:56px;margin:0 6px;flex:none;image-rendering:pixelated';
    partIcon(q.id)(pic.getContext('2d'), 32, 32);
    const done = mine(s, q.id),
      act = (f, how) => () => {
        const said = f(s, q);
        G.store();
        if (mine(s, q.id)) G.audio?.coin?.();
        show('lot', { key: q.key, said, how });
      };
    // the price and the buttons go first, so they are on the little screen without scrolling
    kids = [
      el('h3', { textContent: PARTS[q.id].name }),
      el('p', { textContent: arg.said || (done ? 'You have one already.' : `Now ${yen(q.now)}, ${q.bids} bids.`) }),
      ...(done
        ? []
        : [
            btn(`入札 Bid ${yen(q.now + q.step)}`, act(bid, 0), 're'),
            btn(`即決 Buy now ${yen(q.buy)}`, act(buyNow, 1), 're'),
          ]),
      pic,
      el('p', { textContent: `${q.jp} ${q.shape}. ${PARTS[q.id].short}\n${q.who}: ${q.say}` }),
    ];
  }
  if (back) kids.push(btn('Back', () => show(back)));
  L.replaceChildren(...kids);
  L.scrollTop = 0;
  const f = [...L.querySelectorAll('button')];
  (arg === 'ring' ? f.at(-2) : (arg?.how != null && f[arg.how]) || f[0])?.focus({ preventScroll: true });
  if (v === 'one') L.scrollTop = 0;
  $('pbar').textContent = `▂▄▆  ${G.placeName?.() || ''}`;
}
export const phone = {
  open: false,
  init(g) {
    G = g;
    $('ph').onclick = () => this.toggle();
  },
  seen: dot,
  can: () => G.mode === 'story' && G.foot && !G.busy && F().p === 5 && !!G.placeName?.(),
  toggle() {
    if (this.open) this.shut();
    else if (this.can()) {
      this.open = true;
      G.busy = true;
      G.keys.clear();
      G.prompt();
      $('ptoast').className = '';
      $('phone').hidden = false;
      const c = $('charm').getContext('2d'),
        k = S().caps.at(-1);
      c.clearRect(0, 0, 32, 32);
      if (k != null && CAPS[k]) capIcon(k, 1)(c);
      G.audio?.flip?.(1);
      show('home');
    }
  },
  shut() {
    if (!this.open) return;
    this.open = false;
    $('phone').hidden = true;
    G.busy = false;
    G.audio?.flip?.(0);
    document.activeElement?.blur?.();
  },
  back() {
    if (view === 'home') this.shut();
    else show(view === 'one' ? 'list' : 'home');
  },
  // now and then, while you're out: a few a night, and never when you're in the middle of something
  tick(dt, place) {
    if (toast > 0 && (toast -= dt) <= 0) $('ptoast').className = '';
    $('ph').hidden = !(this.open || this.can());
    if (!place || G.mode !== 'story' || F().p !== 5) return;
    const n = S().night;
    if (n !== night) {
      night = n;
      got = box().filter((m) => m.n === n).length;
      beeped = 0;
      at = 0;
      gap = 10;
      dot();
    }
    if (G.busy || got > 5) return;
    at += dt;
    if (!beeped && got >= 2 && at > 20) {
      beeped = 1;
      return beep();
    }
    if (at > gap) {
      at = 0;
      gap = 45 + Math.random() * 50;
      arrive();
    }
  },
  poke: arrive,
  texts: () => box().map(read),
  all: () => ({ once: ONCE.length, any: ANY.length }),
};
