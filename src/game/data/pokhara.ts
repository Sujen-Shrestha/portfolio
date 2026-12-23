import { buildSegments } from "../sim/track";
import { next } from "../sim/rng";
import type { MapDef } from "../sim/types";

const LENGTH = 5200;

const segments = buildSegments([
  { len: 300 },
  { len: 250, curve: 0.006 },
  { len: 200, climb: 10 },
  { len: 60, climb: -9 },
  { len: 300, curve: -0.009 },
  { len: 200, curve: 0.004, climb: 6 },
  { len: 260, curve: 0.012 },
  { len: 240, climb: -7 },
  { len: 220, curve: -0.006, climb: 12 },
  { len: 60, climb: -10 },
  { len: 340 },
  { len: 280, curve: -0.012 },
  { len: 180, curve: 0.01, climb: 5 },
  { len: 300, climb: -4 },
  { len: 260, curve: 0.007 },
  { len: 180, climb: 11 },
  { len: 60, climb: -9 },
  { len: 260, curve: -0.008 },
  { len: 220, curve: 0.011 },
  { len: 240, climb: 5 },
  { len: 260, curve: -0.005, climb: -5 },
  { len: 200, curve: 0.009 },
  { len: 330 },
  { len: 1500 }, // run-off past the finish
]);

// Dress the roadside. The lake is on the left, hills and shops on the right.
const rng = { rng: 977 };
const LEFT = ["bamboo", "boat", "flags", "wall", "tree"];
const RIGHT = ["shop", "tree", "bamboo", "wall", "flags"];
segments.forEach((s, i) => {
  if (i < 6) return;
  if (i % 4 === 0) s.props.push({ kind: LEFT[Math.floor(next(rng) * LEFT.length)], x: -(7.5 + next(rng) * 7) });
  if (i % 3 === 0) s.props.push({ kind: RIGHT[Math.floor(next(rng) * RIGHT.length)], x: 8 + next(rng) * 8 });
  if (i % 60 === 30) s.props.push({ kind: "sign", x: -6.6 });
});

export const POKHARA: MapDef = { id: "pokhara", name: "Pokhara Lakeside", nepali: "पोखरा", segments, length: LENGTH };
