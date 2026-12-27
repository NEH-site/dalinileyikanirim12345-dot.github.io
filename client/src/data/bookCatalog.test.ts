import { describe, expect, it } from "vitest";
import { BOOK_CATALOG } from "./bookCatalog";

describe("verified public book links", () => {
  it("keeps source-verified Project Gutenberg originals in the public catalog", () => {
    const verified = BOOK_CATALOG.filter((book) => book.rights === "public-domain-us-verified");
    expect(verified.map((book) => book.id)).toEqual([
      "define-adasi",
      "80-gunde",
      "denizler-altinda",
      "dunyanin-merkezi",
      "esrarli-ada",
      "robinson-crusoe",
      "tom-sawyer",
      "alice",
      "oz-buyucusu",
      "pinokyo",
      "anne-of-green-gables",
      "a-little-princess",
      "wind-in-the-willows",
    ]);
    expect(verified.every((book) => /^https:\/\/www\.gutenberg\.org\/ebooks\/\d+$/.test(book.sourceUrl ?? ""))).toBe(true);
  });

  it("has unique IDs and does not add a direct text-file URL", () => {
    expect(new Set(BOOK_CATALOG.map((book) => book.id)).size).toBe(BOOK_CATALOG.length);
    expect(BOOK_CATALOG.filter((book) => book.rights === "public-domain-us-verified")
      .every((book) => !/\.(txt|zip|html?)(\?|$)/i.test(book.sourceUrl ?? ""))).toBe(true);
  });
});
