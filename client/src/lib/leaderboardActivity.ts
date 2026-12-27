export const LEADERBOARD_ACTIVE_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export function isRegisteredLeaderboardUser<T extends { uid?: unknown; isAnonymous?: unknown }>(
  user: T | null | undefined,
): user is T & { uid: string } {
  return Boolean(user && typeof user.uid === "string" && user.uid.trim() && user.isAnonymous !== true);
}

export function isLeaderboardAccountActive(updatedAt: unknown, now = Date.now()) {
  if (typeof updatedAt !== "string") return false;
  const timestamp = Date.parse(updatedAt);
  return Number.isFinite(timestamp) && timestamp <= now + 5 * 60_000 && timestamp >= now - LEADERBOARD_ACTIVE_DAYS * DAY_MS;
}
