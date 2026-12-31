import { execFileSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
if (existsSync(".env")) process.loadEnvFile(".env");
const run = (cmd, ...args) => execFileSync(cmd, args, { stdio: "inherit" });
if (!existsSync("docs/design-library.html"))
  run("node", "scripts/design-library.mjs");
run("astro", "build");
if (process.env.PUBLIC_SANITY_PROJECT_ID) {
  process.env.SANITY_STUDIO_PROJECT_ID = process.env.PUBLIC_SANITY_PROJECT_ID;
  process.env.SANITY_STUDIO_DATASET =
    process.env.PUBLIC_SANITY_DATASET || "production";
  rmSync("dist/admin", { recursive: true, force: true });
  run("sanity", "build", "dist/admin", "--yes");
}
