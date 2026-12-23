"""Shrink Natural Earth's India-view country borders to a small file for the globe.

Download ne_10m_admin_0_countries_ind.geojson (13 MB, public domain) from
https://github.com/nvkelso/natural-earth-vector/tree/master/geojson, then run:

    python3 fe/scripts/build_countries.py path/to/ne_10m_admin_0_countries_ind.geojson

Writes fe/src/data/countries.json and be/src/data/countries.json.
Neighbours share simplified borders, so no gaps appear between countries.
Ring format: a flat list of [dx, dy, ...] steps in 1/q degrees from 0,0.
"""
import collections
import json
import pathlib
import sys

sys.setrecursionlimit(100_000)
ROOT = pathlib.Path(__file__).resolve().parents[2]
# The India-view edition must keep these places inside India.
INDIA = {"Srinagar": (74.8, 34.1), "Muzaffarabad": (73.47, 34.37), "Mirpur": (73.75, 33.15), "Gilgit": (74.3, 35.9),
         "Skardu": (75.6, 35.3), "Aksai Chin": (79.5, 35.2), "Shaksgam": (76.5, 36.1), "Siachen": (77.1, 35.4),
         "Itanagar": (93.6, 27.1)}

# Natural Earth files island nations under "Seven seas".
CONTINENTS = {"MV": "Asia", "IO": "Asia", "SC": "Africa", "MU": "Africa", "SH": "Africa",
              "TF": "Antarctica", "HM": "Antarctica", "GS": "Antarctica"}
NAMES = {"AG": "Antigua and Barbuda", "BA": "Bosnia and Herzegovina", "BN": "Brunei", "CD": "DR Congo",
         "CF": "Central African Republic", "CG": "Congo", "CI": "Ivory Coast", "CK": "Cook Islands",
         "DO": "Dominican Republic", "FK": "Falkland Islands", "FO": "Faroe Islands", "GM": "Gambia",
         "GQ": "Equatorial Guinea", "GS": "South Georgia", "HM": "Heard and McDonald Islands",
         "IO": "British Indian Ocean Territory", "KP": "North Korea", "KR": "South Korea", "KY": "Cayman Islands",
         "LA": "Laos", "MH": "Marshall Islands", "MP": "Northern Mariana Islands", "PF": "French Polynesia",
         "PM": "Saint Pierre and Miquelon", "PN": "Pitcairn Islands", "RU": "Russia", "SB": "Solomon Islands",
         "SS": "South Sudan", "TC": "Turks and Caicos Islands", "TF": "French Southern Territories",
         "UM": "US Minor Outlying Islands", "VC": "Saint Vincent and the Grenadines", "VG": "British Virgin Islands",
         "VI": "US Virgin Islands"}


def area(ring):
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1]))) / 2


def simplify(points, tol):
    """Douglas-Peucker."""
    if len(points) < 3:
        return points
    (ax, ay), (bx, by) = points[0], points[-1]
    dx, dy = bx - ax, by - ay
    length = dx * dx + dy * dy
    worst, at = 0, 0
    for i in range(1, len(points) - 1):
        x, y = points[i]
        u = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / length)) if length else 0
        d = (x - ax - u * dx) ** 2 + (y - ay - u * dy) ** 2
        if d > worst:
            worst, at = d, i
    if worst <= tol * tol:
        return [points[0], points[-1]]
    return simplify(points[: at + 1], tol)[:-1] + simplify(points[at:], tol)


def simplify_ring(ring, neighbours, tol):
    joints = [k for k, p in enumerate(ring) if len(neighbours[p]) > 2]
    if not joints:
        k = ring.index(min(ring))
        ring = ring[k:] + ring[:k]
        far = max(range(len(ring)), key=lambda q: (ring[q][0] - ring[0][0]) ** 2 + (ring[q][1] - ring[0][1]) ** 2)
        return simplify(ring[: far + 1], tol)[:-1] + simplify(ring[far:] + [ring[0]], tol)[:-1]
    first = joints[0]
    ring = ring[first:] + ring[:first]
    joints = [k - first for k in joints] + [len(ring)]
    ring = ring + [ring[0]]
    out = []
    for a, b in zip(joints, joints[1:]):
        arc = ring[a : b + 1]
        # Simplify each shared border in one fixed direction so both sides match.
        flip = arc[-1] < arc[0]
        arc = simplify(arc[::-1] if flip else arc, tol)
        out += (arc[::-1] if flip else arc)[:-1]
    return out


def encode(points, q):
    out, px, py = [], 0, 0
    for x, y in points:
        X, Y = round(x * q), round(y * q)
        if out and X == px and Y == py:
            continue
        out += [X - px, Y - py]
        px, py = X, Y
    return out


def decode(steps, q):
    x = y = 0
    ring = []
    for i in range(0, len(steps), 2):
        x += steps[i]
        y += steps[i + 1]
        ring.append((x / q, y / q))
    return ring


def inside(p, ring):
    hit = False
    for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1]):
        if (y1 > p[1]) != (y2 > p[1]) and p[0] < (x2 - x1) * (p[1] - y1) / (y2 - y1) + x1:
            hit = not hit
    return hit


def main(source):
    features = [f for f in json.load(open(source, encoding="utf-8"))["features"] if f["properties"]["ISO_A2_EH"] != "-99"]
    shapes, neighbours = [], collections.defaultdict(set)
    for f in features:
        g = f["geometry"]
        polygons = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
        rings = sorted(([(round(x, 4), round(y, 4)) for x, y, *_ in p[0]][:-1] for p in polygons), key=area, reverse=True)
        small = area(rings[0]) < 0.6
        rings = rings[:8] if small else [r for r in rings if area(r) >= 0.35 or r is rings[0]]
        shapes.append((f["properties"], rings, small))
        for r in rings:
            for k in range(len(r)):
                neighbours[r[k]] |= {r[k - 1], r[(k + 1) % len(r)]}

    # A few codes also cover remote reefs and islets: keep the main territory.
    main_shape = {}
    for shape in shapes:
        code = shape[0]["ISO_A2_EH"]
        if code not in main_shape or area(shape[1][0]) > area(main_shape[code][1][0]):
            main_shape[code] = shape

    countries = []
    for code, (p, rings, small) in main_shape.items():
        q, tol = (200, 0.008) if small else (20, 0.17)
        encoded = [encode(simplify_ring(r, neighbours, tol if small or area(r) > 3 else 0.06), q) for r in rings]
        countries.append({"code": code, "name": NAMES.get(code, p["NAME_LONG"]),
                          "continent": CONTINENTS.get(code, p["CONTINENT"]),
                          "center": [round(p["LABEL_X"], 2), round(p["LABEL_Y"], 2)], "q": q,
                          "rings": [r for r in encoded if len(r) >= 6]})
    countries.sort(key=lambda c: c["name"])

    for place, point in INDIA.items():
        owners = [c["code"] for c in countries if any(inside(point, decode(r, c["q"])) for r in c["rings"])]
        assert owners == ["IN"], f"{place} should be in India only, got {owners}"

    dump = lambda data: json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n"
    (ROOT / "fe/src/data/countries.json").write_text(dump(countries), encoding="utf-8")
    (ROOT / "be/src/data/countries.json").write_text(
        dump([{k: c[k] for k in ("code", "name", "continent")} for c in countries]), encoding="utf-8")
    print(f"{len(countries)} countries written")


main(sys.argv[1])
