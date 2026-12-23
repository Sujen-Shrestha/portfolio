import { expect, test } from "vitest";
import { project, type Camera } from "./project";

const cam: Camera = { x: 0, y: 2, z: 100, focal: 0.75, horizon: 0.42 };

test("points behind the camera are not drawn", () => {
  expect(project(cam, 0, 0, 100, 800, 600)).toBeNull();
  expect(project(cam, 0, 0, 50, 800, 600)).toBeNull();
});
test("nearer objects are larger", () => {
  expect(project(cam, 0, 0, 110, 800, 600)!.scale).toBeGreaterThan(project(cam, 0, 0, 150, 800, 600)!.scale);
});
test("the road ahead sits below the horizon and right is right", () => {
  const p = project(cam, 3, 0, 130, 800, 600)!;
  expect(p.sy).toBeGreaterThan(600 * 0.42);
  expect(p.sx).toBeGreaterThan(400);
});
