// Pretend players over real connections: node server/load.mjs ws://localhost:8091/play 10,20,40
// Every room holds eight, all racing. The server must allow the origin below and that many rooms.
import { WebSocket } from "ws";
import { rulesVersion } from "../tools/rules-version.mjs";

const [url = "ws://localhost:8090/play", counts = "5,10"] = process.argv.slice(2), ORIGIN = "http://localhost:5197", version = rulesVersion();
const LOOKS = 8, SETTLE = 9000, MEASURE = 12_000, wait = (ms) => new Promise((done) => setTimeout(done, ms)), health = async () => (await fetch(url.replace(/^ws/, "http").replace(/\/play$/, "/health"))).json();
const looks = ["player", ...(await import("node:fs")).readFileSync("src/game/data/rivals.ts", "utf8").matchAll(/look: "(\w+)"/g).map((m) => m[1])].slice(0, LOOKS);
let bytes = 0, gaps = [], measuring = false, lost = 0;
const all = [];
function player(room, i, code) {
  return new Promise((done, fail) => {
    const w = new WebSocket(url, { origin: ORIGIN, headers: { "cf-connecting-ip": `10.0.${room >> 8}.${room & 255}` } }), me = { w, code: null };
    let n = 0, last = 0, timer; all.push(me);
    w.on("open", () => w.send(JSON.stringify({ t: "join", code, name: `P${i}`, look: looks[i], token: null, version })));
    w.on("message", (d) => {
      const m = JSON.parse(String(d));
      if (m.t === "no") fail(new Error(`refused: ${m.why}`));
      if (m.t === "room" && !me.code) { me.code = m.code; done(me); }
      if (m.t === "begin") { clearInterval(timer); timer = setInterval(() => { const steer = Math.round(100 + 40 * Math.sin(n / 90 + i)); w.send(JSON.stringify({ t: "input", n, keys: [1 + steer * 16, 1 + steer * 16] })); n += 2; }, 1000 / 30); }
      if (m.t === "end" && i === 0) setTimeout(() => w.send('{"t":"start"}'), 200); // go again
      if (m.t === "state") { const t = performance.now(); if (measuring) { bytes += d.length; if (last) gaps.push(t - last); } last = t; }
    });
    w.on("close", () => { clearInterval(timer); if (!me.over) lost++; }); w.on("error", fail);
  });
}
let rooms = 0;
for (const want of counts.split(",").map(Number)) {
  const fresh = [];
  while (rooms < want) { const r = rooms++, host = await player(r, 0, null); for (let i = 1; i < LOOKS; i++) await player(r, i, host.code); fresh.push(host); }
  for (const h of fresh) { h.w.send('{"t":"start"}'); await wait(20); }
  await wait(SETTLE);
  const before = await health(); bytes = 0; gaps = []; measuring = true; await wait(MEASURE); measuring = false;
  const after = await health(), at = (q) => gaps[Math.floor(gaps.length * q)]?.toFixed(0); gaps.sort((a, b) => a - b);
  console.log(`${want} rooms, ${after.people} people, ${after.racing} racing: news every ${at(0.5)} ms (99%: ${at(0.99)}, worst: ${at(0.9999)}), stalls ${after.late - before.late}, ${(bytes / MEASURE / (want * LOOKS)).toFixed(1)} KB/s each, connections lost ${lost}`);
}
for (const p of all) { p.over = true; p.w.close(); }
