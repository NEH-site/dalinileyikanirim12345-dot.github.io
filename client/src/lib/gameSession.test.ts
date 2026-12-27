import { describe, expect, it, vi } from "vitest";
import { startPaidGameSession } from "./gameSession";

describe("paid mini-game session start", () => {
  const session = { gameId: "memory", endsAt: 1000 };

  it("does not charge if the session cannot be persisted", () => {
    const persist = vi.fn(() => false);
    const spend = vi.fn(() => true);
    expect(startPaidGameSession(session, persist, spend)).toBe(false);
    expect(persist).toHaveBeenCalledWith(session);
    expect(spend).not.toHaveBeenCalled();
  });

  it("clears the persisted session if credit spending fails", () => {
    const persist = vi.fn(() => true);
    const spend = vi.fn(() => false);
    expect(startPaidGameSession(session, persist, spend)).toBe(false);
    expect(persist).toHaveBeenNthCalledWith(2, null);
  });

  it("starts only after persistence and payment both succeed", () => {
    const calls: string[] = [];
    const persist = vi.fn(() => { calls.push("persist"); return true; });
    const spend = vi.fn(() => { calls.push("spend"); return true; });
    expect(startPaidGameSession(session, persist, spend)).toBe(true);
    expect(calls).toEqual(["persist", "spend"]);
  });
});
