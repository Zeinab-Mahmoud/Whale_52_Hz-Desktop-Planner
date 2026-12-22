/**
 * Generate a simple 16x16 tray icon PNG for 52Hz Desktop Planner
 * Run with: node scripts/generate-tray-icon.js
 */
const fs = require('fs');
const path = require('path');

// Minimal valid 16x16 PNG (blue circle on transparent background)
// This is a hand-crafted minimal PNG for the tray icon
function createTrayIconPNG() {
  // 16x16 RGBA pixel data - a simple "52" styled icon
  // We'll create a minimal valid PNG file
  const width = 16;
  const height = 16;

  // Create raw RGBA pixel data
  const pixels = Buffer.alloc(width * height * 4);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const cx = x - 7.5;
      const cy = y - 7.5;
      const dist = Math.sqrt(cx * cx + cy * cy);

      if (dist < 6) {
        // Blue circle (#3498db)
        pixels[idx] = 52;     // R
        pixels[idx + 1] = 152; // G
        pixels[idx + 2] = 219; // B
        pixels[idx + 3] = 255; // A

        // White "52" text approximation - simple pattern
        if (dist < 4.5) {
          // Inner area - lighter blue
          pixels[idx] = 41;
          pixels[idx + 1] = 128;
          pixels[idx + 2] = 185;
          pixels[idx + 3] = 255;
        }
      } else {
        // Transparent
        pixels[idx] = 0;
        pixels[idx + 1] = 0;
        pixels[idx + 2] = 0;
        pixels[idx + 3] = 0;
      }
    }
  }

  // Create a minimal valid PNG file
  // PNG signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type (RGBA)
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const ihdrChunk = createChunk('IHDR', ihdr);

  // IDAT chunk (compressed image data)
  // Add filter bytes (0 for each row)
  const rawData = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    rawData[y * (1 + width * 4)] = 0; // filter none
    pixels.copy(rawData, y * (1 + width * 4) + 1, y * width * 4, (y + 1) * width * 4);
  }

  const zlib = require('zlib');
  const compressed = zlib.deflateSync(rawData);
  const idatChunk = createChunk('IDAT', compressed);

  // IEND chunk
  const iendChunk = createChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

function createChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);

  const typeBuffer = Buffer.from(type, 'ascii');
  const crcData = Buffer.concat([typeBuffer, data]);

  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcData), 0);

  return Buffer.concat([length, typeBuffer, data, crc]);
}

function crc32(buf) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      if (crc & 1) {
        crc = (crc >>> 1) ^ 0xEDB88320;
      } else {
        crc = crc >>> 1;
      }
    }
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

const icon = createTrayIconPNG();
const outputPath = path.join(__dirname, '..', 'public', 'tray-icon.png');
fs.writeFileSync(outputPath, icon);
console.log(`Tray icon created at: ${outputPath}`);
