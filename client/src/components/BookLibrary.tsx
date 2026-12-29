import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { ArrowLeft, BookOpen, ChevronLeft, ChevronRight, Download, ExternalLink, Minus, Moon, Plus, Search, WifiOff } from "lucide-react";
import { BOOK_CATALOG, type BookRecord } from "../data/bookCatalog";
import { PUBLIC_STORY_CATALOG } from "../data/publicStories";
import { getStoredBook, listStoredBooks, saveBookText, updateStoredBook, type StoredBook, validateTextSource } from "../lib/offlineLibrary";
import { toast } from "sonner";
import { getLocalAiState, translateToTurkish } from "../lib/localAi";

function paragraphs(text: string) {
  return text.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
}

function textSourceUrl(book: BookRecord) {
  const match = book.sourceUrl?.match(/\/ebooks\/(\d+)(?:[/?#]|$)/);
  if (!match) return "";
  return book.kind === "story" ? `./stories/${match[1]}.txt` : `./books/${match[1]}.txt`;
}

function bookPages(text: string) {
  const pages: string[] = [];
  let current = "";
  for (const part of paragraphs(text)) {
    if (current && current.length + part.length > 2200) {
      pages.push(current);
      current = "";
    }
    current += `${current ? "\n\n" : ""}${part}`;
  }
  if (current) pages.push(current);
  return pages.length ? pages : [text];
}

export default function BookLibrary() {
  const [stored, setStored] = useState<StoredBook[]>([]);
  const [activeBook, setActiveBook] = useState<BookRecord | null>(null);
  const [reader, setReader] = useState<StoredBook | null>(null);
  const [query, setQuery] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [online, setOnline] = useState(() => typeof navigator === "undefined" || navigator.onLine);
  const [readerPage, setReaderPage] = useState(0);
  const [pageDirection, setPageDirection] = useState<"next" | "previous">("next");
  const [translatedPages, setTranslatedPages] = useState<Record<number, string>>({});
  const [showTurkish, setShowTurkish] = useState(false);
  const [translating, setTranslating] = useState(false);

  const refresh = async () => setStored(await listStoredBooks().catch(() => []));
  useEffect(() => { void refresh(); }, []);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);

  const savedIds = useMemo(() => new Set(stored.map((book) => book.id)), [stored]);
  const catalog = useMemo(() => [...BOOK_CATALOG, ...PUBLIC_STORY_CATALOG], []);
  const results = useMemo(() => catalog.filter((book) => `${book.title} ${book.author}`.toLocaleLowerCase("tr-TR").includes(query.toLocaleLowerCase("tr-TR"))), [catalog, query]);
  const verifiedPublicBookCount = catalog.filter((book) => book.rights === "public-domain-us-verified").length;
  const pages = useMemo(() => bookPages(reader?.content ?? ""), [reader?.content]);

  useEffect(() => {
    setReaderPage(reader ? Math.min(pages.length - 1, Math.round(reader.progress * Math.max(0, pages.length - 1))) : 0);
  }, [reader?.id, pages.length]);

  const openBook = async (book: BookRecord) => {
    const saved = await getStoredBook(book.id).catch(() => undefined);
    setActiveBook(book);
    setReader(saved ?? null);
    setSourceUrl("");
    setLoadError(false);
    setReaderPage(0);
    setTranslatedPages({}); setShowTurkish(false); setTranslating(false);
  };

  const cacheText = async (content: string, source: string) => {
    if (!activeBook) return;
    setLoadError(false);
    await saveBookText(activeBook.id, content, source);
    const fresh = await getStoredBook(activeBook.id);
    setReader(fresh ?? null);
    await refresh();
    toast.success("Metin cihazında çevrimdışı okumaya hazır.");
  };

  const downloadPublicText = async () => {
    if (!activeBook?.sourceUrl) return;
    setBusy(true);
    try {
      const url = textSourceUrl(activeBook);
      if (!url) throw new Error("Bu eser için doğrulanmış düz metin kaynağı bulunamadı.");
      if (!online && activeBook.kind !== "story") throw new Error("İnternet yok. Önceden kaydedilen metinleri çevrimdışı açabilirsin.");
      const response = await fetch(url, { headers: { Accept: "text/plain" } });
      if (!response.ok) throw new Error(`Kamu malı metin kaynağı yanıt vermedi (${response.status}).`);
      await cacheText(await response.text(), url);
    } catch (error) {
      setLoadError(true);
      const message = error instanceof Error ? error.message : "Kamu malı metin indirilemedi.";
      toast.error(message.toLowerCase().includes("failed to fetch") || message.toLowerCase().includes("networkerror")
        ? "Metin şu anda alınamadı. İnternet bağlantını kontrol edip Tekrar dene düğmesine bas."
        : message);
    } finally { setBusy(false); }
  };

  useEffect(() => {
    if (activeBook?.rights === "public-domain-us-verified" && activeBook.sourceUrl && !reader) void downloadPublicText();
    // Doğrulanmış eserlerde kart tıklaması doğrudan yerel okuyucuyu hazırlar.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBook?.id]);

  const downloadFromUrl = async () => {
    if (!sourceUrl.trim()) return toast.info("Önce açıkça kullanmaya yetkili olduğun düz metin kaynağının HTTPS adresini gir.");
    setBusy(true);
    try {
      const url = validateTextSource(sourceUrl.trim());
      if (!online) throw new Error("İnternet yok. Önceden kaydedilen kitapları çevrimdışı açabilirsin.");
      const response = await fetch(url.href, { headers: { Accept: "text/plain,text/*;q=0.9" } });
      if (!response.ok) throw new Error(`Kaynak yanıt vermedi (${response.status}).`);
      const type = response.headers.get("content-type") ?? "";
      if (!/text\/plain/i.test(type) && !url.pathname.toLocaleLowerCase("en-US").endsWith(".txt")) throw new Error("Kaynak düz metin değil. .txt veya text/plain dosyası kullan.");
      const blob = await response.blob();
      if (blob.size > 20 * 1024 * 1024) throw new Error("Dosya 20 MB sınırını aşıyor.");
      await cacheText(await blob.text(), url.href);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Kitap indirilemedi.";
      toast.error(message.includes("Failed to fetch") ? "Kaynak bu siteden indirmeye izin vermiyor. Metni indirip dosya seçimiyle içe aktar." : message);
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
    setLoadError(false);
    setReaderPage(0);
    setSourceUrl("");
    setTranslatedPages({}); setShowTurkish(false); setTranslating(false);
  };

  const goToPage = (page: number, direction: "next" | "previous") => {
    if (!reader || !activeBook || page < 0 || page >= pages.length) return;
    setPageDirection(direction);
    setReaderPage(page);
    const progress = pages.length <= 1 ? 0 : page / (pages.length - 1);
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

  const toggleTurkish = async () => {
    if (showTurkish) { setShowTurkish(false); return; }
    if (translatedPages[readerPage]) { setShowTurkish(true); return; }
    if (getLocalAiState().status !== "ready") {
      toast.error("Çeviri için önce cihaz içi AI modelini hazırla (SmolLM2 / Qwen3).");
      return;
    }
    setTranslating(true);
    try {
      const result = await translateToTurkish(pages[readerPage] ?? "");
      if (!result.trim()) throw new Error("Çeviri boş döndü.");
      setTranslatedPages((prev) => ({ ...prev, [readerPage]: result }));
      setShowTurkish(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Sayfa Türkçeye çevrilemedi.");
    } finally {
      setTranslating(false);
    }
  };

  if (reader && activeBook) return <section className={`book-reader theme-${reader.theme}`} aria-label={`${activeBook.title} okuyucu`}>
    <header className="book-reader-head"><button type="button" className="book-back" onClick={() => { setReader(null); setActiveBook(null); void refresh(); }}><ArrowLeft size={16} /> Kütüphaneye dön</button><span className="offline-badge"><WifiOff size={13} /> CİHAZDA HAZIR</span></header>
    <div className="book-reader-toolbar"><div><h1>{activeBook.title}</h1><p>{activeBook.author} · kaynak metin cihazında saklanıyor</p></div><div className="reader-tools"><button type="button" onClick={() => changeFont(-1)} aria-label="Yazıyı küçült"><Minus size={15} /></button><span>{reader.fontSize}px</span><button type="button" onClick={() => changeFont(1)} aria-label="Yazıyı büyüt"><Plus size={15} /></button><button type="button" onClick={() => changeTheme(reader.theme === "dark" ? "light" : reader.theme === "sepia" ? "dark" : "sepia")} aria-label="Okuma temasını değiştir"><Moon size={15} /></button><button type="button" onClick={() => changeTheme("light")}>Açık</button><button type="button" onClick={() => changeTheme("sepia")}>Sepya</button><button type="button" onClick={() => changeTheme("dark")}>Koyu</button><button type="button" onClick={toggleTurkish} disabled={translating}>{translating ? "Çevriliyor..." : showTurkish ? "Orijinal (EN)" : "Türkçeye çevir"}</button></div></div>
    <div className="book-reading-progress"><span style={{ width: `${Math.round(reader.progress * 100)}%` }} /></div>
    <div className="book-page-status">Sayfa {readerPage + 1} / {pages.length}</div>
    <article className={`book-reader-content page-turn-${pageDirection}`} style={{ fontSize: `${reader.fontSize}px` }}>{paragraphs((showTurkish && translatedPages[readerPage] ? translatedPages[readerPage] : (pages[readerPage] ?? ""))).map((paragraph, index) => <p key={`${index}-${paragraph.slice(0, 16)}`}>{paragraph}</p>)}</article>
    <nav className="book-page-nav" aria-label="Kitap sayfaları"><button type="button" onClick={() => goToPage(readerPage - 1, "previous")} disabled={readerPage === 0}><ChevronLeft size={17} /> Önceki sayfa</button><button type="button" onClick={() => goToPage(readerPage + 1, "next")} disabled={readerPage >= pages.length - 1}>Sonraki sayfa <ChevronRight size={17} /></button></nav>
    <div className="book-bibliography"><strong>Kaynakça ve kullanım notu</strong><p>{activeBook.author}. <em>{activeBook.title}</em>. Project Gutenberg eser sayfası. Kamu malı statüsü Project Gutenberg tarafından ABD hukuku açısından belirtilir; başka ülkelerde telif durumu farklı olabilir.</p><a href={activeBook.sourceUrl} target="_blank" rel="noreferrer noopener">Eser kaynak sayfası <ExternalLink size={12} /></a><a href="https://www.gutenberg.org/policy/terms_of_use.html" target="_blank" rel="noreferrer noopener">Project Gutenberg kullanım koşulları <ExternalLink size={12} /></a></div>
  </section>;

  if (activeBook) return <section className="library-page">
    <div className="library-page-head"><div><span className="section-kicker"><span /> HİKÂYE & KİTAP ALANI</span><h1>{activeBook.title}</h1><p>{activeBook.author}</p></div><button type="button" className="library-back" onClick={() => setActiveBook(null)}><ArrowLeft size={15} /> Kataloğa dön</button></div>
    <div className="book-import-card"><BookOpen size={22} /><div><h2>Kitap tasarımlı okuma alanı</h2><p>{activeBook.rights === "public-domain-us-verified" && activeBook.sourceUrl ? "Bu doğrulanmış kamu malı eserin metni cihazındaki yerel dosyadan alınır. Sonra önceki ve sonraki sayfa düğmeleriyle okuyabilirsin." : "Yalnızca kullanmaya ve saklamaya yetkili olduğun bir metni indir. Hak incelemesi gereken eserlerde metni kendin içe aktar."}</p><div className="book-import-actions">{activeBook.rights === "public-domain-us-verified" && activeBook.sourceUrl && <button type="button" className="book-primary" onClick={() => void downloadPublicText()} disabled={busy || (activeBook.kind !== "story" && !online)}><Download size={15} />{busy ? "Metin alınıyor…" : loadError ? "Tekrar dene" : "Ücretsiz metni getir ve oku"}</button>}<label className="book-secondary"><input type="file" accept=".txt,text/plain" onChange={(event) => void importText(event)} /> .txt dosyasını içe aktar</label><a href={activeBook.sourceUrl ?? `https://www.gutenberg.org/ebooks/search/?query=${encodeURIComponent(activeBook.sourceSearch)}`} target="_blank" rel="noreferrer noopener"><ExternalLink size={14} /> Kaynak sayfası</a></div><label className="book-source-label">Yetkili düz metin kaynağı<input type="url" value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} placeholder="https://.../kitap.txt" /></label><button type="button" className="book-primary" onClick={() => void downloadFromUrl()} disabled={busy || !online}><Download size={15} /> Kaynak URL’sinden getir</button><div className="book-bibliography"><strong>Kaynakça</strong><p>{activeBook.author}. <em>{activeBook.title}</em>. Project Gutenberg, ücretsiz eser sayfası. ABD kamu malı statüsü ve kullanım koşulları kaynak sayfasında belirtilmiştir.</p><a href="https://www.gutenberg.org/policy/terms_of_use.html" target="_blank" rel="noreferrer noopener">Kullanım koşullarını aç <ExternalLink size={12} /></a></div><small>Otomatik metin alma yalnızca doğrulanmış Project Gutenberg eserlerinde sunulur; metin cihazında IndexedDB ile saklanır.</small></div></div>
  </section>;

  return <section className="library-page">
    <div className="library-page-head"><div><span className="section-kicker"><span /> HİKÂYE & KİTAP ALANI</span><h1>Okuma molası, çalışma ritmini desteklesin.</h1><p>{PUBLIC_STORY_CATALOG.length} ücretsiz hikâye ve {BOOK_CATALOG.filter((book) => book.kind === "book").length} yeni ücretsiz kitap eklendi. Katalogda {catalog.length} eser var; {verifiedPublicBookCount} tanesi doğrulanmış Project Gutenberg eser sayfasına bağlanır.</p></div><div className="library-count"><BookOpen size={18} /> {stored.length} çevrimdışı kitap</div></div>
    <div className="library-notice">100 hikâye ve 10 yeni kitap Project Gutenberg’de ücretsizdir; kaynak sayfalarında ABD’de kamu malı eser olarak işaretlenmiştir. Doğrulanmış eserlerin metni İngilizce orijinaldir; karttaki Türkçe başlık yalnızca aramayı kolaylaştırır ve Türkçe çeviri değildir. Başka ülkelerdeki telif koşullarını kontrol et.</div>
    <label className="library-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Hikâye, kitap veya yazar ara" /></label>
    <div className="library-grid">{results.map((book) => <article className="library-book-card" key={book.id}><div className="library-book-icon"><BookOpen size={20} /></div><div className="library-book-copy"><span className="library-rights">{book.kind === "story" ? "HİKÂYE · " : "KİTAP · "}{book.rights === "public-domain-us-verified" ? "ÜCRETSİZ · OKUMAYA HAZIR" : book.rights === "public-domain-candidate" ? "ESER KAMU MALI OLABİLİR · KONTROL GEREKİR" : "METİN LİSANSI KONTROLÜ GEREKİYOR"}</span><h2>{book.title}</h2><p>{book.author}{book.rights === "public-domain-us-verified" ? " · İngilizce orijinal metin" : book.language === "en" ? " · İngilizce orijinal" : ""}</p>{book.sourceUrl && <a className="library-card-source" href={book.sourceUrl} target="_blank" rel="noreferrer noopener">Resmî eser sayfasında oku <ExternalLink size={12} /></a>}</div>{savedIds.has(book.id) || book.rights === "public-domain-us-verified" ? <button type="button" className="library-open" onClick={() => savedIds.has(book.id) ? void openSaved(book) : void openBook(book)}><BookOpen size={15} /> Oku</button> : <button type="button" className="library-open" onClick={() => void openBook(book)}><BookOpen size={15} /> Metin aktar</button>}</article>)}</div>
    {results.length === 0 && <div className="library-empty">Bu aramayla eşleşen kitap bulunamadı.</div>}
  </section>;
}
