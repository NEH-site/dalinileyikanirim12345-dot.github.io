export type GameSessionRecord = { gameId: string; endsAt: number };

/** Persist first, then charge; clear the saved session if charging fails. */
export function startPaidGameSession(
  session: GameSessionRecord,
  persist: (value: GameSessionRecord | null) => boolean,
  spend: () => boolean,
) {
  if (!persist(session)) return false;
  if (spend()) return true;
  persist(null);
  return false;
}
