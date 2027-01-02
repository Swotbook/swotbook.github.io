"""Puts a painted world into one 8-bit picture: the layers and every sprite side by side, with a list of where they all are kept inside
the picture itself (so a world is one file to download)."""
import json, struct, zlib
import numpy as np
def _shelves(items, W):
    """tallest first, along shelves"""
    at = {}; x = y = row = 0
    for k, a in sorted(items.items(), key=lambda i: (-i[1].shape[0], -i[1].shape[1], i[0])):
        h, w = a.shape
        if x + w > W: x = 0; y += row; row = 0
        at[k] = [x, y, w, h]; x += w; row = max(row, h)
    return at, y + row
def crop(a):
    """leave off the empty edges. Returns the rest and how far in it starts"""
    ys, xs = np.nonzero(a); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; return a[y0:y1, x0:x1], int(x0), int(y0)
def png(a, note):
    try: import zopfli.zlib as z; squash = lambda b: z.compress(b, numiterations=15)
    except ImportError: squash = lambda b: zlib.compress(b, 9)
    H, W = a.shape; best = None
    def rows(kind):
        out = bytearray(); prev = np.zeros(W, np.uint8)
        for y in range(H):
            r = a[y]; left = np.concatenate([[0], r[:-1]]).astype(np.uint8); cand = [r, r - left, r - prev]
            k = kind if kind < 3 else int(np.argmin([np.count_nonzero(np.diff(c.astype(int))) for c in cand])); out.append(k); out += cand[k].astype(np.uint8).tobytes(); prev = r
        return bytes(out)
    raw = min((rows(k) for k in (0, 2, 3)), key=lambda b: len(zlib.compress(b, 9))); ch = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    return b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', W, H, 8, 0, 0, 0, 0)) + ch(b'tEXt', b'world\0' + json.dumps(note, separators=(',', ':')).encode('latin-1')) + ch(b'IDAT', squash(raw)) + ch(b'IEND', b'')
def pack(path, layers, sprites, note, W=1024):
    """layers: {name: 8-bit array}, sprites: {name: (material, level)} or a list of them for something that moves"""
    flat = {}
    for k, v in layers.items(): flat['L:' + k] = v
    for k, v in sprites.items():
        for i, (m, l) in enumerate(v if isinstance(v, list) else [v]): flat[f'S:{k}' + (f':{i}' if isinstance(v, list) else '')] = np.where(m > 0, m.astype(int) * 8 + l, 0).astype(np.uint8)
    W = max([W] + [a.shape[1] for a in flat.values()]); at, H = _shelves(flat, W); sheet = np.zeros((H, W), np.uint8)
    for k, (x, y, w, h) in at.items(): sheet[y:y + h, x:x + w] = flat[k]
    note = dict(note); note['at'] = at; b = png(sheet, note); open(path, 'wb').write(b); return len(b), sheet.shape, sheet, note
