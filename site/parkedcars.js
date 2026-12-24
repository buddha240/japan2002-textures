// A real car from the game, stood down for the night: nobody in it, lamps off, its paint and wheels baked into one
// mesh so a street full of them stays cheap.
import { THREE } from './common.js';
import { makeCar, paint, TYPES } from './cars.js';

const made = new Map();
const KINDS = ['kei', 'kei', 'sedan', 'wagon', 'ktruck', 'hatch', 'kb', 'sd'];
const COLS = [
  [0.5, 0.5, 0.49],
  [0.22, 0.03, 0.025],
  [0.035, 0.07, 0.2],
  [0.2, 0.21, 0.23],
  [0.55, 0.38, 0.06],
  [0.04, 0.13, 0.09],
];
function bake(list) {
  const out = new THREE.BufferGeometry(),
    parts = list.map((m) => {
      m.updateMatrix();
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      return g.applyMatrix4(m.matrix);
    });
  for (const [name, a] of Object.entries(parts[0].attributes)) {
    const all = new Float32Array(parts.reduce((n, g) => n + g.attributes[name].array.length, 0));
    let at = 0;
    for (const g of parts) {
      all.set(g.attributes[name].array, at);
      at += g.attributes[name].array.length;
    }
    out.setAttribute(name, new THREE.BufferAttribute(all, a.itemSize));
  }
  for (const g of parts) g.dispose();
  return out;
}
function model(kind, col) {
  const key = kind + col;
  if (!made.has(key)) {
    const c = makeCar(kind, col, true),
      meshes = c.g.children.filter((o) => o.isMesh),
      body = new THREE.Mesh(bake(meshes.filter((o) => o.material === paint)), paint),
      g = new THREE.Group();
    g.add(body);
    // lamps and trim, the glass, and the soft patch of shade underneath; no driver, no glow
    for (const o of meshes) if (o.material !== paint && (o.userData.body || o.material.transparent)) g.add(o.clone());
    made.set(key, g);
  }
  return made.get(key);
}
// stands one at x z under `into`, turned to ry
export function parkedCar(into, R, x, z, ry) {
  const kind = KINDS[Math.floor(R() * KINDS.length)],
    col = COLS[Math.floor(R() * COLS.length)],
    car = model(TYPES[kind] ? kind : 'sedan', col).clone();
  car.position.set(x, 0, z);
  car.rotation.y = ry;
  into.add(car);
}
