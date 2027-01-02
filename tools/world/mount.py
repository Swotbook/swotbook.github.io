import numpy as np
from kit import *; from show import ID
def mountains(W, H, peaks, seed=4, base=None, wrap=False, snow=36, foot=0):
    Z = 210; xs = np.arange(W)[None].repeat(Z, 0).astype(float); zs = np.arange(Z)[:, None].repeat(W, 1).astype(float); env = np.zeros(W)
    for x, h, w in peaks: env = np.maximum(env, h * np.clip(1 - np.abs(np.arange(W) - x) / w, 0, 1) ** 1.05)
    env = nd.gaussian_filter1d(env, 4) + foot; crest = np.exp(-((zs - 125) / 66.) ** 2); wx = xs + 20 * (noise(xs / 46., zs / 46., seed + 5) - .5); wz = zs + 20 * (noise(xs / 46., zs / 46., seed + 15) - .5)
    rid = fbm(wx / 58., wz / 92., seed, 5, .47, ridged=True); hm = env[None] * crest * (.34 + .92 * rid) + 3 * fbm(xs / 26., zs / 26., seed + 4, 3) * (env[None] > 2)
    def paint(x, z, h, up, light, y, see):
        gully = noise(x / 5., y / 22., seed + 3); line = snow + 20 * (noise(x / 15., z / 15., seed + 2) - .5) - 15 * (gully - .5) * 2; sn = h > line; lv = steps(light + (noise(x / 4., y / 3., seed + 6) - .5) * .06, see, (.25, .13, .17, .25, .2), (1, 2, 3, 4, 5))
        return np.where(sn, ID['snow'], ID['rock']), np.where(sn, np.array([0, 2, 3, 4, 6, 7])[lv], lv)
    M = land(W, H, base or H - 2, hm, .10, paint, cast=.7, steep=1.5); M.l = tidy(M.l, M.m, 2); return M
