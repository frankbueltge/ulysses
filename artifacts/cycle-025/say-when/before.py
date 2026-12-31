"""Say When, second state: what stood on the strip in each year from 1984 to 2026, read from satellite pictures by one rule;
what the second book calls forest again although no picture shows it gone; and the wood that has grown on an abandoned railway.

Usage: python -I before.py <raw folder>     (after build.py and before_fetch.py; writes data/before.js, data/before.json, img/before-*.jpg, img/wood-*.jpg)
Needs numpy, scipy, laspy[lazrs], pyproj, Pillow, affine, rasterio.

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
from rasterio.features import shapes
from scipy.ndimage import distance_transform_edt as edt, label, map_coordinates, grey_opening, gaussian_filter, minimum_filter, median_filter
pc = lambda v: f'{100 * v:.0f} %' if v > .02 else f'{100 * v:.1f} %'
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
def giants(m, over=30.):                                                                                        # part of the ground under trees higher than that
    a = np.repeat(np.repeat(m, 4, 0), 4, 1); h = H[:a.shape[0], :a.shape[1]]; h = h[a[:h.shape[0], :h.shape[1]] & (h >= -.5)]; return float((h > over).mean())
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
later = D['count']['later']; alone = -r1(sum(v for t, v in later.items() if int(t) > 2008))                             # forest never counted as cleared: what the first book has taken off since 2008, and since 2018
yearly = lambda t: ((fl & (cnt == 1)) | (fl & (cnt == 3) & (t < 2020)) | (fl & (cnt == 2) & (yb('extent', t) > 0))).sum() * HA
signs = {'own': {t: since(t) for t in (1984, 2008, 2018)}, 'second_book_2024': {t: r1(tc(2024) - tc(t)) for t in (2008, 2018)}, 'count_and_yearly_map_2024': {t: r1(yearly(2024) - yearly(t)) for t in (2008, 2018)}, 'never_felled_alone': {2008: alone, 2018: alone}}
again = {t: r1((yb('extent', t)[stand] > 0).mean(), 3) for t in range(2010, 2025)}
ever = np.any([yb('extent', t) > 0 for t in range(1986, 2025)], 0)
third = {'wood_share_forest_again': again, 'wood_first_year_over_half': min(t for t in again if again[t] > .5), 'wood_age_2018': int(np.median(yb('age', 2018)[stand])),
         'wood_lost_again': {t: ha(stand & (yb('loss', t) > 0)) for t in (2018, 2019, 2020)}, 'old_ground_lost_again_2019_to_2024': r1(sum((((cnt == 2) & (yb('loss', t) > 0)).sum() * HA) for t in range(2019, 2025))),
         'patch_never_forest_again': r1((~ever)[patch].mean(), 3)}

# 5b called back without having been gone. The place is picked by the books alone: the largest piece that the first calls lost and the
# second forest again in all nine maps, while the yearly map finds no regrowth on it. Then the pictures are asked.
early = [n for n, y_ in enumerate(years) if y_ < 2008]
def kept(h):      # no open ground in any year before 2008, at threshold number h
    V = np.array([np.mean([e[h] for e in q], 0) >= .5 for q in every]); K = V.copy()
    for n in range(1, len(V) - 1): K[n] = np.where((V[n] != V[n - 1]) & (V[n] != V[n + 1]), V[n - 1], V[n])
    return K[early].all(0), V[early].all(0)      # a single open year taken for noise, and every year as read
lab, _ = label((cnt == 2) & np.all([M[t] == 2 for t in M], 0) & ~ever); wood = lab == np.bincount(lab.ravel())[1:].argmax() + 1; mid = TH.index(MAIN)
each = [(float(e[mid][wood].mean()), years[n], i) for n in early for i, e in enumerate(every[n])]; least = min(each); K, asread = zip(*[kept(h) for h in range(len(TH))]); called = (cnt == 2) & (M[2008] == 2)
old = np.load(f"{RAW}landsat/{SC['oldest']}.npz"); inv72 = ~Affine(*old['T']); to72 = Transformer.from_crs(31980, int(old['crs']), always_xy=True).transform
def red72(m): c, r = inv72 * to72(*place(J[m], I[m])); return old['red'][np.floor(r).astype(int), np.floor(c).astype(int)].astype(float)
never = {'km': r1(J[wood].mean() / 1000), 'ha': ha(wood), 'box': [round(float(v)) for v in (J[wood].min(), J[wood].max(), I[wood].min(), I[wood].max())], 'pictures': len(each), 'least': pc(least[0]), 'least_year': least[1], 'no_year_open': pc(K[mid][wood].mean()), 'median': med(wood),
         'red_1972_against_old_forest': r1(red72(wood).mean() / red72(ref).mean(), 3), 'called_2008': ha(called), 'kept_2008': ha(called & K[mid]), 'kept_low': ha(called & K[0]), 'kept_high': ha(called & K[-1]), 'as_read_2008': ha(called & asread[mid]), 'as_read_low': ha(called & asread[0]), 'as_read_high': ha(called & asread[-1]), 'kept_median': med(called & K[mid]), 'other_median': med(called & ~K[mid]), 'as_read_median': med(called & asread[mid]), 'rest_median': med(called & ~asread[mid]),
         'kept_within_60_m_of_uncounted_forest': ha(called & K[mid] & (edt(cnt != 1) * k <= 60))}
# No clear picture lies between September 1972 and June 1984. A wood cleared in those years would have grown since then for 35 to 45 years.
# So the tall trees are asked: how much of the ground they cover here, in the old forest around it, and where the pictures show open ground
# and a wood ever since. The oldest of those woods is 34 years old: one cut in the gap would be older than any it is compared with.
run = np.max([np.where(F[n:c18 + 1].all(0), 2019 - years[n], 0) for n in range(c18 + 1)], 0); regrown = fl & (cnt == 2) & (run >= 20) & (run <= 34)      # wood in each of the last 20 to 34 years up to 2018, seen open before; 35 would be never seen open
around = (cnt == 1) & np.all([M[t] == 1 for t in M], 0) & (edt(~wood) * k <= 300)      # forest never counted as lost, within 300 m of the wood
of_age = lambda a, b: fl & (cnt == 2) & (run >= a) & (run <= b); seen = called & asread[mid]; close = edt(cnt != 1) * k <= 60
asked = {'here': wood, 'around': around, 'beside': beside, 'regrown': regrown, 'as_read': seen, 'as_read_elsewhere': seen & ~wood, 'rest': called & ~asread[mid], 'one_odd_year': called & K[mid] & ~asread[mid], 'kept': called & K[mid], 'kept_elsewhere': called & K[mid] & ~wood, 'other': called & ~K[mid]}
never.update(regrown_ha=ha(regrown), around_ha=ha(around), within_60_m=pc(close[wood].mean()), as_read_within_60_m=pc(close[seen].mean()),
             above_30_by_years={f'{a} to {b}': [ha(of_age(a, b)), pc(giants(of_age(a, b)))] for a, b in ((5, 9), (10, 14), (15, 19), (20, 24), (25, 29), (30, 34))}, **{f'above_{h}': {w: pc(giants(m, h)) for w, m in asked.items()} for h in (25, 30, 35)})
def moved(t):     # where a map of the second book fits our reading best
    best = max((((np.roll(M[t], (b, a), (0, 1)) < 3) == F[years.index(t)])[fl & np.roll(fl & (M[t] > 0) & (M[t] < 4), (b, a), (0, 1))].mean(), a * k, b * k) for a in range(-25, 26, 2) for b in range(-25, 26, 2)); return {'agree': r1(best[0], 3), 'along': best[1], 'across': best[2]}
fit = {'moved': {t: moved(t) for t in (2008, 2010)}, 'disagree_2008_ha': ha(((M[2008] < 3) != F[years.index(2008)]) & fl & (M[2008] > 0) & (M[2008] < 4))}
def thin(P, tol):
    n = P[-1] - P[0]; l = np.hypot(*n); d_ = P - P[0]; d_ = abs(n[0] * d_[:, 1] - n[1] * d_[:, 0]) / l if l else np.hypot(*d_.T); i = d_.argmax()
    return np.vstack([thin(P[:i + 1], tol)[:-1], thin(P[i:], tol)]) if len(P) > 2 and d_[i] > tol else P[[0, -1]]
def rings(m, tol=5., least_ha=1.): return [[[round(float(a)), round(float(b))] for a, b in thin(np.array(g['coordinates'][0]) * k, tol)] for g, _ in shapes(m.astype('u1'), mask=m, connectivity=8) if (lambda R: abs(np.sum(R[:-1, 0] * R[1:, 1] - R[1:, 0] * R[:-1, 1])) / 2 * HA)(np.array(g['coordinates'][0])) >= least_ha]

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
def plain_height(a, b):      # the bank over the ground on both sides of it, without the smoothing that takes out the slope
    t = np.radians(-66); e = np.array([np.cos(t), np.sin(t)]); m = np.array([-e[1], e[0]]); Q = np.arange(-190, 60, 1.)
    def at(sh): c, r = 2914 + Q * e[0] + (sh - 4) * m[0] - 2560, 480 + Q * e[1] + (sh - 4) * m[1]; return map_coordinates(E, [r, c], order=1).mean()
    return np.mean([at(x_) for x_ in (-2, 0, 2)]) - np.mean([at(s_ * x_) for s_ in (-1, 1) for x_ in np.arange(a, b, 2.)])
bank = {'height_without_smoothing_m': [r1(f_([plain_height(a, b) for a, b in ((10, 20), (14, 30), (20, 40))]), 2) for f_ in (min, max)], 'lines_tried': len(T_), 'best_angle': r1(T_[best, 0]), 'best_shift': r1(T_[best, 1]), 'height_m': r1(T_[best, 2], 2), 'length_m': int(T_[best, 3]), 'next_other_line_m': r1(T_[rest][score[rest].argmax(), 2], 2), 'share_of_the_best_score': r1(score[rest].max() / score[best], 2)}
prof = []
for sh in range(-100, 101, 4):
    q = line(-66, sh - 4); aa, ll = off(*np.meshgrid(np.arange(nx)[2560:3060] + .5, np.arange(ny) + .5)) if sh == -100 else (aa, ll); m = (abs(aa - sh) < 4) & (ll > -190) & (ll < 60); h = H[:, 2560:3060][m]; h = h[h >= -.5]
    prof.append([sh, None if q is None else r1(q.mean(), 3), r1(np.median(h)), int(len(h))])
rail = {'ha': ha(patch), 'box': [round(float(v)) for v in (J[patch].min(), J[patch].max(), I[patch].min(), I[patch].max())], 'median': med(patch), 'median_never_entered_beside': D['beside']['median'], 'shares': shares(patch), 'contrast': contrast, 'plain_until': plain, 'hidden_from': hidden, 'bank': bank, 'profile': prof, 'lane_ha': ha(lane), 'open_1985_ha': ha(patch & ~F[years.index(1985)]),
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
# the wood at kilometre 6.9: the oldest picture, then of the first year, of the worst and of the last before 2008 the one that speaks most against a forest, then the laser
fs, fw = never['km'] * 1000 - 800, 366 - 600; a, b = np.meshgrid(np.arange(fs, fs + 1600, 4.), np.arange(fw + 1200, fw, -4.)); X, Y = place(a, b); frames = []
c, r = inv72 * to72(X, Y); save(tint(map_coordinates(median_filter(old['red'].astype(float), 3), [r - .5, c - .5], order=1) / red72(ref).mean(), 1.0, 1.75), 'wood-1972'); frames.append([1972, str(old['day'])])
for t in (years[0], least[1], 2007):
    i = SC['years'][str(t)][min(q for q in each if q[1] == t)[2]]; p = np.load(f'{RAW}landsat/{i}.npz'); to_ = Transformer.from_crs(31980, int(p['crs']), always_xy=True).transform; inv_ = ~Affine(*p['T']); sw = p['swir16'].astype(float) * 2.75e-5 - .2; c, r = inv_ * to_(X, Y); cc, rr = inv_ * to_(*place(J[ref], I[ref]))
    save(tint(map_coordinates(sw, [r - .5, c - .5], order=1) / sw[np.floor(rr).astype(int), np.floor(cc).astype(int)].mean(), .88, 1.9), f'wood-{t}'); frames.append([t, str(p['day']), pc(min(q for q in each if q[1] == t)[0])])
ii, jj = np.floor(b).astype(int), np.floor(a).astype(int); g = (ii >= 0) & (ii < ny) & (jj >= 0) & (jj < nx); h = np.full(a.shape, -1.); Hm = -minimum_filter(-H, 3); h[g] = Hm[ii[g], jj[g]]; q = np.clip(h / 40, 0, 1)[..., None]; C3 = np.array([[226, 200, 143], [96, 140, 62], [16, 46, 34]], float)
save(np.where(h[..., None] < 0, 228, np.where(q < .3, C3[0] + (C3[1] - C3[0]) * q / .3, C3[1] + (C3[2] - C3[1]) * (q - .3) / .7)), 'wood-2018'); frames.append([2018, 'laser'])
never.update(frames=frames, outline=[[[r1((x_ - fs) / 1600, 4), r1((fw + 1200 - y_) / 1200, 4)] for x_, y_ in R_] for R_ in rings(wood, 6.)], frame_m=[1600, 1200])
ends = [[r1((p0[0] + t * d[0] - 2480) / 900, 4), r1((733 - p0[1] - t * d[1]) / 733, 4)] for t in (-262, 540)]
B_ = {'years': years, 'pictures': {t: len(SC['years'][str(t)]) for t in years}, 'days': {str(t): sorted({str(np.load(f'{RAW}landsat/{i}.npz')['day']) for i in SC['years'][str(t)]}) for t in years},
      'wood': shares(stand), 'ring': rings(stand), 'never': never, 'fit': fit, 'rail': rail, 'signs': signs, 'yearly_map': third, 'strip_ha': ha(fl), 'reference_ha': ha(ref), 'agreement_with_second_book': agree, 'spread_within_a_year': {'middle': r1(np.median(inyear), 3), 'most': r1(max(inyear), 3)},
      'pictures_read': sum(len(q) for q in SC['years'].values()), 'agree_low': pc(min(agree.values())), 'agree_high': pc(max(agree.values())), 'spread_most': round(100 * max(inyear)), 'front_lost': pc(rail['front_ground_lost']),
      'wide': wide, 'line_ends': ends, 'frame': {'epsg': 31980, 'origin': [float(a) for a in o], 'along': [float(a) for a in u], 'across': [float(a) for a in v], 's0': float(s0), 'w0': float(w0)}}
json.dump(B_, open(OUT + 'data/before.json', 'w'), indent=1); open(OUT + 'data/before.js', 'w').write('window.B=' + json.dumps({**B_, 'gx': gx, 'gy': gy, 'atlas': png(code.reshape(-1, gx))}) + ';\n')
print(json.dumps({**B_, 'rail': {**rail, 'profile': '...', 'contrast': dict(zip(years, contrast))}, 'days': '...'}, indent=None)[:7500])
