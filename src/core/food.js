// Food and hunger. What people ate, and who sold it, is sourced; prices and amounts are made up for play.
// Diggers lived on damper, mutton and tea, which made them ill over time. Fresh food kept them well.
// `energy` is how much a meal gives you now. `health` raises or lowers the most energy you can hold.
export const FOODS = {
  damper: { name: 'Damper and tea', price: 6, energy: 20, health: -6, from: 1851, note: 'Fills a gap' },
  mutton: { name: 'Mutton and damper', price: 12, energy: 45, health: -8, from: 1851, note: 'Filling, but bad for you day after day' },
  eel: { name: 'Roast eel', price: 15, energy: 45, health: 15, from: 1851, to: 1853, note: 'Fresh and good for you' },
  stew: { name: 'Fresh vegetable stew', price: 20, energy: 70, health: 40, from: 1852, note: 'The best food on the diggings' },
};
export const served = (id, year) => year >= FOODS[id].from && year <= (FOODS[id].to ?? 9999); // no eels once the creek is mud; the year is made up for play
export const FULL = 100, WEAKEST = 40; // the most energy anyone can hold, and the least a bad diet leaves you
export const RESTED = 70; // the least you start a new chapter with
export const DIG = 4, DIG_STEEL = 2.5, DIG_FIRST = 2.8; // energy for one shovelful, and in 1851 while you are learning
export const HUNGER = 0.1; // energy lost each second just from living
export const HUNGRY = 36; // below this you slow down
export const STARVE = 60; // seconds from no energy to passing out
export const DIET = {
  text: 'Most diggers lived on mutton, damper and tea, and it made many of them ill. Chinese gardeners grew fresh vegetables, which helped prevent scurvy. Wadawurrung people sold eels to the diggers.',
  source: ['SBS Gold', 'https://www.sbs.com.au/gold/daily-life-on-the-diggings/'],
};
