// server/scripts/lint.js
import fs from "fs";
import path from "path";
import { spawnSync } from "child_process";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "../..");

const jsFiles = [
  "server/index.js",
  "server/response.js",
  "server/scripts/lint.js",
  "server/test/app.test.js",
  "client/destinations.js",
  "client/script.js",
];

const htmlFiles = [
  "client/index.html",
  "client/salatiga.html",
  "client/chat.html",
];

let failed = false;

function fail(msg) {
  console.error(`❌ ${msg}`);
  failed = true;
}

// 1. Node syntax check on all JS files
for (const rel of jsFiles) {
  const fullPath = path.join(repoRoot, rel);
  if (!fs.existsSync(fullPath)) {
    fail(`Missing JS file: ${rel}`);
    continue;
  }
  const check = spawnSync(process.execPath, ["--check", fullPath], {
    encoding: "utf8",
  });
  if (check.status !== 0) {
    fail(`Syntax error in ${rel}: ${check.stderr || check.stdout}`);
  } else {
    console.log(`✅ Syntax OK: ${rel}`);
  }
}

// 2. Ensure zero inline HTML event handlers (onclick=, onkeyup=, etc.)
const inlineHandlerRegex = /\son(?:click|keyup|keydown|change|submit|load|error)=/i;
for (const rel of [...htmlFiles, "client/script.js"]) {
  const fullPath = path.join(repoRoot, rel);
  const content = fs.readFileSync(fullPath, "utf8");
  if (inlineHandlerRegex.test(content)) {
    fail(`Inline DOM event handler found in ${rel}`);
  } else {
    console.log(`✅ No inline handlers: ${rel}`);
  }
}

// 3. Ensure all media referenced by HTML/destinations exist in client/
const requiredMedia = [
  "client/background.mp4",
  "client/background-poster.webp",
  "client/pawon.mp4",
  "client/pawon-poster.webp",
  "client/assets/mata-air-senjoyo.webp",
  "client/assets/pohon-pengantin.webp",
  "client/assets/kalitaman-pemandian.webp",
  "client/assets/wedang-ronde-jago.webp",
  "client/assets/tumpang-koyor.webp",
  "client/assets/sate-sapi-suruh.webp",
  "client/assets/gethuk-kethek.webp",
  "client/assets/soto-esto-salatiga.webp",
  "client/assets/kedai-kafe.webp",
  "client/assets/kulasalatiga-logo.webp",
  "client/assets/favicon.png",
];

for (const rel of requiredMedia) {
  if (!fs.existsSync(path.join(repoRoot, rel))) {
    fail(`Missing media asset: ${rel}`);
  }
}
console.log(`✅ All ${requiredMedia.length} media assets verified.`);

// 4. Secret scan (guard against accidentally committed API keys)
const secretPattern = /(?:AIza[0-9A-Za-z_-]{20,}|AQ\.[0-9A-Za-z_-]{20,})/;
for (const rel of [...jsFiles, ...htmlFiles, "README.md", "server/.env.example", "vercel.json"]) {
  const fullPath = path.join(repoRoot, rel);
  if (!fs.existsSync(fullPath)) continue;
  const content = fs.readFileSync(fullPath, "utf8");
  if (secretPattern.test(content)) {
    fail(`Potential API key leaked in ${rel}`);
  }
}
console.log("✅ Secret scan passed.");

if (failed) {
  process.exit(1);
}
console.log("🌿 KulaSalatiga lint checks passed.");
