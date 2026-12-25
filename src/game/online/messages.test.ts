import { describe, expect, test } from "vitest";
import { cleanName, CODE, keysOf, inputOf, LOOKS, readToServer, VERSION } from "./messages";

const read = (m: unknown) => readToServer(JSON.stringify(m));
const join = { t: "join", code: "KTM4XR", name: "Sujen", look: "yeti", token: null, version: "v" };

describe("what the server will listen to", () => {
  test("the messages a browser sends come through whole", () => {
    expect(read(join)).toEqual(join);
    expect(read({ ...join, code: null, token: "a".repeat(32) })).toEqual({ ...join, code: null, token: "a".repeat(32) });
    expect(read({ t: "set", road: "mustang", level: "hard", rivals: false })).toEqual({ t: "set", road: "mustang", level: "hard", rivals: false });
    expect(read({ t: "set", look: "momo", name: "Asha" })).toEqual({ t: "set", look: "momo", name: "Asha" });
    expect(read({ t: "input", n: 7, keys: [1601, 5] })).toEqual({ t: "input", n: 7, keys: [1601, 5] });
    expect(read({ t: "start" })).toEqual({ t: "start" }); expect(read({ t: "leave" })).toEqual({ t: "leave" });
  });
  test("anything extra is left behind", () => {
    expect(read({ ...join, host: true })).toEqual(join);
    expect(read({ t: "input", n: 1, keys: [1], z: 9000 })).toEqual({ t: "input", n: 1, keys: [1] });
  });
  test.each([
    ["no text", ""], ["broken text", "{"], ["a number", "5"], ["null", "null"], ["a list", "[]"], ["no kind", "{}"],
    ["an unknown kind", '{"t":"win"}'], ["a kind from the prototype", '{"t":"constructor"}'], ["over 512 bytes", JSON.stringify({ ...join, name: "a".repeat(600) })],
    ["over 512 bytes in Nepali", JSON.stringify({ ...join, name: "क".repeat(200) })],
  ])("%s is refused", (_, text) => expect(readToServer(text)).toBeNull());
  test.each([
    ["a code of the wrong length", { ...join, code: "KTM4X" }], ["a look-alike in a code", { ...join, code: "KTM40R" }], ["an unknown character", { ...join, look: "police" }],
    ["an empty name", { ...join, name: " \u0000 " }], ["a name that is not text", { ...join, name: ["x"] }], ["a token that is no token", { ...join, token: "<b>" }], ["no version", { ...join, version: undefined }],
    ["an unknown road", { t: "set", road: "everest" }], ["an unknown level", { t: "set", level: "toString" }], ["rivals that are not yes or no", { t: "set", rivals: 3 }],
    ["controls that are not numbers", { t: "input", n: 1, keys: ["1"] }], ["controls out of range", { t: "input", n: 1, keys: [99999] }], ["a fraction", { t: "input", n: 1, keys: [1.5] }],
    ["too many controls at once", { t: "input", n: 1, keys: Array(61).fill(1) }], ["no controls", { t: "input", n: 1, keys: [] }], ["a count below zero", { t: "input", n: -1, keys: [1] }],
  ])("%s is refused", (_, m) => expect(read(m)).toBeNull());
});

test("names are cut to 12 characters in any script, and carry no hidden marks", () => {
  expect(cleanName("  Sujen\u202e\u0007  Shrestha the First ")).toBe("Sujen Shrest");
  expect(cleanName("श्रेष्ठ")).toBe("श्रेष्ठ");
  expect(cleanName("क्\u200dष")).toBe("क्\u200dष"); // joiners belong to the script
  expect(cleanName("a" + "\u0301".repeat(200)).length).toBeLessThan(60);
});
test("room codes hold no look-alikes", () => { expect(CODE).toHaveLength(32); expect(CODE).not.toMatch(/[IO01]/); });
test("there are eight characters to pick from", () => expect(new Set(LOOKS).size).toBe(8));
test("both sides can tell which rules they have", () => expect(VERSION).toMatch(/^[0-9a-f]{12}$/));
test("controls survive the trip, steering to a hundredth", () => {
  for (const attack of [null, "punch", "kick", "weapon"] as const) for (const throttle of [true, false]) for (const brake of [true, false]) for (const steer of [-1, -0.37, 0, 0.5, 1])
    expect(inputOf(keysOf({ throttle, brake, steer, attack }))).toEqual({ throttle, brake, steer, attack });
  expect(inputOf(keysOf({ throttle: true, brake: false, steer: 0.123456, attack: null })).steer).toBe(0.12);
});
