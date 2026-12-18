// A tiny seeded random source, so a screenshot seed always deals the same
// hands and the same game plays out the same way twice.
export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  return {
    next() {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    },
    int(n) {
      return Math.floor(this.next() * n);
    },
  };
}
