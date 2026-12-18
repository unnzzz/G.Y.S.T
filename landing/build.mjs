import { build } from "vite";
import { copyFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
await build({
  root: "landing",
  configFile: false,
  publicDir: false,
  build: { outDir: "../dist/landing", emptyOutDir: true },
});
for (const file of [
  "apple-touch-icon.png",
  "logo.svg",
  "pearl.webp",
  "loop.webp",
  "twist.webp",
  "flower.webp",
]) {
  await copyFile("public/" + file, "dist/landing/" + file);
}
