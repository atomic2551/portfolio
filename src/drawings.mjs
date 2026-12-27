// Everything that is drawn by code at build time: the floor plan, the paper notebook, covers and icons.
import fs from "node:fs";
const plan = JSON.parse(fs.readFileSync(new URL("./tower/plan.json", import.meta.url)));
export const pieces = JSON.parse(fs.readFileSync(new URL("./pieces.json", import.meta.url)));
const n = (v) => +v.toFixed(2);

export const icons = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>', down: '<path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600l1.400 1.400M17 17l1.400 1.400M18.400 5.600L17 7M7 17l-1.400 1.400"/>', moon: '<path d="M20 14.500A8 8 0 0 1 9.500 4 8 8 0 1 0 20 14.500z"/>',
  play: '<path d="M8 5v14l11-7z"/>', pause: '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>', drag: '<path d="M9 6l-6 6 6 6M15 6l6 6-6 6"/>', send: '<path d="M21 4L3 11l6 2.500L18 7l-7 8v5l3-4 4 2z"/>',
};

/** The mark: a tower with one floor pulled out. */
export const mark = (size) => `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><path d="M20 6h30v10H20zM20 32h30v10H20zM20 45h30v13H20z" fill="#fff"/><path d="M8 19h30v10H8z" fill="#ffb43a"/></svg>`;

// ---- the drawing over the top view ----
// The picture was taken by a camera looking straight down, so the plan at wall height fits it exactly: x -2.2..29.6 m, y -3..19.6 m.
const X0 = -2.2, X1 = 29.6, Y0 = -3, Y1 = 19.6, X = (x) => n(x - X0), Y = (y) => n(Y1 - y);
/** order in the film -> room of the plan */
const ORDER = [7, 3, 0, 1, 2, 4, 5, 6, 11, 8, 9, 10, 12];
const roomOf = (i) => { const [, area, ...p] = plan.rooms[ORDER[i]], xs = p.filter((_, k) => k % 2 === 0), ys = p.filter((_, k) => k % 2); return { area, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; };
/** left, top, width, height in percent of the picture */
export const roomBox = (i) => { const r = roomOf(i), W = X1 - X0, H = Y1 - Y0; return [((r.x0 - X0) / W) * 100, ((Y1 - r.y1) / H) * 100, ((r.x1 - r.x0) / W) * 100, ((r.y1 - r.y0) / H) * 100].map(n); };
export function planDrawing(names) {
  const rect = (x0, y0, x1, y1) => `M${X(x0)} ${Y(y1)}h${n(x1 - x0)}v${n(y1 - y0)}h${n(x0 - x1)}z`; let solid = "", thin = "", grid = "";
  for (let x = -2; x < X1; x++) grid += `M${X(x)} 0V${n(Y1 - Y0)}`; for (let y = -3; y < Y1; y++) grid += `M0 ${Y(y)}H${n(X1 - X0)}`;
  for (const [x0, y0, x1, y1, t, ...holes] of plan.floor) {
    const along = x0 !== x1, a0 = along ? x0 : y0, len = along ? x1 - x0 : y1 - y0, mid = along ? y0 : x0, h = t / 2, pad = t >= 0.3 ? h : 0, put = (a, b) => (along ? rect(a0 + a, mid - h, a0 + b, mid + h) : rect(mid - h, a0 + a, mid + h, a0 + b)); let at = -pad;
    for (const [win, off, w] of [...holes].sort((p, q) => p[1] - q[1])) { solid += put(at, off - w / 2); at = off + w / 2; if (win) { thin += put(off - w / 2, off + w / 2); const a = a0 + off - w / 2; thin += along ? `M${X(a)} ${Y(mid)}h${w}` : `M${X(mid)} ${Y(a)}v${-w}`; } }
    solid += put(at, len + pad);
  }
  for (const [cx, cy, ang, sign, w] of plan.doors) { // leaf and swing
    const along = Math.abs(ang) < 0.1, s = cy < 1 ? 1 : sign; thin += along ? `M${X(cx - w / 2)} ${Y(cy)}v${n(-s * w)}A${w} ${w} 0 0 ${s > 0 ? 1 : 0} ${X(cx + w / 2)} ${Y(cy)}` : `M${X(cx)} ${Y(cy - w / 2)}h${n(s * w)}A${w} ${w} 0 0 ${s > 0 ? 0 : 1} ${X(cx)} ${Y(cy + w / 2)}`;
  }
  for (const [x0, y0, x1, y1] of plan.balconies) thin += rect(x0, y0, x1, y1) + rect(x0 + 0.12, y0 + 0.12, x1 - 0.12, y1);
  const [sx, sy, sw, sd] = plan.stairs[0]; for (let i = 0; i <= 14; i++) thin += `M${X(sx - sw / 2)} ${Y(sy - sd / 2 + (sd * i) / 14)}h${sw}`; thin += `M${X(sx)} ${Y(sy - sd / 2)}v${n(-sd + 0.4)}`;
  const [lx, ly, lw, ld] = plan.lift; thin += rect(lx - lw / 2, ly - ld / 2, lx + lw / 2, ly + ld / 2) + `M${X(lx - lw / 2)} ${Y(ly - ld / 2)}L${X(lx + lw / 2)} ${Y(ly + ld / 2)}M${X(lx + lw / 2)} ${Y(ly - ld / 2)}L${X(lx - lw / 2)} ${Y(ly + ld / 2)}`;
  const dim = `M${X(7.4)} ${Y(-1.35)}H${X(21.8)}M${X(-1.25)} ${Y(0)}V${Y(18.6)}M${X(-1.5)} ${Y(-0.25)}l.5 -.5M${X(-1.5)} ${Y(18.35)}l.5 -.5M${X(7.15)} ${Y(-1.6)}l.5 -.5M${X(21.55)} ${Y(-1.6)}l.5 -.5`;
  const label = names.map((s, i) => { const r = roomOf(i), x = X((r.x0 + r.x1) / 2), y = Y((r.y0 + r.y1) / 2), k = Math.min(0.78, ((r.x1 - r.x0) * 1.62) / s.length); return `<text x="${x}" y="${n(y - 0.05)}" font-size="${n(k)}" font-weight="700">${s}</text><text x="${x}" y="${n(y + 0.85)}" font-size=".66">${r.area.toFixed(1)} m²</text>`; }).join("");
  return `<svg viewBox="0 0 ${n(X1 - X0)} ${n(Y1 - Y0)}" preserveAspectRatio="none" aria-hidden="true" style="background:#fff"><path d="${grid}" stroke="#dcebec" stroke-width=".03"/><path d="${thin + dim}" fill="none" stroke="#0b7a87" stroke-width=".06"/><path d="${solid}" fill="#0b2530"/><g fill="#0b2530" text-anchor="middle" font-family="Onest,sans-serif">${label}<text x="${X(14.6)}" y="${Y(-2.35)}" font-size=".72" fill="#0b7a87">27 400</text><text transform="translate(${X(-1.55)} ${Y(9.3)})rotate(-90)" font-size=".72" fill="#0b7a87">18 600</text></g></svg>`;
}

/** the same plan as thin lines on nothing: a watermark behind every storey of the page */
export function planLines() {
  let d = ""; const rect = (x0, y0, x1, y1) => { d += `M${X(x0)} ${Y(y1)}h${n(x1 - x0)}v${n(y1 - y0)}h${n(x0 - x1)}z`; };
  for (const [x0, y0, x1, y1, t] of plan.floor) { const h = t / 2, along = x0 !== x1; along ? rect(x0 - (t >= 0.3 ? h : 0), y0 - h, x1 + (t >= 0.3 ? h : 0), y0 + h) : rect(x0 - h, y0, x0 + h, y1); }
  for (const [x0, y0, x1, y1] of plan.balconies) rect(x0, y0, x1, y1); const [sx, sy, sw, sd] = plan.stairs[0]; for (let i = 0; i <= 14; i++) d += `M${X(sx - sw / 2)} ${Y(sy - sd / 2 + (sd * i) / 14)}h${sw}`;
  for (const [cx, cy, ang, , w] of plan.doors) d += Math.abs(ang) < 0.1 ? `M${X(cx - w / 2)} ${Y(cy)}v${-w}A${w} ${w} 0 0 1 ${X(cx + w / 2)} ${Y(cy)}` : `M${X(cx)} ${Y(cy - w / 2)}h${w}A${w} ${w} 0 0 0 ${X(cx)} ${Y(cy + w / 2)}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(X1 - X0)} ${n(Y1 - Y0)}"><path d="${d}" fill="none" stroke="#fff" stroke-width=".07"/></svg>`;
}

// ---- the paper notebook: the same sample accounts as on the app's screen ----
const hand = (s, x, y, size = 50, o = "") => `<text x="${x}" y="${y}" font-size="${size}" ${o}>${s}</text>`;
export const notebook = `<svg viewBox="0 0 1080 2400" preserveAspectRatio="xMidYMin slice" aria-hidden="true" style="background:#fdfbf0"><g stroke="#b9d3e6" stroke-width="3">${Array.from({ length: 28 }, (_, i) => `<path d="M0 ${250 + i * 78}h1080"/>`).join("")}</g><path d="M150 0v2400" stroke="#e58a8a" stroke-width="4"/><g fill="#d9d3c0">${[180, 700, 1220, 1740, 2160].map((y) => `<circle cx="62" cy="${y}" r="30"/>`).join("")}</g>
<ellipse cx="830" cy="1830" rx="172" ry="164" fill="none" stroke="#b98a4e" stroke-opacity=".34" stroke-width="22"/><g font-family="Caveat,'Segoe Print','Comic Sans MS',cursive" fill="#20358c" font-weight="600">
${hand("Tovar daftari", 190, 160, 104)}${hand("16.12", 180, 316)}${hand("Anvar, ichimlik", 340, 316, 72)}${hand("1 000 000", 720, 394, 80)}${hand("23-gacha!!", 340, 472, 62, 'fill="#c22b2b"')}
${hand("20.12", 180, 628)}${hand("Vali, un + makaron", 340, 628, 72)}${hand("2 000 000", 700, 706, 80)}${hand("berdim 1 200 000", 340, 784, 66)}${hand("+ 800 000 klik", 340, 862, 66)}<path d="M330 610q220 -40 560 20M330 690q300 30 600 -10M330 770q260 -30 470 10M330 850q200 20 430 -10" fill="none" stroke="#20358c" stroke-width="7"/>
${hand("23.12", 180, 1018)}${hand("Ali, yog‘, shakar", 340, 1018, 72)}${hand("1 500 000", 700, 1096, 80)}${hand("berdim 1 000 000", 340, 1174, 66)}${hand("qoldi 500 000 ?", 340, 1252, 72, 'fill="#c22b2b"')}
${hand("Jami qarz:", 190, 1486, 84)}${hand("1 300 000", 560, 1486, 84)}<path d="M550 1462q160 -30 330 6" fill="none" stroke="#c22b2b" stroke-width="10"/>${hand("1 600 000", 560, 1564, 84)}<path d="M550 1540q160 -30 330 6" fill="none" stroke="#c22b2b" stroke-width="10"/>${hand("1 500 000 ???", 560, 1660, 92, 'fill="#c22b2b"')}${hand("Anvarga tel qilish", 200, 1876, 76)}${hand("chekni topish...", 200, 1980, 76)}</g></svg>`;

// ---- covers for the works that have no screens to show ----
const cover = (bg, art) => `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="${bg}" d="M0 0h320v200H0z"/>${art}</svg>`;
const cells = (cols, rows, x, y, w, h, gap, hot) => Array.from({ length: cols * rows }, (_, i) => `<rect x="${x + (i % cols) * (w + gap)}" y="${y + Math.floor(i / cols) * (h + gap)}" width="${w}" height="${h}" rx="2" fill="${hot.includes(i) ? "#ffb43a" : "#2f4fb4"}"/>`).join("");
export const covers = {
  cloudguard: cover("#17276f", cells(9, 5, 14, 104, 28, 13, 5, [3, 11, 12, 24, 34]) + '<path d="M102 92a30 30 0 0 1 4 -60 44 44 0 0 1 82 -8 34 34 0 0 1 32 68z" fill="#fff"/><path d="M160 34l24 8v16q0 18 -24 28q-24 -10 -24 -28V42z" fill="#0b7a87"/><path d="M149 58l8 8 15 -16" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'),
  capri: cover("#123a44", [[24, 150], [40, 110], [40, 176], [56, 92], [40, 132], [24, 70], [24, 188], [40, 120]].map(([x, w], i) => `<rect x="${x}" y="${24 + i * 20}" width="${w}" height="9" rx="4" fill="${i === 3 ? "#ffb43a" : "#3f7f8c"}"/>`).join("") + '<circle cx="196" cy="92" r="46" fill="#0b2530" fill-opacity=".55" stroke="#fff" stroke-width="11"/><path d="M230 126l42 42" stroke="#fff" stroke-width="17" stroke-linecap="round"/><path d="M196 68v28M196 110v2" stroke="#ffb43a" stroke-width="11" stroke-linecap="round"/>'),
  mathai: cover("#fff3d6", cells(16, 10, 0, 0, 19, 19, 1, []).replace(/fill="[^"]+"/g, 'fill="#fffaf0"') + '<g stroke="#0b2530" stroke-width="4" stroke-linecap="round"><path d="M32 90H72M120 90H160"/></g><g fill="#0b2530" font-family="Onest,sans-serif" font-weight="700" font-size="34" text-anchor="middle"><text x="52" y="78">3</text><text x="52" y="126">4</text><text x="96" y="102">+</text><text x="140" y="78">1</text><text x="140" y="126">8</text><text x="186" y="102">=</text></g><rect x="212" y="38" width="80" height="106" rx="10" fill="#0b7a87"/><g fill="#fff" font-family="Onest,sans-serif" font-weight="800" font-size="36" text-anchor="middle"><text x="252" y="80">7</text><text x="252" y="132">8</text></g><path d="M230 91H274" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="292" cy="42" r="17" fill="#ffb43a"/><path d="M284 42l6 6 11-12" fill="none" stroke="#1e1400" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 172H296' + [24, 58, 92, 126, 160, 194, 228, 262, 296].map((x) => `M${x} 164v16`).join("") + '" stroke="#0b2530" stroke-width="3"/><circle cx="262" cy="172" r="9" fill="#ffb43a" stroke="#0b2530" stroke-width="3"/>'),
  tezyordam: cover("#e8f3f3", '<path d="M0 158h320v42H0z" fill="#b9d6d9"/><path d="M0 178h40M70 178h50M150 178h50M230 178h50" stroke="#fff" stroke-width="5"/><path d="M52 70h136v84H52z" fill="#fff"/><path d="M188 88h42q8 0 12 8l18 26v32h-72z" fill="#fff"/><path d="M200 98h26q5 0 8 5l11 19h-45z" fill="#0b7a87"/><path d="M52 128h208v12H52z" fill="#d93a2b"/><path d="M112 82h16v12h12v16h-12v12h-16v-12h-12V94h12z" fill="#d93a2b"/><rect x="150" y="58" width="28" height="12" rx="4" fill="#ffb43a"/><g fill="#0b2530"><circle cx="92" cy="156" r="18"/><circle cx="222" cy="156" r="18"/></g><g fill="#b9d6d9"><circle cx="92" cy="156" r="7"/><circle cx="222" cy="156" r="7"/></g><path d="M274 22a20 20 0 0 1 20 20q0 14 -20 34q-20 -20 -20 -34a20 20 0 0 1 20 -20z" fill="#d93a2b"/><circle cx="274" cy="42" r="8" fill="#fff"/>'),
  soc: cover("#0b1c22", [120, 168, 96, 210, 150, 186, 110].map((w, i) => `<rect x="20" y="${22 + i * 24}" width="34" height="10" rx="3" fill="#2f7f8c"/><rect x="62" y="${22 + i * 24}" width="${w}" height="10" rx="3" fill="${i === 3 ? "#ffb43a" : "#35505a"}"/>`).join("") + '<path d="M12 87h292v22H12z" fill="none" stroke="#ffb43a" stroke-width="3"/><path d="M232 176h60M232 176l14 -10M232 176l14 10" stroke="#ffb43a" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  talim: cover("#f0e6d2", '<path d="M26 24h124v152H26z" fill="#fff"/><path d="M26 24h12v152H26z" fill="#d93a2b"/><g stroke="#0b7a87" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M54 54l7 7 12 -13M54 88l7 7 12 -13M54 122l7 7 12 -13"/></g><g fill="#cfd9db"><rect x="86" y="52" width="50" height="9" rx="4"/><rect x="86" y="86" width="42" height="9" rx="4"/><rect x="86" y="120" width="50" height="9" rx="4"/><rect x="54" y="152" width="70" height="9" rx="4"/></g><path d="M172 118h42v58h-42z" fill="#8fc7cd"/><path d="M214 84h42v92h-42z" fill="#ffb43a"/><path d="M256 136h42v40h-42z" fill="#e0a58a"/><g fill="#0b2530"><circle cx="193" cy="96" r="13"/><circle cx="235" cy="60" r="15"/><circle cx="277" cy="114" r="13"/></g><path d="M224 40l5 -14 6 9 6 -9 5 14z" fill="#d93a2b"/>'),
};
