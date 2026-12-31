// Extra things to try, kept in the journal. Each is earned by something written in your diary.
// `from` is the year a badge first shows up in the journal, so the list grows as you go.
export const BADGES = [
  { id: 'sheep', name: 'Good shepherd', hint: 'Chase a runaway sheep back to camp' },
  { id: 'guide', from: 1852, name: 'Friendly face', hint: 'Show a newcomer the way, in 1852 or 1853' },
  { id: 'annie', from: 1852, name: 'Fast feet', hint: 'Beat Annie in a race, from 1852' },
  { id: 'bounce', name: 'Tent bouncer', hint: 'Bounce 5 times on a tent without touching the ground' },
  { id: 'swing', name: 'Creek flyer', hint: 'Let go of the rope swing and land across the creek, before 1854' },
  { id: 'yabbies', from: 1852, name: 'Creek hunter', hint: 'Jump on 3 yabbies in the creek, before the water turns muddy' },
  { id: 'magpie', from: 1852, name: 'Magpie boss', hint: 'Jump at a magpie as it swoops. They nest in the trees' },
  { id: 'rainbow', from: 1852, name: 'End of the rainbow', hint: 'After rain, dig where a rainbow ends' },
  { id: 'song', from: 1852, name: 'Fireside star', hint: 'In the evening, play a tune at your camp' },
  { id: 'streak', from: 1852, name: 'Golden hands', hint: 'Wash 3 buckets perfectly in a row' },
  { id: 'lucky', from: 1852, name: 'Lucky strike', hint: 'Find a nugget deep in a hole, with new steel on your shovel' },
  { id: 'scales', from: 1853, name: 'Sharp eyes', hint: 'Catch the storekeeper’s scales weighing short' },
  { id: 'shaft', from: 1855, name: 'Deep digger', hint: 'Bring gold up from the deep shaft, from 1855' },
  { id: 'escaped', from: 1854, name: 'Too quick for them', hint: 'Get away from a licence hunt in 1854' },
  { id: 'drove', from: 1855, name: 'Coach driver', hint: 'Drive the Melbourne coach, from 1855' },
  { id: 'horse', from: 1855, name: 'In the saddle', hint: 'Buy a horse at your camp, from 1855' },
  { id: 'home3', from: 1852, name: 'Home builder', hint: 'Build a timber cottage' },
  { id: 'finds', name: 'Treasure hunter', hint: 'Dig up all 12 buried finds' },
];
export const badges = (s, finds) => BADGES.map((b) => ({ ...b, won: b.id === 'finds' ? s.finds.length >= finds : s.diary.some((d) => d.id === b.id) }));
export const showing = (all, year) => all.filter((b) => b.won || (b.from ?? 0) <= year);
