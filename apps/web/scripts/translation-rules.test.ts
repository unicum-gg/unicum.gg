import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  carriesName,
  carriesWord,
  catalogueFilledPlaceholders,
  cataloguedCopy,
  cataloguedLabelKeys,
  cataloguedNames,
  duplicatedGameName,
  echoedFill,
  echoesFilledWord,
  gameNames,
  isGameNamespace,
  isIdentifier,
  localizedNumbers,
  matchedEdges,
  midSentence,
  missingGameName,
  noteKeyFor,
  withoutAmbiguousTerms,
  shouts,
  typographic,
} from "./translation-rules";

describe("localizedNumbers", () => {
  const en = "Is 1,800 damage per battle good? An account with 10,000 battles.";

  test("regroups a copied number the way the language does", () => {
    // French reads "1,800" as one point eight.
    assert.equal(
      localizedNumbers("Est-ce que 1,800 dégâts, sur 10,000 batailles ?", en, "fr"),
      "Est-ce que 1 800 dégâts, sur 10 000 batailles ?",
    );
    assert.equal(
      localizedNumbers("Ein Konto mit 10,000 Gefechten und 1,800 Schaden.", en, "de"),
      "Ein Konto mit 10.000 Gefechten und 1.800 Schaden.",
    );
  });

  test("reads a comma of punctuation after the number as punctuation", () => {
    // "from 3,300 ranked accounts to 9,110, purely because..."
    assert.equal(
      localizedNumbers("3,300 tilistä 9,110 tiliin, koska", "from 3,300 to 9,110, purely", "fi"),
      "3 300 tilistä 9 110 tiliin, koska",
    );
  });

  test("leaves the languages that group with a comma alone", () => {
    const ja = "1,800ダメージ、10,000戦";
    assert.equal(localizedNumbers(ja, en, "ja"), ja);
  });

  test("never touches a number the source does not write", () => {
    // A correct French decimal looks exactly like a grouped thousand.
    const fr = "Un délai de 0,125 s et 1,800 dégâts.";
    assert.equal(localizedNumbers(fr, en, "fr"), "Un délai de 0,125 s et 1 800 dégâts.");
  });

  test("leaves formulas and code spans as written", () => {
    const source = "Above 5,300.\n\n```formula\nx = 5,300\n```\n\nSee `5,300`.";
    const fr = "Au-delà de 5,300.\n\n```formula\nx = 5,300\n```\n\nVoir `5,300`.";
    assert.equal(
      localizedNumbers(fr, source, "fr"),
      "Au-delà de 5 300.\n\n```formula\nx = 5,300\n```\n\nVoir `5,300`.",
    );
  });
});

describe("midSentence", () => {
  const ns = "lib/language-people";

  test("lowers the capital the English source leaked", () => {
    // "parmi les Joueurs français" was on the French board.
    assert.equal(midSentence("Joueurs français", ns, "fr"), "joueurs français");
    assert.equal(midSentence("Jugadores franceses", ns, "es"), "jugadores franceses");
    assert.equal(midSentence("Франкомовні гравці", ns, "uk"), "франкомовні гравці");
  });

  test("keeps every capital past the first letter", () => {
    assert.equal(midSentence("Người chơi Pháp", ns, "vi"), "người chơi Pháp");
  });

  test("leaves the languages that capitalise the phrase themselves", () => {
    assert.equal(midSentence("French players", ns, "en"), "French players");
    assert.equal(midSentence("Fransız oyuncular", ns, "tr"), "Fransız oyuncular");
    assert.equal(midSentence("Clans, die {language} sprechen", ns, "de"), "Clans, die {language} sprechen");
  });

  test("leaves a phrase opening on a placeholder, and other namespaces", () => {
    assert.equal(midSentence("{language} konuşan", ns, "fr"), "{language} konuşan");
    assert.equal(midSentence("Joueurs", "components/footer", "fr"), "Joueurs");
  });
});

describe("matchedEdges", () => {
  test("drops edge spaces the source does not lean on", () => {
    // The reach panel composes its own space before "(30d)", so every
    // translated " (30j)" printed a double space.
    assert.equal(matchedEdges(" (30j)", "(30d)"), "(30j)");
    assert.equal(matchedEdges(" (30д) ", "(30d)"), "(30д)");
    assert.equal(matchedEdges(" · finale", "· final"), "· finale");
    assert.equal(matchedEdges(" et ", "and"), "et");
  });

  test("keeps the edge spaces the source does lean on", () => {
    assert.equal(matchedEdges(" Bonjour", " Hello"), " Bonjour");
    assert.equal(matchedEdges("Bonjour ", "Hello "), "Bonjour ");
    assert.equal(matchedEdges(" Bonjour ", " Hello "), " Bonjour ");
  });

  test("judges each edge on its own", () => {
    assert.equal(matchedEdges(" Bonjour ", " Hello"), " Bonjour");
    assert.equal(matchedEdges(" Bonjour ", "Hello "), "Bonjour ");
  });

  test("never adds a space the translation lacks", () => {
    assert.equal(matchedEdges("Bonjour", " Hello "), "Bonjour");
  });

  test("leaves interior spaces alone", () => {
    assert.equal(matchedEdges(" a  b ", "x y"), "a  b");
  });
});

describe("typographic", () => {
  test("turns an apostrophe after a letter into U+2019", () => {
    assert.equal(typographic("l'Assaut"), "l’Assaut");
    assert.equal(typographic("it's"), "it’s");
  });

  test("is Unicode-aware, so Cyrillic is covered", () => {
    // With an ASCII `\w`, Ukrainian kept its straight quote through every run.
    assert.equal(typographic("м'який"), "м’який");
  });

  test("covers a digit, a placeholder and a currency before the quote", () => {
    assert.equal(typographic("{name}'s"), "{name}’s");
    assert.equal(typographic("90's"), "90’s");
    assert.equal(typographic("5€'"), "5€’");
  });

  test("leaves a quote with nothing before it", () => {
    assert.equal(typographic("'quoted"), "'quoted");
    assert.equal(typographic("say 'hi'"), "say 'hi’");
  });

  test("is idempotent", () => {
    const once = typographic("l'arme d'Assaut");
    assert.equal(typographic(once), once);
    assert.equal(once, "l’arme d’Assaut");
  });
});

describe("shouts", () => {
  test("flags capitals the source does not write", () => {
    assert.equal(shouts("GRANDE FINALE", "Grand Final"), true);
    assert.equal(shouts("GROSSES FINALE", "Grand Final"), true);
    assert.equal(shouts("ΜΕΓΑΛΟΣ ΤΕΛΙΚΟΣ", "Grand Final"), true);
  });

  test("accepts the same words in sentence case", () => {
    assert.equal(shouts("Grande finale", "Grand Final"), false);
    assert.equal(shouts("Großes Finale", "Grand Final"), false);
  });

  test("lets a shouting source be shouted back", () => {
    assert.equal(shouts("EU / NA / ASIE", "EU / NA / ASIA"), false);
  });

  test("does not count a Roman numeral the source spells", () => {
    assert.equal(shouts("VIII级", "Tier VIII"), false);
  });

  test("does not count acronyms the source spells in a caseless script", () => {
    assert.equal(shouts("원격 MCP 서버 URL", "Remote MCP server URL"), false);
  });

  test("needs at least four shouted letters", () => {
    assert.equal(shouts("ABC", "x"), false);
    assert.equal(shouts("ABCD", "x"), true);
  });
});

describe("isGameNamespace", () => {
  test("answers both the batch kind and the path spelling", () => {
    // The writer batches by kind, so `translate()` is handed "game", which a
    // guard written as `startsWith("game/")` alone never recognised.
    assert.equal(isGameNamespace("game"), true);
    assert.equal(isGameNamespace("game/maps"), true);
    assert.equal(isGameNamespace("game/vocabulary"), true);
  });

  test("rejects everything else", () => {
    assert.equal(isGameNamespace("app"), false);
    assert.equal(isGameNamespace("gameplay"), false);
    assert.equal(isGameNamespace("components/game"), false);
    assert.equal(isGameNamespace(""), false);
  });
});

describe("isIdentifier", () => {
  test("recognises metric names by shape", () => {
    for (const value of ["WN8", "WR", "HRb", "MoE", "WNX"])
      assert.equal(isIdentifier(value), true, value);
  });

  test("rejects words, phrases and long values", () => {
    for (const value of ["Tier", "Win rate", "ABCDEF", "Wn8", "8"])
      assert.equal(isIdentifier(value), false, value);
  });
});

const ENGLISH = {
  features: { stronghold: "Stronghold", skirmish: "Skirmish" },
  "player-modes": { skirmish: "Skirmish", onslaught: "Onslaught" },
  "battle-types": { random: "Random", night: "{onslaught} Night" },
  "clan-modes": { random: "Random Battles", common: "Common Test" },
  "tank-modes": { fallout: "Rampage" },
  marks: { three: "3 Marks" },
  "stronghold-sorts": { battles: "Battles" },
};

describe("gameNames", () => {
  const french = {
    features: { stronghold: "Bastion", skirmish: "Escarmouche" },
    "player-modes": { skirmish: "Escarmouche", onslaught: "Offensive" },
    "battle-types": { random: "Aléatoire", night: "{onslaught} de nuit" },
    "clan-modes": { random: "Batailles aléatoires", common: "Test commun" },
    "tank-modes": { fallout: "Rampage" },
    "stronghold-sorts": { battles: "Batailles" },
  };

  test("reads only the name families, skipping ambiguous and built names", () => {
    const names = gameNames(ENGLISH, french).map((name) => name.english);
    assert.deepEqual(new Set(names), new Set([
      "Stronghold",
      "Skirmish",
      "Onslaught",
      "Random Battles",
      "Common Test",
    ]));
    // "Random" is an ordinary word, "{onslaught} Night" is built from another
    // entry, "Rampage" is the same word in French and "Battles" is not a name.
  });

  test("sorts the longest name first", () => {
    const lengths = gameNames(ENGLISH, french).map((name) => name.english.length);
    assert.deepEqual(lengths, [...lengths].sort((a, b) => b - a));
  });

  test("names the placeholder after the key's last segment", () => {
    const stronghold = gameNames(ENGLISH, french).find((n) => n.english === "Stronghold");
    assert.equal(stronghold?.token, "stronghold");
    assert.equal(stronghold?.own, "Bastion");
  });

  test("drops a name the locale renders two ways", () => {
    // Belarusian calls Skirmish both "Сутычка" and "Вылазка".
    const belarusian = {
      features: { skirmish: "Сутычка" },
      "player-modes": { skirmish: "Вылазка" },
    };
    assert.deepEqual(gameNames(ENGLISH, belarusian), []);
  });

  test("matches the English case-sensitively and on word boundaries", () => {
    const [stronghold] = gameNames(
      { features: { stronghold: "Stronghold" } },
      { features: { stronghold: "Bastion" } },
    );
    assert.ok(stronghold);
    assert.equal(stronghold.pattern.test("Stronghold boosts"), true);
    assert.equal(stronghold.pattern.test("stronghold boosts"), false);
    assert.equal(stronghold.pattern.test("Strongholds"), false);
  });
});

describe("carriesWord and carriesName", () => {
  test("carriesWord allows an inflected ending", () => {
    assert.equal(carriesWord("Potenziamenti", "Potenziamento"), true);
    assert.equal(carriesWord("Модернізації", "Модернізація"), true);
    assert.equal(carriesWord("Améliorations", "Potenziamento"), false);
  });

  test("carriesWord wants every token of a phrase", () => {
    assert.equal(carriesWord("Test du jour", "Test commun"), false);
  });

  test("carriesName is satisfied by one token", () => {
    // The noun survives declension and the adjective does not.
    assert.equal(carriesName("Общего теста", "Общий тест"), true);
  });

  test("carriesName allows a dropped inner vowel", () => {
    assert.equal(carriesName("Jazdca", "Jazdec"), true);
  });

  test("carriesName compares a short name whole", () => {
    assert.equal(carriesName("进入要塞", "要塞"), true);
    assert.equal(carriesName("进入赛事", "要塞"), false);
  });
});

describe("missingGameName", () => {
  const names = gameNames(
    { features: { stronghold: "Stronghold" } },
    { features: { stronghold: "Bastion" } },
  );

  test("reports a synonym for the game's own name", () => {
    const missing = missingGameName("Stronghold boosts", "Boosts de forteresse", names);
    assert.equal(missing?.own, "Bastion");
  });

  test("accepts the game's own name", () => {
    assert.equal(missingGameName("Stronghold boosts", "Boosts du Bastion", names), undefined);
  });

  test("ignores the lowercase ordinary word", () => {
    assert.equal(missingGameName("a stronghold of fans", "un bastion", names), undefined);
    assert.equal(missingGameName("a stronghold of fans", "une forteresse", names), undefined);
  });

  test("ignores a name inside a placeholder", () => {
    assert.equal(missingGameName("{Stronghold} boosts", "Boosts {Stronghold}", names), undefined);
  });
});

describe("catalogueFilledPlaceholders", () => {
  test("finds placeholders filled from a name family or a resolver", () => {
    const found = catalogueFilledPlaceholders([
      `t("heading", { stronghold: tGame("features.stronghold") })`,
      `t("tab", { mode: tankModeName(t, key) })`,
      `t("row", { type: battleTypeName(tGame, id) })`,
    ]);
    assert.deepEqual(found, new Set(["stronghold", "mode", "type"]));
  });

  test("ignores counts and families that hold ordinary words", () => {
    const found = catalogueFilledPlaceholders([
      `t("ended", { season, ranked: count })`,
      `t("sort", { battles: tGame("stronghold-sorts.battles") })`,
    ]);
    assert.deepEqual(found, new Set());
  });
});

describe("duplicatedGameName", () => {
  const names = gameNames(
    { features: { stronghold: "Stronghold" } },
    { features: { stronghold: "Twierdza" } },
  );
  const filled = new Set(["stronghold"]);

  test("reports the name spelled beside the hole that supplies it", () => {
    const duplicate = duplicatedGameName(
      "{stronghold} boosts",
      "Wzmocnienia dla Twierdzy {stronghold}",
      names,
      filled,
    );
    assert.equal(duplicate?.english, "Stronghold");
  });

  test("accepts a sentence built around the hole", () => {
    assert.equal(
      duplicatedGameName("{stronghold} boosts", "Wzmocnienia {stronghold}", names, filled),
      undefined,
    );
  });

  test("says nothing about a placeholder no component fills from the catalogue", () => {
    assert.equal(
      duplicatedGameName("{stronghold} boosts", "Twierdza {stronghold}", names, new Set(["ranked"])),
      undefined,
    );
    assert.equal(
      duplicatedGameName("{stronghold} boosts", "Twierdza {stronghold}", names, new Set()),
      undefined,
    );
  });
});

describe("echoesFilledWord and echoedFill", () => {
  test("finds a declined repetition of the filled word", () => {
    assert.equal(echoesFilledWord("Tous les badges   et comment", "badge"), true);
  });

  test("is anchored at the start of a word", () => {
    assert.equal(echoesFilledWord("Il cannone", "none"), false);
  });

  test("stops at four letters of ending", () => {
    assert.equal(echoesFilledWord("Un article", "art"), false);
  });

  test("ignores words shorter than three letters", () => {
    assert.equal(echoesFilledWord("de la de", "de"), false);
  });

  test("matches by containment in a script without spaces", () => {
    assert.equal(echoesFilledWord("เหรียญตราทั้งหมด", "เหรียญตรา"), true);
  });

  test("echoedFill removes the hole's own braces before looking", () => {
    const fill = { hole: "badge", word: "badge" };
    assert.deepEqual(
      echoedFill("Tous les badges {badge} et comment les obtenir", [fill]),
      fill,
    );
    assert.equal(echoedFill("Chaque {badge} et comment l’obtenir", [fill]), undefined);
  });
});

describe("cataloguedNames and cataloguedCopy", () => {
  test("keeps a rendering identical to English", () => {
    // The Norwegian client really does say "Marks of Excellence".
    const names = cataloguedNames(
      { marks: { name: "Marks of Excellence" } },
      { marks: { name: "Marks of Excellence" } },
    );
    assert.equal(names.get("Marks of Excellence"), "Marks of Excellence");
  });

  test("reads the marks family and drops contradictions and Random", () => {
    const names = cataloguedNames(ENGLISH, {
      features: { skirmish: "Escarmouche" },
      "player-modes": { skirmish: "Accrochage" },
      "battle-types": { random: "Aléatoire" },
      marks: { three: "3 marques" },
    });
    assert.equal(names.get("3 Marks"), "3 marques");
    assert.equal(names.has("Skirmish"), false);
    assert.equal(names.has("Random"), false);
  });

  test("cataloguedCopy matches the whole string exactly, case included", () => {
    const names = new Map([["Random Battles", "Batailles aléatoires"]]);
    assert.equal(cataloguedCopy(" Random Battles ", names), "Batailles aléatoires");
    assert.equal(cataloguedCopy("Random battles", names), undefined);
    assert.equal(cataloguedCopy("Random Battles today", names), undefined);
  });
});

describe("cataloguedLabelKeys", () => {
  const slug = (label: string) => label.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  test("keeps the first family for a name catalogued twice", () => {
    const keys = cataloguedLabelKeys(ENGLISH, slug);
    // `player-modes` precedes `features` in the family order.
    assert.equal(keys.get("skirmish"), "player-modes.skirmish");
    assert.equal(keys.get("3-marks"), "marks.three");
  });

  test("skips built names, Random and ordinary word families", () => {
    const keys = cataloguedLabelKeys(ENGLISH, slug);
    assert.equal(keys.has("random"), false);
    assert.equal(keys.has("battles"), false);
    assert.equal([...keys.values()].some((path) => path.endsWith(".night")), false);
  });
});

describe("noteKeyFor", () => {
  const english = {
    marked: "Marked in",
    "marked-tip": "Battles it took",
    "payments-description": "Every payment you made, with its receipt and its invoice.",
    "payments-receipt": "Receipt",
    "payments-status-paid": "Paid",
    "section.title": "Title",
    "section.description": "What the section is for",
  };

  test("prefers the label's own note", () => {
    assert.equal(noteKeyFor("marked", english), "marked-tip");
  });

  test("falls back to the description of the label's group", () => {
    // "Receipt" alone came back as the French for taking delivery of a parcel.
    assert.equal(noteKeyFor("payments-receipt", english), "payments-description");
    assert.equal(noteKeyFor("payments-status-paid", english), "payments-description");
    assert.equal(noteKeyFor("section.title", english), "section.description");
  });

  test("never answers a key with itself", () => {
    assert.equal(noteKeyFor("payments-description", english), undefined);
  });

  test("is undefined when nothing explains the key", () => {
    assert.equal(noteKeyFor("orphan", english), undefined);
    assert.equal(noteKeyFor("billing-total", english), undefined);
  });
});

describe("withoutAmbiguousTerms", () => {
  test("takes the client's homonyms off the sheet", () => {
    // The client's "Receipt" is taking delivery of an item, and the sheet said
    // "use exactly", so context alone could not win.
    assert.deepEqual(
      withoutAmbiguousTerms({ Receipt: "Réception", Private: "Soldat", Tanks: "Chars" }),
      { Tanks: "Chars" },
    );
  });

  test("keeps words the site says in one sense only", () => {
    assert.deepEqual(withoutAmbiguousTerms({ Tier: "Rang" }), { Tier: "Rang" });
  });
});
