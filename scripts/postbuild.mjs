import fs from "node:fs";
import path from "node:path";

const clientDir = path.resolve("build/client");
const indexFile = path.join(clientDir, "index.html");
const fallbackFile = path.join(clientDir, "404.html");
if (fs.existsSync(indexFile)) {
  fs.copyFileSync(indexFile, fallbackFile);
  console.log("Copied build/client/index.html -> build/client/404.html for GitHub Pages SPA fallback.");
}
