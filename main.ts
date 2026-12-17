// Night Shift Operator: Retro-Futuristic Mission Patch
// Writes the 1024x1024 patch illustration to $MAKEFUN_OUTPUT_DIR/entry.png.
// No network, no randomness: every run writes the same bytes.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const outDir: string = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Resolve the image next to this file, not the current working directory.
const source = new URL("./entry.png", import.meta.url);
const png = readFileSync(source);

// Refuse to copy anything that is not a PNG (8-byte signature check).
const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
if (png.length < 8 || SIGNATURE.some((b, i) => png[i] !== b)) {
  throw new Error("entry.png is not a PNG file");
}
if (png.length > 1048576) {
  throw new Error(`entry.png is ${png.length} bytes, over the 1 MiB limit`);
}

// PNG IHDR: width and height are big-endian uint32 at bytes 16..24.
const width = png.readUInt32BE(16);
const height = png.readUInt32BE(20);
if (width !== 1024 || height !== 1024) {
  throw new Error(`entry.png is ${width}x${height}, expected 1024x1024`);
}

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), png);
console.log(`wrote ${join(outDir, "entry.png")} (${width}x${height}, ${png.length} bytes)`);
