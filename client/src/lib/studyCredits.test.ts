import { beforeEach, describe, expect, it, vi } from "vitest";
import { getCreditState, recordStudyQuestion, spendBreakCredit, STUDY_CREDIT_RULES } from "./studyCredits";
import { createGameExpiry, GAME_LIMIT_SECONDS, MINI_GAMES, remainingGameSeconds } from "../data/miniGames";

const memory = new Map<string, string>();
vi.mock("./safeStorage", () => ({
  safeGetLocalStorage: (key: string) => memory.get(key) ?? null,
  safeSetLocalStorage: (key: string, value: string) => { memory.set(key, value); },
}));

describe("study break credits", () => {
  beforeEach(() => memory.clear());
  it("earns one credit after each ten study questions and spends only earned credits", () => {
    for (let i = 0; i < 9; i += 1) expect(recordStudyQuestion().available).toBe(0);
    expect(recordStudyQuestion().available).toBe(1);
    expect(spendBreakCredit()?.available).toBe(0);
    expect(spendBreakCredit()).toBeNull();
  });
  it("caps daily credit earning", () => {
    for (let i = 0; i < 100; i += 1) recordStudyQuestion();
    expect(getCreditState().earned).toBe(STUDY_CREDIT_RULES.dailyCreditLimit);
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
