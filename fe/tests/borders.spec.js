import fs from "node:fs";
import { expect, test } from "@playwright/test";

const countries = JSON.parse(fs.readFileSync(new URL("../src/data/countries.json", import.meta.url), "utf8"));

function contains({ rings, q }, [lng, lat]) {
  return rings.some((steps) => {
    const ring = [];
    let [x, y] = [0, 0];
    for (let i = 0; i < steps.length; i += 2) ring.push([(x += steps[i]) / q, (y += steps[i + 1]) / q]);
    return ring.reduce((inside, [x1, y1], i) => {
      const [x2, y2] = ring[(i + 1) % ring.length];
      return y1 > lat !== y2 > lat && lng < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1 ? !inside : inside;
    }, false);
  });
}

// Longitude, latitude
for (const [place, point, code] of [
  ["Srinagar", [74.8, 34.1], "IN"],
  ["Muzaffarabad", [73.47, 34.37], "IN"],
  ["Mirpur", [73.75, 33.15], "IN"],
  ["Gilgit", [74.3, 35.9], "IN"],
  ["Skardu", [75.6, 35.3], "IN"],
  ["Aksai Chin", [79.5, 35.2], "IN"],
  ["Shaksgam", [76.5, 36.1], "IN"],
  ["Siachen", [77.1, 35.4], "IN"],
  ["Itanagar", [93.6, 27.1], "IN"],
  ["Islamabad", [73.05, 33.68], "PK"],
]) {
  test(`${place} is drawn inside ${code}`, () => {
    expect(countries.filter((country) => contains(country, point)).map((country) => country.code)).toEqual([code]);
  });
}
