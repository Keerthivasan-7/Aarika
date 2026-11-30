import { context } from "esbuild";
import { spawn } from "node:child_process";
const api = await context({
  entryPoints: ["apps/api/src/server.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  packages: "external",
  outfile: "dist/api/server.mjs",
});
await api.rebuild();
await api.watch();
const children = [
  spawn(process.execPath, ["--watch", "dist/api/server.mjs"], {
    stdio: "inherit",
  }),
  spawn(
    process.execPath,
    ["node_modules/vite/bin/vite.js", "--config", "apps/web/vite.config.ts"],
    { stdio: "inherit" },
  ),
];
let stopping = false;
async function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill();
  await api.dispose();
  process.exitCode = code;
}
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, () => void stop());
for (const child of children) child.on("exit", (code) => void stop(code ?? 1));
