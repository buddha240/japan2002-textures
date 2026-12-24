// The rest of the story: one night each for Tasha, Kenji, Mio, Mr. Sato and Dex, then you decide to stay, and it carries on.
// All of it is fiction and all of it lives here, so any line can change without touching the game.
// Nothing runs out. A night waits until you say yes to it, and the last night only comes when you say so.
import { swap } from './parts.js';
let G;
export const bind = (g) => {
  G = g;
};
const L = (who, ...text) => text.map((q) => ({ who, text: q })),
  pick = (who, text, ...choices) => ({ who, text, choices }),
  opt = (text, ...then) => ({ text, then: then.flat() });
const S = () => G.save,
  T = () => (G.save.story ||= { n: 0, st: 0, last: 1, end: '', bye: [] });

export const BEATS = [
  {
    id: 'door',
    who: 'Tasha',
    at: 'gear',
    go: { step: 7 },
    goal: 'Talk to Tasha. She needs a hand with a car door',
    yes: "Sure, let's go",
    there: 'Talk to Tasha, over by the body parts',
    ask: () =>
      L(
        'Tasha',
        'Hey, are you busy? My passenger door is falling apart.',
        'Second Gear has one that fits. Can you help me carry it?',
      ),
    scene: () => [
      ...L(
        'Tasha',
        "This is it. It's gray and there's a little dent, but it's straight.",
        "My dad's in the Air Force, so we moved every couple of years. I started fixing cars because it was something I could do anywhere.",
      ),
      pick(
        'Tasha',
        "This one's the first car I've kept for more than a year.",
        opt(
          'How long have you had it?',
          L('Tasha', "Three years. It was two broken cars when I got it. Now it's one car that mostly works."),
        ),
        opt(
          'Why so many colors?',
          L('Tasha', "Because paint costs money and used panels don't. I kind of like it now."),
        ),
      ),
      ...L(
        'Tasha',
        "Four thousand yen, that's a good price. Grab that end.",
        "Thanks for coming. I'll buy you a drink when we get back.",
      ),
    ],
    page: 'door',
    wall: () => [
      ...L('Tasha', "The door's on. It even closes."),
      ...L('Kenji', "It's a different gray from the front."),
      ...L('Tasha', "I know. I don't care."),
    ],
  },

  {
    id: 'library',
    who: 'Kenji',
    at: 'fox',
    go: { step: 8, o: { id: 'fox' } },
    goal: 'Talk to Kenji about the drift event',
    yes: "I'm coming",
    there: 'Slide a lap if you like. Then stop next to Kenji to talk',
    hello: [
      ['Kenji', "I'm on next. I'm really nervous."],
      ['Dex', "You'll be fine. Just don't look at the scoreboard."],
      ['Kenji', "Okay. Don't look at the scoreboard."],
    ],
    ask: () => [
      ...L(
        'Kenji',
        'I signed up for the drift event at Fox Hill. My first one.',
        "I haven't told my parents. They think I'm studying at the library.",
      ),
      ...L('Kenji', "Can you come? I'd feel better if you were there."),
    ],
    scene: () => [
      ...L(
        'Kenji',
        "I got seventy-eight points! I thought I'd get fifty!",
        'Then I looked at the scoreboard and drove onto the grass.',
      ),
      { who: '', text: 'A woman walks up behind Kenji with a lunch box.' },
      { who: "Kenji's mother", text: '図書館にいるんじゃなかったの？\n"I thought you were at the library."' },
      ...L('Kenji', 'Mom?! How did you know?'),
      {
        who: "Kenji's mother",
        text: 'タイヤの請求書がうちに届いたのよ。\n"The bill for your tires came to the house."',
      },
      pick(
        '',
        'Kenji looks at you for help.',
        opt('"Seventy-eight is really good"', {
          who: "Kenji's mother",
          text: 'そうなの？ すごいじゃない。\n"Is it? Well done, then."',
        }),
        opt('"Nice to meet you"', {
          who: "Kenji's mother",
          text: 'はじめまして。お腹すいてない？\n"Nice to meet you too. Are you hungry?"',
        }),
      ),
      ...L('Kenji', "She's not even mad. She made lunch for all of us.", "I should've told her a long time ago."),
    ],
    page: 'library',
    wall: () => [
      ...L('Dex', "Seventy-eight on your first try. That's great, Kenji."),
      ...L('Kenji', 'Thanks. My mom wants to come to the next one.'),
      ...L('Mio', 'She should. Bring more lunch.'),
    ],
  },

  {
    id: 'forty',
    who: 'Mio',
    at: 'crow',
    go: { step: 8, o: { id: 'crow' } },
    goal: 'Talk to Mio, waiting by her car',
    yes: "Yeah, I'm in",
    there: '',
    hello: [
      ['Mio', 'Follow me down. Stay on your side of the road.'],
      ['Mio', "We'll stop at the bottom and get a coffee."],
    ],
    ask: () =>
      L(
        'Mio',
        "I'm going to drive Crow Pass tonight. Want to come?",
        "There's something I want to ask you, but it can wait until we get there.",
      ),
    scene: () => [
      ...L(
        'Mio',
        'I love this road. My dad drove the snow plow up here, and I used to ride along with him.',
        'So, the thing I wanted to ask you. A race team in Tochigi offered me a job for next year.',
      ),
      pick(
        'Mio',
        "I haven't told anybody else yet.",
        opt("That's amazing!", L('Mio', "Thanks. I'm still a little shocked.")),
        opt('Are you going to take it?', L('Mio', "I think so. I'm nervous about it.")),
      ),
      ...L('Mio', "I'd have to move, and everybody I know is here."),
      pick(
        'Mio',
        'What would you do?',
        opt('I would go', L('Mio', "Yeah. I think I'd regret it if I didn't.")),
        opt("It's only a few hours away", L('Mio', "That's true. I could come back on weekends.")),
      ),
      ...L('Mio', "Thanks for listening. Come on, I'll get the coffee."),
    ],
    page: 'forty',
    wall: () => [
      ...L('Dex', 'How was Crow Pass?'),
      ...L('Mio', 'Good. No traffic at all.'),
      ...L('Dex', "I should've come along."),
    ],
  },

  {
    id: 'keys',
    who: 'Mr. Sato',
    at: 'docks',
    go: { step: 5 },
    goal: 'Talk to Mr. Sato. He wants to come to the docks',
    yes: 'Sure, come along',
    there: 'Park, get out, and talk to Mr. Sato',
    ask: () => [
      {
        who: 'Mr. Sato',
        text: '今夜、港へ行くのか。俺も行く。\n"Are you going to the docks tonight? I\'m coming too."',
      },
      ...L(
        'Kenji',
        'Really? You never come out with us!',
        ...(S().ride === 's0' ? [] : ['He wants to see the old Sylvan. Take that one tonight.']),
      ),
    ],
    scene: () => [
      {
        who: 'Mr. Sato',
        text: 'この車、昔は俺のだった。ちょっと乗せてくれ。\n"This used to be my car, you know. Can I take it for a drive?"',
        choices: [
          opt('Sure, here are the keys'),
          opt('You can drift?', { who: 'Mr. Sato', text: '昔はな。見てろ。\n"I used to. Watch."' }),
        ],
      },
    ],
    watch: [
      ['Dex', 'Wait, is Mr. Sato drifting?'],
      ['Kenji', 'I had no idea he could do this.'],
      ['Mio', "He's really good. Look how smooth that is."],
      ['Tasha', "Two years I've known him and he never said a word!"],
      ['Kenji', 'This is the best night ever.'],
    ],
    after: () => [
      {
        who: 'Mr. Sato',
        text: '若い頃は毎晩、峠に行ってた。娘が生まれてやめたんだ。\n"I was up in the mountains every night when I was young. I stopped when my daughter was born."',
      },
      { who: 'Mr. Sato', text: 'いい車だろ。大事にしてくれ。\n"It\'s a good car. Take care of it."' },
    ],
    page: 'keys',
    wall: () => [
      ...L('Tasha', "I still can't believe Mr. Sato can drive like that."),
      ...L('Kenji', 'I asked him to teach me. He said maybe, if I clean the shop.'),
      ...L('Dex', "So that's a yes."),
    ],
  },

  {
    id: 'letter',
    who: 'Dex',
    at: 'hawk',
    go: { step: 8, o: { id: 'hawk', host: 'Dex' } },
    goal: 'Talk to Dex. He wants to drive up Hawk Ridge',
    yes: "Let's do it",
    there: '',
    hello: [
      ['Dex', "Okay, I'll lead. I've never been up here, so don't laugh if I miss a turn."],
      ['Dex', 'They say the view from the top is great.'],
    ],
    ask: () =>
      L(
        'Dex',
        "I've been here four years and I've never been to the top of Hawk Ridge. Want to go tonight?",
        "Also, I got some news from work. I'll tell you when we get there.",
      ),
    scene: () => [
      ...L(
        'Dex',
        'Wow. Okay, Kenji was right about this place.',
        "So, the news. My job on the base ends in September. I'd have to go back to Ohio.",
      ),
      pick(
        'Dex',
        "I don't really want to leave.",
        opt('Have you told the others?', L('Dex', "Not yet. I'll tell them tonight.")),
        opt(
          'Could you stay?',
          L(
            'Dex',
            "Maybe. Mr. Sato needs somebody at the shop who speaks English. I thought he was joking, but I don't think he was.",
          ),
        ),
      ),
      ...L('Dex', "Anyway, I'm glad you came out here. It's been a really good summer."),
    ],
    page: 'letter',
    wall: () => [
      ...L('Dex', 'So, my job on the base ends in September.'),
      ...L('Kenji', 'What? Are you leaving?'),
      ...L('Dex', "I'm trying not to. Mr. Sato said he might need somebody."),
      ...L('Tasha', 'Then take it! You basically live at that shop anyway.'),
      ...L('Mio', "I'd like it if you stayed."),
    ],
  },
];
const LAST = BEATS.length,
  SEATS = ['Tasha', 'Kenji', 'Mio', 'Mr. Sato', 'Dex'];
const BYE = {
  Tasha: () => [
    pick(
      'Tasha',
      "I can't believe it's your last night already.",
      opt("I'll be back", L('Tasha', "You'd better. I'll email you pictures of the car until then.")),
      opt("I don't want to go", L('Tasha', "Then don't! I'm serious. But okay, let's have a good night first.")),
    ),
  ],
  Kenji: () => [
    ...L('Kenji', 'My mom made you food for the plane. She says airplane food is terrible.'),
    pick(
      'Kenji',
      'Will you still be on the message board?',
      opt('Every day', L('Kenji', "Good! I'll post photos from the next event.")),
      opt('You should visit New Jersey', L('Kenji', "I'd love to. I'll start saving money.")),
    ),
  ],
  Mio: () => [
    ...L('Mio', 'I said yes to the team. I start in spring.'),
    pick(
      'Mio',
      'You should come and watch.',
      opt('I will, I promise', L('Mio', "Good. I'll save you a seat.")),
      opt('Congratulations', L('Mio', 'Thank you. And your driving got a lot better this summer.')),
    ),
  ],
  'Mr. Sato': () => [
    { who: 'Mr. Sato', text: '車はもうお前のだ。金はいい。\n"The car is yours now. You don\'t owe me anything."' },
    { who: 'Mr. Sato', text: 'よく働いてくれたな。ありがとう。\n"You worked hard. Thank you."' },
  ],
  Dex: () => L('Dex', "It's gonna be weird without you around. Come on, one more run at the docks."),
};
const lastWall = () => [
  ...L('Kenji', 'Here comes the sun.'),
  ...L('Tasha', "I'm so tired. Worth it, though."),
  ...L('Dex', "I talked to Mr. Sato. I got the job at the shop, so I'm staying."),
  ...L('Mio', "Really? That's great!"),
  ...L('Dex', 'Yeah. I start Monday.'),
];
const FLY = () => [
  ...L('Dex', "Okay. I'll drive you to the airport."),
  ...L('Kenji', 'Come back next summer. Please.'),
  { who: 'Mr. Sato', text: '車は預かっておく。\n"I\'ll look after your car until then."' },
];
const STAY = () => [
  ...L('Tasha', "Wait, seriously? You're staying?!"),
  ...L('Kenji', "There's a phone right by the store. Call the airline!"),
  { who: 'Mr. Sato', text: '仕事ならあるぞ。\n"I have work for you, if you want it."' },
];
const CALLS = [
  () => [
    ...L('Mom', "Hi, honey! It's so good to hear you. Are you eating okay?"),
    pick(
      'Mom',
      'And are you getting any sleep?',
      opt('Not really', L('Mom', 'I figured. Well, have fun, but please be careful.')),
      opt("Yeah, I'm fine", L('Mom', 'Good. Call me again this weekend, okay?')),
    ),
  ],
  () => [
    ...L('Mom', "Hi! Your dad says hello. He's been reading your car magazines."),
    pick(
      'Mom',
      'He wants to know how the car is running.',
      opt("It's running great", L('Mom', "I'll tell him. He'll be happy.")),
      opt("It's been in the shop a lot", L('Mom', "He says that's what happens with old cars.")),
    ),
  ],
  () => [
    ...L('Mom', 'You sound happy. Is it nice there?'),
    pick(
      'Mom',
      'What have you been up to?',
      opt('Driving around with friends', L('Mom', 'That sounds fun. Say hi to them for me.')),
      opt('Working at a garage', L('Mom', 'Really? Good for you!')),
    ),
  ],
];
// what people say on nights when nothing special is going on
const TALK = {
  Dex: [
    "Long shift today. I'm glad to be out here.",
    "I'm starving. Do you want to grab something from the store?",
    "The weather's perfect for a drive tonight.",
  ],
  Kenji: [
    "I washed my car this morning. It's already dirty.",
    "I'm saving up for new wheels. Maybe next month.",
    "I watched a drift video last night and I think I know what I'm doing wrong.",
  ],
  Mio: [
    "I put new tires on. They're really good.",
    'You were a lot smoother last time. Nice.',
    'The road was empty on the way here. It was great.',
  ],
  Tasha: [
    'Somebody offered to buy my car today. No way.',
    'Want to race later? Loser buys drinks.',
    "My car's making a new noise. I'm going to ignore it for now.",
  ],
};
const SETTLED = {
  Dex: ["Working for Mr. Sato is great. I sweep a lot, but it's great.", "I still can't believe we both stayed."],
  Kenji: [
    'My mom wants you to come over for dinner this week.',
    'Now that you live here, you can come to every event.',
  ],
  Mio: ["I start with the team in spring. I'm excited.", 'Let me know if you want to practice this week.'],
  Tasha: ["So you're a local now. How does it feel?", "I'm glad you stayed. It'd be boring around here."],
};
const WALLS = [
  () => [
    ...L('Kenji', 'I have to open the shop at ten.'),
    ...L('Tasha', "It's five in the morning, Kenji."),
    ...L('Kenji', "I know. I'm going to be so tired."),
  ],
  () => [...L('Mio', "It's going to be a nice day."), ...L('Dex', "And I'm going to sleep through all of it.")],
  () => [...L('Dex', 'The fishing boats are coming back in.'), ...L('Tasha', 'They work all night too.')],
  () => [
    ...L('Tasha', 'What day is it today?'),
    ...L('Mio', "I think it's Thursday."),
    ...L('Tasha', 'Oh no. I have work.'),
  ],
];

export const story = {
  get on() {
    return !!G && G.mode !== 'meet' && S().night > 1;
  },
  T,
  // whose night it is, if anybody's: waiting to be asked, or already on the way
  beat() {
    if (!this.on) return null;
    const q = T();
    return q.n < LAST && (q.st === 1 || q.last < S().night) ? BEATS[q.n] : null;
  },
  // the scene that belongs to this place right now
  here(at) {
    const b = this.beat();
    return b && T().st === 1 && b.at === at ? b : null;
  },
  get told() {
    return T().n >= LAST;
  },
  // the old goodbye night. Nothing starts it any more; only a save that was already in it finishes it
  get final() {
    return this.on && this.told && T().st === 1 && !T().end;
  },
  get stayed() {
    return T().end === 'stay';
  },
  finish(b) {
    const q = T();
    q.n++;
    q.st = 0;
    q.last = S().night;
    G.catchItem(b.page);
    G.store();
  },
  // who that is about, or nobody when it's about your car
  who() {
    const b = this.beat(),
      q = T();
    return b ? b.who : this.final ? SEATS.find((n) => !q.bye.includes(n)) || '' : 'Dex';
  },
  goal() {
    const b = this.beat(),
      q = T();
    if (b) return q.st ? `Talk to ${b.who} when you are ready to go` : b.goal;
    if (this.final) {
      const left = SEATS.filter((n) => !q.bye.includes(n));
      return left.length
        ? `Last night. Say goodbye: ${left.join(', ')}`
        : 'Get in your car. One more time to the docks';
    }
    if (this.on && this.told && !q.end && q.last < S().night)
      return 'Hang out as long as you like. Dex wants to ask you something';
    return '';
  },
  // what somebody says in the lot when it's their night, or the last one. go(where) drives off
  ask(n, go) {
    const b = this.beat(),
      q = T();
    if (b?.who === n) {
      const again = q.st === 1,
        l = again
          ? [
              n === 'Mr. Sato'
                ? { who: n, text: '行くか？\n"Ready to go?"' }
                : {
                    who: n,
                    text: {
                      Tasha: 'Can you still help me with that door?',
                      Kenji: 'Are you ready to go to Fox Hill?',
                      Mio: 'Want to go now?',
                      Dex: 'So, Hawk Ridge?',
                    }[n],
                  },
            ]
          : b.ask();
      l[l.length - 1].choices = [
        {
          text: b.yes,
          do: () => {
            q.st = 1;
            if (b.id === 'keys' && S().ride !== 's0') swap(S(), 's0');
            G.store();
            go(b.go);
          },
        },
        { text: 'Not tonight' },
      ];
      return l;
    }
    if (this.final && !q.bye.includes(n)) {
      q.bye.push(n);
      G.store();
      return BYE[n]();
    }
    // open ended: there is no last night. Once the story nights are done, you decide to stay
    if (n === 'Dex' && this.on && this.told && !q.end && q.last < S().night)
      return [
        ...L('Dex', "Hey, isn't your flight home coming up?"),
        pick(
          'Dex',
          'So are you getting on it?',
          {
            text: "I'm not going. I'm staying",
            then: [...L('Dex', 'Seriously? Nice. Call them before you change your mind.'), ...this.cancel()],
            do: () => {
              q.end = 'stay';
              q.st = 2;
              q.last = S().night;
              G.catchItem('ticket');
              G.store();
            },
          },
          { text: 'Ask me later', then: L('Dex', "No rush. It's not going anywhere.") },
        ),
      ];
    return null;
  },
  small(n) {
    if (!this.on) return null;
    const a = this.stayed ? [...SETTLED[n], ...TALK[n]] : TALK[n],
      f = G.save.flags,
      k = `s${n}`;
    f[k] = (f[k] ?? S().night) + 1;
    return L(n, a[f[k] % a.length]);
  },
  // sitting on the wall in the morning
  wall() {
    const q = T(),
      n = S().night;
    if (n === 1) return null;
    if (this.final)
      return [
        ...lastWall(),
        pick(
          'Dex',
          "So, your flight's at noon. What do you want to do?",
          {
            text: 'Fly home',
            then: FLY(),
            do: () => {
              q.end = 'fly';
            },
          },
          {
            text: 'Cancel the flight and stay here',
            then: STAY(),
            do: () => {
              q.end = 'stay';
            },
          },
        ),
      ];
    return q.last === n && q.n > 0 && !q.end ? BEATS[q.n - 1].wall() : WALLS[n % WALLS.length]();
  },
  call() {
    const c = CALLS[S().night % CALLS.length];
    return S().night === 1 ? null : c();
  },
  // the two phone calls that go with staying
  cancel: () => [
    {
      who: 'Airline',
      text: "You'd like to cancel today's flight? Do you want to pick a new date?",
      choices: [
        opt("I'll call you back", { who: 'Airline', text: 'No problem. Enjoy your stay!' }),
        opt("No, I'm staying here", { who: 'Airline', text: "Okay, it's canceled. Have a great time!" }),
      ],
    },
    ...L('Mom', 'Hello? Is everything okay?'),
    pick(
      'Mom',
      "Shouldn't you be at the airport?",
      opt(
        "I'm going to stay a while",
        L('Mom', "I had a feeling you'd say that. Okay. Call me every Sunday, and be careful."),
      ),
    ),
  ],
  end() {
    return T().end === 'stay'
      ? {
          title: 'You stayed',
          next: 'Another night',
          text: 'You canceled the flight. Dex started at the shop on Monday, and Mr. Sato found some work for you too.\n\nIt is still summer, and everybody is meeting up again tonight.',
        }
      : {
          title: 'Home',
          next: 'One more night',
          text: 'You are back in New Jersey, and the message board is busier than ever.\n\nken13: 81 points today!! My mom came to watch.\n\ntasha_drops: we miss you! the car still runs, barely\n\nmio: First practice with the team was good. Come and see us.\n\ndex_ohio: mr sato washed your car today. it is waiting for you\n\nYou can go back for another night any time.',
        };
  },
};

// done driving for tonight: the house, or back to the lot to watch the sun come up. The first and last nights always end at the lot
export function wayHome(g, ch, leave, must) {
  if (g.mode === 'meet' || g.save.night < 2 || story.final) return [{ who: '', text: '', do: leave }];
  const way =
    ch.id === 'track' && g.save.came
      ? [
          {
            text: 'Drive home the same road',
            do: () => {
              ch.next = { step: 23, o: { route: g.save.came, back: 1 } };
              leave();
            },
          },
        ]
      : [];
  return [
    {
      who: '',
      text: 'Where to?',
      choices: [
        ...way,
        ...(ch.id === 'docks'
          ? [
              {
                text: 'Down to the car ferry',
                do: () => {
                  ch.next = { step: 22, o: { at: 'quay' } };
                  leave();
                },
              },
            ]
          : []),
        {
          text: 'Home',
          do: () => {
            ch.next = { step: 13, o: { late: 1 } };
            leave();
          },
        },
        {
          text: 'Back to the lot, with everybody',
          do: () => {
            ch.next = { step: 6 };
            leave();
          },
        },
        ...(must ? [] : [{ text: 'Keep driving' }]),
      ],
    },
  ];
}
export const heading = (g, ch, leave, must) => {
  const l = wayHome(g, ch, leave, must);
  if (l[0].do) leave();
  else g.talk(l);
};
