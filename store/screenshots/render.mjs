// Renders the store mockup pages to PNGs with headless Chrome/Edge.
// Usage: node store/screenshots/render.mjs
// Needs Chrome or Edge (set CHROME=/path/to/chrome to override). If Python + Pillow are
// available the PNGs are flattened to 24-bit RGB (no alpha), which the Chrome Web Store requires.
import { existsSync, mkdirSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const MOCKUPS = join(HERE, "mockups");

const SHOTS = [
  { html: "01-feed-font.html", out: "01-feed-font-1280x800.png", width: 1280, height: 800 },
  { html: "02-feed-rewrite.html", out: "02-feed-rewrite-1280x800.png", width: 1280, height: 800 },
  { html: "03-popup.html", out: "03-popup-1280x800.png", width: 1280, height: 800 },
  { html: "04-send-rewrite.html", out: "04-send-rewrite-1280x800.png", width: 1280, height: 800 },
  { html: "small-promo.html", out: "small-promo-440x280.png", width: 440, height: 280 },
];

function findBrowser() {
  const candidates = [
    process.env.CHROME,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);
  for (const p of candidates) if (existsSync(p)) return p;
  throw new Error("Chrome/Edge not found — set the CHROME environment variable to its executable path");
}

function flattenToRgb(file) {
  const res = spawnSync(
    "python",
    ["-c", "import sys; from PIL import Image; p=sys.argv[1]; im=Image.open(p).convert('RGB'); im.save(p, optimize=True)", file],
    { stdio: "ignore" },
  );
  return res.status === 0;
}

const browser = findBrowser();
mkdirSync(HERE, { recursive: true });

for (const shot of SHOTS) {
  const src = join(MOCKUPS, shot.html);
  const out = join(HERE, shot.out);
  const args = [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--force-device-scale-factor=1",
    "--allow-file-access-from-files",
    "--virtual-time-budget=4000",
    `--window-size=${shot.width},${shot.height}`,
    `--screenshot=${out}`,
    pathToFileURL(src).href,
  ];
  const res = spawnSync(browser, args, { stdio: "ignore" });
  if (res.status !== 0 || !existsSync(out) || statSync(out).size === 0) {
    throw new Error(`failed to render ${shot.html} (browser exit ${res.status})`);
  }
  const rgb = flattenToRgb(out);
  console.log(`rendered ${shot.out} (${(statSync(out).size / 1024).toFixed(0)} KB${rgb ? "" : ", RGBA kept — Pillow not available"})`);
}
