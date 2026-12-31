"""Fetch the satellite pictures that before.py reads: the scenes named in data/scenes.json, cut to the strip and its surroundings.

Usage: python -I before_fetch.py <raw folder> <STAC endpoint> [<endpoint that signs links>]
Needs numpy, rasterio, pyproj, requests. Any public STAC catalogue will do that serves Landsat Collection 2 of the
U.S. Geological Survey as cloud-optimised files, collections landsat-c2-l2 and landsat-c2-l1. Writes <raw>/landsat/<scene>.npz.
The yearly maps of secondary forest (Silva Junior and others, Zenodo 10.5281/zenodo.8190133, version 8.1.0) are read from
their open files the same way, into <raw>/mb/ybyra.npz, one layer for each measure and year: extent_, increment_, loss_, age_.
"""
import sys, os, json, numpy as np, rasterio, requests
from concurrent.futures import ThreadPoolExecutor
from pyproj import Transformer
from rasterio.windows import from_bounds
RAW, API = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/'); SIGN = sys.argv[3] if len(sys.argv) > 3 else None
HERE = os.path.dirname(os.path.abspath(__file__)) + '/'; S = json.load(open(HERE + 'data/scenes.json')); os.makedirs(RAW + 'landsat', exist_ok=True)
def link(h): return requests.get(SIGN, params={'href': h}, timeout=60).json()['href'] if SIGN else h
def read(h, box):
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY=4, GDAL_HTTP_RETRY_DELAY=2), rasterio.open(link(h)) as d:
        x, y = Transformer.from_crs(4326, d.crs, always_xy=True).transform([box[0], box[2], box[0], box[2]], [box[1], box[1], box[3], box[3]])
        w = from_bounds(min(x), min(y), max(x), max(y), d.transform).round_offsets().round_lengths(); return d.read(1, window=w, boundless=True), np.array(d.window_transform(w))[:6], d.crs.to_epsg()
def one(i):
    f = f'{RAW}landsat/{i}.npz'; old = i.startswith('LM')
    if os.path.exists(f): return i, 'kept'
    it = requests.get(f"{API}/collections/{'landsat-c2-l1' if old else 'landsat-c2-l2'}/items/{i}", timeout=60).json(); R = {}
    for b in ('green', 'red', 'nir08', 'nir09') if old else ('red', 'nir08', 'swir16'): R[b], T, crs = read(it['assets'][b]['href'], S['wide'] if old else S['box'])
    np.savez_compressed(f, T=T, crs=crs, day=it['properties']['datetime'][:10], **R); return i, it['properties']['datetime'][:10]
with ThreadPoolExecutor(6) as ex:
    for r in ex.map(one, [S['oldest']] + [i for y in S['years'].values() for i in y]): print(*r)
