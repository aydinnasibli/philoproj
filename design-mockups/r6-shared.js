/* Round 6 (family tree, refined): helpers shared by r6-hero-1/2/3. Needs t2-shared.js. */
(function () {
  const { $$, medal, glyph, go, span, call, LM } = T2;
  const { fmtLifeApp, shortName } = LM;
  const REL = { "m-in": "Teacher", in: "Drew on", "m-out": "Student", out: "Shaped" };

  const tile = (p, kind, extra = "") => {
    const m = kind.startsWith("m");
    return `<a class="r6-tile${m ? " m" : ""}" ${go(p)} data-kind="${kind}">${medal(p, m ? 68 : 52)}<span class="tx"><b>${shortName(p)}</b><small>${fmtLifeApp(p)}</small><span class="rel">${glyph(!m, 20)}${REL[kind]}</span>${extra}</span></a>`;
  };
  // Everyone before / after the thinker, oldest first.
  const before = (c) => [...c.drewOn.map((p) => [p, "in"]), ...c.teachers.map((p) => [p, "m-in"])].sort((a, b) => a[0].birth - b[0].birth);
  const after = (c) => [...c.students.map((p) => [p, "m-out"]), ...c.shaped.map((p) => [p, "out"])].sort((a, b) => a[0].birth - b[0].birth);
  const rowLabel = (word, t, list, note) =>
    `<p class="row-l"><span>${word} ${call(t)}</span>${list.length ? `<em>${note ? note + " · " : ""}${span(list.map((x) => x[0]))}</em>` : ""}</p>`;
  const quiet = (t) => `<p class="quiet"><span>${fmtLifeApp(t)}</span><i class="sep" aria-hidden="true"></i><a href="#">${t.branch}</a></p>`;

  const mk = (id, col) => `<marker id="${id}" viewBox="0 0 14 14" refX="12" refY="7" markerWidth="14" markerHeight="14" markerUnits="userSpaceOnUse" orient="auto"><path d="M2.5 2.5L12 7L2.5 11.5" fill="none" stroke="${col}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></marker>`;
  const defs = () => `<defs>${mk("r6a", "#18181b")}${mk("r6b", "#3f3f46")}</defs>`;
  const wire = (d, kind, slug, arrow = true) => {
    const m = kind.startsWith("m");
    return `<path class="r6w${m ? "" : " inf"}" data-slug="${slug}" d="${d}"${arrow ? ` marker-end="url(#${m ? "r6a" : "r6b"})"` : ""}/>`;
  };
  const vcurve = (x1, y1, x2, y2, f = 0.55) => { const k = (y2 - y1) * f; return `M${x1} ${y1}C${x1} ${y1 + k} ${x2} ${y2 - k} ${x2} ${y2}`; };
  const boxer = (root) => { const S = root.getBoundingClientRect(); return (el) => { const r = el.getBoundingClientRect(); return { l: r.left - S.left, r: r.right - S.left, t: r.top - S.top, b: r.bottom - S.top, w: r.width, h: r.height, cx: (r.left + r.right) / 2 - S.left, cy: (r.top + r.bottom) / 2 - S.top }; }; };
  // Spread n end points evenly across a span, so lines don't bunch up.
  const spread = (a, b, n, i) => (n === 1 ? (a + b) / 2 : a + ((b - a) * i) / (n - 1));
  const hover = (root) => {
    $$("a[data-kind]", root).forEach((a) => {
      const on = () => { root.classList.add("focus"); $$(".r6w", root).forEach((w) => w.classList.toggle("on", w.dataset.slug === a.dataset.go)); };
      const off = () => root.classList.remove("focus");
      a.addEventListener("mouseenter", on); a.addEventListener("focus", on); a.addEventListener("mouseleave", off); a.addEventListener("blur", off);
    });
  };
  // One generated sentence about the lineage, used when there is no written summary.
  const names = (l) => l.map((p) => typeof p === "string" ? p : shortName(p)).reduce((s, n, i, a) => s + (i === 0 ? "" : i === a.length - 1 ? " and " : ", ") + n, "");
  const lineageSentence = (t, c) => {
    const parts = [];
    if (c.teachers.length) parts.push(`learned from ${names(c.teachers)}`);
    if (c.drewOn.length) parts.push(`drew on ${names(c.drewOn)}`);
    if (c.students.length) parts.push(`taught ${names(c.students)}`);
    if (c.shaped.length) parts.push(`went on to shape ${names(c.shaped)}`);
    return parts.length ? `${call(t)} ${names(parts)}.` : `No one in the archive is linked to ${call(t)} yet.`;
  };
  window.R6 = { tile, before, after, rowLabel, quiet, defs, wire, vcurve, boxer, spread, hover, lineageSentence };
})();
