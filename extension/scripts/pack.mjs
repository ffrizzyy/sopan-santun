// Packs the extension into a zip: only the runtime files, manifest.json at the zip root.
// The zip is ready to upload to a browser store or to share; to install locally you can
// also just load the extension/ folder unpacked.
// Usage: node extension/scripts/pack.mjs [--out <file>]
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, posix, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { deflateRawSync } from "node:zlib";

const EXT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = join(EXT, "..");

// Walks manifest.json and every local file it (or the popup / CSS) points at.
export function collectFiles(extDir = EXT) {
  const manifest = JSON.parse(readFileSync(join(extDir, "manifest.json"), "utf8"));
  const seen = new Map();

  const add = (rel) => {
    const abs = resolve(extDir, rel);
    const key = relative(extDir, abs).split(sep).join("/");
    if (key.startsWith("..")) throw new Error(`${rel} points outside the extension folder`);
    if (!seen.has(key)) {
      if (!existsSync(abs) || !statSync(abs).isFile()) throw new Error(`manifest references a missing file: ${key}`);
      seen.set(key, abs);
    }
    return key;
  };

  const addRefs = (from, re, transform = (s) => s) => {
    const dir = posix.dirname(from);
    if (!from || !existsSync(join(extDir, from))) return;
    const text = readFileSync(join(extDir, from), "utf8");
    for (const m of text.matchAll(re)) {
      const ref = transform(m[1]).trim();
      if (!ref || /^(https?:|data:|#|mailto:)/i.test(ref)) continue;
      add(posix.normalize(posix.join(dir, ref)));
    }
  };

  add("manifest.json");
  for (const f of [
    ...Object.values(manifest.icons || {}),
    ...Object.values(manifest.action?.default_icon || {}),
    manifest.action?.default_popup,
    ...(manifest.content_scripts || []).flatMap((cs) => [...(cs.js || []), ...(cs.css || [])]),
    ...(manifest.web_accessible_resources || []).flatMap((w) => w.resources || []),
  ]) {
    if (f) add(f);
  }
  addRefs(manifest.action?.default_popup, /(?:src|href)="([^"]+)"/g);
  for (const cs of manifest.content_scripts || []) {
    for (const css of cs.css || []) addRefs(css, /url\(\s*["']?([^"')]+)["']?\s*\)/g);
  }
  if (existsSync(join(extDir, "fonts/OFL.txt"))) add("fonts/OFL.txt");
  if (existsSync(join(extDir, "LICENSE"))) add("LICENSE");

  return [...seen.keys()].sort().map((name) => ({ name, data: readFileSync(seen.get(name)) }));
}

function crc32(buf) {
  let crc = ~0;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return ~crc >>> 0;
}

export function buildZip(files, now = new Date()) {
  const time = ((now.getHours() & 31) << 11) | ((now.getMinutes() & 63) << 5) | ((now.getSeconds() / 2) & 31);
  const date = (((now.getFullYear() - 1980) & 127) << 9) | (((now.getMonth() + 1) & 15) << 5) | (now.getDate() & 31);
  const local = [];
  const central = [];
  let offset = 0;

  for (const { name, data } of files) {
    const nameBuf = Buffer.from(name, "utf8");
    const deflated = deflateRawSync(data, { level: 9 });
    const useDeflate = deflated.length < data.length;
    const body = useDeflate ? deflated : data;
    const method = useDeflate ? 8 : 0;
    const crc = crc32(data);

    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(0x0800, 6); // UTF-8 names
    lh.writeUInt16LE(method, 8);
    lh.writeUInt16LE(time, 10);
    lh.writeUInt16LE(date, 12);
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(body.length, 18);
    lh.writeUInt32LE(data.length, 22);
    lh.writeUInt16LE(nameBuf.length, 26);
    lh.writeUInt16LE(0, 28);
    local.push(lh, nameBuf, body);

    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(0x031e, 4); // made by: UNIX, v3.0
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(0x0800, 8);
    cd.writeUInt16LE(method, 10);
    cd.writeUInt16LE(time, 12);
    cd.writeUInt16LE(date, 14);
    cd.writeUInt32LE(crc, 16);
    cd.writeUInt32LE(body.length, 20);
    cd.writeUInt32LE(data.length, 24);
    cd.writeUInt16LE(nameBuf.length, 28);
    cd.writeUInt32LE((0o100644 << 16) >>> 0, 38); // regular file, rw-r--r--
    cd.writeUInt32LE(offset, 42);
    central.push(cd, nameBuf);

    offset += lh.length + nameBuf.length + body.length;
  }

  const cdBuf = Buffer.concat(central);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, cdBuf, eocd]);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const manifest = JSON.parse(readFileSync(join(EXT, "manifest.json"), "utf8"));
  const outArg = process.argv.indexOf("--out");
  const out = outArg > 0 ? resolve(process.argv[outArg + 1]) : join(ROOT, "build", `sopan-santun-v${manifest.version}.zip`);
  const files = collectFiles();
  const zip = buildZip(files);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, zip);
  console.log(`packed ${files.length} files -> ${out} (${(zip.length / 1024).toFixed(1)} KB)`);
}
