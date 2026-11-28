// Entry point for the Black Friday Deal Finder submission.
//
// What this program does:
//   1. Preflight: verify the app source, the screenshots and the vendored
//      frontend library are all present, and that every screenshot fits
//      the size caps the dossier builder enforces.
//   2. Copy app/ and screenshots/ into the output directory
//      (MAKEFUN_OUTPUT_DIR, default "/output").
//   3. Write dossier.json into that directory with buildDossier from the
//      vendored library, so the site can be rendered from the dossier.
//   4. Postcheck: confirm the dossier exists and is non-trivial, then
//      print a short summary of what was packaged.

import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const SCREENSHOT_MAX_BYTES = 262144; // 256 KiB per screenshot
const SCREENSHOT_MAX_COUNT = 4;

function fail(message) {
  console.error("main.ts: " + message);
  process.exit(1);
}

function checkShotsManifest(shotsDir) {
  const manifestPath = join(here, "shots.json");
  if (!existsSync(manifestPath)) fail("missing shots.json manifest");
  let entries;
  try {
    entries = JSON.parse(readFileSync(manifestPath, "utf8"));
  } catch (err) {
    fail("shots.json is not valid JSON: " + err.message);
  }
  if (!Array.isArray(entries) || entries.length === 0) {
    fail("shots.json lists no screenshots");
  }
  for (const entry of entries) {
    const file = entry && entry.file;
    if (!file) {
      fail("shots.json entry has no file name: " + JSON.stringify(entry));
    }
    const shotPath = join(shotsDir, file);
    if (!existsSync(shotPath)) {
      fail(
        "shots.json lists " +
          file +
          " but screenshots/" +
          file +
          " does not exist"
      );
    }
    const head = readFileSync(shotPath).subarray(0, 3);
    if (
      head.length < 3 ||
      head[0] !== 0xff ||
      head[1] !== 0xd8 ||
      head[2] !== 0xff
    ) {
      fail(
        "screenshot " +
          file +
          " does not start with the JPEG magic bytes (FF D8 FF)"
      );
    }
  }
}

function preflight() {
  const requiredFiles = [
    "app/index.html",
    "app/style.css",
    "app/data.js",
    "app/pricing.js",
    "app/filters.js",
    "app/views.js",
    "app/main.js",
    "vendor/makefun-frontend.ts",
  ];
  for (const rel of requiredFiles) {
    if (!existsSync(join(here, rel))) fail("missing required file: " + rel);
  }

  const shotsDir = join(here, "screenshots");
  if (!existsSync(shotsDir)) fail("missing screenshots/ directory");
  const shots = readdirSync(shotsDir).filter((f) =>
    /\.(jpe?g|png)$/i.test(f)
  );
  if (shots.length < 3 || shots.length > SCREENSHOT_MAX_COUNT) {
    fail(
      "expected 3-" +
        SCREENSHOT_MAX_COUNT +
        " screenshots, found " +
        shots.length
    );
  }
  for (const shot of shots) {
    const size = statSync(join(shotsDir, shot)).size;
    if (size > SCREENSHOT_MAX_BYTES) {
      fail(
        "screenshot " +
          shot +
          " is " +
          size +
          " bytes, over the " +
          SCREENSHOT_MAX_BYTES +
          "-byte cap"
      );
    }
  }
  checkShotsManifest(shotsDir);
  return shots;
}

function main() {
  const shots = preflight();

  mkdirSync(out, { recursive: true });
  cpSync(join(here, "app"), join(out, "app"), { recursive: true });
  cpSync(join(here, "screenshots"), join(out, "screenshots"), {
    recursive: true,
  });

  const dossier = buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  });
  writeFileSync(join(out, "dossier.json"), dossier);

  // Postcheck: the dossier must exist and carry real content.
  const dossierPath = join(out, "dossier.json");
  if (!existsSync(dossierPath)) fail("dossier.json was not written");
  const dossierBytes = statSync(dossierPath).size;
  if (dossierBytes < 1024) fail("dossier.json looks empty: " + dossierBytes);

  const appFiles = readdirSync(join(out, "app"));
  console.log("Black Friday Deal Finder packaged:");
  console.log("  output dir:   " + out);
  console.log("  app files:    " + appFiles.length + " (" + appFiles.join(", ") + ")");
  console.log("  screenshots:  " + shots.length + " (" + shots.join(", ") + ")");
  console.log("  dossier.json: " + dossierBytes + " bytes");
  const copiedShots = readdirSync(join(out, "screenshots")).filter((f) =>
    /\.(jpe?g|png)$/i.test(f)
  );
  console.log(
    "  copied:       " +
      appFiles.length +
      " app files, " +
      copiedShots.length +
      " screenshots, dossier " +
      dossierBytes +
      " bytes"
  );
  console.log("OK: dossier ready");
}

main();
