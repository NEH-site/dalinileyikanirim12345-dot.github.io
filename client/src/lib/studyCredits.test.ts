import { beforeEach, describe, expect, it, vi } from "vitest";
import { getCreditState, localDayKey, recordStudyQuestion, spendGameCredits, STUDY_CREDIT_RULES } from "./studyCredits";
import { createGameExpiry, GAME_LIMIT_SECONDS, MINI_GAMES, remainingGameSeconds } from "../data/miniGames";

const memory = new Map<string, string>();
vi.mock("./safeStorage", () => ({
  safeGetLocalStorage: (key: string) => memory.get(key) ?? null,
  safeSetLocalStorage: (key: string, value: string) => { memory.set(key, value); },
}));

describe("study break credits", () => {
  beforeEach(() => memory.clear());

  it("earns five credits for each distinct answered question and prevents duplicate rewards", () => {
    expect(recordStudyQuestion("math-1").available).toBe(5);
    expect(recordStudyQuestion("math-1")).toMatchObject({ available: 5, questions: 1 });
    expect(recordStudyQuestion("math-2")).toMatchObject({ available: 10, questions: 2 });
    expect(spendGameCredits()).toMatchObject({ available: 5, spent: 5 });
    expect(spendGameCredits()).toMatchObject({ available: 0, spent: 10 });
    expect(spendGameCredits()).toBeNull();
  });

  it("has no daily earning cap and keeps the one-question/one-game exchange fair", () => {
    for (let i = 0; i < 100; i += 1) recordStudyQuestion(`question-${i}`);
    expect(getCreditState().earned).toBe(500);
    expect(STUDY_CREDIT_RULES).toMatchObject({ creditsPerQuestion: 5, gameCost: 5, dailyCreditLimit: null });
  });

  it("migrates today's old balance without retroactively rewarding previous questions", () => {
    memory.set("neh-study-break-credits-v1", JSON.stringify({ date: localDayKey(), questions: 9, earned: 2, spent: 1 }));
    expect(getCreditState()).toMatchObject({ available: 5, earned: 10, spent: 5, questions: 9 });
    expect(memory.get("neh-study-break-credits-v2")).toContain('"earned":10');
    expect(recordStudyQuestion("new-question").available).toBe(10);
  });
});

describe("five-minute game window", () => {
  it("caps every run at 300 seconds and expires to zero", () => {
    const end = createGameExpiry(10_000);
    expect(GAME_LIMIT_SECONDS).toBe(300);
    expect(remainingGameSeconds(end, 10_000)).toBe(300);
    expect(remainingGameSeconds(end, end)).toBe(0);
  });

  it("lists the requested twenty short games", () => {
    expect(MINI_GAMES).toHaveLength(20);
  });
});
