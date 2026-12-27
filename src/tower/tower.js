// The hero: ArchiVision's real 8-storey plan as an architectural model, with the security block next to it. Every storey is a drawer with one project in it.
// The same model plays two parts: the hero, and the story of how a project gets built, which follows the scroll.
// Nothing is drawn while nothing moves, so the page costs no battery once the model stands still.
import {
  Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, DynamicDrawUsage, Group, HemisphereLight, IcosahedronGeometry, InstancedMesh, LineBasicMaterial, LineSegments, BufferGeometry, Float32BufferAttribute,
  Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, PointLight, Raycaster, Scene, SRGBColorSpace, TextureLoader, Vector2, Vector3, WebGLRenderer,
} from "three";
import { BOUNDARY, DESK, floorMap, glass, grow, HIGH, LEVELS, Mesher, MID, plan, S, SHEET, sheetMap, signMap, SLAB, storey } from "./build.js";
import { BLOCK, bridge, interior, top, walls as blockWalls } from "./block.js";
import { AT, createCrane, REACH } from "./crane.js";
import { createSeason } from "./season.js";

const INK = [0.035, 0.1, 0.15], rad = (d) => (d * Math.PI) / 180;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, out = (t) => 1 - (1 - clamp(t)) ** 3;
const SIDES = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // south, east, north, west
const PULL = 12.5, FOV = 24, HOME = { az: rad(25), el: rad(23) };
/** what the hero's camera turns round, in metres from the middle of the tower: both buildings, or the block when one of its storeys is open (as far as the page allows: layout().zoom) */
const BOTH = [9.5, 14, 4], NEAR = [23, 9.6, 12];
// The building work, in seconds: the first storey is lifted at LIFT, the next every EACH, one takes SET to come down.
const END = 5, LIFT = 1.25, EACH = 0.34, SET = 0.52;
// The two buildings: origin (world x, z), middle and half size, sides a storey may slide out on (never into the neighbour), its reach, its screen and when it is built.
const TOWER = { at: [0, 0], mid: MID, half: [13.7, 9.3], levels: LEVELS, outline: BOUNDARY, sides: [0, 2, 3], pull: PULL, porch: 2.4, wide: 15.4, lift: LIFT, each: EACH };
const ANNEX = { at: [BLOCK.at[0], -BLOCK.at[1]], mid: BLOCK.size.map((v) => v / 2), half: BLOCK.size.map((v) => v / 2), levels: BLOCK.levels, outline: BLOCK.outline, sides: [0, 1, 2], pull: 7.6, porch: 0.45, wide: 10.6, lift: 2.35, each: 0.3 };
/** camera of the story at every whole step: angle, height angle, level it looks at, nearness */
const SHOTS = [[-34, 58, 1, 0.96], [-16, 50, 1, 0.94], [6, 34, 8, 1.02], [22, 24, 17, 1.12], [25, 31, 15.5, 0.98], [38, 16, 15, 0.9]];

// The day, hour by hour: sky (top, bottom), sun colour and strength, sky light, sheet and its lines, how lit the windows are.
const DAY = [
  [0, "#0d1546", "#22347f", "#8ea6ff", 0.55, "#6c84e2", 1.1, "#8b9fdc", "#e4e9ff", 1],
  [5, "#141f5c", "#33489a", "#9db0ff", 0.55, "#6680dc", 1.0, "#8b9fdc", "#e4e9ff", 1],
  [6.4, "#23507e", "#b0644f", "#ffb48a", 1.7, "#a9c4e6", 1.35, "#efe3e0", "#3f7d96", 0.55],
  [8, "#076270", "#0d7a86", "#ffe9cf", 2.75, "#d3e6f2", 1.4, "#ffffff", "#0f7f8c", 0],
  [12, "#07616e", "#0d7985", "#fffaf4", 2.9, "#d6e8f3", 1.5, "#ffffff", "#0f7f8c", 0],
  [16, "#075f6c", "#0d7a86", "#fff1de", 3, "#cfe2f2", 1.4, "#ffffff", "#0f7f8c", 0],
  [18, "#14607c", "#b45f38", "#ffb070", 2.3, "#b4cfe4", 1.3, "#fbe9de", "#2f7f93", 0.35],
  [19.2, "#232f7c", "#954572", "#ff9c8a", 0.9, "#8b98e0", 1.1, "#a9a4d8", "#f0ecff", 0.9],
  [20.5, "#0f1950", "#263a8c", "#93a9ff", 0.55, "#7088e6", 1.15, "#8b9fdc", "#e4e9ff", 1],
  [24, "#0d1546", "#22347f", "#8ea6ff", 0.55, "#6c84e2", 1.1, "#8b9fdc", "#e4e9ff", 1],
];
const hex = (a, b, t) => new Color(a).lerp(new Color(b), t);
export function skyAt(h) {
  let i = 0; while (i < DAY.length - 2 && h >= DAY[i + 1][0]) i++;
  const a = DAY[i], b = DAY[i + 1], t = ease((h - a[0]) / (b[0] - a[0]));
  return { top: hex(a[1], b[1], t), bottom: hex(a[2], b[2], t), sun: hex(a[3], b[3], t), sunI: mix(a[4], b[4], t), sky: hex(a[5], b[5], t), skyI: mix(a[6], b[6], t), sheet: hex(a[7], b[7], t), line: hex(a[8], b[8], t), night: mix(a[9], b[9], t) };
}

export function createTower({ canvas, screens, paints, rooms, font, text, still = false, small = false, festive = false, asleep = false, layout, onFrame, onSky, onHover, onOpen, onGo }) {
  const gl = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  gl.outputColorSpace = SRGBColorSpace; gl.debug.checkShaderErrors = false; gl.shadowMap.enabled = true; gl.shadowMap.type = PCFSoftShadowMap; gl.setClearAlpha(0);
  const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy()), scene = new Scene(), cam = new PerspectiveCamera(FOV, 1, 8, 400), world = new Group();
  world.position.set(-MID[0], 0, MID[1]); scene.add(world);

  // ---- light ----
  const sun = new DirectionalLight(0xffffff, 3), sky = new HemisphereLight(0xffffff, 0xffffff, 1.5), lamp = new PointLight(0xffd08a, 0, 40, 1);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 1024 : 2048); sun.shadow.radius = 3; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06;
  Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 42, bottom: -36, near: 10, far: 190 }); scene.add(sun, sun.target, sky); sun.target.position.set(8, 8, 3);

  // ---- materials ----
  const card = new MeshLambertMaterial({ vertexColors: true }), frame = new MeshLambertMaterial({ vertexColors: true }), rail = new MeshLambertMaterial({ color: "#bfe4e8", transparent: true, opacity: 0.45, side: DoubleSide, depthWrite: false });
  const saffron = new MeshLambertMaterial({ color: "#ffb43a", emissive: "#ffb43a", emissiveIntensity: 0.15 }), leaf = new MeshLambertMaterial({ color: "#ffffff" }), sheetMat = new MeshLambertMaterial({ color: "#fff" });
  const mesh = (g, m, cast = true, get = true) => { const o = new Mesh(g, m); o.castShadow = cast; o.receiveShadow = get; return o; };

  // ---- site: the drawing, a plinth, trees and people ----
  const k = small ? 24 : 36, sheet = mesh(new PlaneGeometry(...SHEET), sheetMat, false), lines = new Mesh(sheet.geometry, new MeshBasicMaterial({ map: sheetMap(k, aniso, font, text), transparent: true, depthWrite: false }));
  sheet.rotation.x = lines.rotation.x = -Math.PI / 2; sheet.position.set(DESK[0], -0.32, -DESK[1]); lines.position.set(DESK[0], -0.3, -DESK[1]); lines.renderOrder = 1; world.add(sheet, lines);
  const edge = mesh(new Mesher().box(DESK[0] - SHEET[0] / 2, DESK[1] - SHEET[1] / 2, DESK[0] + SHEET[0] / 2, DESK[1] + SHEET[1] / 2, -0.9, -0.33, { skip: "t" }).geometry(), sheetMat, false); world.add(edge);
  const site = new Group(); world.add(site);
  const base = new Mesher().prism(grow(BOUNDARY, 0.9), -0.3, -0.02, { side: 0.95 }); base.box(12.9, -3.4, 17.6, -0.9, -0.3, -0.16); base.box(13.3, -2.6, 17.2, -0.9, -0.16, -0.04); site.add(mesh(base.geometry(), card));
  const trees = [...(festive ? [] : [[8.2, -6.8, 0.75]]), [-5, -2.4, 1.05], [-6.6, 5, 0.9], [-5.6, 14.4, 1.15], [-6.4, 21, 0.95], [2.6, -6.4, 0.95], [21.4, -6.6, 0.85], [26.6, -5.6, 1.05], [51.4, -4.6, 0.95], [50.6, 3.4, 1.1], [36.4, 8, 0.9], [43.2, 7.2, 1.05], [33.8, 14.8, 1.15], [38, 20.6, 1], [47.5, 14.6, 1.1], [30.4, 23.6, 1.05], [14.6, 23.8, 1.1], [7.5, 23.4, 0.9], [1.4, 22.8, 1.05]];
  const crowns = new InstancedMesh(new IcosahedronGeometry(1.75, small ? 2 : 3), leaf, trees.length), trunks = new InstancedMesh(new CylinderGeometry(0.12, 0.16, 2.6, 6), leaf, trees.length), M = new Matrix4();
  /** plants the trees; those in the way of a low drawer (f, open by v) duck under the sheet */
  function plant(f, v = 0) { trees.forEach(([x, y, s], i) => { let k = 1; if (f) { const g = f.g.position, [w, d] = f.h.half, dx = Math.abs(x - g.x - f.h.mid[0]), dz = Math.abs(-y - g.z + f.h.mid[1]); if (dx < w + 2 && dz < d + 2) k = Math.max(0.001, 1 - v * 1.4); } crowns.setMatrixAt(i, M.makeScale(s * k, s * 1.12 * k, s * k).setPosition(x, (2.35 + s * 1.5) * k, -y)); trunks.setMatrixAt(i, M.makeScale(k, k, k).setPosition(x, k, -y)); }); crowns.instanceMatrix.needsUpdate = trunks.instanceMatrix.needsUpdate = true; }
  plant(); let ducked = null;
  const folk = [[14.4, -5.6], [15.1, -5.9], [20.4, -4.4], [5.2, -4.6], [30.4, 8.2], [30.9, 8.9], [-2.6, 7.4]], bodies = new InstancedMesh(new ConeGeometry(0.27, 1.5, 7), leaf, folk.length), heads = new InstancedMesh(new IcosahedronGeometry(0.19, 1), leaf, folk.length);
  folk.forEach(([x, y], i) => { bodies.setMatrixAt(i, M.makeTranslation(x, 0.45, -y)); heads.setMatrixAt(i, M.makeTranslation(x, 1.32, -y)); });
  for (const o of [crowns, trunks, bodies, heads]) { o.castShadow = o.receiveShadow = true; site.add(o); }

  // ---- storeys ----
  const loader = new TextureLoader(), maps = {}, geo = {}, floors = [];
  for (const [key, walls, stairs] of [["ground", plan.ground], ["floor", plan.floor], ["block", blockWalls, BLOCK.lift]]) { const s = storey(walls, INK); geo[key] = { solid: s.solid.geometry(), frames: s.frames.geometry(), panes: s.panes }; maps[key] = floorMap(walls, small ? 26 : 40, aniso, stairs); }
  const slab = (o) => new Mesher().prism(grow(o, 0.16), -SLAB, 0).geometry(), finish = (o) => new Mesher().prism(grow(o, -0.02), 0.005, 0.01).geometry(), slabGeo = slab(BOUNDARY), topGeo = finish(BOUNDARY), slab2 = slab(BLOCK.outline), top2 = finish(BLOCK.outline), room = interior();
  const navy = new MeshLambertMaterial({ color: "#1f3f7a", vertexColors: true }), steel = new MeshLambertMaterial({ color: "#c9d8ee", vertexColors: true }), white = new MeshLambertMaterial({ color: "#f2f6ff", vertexColors: true }), glowing = new MeshBasicMaterial({ vertexColors: true });
  const deck = new Mesher(), glassRail = new Mesher(), hand = new Mesher();
  for (const [x0, y0, x1, y1] of plan.balconies) {
    deck.box(x0, y0, x1, y1 - 0.02, -0.22, -0.02); const h = 1.05, t = 0.04;
    glassRail.box(x0, y0, x1, y0 + t, 0, h).box(x0, y0, x0 + t, y1, 0, h).box(x1 - t, y0, x1, y1, 0, h); hand.box(x0, y0, x1, y0 + 0.09, h, h + 0.07).box(x0, y0, x0 + 0.09, y1, h, h + 0.07).box(x1 - 0.09, y0, x1, y1, h, h + 0.07);
  }
  const deckGeo = deck.geometry(), railGeo = glassRail.geometry(), handGeo = hand.geometry(), [lx, ly, lw, ld] = plan.lift, cabin = new Mesher().box(lx - lw / 2 + 0.3, ly - ld / 2 + 0.3, lx + lw / 2 - 0.3, ly + ld / 2 - 0.3, 0.02, 2.5).geometry();
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const h of [TOWER, ANNEX]) for (let i = 0; i < h.levels; i++) {
    const own = h === TOWER, g = new Group(), kind = own ? (i ? "floor" : "ground") : "block", q = geo[kind], edgeMat = new MeshLambertMaterial({ vertexColors: true, emissive: "#ffb43a", emissiveIntensity: 0 });
    const paneGeo = glass(q.panes); paneGeo.getAttribute("color").setUsage(DynamicDrawUsage);
    const panes = new Mesh(paneGeo, new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.86, side: DoubleSide })); panes.renderOrder = 2;
    g.add(mesh(own ? slabGeo : slab2, edgeMat), mesh(own ? topGeo : top2, new MeshLambertMaterial({ map: maps[kind], color: paints[floors.length] }), false), mesh(q.solid, own ? card : navy), mesh(q.frames, own ? frame : steel, false), panes);
    if (own) g.add(mesh(cabin, saffron, false)); const desks = own ? null : new Group(); if (desks) { desks.add(mesh(room.things, white, false), new Mesh(room.glow, glowing)); g.add(desks); }
    if (own && i) g.add(mesh(deckGeo, edgeMat), mesh(railGeo, rail, false, false), mesh(handGeo, frame, false));
    // project screen, let down from the edge of the open drawer, or a billboard on the facade above it where there is no room below
    const W = h.wide, H = W / 1.6, hang = i * S > H - 0.3 + SLAB, screen = new Group(), pic = new Mesh(new PlaneGeometry(W, H), new MeshBasicMaterial({ color: "#dfeeee" })), back = mesh(new Mesher().box(-W / 2 - 0.22, 0.02, W / 2 + 0.22, 0.2, -0.22, H + 0.22).geometry(), saffron);
    pic.position.set(0, H / 2, 0.02); screen.add(pic, back); screen.visible = false; g.add(screen);
    world.add(g); floors.push({ h, lvl: i, g, edgeMat, panes, q, desks, screen, pic, hang, H, dir: SIDES[0], x: 0, v: 0, glow: 0, lit: q.panes.map(() => rnd() < 0.72), warm: q.panes.map(() => rnd()) });
  }
  /** turns a storey's drawer and its screen towards the side of the building that faces the viewer */
  function aim(f, angle) {
    const { h } = f, facing = (n) => SIDES[n][0] * Math.sin(angle) + SIDES[n][1] * Math.cos(angle), n = h.sides.reduce((a, b) => (facing(b) > facing(a) ? b : a)), [x, z] = (f.dir = SIDES[n]), gap = f.hang ? 0.5 : h.porch - h.pull * (z ? 1 : 1.25);
    f.screen.rotation.y = n * (Math.PI / 2); f.screen.position.set(h.mid[0] + x * (h.half[0] + gap), f.hang ? -SLAB - f.H - 0.5 : HIGH + 0.35, -h.mid[1] + z * (h.half[1] + gap));
  }
  floors.forEach((f) => aim(f, 0));
  // ---- roof with the sign ----
  const roof = new Group(), r = new Mesher(), rim = grow(BOUNDARY, 0.16); r.prism(rim, -SLAB, 0.02);
  rim.forEach(([x0, y0], i) => { const [x1, y1] = rim[(i + 1) % rim.length]; r.box(Math.min(x0, x1) - (x0 === x1 ? 0.14 : 0), Math.min(y0, y1) - (y0 === y1 ? 0.14 : 0), Math.max(x0, x1) + (x0 === x1 ? 0.14 : 0), Math.max(y0, y1) + (y0 === y1 ? 0.14 : 0), -SLAB, 0.85); });
  r.box(12.4, 12.4, 18.2, 17.9, 0, 2.7).box(12.2, 12.2, 18.4, 18.1, 2.7, 2.95); r.box(3, 13.6, 5.4, 15.4, 0, 1.3).box(6.4, 13.6, 8.8, 15.4, 0, 1.3).box(22, 13.4, 24.6, 15.2, 0, 1.2);
  roof.add(mesh(r.geometry(), card)); const word = signMap(text.sign, font, aniso), SW = 21, SH = (SW * 160) / 1024, signMat = new MeshBasicMaterial({ map: word, transparent: true, alphaTest: 0.35, side: DoubleSide });
  const sign = new Group(), letters = new Mesh(new PlaneGeometry(SW, SH), signMat), posts = new Mesher(); letters.position.set(0, SH / 2 + 0.9, 0); for (let x = -9; x <= 9; x += 3) posts.box(x - 0.06, 0.08, x + 0.06, 0.2, 0, SH + 0.7).box(x - 0.05, 0.2, x + 0.05, 1.7, 0, 0.1);
  posts.box(-9.8, 0.1, 9.8, 0.18, 1.15, 1.25).box(-9.8, 0.1, 9.8, 0.18, SH + 0.45, SH + 0.55); sign.add(letters, mesh(posts.geometry(), card)); sign.position.set(MID[0], 0, -1.4); roof.add(sign); letters.castShadow = true; world.add(roof);
  // ---- roof of the block, its sign, dish and the bridge ----
  const cap = new Group(), [r1, r2] = top(), bridgeGeo = bridge(27.3), way = new Group(), dish = mesh(new ConeGeometry(1.5, 0.85, 22, 1, true), new MeshLambertMaterial({ color: "#ffffff", side: DoubleSide })), beacon = new Mesh(new IcosahedronGeometry(0.24, 1), new MeshBasicMaterial({ color: "#ff4a3a" }));
  const socMat = new MeshBasicMaterial({ map: signMap("SOC", font, aniso), transparent: true, alphaTest: 0.35, side: DoubleSide }), soc = new Mesh(new PlaneGeometry(21.8, 3.4), socMat); soc.position.set(BLOCK.size[0] / 2, 2.75, -0.7); soc.castShadow = true;
  dish.position.set(13.3, 2.55, -8.2); dish.rotation.set(-0.95, 0, -0.55); beacon.position.set(15.2, 7.5, -9.8); cap.position.set(ANNEX.at[0], 0, ANNEX.at[1]); cap.add(mesh(r1, white), mesh(r2, navy, false), soc, dish, beacon, mesh(new Mesher().box(4.4, 0.62, 12, 0.7, 1, 1.12).box(5.6, 0.62, 5.7, 0.7, 0, 1).box(8.15, 0.62, 8.25, 0.7, 0, 1).box(10.7, 0.62, 10.8, 0.7, 0, 1).geometry(), white)); world.add(cap);
  way.position.set(27.3, BLOCK.levels * S, 0); { const a = mesh(bridgeGeo[0], white), b = new Mesh(bridgeGeo[1], new MeshBasicMaterial({ color: "#7fd4ee", transparent: true, opacity: 0.45, depthWrite: false })); a.position.x = b.position.x = -27.3; b.renderOrder = 2; way.add(a, b); way.pane = b.material; } world.add(way);
  // entrance: canopy and doors in the accent colour
  const door = new Mesher().box(12.7, -2.2, 17.8, 0.1, 2.85, 3.05).box(14.16, 0.02, 15.2, 0.1, 0, 2.55).box(15.3, 0.02, 16.36, 0.1, 0, 2.55); const entry = mesh(door.geometry(), saffron); floors[0].g.add(entry);
  // plan lines that draw themselves before the storeys rise
  const seg = []; for (const [x0, y0, x1, y1, t] of plan.floor) { const h = t / 2, a = x0 === x1 ? [[x0 - h, y0, x1 - h, y1], [x0 + h, y0, x1 + h, y1]] : [[x0, y0 - h, x1, y1 - h], [x0, y0 + h, x1, y1 + h]]; for (const [p, q, u, w] of a) for (let i = 0; i < 12; i++) seg.push(mix(p, u, i / 12), 0.02, -mix(q, w, i / 12), mix(p, u, (i + 1) / 12), 0.02, -mix(q, w, (i + 1) / 12)); }
  const drawn = new LineSegments(new BufferGeometry().setAttribute("position", new Float32BufferAttribute(seg, 3)), new LineBasicMaterial({ color: "#0f7f8c" })); world.add(drawn);

  // ---- the crane, its sling and the season ----
  const crane = createCrane(font); world.add(crane.group); const slingPos = new Float32BufferAttribute(new Float32Array(24), 3), sling = new LineSegments(new BufferGeometry().setAttribute("position", slingPos), new LineBasicMaterial({ color: "#16323d" })); sling.frustumCulled = false; world.add(sling);
  /** jib angle and trolley distance that bring the hook over a point (world x, z inside the model) */
  const over = (x, z) => [Math.atan2(-(z + AT[1]), x - AT[0]), Math.min(REACH - 1.5, Math.hypot(z + AT[1], x - AT[0]))], CENTRE = over(MID[0], -MID[1]), REST = [Math.PI + 0.1, 21];
  const season = festive ? createSeason({ world, floors, roof, cap, small }) : null;

  // ---- state ----
  let az = HOME.az, el = HOME.el, azT = az, elT = el, foc = 0, spin = 0, opened = -1, hovered = -1, hour = 15.5, hourT = 15.5, start = 0, built = still ? 1 : 0, last = 0, raf = 0, live = false, ready = false, seen = true, lightDirty = true, W = 1, H = 1, box = { x: 0.5, y: 0.5, span: 46, wide: 40 };
  let part = "hero", p = 0, pT = 0, lit = -1, hold = 0, pace = 1; // part being played; place in the story, 0..5; hour the light was last set for
  const jib = { a: CENTRE[0], r: CENTRE[1], y: 35, sway: 0, up: still ? 1 : 0 }, dive = { i: -1, k: 0, done: null };
  const tmp = new Vector3(), eye = new Vector3(), dayGlass = new Color("#2f7f8d"), dayGlass2 = new Color("#6db9c1"), warmA = new Color("#ffd88a"), warmB = new Color("#ffb35c"), coolA = new Color("#b9f1ff"), coolB = new Color("#4fb6ff"), darkGlass = new Color("#141f57"), blockGlass = new Color("#4f9fd6"), blockGlass2 = new Color("#a8dcf6"), col = new Color();

  function paintLight() {
    const s = skyAt(hour); lit = hour; onSky?.(s, part, hour); sun.color.copy(s.sun); sun.intensity = s.sunI; sky.color.copy(s.sky); sky.intensity = s.skyI; sky.groundColor.copy(s.sheet).lerp(s.sky, 0.55).multiplyScalar(0.62);
    const day = hour > 5.6 && hour < 19.4, t = day ? (hour - 5.6) / 13.8 : 0.36, h = day ? Math.sin(Math.PI * clamp(t, 0.09, 0.91)) * rad(56) : rad(48), a = mix(rad(-100), rad(100), t);
    sun.position.set(8 - Math.sin(a) * Math.cos(h) * 90, Math.sin(h) * 90 + 8, 3 + Math.cos(a) * Math.cos(h) * 90);
    sheetMat.color.copy(s.sheet); lines.material.color.copy(s.line); drawn.material.color.copy(s.line); leaf.color.set("#ffffff").lerp(col.set("#9fb2ff"), s.night * 0.3); rail.color.set("#bfe4e8").lerp(col.set("#7f95e8"), s.night);
    signMat.color.set("#ffb43a").lerp(col.set("#ffe2a6"), s.night); saffron.emissiveIntensity = 0.12 + s.night * 0.65;
    for (const f of floors) {
      const c = f.panes.geometry.getAttribute("color"), arr = c.array, own = f.h === TOWER, [d1, d2, n1, n2] = own ? [dayGlass, dayGlass2, warmA, warmB] : [blockGlass, blockGlass2, coolA, coolB];
      f.q.panes.forEach((_, i) => { const lit = f.lit[i]; col.copy(d1).lerp(d2, f.warm[i] * 0.55); tmpC.copy(lit ? n1 : darkGlass); if (lit) tmpC.lerp(n2, f.warm[i]); col.lerp(tmpC, s.night); for (let v = 0; v < 6; v++) { const o = (i * 6 + v) * 3; arr[o] = col.r; arr[o + 1] = col.g; arr[o + 2] = col.b; } }); c.needsUpdate = true;
    }
    socMat.color.set("#2467d8").lerp(col.set("#8fe3ff"), s.night); way.pane.color.set("#7fd4ee").lerp(col.set("#9fe8ff"), s.night); way.pane.opacity = 0.45 + s.night * 0.35; navy.emissive.set("#1a3a86"); navy.emissiveIntensity = s.night * 0.35;
    lamp.userData.night = s.night; season?.glow(s.night); crane.yellow.emissiveIntensity = s.night * 0.42; crane.name.color.set("#ffffff").lerp(col.set("#dfe5ff"), s.night); sling.material.color.set("#16323d").lerp(col.set("#c9d2ff"), s.night);
  }
  const tmpC = new Color();

  const raised = (t, i, h = TOWER) => clamp((t - h.lift - i * h.each) / SET);
  /** the crane while it builds: a pure function of time, so that the story can run both ways */
  function working(t) {
    const i = clamp(Math.floor((t - LIFT) / EACH), 0, LEVELS), kk = raised(t, i); jib.a = CENTRE[0] + 0.26 * Math.sin(t * 5.1); jib.r = CENTRE[1] + 2.6 * Math.sin(t * 3.7); jib.y = t < LIFT ? 35.5 : Math.min(36, i * S + S + 2 + (1 - out(kk)) * 7.5); jib.sway = 0.05 * Math.sin(t * 9); jib.up = out((t - 0.55) / 0.65);
  }
  /** everything that depends on the state: camera, storeys, screens, crane */
  function place() {
    const story = part === "story", t = built * END; let A, E, y, near = 1, cx = 0, cz = 0;
    if (story) { const i = Math.min(4, Math.floor(p)), f = ease(p - i), u = SHOTS[i], v = SHOTS[i + 1]; A = rad(mix(u[0], v[0], f)); E = rad(mix(u[1], v[1], f)); y = mix(u[2], v[2], f); near = mix(u[3], v[3], f); }
    else { const go = built >= 1 ? 1 : ease((t - 0.3) / 3.4); A = mix(az - rad(48), az, go); E = mix(rad(72), el, go); const k = ease(foc) * (box.zoom ?? 0); cx = mix(BOTH[0], NEAR[0], k); cz = mix(BOTH[2], NEAR[2], k); y = mix(4, mix(BOTH[1], NEAR[1], k), go); near = mix(1, 0.66, k); }
    const d = ((box.span / 2) / Math.tan(rad(FOV) / 2)) * Math.max(1, (box.wide / box.span) * (H / W)) * near; let bx = box.x, by = box.y;
    cam.position.set(cx + Math.sin(A) * Math.cos(E) * d, y + Math.sin(E) * d, cz + Math.cos(A) * Math.cos(E) * d); eye.set(cx, y, cz);
    if (dive.i >= 0) { // the camera flies into the screen of a storey until the screen fills the view
      const f = floors[dive.i], k = ease(dive.k), { at, pull } = f.h; tmp.set(at[0] + f.dir[0] * pull * 1.25 + f.screen.position.x - MID[0], f.lvl * S + (f.hang ? -SLAB - 0.5 - f.H / 2 : HIGH + 0.35 + f.H / 2), at[1] + f.dir[1] * pull + f.screen.position.z + MID[1]); const tan = Math.tan(rad(FOV) / 2), dist = Math.min(f.H / 2 / tan, (f.H * 1.6) / 2 / (tan * (W / H))) * 0.96;
      eye.lerp(tmp, k); tmp.x += f.dir[0] * dist; tmp.z += f.dir[1] * dist; cam.position.lerp(tmp, k); bx = mix(bx, 0.5, k); by = mix(by, 0.5, k);
    }
    cam.lookAt(eye); cam.aspect = W / H; cam.setViewOffset(W, H, (0.5 - bx) * W, (0.5 - by) * H, W, H);
    // storeys come down one after another, each onto the one below
    for (const f of floors) { const { at, mid, pull } = f.h, kk = f.h === ANNEX && story ? 0 : raised(t, f.lvl, f.h), q = f.x * pull, s = 0.3 + 0.7 * out(kk * 2.4); f.g.visible = kk > 0; f.g.scale.setScalar(s); f.g.position.set(at[0] + f.dir[0] * q * 1.25 + mid[0] * (1 - s), f.lvl * S + (1 - out(kk)) * 7.5, at[1] + f.dir[1] * q - mid[1] * (1 - s)); if (f.desks) f.desks.visible = f.x > 0.01; }
    { const low = floors.find((f) => f.lvl < 2 && f.x > 0.02), v = low ? Math.round(clamp(low.x) * 50) / 50 : 0; if (v || ducked) { plant(low, v); ducked = v; } }
    const ck = story ? 0 : raised(t, BLOCK.levels, ANNEX), wk = story ? 0 : ease((t - 4.35) / 0.55); cap.visible = ck > 0; cap.position.y = BLOCK.levels * S + (1 - out(ck)) * 7.5; way.visible = wk > 0; way.scale.x = Math.max(0.001, wk);
    const rk = raised(t, LEVELS); roof.visible = rk > 0; roof.position.y = LEVELS * S + (1 - out(rk)) * 7.5; sign.scale.set(1, Math.max(0.001, out((t - 4.45) / 0.5)), 1);
    const n = drawn.geometry.getAttribute("position").count; drawn.geometry.setDrawRange(0, 2 * Math.round((n / 2) * clamp((t - 0.05) / 0.85))); drawn.visible = t < 1.7;
    site.children.forEach((o, i) => { if (i) o.visible = t > 0.6; }); if (season) season.tree.visible = t > 0.6;
    for (const f of floors) { const open = ease((f.x - 0.55) / 0.45); f.screen.visible = open > 0.01; f.screen.scale.y = Math.max(0.01, open); if (f.hang) f.screen.position.y = -SLAB - 0.5 - f.H * f.screen.scale.y; f.edgeMat.emissiveIntensity = f.glow * 0.85; }
    crane.set(jib.a, jib.r, jib.y, jib.sway, jib.up);
    // four ropes from the hook to the storey it holds
    const h = floors.find((f) => f.x > 0.5 && f.h === TOWER); sling.visible = false;
    if (h && jib.up > 0.9 && built >= 1) { const hx = AT[0] + Math.cos(jib.a) * jib.r, hz = -AT[1] - Math.sin(jib.a) * jib.r, m = h.g.position, side = h.dir[0] ? 1 : 0; sling.visible = Math.hypot(hx - (MID[0] + m.x), hz - (-MID[1] + m.z)) < 5.5 && jib.y - m.y < 13; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v], i) => { slingPos.setXYZ(i * 2, hx, jib.y - 1.5, hz); slingPos.setXYZ(i * 2 + 1, MID[0] + m.x + u * (side ? 5 : 9), m.y + HIGH, -MID[1] + m.z + v * (side ? 7 : 4.4)); }); slingPos.needsUpdate = true; }
  }
  /** right-hand silhouette of each storey on the screen, for the leader lines of the labels */
  function anchors() {
    return floors.map((f) => { let best = null; for (const [x, y] of f.h.outline) { tmp.set(x, HIGH * 0.5, -y).applyMatrix4(f.g.matrixWorld).project(cam); if (!best || tmp.x > best[0]) best = [tmp.x, tmp.y]; } return [((best[0] + 1) / 2) * W, ((1 - best[1]) / 2) * H]; });
  }
  /** where the crane goes once the building stands: it helps to pull a storey out, then lets go and rests behind the roof. Up, round, down. */
  function drive(dt) {
    hold = Math.max(0, hold - dt); const f = hold > 0 ? floors[opened] : null, [a, r] = f ? over(MID[0] + f.dir[0] * PULL * 1.25, -MID[1] + f.dir[1] * PULL) : REST, turn = ((((a - jib.a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI, far = Math.abs(turn) > 0.12 || Math.abs(r - jib.r) > 2.5, y = f && !far ? opened * S + HIGH + 5 : 35.6, k = (v) => (still ? 1 : 1 - Math.exp(-v * dt));
    const high = jib.y > 33.5 || Math.abs(turn) < 0.12, da = high ? turn * k(3.4) : 0; jib.a += da; if (high) jib.r += (r - jib.r) * k(3.6); jib.y += (y - jib.y) * k(far ? 9 : 5); jib.sway += ((still ? 0 : clamp(-da / dt / 9, -0.2, 0.2)) - jib.sway) * k(6); jib.up += (1 - jib.up) * k(6);
    return hold > 0 || Math.abs(turn) > 0.003 || Math.abs(r - jib.r) > 0.05 || Math.abs(y - jib.y) > 0.05 || Math.abs(jib.sway) > 0.003 || jib.up < 0.995;
  }
  /** the story is a pure function of the place in it, so it follows the scroll in both directions */
  function tell() {
    const t = p < 1 ? mix(0.02, 0.05, p) : p < 2 ? mix(0.05, 0.98, p - 1) : mix(0.98, END, p - 2); built = clamp(t / END); working(t); jib.up *= 1 - ease((p - 4) / 0.45);
    floors.forEach((f, i) => { f.x = i === 5 ? ease((p - 3.12) / 0.4) * (1 - ease((p - 3.98) / 0.32)) : 0; f.v = 0; f.glow = f.x; if (i === 5 && f.dir !== SIDES[0]) aim(f, 0); });
    if (p > 3) { const k = ease((p - 3) / 0.28), [a, r] = over(MID[0], -MID[1] + PULL); jib.a = mix(CENTRE[0] + 0.26 * Math.sin(END * 5.1), a, k); jib.r = mix(CENTRE[1] + 2.6 * Math.sin(END * 3.7), r, k); jib.y = mix(35.6, 5 * S + HIGH + 5, ease((p - 3.26) / 0.2)); jib.sway = 0; }
    hour = 15.5 + 5.5 * ease((p - 4.05) / 0.75);
  }
  function tick(now) {
    raf = 0; if (!live) return; const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now; let busy = false; const f = still ? 1 : 1 - Math.exp(-9 * dt);
    if (part === "story") { if (Math.abs(pT - p) > 0.0015) { p += (pT - p) * (still ? 1 : 1 - Math.exp(-7 * dt)); busy = true; } else p = pT; tell(); }
    else {
      if (built < 1 && asleep) { built = 0; working(0); }
      else if (built < 1) { start ||= now; built = clamp(((now - start) / 1000 / END) * pace); working(built * END); busy = true; if (built >= 1) onOpen?.(-1, "built"); }
      else if (drive(dt)) busy = true;
      { const to = opened >= LEVELS ? 1 : 0; if (Math.abs(to - foc) > 0.001) { foc += (to - foc) * (still ? 1 : 1 - Math.exp(-4.5 * dt)); busy = true; } else foc = to; }
      if (Math.abs(spin) > 0.0004) { azT += spin * dt; spin *= Math.exp(-3.2 * dt); busy = true; }
      if (Math.abs(azT - az) + Math.abs(elT - el) > 0.0002) { az += (azT - az) * f; el += (elT - el) * f; busy = true; }
      if (Math.abs(hourT - hour) > 0.004) { hour += (hourT - hour) * (still ? 1 : 1 - Math.exp(-6 * dt)); busy = true; }
      floors.forEach((s, i) => {
        const to = i === opened ? 1 : i === hovered ? 0.09 : 0, g = i === opened || i === hovered ? 1 : 0;
        if (still) { s.x = to; s.glow = g; return; }
        if (Math.abs(to - s.x) + Math.abs(s.v) > 0.0006) { s.v += ((to - s.x) * 60 - s.v * 14) * dt; s.x += s.v * dt; busy = true; } else { s.x = to; s.v = 0; }
        if (Math.abs(g - s.glow) > 0.01) { s.glow += (g - s.glow) * f; busy = true; } else s.glow = g;
      });
      if (dive.i >= 0) { dive.k = Math.min(1, dive.k + dt / 0.95); busy = true; if (dive.k >= 1 && dive.done) { const go = dive.done; dive.done = null; go(); } }
    }
    if (season?.update(dt, lamp.userData.night || 0, still)) busy = true;
    if (lightDirty || Math.abs(hour - lit) > 0.003) { paintLight(); lightDirty = false; }
    place();
    const o = floors.find((s) => s.x > 0.3); lamp.intensity = o ? lamp.userData.night * 26 * o.x : 0; if (o) { lamp.position.set(o.g.position.x + o.h.mid[0], o.g.position.y + 9, o.g.position.z - o.h.mid[1] * 0.65); }
    gl.render(scene, cam); if (part === "hero") onFrame?.(anchors(), built);
    if (busy) kick(); else last = 0;
  }
  world.add(lamp);
  const run = () => { if (live || !ready || !seen) return; live = true; last = 0; kick(); };
  function kick() { if (!raf && live) raf = requestAnimationFrame(tick); }

  // ---- pointer: drag turns the model, a tap pulls a storey out ----
  const ray = new Raycaster(), ndc = new Vector2(); let down = null, moved = 0, tilted = false;
  function hit(e) {
    const b = canvas.getBoundingClientRect(); ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2); ray.setFromCamera(ndc, cam); let best = null;
    floors.forEach((f, i) => { const m = [f.g.children[0], f.g.children[2]]; if (f.screen.visible) m.push(f.pic); for (const h of ray.intersectObjects(m, false)) if (!best || h.distance < best.d) best = { d: h.distance, i, screen: h.object === f.pic }; }); return best;
  }
  const idle = () => part !== "hero" || dive.i >= 0;
  canvas.addEventListener("pointerdown", (e) => { if (idle()) return; down = { x: e.clientX, y: e.clientY, t: performance.now() }; moved = 0; spin = 0; if (e.pointerType === "mouse") canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => {
    if (down) { const dx = e.clientX - down.x, dy = e.clientY - down.y; moved += Math.abs(dx) + Math.abs(dy); if (moved < 5) return; azT -= dx * 0.0062; season?.stir(Math.abs(dx) * 0.004); if (e.pointerType === "mouse") { tilted = true; elT = clamp(elT + dy * 0.003, rad(8), rad(62)); } spin = (-dx * 0.0062) / Math.max(0.008, (performance.now() - down.t) / 1000); down = { x: e.clientX, y: e.clientY, t: performance.now() }; canvas.dataset.drag = ""; kick(); return; }
    if (e.pointerType !== "mouse" || built < 1 || idle()) return; const h = hit(e), i = h ? h.i : -1; canvas.style.cursor = h ? "pointer" : "grab"; if (i !== hovered) { hovered = i; onHover?.(i); kick(); }
  });
  const up = (e) => { if (!down) return; const tap = moved < 6; down = null; delete canvas.dataset.drag; if (performance.now() - (last || 0) > 80) spin = 0; spin = clamp(spin, -2.4, 2.4); if (tap && e.type === "pointerup") { spin = 0; const h = hit(e); if (h) (h.screen ? onGo?.(h.i) : api.open(h.i === opened ? -1 : h.i)); } kick(); };
  canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("pointerleave", () => { if (hovered >= 0) { hovered = -1; onHover?.(-1); kick(); } });

  /** loads what a storey shows: its screen and, for the top one, the picture of its rooms */
  function dress(i) {
    const f = floors[i], picture = (url, fn) => loader.load(url, (t) => { t.colorSpace = SRGBColorSpace; t.anisotropy = aniso; fn(t); kick(); });
    if (!f || f.asked) return; f.asked = true;
    if (screens[i]) picture(screens[i], (t) => { const a = t.image.width / t.image.height; if (a < 1.6) { t.repeat.y = a / 1.6; t.offset.y = (1 - t.repeat.y) * 0.85; } const m = f.pic.material; m.map = t; m.color.set("#fff"); m.needsUpdate = true; });
    if (rooms?.[i]) picture(rooms[i], (t) => { const m = f.g.children[1].material; m.map = t; m.color.set("#fff"); });
  }

  const api = {
    /** pulls storey i out (0 = ground, -1 = close) */
    open(i) { if (i === opened) return; opened = i; season?.stir(0.35); hold = i < 0 || i >= LEVELS ? 0 : 2.3; // the crane helps on the tower only
      if (!tilted) elT = i < 0 ? HOME.el : rad(33); const f = floors[i]; if (f && f.x < 0.15) aim(f, azT); dress(i); onOpen?.(i); kick(); },
    hover(i) { hovered = i; kick(); },
    /** for the opening: an empty site, then the work at a chosen speed; the left, right and nearest corner of a storey on the screen */
    clear() { asleep = true; built = start = 0; opened = hovered = dive.i = -1; hold = foc = spin = 0; tilted = false; az = azT = HOME.az; el = elT = HOME.el; floors.forEach((f) => { f.x = f.v = f.glow = 0; }); onOpen?.(-1); kick(); },
    build(speed = 1) { if (asleep || built < 1) { start = asleep ? 0 : performance.now() - (built * END * 1000) / speed; pace = speed; asleep = false; kick(); } },
    grip(i) { const f = floors[i], p = f.h.outline.map(([x, y]) => { tmp.set(x, HIGH * 0.5, -y).applyMatrix4(f.g.matrixWorld).project(cam); return [((tmp.x + 1) / 2) * W, ((1 - tmp.y) / 2) * H]; }), most = (k) => p.reduce((a, b) => (k(b) > k(a) ? b : a)); return [most((q) => -q[0]), most((q) => q[0]), most((q) => q[1])]; },
    time(h, now = false) { hourT = h; if (now) { hour = h; lightDirty = true; } kick(); },
    nudge(a) { azT += a; kick(); },
    /** plays "hero" or "story"; the canvas is moved between the two places by the page */
    part(name) { if (name === part) return; part = name; if (name === "story") dress(5); dive.i = -1; floors.forEach((f) => { f.x = f.v = f.glow = 0; }); if (name === "hero") { built = 1; hour = hourT; Object.assign(jib, { a: REST[0], r: REST[1], y: 35.6, sway: 0, up: 1 }); const f = floors[opened]; if (f) f.x = f.glow = 1; hold = 0; } lightDirty = true; api.resize(); },
    /** place in the story, 0..5 */
    story(v, now = false) { pT = clamp(v, 0, 5); if (now) p = pT; if (part === "story") kick(); },
    /** flies into storey i; resolves when its screen fills the view */
    dive(i) { return new Promise((ok) => { if (still || !live || part !== "hero") return ok(false); built = 1; api.open(i); dive.i = i; dive.k = 0; dive.done = () => ok(true); kick(); }); },
    land() { dive.i = -1; kick(); }, stir(v) { season?.stir(v); kick(); },
    /** renders one exact moment and returns it as a picture; used by tools/pictures */
    pose(o, type = "image/webp") { live = true; built = o.built ?? 1; opened = o.open ?? -1; part = "hero"; az = azT = o.az ?? HOME.az; if (floors[opened]) aim(floors[opened], az); el = elT = o.el ?? HOME.el; hour = hourT = o.hour ?? 15.5; foc = opened >= LEVELS ? 1 : 0; floors.forEach((f, i) => { f.x = f.glow = i === opened ? 1 : 0; }); jib.up = o.crane ?? 1; if (built < 1) working(built * END); else { const q = opened < LEVELS ? floors[opened] : null, [a, r] = q ? over(MID[0] + q.dir[0] * PULL * 1.25, -MID[1] + q.dir[1] * PULL) : REST; Object.assign(jib, { a, r, y: q ? opened * S + HIGH + 5 : 35.6, sway: 0 }); } if (raf) cancelAnimationFrame(raf); lightDirty = true; paintLight(); lightDirty = false; place(); gl.render(scene, cam); return canvas.toDataURL(type, 0.9); },
    resize() { const b = canvas.getBoundingClientRect(); if (!b.width) return; W = b.width; H = b.height; box = layout(W, H, part); gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 2 : 1.75)); gl.setSize(W, H, false); kick(); },
    skip() { built = 1; kick(); }, pause() { seen = live = false; if (raf) cancelAnimationFrame(raf); raf = 0; }, resume() { seen = true; run(); }, get built() { return built; }, get opened() { return opened; }, info: gl.info,
  };
  // shaders are prepared first, so that the storeys do not start rising with a hitch
  api.resize(); const go = () => { ready = true; run(); }; gl.compileAsync(scene, cam).then(go, go); return api;
}
