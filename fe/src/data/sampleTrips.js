// A made-up traveller, shown on the landing page.
export const SAMPLE_TRIPS = [
  ["IN", 2018, "stay"],
  ["LK", 2018],
  ["AE", 2019],
  ["GB", 2019],
  ["IT", 2019],
  ["TH", 2020],
  ["EG", 2021],
  ["TR", 2022],
  ["MA", 2022],
  ["KE", 2023],
  ["ZA", 2023],
  ["JP", 2024],
  ["VN", 2024],
  ["ID", 2024],
  ["AU", 2025],
  ["US", 2025],
  ["MX", 2025],
  ["PE", 2026],
  ["BR", 2026],
].map(([code, year, type = "trip"]) => ({ code, year, type }));

const AIRPORTS = {
  DEL: [77.1, 28.57],
  CMB: [79.88, 7.18],
  LHR: [-0.46, 51.47],
  FCO: [12.25, 41.8],
  BKK: [100.75, 13.69],
  CAI: [31.41, 30.12],
  NBO: [36.93, -1.32],
  HND: [139.78, 35.55],
  SYD: [151.18, -33.95],
  LAX: [-118.41, 33.94],
  LIM: [-77.11, -12.02],
};

export const SAMPLE_FLIGHTS = [
  ["DEL", "CMB", 2018],
  ["DEL", "LHR", 2019],
  ["LHR", "FCO", 2019],
  ["DEL", "BKK", 2020],
  ["DEL", "CAI", 2021],
  ["DEL", "NBO", 2023],
  ["DEL", "HND", 2024],
  ["DEL", "SYD", 2025],
  ["LHR", "LAX", 2025],
  ["LAX", "LIM", 2026],
].map(([from, to, year]) => ({ year, route: [from, to].map((code) => ({ code, lng: AIRPORTS[code][0], lat: AIRPORTS[code][1] })) }));
