import { safeGetLocalStorage, safeSetLocalStorage } from "./safeStorage";

const STORAGE_KEY = "neh-study-break-credits-v2";
const LEGACY_STORAGE_KEY = "neh-study-break-credits-v1";
const CREDITS_PER_QUESTION = 5;
export const GAME_CREDIT_COST = 5;
const MAX_TRACKED_QUESTION_IDS = 10_000;

type Ledger = { date: string; questions: number; earned: number; spent: number; answeredQuestionIds: string[] };
export type CreditState = { available: number; earned: number; spent: number; questions: number };

export function localDayKey(date = new Date()) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

function emptyLedger(date = localDayKey()): Ledger {
  return { date, questions: 0, earned: 0, spent: 0, answeredQuestionIds: [] };
}

function safeCount(value: unknown) {
  return Math.max(0, Math.floor(Number(value) || 0));
}

function parseIds(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0).slice(-MAX_TRACKED_QUESTION_IDS)
    : [];
}

function writeLedger(ledger: Ledger) {
  try { safeSetLocalStorage(STORAGE_KEY, JSON.stringify(ledger)); } catch { /* current session remains usable */ }
}

function readLedger(): Ledger {
  const today = localDayKey();
  try {
    const current = JSON.parse(safeGetLocalStorage(STORAGE_KEY) || "null") as Partial<Ledger> | null;
    if (current?.date === today) {
      return {
        date: today,
        questions: safeCount(current.questions),
        earned: safeCount(current.earned),
        spent: safeCount(current.spent),
        answeredQuestionIds: parseIds(current.answeredQuestionIds),
      };
    }

    const legacy = JSON.parse(safeGetLocalStorage(LEGACY_STORAGE_KEY) || "null") as Partial<Ledger> | null;
    if (legacy?.date === today) {
      // Old credits each bought one game; five new credits buy one equivalent game.
      const migrated: Ledger = {
        date: today,
        questions: safeCount(legacy.questions),
        earned: safeCount(legacy.earned) * GAME_CREDIT_COST,
        spent: safeCount(legacy.spent) * GAME_CREDIT_COST,
        answeredQuestionIds: [],
      };
      writeLedger(migrated);
      return migrated;
    }
  } catch {
    return emptyLedger(today);
  }
  return emptyLedger(today);
}

function stateFrom(ledger: Ledger): CreditState {
  return {
    available: Math.max(0, ledger.earned - ledger.spent),
    earned: ledger.earned,
    spent: ledger.spent,
    questions: ledger.questions,
  };
}

export function getCreditState(): CreditState {
  return stateFrom(readLedger());
}

/** Each distinct question answered in a local day grants five local-only game credits. */
export function recordStudyQuestion(questionId: string): CreditState {
  const normalizedId = questionId.trim();
  const ledger = readLedger();
  if (!normalizedId || ledger.answeredQuestionIds.includes(normalizedId)) return stateFrom(ledger);
  ledger.questions += 1;
  ledger.earned += CREDITS_PER_QUESTION;
  ledger.answeredQuestionIds = [...ledger.answeredQuestionIds, normalizedId].slice(-MAX_TRACKED_QUESTION_IDS);
  writeLedger(ledger);
  return stateFrom(ledger);
}

export function spendGameCredits(): CreditState | null {
  const ledger = readLedger();
  if (ledger.earned - ledger.spent < GAME_CREDIT_COST) return null;
  ledger.spent += GAME_CREDIT_COST;
  writeLedger(ledger);
  return stateFrom(ledger);
}

export function resetCreditLedgerForTest(date = localDayKey()) {
  writeLedger(emptyLedger(date));
}

export const STUDY_CREDIT_RULES = {
  creditsPerQuestion: CREDITS_PER_QUESTION,
  gameCost: GAME_CREDIT_COST,
  dailyCreditLimit: null,
} as const;
