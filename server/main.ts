import { watchFile } from "node:fs";
import { fileURLToPath } from "node:url";
import { serve } from "./serve";

const { PORT = "8090", HOST = "127.0.0.1", ORIGINS = "https://sujenshrestha.com.np", MAX_ROOMS = "20", ROOMS_PER_ADDRESS = "6", WATCH_MS = "3000" } = process.env;
const server = await serve({ port: Number(PORT), host: HOST, origins: ORIGINS.split(","), maxRooms: Number(MAX_ROOMS), perAddress: Number(ROOMS_PER_ADDRESS) });
console.log(`Sadak Raja races on ${HOST}:${server.port}, at most ${MAX_ROOMS} rooms`);

let ending = false;
async function finish(why: string) { if (ending) return; ending = true; console.log(`${why}: letting races finish`); await server.finish(10 * 60_000); process.exit(0); }
for (const signal of ["SIGTERM", "SIGINT"] as const) process.on(signal, () => { if (ending) process.exit(1); void finish("Asked to stop"); });
// A deploy only has to put the new file here: we stop, and Docker starts it.
watchFile(fileURLToPath(import.meta.url), { interval: Number(WATCH_MS) }, (now) => { if (now.size) void finish("New version"); });
