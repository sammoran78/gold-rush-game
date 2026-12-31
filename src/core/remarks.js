// What people call out as you pass, depending on how you are getting on. Lines are invented.
// Each entry: [when, what they say], which can be worked out from the game. `g` is the game and `p` is what is happening around you.
import { HORSE, HORSE_FROM } from './home.js';

export const REMARKS = [
  [(g) => g.s.starving !== null, 'You look terrible! Get some food into you.'],
  [(g) => g.hungry, 'You’re pale as a ghost. When did you last eat?'],
  [(g, p) => p.wet, 'Good digging weather, this. Soft as butter.'],
  [(g) => g.s.specks >= 40, 'That’s a heavy purse. Keep it out of sight!'],
  [(g) => g.year === 1854 && !g.s.licence, 'Have you got your paper? They’re checking today.'],
  [(g) => g.needsLicence, 'Ten days without gold, and they still want the licence money!'],
  [(g) => g.s.wearing.hat === 'top', 'Ooh, look at the fancy hat!'],
  [(g) => g.s.wearing.dog, 'What a smart dog you have.'],
  [(g) => g.s.home >= 3, 'I saw your cottage. Very grand!'],
  [(g) => g.s.home === 2, 'A hut of your own! You’re going up in the world.'],
  [(g) => g.s.health < 75, 'All that mutton is doing you no good. Try some greens.'],
  [(g) => g.s.horse, (g) => (g.s.names.horse ? `That’s a fine horse! ${g.s.names.horse}, is it?` : 'That’s a fine horse!')],
  [(g) => g.year >= HORSE_FROM && !g.s.horse && g.s.pence >= HORSE, 'You could buy a horse with that much money. Ask around at your camp.'],
  [(g) => g.year >= 1855, 'The coach wants a driver. Know anything about horses?'],
  [(g) => g.year <= 1852 && g.yabbies && g.s.energy < 60, 'Hungry? There are yabbies in the creek. Jump on one!'],
  [(g) => g.year === 1853, 'Hardly a yabby left. Look at the colour of that water.'],
  [(g) => g.s.load >= g.full, 'Full bucket? Get it to the creek!'],
  [(g) => g.s.finds.length >= 3, 'You’re the one who digs up all those odd things.'],
  [(g, p) => p.dusk && g.year === 1854, 'See those five bright stars over the hill? That’s the Southern Cross.'],
  [(g, p) => p.dusk, 'Nearly dark. Time to put the billy on.'],
  [(g) => g.s.found >= 100, 'They say you’ve found an ounce already!'],
];
export const remarks = (game, around, used) => REMARKS.map(([when, text]) => { const line = typeof text === 'function' ? text(game) : text; return !used.has(line) && when(game, around) ? line : null; }).filter(Boolean);
