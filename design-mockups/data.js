/* Shared mockup data: copied from db/seed/data.ts (published entries only). */
(function () {
  const ERAS = [
    { slug: "pre-socratic",      title: "The Pre-Socratics",   short: "Pre-Socratics", start: -624, end: -400, numeral: "I" },
    { slug: "classical-greece",  title: "Classical Greece",    short: "Classical",     start: -470, end: -322, numeral: "II" },
    { slug: "hellenistic-roman", title: "Hellenistic & Roman", short: "Hellenistic",   start: -323, end: 200,  numeral: "III" },
    { slug: "late-antiquity",    title: "Late Antiquity",      short: "Late Antiquity",start: 200,  end: 600,  numeral: "IV" },
    { slug: "medieval",          title: "The Middle Ages",     short: "Medieval",      start: 600,  end: 1450, numeral: "V" },
    { slug: "early-modern",      title: "Early Modern",        short: "Early Modern",  start: 1450, end: 1780, numeral: "VI" },
    { slug: "modern",            title: "Modern Philosophy",   short: "Modern",        start: 1781, end: 1980, numeral: "VII" },
  ];

  // [slug, name, era, birth, death, branch, quote]
  const T = [
    ["thales", "Thales of Miletus", "pre-socratic", -624, -546, "Metaphysics", "Water is the first principle of all things."],
    ["anaximander", "Anaximander", "pre-socratic", -610, -546, "Cosmology", "The source of all things is the boundless."],
    ["pythagoras", "Pythagoras", "pre-socratic", -570, -495, "Mathematics", "All things are number."],
    ["heraclitus", "Heraclitus", "pre-socratic", -535, -475, "Metaphysics", "No one ever steps in the same river twice."],
    ["parmenides", "Parmenides", "pre-socratic", -515, -450, "Metaphysics", "What is, is; what is not, cannot be."],
    ["anaxagoras", "Anaxagoras", "pre-socratic", -500, -428, "Cosmology", "Mind set all things in order."],
    ["socrates", "Socrates", "classical-greece", -470, -399, "Ethics", "The unexamined life is not worth living."],
    ["antisthenes", "Antisthenes", "classical-greece", -446, -366, "Ethics", "Virtue is sufficient for happiness."],
    ["plato", "Plato", "classical-greece", -428, -348, "Metaphysics", "The beginning is the most important part of the work."],
    ["aristotle", "Aristotle", "classical-greece", -384, -322, "Logic", "Man is by nature a political animal."],
    ["epicurus", "Epicurus", "hellenistic-roman", -341, -270, "Ethics", "Death is nothing to us."],
    ["zeno-of-citium", "Zeno of Citium", "hellenistic-roman", -334, -262, "Ethics", "Happiness is a good flow of life."],
    ["seneca", "Seneca", "hellenistic-roman", -4, 65, "Ethics", "We suffer more often in imagination than in reality."],
    ["epictetus", "Epictetus", "hellenistic-roman", 50, 135, "Ethics", "It is not things that disturb us, but our judgements about things."],
    ["marcus-aurelius", "Marcus Aurelius", "hellenistic-roman", 121, 180, "Ethics", "Waste no more time arguing about what a good man should be. Be one."],
    ["plotinus", "Plotinus", "late-antiquity", 204, 270, "Metaphysics", "Never stop sculpting your own statue."],
    ["augustine", "Augustine of Hippo", "late-antiquity", 354, 430, "Theology", "Our heart is restless until it rests in you."],
    ["hypatia", "Hypatia", "late-antiquity", 360, 415, "Mathematics", ""],
    ["anselm", "Anselm of Canterbury", "medieval", 1033, 1109, "Theology", "I believe so that I may understand."],
    ["averroes", "Averroes (Ibn Rushd)", "medieval", 1126, 1198, "Metaphysics", "Truth does not contradict truth."],
    ["aquinas", "Thomas Aquinas", "medieval", 1225, 1274, "Theology", "Grace does not destroy nature but perfects it."],
    ["descartes", "René Descartes", "early-modern", 1596, 1650, "Epistemology", "I think, therefore I am."],
    ["spinoza", "Baruch Spinoza", "early-modern", 1632, 1677, "Metaphysics", "All things excellent are as difficult as they are rare."],
    ["locke", "John Locke", "early-modern", 1632, 1704, "Epistemology", "No man’s knowledge here can go beyond his experience."],
    ["leibniz", "Gottfried Wilhelm Leibniz", "early-modern", 1646, 1716, "Metaphysics", "This is the best of all possible worlds."],
    ["hume", "David Hume", "early-modern", 1711, 1776, "Epistemology", "Reason is, and ought only to be the slave of the passions."],
    ["wollstonecraft", "Mary Wollstonecraft", "early-modern", 1759, 1797, "Political Philosophy", "I do not wish them to have power over men; but over themselves."],
    ["kant", "Immanuel Kant", "modern", 1724, 1804, "Epistemology", "Two things fill the mind with ever new and increasing admiration and awe: the starry heavens above me and the moral law within me."],
    ["hegel", "Georg Wilhelm Friedrich Hegel", "modern", 1770, 1831, "Metaphysics", "The owl of Minerva spreads its wings only with the falling of the dusk."],
    ["kierkegaard", "Søren Kierkegaard", "modern", 1813, 1855, "Philosophy of Religion", "Life can only be understood backwards; but it must be lived forwards."],
    ["nietzsche", "Friedrich Nietzsche", "modern", 1844, 1900, "Ethics", "He who has a why to live can bear almost any how."],
    ["frege", "Gottlob Frege", "modern", 1848, 1925, "Logic", "Never ask for the meaning of a word in isolation, but only in the context of a proposition."],
    ["russell", "Bertrand Russell", "modern", 1872, 1970, "Logic", "The good life is one inspired by love and guided by knowledge."],
    ["wittgenstein", "Ludwig Wittgenstein", "modern", 1889, 1951, "Philosophy of Language", "The limits of my language mean the limits of my world."],
    ["sartre", "Jean-Paul Sartre", "modern", 1905, 1980, "Ontology", "Man is condemned to be free."],
    ["de-beauvoir", "Simone de Beauvoir", "modern", 1908, 1986, "Ethics", "One is not born, but rather becomes, a woman."],
  ];

  const PORTRAITS = new Set(["anaxagoras","anaximander","aquinas","aristotle","augustine","descartes","epictetus","epicurus","frege","hegel","hume","kant","kierkegaard","leibniz","locke","nietzsche","plato","plotinus","pythagoras","russell","socrates","spinoza","wittgenstein","wollstonecraft"]);

  const SUMMARIES = {
    socrates: "Socrates wrote nothing, yet changed philosophy forever by questioning everyone about how we should live.",
    plato: "Plato’s dialogues, starring Socrates, ask what justice, love and knowledge really are — and point to a realm of unchanging Forms.",
    aristotle: "Aristotle, Plato’s greatest student, studied nearly everything — logic, biology, ethics, politics — and grounded knowledge in the observable world.",
    kant: "Kant argued that the mind shapes experience — and that morality rests on duties we could will for everyone.",
    hume: "Hume showed that reason alone cannot justify our belief in cause and effect — habit does the work.",
    "marcus-aurelius": "Emperor of Rome, Marcus Aurelius wrote private notes to himself on duty, mortality and self-command — now known as the Meditations.",
    wittgenstein: "Wittgenstein explored the limits of language twice — first through logic, later through how we actually use words.",
    nietzsche: "Nietzsche announced the death of God and asked how we can create values in a world without fixed meaning.",
  };

  /** Teacher → student. */
  const MENTORSHIPS = [
    ["thales", "anaximander", "strong"], ["socrates", "plato", "strong"], ["socrates", "antisthenes", "strong"],
    ["plato", "aristotle", "strong"], ["russell", "wittgenstein", "strong"],
  ];
  /** Influencer → influenced. */
  const INFLUENCES = [
    ["anaxagoras","socrates","weak"],["heraclitus","plato","medium"],["parmenides","plato","strong"],["pythagoras","plato","medium"],
    ["antisthenes","zeno-of-citium","medium"],["socrates","zeno-of-citium","medium"],["zeno-of-citium","seneca","medium"],
    ["zeno-of-citium","epictetus","medium"],["epictetus","marcus-aurelius","strong"],["seneca","marcus-aurelius","weak"],
    ["plato","plotinus","strong"],["plotinus","hypatia","medium"],["plotinus","augustine","strong"],["plato","augustine","medium"],
    ["augustine","anselm","strong"],["aristotle","averroes","strong"],["averroes","aquinas","medium"],["aristotle","aquinas","strong"],
    ["augustine","aquinas","strong"],["anselm","descartes","weak"],["descartes","spinoza","strong"],["descartes","leibniz","medium"],
    ["spinoza","leibniz","medium"],["descartes","locke","medium"],["locke","hume","strong"],["locke","wollstonecraft","medium"],
    ["hume","kant","strong"],["leibniz","kant","strong"],["kant","hegel","strong"],["spinoza","hegel","medium"],["heraclitus","hegel","weak"],
    ["hegel","kierkegaard","strong"],["kierkegaard","sartre","medium"],["nietzsche","sartre","medium"],["hegel","de-beauvoir","medium"],
    ["sartre","de-beauvoir","strong"],["wollstonecraft","de-beauvoir","medium"],["kant","frege","weak"],
    ["leibniz","frege","medium"],["frege","russell","strong"],["frege","wittgenstein","strong"],
  ];

  const SCHOOLS = [
    { slug: "socratic-method", title: "The Socratic Method", range: "c. 430 – 360 BC", start: -430, end: -360, tagline: "Dialectic & examination", members: [["socrates",1],["antisthenes",0],["plato",0]] },
    { slug: "platonism", title: "Platonism", range: "c. 387 BC – AD 529", start: -387, end: 529, tagline: "The realm of Forms", members: [["plato",1],["augustine",0]],
      description: "Platonism holds that beyond the changing world of the senses lies a realm of eternal, perfect Forms — Justice, Beauty, the Good — that reason can come to know.",
      ideas: ["True reality is eternal and unchanging.", "The senses show only copies.", "The soul is immortal and can know the Forms."] },
    { slug: "aristotelianism", title: "Aristotelianism", range: "c. 335 BC onward", start: -335, end: 1600, open: true, tagline: "Logic, nature & virtue", members: [["aristotle",1],["averroes",1],["aquinas",0]] },
    { slug: "stoicism", title: "Stoicism", range: "c. 300 BC – AD 200", start: -300, end: 200, tagline: "Reason & equanimity", members: [["zeno-of-citium",1],["seneca",0],["epictetus",1],["marcus-aurelius",1]],
      description: "Founded by Zeno in Athens and loved in Rome, Stoicism teaches that virtue is the only good and that peace comes from accepting what we cannot control.",
      ideas: ["Virtue is the only true good.", "Focus on what is up to you.", "Live in agreement with nature and reason."] },
    { slug: "neoplatonism", title: "Neoplatonism", range: "c. AD 245 – 529", start: 245, end: 529, tagline: "The One & emanation", members: [["plotinus",1],["hypatia",0]] },
    { slug: "scholasticism", title: "Scholasticism", range: "c. 1050 – 1500", start: 1050, end: 1500, tagline: "Faith seeking understanding", members: [["anselm",0],["aquinas",1]] },
    { slug: "rationalism", title: "Rationalism", range: "c. 1637 – 1716", start: 1637, end: 1716, tagline: "Reason before experience", members: [["descartes",1],["spinoza",1],["leibniz",1]],
      description: "The rationalists held that the most important truths — about God, mind and substance — can be known by reason alone, with the certainty of mathematics.",
      ideas: ["Reason is the source of certain knowledge.", "Some ideas are innate.", "Reality can be understood like geometry."] },
    { slug: "empiricism", title: "Empiricism", range: "c. 1689 – 1776", start: 1689, end: 1776, tagline: "Knowledge from experience", members: [["locke",1],["hume",1]] },
    { slug: "critical-philosophy", title: "Critical Philosophy", range: "1781 – 1804", start: 1781, end: 1804, tagline: "The limits of reason", members: [["kant",1]] },
    { slug: "german-idealism", title: "German Idealism", range: "c. 1790 – 1831", start: 1790, end: 1831, tagline: "Spirit & dialectic", members: [["hegel",1]] },
    { slug: "existentialism", title: "Existentialism", range: "c. 1843 – 1980", start: 1843, end: 1980, tagline: "Existence before essence", members: [["kierkegaard",1],["nietzsche",0],["sartre",1],["de-beauvoir",1]],
      description: "Existentialism starts from the individual who must act without fixed answers. Anxiety, freedom and responsibility are not problems to solve but the shape of human life.",
      ideas: ["Existence precedes essence.", "We are condemned to be free.", "Authenticity means owning our choices."] },
    { slug: "analytic-philosophy", title: "Analytic Philosophy", range: "1879 onward", start: 1879, end: 2026, open: true, tagline: "Logic & language", members: [["frege",1],["russell",1],["wittgenstein",1]] },
  ];

  const SCHOOL_LINKS = [
    ["socratic-method","platonism"],["socratic-method","stoicism"],["platonism","aristotelianism"],["platonism","neoplatonism"],
    ["neoplatonism","scholasticism"],["aristotelianism","scholasticism"],["scholasticism","rationalism"],["rationalism","critical-philosophy"],
    ["empiricism","critical-philosophy"],["critical-philosophy","german-idealism"],["german-idealism","existentialism"],
    ["german-idealism","analytic-philosophy"],["empiricism","analytic-philosophy"],
  ];

  const PATHS = [
    { slug: "the-athenian-chain", title: "The Athenian Chain", level: "Beginner", minutes: 25, steps: 5,
      description: "Follow philosophy from teacher to student: Socrates, his student Plato, and Plato’s student Aristotle — three generations that shaped everything after them.",
      people: ["socrates","plato","aristotle"] },
    { slug: "reason-vs-experience", title: "Reason vs Experience", level: "Intermediate", minutes: 40, steps: 6,
      description: "Where does knowledge come from — pure thought or the senses? Follow the great debate of the 17th and 18th centuries to Kant’s surprising answer.",
      people: ["descartes","locke","hume","kant"] },
    { slug: "faith-reason-and-the-death-of-god", title: "Faith, Reason and the Death of God", level: "Advanced", minutes: 45, steps: 5,
      description: "From Augustine’s restless heart to Nietzsche’s announcement that God is dead: fifteen centuries of arguing about faith and reason.",
      people: ["augustine","aquinas","hegel","nietzsche"] },
  ];

  const thinkers = T.map(([slug, name, era, birth, death, branch, quote]) => ({
    slug, name, era, birth, death, branch, quote,
    portrait: PORTRAITS.has(slug) ? `portraits/${slug}.${slug === "plato" ? "png" : "jpg"}` : null,
    summary: SUMMARIES[slug] || "",
  }));
  const bySlug = Object.fromEntries(thinkers.map((t) => [t.slug, t]));

  // Unique undirected connections (mentorship wins over influence).
  const seen = new Set();
  const links = [];
  for (const [a, b, s] of MENTORSHIPS) { const k = [a, b].sort().join("|"); if (!seen.has(k)) { seen.add(k); links.push({ from: a, to: b, strength: s, kind: "mentor" }); } }
  for (const [a, b, s] of INFLUENCES) { const k = [a, b].sort().join("|"); if (!seen.has(k)) { seen.add(k); links.push({ from: a, to: b, strength: s, kind: "influence" }); } }
  const degree = {};
  for (const l of links) { degree[l.from] = (degree[l.from] || 0) + 1; degree[l.to] = (degree[l.to] || 0) + 1; }
  thinkers.forEach((t) => (t.degree = degree[t.slug] || 0));

  const fmtYear = (y) => (y < 0 ? `${Math.abs(y)} BC` : `${y}`);
  const fmtLife = (t) => (t.birth < 0 && t.death < 0 ? `${Math.abs(t.birth)} – ${Math.abs(t.death)} BC` : t.birth < 0 ? `${Math.abs(t.birth)} BC – AD ${t.death}` : `${t.birth} – ${t.death}`);
  const initial = (name) => name.replace(/^(The )/, "").trim()[0];
  const lastName = (t) => ({ "thales": "Thales", "zeno-of-citium": "Zeno", "augustine": "Augustine", "anselm": "Anselm", "averroes": "Averroes", "aquinas": "Aquinas", "marcus-aurelius": "Marcus Aurelius", "de-beauvoir": "de Beauvoir" }[t.slug] || t.name.split(" ").slice(-1)[0]);

  const shortName = (t) => ({ "hegel": "G. W. F. Hegel", "leibniz": "G. W. Leibniz", "thales": "Thales", "averroes": "Averroes", "augustine": "Augustine", "anselm": "Anselm", "aquinas": "Aquinas" }[t.slug] || t.name);

  // Connections of one thinker, grouped.
  const connections = (slug) => {
    const g = { teachers: [], students: [], drewOn: [], shaped: [] };
    for (const l of links) {
      if (l.kind === "mentor" && l.to === slug) g.teachers.push(bySlug[l.from]);
      if (l.kind === "mentor" && l.from === slug) g.students.push(bySlug[l.to]);
      if (l.kind === "influence" && l.to === slug) g.drewOn.push(bySlug[l.from]);
      if (l.kind === "influence" && l.from === slug) g.shaped.push(bySlug[l.to]);
    }
    return g;
  };

  // Stroke icons (Lucide-style paths), returned as inline SVG markup.
  const ICONS = {
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    lineage: '<path d="M21 12h-8"/><path d="M21 6H8"/><path d="M21 18h-8"/><path d="M3 6v4c0 1.1.9 2 2 2h3"/><path d="M3 10v6c0 1.1.9 2 2 2h3"/>',
    book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    archive: '<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
    paths: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    notes: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    dialogue: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    arrow: '<path d="M5 12h14M12 5l7 7-7 7"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    fit: '<path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/>',
    play: '<path d="M7 4v16l13-8z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    route: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
    compare: '<path d="M16 3h5v5"/><path d="M8 3H3v5"/><path d="M12 22v-8.3a4 4 0 0 0-1.17-2.83L3 3"/><path d="m15 9 6-6"/>',
    sparkle: '<path d="M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2z"/>',
    pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  };
  const icon = (name, size = 18, sw = 1.6) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

  // Year format used in today's app ("500 BC — 428 BC", "1033 AD — 1109 AD").
  const fmtLifeApp = (t) => `${Math.abs(t.birth)} ${t.birth < 0 ? "BC" : "AD"} — ${Math.abs(t.death)} ${t.death < 0 ? "BC" : "AD"}`;

  // Full entry used by the thinker-page mockups (copied from db/seed/data.ts).
  const DETAILS = {
    plato: {
      biography: [
        "Born into a leading Athenian family, Plato was a young follower of Socrates and was deeply marked by his execution. Around 387 BC he founded the Academy, often called the first university, which lasted for centuries.",
        "His dialogues argue that the things we see are imperfect copies of eternal Forms, which reason alone can grasp — an idea made vivid by the allegory of the cave in the Republic. Alfred North Whitehead called European philosophy ‘a series of footnotes to Plato’.",
      ],
      works: [
        { title: "Symposium", year: -385, synopsis: "Guests at a dinner party praise love, ending with Socrates on the soul’s ascent to beauty itself." },
        { title: "Republic", year: -375, synopsis: "A dialogue on justice that designs an ideal city ruled by philosopher-kings and contains the allegory of the cave." },
      ],
      takeaways: ["The visible world copies eternal Forms.", "Knowledge is recollection of what the soul already knew.", "Justice is each part of the soul doing its own work."],
      sources: [{ title: "The Republic", via: "Project Gutenberg", description: "Plato’s best-known dialogue on justice, the ideal city and the allegory of the cave." }],
      schools: ["socratic-method", "platonism"],
      events: [
        { year: -428, label: "Born in Athens" },
        { year: -399, label: "Socrates is executed" },
        { year: -387, label: "Founds the Academy" },
        { year: -385, label: "Symposium" },
        { year: -375, label: "Republic" },
        { year: -348, label: "Dies in Athens" },
      ],
    },
  };

  // Shared sidebar (today's navigation) for round-2 pages.
  const NAV = [["globe", "Network", "home-1.html"], ["lineage", "Lineage", "#"], ["book", "Schools", "#"], ["archive", "Thinkers", "phil-1.html"], ["paths", "Paths", "#"], ["notes", "My Notes", "#"], ["dialogue", "Dialogue", "#"]];
  const sidebar = (active) =>
    `<aside class="sidebar" aria-label="Main"><div class="brand">The Living Manuscript</div><nav>${NAV.map(([ic, label, href]) =>
      `<a href="${href}"${label === active ? ' aria-current="page"' : ""}><span class="ic">${icon(ic, 20, 1.5)}</span>${label}</a>`).join("")}</nav><button class="round" aria-label="Switch theme">${icon("sun", 16)}</button></aside>`;
  const face = (t, size) => `<span class="face" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.42)}px">${t.portrait ? `<img src="${t.portrait}" alt="">` : initial(t.name)}</span>`;

  window.LM = { ERAS, thinkers, bySlug, links, SCHOOLS, SCHOOL_LINKS, PATHS, DETAILS, fmtYear, fmtLife, fmtLifeApp, initial, lastName, shortName, connections, icon, sidebar, face };
})();

/* Floating switcher shared by every mockup page (not part of the designs). */
document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.mock; // e.g. "a-home" or "home-3"
  if (!page) return;
  const round3 = page.match(/^r([34])-(\d)$/);
  if (round3) {
    const R3 = round3[1] === "4"
      ? [["r4-1.html", "1 · Full strength"], ["r4-2.html", "2 · In order"], ["r4-3.html", "3 · Your thread"]]
      : [["r3-connect.html", "1 · Connect two"], ["r3-lecture.html", "2 · Blackboard"], ["r3-shelf.html", "3 · Bookshelf"]];
    round3.splice(1, 1);
    const nav = document.createElement("nav");
    nav.className = "mock-switcher";
    nav.tabIndex = 0;
    nav.setAttribute("aria-label", "Mockup switcher");
    nav.innerHTML = `<span class="pill">Round ${page[1]} · Home ${round3[1]} ▴</span><a href="index.html">All mockups</a><span class="sep"></span>` +
      R3.map(([href, label], i) => `<a href="${href}"${String(i + 1) === round3[1] ? ' aria-current="page"' : ""}>${label}</a>`).join("");
    if (document.body.dataset.switcher === "top") nav.classList.add("top");
    document.body.appendChild(nav);
    const css = document.createElement("style");
    css.textContent = `.mock-switcher.top{bottom:auto;top:14px}
.mock-switcher{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:9999;display:flex;align-items:center;gap:2px;padding:4px;border-radius:999px;background:rgba(20,20,22,.88);backdrop-filter:blur(10px);font:500 12px/1 system-ui,-apple-system,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.25)}
.mock-switcher a{color:#d6d3d1;text-decoration:none;padding:8px 12px;border-radius:999px;white-space:nowrap}
.mock-switcher a:hover{background:rgba(255,255,255,.08);color:#fff}
.mock-switcher a[aria-current]{background:#fafaf9;color:#111}
.mock-switcher .sep{width:1px;height:16px;background:rgba(255,255,255,.18);margin:0 4px}
.mock-switcher .pill{color:#e7e5e4;padding:7px 12px;white-space:nowrap}
.mock-switcher:not(:hover):not(:focus-within) a,.mock-switcher:not(:hover):not(:focus-within) .sep{display:none}
.mock-switcher:hover .pill,.mock-switcher:focus-within .pill{display:none}`;
    document.head.appendChild(css);
    return;
  }
  const round2 = page.match(/^(home|phil|thinker)-(\d)$/);
  if (round2) {
    const GROUPS = { home: ["Homepage", 5], phil: ["Thinkers list", 2], thinker: ["Thinker page", 2] };
    const [, group, n] = round2;
    const nav = document.createElement("nav");
    nav.className = "mock-switcher";
    nav.tabIndex = 0;
    nav.setAttribute("aria-label", "Mockup switcher");
    let html = `<span class="pill">${GROUPS[group][0]} ${n} ▴</span><a href="index.html">All mockups</a>`;
    for (const [g, [label, count]] of Object.entries(GROUPS)) {
      html += `<span class="sep"></span>`;
      for (let i = 1; i <= count; i++) html += `<a href="${g}-${i}.html"${g === group && String(i) === n ? ' aria-current="page"' : ""}>${count > 2 || i === 1 ? "" : ""}${g === "home" ? "Home " : g === "phil" ? "List " : "Page "}${i}</a>`;
    }
    nav.innerHTML = html;
    if (document.body.dataset.switcher === "top") nav.classList.add("top");
    document.body.appendChild(nav);
    const css = document.createElement("style");
    css.textContent = `.mock-switcher.top{bottom:auto;top:14px}
.mock-switcher{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:9999;display:flex;align-items:center;gap:2px;padding:4px;border-radius:999px;background:rgba(20,20,22,.88);backdrop-filter:blur(10px);font:500 12px/1 system-ui,-apple-system,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.25)}
.mock-switcher a{color:#d6d3d1;text-decoration:none;padding:8px 10px;border-radius:999px;white-space:nowrap}
.mock-switcher a:hover{background:rgba(255,255,255,.08);color:#fff}
.mock-switcher a[aria-current]{background:#fafaf9;color:#111}
.mock-switcher .sep{width:1px;height:16px;background:rgba(255,255,255,.18);margin:0 4px}
.mock-switcher .pill{color:#e7e5e4;padding:7px 12px;white-space:nowrap}
.mock-switcher:not(:hover):not(:focus-within) a,.mock-switcher:not(:hover):not(:focus-within) .sep{display:none}
.mock-switcher:hover .pill,.mock-switcher:focus-within .pill{display:none}`;
    document.head.appendChild(css);
    return;
  }
  const [dir, view] = page.split("-");
  const names = { a: "A · Refined", b: "B · Rubric", c: "C · Observatory" };
  const bar = document.createElement("nav");
  bar.className = "mock-switcher";
  bar.tabIndex = 0;
  bar.setAttribute("aria-label", "Mockup switcher");
  const link = (href, label, on) => `<a href="${href}"${on ? ' aria-current="page"' : ""}>${label}</a>`;
  bar.innerHTML =
    `<span class="pill">Mockup ${dir.toUpperCase()} · ${view === "home" ? "Home" : "Lineage"} ▴</span>` +
    link("index.html", "All mockups") +
    `<span class="sep"></span>` +
    ["a", "b", "c"].map((d) => link(`${d}-${view}.html`, names[d], d === dir)).join("") +
    `<span class="sep"></span>` +
    link(`${dir}-home.html`, "Home", view === "home") +
    link(`${dir}-lineage.html`, "Lineage", view === "lineage");
  document.body.appendChild(bar);
  if (document.body.dataset.switcher === "top") bar.classList.add("top");
  const css = document.createElement("style");
  css.textContent = `.mock-switcher.top{bottom:auto;top:14px}
.mock-switcher{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:9999;display:flex;align-items:center;gap:2px;padding:4px;border-radius:999px;background:rgba(20,20,22,.88);backdrop-filter:blur(10px);font:500 12px/1 system-ui,-apple-system,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.25)}
.mock-switcher a{color:#d6d3d1;text-decoration:none;padding:8px 12px;border-radius:999px;white-space:nowrap}
.mock-switcher a:hover{background:rgba(255,255,255,.08);color:#fff}
.mock-switcher a[aria-current]{background:#fafaf9;color:#111}
.mock-switcher .sep{width:1px;height:16px;background:rgba(255,255,255,.18);margin:0 4px}
.mock-switcher .pill{color:#e7e5e4;padding:7px 12px;white-space:nowrap}
.mock-switcher:not(:hover):not(:focus-within) a,.mock-switcher:not(:hover):not(:focus-within) .sep{display:none}
.mock-switcher:hover .pill,.mock-switcher:focus-within .pill{display:none}`;
  document.head.appendChild(css);
});
