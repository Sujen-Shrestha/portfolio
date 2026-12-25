import { expect, test } from "vitest";
import { MAPS } from "./maps";
import { RULES } from "./difficulty";
import { lapOf, legRivals, legRules, placeOf, ROUTE } from "./legs";

const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

test("the places come in order and round again", () => {
  expect(upTo(7).map(placeOf)).toEqual(["mustang", "pokhara", "prithvi", "chitwan", "kathmandu", "sindhuli", "mustang"]);
  expect([1, 6, 7, 12, 13].map(lapOf)).toEqual([1, 1, 2, 2, 3]);
  expect([...ROUTE].sort()).toEqual(MAPS.map((m) => m.id).sort());
});

test("traffic, police and rivals follow the agreed table", () => {
  expect(upTo(6).map((l) => legRules(l).spread)).toEqual([1.9, 1.5, 1.2, 1, 0.8, 0.7]);
  expect([7, 12, 13, 40].map((l) => legRules(l).spread)).toEqual([0.65, 0.45, 0.4, 0.4].map((n) => expect.closeTo(n, 6)));
  expect(upTo(7).map((l) => legRules(l).pursuers)).toEqual([1, 1, 2, 2, 3, 3, 4]);
  expect(legRules(13).pursuers).toBe(5);
  expect(upTo(7).map(legRivals)).toEqual([3, 4, 5, 6, 7, 7, 7]);
  expect(upTo(4).map((l) => legRules(l).roadblocks)).toEqual([false, false, true, true]);
  expect([1, 2, 3, 4, 5, 6, 7, 12, 13, 40].map((l) => legRules(l).bustTicks)).toEqual([45, 45, 45, 45, 45, 39, 36, 27, 24, 24]);
});

test("it only ever gets harder, and stops at its limits however long the trip", () => {
  for (const leg of upTo(60)) {
    const a = legRules(leg), b = legRules(leg + 1);
    for (const k of ["spread", "mercy", "knockAt", "bustTicks"] as const) expect(b[k], `${k} at ${leg}`).toBeLessThanOrEqual(a[k]);
    for (const k of ["aggression", "pace", "pursuers", "officers"] as const) expect(b[k], `${k} at ${leg}`).toBeGreaterThanOrEqual(a[k]);
    expect(b.knocks).toEqual(expect.arrayContaining(a.knocks));
    expect(a.officers).toBeGreaterThanOrEqual(a.pursuers);
    expect(a.pace).toBeLessThanOrEqual(1.5);
    expect(a.mercy).toBeGreaterThanOrEqual(90);
    expect(a.knockAt).toBeGreaterThanOrEqual(8);
    expect(a.aggression).toBeLessThanOrEqual(2.5);
  }
  expect(legRules(40)).toEqual(legRules(13));
});

test("legs 1, 4 and 5 are as hard as Easy, Normal and Hard", () => {
  for (const [leg, level] of [[1, "easy"], [4, "normal"], [5, "hard"]] as const)
    for (const k of ["aggression", "pace", "knocks", "knockAt", "mercy", "hunts", "mauled"] as const) expect(legRules(leg)[k], `${k} at ${leg}`).toEqual(RULES[level][k]);
});
