"""Brushes for the pixel worlds. Every pixel is a material (what it's made of) and a level of light from 0 to 7, never a colour: the
colours are worked out when it's shown, from the time of day. The light always comes from the upper left."""
import numpy as np
from scipy import ndimage as nd

def rng(seed): return np.random.default_rng(seed)
def smooth(t): return t * t * (3 - 2 * t)
def _h(ix, iy, seed):
    n = (ix.astype(np.int64) * 374761393 + iy.astype(np.int64) * 668265263 + seed * 1442695041) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff) / 65535.
def noise(x, y, seed=0, wrap=0):
    """smooth noise, 0 to 1, with one blob per unit. wrap: repeats across after that many units"""
    x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float)); ix, iy = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64); fx, fy = smooth(x - ix), smooth(y - iy)
    a, b = (ix % wrap, (ix + 1) % wrap) if wrap else (ix, ix + 1)
    return (_h(a, iy, seed) * (1 - fx) + _h(b, iy, seed) * fx) * (1 - fy) + (_h(a, iy + 1, seed) * (1 - fx) + _h(b, iy + 1, seed) * fx) * fy
def fbm(x, y, seed=0, n=4, gain=.5, ridged=False, wrap=0):
    t = 0; a = 1; w = 0
    for i in range(n):
        v = noise(np.asarray(x) * 2 ** i, np.asarray(y) * 2 ** i, seed + i * 17, wrap * 2 ** i); v = 1 - abs(2 * v - 1) if ridged else v; t = t + a * (v ** 1.6 if ridged else v); w += a; a *= gain
    return t / w
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16. + 1 / 32.
def bayer(H, W): return np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]

class Layer:
    """a see-through sheet to paint on"""
    def __init__(s, W, H): s.W, s.H = W, H; s.m = np.zeros((H, W), np.uint8); s.l = np.zeros((H, W), np.uint8)
    def dot(s, x, y, m, l):
        x, y = int(x), int(y)
        if 0 <= x < s.W and 0 <= y < s.H: s.m[y, x] = m; s.l[y, x] = max(0, min(7, int(l)))
    def rect(s, x, y, w, h, m, l):
        x, y, w, h = int(round(x)), int(round(y)), int(round(w)), int(round(h)); a, b, c, d = max(0, x), max(0, y), min(s.W, x + w), min(s.H, y + h)
        if a < c and b < d: s.m[b:d, a:c] = m; s.l[b:d, a:c] = l
    def line(s, x0, y0, x1, y1, m, l, w=1):
        n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
        for i in range(n):
            t = i / max(1, n - 1)
            for k in range(w): s.dot(round(x0 + (x1 - x0) * t) + k, round(y0 + (y1 - y0) * t), m, l)
    def put(s, sp, x, y, flip=False):
        """a sprite (m, l), standing with the middle of its foot at x, y"""
        m, l = sp; m, l = (m[:, ::-1], l[:, ::-1]) if flip else (m, l); h, w = m.shape; X, Y = int(round(x - w / 2)), int(round(y - h)) + 1
        a, b, c, d = max(0, -X), max(0, -Y), min(w, s.W - X), min(h, s.H - Y)
        if a >= c or b >= d: return
        k = m[b:d, a:c] > 0; s.m[Y + b:Y + d, X + a:X + c][k] = m[b:d, a:c][k]; s.l[Y + b:Y + d, X + a:X + c][k] = l[b:d, a:c][k]
    def over(s, o): k = o.m > 0; s.m[k] = o.m[k]; s.l[k] = o.l[k]
    def index(s): return np.where(s.m > 0, s.m * 8 + s.l, 0).astype(np.uint8)

def tidy(l, m, n=1):
    """no lone pixels: one that's different from everything round it takes the commonest level there"""
    for _ in range(n):
        pad = np.pad(l, 1, mode='edge'); pm = np.pad(m, 1, mode='edge'); H, W = l.shape
        near = np.stack([pad[1 + dy:1 + dy + H, 1 + dx:1 + dx + W] for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1))]); nm = np.stack([pm[1 + dy:1 + dy + H, 1 + dx:1 + dx + W] for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1))])
        same = ((near == l) & (nm == m)).sum(0); med = np.sort(near, 0)[4]; l = np.where(same <= 1, med, l)
    return l.astype(np.uint8)

LIGHT = np.array([-.72, .56, .41]); LIGHT = LIGHT / np.linalg.norm(LIGHT)
def land(W, H, base, hmap, pitch, paint, cast=.5, steep=1., soft=.7):
    """Ground seen from a little above. hmap[z, x] is its height, nearest row first. paint(x, z, height, up, light, y) gives the material and
    level of everything you can see: up is how flat it is, light how much sun it gets, both 0 to 1"""
    Z = hmap.shape[0]; gx = np.gradient(hmap, axis=1) * steep; gz = np.gradient(hmap, axis=0) * steep; n = np.stack([-gx, np.ones_like(gx), gz]); n /= np.linalg.norm(n, axis=0)
    light = np.clip((n * LIGHT[:, None, None]).sum(0), 0, 1)
    if cast:                                                                                   # the shadows hills throw across each other
        run = np.full(Z, -1e9); sh = np.zeros_like(hmap)
        for x in range(W): run = np.maximum(run - cast, hmap[:, x]); sh[:, x] = np.clip((run - hmap[:, x]) / 3, 0, 1)
        light = light * (1 - .85 * sh)
    top = np.full(W, H); rows = np.arange(H)[:, None]; depth = np.full((H, W), -1)
    for z in range(Z):
        sy = np.round(base - z * pitch - hmap[z]).astype(int); k = (rows >= sy) & (rows < top)
        if k.any(): depth[k] = z
        top = np.minimum(top, sy)
    L = Layer(W, H); see = depth >= 0; zz = np.maximum(depth, 0); xx = np.broadcast_to(np.arange(W), (H, W)); li = light[zz, xx]
    if soft: w = nd.gaussian_filter(see.astype(float), soft); li = np.where(see, nd.gaussian_filter(np.where(see, li, 0), soft) / np.maximum(w, 1e-6), 0)
    m, l = paint(xx, zz, hmap[zz, xx], n[1][zz, xx], li, rows + np.zeros((H, W)), see); L.m = np.where(see, m, 0).astype(np.uint8); L.l = np.where(see, np.clip(l, 0, 7), 0).astype(np.uint8); L.top = top; L.depth = depth; return L
def steps(v, see, parts, levels):
    """share out light into flat tones: parts are how much of the whole each tone takes, darkest first"""
    q = np.quantile(v[see], np.cumsum(parts)[:-1]) if see.any() else []; return np.array(levels)[np.searchsorted(q, v)]

# ---------- things that grow ----------
def pine(h, seed, mat, trunk, lean=0, hi=6, lo=1):
    r = rng(seed); W = max(3, int(h * (.44 + r.random() * .1))) | 1; w2 = W // 2; m = np.zeros((h, W), np.uint8); l = np.zeros((h, W), np.uint8)
    foot = max(1, h // 9); tiers = max(2, round(h / 5.2)); body = h - foot; jl = jr = 0
    for y in range(body):
        t = (y + .6) / body; f = (t * tiers) % 1; wide = w2 * (t ** .86) * (.66 + .42 * f) + .2; jl = r.integers(-1, 2) if y % 2 == 0 and h > 9 else jl; jr = r.integers(-1, 2) if y % 2 and h > 9 else jr
        a, b = int(round(w2 - wide - (jl if wide > 2 else 0) * .6)), int(round(w2 + wide + (jr if wide > 2 else 0) * .6)); a, b = max(0, a), min(W - 1, b)
        for x in range(a, b + 1):
            s = (x - w2) / max(1, wide); v = lo + (hi - lo) * (.64 - .5 * s) - (1.5 if f > .8 else 0) + (.9 if f < .3 and s < .3 else 0) + (r.random() - .5) * 1.1
            m[y, x] = mat; l[y, x] = np.clip(round(v), 0, 7)
    for y in range(body, h): m[y, w2] = trunk; l[y, w2] = 2
    return m, tidy(l, m)
def tree(w, h, seed, mat, trunk, hi=7, lo=0, stem=.32, clump=None, holes=True):
    """a broad tree: clumps of leaves, dark ones at the back, light ones towards the sun"""
    r = rng(seed); top = int(h * (1 - stem * .55)); m = np.zeros((h, w), np.uint8); l = np.zeros((h, w), np.uint8); cx, cy = w / 2, top / 2; yy, xx = np.mgrid[0:h, 0:w]
    tw = max(1, round(w / 15)); base = h - 1
    for y in range(int(top * .55), h):
        k = (y - top * .55) / (h - top * .55); wd = tw * (1 + (.9 * max(0, k - .82) / .18)); bend = np.sin(y * .09 + seed) * .8
        for x in range(int(cx - wd / 2 + bend), int(cx + wd / 2 + bend) + 1):
            if 0 <= x < w: m[y, x] = trunk; l[y, x] = 5 if x < cx + bend - wd * .1 else 2
    for s, e in ((-1, .3), (1, .36)):                                                       # two boughs
        for i in range(int(w * .24)): x, y = int(cx + s * i), int(top * .82 - i * e * 1.9); m[max(0, y):max(0, y) + max(1, tw - 1), min(w - 1, max(0, x))] = trunk; l[max(0, y), min(w - 1, max(0, x))] = 3
    c = clump or max(2.4, w / 11)
    for p, (n, off, bot, tp) in enumerate(((int(w * 1.25), 0, lo, 2), (int(w * 1.1), .10, 1, 4), (int(w * .85), .22, 3, 6), (int(w * .42), .36, 5, 7))):
        for i in range(n):
            a = r.random() * 2 * np.pi; d = np.sqrt(r.random()) * (1 - off * .9); px = cx + np.cos(a) * d * (w / 2 - c) - off * w * .30; py = cy + np.sin(a) * d * (top / 2 - c * .8) - off * top * .34
            if ((px - cx) / (w / 2 - c * .4)) ** 2 + ((py - cy) / (top / 2 - c * .3)) ** 2 > 1: continue
            rad = c * (.7 + r.random() * .55) * (1 - p * .13); ang = np.arctan2(yy - py, xx - px); k = np.hypot((xx - px), (yy - py) * 1.25) < rad * (1 + .2 * np.sin(ang * 5 + i)); face = .5 - .5 * ((px - cx) / (w / 2) * .62 + (py - cy) / (top / 2) * .78)
            v = np.clip(round(bot + (tp - bot) * np.clip(face + (r.random() - .5) * .25, 0, 1)), lo, hi); m[k] = mat; l[k] = v
            edge = k & (np.hypot(xx - px + .9, (yy - py) * 1.25 + 1) > rad * .86) & (xx < px) & (yy < py + 1)
            if p > 1: l[edge] = min(hi, v + 1)
    if holes:                                                                               # gaps you can see through, near the edge
        for i in range(w // 4):
            a = r.random() * 2 * np.pi; d = .72 + .22 * r.random(); px, py = int(cx + np.cos(a) * d * w / 2), int(cy + np.sin(a) * d * top / 2)
            if 0 < px < w - 2 and 0 < py < top - 1: m[py, px:px + r.integers(1, 3)] = 0
    return m, tidy(l, m)
def bush(w, h, seed, mat, hi=6, lo=0):
    m, l = tree(w, int(h * 1.5) + 2, seed, mat, mat, hi, lo, stem=.1, clump=max(1.8, w / 7), holes=False); m, l = m[:h], l[:h]; l[-1:] = 0; l[-2:] = np.minimum(l[-2:], 2); return m, l
def rock(w, h, seed, mat, hi=7):
    r = rng(seed); yy, xx = np.mgrid[0:h, 0:w]; cx = w / 2; top = h * (.15 + .5 * np.abs((xx[0] - cx * .85) / cx) ** 2.2 + .1 * noise(xx[0] / 3., 0, seed)); k = yy >= top; side = (xx - cx) / cx * .8 + (yy - h * .3) / h * .9 + (noise(xx / 2.6, yy / 2.2, seed) - .5) * .7
    l = np.clip(np.round(hi - 1.2 - (side + .5) * 3.1), 1, hi); return np.where(k, mat, 0).astype(np.uint8), tidy(np.where(k, l, 0).astype(np.uint8), np.where(k, mat, 0).astype(np.uint8))

def cloud(w, h, seed, mat):
    """a heap of puffs with a flat bottom"""
    r = rng(seed); m = np.zeros((h, w), np.uint8); l = np.zeros((h, w), np.uint8); yy, xx = np.mgrid[0:h, 0:w]; n = max(5, w // 8); puffs = []
    for i in range(n):
        t = (i + .5) / n; env = np.sin(np.pi * t) ** .8; rad = h * (.16 + .34 * env * (.6 + .5 * r.random())); puffs.append((w * (.07 + .86 * t) + (r.random() - .5) * w / n, h - rad * .72 - env * h * (.18 + .3 * r.random()), rad))
    for px, py, rad in puffs: k = np.hypot(xx - px, yy - py) < rad; m[k] = mat; l[k] = 2
    body = (yy > h * .62) & (np.abs(xx - w / 2) < w * .46 * (1 - ((yy - h * .62) / (h * .38)) ** 3 * .25)); m[body] = mat; l[body] = np.maximum(l[body], 2)
    for off, v, sc in ((.14, 3, .93), (.26, 4, .82), (.40, 5, .68), (.58, 6, .48), (.74, 7, .3)):
        for px, py, rad in puffs: k = (np.hypot(xx - px + rad * off * .55, yy - py + rad * off * .8) < rad * sc) & (m > 0); l[k] = np.maximum(l[k], v)
    b = bayer(h, w); low = (yy - h * .66) / (h * .34); k = (m > 0) & (low > 0); l[k] = np.clip(np.round(l[k] - low[k] * 3.1 + (b[k] - .5) * .9), 1, 7); m[h - 1:, :] = 0
    return m, tidy(l, m)
