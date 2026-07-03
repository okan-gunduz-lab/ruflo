/**
 * Zero-dependency PNG icon generator for the MatchPoint PWA.
 * Renders the brand mark (green rounded tile + location "point") at 192/512px.
 *
 *   node scripts/generate-icons.mjs
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons');
mkdirSync(OUT, { recursive: true });

// palette
const GREEN = [3, 152, 85];
const GREEN_LIGHT = [50, 213, 131];
const WHITE = [255, 255, 255];

function lerp(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function render(size, maskable) {
  const px = Buffer.alloc(size * size * 4);
  const r = maskable ? size * 0.5 : size * 0.22; // corner radius (maskable = full bleed circle-safe)
  const cx = size / 2;
  const cy = size / 2;

  const inside = (x, y) => {
    if (maskable) return true; // full-bleed background for maskable
    // rounded rect test
    const dx = Math.max(r - x, x - (size - r), 0);
    const dy = Math.max(r - y, y - (size - r), 0);
    return dx * dx + dy * dy <= r * r;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      if (!inside(x, y)) {
        px[i + 3] = 0; // transparent outside tile
        continue;
      }
      // diagonal gradient background
      const t = (x + y) / (2 * size);
      let [rr, gg, bb] = lerp(GREEN_LIGHT, GREEN, t);

      // white location pin: circle head + triangle tail
      const headR = size * 0.19;
      const headCy = cy - size * 0.06;
      const dh = Math.hypot(x - cx, y - headCy);
      const inHead = dh <= headR;
      // tail (triangle pointing down)
      const tailTop = headCy;
      const tailBottom = cy + size * 0.26;
      const halfW = (size * 0.16) * (1 - (y - tailTop) / (tailBottom - tailTop));
      const inTail = y >= tailTop && y <= tailBottom && Math.abs(x - cx) <= Math.max(halfW, 0);

      if (inHead || inTail) {
        [rr, gg, bb] = WHITE;
        // inner green dot
        if (dh <= size * 0.09) [rr, gg, bb] = GREEN;
      }

      px[i] = rr;
      px[i + 1] = gg;
      px[i + 2] = bb;
      px[i + 3] = 255;
    }
  }
  return px;
}

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crc]);
}

function toPng(size, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  // filter byte 0 per scanline
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const targets = [
  { name: 'icon-192.png', size: 192, maskable: false },
  { name: 'icon-512.png', size: 512, maskable: false },
  { name: 'icon-maskable-512.png', size: 512, maskable: true },
];

for (const t of targets) {
  const png = toPng(t.size, render(t.size, t.maskable));
  writeFileSync(join(OUT, t.name), png);
  console.log(`✓ ${t.name} (${png.length} bytes)`);
}
