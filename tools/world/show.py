"""A quick look at a scene in any light, the way the app's own code will draw it."""
import numpy as np
from PIL import Image
from kit import BAYER, bayer, noise
MAT = dict(snow=(.95,.97,1.), rock=(.60,.57,.64), forest=(.24,.46,.38), pine=(.19,.43,.33), leaf=(.40,.66,.27), leaf2=(.86,.56,.26), trunk=(.46,.32,.25), grass=(.50,.74,.32), lush=(.34,.60,.31), path=(.82,.66,.47), stone=(.68,.68,.73), wood=(.72,.48,.31), roof=(.78,.34,.29), glass=(.50,.66,.80), water=(.3,.5,.6), foam=(1,1,1), ginger=(.95,.53,.24), red=(.93,.30,.30), yellow=(1.,.83,.30), blue=(.50,.48,.92), lamp=(1.,.85,.5), cloud=(1,1,1), ink=(.16,.14,.24), cream=(.96,.90,.79), slate=(.40,.46,.62), reed=(.62,.66,.34), pink=(.98,.62,.74), teal=(.13,.58,.84), white=(.95,.94,.93), flower=(1.,1.,1.), fire=(1.,.6,.2))
NAMES = list(MAT); ID = {n:i + 1 for i, n in enumerate(NAMES)}
hexa = lambda s: np.array([int(s[i:i + 2], 16) / 255 for i in (0, 2, 4)])
T = dict(
 day=dict(sky='3f86d0 6aaee6 9fd0ee cdeaf2 eef6ee', amb=(.44,.53,.70), sun=(.74,.66,.48), haze='bcdcec', lit='ffffff', dim='a9c6e0', star=0, glow=0),
 gold=dict(sky='4a5fa6 8f86bd e39a93 ffc37f ffe7ab', amb=(.48,.42,.56), sun=(.80,.56,.33), haze='eaa68f', lit='fff0cf', dim='b98bab', star=0, glow=.55),
 dusk=dict(sky='1d2455 3f3b7c 84538f cf7486 f6b084', amb=(.31,.29,.50), sun=(.40,.20,.18), haze='7b5f96', lit='f2a796', dim='5b4b86', star=.5, glow=1),
 night=dict(sky='0a0e2a 10173e 182554 24386c 385384', amb=(.13,.18,.37), sun=(.25,.32,.46), haze='20305e', lit='7285b8', dim='26335f', star=1, glow=1),
 dawn=dict(sky='4f6aa8 9397c4 dcb4bf fbd3ae fff1cf', amb=(.46,.46,.60), sun=(.62,.46,.36), haze='dcc0cb', lit='fff3e4', dim='b7a3c6', star=.1, glow=.4))
def lut(t, hz):
    t = T[t] if isinstance(t, str) else t; out = np.zeros((256, 3)); amb, sun, haze = map(np.array, (t['amb'], t['sun'], hexa(t['haze'])))
    for n, i in ID.items():
        for l in range(8):
            k = l / 7; c = np.array(MAT[n]) * (amb + sun * (k * 1.18)); c = c + (amb * .10) * (1 - k)
            if n == 'fire': c = np.array([(.80,.20,.13),(.86,.26,.13),(.93,.36,.14),(.97,.47,.16),(1.,.60,.20),(1.,.72,.28),(1.,.84,.42),(1.,.96,.74)][l]); out[i * 8 + l] = c; continue
            if n == 'flower': c = np.array([(.98,.98,1.),(.80,.84,.95),(1.,.86,.34),(.90,.66,.22),(1.,.66,.78),(.90,.46,.62),(.60,.62,1.),(.44,.45,.86)][l]) * (amb + sun * .95); out[i * 8 + l] = np.clip(c * (1 - hz) + haze * hz, 0, 1); continue
            if n == 'cloud': c = hexa(t['dim']) * (1 - k) + hexa(t['lit']) * k
            if n in ('glass', 'lamp') and t['glow']: w = t['glow']; c = c * (1 - w) + np.array((1., .74 + .03 * l, .36 + .05 * l)) * (.55 + .45 * k) * w
            else: c = c * (1 - hz) + haze * hz
            out[i * 8 + l] = np.clip(c, 0, 1)
    return out
def sky(t, H, W, hor, x0=0):
    t = T[t] if isinstance(t, str) else t; c = np.array([hexa(s) for s in t['sky'].split()]); n = 11; y = np.clip(np.arange(H) / hor, 0, 1)[:, None]; v = y ** .85 * (n - 1); f = v - np.floor(v); v = np.floor(v) + (np.clip((f - .5) / .62 + .5, 0, 1) > bayer(H, W)); b = np.clip(v, 0, n - 1) / (n - 1) * (len(c) - 1); i = np.clip(np.floor(b).astype(int), 0, len(c) - 2); f = (b - i)[..., None]; im = c[i] * (1 - f) + c[i + 1] * f
    if t['star']:
        r = np.random.default_rng(3); 
        for _ in range(int(W * hor / 260)):
            a, d, s = r.integers(0, W), int(r.random() ** 1.4 * hor * .9), r.random() * t['star']; im[d, a] = im[d, a] * (1 - s) + np.array((.9, .93, 1.)) * s
    return im
def compose(sheets, t, W, H, cam=0, hor=120, shore=None):
    """sheets: [(index, top row, parallax, haze, x offset)], back to front; 'water' pixels mirror what's above the shore"""
    im = sky(t, H, W, hor); wid = ID['water']
    for idx, y0, par, hz, off in sheets:
        h, w = idx.shape; xs = (np.arange(W) + int(cam * par) + off) % w; part = idx[:, xs]; L = lut(t, hz); a, b = max(0, y0), min(H, y0 + h)
        if a >= b: continue
        q = part[a - y0:b - y0]; k = q > 0; reg = im[a:b]; wat = (q >> 3) == wid; reg[k & ~wat] = L[q[k & ~wat]]
        if wat.any():
            sh = shore; rows = np.arange(a, b)[:, None]; d = rows - sh; wob = np.round(np.sin(rows * 1.9 + np.arange(W)[None] * .05) * np.clip(d / 9., 0, 2.4)).astype(int); src = im.copy(); ry = np.clip(sh - 1 - np.round(d * 1.15).astype(int), 0, H - 1); rx = np.clip(np.arange(W)[None] + wob, 0, W - 1); ref = src[np.broadcast_to(ry, q.shape), np.broadcast_to(rx, q.shape)]
            tt = T[t]; skyc = [hexa(q) for q in tt['sky'].split()]; tint = (skyc[1] * .55 + skyc[2] * .45) * np.array((.80, .92, .98)); mix = np.clip(.40 + d / 52., .4, .78)[..., None]; c = ref * (1 - mix) + tint * mix
            rip = noise((np.arange(W)[None] + rows * 3) / 9., rows / 1.1, 5); c = np.where((rip > .76)[..., None], np.clip(c * 1.18 + .05, 0, 1), c); c = np.where((rip < .2)[..., None], c * .92, c); reg[wat] = c[wat]
        im[a:b] = reg
    return im
def save(im, path, k=2): Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)).resize((im.shape[1] * k, im.shape[0] * k), Image.NEAREST).save(path)
