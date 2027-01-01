// What the crew plays next to the finished picture. A scene is a few layers on a field of 520 × 200: a black picture that becomes cursors,
// a colour and a movement: (x, y, t) -> [x, y, size]. Size 0 hides a cursor, so a loop can start again unseen.
const W = "#ffffff", GOLD = "#ffb43a", RED = "#ff9478", BLUE = "#8fe3ff", TAU = Math.PI * 2, sin = Math.sin, clamp = (v) => Math.min(1, Math.max(0, v)), ease = (k) => k * k * (3 - 2 * k), hump = (k) => sin(clamp(k) * Math.PI), loop = (t, len, shift = 0) => (((t / len + shift) % 1) + 1) % 1;
const box = (...r) => (c) => r.forEach((q) => { c.beginPath(); c.roundRect(...q); c.fill(); }), round = (...r) => (c) => r.forEach(([x, y, a]) => { c.beginPath(); c.arc(x, y, a, 0, TAU); c.fill(); }), cut = (c) => { c.globalCompositeOperation = "destination-out"; }, letter = (s, x, y, size) => (c) => { c.font = `800 ${size}px Onest, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(s, x, y); };
/** grows a point away from a centre */
const zoom = (x, y, cx, cy, k) => [cx + (x - cx) * k, cy + (y - cy) * k];

export const SCENES = {
  // a night in the dormitory
  bed: [
    [box([138, 60, 14, 116, 3], [330, 108, 14, 68, 3], [138, 124, 206, 32, 3], [162, 86, 50, 32, 12]), W],
    [box([220, 92, 104, 28, 14]), BLUE, (x, y, t) => [x, 120 + (y - 120) * (1 + 0.32 * sin(t * 2.2))]],
    [(c) => { round([62, 66, 38])(c); cut(c); round([80, 54, 34])(c); }, GOLD, (x, y, t) => [x, y + 5 * sin(t * 0.9)]],
    ...[0, 1, 2].map((i) => [letter("Z", 0, 0, 64), GOLD, (x, y, t) => { const k = loop(t, 3.6, i / 3), s = 0.45 + 0.75 * k; return [226 + 120 * k + 12 * sin(t * 2 + i) + x * s, 78 - 74 * k + y * s, k < 0.08 || k > 0.9 ? 0 : 1]; }]),
  ],
  // a burger that is being put together and a hot cup
  cup: [
    [(c) => { box([330, 96, 96, 84, [6, 6, 34, 34]])(c); c.lineWidth = 13; c.beginPath(); c.arc(430, 126, 21, -1.5, 1.6); c.stroke(); }, W],
    ...[0, 1, 2].map((i) => [(c) => { c.lineWidth = 12; c.beginPath(); c.moveTo(350 + i * 28, 86); c.lineTo(350 + i * 28, 22); c.stroke(); }, W, (x, y, t) => { const u = y - 16 * loop(t, 1.1); return [x + 8 * sin(u * 0.1 + i), u, u < 20 ? 0 : 1]; }]),
    [box([92, 158, 140, 24, [6, 6, 14, 14]]), GOLD], [box([84, 134, 156, 18, 9]), RED, (x, y, t) => [x, y - 14 * hump(loop(t, 3) * 2.4 - 0.1)]], [box([90, 116, 144, 11, 5]), "#8fe3a8", (x, y, t) => [x, y - 30 * hump(loop(t, 3) * 2.2 - 0.05) + 3 * sin(x * 0.12)]],
    [(c) => { c.beginPath(); c.ellipse(162, 112, 72, 52, 0, Math.PI, TAU); c.fill(); }, GOLD, (x, y, t) => [x, y - 48 * hump(loop(t, 3) * 2)]],
  ],
  // messages bounce off the shield
  shield: [
    [(c) => { c.beginPath(); c.moveTo(356, 8); c.lineTo(430, 34); c.quadraticCurveTo(436, 142, 356, 192); c.quadraticCurveTo(276, 142, 282, 34); c.fill(); cut(c); c.lineWidth = 17; c.lineCap = c.lineJoin = "round"; c.beginPath(); c.moveTo(322, 100); c.lineTo(348, 126); c.lineTo(394, 72); c.stroke(); }, W, (x, y, t) => zoom(x, y, 356, 100, 1 + 0.05 * Math.max(0, sin(loop(t, 1.3) * TAU)) ** 3)],
    ...[0, 1, 2].map((i) => [(c) => { box([-30, -20, 60, 40, 5])(c); cut(c); c.lineWidth = 6; c.beginPath(); c.moveTo(-24, -14); c.lineTo(0, 6); c.lineTo(24, -14); c.stroke(); }, i === 1 ? GOLD : RED, (x, y, t) => { const k = loop(t, 3.9, i / 3), a = k < 0.5 ? k / 0.5 : 1, b = clamp((k - 0.5) / 0.5), s = 1 - b * 0.35; return [-30 + 272 * a - 190 * b + x * s, 62 + i * 34 + (150 * b * b - 70 * b) + y * s, k < 0.03 || b > 0.82 ? 0 : 1]; }]),
  ],
  // coins fall into the notebook
  book: [
    [(c) => { box([196, 22, 128, 166, 10])(c); cut(c); c.fillRect(216, 22, 7, 166); for (const v of [56, 88, 120]) c.fillRect(236, v, 70, 11); c.fillRect(236, 154, 70, 15); }, W],
    ...[0, 1, 2, 3, 4].map((i) => [round([0, 0, 17]), GOLD, (x, y, t) => { const k = loop(t, 3, i / 5), side = i % 2 ? 1 : -1, u = 260 + side * (200 - 150 * ease(k)); return [u + x * Math.max(0.2, Math.abs(Math.cos(t * 4 + i))), 176 - 150 * sin(k * Math.PI) - 40 * k + y, k > 0.93 || k < 0.03 ? 0 : 1]; }]),
  ],
  // the house is laid row by row
  house: [
    [(c) => { c.beginPath(); for (const [a, b] of [[260, 6], [370, 88], [346, 88], [346, 190], [174, 190], [174, 88], [150, 88]]) c.lineTo(a, b); c.fill(); cut(c); c.fillRect(242, 136, 36, 54); c.fillRect(194, 106, 30, 28); c.fillRect(296, 106, 30, 28); }, W, (x, y, t) => { const k = loop(t, 7) * 7, d = ease(clamp((k - (190 - y) * 0.016) / 0.45)), up = ease(clamp((k - 6.2) / 0.7)); return [x, y - 130 * (1 - d) - 30 * up, d < 0.05 || up > 0.9 ? 0 : 1]; }],
    [(c) => { round([84, 112, 34], [436, 118, 28])(c); box([80, 140, 9, 50, 2], [432, 140, 8, 50, 2])(c); }, "#8fe3a8", (x, y, t) => [x + ((190 - y) / 190) * 6 * sin(t * 1.6 + x * 0.01), y]], [box([20, 190, 480, 7, 3]), GOLD],
  ],
  // the tower sends its waves over the sea
  tower: [
    [(c) => { c.lineWidth = 11; c.lineCap = "round"; c.beginPath(); c.moveTo(254, 62); c.lineTo(222, 166); c.moveTo(266, 62); c.lineTo(298, 166); c.moveTo(240, 104); c.lineTo(286, 128); c.moveTo(280, 104); c.lineTo(234, 128); c.stroke(); }, W],
    [round([260, 48, 12]), RED, (x, y, t) => zoom(x, y, 260, 48, 1 + 0.35 * Math.max(0, sin(t * 3)))],
    ...[0, 1, 2].map((i) => [(c) => { c.lineWidth = 11; c.lineCap = "round"; for (const s of [0, Math.PI]) { c.beginPath(); c.arc(0, 0, 60, s - 0.7, s + 0.7); c.stroke(); } }, "#7cfc9a", (x, y, t) => { const k = loop(t, 2.7, i / 3), z = 0.5 + 2.4 * k; return [260 + x * z, 48 + y * z * 0.8, k > 0.92 ? 0 : 1 - k * 0.4]; }]),
    [box([40, 176, 440, 9, 4]), BLUE, (x, y, t) => [x, y + 5 * sin(x * 0.045 + t * 2)]],
  ],
  // a pawn goes over the board
  pawn: [
    [box(...[0, 2, 4, 6].map((i) => [36 + i * 64, 172, 60, 22, 3])), W], [box(...[1, 3, 5].map((i) => [36 + i * 64, 172, 60, 22, 3])), GOLD],
    [(c) => { round([0, -84, 25])(c); box([-24, -60, 48, 10, 4], [-34, -14, 68, 14, 5])(c); c.beginPath(); c.moveTo(-13, -50); c.quadraticCurveTo(-12, -28, -27, -14); c.lineTo(27, -14); c.quadraticCurveTo(12, -28, 13, -50); c.fill(); }, W, (x, y, t) => { const k = loop(t, 9.6) * 12, n = Math.floor(k), f = clamp((k - n - 0.35) / 0.5), at = (q) => (q <= 6 ? q : 12 - q); return [66 + 64 * (at(n) + (at(n + 1) - at(n)) * ease(f)) + x, 170 - 42 * hump(f) + y]; }],
  ],
  // role cards turn over
  card: [
    ...[-1, 1].map((s) => [box([-36, -62, 72, 124, 9]), s < 0 ? BLUE : GOLD, (x, y, t) => { const a = s * (0.3 + 0.1 * sin(t * 1.7)); return [260 + s * 104 + x * Math.cos(a) - y * sin(a), 106 + x * sin(a) + y * Math.cos(a) + 5 * sin(t * 1.7 + s)]; }]),
    [(c) => { box([-52, -88, 104, 176, 12])(c); cut(c); c.beginPath(); c.ellipse(-21, -14, 14, 9, 0.2, 0, TAU); c.ellipse(21, -14, 14, 9, -0.2, 0, TAU); c.fill(); c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); c.arc(0, 14, 28, 0.35, 2.8); c.stroke(); }, W, (x, y, t) => { const k = loop(t, 3.4), turn = k < 0.32 ? Math.cos((k / 0.32) * TAU) : 1; return [260 + x * (Math.abs(turn) < 0.08 ? 0.08 : turn), 100 + y - 10 * hump(k / 0.32)]; }],
  ],
  // the lens runs over the journal and finds the bad line
  lens: [
    [box([60, 30, 250, 14, 7], [60, 66, 340, 14, 7], [60, 138, 300, 14, 7], [60, 174, 210, 14, 7]), W], [box([60, 102, 370, 14, 7]), RED, (x, y, t) => { const c = 250 + 170 * sin(t * 1.1), n = clamp(1 - Math.abs(x - c) / 70); return [x, y + n * 7 * sin(t * 22 + x)]; }],
    [(c) => { c.lineWidth = 17; c.beginPath(); c.arc(0, 0, 44, 0, TAU); c.stroke(); c.lineWidth = 21; c.lineCap = "round"; c.beginPath(); c.moveTo(39, 39); c.lineTo(70, 70); c.stroke(); }, GOLD, (x, y, t) => [250 + 170 * sin(t * 1.1) + x, 106 + 12 * sin(t * 2.2) + y]],
  ],
  // an ambulance on its way
  cross: [
    [(c) => { box([160, 44, 130, 104, 8])(c); c.beginPath(); c.moveTo(294, 74); c.lineTo(336, 74); c.lineTo(366, 110); c.lineTo(366, 148); c.lineTo(294, 148); c.fill(); cut(c); box([212, 66, 22, 58, 2], [194, 84, 58, 22, 2])(c); c.beginPath(); c.moveTo(308, 86); c.lineTo(330, 86); c.lineTo(346, 108); c.lineTo(308, 108); c.fill(); }, W, (x, y, t) => [x, y + 2.5 * sin(t * 13)]],
    ...[204, 326].map((u) => [(c) => { round([0, 0, 20])(c); cut(c); round([0, 0, 8], [12, 0, 3])(c); }, BLUE, (x, y, t) => { const a = t * 6; return [u + x * Math.cos(a) - y * sin(a), 154 + x * sin(a) + y * Math.cos(a)]; }]),
    [box([206, 26, 34, 15, 6]), RED, (x, y, t) => [x, y, loop(t, 0.6) < 0.5 ? 1.25 : 0.55]], [box(...[0, 1, 2, 3, 4, 5].map((i) => [i * 100, 182, 56, 8, 4])), GOLD, (x, y, t) => { const u = (((x - t * 210) % 600) + 600) % 600; return [u - 40, y, u < 20 || u > 555 ? 0 : 1]; }],
  ],
  // signs of arithmetic jump one after another
  sums: [["+", W], ["−", GOLD], ["×", BLUE], ["=", W]].map(([s, c], i) => [letter(s, 0, 0, 150), c, (x, y, t) => { const k = clamp((loop(t, 2.6) * 2.6 - i * 0.32) / 0.7), a = i === 3 ? 0 : hump(k) * 0.5; return [84 + i * 118 + x * Math.cos(a) - y * sin(a), 116 - 52 * hump(k) + x * sin(a) + y * Math.cos(a)]; }]),
  // the order travels from door to door
  star: [
    [box([40, 168, 440, 7, 3]), W], ...[70, 260, 450].map((u, i) => [round([u, 171, 17]), GOLD, (x, y, t) => { const d = Math.abs(70 + 380 * ease(loop(t, 5.4)) - u); return zoom(x, y, u, 171, d < 40 ? 1.5 - d / 80 : 1); }]),
    [(c) => { box([-46, -88, 92, 84, 6])(c); cut(c); c.fillRect(-46, -66, 92, 6); c.fillRect(-9, -88, 18, 26); }, W, (x, y, t) => { const k = loop(t, 5.4); return [70 + 380 * ease(k) + x, 152 - 5 * Math.abs(sin(k * 40)) + y, k < 0.02 || k > 0.97 ? 0 : 1]; }],
  ],
  // the cloud sends its data down
  cloud: [
    [(c) => { round([200, 82, 40], [250, 54, 50], [306, 82, 40])(c); box([196, 74, 116, 48, 18])(c); }, W, (x, y, t) => [x + 12 * sin(t * 0.9), y + 4 * sin(t * 1.8)]],
    ...[0, 1, 2, 3, 4].map((i) => [box([-5, -15, 10, 30, 5]), i % 2 ? GOLD : BLUE, (x, y, t) => { const k = loop(t, 1.7, i * 0.37); return [196 + i * 30 + 12 * sin(t * 0.9) + x, 128 + 62 * k + y, k > 0.85 || k < 0.05 ? 0 : 1]; }]),
  ],
};
export const FIELD = [520, 200];
