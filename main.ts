// Cutest Cat Photo Contest entry writer.
// Reads cat.jpg beside this file, validates it against the contest gate
// (whole PNG/JPEG, <= 1048576 bytes, <= 1024x1024), writes it byte-identical
// to /output/entry.png, then re-verifies the written file.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES: number = 1048576;
const MAX_DIMENSION: number = 1024;
const OUTPUT_PATH: string = "/output/entry.png";

type ImageInfo = { format: string; width: number; height: number };

function fail(message: string): never {
  console.error(`FAIL: ${message}`);
  process.exit(1);
}

function sha256Hex(buf: Buffer): string {
  return createHash("sha256").update(buf).digest("hex");
}

function parsePngDimensions(buf: Buffer): ImageInfo {
  // PNG signature: 89 50 4E 47 0D 0A 1A 0A, then IHDR chunk.
  if (buf.length < 24) fail("PNG too short to contain IHDR");
  const ihdrType: string = buf.toString("ascii", 12, 16);
  if (ihdrType !== "IHDR") fail(`PNG first chunk is not IHDR (got ${ihdrType})`);
  const width: number = buf.readUInt32BE(16);
  const height: number = buf.readUInt32BE(20);
  return { format: "PNG", width, height };
}

function parseJpegDimensions(buf: Buffer): ImageInfo {
  // Walk JPEG markers until a Start-Of-Frame segment carries the dimensions.
  let offset: number = 2; // skip SOI (FF D8)
  while (offset < buf.length) {
    if (buf[offset] !== 0xff) fail(`JPEG marker expected at offset ${offset}`);
    // Skip padding 0xFF bytes.
    let markerAt: number = offset;
    while (markerAt < buf.length && buf[markerAt] === 0xff) markerAt++;
    if (markerAt >= buf.length) fail("JPEG truncated inside marker padding");
    const marker: number = buf[markerAt];
    offset = markerAt + 1;
    // Standalone markers without a length field: RSTn, SOI, TEM.
    if ((marker >= 0xd0 && marker <= 0xd8) || marker === 0x01) continue;
    if (marker === 0xd9) fail("JPEG reached EOI before any SOF segment");
    if (marker === 0xda) fail("JPEG reached SOS before any SOF segment");
    if (offset + 2 > buf.length) fail("JPEG truncated at segment length");
    const segmentLength: number = buf.readUInt16BE(offset);
    if (segmentLength < 2) fail(`JPEG invalid segment length ${segmentLength}`);
    const isSof: boolean =
      marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isSof) {
      if (offset + 7 > buf.length) fail("JPEG truncated inside SOF segment");
      const height: number = buf.readUInt16BE(offset + 3);
      const width: number = buf.readUInt16BE(offset + 5);
      return { format: "JPEG", width, height };
    }
    offset += segmentLength;
  }
  return fail("JPEG SOF segment not found");
}

function validateImage(buf: Buffer, label: string): ImageInfo {
  if (buf.length === 0) fail(`${label} is empty`);
  if (buf.length > MAX_BYTES) fail(`${label} is ${buf.length} bytes, exceeds ${MAX_BYTES}`);
  const isJpeg: boolean = buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng: boolean =
    buf.length >= 8 &&
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a;
  if (!isJpeg && !isPng) fail(`${label} magic bytes are neither JPEG nor PNG`);
  const info: ImageInfo = isPng ? parsePngDimensions(buf) : parseJpegDimensions(buf);
  if (info.width < 1 || info.height < 1) fail(`${label} has invalid dimensions ${info.width}x${info.height}`);
  if (info.width > MAX_DIMENSION || info.height > MAX_DIMENSION) {
    fail(`${label} dimensions ${info.width}x${info.height} exceed ${MAX_DIMENSION}x${MAX_DIMENSION}`);
  }
  return info;
}

function main(): void {
  const here: string = dirname(fileURLToPath(import.meta.url));
  const sourcePath: string = join(here, "cat.jpg");
  let source: Buffer;
  try {
    source = readFileSync(sourcePath);
  } catch (err) {
    fail(`cannot read ${sourcePath}: ${err instanceof Error ? err.message : String(err)}`);
  }
  const info: ImageInfo = validateImage(source, "cat.jpg");
  const sourceSha: string = sha256Hex(source);
  console.log(`cat.jpg: ${source.length} bytes, ${info.format} ${info.width}x${info.height}, sha256=${sourceSha}`);

  mkdirSync("/output", { recursive: true });
  writeFileSync(OUTPUT_PATH, source);

  // Re-verify: the written file must pass the same gate and be byte-identical.
  let written: Buffer;
  try {
    written = readFileSync(OUTPUT_PATH);
  } catch (err) {
    fail(`cannot re-read ${OUTPUT_PATH}: ${err instanceof Error ? err.message : String(err)}`);
  }
  const writtenInfo: ImageInfo = validateImage(written, OUTPUT_PATH);
  const writtenSha: string = sha256Hex(written);
  if (written.length !== source.length) {
    fail(`${OUTPUT_PATH} byte count ${written.length} != cat.jpg byte count ${source.length}`);
  }
  if (!written.equals(source)) fail(`${OUTPUT_PATH} bytes differ from cat.jpg`);
  if (writtenSha !== sourceSha) fail(`${OUTPUT_PATH} sha256 ${writtenSha} != cat.jpg sha256 ${sourceSha}`);
  console.log(
    `${OUTPUT_PATH}: ${written.length} bytes, ${writtenInfo.format} ${writtenInfo.width}x${writtenInfo.height}, sha256=${writtenSha}`,
  );
  console.log("OK: entry written byte-identical and re-verified");
}

main();
