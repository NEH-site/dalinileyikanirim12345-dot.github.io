import { useEffect, useMemo, useRef, useState, type ChangeEvent, type UIEvent } from "react";
import { ArrowLeft, BookOpen, Download, ExternalLink, Minus, Moon, Plus, Search, Trash2, WifiOff } from "lucide-react";
import { BOOK_CATALOG, type BookRecord } from "../data/bookCatalog";
import { PUBLIC_STORY_CATALOG } from "../data/publicStories";
import { getStoredBook, listStoredBooks, removeStoredBook, saveBookText, updateStoredBook, type StoredBook, validateTextSource } from "../lib/offlineLibrary";
import { toast } from "sonner";

function paragraphs(text: string) {
  return text.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
}

export default function BookLibrary() {
  const [stored, setStored] = useState<StoredBook[]>([]);
  const [activeBook, setActiveBook] = useState<BookRecord | null>(null);
  const [reader, setReader] = useState<StoredBook | null>(null);
  const [query, setQuery] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [online, setOnline] = useState(() => typeof navigator === "undefined" || navigator.onLine);
  const readerContentRef = useRef<HTMLDivElement | null>(null);

  const refresh = async () => setStored(await listStoredBooks().catch(() => []));
  useEffect(() => { void refresh(); }, []);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);
  useEffect(() => {
    const node = readerContentRef.current;
    if (!node || !reader) return;
    node.scrollTop = reader.progress * Math.max(0, node.scrollHeight - node.clientHeight);
  }, [reader?.id, activeBook?.id]);

  const savedIds = useMemo(() => new Set(stored.map((book) => book.id)), [stored]);
  const catalog = useMemo(() => [...BOOK_CATALOG, ...PUBLIC_STORY_CATALOG], []);
  const results = useMemo(() => catalog.filter((book) => `${book.title} ${book.author}`.toLocaleLowerCase("tr-TR").includes(query.toLocaleLowerCase("tr-TR"))), [catalog, query]);
  const verifiedPublicBookCount = catalog.filter((book) => book.rights === "public-domain-us-verified").length;

  const openBook = async (book: BookRecord) => {
    const saved = await getStoredBook(book.id).catch(() => undefined);
    setActiveBook(book);
    setReader(saved ?? null);
    setSourceUrl("");
  };

  const cacheText = async (content: string, source: string) => {
    if (!activeBook) return;
    await saveBookText(activeBook.id, content, source);
    const fresh = await getStoredBook(activeBook.id);
    setReader(fresh ?? null);
    await refresh();
    toast.success("Kitap bu cihazda çevrimdışı okumaya hazır.");
  };

  const downloadFromUrl = async () => {
    if (!sourceUrl.trim()) return toast.info("Önce açıkça kullanmaya yetkili olduğun düz metin kaynağının HTTPS adresini gir.");
    setBusy(true);
    try {
      const url = validateTextSource(sourceUrl.trim());
      if (!online) throw new Error("İnternet yok. Önceden kaydedilen kitapları çevrimdışı açabilirsin.");
      const response = await fetch(url.href, { headers: { Accept: "text/plain,text/*;q=0.9" } });
      if (!response.ok) throw new Error(`Kaynak yanıt vermedi (${response.status}).`);
      const type = response.headers.get("content-type") ?? "";
      const contentLength = Number(response.headers.get("content-length") || 0);
      if (contentLength > 20 * 1024 * 1024) throw new Error("Dosya 20 MB sınırını aşıyor.");
      if (!/text\/plain/i.test(type) && !url.pathname.toLocaleLowerCase("en-US").endsWith(".txt")) throw new Error("Kaynak düz metin değil. .txt veya text/plain dosyası kullan.");
      const blob = await response.blob();
      if (blob.size > 20 * 1024 * 1024) throw new Error("Dosya 20 MB sınırını aşıyor.");
      const content = await blob.text();
      await cacheText(content, url.href);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Kitap indirilemedi.";
      toast.error(message.includes("Failed to fetch") ? "Kaynak bu siteden indirmeye izin vermiyor (CORS). Metni indirip aşağıdaki dosya seçimiyle içe aktar." : message);
    } finally { setBusy(false); }
  };

  const importText = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !activeBook) return;
    if (file.size > 20 * 1024 * 1024) return toast.error("Dosya 20 MB sınırını aşıyor.");
    if (!/\.txt$/i.test(file.name) && !file.type.startsWith("text/")) return toast.error("Şimdilik UTF-8 .txt dosyaları destekleniyor.");
    try { await cacheText(await file.text(), `Yerel dosya: ${file.name}`); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Dosya kaydedilemedi."); }
  };

  const openSaved = async (book: BookRecord) => {
    const saved = await getStoredBook(book.id);
    if (!saved) return;
    setActiveBook(book);
    setReader(saved);
    setSourceUrl("");
  };

  const onReaderScroll = (event: UIEvent<HTMLDivElement>) => {
    if (!reader || !activeBook) return;
    const node = event.currentTarget;
    const progress = node.scrollHeight <= node.clientHeight ? 0 : Math.floor(node.scrollTop / (node.scrollHeight - node.clientHeight) * 100) / 100;
    if (Math.abs(progress - reader.progress) < 0.01) return;
    setReader({ ...reader, progress });
    void updateStoredBook(activeBook.id, { progress });
  };

  const changeFont = (delta: number) => {
    if (!reader || !activeBook) return;
    const fontSize = Math.max(14, Math.min(30, reader.fontSize + delta));
    setReader({ ...reader, fontSize });
    void updateStoredBook(activeBook.id, { fontSize });
  };

  const changeTheme = (theme: StoredBook["theme"]) => {
    if (!reader || !activeBook) return;
    setReader({ ...reader, theme });
    void updateStoredBook(activeBook.id, { theme });
  };

  if (reader && activeBook) return <section className={`book-reader theme-${reader.theme}`} aria-label={`${activeBook.title} okuyucu`}>
    <header className="book-reader-head"><button type="button" className="book-back" onClick={() => { setReader(null); setActiveBook(null); void refresh(); }}><ArrowLeft size={16} /> Kütüphaneye dön</button><span className="offline-badge"><WifiOff size={13} /> ÇEVRİMDIŞI HAZIR</span></header>
    <div className="book-reader-toolbar"><div><h1>{activeBook.title}</h1><p>{activeBook.author} · cihazında saklanıyor</p></div><div className="reader-tools"><button type="button" onClick={() => changeFont(-1)} aria-label="Yazıyı küçült"><Minus size={15} /></button><span>{reader.fontSize}px</span><button type="button" onClick={() => changeFont(1)} aria-label="Yazıyı büyüt"><Plus size={15} /></button><button type="button" onClick={() => changeTheme(reader.theme === "dark" ? "light" : reader.theme === "sepia" ? "dark" : "sepia")} aria-label="Okuma temasını değiştir"><Moon size={15} /></button><button type="button" onClick={() => changeTheme("light")}>Açık</button><button type="button" onClick={() => changeTheme("sepia")}>Sepya</button><button type="button" onClick={() => changeTheme("dark")}>Koyu</button></div></div>
    <div className="book-reading-progress"><span style={{ width: `${Math.round(reader.progress * 100)}%` }} /></div>
    <article ref={readerContentRef} className="book-reader-content" onScroll={onReaderScroll} style={{ fontSize: `${reader.fontSize}px` }}>{paragraphs(reader.content).map((paragraph, index) => <p key={`${index}-${paragraph.slice(0, 16)}`}>{paragraph}</p>)}</article>
  </section>;

  if (activeBook) return <section className="library-page">
    <div className="library-page-head"><div><span className="section-kicker"><span /> HİKÂYE & KİTAP ALANI</span><h1>{activeBook.title}</h1><p>{activeBook.author}</p></div><button type="button" className="library-back" onClick={() => setActiveBook(null)}><ArrowLeft size={15} /> Kataloğa dön</button></div>
    <div className="book-import-card"><BookOpen size={22} /><div><h2>Çevrimdışı okuma</h2><p>Yalnızca kullanmaya ve saklamaya yetkili olduğun bir metni indir. Bazı kaynaklar tarayıcıdan doğrudan indirmeyi engelleyebilir; o durumda .txt dosyasını indirip içe aktar.</p><label className="book-source-label">Açık düz metin kaynak adresi<input type="url" value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} placeholder="https://.../kitap.txt" /></label><div className="book-import-actions"><button type="button" className="book-primary" onClick={() => void downloadFromUrl()} disabled={busy || !online}><Download size={15} />{busy ? "İndiriliyor…" : "İnternetten indir ve kaydet"}</button><label className="book-secondary"><input type="file" accept=".txt,text/plain" onChange={(event) => void importText(event)} /> .txt dosyasını içe aktar</label><a href={activeBook.sourceUrl ?? `https://www.gutenberg.org/ebooks/search/?query=${encodeURIComponent(activeBook.sourceSearch)}`} target="_blank" rel="noreferrer noopener"><ExternalLink size={14} /> {activeBook.sourceUrl ? "Resmî eser sayfası" : "Kaynak ara"}</a></div><small>IndexedDB üzerinde saklanır · en fazla 20 MB · kaynak dosya haklarını ve çeviri lisansını kontrol et.</small></div></div>
  </section>;

  return <section className="library-page">
    <div className="library-page-head"><div><span className="section-kicker"><span /> HİKÂYE & KİTAP ALANI</span><h1>Okuma molası, çalışma ritmini desteklesin.</h1><p>{PUBLIC_STORY_CATALOG.length} ücretsiz hikâye ve {BOOK_CATALOG.filter((book) => book.kind === "book").length} yeni ücretsiz kitap eklendi. Katalogda {catalog.length} eser var; {verifiedPublicBookCount} tanesi doğrulanmış Project Gutenberg eser sayfasına bağlanır.</p></div><div className="library-count"><BookOpen size={18} /> {stored.length} çevrimdışı kitap</div></div>
    <div className="library-notice">100 hikâye ve 10 yeni kitap Project Gutenberg’de ücretsizdir; kaynak sayfalarında ABD’de kamu malı eser olarak işaretlenmiştir. Yalnızca orijinal İngilizce eser sayfalarına bağlantı verilir; metin veya çeviri kopyalanmaz. Başka ülkelerdeki telif koşullarını kontrol et.</div>
    <label className="library-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Hikâye, kitap veya yazar ara" /></label>
    <div className="library-grid">{results.map((book) => <article className="library-book-card" key={book.id}>
      <div className="library-book-icon"><BookOpen size={20} /></div>
      <div className="library-book-copy">
        <span className="library-rights">{book.kind === "story" ? "HİKÂYE · " : "KİTAP · "}{book.rights === "public-domain-us-verified" ? "PROJECT GUTENBERG · ABD’DE KAMU MALI" : book.rights === "public-domain-candidate" ? "ESER KAMU MALI OLABİLİR · ÇEVİRİYİ KONTROL ET" : "METİN LİSANSI KONTROLÜ GEREKİYOR"}</span>
        <h2>{book.title}</h2>
        <p>{book.author}{book.language === "en" ? " · İngilizce orijinal" : ""}</p>
        {book.sourceUrl && <a className="library-card-source" href={book.sourceUrl} target="_blank" rel="noreferrer noopener">Resmî eser sayfasında oku <ExternalLink size={12} /></a>}
      </div>
      {savedIds.has(book.id) ? <button type="button" className="library-open" onClick={() => void openSaved(book)}><BookOpen size={15} /> Oku</button> : <button type="button" className="library-open" onClick={() => void openBook(book)}><Download size={15} /> Metin ekle</button>}
    </article>)}</div>
    {results.length === 0 && <div className="library-empty">Bu aramayla eşleşen kitap bulunamadı.</div>}
  </section>;
}
