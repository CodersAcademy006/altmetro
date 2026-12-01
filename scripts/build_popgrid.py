"""Meta / CIESIN High Resolution Settlement Layer (HRSL general population v1.5, 30 m, CC BY 4.0)
-> research/popgrid.json : people per ~500 m cell for the Bengaluru region. Needs rasterio (reads the cloud file by range)."""
import rasterio, numpy as np, json, os
from rasterio.windows import from_bounds
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'research')
URL = '/vsicurl/https://dataforgood-fb-data.s3.amazonaws.com/hrsl-cogs/hrsl_general/hrsl_general-latest.vrt'
S, N, W, E = 12.55, 13.45, 77.0, 77.95
with rasterio.open(URL) as ds:
    print(ds.crs, ds.res, ds.nodata, ds.dtypes)
    win = from_bounds(W, S, E, N, ds.transform)
    a = ds.read(1, window=win).astype(float)
a[~np.isfinite(a)] = 0; a[a < 0] = 0
print('window', a.shape, 'total', round(a.sum()))
F = 18  # 18 x 1 arc-sec = 0.005 deg ~ 540 m
rows, cols = a.shape[0]//F, a.shape[1]//F
g = a[:rows*F, :cols*F].reshape(rows, F, cols, F).sum(axis=(1, 3))
out = {'north': N, 'west': W, 'dy': F/3600, 'dx': F/3600, 'rows': rows, 'cols': cols, 'cells': [int(round(v)) for v in g.flatten()]}
json.dump(out, open(R+'/popgrid_hrsl.json', 'w'))
def at(lat, lon):  # people within the 3x3 block (~1.6 km square)
    r = int((N-lat)/out['dy']); c = int((lon-W)/out['dx']); return g[r-1:r+2, c-1:c+2].sum()
for n, la, lo in [('Majestic',12.9757,77.5729),('Whitefield',12.9957,77.7579),('ITPL',12.9876,77.7378),('Tumakuru',13.3409,77.101),('Dobbaspet',13.2297,77.2399),('Nelamangala',13.098,77.392),('Bidadi',12.798,77.386),('Hoskote',13.0707,77.798),('Hosur',12.7409,77.8253),('Koramangala',12.9352,77.6245),('Shivajinagar',12.9838,77.602),('HSR',12.9165,77.6331),('Ecity',12.8464,77.6712),('Bellandur',12.9278,77.6804),('Jayanagar',12.9295,77.5801),('Yelahanka',13.1018,77.6002)]: print(n, round(at(la, lo)))
