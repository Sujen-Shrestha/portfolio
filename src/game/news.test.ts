import { expect, test } from "vitest";
import { loadSave, NEWS, writeSave } from "./save";
import { TEXT } from "./text";

const memory = (raw?: object): Storage => { const m = new Map<string, string>(raw ? [["sadak-raja:save", JSON.stringify(raw)]] : []); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } as unknown as Storage; };

test("someone new to the game has no news to catch up on", () => { expect(loadSave(memory()).save.news).toBe(NEWS); });
test("a save from before there was news has not seen it", () => { expect(loadSave(memory({ version: 1, money: 700 })).save).toMatchObject({ news: 0, money: 700 }); });
test("news once seen stays seen", () => {
  const st = memory({ version: 1 });
  writeSave({ ...loadSave(st).save, news: NEWS }, st);
  expect(loadSave(st).save.news).toBe(NEWS);
});
test("nonsense counts as not seen", () => { expect(loadSave(memory({ version: 1, news: "x" })).save.news).toBe(0); });
test("the same news in both languages", () => { expect(TEXT.ne.news.length).toBe(TEXT.en.news.length); });
