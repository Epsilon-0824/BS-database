import assert from "node:assert/strict";
import test from "node:test";
import { resolveCardImageUrl } from "../src/lib/card-image-url";

test("resolveCardImageUrl prefixes local card paths with the storage base URL", () => {
  assert.equal(
    resolveCardImageUrl("/cards/BS01-001.webp", "https://cards.example.com/"),
    "https://cards.example.com/cards/BS01-001.webp"
  );
});

test("resolveCardImageUrl maps local paths to Neon public bucket object URLs", () => {
  assert.equal(
    resolveCardImageUrl(
      "/cards/BS01-001.webp",
      "https://br-hidden-glitter-big5p1pu.storage.c-5.ap-southeast-1.aws.neon.tech"
    ),
    "https://br-hidden-glitter-big5p1pu.storage.c-5.ap-southeast-1.aws.neon.tech/cards/BS01-001.webp"
  );
});

test("resolveCardImageUrl supports database paths stored without a leading slash", () => {
  assert.equal(
    resolveCardImageUrl(
      "cards/BS01-001.webp",
      "https://br-hidden-glitter-big5p1pu.storage.c-5.ap-southeast-1.aws.neon.tech"
    ),
    "https://br-hidden-glitter-big5p1pu.storage.c-5.ap-southeast-1.aws.neon.tech/cards/BS01-001.webp"
  );
});

test("resolveCardImageUrl normalizes database paths without a base URL", () => {
  assert.equal(resolveCardImageUrl("cards/BS01-001.webp", ""), "/cards/BS01-001.webp");
});

test("resolveCardImageUrl preserves remote URLs and local paths without a base URL", () => {
  assert.equal(
    resolveCardImageUrl(
      "https://battle-spirits.fandom.com/card.webp",
      "https://cards.example.com"
    ),
    "https://battle-spirits.fandom.com/card.webp"
  );
  assert.equal(resolveCardImageUrl("/cards/BS01-001.webp", ""), "/cards/BS01-001.webp");
});

test("resolveCardImageUrl uses the Neon card object when the stored path is remote", () => {
  assert.equal(
    resolveCardImageUrl(
      "https://static.wikia.nocookie.net/card.jpg",
      "https://cards.example.com/",
      "SD04-X001"
    ),
    "https://cards.example.com/cards/SD04-X001.webp"
  );
});
