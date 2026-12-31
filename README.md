# gold-rush-game

A browser game about the Victorian gold rush, for Years 5–6 on school Chromebooks.

This is a style test for the 2.5D look: toon-shaded 3D people on a flat painted world seen from 45 degrees.

- `npm install`, then `npm run dev` to work on it
- `npm run build` writes one self-contained page to `dist/index.html`

| File | What it does |
| --- | --- |
| `src/character.js` | Builds the 3D people and poses their animations |
| `src/paint.js` | Paints the ground, tents, trees and props |
| `src/main.js` | Lays out the scene, camera, walking and controls |
