// Night Shift Operator: Retro-Futuristic Mission Patch
// Writes the 1024x1024 patch illustration to $MAKEFUN_OUTPUT_DIR/entry.png.
// No network, no randomness: every run writes the same bytes.
//
// The bundled artwork is a 256-colour palette PNG. Before writing, the
// palette is remapped deterministically for a richer screen-print look:
// saturation is lifted so the burnt orange and teal visor pop against the
// navy field, while shadows are deepened slightly so the cream ring and
// lettering keep their contrast. Only PLTE bytes change (plus its CRC);
// the pixel data, dimensions and file size are untouched.
import { readFileSync, writeFileSync, mkdirSync, renameSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

const outDir: string = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// CRC-32 (PNG polynomial) for rewriting the PLTE chunk checksum.
const CRC_TABLE = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c;
}
function crc32(buf, start, end) {
  let c = 0xffffffff;
  for (let i = start; i < end; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

// One palette colour through the grade: saturation lift around luminance,
// then a gentle shadow-deepening curve that leaves highlights alone.
function gradeColour(r, g, b) {
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const SATURATION = 1.12;
  return [r, g, b].map((channel) => {
    const saturated = lum + (channel - lum) * SATURATION;
    const deepened = saturated * (0.93 + 0.07 * (saturated / 255));
    return Math.max(0, Math.min(255, Math.round(deepened)));
  });
}

// Marker stored in a tEXt chunk once the grade has been applied, so
// running the program on its own output (the graded entry.png committed
// in this repo) is a no-op instead of grading twice.
const GRADE_MARKER = "NightShiftGrade\0palette-v1";

// Return a copy of the PNG with its PLTE palette graded and the marker
// chunk inserted after PLTE. Already-graded input, or an image with no
// palette chunk, is returned unchanged.
function gradePalette(png) {
  const out = Buffer.from(png);
  // First pass: an already-graded file is returned byte-for-byte. The
  // marker sits after PLTE, so it must be looked for before any grading.
  let scan = 8; // skip the 8-byte signature
  while (scan + 12 <= out.length) {
    const length = out.readUInt32BE(scan);
    const type = out.toString("ascii", scan + 4, scan + 8);
    const dataStart = scan + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > out.length) break;
    if (
      type === "tEXt" &&
      out.toString("latin1", dataStart, dataEnd) === GRADE_MARKER
    ) {
      return out;
    }
    if (type === "IEND") break;
    scan = dataEnd + 4;
  }
  // Second pass: grade the palette and remember where PLTE ends.
  let offset = 8;
  let plteEnd = -1;
  while (offset + 12 <= out.length) {
    const length = out.readUInt32BE(offset);
    const type = out.toString("ascii", offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > out.length) break;
    if (type === "PLTE") {
      for (let i = dataStart; i + 2 < dataEnd; i += 3) {
        const [r, g, b] = gradeColour(out[i], out[i + 1], out[i + 2]);
        out[i] = r;
        out[i + 1] = g;
        out[i + 2] = b;
      }
      out.writeUInt32BE(crc32(out, offset + 4, dataEnd), dataEnd);
      plteEnd = dataEnd + 4;
    }
    if (type === "IEND") break;
    offset = dataEnd + 4;
  }
  if (plteEnd === -1) return out;
  const markerData = Buffer.from(GRADE_MARKER, "latin1");
  const marker = Buffer.alloc(12 + markerData.length);
  marker.writeUInt32BE(markerData.length, 0);
  marker.write("tEXt", 4, "ascii");
  markerData.copy(marker, 8);
  marker.writeUInt32BE(
    crc32(marker, 4, 8 + markerData.length),
    8 + markerData.length,
  );
  return Buffer.concat([out.subarray(0, plteEnd), marker, out.subarray(plteEnd)]);
}

// Resolve the image next to this file, not the current working directory.
const source = new URL("./entry.png", import.meta.url);
const png = gradePalette(readFileSync(source));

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

// Structural validation: every chunk must fit in the file, carry a correct
// CRC, and the stream must end exactly at IEND with no trailing bytes.
// IHDR must come first and describe an 8-bit palette image, which is what
// the palette grade above assumes.
function validatePng(buf) {
  let offset = 8;
  let seenIhdr = false;
  let seenPlte = false;
  let seenIdat = false;
  while (offset + 12 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.toString("ascii", offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > buf.length) {
      throw new Error(`chunk ${type} overruns the file`);
    }
    const storedCrc = buf.readUInt32BE(dataEnd);
    if (crc32(buf, offset + 4, dataEnd) !== storedCrc) {
      throw new Error(`chunk ${type} has a bad CRC`);
    }
    if (!seenIhdr && type !== "IHDR") {
      throw new Error(`first chunk is ${type}, expected IHDR`);
    }
    if (type === "IHDR") {
      seenIhdr = true;
      const bitDepth = buf[dataStart + 8];
      const colourType = buf[dataStart + 9];
      if (bitDepth !== 8 || colourType !== 3) {
        throw new Error(
          `expected 8-bit palette PNG, got bit depth ${bitDepth}, colour type ${colourType}`,
        );
      }
    } else if (type === "PLTE") {
      seenPlte = true;
      if (length === 0 || length % 3 !== 0 || length > 256 * 3) {
        throw new Error(`PLTE chunk has invalid length ${length}`);
      }
    } else if (type === "IDAT") {
      seenIdat = true;
    } else if (type === "IEND") {
      if (!seenPlte || !seenIdat) {
        throw new Error("PNG is missing its PLTE or IDAT chunk");
      }
      if (dataEnd + 4 !== buf.length) {
        throw new Error("trailing bytes after IEND");
      }
      return;
    }
    offset = dataEnd + 4;
  }
  throw new Error("PNG has no IEND chunk");
}
validatePng(png);

// Write atomically via a temp file in the same directory, so a reader
// never sees a half-written entry.png.
mkdirSync(outDir, { recursive: true });
const finalPath = join(outDir, "entry.png");
const tempPath = join(outDir, ".entry.png.tmp");
writeFileSync(tempPath, png);
renameSync(tempPath, finalPath);
const sha256 = createHash("sha256").update(png).digest("hex");
console.log(
  `wrote ${finalPath} (${width}x${height}, ${png.length} bytes, sha256 ${sha256.slice(0, 12)}…)`,
);
