import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { BOOK_CATALOG } from "./bookCatalog";
import { PUBLIC_STORY_CATALOG } from "./publicStories";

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
      "just-so-stories",
      "happy-prince",
      "house-of-pomegranates",
      "book-of-dragons",
      "light-princess",
      "popular-rhymes",
      "light-princess-fairy-stories",
      "dickens-stories-children",
      "grannys-wonderful-chair",
      "gallery-of-children",
    ]);
    expect(verified.every((book) => /^https:\/\/www\.gutenberg\.org\/ebooks\/\d+$/.test(book.sourceUrl ?? ""))).toBe(true);
  });

  it("has unique IDs and does not add a direct text-file URL", () => {
    expect(new Set(BOOK_CATALOG.map((book) => book.id)).size).toBe(BOOK_CATALOG.length);
    expect(BOOK_CATALOG.filter((book) => book.rights === "public-domain-us-verified")
      .every((book) => !/\.(txt|zip|html?)(\?|$)/i.test(book.sourceUrl ?? ""))).toBe(true);
  });

  it("has a local text file for every verified book and story", () => {
    const booksDir = resolve(process.cwd(), "client/public/books");
    const storiesDir = resolve(process.cwd(), "client/public/stories");
    for (const book of BOOK_CATALOG.filter((item) => item.rights === "public-domain-us-verified")) {
      const ebookId = book.sourceUrl?.match(/\/ebooks\/(\d+)$/)?.[1];
      expect(ebookId, `${book.id}: Gutenberg kimliği yok`).toBeTruthy();
      expect(existsSync(resolve(booksDir, `${ebookId}.txt`)), `${book.id}: yerel kitap metni yok`).toBe(true);
    }
    for (const story of PUBLIC_STORY_CATALOG) {
      const ebookId = story.sourceUrl?.match(/\/ebooks\/(\d+)$/)?.[1];
      expect(existsSync(resolve(storiesDir, `${ebookId}.txt`)), `${story.id}: yerel hikâye metni yok`).toBe(true);
    }
  });

  it("adds exactly 100 verified public stories and 10 new books", () => {
    expect(PUBLIC_STORY_CATALOG).toHaveLength(100);
    expect(PUBLIC_STORY_CATALOG.every((story) => story.kind === "story" && story.rights === "public-domain-us-verified" && /^https:\/\/www\.gutenberg\.org\/ebooks\/\d+$/.test(story.sourceUrl ?? ""))).toBe(true);
    expect(BOOK_CATALOG.filter((book) => book.kind === "book")).toHaveLength(10);
  });
});
