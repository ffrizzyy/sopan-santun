// Run with: node --test extension/test/extension.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const EXT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = join(EXT, "..");
const require = createRequire(import.meta.url);
const Sopan = require(join(EXT, "src/soften.js"));
const read = (p) => readFileSync(join(EXT, p), "utf8");

function loadConfig() {
  const sandbox = {};
  sandbox.globalThis = sandbox;
  vm.runInNewContext(read("src/config.js"), sandbox);
  return sandbox.SOPAN_SANTUN_CONFIG;
}

const cfg = loadConfig();
const manifest = JSON.parse(read("manifest.json"));

test("vendored soften.js and font match upstream dist/", () => {
  assert.ok(read("src/soften.js") === readFileSync(join(ROOT, "dist/soften.js"), "utf8"), "run: node extension/scripts/sync.mjs");
  assert.ok(!readFileSync(join(EXT, "fonts/SopanSans.woff2")).equals(Buffer.alloc(0)));
  assert.equal(readFileSync(join(EXT, "fonts/SopanSans.woff2")).length, readFileSync(join(ROOT, "dist/SopanSans.woff2")).length);
  assert.ok(existsSync(join(EXT, "fonts/OFL.txt")));
});

test("softens the README examples", () => {
  const cases = [
    ["kok gitu anjir", "kok gitu cuy"],
    ["wkwk ah anjing lu", "wkwk ah dasar lu"],
    ["gue marah. ah anjing lu", "gue marah. ah gitu lu"],
    ["ah babi", "ah elah"],
    ["lu mau makan babi", "lu mau makan babi"],
    ["shit i forgot my keys", "shoot i forgot my keys"],
    ["this shit is annoying", "this stuff is annoying"],
    ["what the fuck", "what the freak"],
    ["this is so fucking good", "this is so flipping good"],
    ["wkwk ah anjing lu\nlu mau makan babi", "wkwk ah dasar lu\nlu mau makan babi"],
  ];
  for (const [input, expected] of cases) assert.equal(Sopan.soften(input), expected, input);
});

test("find() returns hits that line up with soften()", () => {
  const text = "what the fuck, this shit is annoying";
  const hits = Sopan.find(text);
  assert.deepEqual(hits.map((h) => [h.typed, h.word]), [["fuck", "freak"], ["shit", "stuff"]]);
  let out = "";
  let last = 0;
  for (const h of hits) {
    out += text.slice(last, h.start) + h.word;
    last = h.end;
  }
  out += text.slice(last);
  assert.equal(out, Sopan.soften(text));
});

test("config detects every supported site", () => {
  assert.equal(cfg.detect("x.com")?.id, "x");
  assert.equal(cfg.detect("twitter.com")?.id, "x");
  assert.equal(cfg.detect("www.instagram.com")?.id, "instagram");
  assert.equal(cfg.detect("www.threads.com")?.id, "threads");
  assert.equal(cfg.detect("threads.net")?.id, "threads");
  assert.equal(cfg.detect("www.tiktok.com")?.id, "tiktok");
  assert.equal(cfg.detect("www.youtube.com")?.id, "youtube");
  assert.equal(cfg.detect("web.whatsapp.com")?.id, "whatsapp");
  assert.equal(cfg.detect("web.telegram.org")?.id, "telegram");
  assert.equal(cfg.detect("example.com"), null);
  assert.equal(cfg.detect("notx.com"), null);
  for (const site of cfg.list()) {
    assert.ok(site.name && site.id, "site needs id + name");
    assert.ok(site.content.length > 0, `${site.id}: needs content selectors`);
    assert.ok(site.composers.length > 0, `${site.id}: needs composer selectors`);
    assert.doesNotThrow(() => new RegExp(`^(${site.sendLabels})$`, "i"), `${site.id}: bad sendLabels`);
  }
});

test("x selectors match the current live DOM (no data-testid)", () => {
  const x = cfg.sites.x;
  assert.ok(x.content.includes('article [lang][dir="auto"]'), "tweet text");
  assert.ok(x.content.includes('main [dir="auto"]'), "bios and names");
  assert.ok(x.composers.some((s) => s.includes('contenteditable="true"')), "composer");
  assert.ok(new RegExp(`^(${x.sendLabels})$`, "i").test("Post"));
  assert.ok(new RegExp(`^(${x.sendLabels})$`, "i").test("Post text"));
  assert.ok(new RegExp(`^(${x.sendLabels})$`, "i").test("Reply"));
});

test("reddit selectors match the current live DOM", () => {
  const reddit = cfg.sites.reddit;
  assert.ok(reddit.content.includes('shreddit-post [slot="text-body"]'), "post body");
  assert.ok(reddit.content.includes('shreddit-comment [slot="comment"]'), "comment body (t1_<id>-comment-rtjson-content)");
  assert.ok(!reddit.content.includes('shreddit-comment [id^="comment-content"]'), "old comment selector no longer matches");
});

test("threads selectors match the current live DOM", () => {
  const threads = cfg.sites.threads;
  assert.ok(threads.content.includes('[data-pressable-container] span[dir="auto"]'), "post and reply text");
  assert.ok(threads.composers.some((s) => s.includes('contenteditable="true"')), "composer");
  assert.ok(new RegExp(`^(${threads.sendLabels})$`, "i").test("Post"));
  assert.ok(new RegExp(`^(${threads.sendLabels})$`, "i").test("Reply"));
});

test("manifest covers every config host and references existing files", () => {
  const cs = manifest.content_scripts[0];
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.name, "Sopan Santun");
  for (const p of ["storage", "activeTab", "scripting"]) {
    assert.ok(manifest.permissions.includes(p), `missing permission ${p}`);
  }

  for (const host of cfg.list().flatMap((s) => s.hosts)) {
    const pattern = `https://${host}/*`;
    assert.ok(cs.matches.includes(pattern), `content_scripts matches missing ${pattern}`);
    assert.ok(manifest.web_accessible_resources[0].matches.includes(pattern), `web_accessible_resources missing ${pattern}`);
  }
  assert.equal(new Set(cs.matches).size, cs.matches.length, "duplicate match patterns");

  assert.ok(manifest.web_accessible_resources[0].resources.includes("fonts/SopanSans.woff2"));
  for (const f of [...cs.js, ...cs.css, ...Object.values(manifest.icons), manifest.action.default_popup]) {
    assert.ok(existsSync(join(EXT, f)), `missing file ${f}`);
  }
  assert.equal(cs.js[0], "src/soften.js", "soften.js must load first");
  assert.equal(cs.js.at(-1), "src/content.js", "content.js must load last");

  const gecko = manifest.browser_specific_settings.gecko;
  assert.ok(gecko.id, "Firefox needs a stable add-on id");
  assert.deepEqual(gecko.data_collection_permissions.required, ["none"], "AMO requires the data collection declaration");
});

test("pack.mjs builds a self-contained zip of the runtime files", async () => {
  const { collectFiles, buildZip } = await import("../scripts/pack.mjs");
  const files = collectFiles();
  const names = files.map((f) => f.name);
  assert.deepEqual(names, [...names].sort(), "entries are sorted");
  for (const f of [
    "manifest.json",
    "src/config.js",
    "src/content.js",
    "src/overlay.css",
    "src/soften.js",
    "popup/popup.html",
    "popup/popup.css",
    "popup/popup.js",
    "icons/logo-small.svg",
    "fonts/SopanSans.woff2",
    "fonts/OFL.txt",
    "LICENSE",
  ]) {
    assert.ok(names.includes(f), `zip missing ${f}`);
  }
  assert.ok(!names.some((n) => /^(test|scripts|icons\/source)\//.test(n) || n === "README.md"), "zip should only ship runtime files");

  const zip = buildZip(files, new Date(2026, 0, 1));
  assert.equal(zip.readUInt32LE(0), 0x04034b50, "starts with a local file header");
  const eocd = zip.subarray(zip.length - 22);
  assert.equal(eocd.readUInt32LE(0), 0x06054b50, "ends with the end-of-central-directory record");
  assert.equal(eocd.readUInt16LE(10), files.length, "entry count");
  assert.equal(eocd.readUInt32LE(16) + eocd.readUInt32LE(12), zip.length - 22, "central directory size + offset line up");
});

test("icons come from the logo pack at the manifest sizes", () => {
  const dims = (file) => {
    const buf = readFileSync(join(EXT, file));
    return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
  };
  for (const [size, file] of Object.entries(manifest.icons)) {
    assert.deepEqual(dims(file), [Number(size), Number(size)], file);
  }
  for (const f of ["icons/logo-small.svg", "icons/source/logo-small.png", "icons/source/logo-primary.png", "icons/source/OFL.txt"]) {
    assert.ok(existsSync(join(EXT, f)), `missing ${f}`);
  }
  assert.ok(read("popup/popup.html").includes('src="../icons/logo-small.svg"'), "popup header shows the logo mark");
  assert.ok(read("test/harness.html").includes('src="../icons/logo-small.svg"'), "harness header shows the logo mark");
});

test("popup version comes from the manifest", () => {
  assert.ok(read("popup/popup.html").includes('<span id="version">'), "footer version span needs an id");
  assert.ok(read("popup/popup.js").includes("runtime?.getManifest"), "popup.js should read the version from the manifest");
  assert.ok(existsSync(join(EXT, "LICENSE")), "extension code needs a LICENSE");
  assert.ok(existsSync(join(EXT, "PRIVACY.md")), "privacy policy missing");
  assert.ok(existsSync(join(EXT, "..", ".github/workflows/extension.yml")), "CI workflow missing");
});

test("overlay.css has a rule block for each site and the font face", () => {
  const css = read("src/overlay.css");
  assert.match(css, /@font-face\s*\{[^}]*SopanSans\.woff2/);
  assert.match(css, /font-feature-settings:\s*"calt"\s*1/);
  for (const site of cfg.list()) {
    assert.ok(css.includes(`html.sopan-santun-font[data-sopan-santun-site="${site.id}"] ${site.content[0]}`), `${site.id}: first content selector missing from overlay.css`);
    assert.ok(css.includes(`html.sopan-santun-font[data-sopan-santun-site="${site.id}"] ${site.composers[0]}`), `${site.id}: first composer selector missing from overlay.css`);
  }
});

test("scripts parse cleanly", () => {
  for (const f of ["src/config.js", "src/content.js", "src/soften.js", "popup/popup.js"]) {
    assert.doesNotThrow(() => new vm.Script(read(f), { filename: f }), f);
  }
});
