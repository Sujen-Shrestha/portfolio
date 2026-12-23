import { buildSegments } from "../sim/track";
import { next } from "../sim/rng";
import type { MapDef } from "../sim/types";

const LENGTH = 5200;
const HALF = 7; // a proper highway; city maps will be narrower

const segments = buildSegments([
  { len: 300, climb: 4 },
  { len: 250, curve: 0.006, climb: -3 },
  { len: 200, climb: 24 },
  { len: 60, climb: -9 },
  { len: 330, curve: -0.009, climb: -12 },
  { len: 200, curve: 0.004, climb: 14 },
  { len: 260, curve: 0.012, climb: -8 },
  { len: 240, climb: -10 },
  { len: 220, curve: -0.006, climb: 26 },
  { len: 60, climb: -10 },
  { len: 290, climb: 6 },
  { len: 280, curve: -0.012, climb: -14 },
  { len: 180, curve: 0.01, climb: 10 },
  { len: 300, climb: -12 },
  { len: 260, curve: 0.007, climb: 6 },
  { len: 180, climb: 20 },
  { len: 60, climb: -9 },
  { len: 260, curve: -0.008, climb: -10 },
  { len: 220, curve: 0.011, climb: 8 },
  { len: 240, climb: 10 },
  { len: 260, curve: -0.005, climb: -16 },
  { len: 200, curve: 0.009, climb: -5 },
  { len: 350, climb: 3 },
  { len: 1500 }, // run-off past the finish
]);

// Where the road leaves the shore for a village or a wooded spur.
const INLAND: [number, number][] = [[0, 180], [1150, 1500], [2700, 3050], [4300, 4600]];
const SHORE = 13.2, AWAY = 60;
segments.forEach((s, i) => {
  const z = i * 5;
  const gap = Math.min(...INLAND.map(([a, b]) => (z < a ? a - z : z > b ? z - b : 0)));
  s.lake = SHORE + Math.sin(i / 9) * 1.6 + AWAY * Math.max(0, 1 - gap / 120) ** 2;
});

// Dress the roadside: shore on the left, terraces and shops on the right.
const rng = { rng: 977 };
const LEFT = ["bamboo", "flags", "wall", "tree", "pine"];
const RIGHT = ["shop", "house", "bamboo", "wall", "flags", "pine", "house"];
segments.forEach((s, i) => {
  if (i < 6) return;
  const room = s.lake! - 9.8; // metres of bank to stand things on
  if (i % 4 === 0) s.props.push({ kind: LEFT[Math.floor(next(rng) * LEFT.length)], x: -(9.8 + next(rng) * Math.min(7, Math.max(0.2, room - 1))) });
  if (i % 9 === 0 && s.lake! < 18) s.props.push({ kind: "boat", x: -(s.lake! + 3 + next(rng) * 14) });
  if (i % 3 === 0) s.props.push({ kind: RIGHT[Math.floor(next(rng) * RIGHT.length)], x: 11.2 + next(rng) * 8 });
  // Woods and houses climbing the hillsides, out of reach.
  if (i % 2 === 0) s.props.push({ kind: next(rng) < 0.7 ? "pine" : "tree", x: 24 + next(rng) * 45 });
  if (i % 7 === 0) s.props.push({ kind: "house", x: 22 + next(rng) * 30 });
  if (i % 60 === 30) s.props.push({ kind: "sign", x: -8.8 });
  if ([600, 1700, 2900, 4000].includes(i * 5)) s.props.push({ kind: "checkpost", x: -10.6 });
});
segments[420].props.push({ kind: "stupa", x: 62 });

export const POKHARA: MapDef = { id: "pokhara", name: "Pokhara Lakeside", nepali: "पोखरा", segments, length: LENGTH, half: HALF };
