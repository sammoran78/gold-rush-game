# Gold Rush

A 3D browser game about the Victorian gold rush, for Years 5–6 on school Chromebooks. You dig near Ballarat from 1851 to 1858, and each year has goals and a real event.

- `npm install`, then `npm run dev` to work on it
- `npm test` checks the rules and the story
- `npm run build` writes the whole game to one file, `dist/index.html`

## How it fits together

| Folder | What is in it |
| --- | --- |
| `src/core/` | The rules, with no graphics. `chapters.js` holds every year, goal, real event and source. `rules.js` handles digging, selling, buying, hunts and progress. `food.js` holds every food, its price and how hunger works. `money.js` and `save.js` do what they say |
| `src/world/` | The valley: diggable ground, scenery for each year, and where gold is hidden |
| `src/actors/` | You, the townspeople and what they say (`cast.js`), the dog and kangaroos, the trooper, the bushrangers |
| `src/ui/` | Panels, cards, controls, camera, effects, sound and styles |
| `src/play.js` | Joins the rules to the valley |
| `src/main.js` | Start screen and the clock |

To change the story, edit `src/core/chapters.js` for years, goals and facts, and `src/actors/cast.js` for what people say.

## What is real

Text under `real` in `chapters.js` is sourced. These are made up for play: gold prices, the cradle's price, the escort's 45-second trip, a licence lasting four hunts, hiding from troopers in holes, and everything people say. The Wadawurrung and Chinese characters are placeholders until consultants have reviewed them.
