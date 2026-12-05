import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  buildParsedCard,
  cleanEffectText,
  parseCoreIcons,
  parseLevels,
  parseSetCardList,
  selectOriginalTab,
} from "./wiki-parser";
import { TARGET_SETS } from "../src/lib/battle-spirits";

test("selectOriginalTab chooses Original over Revival when tabber wraps CardTable3", () => {
  const sample = `<tabber>
Original =
{{CardTable3
| color = Red
| type = Magic
| cost = 3
| effect = Original Effect
| set1 = BS01
}}
|-|
Revival =
{{CardTable3
| color = Red
| type = Magic
| cost = 3
| effect = Revival Effect
| set1 = BSC22
}}
</tabber>`;

  const selected = selectOriginalTab(sample);
  assert.match(selected, /Original Effect/);
  assert.doesNotMatch(selected, /Revival Effect/);
});

test("selectOriginalTab preserves outer CardTable when tabber is nested inside fields", () => {
  const sample = `{{CardTable
| kanji = ドリームリボン
| color = [[White]]
| cost = 4
| reduction = [[File:White core.png|20px]][[File:White core.png|20px]]
| effect = <tabber>
Original (Jap Version) = '''Flash -''' Return an opposing Spirit to the Hand.
|-|
Revival = New text
</tabber>
}}`;

  const card = buildParsedCard("Dream Ribbon", sample, [
    {
      setCode: "BS01",
      cardNumber: "BS01-143",
      wikiTitle: "Dream Ribbon",
      displayName: "Dream Ribbon",
      colorHint: "White",
      typeHint: "Magic",
      rarity: "Common",
    },
  ]);

  assert.ok(card);
  assert.equal(card.name, "Dream Ribbon");
  assert.equal(card.cardType, "Magic");
  assert.deepEqual(card.colors, ["White"]);
  assert.equal(card.totalReductions, 2);
  assert.equal(card.effectText, "Flash - Return an opposing Spirit to the Hand.");
  assert.doesNotMatch(card.effectText, /<tabber>|Revival/);
  assert.doesNotMatch(card.effectText, /New text/);
});

test("buildParsedCard selects the Before Errata tab from #tag tabber markup", () => {
  const sample = `{{CardTable
| color = Yellow
| type = Magic
| effect = {{#tag:tabber|
After Errata = After errata effect.
{{!}}-{{!}}
Before Errata = {{tk|Flash}} Before errata effect.
}}
}}`;

  const card = buildParsedCard("Errata Card", sample, [
    {
      setCode: "BS01",
      cardNumber: "BS01-001",
      wikiTitle: "Errata Card",
      displayName: "Errata Card",
      colorHint: "Yellow",
      typeHint: "Magic",
      rarity: "Common",
    },
  ]);

  assert.ok(card);
  assert.equal(card.effectText, "[Flash] Before errata effect.");
  assert.equal(card.rawEffectWikitext, "{{tk|Flash}} Before errata effect.");
});

test("parseCoreIcons handles multi-color reductions and '-' symbols", () => {
  const multi = parseCoreIcons(
    "[[file:green_core.png|20px]][[file:purple_core.png|20px]]"
  );
  assert.equal(multi.total, 2);
  assert.deepEqual(multi.items, [
    { color: "Green", count: 1 },
    { color: "Purple", count: 1 },
  ]);

  const none = parseCoreIcons("-");
  assert.equal(none.total, 0);
  assert.deepEqual(none.items, []);
});

test("parseLevels handles Lv1-Lv4 Spirits, Nexuses, and Braves", () => {
  const spirit = parseLevels(
    "Level 1: 1 core, 8000 BP<br> Level 2: 3 cores, 10000 BP<br> Level 4: 10 cores, 30000 BP"
  );
  assert.equal(spirit.minBp, 8000);
  assert.equal(spirit.maxBp, 30000);
  assert.equal(spirit.levels.length, 3);

  const brave = parseLevels(
    "Level 1: 1 core, 2000 BP<br> Braved: 0 cores, +2000 BP"
  );
  assert.equal(brave.minBp, 2000);
  assert.equal(brave.maxBp, 2000);
  assert.equal(brave.levels[1]?.level, "Braved");
  assert.equal(brave.levels[1]?.bpModifier, "+2000 BP");

  const nexus = parseLevels("Level 1: 0 cores<br>Level 2: 2 cores");
  assert.equal(nexus.minBp, null);
  assert.equal(nexus.maxBp, null);
  assert.equal(nexus.levels.length, 2);
});

test("parseSetCardList normalizes numbered rows into BS/SD card numbers", () => {
  const table = `{|
|-
|X01
|[[The PhantomStarDragon Gai-Asura]]
|{{Red}}
|Spirit
|X-Rare
|-
|068
|[[Beam-Beetle]]
|{{Green}}
|Brave
|Common
|}`;
  const entries = parseSetCardList(table, "BS10");
  assert.equal(entries.length, 2);
  assert.equal(entries[0].cardNumber, "BS10-X01");
  assert.equal(entries[1].cardNumber, "BS10-068");
});

test("cleanEffectText normalizes wiki templates cleanly", () => {
  const cleaned = cleanEffectText(
    "'''[LV1][LV2]''' {{tk|Flash}} - {{Awaken}}<br>Move cores &rarr; opponent."
  );
  assert.equal(cleaned, "[LV1][LV2] [Flash] - [Awaken]\nMove cores → opponent.");
});

test("cached parsed-cards.json covers all 21 target sets and 1510 cards cleanly", () => {
  const cachePath = path.resolve(
    process.cwd(),
    "data/wiki-cache/parsed-cards.json"
  );
  if (!fs.existsSync(cachePath)) {
    return; // skip when cache hasn't been fetched yet
  }
  const bundle = JSON.parse(fs.readFileSync(cachePath, "utf8")) as {
    cards: Array<{
      id: string;
      name: string;
      cardType: string;
      colors: string[];
      effectText: string;
      primarySetCode: string;
      printings: Array<{ setCode: string }>;
    }>;
    warnings: string[];
  };

  assert.equal(bundle.warnings.length, 0);
  assert.equal(bundle.cards.length, 1510);

  const ids = new Set(bundle.cards.map((c) => c.id));
  assert.ok(ids.has("BS01-X01"));
  assert.ok(ids.has("BS10-X01"));
  assert.ok(ids.has("BS04-091"));
  assert.ok(ids.has("BS04-093"));

  const representedSets = new Set<string>();
  for (const c of bundle.cards) {
    assert.ok(c.colors.length > 0);
    if (c.cardType === "Magic" || c.cardType === "Nexus") {
      assert.ok(c.effectText.length > 0, `Empty effect on ${c.id}`);
    }
    for (const p of c.printings) {
      representedSets.add(p.setCode);
    }
  }
  for (const s of TARGET_SETS) {
    assert.ok(
      representedSets.has(s.code),
      `Expected set ${s.code} to have cards`
    );
  }
});
