// Two people whose stories run through the years: Lee Wing, a Chinese miner, and a Wadawurrung woman.
// What they say is invented, and is a placeholder until consultants have reviewed it. Everything in `more` is sourced.
// `on` is the goal event a tale counts towards. A tale without one is there for anyone who stops to talk.
const PROV = ['Public Record Office Victoria', 'https://prov.vic.gov.au/explore-collection/provenance-journal/provenance-2009/finding-chinese-perspective'];
const ROBE = ['Victorian Collections', 'https://victoriancollections.net.au/stories/many-roads-stories-of-the-chinese-on-the-goldfields/walking-to-the-diggings'];

export const TALES = {
  trader: {
    1851: {
      title: 'Whose Country is this?',
      text: '“You’re on Wadawurrung Country. We know where the water is, and when the eels run. First the sheep trampled it, and now you’re digging it up. What will be left when you go?”',
      more: 'Wadawurrung guides led many miners to the diggings, along paths their people had always used. Some of those paths are roads today.',
      source: ['Eureka Centre Ballarat', 'https://eurekacentreballarat.com.au/wp-content/uploads/2025/04/3.-The-Wadawurrung-People-and-the-Gold-Rush.pdf'],
    },
    1855: {
      on: 'country', title: 'What gold did to Country',
      text: '“The trees are cut down for huts and mines. The creek has been dug up and moved, and the water is mud. Nobody asked us. We have always looked after this Country, and we’re still here.”',
      more: 'Wadawurrung Elder Bryon Powell has said that his people’s way of life was changed forever in only about 10 to 15 years. It was not their choice.',
      source: ['SBS Gold', 'https://www.sbs.com.au/gold/environment/'],
      button: 'I hear you',
    },
  },
  gardener: {
    1852: {
      title: 'Lee Wing',
      text: '“I’m Lee Wing. I crossed the sea to dig for gold, and I send what I can to my family. Everyone here is sick of mutton, so I grow vegetables too.”',
      more: 'By 1859, about 46,000 Chinese people lived in Victoria. In the mining towns, about one man in every five was Chinese.',
      source: ROBE,
    },
    1855: {
      on: 'letter', title: 'Lee Wing’s brother',
      text: '“My brother wants to join me. But now a ship must pay £10 for every Chinese passenger, and for nobody else! He says he’ll land in South Australia and walk here instead.”',
      more: 'Victoria brought in this £10 tax in 1855. From 1857 to 1863, more than 17,000 Chinese people landed at Robe in South Australia and walked about 500 kilometres to the goldfields.',
      source: ROBE, button: 'That’s not fair',
    },
    1858: {
      on: 'support', title: 'A petition of their own',
      text: '“My brother walked for five weeks to get here. Now there’s another tax, just for living here, and only Chinese people pay it. We’re asking the governor to stop it. Will you sign to support us?”',
      more: 'This happened. About 800 Chinese miners met at Ballarat in August 1857 and agreed on a petition. It reached the governor in January 1858. A newspaper said 1,407 people had signed, and 45 Europeans signed to support them.',
      source: PROV, button: 'Sign your name',
    },
  },
};
export const taleOf = (id, year) => TALES[id]?.[year] ?? null;
