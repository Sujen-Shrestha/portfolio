/** Eases the bars over as a rider would, though a key is only ever up or down. */
export function createSteering() {
  let v = 0;
  return {
    read(want: number) {
      if (want && v * want < 0) v = 0; // changing sides answers at once
      const rate = want ? 0.085 : 0.16;
      v = Math.abs(want - v) <= rate ? want : v + Math.sign(want - v) * rate;
      return v;
    },
    reset() { v = 0; },
  };
}
