import data from "@/data/countries.json";

const RAD = Math.PI / 180;

// A point on the unit sphere for a longitude and latitude in degrees.
export function toVector(lng, lat) {
  const a = lng * RAD;
  const b = lat * RAD;
  return [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)];
}

function decodeRing(steps, q) {
  const points = [];
  let x = 0;
  let y = 0;
  for (let i = 0; i < steps.length; i += 2) {
    x += steps[i];
    y += steps[i + 1];
    points.push([x / q, y / q]);
  }
  let area = 0;
  points.forEach(([x1, y1], i) => {
    const [x2, y2] = points[(i + 1) % points.length];
    area += x1 * y2 - x2 * y1;
  });
  return { points, area: Math.abs(area) / 2, vectors: points.map(([lng, lat]) => toVector(lng, lat)) };
}

export const countries = data.map(({ code, name, continent, center, q, rings }) => {
  const shapes = rings.map((ring) => decodeRing(ring, q)).sort((a, b) => b.area - a.area);
  return { code, name, continent, center, shapes, area: shapes[0]?.area ?? 0 };
});

export const countryByCode = new Map(countries.map((country) => [country.code, country]));

const silhouettes = new Map();

// The country's outline as an SVG path in a 40 by 40 box. Far-away territories are left out.
export function silhouette(code) {
  if (silhouettes.has(code)) return silhouettes.get(code);
  const country = countryByCode.get(code);
  let path = "M20 6a14 14 0 1 0 .01 0Z";
  if (country?.shapes.length) {
    const main = country.shapes[0].points[0];
    const near = country.shapes.filter(
      (shape) =>
        shape.area >= country.area * 0.02 &&
        Math.abs(shape.points[0][0] - main[0]) < 40 &&
        Math.abs(shape.points[0][1] - main[1]) < 30
    );
    const squash = Math.cos(country.center[1] * RAD);
    const all = near.flatMap((shape) => shape.points);
    const xs = all.map(([lng]) => lng * squash);
    const ys = all.map(([, lat]) => -lat);
    const [left, top] = [Math.min(...xs), Math.min(...ys)];
    const [width, height] = [Math.max(...xs) - left, Math.max(...ys) - top];
    const scale = 36 / Math.max(width, height);
    const place = ([lng, lat]) =>
      `${((lng * squash - left) * scale + (40 - width * scale) / 2).toFixed(1)} ${((-lat - top) * scale + (40 - height * scale) / 2).toFixed(1)}`;
    path = near.map((shape) => `M${shape.points.map(place).join("L")}Z`).join("");
  }
  silhouettes.set(code, path);
  return path;
}
