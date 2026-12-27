// Geometry of the model, generated from the real plan (plan.json comes from ArchiVision's own scene data).
// Plan x, y (metres) -> world x, -z. Everything is axis-aligned, so boxes are enough.
import { BufferGeometry, CanvasTexture, Float32BufferAttribute, ShapeUtils, SRGBColorSpace, Vector2 } from "three";
import plan from "./plan.json";

export const S = plan.storey, SLAB = plan.slab, LEVELS = plan.levels, HIGH = S - SLAB;
export const SIZE = [27.4, 18.6], SHEET = [64.6, 46.6], MID = [13.7, 9.3], DESK = [22.7, 2.4]; // DESK: centre of the sheet

/** Collects faces with a shade per vertex; `dark` marks the cut tops of walls, drawn solid as on a plan. */
export class Mesher {
  p = []; n = []; c = []; u = [];
  quad(a, b, c, d, n, sa = 1, sb = sa, sc = sa, sd = sa) {
    for (const [v, s] of [[a, sa], [b, sb], [c, sc], [a, sa], [c, sc], [d, sd]]) { this.p.push(...v); this.n.push(...n); this.c.push(...(Array.isArray(s) ? s : [s, s, s])); this.u.push(v[0] / SIZE[0], -v[2] / SIZE[1]); }
  }
  /** plan rectangle x0..x1, y0..y1 from height a to height b */
  box(x0, y0, x1, y1, a, b, { lo = 1, hi = 1, top = hi, skip = "" } = {}) {
    const z0 = -y0, z1 = -y1; // z0 is the south (front) face
    if (!skip.includes("s")) this.quad([x0, a, z0], [x1, a, z0], [x1, b, z0], [x0, b, z0], [0, 0, 1], lo, lo, hi, hi);
    if (!skip.includes("n")) this.quad([x1, a, z1], [x0, a, z1], [x0, b, z1], [x1, b, z1], [0, 0, -1], lo, lo, hi, hi);
    if (!skip.includes("e")) this.quad([x1, a, z0], [x1, a, z1], [x1, b, z1], [x1, b, z0], [1, 0, 0], lo, lo, hi, hi);
    if (!skip.includes("w")) this.quad([x0, a, z1], [x0, a, z0], [x0, b, z0], [x0, b, z1], [-1, 0, 0], lo, lo, hi, hi);
    if (!skip.includes("t")) this.quad([x0, b, z0], [x1, b, z0], [x1, b, z1], [x0, b, z1], [0, 1, 0], top);
    if (!skip.includes("b")) this.quad([x0, a, z1], [x1, a, z1], [x1, a, z0], [x0, a, z0], [0, -1, 0], lo * 0.9);
    return this;
  }
  /** square bar between two points [x, y, z]; lattice work is made of these */
  strut(a, b, w = 0.12, s = 1) {
    const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, h = w / 2;
    const n = unit(b.map((v, i) => v - a[i])), u = unit(cross(n, Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), v = cross(n, u);
    for (const m of [u, v, u.map((x) => -x), v.map((x) => -x)]) { const t = cross(n, m), at = (p, k) => p.map((x, i) => x + m[i] * h + t[i] * h * k); this.quad(at(a, -1), at(a, 1), at(b, 1), at(b, -1), m, s); }
    return this;
  }
  /** upright prism over a plan polygon */
  prism(poly, a, b, { top = 1, side = 1, bottom = 0.8 } = {}) {
    const n = poly.length;
    for (let i = 0; i < n; i++) { const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % n], l = Math.hypot(x1 - x0, y1 - y0); this.quad([x0, a, -y0], [x1, a, -y1], [x1, b, -y1], [x0, b, -y0], [(y1 - y0) / l, 0, (x1 - x0) / l], side); }
    for (const t of ShapeUtils.triangulateShape(poly.map((q) => new Vector2(...q)), [])) {
      const v = t.map((i) => poly[i]), at = (h) => v.map(([x, y]) => [x, h, -y]), [A, B, C] = at(b), [D, E, F] = at(a);
      for (const [q, nn, s] of [[[A, B, C], [0, 1, 0], top], [[D, F, E], [0, -1, 0], bottom]]) for (const w of q) { this.p.push(...w); this.n.push(...nn); this.c.push(s, s, s); this.u.push(w[0] / SIZE[0], -w[2] / SIZE[1]); }
    }
    return this;
  }
  geometry() {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new Float32BufferAttribute(this.n, 3));
    g.setAttribute("color", new Float32BufferAttribute(this.c, 3)); g.setAttribute("uv", new Float32BufferAttribute(this.u, 2));
    return g;
  }
}

/** Moves every edge of a right-angled polygon outwards by d. */
export function grow(poly, d) {
  const n = poly.length;
  return poly.map(([x, y], i) => {
    const a = poly[(i + n - 1) % n], b = poly[(i + 1) % n], nx = Math.sign(y - a[1]) + Math.sign(b[1] - y), ny = -(Math.sign(x - a[0]) + Math.sign(b[0] - x));
    return [x + nx * d, y + ny * d];
  });
}
export const BOUNDARY = plan.boundary;

/** Walls, glass and frames of one storey, standing on height 0. */
export function storey(walls, ink) {
  const solid = new Mesher(), frames = new Mesher(), panes = [];
  for (const [x0, y0, x1, y1, t, ...holes] of walls) {
    const out = t >= 0.3, along = x0 !== x1, len = along ? x1 - x0 : y1 - y0, pad = out ? t / 2 : 0, mid = along ? y0 : x0, start = along ? x0 : y0;
    // which side is outdoors: the footprint's centre is always inside
    const face = mid > (along ? 8 : 13) ? 1 : -1;
    const put = (m, a, b, lo, hi, d0, d1, o) => (along ? m.box(start + a, mid + d0, start + b, mid + d1, lo, hi, o) : m.box(mid + d0, start + a, mid + d1, start + b, lo, hi, o));
    const wall = (a, b, lo, hi) => put(solid, a, b, lo, hi, -t / 2, t / 2, { lo: lo ? 0.96 : 0.86, top: hi === HIGH ? ink : 0.98 });
    let at = -pad;
    for (const [win, off, w, sill, h] of [...holes].sort((a, b) => a[1] - b[1])) {
      const a = off - w / 2, b = off + w / 2; wall(at, a, 0, HIGH); at = b;
      if (sill > 0) wall(a, b, 0, sill); if (sill + h < HIGH) wall(a, b, sill + h, HIGH);
      if (!out) continue;
      const d = face * 0.03, f = 0.07, F = (p, q, lo, hi) => put(frames, p, q, lo, hi, d - 0.05, d + 0.05);
      F(a, b, sill, sill + f); F(a, b, sill + h - f, sill + h); F(a, a + f, sill, sill + h); F(b - f, b, sill, sill + h);
      const bars = Math.max(1, Math.round(w / 1.25)) - 1; for (let k = 1; k <= bars; k++) { const c = a + (w * k) / (bars + 1); F(c - f / 2, c + f / 2, sill, sill + h); }
      panes.push({ along, face, mid, a: start + a, b: start + b, lo: sill, hi: sill + h, win });
    }
    wall(at, len + pad, 0, HIGH);
  }
  return { solid, frames, panes };
}

/** Glass of a storey as one geometry; the colours are rewritten when the light changes. */
export function glass(panes) {
  const m = new Mesher();
  for (const q of panes) { const s = q.along ? { x: [q.a, q.b], y: [q.mid, q.mid] } : { x: [q.mid, q.mid], y: [q.a, q.b] }; const [x0, x1] = s.x, [y0, y1] = s.y, n = q.along ? [0, 0, -q.face] : [q.face, 0, 0]; m.quad([x0, q.lo, -y0], [x1, q.lo, -y1], [x1, q.hi, -y1], [x0, q.hi, -y0], n); }
  return m.geometry();
}

const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const texture = (c, aniso) => { const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = aniso; return t; };

/** Floor finish of an open storey: soft contact shadow along every wall, so the rooms read from above. Tinted by the storey's paint. */
export function floorMap(walls, k, aniso, stairs = plan.stairs[0]) {
  const c = canvas(SIZE[0] * k, SIZE[1] * k), g = c.getContext("2d"), X = (x) => x * k, Y = (y) => (SIZE[1] - y) * k;
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#c9d6da";
  for (const [blur, a] of [[1.5, 0.3], [0.45, 0.3]]) { g.shadowColor = `rgba(10,40,60,${a})`; g.shadowBlur = blur * k; for (const [x0, y0, x1, y1, t] of walls) g.fillRect(X(x0 - t / 2), Y(y1 + t / 2), (x1 - x0 + t) * k, (y1 - y0 + t) * k); }
  const [sx, sy, sw, sd] = stairs; g.shadowBlur = 0; g.strokeStyle = "rgba(10,40,60,.6)"; g.lineWidth = 0.06 * k; // stair treads
  for (let i = 0; i <= 14; i++) { const y = Y(sy - sd / 2 + (sd * i) / 14); g.beginPath(); g.moveTo(X(sx - sw / 2), y); g.lineTo(X(sx + sw / 2), y); g.stroke(); }
  return texture(c, aniso);
}

/** The drawing the building stands on: axes, dimensions and the title block, white on nothing so that it can be tinted. */
export function sheetMap(k, aniso, font, text) {
  const c = canvas(SHEET[0] * k, SHEET[1] * k), g = c.getContext("2d"), X = (x) => (x + SHEET[0] / 2 - DESK[0]) * k, Y = (y) => (SHEET[1] / 2 + DESK[1] - y) * k;
  const [W, D] = SIZE, line = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(X(x0), Y(y0)); g.lineTo(X(x1), Y(y1)); g.stroke(); };
  const write = (s, x, y, size, o = {}) => { g.save(); g.translate(X(x), Y(y)); g.rotate(o.turn || 0); g.font = `${o.weight || 500} ${size * k}px ${font}`; g.textAlign = o.align || "center"; g.textBaseline = "middle"; g.fillText(s, 0, 0); g.restore(); };
  g.strokeStyle = g.fillStyle = "#fff";
  // light from the ground floor / contact shadow round the base
  g.save(); g.globalAlpha = 0.55; g.shadowColor = "#fff"; g.shadowBlur = 3.2 * k; g.beginPath(); BOUNDARY.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](X(x), Y(y))); g.closePath(); g.fill(); g.restore();
  // border
  const x0 = DESK[0] - SHEET[0] / 2 + 1.1, y0 = DESK[1] - SHEET[1] / 2 + 1.1, x1 = x0 + SHEET[0] - 2.2, y1 = y0 + SHEET[1] - 2.2;
  g.lineWidth = 0.14 * k; g.strokeRect(X(x0), Y(y1), (x1 - x0) * k, (y1 - y0) * k);
  // axes with bubbles
  const xs = [0, 7.1, 12.3, 18.3, 22.1, W], ys = [0, 9, D];
  g.lineWidth = 0.05 * k; g.setLineDash([0.9 * k, 0.25 * k, 0.12 * k, 0.25 * k]); xs.forEach((x) => line(x, -8.2, x, D + 4)); ys.forEach((y) => line(-6.2, y, W + 5, y)); g.setLineDash([]);
  g.lineWidth = 0.09 * k; const bubble = (x, y, s) => { g.beginPath(); g.arc(X(x), Y(y), 0.95 * k, 0, 7); g.stroke(); write(s, x, y - 0.06, 1.05, { weight: 700 }); };
  xs.forEach((x, i) => bubble(x, -9.2, String(i + 1))); ys.forEach((y, i) => bubble(-7.2, y, "ABC"[i]));
  // dimension chains (millimetres, as on a real sheet)
  const mm = (v) => Math.round(v * 1000).toLocaleString("en-US").replace(",", " "), tick = (x, y) => line(x - 0.3, y - 0.3, x + 0.3, y + 0.3);
  line(-0.8, -4.6, W + 0.8, -4.6); xs.forEach((x) => tick(x, -4.6)); xs.slice(1).forEach((x, i) => write(mm(x - xs[i]), (x + xs[i]) / 2, -3.85, 0.95));
  line(-0.8, -6.6, W + 0.8, -6.6); [0, W].forEach((x) => tick(x, -6.6)); write(mm(W), W / 2, -5.85, 0.95, { weight: 700 });
  line(-3.6, -0.8, -3.6, D + 0.8); ys.forEach((y) => tick(-3.6, y)); ys.slice(1).forEach((y, i) => write(mm(y - ys[i]), -4.35, (y + ys[i]) / 2, 0.95, { turn: -Math.PI / 2 }));
  // title block, bottom right like on every working drawing
  const bw = 11.4, bh = 10.4, bx = x1 - bw, by = y0, words = text.name.split(" "); g.lineWidth = 0.14 * k; g.strokeRect(X(bx), Y(by + bh), bw * k, bh * k); g.lineWidth = 0.06 * k;
  line(bx, by + 4.6, x1, by + 4.6); line(bx, by + 2.3, x1, by + 2.3); line(bx + bw / 2, by, bx + bw / 2, by + 2.3);
  g.font = `700 ${10 * k}px ${font}`; const size = Math.min(2.1, ...words.map((w) => ((bw - 1.4) * k * 10) / g.measureText(w).width)); words.forEach((w, i) => write(w, bx + 0.7, by + 8.7 - i * 2.35, size, { align: "left", weight: 700 }));
  g.font = `500 ${10 * k}px ${font}`; write(text.sheet, bx + 0.7, by + 3.4, Math.min(0.95, ((bw - 1.4) * k * 10) / g.measureText(text.sheet).width), { align: "left" }); write("M 1:100", bx + bw / 4, by + 1.1, 0.95); write(text.year, bx + bw * 0.75, by + 1.1, 0.95);
  return texture(c, aniso);
}

/** Letters of the rooftop sign. */
export function signMap(word, font, aniso) {
  const c = canvas(1024, 160), g = c.getContext("2d"); let px = 150; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = "#fff";
  do { g.font = `800 ${px}px ${font}`; px -= 4; } while (g.measureText(word).width > 1000);
  const m = g.measureText(word); g.fillText(word, 512, 80 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); return texture(c, aniso);
}
export { plan };
