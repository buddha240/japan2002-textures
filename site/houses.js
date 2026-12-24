// The small things that make a box look like a house: roof rows, boards along the edges, gutters, window frames, curtains or blinds.
// y is where the roof starts, rise how far it goes up, e how far it hangs over. win: [x, y, width, height, lit]
export function trim(
  o,
  { w, d, y, rise, e, tile, col, wd = [0.42, 0.42, 0.4], win = [], door, rows = 7, jp = 0, bush = 0 },
) {
  const F = d / 2,
    dim = (c, k) => c.map((v) => v * k);
  for (const m of [-1, 1]) {
    for (let k = 0; k < rows; k++) {
      const at = (u) => [y + 0.02 + rise * u, m * (F + e) * (1 - u)],
        [y0, z0] = at(k / rows),
        [y1, z1] = at((k + 0.86) / rows),
        X = m * (w / 2 + e);
      o.quad([-X, y0, z0], [X, y0, z0], [X, y1, z1], [-X, y1, z1], dim(tile, 1.35 + ((k * 7) % 4) * 0.16));
    }
    o.box(0, y - 0.06, m * (F + e), w + 2 * e, 0.13, 0.1, jp ? dim(tile, 1.6) : wd);
    for (const n of [-1, 1])
      o.beam(
        [m * (w / 2 + e), y - 0.04, n * (F + e)],
        [m * (w / 2 + e), y + rise - 0.03, 0],
        0.07,
        jp ? [0.16, 0.13, 0.1] : wd,
      );
    o.box(m * (w / 2 - 0.16), y / 2, F + 0.08, 0.07, y - 0.2, 0.07, jp ? dim(col, 0.6) : wd);
  }
  o.box(0, y + rise + 0.03, 0, w + 2 * e, jp ? 0.2 : 0.08, 0.34, dim(tile, 1.8));
  o.box(0, 0.16, 0, w + 0.06, 0.32, d + 0.06, [0.2, 0.197, 0.187]);
  win.forEach(([x, Y, a, h, lit], i) => {
    const fr = jp ? [0.3, 0.3, 0.29] : wd,
      z = F + 0.09;
    for (const m of [-1, 1]) {
      o.box(x, Y + m * (h / 2 + 0.03), z, a + 0.18, 0.08, 0.09, fr);
      o.box(x + m * (a / 2 + 0.04), Y, z, 0.08, h, 0.09, fr);
      if (!jp) o.box(x + m * (a / 2 + 0.27), Y, F + 0.04, 0.32, h + 0.1, 0.05, [0.1, 0.1, 0.11]);
    }
    if (lit) {
      for (const m of [-1, 1])
        o.box(x + m * a * 0.4, Y, F + 0.065, a * 0.18, h * 0.98, 0.012, [0.66, 0.46, 0.28], 0.22);
    } else
      for (let k = 0; k < 6; k++)
        o.box(x, Y - h / 2 + ((k + 0.5) * h) / 6, F + 0.062, a * 0.96, h / 9, 0.006, [0.075, 0.078, 0.08]);
    if (jp && Y > 3 && i % 2 === 0) {
      o.box(x, Y - h / 2 - 0.12, F + 0.45, a + 1.0, 0.08, 0.86, dim(col, 1.15));
      for (let k = 0; k < 9; k++)
        o.box(x - (a + 0.9) / 2 + (k * (a + 0.9)) / 8, Y - h / 2 + 0.28, F + 0.84, 0.04, 0.74, 0.04, fr);
      o.box(x, Y - h / 2 + 0.66, F + 0.84, a + 1.0, 0.05, 0.06, fr);
    }
  });
  if (door !== undefined) {
    for (const m of [-1, 1]) o.box(door + m * 0.52, 1.3, F + 0.06, 0.09, 2.2, 0.1, wd);
    o.box(door, 2.41, F + 0.06, 1.14, 0.1, 0.1, wd);
  }
  if (jp) {
    o.box(w / 2 - 0.7, 0.42, F + 0.3, 0.78, 0.58, 0.32, [0.36, 0.36, 0.34]);
    o.box(w / 2 - 0.76, 0.42, F + 0.465, 0.42, 0.42, 0.01, [0.1, 0.1, 0.1]);
  }
  for (let k = 0; k < bush; k++)
    o.box(-w / 2 + 0.7 + k * 0.72, 0.34 + (k % 2) * 0.05, F + 0.5, 0.68, 0.62 + (k % 2) * 0.1, 0.55, [
      0.035,
      0.085 + (k % 3) * 0.012,
      0.035,
    ]);
}
