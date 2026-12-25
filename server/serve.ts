import { randomInt } from "node:crypto";
import { createServer, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";
import { WebSocketServer, type WebSocket } from "ws";
import { VERSION } from "../src/game/online/messages";
import { createRooms } from "./rooms";

const PER_ADDRESS = 20; // connections; a household or an office shares one address
const CLOGGED = 16_000; // bytes still unsent at which a browser is spared further news
const PULSE = 15_000; // ms between checks that a connection is alive
const BEAT = 8, LATE = 100; // ms between turns, and when a turn counts as late

export type Serving = { port: number; host?: string; origins: string[]; maxRooms: number; perAddress?: number };

/** Takes connections from the site and lets the rooms run. */
export async function serve({ port, host = "127.0.0.1", origins, maxRooms, perAddress }: Serving) {
  const rooms = createRooms({ now: () => performance.now(), random: () => randomInt(2 ** 32) / 2 ** 32, maxRooms, perAddress, log: (what, e) => console.error(what, e) });
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024, perMessageDeflate: false }), held = new Map<string, number>();
  let late = 0, last = performance.now();
  // Only the tunnel on this machine can reach us, so its word on the address is good.
  const addressOf = (q: IncomingMessage) => String(q.headers["cf-connecting-ip"] ?? q.headers["x-real-ip"] ?? q.socket.remoteAddress);

  const http = createServer((q, r) => {
    if (q.url !== "/health") { r.writeHead(404).end(); return; }
    r.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" }).end(JSON.stringify({ version: VERSION, ...rooms.count(), late }));
  });
  http.on("upgrade", (q, socket, head) => {
    const address = addressOf(q), refuse = (why: string) => { socket.end(`HTTP/1.1 ${why}\r\nConnection: close\r\n\r\n`); };
    socket.on("error", () => socket.destroy());
    if (q.url?.split("?")[0] !== "/play") return refuse("404 Not Found");
    if (!origins.includes(q.headers.origin ?? "")) return refuse("403 Forbidden");
    if ((held.get(address) ?? 0) >= PER_ADDRESS) return refuse("429 Too Many Requests");
    wss.handleUpgrade(q, socket, head, (w) => welcome(w, address));
  });
  const alive = new WeakSet<WebSocket>();
  function welcome(w: WebSocket, address: string) {
    held.set(address, (held.get(address) ?? 0) + 1); alive.add(w);
    const line = rooms.connect(address, { send: (m) => { if (w.readyState === w.OPEN) w.send(JSON.stringify(m)); }, busy: () => w.bufferedAmount > CLOGGED, close: () => w.close(1000) });
    w.on("pong", () => alive.add(w));
    w.on("error", () => w.terminate());
    w.on("message", (data, binary) => { if (binary) w.close(1003); else line.message(String(data)); });
    w.on("close", () => { const n = (held.get(address) ?? 1) - 1; if (n) held.set(address, n); else held.delete(address); line.closed(); });
  }
  const pulse = setInterval(() => { for (const w of wss.clients) { if (!alive.delete(w)) w.terminate(); else w.ping(); } }, PULSE);
  const beat = setInterval(() => { const t = performance.now(); if (t - last > LATE) late++; last = t; rooms.tick(); }, BEAT);

  await new Promise<void>((done, fail) => { http.once("error", fail); http.listen(port, host, done); });
  async function stop() {
    clearInterval(pulse); clearInterval(beat);
    for (const w of wss.clients) w.close(1012); // restarting
    await new Promise((done) => setTimeout(done, 100));
    for (const w of wss.clients) w.terminate();
    http.closeAllConnections();
    await new Promise<void>((done) => http.close(() => done()));
  }
  return {
    port: (http.address() as AddressInfo).port, stop,
    /** Lets running races end, for at most this long, then stops. */
    async finish(patience: number) { rooms.drain(); const until = Date.now() + patience; while (rooms.count().racing && Date.now() < until) await new Promise((done) => setTimeout(done, 200)); await stop(); },
  };
}
