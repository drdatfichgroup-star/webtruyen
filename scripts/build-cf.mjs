import { existsSync } from "node:fs";
import { execSync } from "node:child_process";

if (!existsSync(".output/server/index.mjs")) {
  execSync("npx vite build", { stdio: "inherit" });
} else {
  console.log("[build:cf] Prebuilt .output/server/index.mjs found, skipping duplicate build.");
}
