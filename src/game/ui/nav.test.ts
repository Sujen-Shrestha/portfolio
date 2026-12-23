import { expect, test } from "vitest";
import { nextFocus } from "./nav";

const at = (x: number, y: number, w = 100, h = 40) => ({ x, y, w, h });
const grid = [at(0, 0), at(110, 0), at(220, 0), at(0, 60), at(110, 60), at(220, 60), at(40, 130), at(180, 130)];

test("arrows move to the neighbour on that side", () => {
  expect(nextFocus(grid, 0, "right")).toBe(1);
  expect(nextFocus(grid, 4, "up")).toBe(1);
  expect(nextFocus(grid, 1, "down")).toBe(4);
  expect(nextFocus(grid, 5, "down")).toBe(7);
  expect(nextFocus(grid, 6, "up")).toBe(3);
});
test("left and right run on to the next row, and round from the last to the first", () => {
  expect(nextFocus(grid, 2, "right")).toBe(3);
  expect(nextFocus(grid, 3, "left")).toBe(2);
  expect(nextFocus(grid, 7, "right")).toBe(0);
});
test("up from the top row stays, but along a single row up and down also move", () => {
  expect(nextFocus(grid, 1, "up")).toBe(1);
  const row = [at(0, 0), at(110, 0), at(220, 0)];
  expect(nextFocus(row, 0, "down")).toBe(1);
  expect(nextFocus(row, 0, "up")).toBe(2);
});
