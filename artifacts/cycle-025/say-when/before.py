"""Say When, second state: what stood on the strip in each year from 1984 to 2026, read from satellite pictures by one rule,
and the wood that has grown on an abandoned railway.

Usage: python -I before.py <raw folder>     (after build.py and before_fetch.py; writes data/before.js, data/before.json, img/before-*.jpg)
Needs numpy, scipy, laspy[lazrs], pyproj, Pillow, affine.

The rule. A place looks like the old forest in a picture if it sends back less than 1.3 times the short-wave infrared of the old
forest in the same picture, is no less green than that forest by more than 0.12 of the vegetation index, and is no darker in the
near infrared than 0.65 of it (which keeps out water and burnt ground). The old forest is 54 hectares of the strip that the first
book has never entered and that all nine maps of the second book call forest. For a year the pictures vote; a change that lasts a
single year is taken for noise. The rule cannot tell an old wood from a young one, and it was set after the pictures had been looked at.
"""
import sys, os, io, json, base64, warnings
warnings.filterwarnings('ignore')
import numpy as np, laspy
from affine import Affine
from PIL import Image
from pyproj import Transformer
from scipy.ndimage import distance_transform_edt as edt, map_coordinates, grey_opening, gaussian_filter, minimum_filter, median_filter
pc = lambda v: f'{100 * v:.0f} %'
RAW = sys.argv[1].rstrip('/') + '/'; OUT = os.path.dirname(os.path.abspath(__file__)) + '/'
TH = (1.2, 1.25, 1.3, 1.35, 1.4); MAIN = 1.3; WIN = (2600, 4600); r1 = lambda x, n=1: round(float(x), n)
D = json.load(open(OUT + 'data/work.json')); SC = json.load(open(OUT + 'data/scenes.json'))

# 1 the laser again: the strip's own coordinates and the heights, as in build.py
L = laspy.read(RAW + 'laz/NP_T-0877.laz'); x, y, z = (np.array(a) for a in (L.x, L.y, L.z))
o = np.array([x.mean(), y.mean()]); q = np.random.default_rng(1).integers(0, len(x), 200000)
u = np.linalg.eigh(np.cov(np.c_[x[q], y[q]].T))[1][:, 1]; u = -u if u[1] < 0 else u; v = np.array([-u[1], u[0]])
s = (x - o[0]) * u[0] + (y - o[1]) * u[1]; w = (x - o[0]) * v[0] + (y - o[1]) * v[1]; s0, w0 = s.min(), w.min(); s -= s0; w -= w0
place = lambda a, b: (o[0] + (a + s0) * u[0] + (b + w0) * v[0], o[1] + (a + s0) * u[1] + (b + w0) * v[1])     # strip metres to EPSG:31980
nx, ny = int(s.max()) + 1, int(w.max()) + 1
G = np.full((ny // 5 + 1, nx // 5 + 1), np.inf); np.minimum.at(G, ((w // 5).astype(int), (s // 5).astype(int)), z); G = G[tuple(edt(~np.isfinite(G), return_distances=False, return_indices=True))]
md = median_filter(minimum_filter(G, 3), 9); G = np.where(G < md - 6, md, G); G = gaussian_filter(grey_opening(G, size=(7, 7)), 1.2)
H = np.full((ny, nx), -1, 'f4'); np.maximum.at(H, (w.astype(int), s.astype(int)), z - map_coordinates(G, [w / 5 - .5, s / 5 - .5], order=1, mode='nearest'))

# 2 the books on a raster of 4 metres, from strip.js
S = json.loads(open(OUT + 'data/strip.js').read()[len('window.STRIP='):].rstrip().rstrip(';')); k = S['step']; HA = k * k / 1e4
dec = lambda t: np.array(Image.open(io.BytesIO(base64.b64decode(t.split(',')[1])))); cnt, stand = dec(S['count']), dec(S['stand']) > 0; M = {int(t): dec(p) for t, p in S['maps'].items()}
J, I = np.meshgrid(np.arange(cnt.shape[1]) * k + k / 2, np.arange(cnt.shape[0]) * k + k / 2); fl = cnt > 0; ha = lambda m: r1(m.sum() * HA)
ref = (cnt == 1) & np.all([M[t] == 1 for t in M], 0) & (J > 1500) & (J < 2560)                                  # the old forest, 54 ha
patch = (cnt == 2) & np.all([M[t] == 2 for t in M], 0) & (J > 2640) & (J < 3280) & (I > 270)                    # lost in the first book, forest again in all nine maps of the second
def med(m, p=50):
    a = np.repeat(np.repeat(m, 4, 0), 4, 1); h = H[:a.shape[0], :a.shape[1]]; a = a[:h.shape[0], :h.shape[1]]; return r1(np.percentile(h[a & (h >= -.5)], p))
beside = (cnt == 1) & (M[2018] == 1) & (J > 1650) & (J < 3000)
assert abs(med(stand) - D['stand']['median']) < .3 and abs(med(beside) - D['beside']['median']) < .3, (med(stand), med(beside))

# 3 one rule for every picture
def look(i, X, Y):
    p = np.load(f'{RAW}landsat/{i}.npz'); to = Transformer.from_crs(31980, int(p['crs']), always_xy=True).transform; inv = ~Affine(*p['T'])
    def at(X, Y): c, r = inv * to(X, Y); c, r = np.floor(c).astype(int), np.floor(r).astype(int); return {b: p[b][r, c].astype(float) * 2.75e-5 - .2 for b in ('red', 'nir08', 'swir16')}
    a, b = at(*place(J[ref], I[ref])), at(X, Y); nd = lambda q: (q['nir08'] - q['red']) / (q['nir08'] + q['red'])
    sw = b['swir16'] / a['swir16'].mean(); return sw, (nd(b) > nd(a).mean() - .12) & (b['nir08'] > .65 * a['nir08'].mean())
years = [int(t) for t in SC['years']]
def series(X, Y):
    votes, every = [], []
    for t in years:
        q = [look(i, X, Y) for i in SC['years'][str(t)]]; votes.append(np.mean([(a < MAIN) & g for a, g in q], 0) >= .5); every.append([[(a < h) & g for h in TH] for a, g in q])
    V = np.array(votes); F = V.copy()
    for n in range(1, len(V) - 1): F[n] = np.where((V[n] != V[n - 1]) & (V[n] != V[n + 1]), V[n - 1], V[n])      # a change of one year is noise
    return F, every
F, every = series(*place(J, I))
def shares(m): return [[r1(F[n][m].mean(), 3), r1(min(e[m].mean() for q in every[n] for e in q), 3), r1(max(e[m].mean() for q in every[n] for e in q), 3)] for n in range(len(years))]
agree = {t: r1(((M[t] < 3) == F[years.index(t)])[fl & (M[t] > 0) & (M[t] < 4)].mean(), 3) for t in M if t in years}
inyear = [max(q[2][fl].mean() for q in every[n]) - min(q[2][fl].mean() for q in every[n]) for n in range(len(years)) if len(every[n]) > 1]

# 4 the scene in each year: 0 open, 1 a wood that is not the one the laser met, 2 the same wood without a break, 3 not flown
gx, gy = (WIN[1] - WIN[0]) // 10, ny // 10 + 1; A, B = np.meshgrid(np.arange(gx) * 10 + 5 + WIN[0], np.minimum(np.arange(gy) * 10 + 5, ny - 1)); f, _ = series(*place(A, B)); c18 = years.index(2018)
code = np.zeros((len(years), gy, gx), 'u1')
for n in range(len(years)): code[n] = np.where(f[n], np.where(f[min(n, c18):max(n, c18) + 1].all(0), 2, 1), 0)
png = lambda a: 'data:image/png;base64,' + base64.b64encode((lambda b: (Image.fromarray(a).save(b, 'PNG', optimize=True), b)[1])(io.BytesIO()).getvalue()).decode()

# 5 gain or loss since three days, by every reader we have
Z = np.load(RAW + 'mb/ybyra.npz'); lon, lat = Transformer.from_crs(31980, 4326, always_xy=True).transform(*place(J, I)); c, r = (~Affine(*Z['T'])) * (lon, lat); c, r = c.astype(int), r.astype(int); yb = lambda what, t: Z[f'{what}_{t}'][r, c]
own = lambda t: [[e[fl].sum() * HA for e in q] for q in every[years.index(t)]]
def since(a, b=2026): d = [p[h] - q[h] for h in range(len(TH)) for p in own(b) for q in own(a)]; return {'from': r1(min(d)), 'to': r1(max(d)), 'middle': r1(np.median([p[2] - q[2] for p in own(b) for q in own(a)]))}
tc = lambda t: (fl & ((M[t] == 1) | (M[t] == 2))).sum() * HA
yearly = lambda t: ((fl & (cnt == 1)) | (fl & (cnt == 3) & (t < 2020)) | (fl & (cnt == 2) & (yb('extent', t) > 0))).sum() * HA
signs = {'own': {t: since(t) for t in (1984, 2008, 2018)}, 'second_book_2024': {t: r1(tc(2024) - tc(t)) for t in (2008, 2018)}, 'count_and_yearly_map_2024': {t: r1(yearly(2024) - yearly(t)) for t in (2008, 2018)}}
again = {t: r1((yb('extent', t)[stand] > 0).mean(), 3) for t in range(2010, 2025)}
ever = np.any([yb('extent', t) > 0 for t in range(1986, 2025)], 0)
third = {'wood_share_forest_again': again, 'wood_first_year_over_half': min(t for t in again if again[t] > .5), 'wood_age_2018': int(np.median(yb('age', 2018)[stand])),
         'wood_lost_again': {t: ha(stand & (yb('loss', t) > 0)) for t in (2018, 2019, 2020)}, 'old_ground_lost_again_2019_to_2024': r1(sum((((cnt == 2) & (yb('loss', t) > 0)).sum() * HA) for t in range(2019, 2025))),
         'patch_never_forest_again': r1((~ever)[patch].mean(), 3)}

# 6 the railway: its line in the wood, read off the picture of 1985 and found again in the ground
t = np.radians(-66.); d = np.array([np.cos(t), np.sin(t)]); n_ = np.array([-d[1], d[0]]); p0 = np.array([2914., 480.]) - 4 * n_
def off(a, b): return (a - p0[0]) * n_[0] + (b - p0[1]) * n_[1], (a - p0[0]) * d[0] + (b - p0[1]) * d[1]      # metres across and along the line
ac, al = off(J, I); seg = (al > -230) & (al < 20) & fl; lane = seg & (abs(ac) < 20); flank = seg & (abs(ac) > 70) & (abs(ac) < 160)
contrast = []
for n, y_ in enumerate(years):
    P = [look(i, *place(J, I))[0] for i in SC['years'][str(y_)]]; sw = np.mean(P, 0); dif = sw[lane].mean() - sw[flank].mean(); ch = []
    for sh in range(-1250, -330, 40):                                                             # the same shape laid over old forest that was never entered
        a, b = (al > -230) & (al < 20) & (abs(ac - sh) < 20) & (cnt == 1), (al > -230) & (al < 20) & (abs(ac - sh) > 70) & (abs(ac - sh) < 160) & (cnt == 1)
        if a.sum() > 300 and b.sum() > 900: ch.append(sw[a].mean() - sw[b].mean())
    contrast.append([r1(dif, 3), r1(max(np.abs(ch)), 3), len(ch)])
hidden = min(y_ for n, y_ in enumerate(years) if all(abs(contrast[m][0]) <= contrast[m][1] for m in range(n, len(years))))
plain = max(y_ for n, y_ in enumerate(years) if all(contrast[m][0] > contrast[m][1] for m in range(0, n + 1)))
# the ground under the trees, one metre: lowest echoes, what hangs in the trees taken out
g = (s >= 2560) & (s < 3060); a, b, zz = s[g] - 2560, w[g], z[g]; E = np.full((ny, 500), np.inf); np.minimum.at(E, (b.astype(int).clip(0, ny - 1), a.astype(int)), zz); far = edt(~np.isfinite(E)) >= 4
E = E[tuple(edt(~np.isfinite(E), return_distances=False, return_indices=True))]
for size, step in ((3, .6), (5, .8), (9, 1.), (17, 1.5), (31, 2.5)): op = grey_opening(E, size=(size, size)); E = np.where(E - op > step, np.nan, E); E = E[tuple(edt(~np.isfinite(E), return_distances=False, return_indices=True))]
R = gaussian_filter(E, .7); R = np.clip(R - gaussian_filter(R, 9), -.6, .6); R[far] = np.nan
def line(ang, sh, ps=2914., pw=480.):
    t = np.radians(ang); e = np.array([np.cos(t), np.sin(t)]); m = np.array([-e[1], e[0]]); Q = np.arange(-190, 190, 1.); a, b = ps + Q * e[0] + sh * m[0] - 2560, pw + Q * e[1] + sh * m[1]; j = (a > 0) & (a < 499) & (b > 380) & (b < 700)
    return map_coordinates(np.nan_to_num(R), [b[j], a[j]], order=1) if j.sum() >= 200 else None
tried = [(ang, sh, q.mean(), len(q)) for ang in range(-85, -20) for sh in np.arange(-120, 121, 2.) if (q := line(ang, sh)) is not None]; T_ = np.array(tried); score = T_[:, 2] * np.sqrt(T_[:, 3]); best = score.argmax()
rest = (abs(T_[:, 0] - T_[best, 0]) > 6) | (abs(T_[:, 1] - T_[best, 1]) > 12)
bank = {'lines_tried': len(T_), 'best_angle': r1(T_[best, 0]), 'best_shift': r1(T_[best, 1]), 'height_m': r1(T_[best, 2], 2), 'length_m': int(T_[best, 3]), 'next_other_line_m': r1(T_[rest][score[rest].argmax(), 2], 2), 'share_of_the_best_score': r1(score[rest].max() / score[best], 2)}
prof = []
for sh in range(-100, 101, 4):
    q = line(-66, sh - 4); aa, ll = off(*np.meshgrid(np.arange(nx)[2560:3060] + .5, np.arange(ny) + .5)) if sh == -100 else (aa, ll); m = (abs(aa - sh) < 4) & (ll > -190) & (ll < 60); h = H[:, 2560:3060][m]; h = h[h >= -.5]
    prof.append([sh, None if q is None else r1(q.mean(), 3), r1(np.median(h)), int(len(h))])
rail = {'ha': ha(patch), 'box': [round(float(v)) for v in (J[patch].min(), J[patch].max(), I[patch].min(), I[patch].max())], 'median': med(patch), 'median_never_entered_beside': D['beside']['median'], 'shares': shares(patch), 'contrast': contrast, 'plain_until': plain, 'hidden_from': hidden, 'bank': bank, 'profile': prof, 'lane_ha': ha(lane),
        'second_book_maps_forest_again': int(sum((M[t][patch] == 2).all() for t in M)), 'front_ground_lost': r1(((cnt == 2) & (J >= WIN[0]) & (J < 2950)).sum() / (fl & (J >= WIN[0]) & (J < 2950)).sum(), 3)}

# 7 two pictures: 1972 wide, 1985 near. Colour is how much the ground sends back against the old forest: dark as the forest, pale as open ground
P_ = np.array([[31, 74, 56], [125, 165, 75], [226, 200, 143], [246, 236, 214]], float)
def tint(a, lo, hi): t = np.clip((a - lo) / (hi - lo), 0, 1) * 3; i = np.minimum(t.astype(int), 2); f = (t - i)[..., None]; return P_[i] * (1 - f) + P_[i + 1] * f
def save(im, name): Image.fromarray(im.clip(0, 255).astype('u1')).save(f'{OUT}img/{name}.jpg', quality=86, optimize=True)
p = np.load(f"{RAW}landsat/{SC['oldest']}.npz"); T = Affine(*p['T']); toll = Transformer.from_crs(4326, int(p['crs']), always_xy=True).transform; W = SC['wide']; X0, Y0 = toll(W[0], W[3]); X1, Y1 = toll(W[2], W[1]); px = 18
xx, yy = np.meshgrid(np.arange(X0, X1, px), np.arange(Y0, Y1, -px)); c, r = (~T) * (xx, yy); g_ = lambda b: map_coordinates(median_filter(p[b].astype(float), 3), [r - .5, c - .5], order=1, mode='nearest')
red, nir = g_('red'), (g_('nir08') + g_('nir09')) / 2; q = red / np.median(red); lum = .8 + .2 * np.clip(nir / np.median(nir), .4, 1.6); save(tint(q, 1.0, 1.75) * lum[..., None], 'before-1972')
def on(a, b): X, Y = place(np.asarray(a, float), np.asarray(b, float)); X, Y = Transformer.from_crs(31980, int(p['crs']), always_xy=True).transform(X, Y); return [[r1((i - X0) / (X1 - X0), 4), r1((Y0 - j) / (Y0 - Y1), 4)] for i, j in zip(X, Y)]
wide = {'strip': on([0, 13900, 13900, 0], [0, 0, ny, ny]), 'near': on([2480, 3380, 3380, 2480], [0, 0, 733, 733]), 'km': r1((X1 - X0) / 1000), 'ratio': r1(red.shape[1] / red.shape[0], 4)}
near = [i for i in SC['years']['1985']]; a, b = np.meshgrid(np.arange(2480, 3380, 2.5), np.arange(733, 0, -2.5)); X, Y = place(a, b); acc = 0
for i in near:
    p = np.load(f'{RAW}landsat/{i}.npz'); to = Transformer.from_crs(31980, int(p['crs']), always_xy=True).transform; inv = ~Affine(*p['T']); sw = p['swir16'].astype(float) * 2.75e-5 - .2; c, r = inv * to(X, Y); cc, rr = inv * to(*place(J[ref], I[ref])); acc = acc + map_coordinates(sw, [r - .5, c - .5], order=1) / sw[np.floor(rr).astype(int), np.floor(cc).astype(int)].mean()
save(tint(acc / len(near), .88, 1.9), 'before-1985')
ends = [[r1((p0[0] + t * d[0] - 2480) / 900, 4), r1((733 - p0[1] - t * d[1]) / 733, 4)] for t in (-262, 540)]
B_ = {'years': years, 'pictures': {t: len(SC['years'][str(t)]) for t in years}, 'days': {str(t): sorted({str(np.load(f'{RAW}landsat/{i}.npz')['day']) for i in SC['years'][str(t)]}) for t in years},
      'wood': shares(stand), 'rail': rail, 'signs': signs, 'yearly_map': third, 'strip_ha': ha(fl), 'reference_ha': ha(ref), 'agreement_with_second_book': agree, 'spread_within_a_year': {'middle': r1(np.median(inyear), 3), 'most': r1(max(inyear), 3)},
      'pictures_read': sum(len(q) for q in SC['years'].values()), 'agree_low': pc(min(agree.values())), 'agree_high': pc(max(agree.values())), 'spread_most': round(100 * max(inyear)), 'front_lost': pc(rail['front_ground_lost']),
      'wide': wide, 'line_ends': ends, 'frame': {'epsg': 31980, 'origin': [float(a) for a in o], 'along': [float(a) for a in u], 'across': [float(a) for a in v], 's0': float(s0), 'w0': float(w0)}}
json.dump(B_, open(OUT + 'data/before.json', 'w'), indent=1); open(OUT + 'data/before.js', 'w').write('window.B=' + json.dumps({**B_, 'gx': gx, 'gy': gy, 'atlas': png(code.reshape(-1, gx))}) + ';\n')
print(json.dumps({**B_, 'rail': {**rail, 'profile': '...', 'contrast': dict(zip(years, contrast))}, 'days': '...'}, indent=None)[:7500])
