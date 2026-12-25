import { execFileSync, spawn } from "node:child_process";
import { copyFileSync, mkdtempSync, renameSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as path } from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import { WebSocket } from "ws";
import { VERSION } from "../src/game/online/messages";
import { serve } from "./serve";

const SITE = "https://sujenshrestha.com.np";
let server: Awaited<ReturnType<typeof serve>>;
beforeEach(async () => { server = await serve({ port: 0, origins: [SITE], maxRooms: 3 }); });
afterEach(() => server.stop());
const dial = (over: { origin?: string; path?: string; headers?: Record<string, string> } = {}) => new WebSocket(`ws://127.0.0.1:${server.port}${over.path ?? "/play"}`, { origin: over.origin ?? SITE, headers: over.headers });
const opened = (w: WebSocket) => new Promise<boolean>((done) => { w.on("open", () => done(true)); w.on("error", () => done(false)); });
const shut = (w: WebSocket) => new Promise<void>((done) => w.on("close", () => done()));
const hear = (w: WebSocket, t: string) => new Promise<Record<string, any>>((done) => w.on("message", (d) => { const m = JSON.parse(String(d)); if (m.t === t) done(m); }));
const join = { t: "join", code: null, name: "Sujen", look: "player", token: null, version: VERSION };

test("a browser on the site gets a room, and a race that moves", async () => {
  const w = dial(); expect(await opened(w)).toBe(true); const room = hear(w, "room"), begin = hear(w, "begin");
  w.send(JSON.stringify(join)); expect((await room).members).toHaveLength(1);
  w.send(JSON.stringify({ t: "start" })); await begin; w.send(JSON.stringify({ t: "input", n: 0, keys: [1601] }));
  const tick = await new Promise<number>((done) => w.on("message", (d) => { const m = JSON.parse(String(d)); if (m.t === "state" && m.s.t > 30) done(m.s.t); })); expect(tick).toBeGreaterThan(30); w.close();
});
test("other sites and other paths are turned away", async () => {
  expect(await opened(dial({ origin: "https://evil.example" }))).toBe(false); expect(await opened(dial({ origin: "https://sujenshrestha.com.np.evil.example" }))).toBe(false); expect(await opened(dial({ path: "/other" }))).toBe(false);
});
test("a huge message ends the connection, and the server lives on", async () => { const w = dial(); await opened(w); w.send("x".repeat(5000)); await shut(w); expect(await opened(dial())).toBe(true); });
test("bytes that are not text end it too", async () => { const w = dial(); await opened(w); w.send(Buffer.from([1, 2, 3])); await shut(w); });
test("one address may not hold a crowd of connections", async () => {
  const from = { "cf-connecting-ip": "5.5.5.5" }, all: boolean[] = []; for (let i = 0; i < 25; i++) all.push(await opened(dial({ headers: from })));
  expect(all.filter(Boolean).length).toBe(20); expect(await opened(dial({ headers: { "cf-connecting-ip": "6.6.6.6" } }))).toBe(true);
});
test("it says how busy it is, and nothing about who is there", async () => {
  const w = dial(); await opened(w); const room = hear(w, "room"); w.send(JSON.stringify(join)); await room;
  const r = await fetch(`http://127.0.0.1:${server.port}/health`); expect(await r.json()).toEqual({ version: VERSION, rooms: 1, people: 1, racing: 0, late: expect.any(Number) });
});
test("when it stops with nobody racing it does so at once, and tells those waiting", async () => { const w = dial(); await opened(w); const end = shut(w), t = Date.now(); await server.finish(5000); await end; expect(Date.now() - t).toBeLessThan(1500); });
test("a new version put in its place makes it stop, to be started afresh", async () => {
  const dir = mkdtempSync(path(tmpdir(), "sadak-raja-")), file = path(dir, "main.mjs");
  try {
    execFileSync("node", ["server/build.mjs", file]);
    const run = spawn("node", [file], { env: { ...process.env, PORT: "0", WATCH_MS: "50" } }), ended = new Promise<number | null>((done) => run.on("exit", done));
    try {
      await new Promise<void>((done) => run.stdout.on("data", (d) => String(d).includes("races on") && done()));
      await new Promise((done) => setTimeout(done, 300)); expect(run.exitCode).toBe(null); // left alone, it stays
      copyFileSync(file, `${file}.new`); renameSync(`${file}.new`, file); // as rsync does
      expect(await ended).toBe(0);
    } finally { run.kill("SIGKILL"); }
  } finally { rmSync(dir, { recursive: true }); }
}, 15_000);
