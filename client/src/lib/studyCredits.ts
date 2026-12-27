import { safeGetLocalStorage, safeSetLocalStorage } from "./safeStorage";

const STORAGE_KEY = "neh-study-break-credits-v1";
const QUESTIONS_PER_CREDIT = 10;
const DAILY_CREDIT_LIMIT = 5;

type Ledger = { date: string; questions: number; earned: number; spent: number };
export type CreditState = { available: number; earned: number; spent: number; questions: number };

export function localDayKey(date = new Date()) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

function emptyLedger(date = localDayKey()): Ledger {
  return { date, questions: 0, earned: 0, spent: 0 };
}

function readLedger(): Ledger {
  try {
    const parsed = JSON.parse(safeGetLocalStorage(STORAGE_KEY) || "null") as Partial<Ledger> | null;
    if (!parsed || parsed.date !== localDayKey()) return emptyLedger();
    return {
      date: parsed.date,
      questions: Math.max(0, Number(parsed.questions) || 0),
      earned: Math.min(DAILY_CREDIT_LIMIT, Math.max(0, Number(parsed.earned) || 0)),
      spent: Math.max(0, Number(parsed.spent) || 0),
    };
  } catch {
    return emptyLedger();
  }
}

function writeLedger(ledger: Ledger) {
  try { safeSetLocalStorage(STORAGE_KEY, JSON.stringify(ledger)); } catch { /* current session remains usable */ }
}

export function getCreditState(): CreditState {
  const ledger = readLedger();
  return { available: Math.max(0, ledger.earned - ledger.spent), earned: ledger.earned, spent: ledger.spent, questions: ledger.questions };
}

/** Every ten answered study questions earn one local-only, daily-capped break credit. */
export function recordStudyQuestion(): CreditState {
  const ledger = readLedger();
  ledger.questions += 1;
  const nextEarned = Math.min(DAILY_CREDIT_LIMIT, Math.floor(ledger.questions / QUESTIONS_PER_CREDIT));
  ledger.earned = Math.max(ledger.earned, nextEarned);
  writeLedger(ledger);
  return getCreditState();
}

export function spendBreakCredit(): CreditState | null {
  const ledger = readLedger();
  if (ledger.earned <= ledger.spent) return null;
  ledger.spent += 1;
  writeLedger(ledger);
  return getCreditState();
}

export function resetCreditLedgerForTest(date = localDayKey()) {
  writeLedger(emptyLedger(date));
}

export const STUDY_CREDIT_RULES = { questionsPerCredit: QUESTIONS_PER_CREDIT, dailyCreditLimit: DAILY_CREDIT_LIMIT } as const;
