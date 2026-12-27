import { useState } from "react";
import { Eraser, Map, PenLine, X } from "lucide-react";

type Tab = "board" | "map" | "history";

export default function StudyMapPanel({ initialTab = "board", onClose }: { initialTab?: Tab; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [notes, setNotes] = useState(() => localStorage.getItem("neh-whiteboard") ?? "");
  const save = (value: string) => { setNotes(value); localStorage.setItem("neh-whiteboard", value); };
  return <div className="mega-overlay"><section className="mega-panel study-map-panel" role="dialog" aria-modal="true" aria-label="Beyaz tahta ve haritalar">
    <header className="mega-header"><div><span className="eyebrow">DERSHANE / GÖRSEL ÇALIŞMA</span><h2>{tab === "board" ? "Beyaz tahta" : tab === "map" ? "Haritalar" : "Tarih haritaları"}</h2><p>Not al, bölgeleri karşılaştır ve tarih konularını kronolojik izle.</p></div><button className="tools-close" onClick={onClose} aria-label="Kapat"><X size={18} /></button></header>
    <nav className="tools-tabs" aria-label="Görsel çalışma sekmeleri"><button className={tab === "board" ? "active" : ""} onClick={() => setTab("board")}><PenLine size={15} /> Beyaz tahta</button><button className={tab === "map" ? "active" : ""} onClick={() => setTab("map")}><Map size={15} /> Haritalar</button><button className={tab === "history" ? "active" : ""} onClick={() => setTab("history")}><Map size={15} /> Tarih haritaları</button></nav>
    {tab === "board" && <div className="study-map-card"><div className="study-board-toolbar"><span>Serbest not alanı</span><button onClick={() => save("")}><Eraser size={14} /> Temizle</button></div><textarea value={notes} onChange={(event) => save(event.target.value)} placeholder="Formülü, kavram haritasını veya çözüm adımlarını buraya yaz…" aria-label="Beyaz tahta notları" /></div>}
    {tab === "map" && <div className="study-map-grid"><article><b>Türkiye bölgeleri</b><p>Marmara · Ege · Akdeniz · İç Anadolu · Karadeniz · Doğu Anadolu · Güneydoğu Anadolu</p><small>Harita çalışırken konum, iklim ve ekonomik faaliyetleri birlikte karşılaştır.</small></article><article><b>Harita okuma kontrolü</b><p>Başlık → yön → ölçek → lejant → yükselti</p><small>Önce haritanın ne anlattığını, sonra sembollerin anlamını bul.</small></article></div>}
    {tab === "history" && <div className="history-map-timeline"><div><b>1919</b><span>Millî Mücadele’nin başlaması</span></div><div><b>1920</b><span>TBMM’nin açılması</span></div><div><b>1922</b><span>Büyük Taarruz ve bağımsızlık yolunda zafer</span></div><div><b>1923</b><span>Cumhuriyet’in ilanı</span></div><p>Olayları harita üzerindeki bölge, amaç ve sonuç ilişkisiyle eşleştir.</p></div>}
  </section></div>;
}
