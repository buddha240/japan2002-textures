# Round 1: road, wall and ground surfaces

Read `rounds/README.md` first.

**Files you may change:** `site/common.js` (the `GRIT` shader, and nothing that changes how classic looks)

**What to do**

- Tarmac: visible stones, patched repairs, sealed cracks, a damp sheen under street lamps.
- Painted lane lines: chipped and worn edges.
- Walls, concrete, wood and earth: better grain, stains and seams.
- Tyre tracks only if you can do it from what the shader already knows. It does not know which way a road runs, so say so if you can't.
- Every surface in the game uses this shader, so put new work behind `uFine > 1.5` (ultra) or `uFine > 0.5` (high), and fade fine detail out with distance.
