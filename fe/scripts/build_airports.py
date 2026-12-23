"""Build the airport list from OurAirports (public domain).

Download airports.csv from https://davidmegginson.github.io/ourairports-data/airports.csv, then run:

    python3 fe/scripts/build_airports.py path/to/airports.csv

Keeps airports with an IATA code and scheduled flights, plus any used by the legacy flight files.
Writes fe/src/data/airports.json as { IATA: [city, name, country code, lat, lng] } and
be/src/data/airports.json as a list of IATA codes.
"""
import csv
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]


def main(source):
    legacy = json.loads((ROOT / "be/data/legacy/flights/airports.json").read_text(encoding="utf-8"))
    # The legacy file has familiar city names, but these two codes were wrong.
    legacy["MLE"], legacy["CGK"] = legacy.pop("VIA"), legacy.pop("SGK")
    cities = {code: airport["city"] for code, airport in legacy.items()} | {"MLE": "Malé", "NRT": "Tokyo Narita"}
    airports = {}
    with open(source, encoding="utf-8", newline="") as f:
        for a in csv.DictReader(f):
            code = a["iata_code"].strip().upper()
            if len(code) != 3 or a["type"] == "closed" or (a["scheduled_service"] != "yes" and code not in legacy):
                continue
            airports[code] = [cities.get(code) or re.sub(r"\s*\(.*?\)", "", a["municipality"]) or a["name"], a["name"], a["iso_country"],
                              round(float(a["latitude_deg"]), 3), round(float(a["longitude_deg"]), 3)]
    airports = dict(sorted(airports.items()))
    dump = lambda data: json.dumps(data, separators=(",", ":"), ensure_ascii=False) + "\n"
    (ROOT / "fe/src/data/airports.json").write_text(dump(airports), encoding="utf-8")
    (ROOT / "be/src/data/airports.json").write_text(dump(list(airports)), encoding="utf-8")
    print(f"{len(airports)} airports written")


main(sys.argv[1])
