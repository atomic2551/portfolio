// Behaviour of the page. The page reads fine without it; this file adds the crew of the first screen (ask.js), drawn pictures (draw.js) and the things to try.
import { ask } from "./ask.js?v=d2a41e64";
import { drawPictures } from "./draw.js?v=ad3352f1";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const D = JSON.parse($("#data").textContent), still = matchMedia("(prefers-reduced-motion: reduce)").matches, wide = matchMedia("(min-width: 900px)"), roomy = matchMedia("(min-width: 1180px)"), thrifty = navigator.connection?.saveData;
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
/** Calls back when an element comes into view or leaves it. */
const watch = (e, fn, threshold = 0.4) => new IntersectionObserver((x) => fn(x.at(-1).isIntersecting), { threshold }).observe(e);
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/** counts an element's number up (or down) to v */
function roll(e, v, show) { const from = e.rolled ?? 0, t0 = performance.now(); e.rolled = v; cancelAnimationFrame(e.frame); if (still) { e.textContent = show(v); return; } const step = (t) => { const k = Math.min(1, (t - t0) / 700), x = from + (v - from) * (1 - (1 - k) ** 3); e.textContent = show(k < 1 ? x : v); if (k < 1) e.frame = requestAnimationFrame(step); }; step(t0); }
if (!still) {
  const seen = new IntersectionObserver((x) => x.forEach((n) => { if (!n.isIntersecting) return; seen.unobserve(n.target); const e = n.target; e.classList.add("seen"); const m = e.dataset.n; if (m) { const text = e.dataset.t, sep = /\d[ \u202f](?=\d{3})/.test(text) ? " " : text.includes(",") ? "," : ""; roll(e, +m, (v) => text.replace(/\d(?:[\d ,]*\d)?/, Math.round(v).toString().replace(/\B(?=(\d{3})+$)/g, sep))); } }), { threshold: 0.6 });
  for (const e of $$(".nums b, .proofs b, .bars i")) { const text = e.textContent, m = /^\d(?:[\d ,]*\d)?(?=$| ?m²|%)/.exec(text.trim()); if (m && +m[0].replace(/\D/g, "") > 9) { e.dataset.t = text; e.dataset.n = m[0].replace(/\D/g, ""); } seen.observe(e); }
  for (const e of $$(".stamp, .town, .certs li, .bars")) seen.observe(e);
}

// ---- day and night ----
const themeBtn = $("#theme"), setTheme = (v) => { root.dataset.theme = v; themeBtn.setAttribute("aria-label", v === "dark" ? themeBtn.dataset.day : themeBtn.dataset.night); };
setTheme(root.dataset.theme); themeBtn.addEventListener("click", () => { setTheme(root.dataset.theme === "dark" ? "light" : "dark"); store.set("theme", root.dataset.theme); });

// ---- the first screen: a wish, the crew and the project behind it ----
// the page does not wait for the font, the big word waits up to 2.5 s for it
const sheet = $("#onest"), styled = new Promise((ok) => { if (sheet.media === "all") return ok(); sheet.addEventListener("load", ok); sheet.addEventListener("error", ok); setTimeout(ok, 2500); });
ask(D.ask, { still, font: styled.then(() => document.fonts.load("800 80px Onest", D.ask.word)).catch(() => {}) });
if (!still) drawPictures($$(".shots img, .works .pic img:not(.moving), .works .pic > svg, .phones .ph img, .kit img, .steps img, .certs .fr img"));

/** After a jump the floors that were passed finish loading and push the page down: stay at the door until that is over or the visitor moves. */
async function settle(to) {
  if (!to) return; const off = new AbortController(), pad = parseFloat(getComputedStyle(root).scrollPaddingTop); let last = -1, until = Infinity; setTimeout(() => off.abort(), 5000);
  for (const n of ["wheel", "pointerdown", "keydown", "touchstart", "hashchange"]) addEventListener(n, () => off.abort(), { signal: off.signal, passive: true });
  while (performance.now() < until) { await wait(90); if (off.signal.aborted) return; if (scrollY !== last) { last = scrollY; continue; } if (until === Infinity) until = performance.now() + 900; if (Math.abs(to.getBoundingClientRect().top - pad) > 2) { to.scrollIntoView({ behavior: "instant" }); last = scrollY; } }
  off.abort();
}
addEventListener("hashchange", () => { const id = decodeURIComponent(location.hash.slice(1)); if (id) settle(document.getElementById(id)); });

// ---- header and menu ----
const burger = $("#burger"), nav = $("#nav"), menu = (on) => { nav.classList.toggle("open", on); burger.setAttribute("aria-expanded", on); };
burger.addEventListener("click", () => menu(!nav.classList.contains("open"))); nav.addEventListener("click", () => menu(false)); addEventListener("keydown", (e) => { if (e.key === "Escape") menu(false); });
const spots = $$("main > section[id]"), mark = (id) => { for (const a of $$("a", nav)) a.toggleAttribute("aria-current", a.hash === "#" + id); };
{ const io = new IntersectionObserver((x) => x.forEach((e) => e.isIntersecting && mark(e.target.id)), { rootMargin: "-45% 0px -54% 0px" }); spots.forEach((s) => io.observe(s)); }

// ---- before / after line ----
for (const box of $$("[data-cmp]")) {
  const grip = $(".grip", box); let x = parseFloat(box.style.getPropertyValue("--x")), from = null, moved = false, used = false;
  const set = (v) => { x = Math.min(100, Math.max(0, v)); box.style.setProperty("--x", x + "%"); grip.setAttribute("aria-valuenow", Math.round(x)); };
  const at = (e) => { const b = box.getBoundingClientRect(); return ((e.clientX - b.left - box.clientLeft) / box.clientWidth) * 100; };
  box.addEventListener("pointerdown", (e) => { from = e.clientX; moved = false; used = true; if (grip.contains(e.target)) { moved = true; box.setPointerCapture(e.pointerId); } });
  box.addEventListener("pointermove", (e) => { if (from === null) return; if (!moved && Math.abs(e.clientX - from) > 5) { moved = true; box.setPointerCapture(e.pointerId); } if (moved) set(at(e)); });
  for (const n of ["pointerup", "pointercancel"]) box.addEventListener(n, () => { from = null; });
  box.addEventListener("click", (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  grip.addEventListener("keydown", (e) => { const d = { ArrowLeft: -4, ArrowDown: -4, ArrowRight: 4, ArrowUp: 4, Home: -100, End: 100 }[e.key]; if (d) { e.preventDefault(); used = true; set(x + d); } });
  // first it is only the drawing; when it comes into view the lines draw themselves and the program "builds" over them
  let shown = still; const end = +box.dataset.from; if (!still) set(100);
  watch(box, async (on) => { if (!on || shown) return; shown = true; box.classList.add("draws"); await wait(1150); const t0 = performance.now(); const step = (t) => { const k = Math.min(1, (t - t0) / 1700), e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; if (used) return; set(100 - (100 - end) * e - Math.sin(e * Math.PI) * 22); if (k < 1) requestAnimationFrame(step); }; if (!used) requestAnimationFrame(step); }, 0.45);
}

// ---- ArchiVision: a tap on a room of the plan starts the walk there ----
{
  const box = $("[data-walk]"), v = $("video", box), fig = $(".walk", box), btn = $(".round", box), now = $("[data-now]", box), spotsOf = $$("[data-room]", box), STEP = 3.52; let stopped = false, seen = -1;
  const load = () => { if (!v.src) { v.src = !wide.matches || thrifty ? v.dataset.small : v.dataset.src; v.loop = true; } };
  const play = () => { load(); v.play().catch(() => {}); };
  const go = (i) => { load(); stopped = false; v.currentTime = i * STEP + 0.04; play(); };
  const tell = () => { const i = Math.min(D.rooms.length - 1, Math.floor(v.currentTime / STEP)); if (i === seen) return; seen = i; now.textContent = D.rooms[i]; spotsOf.forEach((b) => b.classList.toggle("on", +b.dataset.room === i)); };
  const face = () => { fig.classList.toggle("playing", !v.paused); btn.setAttribute("aria-label", v.paused ? btn.dataset.go : btn.dataset.stop); };
  spotsOf.forEach((b) => b.addEventListener("click", () => { go(+b.dataset.room); if (!wide.matches) fig.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" }); }));
  btn.addEventListener("click", () => { if (v.paused) { stopped = false; play(); } else { stopped = true; v.pause(); } });
  v.addEventListener("timeupdate", tell); v.addEventListener("seeked", tell); v.addEventListener("play", face); v.addEventListener("pause", face);
  watch(fig, (on) => { if (!on) v.pause(); else if (!stopped && (v.src || (wide.matches && !still && !thrifty))) play(); });
}

// ---- Sayroq: the actor on stage ----
/** Two films lie on top of each other: a quiet loop and the gestures. */
function actor(box) {
  const img = $("img", box), [calm, acts] = $$("video", box), bubble = $(".bubble", box); let id = null, stop = null, seen = false;
  acts.addEventListener("timeupdate", () => { if (stop !== null && acts.currentTime >= stop) rest(); }); acts.addEventListener("ended", () => rest());
  const rest = () => { stop = null; acts.pause(); acts.classList.remove("on"); bubble.hidden = true; };
  calm.addEventListener("playing", () => calm.classList.add("on")); watch(box, (on) => { seen = on; if (on && id && !still) calm.play().catch(() => {}); else calm.pause(); }, 0.2);
  return {
    cast(who) { if (who === id) return; id = who; rest(); calm.classList.remove("on"); img.src = `${D.up}assets/sayroq/${who}.webp`; calm.src = `${D.up}assets/sayroq/${who}-idle.mp4`; acts.src = `${D.up}assets/sayroq/${who}-acts.mp4`; acts.preload = "auto"; if (seen && !still) calm.play().catch(() => {}); },
    async act(name, words) { const [from, len] = D.say.clips[id][name], who = id; acts.currentTime = from + 0.02; if (words) { bubble.textContent = words; bubble.hidden = false; } if (still) return wait(len * 1000).then(rest); await acts.play().catch(() => {}); acts.classList.add("on"); stop = from + len - 0.08; await wait(len * 1000 - 120); return who === id; },
  };
}
{
  const box = $("[data-say]"), W = D.say, desk = $("#desk"), hero = actor($(".actor", box)), tabs = $$("[data-lang]", box); let sound = null, turn = 0;
  const speak = async (l) => { const me = turn, text = l.words.map((w) => w[0]).join(" ") + l.end; sound?.pause(); sound = new Audio(`${D.up}assets/sayroq/${l.id}.mp3`); sound.play().catch(() => {}); await hero.act("talk", text); if (me === turn) hero.act("cheer", text); };
  const tie = (svg, a, b, k) => { const s = svg.getBoundingClientRect(), p = a.getBoundingClientRect(), q = b.getBoundingClientRect(), x0 = p.left + p.width / 2 - s.left, y0 = p.bottom - s.top + 3, x1 = q.left + q.width / 2 - s.left, y1 = q.top - s.top - 3, m = (y0 + y1) / 2; const l = document.createElementNS("http://www.w3.org/2000/svg", "path"); l.setAttribute("d", `M${x0} ${y0}C${x0} ${m} ${x1} ${m} ${x1} ${y1}`); l.setAttribute("pathLength", 1); l.setAttribute("stroke", ["", "#e39a14", "#35a052", "#2f7fd6"][k]); svg.append(l); };
  function lesson(l) {
    const uz = ["Menga", "yordam", "kerak"].map((w, i) => el("span", { className: `tile k${i + 1}`, textContent: w })), slots = l.words.map(() => el("span", { className: "slot" })), svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("class", "ties"); svg.setAttribute("aria-hidden", "true");
    const verdict = el("p", { className: "verdict", role: "status" }), again = el("button", { type: "button", className: "btn main", textContent: W.nextLang }), listen = el("button", { type: "button", className: "btn quiet", textContent: W.listen }), acts = el("p", { className: "acts", hidden: true }, again, listen); acts.style.margin = 0; let n = 0; const left = [];
    let mix = shuffle(l.words); if (mix.every((w, i) => w === l.words[i])) mix = [mix[1], mix[2], mix[0]];
    const pool = el("p", { className: "row pool" }, ...mix.map((w) => { const b = el("button", { type: "button", className: "tile" }, w[0]); if (w[2]) b.append(el("small", { textContent: w[2] })); b.addEventListener("click", () => pick(w, b)); return b; }));
    function pick(w, b) {
      if (!l.free && w !== l.words[n]) { b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); verdict.textContent = W.wrong; hero.act("oops"); return; }
      const t = el("span", { className: `tile k${w[1]}` }, w[0] + (n === 2 ? l.end : "")); if (w[2]) t.append(el("small", { textContent: w[2] })); slots[n].replaceWith(t); b.disabled = true; left.push([w, t]); n++; verdict.textContent = "";
      requestAnimationFrame(() => { svg.replaceChildren(); left.forEach(([x, y]) => tie(svg, uz[x[1] - 1], y, x[1])); });
      if (n === l.words.length) { verdict.textContent = `${W.right} ${l.note}`; pool.hidden = true; acts.hidden = false; speak(l); again.focus({ preventScroll: true }); }
    }
    again.addEventListener("click", () => choose(tabs[(tabs.findIndex((b) => b.dataset.lang === l.id) + 1) % tabs.length].dataset.lang)); listen.addEventListener("click", () => speak(l));
    desk.replaceChildren(el("p", { className: "soft", textContent: `${W.means}. ${W.ask}.` }), el("div", { className: "lesson" }, el("p", { className: "row uz" }, ...uz), el("p", { className: "row" }, ...slots), svg), pool, verdict, acts);
  }
  // ---- chess with the teacher ----
  const PUZZLES = [["8/5pp1/3P1Pr1/8/2P2PPk/4K3/6R1/1Q6", "b1h1"], ["8/8/1p4p1/k3Np2/2Q2P2/4P3/P5P1/3K4", "e5c6"], ["4k1r1/1p2P3/p2R1K2/1b4Bp/1P6/R5PP/P1r5/8", "d6d8"]]; let puzzle = 0;
  const sq = (f, r) => "abcdefgh"[f] + (r + 1), white = (p) => p && p === p.toUpperCase();
  /** where a white piece can go; own king's safety is not checked, the puzzles do not need it */
  function moves(b, s) {
    const f = "abcdefgh".indexOf(s[0]), r = +s[1] - 1, p = b[s], to = [], add = (x, y) => { if (x < 0 || x > 7 || y < 0 || y > 7 || white(b[sq(x, y)])) return false; to.push(sq(x, y)); return !b[sq(x, y)]; };
    const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], X4 = [[1, 1], [1, -1], [-1, 1], [-1, -1]], ray = (d) => d.forEach(([x, y]) => { for (let i = 1; add(f + x * i, r + y * i); i++); });
    if (p === "N") [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].forEach(([x, y]) => add(f + x, r + y)); if (p === "K") [...D4, ...X4].forEach(([x, y]) => add(f + x, r + y));
    if ("RQ".includes(p)) ray(D4); if ("BQ".includes(p)) ray(X4);
    if (p === "P") { if (!b[sq(f, r + 1)]) { to.push(sq(f, r + 1)); if (r === 1 && !b[sq(f, 3)]) to.push(sq(f, 3)); } for (const x of [f - 1, f + 1]) if (x >= 0 && x < 8 && b[sq(x, r + 1)] && !white(b[sq(x, r + 1)])) to.push(sq(x, r + 1)); }
    return to;
  }
  function chess() {
    const [fen, answer] = PUZZLES[puzzle], b = {}; fen.split("/").forEach((row, i) => { let f = 0; for (const c of row) if (+c) f += +c; else b[sq(f++, 7 - i)] = c; });
    const verdict = el("p", { className: "verdict", role: "status" }), next = el("button", { type: "button", className: "btn main", textContent: W.nextPuzzle, hidden: true }), board = el("div", { className: "board", role: "group", ariaLabel: W.chessTitle }); let from = null, done = false; const cell = {};
    const draw = () => { const can = from ? moves(b, from) : []; for (const s in cell) { const c = cell[s], p = b[s]; c.innerHTML = p ? D.pieces[p] : ""; c.className = ((s.charCodeAt(0) + +s[1]) % 2 ? "" : "dk") + (s === from ? " pick" : "") + (can.includes(s) ? " can" : "") + (done && answer.includes(s) ? " good" : ""); c.setAttribute("aria-label", s + (p ? " " + p : "")); c.tabIndex = !done && (white(p) || can.includes(s)) ? 0 : -1; } };
    for (let r = 7; r >= 0; r--) for (let f = 0; f < 8; f++) { const s = sq(f, r), c = (cell[s] = el("button", { type: "button" })); c.addEventListener("click", () => { if (done) return; if (white(b[s])) { from = s === from ? null : s; return draw(); } if (!from || !moves(b, from).includes(s)) return; if (from + s === answer) { b[s] = b[from]; delete b[from]; done = true; from = null; verdict.textContent = `${W.mate}!`; next.hidden = false; hero.act("clap"); } else { from = null; verdict.textContent = `${W.notMate}.`; hero.act("oops"); } draw(); }); board.append(c); }
    next.addEventListener("click", () => { puzzle = (puzzle + 1) % PUZZLES.length; chess(); hero.act("think"); }); draw();
    desk.replaceChildren(el("p", {}, el("b", { textContent: W.chessTitle }), el("br"), el("span", { className: "soft", textContent: W.chessAsk })), board, el("p", { className: "acts" }, verdict, next)); desk.lastChild.style.margin = 0;
  }
  function choose(id) { turn++; sound?.pause(); tabs.forEach((b) => { const on = b.dataset.lang === id; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; }); desk.setAttribute("aria-labelledby", "tab-" + id); hero.cast(id); if (id === "me") { chess(); hero.act("hello"); } else lesson(W.langs.find((l) => l.id === id)); }
  tabs.forEach((b, i) => { b.addEventListener("click", () => choose(b.dataset.lang)); b.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const t = tabs[(i + d + tabs.length) % tabs.length]; choose(t.dataset.lang); t.focus(); } }); });
  const io = new IntersectionObserver((x) => { if (x.at(-1).isIntersecting) { io.disconnect(); choose("en"); } }, { rootMargin: "300px" }); io.observe(box);
}

// ---- Nazoratchi: every sale takes its ingredients out of stock ----
{
  const box = $("[data-till]"), T = D.till, full = Object.fromEntries(T.stock.map((s) => [s[0], s[2]])), sp = (n) => Math.round(n).toLocaleString("en-US").replace(/,/g, "\u202f"), say = $("[role=status]", box), rows = Object.fromEntries($$("[data-item]", box).map((r) => [r.dataset.item, r])); let left, sales, cost;
  const price = Object.fromEntries(T.stock.map(([id, , , , p, loss]) => [id, p / (1 - loss / 100)])), missing = (need) => Object.entries(need).filter(([k, q]) => left[k] < q).map(([k]) => T.stock.find((s) => s[0] === k)[1]);
  const draw = () => {
    for (const [k, v] of Object.entries({ sales, cost, profit: sales - cost })) roll($(`[data-sum=${k}]`, box), v, sp);
    for (const [id, , , unit] of T.stock) { const r = rows[id], k = left[id] / full[id]; r.style.setProperty("--v", k); r.classList.toggle("low", k < 0.3); r.lastElementChild.textContent = left[id] <= 0 ? T.out : `${sp(left[id])} ${unit}`; }
    $$("[data-dish]", box).forEach((b, i) => b.setAttribute("aria-disabled", missing(T.dishes[i][2]).length > 0));
  };
  /** the ingredients leave their shelf and land in the dish */
  function fly(dish, items, sum) {
    const to = dish.getBoundingClientRect(), tx = to.left + to.width / 2, ty = to.top + to.height * 0.38; items.forEach((id, i) => {
      const icon = $("svg", rows[id]), r = icon.getBoundingClientRect(), c = icon.cloneNode(true); c.classList.add("flies"); Object.assign(c.style, { left: r.left + "px", top: r.top + "px" }); document.body.append(c); const dx = tx - r.left - 16, dy = ty - r.top - 16;
      c.animate([{ transform: "none" }, { transform: `translate(${dx * 0.55}px,${dy * 0.5 - 70}px) scale(1.7)`, offset: 0.55 }, { transform: `translate(${dx}px,${dy}px) scale(.6)`, opacity: 0.4 }], { duration: 560, delay: i * 70, easing: "cubic-bezier(.4,0,.5,1)", fill: "both" }).finished.finally(() => c.remove());
    });
    dish.animate([{ transform: "none" }, { transform: "scale(1.07)" }, { transform: "none" }], { duration: 300, delay: 460 }); const tag = el("b", { className: "earned", textContent: sum }); dish.append(tag); tag.animate([{ transform: "translate(-50%,10px)", opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: "translate(-50%,-46px)", opacity: 0 }], { duration: 1100, delay: 320, easing: "ease-out", fill: "both" }).finished.finally(() => tag.remove());
  }
  const reset = () => { left = { ...full }; sales = cost = 0; say.textContent = ""; draw(); };
  $$("[data-dish]", box).forEach((b, i) => b.addEventListener("click", () => {
    const [name, p, need, rest] = T.dishes[i], no = missing(need); if (no.length) { say.textContent = T.short + no.join(", ").toLowerCase(); return; }
    const before = Object.keys(need).filter((k) => left[k] / full[k] >= 0.3); for (const [k, q] of Object.entries(need)) { left[k] -= q; cost += q * price[k]; } sales += p; cost += rest; const low = before.filter((k) => left[k] / full[k] < 0.3).map((k) => T.stock.find((s) => s[0] === k)[1]);
    say.textContent = low.length ? `${low.join(", ")}: ${T.low}` : `${name}: +${sp(p)}`; draw(); if (!still) fly(b, Object.keys(need), "+" + sp(p));
  }));
  $("[data-reset]", box).addEventListener("click", reset); reset();
}

// ---- Kernella: a role card ----
{
  const box = $("[data-deal]"), card = $(".card", box), text = $("[role=status]", box), use = $(".front use", card), title = $(".front b", card), side = $(".front span span", card); let deck = shuffle(D.roles), at = 0;
  const lay = () => { const [id, name, s] = deck[at]; use.setAttribute("href", `${D.up}assets/kernella/people.svg#${id}`); title.textContent = name; side.textContent = s; };
  const turn = (open) => { card.setAttribute("aria-pressed", open); text.textContent = open ? `${deck[at][1]}. ${deck[at][3]}` : ""; };
  card.addEventListener("click", () => turn(card.getAttribute("aria-pressed") !== "true"));
  if (!still) { card.addEventListener("pointermove", (e) => { const b = card.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5; card.style.setProperty("--rx", `${-y * 16}deg`); card.style.setProperty("--ry", `${x * 20}deg`); card.style.setProperty("--gx", `${x * 100 + 50}%`); card.style.setProperty("--gy", `${y * 100 + 50}%`); }); card.addEventListener("pointerleave", () => { card.style.setProperty("--rx", "0deg"); card.style.setProperty("--ry", "0deg"); }); }
  $("[data-another]", box).addEventListener("click", async () => { if (card.getAttribute("aria-pressed") === "true") { turn(false); await wait(still ? 0 : 380); } if (++at >= deck.length) { deck = shuffle(D.roles); at = 0; } lay(); turn(true); }); lay();
}

// ---- AI SOC Analyzer: the attack unfolds program by program ----
{
  const box = $("[data-hunt]"), steps = $$(".chain li", box), ways = $$(".case ul li", box), sev = $(".sev", box), [found, cases] = $$(".sum b", box), again = $("button", box), level = sev.textContent, FOUND = [0, 0, 1, 2, 4, 4]; let turn = 0;
  const at = (i) => { steps.forEach((s, k) => s.classList.toggle("on", k <= i)); ways.forEach((w, k) => w.classList.toggle("on", i >= k + 2)); found.textContent = FOUND[i] ?? 0; cases.textContent = i > 1 ? 1 : 0; const end = i === steps.length - 1; box.classList.toggle("run", !end); sev.textContent = end ? level : sev.dataset.wait; };
  async function play() { const me = ++turn; again.hidden = false; again.style.visibility = "hidden"; at(-1); for (let i = 0; i < steps.length; i++) { await wait(i === 2 || i === 4 ? 1250 : 850); if (me !== turn) return; at(i); } await wait(400); if (me === turn) again.style.visibility = ""; }
  if (!still) { let shown = false; at(-1); watch(box, (on) => { if (on && !shown) { shown = true; play(); } }, 0.35); again.addEventListener("click", () => { again.blur(); play(); }); }
}

// ---- QALQON: is this message a scam? The scores were worked out by the project's own rules ----
{
  const box = $("[data-sms]"), T = D.sms, bubble = $("blockquote", box), [no, yes] = $$("[data-say]", box), num = $(".big b", box), says = $(".says", box), list = $(".score ul", box), next = $(".score button", box), rows = (why) => why.map(([w, s]) => el("li", {}, el("b", { textContent: `+${w}` }), s)); let i = 0;
  const show = () => { const [text, gloss] = T.list[i]; bubble.replaceChildren(el("p", { textContent: text }), ...(gloss ? [el("small", { textContent: gloss })] : [])); box.dataset.mood = ""; box.style.setProperty("--v", 0); num.textContent = "?"; num.rolled = 0; says.textContent = T.ask; list.replaceChildren(); next.hidden = true; for (const b of [no, yes]) { b.disabled = false; b.classList.remove("on"); } if (!still) bubble.animate([{ transform: "translateY(18px) scale(.94)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 360, easing: "cubic-bezier(.2,.9,.3,1.2)" }); };
  const answer = (scam, b) => { const [, , truth, score, why] = T.list[i], ok = scam === truth, band = score > 70 ? "danger" : score > 30 ? "care" : "safe"; no.disabled = yes.disabled = true; b.classList.add("on"); box.dataset.mood = band; box.style.setProperty("--v", score / 100); roll(num, score, (v) => String(Math.round(v))); says.replaceChildren(el("b", { textContent: `${T[band]}. ` }), ok ? T.right : truth ? T.wrong : T.wrongSafe); list.replaceChildren(...(why.length ? rows(why) : [el("li", { textContent: T.clean })])); next.hidden = false; };
  no.addEventListener("click", () => answer(false, no)); yes.addEventListener("click", () => answer(true, yes)); next.addEventListener("click", () => { i = (i + 1) % T.list.length; show(); yes.focus({ preventScroll: true }); });
}

// ---- the receiver of LAST SIGNAL: the visitor tunes it, the closer to a station the clearer its voice ----
{
  const box = $("[data-radio]"), T = D.radio, dial = $("input", box), digits = $("output", box), cv = $("canvas", box), g = cv.getContext("2d"), bars = $$(".level i", box), name = $("[data-station]", box), says = $(".heard span", box), who = $(".heard b", box), count = $("[data-count]", box), btn = $(".tray .btn", box), sky = $(".sky", box), found = new Set(); let mhz = 93, now = null, clear = 0, loud = false, seen = false, raf = 0, hiss = null, tuned = 0;
  const WIDTH = 0.7, voices = T.stations.map((s) => s[2] && Object.assign(new Audio(), { preload: "none", src: `${D.up}assets/signal/${s[2]}.mp3` }));
  /** static is made here, the voices are the game's own */
  const noise = () => { const a = new (window.AudioContext || window.webkitAudioContext)(), b = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = Object.assign(a.createBufferSource(), { buffer: b, loop: true }), f = Object.assign(a.createBiquadFilter(), { type: "bandpass" }), v = a.createGain(); f.frequency.value = 1700; f.Q.value = 0.5; v.gain.value = 0; s.connect(f).connect(v).connect(a.destination); s.start(); return { a, v }; };
  const mix = () => { const on = loud && seen && !document.hidden; if (hiss) hiss.v.gain.setTargetAtTime(on ? 0.13 * (1 - clear * 0.93) : 0, hiss.a.currentTime, 0.06); voices.forEach((v, i) => { if (!v) return; if (on && i === now && clear > 0.25) { v.volume = Math.min(1, clear ** 2); if (v.paused && v.dataset.at !== String(tuned)) { v.dataset.at = tuned; v.currentTime = 0; v.play().catch(() => {}); } } else if (!v.paused) v.pause(); }); };
  const tune = () => {
    mhz = +dial.value; digits.textContent = mhz.toFixed(1); let best = null, k = 0; T.stations.forEach(([f], i) => { const q = 1 - Math.abs(mhz - f) / WIDTH; if (q > k) { k = q; best = i; } }); if (best !== now) { now = best; tuned++; } clear = k; const locked = k > 0.78; bars.forEach((b, i) => b.classList.toggle("on", i < Math.max(1, Math.round(k * 5)))); box.classList.toggle("locked", locked); name.textContent = locked ? T.stations[now][1] : "";
    if (locked) { const [, label, , text] = T.stations[now]; who.textContent = label; if (says.textContent !== text) says.textContent = text; if (!found.has(now)) { found.add(now); count.textContent = found.size === 5 ? T.all : T.found.replace("{n}", found.size); if (now === 4 && !still) { sky.classList.remove("flash"); void sky.offsetWidth; sky.classList.add("flash"); } } } else { who.textContent = ""; says.textContent = k > 0.2 ? T.near : found.size || mhz !== 93 ? T.noise : T.hint; } mix(); kick();
  };
  const size = () => { const q = Math.min(2, devicePixelRatio || 1); cv.width = cv.clientWidth * q; cv.height = cv.clientHeight * q; };
  const wave = (t) => { raf = 0; const w = cv.width, h = cv.height, n = 90; g.clearRect(0, 0, w, h); g.beginPath(); for (let i = 0; i <= n; i++) { const e = Math.sin((i / n) * Math.PI), y = h / 2 + e * h * (0.3 * clear * Math.sin(i * 0.28 + t * 0.008) + (still ? 0.1 * Math.sin(i * 1.7) : 0.38 * (Math.random() - 0.5)) * (1 - clear * 0.94)); g[i ? "lineTo" : "moveTo"]((i / n) * w, y); } g.lineWidth = Math.max(1.5, h / 28); g.lineJoin = "round"; g.strokeStyle = now === 4 && clear > 0.78 ? "#ff9478" : "#7cfc9a"; g.stroke(); if (seen && !still) raf = requestAnimationFrame(wave); }, kick = () => { raf ||= requestAnimationFrame(wave); };
  dial.addEventListener("input", tune); btn.addEventListener("click", () => { loud = !loud; if (loud) { try { hiss ||= noise(); hiss.a.resume(); } catch { hiss = null; } tuned++; } btn.textContent = loud ? T.mute : T.sound; btn.setAttribute("aria-pressed", loud); mix(); }); voices.forEach((v) => v && v.addEventListener("ended", () => setTimeout(() => { tuned++; mix(); }, 1400)));
  watch(box, (on) => { seen = on; mix(); if (on) { size(); kick(); } }, 0.15); addEventListener("resize", () => { size(); kick(); }); document.addEventListener("visibilitychange", mix); size(); tune();
}

// ---- contact: the message is written here and sent from the visitor's own Telegram or mail ----
{
  const form = $("#write"), msg = $("#msg"), mail = $("#mail"), copy = $("#copy"), address = mail.getAttribute("href"), chips = $$(".chips button", form);
  const sync = () => { mail.href = `${address}?body=${encodeURIComponent(msg.value)}`; }; msg.addEventListener("input", sync); sync();
  chips.forEach((b) => b.addEventListener("click", () => { chips.forEach((c) => { c.classList.toggle("on", c === b); c.setAttribute("aria-pressed", c === b); }); msg.value = b.dataset.msg; sync(); }));
  form.addEventListener("submit", (e) => { e.preventDefault(); window.open(`${form.action}?text=${encodeURIComponent(msg.value)}`, "_blank", "noopener"); });
  copy.addEventListener("click", async () => { try { await navigator.clipboard.writeText(msg.value); } catch { msg.select(); document.execCommand("copy"); } const t = copy.textContent; copy.textContent = copy.dataset.done; await wait(1600); copy.textContent = t; });
  const v = $(".door video"), wave = (name) => { if (still) return; if (!v.src) v.src = v.dataset.src; const [a, len] = D.say.clips.me[name]; v.currentTime = a + 0.02; v.play().catch(() => {}); clearTimeout(wave.t); wave.t = setTimeout(() => v.pause(), len * 1000 - 100); };
  let greeted = false; watch($(".door"), async (on) => { if (!on || greeted) return; greeted = true; $(".door").classList.add("open"); await wait(still ? 0 : 750); wave("hello"); }, 0.5); $(".door").addEventListener("click", () => wave(Math.random() < 0.5 ? "thumb" : "hello"));
}

// ---- the farewell: the crew of the opening spells "RAHMAT" (thank you), the owner clicks and it becomes the name ----
const INKS = ["#0d7a86", "#2467d8", "#e2552d", "#7a4fd0", "#17845a", "#d4387a", "#b0561a", "#3a4fc4"], ARROW = "M3 2l6.4 19 3.1-7.8L20.6 10z", smooth = "cubic-bezier(.6,0,.2,1)";
const hand = (name, color, boss) => { const e = el("div", { className: "cur" + (boss ? " boss" : ""), innerHTML: `<svg viewBox="0 0 24 24"><path d="${ARROW}" stroke-linejoin="round"/></svg><span></span>` }); e.style.setProperty("--c", color); $("span", e).append(...(boss ? [el("img", { src: `${D.up}assets/img/photo-160.webp`, alt: "" })] : []), name); return e; };
const glide = (e, from, to, ms, ease = smooth) => e.animate([{ transform: `translate(${from[0]}px,${from[1]}px)` }, { transform: `translate(${(from[0] + to[0]) / 2 + (to[1] - from[1]) * 0.18}px,${(from[1] + to[1]) / 2 - (to[0] - from[0]) * 0.12}px)`, offset: 0.55 }, { transform: `translate(${to[0]}px,${to[1]}px)` }], { duration: ms, easing: ease, fill: "forwards" }).finished;

// ---- the dormitory: a student's request travels to the admin's phone and the answer comes back (rules of the app: 5 open requests, a student sees only their own) ----
{
  const box = $("[data-dorm]"), T = D.dorm, form = $("form", box), text = $("textarea", form), chips = $$(".chips button", form), [mine, all] = $$("ul", box), says = $(".says", box), list = [{ ...T.other, state: "in_progress", there: true }]; let kind = 0;
  const say = (k) => { says.textContent = T.says[k]; };
  const row = (r, state, admin) => { const next = { new: ["in_progress", T.take], in_progress: ["done", T.solve] }[state], li = el("li", {}, el("p", {}, el("b", { textContent: T.kinds[r.kind][0] }), el("i", { className: state, textContent: T.states[state] })), el("p", { textContent: r.text }), el("small", { textContent: r.room })); r[admin ? "a" : "s"] = li; if (admin && next) { const b = el("button", { type: "button", className: "btn", textContent: next[1] }); b.addEventListener("click", () => answer(r, next[0])); li.append(b); } return li; };
  const student = () => mine.replaceChildren(...list.filter((r) => r.own).map((r) => row(r, r.seen))), admin = () => all.replaceChildren(...list.filter((r) => r.there).map((r) => row(r, r.state, true)));
  /** a cursor of the crew carries the message from one phone to the other */
  const carry = async (from, to, label, color) => { if (still) return; const b = box.getBoundingClientRect(), at = (e) => { const r = e.getBoundingClientRect(); return [r.left - b.left + r.width / 2, r.top - b.top + Math.min(r.height / 2, 60)]; }, c = hand(label, color); box.append(c); await glide(c, at(from), at(to), 1100).catch(() => {}); c.remove(); };
  const pick = (i) => { if (!text.value.trim() || text.value === T.kinds[kind][1]) text.value = T.kinds[i][1]; kind = i; chips.forEach((c, n) => { c.classList.toggle("on", n === i); c.setAttribute("aria-pressed", n === i); }); };
  chips.forEach((c, i) => c.addEventListener("click", () => pick(i)));
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); const said = text.value.trim(); if (!said) return text.focus(); if (list.filter((r) => r.own && r.state !== "done").length >= 5) return say("limit");
    const r = { own: true, room: T.room, kind, text: said, state: "new", seen: "new" }; list.unshift(r); student(); r.s.classList.add("new"); mine.scrollTop = 0; text.value = T.kinds[kind][1]; pick((kind + 1) % T.kinds.length);
    if (!wide.matches) all.parentElement.scrollIntoView({ block: "end", behavior: still ? "auto" : "smooth" });
    await carry(r.s, all, T.carry, "#2467d8"); r.there = true; admin(); r.a.classList.add("new"); all.scrollTop = 0; say("sent");
  });
  async function answer(r, state) {
    r.state = state; admin(); ($("button", r.a) || says).focus({ preventScroll: true }); if (!r.own) return say("other");
    await carry(r.a, r.s, T.answer, "#17845a"); r.seen = state; student(); r.s.classList.add("new"); say(state);
  }
  admin();
}

{
  const box = $("#thanks"), cv = $("canvas", box), g = cv.getContext("2d"), shape = new Path2D(ARROW), me = hand(D.you, "#ffb43a"); $("span", me).style.color = "#1e1400"; let W = 0, H = 0, dots = [], shift = 0, shiftTo = 0, raf = 0, last = 0, mouse = null, act = 0, size = 16, joint = 0, hit = [0, 0], since = 0, spread = 0; const paint = $(".paint", box); me.style.opacity = 0; me.style.zIndex = 3; box.append(me); box.classList.add("bare");
  /** places a cursor on every cell of the letters */
  function spell() {
    W = box.clientWidth; H = box.clientHeight; const q = Math.min(2, devicePixelRatio || 1); cv.width = W * q; cv.height = H * q; g.setTransform(q, 0, 0, q, 0, 0);
    const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true }); c.width = W; c.height = H; const two = W < 700, word = two ? "RAHMAT" : "RAHMATJON"; let px = 400; do { px -= 4; x.font = `800 ${px}px Onest, sans-serif`; } while (x.measureText(word).width > W * (W > 1200 ? 0.8 : 0.88) || px > H * 0.52); x.textBaseline = "middle"; const full = x.measureText(word).width, x0 = (W - full) / 2, y0 = H * (two ? 0.3 : 0.42), y1 = y0 + px * 0.98, bottom = two ? y1 : y0; joint = two ? W * 0.62 : x0 + x.measureText("RAHMAT").width; shift = shiftTo = two ? 0 : (x0 + full - joint) / 2; x.fillText(word, x0, y0); if (two) x.fillText("JON", (W - x.measureText("JON").width) / 2, y1); // a phone gets two lines
    const d = x.getImageData(0, 0, W, H).data, step = Math.max(6.2, px / 15.5); size = step * 1.5; const old = dots; dots = []; for (let r = 0, yy = y0 - px * 0.42; yy < bottom + px * 0.42; yy += step, r++) for (let xx = x0 + (r % 2 ? step / 2 : 0); xx < x0 + full; xx += step) if (d[(Math.round(yy) * W + Math.round(xx)) * 4 + 3] > 120) { const own = two ? yy > (y0 + y1) / 2 : xx > joint || (xx > joint - px * 0.09 && yy > y0 + px * 0.05), s = Math.floor(Math.random() * 4), p = old[dots.length]; dots.push({ tx: xx, ty: yy, own, x: p?.x ?? (s === 0 ? -40 : s === 1 ? W + 40 : Math.random() * W), y: p?.y ?? (s === 2 ? -40 : s === 3 ? H + 40 : Math.random() * H), vx: 0, vy: 0, wait: Math.random() * 1.3, c: own ? "#ffb43a" : INKS[Math.floor(Math.random() * 8)], a: Math.random() * 6.28 }); }
    if (act === 2 || still) shift = shiftTo = 0; if (still) for (const p of dots) { p.x = p.tx; p.y = p.ty; p.wait = 0; }
  }
  function frame(t) {
    raf = 0; const dt = Math.min(0.033, last ? (t - last) / 1000 : 0.016); last = t; let busy = Math.abs(shiftTo - shift) > 0.3; shift += (shiftTo - shift) * (1 - Math.exp(-4 * dt)); g.clearRect(0, 0, W, H); const k = size / 22, far = Math.hypot(W, H); if (act === 2 && spread < far) { const q = still ? 1 : Math.min(1, (t - since) / 1250); spread = far * (q * q * (3 - 2 * q)); paint.style.clipPath = `circle(${spread}px at ${hit[0]}px ${hit[1]}px)`; busy = true; }
    for (const p of dots) {
      if (p.own && act < 2) continue; if (p.wait > 0) { p.wait -= dt; busy = true; continue; } const dx = p.tx + shift - p.x, dy = p.ty - p.y; let ax = dx * 26 - p.vx * 8.6, ay = dy * 26 - p.vy * 8.6; if (mouse) { const mx = p.x - mouse[0], my = p.y - mouse[1], m = Math.hypot(mx, my) || 1, R = W < 700 ? 70 : 115; if (m < R) { const f = (1 - m / R) * 5200; ax += (mx / m) * f; ay += (my / m) * f; } }
      p.vx += ax * dt; p.vy += ay * dt; p.x += p.vx * dt; p.y += p.vy * dt; const v = Math.hypot(p.vx, p.vy); if (v > 2.5) busy = true; g.save(); g.translate(p.x, p.y); if (v > 60) g.rotate(Math.min(1, (v - 60) / 300) * (Math.atan2(p.vy, p.vx) + 2.2)); g.scale(k, k); g.translate(-9, -9); const night = act === 2 && Math.hypot(p.x - hit[0], p.y - hit[1]) < spread; g.fillStyle = night && !p.own ? "#fff" : p.c; g.fill(shape); if (!night) { g.lineWidth = 1.6; g.strokeStyle = "#fff"; g.stroke(shape); } g.restore();
    }
    if (busy || (mouse && act)) raf = requestAnimationFrame(frame); else last = 0;
  }
  const kick = () => { raf ||= requestAnimationFrame(frame); };
  async function farewell() {
    if (act) return; act = 1; await document.fonts.load("800 80px Onest", "RAHMATJON").catch(() => {}); spell(); kick(); await wait(still ? 0 : 2500); const at = W < 700 ? [W * 0.56, H * 0.46] : [joint + shift + (W - joint) * 0.34, H * 0.42], boss = hand(D.name.split(" ").at(D.lang === "uz" ? -1 : 0), "#ffb43a", true); hit = at;
    if (!still) { box.append(boss); await glide(boss, [W + 60, H * 0.8], at, 1100); await wait(180); boss.animate([{ scale: 1 }, { scale: 0.85 }, { scale: 1 }], { duration: 240 }); }
    act = 2; if (!still) for (const p of dots) if (p.own) { p.x = at[0]; p.y = at[1]; const a = Math.random() * 6.28, v = 500 + Math.random() * 900; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v; p.wait = 0; } shiftTo = 0; since = performance.now(); kick(); setTimeout(() => box.classList.remove("bare"), still ? 0 : 850); if (!still) { await wait(500); await glide(boss, at, [W * 0.9, -140], 1000); boss.remove(); }
  }
  watch(box, (on) => { if (on) farewell(); }, 0.45); new ResizeObserver(() => { if (act && box.clientWidth !== W) { spell(); kick(); } }).observe(box);
  const move = (e) => { const b = box.getBoundingClientRect(); mouse = [e.clientX - b.left, e.clientY - b.top]; if (e.pointerType === "mouse" && act === 2) { me.style.opacity = 1; me.style.transform = `translate(${mouse[0]}px,${mouse[1]}px)`; } if (act) kick(); }; box.addEventListener("pointermove", move); box.addEventListener("pointerdown", move); for (const n of ["pointerleave", "pointercancel"]) box.addEventListener(n, () => { mouse = null; me.style.opacity = 0; if (act) kick(); });
}

// ---- full-size pictures ----
{
  const box = $("#box"), img = $("img", box), text = $(".foot-l p", box), count = $(".bar span", box); let list = [], i = 0, x0 = null;
  const show = (n) => { i = (n + list.length) % list.length; img.src = list[i].dataset.shot; img.alt = text.textContent = list[i].dataset.text; count.textContent = list.length > 1 ? `${i + 1} / ${list.length}` : ""; $$("[data-prev],[data-next]", box).forEach((b) => { b.style.visibility = list.length > 1 ? "" : "hidden"; }); };
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-shot]"); if (!b) return; list = $$("[data-shot]").filter((x) => x.dataset.group === b.dataset.group); show(list.indexOf(b)); box.showModal(); });
  $("[data-x]", box).addEventListener("click", () => box.close()); $("[data-prev]", box).addEventListener("click", () => show(i - 1)); $("[data-next]", box).addEventListener("click", () => show(i + 1)); $(".pane", box).addEventListener("click", (e) => { if (e.target !== img) box.close(); });
  box.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") show(i - 1); if (e.key === "ArrowRight") show(i + 1); }); box.addEventListener("pointerdown", (e) => { x0 = e.clientX; }); box.addEventListener("pointerup", (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 50 && list.length > 1) show(i + (e.clientX < x0 ? 1 : -1)); x0 = null; });
}

// ---- visitors whose browser speaks another of our languages get one quiet hint ----
{
  const want = (navigator.languages || []).map((l) => l.slice(0, 2)).find((l) => ["uz", "en", "ru"].includes(l)), tip = $("#tip");
  if (want && want !== D.lang && !store.get("lang")) { const a = $(`.langs a[lang=${want}]`), x = el("button", { type: "button", className: "icon-btn", ariaLabel: D.ui.close, textContent: "✕" }); x.addEventListener("click", () => { tip.hidden = true; store.set("lang", D.lang); }); tip.lang = want; tip.append(el("a", { href: a.href, textContent: D.ui.hint[["uz", "en", "ru"].indexOf(want)] }), x); tip.hidden = false; }
  $$(".langs a, #tip a").forEach((a) => a.addEventListener("click", () => store.set("lang", a.lang || want)));
}
