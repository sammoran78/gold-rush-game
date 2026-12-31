// The same creek in three years: what stands there, who is about, and what the screen says.
// Sources and open questions are in the project's history and curriculum check.
// Names, clothing and speech for Wadawurrung and Chinese characters are placeholders until consultants review them.
const smith = { action: 'hammer', shirt: '#e8dcc0', trousers: '#5a4a3d', skin: '#d79a74', hair: '#8b8078', beard: '#a49a90', apron: '#7a4a2c', size: 1.1 };
const keeper = { shirt: '#4f7d78', trousers: '#4f7d78', skirt: '#4f7d78', skin: '#e8b490', hair: '#7c3f22', apron: '#f0e4c8', bun: true, braces: false, phase: 1.3 };
const trader = { shirt: '#8b5e3d', trousers: '#6b5138', skin: '#8a5a3e', hair: '#241814', cloak: '#85766a', braces: false, phase: 0.4 };
const gardener = { shirt: '#56708a', trousers: '#4a4f57', skin: '#dba67c', hair: '#201713', hat: '#b08a55', apron: '#cdbb92', braces: false, phase: 2 };
const trooper = { shirt: '#34486b', trousers: '#ddd0b4', skin: '#e2a57c', hair: '#6b3f24', cap: '#34486b', braces: false, size: 1.1, phase: 0.9 };
const digger = {
  olive: { shirt: '#8a8a55', trousers: '#5e4b3a', skin: '#c98d66', hair: '#3a261c', hat: '#6b4a30', beard: '#3a261c' },
  cream: { shirt: '#e8dcc0', trousers: '#6b5138', skin: '#e2a57c', hair: '#a8662f', hat: '#a77f4c' },
  rust: { shirt: '#b8742f', trousers: '#4a4f57', skin: '#d79a74', hair: '#2f201a', hat: '#4b372b' },
  blue: { shirt: '#5a7390', trousers: '#5e4b3a', skin: '#a86f4b', hair: '#241814', hat: '#8a6238' },
  red: { shirt: '#a8402c', trousers: '#6b5138', skin: '#e2a57c', hair: '#a8662f', beard: '#a8662f', hat: '#6b4a30' },
};

// Props are [name, x, z, solid radius, scale]. People are [look, x, z, facing]; z 'edge' means at the water.
export const towns = {
  1851: {
    wear: 0,
    heaps: [[5.6, -1.4, 0.7]],
    hud: { gold: '0.12 oz', cash: '£1 4s', licence: '3 weeks left', sun: 0.22, time: 'Morning' },
    task: 'Find three specks of gold in the creek', done: '1 of 3',
    licence: { sum: 'one pound ten shillings', to: '1851', cost: '30 shillings' },
    props: [
      ['smith', -5.6, -2.3, 2.1], ['forge', -3.1, -2.1, 0.6], ['anvil', -3.35, -0.55, 0.42], ['tentShut', 3.8, -5, 1.6], ['claim', -0.75, 0.75, 0.25],
      ['sheep', 8.6, -3, 0.4], ['sheep', 9.8, -2.2, 0.4], ['sheep', 10.4, -3.8, 0.4], ['sheep', 6.4, 6.6, 0.4], ['sheep', -11.4, -1.4, 0.4],
    ],
    trees: [
      ['gum', -9.2, -4.8, 1.05], ['gumTall', 6.9, -5.6, 1], ['gum', -4, -7.4, 1], ['gumTall', 1.2, -7, 1.05], ['gum', 12.6, -6.2, 1], ['gumTall', -14.6, -5, 1],
      ['gum', 14.6, -2.6, 1], ['gumTall', -8.4, 8.4, 1], ['gum', 4.4, 7, 0.95], ['gum', 12.4, 4, 1], ['gumTall', -13.6, 1.8, 0.95], ['gum', -9.6, 1.6, 0.9],
      ['gumTall', -2.6, 8.6, 1], ['gum', 8.8, 5.4, 0.95], ['gum', -0.6, -5.6, 0.9], ['gumTall', 9.4, -5.4, 0.9],
    ],
    stumps: [[-7.6, 0.4]],
    people: [
      [{ ...smith, name: 'M. O’Reilly, shovel maker', says: 'Bring me a worn pick and I’ll put new steel on the point for two and six.' }, -3.9, -0.85, 0.75],
      [{ ...trader, name: 'Wadawurrung trader', says: 'The nights are cold here. I have warm possum-skin cloaks to trade.' }, 4.6, -2, -0.5],
      [{ ...digger.olive, action: 'pan', phase: 0.8 }, -4.3, 'edge', 0.15],
      [{ ...digger.cream, action: 'pan', phase: 2.1 }, 3.9, 'edge', -0.35],
    ],
    facts: ['A licence to dig cost 30 shillings a month from 1 September 1851, whether you found gold or not.', 'This is Wadawurrung Country. Sheep runs had already changed it before the gold rush began.'],
  },
  1853: {
    wear: 1,
    heaps: [[-9.5, 2.3, 1.2], [5.4, -1.5, 0.9], [-1, 8, 1.3], [9.6, 4.4, 1.3], [2.4, 7.4, 1], [-13, 11, 1.4]],
    hud: { gold: '1.42 oz', cash: '£2 10s 6d', licence: '5 days left', sun: 0.55, time: 'Afternoon' },
    task: 'Sell your gold at the general store', done: '',
    licence: { sum: 'one pound ten shillings', to: '1853', cost: '30 shillings' },
    props: [
      ['smithTimber', -5.6, -2.3, 2.1], ['forge', -2.9, -2.1, 0.6], ['anvil', -3.35, -0.55, 0.42], ['store', 3.6, -4.7, 2], ['tent', -1, -5.8, 1.7], ['tentShut', 9.8, -5.6, 1.6],
      ['tent', -12, -1.8, 1.7], ['claim', -0.75, 0.75, 0.25], ['windlass', -3.4, 7.6, 1.2], ['windlass', 7.4, 4.6, 1.2],
    ],
    trees: [
      ['gum', -9.2, -5.2, 1.05], ['gumTall', 6.9, -6.4, 1], ['gum', -4, -7.4, 1], ['gum', 12.6, -7.2, 1], ['gumTall', -14.6, -5, 1], ['gum', 14.6, -3.6, 1],
      ['gumTall', -8.4, 9.9, 1], ['gum', 4.4, 7.4, 0.95],
    ],
    stumps: [[-7.6, 0.4], [6.9, -2.9], [8.2, -3.4], [0.6, -3.2], [-10.4, -3.2], [3.2, 5.6], [10.6, -3], [-9.6, 1.6], [12.4, 4]],
    people: [
      [{ ...smith, name: 'M. O’Reilly, shovel maker', says: 'Timber walls at last! Diggers come and go, but they all need shovels.' }, -3.9, -0.85, 0.75],
      [{ ...keeper, name: 'Mrs Doyle, storekeeper', says: 'I’ll weigh your gold. Watch the scale, and don’t trust a buyer who won’t let you.' }, 5.35, -3.7, 0.1],
      [{ ...trader, name: 'Wadawurrung trader', says: 'Diggers ask me the way, and buy my cloaks. They don’t ask whose Country this is.' }, 1.4, -2.3, 0.3],
      [{ ...gardener, name: 'Lee Wing, storekeeper', says: 'Tea, rice and good boots. I opened my own store after six months of digging.' }, 8.2, -1.9, -0.4],
      [{ ...digger.olive, action: 'pan', phase: 0.8 }, -4.3, 'edge', 0.15],
      [{ ...digger.cream, action: 'pan', phase: 2.1 }, 3.9, 'edge', -0.35],
      [{ ...digger.rust, action: 'rock' }, 6.2, 'bank', 1.25],
      [{ ...digger.blue, action: 'dig', phase: 0.5 }, -8.2, 2.9, -0.9],
      [{ ...digger.red, action: 'dig' }, 1.2, 5.3, 0.9],
    ],
    facts: ['Raiders took about 2,223 ounces of gold from a private escort in July 1853.', 'Storekeepers were accused of tricks such as unbalanced scales and greased pans that gold dust stuck to.'],
  },
  1854: {
    wear: 2,
    heaps: [[-9.5, 2.3, 1.2], [5.4, -1.5, 0.9], [-1, 7.8, 1.3], [9.4, 4.2, 1.3], [1.2, 7.4, 1.1], [5.5, 5.8, 1.3], [-9.2, 6.4, 1.2], [13, 5, 1.3], [-6.6, 1.3, 0.8]],
    hud: { gold: '0.60 oz', cash: '£1 2s', licence: '1 day left', low: true, sun: 0.8, time: 'Late afternoon' },
    task: 'Renew your licence before the next hunt', done: '',
    licence: { sum: 'one pound', to: '1854', cost: '£1' },
    props: [
      ['smithBig', -5.9, -2.3, 2.6], ['forge', -2.4, -2.3, 0.6], ['anvil', -3.05, -0.55, 0.42], ['storeTimber', 3.6, -4.7, 2.1], ['camp', -0.4, -6.2, 1.7], ['tentShut', 9.8, -5.6, 1.6],
      ['tent', -12, -1.8, 1.7], ['claim', -0.75, 0.75, 0.25], ['stall', 8.7, -1.6, 0.9], ['windlass', -3.4, 7.6, 1.2], ['windlass', 7.4, 4.6, 1.2], ['windlass', 11, 6.2, 1.2],
      ['windlass', 3.4, 6, 1.2], ['windlass', -7, 5.8, 1.2], ['tent', 13.4, -3.4, 1.5],
    ],
    trees: [['gum', -9.6, -6.6, 1], ['gum', 14.6, -7, 1]],
    stumps: [[-7.6, 0.6], [6.9, -2.9], [0.9, -3.2], [-10.4, -3.4], [10.9, -3], [-9.6, 1.6], [12.4, 4], [-13.6, 1.4], [6.8, -5.8], [0.4, 7], [-10, 7]],
    people: [
      [{ ...smith, name: 'M. O’Reilly, shovel maker', says: 'Everyone’s sinking shafts now. I can’t make picks fast enough.' }, -3.6, -0.85, 0.75],
      [{ ...keeper, name: 'Mrs Doyle, storekeeper', says: 'My regulars are angry. They pay for a licence but can’t vote for who runs the place.' }, 5.5, -3.7, 0.1],
      [{ ...trooper, name: 'Trooper', says: 'Licence hunt! Show me your paper, digger.' }, 1.9, -2.2, -0.35],
      [{ ...trader, name: 'Wadawurrung trader', says: 'The creek ran clear before the diggers came. Look at it now.' }, 3.7, -0.8, -0.3],
      [{ ...gardener, name: 'Lee Wing, storekeeper', says: 'Fresh vegetables today. They sell faster than gold comes out of the ground.' }, 9, -2.4, -0.2],
      [{ ...digger.olive, action: 'pan', phase: 0.8 }, -4.3, 'edge', 0.15],
      [{ ...digger.rust, action: 'rock' }, 6.2, 'bank', 1.25],
      [{ ...digger.blue, action: 'dig', phase: 0.5 }, -8.2, 2.9, -0.9],
      [{ ...digger.red, action: 'dig' }, 1.2, 5.3, 0.9],
      [{ ...digger.cream, action: 'dig', phase: 1.1 }, -4.7, 6.2, 0.7],
    ],
    facts: ['From 13 September 1854, troopers were ordered to hunt for licences twice a week.', 'By now a licence cost £1 for one month. Diggers still couldn’t vote for the people who set the fee.'],
  },
};
