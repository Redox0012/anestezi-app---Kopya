import { deflateSync } from 'node:zlib'

// Build-time PNG generation keeps the installable icons available without external tools.
const crc32 = (bytes) => {
  let crc = 0xffffffff
  for (const byte of bytes) {
    crc ^= byte
    for (let i = 0; i < 8; i += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1))
  }
  return (crc ^ 0xffffffff) >>> 0
}
const chunk = (type, data) => {
  const name = Buffer.from(type)
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const checksum = Buffer.alloc(4)
  checksum.writeUInt32BE(crc32(Buffer.concat([name, data])))
  return Buffer.concat([length, name, data, checksum])
}
const distance = (x, y, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(x - ax - t * dx, y - ay - t * dy)
}

export function makeIcon(size) {
  const points = [[0.23, 0.53], [0.38, 0.53], [0.44, 0.39], [0.51, 0.69], [0.58, 0.43], [0.64, 0.53], [0.77, 0.53]]
  const data = Buffer.alloc((size * 4 + 1) * size)
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const px = (x + 0.5) / size, py = (y + 0.5) / size
      const glow = Math.max(0, 1 - Math.hypot(px - 0.42, py - 0.35) * 1.4)
      let d = Infinity
      for (let i = 1; i < points.length; i += 1) d = Math.min(d, distance(px, py, ...points[i - 1], ...points[i]))
      const ink = Math.max(0, Math.min(1, (0.019 - d) * size + 0.5))
      const bg = [9 + 14 * glow, 17 + 42 * glow, 32 + 49 * glow]
      const fg = [94, 234, 212]
      const pos = y * (size * 4 + 1) + 1 + x * 4
      for (let c = 0; c < 3; c += 1) data[pos + c] = Math.round(bg[c] * (1 - ink) + fg[c] * ink)
      data[pos + 3] = 255
    }
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header[8] = 8
  header[9] = 6
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(data)), chunk('IEND', Buffer.alloc(0))])
}
