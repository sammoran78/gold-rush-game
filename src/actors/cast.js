// Everyone in the valley: how they look, where they stand, and what they say each year.
// Lines are invented. The Wadawurrung and Chinese characters are placeholders for consultants to review.
import { COACH, HILL } from '../world/terrain.js';

const { PI } = Math;
const uniform = { shirt: '#34486b', trousers: '#ddd0b4', cap: '#34486b', braces: false };
export const YOU = { shirt: '#d8432f', trousers: '#4d6379', skin: '#e2a57c', hair: '#6b3f24', hat: '#9a6b38', scarf: '#f0c04c' };
export const TROOPER = { ...uniform, action: 'ride', skin: '#e2a57c', hair: '#6b3f24' };
export const ROBBERS = [
  { shirt: '#4b3a4a', trousers: '#33302f', skin: '#d79a74', hair: '#2f201a', hat: '#2e2522', mask: '#b23a2e', braces: false },
  { shirt: '#3c4a3a', trousers: '#4a3a2e', skin: '#e2a57c', hair: '#6b3f24', hat: '#4a3526', mask: '#3f5f8a', braces: false, size: 1.1 },
];

// `from` and `to` are the first and last years someone is here. `signs` means they will sign the petition,
// `digs` that they will join your team in 1858, and
// `sells` lists the food they have.
export const CAST = [
  {
    id: 'smith', at: [-10.95, -1.8, 0.9], reach: 2.6, signs: true,
    look: { action: 'hammer', shirt: '#e8dcc0', trousers: '#5a4a3d', skin: '#d79a74', hair: '#8b8078', beard: '#a49a90', apron: '#7a4a2c', size: 1.1 },
    says: {
      1851: 'Every new chum needs a shovel. I’ll do well here.', 1852: 'Forty tools to sharpen before dark!', 1853: 'A licence costs the same if you strike it rich or find nothing.',
      1854: 'I built this shop on sharp shovels, not on gold.', 1855: 'I never dug an ounce, and look at my shop now. The diggers made me rich.', 1858: 'They’ll need stronger picks for a nugget that size.',
    },
  },
  {
    id: 'keeper', at: [-5.3, -1.6, 0.25], reach: 2.6, sells: ['damper', 'mutton'],
    look: { shirt: '#4f7d78', trousers: '#4f7d78', skirt: '#4f7d78', skin: '#e8b490', hair: '#7c3f22', apron: '#f0e4c8', bun: true, braces: false },
    says: {
      1851: 'Bring me gold and I’ll weigh it fairly.', 1852: 'Flour, tea, boots. I can’t keep the shelves full.', 1853: 'I’ve moved out of the tent. Real walls at last!',
      1854: 'My customers are angry. They pay and pay, and they can’t vote.', 1855: 'I came with one cart of goods. Now I run my own shop.', 1858: 'The whole town is talking about Bakery Hill.',
    },
  },
  {
    id: 'officer', at: [-0.3, -2.7, 0.1], reach: 2.6, route: [[-0.3, -2.7], [-1.4, -2.4]], pace: 1.1,
    look: { ...uniform, action: 'idle', skin: '#e2a57c', hair: '#8b8078', beard: '#8b8078', size: 1.08 },
    says: {
      1851: 'I’ve come to collect the licence money.', 1852: 'Thirty shillings a month, gold or no gold.', 1853: 'A petition? I’ll pass it on.',
      1854: 'Orders are orders. We check licences twice a week now.', 1855: 'No more hunts. I sleep better, to be honest.', 1858: 'Twenty-two men carried that claim. Good luck to them.',
    },
  },
  {
    id: 'trader', at: [-5.4, 4.4, 0.9], reach: 2.4, sells: ['eel'],
    look: { shirt: '#8b5e3d', trousers: '#6b5138', skin: '#8a5a3e', hair: '#241814', cloak: '#85766a', braces: false, phase: 0.4 },
    says: {
      1851: 'This is Wadawurrung Country. The sheep came first, and now you.', 1852: 'You leave holes everywhere. My people walk here at night, you know.', 1853: 'Everyone asks me the way through the bush. Nobody asks what they’re doing to it.',
      1854: 'No eels this year. The creek ran clear before the diggers came.', 1855: 'The trees are gone and the creek is mud. We are still here.', 1858: 'All this gold came out of our Country. We never sold it.',
    },
  },
  {
    id: 'gardener', from: 1852, at: [-14.6, -2.5, 0.2], reach: 3.3, sells: ['stew'],
    look: { shirt: '#56708a', trousers: '#4a4f57', skin: '#dba67c', hair: '#201713', hat: '#b08a55', apron: '#cdbb92', braces: false, phase: 2 },
    says: {
      1852: 'I dig in the mornings and garden in the evenings.', 1853: 'Fresh cabbages! They sell faster than gold comes out of the ground.', 1854: 'I pay for a licence too, like everyone else.',
      1855: 'I pay the same as you for a miner’s right. Why should my brother pay £10 to get here?', 1858: 'We’ve dug here and fed this town for six years. This is our home too.',
    },
  },
  {
    id: 'guard', from: 1852, at: [4.7, -3.4, -0.2], reach: 2.7,
    look: { ...uniform, skin: '#c98d66', hair: '#3a261c', phase: 1.3 },
    says: {
      1852: 'We take gold to Melbourne under guard, for one shilling an ounce.', 1853: 'After the McIvor robbery, we ride with our eyes open.', 1854: 'One shilling an ounce, and it gets there.',
      1855: 'Quiet roads this year, thank goodness.', 1858: 'I wouldn’t like to lift that nugget onto my cart.',
    },
  },
  {
    id: 'buyer', from: 1853, at: [COACH.x + 1.9, COACH.z - 1.6, PI + 0.3], reach: 2.7,
    look: { shirt: '#3f4a45', trousers: '#33383a', skin: '#e2a57c', hair: '#a8662f', beard: '#a8662f', hat: '#2f2a28', scarf: '#c9a24a', braces: false, phase: 2.2 },
    says: { 1853: 'I pay Melbourne prices, if your gold gets this far.', 1854: 'Melbourne prices here!', 1855: 'You should see Melbourne. Streets of new stone buildings, all paid for with gold.', 1858: 'They say that nugget will go all the way to London.' },
  },
  {
    id: 'mate1', at: [8.4, -2.9, -1], reach: 2.2, signs: true, digs: true,
    look: { action: 'dig', shirt: '#b8742f', trousers: '#4a4f57', skin: '#d79a74', hair: '#2f201a', hat: '#4b372b' },
    says: { 1851: 'Gold lies deep, mate. Dig through the clay to the gravel.', 1852: 'I sailed for three months to stand in this mud.', 1853: 'Put my name down. Thirty shillings is too much!', 1854: 'If you hear “Joe!”, run.', 1855: 'I can vote now. First time in my life!', 1858: 'I dug right beside it for a year. A year!' },
  },
  {
    id: 'mate2', at: [1.6, 10.4, 2.4], reach: 2.2, signs: true, digs: true,
    look: { action: 'dig', shirt: '#8a8a55', trousers: '#5e4b3a', skin: '#c98d66', hair: '#3a261c', hat: '#6b4a30', beard: '#3a261c', phase: 0.7 },
    says: { 1851: 'I left my sheep to dig. So did my boss.', 1852: 'Ballarat’s getting crowded.', 1853: 'I’ll sign. We pay the tax but get no say.', 1854: 'They fined my brother £5 because he left his licence in his tent.', 1855: 'My brother was at the stockade. He won’t talk about it.', 1858: 'Companies own the deep mines now. I work for wages.' },
  },
  {
    id: 'mate3', from: 1852, to: 1855, at: [-12.8, 9.4, 0.8], reach: 2.2, signs: true, digs: true,
    look: { action: 'dig', shirt: '#5a7390', trousers: '#5e4b3a', skin: '#a86f4b', hair: '#241814', hat: '#8a6238', phase: 1.4 },
    says: { 1852: 'I was in California for the rush there. Same mud, new hats.', 1853: 'Give me that pen. I’ll sign!', 1854: 'There’s a meeting on Bakery Hill. Look for the blue flag.', 1855: 'One pound a year, and a vote. We won that.' },
  },
  {
    id: 'brother', from: 1858, at: [-12.8, 9.4, 0.8], reach: 2.2, digs: true,
    look: { action: 'dig', shirt: '#7a8f6a', trousers: '#4a4f57', skin: '#dba67c', hair: '#201713', hat: '#b08a55', phase: 1.4 },
    says: { 1858: 'I’m Lee Wing’s brother. I walked here from Robe, and my boots didn’t make it.' },
  },
  {
    id: 'winder', from: 1853, at: [-5.9, 11.4, 2.6], reach: 2.7,
    look: { shirt: '#6f7f8c', trousers: '#4a4038', skin: '#c08a62', hair: '#1f1713', hat: '#c9ab72', scarf: '#b5441f', phase: 0.9 },
    says: { 1853: 'The gold’s getting deeper. I wind the rope, you dig, and we share.', 1854: 'I’ll wind you up fast if I hear “Joe!”', 1855: 'We spent weeks on one shaft and found nothing. The next one paid for it all.', 1858: 'The companies have steam engines now. I still trust my own two arms.' },
  },
  {
    id: 'annie', from: 1852, at: [8.8, 11.6, 3.8], reach: 2.2, route: [[8.8, 11.6], [12.8, 11.2], [11.6, 8]], pace: 3.2,
    look: { shirt: '#c9583f', trousers: '#c9583f', skirt: '#c9583f', skin: '#e8b490', hair: '#a8662f', bun: true, apron: '#f3e6c8', braces: false, size: 0.72, phase: 0.3 },
    says: { 1852: 'I’m Annie. I bet I can beat you to that flag!', 1853: 'Ma says a tent is fine until it rains.', 1854: 'I can hear the troopers’ horses before anyone.', 1855: 'There’s a school now. I’d rather race.', 1858: 'I’m nearly grown, but I’m still faster than you.' },
  },
  // The crowd at the meeting on Bakery Hill
  ...[[-2.2, 1.6, '#a8402c', '#6b4a30'], [-0.6, 2.7, '#e8dcc0', '#a77f4c'], [1.3, 2.5, '#5f6f4a', '#4b372b'], [2.5, 1.1, '#7a5a7c', null]].map(([x, z, shirt, hat], i) => ({
    id: `crowd${i}`, from: 1854, to: 1855, at: [HILL.x + x, HILL.z + z, Math.atan2(-x, -z)], reach: 0,
    look: hat ? { shirt, trousers: '#5e4b3a', skin: ['#e2a57c', '#d79a74', '#c98d66'][i], hair: '#3a261c', hat, phase: i }
      : { shirt, trousers: shirt, skirt: shirt, skin: '#e8b490', hair: '#a8662f', bun: true, braces: false, phase: i },
    says: {},
  })),
];
// `route` is a short walk, kept clear of other people so nobody blocks anyone, that someone does while you are busy elsewhere, at `pace` metres a second.
export const here = (who, year) => year >= (who.from ?? 0) && year <= (who.to ?? 9999);
