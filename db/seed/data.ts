/*
 * Mock content for testing every page. Real thinkers with accurate dates and
 * well-known (attributed) quotes; texts are short summaries written for this site.
 * Negative years = BC. `wiki` is the English Wikipedia title used to fetch a
 * public-domain portrait (only public-domain images are used).
 */

import type { ImportantWork, PrimarySource } from "../schema";

const gutenberg = (id: number) => `https://www.gutenberg.org/ebooks/${id}`;

/* ── Eras ─────────────────────────────────────────────────────────────── */

export const ERAS = [
  {
    slug: "pre-socratic",
    title: "The Pre-Socratics",
    startYear: -624,
    endYear: -400,
    description:
      "The first Greek thinkers to explain the world through nature and reason instead of myth — asking what everything is made of, and whether anything truly changes.",
  },
  {
    slug: "classical-greece",
    title: "Classical Greece",
    startYear: -470,
    endYear: -322,
    description:
      "Athens becomes the centre of philosophy. Socrates' questions, Plato's Academy and Aristotle's Lyceum set the agenda for the next two thousand years.",
  },
  {
    slug: "hellenistic-roman",
    title: "Hellenistic & Roman",
    startYear: -323,
    endYear: 200,
    description:
      "After Alexander, philosophy turns to the art of living well. Stoics, Epicureans and Cynics offer competing roads to peace of mind.",
  },
  {
    slug: "late-antiquity",
    title: "Late Antiquity",
    startYear: 200,
    endYear: 600,
    description:
      "Neoplatonism flourishes and meets a rising Christianity; thinkers like Augustine weave Greek philosophy into faith.",
  },
  {
    slug: "medieval",
    title: "The Middle Ages",
    startYear: 600,
    endYear: 1450,
    description:
      "Islamic, Jewish and Christian scholars recover Aristotle and build vast systems reconciling reason with revelation.",
  },
  {
    slug: "early-modern",
    title: "Early Modern",
    startYear: 1450,
    endYear: 1780,
    description:
      "The scientific revolution raises a new question: do we gain knowledge through reason alone, or only through experience?",
  },
  {
    slug: "modern",
    title: "Modern Philosophy",
    startYear: 1781,
    endYear: 1980,
    description:
      "From Kant's critique onward: idealism, existentialism, and the analytic turn to logic and language.",
  },
] as const;

export type EraSlug = (typeof ERAS)[number]["slug"];

/* ── Thinkers ─────────────────────────────────────────────────────────── */

export type SeedThinker = {
  slug: string;
  name: string;
  wiki: string;
  era: EraSlug;
  birthYear: number;
  deathYear: number;
  coreBranch: string;
  hookQuote: string;
  shortSummary: string;
  fullBiography: string;
  importantWorks: ImportantWork[];
  keyTakeaways: string[];
  primarySources: PrimarySource[];
  draft?: boolean;
};

export const THINKERS: SeedThinker[] = [
  {
    slug: "thales",
    name: "Thales of Miletus",
    wiki: "Thales of Miletus",
    era: "pre-socratic",
    birthYear: -624,
    deathYear: -546,
    coreBranch: "Metaphysics",
    hookQuote: "Water is the first principle of all things.",
    shortSummary:
      "Often called the first philosopher, Thales explained the world through a single natural principle — water — instead of the gods.",
    fullBiography:
      "Thales lived in Miletus, a busy Greek trading city on the coast of Asia Minor. Later writers credit him with predicting a solar eclipse, traditionally dated to 585 BC, and with measuring the height of the pyramids from their shadows.\n\nNone of his writings survive; we know him through Aristotle and later reports. What made him new was the question he asked — what is everything made of? — and the kind of answer he looked for: a natural cause that reason could examine.",
    importantWorks: [],
    keyTakeaways: [
      "Look for natural causes instead of mythical ones.",
      "Everything may share one underlying substance.",
      "Philosophy begins with a question about the whole.",
    ],
    primarySources: [],
  },
  {
    slug: "anaximander",
    name: "Anaximander",
    wiki: "Anaximander",
    era: "pre-socratic",
    birthYear: -610,
    deathYear: -546,
    coreBranch: "Cosmology",
    hookQuote: "The source of all things is the boundless.",
    shortSummary:
      "A student of Thales, Anaximander proposed that everything comes from the apeiron — 'the boundless', an endless stuff with no fixed qualities.",
    fullBiography:
      "Anaximander followed Thales in Miletus and is said to have drawn one of the first maps of the known world. He argued that no single element such as water could be the origin of everything, because opposites like hot and cold would destroy one another.\n\nInstead he proposed the apeiron, from which all things arise and to which they return 'according to necessity'. A single sentence of his book survives — the oldest surviving sentence of Western philosophy.",
    importantWorks: [
      {
        title: "On Nature (fragment)",
        year: -547,
        synopsis: "Only one sentence survives: things pay penalty to one another for injustice 'according to the ordering of time'.",
      },
    ],
    keyTakeaways: [
      "The origin of things need not be any familiar element.",
      "Opposites balance each other over time.",
      "The cosmos follows an impersonal order.",
    ],
    primarySources: [],
  },
  {
    slug: "pythagoras",
    name: "Pythagoras",
    wiki: "Pythagoras",
    era: "pre-socratic",
    birthYear: -570,
    deathYear: -495,
    coreBranch: "Mathematics",
    hookQuote: "All things are number.",
    shortSummary:
      "Pythagoras founded a community that treated numbers as the hidden structure of reality and the soul as immortal.",
    fullBiography:
      "Born on Samos, Pythagoras settled in Croton in southern Italy around 530 BC, where he led a close-knit community with strict rules on diet and silence. Its members studied mathematics, music and astronomy as a way of purifying the soul.\n\nThe discovery that musical harmonies follow simple number ratios convinced the Pythagoreans that number is the structure of reality. Because the school shared its discoveries, it is hard to know what Pythagoras himself found — including the famous theorem.",
    importantWorks: [],
    keyTakeaways: [
      "Mathematics reveals the order of the world.",
      "Harmony is a matter of proportion.",
      "Philosophy can be a whole way of life.",
    ],
    primarySources: [],
  },
  {
    slug: "heraclitus",
    name: "Heraclitus",
    wiki: "Heraclitus",
    era: "pre-socratic",
    birthYear: -535,
    deathYear: -475,
    coreBranch: "Metaphysics",
    hookQuote: "No one ever steps in the same river twice.",
    shortSummary: "Heraclitus saw the world as constant change, held together by a hidden order he called the logos.",
    fullBiography:
      "Heraclitus of Ephesus wrote in short, riddling sayings that earned him the nickname 'the Obscure'. He held that everything is in flux, like a river whose waters are always new, and that fire best expresses this restless reality.\n\nYet change is not chaos for him. Opposites — day and night, war and peace — belong together, bound by the logos, a rational order most people fail to notice. His ideas shaped Plato, the Stoics and, much later, Hegel and Nietzsche.",
    importantWorks: [],
    keyTakeaways: [
      "Change is the basic fact of reality.",
      "Opposites depend on each other.",
      "A hidden reason (logos) orders the flux.",
    ],
    primarySources: [],
  },
  {
    slug: "parmenides",
    name: "Parmenides",
    wiki: "Parmenides",
    era: "pre-socratic",
    birthYear: -515,
    deathYear: -450,
    coreBranch: "Metaphysics",
    hookQuote: "What is, is; what is not, cannot be.",
    shortSummary: "Parmenides argued by pure reason that change and plurality are illusions: what is, simply is.",
    fullBiography:
      "Parmenides of Elea set out his philosophy in a poem in which a goddess shows him two roads: the way of truth and the way of opinion. On the way of truth he reasons that 'what is not' cannot be thought or spoken, so nothing can come into being or pass away.\n\nHis conclusion — that reality is one, unchanging and eternal — clashed with everything the senses report. That clash forced later thinkers, from Plato to the atomists, to explain how change is possible at all.",
    importantWorks: [
      {
        title: "On Nature",
        year: -475,
        synopsis: "A philosophical poem in hexameter; about 160 lines survive, including most of the 'Way of Truth'.",
      },
    ],
    keyTakeaways: [
      "Reason can overrule the senses.",
      "Nothing comes from nothing.",
      "Being is one and unchanging.",
    ],
    primarySources: [],
  },
  {
    slug: "anaxagoras",
    name: "Anaxagoras",
    wiki: "Anaxagoras",
    era: "pre-socratic",
    birthYear: -500,
    deathYear: -428,
    coreBranch: "Cosmology",
    hookQuote: "Mind set all things in order.",
    shortSummary: "Anaxagoras brought philosophy to Athens and taught that Mind (nous) set the universe in motion.",
    fullBiography:
      "Born in Clazomenae, Anaxagoras moved to Athens around 460 BC and became a friend of the statesman Pericles. He claimed the sun was a fiery stone rather than a god — a view that led to a charge of impiety and his exile to Lampsacus.\n\nHe taught that everything contains a portion of everything else, and that an ordering Mind first set the mixture spinning. Socrates later said he was thrilled by this idea, then disappointed that Anaxagoras used Mind so little in his explanations.",
    importantWorks: [],
    keyTakeaways: [
      "The heavens are made of ordinary matter.",
      "Mind is the source of cosmic order.",
      "In everything there is a share of everything.",
    ],
    primarySources: [],
  },
  {
    slug: "socrates",
    name: "Socrates",
    wiki: "Socrates",
    era: "classical-greece",
    birthYear: -470,
    deathYear: -399,
    coreBranch: "Ethics",
    hookQuote: "The unexamined life is not worth living.",
    shortSummary: "Socrates wrote nothing, yet changed philosophy forever by questioning everyone about how we should live.",
    fullBiography:
      "Socrates spent his life in the streets and gymnasia of Athens, questioning politicians, poets and craftsmen about justice, courage and virtue. His method — asking questions until hidden contradictions appear — angered many and won a few devoted young followers.\n\nIn 399 BC he was tried for impiety and corrupting the youth and sentenced to death by drinking hemlock. He refused to escape. Everything we know of him comes from others, above all from Plato's dialogues.",
    importantWorks: [],
    keyTakeaways: [
      "Wisdom begins with knowing what you don't know.",
      "Virtue is a kind of knowledge.",
      "It is better to suffer injustice than to do it.",
    ],
    primarySources: [
      {
        title: "Apology (by Plato)",
        url: gutenberg(1656),
        description: "Plato's account of the speech Socrates gave at his trial in 399 BC.",
        excerpt:
          "I am better off than he is,—for he knows nothing, and thinks that he knows; I neither know nor think that I know.",
      },
    ],
  },
  {
    slug: "antisthenes",
    name: "Antisthenes",
    wiki: "Antisthenes",
    era: "classical-greece",
    birthYear: -446,
    deathYear: -366,
    coreBranch: "Ethics",
    hookQuote: "Virtue is sufficient for happiness.",
    shortSummary:
      "A devoted follower of Socrates, Antisthenes taught that virtue alone is enough for happiness — inspiring the Cynics.",
    fullBiography:
      "Antisthenes studied rhetoric before becoming one of Socrates' closest companions; he was present at his death. Afterwards he taught at the Cynosarges gymnasium in Athens.\n\nHe stressed Socratic self-control and endurance over theory, and held that virtue can be taught and, once gained, cannot be lost. His plain, demanding way of life was carried further by Diogenes and the Cynics, and through them shaped the Stoics.",
    importantWorks: [],
    keyTakeaways: [
      "Virtue can be taught.",
      "Self-control matters more than comfort.",
      "Live by reason, not by convention.",
    ],
    primarySources: [],
  },
  {
    slug: "plato",
    name: "Plato",
    wiki: "Plato",
    era: "classical-greece",
    birthYear: -428,
    deathYear: -348,
    coreBranch: "Metaphysics",
    hookQuote: "The beginning is the most important part of the work.",
    shortSummary:
      "Plato's dialogues, starring Socrates, ask what justice, love and knowledge really are — and point to a realm of unchanging Forms.",
    fullBiography:
      "Born into a leading Athenian family, Plato was a young follower of Socrates and was deeply marked by his execution. Around 387 BC he founded the Academy, often called the first university, which lasted for centuries.\n\nHis dialogues argue that the things we see are imperfect copies of eternal Forms, which reason alone can grasp — an idea made vivid by the allegory of the cave in the Republic. Alfred North Whitehead called European philosophy 'a series of footnotes to Plato'.",
    importantWorks: [
      {
        title: "Republic",
        year: -375,
        synopsis:
          "A dialogue on justice that designs an ideal city ruled by philosopher-kings and contains the allegory of the cave.",
      },
      {
        title: "Symposium",
        year: -385,
        synopsis: "Guests at a dinner party praise love, ending with Socrates on the soul's ascent to beauty itself.",
      },
    ],
    keyTakeaways: [
      "The visible world copies eternal Forms.",
      "Knowledge is recollection of what the soul already knew.",
      "Justice is each part of the soul doing its own work.",
    ],
    primarySources: [
      {
        title: "The Republic",
        url: gutenberg(1497),
        description: "Plato's best-known dialogue on justice, the ideal city and the allegory of the cave.",
        excerpt: "",
      },
    ],
  },
  {
    slug: "aristotle",
    name: "Aristotle",
    wiki: "Aristotle",
    era: "classical-greece",
    birthYear: -384,
    deathYear: -322,
    coreBranch: "Logic",
    hookQuote: "Man is by nature a political animal.",
    shortSummary:
      "Aristotle, Plato's greatest student, studied nearly everything — logic, biology, ethics, politics — and grounded knowledge in the observable world.",
    fullBiography:
      "Aristotle came to Plato's Academy at seventeen and stayed for twenty years. He later tutored the young Alexander the Great and founded his own school, the Lyceum, in Athens.\n\nRejecting Plato's separate Forms, he looked for form within things themselves. He created formal logic, classified hundreds of animals, and argued that the good life is eudaimonia — flourishing through the exercise of virtue, a mean between extremes.",
    importantWorks: [
      {
        title: "Nicomachean Ethics",
        year: -340,
        synopsis: "Lectures on happiness, virtue as a mean between extremes, friendship and the contemplative life.",
      },
      {
        title: "Politics",
        year: -350,
        synopsis: "On the city as the natural setting for a good human life, and on the merits of different constitutions.",
      },
    ],
    keyTakeaways: [
      "Form exists in things, not apart from them.",
      "Virtue is a mean between excess and deficiency.",
      "Humans flourish in community.",
    ],
    primarySources: [
      {
        title: "The Nicomachean Ethics",
        url: gutenberg(8438),
        description: "Aristotle's lectures on the good life and the virtues.",
        excerpt: "",
      },
    ],
  },
  {
    slug: "diogenes",
    name: "Diogenes of Sinope",
    wiki: "Diogenes",
    era: "classical-greece",
    birthYear: -412,
    deathYear: -323,
    coreBranch: "Ethics",
    hookQuote: "I am a citizen of the world.",
    shortSummary: "Diogenes lived in a large jar in Athens and mocked every convention in the name of a life according to nature.",
    fullBiography:
      "Draft entry — not yet published. Diogenes carried the ideas of Antisthenes to an extreme, owning almost nothing and living in public.\n\nThis entry is a draft so you can check that drafts never appear on the public site.",
    importantWorks: [],
    keyTakeaways: ["Convention is not the same as nature."],
    primarySources: [],
    draft: true,
  },
  {
    slug: "epicurus",
    name: "Epicurus",
    wiki: "Epicurus",
    era: "hellenistic-roman",
    birthYear: -341,
    deathYear: -270,
    coreBranch: "Ethics",
    hookQuote: "Death is nothing to us.",
    shortSummary:
      "Epicurus taught that a happy life is a calm one: free from fear of the gods and of death, with simple pleasures shared among friends.",
    fullBiography:
      "Epicurus founded his school in a garden outside Athens around 306 BC and admitted women and slaves — unusual at the time. He built on the atomism of Democritus: the world is atoms moving in the void, and the gods take no interest in us.\n\nIf death is just the end of sensation, he argued, it is nothing to fear. The pleasure he valued was the absence of pain and anxiety, not indulgence — a life of friendship, modest needs and clear thinking.",
    importantWorks: [
      {
        title: "Letter to Menoeceus",
        year: -300,
        synopsis: "A short letter summarising his ethics: fear neither the gods nor death, and seek simple pleasures.",
      },
    ],
    keyTakeaways: [
      "Pleasure is the absence of pain and fear.",
      "Death is nothing to fear.",
      "Friendship is among life's greatest goods.",
    ],
    primarySources: [],
  },
  {
    slug: "zeno-of-citium",
    name: "Zeno of Citium",
    wiki: "Zeno of Citium",
    era: "hellenistic-roman",
    birthYear: -334,
    deathYear: -262,
    coreBranch: "Ethics",
    hookQuote: "Happiness is a good flow of life.",
    shortSummary:
      "Zeno founded Stoicism in a painted porch in Athens, teaching that virtue — living in agreement with nature — is the only true good.",
    fullBiography:
      "A merchant from Citium on Cyprus, Zeno is said to have turned to philosophy after a shipwreck brought him to Athens. He studied with the Cynic Crates and others before teaching in the Stoa Poikile, the 'painted porch' that gave the Stoics their name.\n\nHe divided philosophy into logic, physics and ethics, and taught that a rational order runs through the cosmos. Living well means living in agreement with that order: wealth, health and reputation are 'indifferent'; only virtue is good.",
    importantWorks: [],
    keyTakeaways: [
      "Virtue is the only true good.",
      "Live in agreement with nature and reason.",
      "External things are 'indifferent'.",
    ],
    primarySources: [],
  },
  {
    slug: "seneca",
    name: "Seneca",
    wiki: "Seneca the Younger",
    era: "hellenistic-roman",
    birthYear: -4,
    deathYear: 65,
    coreBranch: "Ethics",
    hookQuote: "We suffer more often in imagination than in reality.",
    shortSummary:
      "Roman statesman and dramatist, Seneca wrote vivid letters on how Stoic philosophy helps us face anger, grief and death.",
    fullBiography:
      "Seneca was a leading figure in Rome, tutor and later advisor to the emperor Nero, and enormously rich — a tension his critics never let him forget. In AD 65 Nero accused him of conspiracy and ordered him to take his own life, which he did with Stoic composure.\n\nHis Letters to Lucilius turn Stoic doctrine into practical advice: how to use time, how to face fear and loss, and how to keep our judgements, not events, in charge of our peace of mind.",
    importantWorks: [
      {
        title: "Letters to Lucilius",
        year: 65,
        synopsis: "124 letters of practical philosophy written in his final years.",
      },
      {
        title: "On the Shortness of Life",
        year: 49,
        synopsis: "Life is long enough if we know how to use it; we waste it on busyness.",
      },
    ],
    keyTakeaways: [
      "Time is our most precious possession.",
      "Fear is usually worse than the thing feared.",
      "Philosophy is practice, not display.",
    ],
    primarySources: [],
  },
  {
    slug: "epictetus",
    name: "Epictetus",
    wiki: "Epictetus",
    era: "hellenistic-roman",
    birthYear: 50,
    deathYear: 135,
    coreBranch: "Ethics",
    hookQuote: "It is not things that disturb us, but our judgements about things.",
    shortSummary:
      "Born into slavery, Epictetus taught that freedom comes from knowing what is in our power — our judgements — and what is not.",
    fullBiography:
      "Epictetus was born into slavery in Hierapolis and studied Stoicism in Rome while still enslaved. After gaining his freedom he taught there until the emperor Domitian expelled philosophers around AD 93; he then opened a school at Nicopolis in Greece.\n\nHe wrote nothing himself. His student Arrian recorded his lectures as the Discourses and the short Enchiridion, or Handbook, which opens by dividing life into what is up to us and what is not.",
    importantWorks: [
      {
        title: "Enchiridion",
        year: 125,
        synopsis: "A handbook of Stoic practice compiled by his student Arrian.",
      },
    ],
    keyTakeaways: [
      "Separate what is up to you from what is not.",
      "Our judgements, not events, disturb us.",
      "Freedom is an inner state.",
    ],
    primarySources: [
      {
        title: "The Enchiridion",
        url: gutenberg(45109),
        description: "The short handbook of Epictetus' teaching.",
        excerpt: "There are things which are within our power, and there are things which are beyond our power.",
      },
    ],
  },
  {
    slug: "marcus-aurelius",
    name: "Marcus Aurelius",
    wiki: "Marcus Aurelius",
    era: "hellenistic-roman",
    birthYear: 121,
    deathYear: 180,
    coreBranch: "Ethics",
    hookQuote: "Waste no more time arguing about what a good man should be. Be one.",
    shortSummary:
      "Emperor of Rome, Marcus Aurelius wrote private notes to himself on duty, mortality and self-command — now known as the Meditations.",
    fullBiography:
      "Marcus Aurelius ruled the Roman Empire from AD 161 to 180, through plague and long wars on the northern frontier. He had studied Stoicism since his youth, especially the teaching of Epictetus.\n\nOn campaign he kept a notebook in Greek, never meant for publication, reminding himself to act justly, accept what he could not change and remember how brief life is. That notebook, the Meditations, is one of the most widely read works of philosophy.",
    importantWorks: [
      {
        title: "Meditations",
        year: 180,
        synopsis: "Twelve books of private reflections on Stoic practice, written during military campaigns.",
      },
    ],
    keyTakeaways: [
      "Do your duty without needing praise.",
      "Remember that life is short.",
      "Accept what you cannot change.",
    ],
    primarySources: [
      {
        title: "Meditations",
        url: gutenberg(2680),
        description: "The emperor's private Stoic notebook.",
        excerpt: "",
      },
    ],
  },
  {
    slug: "plotinus",
    name: "Plotinus",
    wiki: "Plotinus",
    era: "late-antiquity",
    birthYear: 204,
    deathYear: 270,
    coreBranch: "Metaphysics",
    hookQuote: "Never stop sculpting your own statue.",
    shortSummary:
      "Plotinus taught that all reality flows from a single source, the One, and that the soul can return to it through contemplation.",
    fullBiography:
      "Plotinus studied in Alexandria under Ammonius Saccas and taught in Rome from AD 244. His student Porphyry edited his treatises into six groups of nine — the Enneads.\n\nHe described reality as layers flowing from the One, beyond all thought, to Intellect, Soul and finally the material world. For Plotinus, philosophy is a journey inward and upward, and his vision shaped Christian, Islamic and Jewish mysticism.",
    importantWorks: [
      {
        title: "Enneads",
        year: 270,
        synopsis: "Fifty-four treatises arranged by Porphyry into six sets of nine.",
      },
    ],
    keyTakeaways: [
      "All things come from the One.",
      "The soul can turn inward and rise.",
      "Beauty is a sign of the higher reality.",
    ],
    primarySources: [],
  },
  {
    slug: "hypatia",
    name: "Hypatia",
    wiki: "Hypatia",
    era: "late-antiquity",
    birthYear: 360,
    deathYear: 415,
    coreBranch: "Mathematics",
    hookQuote: "",
    shortSummary:
      "Mathematician, astronomer and Neoplatonist teacher in Alexandria, Hypatia was among the most respected scholars of her time.",
    fullBiography:
      "Hypatia was the daughter of the mathematician Theon of Alexandria and became a leading teacher of philosophy and mathematics in the city. Students both pagan and Christian came to hear her lectures on Plato and Plotinus.\n\nShe edited and commented on mathematical works, including parts of Ptolemy's astronomy. In 415 she was murdered by a Christian mob during a political conflict in Alexandria; her death later became a symbol of reason under attack.",
    importantWorks: [],
    keyTakeaways: [
      "Mathematics and philosophy belong together.",
      "Teaching can cross religious lines.",
      "Her life became a symbol of free inquiry.",
    ],
    primarySources: [],
  },
  {
    slug: "augustine",
    name: "Augustine of Hippo",
    wiki: "Augustine of Hippo",
    era: "late-antiquity",
    birthYear: 354,
    deathYear: 430,
    coreBranch: "Theology",
    hookQuote: "Our heart is restless until it rests in you.",
    shortSummary:
      "Augustine wove Platonism into Christian thought, writing about time, memory, evil and the restless human heart.",
    fullBiography:
      "Born in North Africa, Augustine taught rhetoric in Carthage, Rome and Milan and searched through several philosophies before converting to Christianity in 386. He became bishop of Hippo and one of the most influential theologians of the Western church.\n\nHis Confessions, a prayer-like autobiography, explores memory, time and desire with startling honesty. In The City of God he answered the sack of Rome by contrasting the earthly city with a heavenly one.",
    importantWorks: [
      {
        title: "Confessions",
        year: 400,
        synopsis: "An autobiography addressed to God, tracing his search for truth and his conversion.",
      },
      {
        title: "The City of God",
        year: 426,
        synopsis: "A vast reply to pagan critics after the sack of Rome, contrasting two 'cities' defined by what they love.",
      },
    ],
    keyTakeaways: [
      "Evil is the absence of good, not a substance.",
      "Time lives in the mind as memory and expectation.",
      "What we love defines who we are.",
    ],
    primarySources: [
      {
        title: "The Confessions",
        url: gutenberg(3296),
        description: "Augustine's account of his restless search for truth.",
        excerpt: "",
      },
    ],
  },
  {
    slug: "anselm",
    name: "Anselm of Canterbury",
    wiki: "Anselm of Canterbury",
    era: "medieval",
    birthYear: 1033,
    deathYear: 1109,
    coreBranch: "Theology",
    hookQuote: "I believe so that I may understand.",
    shortSummary:
      "Anselm, archbishop of Canterbury, offered the famous ontological argument: God is that than which nothing greater can be conceived.",
    fullBiography:
      "Anselm was born in Aosta in northern Italy, became a monk at the abbey of Bec in Normandy, and in 1093 was made Archbishop of Canterbury. His motto was 'faith seeking understanding' — careful reasoning about what he already believed.\n\nIn the Proslogion he argued that if God is that than which nothing greater can be conceived, God must exist in reality and not only in the mind. Philosophers from Aquinas to Kant have argued over this proof ever since.",
    importantWorks: [
      {
        title: "Proslogion",
        year: 1078,
        synopsis: "A short meditation containing the ontological argument for God's existence.",
      },
    ],
    keyTakeaways: [
      "Faith seeks understanding.",
      "The concept of God may imply God's existence.",
      "Reason can serve belief without replacing it.",
    ],
    primarySources: [],
  },
  {
    slug: "averroes",
    name: "Averroes (Ibn Rushd)",
    wiki: "Averroes",
    era: "medieval",
    birthYear: 1126,
    deathYear: 1198,
    coreBranch: "Metaphysics",
    hookQuote: "Truth does not contradict truth.",
    shortSummary:
      "Averroes, a judge and physician in Córdoba, wrote the great commentaries on Aristotle and defended philosophy's place within Islam.",
    fullBiography:
      "Ibn Rushd, known in Latin as Averroes, served as a judge in Seville and Córdoba and as a court physician. Encouraged by the caliph, he wrote commentaries on nearly all of Aristotle's works, earning the medieval title 'the Commentator'.\n\nIn the Decisive Treatise he argued that the Quran calls the able to study philosophy, and that demonstrated truth cannot contradict revealed truth. Translated into Latin, his commentaries shaped how Christian Europe read Aristotle.",
    importantWorks: [
      {
        title: "The Decisive Treatise",
        year: 1179,
        synopsis: "Argues that Islamic law obliges those who are able to study philosophy.",
      },
      {
        title: "The Incoherence of the Incoherence",
        year: 1180,
        synopsis: "A defence of philosophy against al-Ghazali's attack on the philosophers.",
      },
    ],
    keyTakeaways: [
      "Reason and revelation agree when both are understood.",
      "Aristotle deserves careful, complete study.",
      "Different audiences need different kinds of argument.",
    ],
    primarySources: [],
  },
  {
    slug: "aquinas",
    name: "Thomas Aquinas",
    wiki: "Thomas Aquinas",
    era: "medieval",
    birthYear: 1225,
    deathYear: 1274,
    coreBranch: "Theology",
    hookQuote: "Grace does not destroy nature but perfects it.",
    shortSummary:
      "Thomas Aquinas built a vast synthesis of Aristotle and Christian theology, arguing that faith and reason both lead to truth.",
    fullBiography:
      "A Dominican friar born near Aquino in Italy, Thomas studied under Albert the Great and taught in Paris and Naples. Using newly translated works of Aristotle — read partly through Averroes — he set out to show how reason and revelation fit together.\n\nHis Summa Theologiae includes the 'Five Ways' of arguing for God's existence and a theory of natural law that still shapes ethics and law. He was declared a saint in 1323.",
    importantWorks: [
      {
        title: "Summa Theologiae",
        year: 1274,
        synopsis: "An unfinished, systematic guide to theology, organised as questions, objections and replies.",
      },
      {
        title: "Summa contra Gentiles",
        year: 1265,
        synopsis: "A defence of Christian belief addressed to readers who did not share it.",
      },
    ],
    keyTakeaways: [
      "Faith and reason are allies.",
      "The existence of God can be argued for.",
      "Natural law is reason's share in the moral order.",
    ],
    primarySources: [],
  },
  {
    slug: "descartes",
    name: "René Descartes",
    wiki: "René Descartes",
    era: "early-modern",
    birthYear: 1596,
    deathYear: 1650,
    coreBranch: "Epistemology",
    hookQuote: "I think, therefore I am.",
    shortSummary: "Descartes doubted everything he could and found one certainty left: I think, therefore I am.",
    fullBiography:
      "René Descartes was a French mathematician and philosopher who spent much of his life in the Dutch Republic. He invented analytic geometry and wanted to rebuild knowledge on foundations as certain as mathematics.\n\nIn the Meditations he imagines a deceiving demon fooling him about everything, then finds that his own thinking cannot be doubted. From there he argues for God and for a sharp split between mind and body — a dualism philosophers still debate.",
    importantWorks: [
      {
        title: "Discourse on the Method",
        year: 1637,
        synopsis: "An autobiographical account of his method, where 'I think, therefore I am' first appears.",
      },
      {
        title: "Meditations on First Philosophy",
        year: 1641,
        synopsis: "Six meditations that doubt everything and rebuild knowledge from the thinking self.",
      },
    ],
    keyTakeaways: [
      "Doubt everything that can be doubted.",
      "The thinking self is the first certainty.",
      "Mind and body are distinct substances.",
    ],
    primarySources: [
      {
        title: "Discourse on the Method",
        url: gutenberg(59),
        description: "Descartes' short account of how to reason well.",
        excerpt: "",
      },
    ],
  },
  {
    slug: "spinoza",
    name: "Baruch Spinoza",
    wiki: "Baruch Spinoza",
    era: "early-modern",
    birthYear: 1632,
    deathYear: 1677,
    coreBranch: "Metaphysics",
    hookQuote: "All things excellent are as difficult as they are rare.",
    shortSummary: "Spinoza argued that God and Nature are one substance, and that freedom comes from understanding necessity.",
    fullBiography:
      "Baruch Spinoza grew up in Amsterdam's Portuguese-Jewish community and was expelled from it in 1656 for his views. He earned a modest living grinding lenses and corresponded with leading scientists.\n\nHis Ethics, laid out like a geometry book with axioms and proofs, argues that there is only one substance — God or Nature — and that everything follows from it by necessity. Understanding this, rather than fighting it, frees us from the bondage of the passions.",
    importantWorks: [
      {
        title: "Ethics",
        year: 1677,
        synopsis: "Published after his death; proves in geometric order that God and Nature are one and that freedom is understanding.",
      },
    ],
    keyTakeaways: [
      "God and Nature are one.",
      "Everything follows by necessity.",
      "Understanding the passions frees us from them.",
    ],
    primarySources: [
      {
        title: "Ethics",
        url: gutenberg(3800),
        description: "Spinoza's masterpiece, set out like Euclid's geometry.",
        excerpt: "",
      },
    ],
  },
  {
    slug: "locke",
    name: "John Locke",
    wiki: "John Locke",
    era: "early-modern",
    birthYear: 1632,
    deathYear: 1704,
    coreBranch: "Epistemology",
    hookQuote: "No man's knowledge here can go beyond his experience.",
    shortSummary:
      "Locke argued that the mind starts as a blank slate filled by experience, and that government rests on the consent of the governed.",
    fullBiography:
      "John Locke was an English physician and philosopher whose politics sent him into exile in the Netherlands before the Glorious Revolution of 1688. He returned to publish his major works within a single year.\n\nThe Essay Concerning Human Understanding argues that all our ideas come from experience. His Two Treatises of Government defend natural rights to life, liberty and property — ideas echoed in the American Declaration of Independence.",
    importantWorks: [
      {
        title: "An Essay Concerning Human Understanding",
        year: 1689,
        synopsis: "Traces all knowledge to experience and rejects innate ideas.",
      },
      {
        title: "Two Treatises of Government",
        year: 1689,
        synopsis: "Argues that legitimate government rests on consent and protects natural rights.",
      },
    ],
    keyTakeaways: [
      "All ideas come from experience.",
      "Government needs the consent of the governed.",
      "People have natural rights to life, liberty and property.",
    ],
    primarySources: [
      {
        title: "An Essay Concerning Human Understanding (vol. 1)",
        url: gutenberg(10615),
        description: "Locke's founding work of empiricism.",
        excerpt: "",
      },
    ],
  },
  {
    slug: "leibniz",
    name: "Gottfried Wilhelm Leibniz",
    wiki: "Gottfried Wilhelm Leibniz",
    era: "early-modern",
    birthYear: 1646,
    deathYear: 1716,
    coreBranch: "Metaphysics",
    hookQuote: "This is the best of all possible worlds.",
    shortSummary:
      "Leibniz, co-inventor of calculus, pictured the world as made of 'monads' and argued it is the best of all possible worlds.",
    fullBiography:
      "Gottfried Wilhelm Leibniz was a German polymath — diplomat, librarian, lawyer and mathematician — who developed calculus independently of Newton. He corresponded with hundreds of scholars across Europe.\n\nIn the Monadology he described reality as made of simple, mind-like substances called monads, coordinated by a harmony God established in advance. Voltaire mocked his claim that ours is the best possible world in Candide.",
    importantWorks: [
      {
        title: "Theodicy",
        year: 1710,
        synopsis: "Explains how a good God can permit evil in the best of all possible worlds.",
      },
      {
        title: "Monadology",
        year: 1714,
        synopsis: "A short summary of his metaphysics of monads and pre-established harmony.",
      },
    ],
    keyTakeaways: [
      "Reality is made of simple, mind-like monads.",
      "Nothing happens without a sufficient reason.",
      "God chose the best possible world.",
    ],
    primarySources: [],
  },
  {
    slug: "hume",
    name: "David Hume",
    wiki: "David Hume",
    era: "early-modern",
    birthYear: 1711,
    deathYear: 1776,
    coreBranch: "Epistemology",
    hookQuote: "Reason is, and ought only to be the slave of the passions.",
    shortSummary: "Hume showed that reason alone cannot justify our belief in cause and effect — habit does the work.",
    fullBiography:
      "David Hume was a Scottish philosopher and historian whose first book, A Treatise of Human Nature, 'fell dead-born from the press'. His later History of England made him famous.\n\nHe argued that we never observe causes, only one event regularly following another; our expectation is a matter of custom. He was sceptical of miracles and religious arguments, and held that moral judgements come from feeling, not reason. Kant said Hume woke him from his 'dogmatic slumber'.",
    importantWorks: [
      {
        title: "A Treatise of Human Nature",
        year: 1739,
        synopsis: "An ambitious attempt to build a science of human nature on experience and observation.",
      },
      {
        title: "An Enquiry Concerning Human Understanding",
        year: 1748,
        synopsis: "A shorter restatement of his views on causation, miracles and the limits of reason.",
      },
    ],
    keyTakeaways: [
      "Causation is constant conjunction plus habit.",
      "Morality rests on feeling.",
      "Be sceptical of claims that go beyond experience.",
    ],
    primarySources: [
      {
        title: "An Enquiry Concerning Human Understanding",
        url: gutenberg(9662),
        description: "Hume's most readable account of his scepticism.",
        excerpt: "",
      },
    ],
  },
  {
    slug: "wollstonecraft",
    name: "Mary Wollstonecraft",
    wiki: "Mary Wollstonecraft",
    era: "early-modern",
    birthYear: 1759,
    deathYear: 1797,
    coreBranch: "Political Philosophy",
    hookQuote: "I do not wish them to have power over men; but over themselves.",
    shortSummary:
      "Mary Wollstonecraft argued that women are not naturally inferior to men — they only appear so because they are denied education.",
    fullBiography:
      "Mary Wollstonecraft was an English writer, teacher and translator who worked in London's radical publishing circle. She answered Edmund Burke's attack on the French Revolution with A Vindication of the Rights of Men.\n\nTwo years later she published A Vindication of the Rights of Woman, arguing that reason, not sex, should be the basis of education and citizenship. She died in 1797 after giving birth to her daughter Mary, later the author of Frankenstein.",
    importantWorks: [
      {
        title: "A Vindication of the Rights of Woman",
        year: 1792,
        synopsis: "Argues that women deserve the same education as men because they share the same reason.",
      },
    ],
    keyTakeaways: [
      "Reason has no sex.",
      "Education shapes character.",
      "Rights must apply to everyone.",
    ],
    primarySources: [
      {
        title: "A Vindication of the Rights of Woman",
        url: gutenberg(3420),
        description: "Wollstonecraft's founding work of feminist philosophy.",
        excerpt: "",
      },
    ],
  },
  {
    slug: "kant",
    name: "Immanuel Kant",
    wiki: "Immanuel Kant",
    era: "modern",
    birthYear: 1724,
    deathYear: 1804,
    coreBranch: "Epistemology",
    hookQuote: "Two things fill the mind with ever new and increasing admiration and awe: the starry heavens above me and the moral law within me.",
    shortSummary: "Kant argued that the mind shapes experience — and that morality rests on duties we could will for everyone.",
    fullBiography:
      "Immanuel Kant spent his whole life in Königsberg in East Prussia, teaching at its university with legendary regularity. In his late fifties he published the Critique of Pure Reason, a 'Copernican revolution' in philosophy.\n\nKant argued that space, time and causality are forms the mind imposes on experience, which is why we can know them with certainty but cannot know things as they are in themselves. In ethics he proposed the categorical imperative: act only on principles you could will as universal law.",
    importantWorks: [
      {
        title: "Critique of Pure Reason",
        year: 1781,
        synopsis: "Asks how knowledge is possible and sets the limits of what reason can know.",
      },
      {
        title: "Groundwork of the Metaphysics of Morals",
        year: 1785,
        synopsis: "Introduces the categorical imperative as the supreme principle of morality.",
      },
    ],
    keyTakeaways: [
      "The mind structures experience.",
      "We cannot know things in themselves.",
      "Act only on rules you could will for everyone.",
    ],
    primarySources: [
      {
        title: "The Critique of Pure Reason",
        url: gutenberg(4280),
        description: "Kant's first and most famous critique.",
        excerpt: "",
      },
    ],
  },
  {
    slug: "hegel",
    name: "Georg Wilhelm Friedrich Hegel",
    wiki: "Georg Wilhelm Friedrich Hegel",
    era: "modern",
    birthYear: 1770,
    deathYear: 1831,
    coreBranch: "Metaphysics",
    hookQuote: "The owl of Minerva spreads its wings only with the falling of the dusk.",
    shortSummary: "Hegel saw history as Spirit coming to know itself, moving forward through conflict and resolution.",
    fullBiography:
      "Georg Wilhelm Friedrich Hegel studied theology in Tübingen alongside Hölderlin and Schelling. He finished the Phenomenology of Spirit in Jena as Napoleon's army arrived, and later held the most prestigious chair of philosophy in Berlin.\n\nFor Hegel, reality is a rational process. Ideas, cultures and institutions develop through tensions that are overcome and preserved at a higher level. His system influenced Marx, the existentialists and almost every later movement — often as something to rebel against.",
    importantWorks: [
      {
        title: "Phenomenology of Spirit",
        year: 1807,
        synopsis: "Traces consciousness through ever richer forms, up to absolute knowing.",
      },
      {
        title: "Elements of the Philosophy of Right",
        year: 1820,
        synopsis: "On freedom realised in family, civil society and the state.",
      },
    ],
    keyTakeaways: [
      "Reality develops through contradiction.",
      "History is the story of freedom.",
      "Understanding comes after the fact.",
    ],
    primarySources: [],
  },
  {
    slug: "kierkegaard",
    name: "Søren Kierkegaard",
    wiki: "Søren Kierkegaard",
    era: "modern",
    birthYear: 1813,
    deathYear: 1855,
    coreBranch: "Philosophy of Religion",
    hookQuote: "Life can only be understood backwards; but it must be lived forwards.",
    shortSummary:
      "Kierkegaard insisted that truth must be lived: each person faces anxiety and must choose who to become.",
    fullBiography:
      "Søren Kierkegaard lived in Copenhagen and published most of his books under playful pseudonyms, each voicing a different view of life. He broke off his engagement to Regine Olsen, a decision that haunted his writing.\n\nAgainst Hegel's grand system he defended the single individual, who must make a passionate commitment without guarantees — a 'leap of faith'. His analyses of anxiety and despair made him the forerunner of existentialism.",
    importantWorks: [
      {
        title: "Either/Or",
        year: 1843,
        synopsis: "Contrasts an aesthetic life of pleasure with an ethical life of commitment.",
      },
      {
        title: "Fear and Trembling",
        year: 1843,
        synopsis: "Reflects on Abraham's willingness to sacrifice Isaac and what faith demands.",
      },
    ],
    keyTakeaways: [
      "Truth is subjectivity.",
      "Anxiety is the dizziness of freedom.",
      "Faith is a leap, not a proof.",
    ],
    primarySources: [],
  },
  {
    slug: "nietzsche",
    name: "Friedrich Nietzsche",
    wiki: "Friedrich Nietzsche",
    era: "modern",
    birthYear: 1844,
    deathYear: 1900,
    coreBranch: "Ethics",
    hookQuote: "He who has a why to live can bear almost any how.",
    shortSummary:
      "Nietzsche announced the death of God and asked how we can create values in a world without fixed meaning.",
    fullBiography:
      "Friedrich Nietzsche became a professor of classical philology in Basel at just 24, but ill health forced him to retire ten years later. He then wrote most of his books while moving between boarding houses in Switzerland and Italy.\n\nHe attacked Christian morality as a 'slave morality' born of resentment and challenged readers to affirm life — even to will its eternal recurrence. In 1889 he suffered a collapse and spent his last decade incapacitated.",
    importantWorks: [
      {
        title: "Thus Spoke Zarathustra",
        year: 1883,
        synopsis: "A poetic, prophetic book introducing the Übermensch and eternal recurrence.",
      },
      {
        title: "Beyond Good and Evil",
        year: 1886,
        synopsis: "A critique of past philosophers and of the morality of 'good and evil'.",
      },
    ],
    keyTakeaways: [
      "God is dead; we must create values.",
      "Question where moral values come from.",
      "Affirm life as it is.",
    ],
    primarySources: [
      {
        title: "Thus Spake Zarathustra",
        url: gutenberg(1998),
        description: "Nietzsche's most famous book, written as prophecy.",
        excerpt: "",
      },
      {
        title: "Beyond Good and Evil",
        url: gutenberg(4363),
        description: "Nietzsche's 'prelude to a philosophy of the future'.",
        excerpt: "",
      },
    ],
  },
  {
    slug: "frege",
    name: "Gottlob Frege",
    wiki: "Gottlob Frege",
    era: "modern",
    birthYear: 1848,
    deathYear: 1925,
    coreBranch: "Logic",
    hookQuote: "Never ask for the meaning of a word in isolation, but only in the context of a proposition.",
    shortSummary: "Frege invented modern logic and asked what makes a sentence meaningful.",
    fullBiography:
      "Gottlob Frege taught mathematics at the University of Jena for over forty years, largely unrecognised in his lifetime. In his Begriffsschrift he created the first modern system of predicate logic.\n\nHe tried to show that arithmetic can be derived from logic alone, a project shaken in 1902 when Russell found a paradox in his system. His distinction between the sense and the reference of words became a cornerstone of the philosophy of language.",
    importantWorks: [
      {
        title: "Begriffsschrift",
        year: 1879,
        synopsis: "A 'concept-script' that founded modern logic.",
      },
      {
        title: "On Sense and Reference",
        year: 1892,
        synopsis: "Explains how 'the morning star' and 'the evening star' can name the same thing yet differ in meaning.",
      },
    ],
    keyTakeaways: [
      "Logic can be made fully precise.",
      "Words have both sense and reference.",
      "Meaning lives in whole sentences.",
    ],
    primarySources: [],
  },
  {
    slug: "russell",
    name: "Bertrand Russell",
    wiki: "Bertrand Russell",
    era: "modern",
    birthYear: 1872,
    deathYear: 1970,
    coreBranch: "Logic",
    hookQuote: "The good life is one inspired by love and guided by knowledge.",
    shortSummary:
      "Russell helped found analytic philosophy, applying rigorous logic to questions of mathematics, knowledge and language.",
    fullBiography:
      "Bertrand Russell was a British philosopher, logician and public intellectual. With Alfred North Whitehead he wrote Principia Mathematica, an attempt to ground mathematics in logic.\n\nHe was also a campaigner — jailed for pacifism during the First World War and later active against nuclear weapons. He received the Nobel Prize in Literature in 1950 and wrote widely read books such as The Problems of Philosophy and A History of Western Philosophy.",
    importantWorks: [
      {
        title: "Principia Mathematica",
        year: 1910,
        synopsis: "With Whitehead: a monumental attempt to derive mathematics from logic.",
      },
      {
        title: "The Problems of Philosophy",
        year: 1912,
        synopsis: "A short, clear introduction to questions of knowledge and reality.",
      },
    ],
    keyTakeaways: [
      "Analyse problems into their logical parts.",
      "Philosophy's value lies in its uncertainty.",
      "Thinkers should engage with public life.",
    ],
    primarySources: [
      {
        title: "The Problems of Philosophy",
        url: gutenberg(5827),
        description: "Russell's classic introduction to philosophy.",
        excerpt: "",
      },
    ],
  },
  {
    slug: "wittgenstein",
    name: "Ludwig Wittgenstein",
    wiki: "Ludwig Wittgenstein",
    era: "modern",
    birthYear: 1889,
    deathYear: 1951,
    coreBranch: "Philosophy of Language",
    hookQuote: "The limits of my language mean the limits of my world.",
    shortSummary:
      "Wittgenstein explored the limits of language twice — first through logic, later through how we actually use words.",
    fullBiography:
      "Ludwig Wittgenstein was born into one of Vienna's richest families and came to Cambridge in 1911 to study with Russell. He wrote the Tractatus while serving in the Austrian army during the First World War.\n\nBelieving he had solved philosophy's problems, he left it to teach in village schools. He returned to Cambridge in 1929 and developed a very different view: meaning lies in use, in the 'language games' woven into our forms of life. The Philosophical Investigations appeared after his death.",
    importantWorks: [
      {
        title: "Tractatus Logico-Philosophicus",
        year: 1921,
        synopsis: "Short numbered propositions on how language pictures the world — and what can only be shown.",
      },
      {
        title: "Philosophical Investigations",
        year: 1953,
        synopsis: "Meaning is use: language is a family of games embedded in forms of life.",
      },
    ],
    keyTakeaways: [
      "Many philosophical problems are confusions of language.",
      "Meaning is use.",
      "Whereof one cannot speak, thereof one must be silent.",
    ],
    primarySources: [
      {
        title: "Tractatus Logico-Philosophicus",
        url: gutenberg(5740),
        description: "Wittgenstein's early masterpiece.",
        excerpt: "",
      },
    ],
  },
  {
    slug: "sartre",
    name: "Jean-Paul Sartre",
    wiki: "Jean-Paul Sartre",
    era: "modern",
    birthYear: 1905,
    deathYear: 1980,
    coreBranch: "Ontology",
    hookQuote: "Man is condemned to be free.",
    shortSummary:
      "Sartre argued that existence comes before essence: we are not born with a nature, we make ourselves through our choices.",
    fullBiography:
      "Jean-Paul Sartre was a French philosopher, novelist and playwright who became the public face of existentialism after the Second World War. His novel Nausea and plays such as No Exit carried his ideas to a wide audience.\n\nIn Being and Nothingness he argued that human beings are radically free and responsible, and that we often flee this freedom through 'bad faith'. He declined the Nobel Prize in Literature in 1964.",
    importantWorks: [
      {
        title: "Being and Nothingness",
        year: 1943,
        synopsis: "A study of consciousness, freedom and bad faith.",
      },
      {
        title: "Existentialism Is a Humanism",
        year: 1946,
        synopsis: "A popular lecture defending existentialism: existence precedes essence.",
      },
    ],
    keyTakeaways: [
      "Existence precedes essence.",
      "We are responsible for what we make of ourselves.",
      "Bad faith is lying to ourselves about our freedom.",
    ],
    primarySources: [],
  },
  {
    slug: "de-beauvoir",
    name: "Simone de Beauvoir",
    wiki: "Simone de Beauvoir",
    era: "modern",
    birthYear: 1908,
    deathYear: 1986,
    coreBranch: "Ethics",
    hookQuote: "One is not born, but rather becomes, a woman.",
    shortSummary:
      "Simone de Beauvoir showed how 'woman' is shaped by society, and wrote an ethics of freedom for people who are never alone.",
    fullBiography:
      "Simone de Beauvoir studied philosophy at the Sorbonne, where she met Sartre, her lifelong partner and intellectual companion. She wrote novels, memoirs and philosophy, and won the Prix Goncourt in 1954 for The Mandarins.\n\nThe Second Sex analysed how women have been made into 'the Other' through history, myth and upbringing. It became a founding text of modern feminism.",
    importantWorks: [
      {
        title: "The Ethics of Ambiguity",
        year: 1947,
        synopsis: "An existentialist ethics: my freedom requires the freedom of others.",
      },
      {
        title: "The Second Sex",
        year: 1949,
        synopsis: "How women have been defined as 'the Other', and how that can change.",
      },
    ],
    keyTakeaways: [
      "Gender is shaped by society, not fixed by nature.",
      "My freedom depends on the freedom of others.",
      "Ambiguity is the human condition.",
    ],
    primarySources: [],
  },
];

/* ── Connections (source → target) ────────────────────────────────────── */

type Strength = "strong" | "medium" | "weak";

/** Teacher → student. */
export const MENTORSHIPS: [string, string, Strength][] = [
  ["thales", "anaximander", "strong"],
  ["socrates", "plato", "strong"],
  ["socrates", "antisthenes", "strong"],
  ["plato", "aristotle", "strong"],
  ["russell", "wittgenstein", "strong"],
];

/** Influencer → influenced (no direct teaching). */
export const INFLUENCES: [string, string, Strength][] = [
  ["anaxagoras", "socrates", "weak"],
  ["heraclitus", "plato", "medium"],
  ["parmenides", "plato", "strong"],
  ["pythagoras", "plato", "medium"],
  ["antisthenes", "zeno-of-citium", "medium"],
  ["socrates", "zeno-of-citium", "medium"],
  ["zeno-of-citium", "seneca", "medium"],
  ["zeno-of-citium", "epictetus", "medium"],
  ["epictetus", "marcus-aurelius", "strong"],
  ["seneca", "marcus-aurelius", "weak"],
  ["plato", "plotinus", "strong"],
  ["plotinus", "hypatia", "medium"],
  ["plotinus", "augustine", "strong"],
  ["plato", "augustine", "medium"],
  ["augustine", "anselm", "strong"],
  ["aristotle", "averroes", "strong"],
  ["averroes", "aquinas", "medium"],
  ["aristotle", "aquinas", "strong"],
  ["augustine", "aquinas", "strong"],
  ["anselm", "descartes", "weak"],
  ["descartes", "spinoza", "strong"],
  ["descartes", "leibniz", "medium"],
  ["spinoza", "leibniz", "medium"],
  ["descartes", "locke", "medium"],
  ["locke", "hume", "strong"],
  ["locke", "wollstonecraft", "medium"],
  ["hume", "kant", "strong"],
  ["leibniz", "kant", "strong"],
  ["kant", "hegel", "strong"],
  ["spinoza", "hegel", "medium"],
  ["heraclitus", "hegel", "weak"],
  ["hegel", "kierkegaard", "strong"],
  ["kierkegaard", "sartre", "medium"],
  ["nietzsche", "sartre", "medium"],
  ["hegel", "de-beauvoir", "medium"],
  ["sartre", "de-beauvoir", "strong"],
  ["de-beauvoir", "sartre", "strong"],
  ["wollstonecraft", "de-beauvoir", "medium"],
  ["kant", "frege", "weak"],
  ["leibniz", "frege", "medium"],
  ["frege", "russell", "strong"],
  ["frege", "wittgenstein", "strong"],
];

/* ── Schools ──────────────────────────────────────────────────────────── */

export type SeedSchool = {
  slug: string;
  title: string;
  eraRange: string;
  startYear: number;
  tagline: string;
  description: string;
  coreIdeas: string[];
  members: [string, boolean][]; // [thinker slug, isKeyThinker]
  draft?: boolean;
};

export const SCHOOLS: SeedSchool[] = [
  {
    slug: "socratic-method",
    title: "The Socratic Method",
    eraRange: "c. 430 – 360 BC",
    startYear: -430,
    tagline: "Dialectic & examination",
    description:
      "Not a doctrine but a practice: question a confident claim until its hidden contradictions appear, and keep searching together for a better answer.\n\nSocrates' circle produced very different heirs — Plato's idealism, Antisthenes' austere ethics — but all shared the conviction that an examined life is the only one worth living.",
    coreIdeas: [
      "Admit what you do not know.",
      "Test beliefs through dialogue.",
      "Virtue is a kind of knowledge.",
    ],
    members: [
      ["socrates", true],
      ["antisthenes", false],
      ["plato", false],
    ],
  },
  {
    slug: "platonism",
    title: "Platonism",
    eraRange: "c. 387 BC – AD 529",
    startYear: -387,
    tagline: "The realm of Forms",
    description:
      "Platonism holds that beyond the changing world of the senses lies a realm of eternal, perfect Forms — Justice, Beauty, the Good — that reason can come to know.\n\nTaught at Plato's Academy for nine centuries, it shaped Christian theology through Augustine and returned in the Renaissance and in modern mathematics.",
    coreIdeas: [
      "True reality is eternal and unchanging.",
      "The senses show only copies.",
      "The soul is immortal and can know the Forms.",
    ],
    members: [
      ["plato", true],
      ["augustine", false],
    ],
  },
  {
    slug: "aristotelianism",
    title: "Aristotelianism",
    eraRange: "c. 335 BC onward",
    startYear: -335,
    tagline: "Logic, nature & virtue",
    description:
      "Aristotle's followers studied the world as it appears, looking for the purposes and forms within natural things.\n\nPreserved and extended by Islamic philosophers such as Averroes, Aristotle's system became the backbone of medieval European universities.",
    coreIdeas: [
      "Form is found within things.",
      "Everything has a purpose (telos).",
      "Virtue is a mean between extremes.",
    ],
    members: [
      ["aristotle", true],
      ["averroes", true],
      ["aquinas", false],
    ],
  },
  {
    slug: "stoicism",
    title: "Stoicism",
    eraRange: "c. 300 BC – AD 200",
    startYear: -300,
    tagline: "Reason & equanimity",
    description:
      "Founded by Zeno in Athens and loved in Rome, Stoicism teaches that virtue is the only good and that peace comes from accepting what we cannot control.\n\nFrom a former slave (Epictetus) to an emperor (Marcus Aurelius), its teachers treated philosophy as daily practice.",
    coreIdeas: [
      "Virtue is the only true good.",
      "Focus on what is up to you.",
      "Live in agreement with nature and reason.",
    ],
    members: [
      ["zeno-of-citium", true],
      ["seneca", false],
      ["epictetus", true],
      ["marcus-aurelius", true],
    ],
  },
  {
    slug: "neoplatonism",
    title: "Neoplatonism",
    eraRange: "c. AD 245 – 529",
    startYear: 245,
    tagline: "The One & emanation",
    description:
      "Plotinus and his successors reworked Plato into a vision of reality flowing from a single, ineffable source — the One — through Intellect and Soul.\n\nIts mystical ascent shaped Christian, Islamic and Jewish thought for a thousand years.",
    coreIdeas: [
      "All things emanate from the One.",
      "Reality has levels.",
      "The soul can return to its source.",
    ],
    members: [
      ["plotinus", true],
      ["hypatia", false],
    ],
  },
  {
    slug: "scholasticism",
    title: "Scholasticism",
    eraRange: "c. 1050 – 1500",
    startYear: 1050,
    tagline: "Faith seeking understanding",
    description:
      "The method of the medieval schools: pose a question, weigh the authorities on both sides, and resolve it by careful argument.\n\nFrom Anselm to Aquinas, scholastics sought to show how reason and Christian faith fit together.",
    coreIdeas: [
      "Faith and reason agree.",
      "Arguments proceed by question, objection and reply.",
      "Aristotle is 'the Philosopher'.",
    ],
    members: [
      ["anselm", false],
      ["aquinas", true],
    ],
  },
  {
    slug: "rationalism",
    title: "Rationalism",
    eraRange: "c. 1637 – 1716",
    startYear: 1637,
    tagline: "Reason before experience",
    description:
      "The rationalists held that the most important truths — about God, mind and substance — can be known by reason alone, with the certainty of mathematics.\n\nDescartes, Spinoza and Leibniz built grand systems on this conviction.",
    coreIdeas: [
      "Reason is the source of certain knowledge.",
      "Some ideas are innate.",
      "Reality can be understood like geometry.",
    ],
    members: [
      ["descartes", true],
      ["spinoza", true],
      ["leibniz", true],
    ],
  },
  {
    slug: "empiricism",
    title: "Empiricism",
    eraRange: "c. 1689 – 1776",
    startYear: 1689,
    tagline: "Knowledge from experience",
    description:
      "The empiricists answered the rationalists: all ideas come from experience, and claims that go beyond it deserve doubt.\n\nFrom Locke's blank slate to Hume's scepticism about causation, empiricism pushed knowledge to its limits.",
    coreIdeas: [
      "The mind begins as a blank slate.",
      "All knowledge comes from the senses.",
      "Be sceptical of what experience cannot show.",
    ],
    members: [
      ["locke", true],
      ["hume", true],
    ],
  },
  {
    slug: "critical-philosophy",
    title: "Critical Philosophy",
    eraRange: "1781 – 1804",
    startYear: 1781,
    tagline: "The limits of reason",
    description:
      "Kant's 'critical' philosophy examines reason itself: what can it know, and where does it overreach?\n\nHis answer — that the mind shapes experience through its own forms — reconciled rationalism and empiricism and changed philosophy for good.",
    coreIdeas: [
      "The mind structures experience.",
      "We cannot know things in themselves.",
      "Morality rests on the categorical imperative.",
    ],
    members: [["kant", true]],
  },
  {
    slug: "german-idealism",
    title: "German Idealism",
    eraRange: "c. 1790 – 1831",
    startYear: 1790,
    tagline: "Spirit & dialectic",
    description:
      "After Kant, philosophers such as Fichte, Schelling and above all Hegel argued that reality itself is rational and developing — Spirit coming to know itself through history.",
    coreIdeas: [
      "Reality is a rational process.",
      "Progress happens through contradiction.",
      "Freedom is realised in history.",
    ],
    members: [["hegel", true]],
  },
  {
    slug: "existentialism",
    title: "Existentialism",
    eraRange: "c. 1843 – 1980",
    startYear: 1843,
    tagline: "Existence before essence",
    description:
      "Existentialism starts from the individual who must act without fixed answers. Anxiety, freedom and responsibility are not problems to solve but the shape of human life.\n\nFrom Kierkegaard and Nietzsche to Sartre and de Beauvoir, it asks how to live authentically.",
    coreIdeas: [
      "Existence precedes essence.",
      "We are condemned to be free.",
      "Authenticity means owning our choices.",
    ],
    members: [
      ["kierkegaard", true],
      ["nietzsche", false],
      ["sartre", true],
      ["de-beauvoir", true],
    ],
  },
  {
    slug: "analytic-philosophy",
    title: "Analytic Philosophy",
    eraRange: "1879 onward",
    startYear: 1879,
    tagline: "Logic & language",
    description:
      "Analytic philosophy treats clarity as the first virtue: break problems into their logical parts and pay close attention to language.\n\nBorn from Frege's logic and Russell's analysis, it became the dominant tradition in English-speaking universities.",
    coreIdeas: [
      "Clarity is the first virtue.",
      "Analyse problems through logic.",
      "Many puzzles are confusions of language.",
    ],
    members: [
      ["frege", true],
      ["russell", true],
      ["wittgenstein", true],
    ],
  },
  {
    slug: "epicureanism",
    title: "Epicureanism",
    eraRange: "c. 306 BC – AD 200",
    startYear: -306,
    tagline: "Pleasure as peace",
    description: "Draft school — not yet published. Use it to check that draft schools never show on the site.",
    coreIdeas: ["Pleasure is the absence of pain."],
    members: [["epicurus", true]],
    draft: true,
  },
];

/** Source school influenced / gave rise to target school. */
export const SCHOOL_LINKS: [string, string][] = [
  ["socratic-method", "platonism"],
  ["socratic-method", "stoicism"],
  ["platonism", "aristotelianism"],
  ["platonism", "neoplatonism"],
  ["neoplatonism", "scholasticism"],
  ["aristotelianism", "scholasticism"],
  ["scholasticism", "rationalism"],
  ["rationalism", "critical-philosophy"],
  ["empiricism", "critical-philosophy"],
  ["critical-philosophy", "german-idealism"],
  ["german-idealism", "existentialism"],
  ["german-idealism", "analytic-philosophy"],
  ["empiricism", "analytic-philosophy"],
];

/* ── Learning paths ───────────────────────────────────────────────────── */

export type SeedStep =
  | { type: "philosopher"; title: string; description: string; ref: string }
  | { type: "school"; title: string; description: string; ref: string }
  | { type: "reading"; title: string; description: string; content: string };

export type SeedPath = {
  slug: string;
  title: string;
  description: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  estimatedMinutes: number;
  tags: string[];
  steps: SeedStep[];
  draft?: boolean;
};

export const PATHS: SeedPath[] = [
  {
    slug: "the-athenian-chain",
    title: "The Athenian Chain",
    description:
      "Follow philosophy from teacher to student: Socrates, his student Plato, and Plato's student Aristotle — three generations that shaped everything after them.",
    difficulty: "beginner",
    estimatedMinutes: 25,
    tags: ["Ancient Greece", "Ethics"],
    steps: [
      { type: "philosopher", title: "Start with questions", description: "Meet the man who wrote nothing and questioned everyone.", ref: "socrates" },
      {
        type: "reading",
        title: "Why the trial mattered",
        description: "Two minutes on the event that turned a street philosopher into a symbol.",
        content:
          "In 399 BC an Athenian jury found Socrates guilty of impiety and corrupting the young. He could have proposed exile; instead he suggested, half-seriously, that the city reward him with free meals for life.\n\nHis calm death convinced his followers that philosophy was worth living — and dying — for. Plato spent the rest of his life writing dialogues that kept Socrates' questions alive.",
      },
      { type: "philosopher", title: "From questions to Forms", description: "Plato turns Socrates' questions into a theory of reality.", ref: "plato" },
      { type: "philosopher", title: "Back to the world", description: "Aristotle brings philosophy down from the Forms to the things around us.", ref: "aristotle" },
      { type: "school", title: "Where the chain led", description: "See how Aristotle's thought lived on for two thousand years.", ref: "aristotelianism" },
    ],
  },
  {
    slug: "reason-vs-experience",
    title: "Reason vs Experience",
    description:
      "Where does knowledge come from — pure thought or the senses? Follow the great debate of the 17th and 18th centuries to Kant's surprising answer.",
    difficulty: "intermediate",
    estimatedMinutes: 40,
    tags: ["Epistemology", "Early Modern"],
    steps: [
      { type: "philosopher", title: "Doubt everything", description: "Descartes looks for one thing that cannot be doubted.", ref: "descartes" },
      { type: "school", title: "The rationalist programme", description: "What Descartes, Spinoza and Leibniz had in common.", ref: "rationalism" },
      { type: "philosopher", title: "The blank slate", description: "Locke answers: everything comes from experience.", ref: "locke" },
      { type: "philosopher", title: "The sceptical turn", description: "Hume pushes empiricism until causation itself wobbles.", ref: "hume" },
      {
        type: "reading",
        title: "Kant's way out",
        description: "How one philosopher tried to end the debate.",
        content:
          "Kant agreed with the empiricists that all knowledge begins with experience — but not that it all comes from experience. The mind, he argued, brings its own forms: space, time and causality.\n\nThat is why we can be certain that every event has a cause (the mind guarantees it), yet can never know what things are like in themselves, apart from how they appear to us.",
      },
      { type: "philosopher", title: "The synthesis", description: "Read Kant's own entry.", ref: "kant" },
    ],
  },
  {
    slug: "faith-reason-and-the-death-of-god",
    title: "Faith, Reason and the Death of God",
    description:
      "From Augustine's restless heart to Nietzsche's announcement that God is dead: fifteen centuries of arguing about faith and reason.",
    difficulty: "advanced",
    estimatedMinutes: 45,
    tags: ["Religion", "Ethics"],
    steps: [
      { type: "philosopher", title: "Faith meets Plato", description: "Augustine brings Greek philosophy into Christian thought.", ref: "augustine" },
      { type: "philosopher", title: "The great synthesis", description: "Aquinas shows how Aristotle and theology fit together.", ref: "aquinas" },
      { type: "philosopher", title: "Reason as Spirit", description: "Hegel folds religion into the story of reason itself.", ref: "hegel" },
      { type: "philosopher", title: "God is dead", description: "Nietzsche asks what happens to morality without God.", ref: "nietzsche" },
      {
        type: "reading",
        title: "What 'God is dead' means",
        description: "A short guide to a famous, often misread line.",
        content:
          "When Nietzsche's madman cries 'God is dead … and we have killed him', he is not making a scientific claim. He means that belief in God no longer anchors European culture — and that most people have not yet faced what follows.\n\nIf the old source of values is gone, Nietzsche asks, who will create new ones? The question opened the way for existentialism.",
      },
    ],
  },
  {
    slug: "stoicism-for-everyday-life",
    title: "Stoicism for Everyday Life",
    description: "Draft path — not yet published. Use it to check that draft paths never show on the site.",
    difficulty: "beginner",
    estimatedMinutes: 15,
    tags: ["Stoicism"],
    steps: [{ type: "philosopher", title: "The handbook", description: "Epictetus' Enchiridion.", ref: "epictetus" }],
    draft: true,
  },
];

/* ── Personal data for one signed-in account ──────────────────────────── */

export const NOTES: {
  key: string;
  title: string;
  body: string;
  tags: string[];
  pinned?: boolean;
  daysAgo: number;
  links?: string[];
  marginalia?: string[];
}[] = [
  {
    key: "cave",
    title: "The cave, again",
    body: "Reread the **allegory of the cave** tonight. What strikes me now is not the escape but the *return* — the freed prisoner goes back down, and nobody believes him.\n\n> The release from the cave is easy to imagine. Going back is the hard part.\n\nIs teaching always a kind of going back?",
    tags: ["Reflection", "Reading"],
    pinned: true,
    daysAgo: 1,
    links: ["teaching"],
    marginalia: ["Compare with Socrates in the Apology — he also 'went back' to the city."],
  },
  {
    key: "dichotomy",
    title: "Dichotomy of control",
    body: "Epictetus: some things are up to us, some are not.\n\n- Up to me: judgements, intentions, effort\n- Not up to me: other people's opinions, the weather, the train being late\n\nTried it this morning on the delayed train. It helped more than I expected.",
    tags: ["Insight", "Personal"],
    daysAgo: 3,
    links: ["meditations"],
  },
  {
    key: "meditations",
    title: "Marcus, Book 2",
    body: "\"Begin the morning by saying to yourself: I shall meet with the busybody, the ungrateful, the arrogant…\"\n\nAn emperor reminding himself to be patient with people. Oddly comforting.",
    tags: ["Quote"],
    daysAgo: 5,
  },
  {
    key: "teaching",
    title: "What does it mean to teach?",
    body: "Socrates claims he teaches nothing — he only helps others give birth to their own ideas (the midwife image in the *Theaetetus*).\n\nQuestion: can you really learn something you didn't already half-know?",
    tags: ["Question"],
    daysAgo: 8,
  },
  {
    key: "hume-cause",
    title: "Hume on cause and effect",
    body: "I never *see* the cause, only one thing followed by another. The 'necessity' is something my mind adds out of habit.\n\nIf that's right, what is science doing? Kant thought he had an answer — need to read the Critique summary.",
    tags: ["Reading", "Question"],
    daysAgo: 12,
  },
  {
    key: "dialogue-notes",
    title: "From my chat with Socrates",
    body: "Asked the Dialogue 'Socrates' whether courage can be taught. It turned the question back on me three times. Annoying. Useful.",
    tags: ["Dialogue"],
    daysAgo: 2,
  },
  {
    key: "existence",
    title: "Existence before essence",
    body: "Sartre: there is no human nature fixed in advance; we become what we make of ourselves.\n\nDe Beauvoir adds the hard part — our freedom is always tangled up with other people's situations.",
    tags: ["Insight"],
    daysAgo: 20,
  },
  {
    key: "untitled",
    title: "",
    body: "Quick thought: the network graph made me notice how many roads lead through Plato.",
    tags: [],
    daysAgo: 0,
  },
];

export const CONVERSATIONS: {
  philosopherSlug: string;
  philosopherName: string;
  daysAgo: number;
  messages: ["user" | "assistant", string][];
}[] = [
  {
    philosopherSlug: "socrates",
    philosopherName: "Socrates",
    daysAgo: 2,
    messages: [
      ["user", "Can courage be taught?"],
      [
        "assistant",
        "A fine question — but before we decide whether it can be taught, should we not first agree on what courage is? Tell me, friend: is the man who stands firm in battle out of ignorance of the danger courageous, or merely foolish?",
      ],
      ["user", "I suppose he's just foolish. Courage needs some knowledge of the danger."],
      [
        "assistant",
        "Then courage involves knowing what is truly to be feared and what is not. And if it is a kind of knowledge, does it not follow that it could be taught — though perhaps not by the usual teachers, who claim to know more than they do?",
      ],
    ],
  },
  {
    philosopherSlug: "marcus-aurelius",
    philosopherName: "Marcus Aurelius",
    daysAgo: 6,
    messages: [
      ["user", "How do you stay calm when people are unfair to you?"],
      [
        "assistant",
        "Each morning I remind myself that I will meet the ungrateful, the arrogant and the dishonest. They act from ignorance of what is good. Their wrongdoing cannot harm my character unless I allow it to — and that is in my power, not theirs.",
      ],
    ],
  },
];
