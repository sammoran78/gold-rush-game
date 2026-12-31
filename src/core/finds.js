// Things to dig up. Where you find them is made up; what each card says is sourced.
// `art` is a small drawing on a 100 by 100 square.
const SH = ['Sovereign Hill', 'https://www.sovereignhill.com.au/stories/play-pan-repeat-childhood-on-the-goldfields/'];
const OLD = ['Old Treasury Building', 'https://www.oldtreasurybuilding.org.au/gold-rush/'];
const KIDS = ['State Library Victoria', 'https://ergo.slv.vic.gov.au/explore-history/golden-victoria/life-fields/children'];
const ROADS = ['State Library Victoria', 'https://ergo.slv.vic.gov.au/explore-history/golden-victoria/impact-society/transport'];

export const FINDS = [
  { id: 'jacks', year: 1851, name: 'Knucklebones', source: SH, text: 'Many families couldn’t buy toys, so children played jacks with the knuckle bones of sheep.',
    art: '<g fill="#efe2c4" stroke="#8a6b45" stroke-width="3"><path d="M18 38q-6-14 8-14 6 0 8 6h10q2-6 8-6 14 0 8 14 6 14-8 14-6 0-8-6H34q-2 6-8 6-14 0-8-14z"/><path d="M42 74q-6-14 8-14 6 0 8 6h10q2-6 8-6 14 0 8 14 6 14-8 14-6 0-8-6H58q-2 6-8 6-14 0-8-14z"/></g>' },
  { id: 'slate', year: 1851, name: 'School slate', source: KIDS, text: 'Goldfields schools were often big tents that could hold 100 children. Lessons ran from 9 to 5. When the rush moved on, the tent could move too.',
    art: '<rect x="16" y="20" width="68" height="60" rx="5" fill="#a06c3d"/><rect x="24" y="28" width="52" height="44" fill="#39454a"/><path d="M32 42h14M32 54h26M52 42l6 0" stroke="#dfe6e2" stroke-width="4" stroke-linecap="round"/>' },
  { id: 'marbles', year: 1852, name: 'Glass marbles', source: SH, text: 'Only a lucky few children on the diggings owned a set of marbles, a hoop or a skipping rope.',
    art: '<circle cx="34" cy="58" r="20" fill="#2f7f86"/><path d="M20 58q14-18 28 0" stroke="#d9f0e6" stroke-width="5" fill="none"/><circle cx="68" cy="40" r="17" fill="#c4452f"/><path d="M56 40q12 14 24 0" stroke="#ffe2b0" stroke-width="5" fill="none"/><circle cx="66" cy="76" r="12" fill="#e3a52f"/>' },
  { id: 'compass', year: 1852, name: 'Ship’s compass', source: OLD, text: 'In the early 1800s, sailing from Europe to Australia took four or five months. By the 1850s, the captains of fast clipper ships raced to beat the record.',
    art: '<circle cx="50" cy="52" r="34" fill="#c9962f"/><circle cx="50" cy="52" r="26" fill="#fbf1d8"/><path d="M50 30l7 22h-14z" fill="#c4452f"/><path d="M50 74l7-22h-14z" fill="#39454a"/><circle cx="50" cy="12" r="6" fill="none" stroke="#c9962f" stroke-width="4"/>' },
  { id: 'spade', year: 1853, name: 'Child-sized shovel', source: SH, text: 'Work and play mixed on the diggings. Children rocked the cradle and searched the heaps that miners left behind for missed gold.',
    art: '<g transform="rotate(35 50 50)"><rect x="46" y="8" width="8" height="52" rx="4" fill="#a06c3d"/><rect x="36" y="6" width="28" height="8" rx="4" fill="#a06c3d"/><path d="M34 56h32v20q-2 14-16 18-14-4-16-18z" fill="#8d979a"/></g>' },
  { id: 'mug', year: 1853, name: 'Tin mug', source: ['State Library Victoria', 'https://ergo.slv.vic.gov.au/explore-history/golden-victoria/life-fields/conditions'], text: 'The writer William Howitt said a digger lived on heavy bread, tea without milk, and mutton or beef without vegetables.',
    art: '<path d="M22 26h46v48q0 8-8 8H30q-8 0-8-8z" fill="#aab4b6"/><path d="M68 36h8q10 0 10 12t-10 14h-8" fill="none" stroke="#8d979a" stroke-width="7"/><ellipse cx="45" cy="27" rx="23" ry="7" fill="#6b4426"/>' },
  { id: 'lamp', year: 1854, name: 'Coach lamp', source: ROADS, text: 'Cobb & Co arrived in 1854 with the first reliable coaches that ran on time. They averaged about 16 kilometres an hour.',
    art: '<path d="M30 34h40l-5 44H35z" fill="#ffdf7a" stroke="#4a3a2e" stroke-width="5"/><path d="M26 34h48L60 18H40z" fill="#4a3a2e"/><path d="M50 44q12 14 0 26-12-12 0-26z" fill="#ef8a2b"/><rect x="32" y="78" width="36" height="8" fill="#4a3a2e"/>' },
  { id: 'counter', year: 1854, name: 'Toy ship', source: ['Museums of History, Migration Heritage', 'https://www.migrationheritage.nsw.gov.au/exhibition/objectsthroughtime/racetogoldgame'], text: 'Children in England played a board game about racing to the Australian goldfields. The pieces were little painted ships that sailed from Plymouth to Port Phillip.',
    art: '<path d="M14 64h72L72 84H28z" fill="#c4452f"/><path d="M50 12v52" stroke="#7a4d2b" stroke-width="5"/><path d="M54 16q24 20 22 42H54zM46 24Q28 40 26 58h20z" fill="#fbf1d8" stroke="#8a6b45" stroke-width="3"/>' },
  { id: 'needle', year: 1855, name: 'Steel needles', source: ['Public Record Office Victoria', 'https://prov.vic.gov.au/explore-collection/provenance-journal/provenance-2005/dallong-possum-skin-rugs'], text: 'In 1855, a group of Wadawurrung people carrying possum-skin rugs asked a settler at Buninyong for steel needles and thread. They sewed the rugs and sold them to diggers.',
    art: '<g stroke="#8d979a" stroke-width="5" stroke-linecap="round"><path d="M22 78L70 22M38 84L82 36"/></g><path d="M66 27q20-10 14 10t-34 20 10 26" stroke="#a8402c" stroke-width="3.5" fill="none"/>' },
  { id: 'puppy', year: 1855, name: 'Kennel nameplate', source: KIDS, text: 'Lucy Birchall, a girl on the goldfields, wrote in a letter that she was building a kennel for a puppy she had been promised.',
    art: '<path d="M14 46L50 18l36 28v8H14z" fill="#7a4d2b"/><rect x="22" y="50" width="56" height="34" fill="#c4915a"/><path d="M38 84V68a12 12 0 0 1 24 0v16z" fill="#33201a"/>' },
  { id: 'train', year: 1858, name: 'Toy train', source: ROADS, text: 'Richer children played with clockwork trains. Real trains first ran from Melbourne to Geelong in 1857, and reached Ballarat in 1862.',
    art: '<rect x="20" y="44" width="46" height="24" rx="8" fill="#2f6b57"/><rect x="58" y="28" width="24" height="40" fill="#c4452f"/><rect x="28" y="26" width="10" height="20" fill="#2b1a14"/><rect x="63" y="34" width="14" height="13" fill="#ffdf8c"/><g fill="#2b1a14"><circle cx="32" cy="74" r="10"/><circle cx="54" cy="74" r="10"/><circle cx="74" cy="74" r="10"/></g>' },
  { id: 'ink', year: 1858, name: 'Ink bottle', source: ['Public Record Office Victoria', 'https://prov.vic.gov.au/explore-collection/provenance-journal/provenance-2009/finding-chinese-perspective'], text: 'Chinese miners used petitions to fight unfair taxes. In 1856, more than 5,000 people signed one from Bendigo against the £10 tax on Chinese passengers.',
    art: '<path d="M40 16h20v16q16 6 16 22v24q0 8-8 8H32q-8 0-8-8V54q0-16 16-22z" fill="#3a5a86"/><rect x="36" y="10" width="28" height="10" rx="3" fill="#a06c3d"/><rect x="32" y="54" width="36" height="20" fill="#fbf1d8"/><path d="M38 62h24M38 68h16" stroke="#2b1a14" stroke-width="3"/>' },
];
export const findsIn = (year) => FINDS.filter((f) => f.year === year);
