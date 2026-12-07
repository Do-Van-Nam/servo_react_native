#!/usr/bin/env node
/**
 * Generates app icons / splash / notification icon as PNG without native deps.
 * Brand mark: rounded "plate" ring on the brand color. Per-environment variants get
 * a colored corner ribbon so dev/staging builds are distinguishable on the home screen.
 *
 * Usage: node scripts/generate-icons.mjs [--brand "#3D4A99"]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'assets', 'images');
mkdirSync(out, { recursive: true });

const argBrand = process.argv.indexOf('--brand');
const BRAND = argBrand > -1 ? process.argv[argBrand + 1] : '#3D4A99';

const hex = (h) => {
  const v = h.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16));
};

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};

function png(size, pixel) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = pixel(x + 0.5, y + 0.5, size);
      const o = y * (size * 4 + 1) + 1 + x * 4;
      raw[o] = r;
      raw[o + 1] = g;
      raw[o + 2] = b;
      raw[o + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));
/** Anti-aliased coverage of a ring centered in the canvas. */
const ring = (x, y, s, rOuter, rInner) => {
  const d = Math.hypot(x - s / 2, y - s / 2);
  return clamp01(rOuter * s - d + 0.5) * clamp01(d - rInner * s + 0.5);
};
const disc = (x, y, s, r) => clamp01(r * s - Math.hypot(x - s / 2, y - s / 2) + 0.5);
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

const brand = hex(BRAND);
const white = [255, 255, 255];
/** Mark = outer plate ring + inner dot. */
const mark = (x, y, s, scale = 1) =>
  Math.max(ring(x, y, s, 0.3 * scale, 0.235 * scale), disc(x, y, s, 0.1 * scale));

/** Diagonal band across the top-right corner (environment marker). */
const ribbon = (x, y, s) => {
  const t = x / s + (1 - y / s);
  return t > 1.55 && t < 1.75;
};

function icon(envColor) {
  return (x, y, s) => {
    const base = envColor && ribbon(x, y, s) ? hex(envColor) : brand;
    return [...mix(base, white, mark(x, y, s)), 255];
  };
}

const files = {
  'icon.png': [1024, icon()],
  'icon-development.png': [1024, icon('#FF9F0A')],
  'icon-staging.png': [1024, icon('#FF4D8D')],
  // Adaptive icon: foreground is the mark on transparent (safe zone = 66%), background is solid.
  'android-icon-foreground.png': [
    1024,
    (x, y, s) => [...white, Math.round(mark(x, y, s, 0.66) * 255)],
  ],
  'android-icon-background.png': [1024, () => [...brand, 255]],
  'android-icon-monochrome.png': [
    1024,
    (x, y, s) => [...white, Math.round(mark(x, y, s, 0.66) * 255)],
  ],
  'splash-icon.png': [512, (x, y, s) => [...white, Math.round(mark(x, y, s, 1.4) * 255)]],
  // Android status bar icon must be white on transparent.
  'notification-icon.png': [96, (x, y, s) => [...white, Math.round(mark(x, y, s, 1.4) * 255)]],
  'favicon.png': [48, icon()],
};

for (const [name, [size, fn]] of Object.entries(files)) {
  writeFileSync(join(out, name), png(size, fn));
}
process.stdout.write(`Generated ${Object.keys(files).length} images in assets/images\n`);
