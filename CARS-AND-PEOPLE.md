# Brief for Gemini: cars and people

Japan.2002 is a browser game that looks like a PS2 game from 2002. This brief is about the **models**: the cars and the people. It is separate from `GEMINI.md`, which is about textures and rules out shape changes. For this job, shape changes to cars and people are what's wanted.

## Where they live

| File | What is in it |
| --- | --- |
| `site/cars.js` | `TYPES` (every car's measurements), wheels and `RIMS`, plates, the driver, trucks, `makeCar` |
| `site/carbody.js` | The body itself: outline, skirt, hood and boot, cabin, glass, lamps |
| `site/look.js` | Paint colours, wheel finishes, stickers and other customising |
| `site/people.js` | Bodies, heads, faces, hair, clothes, `CAST` (the named characters), `makePerson` |

Everything is built from code. There are no model or image files.

## What would help

- **Cars:** cleaner lines and more convincing proportions, wheel arches, lamps, mirrors, bumpers and wheels. The player's coupe is seen the most, from behind.
- **People:** more natural proportions, hands, shoulders, hair, clothes and faces.

## Rules

- **Keep the PS2 look.** Better made, not photo-real. Keep the triangle count close to what it is now: many cars and people are on screen at once.
- **No real brands, badges, logos or model names,** and no copy of a real car's distinctive face, lamps or wheels. Every car in the game is made up. Don't add names like GT-R, Skyline or Nissan anywhere.
- **Don't rename or remove** anything other code uses: the keys in `TYPES`, `RIMS`, `RIMCOL` and `CAST`, or any `export` and its arguments. Cars and people both face -z. Keep each car's overall length, width and wheel positions, so parking, collisions and seats still fit.
- Change only these four files. No changes to driving, story, dialogue, menus, sound or saves.
- No new libraries, downloads or image files. three.js stays at 0.160.0.
- **Don't paste the same decoration onto everything.** Each change should be made for the thing it is on.

## Checking and handing over

Run `node tools/check-looks.js` before and after and compare (see `GEMINI.md` for setup). If you can't run code, say so.

Hand over **complete** replacement files for only the ones you changed, zipped if you can, with a short list of what changed. Code, not mock-up pictures. The owner will have it reviewed and tested before any of it goes into the game.
