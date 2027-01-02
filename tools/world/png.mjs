/* A small PNG writer for pixel art: a grid of colours ('#rrggbb', or null for see-through), each square n pixels across. Nothing to install */
import { deflateSync, crc32 as crc } from 'zlib';
const TABLE = Array.from({length:256}, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ c >>> 1 : c >>> 1; return c >>> 0; }), crc32 = crc || (b => { let c = ~0; for (const x of b) c = TABLE[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0; });
const chunk = (type, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(type, 4, 'latin1'); data.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)), 8 + data.length); return b; };
export function png(grid, n = 1) {
  const H = grid.length, W = grid[0].length, names = [...new Set(grid.flat())].sort((a, b) => (a !== null) - (b !== null)); if (names.length > 256) throw new Error(`${names.length} colours: 256 is the most`);
  const at = new Map(names.map((c, i) => [c, i])), head = Buffer.alloc(13); head.writeUInt32BE(W * n, 0); head.writeUInt32BE(H * n, 4); head.set([8, 3, 0, 0, 0], 8);
  const line = W * n + 1, px = Buffer.alloc(line * H * n); grid.forEach((row, y) => { for (let j = 0; j < n; j++) row.forEach((c, x) => px.fill(at.get(c), line * (y * n + j) + 1 + x * n, line * (y * n + j) + 1 + (x + 1) * n)); });
  const pal = Buffer.from(names.flatMap(c => c ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : [0, 0, 0])), out = [Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', pal)];
  if (names[0] === null) out.push(chunk('tRNS', Buffer.from([0]))); return Buffer.concat([...out, chunk('IDAT', deflateSync(px, {level:9})), chunk('IEND', Buffer.alloc(0))]);
}
