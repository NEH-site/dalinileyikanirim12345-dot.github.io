export const LEADERBOARD_ACTIVE_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export function isRegisteredLeaderboardUser<T extends { uid?: unknown; isAnonymous?: unknown; email?: unknown; phoneNumber?: unknown; providerData?: unknown }>(
  user: T | null | undefined,
): user is T & { uid: string } {
  if (!user || typeof user.uid !== "string" || !user.uid.trim() || user.isAnonymous === true) return false;
  const hasContact = (typeof user.email === "string" && user.email.trim()) || (typeof user.phoneNumber === "string" && user.phoneNumber.trim());
  const hasProvider = Array.isArray(user.providerData) && user.providerData.length > 0;
  return Boolean(hasContact || hasProvider);
}

export function isLeaderboardAccountActive(updatedAt: unknown, now = Date.now()) {
  if (typeof updatedAt !== "string") return false;
  const timestamp = Date.parse(updatedAt);
  return Number.isFinite(timestamp) && timestamp <= now + 5 * 60_000 && timestamp >= now - LEADERBOARD_ACTIVE_DAYS * DAY_MS;
}
