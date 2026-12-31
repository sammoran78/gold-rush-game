// What kind of digger were you? Worked out at the end, from what you wrote in your diary.
// Each entry: [name, why, the deeds that count towards it]. Earlier entries win a tie.
const KINDS = [
  ['The Good Neighbour', 'You looked after people, even when it cost you.', ['purse:back', 'family:share', 'inform:silent', 'guide', 'sheep', 'many']],
  ['The Daredevil', 'If you could climb it, race it, ride it or jump off it, you did.', ['bounce', 'swing', 'annie', 'magpie', 'drove', 'horse', 'escaped']],
  ['The Campaigner', 'You wanted a fair go for everyone on the diggings.', ['sign', 'join', 'inform:silent', 'scales', 'right']],
  ['The Treasure Hunter', 'Nothing stayed buried for long with you around.', ['lucky', 'rainbow', 'streak', 'shaft', 'bedrock', 'finds']],
  ['The Home Maker', 'You turned a muddy patch of ground into a home.', ['home1', 'home2', 'home3', 'song', 'yabbies']],
  ['The Fortune Seeker', 'You came for gold, and you kept your eyes on it.', ['purse:keep', 'inform:tell', 'family:pass', 'coach', 'escort', 'stay', 'big']],
];
export function kindOf(s) {
  const done = new Set([...s.diary.map((d) => d.id), ...(s.finds.length > 5 ? ['finds'] : [])]);
  const score = ([, , deeds]) => deeds.filter((d) => done.has(d)).length / deeds.length;
  const [name, why] = KINDS.reduce((best, k) => (score(k) > score(best) ? k : best));
  return { name, why };
}
export const KIND_DEEDS = KINDS.flatMap(([, , deeds]) => deeds);
