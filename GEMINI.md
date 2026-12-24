# Brief for Gemini: texture updates

Japan.2002 is a browser game that looks like a PS2 game from 2002: night drives, tuned cars, a small town by the sea. Your job is to make its textures look better. Please suggest improvements and make them, inside the limits below.

This repository is a copy of the game made for this texture work. Everything you need is here and in `site/`.

## How textures work here

There are no image files. Every texture is drawn in code when the game loads, in two ways:

1. **Painted pictures.** `canvasTex(w, h, draw)` in `site/common.js` makes a canvas texture. Your drawing function gets `(c, w, h, k)`: the 2D context, the size in drawing units, and `k`, how much larger the picture is being painted. `k` is 1 on PS2 classic and on high, lighter; 2 on high; up to 4 on ultra. The canvas is already scaled, so always draw in `w` by `h` units.
2. **Shader grain.** The `GRIT` code in `site/common.js` adds grain, wear and cracks to plain coloured surfaces. `uFine` is 0 on classic, 1 on both high levels and 2 on ultra. Every place uses it, so change it carefully.

`draw` runs again whenever the graphics level changes. Use the seeded `rng(seed)` from `common.js`, never `Math.random()`, so a picture comes out the same each time.

Good places to start:

| File | What it paints |
| --- | --- |
| `site/skins.js` | Road and hillside surfaces: concrete, stone, grass, rice fields, house boards, roof tiles |
| `site/storefront.js`, `site/fronts.js` | Lit shop windows at night |
| `site/facade.js` | City building walls and windows |
| `site/decor.js`, `site/home.js` | Room interiors |
| `site/lotworld.js` | The parking lot, its store and the garage |
| `site/nobori.js` | Night carts, lanterns, cloth banners |

Search for `canvasTex(` to find the rest.

## Rules

- **PS2 classic stays the default and keeps its look.** Put new fine detail behind `k >= 2` in a drawing, or behind `uFine` in the shader. If you think classic itself should change, propose it and don't do it.
- **Change only texture and drawing code.** Several files above also hold layout and game code; leave those parts alone. No changes to driving, jobs, story, dialogue, menus, controls, sound, shapes or where things stand.
- **Don't touch saves:** `site/save.js`, anything using `localStorage`, or the names and order of saved values, including `gfx` and the `STEPS` list in `site/main.js`.
- **Keep it fast.** Draw at load time, not every frame. Reuse one texture for many objects. Keep the `w` and `h` of existing pictures, use powers of two up to 1024 for new ones, and don't add render passes or lights. Shader work runs on every pixel, so keep additions there small.
- **No new dependencies or downloads.** No image files, libraries or web links. three.js stays at 0.160.0.
- **No real brands, logos or badges.** All names in the game are made up.
- Leave `tools/check-looks.js` alone.

## Checking your work

You need Node. From the repository folder:

```
npm i --no-save --no-package-lock playwright three@0.160.0 prettier
npx playwright install chromium
node tools/check-looks.js
node tools/check-looks.js --gfx=3 --only=docks,home
npx prettier --check "site/*.js"
```

`check-looks.js` opens 16 places, reports errors and saves a picture of each in `/tmp/looks` (`--out=folder` changes that). Run it before and after, at `--gfx=0` and `--gfx=3`, and compare. The classic pictures should look the same, apart from things that move. It doesn't test speed, sound, a controller or a real graphics card.

If you can't run code, say so plainly and list what you didn't check.

## Handing it over

- If you can commit, work on your own branch. Don't merge into `main`, tag, release, or publish the game anywhere.
- Make small commits: one surface or one file each, saying what changed and where to see it in the game.
- If you can't commit, give the complete replacement for each function you changed, with its file name. Don't shorten code with "rest unchanged".
- Finish with a short list: what changed, which graphics levels it affects, and what you didn't test.

The owner will have the changes reviewed and tested before any of it goes into the game.
