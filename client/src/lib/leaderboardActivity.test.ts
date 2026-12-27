import { describe, expect, it } from "vitest";
import { isLeaderboardAccountActive, isRegisteredLeaderboardUser, LEADERBOARD_ACTIVE_DAYS } from "./leaderboardActivity";

describe("leaderboard account eligibility", () => {
  it("accepts signed-in account UIDs and rejects guest/anonymous identities", () => {
    expect(isRegisteredLeaderboardUser({ uid: "abc123", isAnonymous: false, email: "ogrenci@example.com" })).toBe(true);
    expect(isRegisteredLeaderboardUser({ uid: "guest123", isAnonymous: true })).toBe(false);
    expect(isRegisteredLeaderboardUser(null)).toBe(false);
    expect(isRegisteredLeaderboardUser({ uid: "  ", isAnonymous: false, email: "ogrenci@example.com" })).toBe(false);
    expect(isRegisteredLeaderboardUser({ uid: "legacy", isAnonymous: false })).toBe(false);
  });

  it("shows only profiles updated within the rolling 30-day window", () => {
    const now = Date.parse("2026-12-27T12:00:00.000Z");
    const day = 24 * 60 * 60 * 1000;
    expect(LEADERBOARD_ACTIVE_DAYS).toBe(30);
    expect(isLeaderboardAccountActive(new Date(now - 10 * day).toISOString(), now)).toBe(true);
    expect(isLeaderboardAccountActive(new Date(now - 31 * day).toISOString(), now)).toBe(false);
    expect(isLeaderboardAccountActive("invalid", now)).toBe(false);
    expect(isLeaderboardAccountActive(new Date(now + day).toISOString(), now)).toBe(false);
  });
});
