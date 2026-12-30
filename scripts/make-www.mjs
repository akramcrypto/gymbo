/* copies the web app into www/ for Capacitor: everything the site serves,
   minus the Android project, node_modules and git */
import { cp, rm, mkdir, readdir } from "node:fs/promises";
import { join } from "node:path";
const SRC = process.cwd();
const OUT = join(SRC, "www");
const SKIP = new Set(["android", "www", "node_modules", ".git", ".github", "scripts", "package.json", "package-lock.json", "capacitor.config.json"]);
await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
for (const name of await readdir(SRC)) {
  if (SKIP.has(name) || name.startsWith(".")) continue;
  await cp(join(SRC, name), join(OUT, name), { recursive: true });
}
console.log("www ready");
