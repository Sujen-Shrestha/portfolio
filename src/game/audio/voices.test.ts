import { expect, test } from "vitest";
import en from "../assets/voices-en.json";
import ne from "../assets/voices-ne.json";
import { LINES } from "./cues";

test("every line is recorded in both languages", () => {
  for (const [name, marks] of Object.entries({ ne, en })) expect(Object.keys(marks).sort(), name).toEqual([...LINES].sort());
});
