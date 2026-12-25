import { serve } from "./serve";

const { PORT = "8090", HOST = "127.0.0.1", ORIGINS = "https://sujenshrestha.com.np", MAX_ROOMS = "10", ROOMS_PER_ADDRESS = "6" } = process.env;
const server = await serve({ port: Number(PORT), host: HOST, origins: ORIGINS.split(","), maxRooms: Number(MAX_ROOMS), perAddress: Number(ROOMS_PER_ADDRESS) });
console.log(`Sadak Raja races on ${HOST}:${server.port}, at most ${MAX_ROOMS} rooms`);

let ending = false;
for (const signal of ["SIGTERM", "SIGINT"] as const) process.on(signal, async () => { if (ending) process.exit(1); ending = true; console.log("Letting races finish"); await server.finish(10 * 60_000); process.exit(0); });
