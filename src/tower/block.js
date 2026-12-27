// The security block next to the tower: five storeys of a monitoring centre behind dark glass, reached over a glass bridge.
// Its plan is drawn here by hand: an open room with desks and a wall of screens, a lift, a server room and a meeting room.
import { grow, Mesher, SLAB } from "./build.js";

const W = 16.4, D = 11.2, IN = 7.3; // size on the plan and the depth of the open room, metres
/** plan position of the south-west corner; the bridge comes over from the tower to the roof terrace, where the hero can see it */
export const BLOCK = { at: [31.5, -8], size: [W, D], levels: 5, outline: [[0, 0], [W, 0], [W, D], [0, D]], lift: [8, 9.1, 2.6, 2.6] };

const row = (n, w, length) => Array.from({ length: n }, (_, i) => { const gap = (length - n * w) / (n + 1); return [1, gap + w / 2 + i * (w + gap), w, 0.62, 2.3]; });
export const walls = [
  [0.15, 0.15, W - 0.15, 0.15, 0.3, ...row(5, 2.75, W - 0.3)], [0.15, D - 0.15, W - 0.15, D - 0.15, 0.3, ...row(5, 2.75, W - 0.3)],
  [0.15, 0.15, 0.15, D - 0.15, 0.3, ...row(3, 3, D - 0.3)], [W - 0.15, 0.15, W - 0.15, D - 0.15, 0.3, ...row(3, 3, D - 0.3)],
  [0.3, IN, W - 0.3, IN, 0.15, [0, 2.9, 1.1, 0, 2.2], [0, 7.7, 1.3, 0, 2.2], [0, 12.6, 1.1, 0, 2.2]], [5.8, IN, 5.8, D - 0.3, 0.15], [10.2, IN, 10.2, D - 0.3, 0.15],
];

/** Desks, racks and the glowing faces of their screens for one storey. */
export function interior() {
  const things = new Mesher(), glow = new Mesher(), face = (x0, x1, y, a, b, c) => glow.quad([x0, a, -y], [x1, a, -y], [x1, b, -y], [x0, b, -y], [0, 0, 1], c);
  const blue = [0.42, 0.86, 1], green = [0.45, 0.95, 0.7], amber = [1, 0.72, 0.25];
  for (const y of [1.9, 4.5]) for (let i = 0; i < 4; i++) {
    const x = 1.5 + i * 3.6; things.box(x, y, x + 2.6, y + 0.85, 0.66, 0.74).box(x + 0.1, y + 0.1, x + 0.18, y + 0.75, 0, 0.66).box(x + 2.42, y + 0.1, x + 2.5, y + 0.75, 0, 0.66).box(x + 1, y - 0.75, x + 1.55, y - 0.2, 0.42, 0.5).box(x + 1, y - 0.8, x + 1.55, y - 0.72, 0.42, 1.02);
    for (const k of [0.18, 1.36]) { things.box(x + k, y + 0.5, x + k + 1.06, y + 0.56, 0.86, 1.5); face(x + k + 0.05, x + k + 1.01, y + 0.49, 0.9, 1.46, (i + (k > 1)) % 4 === 2 ? amber : blue); }
  }
  for (const [x0, x1] of [[3.9, 6.9], [8.6, 11.7]]) { things.box(x0 - 0.08, IN - 0.2, x1 + 0.08, IN - 0.08, 1.05, 2.75); face(x0, x1, IN - 0.21, 1.12, 2.68, blue); } // the wall of screens
  for (let i = 0; i < 4; i++) { const x = 11 + i * 1.18; things.box(x, 8.7, x + 0.86, 9.9, 0, 2.15, { lo: 0.3, hi: 0.34 }); for (let k = 0; k < 5; k++) face(x + 0.1, x + 0.76, 8.69, 0.35 + k * 0.36, 0.45 + k * 0.36, (i + k) % 3 ? green : amber); }
  things.box(1.7, 8.7, 4.3, 10, 0.66, 0.74); things.box(2.8, 9.2, 3.2, 9.5, 0, 0.66); // meeting table
  return { things: things.geometry(), glow: glow.geometry() };
}

/** Parapet and machines of the roof; [solid, dark] geometry. */
export function top() {
  const r = new Mesher(), dark = new Mesher(), rim = grow(BLOCK.outline, 0.16); r.prism(rim, -SLAB, 0.02);
  const [[x0, y0], , [x1, y1]] = rim; r.box(x0, y0, x1, y0 + 0.14, -SLAB, 0.75).box(x0, y1 - 0.14, x1, y1, -SLAB, 0.75).box(x0, y0, x0 + 0.14, 8.4, -SLAB, 0.75).box(x0, 8.4, x0 + 0.14, y1, -SLAB, 0).box(x1 - 0.14, y0, x1, y1, -SLAB, 0.75);
  r.box(x0, 8.4, 2.5, 11, 0, 2.95).box(x0, 8.25, 2.65, 11.15, 2.95, 3.12); dark.box(1, 8.36, 2.1, 8.4, 0.02, 2.2); // landing of the bridge
  for (const x of [4.2, 6.9, 9.6]) { r.box(x, 7.4, x + 2, 9.6, 0, 1.15); dark.box(x + 0.22, 7.62, x + 1.78, 9.38, 1.15, 1.19); } // coolers of the server room
  r.box(13.1, 8, 13.5, 8.4, 0, 2.1); r.strut([15.2, 0, -9.8], [15.2, 7.4, -9.8], 0.16).strut([14.5, 5.2, -9.8], [15.9, 5.2, -9.8], 0.09).strut([14.7, 6.2, -9.8], [15.7, 6.2, -9.8], 0.09);
  return [r.geometry(), dark.geometry()];
}

/** The bridge: floor, roof and frames in one geometry, glass in the other. Runs from the tower's east wall (x = from) to the block. */
export function bridge(from) {
  const b = new Mesher(), g = new Mesher(), to = BLOCK.at[0], [a, c] = [0.5, 2.9], h = 2.7; b.box(from, a, to, c, -SLAB, 0).box(from, a - 0.08, to, c + 0.08, h, h + 0.2);
  for (let i = 0; i <= 3; i++) { const x = from + ((to - from) * i) / 3; for (const y of [a, c]) b.box(x - 0.05, y - 0.05, x + 0.05, y + 0.05, 0, h); }
  g.box(from, a, to, a + 0.03, 0, h, { skip: "tb" }).box(from, c - 0.03, to, c, 0, h, { skip: "tb" }); return [b.geometry(), g.geometry()];
}
