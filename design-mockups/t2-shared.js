/* Round 5 (thinker-2 hero options): page chrome, thinker switching, and everything below the hero.
   Each t2-hero-N.html calls T2.start({ render(t, c), layout() }) with its own hero. */
(function () {
  const { ERAS, thinkers, bySlug, SCHOOLS, DETAILS, fmtLifeApp, shortName, lastName, connections, icon, sidebar, face, fmtYear } = LM;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const ROMAN = ["I", "II", "III", "IV", "V", "VI"];
  const FEMALE = new Set(["hypatia", "wollstonecraft", "de-beauvoir"]);
  const pron = (t) => (FEMALE.has(t.slug) ? { he: "she", his: "her", him: "her", He: "She" } : { he: "he", his: "his", him: "him", He: "He" });
  const call = (t) => lastName(t);
  const eraOf = (t) => ERAS.find((e) => e.slug === t.era);
  const fmtSpan = (a, b) => (a < 0 && b < 0 ? `${-a}–${-b} BC` : a < 0 ? `${-a} BC – ${b} AD` : b < 1000 ? `${a}–${b} AD` : `${a}–${b}`);
  const span = (list) => (list.length ? fmtSpan(Math.min(...list.map((p) => p.birth)), Math.max(...list.map((p) => p.death))) : "");
  const medal = (p, size) => {
    const f = face(p, size);
    return p.portrait ? f : f.replace('class="face"', 'class="face ini"');
  };
  const shareIc = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="M16 6l-4-4-4 4"/><path d="M12 2v13"/></svg>';
  const extIc = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>';
  const glyph = (dashed, w = 22) => `<svg width="${w}" height="6" aria-hidden="true"><line x1="0" y1="3" x2="${w}" y2="3" stroke="#3f3f46" stroke-width="1.6"${dashed ? ' stroke-dasharray="3 3"' : ""}/></svg>`;
  const go = (p) => `href="?t=${p.slug}" data-go="${p.slug}"`;
  const portrait = (t, cls = "portrait") =>
    `<figure class="${cls}">${t.portrait ? `<img src="${t.portrait}" alt="${t.slug === "plato" ? "Bust" : "Portrait"} of ${t.name}">` : `<span class="ini-big" aria-hidden="true">${t.name[0]}</span>`}</figure>`;
  const eraChip = (t) => { const e = eraOf(t); return `<a class="chip era-chip" href="#"><span class="num">${e.numeral}</span>·<span>${e.title}</span></a>`; };
  const metaLine = (t) => `<span>${fmtLifeApp(t)}</span><i class="sep" aria-hidden="true"></i><a href="#">${t.branch}</a>`;
  const actions = (t) =>
    `<a class="btn primary" href="#ask" data-ask>${icon("dialogue", 16)}Ask ${call(t)} a question</a>` +
    `<a class="btn ghost" href="#">${icon("pen", 16)}Add a note</a>` +
    `<button class="btn ghost" type="button" data-share>${shareIc}Share</button>` +
    `<a class="btn ghost" href="#">${icon("globe", 16)}See on the map</a>`;
  const quote = (t) => (t.quote ? `<p>“${t.quote}”</p>` : "");

  /* ---------- Life and times ---------- */
  let cur = null, X = null, events = [];
  function renderLife(t) {
    const first = call(t);
    const peers = thinkers.filter((o) => o.slug !== t.slug && o.birth <= t.death && o.death >= t.birth).sort((a, b) => a.birth - b.birth);
    const Y0 = Math.floor((t.birth - 40) / 10) * 10, Y1 = Math.ceil((t.death + 25) / 10) * 10;
    const step = Y1 - Y0 <= 200 ? 10 : Y1 - Y0 <= 400 ? 20 : 50;
    X = (y) => ((y - Y0) / (Y1 - Y0)) * 100;
    const allBC = Y1 <= 0, allAD = Y0 >= 0;
    const tickLabel = (y) => (allBC ? Math.abs(y) : allAD ? y : fmtYear(y));
    events = (DETAILS[t.slug] && DETAILS[t.slug].events) || [{ year: t.birth, label: "Born" }, { year: t.death, label: "Dies" }];
    $("#h-life").textContent = `Who was alive alongside ${first}`;
    $("#life-note").textContent = `Darker parts of each bar are the years shared with ${first}. Point at an event to line it up across every life.${allBC ? " All dates BC." : ""}`;
    if (!peers.length) {
      $("#tl").innerHTML = `<p class="tl-empty">No one else in the archive was alive at the same time as ${first}.</p>`;
      return;
    }
    const ticks = []; for (let y = Y0; y <= Y1; y += step) ticks.push(y);
    let tl = `<div class="tl-row tl-axis" aria-hidden="true"><span class="tl-name">Years${allBC ? " BC" : allAD && Y0 < 1000 ? " AD" : ""}</span><div class="tl-track">${ticks.map((y) => `<i class="tick${y % (step * 4) === 0 ? " major" : ""}${y % (step * 2) === 0 ? " half" : ""}" style="left:${X(y)}%"><span>${tickLabel(y)}</span></i>`).join("")}</div></div>`;
    tl += `<div class="tl-overlay" aria-hidden="true"><div class="band" style="left:${X(t.birth)}%;width:${X(t.death) - X(t.birth)}%"></div>${events.map((e, i) => `<div class="guide" data-ev="${i}" style="left:${X(e.year)}%"></div>`).join("")}</div>`;
    tl += `<ul style="list-style:none;margin:0;padding:0" aria-label="Contemporaries">` + peers.map((p) => {
      const a = Math.max(p.birth, Y0), b = Math.min(p.death, Y1), clip = p.birth < Y0, clipR = p.death > Y1;
      const ovA = Math.max(p.birth, t.birth), ovB = Math.min(p.death, t.death), yrs = ovB - ovA;
      const w = X(b) - X(a), ovL = ((X(ovA) - X(a)) / w) * 100, ovW = ((X(ovB) - X(ovA)) / w) * 100;
      const note = yrs > 0 ? `${yrs} years with ${first}` : p.death === t.birth ? `died the year ${first} was born` : `born the year ${first} died`;
      const notePos = 100 - X(b) > 16 ? `left:calc(${X(b)}% + 10px)` : `right:calc(${100 - X(a)}% + 10px)`;
      return `<li class="tl-row"><a class="tl-name" ${go(p)}>${face(p, 30)}<span><b>${shortName(p)}</b><small>${fmtLifeApp(p)}</small><small class="tl-note">${note}</small></span></a>
        <div class="tl-track"><span class="bar${clip ? " clip" : ""}${clipR ? " clipr" : ""}" style="left:${X(a)}%;width:${w}%">${yrs > 0 ? `<i class="ov" style="left:${ovL}%;width:${ovW}%"></i>` : ""}</span><span class="bar-note" data-a="${X(a)}" data-b="${X(b)}" style="${notePos}">${note}</span></div></li>`;
    }).join("") + `</ul>`;
    tl += `<div class="tl-row self"><span class="tl-name">${face(t, 36)}<span><b>${shortName(t)}</b><small>${fmtLifeApp(t)}</small></span></span>
      <div class="tl-track"><span class="bar" style="left:${X(t.birth)}%;width:${X(t.death) - X(t.birth)}%"></span>${events.map((e, i) => `<span class="mark" data-ev="${i}" style="left:${X(e.year)}%" aria-hidden="true"></span>`).join("")}</div></div>`;
    tl += `<div class="tl-row evrow"><span></span><ol class="tl-events" id="evs" aria-label="Events in ${first}’s life" style="list-style:none;margin:0;padding:0">${events.map((e, i) =>
      `<li class="ev" data-ev="${i}" tabindex="0"><b>${fmtYear(e.year)}</b><span>${e.label}</span></li>`).join("")}</ol></div>`;
    $("#tl").innerHTML = tl;
    const lightEv = (i, on) => $$(`[data-ev="${i}"]`).forEach((n) => n.classList.toggle("on", on));
    $$(".ev").forEach((el) => {
      const i = el.dataset.ev;
      ["mouseenter", "focus"].forEach((ev) => el.addEventListener(ev, () => lightEv(i, true)));
      ["mouseleave", "blur"].forEach((ev) => el.addEventListener(ev, () => lightEv(i, false)));
    });
  }

  function placeEvents() {
    const box = $("#evs"); if (!box) return;
    box.querySelectorAll(".leader").forEach((l) => l.remove());
    // keep each "N years with…" note inside its track: try right of the bar, then left of it, else inside the bar's start
    document.querySelectorAll(".bar-note").forEach((n) => {
      const tr = n.parentElement.getBoundingClientRect(), a = +n.dataset.a, b = +n.dataset.b, w = n.offsetWidth + 10;
      n.style.left = n.style.right = n.style.top = "";
      if ((tr.width * (100 - b)) / 100 >= w) n.style.left = `calc(${b}% + 10px)`;
      else if ((tr.width * a) / 100 >= w) n.style.right = `calc(${100 - a}% + 10px)`;
      else { n.style.left = `calc(${a}% + 10px)`; n.style.top = "calc(50% - 15px)"; }
    });
    if (matchMedia("(max-width:1100px)").matches) {          // tablet and phone: a plain list under the bar
      box.querySelectorAll(".ev").forEach((el) => { el.style.left = ""; el.style.top = ""; el.classList.remove("r"); });
      document.querySelectorAll(".guide").forEach((g) => (g.style.bottom = box.offsetHeight + "px"));
      return;
    }
    const W = box.clientWidth, LANE = 46, GAP = 4, LANES = 3;
    const evs = [...box.querySelectorAll(".ev")].map((el) => ({ el, x: (X(events[+el.dataset.ev].year) / 100) * W, w: el.offsetWidth }));
    let best = null; const cur = [];
    const ok = (e, lane, a, b) => {
      if (a < 0 || b > W + 30) return false;
      for (const p of cur) {
        if (p.lane === lane && !(b + GAP <= p.a || a >= p.b + GAP)) return false;
        if (p.lane < lane && e.x > p.a - 4 && e.x < p.b + 4) return false;
        if (p.lane > lane && p.x > a - 4 && p.x < b + 4) return false;
      }
      return true;
    };
    const cost = () => Math.max(...cur.map((p) => p.lane)) * 100 + cur.reduce((n, p) => n + p.lane * 3 + (p.r ? 1 : 0), 0);
    (function dfs(i) {
      if (i === evs.length) { const c = cost(); if (!best || c < best.c) best = { c, list: cur.map((p) => ({ ...p })) }; return; }
      const e = evs[i];
      for (let lane = 0; lane < LANES; lane++) for (const r of [false, true]) {
        const a = r ? e.x - e.w : e.x, b = r ? e.x : e.x + e.w;
        if (ok(e, lane, a, b)) { cur.push({ lane, a, b, r, x: e.x }); dfs(i + 1); cur.pop(); }
      }
    })(0);
    const list = best ? best.list : evs.map((e) => ({ lane: 0, a: e.x, b: e.x + e.w, r: false, x: e.x }));
    let maxLane = 0;
    list.forEach((p, i) => {
      const el = evs[i].el; maxLane = Math.max(maxLane, p.lane);
      el.classList.toggle("r", p.r); el.style.left = p.a + "px"; el.style.top = p.lane * LANE + 8 + "px";
      const ld = document.createElement("i"); ld.className = "leader"; ld.style.left = p.x + "px"; ld.style.top = "-6px"; ld.style.height = p.lane * LANE + 14 + "px";
      box.appendChild(ld);
    });
    box.style.height = (maxLane + 1) * LANE + 14 + "px";
    document.querySelectorAll(".guide").forEach((g) => (g.style.bottom = box.offsetHeight + "px"));
  }

  /* ---------- Tabs + rail ---------- */
  function renderLower(t) {
    const d = DETAILS[t.slug], first = call(t), P = pron(t), c = connections(t.slug);
    $("#tabs").setAttribute("aria-label", `About ${first}`);
    const note = `<p class="mock-note">In this mockup only Plato’s entry is filled in, so ${first}’s biography, ideas and works aren’t shown. The lineage above and the timeline are real. <a ${go(bySlug.plato)}>Back to Plato</a></p>`;
    const TABS = d ? [
      ["life", "Life", null, `<p class="lead">${t.summary}</p><div class="prose">${d.biography.map((p, i) => `<p${i === 0 ? ' class="dropcap"' : ""}>${p}</p>`).join("")}</div>`],
      ["ideas", "Ideas", d.takeaways.length, `<ol class="ideas">${d.takeaways.map((k, i) => `<li><span class="num" aria-hidden="true">${ROMAN[i]}</span><p>${k}</p></li>`).join("")}</ol>`],
      ["works", "Works", d.works.length, `<ol class="works">${[...d.works].sort((a, b) => a.year - b.year).map((w) => `<li><span class="yr">${fmtYear(w.year)}</span><div><h3>${w.title}</h3><p>${w.synopsis}</p></div></li>`).join("")}</ol>`],
      ["read", "Read the original", null, d.sources.map((s) => `<div class="source"><div><h3>${s.title}</h3><p class="via">Free to read via ${s.via}</p><p>${s.description}</p></div><a class="btn ghost" href="#">Open the text ${extIc}</a></div>`).join("") + `<p class="panel-note">Public-domain translations open on the source’s own site.</p>`],
    ] : [["life", "Life", null, `${t.summary ? `<p class="lead">${t.summary}</p>` : ""}${note}`]];
    $("#tabs").innerHTML = TABS.map(([id, label, n], i) =>
      `<button class="tab" role="tab" id="tab-${id}" aria-controls="panel-${id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${label}${n ? `<small aria-hidden="true">${n}</small>` : ""}</button>`).join("");
    $("#panels").innerHTML = TABS.map(([id, , , html], i) =>
      `<div role="tabpanel" id="panel-${id}" aria-labelledby="tab-${id}" tabindex="0"${i === 0 ? "" : " hidden"}>${html}</div>`).join("");
    const tabs = $$('[role="tab"]');
    const select = (tab, focus) => {
      tabs.forEach((b) => { const on = b === tab; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; $("#" + b.getAttribute("aria-controls")).hidden = !on; });
      if (focus) tab.focus();
    };
    tabs.forEach((b, i) => {
      b.addEventListener("click", () => select(b));
      b.addEventListener("keydown", (e) => {
        const k = e.key, n = tabs.length;
        const j = k === "ArrowRight" ? (i + 1) % n : k === "ArrowLeft" ? (i - 1 + n) % n : k === "Home" ? 0 : k === "End" ? n - 1 : -1;
        if (j > -1) { e.preventDefault(); select(tabs[j], true); }
      });
    });

    $("#ask-h").innerHTML = `${icon("dialogue", 15)}<span>Dialogue</span>`;
    $("#h-ask").textContent = `Ask ${first} a question`;
    $("#ask-sub").textContent = `Put a question to ${first} and get an answer in ${P.his} own voice.`;
    $("#ask-label").textContent = `Your question for ${first}`;
    $("#ask-in").placeholder = t.slug === "plato" ? "Ask about justice, the soul, the Forms…" : `Ask about ${t.branch.toLowerCase()}…`;
    $("#send").innerHTML = icon("arrow", 18, 1.8); $("#send").setAttribute("aria-label", `Ask ${first}`);
    const qs = t.slug === "plato" ? ["What is justice?", "Explain the allegory of the cave", "Why did Socrates have to die?"]
      : [c.teachers[0] ? `What did you learn from ${call(c.teachers[0])}?` : c.drewOn[0] ? `What did you take from ${call(c.drewOn[0])}?` : "Who were you answering?",
         "What is your most important idea?", "Where should a beginner start with you?"];
    $("#sugg").innerHTML = qs.map((q) => `<button type="button">${icon("sparkle", 14)}${q}</button>`).join("");
    $$("#sugg button").forEach((b) => b.addEventListener("click", () => { const i = $("#ask-in"); i.value = b.textContent; i.focus(); }));
    $("#fine").textContent = `Answers are written by AI in ${first}’s voice and can be wrong. Check them against the sources.`;
    const schools = SCHOOLS.filter((s) => s.members.some(([m]) => m === t.slug));
    $("#sch-card").hidden = !schools.length;
    $("#schools").innerHTML = schools.map((s) =>
      `<a href="#"><span><b>${s.title}</b><small style="display:block">${s.range} · ${s.tagline}</small></span>${icon("arrow", 15)}</a>`).join("");
  }

  const BELOW = `
    <section class="panel life" aria-labelledby="h-life">
      <div class="sec-head">
        <div><span class="eyebrow">Life and times</span><h2 id="h-life"></h2></div>
        <p id="life-note"></p>
      </div>
      <div class="tl" id="tl"></div>
    </section>
    <div class="lower">
      <div>
        <div class="tabs" role="tablist" id="tabs"></div>
        <div id="panels"></div>
      </div>
      <aside class="rail" aria-label="Ask and explore">
        <section class="card ask" id="ask" aria-labelledby="h-ask">
          <div class="card-h" id="ask-h"></div>
          <h2 id="h-ask"></h2>
          <p class="sub" id="ask-sub"></p>
          <form id="ask-form" action="#">
            <label><span class="sr-only" id="ask-label"></span><input id="ask-in" type="text" autocomplete="off"></label>
            <button class="send" type="submit" id="send"></button>
          </form>
          <p class="try" id="try-l">Try asking</p>
          <div class="sugg" id="sugg" role="group" aria-labelledby="try-l"></div>
          <p class="fine" id="fine"></p>
        </section>
        <section class="card" id="sch-card" aria-labelledby="h-sch">
          <h2 class="card-h" id="h-sch" style="margin:0">Schools</h2>
          <div class="schools" id="schools"></div>
        </section>
      </aside>
    </div>`;

  /* ---------- Start ---------- */
  function start(hero) {
    const n = document.body.dataset.hero;
    $("#side").outerHTML = sidebar("Thinkers");
    document.querySelector(".with-sidebar").insertAdjacentHTML("beforebegin",
      `<header class="mhead"><b>The Living Manuscript</b><button type="button" aria-label="Open menu"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button></header>`);
    $("#below").innerHTML = BELOW;
    $("#ask-form").addEventListener("submit", (e) => e.preventDefault());

    const sw = document.createElement("nav");
    sw.className = "mock-switcher"; sw.tabIndex = 0; sw.setAttribute("aria-label", "Mockup switcher");
    document.body.appendChild(sw);

    let raf = 0;
    const layout = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { hero.layout && hero.layout(); placeEvents(); }); };
    const show = (slug) => {
      const t = bySlug[slug] || bySlug.plato; cur = t;
      const e = eraOf(t);
      document.title = `${t.name} · Round ${document.body.dataset.round || 5} hero ${n} · The Living Manuscript`;
      $("#crumbs").innerHTML = `<li><a href="#">Thinkers</a></li><li><a href="#">${e.title}</a></li><li aria-current="page">${t.name}</li>`;
      const c = connections(t.slug);
      for (const k of Object.keys(c)) c[k].sort((a, b) => a.birth - b.birth);   // oldest first in every group
      hero.render(t, c);
      renderLife(t); renderLower(t);
      const q = t.slug === "plato" ? "" : `?t=${t.slug}`;
      const B = document.body.dataset, round = B.round || "5", prefix = B.prefix || "t2-hero-", before = B.before || "thinker-2.html";
      sw.innerHTML = `<span class="pill">Round ${round} · Hero ${n} ▴</span><a href="index.html">All mockups</a><a href="${before}${before.startsWith("t2-") ? q : ""}">Before</a><span class="sep"></span>` +
        [1, 2, 3].map((i) => `<a href="${prefix}${i}.html${q}"${String(i) === n ? ' aria-current="page"' : ""}>Hero ${i}</a>`).join("");
      $$("#hero img").forEach((img) => img.complete || img.addEventListener("load", layout, { once: true }));
      layout();
    };
    const param = () => new URLSearchParams(location.search).get("t") || "plato";

    document.addEventListener("click", (ev) => {
      const a = ev.target.closest("a[data-go]");
      if (a && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey && ev.button === 0) {
        ev.preventDefault();
        if (a.dataset.go === cur.slug) return;
        history.pushState(null, "", a.dataset.go === "plato" ? location.pathname : `?t=${a.dataset.go}`);
        show(a.dataset.go);
        scrollTo(0, 0);
        const h = $("#hero h1"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
        return;
      }
      const ask = ev.target.closest("[data-ask]");
      if (ask) { ev.preventDefault(); $("#ask").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth", block: "start" }); $("#ask-in").focus({ preventScroll: true }); return; }
      if (ev.target.closest("[data-share]")) { navigator.clipboard && navigator.clipboard.writeText(location.href).catch(() => {}); return; }
      const dead = ev.target.closest('a[href="#"]'); if (dead) ev.preventDefault();
    });
    addEventListener("popstate", () => { show(param()); });
    addEventListener("resize", layout);
    addEventListener("load", layout);
    document.fonts && document.fonts.ready.then(layout);
    if (window.ResizeObserver) new ResizeObserver(layout).observe($("#hero"));
    show(param());
  }

  window.T2 = { $, $$, pron, call, eraOf, span, fmtSpan, medal, glyph, go, portrait, eraChip, metaLine, actions, quote, start, LM };
})();
