// Your own story, written down as it happens, so you can look back on it and copy it out for class.
import { CHAPTERS } from './chapters.js';
import { deedOf } from './dilemmas.js';
import { kindOf } from './title.js';
import { money, ounces } from './money.js';

export const DEEDS = {
  gold: 'I washed my first gold.', steel: 'I put new steel on my shovel.', cradle: 'I bought a cradle and washed twice as much dirt.',
  escort: 'I sent my gold to Melbourne under guard.', coach: 'I carried my own gold to the Melbourne coach and sold it.', robbed: 'Bushrangers stole my gold on the road.',
  sign: 'I gathered names for the petition against the licence.', bedrock: 'I dug all the way down to solid rock.', licence: 'I paid for a gold licence, whether I found gold or not.',
  caught: 'A trooper caught me without a licence, and I was fined.', escaped: 'I got away from a licence hunt.', join: 'I stood with the diggers under the Eureka flag.', stay: 'I stayed at my claim when the diggers met at the flag.',
  right: 'I bought a miner’s right, and got a vote.', big: 'I voted for bigger claims.', many: 'I voted for smaller claims, so more people could dig.', shaft: 'I dug at the bottom of a deep shaft by candlelight.', scales: 'I caught the storekeeper’s scales weighing short.',
  home1: 'I moved into a canvas tent.', home2: 'I built a bark hut.', home3: 'I built a timber cottage with a vegetable patch.', annie: 'I beat Annie in a race.', song: 'I played a tune by the campfire while the neighbours danced.', helped: 'The storekeeper gave me a free meal when I had nothing.', rainbow: 'I found gold at the end of a rainbow.', lucky: 'I dug up a nugget from deep in a hole.', streak: 'I washed three buckets in a row without losing a speck.', guide: 'I showed a lost newcomer the way.', horse: 'I bought a horse of my own.', bounce: 'I bounced on a tent until its owner shouted at me.', swing: 'I flew right across the creek from a rope swing.', yabbies: 'I caught yabbies in the creek and cooked them for dinner.', magpie: 'I scared off a swooping magpie.', drove: 'I drove the coach along the rough road to Melbourne.', sheep: 'I chased a runaway sheep home.',
  letter: 'Lee Wing told me about the £10 tax on Chinese passengers.', country: 'I heard what the diggings had done to Wadawurrung Country.', support: 'I signed the Chinese miners’ petition to support them.',
  hungry: 'I ran out of food and nearly passed out.', nugget: 'I helped dig up the Welcome Nugget.',
};
export const deed = (id) => (id.includes(':') ? deedOf(id) : DEEDS[id]);
export const QUESTIONS = [
  'Who did best out of the gold rush: the diggers, the shopkeepers, or someone else? Why?',
  'Who lost the most, and what did they lose?',
  'Was the licence fair? What would you have done in 1854?',
];
// The whole story as plain text.
export function story(s) {
  const lines = [];
  for (const c of CHAPTERS.slice(0, s.chapter + 1)) {
    const mine = s.diary.filter((d) => d.year === c.year).map((d) => deed(d.id));
    lines.push(`${c.year}: ${c.real.headline}`, `What really happened: ${c.real.text} (${c.real.source[0]}, ${c.real.source[1]})`, `Someone who was there: “${c.real.voice.words}” (${c.real.voice.who}, ${c.real.voice.source[1]})`, `My story: ${mine.join(' ') || 'I looked around and learned the ropes.'}`, '');
  }
  return [...lines, ...(s.finished ? [`What kind of digger was I? ${kindOf(s).name}. ${kindOf(s).why}`] : []), `I found ${ounces(s.found)} of gold and have ${money(s.pence)}.`, '', 'To think about:', ...QUESTIONS.map((q, i) => `${i + 1}. ${q}`)].join('\n');
}
