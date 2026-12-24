// What stands beside a country road: stone figures, wayside shrines, scarecrows, greenhouses, bundled straw.
const STONE = [0.23, 0.23, 0.22],
  MOSS = [0.1, 0.13, 0.08],
  RED = [0.55, 0.06, 0.03],
  WOOD = [0.18, 0.1, 0.045],
  ROOF = [0.05, 0.07, 0.07],
  STRAW = [0.42, 0.31, 0.11];

// three little guardians in red bibs
export function jizo(B) {
  B.box(0, 0.08, 0, 0.55, 0.16, 1.5, MOSS);
  for (let i = -1; i <= 1; i++) {
    const s = i ? 0.85 : 1,
      z = i * 0.45;
    B.post(0, 0.16 + 0.24 * s, z, 0.15 * s, 0.48 * s, STONE, 0, 0.1 * s);
    B.ball(0, 0.16 + 0.6 * s, z, 0.13 * s, 0.135 * s, 0.13 * s, STONE);
    B.post(0, 0.16 + 0.41 * s, z, 0.175 * s, 0.17 * s, RED, 0.08, 0.1 * s);
  }
}
export function stoneLantern(B, x = 0, z = 0) {
  B.post(x, 0.09, z, 0.31, 0.18, MOSS, 0, 0.27);
  B.post(x, 0.55, z, 0.12, 0.76, STONE, 0, 0.09);
  B.post(x, 0.97, z, 0.2, 0.09, STONE, 0, 0.27);
  B.post(x, 1.14, z, 0.14, 0.26, [1.0, 0.66, 0.28], 1.3);
  for (const a of [-1, 1]) for (const b of [-1, 1]) B.box(x + a * 0.11, 1.14, z + b * 0.11, 0.05, 0.27, 0.05, STONE);
  B.post(x, 1.33, z, 0.38, 0.12, STONE, 0, 0.2);
  B.post(x, 1.43, z, 0.2, 0.09, STONE, 0, 0.09);
  B.ball(x, 1.54, z, 0.08, 0.09, 0.08, STONE);
}
// a shrine no bigger than a cupboard, with its own small gate
export function wayside(B, m) {
  B.box(0, 0.3, 0, 1.0, 0.6, 1.0, STONE);
  B.box(0, 0.98, 0, 0.66, 0.76, 0.7, WOOD);
  B.box(-m * 0.34, 0.95, 0, 0.02, 0.56, 0.44, [0.85, 0.55, 0.25], 0.45);
  B.box(0, 1.44, 0, 1.0, 0.1, 1.04, ROOF);
  B.box(0, 1.56, 0, 0.6, 0.14, 1.06, ROOF);
  for (const z of [-0.6, 0.6]) B.box(-m * 1.0, 0.75, z, 0.11, 1.5, 0.11, RED, 0.12);
  B.box(-m * 1.0, 1.42, 0, 0.14, 0.11, 1.7, RED, 0.12);
  B.box(-m * 1.0, 1.18, 0, 0.09, 0.08, 1.36, RED, 0.12);
  stoneLantern(B, -m * 0.4, 1.15);
}
export function scarecrow(B) {
  B.box(0, 0.8, 0, 0.09, 1.6, 0.09, WOOD);
  B.box(0, 1.25, 0, 0.07, 0.07, 1.3, WOOD);
  B.box(0, 1.08, 0, 0.3, 0.6, 0.5, [0.12, 0.18, 0.4]);
  for (const z of [-0.45, 0.45]) B.box(0, 1.25, z, 0.16, 0.16, 0.42, [0.12, 0.18, 0.4]);
  B.ball(0, 1.58, 0, 0.17, 0.17, 0.17, [0.6, 0.55, 0.45]);
  B.post(0, 1.77, 0, 0.36, 0.05, STRAW, 0, 0.3);
  B.post(0, 1.86, 0, 0.19, 0.16, STRAW, 0, 0.08);
}
export function greenhouse(B) {
  const skin = [0.5, 0.55, 0.57],
    arch = (i) => [Math.cos((i / 8) * Math.PI) * 2.4, Math.sin((i / 8) * Math.PI) * 2.1];
  for (let i = 0; i < 8; i++) {
    const [x0, y0] = arch(i),
      [x1, y1] = arch(i + 1),
      c = skin.map((v) => v * (0.55 + 0.45 * Math.sin(((i + 0.5) / 8) * Math.PI)));
    B.quad([x0, y0, -5], [x1, y1, -5], [x1, y1, 5], [x0, y0, 5], c, 0.04);
    for (const z of [-5, 0, 5]) B.beam([x0, y0, z], [x1, y1, z], 0.07, [0.32, 0.34, 0.36]);
    for (const z of [-4.98, 4.98])
      B.tri(
        [x0, y0, z],
        [x1, y1, z],
        [0, 0, z],
        c.map((v) => v * 0.7),
        0.03,
      );
  }
}
export function straw(B, r) {
  for (let i = 0; i < 9; i++) {
    const x = (i % 3) * 1.5 + r() * 0.4 - 1.7,
      z = Math.floor(i / 3) * 1.7 + r() * 0.4 - 1.9;
    B.post(x, 0.45, z, 0.34, 0.9, STRAW, 0, 0.07, 10);
    B.post(x, 0.93, z, 0.06, 0.14, STRAW, 0, 0.12);
  }
}
