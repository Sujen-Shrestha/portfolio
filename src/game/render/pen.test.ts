import { expect, test } from "vitest";
import { pack, pretend } from "./pen";

test("colours reach the graphics card unchanged", () => {
  expect(pack("#ff8000")).toBe(0xff0080ff);
  expect(pack("#fff")).toBe(0xffffffff);
  expect(pack("rgb(1,2,3)")).toBe(0xff030201);
  expect(pack("rgba(255,0,16,.5)")).toBe(0x801000ff);
});

test("a processor pretending to be a graphics card is seen through", () => {
  for (const name of ["ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)", "llvmpipe (LLVM 15.0.7, 256 bits)", "Microsoft Basic Render Driver"]) expect(pretend(name)).toBe(true);
  for (const name of ["ANGLE (Intel, Mesa Intel(R) Iris(R) Xe Graphics)", "Apple M2", "NVIDIA GeForce GTX 1650", "Adreno (TM) 640"]) expect(pretend(name)).toBe(false);
});
