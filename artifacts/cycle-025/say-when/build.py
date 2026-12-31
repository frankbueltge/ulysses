"""Say When: one strip of the Amazon, measured by laser, and the two books that keep it.

Usage: python -I build.py <raw folder>     (writes data/*.js, data/work.json and img/*.jpg beside this file)
Needs numpy, scipy, laspy[lazrs], rasterio, shapely, pyproj, Pillow. The raw folder is not in the repository; it holds
  laz/NP_T-0877.laz   member of "transectos rondonia.zip", Zenodo record 7689909 (Ometto et al., CC BY 4.0), 173 MB
  wfs/0877_acc.json   INPE, TerraBrasilis WFS prodes-legal-amz:accumulated_deforestation_2007, bounding box of the strip
  wfs/0877_yr.json    the same service, prodes-legal-amz:yearly_deforestation
  tc/<year>.tif       INPE and Embrapa, TerraClass WCS, tc_amazonia_<year>_raster, 2008 to 2024 every second year
  s2/<scene>.npz      Copernicus Sentinel-2 L2A, bands red, green, blue, nir, cut to the strip (public COG archive)
"""
import sys, os, json, base64, zlib, io, warnings
warnings.filterwarnings('ignore')
import numpy as np, laspy, rasterio
from affine import Affine
from PIL import Image
from pyproj import Transformer
from rasterio.features import rasterize
from scipy.ndimage import distance_transform_edt as edt, map_coordinates, grey_opening, gaussian_filter, minimum_filter, median_filter, label
from shapely.geometry import shape
from shapely.ops import transform, unary_union
RAW = sys.argv[1].rstrip('/') + '/'; OUT = os.path.dirname(os.path.abspath(__file__)) + '/'
END = 13900                      # metres; beyond it the aircraft is over the river
WIN = (2600, 4600)               # the stretch drawn as points
SHARE = .13                      # of its echoes
USE = (10, 11, 14, 15, 16, 20)   # TerraClass: pasture with shrubs or trees, pasture, crops, mining, other uses

# 1 the laser, turned into the strip's own coordinates: s along, w across
L = laspy.read(RAW + 'laz/NP_T-0877.laz'); x, y, z = (np.array(a) for a in (L.x, L.y, L.z))
o = np.array([x.mean(), y.mean()]); q = np.random.default_rng(1).integers(0, len(x), 200000)
u = np.linalg.eigh(np.cov(np.c_[x[q], y[q]].T))[1][:, 1]; u = -u if u[1] < 0 else u; v = np.array([-u[1], u[0]])
s = (x - o[0]) * u[0] + (y - o[1]) * u[1]; w = (x - o[0]) * v[0] + (y - o[1]) * v[1]; s0, w0 = s.min(), w.min(); s -= s0; w -= w0
nx, ny = int(s.max()) + 1, int(w.max()) + 1
# the ground: lowest point in cells of 5 m, outliers taken out, opened over 35 m. The file's own class 2 is not ground.
G = np.full((ny // 5 + 1, nx // 5 + 1), np.inf); np.minimum.at(G, ((w // 5).astype(int), (s // 5).astype(int)), z)
G = G[tuple(edt(~np.isfinite(G), return_distances=False, return_indices=True))]
md = median_filter(minimum_filter(G, 3), 9); G = np.where(G < md - 6, md, G); G = gaussian_filter(grey_opening(G, size=(7, 7)), 1.2)
ground = lambda a, b: map_coordinates(G, [b / 5 - .5, a / 5 - .5], order=1, mode='nearest')
h = z - ground(s, w)
H = np.full((ny, nx), -1, 'f4'); np.maximum.at(H, (w.astype(int), s.astype(int)), h)     # canopy height, 1 m
ok = H >= -.5; fl = edt(edt(~ok) < 4) > 3          # fl: the ground flown over, pinholes between echoes closed. Hectares are counted on fl, heights on ok
ok &= fl; ok[:, END:] = False; fl[:, END:] = False

# 2 the two books on the same metres
P = Transformer.from_crs(4674, 31980, always_xy=True).transform
def mask(gs):
    f = lambda X, Y, Z=None: ((np.asarray(X) - o[0]) * u[0] + (np.asarray(Y) - o[1]) * u[1] - s0, (np.asarray(X) - o[0]) * v[0] + (np.asarray(Y) - o[1]) * v[1] - w0)
    gs = [transform(f, transform(P, g)) for g in gs]
    return rasterize([(g, 1) for g in gs], (ny, nx), transform=Affine.identity()) > 0 if gs else np.zeros((ny, nx), bool)
acc = [shape(f['geometry']).buffer(0) for f in json.load(open(RAW + 'wfs/0877_acc.json'))['features']]
yr = [(f['properties']['class_name'], f['properties']['image_date'], shape(f['geometry']).buffer(0)) for f in json.load(open(RAW + 'wfs/0877_yr.json'))['features']]
A = unary_union(acc); again = max(g.intersection(A).area / g.area for _, _, g in yr)     # does the count ever enter ground it has counted?
C = np.where(mask(acc), 2007, 0)
for n, _, g in sorted(yr, key=lambda a: a[0]): C = np.where((C == 0) & mask([g]), int(n[1:]), C)
J, I = np.meshgrid(np.arange(nx) + .5, np.arange(ny) + .5)
X = o[0] + (J + s0) * u[0] + (I + w0) * v[0]; Y = o[1] + (J + s0) * u[1] + (I + w0) * v[1]
a, b = Transformer.from_crs(31980, 3857, always_xy=True).transform(X, Y); T = {}
for t in range(2008, 2025, 2):
    d = rasterio.open(f'{RAW}tc/{t}.tif'); c, r = (~d.transform) * (a, b); T[t] = d.read(1)[r.astype(int), c.astype(int)]

# 3 the numbers
ha = lambda m: round(float(m.sum()) / 1e4, 1)
old = fl & (C == 2007); regrown = old & (T[2018] == 2); never = fl & (T[2018] == 1) & (C != 2007)
lab, n = label(regrown & np.isin(T[2020], USE)); S = lab == np.bincount(lab.ravel())[1:].argmax() + 1
gone = regrown & np.isin(T[2024], USE); lab, _ = label(gone); sz = np.bincount(lab.ravel())[1:] / 1e4
beside = never & (J > 1650) & (J < 3000)
blocks = [float((H[i:i + 71, k:k + 71][m & ok[i:i + 71, k:k + 71]] > 5).mean()) for i in range(0, ny - 71, 71) for k in range(3000, 4400, 71) if (m := S[i:i + 71, k:k + 71]).mean() > .9]
curve = lambda m: [round(float((H[m & ok] > t / 2).mean()), 4) for t in range(0, 91)]
pc = lambda m, p: round(float(np.percentile(H[m & ok], p)), 1); over5 = lambda m: round(float((H[m & ok] > 5).mean()), 4)
D = {
 'strip': {'id': 'T-0877', 'ha': ha(fl), 'length_km': round(END / 1000, 1), 'points': int(len(x)), 'file_written': str(L.header.creation_date)},
 'count': {'by_2007': ha(old), 'later': {int(t): ha(fl & (C == t)) for t in np.unique(C) if t > 2007}, 'after_flight': ha(fl & (C >= 2019)),
           'largest_share_of_a_later_polygon_inside_old_ground': round(again, 4),
           'tall_share': over5(old)},
 'map': {str(t): {'forest_again': ha(old & (T[t] == 2)), 'use': ha(old & np.isin(T[t], USE)), 'clouded': ha(old & (T[t] == 25))} for t in T},
 'regrown_2018': {'ha': ha(regrown), 'median': pc(regrown, 50), 'over_5m': over5(regrown)},
 'gone_2024': {'ha': ha(gone), 'in_patches_of_a_hectare': round(float(sz[sz >= 1].sum()), 1)},
 'stand': {'ha': ha(S), 'from': int(np.where(S.any(0))[0].min()), 'to': int(np.where(S.any(0))[0].max()), 'median': pc(S, 50), 'p95': pc(S, 95), 'over_5m': over5(S),
           'blocks': len(blocks), 'least_cover_in_a_block': round(min(blocks), 4), 'blocks_over_10pc': round(float(np.mean(np.array(blocks) > .1)), 4),
           'forest_again': {str(t): round(float((T[t][S] == 2).mean()), 4) for t in T}, 'curve': curve(S)},
 'beside': {'ha': ha(beside), 'median': pc(beside, 50), 'p95': pc(beside, 95), 'curve': curve(beside)}}
def ndvi(f, m):
    d = np.load(f'{RAW}s2/{f}_L2A.npz'); xx, yy = Transformer.from_crs(31980, int(d['crs']), always_xy=True).transform(X[m][::50], Y[m][::50]); c, r = (~Affine(*d['T'])) * (xx, yy)
    R, N = (d[k][r.astype(int), c.astype(int)].astype(float) for k in ('red', 'nir')); return round(float(np.median((N - R) / (N + R))), 2)

# 4 the pictures from above: 3,000 by 1,800 metres around the stand, one stretch for all
SC = [('2018-07-18', 'S2B_20LLR_20180718_1'), ('2019-07-08', 'S2A_20LLR_20190708_1'), ('2020-07-17', 'S2B_20LLR_20200717_1'), ('2026-08-20', 'S2C_20LLR_20260820_1')]
os.makedirs(OUT + 'img', exist_ok=True); D['pictures'] = []
j, i = np.meshgrid(np.arange(2300, 5300, 4) + 2, np.arange(1280, -520, -4) + 2); xx = o[0] + (j + s0) * u[0] + (i + w0) * v[0]; yy = o[1] + (j + s0) * u[1] + (i + w0) * v[1]
for day, f in SC:
    d = np.load(f'{RAW}s2/{f}_L2A.npz'); p, r = Transformer.from_crs(31980, int(d['crs']), always_xy=True).transform(xx, yy); c, r = (~Affine(*d['T'])) * (p, r)
    im = np.stack([map_coordinates(d[k].astype(float), [r - .5, c - .5], order=1, mode='nearest') for k in ('red', 'green', 'blue')], -1)
    im = np.clip((im - .6 * np.percentile(im[..., 2], 1)) / 1500, 0, 1) ** .62
    Image.fromarray((im * 255).astype('u1')).save(f'{OUT}img/{day}.jpg', quality=88)
    D['pictures'].append({'day': day, 'scene': f + '_L2A', 'file': f'img/{day}.jpg', 'green_index_stand': ndvi(f, S), 'green_index_beside': ndvi(f, beside)})
edge = [[int(k), int(np.where(S[:, k])[0].min()), int(np.where(S[:, k])[0].max())] for k in range(D['stand']['from'] + 5, D['stand']['to'], 20) if S[:, k].any()]
D['frame'] = {'s': [2300, 5300], 'w': [1280, -520], 'stand': edge}

# 5 the strip as small rasters, 4 m
def png(a): f = io.BytesIO(); Image.fromarray(a).save(f, 'PNG', optimize=True); return 'data:image/png;base64,' + base64.b64encode(f.getvalue()).decode()
k = 4; sub = lambda m: m[k // 2::k, k // 2:END:k]
hh = np.where(fl, np.clip(H, 0, 50) * 5 + 1, 0).astype('u1'); m4 = hh[:ny // k * k, :END // k * k].reshape(ny // k, k, END // k, k).max((1, 3))
cnt = np.where(~fl, 0, np.where(C == 2007, 2, np.where(C == 0, 1, np.where(C < 2010, 2, 3)))).astype('u1')
cls = lambda t: np.where(~fl, 0, np.select([T[t] == 1, T[t] == 2, np.isin(T[t], USE), T[t] == 22, T[t] == 23], [1, 2, 3, 4, 5], 6)).astype('u1')
R = {'step': k, 'laser': png(m4), 'count': png(sub(cnt)), 'maps': {str(t): png(sub(cls(t))) for t in T}, 'stand': png(sub(S).astype('u1'))}
open(OUT + 'data/strip.js', 'w').write('window.STRIP=' + json.dumps(R) + ';\n')

# 6 the points: 2,000 m of the strip, thinned by a fixed seed; eight bytes a point
g = (s >= WIN[0]) & (s < WIN[1]); rng = np.random.default_rng(25); g &= rng.random(len(s)) < SHARE
ii, jj = w[g].astype(int), s[g].astype(int); g2 = ok[ii, jj] & (h[g] > -1.5) & (h[g] < 60); ii, jj = ii[g2], jj[g2]
ps, pw, pz, ph = s[g][g2] - WIN[0], w[g][g2], z[g][g2], np.clip(h[g][g2], 0, 51); zb = float(np.percentile(pz, .01)) - 1
bits = (C[ii, jj] == 2007) * 1 + (C[ii, jj] >= 2019) * 2 + S[ii, jj] * 4 + np.isin(T[2024][ii, jj], USE) * 8 + (T[2018][ii, jj] == 1) * 16
order = np.argsort((ps // 20).astype(int) * 1000 + (pw // 20).astype(int), kind='stable'); f = lambda a, t: np.asarray(a)[order].astype(t).tobytes()
raw = f(ps * 32, '<u2') + f(pw * 64, '<u2') + f((pz - zb) * 256, '<u2') + f(ph * 5, 'u1') + f(bits, 'u1')
co = zlib.compressobj(9, zlib.DEFLATED, -15); z64 = base64.b64encode(co.compress(raw) + co.flush()).decode()
D['scene'] = {'points': int(len(ps)), 'from': WIN[0], 'to': WIN[1], 'width': ny, 'share_of_the_measured': SHARE,
              'front_never_counted': round(float((C[:, WIN[0]:2950][fl[:, WIN[0]:2950]] == 0).mean()), 3), 'front_median': pc(ok & (J > WIN[0]) & (J < 2950), 50)}
gr = 10; ga, gb = np.meshgrid(np.arange(WIN[0], WIN[1] + 1, gr), np.arange(0, ny + gr, gr)); gi, gj = np.clip(gb, 0, ny - 1), np.clip(ga, 0, nx - 1)
near = edt(~fl[:, WIN[0] - 50:WIN[1] + 50]) < 6; gz = np.round((ground(ga.astype(float), np.minimum(gb, ny - 1).astype(float)) - zb) * 10).astype(int); gz[~near[gi, gj - WIN[0] + 50]] = -999
lost = np.isin(T[2024], USE)
open(OUT + 'data/points.js', 'w').write('window.PTS=' + json.dumps({'n': len(ps), 'len': WIN[1] - WIN[0], 'width': ny, 'grid': gr, 'gx': ga.shape[1], 'gy': ga.shape[0], 'ground': gz.ravel().tolist(), 'lost': lost[gi, gj].astype(int).ravel().tolist(), 'z': z64}, separators=(',', ':')) + ';\n')

Q = OUT + 'data/quotes.json'
if os.path.exists(Q): D['quotes'] = json.load(open(Q))
json.dump(D, open(OUT + 'data/work.json', 'w'), ensure_ascii=False, indent=1); open(OUT + 'data/data.js', 'w').write('window.D=' + json.dumps(D, ensure_ascii=False) + ';\n')
print(json.dumps({k: v for k, v in D.items() if k not in ('quotes', 'frame')}, ensure_ascii=False)[:6000])
