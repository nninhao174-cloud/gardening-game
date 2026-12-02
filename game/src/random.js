// Sprout Keeper — a small seeded random source, so a run can be replayed
// exactly. mulberry32, written here, no library.

// Create a random function from an integer seed.
export function makeRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick one item from an array with the seeded random.
export function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}
