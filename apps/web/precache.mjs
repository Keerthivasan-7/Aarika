import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
const root = new URL("../../dist/web/", import.meta.url);
const files = await readdir(root, { recursive: true, withFileTypes: true });
const assets = files
  .filter((file) => file.isFile() && file.name !== "sw.js")
  .map((file) =>
    file.name === "index.html"
      ? "/"
      : file.parentPath.endsWith("assets")
        ? "/assets/" + file.name
        : "/" + file.name,
  )
  .sort();
const hash = createHash("sha256");
for (const path of assets)
  hash.update(
    await readFile(new URL(path === "/" ? "index.html" : path.slice(1), root)),
  );
const sw = new URL("sw.js", root);
const source = await readFile(sw, "utf8");
await writeFile(
  sw,
  source
    .replace("__AARIKA_VERSION__", hash.digest("hex").slice(0, 16))
    .replace(
      '"__AARIKA_ASSETS__"',
      assets.map((value) => JSON.stringify(value)).join(","),
    ),
);
