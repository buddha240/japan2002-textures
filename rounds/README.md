# Texture rounds

One round at a time, in order. Before each one, import the repository again so you have the current code.

## Rules for every round

- **PS2 classic stays exactly as it is.** New detail goes behind `k >= 2` in a drawing, or `uFine` in a shader.
- Change **only the files the round names**, and only the drawing and texture code in them. No changes to shapes, driving, story, menus, controls, sound or saves. `GEMINI.md` explains how textures work here.
- **Make detail that belongs to the thing:** wear on a road, weave on cloth, reflections in water. Don't paste the same frame, corner dots or gradient onto everything.
- **See-through pictures:** some canvases have clear areas (triangle signs, cut-outs). Never paint onto them; use `globalCompositeOperation = 'source-atop'` or draw inside the shape.
- Keep it fast: draw at load time, keep picture sizes, no new lights or passes, and keep shader additions small.
- No real brands, logos or model names. No new libraries, downloads or image files.
- **Hand over code, not pictures:** complete copies of only the files you changed, as a zip, with a short list of what changed. If you can't run `tools/check-looks.js`, say so.
