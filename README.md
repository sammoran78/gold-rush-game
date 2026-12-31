# gold-rush-game

A browser game about the Victorian gold rush, for Years 5–6 on school Chromebooks.

This is the main screen design, in the 2.5D look: toon-shaded 3D people, buildings and trees on painted ground, seen from a fixed 45 degree camera.

- `npm install`, then `npm run dev` to work on it
- `npm run build` writes two self-contained pages: `dist/index.html` (the screen seen from above) and `dist/dig.html` (the 3D digging test)

| File | What it does |
| --- | --- |
| `src/shapes.js` | The shared toon shading and basic shapes |
| `src/character.js` | Builds the 3D people and poses their animations |
| `src/world.js` | Builds the 3D tents, shops, trees and tools, and the creek channel |
| `src/paint.js` | Paints the ground |
| `src/towns.js` | The creek in 1851, 1853 and 1854: buildings, people, speech and panel text |
| `src/main.js` | Lays out the scene, camera, walking and controls |
| `src/dig.js` | The 3D digging test: controls, camera, dog, kangaroos, digging, panning and selling |
| `src/hunt.js` | Licence hunts: the mounted trooper, searching, chasing and giving up |
| `src/rob.js` | Bushrangers who ambush you on the Melbourne road |
| `src/terrain.js` | Ground that can be dug, with layers of soil |
| `src/sound.js` | Sound effects made in code |
