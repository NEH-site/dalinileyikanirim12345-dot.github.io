export type StoredBook = {
  id: string;
  content: string;
  source: string;
  savedAt: number;
  progress: number;
  fontSize: number;
  theme: "light" | "sepia" | "dark";
};

const DB_NAME = "neh-offline-library";
const DB_VERSION = 1;
const STORE_NAME = "books";
const MAX_BOOK_BYTES = 20 * 1024 * 1024;

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") return Promise.reject(new Error("Bu tarayıcı IndexedDB desteklemiyor."));
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Çevrimdışı kütüphane açılamadı."));
  });
}

async function withStore<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, mode);
    const request = action(tx.objectStore(STORE_NAME));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Kütüphane işlemi tamamlanamadı."));
    tx.onabort = () => reject(tx.error ?? new Error("Kütüphane işlemi iptal edildi."));
    tx.oncomplete = () => db.close();
  });
}

export async function listStoredBooks(): Promise<StoredBook[]> {
  return (await withStore<StoredBook[]>("readonly", (store) => store.getAll())) ?? [];
}

export async function getStoredBook(id: string): Promise<StoredBook | undefined> {
  return withStore<StoredBook | undefined>("readonly", (store) => store.get(id));
}

export async function saveBookText(id: string, content: string, source: string): Promise<void> {
  const size = new Blob([content]).size;
  if (!content.trim()) throw new Error("Kitap metni boş olamaz.");
  if (size > MAX_BOOK_BYTES) throw new Error("Metin 20 MB sınırını aşıyor.");
  const previous = await getStoredBook(id);
  await withStore<IDBValidKey>("readwrite", (store) => store.put({
    id,
    content,
    source: source.slice(0, 300),
    savedAt: Date.now(),
    progress: previous?.progress ?? 0,
    fontSize: previous?.fontSize ?? 18,
    theme: previous?.theme ?? "light",
  } satisfies StoredBook));
}

export async function updateStoredBook(id: string, update: Partial<Pick<StoredBook, "progress" | "fontSize" | "theme">>): Promise<void> {
  const book = await getStoredBook(id);
  if (!book) return;
  await withStore<IDBValidKey>("readwrite", (store) => store.put({ ...book, ...update }));
}

export async function removeStoredBook(id: string): Promise<void> {
  await withStore<undefined>("readwrite", (store) => store.delete(id));
}

export function validateTextSource(value: string): URL {
  const url = new URL(value);
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Yalnızca http/https kaynakları kullanılabilir.");
  return url;
}

export const BOOK_TEXT_MAX_BYTES = MAX_BOOK_BYTES;
