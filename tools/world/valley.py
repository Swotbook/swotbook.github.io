"""The valley: a lake under snowy mountains, and the place you build a home as you level up. Six places side by side, one for each part of
the site, so changing tab walks you along the shore."""
import sys, time
from mount import *; from show import *; import props as P, animals as AN
I = ID; SHORE = 80; NEAR = 101; W = 1600
PLACE = dict(today=400, path=600, subjects=800, cards=1000, questions=1200, more=1400)
def woods(L, rows, hs, seed, mat='pine', gap=5, shade=None, hi=6):
    """rows of pines over the shape of the land: rows = [(y of each foot, for every x)], back ones first"""
    r = rng(seed); bank = {}
    for ys, h in zip(rows, hs):
        x = r.random() * gap
        while x < L.W:
            hh = int(np.clip(h + r.integers(-h // 5 - 1, h // 4 + 1), 4, 60)); b = bank.get(hh) or bank.setdefault(hh, [pine(hh, seed + i + hh * 7, I[mat], I['trunk'], hi=hi, lo=0) for i in range(6)]); m, l = b[r.integers(len(b))]
            if ys[int(x) % L.W] > 0:
                d = 0 if shade is None else int(round(shade[int(x) % L.W])); L.put((m, np.clip(l.astype(int) + d, 0, 7).astype(np.uint8)), x, ys[int(x) % L.W], r.random() < .5)
            x += gap * (.55 + .9 * r.random())
def line(W, seed, lo, hi, scale): return lo + (hi - lo) * fbm(np.arange(W) / scale, 0, seed, 3)
def back_hills(W):
    L = Layer(W, 100); y0 = SHORE; x = np.arange(W); top = y0 - 3 - 44 * np.clip(fbm(x / 120., 0, 31, 3) * 1.9 - .55, 0, 1); sh = np.clip(np.gradient(nd.gaussian_filter1d(top, 5)) * -3.2, -2, 1.3)
    for x in range(W): L.rect(x, top[x], 1, y0 - top[x] + 1, I['forest'], 1)
    n = 8; woods(L, [np.round(top + (y0 - top) * (i / (n - 1)) ** 1.1 + 2).astype(int) for i in range(n)], [7, 7, 8, 8, 9, 9, 10, 10], 41, 'forest', 4.2, sh); return L
def near_hills(W, open_at):
    """wooded slopes, with the lake open between them"""
    L = Layer(W, 120); x = np.arange(W); y0 = SHORE + 5; gap = np.ones(W)
    for c, w in open_at: gap = np.minimum(gap, np.clip(1 - np.exp(-((x - c) / w) ** 4) * 1.3, 0, 1))
    ht = gap * (12 + 40 * fbm(x / 95., 0, 77, 3)); top = y0 - ht; sh = np.clip(np.gradient(nd.gaussian_filter1d(top, 6)) * -3, -2, 1)
    for a in range(W):
        if ht[a] > 1: L.rect(a, top[a], 1, y0 - top[a] + 1, I['pine'], 0)
    n = 7; woods(L, [np.where(ht > 2, np.round(top + (y0 - top) * (i / (n - 1)) + 4), 0).astype(int) for i in range(n)], [12, 13, 14, 15, 16, 17, 18], 51, 'pine', 5.8, sh); return L
def tufts(L, n, top, r, dense=1., low=0):
    """grass and flowers, more and bigger nearer to you. low: nothing but grass from here down, to be calm behind the panels"""
    for i in range(n):
        a = int(r.integers(2, L.W - 3)); d = r.random() ** 1.3; e = top[a] if hasattr(top, '__len__') else top; b = int(e + 4 + d * (L.H - e - 6))
        if b >= L.H - 1 or L.m[b, a] not in (I['grass'], I['lush']): continue
        t = L.l[b, a]; near = b > NEAR + 60; v = min(7, t + 1 + (r.random() < .5))
        if r.random() < (.86 if b < low or not low else .97):
            L.dot(a, b, I['grass'], v); L.dot(a, b - 1, I['grass'], v); L.dot(a + 2, b, I['grass'], v - 1)
            if near: L.dot(a + 1, b + 1, I['lush'], 2); L.dot(a + 2, b - 1, I['grass'], v); L.dot(a, b - 2, I['grass'], v)
        else:
            f = [0, 2, 4, 6, 0][int(noise(a / 40., b / 20., 8) * 4.99)]; L.dot(a, b - 1, I['flower'], f); L.dot(a, b, I['lush'], 3)
            if near: L.dot(a + 1, b - 1, I['flower'], f + 1); L.dot(a, b - 2, I['flower'], f); L.dot(a + 1, b - 2, I['flower'], f)
def turf(xx, yy, far, seed=21, wrap=0):
    """the tones of the grass: big soft patches near the water, calmer and flatter further down"""
    big = fbm(xx / 40. if not wrap else xx * wrap / 256., yy / (9 + 14 * far), seed, 3, wrap=wrap); big = .5 + (big - .5) * (1 - .45 * far); return np.select([big > .63, big > .42], [5, 4], 3), (big < .27) & (far < .5)
def bank(W, H, bays):
    L = Layer(W, H); x = np.arange(W); edge = np.full(W, float(NEAR)) + 5 * (fbm(x / 34., 0, 5, 3) - .5) * 2
    for c, w, d in bays: edge += d * np.exp(-((x - c) / w) ** 4)
    edge = np.round(nd.gaussian_filter1d(edge, 2)).astype(int); yy = np.arange(H)[:, None]; xx = x[None]; far = np.clip((yy - edge[None]) / 90., 0, 1); tone, dark = turf(xx, yy, far); k = yy >= edge[None]
    L.m[k] = I['grass']; L.l[:] = np.where(k, np.broadcast_to(tone, L.l.shape), 0); L.m[k & dark] = I['lush']
    for d, v in ((0, 7), (1, 5)): L.m[edge + d, x] = I['grass']; L.l[edge + d, x] = v
    for a in range(W):                                                                           # the earth under the edge, where the bank is steep
        g = edge[min(W - 1, a + 2)] - edge[max(0, a - 2)]
        if edge[a] > NEAR + 2: n = 1 + int(min(3, (edge[a] - NEAR) * .2) + noise(a / 5., 0, 3)); L.rect(a, edge[a] + 1, 1, n, I['path'], 2); L.dot(a, edge[a], I['grass'], 6); L.dot(a, edge[a] + 1 + n, I['lush'], 3)
    L.edge = edge; return L
def worn(L, cx, cy, rx, ry, lv=5):
    """a patch of bare earth"""
    for b in range(-ry, ry + 1):
        for a in range(-rx, rx + 1):
            d = (a / rx) ** 2 + (b / max(1, ry)) ** 2 + (noise((cx + a) / 4., (cy + b) / 2., 6) - .5) * .5
            if d < 1: L.dot(cx + a, cy + b, I['path'], lv if d < .72 else lv - 2)
def trail(L, pts, w0, w1, lv=5):
    """a path through points, getting wider towards you"""
    P_ = np.array(pts, float); n = 900; t = np.linspace(0, len(P_) - 1, n); i = np.clip(t.astype(int), 0, len(P_) - 2); f = (t - i)[:, None]; g = lambda j: P_[np.clip(j, 0, len(P_) - 1)]
    c = .5 * ((2 * g(i)) + (-g(i - 1) + g(i + 1)) * f + (2 * g(i - 1) - 5 * g(i) + 4 * g(i + 1) - g(i + 2)) * f ** 2 + (-g(i - 1) + 3 * g(i) - 3 * g(i + 1) + g(i + 2)) * f ** 3)
    for q, (x, y) in enumerate(c):
        w = (w0 + (w1 - w0) * q / n) / 2
        for a in np.arange(-w, w + .5, .5):                                                      # further down the grass has started to take it back
            X, Y = round(x + a), round(y); gone = (Y - 158) / 50.
            if gone > 0 and noise(X / 3.4, Y / 2.1, 31) * .62 + abs(a) / max(1, w) * .38 < gone: continue
            L.dot(X, Y, I['path'], lv if abs(a) < w - 1.2 else lv - 2)
def shadow(L, x, y, w):
    for a in range(-w // 2, w // 2 + 1):
        if 0 <= x + a < L.W and L.m[y, x + a]: L.m[y, x + a] = I['lush'] if L.m[y, x + a] != I['path'] else I['path']; L.l[y, x + a] = 2
def oak(seed=21):
    """a very old tree with a swing"""
    m, l = tree(132, 104, seed, I['leaf'], I['trunk'], stem=.40); L = Layer(132, 104); L.m, L.l = m.copy(), l.copy(); g = 103
    for y in range(52, g + 1):                                                                   # a trunk that's been there three hundred years
        t = (y - 52) / (g - 52); w = 6.5 + 2.4 * np.cos(t * 3) + 6.5 * max(0, t - .82) / .18; c = 65 + 1.4 * np.sin(y * .1)
        for x in range(int(c - w), int(c + w) + 1):
            if L.m[y, x] == I['leaf'] and y < 74 and noise(x / 3., y / 3., 4) > .4: continue
            s = (x - c) / w; L.dot(x, y, I['trunk'], (5 if s < -.45 else 4 if s < .1 else 3 if s < .55 else 1) - (1 if noise(x / 1.2, y / 7., 9) > .68 else 0))
    for x in (93, 103): L.line(x, 66, x, g - 9, I['path'], 4)
    L.rect(91, g - 9, 15, 2, I['wood'], 6); L.rect(91, g - 7, 15, 1, I['wood'], 2); return L.m, L.l
def bluff(w=176, h=60, seed=3):
    """a shoulder of rock with pines on top"""
    L = Layer(w, h + 40); r = rng(seed); g = h + 39; x = np.arange(w); u = np.clip(x / (w - 1.), 0, 1); rise = smooth(np.clip(np.minimum(u, 1 - u) / .27, 0, 1)); top = g - h * np.clip(rise * (.60 + .55 * fbm(x / 24., 0, seed, 3)), 0, 1); top = np.round(nd.gaussian_filter1d(top, 1.5)).astype(int); pad = nd.gaussian_filter1d(np.gradient(top.astype(float)), 3)
    for a in range(w):
        for y in range(top[a], g + 1):
            d = y - top[a]; strat = noise(a / 16., y / 5.5, seed + 2); v = 5.2 - pad[a] * 3.4 - d * .035 + (strat - .5) * 3.4 - (1.6 if noise(a / 4., y / 11., seed + 7) > .74 else 0); L.dot(a, y, I['rock'], np.clip(round(v), 1, 7))
        if d > 3: L.rect(a, top[a], 1, 2 + int(noise(a / 4., 0, 1) * 3), I['lush'], 4); L.dot(a, top[a], I['grass'], 6)
    L.l = np.where(L.m == I['rock'], tidy(L.l, L.m, 2), L.l); return L, top
def stones3():
    """three standing stones"""
    L = Layer(74, 40); g = 39
    for x, w, h, s in ((4, 13, 25, 1), (28, 15, 36, 2), (55, 12, 29, 3)):
        for y in range(h):
            t = y / h; a, b = x + (1 - t) * 2.2 + noise(y / 5., 0, s), x + w - (1 - t) * 2.6 - noise(y / 5., 5, s)
            for q in range(int(a), int(b) + 1): u = (q - a) / max(1, b - a); L.dot(q, g - h + 1 + y, I['stone'], (6 if u < .3 else 5 if u < .6 else 3 if u < .86 else 2) - (1 if noise(q / 2.5, y / 3., s + 4) > .66 else 0) + (1 if y < 2 else 0))
        for q in range(w - 2): L.dot(x + 1 + q, g - int(noise(q / 2., 3, s) * 3), I['lush'], 4)
    return L.m, L.l
def signpost():
    """the start of the path: a tall post with three arms"""
    L = Layer(36, 42); g = 41; L.rect(17, 2, 3, g - 1, I['wood'], 4); L.rect(17, 2, 1, g - 1, I['wood'], 6); L.rect(17, 1, 3, 1, I['wood'], 7)
    for y, d, w, c in ((5, 1, 15, 'red'), (13, -1, 14, 'yellow'), (21, 1, 12, 'blue')):
        x0 = 15 if d > 0 else 21 - w; L.rect(x0, y, w, 6, I['cream'], 6); L.rect(x0, y + 5, w, 1, I['cream'], 3); tip = x0 + w if d > 0 else x0 - 1
        for i in range(3): L.rect(tip + i * d, y + i, 1, 6 - 2 * i, I['cream'], 5)
        L.rect(x0 + 3, y + 2, w - 6, 2, I[c], 5)
    for a, b in ((14, 0), (21, 1), (12, 1)): L.rect(a, g - b, 3, 1 + b, I['stone'], 5 - b)
    return L.m, L.l
def reeds(seed, n=16):
    L = Layer(n + 6, 17); r = rng(seed)
    for i in range(n): x = 3 + i; h = r.integers(6, 15); L.line(x, 16, x + r.integers(-1, 2), 17 - h, I['reed'], 3 + r.integers(0, 3)); (r.random() < .4 and h > 9) and L.rect(x, 17 - h, 1, 4, I['trunk'], 4)
    return L.m, L.l
def birch(h, seed):
    m, l = tree(int(h * .52), h, seed, I['leaf2'], I['trunk'], stem=.42); k = m == I['trunk']; yy, xx = np.nonzero(k); m = m.copy(); l = l.copy(); m[k] = I['white']; l[k] = np.where(noise(xx / 2., yy / 1.3, seed) > .68, 1, np.clip(l[k] + 1, 3, 6)); return m, l
def paint():
    M = mountains(1010, 90, [(70, 34, 110), (215, 44, 120), (372, 66, 130), (498, 48, 100), (640, 58, 120), (800, 42, 110), (930, 60, 110)], snow=23); M = crop_to(M, 0)
    B = back_hills(1230); N = near_hills(1340, [(330, 150), (700, 120), (1010, 130)])
    G = bank(W, 232, [(262, 52, 15), (1118, 58, 17), (1478, 80, 12), (690, 30, 7)]); e = G.edge; items = []; anchors = {}
    X = PLACE['today']; F = 114                                                                  # the home site, and where things on it stand
    worn(G, X, F + 1, 40, 4); trail(G, [(X + 2, F + 3), (X - 20, F + 12), (X - 8, F + 40), (X + 44, F + 74), (X + 20, 236)], 6, 17); trail(G, [(X - 30, F + 2), (X - 70, F - 1), (X - 104, F + 3), (X - 118, int(e[X - 118]) + 2)], 5, 5); trail(G, [(X + 30, F + 3), (X + 90, F + 7), (X + 150, F + 3), (PLACE['path'] - 4, F + 6)], 4, 6)
    def stand(sp, x, y, flip=False): shadow(G, int(x), int(y), int(sp[0].shape[1] * .5)); G.put(sp, x, y, flip)
    stand(tree(84, 92, 3, I['leaf'], I['trunk']), X + 80, F + 1); stand(tree(58, 64, 8, I['leaf'], I['trunk']), X - 66, F - 6)
    for x, w, h, s in ((X - 44, 18, 11, 1), (X + 52, 22, 13, 2), (X + 112, 24, 14, 4)): stand(bush(w, h, s, I['leaf']), x, F + 1)
    X = PLACE['path']; trail(G, [(X + 6, F + 8), (X + 30, F + 3), (X + 18, F - 3), (X + 34, int(e[X + 34]) + 3)], 9, 3); trail(G, [(X + 4, F + 6), (X + 20, F + 30), (X - 24, F + 66), (X + 6, 236)], 8, 18)
    for i, x in enumerate((X - 62, X - 46, X + 62, X + 78)): stand(pine([46, 34, 52, 38][i], 90 + i, I['pine'], I['trunk']), x, F - 2 + i % 2 * 3)
    stand(signpost(), X, F + 4); stand(bush(20, 11, 6, I['leaf']), X - 30, F + 2); stand(rock(16, 9, 3, I['stone']), X + 44, F + 3)
    X = PLACE['subjects']; stand(stones3(), X - 46, F + 1); stand(tree(50, 56, 11, I['leaf2'], I['trunk']), X + 88, F - 2); stand(tree(42, 46, 12, I['leaf2'], I['trunk']), X + 116, F + 4); stand(bush(22, 12, 9, I['leaf']), X + 62, F + 2)
    X = PLACE['cards']; stand(oak(), X + 4, F + 2); stand(bush(24, 13, 5, I['leaf']), X - 62, F + 2); stand(rock(13, 8, 8, I['stone']), X + 74, F + 4); stand(bush(16, 10, 15, I['leaf']), X + 84, F - 1)
    X = PLACE['questions']; B2, top = bluff(); bx = X + 46
    for i, a in enumerate((30, 46, 64, 116, 134, 148)): B2.put(pine([30, 38, 34, 40, 32, 26][i], 200 + i, I['pine'], I['trunk']), a, top[a] + 3)
    stand((B2.m, B2.l), bx, F + 4); fx = bx + 2; ft = F + 4 - 99 + int(top[90]); anchors['fall'] = [fx, ft + 1, 6, F + 3 - ft]  # where the waterfall runs, drawn by the app
    G.rect(fx, ft + 1, 6, F + 3 - ft, I['water'], 5); worn(G, fx + 3, F + 5, 15, 3, 4); trail(G, [(fx + 3, F + 4), (fx - 26, F + 8), (fx - 62, F + 2), (fx - 84, int(e[fx - 84]) + 1)], 9, 7); k = (G.m == I['path']) & (np.arange(W)[None] > fx - 92) & (np.arange(W)[None] < fx + 20) & (np.arange(232)[:, None] > F - 12) & (np.arange(232)[:, None] < F + 14); G.m[k] = I['water']; G.l[k] = np.where(G.l[k] < 4, 6, 4)
    for x, w, h, s in ((bx - 84, 20, 11, 21), (bx + 78, 24, 13, 22), (bx + 62, 15, 9, 23)): stand(bush(w, h, s, I['leaf']), x, F + 5)
    for x, w, h, s in ((fx - 14, 12, 7, 1), (fx + 20, 15, 9, 2), (fx - 40, 9, 5, 4)): stand(rock(w, h, s, I['stone']), x, F + 7)
    X = PLACE['more']
    for i, (x, h) in enumerate(((X - 62, 54), (X - 46, 44), (X + 96, 58), (X + 116, 46))): stand(birch(h, 30 + i), x, F - 1 + i % 2 * 3)
    for x, s in ((X + 14, 1), (X + 40, 2), (X + 130, 3), (238, 4), (1092, 5), (1138, 6)): stand(reeds(s), x, int(e[min(W - 1, x)]) + 2)
    for x, w, h, s in ((60, 15, 9, 3), (214, 12, 8, 4), (X + 66, 17, 10, 6), (1562, 14, 8, 7)): stand(rock(w, h, s, I['stone']), x, int(e[x]) + 3)
    for i, (x, h) in enumerate(((16, 58), (40, 44), (66, 50), (118, 40), (1508, 42), (1530, 56), (1556, 46), (1586, 60))): stand(pine(h, 300 + i, I['pine'], I['trunk']), x, F + 2 - i % 3 * 3)
    tufts(G, 5200, e, rng(12), low=NEAR + 44); return M, B, N, G, anchors
def crop_to(L, _): return L
def grass_tile(W=256, H=128):
    """the meadow further down, for ever: it joins up with itself on every side. Made of waves that all fit across it, and none of them big,
    so that no one patch stands out and gives away that it repeats"""
    L = Layer(W, H); xx, yy = np.meshgrid(np.arange(W), np.arange(H)); r = rng(12); t = np.zeros((H, W)); n = 0
    while n < 90:
        i, j = int(r.integers(-16, 17)), int(r.integers(0, 15)); d = np.hypot(i / 9., j / 6.5)
        if .75 < d < 1.55: t += np.cos(2 * np.pi * (i * xx / W + j * yy / H) + r.random() * 6.283) * (1.7 - d); n += 1
    a, b, c = np.quantile(t, [.10, .87, .97]); L.m[:] = I['grass']; L.l[:] = np.select([t > b, t > a], [5, 4], 3)
    tufts(L, 760, -4, rng(77), low=1); return L
def build(path):
    """everything the app needs to draw the valley, in one file"""
    from pack import pack
    M, B, N, G, an = paint(); X = PLACE['today']; F = 114; cab, ch = P.cabin(); hou, hch = P.house(); mil, hub = P.mill(); B2, top = bluff(); bx = PLACE['questions'] + 46
    hill = bx - 88 + 54; ht = F + 4 - 99 + int(top[54])
    sp = dict(tent=P.tent(), bench=P.bench(), lamp=P.lamp(), jetty=P.jetty(56), cabin=cab, boat=P.boat(), garden=P.garden(), fence=P.fence(58), house=hou, scope=P.scope(), beacon=P.beacon(), mill=mil, sails=P.sails(), balloon=P.balloon(), stones=P.stones(), fire=P.flames(), bird=P.birds(),
              **AN.all(), cloud=[cloud(w, h, sd, I['cloud']) for w, h, sd in ((120, 34, 3), (84, 26, 5), (150, 38, 8), (56, 18, 12), (100, 22, 21), (38, 12, 30))])
    edge = G.edge
    # what's at home from which level: [level, name, sprite, layer, x, foot, more]. off: gone from that level on. glow: lights it gives, [x, y, how far, 0 lamp or 1 fire]
    home = [dict(lv=1, off=5, name='Tent', s='tent', x=X - 4, y=F + 2), dict(lv=1, name='Campfire', s='stones', x=X + 42, y=F + 9, fire=1, hide=1),
            dict(lv=2, name='Bench', s='bench', x=X + 66, y=F + 9), dict(lv=3, name='Lamp', s='lamp', x=X - 47, y=F + 5, glow=[[0, -21, 30, 0]]), dict(lv=4, name='Jetty', s='jetty', x=262, y=int(edge[262]) + 2),
            dict(lv=5, off=12, name='Log cabin', s='cabin', x=X, y=F + 1, smoke=[round(ch[0]), round(ch[1])], glow=[[-20, -12, 24, 0], [21, -12, 24, 0], [12, -14, 18, 0], [0, -32, 13, 0]]),
            dict(lv=6, name='Rowing boat', s='boat', x=222, y=int(edge[222]) - 7, bob=1), dict(lv=8, name='Flower beds', s='garden', x=X + 128, y=F + 12), dict(lv=10, name='Fence', s='fence', x=X + 128, y=F + 1),
            dict(lv=12, name='Tower room', s='house', x=X + 14, y=F + 1, smoke=[round(hch[0]), round(hch[1])], glow=[[-38, -12, 24, 0], [3, -12, 24, 0], [-6, -14, 18, 0], [-18, -32, 13, 0], [37, -16, 24, 0], [37, -38, 20, 0]]),
            dict(lv=15, name='Telescope', s='scope', x=hill, y=ht + 3), dict(lv=18, name='Lighthouse', s='beacon', x=205, y=SHORE + 1, on='hills', glow=[[0, -38, 26, 0]]),
            dict(lv=20, name='Windmill', s='mill', x=PLACE['subjects'] + 22, y=F + 2, sails=[int(hub[0]), int(hub[1]) + 1], glow=[[-1, -36, 15, 0]]), dict(lv=25, name='Hot-air balloon', s='balloon', x=0, y=0, fly=1)]
    # who's moved in once you've revised on this many days: how it moves, from x to x, and where its feet are. water: on the lake. after: others that follow it, [sprite, how far behind, higher or lower]
    wild = [dict(d=1, name='Robin', s='robin', how='hop', x=[X - 34, X - 14], y=F + 9), dict(d=3, name='Rabbit', s='rabbit', how='hop', x=[X - 88, X - 60], y=F + 7),
            dict(d=6, name='Ducks', s='duck', how='swim', x=[X - 92, X + 84], y=94, water=1, after=[['duck2', 15, 1], ['duckling', 26, 1], ['duckling', 34, 2], ['duckling', 42, 1]]),
            dict(d=10, name='Hedgehog', s='hedgehog', how='snuffle', x=[PLACE['path'] - 62, PLACE['path'] - 38], y=F + 7), dict(d=14, name='Squirrel', s='squirrel', how='dash', x=[PLACE['cards'] - 52, PLACE['cards'] - 22], y=F + 5),
            dict(d=20, name='Deer', s='deer', how='graze', x=[PLACE['subjects'] + 50, PLACE['subjects'] + 74], y=F + 5), dict(d=27, name='Sheep', s='sheep', how='sheep', x=[X + 8, X + 24], y=F + 10),
            dict(d=35, name='Owl', s='owl', how='owl', x=[PLACE['path'] + 1, PLACE['path'] + 1], y=F + 4 - 41), dict(d=45, name='Heron', s='heron', how='fish', x=[PLACE['more'] + 22, PLACE['more'] + 30], y=int(edge[PLACE['more'] + 26]) + 4),
            dict(d=55, name='Kingfisher', s='king', how='king', x=[PLACE['questions'] - 91, PLACE['questions'] - 91], y=int(edge[PLACE['questions'] - 76]) - 3),
            dict(d=70, name='Badger', s='badger', how='plod', x=[PLACE['path'] + 26, PLACE['path'] + 66], y=F + 8), dict(d=85, name='Swans', s='swan', how='swim', x=[PLACE['cards'] - 30, PLACE['cards'] + 88], y=93, water=1, after=[['swan', 21, 2]]),
            dict(d=100, name='Highland cow', s='cow', how='chew', x=[X - 78, X - 78], y=F + 3)]
    note = dict(wild=wild, mats={k:list(v) for k, v in MAT.items()}, w=W, shore=SHORE, near=NEAR, places=PLACE, fall=an['fall'], home=home, layers=dict(mountains=[SHORE - 90, .35, .32], hills=[0, .55, .22], woods=[0, .7, .10], ground=[0, 1, 0]))
    T_ = grass_tile(); near = G.index(); tile = T_.index(); xs = np.arange(W); n = 34
    for i in range(n):                                                                           # the bottom of it runs into the grass that goes on for ever
        y = near.shape[0] - n + i; ok = ((near[y] >> 3) == I['grass']) | ((near[y] >> 3) == I['lush']); k = ok & (noise(xs / 2.2, np.full(W, y / 1.4), 5) < (i + 1) / n); near[y, k] = tile[(i - n) % 128][xs[k] % 256]
    lay = {}; off = {}
    for k, a in dict(mountains=M.index(), hills=B.index(), woods=N.index(), ground=near).items():
        ys = np.nonzero(a.any(1))[0]; off[k] = int(ys[0]); lay[k] = a[ys[0]:ys[-1] + 1]
    for k, o in off.items(): note['layers'][k][0] += o
    lay['turf'] = T_.index(); return pack(path, lay, sp, note, 1600) + (off,)
if __name__ == '__main__':      # python3 tools/world/valley.py [the site's folder]: paints it again and puts it in the site
    import base64, json, os, tempfile; root = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); tmp = os.path.join(tempfile.mkdtemp(), 'valley.png')
    t0 = time.time(); n, shape, sheet, note, off = build(tmp); print('painted and packed', round(time.time() - t0, 1), 's:', n, 'bytes', shape, off)
    open(root + '/js/world/valley.js', 'w').write('/* The valley, painted by tools/world/valley.py: one picture with every layer and sprite in it, and where they all are. */\nexport default \'' + base64.b64encode(open(tmp, 'rb').read()).decode() + '\';\n')
    open(root + '/js/world/list.js', 'w').write('''/* What there is to build at home and who can move in, made by tools/world/valley.py so that it always matches the picture.
   BUILT: [level, name, its picture]. WILD: [days you've revised, name, its picture]. */
export const BUILT = ''' + json.dumps([[h['lv'], h['name'], h['s']] for h in note['home'] if not h.get('hide')]) + ''';
export const WILD = ''' + json.dumps([[w['d'], w['name'], w['s']] for w in note['wild']]) + ''';
''')
