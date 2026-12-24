#!/usr/bin/env python3
"""Step 3, for the critique of the Field's part: the array's monthly record with the wind's direct push taken out.

Usage: python3 step-3-wind.py <moc_transports.nc>    writes step-3-wind.json (the series; step-3-wind.mjs adds the answers)
The published overturning at 26.5 N is a sum of parts, and one of them, t_ek10, is the Ekman transport: the water the
wind pushes north directly. Both are put into calendar months, April 2004 to March 2024, and every calendar month's own
mean is taken out, as the Field does before it dates the record.
"""
import datetime as dt, hashlib, json, sys
from pathlib import Path
import numpy as np, netCDF4

NC = Path(sys.argv[1])
SHA = "ba135d9447a87c2bf5dcc8870e2cb73ff348c412fa1bc3501145e01c79788eed"
assert hashlib.sha256(NC.read_bytes()).hexdigest() == SHA, "another release of the record"
d = netCDF4.Dataset(NC)
moc, ek = (np.ma.filled(d.variables[v][:].astype(float), np.nan) for v in ("moc_mar_hc10", "t_ek10"))
ok = moc > -1000
day = [dt.date(2004, 4, 1) + dt.timedelta(int(t + 1e-6)) for t in np.asarray(d.variables["time"][:])]
k = np.array([(a.year - 2004) * 12 + a.month - 4 for a in day])
month = lambda x: np.array([x[ok & (k == i)].mean() for i in range(240)])
usual_out = lambda y: y - np.array([y[i % 12::12].mean() for i in range(240)])
M, E = month(moc), month(ek)
out = {"about": "Monthly means in Sv, April 2004 to March 2024, each calendar month's mean taken out. all: the overturning at 26.5 N; without_wind: the same less its Ekman part (t_ek10).",
       "source": "RAPID-MOCHA-WBTS v2024.1a, doi 10.5285/48d0bf43-0598-ceb2-e063-7086abc062f1", "sha256": SHA, "start": "2004-04",
       "all": [round(float(v), 4) for v in usual_out(M)], "without_wind": [round(float(v), 4) for v in usual_out(M - E)]}
Path(__file__).with_name("step-3-wind.json").write_text(json.dumps(out) + "\n")
