// Generates build/icon.ico — a 256x256 dark rounded-square icon with a red play button.
// Run with: node scripts/generate-icon.js
// No dependencies needed (uses Node.js built-in zlib).

const fs = require('fs')
const zlib = require('zlib')
const path = require('path')

const SIZE = 256

// RGBA pixel buffer
const pixels = Buffer.alloc(SIZE * SIZE * 4, 0)

function setPixel(x, y, r, g, b, a) {
  if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) return
  const i = (y * SIZE + x) * 4
  pixels[i] = r; pixels[i + 1] = g; pixels[i + 2] = b; pixels[i + 3] = a
}

function dist(x1, y1, x2, y2) {
  return Math.sqrt((x1 - x2) ** 2 + (y1 - y2) ** 2)
}

function inRoundedRect(x, y, rx, ry, rw, rh, cr) {
  if (x < rx || x >= rx + rw || y < ry || y >= ry + rh) return false
  const corners = [
    [rx + cr, ry + cr], [rx + rw - cr, ry + cr],
    [rx + cr, ry + rh - cr], [rx + rw - cr, ry + rh - cr]
  ]
  for (const [cx, cy] of corners) {
    if (x < cx && y < cy && dist(x, y, cx, cy) > cr) return false
    if (x > cx && y < cy && dist(x, y, cx, cy) > cr) return false
    if (x < cx && y > cy && dist(x, y, cx, cy) > cr) return false
    if (x > cx && y > cy && dist(x, y, cx, cy) > cr) return false
  }
  // Precise corner check using quadrant logic
  if (x < rx + cr && y < ry + cr) return dist(x, y, rx + cr, ry + cr) <= cr
  if (x >= rx + rw - cr && y < ry + cr) return dist(x, y, rx + rw - cr, ry + cr) <= cr
  if (x < rx + cr && y >= ry + rh - cr) return dist(x, y, rx + cr, ry + rh - cr) <= cr
  if (x >= rx + rw - cr && y >= ry + rh - cr) return dist(x, y, rx + rw - cr, ry + rh - cr) <= cr
  return true
}

// Check if point is inside the play triangle
// Triangle vertices: (82,72) top-left, (82,184) bottom-left, (186,128) right
function inTriangle(px, py) {
  const [x1, y1] = [82, 72]
  const [x2, y2] = [82, 184]
  const [x3, y3] = [186, 128]
  const d1 = (px - x2) * (y1 - y2) - (x1 - x2) * (py - y2)
  const d2 = (px - x3) * (y2 - y3) - (x2 - x3) * (py - y3)
  const d3 = (px - x1) * (y3 - y1) - (x3 - x1) * (py - y1)
  const hasNeg = (d1 < 0) || (d2 < 0) || (d3 < 0)
  const hasPos = (d1 > 0) || (d2 > 0) || (d3 > 0)
  return !(hasNeg && hasPos)
}

// Background: #1a1a2e (dark navy)
const BG = [26, 26, 46]
// Red play button: #e50914 (Netflix red, slightly brightened for icon legibility)
const RED = [229, 9, 20]
// White circle behind play button
const WHITE = [255, 255, 255]
const CENTER = SIZE / 2
const CIRCLE_R = 90

for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    // Rounded background
    if (inRoundedRect(x, y, 4, 4, SIZE - 8, SIZE - 8, 52)) {
      setPixel(x, y, ...BG, 255)
    }
    // White circle
    if (dist(x, y, CENTER, CENTER) <= CIRCLE_R) {
      setPixel(x, y, ...WHITE, 255)
    }
    // Red play triangle
    if (inTriangle(x, y)) {
      setPixel(x, y, ...RED, 255)
    }
  }
}

// --- PNG encoder ---
function crc32(buf) {
  const table = crc32.table || (crc32.table = (() => {
    const t = []
    for (let i = 0; i < 256; i++) {
      let c = i
      for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
      t[i] = c
    }
    return t
  })())
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function pngChunk(type, data) {
  const t = Buffer.from(type, 'ascii')
  const len = Buffer.allocUnsafe(4); len.writeUInt32BE(data.length)
  const crcBuf = Buffer.allocUnsafe(4)
  crcBuf.writeUInt32BE(crc32(Buffer.concat([t, data])))
  return Buffer.concat([len, t, data, crcBuf])
}

// Build raw scanlines (filter byte 0 = None, then RGBA pixels)
const raw = []
for (let y = 0; y < SIZE; y++) {
  raw.push(0)
  for (let x = 0; x < SIZE; x++) {
    const i = (y * SIZE + x) * 4
    raw.push(pixels[i], pixels[i + 1], pixels[i + 2], pixels[i + 3])
  }
}

const ihdr = Buffer.allocUnsafe(13)
ihdr.writeUInt32BE(SIZE, 0)
ihdr.writeUInt32BE(SIZE, 4)
ihdr[8] = 8  // bit depth
ihdr[9] = 6  // RGBA
ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0

const idat = zlib.deflateSync(Buffer.from(raw))

const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  pngChunk('IHDR', ihdr),
  pngChunk('IDAT', idat),
  pngChunk('IEND', Buffer.alloc(0))
])

// --- ICO wrapper (PNG embedded, modern format) ---
const icoHeader = Buffer.allocUnsafe(6)
icoHeader.writeUInt16LE(0, 0)  // reserved
icoHeader.writeUInt16LE(1, 2)  // type: ICO
icoHeader.writeUInt16LE(1, 4)  // image count

const icoEntry = Buffer.allocUnsafe(16)
icoEntry[0] = 0       // width: 0 = 256
icoEntry[1] = 0       // height: 0 = 256
icoEntry[2] = 0       // color count
icoEntry[3] = 0       // reserved
icoEntry.writeUInt16LE(1, 4)   // planes
icoEntry.writeUInt16LE(32, 6)  // bit count
icoEntry.writeUInt32LE(png.length, 8)   // PNG size
icoEntry.writeUInt32LE(22, 12)          // offset: 6 + 16

const ico = Buffer.concat([icoHeader, icoEntry, png])

const outPath = path.join(__dirname, '..', 'build', 'icon.ico')
fs.mkdirSync(path.dirname(outPath), { recursive: true })
fs.writeFileSync(outPath, ico)
console.log(`Icon written: ${outPath} (${(ico.length / 1024).toFixed(1)} KB)`)

// Also write standalone PNG for README / marketing use
const assetsDir = path.join(__dirname, '..', 'assets')
fs.mkdirSync(assetsDir, { recursive: true })
fs.writeFileSync(path.join(assetsDir, 'logo.png'), png)
console.log(`Logo PNG written: ${path.join(assetsDir, 'logo.png')}`)
