import { countries, countryByCode, toVector } from "@/utils/countries";

const RAD = Math.PI / 180;
const HOME = { lng: 60, lat: 20, zoom: 1 };
const FLAT = { lng: 8, lat: 14, width: 350, height: 150 }; // The flat map's middle and size in degrees
const CLOSE = 1.6; // Zoom when a country is selected
export const MAX_ZOOM = CLOSE ** 4;
const SPIN = 12; // Degrees a second
const COLORS = { sea: "#EEEEEE", land: "#C9C9C9", ink: "#111111", trip: "#D6000E", tripSide: "#8F0009", stay: "#1A365D", staySide: "#0F2340" };
const PIN_AREA = 1.5; // Countries smaller than this (in square degrees) are drawn as pins.

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/** The same longitude, within half a turn of the flat map's middle. */
const wrap = (lng) => ((((lng - FLAT.lng + 180) % 360) + 360) % 360) - 180 + FLAT.lng;

/** Where the flat map is centred: in the middle when zoomed out, and never off the map. */
function flatCenter({ lng, lat, zoom }) {
  const reach = clamp((zoom - 1) / (CLOSE - 1), 0, 1) / 2;
  return {
    lng: clamp(lng, FLAT.lng - FLAT.width * reach, FLAT.lng + FLAT.width * reach),
    lat: clamp(lat, FLAT.lat - FLAT.height * reach, FLAT.lat + FLAT.height * reach),
  };
}

/** Draws the globe (or flat map) on a canvas and eases it between states. */
export class GlobeRenderer {
  constructor(canvas, lng = HOME.lng) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");
    this.motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    this.view = { ...HOME, lng, flat: 0, shift: 0 };
    this.target = { ...this.view };
    this.zoom = 1; // The zoom to go back to when no country is selected
    this.rise = new Map(); // country code -> how far it is raised
    this.hits = [];
    this.state = { visited: new Map(), selected: null, flights: [], inset: 0, spin: false };
    this.held = false; // Being dragged
    this.onScreen = true;
  }

  update(state) {
    const wasFlat = this.state.flat;
    this.state = { ...this.state, ...state };
    if (this.state.flat && !wasFlat) {
      this.view.lng = wrap(this.view.lng);
      this.target.lng = wrap(this.target.lng);
    } else if (wasFlat && !this.state.flat) this.target.lat = clamp(this.target.lat, -75, 75);
    this.target.flat = this.state.flat ? 1 : 0;
    this.fitInset();
    this.start();
  }

  /** Moves the globe aside for a panel on its right, when there is room. */
  fitInset() {
    this.target.shift = this.width >= 760 ? this.state.inset / 2 : 0;
  }

  resize() {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    this.canvas.width = Math.round(this.width * ratio);
    this.canvas.height = Math.round(this.height * ratio);
    this.ratio = ratio;
    this.fitInset();
    // Resizing clears the canvas. Draw at once, so it doesn't flicker.
    if (this.width && this.height) this.draw();
    this.start();
  }

  flyTo(code) {
    const country = countryByCode.get(code);
    if (!country) return;
    const [lng, lat] = country.center;
    // Take the short way round the globe. The flat map has edges, so go straight there.
    const turn = this.state.flat ? lng - this.view.lng : ((((lng - this.view.lng) % 360) + 540) % 360) - 180;
    Object.assign(this.target, { lng: this.view.lng + turn, lat: clamp(lat, -60, 60) });
    this.setZoom(Math.max(CLOSE, this.zoom));
  }

  /** Undoes the zooming in done by flyTo. */
  flyBack() {
    if (this.zoom === 1) this.target.lat = clamp(this.view.lat, -25, 35);
    this.setZoom(this.zoom);
  }

  setZoom(zoom) {
    this.target.zoom = zoom;
    this.state.onZoom?.(zoom);
    this.start();
  }

  /** Zooms in on the middle of the map. */
  zoomBy(factor) {
    if (this.state.flat) Object.assign(this.target, flatCenter(this.target));
    const zoom = this.target.zoom * factor;
    // Rounding errors shouldn't leave it just short of either end.
    this.zoom = zoom < 1.001 ? 1 : zoom > MAX_ZOOM - 0.001 ? MAX_ZOOM : zoom;
    this.setZoom(this.zoom);
  }

  /** Zooms straight away, as when pinching. The flat map keeps the place at x, y where it is. */
  zoomAt(factor, x, y) {
    const { target } = this;
    const before = target.zoom;
    this.zoomBy(factor);
    if (this.state.flat) {
      const moved = (1 / before - 1 / target.zoom) / this.flatScale(target);
      target.lng += (x - (this.width / 2 - target.shift)) * moved;
      target.lat -= ((y - this.height / 2) * moved) / 1.1;
    }
    const { lng, lat, zoom } = target;
    Object.assign(this.view, { lng, lat, zoom });
  }

  /** Moves the map by this many pixels straight away, as when dragging. */
  pan(dx, dy) {
    const { view, target } = this;
    if (this.state.flat) {
      const scale = this.flatScale(view) * view.zoom;
      const { lng, lat } = flatCenter(view);
      Object.assign(view, flatCenter({ lng: lng - dx / scale, lat: lat + dy / scale / 1.1, zoom: view.zoom }));
    } else {
      view.lng -= (dx * 0.25) / view.zoom;
      view.lat = clamp(view.lat + (dy * 0.25) / view.zoom, -75, 75);
    }
    target.lng = view.lng;
    target.lat = view.lat;
    this.start();
  }

  /** Pixels per degree on the flat map before zooming. */
  flatScale({ shift }) {
    return Math.min((this.width - shift * 2) / FLAT.width, this.height / 165);
  }

  start() {
    if (!this.frame) this.frame = requestAnimationFrame((now) => this.step(now));
  }

  step(now) {
    this.frame = null;
    if (!this.width || !this.height) return;
    let moving = false;
    if (this.state.spin && this.onScreen && !this.held && !this.motion.matches) {
      // Turns eastwards, like the Earth.
      this.view.lng -= (SPIN * Math.min(50, now - (this.lastTurn ?? now))) / 1000;
      this.target.lng = this.view.lng;
      this.lastTurn = now;
      this.state.onSpin?.(this.view.lng);
      moving = true;
    } else this.lastTurn = null;
    const ease = (from, to, speed, close) => {
      if (this.motion.matches || Math.abs(to - from) < close) return to;
      moving = true;
      return from + (to - from) * speed;
    };
    for (const key of ["lng", "lat", "zoom", "flat", "shift"]) {
      this.view[key] = ease(this.view[key], this.target[key], 0.12, 0.002);
    }
    const { visited, selected } = this.state;
    for (const code of new Set([...this.rise.keys(), ...visited.keys()])) {
      const goal = visited.has(code) ? (code === selected ? 2 : 1) : 0;
      const height = ease(this.rise.get(code) ?? 0, goal, 0.14, 0.01);
      if (height > 0) this.rise.set(code, height);
      else this.rise.delete(code);
    }
    this.draw();
    if (moving) this.start();
  }

  destroy() {
    cancelAnimationFrame(this.frame);
  }

  /** Builds this frame's projection: (unit vector, [lng, lat], height) -> [x, y, hidden]. */
  projection() {
    const { width, height, view } = this;
    const { flat } = view;
    const usable = width - view.shift * 2;
    const cx = usable / 2;
    const cy = height / 2;
    const grown = 1 + (view.zoom - 1) * (1 - flat);
    const radius = Math.min(usable, height) * 0.45 * grown;
    const steady = Math.min(1, CLOSE / grown); // Keeps raised countries from towering when zoomed in
    const [sinLng, cosLng] = [Math.sin(view.lng * RAD), Math.cos(view.lng * RAD)];
    const [sinLat, cosLat] = [Math.sin(view.lat * RAD), Math.cos(view.lat * RAD)];
    const flatScale = this.flatScale(view) * view.zoom;
    const { lng: flatLng, lat: flatLat } = flatCenter(view);

    const project = (vector, point, height) => {
      const lift = height * steady;
      const depth = vector[0] * sinLng + vector[2] * cosLng;
      let x = vector[0] * cosLng - vector[2] * sinLng;
      let y = vector[1] * cosLat - depth * sinLat;
      const behind = vector[1] * sinLat + depth * cosLat < 0;
      if (behind) {
        // Pin hidden points to the edge so shapes crossing the horizon close neatly.
        const size = Math.hypot(x, y) || 1;
        x /= size;
        y /= size;
      }
      let px = cx + x * radius * (1 + lift);
      let py = cy - y * radius * (1 + lift);
      if (flat > 0) {
        px += (cx + (point[0] - flatLng) * flatScale - px) * flat;
        py += (cy - (point[1] - flatLat) * flatScale * 1.1 - lift * radius * 0.5 - py) * flat;
      }
      return [px, py, behind && flat < 0.5];
    };
    return { project, cx, cy, radius };
  }

  draw() {
    const { context: c, view, ratio } = this;
    const { visited, selected, flights } = this.state;
    const { project, cx, cy, radius } = this.projection();
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, this.width, this.height);
    c.lineJoin = "round";

    if (view.flat < 1) {
      c.globalAlpha = 1 - view.flat;
      c.beginPath();
      c.arc(cx, cy, radius, 0, Math.PI * 2);
      c.fillStyle = COLORS.sea;
      c.fill();
      c.globalAlpha = 1;
    }

    // `edge` leaves out the parts that run along the horizon, so the globe's rim stays even.
    const outline = (country, lift) => {
      const path = new Path2D();
      const edge = new Path2D();
      let visible = false;
      for (const shape of country.shapes) {
        const points = shape.vectors.map((vector, i) => project(vector, shape.points[i], lift));
        if (points.every((point) => point[2])) continue;
        visible = true;
        points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
        path.closePath();
        points.forEach((point, i) => {
          const next = points[(i + 1) % points.length];
          if (point[2] && next[2]) return;
          if (i === 0 || (points[i - 1][2] && point[2])) edge.moveTo(point[0], point[1]);
          edge.lineTo(next[0], next[1]);
        });
      }
      return visible ? { path, edge } : null;
    };

    c.lineWidth = 0.7;
    c.strokeStyle = "#FFFFFF";
    c.fillStyle = COLORS.land;
    for (const country of countries) {
      if (this.rise.has(country.code) || (country.code === "AQ" && view.flat > 0.4)) continue;
      const shape = outline(country, 0);
      if (shape) {
        c.fill(shape.path);
        c.stroke(shape.edge);
      }
    }

    this.hits = [];
    const raised = [...this.rise].sort((a, b) => a[1] - b[1]);
    const isPin = ([code]) => countryByCode.get(code).area < PIN_AREA;
    for (const entry of [...raised.filter((e) => !isPin(e)), ...raised.filter(isPin)]) {
      const [code, height] = entry;
      const country = countryByCode.get(code);
      const stay = visited.get(code) === "stay";
      const face = stay ? COLORS.stay : COLORS.trip;
      if (isPin(entry)) this.drawPin(project, country, height, face, code === selected);
      else {
        const lift = 0.018 * height;
        c.fillStyle = stay ? COLORS.staySide : COLORS.tripSide;
        for (let i = 0; i < 6; i++) {
          const side = outline(country, (lift * i) / 6);
          if (side) c.fill(side.path);
        }
        const top = outline(country, lift);
        if (!top) continue;
        c.fillStyle = face;
        c.fill(top.path);
        c.lineWidth = code === selected ? 2.5 : 0.8;
        c.strokeStyle = code === selected ? (stay ? COLORS.trip : COLORS.ink) : "#FFFFFF";
        c.stroke(top.edge);
        this.hits.push([code, top.path]);
      }
    }
    if (flights.length) this.drawFlights(project, flights);
  }

  drawPin(project, country, height, face, selected) {
    const { context: c } = this;
    const vector = toVector(...country.center);
    const foot = project(vector, country.center, 0);
    const head = project(vector, country.center, 0.06 * Math.min(1.4, height));
    if (foot[2]) return;
    c.strokeStyle = COLORS.ink;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(foot[0], foot[1]);
    c.lineTo(head[0], head[1]);
    c.stroke();
    c.fillStyle = face;
    c.beginPath();
    c.arc(head[0], head[1], selected ? 8 : 5.5, 0, Math.PI * 2);
    c.fill();
    if (selected) c.stroke();
    const hit = new Path2D();
    hit.arc(head[0], head[1], 14, 0, Math.PI * 2);
    this.hits.push([country.code, hit]);
  }

  drawFlights(project, flights) {
    const { context: c } = this;
    const dots = new Map();
    c.lineWidth = 1.2;
    c.strokeStyle = "rgba(17,17,17,.75)";
    for (const [from, to] of flights) {
      const [a, b] = [toVector(from.lng, from.lat), toVector(to.lng, to.lat)];
      const angle = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1));
      dots.set(from.code, [a, from]).set(to.code, [b, to]);
      if (angle < 1e-4 || Math.PI - angle < 1e-4) continue;
      c.beginPath();
      let last = null;
      for (let i = 0; i <= 32; i++) {
        const t = i / 32;
        const [ka, kb] = [Math.sin((1 - t) * angle) / Math.sin(angle), Math.sin(t * angle) / Math.sin(angle)];
        const vector = a.map((value, j) => value * ka + b[j] * kb);
        const point = [Math.atan2(vector[0], vector[2]) / RAD, Math.asin(clamp(vector[1], -1, 1)) / RAD];
        const [x, y, hidden] = project(vector, point, 0.03 + Math.sin(Math.PI * t) * Math.min(0.28, angle * 0.3));
        // Lift the pen behind the globe, and where a flat route wraps round the date line.
        const wraps = last && Math.abs(point[0] - last) > 180 && this.view.flat > 0.5;
        if (hidden) last = null;
        else {
          if (last === null || wraps) c.moveTo(x, y);
          else c.lineTo(x, y);
          last = point[0];
        }
      }
      c.stroke();
    }
    c.fillStyle = COLORS.ink;
    for (const [vector, airport] of dots.values()) {
      const [x, y, hidden] = project(vector, [airport.lng, airport.lat], 0.03);
      if (hidden) continue;
      c.beginPath();
      c.arc(x, y, 2.4, 0, Math.PI * 2);
      c.fill();
    }
  }

  countryAt(x, y) {
    const hit = this.hits.findLast(([, path]) => this.context.isPointInPath(path, x * this.ratio, y * this.ratio));
    return hit?.[0] ?? null;
  }
}
