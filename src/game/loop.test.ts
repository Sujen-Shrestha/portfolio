import { expect, test, vi } from "vitest";
import { createLoop } from "./loop";

function rig() {
  const step = vi.fn(), draw = vi.fn(), onSlow = vi.fn();
  return { step, draw, onSlow, loop: createLoop({ step, draw, onSlow }) };
}

test("runs one step per 1/60 s", () => {
  const { loop, step } = rig();
  for (let i = 0; i <= 60; i++) loop.frame(1000 + (i * 1000) / 60);
  expect(step.mock.calls.length).toBeGreaterThanOrEqual(59);
  expect(step.mock.calls.length).toBeLessThanOrEqual(60);
});

test("a five-minute sleep runs at most 5 steps, then carries on normally", () => {
  const { loop, step } = rig();
  loop.frame(0);
  loop.frame(300_000);
  expect(step.mock.calls.length).toBeLessThanOrEqual(5);
  step.mockClear();
  loop.frame(300_017);
  expect(step.mock.calls.length).toBeLessThanOrEqual(2);
});

test("draws with a fraction between steps", () => {
  const { loop, draw } = rig();
  loop.frame(0);
  loop.frame(8);
  const alpha = draw.mock.calls[draw.mock.calls.length - 1][0];
  expect(alpha).toBeGreaterThan(0.4);
  expect(alpha).toBeLessThan(0.6);
});

test("onSlow fires after 60 slow frames in a row, not after scattered ones", () => {
  const { loop, onSlow } = rig();
  let t = 0;
  for (let i = 0; i < 200; i++) loop.frame((t += i % 10 === 0 ? 10 : 30));
  expect(onSlow).not.toHaveBeenCalled();
  for (let i = 0; i < 61; i++) loop.frame((t += 30));
  expect(onSlow).toHaveBeenCalledTimes(1);
});

test("a crawl of one or two frames a second counts as slow within a few frames, and one long pause does not", () => {
  const { loop, onSlow } = rig();
  let now = 0;
  loop.frame(now); loop.frame((now += 2000)); loop.frame((now += 16));
  expect(onSlow).not.toHaveBeenCalled();
  for (let i = 0; i < 3; i++) loop.frame((now += 900));
  expect(onSlow).toHaveBeenCalledTimes(1);
});
