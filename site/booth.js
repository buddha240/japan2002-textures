// A Japanese public phone booth: a glass box with a thin frame, lit from the ceiling, a green card phone inside.
import { THREE, signMat } from './common.js';
import { board } from './land.js';

let glass, sign, glassGeo, signGeo;
// x, z: where it stands. h: which way its door faces (0 is toward +z). Returns where its light is.
export function booth(q, group, x, z, h) {
  glass ||= new THREE.MeshBasicMaterial({ color: '#bfe8e0', transparent: true, opacity: 0.1, depthWrite: false });
  sign ||= signMat(board('電話', 'TELEPHONE', '#e9f2e6', '#12603a', 256, 80), 1.2);
  glassGeo ||= new THREE.BoxGeometry(0.98, 1.95, 0.98);
  signGeo ||= new THREE.PlaneGeometry(0.86, 0.22);
  const frame = [0.34, 0.36, 0.38],
    green = [0.03, 0.34, 0.13];
  q.turn(x, 0, z, h, (B) => {
    B.box(0, 0.06, 0, 1.14, 0.12, 1.14, [0.3, 0.3, 0.29]);
    for (const a of [-0.5, 0.5]) for (const b of [-0.5, 0.5]) B.box(a, 1.14, b, 0.05, 2.1, 0.05, frame);
    for (const y of [0.16, 0.95, 2.14]) {
      for (const a of [-0.5, 0.5]) B.box(a, y, 0, 0.04, 0.05, 1.0, frame);
      B.box(0, y, -0.5, 1.0, 0.05, 0.04, frame);
      if (y !== 0.95) B.box(0, y, 0.5, 1.0, 0.05, 0.04, frame);
    }
    B.box(0.16, 1.14, 0.5, 0.04, 1.95, 0.04, frame);
    B.box(0.11, 1.1, 0.53, 0.03, 0.4, 0.03, [0.7, 0.72, 0.74]); // the door handle
    // the cap: white light underneath, a band for the sign
    B.box(0, 2.33, 0, 1.16, 0.34, 1.16, [0.5, 0.52, 0.5]);
    B.box(0, 2.53, 0, 0.9, 0.07, 0.9, [0.28, 0.3, 0.3]);
    B.box(0, 2.14, 0, 0.7, 0.03, 0.7, [0.85, 0.95, 1.0], 2.4);
    // the phone on its shelf, a phone book under it
    B.box(0, 1.02, -0.36, 0.8, 0.04, 0.26, frame);
    B.box(0, 1.27, -0.38, 0.34, 0.44, 0.2, green, 0.3);
    B.box(-0.11, 1.3, -0.26, 0.07, 0.34, 0.07, [0.02, 0.14, 0.06], 0.15); // handset
    B.box(0.05, 1.4, -0.275, 0.16, 0.06, 0.02, [0.55, 0.9, 0.6], 1.2);
    for (let i = 0; i < 9; i++)
      B.box(0.0 + (i % 3) * 0.05, 1.29 - Math.floor(i / 3) * 0.05, -0.273, 0.032, 0.032, 0.015, [0.8, 0.8, 0.76], 0.25);
    B.box(0.02, 0.93, -0.36, 0.34, 0.09, 0.22, [0.85, 0.62, 0.06], 0.15);
  });
  const at = (lx, lz) => [x + lx * Math.cos(h) - lz * Math.sin(h), z + lx * Math.sin(h) + lz * Math.cos(h)];
  const g = new THREE.Mesh(glassGeo, glass);
  g.position.set(x, 1.15, z);
  g.rotation.y = -h;
  group.add(g);
  for (const [lz, turn] of [
    [0.59, 0],
    [-0.59, Math.PI],
  ]) {
    const [px, pz] = at(0, lz),
      m = new THREE.Mesh(signGeo, sign);
    m.position.set(px, 2.33, pz);
    m.rotation.y = -h + turn;
    group.add(m);
  }
  return { p: [x, 2.0, z], c: [0.85, 1.05, 1.1], r: 5 };
}
export const CALLS = [
  'You put in a card and dial home. It is daytime there. You talk until the card runs low.',
  'You ring the shop. Nobody picks up. They are probably outside.',
  'The dial tone, and the smell of a warm glass box. You hang up again.',
];
