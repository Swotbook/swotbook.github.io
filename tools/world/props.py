"""Things people made: a cabin, a jetty, a boat, a fence, a lamp, a fire."""
import numpy as np
from kit import *; from show import ID as I
def cabin(big=0):
    """a log cabin. Returns the sprite and where its chimney is, from the middle of its foot. big 0 to 2: it grows as you do"""
    W, H = 92, 74; L = Layer(W, H); r = rng(5); gy = H - 1; wl, wr, wt = 14, 78, gy - 24; ro, rl, rr = wt - 22, 5, 87
    L.rect(66, ro - 8, 9, 20, I['stone'], 4)                                                     # the chimney
    for y in range(ro - 8, ro + 12):
        for x in range(66, 75): L.dot(x, y, I['stone'], (6 if x < 69 else 4 if x < 72 else 2) - (1 if (y % 4 == 0 or (x + (y // 4) * 3) % 5 == 0) else 0))
    L.rect(65, ro - 10, 11, 2, I['stone'], 6); L.rect(70, ro - 8, 5, 1, I['stone'], 1)
    for y in range(wt - 2, gy - 2):                                                              # logs
        k = (y - wt) % 4; 
        for x in range(wl, wr): L.dot(x, y, I['wood'], [6, 5, 4, 1][k] - (1 if x > wr - 14 else 0) - (1 if r.random() < .05 else 0))
    for y in range(wt - 1, gy - 2, 4):
        for x0 in (wl - 2, wr - 1): L.rect(x0, y, 3, 3, I['wood'], 5 if x0 < 40 else 3); L.dot(x0 + 1, y + 1, I['wood'], 2)
    L.rect(wl - 3, gy - 2, wr - wl + 7, 3, I['stone'], 3); [L.rect(x, gy - 2, 1, 3, I['stone'], 1) for x in range(wl + 1, wr + 4, 7)]; L.rect(wl - 3, gy - 2, wr - wl + 7, 1, I['stone'], 5)
    def window(x, y, w, h):
        L.rect(x - 1, y - 1, w + 2, h + 2, I['cream'], 6); L.rect(x, y, w, h, I['glass'], 4)
        for a in range(w):
            for b in range(h): L.dot(x + a, y + b, I['glass'], 6 if 2 < a + b < 6 else 3)
        L.rect(x + w // 2, y, 1, h, I['cream'], 5); L.rect(x, y + h // 2, w, 1, I['cream'], 5); L.rect(x - 2, y + h + 1, w + 4, 1, I['cream'], 7); L.rect(x - 2, y + h + 2, w + 4, 1, I['ink'], 2)
    window(21, wt + 6, 9, 9); window(62, wt + 6, 9, 9)
    L.rect(41, wt + 4, 11, 18, I['ink'], 1); L.rect(42, wt + 5, 9, 17, I['roof'], 4); [L.rect(x, wt + 5, 1, 17, I['roof'], 2) for x in (45, 48)]; L.rect(42, wt + 5, 1, 17, I['roof'], 6); L.dot(49, wt + 14, I['lamp'], 7)
    L.rect(56, wt + 6, 3, 4, I['lamp'], 7); L.rect(56, wt + 5, 3, 1, I['ink'], 2); L.dot(57, wt + 4, I['ink'], 2)
    for y in range(ro, wt + 3):                                                                  # the roof, in rows of shingles
        t = (y - ro) / (wt + 2 - ro); a, b = int(round(13 - 9 * t)), int(round(79 + 9 * t)); row = (y - ro) // 4; k = (y - ro) % 4
        for x in range(a, b): L.dot(x, y, I['roof'], (6 if k == 0 else 5 if k == 1 else 4 if k == 2 else 2) - (1 if (x + row * 3) % 7 == 0 else 0) - (1 if x > b - 16 else 0) - (1 if r.random() < .07 else 0) + (1 if x < a + 2 else 0))
    L.rect(13, ro - 1, 66, 1, I['roof'], 7); L.rect(4, wt + 3, 84, 1, I['ink'], 1); L.rect(wl, wt + 4, wr - wl, 1, I['wood'], 0)
    for y in range(13):                                                                          # a little gable, with a window in it
        a, b = 46 - y, 47 + y; L.rect(a, wt - 13 + y, b - a, 1, I['wood'], 5 if y % 3 else 3)
    for y in range(15): L.rect(46 - y - 2, wt - 15 + y, 3, 1, I['roof'], 7); L.rect(46 + y, wt - 15 + y, 3, 1, I['roof'], 3)
    window(43, wt - 7, 7, 6); return (L.m, L.l), (70 - W / 2, ro - 10 - gy)
def jetty(n=52):
    H = 12; L = Layer(n, H)
    for x in range(3, n, 11): L.rect(x, 1, 2, H - 1, I['wood'], 2); L.dot(x, 1, I['wood'], 6); L.rect(x, H - 2, 2, 2, I['wood'], 0)
    for x in range(n): L.dot(x, 3, I['wood'], 7 if x % 4 else 4); L.dot(x, 4, I['wood'], 5 if x % 4 else 2); L.dot(x, 5, I['ink'], 2)
    return L.m, L.l
def boat():
    L = Layer(27, 10); 
    for y, (a, b, v) in enumerate(((0, 27, 6), (1, 26, 4), (2, 25, 4), (3, 23, 2), (5, 21, 1))): L.rect(a, 4 + y, b - a, 1, I['roof'] if y in (1, 2) else I['cream'] if y == 0 else I['wood'], v)
    L.rect(6, 3, 3, 1, I['wood'], 5); L.rect(16, 3, 3, 1, I['wood'], 5); L.line(10, 1, 20, 4, I['wood'], 6); return L.m, L.l
def fence(n=40):
    L = Layer(n, 11)
    for x in range(1, n, 9): L.rect(x, 0, 2, 11, I['cream'], 5); L.dot(x, 0, I['cream'], 7); L.rect(x + 1, 1, 1, 10, I['cream'], 3)
    for y in (3, 7): L.rect(0, y, n, 1, I['cream'], 6); L.rect(0, y + 1, n, 1, I['cream'], 3)
    return L.m, L.l
def lamp():
    L = Layer(7, 26); L.rect(3, 7, 1, 19, I['ink'], 4); L.rect(1, 1, 5, 6, I['ink'], 3); L.rect(2, 2, 3, 4, I['lamp'], 7); L.rect(2, 0, 3, 1, I['ink'], 4); L.rect(2, 25, 3, 1, I['ink'], 3); return L.m, L.l
def sign():
    L = Layer(15, 17); L.rect(7, 2, 2, 15, I['wood'], 3); L.rect(1, 3, 12, 6, I['wood'], 6); L.dot(13, 4, I['wood'], 6); L.rect(13, 5, 2, 2, I['wood'], 6); L.dot(13, 7, I['wood'], 6); L.rect(1, 8, 12, 1, I['wood'], 2); L.rect(3, 5, 7, 1, I['ink'], 3); return L.m, L.l
def stones():
    L = Layer(19, 7); 
    for x, y, w in ((0, 3, 4), (4, 4, 4), (8, 5, 4), (12, 4, 4), (15, 3, 4)): L.rect(x, y, w, 2, I['stone'], 4); L.rect(x, y, w - 1, 1, I['stone'], 6)
    L.line(5, 3, 13, 1, I['trunk'], 4); L.line(5, 1, 13, 3, I['trunk'], 2); return L.m, L.l
def _window(L, x, y, w, h):
    L.rect(x - 1, y - 1, w + 2, h + 2, I['cream'], 6); L.rect(x, y, w, h, I['glass'], 4)
    for a in range(w):
        for b in range(h): L.dot(x + a, y + b, I['glass'], 6 if 2 < a + b < 6 else 3)
    L.rect(x + w // 2, y, 1, h, I['cream'], 5); L.rect(x, y + h // 2, w, 1, I['cream'], 5); L.rect(x - 2, y + h + 1, w + 4, 1, I['cream'], 7); L.rect(x - 2, y + h + 2, w + 4, 1, I['ink'], 2)
def _logs(L, x0, y0, x1, y1, r, dark=14):
    for y in range(y0, y1):
        k = (y - y0) % 4
        for x in range(x0, x1): L.dot(x, y, I['wood'], [6, 5, 4, 1][k] - (1 if x > x1 - dark else 0) - (1 if r.random() < .05 else 0))
def _roof(L, y0, y1, a0, b0, a1, b1, r, mat='roof', shade=16):
    for y in range(y0, y1):
        t = (y - y0) / max(1, y1 - 1 - y0); a, b = int(round(a0 + (a1 - a0) * t)), int(round(b0 + (b1 - b0) * t)); row = (y - y0) // 4; k = (y - y0) % 4
        for x in range(a, b): L.dot(x, y, I[mat], (6 if k == 0 else 5 if k == 1 else 4 if k == 2 else 2) - (1 if (x + row * 3) % 7 == 0 else 0) - (1 if x > b - shade else 0) - (1 if r.random() < .07 else 0) + (1 if x < a + 2 else 0))
    L.rect(a0, y0 - 1, b0 - a0, 1, I[mat], 7)
def house():
    """the cabin after an extension: a tower room with a balcony, and a longer porch"""
    W, H = 128, 104; L = Layer(W, H); r = rng(6); g = H - 1
    (m, l), ch = cabin(); L.put((m, l), 46, g)                                                   # the cabin it started as
    x0, x1, t = 84, 118, g - 50                                                                  # the tower
    _logs(L, x0, t, x1, g - 2, r, 10); L.rect(x0 - 2, g - 2, x1 - x0 + 5, 3, I['stone'], 3); L.rect(x0 - 2, g - 2, x1 - x0 + 5, 1, I['stone'], 5)
    for y in range(t, g - 2, 4): L.rect(x1 - 1, y, 3, 3, I['wood'], 3); L.rect(x0 - 1, y, 2, 3, I['wood'], 6)
    for y in range(26):
        a = int(round(101 - (y + 1) * .88)); b = int(round(101 + (y + 1) * .88)); k = y % 4
        for x in range(a, b + 1): L.dot(x, t - 24 + y, I['slate'], (6 if k == 0 else 5 if k == 1 else 4 if k == 2 else 2) - (2 if x > 101 + (b - 101) * .35 else 0) - (1 if (x + y // 4 * 3) % 6 == 0 else 0))
    L.rect(x0 - 5, t + 2, x1 - x0 + 10, 1, I['ink'], 1); L.rect(101, t - 30, 1, 7, I['ink'], 4); L.rect(102, t - 30, 6, 2, I['red'], 6); L.rect(102, t - 28, 4, 1, I['red'], 4)
    _window(L, 96, t + 8, 11, 10); _window(L, 96, t + 31, 11, 9); L.rect(x0 - 3, t + 23, x1 - x0 + 7, 2, I['wood'], 6); L.rect(x0 - 3, t + 25, x1 - x0 + 7, 1, I['ink'], 2)
    for x in range(x0 - 3, x1 + 4, 4): L.rect(x, t + 19, 1, 4, I['cream'], 5)
    L.rect(x0 - 3, t + 18, x1 - x0 + 7, 1, I['cream'], 7); return (L.m, L.l), (46 - W / 2 + ch[0], ch[1])
def tent():
    L = Layer(46, 28); g = 27
    for y in range(24):
        a, b = 22 - int(y * .82), 24 + int(y * .82)
        for x in range(a, b): s = (x - 23) / max(1, b - 23); L.dot(x, 3 + y, I['yellow'] if (x - 23) // 6 % 2 else I['cream'], 6 if s < -.2 else 5 if s < .25 else 3)
    for y in range(17): L.rect(23 - int(y * .34), 10 + y, int(y * .68) + 1, 1, I['ink'], 1 if y > 2 else 2)
    for y in range(17): L.dot(23 - int(y * .34) - 1, 10 + y, I['cream'], 7); L.dot(23 + int(y * .34) + 1, 10 + y, I['cream'], 3)
    L.rect(22, 0, 2, 4, I['trunk'], 5); L.line(21, 4, 1, g, I['cream'], 7); L.line(25, 4, 45, g, I['cream'], 3); return L.m, L.l
def mill():
    """a windmill without its sails, which turn. Returns it and where they're fixed"""
    L = Layer(46, 74); g = 73
    for y in range(18, g):
        t = (y - 18) / (g - 18); a, b = int(round(14 - 7 * t)), int(round(31 + 7 * t))
        for x in range(a, b + 1): s = (x - a) / (b - a); L.dot(x, y, I['cream'], (6 if s < .32 else 5 if s < .62 else 3 if s < .88 else 2) - (1 if y % 9 == 0 and (x + y) % 3 else 0))
    for y in range(g - 8, g):
        for x in range(6, 40):
            if L.m[y, x]: L.l[y, x] = max(0, L.l[y, x] - 1 if (x // 4 + y // 3) % 2 else L.l[y, x]); L.m[y, x] = I['stone']
    for y in range(20):
        w = int(round(10.5 * np.sin(np.pi * .5 * min(1, (y + 1.5) / 16)))) 
        for x in range(22 - w, 24 + w): L.dot(x, y, I['roof'], 6 if x < 20 else 5 if x < 26 else 3)
    L.rect(11, 20, 24, 1, I['ink'], 2); _window(L, 19, 33, 6, 7); L.rect(18, g - 15, 9, 15, I['ink'], 1); L.rect(19, g - 14, 7, 14, I['wood'], 4); L.rect(19, g - 14, 1, 14, I['wood'], 6); L.dot(24, g - 7, I['lamp'], 7); L.rect(21, 14, 4, 4, I['ink'], 3); return (L.m, L.l), (23 - 23, 16 - g)
def sails(n=8):
    """the windmill's sails, a quarter of a turn in n steps"""
    out = []; R = 27; S = 2 * R + 3
    for i in range(n):
        L = Layer(S, S); c = S // 2
        for q in range(4):
            a = (i / n + q) * np.pi / 2; ux, uy = np.cos(a), np.sin(a); vx, vy = -uy, ux
            for d in np.arange(4, R, .5):
                for e in np.arange(0, 7, .5): L.dot(round(c + ux * d + vx * e), round(c + uy * d + vy * e), I['white'] if (int(d) % 6 and e < 6) else I['wood'], 6 if uy < .2 else 5) if d > 7 else None
            for d in np.arange(0, R + .5, .5): L.dot(round(c + ux * d), round(c + uy * d), I['wood'], 3)
        L.rect(c - 1, c - 1, 3, 3, I['ink'], 3); out.append((L.m, L.l))
    return out
def balloon():
    L = Layer(34, 50); cy = 17
    for y in range(36):
        t = (y - cy) / 17.; w = 16 * np.sqrt(max(0, 1 - t * t)) if y < cy else 16 * np.cos(min(1, (y - cy) / 21.) * 1.25)
        for x in range(int(round(17 - w)), int(round(17 + w))): s = (x - 17) / max(1, w); st = int((np.arcsin(np.clip(s, -1, 1)) / np.pi + .5) * 6.99); L.dot(x, y, I['red'] if st % 2 else I['cream'], 6 if s < -.35 else 5 if s < .25 else 3)
    L.line(11, 35, 14, 42, I['ink'], 3); L.line(23, 35, 20, 42, I['ink'], 3); L.rect(13, 42, 9, 6, I['path'], 4); L.rect(13, 42, 9, 1, I['path'], 7); L.rect(13, 45, 9, 1, I['path'], 2); L.rect(20, 43, 2, 5, I['path'], 2); return L.m, L.l
def scope():
    """a telescope on a little wooden deck"""
    L = Layer(34, 32); g = 31; L.rect(2, g - 4, 30, 2, I['wood'], 6); L.rect(2, g - 2, 30, 1, I['wood'], 2); [L.rect(x, g - 2, 2, 3, I['wood'], 3) for x in (4, 15, 28)]
    L.line(17, 13, 10, g - 5, I['ink'], 4, 2); L.line(17, 13, 24, g - 5, I['ink'], 3, 2); L.line(17, 13, 17, g - 5, I['ink'], 5)
    for d in np.arange(0, 22, .5):
        x, y = 8 + d * .84, 17 - d * .66
        for e in range(-2, 3): L.dot(round(x + e * .5), round(y + e * .8), I['white'], 6 if e < 0 else 4 if e < 2 else 2)
    for e in range(-3, 4): L.dot(round(26.5 + e * .55), round(2.6 + e * .8), I['slate'], 5); L.dot(round(8 + e * .4), round(17 + e * .55), I['ink'], 3) if abs(e) < 2 else None
    L.rect(15, 11, 4, 3, I['ink'], 3); return L.m, L.l
def bench():
    L = Layer(24, 11); L.rect(1, 1, 22, 2, I['wood'], 6); L.rect(1, 3, 22, 1, I['wood'], 3); L.rect(0, 6, 24, 2, I['wood'], 6); L.rect(0, 8, 24, 1, I['wood'], 2); [L.rect(x, 2, 1, 9, I['ink'], 3) for x in (3, 20)]; return L.m, L.l
def garden():
    """two beds of things coming up"""
    L = Layer(48, 15); r = rng(9)
    for y0 in (5, 11):
        L.rect(1, y0, 46, 3, I['trunk'], 3); L.rect(1, y0, 46, 1, I['trunk'], 5); L.rect(0, y0 + 3, 48, 1, I['wood'], 5)
        for i, x in enumerate(range(3, 46, 4)): f = ['red', 'yellow', 'pink', 'blue'][(i + y0) % 4]; L.rect(x, y0 - 2, 1, 3, I['lush'], 4); L.dot(x - 1, y0 - 1, I['leaf'], 5); L.dot(x + 1, y0, I['leaf'], 3); L.rect(x - 1, y0 - 4, 2, 2, I[f], 6); L.dot(x, y0 - 3, I[f], 4)
    return L.m, L.l
def beacon():
    """a lighthouse, for the far shore"""
    L = Layer(17, 46); g = 45
    for y in range(12, g):
        t = (y - 12) / (g - 12); a, b = int(round(6 - 3 * t)), int(round(10 + 3 * t))
        for x in range(a, b + 1): s = (x - a) / (b - a); L.dot(x, y, I['red'] if (y - 12) // 7 % 2 else I['white'], 6 if s < .4 else 5 if s < .7 else 3)
    L.rect(4, 11, 9, 1, I['ink'], 3); L.rect(6, 5, 5, 6, I['lamp'], 7); L.rect(5, 5, 1, 6, I['ink'], 3); L.rect(11, 5, 1, 6, I['ink'], 2); L.rect(5, 4, 7, 1, I['ink'], 4); L.rect(6, 2, 5, 2, I['roof'], 5); L.rect(8, 0, 1, 2, I['ink'], 4); return L.m, L.l
def flames(n=6):
    """a fire, small. The big ones are the same with more height"""
    out = []
    for size in (9, 14, 20):
        for i in range(n):
            w, h = size + 2, int(size * 1.35); L = Layer(w, h); yy, xx = np.mgrid[0:h, 0:w]; t = (h - 1 - yy) / h; sway = np.sin(i / n * 2 * np.pi + t * 4.2) * t * size * .16 + np.sin(i / n * 4 * np.pi + t * 7) * t * size * .07
            for lim, v in ((1., 2), (.70, 4), (.44, 6), (.22, 7)):
                half = (size / 2.) * lim * np.clip(1 - (t / (lim ** .55 * (.88 + .12 * np.sin(i * 2.4 + lim * 5)))) ** 1.35, 0, 1) ** .72; k = (np.abs(xx - w / 2 + .5 - sway) < half) & (t <= lim ** .55); L.m[k] = I['fire']; L.l[k] = v
            out.append((L.m, L.l))
    return out
def birds():
    out = []
    for f in (((0, 1), (1, 0), (2, 1), (3, 2), (4, 1), (5, 0), (6, 1)), ((0, 2), (1, 1), (2, 1), (3, 2), (4, 1), (5, 1), (6, 2)), ((0, 3), (1, 2), (2, 2), (3, 2), (4, 2), (5, 2), (6, 3)), ((0, 2), (1, 2), (2, 1), (3, 1), (4, 1), (5, 2), (6, 2))):
        L = Layer(7, 4); [L.dot(x, y, I['ink'], 3) for x, y in f]; out.append((L.m, L.l))
    return out
