// New Year on the building site: snow like in a glass globe (it swirls when something moves and then settles),
// strings of lights along the storeys and a fir tree at the entrance.
import { BufferGeometry, CanvasTexture, Color, ConeGeometry, Float32BufferAttribute, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Points, PointsMaterial, CylinderGeometry } from "three";
import { BLOCK } from "./block.js";
import { BOUNDARY, grow, LEVELS } from "./build.js";

const COLORS = ["#ff5a4d", "#ffc247", "#4fd08a", "#5fb4ff", "#ffffff"].map((c) => new Color(c));

export function createSeason({ world, floors, roof, cap, small }) {
  // ---- snow ----
  const N = small ? 260 : 520, at = new Float32Array(N * 3).fill(-50), fall = new Float32Array(N), sway = new Float32Array(N), g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(at, 3)); const pos = g.getAttribute("position");
  const c = document.createElement("canvas"); c.width = c.height = 32; const x = c.getContext("2d"), r = x.createRadialGradient(16, 16, 0, 16, 16, 15); r.addColorStop(0, "#fff"); r.addColorStop(0.55, "rgba(255,255,255,.9)"); r.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = r; x.fillRect(0, 0, 32, 32);
  const snow = new Points(g, new PointsMaterial({ map: new CanvasTexture(c), size: small ? 1.15 : 0.95, transparent: true, depthWrite: false })); snow.frustumCulled = false; snow.renderOrder = 5; world.add(snow); let stir = 0, wind = 0;
  // ---- lights on the edge of every storey ----
  const M = new Matrix4(), bulb = new IcosahedronGeometry(small ? 0.2 : 0.17, 0), strings = [];
  const string = (parent, y, outline = BOUNDARY) => { const p = [], rim = grow(outline, 0.34); rim.forEach(([x0, y0], i) => { const [x1, y1] = rim[(i + 1) % rim.length], n = Math.round(Math.hypot(x1 - x0, y1 - y0) / (small ? 1.9 : 1.35)); for (let k = 0; k < n; k++) p.push([x0 + ((x1 - x0) * k) / n, y - 0.42 * Math.sin((Math.PI * (k % 4)) / 4), -(y0 + ((y1 - y0) * k) / n)]); }); const m = new InstancedMesh(bulb, new MeshBasicMaterial(), p.length); p.forEach((q, i) => { m.setMatrixAt(i, M.makeTranslation(...q)); m.setColorAt(i, COLORS[i % 5]); }); parent.add(m); strings.push(m); };
  for (let i = 1; i < LEVELS; i += 2) string(floors[i].g, -0.1); string(roof, 0.95); string(cap, 0.85, BLOCK.outline);
  // ---- the tree ----
  const tree = new Group(), green = new MeshLambertMaterial({ color: "#1f7f58" }), part = (geo, mat, y) => { const m = new Mesh(geo, mat); m.position.y = y; m.castShadow = m.receiveShadow = true; tree.add(m); };
  part(new CylinderGeometry(0.22, 0.28, 0.9, 7), new MeshLambertMaterial({ color: "#8a5a35" }), 0.3); [[2, 2.6, 1.9], [1.6, 2.3, 3.2], [1.15, 2, 4.4]].forEach(([w, h, y]) => part(new ConeGeometry(w, h, 14), green, y));
  const star = new Mesh(new IcosahedronGeometry(0.38, 0), new MeshBasicMaterial({ color: "#ffd35c" })); star.position.y = 5.7; tree.add(star);
  const balls = new InstancedMesh(new IcosahedronGeometry(0.17, 1), new MeshBasicMaterial(), 42); for (let i = 0; i < 42; i++) { const t = i / 42, y = 0.95 + t * 4.1, w = 1.95 * (1 - t) + 0.22, a = i * 2.4; balls.setMatrixAt(i, M.makeTranslation(Math.cos(a) * w, y, Math.sin(a) * w)); balls.setColorAt(i, COLORS[i % 5]); } tree.add(balls); strings.push(balls); tree.position.set(8.6, -0.28, 6.2); world.add(tree);
  let beat = 0; const col = new Color();
  return {
    group: [snow, tree, ...strings], tree,
    /** shake the globe */
    stir(v) { stir = Math.min(1.6, stir + v); },
    /** one step; true while something is still moving */
    update(dt, night, still) {
      if (still) { strings.forEach((m) => m.instanceColor && paint(m, night, 0)); return false; }
      stir = Math.max(0, stir - dt); wind += (Math.min(1, stir) * 5 - wind) * Math.min(1, dt * 2); let up = 0;
      for (let i = 0; i < N; i++) {
        const k = i * 3; if (at[k + 1] < -0.2) { if (stir > 0 && Math.random() < dt * 1.5) { at[k] = -10 + Math.random() * 54; at[k + 1] = 40 + Math.random() * 10; at[k + 2] = 18 - Math.random() * 46; fall[i] = 6 + Math.random() * 5; sway[i] = Math.random() * 7; } else { at[k + 1] = -50; continue; } }
        up++; sway[i] += dt * 2; at[k] += (Math.sin(sway[i]) * 1.1 + wind) * dt; at[k + 1] -= fall[i] * dt; at[k + 2] += Math.cos(sway[i] * 0.8) * 0.9 * dt;
      }
      pos.needsUpdate = true; pos.array.set(at); if ((beat += dt) > 0.28) { beat = 0; strings.forEach((m) => paint(m, night, 1)); }
      return up > 0 || stir > 0;
    },
    glow(night) { strings.forEach((m) => paint(m, night, 0)); },
  };
  function paint(m, night, play) { for (let i = 0; i < m.count; i++) m.setColorAt(i, col.copy(COLORS[i % 5]).multiplyScalar((0.72 + night * 0.28) * (play && Math.random() < 0.3 ? 0.35 : 1))); m.instanceColor.needsUpdate = true; }
}
