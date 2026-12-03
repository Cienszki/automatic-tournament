// Reads what a size-adjusted fallback font needs from a font file (woff2, OpenType or TrueType):
// the vertical metrics browsers use and the average width of its letters. No dependency: the
// tables wanted here are stored untransformed in a woff2, or (hmtx) with the widths first.

import zlib from 'node:zlib';

export interface FontMetrics {
  unitsPerEm: number;
  ascent: number;
  descent: number;
  lineGap: number;
  /** Average advance of text, weighted by how often each letter appears. */
  averageWidth: number;
  /** Whether the font has a glyph for a character. */
  has: (code: number) => boolean;
  /** A character's advance in font units, or null when the font does not have it. */
  advance: (code: number) => number | null;
}

/** woff2's numbering of the known tables, as far as they are needed. */
const KNOWN = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep'];

/** Rough letter frequencies (per thousand) of mixed European text, some of it in capitals. */
const FREQUENCY: Readonly<Record<string, number>> = {
  ' ': 150, a: 70, e: 72, i: 64, o: 60, n: 52, r: 46, z: 36, t: 44, s: 44, w: 30, c: 34, y: 28, l: 34, d: 34, k: 26, m: 28,
  p: 26, u: 26, j: 12, h: 24, b: 14, g: 16, f: 10, v: 6, x: 2, q: 1, ó: 5, ł: 8, ą: 5, ę: 6, ś: 4, ż: 4, ć: 2, ń: 2,
  A: 12, D: 8, E: 10, I: 10, K: 6, L: 6, N: 8, O: 9, R: 8, S: 9, T: 8, U: 5, W: 6, Y: 5, Z: 6, 0: 4, 1: 4, 2: 4, 5: 3,
};

function woff2Tables(file: Buffer): Map<string, Buffer> {
  const count = file.readUInt16BE(12);
  let at = 48;
  const varint = () => {
    let value = 0;
    for (let i = 0; i < 5; i++) {
      const byte = file[at++];
      value = value * 128 + (byte & 127);
      if (!(byte & 128)) return value;
    }
    throw new Error('bad woff2 length');
  };
  const entries = Array.from({ length: count }, () => {
    const flags = file[at++];
    const index = flags & 63;
    let tag: string;
    if (index === 63) {
      tag = file.toString('latin1', at, at + 4);
      at += 4;
    } else {
      tag = KNOWN[index] ?? `#${index}`;
    }
    const version = flags >> 6;
    const length = varint();
    const transformed = tag === 'glyf' || tag === 'loca' ? version !== 3 : version !== 0;
    return { tag, transformed, length: transformed ? varint() : length };
  });
  const data = zlib.brotliDecompressSync(file.subarray(at, at + file.readUInt32BE(20)));
  const out = new Map<string, Buffer>();
  let offset = 0;
  for (const e of entries) {
    // A transformed hmtx starts with one byte of flags; the widths follow, without the bearings.
    out.set(e.tag === 'hmtx' && e.transformed ? 'hmtx*' : e.tag, data.subarray(offset, offset + e.length));
    offset += e.length;
  }
  return out;
}

function sfntTables(file: Buffer): Map<string, Buffer> {
  const out = new Map<string, Buffer>();
  for (let i = 0; i < file.readUInt16BE(4); i++) {
    const at = 12 + i * 16;
    const start = file.readUInt32BE(at + 8);
    out.set(file.toString('latin1', at, at + 4), file.subarray(start, start + file.readUInt32BE(at + 12)));
  }
  return out;
}

/** Character to glyph, from the font's Unicode format 4 table (every font here has one). */
function readCmap(cmap: Buffer): (code: number) => number {
  for (let i = 0; i < cmap.readUInt16BE(2); i++) {
    const at = cmap.readUInt32BE(4 + i * 8 + 4);
    if (cmap.readUInt16BE(at) !== 4) continue;
    const segX2 = cmap.readUInt16BE(at + 6);
    const [ends, starts, deltas, offsets] = [at + 14, at + 16 + segX2, at + 16 + segX2 * 2, at + 16 + segX2 * 3];
    return (code) => {
      for (let s = 0; s < segX2; s += 2) {
        if (code > cmap.readUInt16BE(ends + s)) continue;
        const start = cmap.readUInt16BE(starts + s);
        if (code < start) return 0;
        const offset = cmap.readUInt16BE(offsets + s);
        const delta = cmap.readUInt16BE(deltas + s);
        if (offset === 0) return (code + delta) & 0xffff;
        const glyph = cmap.readUInt16BE(offsets + s + offset + (code - start) * 2);
        return glyph === 0 ? 0 : (glyph + delta) & 0xffff;
      }
      return 0;
    };
  }
  throw new Error('no format 4 cmap');
}

export function readMetrics(file: Buffer): FontMetrics {
  const tables = file.toString('latin1', 0, 4) === 'wOF2' ? woff2Tables(file) : sfntTables(file);
  const table = (tag: string): Buffer => {
    const t = tables.get(tag);
    if (!t) throw new Error(`the font has no ${tag} table`);
    return t;
  };
  const [head, hhea] = [table('head'), table('hhea')];
  const glyph = readCmap(table('cmap'));
  const metricCount = hhea.readUInt16BE(34);
  const packed = tables.get('hmtx*');
  const advance = (g: number): number => {
    const i = Math.min(g, metricCount - 1);
    return packed ? packed.readUInt16BE(1 + i * 2) : table('hmtx').readUInt16BE(i * 4);
  };
  let sum = 0;
  let weights = 0;
  for (const [char, n] of Object.entries(FREQUENCY)) {
    const g = glyph(char.codePointAt(0) ?? 0);
    if (g === 0) continue;
    sum += advance(g) * n;
    weights += n;
  }
  return {
    unitsPerEm: head.readUInt16BE(18),
    ascent: hhea.readInt16BE(4), descent: hhea.readInt16BE(6), lineGap: hhea.readInt16BE(8),
    averageWidth: sum / weights,
    has: (code) => glyph(code) !== 0,
    advance: (code) => (glyph(code) === 0 ? null : advance(glyph(code))),
  };
}
