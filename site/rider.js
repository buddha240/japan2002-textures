// Somebody from the house in the other seat. They say something now and then, and mostly just look out of the window
export const RIDERS = ['Dex', 'Kenji', 'Mio', 'Tasha'];
const HELLO = {
  Dex: "shotgun. i'm not moving, so dont ask",
  Kenji: 'Good night for it. Go wherever you like.',
  Mio: 'Can I come? I will be quiet. Mostly.',
  Tasha: 'ok but im picking the music',
};
const SAY = {
  Dex: {
    any: ['is there a konbini coming up? asking for me', 'this car is so much cooler from the inside'],
    coast: ['yo the water. look. you can see boats'],
    mountain: ['dont look down. why did i look down'],
    city: ['every one of those signs is food. probably'],
  },
  Kenji: {
    any: ['No rush. The road is not going anywhere.', 'She sounds healthy tonight.'],
    coast: ['Smell that? Low tide. Window up, maybe.'],
    mountain: ['Brake before the bend, then enjoy it.'],
    city: ['I used to know a good noodle place down here somewhere.'],
  },
  Mio: {
    any: ['I like this part, when nobody is talking.', 'Can you turn it up? Just this song.'],
    coast: ['The lights go all the way across.'],
    mountain: ['There are so many stars up here.'],
    city: ['I like reading the signs as they go past.'],
  },
  Tasha: {
    any: ['i got snacks. you cant have the good one', 'take the next one. or dont. im not driving'],
    coast: ['ok this is actually really pretty'],
    mountain: ['if a deer comes out im screaming'],
    city: ['we should get crepes. is it too late for crepes'],
  },
};
const KIND = { coast: 'coast', harbour: 'coast', mountain: 'mountain', forest: 'mountain', city: 'city', town: 'city' };
let wait = 0,
  who = '',
  n = 0;
export function riderTick(G, dt, driving, kind) {
  const name = G.save.rider;
  if (!name || !driving || G.busy) return;
  if (name !== who) [who, wait, n] = [name, 8, -1];
  if ((wait -= dt) > 0) return;
  wait = 45 + Math.random() * 50;
  if (n++ < 0) return G.sub(name, HELLO[name], 4.5);
  const set = SAY[name],
    lines = [...(set[KIND[kind]] || []), ...set.any];
  G.sub(name, lines[n % lines.length], 4.5);
}
