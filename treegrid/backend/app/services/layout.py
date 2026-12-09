"""Plantation grid generator (Shapely). Mirrors the logic of the browser demo."""
import math

import numpy as np
from pyproj import Transformer
import shapely
from shapely import contains_xy
from shapely.geometry import shape

ACRE = 4046.8564224


def _utm(lon: float) -> str:
    return f"EPSG:{32600 + int((lon + 180) // 6) + 1}"   # northern hemisphere (India)


def longest_edge_bearing(poly) -> float:
    pts = list(poly.exterior.coords)
    best, bearing = 0.0, 0.0
    for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
        length = math.hypot(x2 - x1, y2 - y1)
        if length > best:
            best, bearing = length, math.degrees(math.atan2(x2 - x1, y2 - y1))
    return bearing % 180


def _drip_lines(I, J, X, Y, mask, inv) -> list:
    """One polyline per unbroken run of trees along a row (lon/lat)."""
    lines = []
    for jv in np.unique(J[mask]):
        sel = (J == jv) & mask
        order = np.argsort(I[sel])
        ii, xs, ys = I[sel][order], X[sel][order], Y[sel][order]
        start = 0
        for k in range(1, len(ii) + 1):
            if k == len(ii) or ii[k] - ii[k - 1] != 1:
                if k - start >= 2:
                    lo, la = inv.transform(xs[start:k], ys[start:k])
                    lines.append([[round(float(a), 7), round(float(b), 7)] for a, b in zip(lo, la)])
                start = k
    return lines


def generate_layout(boundary: dict, sx: float, sy: float, margin: float,
                    pattern: str = "square", direction: str = "ns",
                    bearing_deg: float | None = None, obstacles=(),
                    include_points: bool = False) -> dict:
    g = shape(boundary)
    crs = _utm(g.centroid.x)
    fwd = Transformer.from_crs("EPSG:4326", crs, always_xy=True)
    inv = Transformer.from_crs(crs, "EPSG:4326", always_xy=True)
    poly = shapely.transform(g, lambda a: np.column_stack(fwd.transform(a[:, 0], a[:, 1])))
    b = {"ns": 0.0, "ew": 90.0}.get(direction)
    if b is None:
        b = longest_edge_bearing(poly) if direction == "edge" else float(bearing_deg or 0)

    minx, miny, maxx, maxy = poly.bounds
    base = {"area_acres": round(poly.area / ACRE, 2), "bearing_deg": round(b, 1),
            "spacing_in_row": sx, "spacing_between_rows": sy, "boundary_margin": margin,
            "pattern": pattern, "main_line_m": round(max(maxx - minx, maxy - miny), 1)}
    inner = poly.buffer(-margin) if margin > 0 else poly
    if inner.is_empty:
        return {**base, "trees": 0, "rows": 0, "trees_per_acre": 0, "saplings_to_order": 0,
                "gap_fill": 0, "lateral_m": 0, "points": []}

    row_gap = sx * math.sqrt(3) / 2 if pattern == "triangular" else sy
    br = math.radians(b)
    dx, dy = math.sin(br), math.cos(br)     # direction the rows run (x east, y north)
    qx, qy = dy, -dx                        # perpendicular, clockwise
    cx, cy = poly.centroid.x, poly.centroid.y
    reach = math.hypot(maxx - minx, maxy - miny) / 2 + max(sx, row_gap)
    ni, nj = int(reach // sx) + 1, int(reach // row_gap) + 1
    I, J = np.meshgrid(np.arange(-ni, ni + 1), np.arange(-nj, nj + 1))
    off = (sx / 2) * (J % 2) if pattern == "triangular" else np.zeros_like(J, dtype=float)
    U, V = I * sx + off, J * row_gap
    X, Y = cx + U * dx + V * qx, cy + U * dy + V * qy

    mask = contains_xy(inner, X, Y)
    for o in obstacles:
        ox, oy = fwd.transform(o.lon, o.lat)
        mask &= np.hypot(X - ox, Y - oy) >= o.radius_m

    n = int(mask.sum())
    rows = int(len(np.unique(J[mask])))
    saplings = math.ceil(n * 1.1)
    out = {**base, "trees": n, "rows": rows,
           "trees_per_acre": round(n / (poly.area / ACRE), 1) if n else 0,
           "saplings_to_order": saplings, "gap_fill": saplings - n,
           "lateral_m": round(max(n - rows, 0) * sx, 1)}
    if include_points:
        lon, lat = inv.transform(X[mask], Y[mask])
        out["points"] = [[round(float(a), 7), round(float(c), 7)] for a, c in zip(lon, lat)]
        out["drip_lines"] = _drip_lines(I, J, X, Y, mask, inv)
    return out
