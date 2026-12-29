import { safeGetLocalStorage, safeSetLocalStorage, safeRemoveLocalStorage } from "../lib/safeStorage";
import { useEffect, useMemo, useState } from "react";
import { BookOpenCheck, Check, ClipboardList, Clock3, FlaskConical, RotateCcw, Target, Trophy, X } from "lucide-react";
import { toast } from "sonner";
import { questionBank } from "../data/questionBank";

export type StudyToolsTab = "pomodoro" | "calculator" | "tasks" | "exam" | "lab";
type StudyToolsProps = { onClose: () => void; initialTab?: StudyToolsTab };
type Subject = { name: string; max: number; correct: number; wrong: number; group: "Sözel" | "Sayısal" };
const subjectNames = ["Matematik", "Fen Bilimleri", "Türkçe", "T.C. İnkılap Tarihi", "Din Kültürü", "İngilizce"];
const examSubjects: Subject[] = [
  { name: "Türkçe", max: 20, correct: 0, wrong: 0, group: "Sözel" },
  { name: "T.C. İnkılap Tarihi", max: 10, correct: 0, wrong: 0, group: "Sözel" },
  { name: "Din Kültürü", max: 10, correct: 0, wrong: 0, group: "Sözel" },
  { name: "İngilizce", max: 10, correct: 0, wrong: 0, group: "Sözel" },
  { name: "Matematik", max: 20, correct: 0, wrong: 0, group: "Sayısal" },
  { name: "Fen Bilimleri", max: 20, correct: 0, wrong: 0, group: "Sayısal" },
];

export default function StudyTools({ onClose, initialTab = "pomodoro" }: StudyToolsProps) {
  const [tab, setTab] = useState<StudyToolsTab>(initialTab);
  const [duration, setDuration] = useState(25);
  const [seconds, setSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [tasks, setTasks] = useState<string[]>(() => JSON.parse(safeGetLocalStorage("lgskoc-tasks") || "[]"));
  const [task, setTask] = useState("");
  const [subjects, setSubjects] = useState<Subject[]>(() => subjectNames.map((name, index) => ({ name, max: index < 3 ? 20 : 10, correct: 0, wrong: 0, group: index < 3 ? "Sayısal" : "Sözel" })));
  const [examSubjectsState, setExamSubjectsState] = useState<Subject[]>(examSubjects);
  const [examName, setExamName] = useState("Yeni LGS denemesi");
  const [savedExams, setSavedExams] = useState(() => JSON.parse(safeGetLocalStorage("lgskoc-exams") || "[]") as Array<{ name: string; score: number; percentile: number }>);
  const [practiceIndex, setPracticeIndex] = useState(0);
  const [practiceAnswer, setPracticeAnswer] = useState<string | null>(null);
  const [practiceChecked, setPracticeChecked] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setSeconds((value) => {
      if (value <= 1) {
        setRunning(false);
        toast.success("Odak oturumu tamamlandı. 5 dakikalık mola zamanı!");
        return 0;
      }
      return value - 1;
    }), 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => { safeSetLocalStorage("lgskoc-tasks", JSON.stringify(tasks)); }, [tasks]);
  useEffect(() => { safeSetLocalStorage("lgskoc-exams", JSON.stringify(savedExams)); }, [savedExams]);

  const formattedTime = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  const totals = useMemo(() => subjects.reduce((sum, subject) => ({ correct: sum.correct + subject.correct, wrong: sum.wrong + subject.wrong }), { correct: 0, wrong: 0 }), [subjects]);
  const net = totals.correct - totals.wrong / 3;
  const estimatedScore = Math.round(Math.max(100, Math.min(500, 100 + (net / 90) * 400)));
  const examNet = examSubjectsState.reduce((sum, subject) => sum + subject.correct - subject.wrong / 3, 0);
  const examScore = Math.round(Math.max(100, Math.min(500, 100 + (examNet / 90) * 400)));
  const examPercentile = Math.max(0.01, Math.min(99.99, Math.round((100 - (examScore - 100) / 4) * 100) / 100));

  const selectDuration = (value: number) => { setDuration(value); setSeconds(value * 60); setRunning(false); };
  const updateSubject = (index: number, key: "correct" | "wrong", value: number) => setSubjects((current) => current.map((subject, subjectIndex) => subjectIndex === index ? { ...subject, [key]: Math.max(0, Math.min(subject.max, value || 0)) } : subject));
  const updateExamSubject = (index: number, key: "correct" | "wrong", value: number) => setExamSubjectsState((current) => current.map((subject, subjectIndex) => subjectIndex === index ? { ...subject, [key]: Math.max(0, Math.min(subject.max, value || 0)) } : subject));
  const practiceQuestion = questionBank[practiceIndex % questionBank.length];

  return <div className="tools-overlay" role="dialog" aria-modal="true" aria-label="Çalışma araçları">
    <div className="tools-panel">
      <div className="tools-header"><div><span className="eyebrow">ÖĞRENCİ HAYATI LGS</span><h2>Çalışma araçları</h2><p>Odaklan, hedefini takip et, netini hesapla.</p></div><button className="tools-close" onClick={onClose} aria-label="Kapat"><X size={18} /></button></div>
      <div className="tools-tabs"><button className={tab === "pomodoro" ? "active" : ""} onClick={() => setTab("pomodoro")}><Clock3 size={15} /> Pomodoro</button><button className={tab === "calculator" ? "active" : ""} onClick={() => setTab("calculator")}><Target size={15} /> Net & puan</button><button className={tab === "exam" ? "active" : ""} onClick={() => setTab("exam")}><ClipboardList size={15} /> Deneme merkezi</button><button className={tab === "lab" ? "active" : ""} onClick={() => setTab("lab")}><FlaskConical size={15} /> Fen laboratuvarı</button><button className={tab === "tasks" ? "active" : ""} onClick={() => setTab("tasks")}><Check size={15} /> Günlük plan</button></div>
      {tab === "pomodoro" && <div className="tool-card pomodoro-tool"><span className="eyebrow">DERİN ODAK</span><div className="pomo-modes"><button className={duration === 25 ? "selected" : ""} onClick={() => selectDuration(25)}>25 dk ders</button><button className={duration === 45 ? "selected" : ""} onClick={() => selectDuration(45)}>45 dk etüt</button><button className={duration === 5 ? "selected" : ""} onClick={() => selectDuration(5)}>5 dk mola</button></div><strong className="pomo-clock">{formattedTime}</strong><div className="pomo-actions"><button onClick={() => setRunning((value) => !value)}>{running ? "Durdur" : "Başlat"}</button><button className="secondary" onClick={() => { setRunning(false); setSeconds(duration * 60); }}><RotateCcw size={14} /> Sıfırla</button></div><p>Oturum bitince odak istatistiklerine eklenir ve mola bildirimi gösterilir.</p></div>}
      {tab === "calculator" && <div className="tool-card"><div className="calculator-table"><div className="exam-optical-heading"><span>Ders</span><div><b>Doğru</b><b>Yanlış</b><b>Net</b></div></div>{subjects.map((subject, index) => <div className="calculator-row" key={subject.name}><span>{subject.name}<small>{subject.max} soru</small></span><input aria-label={`${subject.name} doğru`} type="number" min="0" max={subject.max} value={subject.correct} onChange={(event) => updateSubject(index, "correct", Number(event.target.value))} /><input aria-label={`${subject.name} yanlış`} type="number" min="0" max={subject.max} value={subject.wrong} onChange={(event) => updateSubject(index, "wrong", Number(event.target.value))} /><b>{(subject.correct - subject.wrong / 3).toFixed(2)} net</b></div>)}</div><div className="score-result"><span>Tahmini LGS puanı</span><strong>{estimatedScore}</strong><small>Toplam net: {net.toFixed(2)} / 90 · 3 yanlış 1 doğruyu götürür</small></div></div>}
      {tab === "exam" && <div className="tool-card"><div className="tools-header-inline"><div><span className="eyebrow">DENEME + OPTİK FORM</span><h3>Deneme merkezi</h3><p>50 sözel + 40 sayısal soru. Aşağıdaki pratik sorudan başlayabilir, ardından optik forma doğru ve yanlış sayılarını girebilirsin.</p></div><BookOpenCheck size={24} /></div><section className="exam-practice-card" aria-label="Deneme pratik sorusu"><div className="exam-practice-meta"><span>{practiceQuestion.subject} · {practiceQuestion.topic}</span><b>Pratik soru {practiceIndex + 1}</b></div><h4>{practiceQuestion.question}</h4><div className="exam-practice-options">{practiceQuestion.options.map((option) => <button type="button" key={option.id} className={practiceAnswer === option.id ? "selected" : ""} onClick={() => { setPracticeAnswer(option.id); setPracticeChecked(false); }}><b>{option.id}</b><span>{option.text}</span></button>)}</div><div className="exam-practice-actions"><button type="button" className="primary-action" disabled={!practiceAnswer} onClick={() => setPracticeChecked(true)}>Cevabı kontrol et</button><button type="button" className="secondary-action" onClick={() => { setPracticeIndex((value) => value + 1); setPracticeAnswer(null); setPracticeChecked(false); }}>Yeni pratik soru</button></div>{practiceChecked && <p className={practiceAnswer === practiceQuestion.answer ? "exam-practice-correct" : "exam-practice-wrong"}>{practiceAnswer === practiceQuestion.answer ? "Doğru cevap." : `Yanlış. Doğru cevap: ${practiceQuestion.answer}`} {practiceQuestion.explanation}</p>}</section><input className="exam-name-input" value={examName} onChange={(event) => setExamName(event.target.value)} aria-label="Deneme adı" placeholder="Denemeye bir ad ver" /><div className="exam-optical-heading"><strong>Optik form özeti</strong><span>Doğru ve yanlış sayılarını işleyerek neti hesapla.</span><div><b>Doğru</b><b>Yanlış</b><b>Net</b></div></div><div className="calculator-table">{examSubjectsState.map((subject, index) => <div className="calculator-row" key={subject.name}><span>{subject.name}<small>{subject.group} · {subject.max} soru</small></span><input aria-label={`${subject.name} doğru`} type="number" min="0" max={subject.max} value={subject.correct} onChange={(event) => updateExamSubject(index, "correct", Number(event.target.value))} /><input aria-label={`${subject.name} yanlış`} type="number" min="0" max={subject.max} value={subject.wrong} onChange={(event) => updateExamSubject(index, "wrong", Number(event.target.value))} /><b>{(subject.correct - subject.wrong / 3).toFixed(2)} net</b></div>)}</div><div className="score-result"><span>LGS tahmini puanı</span><strong>{examScore}</strong><small>{examNet.toFixed(2)} net · Tahmini yüzdelik dilim: %{examPercentile.toFixed(2)}</small></div><button className="primary-action" onClick={() => setSavedExams((current) => [{ name: examName.trim() || "Adsız deneme", score: examScore, percentile: examPercentile }, ...current].slice(0, 10))}><Trophy size={15} /> Denemeyi kaydet</button>{savedExams.length > 0 && <div className="exam-history"><b>Kaydedilen denemeler</b>{savedExams.map((exam, index) => <div key={`${exam.name}-${index}`}><span>{index + 1}. {exam.name}</span><strong>{exam.score} puan · %{exam.percentile.toFixed(2)}</strong></div>)}</div>}</div>}
      {tab === "lab" && <div className="tool-card"><span className="eyebrow">FEN LABORATUVARI</span><h3>Güvenli deney not defteri</h3><p>Deney adı, hipotez, değişkenler ve sonuçlarını sanal laboratuvar defterine yaz.</p><label style={{ display: "block", marginTop: "12px", fontWeight: 600 }}>Deney notların</label><textarea className="lab-notes" style={{ display: "block", width: "100%", minHeight: "200px", marginTop: "12px", marginBottom: "10px", boxSizing: "border-box" }} defaultValue={safeGetLocalStorage("lgskoc-lab-notes") || "Deney adı:\nHipotez:\nBağımsız değişken:\nBağımlı değişken:\nGözlem ve sonuç:"} onChange={(event) => safeSetLocalStorage("lgskoc-lab-notes", event.target.value)} aria-label="Fen laboratuvarı notları" /><small>Gerçek kimyasal veya elektrikli deneyleri yetişkin ve öğretmen gözetimi olmadan yapma.</small></div>}
      {tab === "tasks" && <div className="tool-card"><form className="task-form" onSubmit={(event) => { event.preventDefault(); if (!task.trim()) return; setTasks((current) => [...current, task.trim()]); setTask(""); }}><input value={task} onChange={(event) => setTask(event.target.value)} placeholder="Örn. 20 paragraf sorusu çöz" /><button>Ekle</button></form><ul className="task-list">{tasks.map((item, index) => <li key={`${item}-${index}`}><span>{item}</span><button onClick={() => setTasks((current) => current.filter((_, taskIndex) => taskIndex !== index))} aria-label="Görevi sil"><Check size={14} /></button></li>)}{tasks.length === 0 && <li className="empty-task">Bugünün planına ilk görevini ekle.</li>}</ul></div>}
    </div>
  </div>;
}
