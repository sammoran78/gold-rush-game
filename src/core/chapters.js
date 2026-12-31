// The story, year by year. Everything under `real` happened; each one names its source.
// `voice` is the exact words of someone who was there. Never tidy or invent them.
// `mood` in a valley is the air that year: the colour of the haze, how strong it is, and how far you can see.
// A goal counts events from the rules: { on: event name, count, text, hint, cost }.
// `to` is who or where the golden arrow points: someone in cast.js, 'creek' or 'hill', or a kind of person ('signer', 'helper').
// A goal marked `last` opens only when the others are done. pace.js says what may come along after a goal.
import { POUND, SHILLING } from './money.js';

export const STEEL = 2.5 * SHILLING; // sourced: 2s 6d a tool point in 1852
export const CRADLE = 10 * SHILLING; // made up for play
export const RIGHT = POUND;
// Sourced: 30s a month from September 1851, and £1 a month by 1854. The licence reached Ballarat around 21 September 1851.
// The Argus of 25 September 1851 says diggers paid half a month's licence for nine days' work, so that is 15s.
export const LICENCE = { 1851: 15 * SHILLING, 1852: 30 * SHILLING, 1853: 30 * SHILLING, 1854: POUND };
export const LICENCE_SOURCE = ['Australian National Dictionary Centre', 'https://history.cass.anu.edu.au/centres/andc/licensing-system'];
const licence = (year, text) => ({ id: `licence-${year}`, to: 'officer', on: 'licence', cost: LICENCE[year], text, hint: 'Pay for your licence at the commissioner’s tent' });

export const CHAPTERS = [
  {
    year: 1851,
    title: 'The rush begins',
    real: {
      headline: 'Gold is found near Ballarat',
      text: 'In August 1851, gold was found at Buninyong and then Ballarat. By October, about 1,000 cradles were at work near Ballarat.',
      source: ['National Museum of Australia', 'https://nma.gov.au/defining-moments/resources/gold-rushes'],
      voice: { words: 'Geelong is going out of town—and coming to Buninyong', who: 'the Geelong Advertiser, 26 August 1851', source: ['Australian National Dictionary Centre', 'https://slll.cass.anu.edu.au/centres/andc/rush-goldfields'] },
    },
    goals: [
      { id: 'first-gold', on: 'gold', count: 8, text: 'Wash your first gold', hint: 'Look for a glint in the ground. Your dog can sniff out gold too' },
      { id: 'first-sale', to: 'keeper', on: 'sale', text: 'Sell it at the general store', hint: 'Take your gold to the general store' },
      { id: 'meal', to: 'keeper', on: 'meal', cost: 6, text: 'Buy something to eat', hint: 'Digging is hungry work. Buy food at the general store' },
      { id: 'steel', to: 'smith', on: 'steel', cost: STEEL, text: 'Put new steel on your shovel', hint: 'Ask the shovel maker for new steel' },
      licence(1851, 'Pay 15 shillings for a gold licence'),
      { id: 'first-find', on: 'find', text: 'Dig up something buried', hint: 'Pat your dog to sniff out something buried' },
    ],
    valley: { trees: 46, tents: 1, windlasses: 0, sheep: 5, wear: 0, mud: 0, store: 'store', smith: 'smith' },
  },
  {
    year: 1852,
    title: 'The world arrives',
    real: {
      headline: 'Almost 100,000 newcomers',
      text: 'Victoria’s population grew by almost 100,000 in a single year. Every digger had to pay 30 shillings a month for a licence, whether they found gold or not.',
      source: ['Gold rushes of the 1850s, Governor of Victoria', 'https://www.governor.vic.gov.au/sites/default/files/2024-04/gold_rushes_of_the_1850s.pdf'],
      voice: { words: 'pork and currants, saddles and frocks', who: 'Ellen Clacy, on what the diggings stores sold', source: ['SBS Gold', 'https://www.sbs.com.au/gold/voices/'] },
    },
    goals: [
      { id: 'cradle', to: 'smith', on: 'cradle', cost: CRADLE, text: 'Buy a cradle', hint: 'Buy a cradle from the shovel maker' },
      { id: 'gold-1852', on: 'gold', count: 30, text: 'Wash 0.30 oz of gold', hint: 'Look for a glint in the ground. Your dog can sniff out gold too' },
      licence(1852, 'Pay 30 shillings for a new licence'),
      { id: 'escort', to: 'guard', on: 'escort', gold: 8, text: 'Send gold with the escort', hint: 'Take your gold to the escort cart by the commissioner’s tent' },
    ],
    valley: { mood: ['#efc489', 0.4, 66], trees: 36, tents: 4, windlasses: 1, sheep: 2, wear: 0.3, mud: 0.25, store: 'store', smith: 'smith' },
  },
  {
    year: 1853,
    title: 'Trouble on the roads',
    real: {
      headline: 'The McIvor escort robbery',
      text: 'On 20 July 1853, bushrangers held up a gold escort and took more than 2,000 ounces. In August, over 5,000 Bendigo diggers signed a petition for a cheaper licence, and their delegates came to Ballarat.',
      source: ['Eurekapedia', 'https://eurekapedia.org/Eureka_Timeline'],
      voice: { words: 'We diggers are horribly destructive of the picturesque.', who: 'William Howitt, a writer who came to dig', source: ['SBS Gold', 'https://www.sbs.com.au/gold/voices/'] },
    },
    goals: [
      { id: 'bedrock', on: 'bedrock', count: 2, text: 'Dig 2 holes down to solid rock', hint: 'Keep digging one hole until you hit rock' },
      licence(1853, 'Pay 30 shillings for a new licence'),
      { id: 'petition', to: 'signer', on: 'sign', count: 3, text: 'Get 3 names on the petition', hint: 'Ask the diggers and the shovel maker to sign' },
      { id: 'coach', to: 'buyer', on: 'coach', gold: 8, text: 'Carry gold to the Melbourne coach', hint: 'Follow the track to the Melbourne coach, and watch for bushrangers' },
    ],
    valley: { mood: ['#c9d5da', 0.5, 62], trees: 26, tents: 7, windlasses: 3, sheep: 0, wear: 0.6, mud: 0.6, store: 'storeTimber', smith: 'smith' },
  },
  {
    year: 1854,
    title: 'Eureka',
    real: {
      headline: 'Licence hunts and the Eureka flag',
      text: 'The licence now cost £1 a month. From September 1854, troopers were ordered to hunt for licences twice a week. On 29 November, diggers raised the Eureka flag on Bakery Hill and some burned their licences.',
      source: ['Eurekapedia', 'https://eurekapedia.org/Eureka_Timeline'],
      voice: { words: 'We swear by the Southern Cross to stand truly by each other', who: 'the start of the diggers’ oath under the flag', source: ['National Museum of Australia', 'https://www.nma.gov.au/defining-moments/resources/eureka-stockade'] },
    },
    goals: [
      { id: 'gold-1854', on: 'gold', count: 30, text: 'Wash 0.30 oz of gold', hint: 'Look for a glint in the ground. Your dog can sniff out gold too' },
      { id: 'hunt', on: 'safe', text: 'Escape a licence hunt, or pay £1', hint: 'Dig gold, and listen for the diggers’ warning: “Joe!”' },
      { id: 'eureka', to: 'hill', on: 'choice', last: true, text: 'Go to the meeting at the flag', hint: 'Join the crowd under the blue flag' },
    ],
    valley: { mood: ['#ffd38c', 0.4, 75], trees: 16, tents: 10, windlasses: 5, sheep: 0, wear: 0.85, mud: 0.85, store: 'storeTimber', smith: 'smithTimber', flag: true },
  },
  {
    year: 1855,
    title: 'A fairer deal',
    real: {
      headline: 'The miner’s right',
      text: 'The hated licence was abolished in 1855. Instead, a miner’s right cost £1 for a whole year and gave its owner a vote. In November, the Eureka leader Peter Lalor was elected to parliament.',
      source: ['Eurekapedia', 'https://eurekapedia.org/Eureka_Timeline'],
      voice: { words: 'I like the diggings very well', who: 'Lucy Birchall, in a letter to her grandmother', source: ['State Library Victoria', 'https://ergo.slv.vic.gov.au/node/613'] },
    },
    goals: [
      { id: 'right', to: 'officer', on: 'right', cost: RIGHT, text: 'Buy a miner’s right', hint: 'Buy a miner’s right at the commissioner’s tent' },
      { id: 'vote', to: 'hill', on: 'vote', text: 'Vote at the miners’ meeting', hint: 'Join the meeting on the hill and raise your hand' },
      { id: 'shaft', to: 'winder', on: 'shaft', text: 'Bring up gold from a deep shaft', hint: 'Ask the miner at the windlass to lower you down' },
      { id: 'letter', to: 'gardener', on: 'letter', text: 'Hear Lee Wing’s news', hint: 'Lee Wing has had a letter. Visit him at his garden stall' },
      { id: 'country', to: 'trader', on: 'country', text: 'Ask what the diggings did to Country', hint: 'Talk to the Wadawurrung woman near the camp' },
    ],
    valley: { trees: 11, tents: 8, windlasses: 6, sheep: 0, wear: 0.95, mud: 1, store: 'storeTimber', smith: 'smithBig' },
  },
  {
    year: 1858,
    title: 'The Welcome Nugget',
    real: {
      headline: 'A giant nugget at Ballarat',
      text: 'In June 1858, a company of Cornish miners found the Welcome Nugget 180 feet under Bakery Hill in Ballarat. It weighed 2,217 ounces, or 69 kilograms, and sold for £10,050.',
      source: ['Ballarat and District Genealogical Society', 'https://www.ballaratgenealogy.org.au/ballarat-history/the-welcome-nugget'],
      voice: { words: 'monstrous nugget', who: 'what the Ballarat Star newspaper called it', source: ['Sovereign Hill', 'https://www.sovereignhill.com.au/stories/the-story-of-the-welcome-nugget/'] },
    },
    goals: [
      { id: 'support', to: 'gardener', on: 'support', text: 'Help Lee Wing with his petition', hint: 'Lee Wing wants to see you at his garden stall' },
      { id: 'team', to: 'helper', on: 'help', count: 3, text: 'Ask 3 people to join your team', hint: 'This claim is too deep for one digger. Ask people to join you' },
      { id: 'welcome', to: 'hill', on: 'nugget', last: true, text: 'Bring up the Welcome Nugget', hint: 'Go to the red flag and climb down with your team' },
    ],
    valley: { mood: ['#cfd8de', 0.75, 46], trees: 8, tents: 5, windlasses: 6, sheep: 0, wear: 1, mud: 1, store: 'storeTimber', smith: 'smithBig', marker: true },
  },
];

// The vote in 1855. The meeting is real; the two rules to choose from are made up for play.
export const VOTE = {
  title: 'Raise your hand!',
  text: 'Miners are choosing nine of their own to run a court and make rules for the diggings. Your miner’s right gives you a vote. Which rule will you vote for?',
  options: {
    big: ['Bigger claims', 'More gold in every spot you find'],
    many: ['Smaller claims, so more people get one', 'More spots to find gold'],
  },
  after: { big: 'Hands go up all around you. Bigger claims it is!', many: 'Hands go up all around you. Smaller claims, and room for everyone!' },
  real: 'On 14 July 1855, a big meeting of miners at Ballarat chose nine men for their first Local Court. You needed a miner’s right to vote, and only men could. There was no secret ballot until 1856, so everyone could see how you voted.',
  sources: [['Eurekapedia', 'https://eurekapedia.org/Ballarat_Local_Court'], ['National Museum of Australia', 'https://digital-classroom.nma.gov.au/defining-moments/secret-ballot-introduced']],
};

// The choice under the flag. Both lead to the same true ending: nobody plays the battle.
export const EUREKA = {
  title: 'What will you do?',
  text: 'The diggers want a vote, and an end to the licence and the hunts. Some are building a stockade. Soldiers are on their way.',
  options: { join: 'Stand with the diggers', stay: 'Stay at my claim' },
  after: {
    join: 'You swear to stand with the diggers, but you’re away fetching food when it happens.',
    stay: 'You stay at your claim. Just before dawn, you hear the shooting.',
  },
  real: 'On 3 December 1854, soldiers and police attacked the Eureka Stockade at dawn. It was over in about 20 minutes. At least 22 miners and five soldiers died. Thirteen diggers were tried for treason, and none was found guilty of it.',
  source: ['National Museum of Australia', 'https://nma.gov.au/defining-moments/resources/eureka-stockade'],
};
