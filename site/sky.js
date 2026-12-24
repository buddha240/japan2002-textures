// The air from before dawn to full morning. day 0 is night, 1 is a clear bright morning.
import { uni } from './common.js';
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export function air(day) {
  const d = Math.max(0, Math.min(1, day));
  uni.uDens.value = 0.01 - 0.0068 * d;
  uni.uFog.value.setRGB(...mix([0.026, 0.028, 0.042], [0.36, 0.38, 0.45], d * d));
  uni.uAmb.value.setRGB(...mix([0.06, 0.066, 0.09], [0.4, 0.4, 0.44], d));
  uni.uSC.value.set(...mix([0, 0, 0], [0.8, 0.62, 0.44], d * d));
  uni.uSD.value.set(-0.35, 0.25 + 0.5 * d, -0.9).normalize();
  return d;
}
// how light it is part way along a trip (f from 0 to 1): the way out starts before dawn, the way home ends after dark
export const dayOf = (f, leg, night) =>
  Math.max(
    0,
    Math.min(
      1,
      night
        ? // an overnight drive: dark past the middle of it, then dawn on the way in (the way home, dusk goes quickly)
          leg === 'back'
          ? 0.7 - f * 3
          : (f - 0.66) * 3.4
        : leg === 'back'
          ? 1 - Math.max(0, f * 1.5 - 0.35)
          : f * 2.2 - 0.06,
    ),
  );
