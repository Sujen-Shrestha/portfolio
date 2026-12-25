import { build } from "esbuild";
import { rulesVersion } from "../tools/rules-version.mjs";

await build({
  entryPoints: ["server/main.ts"], outfile: process.argv[2] ?? "server/dist/main.mjs", bundle: true, platform: "node", target: "node22", format: "esm", minify: true,
  define: { __RULES__: JSON.stringify(rulesVersion()) },
  banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' }, // ws is written the old way
});
