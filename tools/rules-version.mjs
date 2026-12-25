import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** A short fingerprint of everything the browser and the race server must agree on. */
export function rulesVersion() {
  const root = fileURLToPath(new URL("../src/game/", import.meta.url)), hash = createHash("sha256");
  for (const dir of ["data", "sim", "online"]) for (const f of readdirSync(root + dir).filter((n) => n.endsWith(".ts") && !n.endsWith(".test.ts")).sort()) hash.update(dir + f).update(readFileSync(root + dir + "/" + f));
  return hash.digest("hex").slice(0, 12);
}
