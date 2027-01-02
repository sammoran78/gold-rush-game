# Gold Rush

A 3D browser game about the Victorian gold rush, for Years 5–6 on school Chromebooks. You dig near Ballarat from 1851 to 1858, and each year has goals and a real event.

- `npm install`, then `npm run dev` to work on it
- `npm test` checks the rules and the story
- `npm run build` writes the whole game to one file, `dist/index.html`
- Every commit to `main` is tested, built and published to https://sammoran78.github.io/gold-rush-game/, where students play it. If a test fails, the page stays as it was. This is in `.github/workflows/publish.yml`
- A draft Teacher Guide can be viewed at https://github.com/sammoran78/gold-rush-game/blob/70efa0fcc251bb22aa89906c296b43402938584e/teacher-guide.pdf

## How it fits together

| Folder | What is in it |
| --- | --- |
| `src/core/` | The rules, with no graphics. `chapters.js` holds every year, goal, real event and source. `rules.js` handles digging, selling, buying, hunts and progress. `pace.js` keeps interruptions apart and gives quiet time to explore. `guide.js` shows hints briefly and the arrow only when asked for. `food.js` holds every food, its price and how hunger works. `finds.js` holds the 12 buried finds and their sources, `wares.js` the clothes, `home.js` your camp, `scales.js` the storekeeper’s crooked scales, `shaft.js` the deep shaft, `drive.js` the coach road, `tune.js` the campfire waltz, `dilemmas.js` the hard choices, `badges.js` the extra things to try, `diary.js` the student’s own story, `title.js` what kind of digger they were, `records.js` their best efforts, `finale.js` the timing of the last scene, `words.js` old money and old words, `names.js` names for pets, and `remarks.js` what people call out. `money.js` and `save.js` do what they say |
| `src/world/` | The valley: diggable ground, scenery for each year, and where gold is hidden. `mine.js` and `road.js` are small worlds of their own, so the valley costs nothing while you are in them |
| `src/actors/` | You, the townspeople and what they say (`cast.js`), the dog, kangaroos, sheep, cockatoos and the magpie, the trooper, the bushrangers |
| `src/events/` | Things that happen: `dealings.js` (trading, eating, your camp), `trouble.js` (hunts and bushrangers), `extras.js` (surprises), `newcomer.js`, `race.js`, `weather.js`, `evening.js`, `oath.js` (under the Eureka flag), `stroll.js` (people walking about), two trips away, `descent.js` and `ride.js`, `welcome.js`, the giant nugget, and `ending.js`, the last scene |
| `src/ui/` | Panels, cards, the yearly photos (`album.js`), controls, camera, effects, sound, music and styles |
| `src/play.js` | Joins it all together. New features belong in `src/events/`, not here |
| `src/main.js` | Start screen and the clock |

To change the story, edit `src/core/chapters.js` for years, goals and facts, and `src/actors/cast.js` for what people say.

## Keeping it light

Most school Chromebooks are slow, so keep each view under about 50 draw calls and 130,000 triangles. Join still things into one mesh, use `Skin` for anything with moving parts, and use instancing for copies.

## What is real

Text under `real` in `chapters.js`, the text in `finds.js`, and the `FACT` in `shaft.js`, `drive.js` and `evening.js`, `RIVER` in `creek.js`, `STORY` in `welcome.js`, `MONEY` in `words.js`, and `VOTE.real` in `chapters.js`, are sourced. So is the oath in `oath.js`, though the sunset is not. These are made up for play: gold, food, clothing and camp prices, energy amounts, the cradle's price, new rushes and runaway sheep, when troopers and bushrangers turn up, the eel pool and the year the eels run out, everything Lee Wing and the Wadawurrung woman say in `tales.js` (the facts under `more` there are sourced), how much a fine takes, how often the scales are wrong, the escort's 45-second trip, one licence a year instead of one a month, a licence lasting four hunts, hiding from troopers in holes, yabbies in the creek, the rope swing, the lost newcomers, the two rules you vote on in 1855, how the nugget is dug out, the horse and its price, how long a candle lasts and the half share of a shaft’s gold, the coach stage and its pay, races, rain making digging easier, the campfire waltz, the magpie, the rainbow, the hard choices and what comes of them, the free meal, the last scene (the Eureka flag flew in 1854, not 1858), and everything people say. The Wadawurrung and Chinese characters are placeholders until consultants have reviewed them.

## Pausing

Click **Pause** or press **P** during play. Choose **Resume**, press **P** again or press **Escape** to continue. The game clock, sound and timed effects all wait for you.

## Game audio

The sound button cycles through all sound, music off and silent. Music off keeps speech, effects and the notes you play at the campfire. Dialogue stays on screen, and the cards still have their separate browser-based Read aloud option.

The anvil gets louder as you approach, timed to the smith’s hammer. Solid rock makes a blunt clunk in the valley and down the shaft. A till bell marks gold payments, including when the escort returns. In the ending, the fanfare resolves as the flag reaches the top. Four firework recordings alternate across the sky, with a short delay between each flash and its sound.

The original instrumental music, effects and character performances in `src/audio/` were generated with Sound, edited and encoded as mono Opus in Ogg files. Vite embeds them in the offline HTML. Web Audio decodes them on demand and keeps only four recent voice clips in memory. `src/ui/music.js` handles fades, weather and distance from the water and fire. `src/ui/sound.js` handles playback and lowers the background during dialogue. The wildlife calls in `bush.js` still use synthesis.

For a yearly line in `src/actors/cast.js`, use `src/audio/voices/<id>-<year>.ogg`. For a specific reply, pass its clip name without the extension as the third argument to `say`, or as `recording` on a card. Check the matching audio whenever you change the words. Missing recordings leave the text in place. Dynamic prices, passing remarks and characters awaiting consultation have no automatic voice.
