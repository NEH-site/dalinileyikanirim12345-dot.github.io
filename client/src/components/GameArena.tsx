import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Clock3, Gamepad2, LockKeyhole, Play, RotateCcw, Sparkles } from "lucide-react";
import { MINI_GAMES, createGameExpiry, remainingGameSeconds, type MiniGame } from "../data/miniGames";
import { toast } from "sonner";

const SESSION_KEY = "neh-active-mini-game-v1";
type Session = { gameId: string; endsAt: number };
type Challenge = { prompt: string; answer: string; options?: string[]; label?: string };
type Props = { credits: number; onSpendCredit: () => boolean };

const readSession = (): Session | null => {
  try {
    const value = JSON.parse(localStorage.getItem(SESSION_KEY) || "null") as Session | null;
    return value && typeof value.gameId === "string" && Number.isFinite(value.endsAt) && value.endsAt > Date.now() ? value : null;
  } catch { return null; }
};
const saveSession = (session: Session | null) => {
  try { if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session)); else localStorage.removeItem(SESSION_KEY); } catch { /* session continues in memory */ }
};
const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];

function challengeFor(game: MiniGame): Challenge {
  const a = 2 + Math.floor(Math.random() * 9);
  const b = 1 + Math.floor(Math.random() * 9);
  switch (game.kind) {
    case "math": return { prompt: `${a + b} − ${b} = ?`, answer: String(a), label: "Hızlı cevap" };
    case "sequence": {
      const start = 2 + Math.floor(Math.random() * 7);
      const step = 2 + Math.floor(Math.random() * 5);
      return { prompt: `${start}, ${start + step}, ${start + 2 * step}, ?`, answer: String(start + 3 * step), label: "Örüntü" };
    }
    case "word": {
      const pairs = [{ shown: "masa", answer: "a" }, { shown: "kitap", answer: "p" }, { shown: "kalem", answer: "m" }, { shown: "okul", answer: "l" }];
      const pair = pick(pairs);
      return { prompt: `“${pair.shown}” kelimesinin son harfiyle başlayan bir Türkçe kelime yaz.`, answer: pair.answer, label: "Kelime zinciri" };
    }
    case "reaction": return { prompt: "Refleks turu: ışık yandığında HAZIR düğmesine bas.", answer: "tap", label: "Hazır ol" };
    case "order": {
      const values = Array.from({ length: 4 }, () => 1 + Math.floor(Math.random() * 30));
      const sorted = [...values].sort((x, y) => x - y);
      return { prompt: `Küçükten büyüğe sırala: ${values.join(" · ")}`, answer: sorted.join(","), label: "Sıralama" };
    }
    case "visual": {
      const odd = pick(["◆", "●", "▲", "■"]);
      const common = pick(["◆", "●", "▲", "■"].filter((item) => item !== odd));
      return { prompt: `${common}　${common}　${odd}　${common}　${common}`, answer: odd, label: "Farklı sembolü yaz", options: [odd, common, "☆"] };
    }
    case "choice": {
      const questions = [
        { prompt: `Saatte ${a + b} dakika yürüdün. 10 dakika daha eklenirse kaç dakika olur?`, answer: String(a + b + 10) },
        { prompt: "“Kitap” sözcüğünün son harfi hangisi?", answer: "p" },
        { prompt: "Kuzeyin tam karşısındaki yön hangisi?", answer: "Güney" },
      ];
      const item = pick(questions);
      const numericAnswer = Number(item.answer);
      const distractors = Number.isFinite(numericAnswer) && item.answer.trim() !== ""
        ? [String(numericAnswer + 1), String(Math.max(0, numericAnswer - 1)), String(numericAnswer + 2)]
        : ["Doğu", "Batı", "Kuzey", "Güney"].filter((option) => option !== item.answer).slice(0, 3);
      return { ...item, label: "Hızlı seçim", options: [item.answer, ...distractors].sort(() => Math.random() - 0.5) };
    }
  }
}

function formatTime(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export default function GameArena({ credits, onSpendCredit }: Props) {
  const [session, setSession] = useState<Session | null>(readSession);
  const [now, setNow] = useState(Date.now());
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [answer, setAnswer] = useState("");
  const [score, setScore] = useState(0);
  const [ready, setReady] = useState(false);
  const [feedback, setFeedback] = useState("");
  const activeGame = useMemo(() => MINI_GAMES.find((game) => game.id === session?.gameId) ?? null, [session]);
  const remaining = session ? remainingGameSeconds(session.endsAt, now) : 0;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!session) return;
    if (session.endsAt <= Date.now()) {
      setSession(null);
      setChallenge(null);
      setReady(false);
      saveSession(null);
      setNow(Date.now());
      toast.info("Mola süren doldu. Şimdi ders planına dönme zamanı.");
    }
  }, [session, now]);

  useEffect(() => {
    if (session && !challenge) setChallenge(challengeFor(MINI_GAMES.find((game) => game.id === session.gameId) ?? MINI_GAMES[0]));
  }, [session, challenge]);

  const start = (game: MiniGame) => {
    if (!onSpendCredit()) {
      toast.info("Oyun molası için önce 10 çalışma sorusu çözerek mola kredisi kazan.");
      return;
    }
    const next = { gameId: game.id, endsAt: createGameExpiry(Date.now()) };
    saveSession(next);
    setSession(next);
    setScore(0);
    setFeedback("");
    setAnswer("");
    setReady(false);
    setChallenge(challengeFor(game));
  };

  const end = () => {
    setSession(null);
    setChallenge(null);
    setReady(false);
    saveSession(null);
  };

  const nextChallenge = () => {
    if (!activeGame) return;
    setScore((value) => value + 1);
    setFeedback("Güzel! Devam edebilirsin.");
    setAnswer("");
    setReady(false);
    setChallenge(challengeFor(activeGame));
  };

  const submit = () => {
    if (!challenge) return;
    if (challenge.answer === "tap") {
      if (!ready) { setFeedback("Biraz erken! Işık yandıktan sonra bas."); return; }
      nextChallenge();
      return;
    }
    const normalized = answer.trim().toLocaleLowerCase("tr-TR").replace(/\s+/g, "");
    const validWord = activeGame?.kind === "word" && normalized.length > 1 && /^[a-zçğıöşü]+$/iu.test(normalized) && normalized.startsWith(challenge.answer);
    const valid = challenge.options?.some((item) => item.toLocaleLowerCase("tr-TR").replace(/\s+/g, "") === normalized) ?? false;
    if (validWord || valid || challenge.answer.toLocaleLowerCase("tr-TR").replace(/\s+/g, "") === normalized) nextChallenge();
    else setFeedback("Olmadı; tekrar dene ya da soruyu geç.");
  };

  useEffect(() => {
    if (!challenge || challenge.answer !== "tap" || !session) return;
    const delay = window.setTimeout(() => setReady(true), 700 + Math.floor(Math.random() * 1700));
    return () => window.clearTimeout(delay);
  }, [challenge, session]);

  return <section className="game-arena-page">
    <div className="library-page-head"><div><span className="section-kicker"><span /> DERS SONRASI KISA MOLA</span><h1>Oyun alanı</h1><p>Her oyun kredisi 10 çalışma sorusuyla kazanılır. Bir tur en fazla 05:00 sürer; süre bitince kendiliğinden kapanır.</p></div><div className="game-credit-badge"><Sparkles size={17} /> {credits} mola kredisi</div></div>
    <div className="game-rule-banner"><Clock3 size={16} /><span>300 saniye üst sınır · kredi oyun başında harcanır · erken çıkışta kredi iade edilmez · bu cihazdaki yerel ilerleme</span></div>
    {activeGame && session ? <div className="game-live-card">
      <div className="game-live-top"><button type="button" className="library-back" onClick={end}><ArrowLeft size={15} /> Oyun listesini aç</button><span className={`game-clock${remaining <= 30 ? " is-low" : ""}`} aria-live="polite">{formatTime(remaining)}</span></div>
      <div className="game-live-body"><span className="section-kicker"><span /> {activeGame.title.toLocaleUpperCase("tr-TR")}</span><h2>{challenge?.label ?? "Mini tur"}</h2><p>{challenge?.prompt}</p>
        {challenge?.options && challenge.answer !== "tap" ? <div className="game-answer-options">{challenge.options.map((option, index) => <button type="button" key={`${option}-${index}`} onClick={() => { setAnswer(option); if (option.toLocaleLowerCase("tr-TR") === challenge.answer.toLocaleLowerCase("tr-TR")) nextChallenge(); else setFeedback("Bir daha düşün ve tekrar seç."); }}>{option}</button>)}</div> : challenge?.answer === "tap" ? <button className={`game-tap-target${ready ? " ready" : ""}`} type="button" onClick={submit}>{ready ? "ŞİMDİ BAS" : "IŞIĞI BEKLE…"}</button> : <form className="game-answer-form" onSubmit={(event) => { event.preventDefault(); submit(); }}><input autoComplete="off" value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Cevabın" aria-label="Oyun cevabı" /><button type="submit">Kontrol et</button></form>}
        <div className="game-live-footer"><strong>Tur puanı: {score}</strong><button type="button" className="game-skip" onClick={() => { if (activeGame) { setChallenge(challengeFor(activeGame)); setAnswer(""); setFeedback(""); setReady(false); } }}><RotateCcw size={13} /> Soruyu değiştir</button></div>{feedback && <p className="game-feedback" role="status">{feedback}</p>}
      </div>
    </div> : <>
      <div className="game-unlock-card"><LockKeyhole size={19} /><div><strong>{credits > 0 ? "Mola hakkın hazır." : "Oyunlar ders çalıştıktan sonra açılır."}</strong><span>{credits > 0 ? "Bir oyun seç; başlarken bir kredin harcanır." : "10 soruyu cevapla, bir mola kredisi kazan. Günlük üst sınır 5 kredidir."}</span></div></div>
      <div className="game-grid">{MINI_GAMES.map((game, index) => <article className="game-card" key={game.id}><div className="game-card-index">{String(index + 1).padStart(2, "0")}</div><div className="game-card-icon"><Gamepad2 size={18} /></div><h2>{game.title}</h2><p>{game.description}</p><button type="button" onClick={() => start(game)} disabled={credits < 1}><Play size={14} /> {credits > 0 ? "Başlat · 1 kredi" : "Kredi gerekli"}</button></article>)}</div>
    </>}
  </section>;
}
