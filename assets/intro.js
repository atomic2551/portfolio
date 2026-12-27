// The first visit: a crew of AI cursors draws the page on blank paper, the architect looks at it and opens the site with one click.
// Loaded only when it is going to be played. Any click, key or scroll skips it.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const io = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2), out = (k) => 1 - (1 - k) ** 3, line = (k) => k, soft = (k) => k * k * (3 - 2 * k), rnd = (a, b) => a + Math.random() * (b - a), mix = (a, b, k) => a + (b - a) * k;
const ARROW = '<svg viewBox="0 0 24 24"><path d="M3 2l6.4 19 3.1-7.8L20.6 10z" stroke-linejoin="round"/></svg>', INKS = ["#0d7a86", "#2467d8", "#e2552d", "#7a4fd0", "#17845a", "#d4387a", "#b0561a", "#3a4fc4"];
const PACE = 1.1, LIFT = 1.25, EACH = 0.34, SET = 0.52, NEXT = 2.35; // speed of the building work and the moments (seconds of the model's own clock) its storeys are lifted

/** words: names of the crew and the button; tower: promise of the 3D model or null; hour: where the sun stops; setTime(h) moves it */
export async function play({ words, photo, tower, hour, setTime, wide }) {
  // ---- time: when the run is over every waiting step is dropped at once ----
  let over = false, raf = 0, T = null, none = false; /* none: this browser cannot draw the model */ const steps = new Set(); let end; const ended = new Promise((ok) => { end = ok; });
  let box, grips; // the stage and the corners of the storeys, measured once a frame
  const grip = (i) => (grips[i] ||= T.grip(i)), beat = (t) => { raf = 0; if (over) return steps.clear(); box = stage.getBoundingClientRect(); grips = []; for (const s of [...steps]) if (s(t)) steps.delete(s); if (steps.size) raf = requestAnimationFrame(beat); };
  const add = (go) => new Promise((ok) => { steps.add((t) => go(t) && (ok(), true)); raf ||= requestAnimationFrame(beat); });
  const tween = (ms, fn, ease = io) => { const t0 = performance.now(); return add((t) => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); fn(ease(k)); return k === 1; }); }, wait = (ms) => tween(ms, () => {}), until = (test) => add(test);

  // ---- the page, piece by piece ----
  const P = Object.fromEntries(Object.entries({ logo: ".logo", nav: "#nav", langs: ".langs", theme: "#theme", burger: "#burger", cv: ".head .btn.main", me: ".me", h1: ".hero h1", lead: ".lead", b1: ".acts .btn:nth-child(1)", b2: ".acts .btn:nth-child(2)", b3: ".acts .btn:nth-child(3)", avail: ".avail", floors: "#floors", annex: "#annex", note: ".hero-foot p", sun: ".sun" }).map(([k, s]) => [k, $(s)]));
  const first = $$(".hero h1 .brick"), second = $$(".hero h1 .draft"), said = [...first, ...second].map((w) => w.textContent), stage = $("#stage"), low = () => innerHeight;
  const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.top < low() - 10; }, show = (...e) => e.forEach((x) => { x.classList.remove("wait"); x.style.clipPath = ""; }), hide = (...e) => e.forEach((x) => x.classList.add("wait"));
  /** the place a piece really takes: its words and pictures, not the empty rest of the column */
  const fit = (e) => { if (!e.matches(".me, .avail, .lead, .hero-foot p, .logo")) return e.getBoundingClientRect(); const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
  const layer = Object.assign(document.createElement("div"), { id: "layer" }), div = (cls, html = "") => { const e = document.createElement("div"); e.className = cls; e.innerHTML = html; return e; }; layer.setAttribute("aria-hidden", "true"); document.body.append(layer);
  const skip = Object.assign(document.createElement("button"), { type: "button", className: "skip-intro", textContent: words.skip }); document.body.append(skip);

  // ---- hands ----
  const crew = [], put = (c, x = c.x, y = c.y) => { c.x = x; c.y = y; c.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; };
  function hand(name, i = crew.length, cls = name ? "" : "small") { const s = i % 4, c = { name, x: s === 0 ? -70 : s === 1 ? innerWidth + 50 : rnd(0, innerWidth), y: s === 2 ? -60 : s === 3 ? low() + 50 : rnd(0, low()), color: cls === "boss" ? "#ffb43a" : INKS[i % INKS.length] }; c.e = div("cur " + cls, ARROW + (name ? `<span>${cls === "boss" ? `<img src="${photo}" alt="">` : ""}${name}</span>` : "")); c.e.style.setProperty("--c", c.color); layer.append(c.e); put(c); crew.push(c); return c; }
  /** slow enough for the eye to follow: the time grows with the distance */
  function move(c, x, y, ms, ease = io) { const a = c.x, b = c.y, dx = x - a, dy = y - b, bend = rnd(-0.2, 0.2); ms ??= Math.min(1000, 360 + Math.hypot(dx, dy) * 0.5); return tween(ms, (k) => { const s = Math.sin(Math.PI * k) * bend; put(c, a + dx * k - dy * s, b + dy * k + dx * s); }, ease); }
  /** drags a frame over a piece of the page; the piece appears inside it */
  async function drag(c, e, ms) {
    if (!seen(e)) return show(e); const r = fit(e), W = e.getBoundingClientRect().width, f = div("frame", "<i></i><i></i><i></i><i></i><em></em>"), t = $("em", f); await move(c, r.left - 4, r.top - 4); f.style.cssText = `--c:${c.color};left:${r.left - 4}px;top:${r.top - 4}px`; layer.append(f); e.style.clipPath = "inset(0 100% 100% 0)"; e.classList.remove("wait");
    await tween(ms, (k) => { const w = (r.width + 8) * k, q = Math.min(1, k * 1.15), h = (r.height + 8) * q; f.style.width = w + "px"; f.style.height = h + "px"; t.textContent = `${Math.round(w)} × ${Math.round(h)}`; e.style.clipPath = `inset(0 ${W - r.width * k}px ${(1 - q) * 100}% 0)`; put(c, r.left - 4 + w, r.top - 4 + h); }); e.style.clipPath = ""; tween(420, (k) => { f.style.opacity = 1 - k; }).then(() => f.remove());
  }
  /** types words letter by letter; `lost` counts from the end: the letter it forgets */
  async function type(c, list, ms, lost) {
    const letters = list.flatMap((w) => { const s = [...w.textContent].map((x) => { const e = document.createElement("i"); e.textContent = x; e.style.cssText = "font-style:normal;visibility:hidden"; return e; }); w.replaceChildren(...s); return s; }), gone = lost ? letters[letters.length - lost] : null; show(...list); if (gone) gone.style.display = "none"; const L = letters.filter((x) => x !== gone), r0 = L[0].getBoundingClientRect(); await move(c, r0.left, r0.bottom - 8);
    const caret = div("caret"); caret.style.setProperty("--c", c.color); layer.append(caret); let n = 0; await tween(ms, (k) => { const to = Math.round(k * L.length); while (n < to) L[n++].style.visibility = "visible"; const r = L[Math.max(0, n - 1)].getBoundingClientRect(); caret.style.left = r.right + 2 + "px"; caret.style.top = r.top + 6 + "px"; caret.style.height = r.height - 10 + "px"; put(c, r.right + 6, r.bottom - 8); }, line); caret.remove(); return gone;
  }
  /** a text block, line by line */
  async function lay(c, e, ms) { if (!seen(e)) return show(e); const g = document.createRange(); g.selectNodeContents(e); const rows = [...g.getClientRects()], b = e.getBoundingClientRect(), n = rows.length; await move(c, b.left, b.top + 12); e.classList.remove("wait"); await tween(ms, (k) => { const t = Math.min(n - 0.001, k * n), i = Math.floor(t), q = rows[i], y0 = q.top - b.top - 3, y1 = q.bottom - b.top + 5, x = q.left - b.left + q.width * (t - i); e.style.clipPath = `polygon(0 0,100% 0,100% ${y0}px,${x}px ${y0}px,${x}px ${y1}px,0 ${y1}px)`; put(c, b.left + x, q.bottom - 8); }, line); e.style.clipPath = ""; }
  async function rows(c, panel, ms) { const li = $$("li", panel); if (!seen(panel)) return show(panel); hide(...li); await drag(c, panel, 520); await tween(ms, (k) => { const i = Math.min(li.length - 1, Math.floor(k * li.length)); for (let j = 0; j <= i; j++) li[j].classList.remove("wait"); const r = li[i].getBoundingClientRect(); put(c, r.left + r.width * (0.35 + 0.35 * Math.abs(Math.sin(k * li.length * 1.5))), r.top + r.height * 0.6); }, line); show(...li); }
  /** a hand that is done waits in the air round the building, off the words */
  const rest = (c, i) => { const s = stage.getBoundingClientRect(), a = (i / 8) * Math.PI * 2 + 0.3; return move(c, (wide ? innerWidth * 0.6 : innerWidth * 0.36) + Math.cos(a) * innerWidth * (wide ? 0.14 : 0.24), Math.min(low() - 80, s.top + s.height * 0.5) + Math.sin(a) * Math.min(270, s.height * 0.32)); };
  const clock = () => T.built * 5, lifted = (i) => (i < 8 ? LIFT + i * EACH : NEXT + (i - 8) * 0.3);
  /** an unnamed hand that carries a storey down by one of its corners */
  async function carry(i, corner) { const from = lifted(i); await until(() => clock() >= from - 1); const c = hand(), a = c.x, b = c.y, t0 = clock(); await until(() => { const k = soft(Math.min(1, (clock() - t0) / 0.95)), [x, y] = grip(i)[corner]; put(c, mix(a, box.left + x - 6, k), mix(b, box.top + y - 4, k)); return clock() >= from + SET + 0.05; }); await wait(140); await move(c, c.x + rnd(-240, 240), Math.max(70, c.y - rnd(30, 260)), 1300, soft); }
  /** a hand that pulls a guide line across the whole sheet */
  async function guide(i) { const e = P[["me", "b1", "floors", "lead", "avail", "annex"][i]], r = e.getBoundingClientRect(); if (!seen(e)) return; const c = hand(), up = i % 2, g = div("guide"), x = r.left - 14, y = r.top - 14; g.style.cssText = up ? `left:0;top:${y}px;height:2px;width:0` : `left:${x}px;top:0;width:2px;height:0`; layer.append(g); await move(c, up ? 0 : x, up ? y : 0); await tween(1300, (k) => { if (up) { g.style.width = innerWidth * k + "px"; put(c, innerWidth * k, y); } else { g.style.height = low() * k + "px"; put(c, x, low() * k); } }); tween(900, (k) => { g.style.opacity = 1 - k; }); await move(c, rnd(innerWidth * 0.3, innerWidth * 0.8), rnd(low() * 0.2, low() * 0.8), 1500, soft); }

  /** a hand that plants the trees round the building */
  async function plant(i) { const c = hand(); for (let n = 0; n < 3; n++) { const s = stage.getBoundingClientRect(), f = T.grip(0), [a, b] = [f[0], f[1]], t = (i * 0.37 + n * 0.29) % 1; await move(c, s.left + mix(a[0] - 90, b[0] + 130, t), Math.min(low() - 40, s.top + mix(a[1], b[1], t) + (i % 2 ? 95 : -70) + rnd(-25, 25)), 1050, soft); await wait(160); } await move(c, rnd(innerWidth * 0.35, innerWidth * 0.85), rnd(90, low() * 0.75), 1300, soft); }

  // ---- the performance ----
  async function perform() {
    const [w1, w2, w3, w4, w5, w6, w7, w8] = words.crew, t0 = performance.now(), scribe = hand(w1, 0); await wait(350); // one lonely hand writes the first word…
    const jobs = []; let half; const joined = new Promise((ok) => { half = ok; });
    jobs.push((async () => { setTimeout(half, 1150); await type(scribe, first, 1500); await lay(scribe, P.lead, 1600); await drag(scribe, P.avail, 400); rest(scribe, 0); })());
    await joined; tower.then((t) => { T = t; none = !t; if (none || over) return; t.build(PACE); for (let i = 0; i < 13; i++) for (let k = 0; k < (wide ? 3 : 1); k++) carry(i, wide ? k : i % 3); for (let i = 0; i < (wide ? 14 : 4); i++) plant(i); }); // …and then everybody comes
    for (let i = 0; i < (wide ? 6 : 3); i++) guide(i); const editor = hand(w2, 1), art = hand(w3, 2), grid = hand(w4, 5), dev = hand(w5, 3), draft = hand(w6, 7), qa = hand(w7, 6), light = hand(w8, 4);
    jobs.push(
      (async () => { const lost = await type(editor, second, 1600, words.lost); rest(editor, 1); const w = lost.parentNode; w.classList.add("typo"); await wait(250); const r = w.getBoundingClientRect(); await move(qa, r.right - 10, r.bottom - 12); w.classList.add("picked"); await wait(420); lost.style.display = lost.style.visibility = ""; w.classList.remove("typo"); await wait(300); w.classList.remove("picked"); rest(qa, 2); })(),
      (async () => { await drag(art, P.me, 700); await drag(art, P.b1, 480); await drag(art, P.b2, 480); await drag(art, P.b3, 360); rest(art, 3); })(),
      (async () => { await rows(grid, P.floors, 1400); await rows(grid, P.annex, 850); rest(grid, 4); })(),
      (async () => { await drag(dev, P.logo, 440); await drag(dev, P.nav, 650); await drag(dev, P.langs, 340); show(P.theme, P.burger); await drag(dev, P.cv, 400); rest(dev, 5); })(),
      (async () => { await lay(draft, P.note, 1600); rest(draft, 6); })(),
      (async () => { if (!seen(P.sun)) { show(P.sun); return void rest(light, 7); } await drag(light, P.sun, 560); const s = $("#sun").getBoundingClientRect(), y = s.top + s.height / 2, at = (h) => s.left + 15 + (s.width - 30) * (h / 23.9); await move(light, at(8.4), y); await tween(3000, (k) => { const h = mix(8.4, hour, k); setTime(h); put(light, at(h), y); }, soft); rest(light, 7); })(),
    );
    await Promise.all([...jobs, until(() => none || performance.now() > t0 + 11000 || (T && T.built > 0.985))]); show(...Object.values(P)); setTime(hour);
    // everybody gathers round one button and waits for the architect
    const cx = innerWidth / 2, cy = low() * (wide ? 0.6 : 0.55), go = div("launch", words.launch); go.style.top = cy + "px"; layer.append(go); layer.classList.add("hush"); skip.hidden = true; tween(420, (k) => { go.style.opacity = k; go.style.scale = 0.7 + 0.3 * k; }, out); const n = crew.length;
    await Promise.all(crew.map((c, i) => { const a = (i / n) * Math.PI * 2, d = i % 2 ? 1 : 1.32, rx = (wide ? 262 : 160) * d, ry = (wide ? 128 : 112) * d; return move(c, cx - 8 + Math.cos(a) * rx, cy - 8 + Math.sin(a) * ry, 660 + (i % 7) * 35); }));
    const me = hand(words.boss, 1, "boss"); put(me, innerWidth * 0.86, low() + 60); await move(me, cx + (wide ? 60 : -40), cy + 6, 1000); await wait(240); await tween(190, (k) => { go.style.scale = 1 - 0.1 * Math.sin(Math.PI * k); }, line);
    const x0 = me.x, y0 = me.y, R = Math.hypot(innerWidth, low()), ring = div("ring"); ring.style.left = x0 + "px"; ring.style.top = y0 + "px"; layer.append(ring); go.remove(); tween(1150, (k) => { ring.style.width = ring.style.height = 1.72 * R * k + "px"; });
    for (const c of crew) if (c !== me) { const a = Math.atan2(c.y - y0, c.x - x0 + 0.01) + rnd(-0.2, 0.2), x = c.x, y = c.y; tween(rnd(800, 1150), (k) => put(c, x + Math.cos(a) * R * k, y + Math.sin(a) * R * k), (k) => k * k); }
    wait(520).then(() => move(me, innerWidth * 0.86, -150, 760)); await unveil(`${x0}px ${y0}px`, R); await wait(160);
  }
  /** the click: colour spreads over the drawing in a circle */
  async function unveil(at, R) { const change = () => root.classList.remove("sketch"); if (!document.startViewTransition) { change(); return wait(500); } const v = document.startViewTransition(change); await v.ready.catch(() => {}); root.animate({ clipPath: [`circle(0px at ${at})`, `circle(${R}px at ${at})`] }, { duration: 1150, easing: "cubic-bezier(.45,0,.2,1)", pseudoElement: "::view-transition-new(root)", fill: "both" }); await v.finished.catch(() => {}); }

  // ---- begin, end, skip ----
  const off = new AbortController(); setTime(8.4); hide(...Object.values(P)); show(P.h1); hide(...first, ...second); root.classList.add("drawn", "sketch", "playing"); root.classList.remove("intro");
  const stop = () => { if (over) return; over = true; off.abort(); [...first, ...second].forEach((w, i) => { w.textContent = said[i]; w.classList.remove("typo", "picked"); }); show(...Object.values(P), ...$$("#dirs li"), ...first, ...second); root.classList.remove("sketch", "playing"); layer.remove(); skip.remove(); setTime(hour); tower.then((t) => { if (t && t.built < 1) t.build(1.6); }); end(); };
  for (const n of ["pointerdown", "wheel", "touchmove", "keydown"]) addEventListener(n, stop, { signal: off.signal, passive: true });
  perform().then(stop, (e) => { console.warn(e); stop(); }); return ended;
}
