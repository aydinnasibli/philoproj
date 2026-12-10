/* Round 4: today's homepage, improved. One engine, three variants (body[data-variant] = 1 | 2 | 3). */
(function () {
  const { ERAS, thinkers, bySlug, links, connections, fmtLife, fmtLifeApp, shortName, icon, sidebar, face } = LM;
  const V = +document.body.dataset.variant;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NET_Y = [30, 58, 78, 44, 66, 20, 52, 84, 36, 70]; // today's stagger (db/seed)
  const byBirth = [...thinkers].sort((a, b) => a.birth - b.birth);
  const STR = { strong: 1, medium: 0.66, weak: 0.4 };
  const mDeg = {};
  links.filter((l) => l.kind === "mentor").forEach((l) => { mDeg[l.from] = (mDeg[l.from] || 0) + 1; mDeg[l.to] = (mDeg[l.to] || 0) + 1; });
  const size = (t) => V === 2 ? (t.degree >= 5 ? 54 : t.degree >= 3 ? 46 : 38) : ((mDeg[t.slug] || 0) >= 2 ? 54 : mDeg[t.slug] ? 46 : 38);
  const eraOf = Object.fromEntries(ERAS.map((e) => [e.slug, e]));

  // ---------- page skeleton ----------
  document.getElementById("side").outerHTML = sidebar("Network");
  document.querySelector(".sidebar nav a").href = location.pathname.split("/").pop();
  const stage = document.getElementById("stage");
  stage.innerHTML = `<div class="canvas" id="canvas"><svg id="edges" aria-hidden="true"></svg><div id="nodes"></div></div>
    <div class="hcard" id="hcard" hidden></div><aside class="panel" id="panel" hidden aria-live="polite"></aside>`;
  const canvas = document.getElementById("canvas"), svg = document.getElementById("edges"), nodesEl = document.getElementById("nodes");

  // ---------- layout ----------
  let W = 0, H = 0, P = {}, COLS = [];
  function layout() {
    W = stage.clientWidth; H = stage.clientHeight;
    P = {}; COLS = [];
    if (V !== 2) {
      byBirth.forEach((t, i) => (P[t.slug] = { x: ((6 + (i * 88) / (byBirth.length - 1)) / 100) * W, y: (NET_Y[i % NET_Y.length] / 100) * H * (V === 1 || V === 3 ? 0.92 : 1) + (V === 1 || V === 3 ? H * 0.01 : 0) }));
      return;
    }
    // Variant 2: one column per era, oldest left; inside a column, two lanes, oldest at the top.
    const weights = ERAS.map((e) => Math.max(thinkers.filter((t) => t.era === e.slug).length, 3.4));
    const total = weights.reduce((a, b) => a + b, 0);
    let x = 0.02 * W;
    const span = 0.96 * W, top = 0.25 * H, bot = 0.8 * H;
    ERAS.forEach((e, i) => {
      const w = (span * weights[i]) / total;
      const ts = byBirth.filter((t) => t.era === e.slug);
      ts.forEach((t, j) => (P[t.slug] = { x: x + w * (ts.length === 1 ? 0.5 : j % 2 ? 0.7 : 0.3), y: ts.length === 1 ? (top + bot) / 2 : top + ((bot - top) * j) / (ts.length - 1) }));
      COLS.push({ e, x0: x, x1: x + w, n: ts.length });
      x += w;
    });
  }

  function curve(a, b, k) {
    const mx = (a.x + b.x) / 2 + (a.y - b.y) * k, my = (a.y + b.y) / 2 + (b.x - a.x) * k;
    return `M${a.x.toFixed(1)} ${a.y.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  }

  function draw() {
    layout();
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.innerHTML = links.map((l) => {
      const s = STR[l.strength] ?? 0.66, m = l.kind === "mentor";
      const d = curve(P[l.from], P[l.to], m ? 0.12 : V === 2 ? 0.12 : 0.22);
      const w = m ? (V === 2 ? 1.4 : 1.2) : V === 2 ? 1 : 0.5 + s * 0.6;
      const o = m ? (V === 2 ? 0.7 : 0.55) : V === 2 ? 0.2 + s * 0.25 : 0.12 + s * 0.22;
      return `<path d="${d}" class="${m ? "men" : "inf"}${!m && V === 2 ? " dash" : ""}" data-a="${l.from}" data-b="${l.to}" style="stroke-width:${w};opacity:${o}"/>`;
    }).join("");
    nodesEl.innerHTML = byBirth.map((t) => {
      const z = size(t), p = P[t.slug];
      const pic = t.portrait ? `<div class="pt s${z}"><img src="${t.portrait}" alt="" draggable="false"></div>` : `<div class="pt ini s${z}"><span>${t.name[0]}</span></div>`;
      return `<div class="node" data-s="${t.slug}" role="button" tabindex="0" aria-label="${t.name}, ${fmtLife(t)}" style="left:${p.x}px;top:${p.y}px">${pic}<div class="lb" style="top:${z / 2 + 8}px"><div class="nm">${shortName(t).replace(" (Ibn Rushd)", "")}</div><div class="yr">${fmtLife(t)}</div></div></div>`;
    }).join("");
    bindNodes();
    chrome();
    if (sel) mark(sel, true);
  }

  // ---------- focus (hover / selection) ----------
  let sel = null;
  function neighbours(s) { const n = new Set(); links.forEach((l) => { if (l.from === s) n.add(l.to); if (l.to === s) n.add(l.from); }); return n; }
  function mark(s, isSel) {
    canvas.classList.toggle("has-focus", !!s);
    const near = s ? neighbours(s) : new Set();
    nodesEl.querySelectorAll(".node").forEach((n) => {
      n.classList.toggle(isSel ? "sel" : "hov", n.dataset.s === s);
      if (!isSel && sel) n.classList.toggle("sel", n.dataset.s === sel);
      n.classList.toggle("conn", near.has(n.dataset.s));
    });
    svg.querySelectorAll("path").forEach((p) => p.classList.toggle("act", !!s && (p.dataset.a === s || p.dataset.b === s)));
  }
  function hover(s) {
    if (s) { mark(s, false); }
    else { nodesEl.querySelectorAll(".hov").forEach((n) => n.classList.remove("hov")); sel ? mark(sel, true) : mark(null, false); }
    const card = document.getElementById("hcard");
    if (!card || V === 2 || !s || s === sel) { if (card) card.hidden = true; return; }
    const t = bySlug[s];
    card.innerHTML = `<span class="br">${t.branch}</span><h4>${t.name}</h4>${t.quote ? `<q>${t.quote}</q>` : ""}${t.summary ? `<p>${t.summary}</p>` : ""}<div class="yy">${fmtLifeApp(t)}</div>`;
    card.hidden = false;
  }
  function select(s) {
    sel = s;
    nodesEl.querySelectorAll(".sel").forEach((n) => n.classList.remove("sel"));
    mark(s, true);
    const panel = document.getElementById("panel");
    document.getElementById("hcard").hidden = true;
    if (!s) { panel.hidden = true; canvas.style.transform = ""; onSelect?.(null); return; }
    const t = bySlug[s], c = connections(s), e = eraOf[t.era];
    const row = (x, rel) => `<li><button type="button" data-go="${x.slug}">${face(x, 30)}${shortName(x).replace(" (Ibn Rushd)", "")}<small>${rel}</small></button></li>`;
    const group = (title, arr, rel) => (arr.length ? `<h3>${title}</h3><ul>${arr.map((x) => row(x, rel)).join("")}</ul>` : "");
    panel.innerHTML = `<button class="x" aria-label="Close">${icon("close", 18)}</button>
      <div class="head">${face(t, 76)}<div><span class="chip">${e.title}</span></div></div>
      <h2>${shortName(t).replace(" (Ibn Rushd)", "")}</h2><div class="yrs">${fmtLifeApp(t)} · ${t.branch}</div>
      ${t.quote ? `<blockquote>“${t.quote}”</blockquote>` : ""}${t.summary ? `<p class="sum">${t.summary}</p>` : ""}
      ${group("Taught by", c.teachers, "teacher")}${group("Drew on", c.drewOn, "influence")}${group("Taught", c.students, "student")}${group("Influenced", c.shaped, "influenced")}
      ${!c.teachers.length && !c.drewOn.length && !c.students.length && !c.shaped.length ? `<p class="sum">No connections on the map yet.</p>` : ""}
      <div class="acts"><a class="btn primary" href="#">Read the full entry</a><a class="btn ghost" href="#">${icon("dialogue", 16)} Ask a question</a></div>`;
    panel.hidden = false;
    panel.scrollTop = 0;
    panel.querySelector(".x").addEventListener("click", () => select(null));
    panel.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => select(b.dataset.go)));
    // keep the chosen thinker clear of the panel
    const pw = panel.offsetWidth, x = P[s].x;
    canvas.style.transform = x > W - pw - 90 ? `translateX(${-(x - (W - pw) / 2)}px)` : "";
    onSelect?.(s);
  }
  let onSelect = null;
  function bindNodes() {
    nodesEl.querySelectorAll(".node").forEach((n) => {
      n.addEventListener("mouseenter", () => hover(n.dataset.s));
      n.addEventListener("mouseleave", () => hover(null));
      n.addEventListener("focus", () => hover(n.dataset.s));
      n.addEventListener("blur", () => hover(null));
      n.addEventListener("click", (e) => { e.stopPropagation(); select(sel === n.dataset.s ? null : n.dataset.s); });
      n.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); n.click(); } });
    });
  }
  stage.addEventListener("click", (e) => { if (!e.target.closest(".node,.panel,.bar,.tools,.thread,.search")) select(null); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") { closeSearch(); select(null); } });

  // ---------- chrome per variant ----------
  function chrome() {
    stage.querySelectorAll(".vchrome").forEach((x) => x.remove());
    const add = (html) => stage.insertAdjacentHTML("beforeend", html);
    if (V === 1) {
      add(`<div class="vchrome maptitle"><b>The Living Manuscript</b><small>36 thinkers, oldest on the left</small><div class="tools"><span class="key"><i></i>taught</span><span class="key"><i class="lt"></i>influenced</span><button class="sbtn" type="button">${icon("search", 15)} Search <kbd>/</kbd></button></div></div>`);
      // Era ruler: the map is already in birth order, so each era starts where its first thinker sits.
      const ticks = ERAS.map((e, i) => {
        const first = byBirth.find((t) => t.era === e.slug), next = ERAS[i + 1] && byBirth.find((t) => t.era === ERAS[i + 1].slug);
        const x0 = P[first.slug].x - 22, x1 = next ? P[next.slug].x - 22 : W - 24;
        return `<li style="left:${x0}px;width:${x1 - x0}px" title="${e.title}"><b>${e.numeral}</b><span>${e.short}</span><small>from ${Math.abs(e.start)}${e.start < 0 ? " BC" : ""}</small></li>`;
      }).join("");
      add(`<div class="vchrome bar"><ol class="ruler" aria-label="Eras along the map">${ticks}</ol></div>`);
    }
    if (V === 2) {
      add(`<div class="vchrome bands" aria-hidden="true">${COLS.map((c, i) => `<div class="band${i % 2 ? " alt" : ""}" style="left:${c.x0}px;width:${c.x1 - c.x0}px"></div>`).join("")}</div>`);
      add(`<div class="vchrome heads">${COLS.map((c) => `<div class="head${COLS.some((k) => k.x1 - k.x0 < 112) ? " narrow" : ""}" style="left:${c.x0}px;width:${c.x1 - c.x0}px" title="${c.e.title}"><span class="num">${c.e.numeral}</span><b>${c.e.short}</b><small>${Math.abs(c.e.start)}${c.e.start < 0 ? " BC" : ""} – ${Math.abs(c.e.end)}${c.e.end < 0 ? " BC" : ""}</small><em>${c.n} ${c.n === 1 ? "thinker" : "thinkers"}</em></div>`).join("")}</div>`);
      add(`<div class="vchrome tools float"><span class="key"><i></i>taught</span><span class="key"><i class="dash"></i>influenced</span><button class="sbtn" type="button">${icon("search", 15)} Search <kbd>/</kbd></button></div>`);
      stage.querySelector(".canvas").before(stage.querySelector(".bands"));
    }
    if (V === 3) {
      add(`<div class="vchrome maptitle"><b>The Living Manuscript</b><small>36 thinkers, oldest on the left</small></div>`);
      add(`<div class="vchrome thread" id="thread"></div>`);
      renderThread();
    }
    stage.querySelectorAll(".sbtn").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); openSearch(); }));
  }

  // ---------- search ----------
  function openSearch() {
    if (document.getElementById("search")) return;
    stage.insertAdjacentHTML("beforeend", `<div class="search" id="search">${icon("search", 15)}<input id="sq" placeholder="Search philosophers…" aria-label="Search philosophers" autocomplete="off"><span>ESC</span></div>`);
    const q = document.getElementById("sq");
    q.focus();
    q.addEventListener("input", () => { const f = q.value.trim().toLowerCase(); const hit = f && thinkers.find((t) => t.name.toLowerCase().includes(f)); hit ? hover(hit.slug) : hover(null); });
    q.addEventListener("keydown", (e) => { if (e.key === "Enter") { const f = q.value.trim().toLowerCase(); const hit = thinkers.find((t) => t.name.toLowerCase().includes(f)); if (hit) { closeSearch(); select(hit.slug); } } });
  }
  function closeSearch() { document.getElementById("search")?.remove(); }
  addEventListener("keydown", (e) => { if (e.key === "/" && !e.target.closest("input") && document.getElementById("hero").classList.contains("gone")) { e.preventDefault(); openSearch(); } });

  // ---------- variant 3: your thread ----------
  let thread = [];
  function suggestions(s) {
    const c = connections(s);
    return [...c.students.map((x) => [x, "student"]), ...c.shaped.map((x) => [x, "influenced"]), ...c.teachers.map((x) => [x, "teacher"]), ...c.drewOn.map((x) => [x, "influence"])]
      .filter(([x]) => !thread.includes(x.slug)).slice(0, 3);
  }
  function renderThread() {
    const el = document.getElementById("thread");
    if (!el) return;
    if (!thread.length) { el.innerHTML = `<span class="lab">Your thread</span><p class="empty">Click any thinker to start. Each one you open is added here, so you can see where you’ve wandered.</p>`; return; }
    const last = thread[thread.length - 1], nx = suggestions(last);
    el.innerHTML = `<span class="lab">Your thread</span><ol class="trail">${thread.map((s, i) => `<li><button type="button" data-go="${s}"${s === sel ? ' aria-current="true"' : ""}>${face(bySlug[s], 26)}${shortName(bySlug[s]).replace(" (Ibn Rushd)", "")}</button>${i < thread.length - 1 ? `<span class="ar" aria-hidden="true">${icon("arrow", 14, 1.5)}</span>` : ""}</li>`).join("")}</ol>
      ${nx.length ? `<div class="next"><span class="lab">Next from ${shortName(bySlug[last]).replace(" (Ibn Rushd)", "")}</span>${nx.map(([x, rel]) => `<button type="button" data-go="${x.slug}">${shortName(x).replace(" (Ibn Rushd)", "")}<small>${rel}</small></button>`).join("")}</div>` : ""}`;
    el.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); select(b.dataset.go); }));
  }
  if (V === 3) onSelect = (s) => {
    document.querySelector(".starthere")?.remove();
    nodesEl.querySelector(".pulse")?.classList.remove("pulse");
    if (s && thread[thread.length - 1] !== s) thread.push(s);
    if (thread.length > 6) thread = thread.slice(-6);
    renderThread();
  };
  function startHere(s) {
    const n = nodesEl.querySelector(`[data-s="${s}"]`);
    n.classList.add("pulse");
    const p = P[s];
    stage.insertAdjacentHTML("beforeend", `<div class="starthere vchrome" style="left:${p.x + 40}px;top:${p.y - 30}px"><b>Start here</b><span>${shortName(bySlug[s])} taught Plato, who taught Aristotle. Click him to begin.</span></div>`);
  }

  // ---------- title screen ----------
  const hero = document.getElementById("hero");
  const counts = `${thinkers.length} thinkers · ${ERAS.length} eras · ${links.length} connections`;
  const starts = ["socrates", "plato", "descartes", "kant", "nietzsche"];
  hero.innerHTML = `<div class="in">
      <div class="kick fade" style="animation-delay:.2s">A Living Map of Thought</div>
      <h1 class="fade" style="animation-delay:.4s">The Living<br>Manuscript</h1>
      <div class="orn fade" style="animation-delay:.6s"><i></i><b></b><i></i></div>
      <p class="fade" style="animation-delay:.8s">Trace the lineage, ideas, and connections of history’s greatest thinkers — from Socrates to Wittgenstein.</p>
      <button class="btn primary fade" id="enter" style="animation-delay:1s">Enter the Network ${icon("arrow", 14, 2)}</button>
      ${V === 3 ? `<div class="starts fade" style="animation-delay:1.2s"><span>or start with</span>${starts.map((s) => `<button type="button" data-start="${s}">${face(bySlug[s], 26)}${LM.lastName(bySlug[s])}</button>`).join("")}</div>` : `<div class="counts fade" style="animation-delay:1.2s">${counts}</div>`}
    </div>
    <div class="quote fade" style="animation-delay:1.4s">“The unexamined life is not worth living.” — Socrates</div>`;

  function enter(start) {
    hero.classList.add("gone");
    document.body.classList.add("entered");
    canvas.classList.remove("behind");
    if (V === 2) assemble();
    if (V === 3) setTimeout(() => (start ? select(start) : startHere("socrates")), reduce ? 0 : 700);
  }
  document.getElementById("enter").addEventListener("click", () => enter());
  hero.querySelectorAll("[data-start]").forEach((b) => b.addEventListener("click", () => enter(b.dataset.start)));

  // Variant 2: after Enter, history assembles era by era.
  function assemble() {
    if (reduce) return;
    const ns = [...nodesEl.querySelectorAll(".node")].sort((a, b) => parseFloat(a.style.left) - parseFloat(b.style.left));
    ns.forEach((n, i) => n.animate([{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "none" }], { duration: 500, delay: 200 + i * 45, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }));
    stage.querySelectorAll(".heads .head").forEach((h, i) => h.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: 500, delay: 150 + i * 230, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }));
    svg.querySelectorAll("path").forEach((p) => {
      const ax = P[p.dataset.a].x, bx = P[p.dataset.b].x, i = ns.findIndex((n) => parseFloat(n.style.left) >= Math.max(ax, bx) - 1);
      const len = p.getTotalLength();
      const anim = p.classList.contains("dash")
        ? [{ opacity: 0 }, { opacity: p.style.opacity }]
        : [{ strokeDasharray: `${len} ${len}`, strokeDashoffset: len }, { strokeDasharray: `${len} ${len}`, strokeDashoffset: 0 }];
      p.animate(anim, { duration: 700, delay: 350 + i * 45, easing: "ease-out", fill: "backwards" });
    });
  }

  // ---------- phone list (today's phone homepage is a list) ----------
  document.getElementById("plist").innerHTML = `<h1>The Living Manuscript</h1><p class="lede">${counts}. Tap anyone to read their entry and see who they learned from.</p>` +
    ERAS.map((e) => `<h2>${e.numeral} · ${e.title}</h2>` + byBirth.filter((t) => t.era === e.slug).map((t) => `<a href="#">${t.portrait ? face(t, 42) : `<span class="face ini" style="width:42px;height:42px;font-size:18px">${t.name[0]}</span>`}<span><b>${shortName(t).replace(" (Ibn Rushd)", "")}</b><small>${fmtLife(t)} · ${t.branch}</small></span></a>`).join("")).join("");

  if (V === 1) canvas.classList.add("behind");
  draw();
  let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(draw, 120); });
})();
