import { afterEach, describe, expect, it, vi } from "vitest";
import { canRequestOnlineQuestions, fetchOnlineQuestion } from "./onlineQuestions";

afterEach(() => vi.unstubAllGlobals());

describe("online question service safeguards", () => {
  it("stays disabled when no explicit API base URL is configured", () => {
    expect(canRequestOnlineQuestions()).toBe(false);
  });

  it("reports an HTML response instead of trying to parse it as JSON", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<!doctype html><title>Not found</title>", {
      status: 200,
      headers: { "content-type": "text/html; charset=utf-8" },
    })));

    await expect(fetchOnlineQuestion({ subject: "Matematik", topic: "Üslü ifadeler", difficulty: "Orta" }))
      .rejects.toThrow("JSON yerine başka bir sayfa");
  });

  it("rejects duplicate or one-letter choices returned by the online service", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      questions: [{ question: "2^2 · 2^3 kaçtır?", options: [{ text: "2^5" }, { text: "2^1" }, { text: "2^1" }, { text: "2^6" }], answer: "A" }],
    }), { status: 200, headers: { "content-type": "application/json" } })));

    await expect(fetchOnlineQuestion({ subject: "Matematik", topic: "Üslü ifadeler", difficulty: "Orta" }))
      .rejects.toThrow("yinelenen şık");
  });
});
