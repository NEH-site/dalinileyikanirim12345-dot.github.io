export const GAME_LIMIT_SECONDS = 300;

export type MiniGame = {
  id: string;
  title: string;
  description: string;
  kind: "math" | "sequence" | "word" | "reaction" | "choice" | "order" | "visual";
};

export const MINI_GAMES: MiniGame[] = [
  { id: "matrix", title: "Hızlı Zihin Matrisi", description: "Sayı örüntüsünü gör ve tamamla.", kind: "sequence" },
  { id: "word-chain", title: "Kelime Zinciri Sprint", description: "Son harften yeni bir kelime üret.", kind: "word" },
  { id: "target", title: "Refleks Hedef Avı", description: "Hedef belirdiğinde hızlıca dokun.", kind: "reaction" },
  { id: "stroop", title: "Renk-Kelime Çelişkisi", description: "Kelimeyi değil, yazı rengini seç.", kind: "choice" },
  { id: "memory", title: "Hafıza Kartları Eşleştirme", description: "Görünen diziyi kısa süreli belleğinde tut.", kind: "sequence" },
  { id: "sudoku", title: "60 Saniye Mini Sudoku", description: "Eksik hücreyi mantıkla bul.", kind: "choice" },
  { id: "arrows", title: "Yön ve Ok Refleksi", description: "Okun gösterdiği yönü seç.", kind: "choice" },
  { id: "number-order", title: "Sayı Sıralama Yarışı", description: "Sayıları küçükten büyüğe diz.", kind: "order" },
  { id: "difference", title: "Görsel Fark Avcısı", description: "Diğerlerinden farklı sembolü yakala.", kind: "visual" },
  { id: "rhythm", title: "Ritim ve Zamanlama Tuşu", description: "Kısa ritmi doğru anda yakala.", kind: "reaction" },
  { id: "tower", title: "Kule / Blok Dengeleme", description: "Denge aralığındaki doğru cevabı bul.", kind: "math" },
  { id: "maze", title: "Labirentten Çıkış", description: "Basit yön bulma dizisini tamamla.", kind: "choice" },
  { id: "logic-lock", title: "Hızlı Kasa / Mantık Kilidi", description: "İpuçlarından şifreyi çıkar.", kind: "sequence" },
  { id: "meteor", title: "Meteor / Engel Kaçış", description: "Güvenli şeridi hızlı seç.", kind: "choice" },
  { id: "letter-rain", title: "Harf Yağmuru Yakalama", description: "Gösterilen harfi yakala.", kind: "word" },
  { id: "sequence", title: "Dizi Tamamlama", description: "Örüntüdeki sonraki sayıyı bul.", kind: "sequence" },
  { id: "arithmetic", title: "Hızlı Toplama-Çıkarma Düellosu", description: "Kısa işlemi zihinden çöz.", kind: "math" },
  { id: "focus-circle", title: "Odak Çemberi", description: "Hedefte kal ve dikkati koru.", kind: "reaction" },
  { id: "dots", title: "Mini Nokta Birleştirme", description: "Sayıları doğru sırayla seç.", kind: "order" },
  { id: "riddle", title: "Günün Bilmecesi Turu", description: "Kısa bilmecenin cevabını bul.", kind: "choice" },
];

export function remainingGameSeconds(endsAt: number, now: number) {
  return Math.max(0, Math.ceil((endsAt - now) / 1000));
}

export function createGameExpiry(now: number) {
  return now + GAME_LIMIT_SECONDS * 1000;
}
