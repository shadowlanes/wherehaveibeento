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

const circle = (x, y, r) => `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

// The country's outline as an SVG path in a 40 by 40 box. Far-away territories are left out.
// Island chains such as the Maldives would shrink to specks, so their islands become dots.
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
    const longest = Math.max(width, height);
    const land = near.reduce((sum, shape) => sum + shape.area, 0) * squash;
    const specks = land * (36 / longest) ** 2 < 15; // Out of 1600
    const scale = (specks ? 34 : 36) / longest; // Leaves room for the dots at the edges
    const place = ([lng, lat]) => [
      (lng * squash - left) * scale + (40 - width * scale) / 2,
      (-lat - top) * scale + (40 - height * scale) / 2,
    ];
    const draw = (shape) => {
      const points = shape.points.map(place);
      if (specks) {
        const [xRange, yRange] = [0, 1].map((axis) => [Math.min, Math.max].map((limit) => limit(...points.map((point) => point[axis]))));
        const r = Number((1.5 + 1.3 * Math.sqrt(shape.area / country.area)).toFixed(1));
        if (Math.max(xRange[1] - xRange[0], yRange[1] - yRange[0]) < 2 * r) return circle((xRange[0] + xRange[1]) / 2, (yRange[0] + yRange[1]) / 2, r);
      }
      return `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;
    };
    path = near.map(draw).join("");
  }
  silhouettes.set(code, path);
  return path;
}
