// The crew draws pictures: a picture is turned into pencil lines, every hand draws the lines of its own patch and then paints it.
export const ARROW = new Path2D("M3 2l6.4 19 3.1-7.8L20.6 10z"), INKS = ["#0d7a86", "#2467d8", "#e2552d", "#7a4fd0", "#17845a", "#d4387a", "#b0561a", "#3a4fc4"];
const sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) }), ease = (k) => k * k * (3 - 2 * k);

/** pencil lines of a picture (edges, thinned to one pixel and joined), in pixels of a w × h copy */
function trace(src, [sx, sy, sw, sh], w, h) {
  const c = sheet(w, h), x = c.getContext("2d", { willReadFrequently: true }); x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.drawImage(src, sx, sy, sw, sh, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, g = new Float32Array(w * h), m = new Float32Array(w * h), dir = new Uint8Array(w * h);
  for (let i = 0; i < g.length; i++) g[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.55 + d[i * 4 + 2] * 0.15; const hist = new Uint32Array(512);
  for (let y = 1; y < h - 1; y++) for (let u = 1; u < w - 1; u++) { const i = y * w + u, a = g[i - w - 1], b = g[i - w], e = g[i - w + 1], f = g[i - 1], k = g[i + 1], l = g[i + w - 1], n = g[i + w], o = g[i + w + 1], gx = e + 2 * k + o - a - 2 * f - l, gy = l + 2 * n + o - a - 2 * b - e; m[i] = Math.hypot(gx, gy); const t = (Math.atan2(gy, gx) / Math.PI) * 4 + 8.5; dir[i] = Math.floor(t) % 4; hist[Math.min(511, m[i] >> 1)]++; }
  let min = 511, sum = 0; while (min > 14 && (sum += hist[min]) < w * h * 0.24) min--; min *= 2; const step = [1, w + 1, w, w - 1], edge = new Uint8Array(w * h); for (let i = w + 1; i < m.length - w - 1; i++) if (m[i] > min && m[i] >= m[i - step[dir[i]]] && m[i] > m[i + step[dir[i]]]) edge[i] = 1;
  const near = [1, -1, w, -w, w + 1, w - 1, -w + 1, -w - 1], walk = (i) => { const out = []; for (;;) { const n = near.find((q) => edge[i + q]); if (n === undefined) return out; i += n; edge[i] = 0; out.push(i % w, Math.floor(i / w)); } }, lines = [];
  for (let i = 0; i < edge.length; i++) if (edge[i]) { edge[i] = 0; const a = walk(i), b = walk(i), l = []; for (let k = a.length - 2; k >= 0; k -= 2) l.push(a[k], a[k + 1]); l.push(i % w, Math.floor(i / w), ...b); if (l.length >= 8) lines.push(l); }
  return lines.sort((p, q) => q.length - p.length).slice(0, 1800);
}

/** a drawing in progress: draw(k) brings it to the point k (0…1); heads[i] is where the hand i is now */
export function studio(src, crop, w, h, hands) {
  const tw = Math.min(400, Math.max(120, Math.round(w * 0.62))), th = Math.max(20, Math.round((tw * h) / w)), k = w / tw, cols = Math.max(1, Math.round(Math.sqrt((hands * w) / h))), rows = Math.max(1, Math.round(hands / cols)), n = cols * rows, cw = w / cols, ch = h / rows, patch = Array.from({ length: n }, () => []);
  for (const l of trace(src, crop, tw, th)) { const mid = (l.length >> 2) * 2, c = Math.min(cols - 1, Math.floor((l[mid] * k) / cw)), r = Math.min(rows - 1, Math.floor((l[mid + 1] * k) / ch)); patch[r * cols + c].push(l); }
  const work = patch.map((list, i) => { let x = ((i % cols) + 0.5) * cw, y = (Math.floor(i / cols) + 0.5) * ch, sum = 0; const p = [[x, y, 0, 0]], left = list.slice(); while (left.length) { let b = 0, best = 1e9; for (let j = 0; j < Math.min(left.length, 40); j++) { const e = Math.hypot(left[j][0] * k - x, left[j][1] * k - y); if (e < best) { best = e; b = j; } } const l = left.splice(b, 1)[0]; for (let j = 0; j < l.length; j += 2) { const u = (l[j] + 0.5) * k, v = (l[j + 1] + 0.5) * k, e = Math.hypot(u - x, v - y); sum += j ? e : e * 0.2; p.push([u, v, j ? 1 : 0, sum]); x = u; y = v; } } return { p, sum, at: 0, u: ((i % cols) + 0) * cw, v: Math.floor(i / cols) * ch }; });
  const heads = work.map((o) => [o.p[0][0], o.p[0][1]]), R = Math.max(ch / 3, cw / 7) * 0.82, passes = 3; let painted = 0;
  return { n, heads, draw(g, t) {
    const a = Math.min(1, t / 0.64), b = Math.max(0, (t - 0.62) / 0.38);
    if (a < 1 || !painted) { g.beginPath(); work.forEach((o, i) => { const to = o.sum * ease(a); while (o.at < o.p.length - 1 && o.p[o.at + 1][3] <= to) { const p = o.p[o.at], q = o.p[++o.at]; if (q[2]) { g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); } } if (!b) heads[i] = [o.p[o.at][0], o.p[o.at][1]]; }); g.strokeStyle = "#17343f"; g.lineWidth = Math.max(1, w / 560); g.lineCap = "round"; g.stroke(); }
    if (b > 0) { g.save(); g.beginPath(); for (let s = 0; s <= 4; s++) { const f = (painted + ((b - painted) * s) / 4) * passes, r = Math.min(passes - 1, Math.floor(f)), q = Math.min(1, f - r), x = (r % 2 ? 1 - q : q) * cw, y = ((r + 0.5) / passes) * ch; work.forEach((o, i) => { g.moveTo(o.u + x + R, o.v + y); g.arc(o.u + x, o.v + y, R, 0, 6.3); if (s === 4) heads[i] = [o.u + x, o.v + y]; }); } g.clip(); g.drawImage(src, ...crop, 0, 0, w, h); g.restore(); painted = b; }
    if (t >= 1) g.drawImage(src, ...crop, 0, 0, w, h);
  } };
}
export function arrow(g, x, y, size, color, line = "#fff") { g.save(); g.translate(x, y); g.scale(size / 22, size / 22); g.translate(-3, -2); g.fillStyle = color; g.fill(ARROW); if (line) { g.lineWidth = 1.7; g.strokeStyle = line; g.stroke(ARROW); } g.restore(); }
/** the part of a picture that object-fit: cover shows in a w × h box */
export function covered(iw, ih, w, h, px = 0.5, py = 0.5) { const s = Math.min(iw / w, ih / h), cw = w * s, ch = h * s; return [(iw - cw) * px, (ih - ch) * py, cw, ch]; }

// ---- pictures of the page: each is drawn once, when it comes into view ----
let busy = 0; const queue = [];
async function sketch(e) {
  const svg = e.tagName !== "IMG"; let src = e; if (svg) { const c = e.cloneNode(true); c.setAttribute("xmlns", "http://www.w3.org/2000/svg"); c.setAttribute("width", 640); c.setAttribute("height", 400); src = new Image(); src.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(c.outerHTML); } await src.decode(); const w = e.clientWidth || e.getBoundingClientRect().width, h = e.clientHeight || e.getBoundingClientRect().height, box = e.parentElement; if (w < 40 || h < 30) return;
  const q = Math.min(2, devicePixelRatio || 1), [px, py] = (getComputedStyle(e).objectPosition || "50% 50%").split(" ").map((v) => parseFloat(v) / 100), pic = sheet(w * q, h * q), top = sheet(w * q, h * q), g = pic.getContext("2d"), t = top.getContext("2d"); g.scale(q, q); t.scale(q, q); g.fillStyle = "#fbfdfd"; g.fillRect(0, 0, w, h); if (getComputedStyle(box).position === "static") box.style.position = "relative";
  const left = e.offsetLeft ?? 0, up = e.offsetTop ?? 0; for (const c of [pic, top]) { c.style.cssText = `position:absolute;left:${left}px;top:${up}px;width:${w}px;height:${h}px;z-index:2;pointer-events:none;border-radius:${getComputedStyle(e).borderRadius}`; box.append(c); }
  const art = studio(src, covered(src.naturalWidth || 640, src.naturalHeight || 400, w, h, px || 0, py || 0), w, h, Math.min(16, Math.max(5, Math.round((w * h) / 7500)))), ms = 850 + Math.min(450, w * 0.8), t0 = performance.now(); e.style.visibility = "";
  await new Promise((ok) => { const step = (now) => { const k = Math.min(1, Math.max(0, now - t0) / ms); art.draw(g, k); t.clearRect(0, 0, w, h); art.heads.forEach(([x, y], i) => arrow(t, x, y, Math.min(22, 13 + w / 60), INKS[i % 8])); if (k < 1) requestAnimationFrame(step); else ok(); }; requestAnimationFrame(step); });
  for (const c of [pic, top]) c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: "forwards" }).finished.then(() => c.remove());
}
async function next() { if (busy > 4 || !queue.length) return; busy++; const e = queue.shift(); try { await sketch(e); } catch { /* the picture is simply shown */ } e.style.visibility = ""; busy--; next(); }
export function drawPictures(list) { const io = new IntersectionObserver((x) => x.forEach((n) => { if (!n.isIntersecting) return; io.unobserve(n.target); queue.push(n.target); next(); }), { threshold: 0.35 }); for (const e of list) { if (e.tagName === "IMG") e.loading = "eager"; e.style.visibility = "hidden"; io.observe(e); } }
