// Hard choices. Each one is invented, and what you choose comes back to you in a later year.
// `pence` is what the choice gives or costs you. `echo` is the year it comes back, and what happens then.
export const DILEMMAS = [
  {
    id: 'purse', year: 1851, title: 'A lost purse', text: 'You find a purse with 2 shillings in it, lying by the creek. Nobody is looking.',
    options: [
      { id: 'back', label: 'Hand it in at the store', pence: 0, deed: 'I found a lost purse and handed it in.' },
      { id: 'keep', label: 'Keep it', pence: 24, deed: 'I found a lost purse and kept the money.' },
    ],
    echo: {
      year: 1852,
      back: { title: 'The purse’s owner', text: 'A digger shakes your hand. “You gave my purse back when I had nothing else. I’ve struck gold since. Here, take 3 shillings.”', pence: 36 },
      keep: { title: 'The purse’s owner', text: 'You hear that a digger lost his last 2 shillings by the creek, and had to walk all the way back to Geelong.', pence: 0 },
    },
  },
  {
    id: 'family', year: 1852, title: 'A hungry family', text: 'A family has just walked here from the ship. They have no food and nowhere to sleep.',
    options: [
      { id: 'share', label: 'Give them 6d for a meal', pence: -6, deed: 'I bought a meal for a family who had just arrived.' },
      { id: 'pass', label: 'Wish them luck', pence: 0, deed: 'I met a hungry family, and wished them luck.' },
    ],
    echo: {
      year: 1853,
      share: { title: 'The family is back', text: '“You fed us on our first night!” They run a bakery tent now, and they pay you back with 2 shillings.', pence: 24 },
      pass: { title: 'The family moved on', text: 'You ask after the family you met last year. They left for Bendigo, and nobody knows how they got on.', pence: 0 },
    },
  },
  {
    id: 'eels', year: 1853, title: 'The eel pool', text: '“That’s where the eels rest on their way up the creek,” says the Wadawurrung woman. “Your dirt is filling the pool. Will you wash it somewhere else?”',
    options: [
      { id: 'move', label: 'Carry my dirt further away', pence: 0, deed: 'I stopped washing my dirt in the eel pool.' },
      { id: 'stay', label: 'Keep washing here, it’s quicker', pence: 18, deed: 'I kept washing my dirt in the eel pool, because it was quicker.' },
    ],
    echo: {
      year: 1855,
      move: { title: 'The eel pool is gone', text: '“You moved when I asked, and I remember that,” says the Wadawurrung woman. “But thousands of others didn’t. One digger can’t save a creek.”', pence: 0 },
      stay: { title: 'The eel pool is gone', text: 'The pool is full of mud now, and no eels come. “You said it was quicker,” says the Wadawurrung woman. She has nothing more to say to you.', pence: 0 },
    },
  },
  {
    id: 'inform', year: 1854, title: 'A trooper’s offer', text: '“Tell me which of your mates has no licence,” whispers a trooper, “and there’s 5 shillings in it for you.”',
    options: [
      { id: 'silent', label: 'Say nothing', pence: 0, deed: 'A trooper offered me money to inform on my mates. I said nothing.' },
      { id: 'tell', label: 'Tell the trooper', pence: 60, deed: 'I took 5 shillings from a trooper and told on my mates.' },
    ],
    echo: {
      year: 1855,
      silent: { title: 'A mate remembers', text: '“That trooper asked all of us. You kept quiet, and so did I.” Your mate shares a lucky find with you: 4 shillings.', pence: 48 },
      tell: { title: 'Word gets round', text: 'A digger turns away as you walk past. He was fined £5 last year, and he knows who told.', pence: 0 },
    },
  },
];
const option = (d, id) => d.options.find((o) => o.id === id);
// What is waiting for you this year: a new choice, or an old one coming back. Null when there is nothing.
export function waiting(s, year) {
  const back = DILEMMAS.find((d) => d.echo.year === year && s.chosen[d.id] && !s.chosen[d.id].told);
  if (back) return { echo: true, ...back.echo[s.chosen[back.id].option], id: back.id };
  const now = DILEMMAS.find((d) => d.year === year && !s.chosen[d.id]);
  return now ? { ...now, echo: false, options: now.options.filter((o) => s.pence + o.pence >= 0) } : null;
}
export const deedOf = (key) => { const [id, o] = key.split(':'); return option(DILEMMAS.find((d) => d.id === id), o).deed; };
export const priceOf = (id, o) => option(DILEMMAS.find((d) => d.id === id), o).pence;
