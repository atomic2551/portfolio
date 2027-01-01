// Builds index.html (Uzbek), en/index.html and ru/index.html from src/content.mjs. No packages needed: node build.mjs
import fs from "node:fs";
import { createHash } from "node:crypto";
import { about, ask, block, contact, crew, facts, footer, how, more, person, projects, skills, thanks, ui } from "./src/content.mjs";
import { covers, icons, mark, notebook, pieces, planDrawing, roomBox } from "./src/drawings.mjs";

const LANGS = ["uz", "en", "ru"], read = (f) => fs.readFileSync(new URL(f, import.meta.url), "utf8");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const css = read("./src/style.css").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").replace(/ ?([{};,>]) ?/g, "$1").replace(/;}/g, "}").trim();
fs.mkdirSync("assets", { recursive: true });

const stamp = (f) => createHash("sha256").update(fs.readFileSync(f)).digest("hex").slice(0, 8);
// every script names the exact version of the ones it loads, so a browser never mixes old and new
const script = (name, uses = {}) => { let s = read("./src/" + name); for (const [n, v] of Object.entries(uses)) s = s.replaceAll(`"./${n}"`, `"./${n}?v=${v}"`); fs.writeFileSync("assets/" + name, s); return stamp("assets/" + name); };
const draw = script("draw.js"), scenes = script("scenes.js"), askJs = script("ask.js", { "draw.js": draw, "scenes.js": scenes }), ver = { app: script("app.js", { "ask.js": askJs, "draw.js": draw }) };
const sizes = JSON.parse(read("./src/sizes.json")); // picture name -> [width, height] of the largest file, and its widths

function page(lang) {
  const L = LANGS.indexOf(lang), t = (v) => (Array.isArray(v) ? v[L] : v), T = (v) => esc(t(v)), up = L ? "../" : "", home = L ? lang + "/" : "";
  const pic = (name, alt, { w = "100vw", cls = "", lazy = true, extra = "" } = {}) => {
    const s = sizes[name]; if (!s) throw new Error("No picture: " + name);
    const set = s.widths.map((x) => `${up}assets/img/${name}-${x}.webp ${x}w`).join(", ");
    return `<img src="${up}assets/img/${name}-${s.widths[0]}.webp" srcset="${set}" sizes="${w}" width="${s.size[0]}" height="${s.size[1]}" alt="${esc(alt)}"${cls ? ` class="${cls}"` : ""}${lazy ? ' loading="lazy" decoding="async"' : ""}${extra}>`;
  };
  const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${icons[n]}</svg>`;
  /** a moving picture from assets/live in the language of the page */
  const moving = (name, w, h, alt) => `<img class="moving" src="${up}assets/live/${lang}/${name}.svg" width="${w}" height="${h}" alt="${esc(alt)}" loading="lazy">`;
  const out = (url) => (/^https?:/.test(url) ? ' target="_blank" rel="noopener"' : "");
    const state = (s) => `<span class="state ${s}">${T(ui[s])}</span>`;
  const tg = `https://t.me/${person.telegram}`, cv = up + person.cv, name = T(person.name);
  const nav = [["#archivision", ui.nav.work], ["#how", ui.nav.how], ["#about", ui.nav.about], ["#contact", ui.nav.contact]];
  const stops = [...projects.map((p) => [p.floor, p.id, p.name, p.short]), [3, "more", t(more.name), more.short], [2, "about", t(about.name), about.short], [1, "contact", t(contact.name), contact.short]];
  const units = [block.soc, block.qalqon, ...block.cards], fresh = `<i class="fresh">${T(ui.fresh)}</i>`; // storeys of the security block, S5 first

  const head = `<header class="head"><div class="head-in">
<a class="logo" href="#top"><img src="${up}assets/img/photo-160.webp" width="36" height="36" alt=""><span class="full">${name}</span><span class="brief">Rahmatjon</span></a>
<nav class="nav" id="nav" aria-label="${T(ui.menu)}">${nav.map(([h, s]) => `<a href="${h}">${T(s)}</a>`).join("")}</nav>
<div class="langs" role="group" aria-label="${T(ui.language)}">${LANGS.map((x, i) => `<a href="${i === L ? "#top" : up + (i ? x + "/" : "") || "./"}" lang="${x}" hreflang="${x}"${i === L ? ' aria-current="true"' : ""}>${x.toUpperCase()}</a>`).join("")}</div>
<button class="icon-btn" id="theme" type="button" aria-label="${T(ui.toNight)}" data-night="${T(ui.toNight)}" data-day="${T(ui.toDay)}"><svg class="ic sun-i" viewBox="0 0 24 24" aria-hidden="true">${icons.moon}</svg><svg class="ic moon-i" viewBox="0 0 24 24" aria-hidden="true">${icons.sun}</svg></button>
<a class="btn main" href="${cv}" download>${T(ui.cv)}</a>
<button class="icon-btn burger" id="burger" type="button" aria-expanded="false" aria-controls="nav" aria-label="${T(ui.menu)}">${ic("menu")}</button>
</div></header>`;

  // ---- the first screen: what the visitor can ask for and the project behind it ----
  const all = Object.fromEntries([...projects.map((p) => [p.id, { ...p, demo: true }]), ["soc-analyzer", { ...block.soc, demo: true }], ["qalqon", { ...block.qalqon, demo: true, gallery: [["s4", ...block.qalqon.claim]] }]]);
  const wishes = ask.list.map((w) => { const p = all[w.id] || [...more.items, ...block.cards].find((x) => (Array.isArray(x.name) ? x.name[0] : x.name) === w.of), shots = (p.gallery.length ? p.gallery : p.img && !/^(svg|live):/.test(p.img) ? [[p.img, p.name, p.name, p.name]] : p.floor && sizes["s" + p.floor] ? [["s" + p.floor, p.name, p.name, p.name]] : []).map((g) => { const z = sizes[g[0]].widths; return [`${up}assets/img/${g[0]}-${z.at(-1)}.webp`, `${up}assets/img/${g[0]}-${z[0]}.webp`, t(g[L + 1])]; }); return { id: w.id, name: t(p.name), claim: t(w.claim || p.claim || p.type), ask: t(w.ask), chip: w.chip && t(w.chip), words: w.words, shape: w.shape, paint: w.paint, tests: w.tests || 0, wip: p.status === "wip", demo: p.demo === true, shots, to: "#" + (p.id || "more") }; });
  const hero = `<section class="hero" id="top"><i class="wash"></i><canvas class="swarm" aria-hidden="true"></canvas>
<div class="hello wrap"><p class="me"><img src="${up}assets/img/photo-160.webp" width="60" height="60" alt="${name}"><span><b>${name}</b>${T(ui.role)}</span></p><div class="gap" aria-hidden="true"></div>
<h1>${T(ask.title)}</h1><p class="acts"><a class="btn main" href="${cv}" download>${ic("down")}${T(ui.cv)}</a><a class="btn line" href="${tg}" target="_blank" rel="noopener">${T(ui.write)}</a><span class="avail"><i></i>${T(ui.available)}</span></p></div>
<div class="tell" aria-live="polite"><p class="have off"></p><h2 class="off"></h2><p class="claim off"></p><ul class="log"></ul><div class="strip off"></div><p><a class="btn main off" href="#more"></a></p></div>
<figure class="screen"><canvas role="img"></canvas></figure>
<form class="askbar"><div class="chips" role="group" aria-label="${T(ask.field)}">${wishes.filter((w) => w.chip).map((w) => `<button type="button" data-id="${w.id}">${esc(w.chip)}</button>`).join("")}</div><label for="wish"><span class="vh">${T(ask.field)}</span><input id="wish" autocomplete="off" maxlength="160" placeholder="${T(ask.field)}"><button type="submit" aria-label="${T(ask.send)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7"/></svg></button></label></form></section>`;

  const factsHtml = `<section class="facts wrap" id="facts"><h2>${T(facts.title)}</h2>
<div class="shtamp"><div class="who">${pic("photo", t(person.name), { w: "(min-width:900px) 300px, 112px" })}<p><b>${name}</b>${T(ui.role)}</p></div>
<dl>${facts.rows.map(([k, v]) => `<div><dt>${T(k)}</dt><dd>${T(v)}</dd></div>`).join("")}</dl>
<div class="do"><a class="btn main" href="${cv}" download>${ic("down")}${T(ui.cv)}</a><a href="${tg}" target="_blank" rel="noopener">Telegram</a><a href="https://github.com/${person.github}" target="_blank" rel="noopener">GitHub</a><a href="${person.linkedin}" target="_blank" rel="noopener">LinkedIn</a><a href="mailto:${person.email}">${person.email}</a><span class="stamp" aria-hidden="true">${T(ui.stamp)}</span></div></div>
<h3 class="vh">${T(facts.proofTitle)}</h3>
<ul class="proofs">${facts.proofs.map((p) => `<li><a href="${p.to}"><b>${T(p.big)}</b><span>${T(p.text)}</span></a></li>`).join("")}</ul></section>`;

  const max = Math.max(...how.tests.map((x) => x[1]));
  const howHtml = `<section class="how" id="how"><div class="wrap"><h2>${T(how.title)}</h2><p class="lead">${T(how.lead)}</p></div>
<div class="story" id="story"><ol class="steps wrap">${how.steps.map(([h, me, ai], i) => `<li><div>${pic("step-" + (i + 1), "", { w: "(min-width:900px) 230px, 116px" })}<h3>${T(h)}</h3><p><b>${T(how.me)}:</b> ${T(me)}</p><p class="ai"><b>${T(how.ai)}:</b> ${T(ai)}</p></div></li>`).join("")}</ol></div>
<div class="wrap"><div class="tests"><div class="year"><h3>${T(how.testsTitle)}</h3><picture><source media="(max-width:640px)" srcset="${up}assets/live/${lang}/tests-phone.svg" width="418" height="466">${moving("tests", 846, 290, t(how.testsTitle))}</picture><ul class="vh">${how.tests.map(([n, v]) => `<li><span>${n}</span><i style="--v:${(v / max).toFixed(3)}">${v}</i></li>`).join("")}</ul><p class="note">${T(how.testsNote)}</p></div>
<div><h3>${T(how.toolsTitle)}</h3><ul class="tools">${how.tools.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div></div></div></section>`;

  // ---- the seven projects that can be tried ----
  const compare = (after, before, a, b, drag, start = 50, inside = "") => `<div class="cmp" data-cmp data-from="${start}" style="--x:${start}%">${after}<div class="a">${before}</div>${inside}<span class="cap l">${T(a)}</span><span class="cap r">${T(b)}</span><div class="grip" role="slider" tabindex="0" aria-label="${T(drag)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${start}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${icons.drag}</svg></div></div>`;
  const live = {
    archivision: (p) => {
      const names = p.rooms.map(t), rooms = names.map((n, i) => { const [x, y, w, h] = roomBox(i); return `<button class="room" type="button" data-room="${i}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"><span class="vh">${esc(n)}</span></button>`; }).join("");
      return `<div class="arch" data-walk>${compare(pic("plan", t(p.play.model), { w: "(min-width:900px) 720px, 96vw" }), planDrawing(names), p.play.drawing, p.play.model, p.play.drag, 46, rooms)}
<div class="side"><figure class="walk"><video muted playsinline preload="none" poster="${up}assets/video/walk.webp" data-src="${up}assets/video/walk-720.mp4" data-small="${up}assets/video/walk-480.mp4"></video><figcaption><button class="round" type="button" aria-label="${T(p.play.go)}" data-go="${T(p.play.go)}" data-stop="${T(p.play.stop)}"><svg class="ic play-i" viewBox="0 0 24 24" aria-hidden="true">${icons.play}</svg><svg class="ic stop-i" viewBox="0 0 24 24" aria-hidden="true">${icons.pause}</svg></button><span data-now>${T(p.play.walk)}</span></figcaption></figure>
<div class="chips">${[2, 3, 4, 6, 7, 0].map((i) => `<button type="button" data-room="${i}">${esc(names[i])}</button>`).join("")}</div></div></div><figure class="rise">${moving("building", 500, 352, t(p.play.rise))}<figcaption>${T(p.play.rise)}</figcaption></figure>`;
    },
    sayroq: (p) => `<h3>${T(p.play.title)}</h3><div class="say" data-say><div class="faces" role="tablist" aria-label="${T(p.play.title)}">${[...p.langs, { id: "me", name: p.play.chess }].map((x, i) => `<button type="button" role="tab" id="tab-${x.id}" aria-controls="desk" aria-selected="${!i}" data-lang="${x.id}"><img src="${up}assets/sayroq/${x.id}.webp" width="60" height="60" alt="" loading="lazy">${T(x.name)}</button>`).join("")}</div>
<div class="say-in"><div class="actor"><img src="${up}assets/sayroq/en.webp" width="480" height="520" alt="" loading="lazy"><video muted playsinline loop preload="none"></video><video muted playsinline preload="none"></video><p class="bubble" hidden></p></div><div class="desk" id="desk" role="tabpanel" aria-labelledby="tab-en"><p class="soft">${T(p.play.ask)}</p><div class="lesson"><p class="row uz"><span class="tile k1">Menga</span><span class="tile k2">yordam</span><span class="tile k3">kerak</span></p><p class="row"><span class="tile k1">I</span><span class="tile k3">need</span><span class="tile k2">help.</span></p></div><p class="soft">${T(p.play.means)}</p></div></div></div>`,
    nazoratchi: (p) => {
      const art = (id) => `<svg aria-hidden="true"><use href="${up}assets/nazoratchi/food.svg#${id}"/></svg>`, sp = (n) => n.toLocaleString("en-US").replace(/,/g, " ");
      return `<h3>${T(p.play.title)}</h3><div class="till" data-till><div class="cash">${["sales", "cost", "profit"].map((k) => `<div>${T(p.play[k])}, ${T(p.play.sum)}<b data-sum="${k}">0</b></div>`).join("")}</div>
<div class="dishes">${p.dishes.map(([id, n, price], i) => `<button type="button" data-dish="${i}">${art(id)}${T(n)}<small>${sp(price)} ${T(p.play.sum)}</small></button>`).join("")}</div>
<ul class="stock" aria-label="${T(p.play.stock)}">${p.stock.map(([id, n, q, u]) => `<li data-item="${id}">${art(id)}<span>${T(n)}</span><span class="bar"><i></i></span><span>${q} ${T(p.units[u])}</span></li>`).join("")}</ul>
<div class="till-foot"><p role="status"></p><small>${T(p.play.note)}</small><button class="btn quiet" type="button" data-reset>${T(ui.again)}</button></div></div>`;
    },
    kernella: (p) => {
      const art = (id) => `<svg aria-hidden="true"><use href="${up}assets/kernella/people.svg#${id}"/></svg>`;
      return `<div class="deal" data-deal><div class="dusk"><button class="card" type="button" aria-pressed="false" aria-label="${T(p.play.open)}"><span><span class="face back">${mark(72)}${T(p.play.open)}</span><span class="face front">${art(p.roles[0].id)}<span><b>${T(p.roles[0].name)}</b><br><span>${T(p.play.sides[p.roles[0].side])}</span></span></span></span></button>${read("./src/town.svg")}</div>
<div class="fate"><h3>${T(p.play.title)}</h3><p role="status">${T(p.play.hint)}</p><button class="btn line" type="button" data-another>${T(p.play.another)}</button></div></div>
<figure><div class="crowd" aria-hidden="true">${p.people.map(art).join("")}</div><figcaption class="under">${T(p.play.people)}</figcaption></figure>`;
    },
    savdo: (p) => `<div class="phones">${compare(pic("sv-home", t(p.play.app), { w: "340px" }), notebook, p.play.paper, p.play.app, p.play.drag, 55)}<div><div class="others"><div class="ph">${pic("sv-prof", t(p.gallery[0].slice(1)), { w: "290px" })}</div><div class="ph">${pic("sv-hist", t(p.gallery[1].slice(1)), { w: "290px" })}</div></div><p class="note">${T(p.play.note)}</p></div></div>`,
    yotoqxona: ({ play: y }) => `<h3>${T(y.title)}</h3><div class="dorm" data-dorm>
<div class="tel"><p class="top"><b>${T(y.student)}</b><span>${T(y.room)}</span></p><form><div class="chips" role="group" aria-label="${T(y.title)}">${y.kinds.map(([k], i) => `<button type="button" aria-pressed="${!i}"${i ? "" : ' class="on"'}>${T(k)}</button>`).join("")}</div>
<label for="req">${T(y.body)}</label><textarea id="req" rows="2" maxlength="120" required>${T(y.kinds[0][1])}</textarea><button class="btn" type="submit">${T(y.send)}</button></form><ul data-none="${T(y.none)}"></ul></div>
<p class="says" role="status" tabindex="-1">${T(y.says.start)}</p>
<div class="tel adm"><p class="top"><b>${T(y.admin)}</b><span>${T(y.all)}</span></p><ul></ul></div>
<p class="note">${T(y.note)}</p></div>`,
    "last-signal": ({ play: y }) => `<h3>${T(y.title)}</h3><div class="radio" data-radio><div class="sky">${pic("lastsignal-tower", "", { w: "(min-width:900px) 1180px, 96vw" })}<i class="bolt"></i><p class="heard" aria-live="polite"><b></b><span>${T(y.hint)}</span></p></div>
<div class="set"><p class="line"><span>KESTREL // #7</span><span data-station></span></p><div class="row"><output class="mhz" for="mhz">93.0</output><small>MHz</small><canvas aria-hidden="true"></canvas><span class="level" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></div>
<label class="vh" for="mhz">${T(y.dial)}</label><input id="mhz" type="range" min="87.5" max="108" step="0.1" value="93"><div class="marks" aria-hidden="true">${[90, 95, 100, 105].map((v) => `<span style="left:${(((v - 87.5) / 20.5) * 100).toFixed(2)}%">${v}</span>`).join("")}</div>
<div class="tray"><button class="btn main" type="button" aria-pressed="false">${T(y.sound)}</button><span data-count>${T(y.found).replace("{n}", 0)}</span><small>${T(y.note)}</small></div></div></div>`,
  };
  const shots = (list, group) => `<div class="shots">${list.map((g) => `<button type="button" data-shot="${up}assets/img/${g[0]}-${sizes[g[0]].widths.at(-1)}.webp" data-group="${group}" data-text="${esc(g[L + 1])}">${pic(g[0], g[L + 1], { w: "300px" })}</button>`).join("")}</div>`;
  const floors = projects.map((p) => `<section class="floor" id="${p.id}" style="--paint:var(--${p.id})"><div class="wrap">
<div class="fh"><div><p class="lvl">${state(p.status)}<span>${T(ui.vibe)}</span></p><h2 style="margin-top:14px">${p.name}</h2><p class="claim">${T(p.claim)}</p></div>
<div><p>${T(p.text)}</p><p class="links">${p.links.map(([u, s, n], i) => `<a class="btn ${i ? "quiet" : "main"}" href="${u}"${out(u)}>${T(s)}</a>${n ? `<small>${T(n)}</small>` : ""}`).join("") || `<small>${T(ui.privateCode)}</small>`}</p></div></div>
<div class="live">${live[p.id](p)}</div>
<ul class="nums">${p.numbers.map(([b, s]) => `<li><b>${b}</b><span>${T(s)}</span></li>`).join("")}</ul>
<div class="more-in"><details><summary>${T(ui.details)}</summary><ul class="points">${p.points.map((x) => `<li>${T(x)}</li>`).join("")}</ul><p class="tags"><b>${T(ui.stack)}:</b> ${esc(p.tags.join(", "))}</p></details>${shots(p.gallery, p.id)}</div>
</div></section>`).join("\n");

  // ---- the security block: two storeys to try and three cards ----
  const works = (list) => list.map((x) => { const svg = x.img.startsWith("svg:") && covers[x.img.slice(4)], g = x.gallery, nm = t(x.name); const cover = svg || (x.img.startsWith("live:") ? moving(x.img.slice(5), 418, 214, nm) : null) || pic(x.img, nm, { w: "(min-width:1080px) 290px, (min-width:620px) 46vw, 92vw" }); return `<li${x.id ? ` id="${x.id}"` : ""}>${g.length ? `<button class="pic" type="button" data-shot="${up}assets/img/${g[0][0]}-${sizes[g[0][0]].widths.at(-1)}.webp" data-group="${esc(nm)}" data-text="${esc(g[0][L + 1])}">${cover}</button>${g.slice(1).map((s) => `<button hidden data-shot="${up}assets/img/${s[0]}-${sizes[s[0]].widths.at(-1)}.webp" data-group="${esc(nm)}" data-text="${esc(s[L + 1])}"></button>`).join("")}` : `<div class="pic">${cover}</div>`}<h3>${esc(nm)}${x.fresh ? fresh : ""}</h3>${state(x.status)}<p>${T(x.text)}</p><p class="soft">${esc(x.tags.join(", "))}</p>${x.link || x.demo ? `<p class="links">${[[x.demo, x.demoLabel || more.demo], [x.link, more.code]].filter(([u]) => u).map(([u, s]) => `<a href="${u}" target="_blank" rel="noopener">${T(s)}<span class="vh">: ${esc(nm)}</span></a>`).join("")}</p>` : ""}</li>`; }).join("");
  const inside = (x) => `<details><summary>${T(ui.details)}</summary><ul class="points">${x.points.map((y) => `<li>${T(y)}</li>`).join("")}</ul><p class="tags"><b>${T(ui.stack)}:</b> ${esc(x.tags.join(", "))}</p></details>`;
  const unit = (x, links, live, foot) => `<article class="unit" id="${x.id}"><div class="fh"><div><p class="lvl">${state(x.status)}<span>${T(ui.vibe)}</span></p><h3 class="big">${x.name}${x.fresh ? fresh : ""}</h3><p class="claim">${T(x.claim)}</p></div><div><p>${T(x.text)}</p>${links}</div></div><div class="live"><h4>${T(x.play.title)}</h4>${live}</div>${foot}</article>`;
  const hunt = (p) => `<div class="hunt" data-hunt><ol class="chain">${p.steps.map(([n, h, s, bad], i) => `<li${bad ? ' class="bad"' : ""} style="--i:${i}"><time>${h}</time><div><b>${n}</b><span>${T(s)}</span></div></li>`).join("")}</ol>
<div class="case"><p class="sev" data-wait="${T(p.watching)}">${T(p.level)}</p><p class="sum">${T(p.sum).replace(/\{(\d)\}/g, "<b>$1</b>")}</p><div><p class="soft">${T(p.ways)}</p><ul>${p.attack.map(([c, s]) => `<li><b>${c}</b>${T(s)}</li>`).join("")}</ul></div><p class="soft">${T(p.who)}</p><button class="btn main" type="button" hidden>${T(p.again)}</button></div></div>`;
  const sms = (p) => `<div class="sms" data-sms><div class="phone"><p class="soft">${T(p.from)}</p><blockquote><p>${T(p.sms[0].text)}</p>${L === 1 ? `<small>${esc(p.sms[0].gloss)}</small>` : ""}</blockquote><p class="acts"><button class="btn line" type="button" data-say="0">${T(p.real)}</button><button class="btn line" type="button" data-say="1">${T(p.scam)}</button></p></div>
<div class="score"><p class="big" aria-hidden="true"><b>?</b><span>/ 100</span></p><div class="meter" aria-hidden="true"><i></i></div><p class="says" role="status">${T(p.ask)}</p><ul></ul><button class="btn main" type="button" hidden>${T(p.next)}</button><small>${T(p.note)}</small></div></div>`;
  const { soc, qalqon } = block, blockHtml = `<section class="floor block" id="security" style="--paint:var(--security)"><div class="wrap">
<div class="fh"><div><h2 style="margin-top:14px">${T(block.name)}</h2><p class="claim">${T(block.claim)}</p></div><div><p>${T(block.text)}</p></div></div>
${unit(soc, `<p class="links"><a class="btn main" href="${soc.link}"${out(soc.link)}>${T(soc.demo)}</a><small>${T(soc.demoNote)} ${T(ui.privateCode)}</small></p>`, hunt(soc.play), `<ul class="nums">${soc.numbers.map(([b, s]) => `<li><b>${T(b)}</b><span>${T(s)}</span></li>`).join("")}</ul><div class="more-in">${inside(soc)}${shots(soc.gallery, soc.id)}</div>`)}
${unit(qalqon, `<p class="links"><small>${T(ui.privateCode)}</small></p>`, sms(qalqon.play), `<div class="more-in one">${inside(qalqon)}</div>`)}
<ul class="works">${works(block.cards)}</ul></div></section>`;

  const moreHtml = `<section class="rest" id="more"><div class="wrap"><h2 style="margin-top:14px">${T(more.title)}</h2><p class="claim">${T(more.text)}</p>
<ul class="works">${works(more.items)}</ul>
<div class="kit" id="skills"><h3>${T(skills.title)}${fresh}</h3><p>${T(skills.text)}</p><ul>${skills.items.map(([id, nm, s]) => `<li><button type="button" data-shot="${up}assets/img/sk-${id}-${sizes["sk-" + id].widths.at(-1)}.webp" data-group="skills" data-text="${esc(`${t(nm)}. ${t(s)}`)}">${pic("sk-" + id, t(nm), { w: "230px" })}</button><b>${T(nm)}</b><small>${T(s)}</small></li>`).join("")}</ul></div></div></section>`;

  const aboutHtml = `<section class="about" id="about"><div class="wrap"><h2 style="margin-top:14px">${T(about.title)}</h2>
<div class="bio"><div>${about.bio.map((x) => `<p>${T(x)}</p>`).join("")}</div><div><h3>${T(about.helpTitle)}</h3><ul class="help">${about.help.map((x) => `<li>${T(x)}</li>`).join("")}</ul></div></div>
<h3>${T(about.stackTitle)}</h3><dl class="stack">${about.stack.map(([k, v, w]) => `<div><dt>${T(k)}</dt><dd>${esc(v)}</dd><dd>${esc(w)}</dd></div>`).join("")}</dl>
<div class="two"><div><h3>${T(about.eduTitle)}</h3><ul class="plain">${about.edu.map((x, i) => `<li>${i ? T(x) : `<b>${T(x)}</b>`}</li>`).join("")}</ul></div><div><h3>${T(about.nowTitle)}</h3><ul class="plain">${about.now.map((x) => `<li>${T(x)}</li>`).join("")}</ul></div></div>
<h3>${T(about.certTitle)}</h3><ul class="certs">${about.certs.map((c) => `<li>${c.img ? `<button class="fr" type="button" data-shot="${up}assets/img/cert-${c.img}-${sizes["cert-" + c.img].widths.at(-1)}.webp" data-group="certs" data-text="${esc(t(c.title) + ", " + c.org)}">${pic("cert-" + c.img, t(c.title), { w: "200px" })}</button>` : `<div class="fr">${esc(c.org)}</div>`}<b>${T(c.title)}</b><small>${esc([c.org, c.date, t(c.note)].filter(Boolean).join(", "))}</small></li>`).join("")}</ul></div></section>`;

  const ways = [["telegram", "@" + person.telegram, tg], ["phone", person.phone, "tel:" + person.phone.replace(/ /g, "")], ["email", person.email, "mailto:" + person.email], ["linkedin", "rahmatjon-boboqulov", person.linkedin], ["github", person.github, "https://github.com/" + person.github]];
  const contactHtml = `<section class="contact" id="contact"><div class="wrap door-row"><div class="door"><img src="${up}assets/sayroq/me.webp" width="480" height="520" alt="${T(person.name)}" loading="lazy"><video muted playsinline preload="none" data-src="${up}assets/sayroq/me-acts.mp4"></video><p class="bubble">${T(contact.hello)}</p><i class="leaf"></i><i class="leaf r"></i></div>
<div><h2 style="margin-top:14px">${T(contact.title)}</h2><p class="claim">${T(contact.text)}</p>
<form class="write" id="write" action="${tg}" target="_blank"><p id="topic-l"><b>${T(contact.topic)}</b></p><div class="chips" role="group" aria-labelledby="topic-l">${contact.topics.map(([n, m], i) => `<button type="button" data-msg="${T(m)}" aria-pressed="${!i}"${i ? "" : ' class="on"'}>${T(n)}</button>`).join("")}</div>
<label for="msg">${T(contact.message)}</label><textarea id="msg" name="text" rows="3">${T(contact.topics[0][1])}</textarea>
<p class="acts" style="margin-top:0"><button class="btn main" type="submit">${ic("send")}${T(contact.send)}</button><a class="btn line" id="mail" href="mailto:${person.email}">${T(contact.mail)}</a><button class="btn quiet" type="button" id="copy" data-done="${T(contact.copied)}">${T(contact.copy)}</button></p></form>
<div class="ways">${ways.map(([k, v, u]) => `<a href="${u}"${out(u)}><span>${T(contact.labels[k])}</span><b>${esc(v)}</b></a>`).join("")}</div></div></div></section>
<section class="thanks" id="thanks"><i class="paint"></i><canvas role="img" aria-label="RAHMATJON"></canvas><div class="wrap"><h2>${T(thanks.title)}</h2><p>${T(thanks.text)}</p></div></section>
<footer class="foot"><div class="wrap"><p>${T(footer.made)}</p><span><a href="https://github.com/${person.github}/portfolio" target="_blank" rel="noopener">${T(footer.source)}</a></span><a href="#top">${T(footer.top)}</a></div></footer>`;

  const each = (x) => (Array.isArray(x) ? (x.length === 3 && x.every((s) => typeof s === "string") ? t(x) : x.map(each)) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, each(v)])) : x);
  const data = { up, lang, dorm: each(projects.find((p) => p.id === "yotoqxona").play), radio: each(projects.find((p) => p.id === "last-signal").play), you: t(thanks.you), name: t(person.name), ask: { ...Object.fromEntries(["word", "have", "wip", "plan", "code", "tests", "art", "drawn", "demo", "open", "noneTop", "noneName", "noneText", "noneBtn", "noneMsg"].map((k) => [k, t(ask[k])])), list: wishes, tour: wishes.filter((w) => w.chip).length, telegram: tg, crew: crew.map(t) }, rooms: projects[0].rooms.map(t),
    say: { ...Object.fromEntries(Object.entries(projects[1].play).map(([k, v]) => [k, t(v)])), langs: projects[1].langs.map((x) => ({ ...x, name: t(x.name), note: t(x.note) })), clips: JSON.parse(read("./src/clips.json")) }, pieces,
    till: { stock: projects[2].stock.map(([id, n, q, u, p, l]) => [id, t(n), q, t(projects[2].units[u]), p, l]), dishes: projects[2].dishes.map(([id, n, p, r, h]) => [t(n), p, r, h]), low: t(projects[2].play.low), out: t(projects[2].play.out), short: t(projects[2].play.short) },
    sms: { ...Object.fromEntries(["right", "wrong", "wrongSafe", "safe", "care", "danger", "clean", "ask"].map((k) => [k, t(qalqon.play[k])])), list: qalqon.play.sms.map((x) => [t(x.text), L === 1 ? x.gloss : "", x.scam, x.score, x.why.map(([w, s]) => [w, t(s)])]) },
    roles: projects[3].roles.map((r) => [r.id, t(r.name), t(projects[3].play.sides[r.side]), t(r.text)]), ui: { close: t(ui.close), prev: t(ui.prev), next: t(ui.next), hint: ui.langHint } };
  const url = person.site + home, title = T(ui.title), desc = T(ui.description);
  const ld = { "@context": "https://schema.org", "@type": "Person", name: person.name[1], alternateName: person.name[0], url: person.site, image: person.site + "assets/img/photo-480.webp", jobTitle: ui.role[1], email: "mailto:" + person.email, address: { "@type": "PostalAddress", addressLocality: "Karshi", addressCountry: "UZ" }, alumniOf: about.edu[0][1], knowsLanguage: ["uz", "en"], knowsAbout: ["Vibe coding", "React", "TypeScript", "Three.js", "Python", "FastAPI", "Kotlin", "Telegram bots", "SOC"], sameAs: [`https://github.com/${person.github}`, person.linkedin, tg] };
  return `<!doctype html>
<html lang="${lang}" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${url}">
${LANGS.map((x, i) => `<link rel="alternate" hreflang="${x}" href="${person.site}${i ? x + "/" : ""}">`).join("\n")}
<link rel="alternate" hreflang="x-default" href="${person.site}">
<meta property="og:type" content="profile"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${url}"><meta property="og:image" content="${person.site}assets/og-${lang}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:locale" content="${["uz_UZ", "en_US", "ru_RU"][L]}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${up}assets/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${up}assets/icon-180.png"><meta name="theme-color" content="#edf4f3">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" id="onest" media="print" fetchpriority="high" onload="this.media='all'" href="https://fonts.googleapis.com/css2?family=Onest:wght@400..800&display=swap"><noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Onest:wght@400..800&display=swap"></noscript>
<link rel="stylesheet" media="print" onload="this.media='all'" href="https://fonts.googleapis.com/css2?family=Caveat:wght@600&display=swap&text=${encodeURIComponent([...new Set(notebook.replace(/<[^>]+>/g, ""))].join("").replace(/\s/g, ""))}">
<script>(function(d){var s,h=new Date().getHours();try{s=localStorage.getItem("theme")}catch(e){}d.dataset.theme=s||(h<7||h>18?"dark":"light");})(document.documentElement)</script>
<style>${css}</style>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<a class="skip" href="#archivision">${T(ui.skip)}</a>
${head}
<main>
${hero}
${factsHtml}
${howHtml}
${floors}
${blockHtml}
${moreHtml}
${aboutHtml}
${contactHtml}
</main>
<dialog id="box"><div class="bar"><span></span><button class="icon-btn" type="button" data-x aria-label="${T(ui.close)}">${ic("x")}</button></div><div class="pane"><img alt=""></div><div class="foot-l"><button class="icon-btn" type="button" data-prev aria-label="${T(ui.prev)}">${ic("left")}</button><p></p><button class="icon-btn" type="button" data-next aria-label="${T(ui.next)}">${ic("right")}</button></div></dialog>
<div class="tip" id="tip" hidden></div><div class="veil" id="veil" aria-hidden="true"></div>
<script type="application/json" id="data">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>
<script type="module" src="${up}assets/app.js?v=${ver.app}"></script>
</body>
</html>
`;
}

for (const lang of LANGS) {
  const dir = lang === "uz" ? "." : lang; fs.mkdirSync(dir, { recursive: true });
  const html = page(lang); if (/undefined|\[object/.test(html)) throw new Error(`${lang}: a text is missing: …${html.slice(html.search(/undefined|\[object/) - 80).slice(0, 160)}`);
  fs.writeFileSync(`${dir}/index.html`, html); console.log(lang, (html.length / 1024).toFixed(0) + " KB");
}
