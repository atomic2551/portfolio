// The tower crane behind the building. It carries the letters "AI": it lifts, the architect decides where.
import { CanvasTexture, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, SRGBColorSpace } from "three";
import { Mesher } from "./build.js";

/** plan position of the mast, height of the jib, reach */
export const AT = [23, 22.2], JIB = 38.5, REACH = 31.5;

function plate(font) {
  const c = document.createElement("canvas"); c.width = 384; c.height = 192; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 384, 192); g.fillStyle = "#0b2530"; g.font = `800 176px ${font}`; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillText("AI", 192, 158);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
}

export function createCrane(font) {
  const yellow = new MeshLambertMaterial({ color: "#ffb030", vertexColors: true, emissive: "#ff9a1f", emissiveIntensity: 0 }), dark = new MeshLambertMaterial({ color: "#16323d", vertexColors: true }), white = new MeshLambertMaterial({ color: "#ffffff", vertexColors: true }), red = new MeshBasicMaterial({ color: "#ff4a3a" });
  const mesh = (m, mat) => { const o = new Mesh(m.geometry(), mat); o.castShadow = o.receiveShadow = true; return o; };
  const crane = new Group(), top = new Group(), hang = new Group(); crane.position.set(AT[0], 0, -AT[1]);
  // mast: four posts and a zigzag on every side
  const mast = new Mesher(), h = 0.85, step = 2.15; mast.box(-1.7, -1.7, 1.7, 1.7, -0.3, 0.5);
  for (const [x, z] of [[-h, -h], [h, -h], [h, h], [-h, h]]) mast.strut([x, 0.4, z], [x, JIB - 0.6, z], 0.2);
  for (let y = 0.5, i = 0; y < JIB - 2.4; y += step, i++) { const a = i % 2 ? -h : h, b = -a; for (const z of [-h, h]) mast.strut([a, y, z], [b, y + step, z], 0.11); for (const x of [-h, h]) mast.strut([x, y, a], [x, y + step, b], 0.11); }
  const post = mesh(mast, yellow); crane.add(post);
  // everything that turns
  const j = new Mesher(), w = 0.7, tall = 1.5; j.box(-1.2, -1.2, 1.2, 1.2, -0.7, 0);
  for (const z of [-w, w]) { j.strut([-10.2, 0.05, z], [REACH, 0.05, z], 0.17); j.strut([z, 0, z], [0, 6.6, 0], 0.18); j.strut([-z, 0, z], [0, 6.6, 0], 0.18); }
  j.strut([1, tall, 0], [REACH - 1.6, tall, 0], 0.17).strut([REACH - 1.6, tall, 0], [REACH, 0.05, 0], 0.13).strut([0, 6.5, 0], [19.5, tall, 0], 0.08).strut([0, 6.5, 0], [-9.6, 0.1, -w], 0.08).strut([0, 6.5, 0], [-9.6, 0.1, w], 0.08);
  for (let x = 1; x < REACH - 1.7; x += 1.75) for (const z of [-w, w]) j.strut([x, 0.05, z], [Math.min(x + 0.87, REACH - 1.6), tall, 0], 0.08).strut([Math.min(x + 0.87, REACH - 1.6), tall, 0], [Math.min(x + 1.75, REACH), 0.05, z], 0.08);
  for (let x = -10; x < REACH; x += 1.75) j.strut([x, 0.05, -w], [x, 0.05, w], 0.09);
  top.add(mesh(j, yellow), mesh(new Mesher().box(-10.4, -1, -7.4, 1, -2.1, 0.5), dark), mesh(new Mesher().box(1, 0.95, 2.9, 2.5, -2.3, -0.1).box(0.95, 0.9, 2.95, 2.55, -2.42, -2.3), white), mesh(new Mesher().box(2.88, 1.1, 2.96, 2.35, -1.5, -0.4).box(1.2, 0.9, 2.7, 0.96, -1.5, -0.4), dark));
  const name = new MeshBasicMaterial({ map: plate(font) }); for (const s of [1, -1]) { const p = new Mesh(new PlaneGeometry(6.4, 3.2), name); p.position.set(-5, 2.3, s * 0.13); if (s < 0) p.rotation.y = Math.PI; top.add(p); }
  top.add(mesh(new Mesher().box(-8.35, -0.12, -1.65, 0.12, 0.55, 4.05), yellow));
  for (const [x, y] of [[0, 6.9], [REACH + 0.1, 0.4], [-10.4, 0.8]]) { const b = new Mesh(new IcosahedronGeometry(0.28, 1), red); b.position.set(x, y, 0); top.add(b); }
  // trolley, rope and hook
  const rope = mesh(new Mesher().strut([-0.35, 0, 0], [-0.35, -1, 0], 0.07).strut([0.35, 0, 0], [0.35, -1, 0], 0.07), dark), hook = mesh(new Mesher().box(-0.55, -0.3, 0.55, 0.3, -0.9, 0).strut([0, -0.9, 0], [0, -1.6, 0], 0.2).strut([0, -1.6, 0], [0.45, -1.35, 0], 0.2), yellow), car = mesh(new Mesher().box(-0.9, -0.85, 0.9, 0.85, -0.25, 0.02), dark);
  rope.castShadow = false; hang.add(rope, hook); top.add(car, hang); top.position.y = JIB; crane.add(top);
  return {
    group: crane, red, yellow, name,
    /** angle of the jib, distance of the trolley, height of the hook above the ground, sway, how far the crane itself is up (0..1) */
    set(a, r, y, sway, up) {
      crane.visible = up > 0.01; post.scale.y = Math.max(0.01, up); top.position.y = JIB * up; top.rotation.y = a; top.scale.setScalar(Math.max(0.01, Math.min(1, up * 1.4 - 0.4)));
      car.position.x = hang.position.x = r; hang.rotation.x = sway; const l = Math.max(1, JIB - y); rope.scale.y = l; hook.position.y = -l;
    },
  };
}
