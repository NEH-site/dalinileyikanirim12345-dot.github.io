import type { Question } from "../data/questionBank";
import { apiErrorMessage, apiFetch } from "./api";

export type QuestionFilters = { subject: string; topic: string; difficulty: string };

export function canRequestOnlineQuestions() {
  return Boolean((import.meta.env.VITE_API_BASE_URL ?? "").trim());
}

export async function fetchOnlineQuestion(filters: QuestionFilters, previousQuestion?: string): Promise<Question> {
  const query = new URLSearchParams({
    count: "1",
    subject: filters.subject,
    topic: filters.topic,
    difficulty: filters.difficulty,
  });
  if (previousQuestion) query.set("previous", previousQuestion.slice(0, 240));

  const response = await apiFetch(`api/coach/questions?${query.toString()}`, { method: "GET", cache: "no-store" });
  if (!response.ok) throw new Error(await apiErrorMessage(response, `Canlı soru servisi yanıt vermedi (HTTP ${response.status}).`));

  const contentType = response.headers.get("content-type") ?? "";
  if (!/\bapplication\/(?:[\w.+-]*\+)?json\b/i.test(contentType)) {
    throw new Error("Canlı soru servisi JSON yerine başka bir sayfa döndürdü; soru bankası kullanılıyor.");
  }
  let payload: { questions?: Array<Partial<Question>> };
  try {
    payload = await response.json() as { questions?: Array<Partial<Question>> };
  } catch {
    throw new Error("Canlı soru servisi geçerli JSON döndürmedi; soru bankası kullanılıyor.");
  }
  const item = payload.questions?.[0];
  const labels = ["A", "B", "C", "D"];
  if (!item || typeof item.question !== "string" || !item.question.trim() || !Array.isArray(item.options) || item.options.length !== 4) {
    throw new Error("Canlı soru servisi geçerli bir soru döndürmedi.");
  }
  const options = item.options.map((option, index) => ({ id: labels[index], text: typeof option?.text === "string" ? option.text.trim() : "" }));
  const answer = String(item.answer ?? "").toUpperCase();
  const normalizedOptions = options.map((option) => option.text.normalize("NFKC").replace(/\s+/g, " ").toLocaleLowerCase("tr-TR"));
  if (options.some((option) => !option.text || /^\p{L}$/u.test(option.text)) || new Set(normalizedOptions).size !== labels.length || !labels.includes(answer)) {
    throw new Error("Canlı soru servisi eksik, tek harfli veya yinelenen şık ya da geçersiz cevap döndürdü.");
  }
  const requestedDifficulty = ["Kolay", "Orta", "Zor"].includes(filters.difficulty) ? filters.difficulty : "Orta";

  return {
    id: typeof item.id === "string" && item.id ? item.id : `online-${Date.now()}`,
    grade: "8. sınıf",
    subject: typeof item.subject === "string" && item.subject.trim() ? item.subject.trim() : filters.subject,
    topic: typeof item.topic === "string" && item.topic.trim() ? item.topic.trim() : filters.topic,
    difficulty: (typeof item.difficulty === "string" && ["Kolay", "Orta", "Zor"].includes(item.difficulty) ? item.difficulty : requestedDifficulty) as Question["difficulty"],
    question: item.question.trim(),
    options,
    answer,
    explanation: typeof item.explanation === "string" ? item.explanation.trim() : "",
  };
}
