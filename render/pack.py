"""Turns the shape passes (GEO=1) into small grey panel sheets for the browser: python pack.py <folder with geo/> <output folder> [site ...]
Sites: relief x, relief y, height (-1.5 … 3.5 m) and, for wet roads, water; one below the other.
Pickup: relief x, relief y | height (0 … 2.6 m), glass and paint | red, white | amber lamps, unused."""
import sys, os, json
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import exr
src, out, *only = sys.argv[1:]
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def hsh(i, j, s): return np.modf(np.abs(np.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453))[0]
def noise(x, y, s=0):
    i = np.floor(x); j = np.floor(y); f = x - i; g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g)
    return (hsh(i, j, s) * (1 - f) + hsh(i + 1, j, s) * f) * (1 - g) + (hsh(i, j + 1, s) * (1 - f) + hsh(i + 1, j + 1, s) * f) * g
def fbm(x, y, o=5, s=0):
    r = 0; a = .5
    for k in range(o): r = r + a * noise(x, y, s + k); x, y = x * 1.62 + y * 1.18 + 3.1, y * 1.62 - x * 1.18 + 1.7; a *= .5
    return r
u8 = lambda a: np.clip(np.nan_to_num(a) * 255 + .5, 0, 255).astype(np.uint8)
def small(a, w, h): return cv2.resize(a.astype(np.float32), (w, h), interpolation=cv2.INTER_AREA)
os.makedirs(out, exist_ok=True)
for k in only or ['s1', 's2', 's3', 's4', 's5', 's6', 'truck']:
    f = f'{src}/geo/' + ('truck-gold' if k == 'truck' else f'plate-{k}')
    if not os.path.exists(f + '-Position-0001.exr'): print('no', k); continue
    n = exr.read(f + '-Normal-0001.exr'); p = exr.read(f + '-Position-0001.exr')
    if k == 'truck':
        w, h = 598, 851; ids = exr.read(f + '-IndexMA-0001.exr')['R'].round().astype(int); names = {int(a): b for a, b in json.load(open(f + '.json')).items()}
        body = p['Z'] > .03; mask = lambda *m: np.isin(ids, [a for a, b in names.items() if b in m]) & body
        P = [n['X'] * body * .5 + .5, n['Y'] * body * .5 + .5, p['Z'] / 2.6, mask('glass') * 1. + mask('paint', 'wm') * .42, mask('red') * 1., mask('hl', 'rev') * 1., mask('amber', 'amb2') * 1., body * 1.]
        P = [u8(small(a, w, h)) for a in P]; im = np.vstack([np.hstack(P[i:i + 2]) for i in range(0, 8, 2)])
    else:
        w, h = 960, 1008; z = p['Z']; z = np.where(z > .9, .9 + (z - .9) * .2, z)  # what hangs in the air (booms, branches) would smear when seen from the side
        P = [n['X'] * .5 + .5, n['Y'] * .5 + .5, (np.clip(z, -1.5, 3.5) + 1.5) / 5]
        if k in ('s2', 's3'):
            X, Y = p['X'], p['Y']; dry = p['Z'] < .12
            wet = ss(.50, .62, fbm(X * .42, Y * .8, 6, 21)) if k == 's2' else ss(.5, .6, fbm(X * .4, Y * .4, 4, 3)) * (np.abs(X) < 3.6)
            P.append(wet * dry * (p['Z'] > -.2) * (np.abs(X) < 9.2))
        im = np.vstack([u8(small(a, w, h)) for a in P])
    cv2.imwrite(f'{out}/geo-{k}.png', im); print(k, im.shape, 'height', round(float(p['Z'].min()), 2), round(float(p['Z'].max()), 2))
