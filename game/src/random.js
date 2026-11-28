// A small seeded random source, so one seed always lays out the same night sky:
// the same rings, the same guide stars, the same drifting dust. The puzzle's targets
// are drawn from it, and the screenshots stage from it, so a frame can be replayed.
export function createRandom(seed) {
  let state = seed >>> 0;
  if (state === 0) state = 0x9e3779b9;
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  }
  return {
    /** A float in [0, 1). */
    next,
    /** A float in [min, max). */
    range(min, max) {
      return min + (max - min) * next();
    },
    /** An integer in [0, count). */
    pick(count) {
      return Math.floor(next() * count);
    },
  };
}
