# Öğrenci Hayatı — Ders Çalışma Merkezi (GitHub Pages sürümü)

Bu klasör, **Öğrenci Hayatı** platformunun GitHub Pages üzerinde derleme gerektirmeden çalışan statik sürümüdür.
Yayın adresi: **https://neh-site.github.io/dalinileyikanirim12345-dot.github.io/**

## Ne içeriyor?

| Dosya | Açıklama |
|---|---|
| `index.html` | Uygulamanın tamamı: Bugün, Odak & Koç, Soru Motoru, Öğretmen AI, Topluluk, Rütbeler & Giriş, Modlama & Yetki, Oyun Alanı, Kurallar |
| `chat.html` | Tam ekran öğretmen sohbeti (30 sn bellek, canlı senkron) |
| `404.html` | GitHub Pages için yönlendirme kopyası (`index.html` ile aynıdır) |
| `css/app.css` | Tasarım sistemi (koyu tema, mavi→yeşil marka gradyanı) |
| `js/core.js` | Durum, localStorage, puan/kredi ekonomisi, rütbeler, modal, toast |
| `js/routines.js` | Günlük rutinler, 15 dk odak sayacı, 4 koçluk modu |
| `js/questions.js` | 8. sınıf sınırsız soru motoru (6 ders × 3 zorluk) |
| `js/knowledge.js` | Öğretmen bilgi tabanı (8. sınıf konuları, kural tabanlı) |
| `js/firebase-config.js` | Firebase proje yapılandırması (`hersey-dahil-ba45c`) |
| `js/firebase.js` | Firebase Auth + Firestore katmanı (Google / e-posta bağlantısı, `users/{uid}` eşitleme, şikâyet kaydı) |
| `js/chatroom.js` | Sohbet motoru: 30 sn bellek + sekmeler arası senkron |
| `js/ai.js` | Açılış ekranı, Hafif AI indirme, AI listesi, tam ekran sohbet |
| `js/social.js` | Duyuru, alanlar, canlı ders, arkadaşlar, dershane, sunumlar |
| `js/ranks.js` | Rütbe kılavuzu, yetkili giriş akışı, şikâyet (R) sistemi |
| `js/modpanel.js` | Modlama ve yetki paneli, izole mod testi |
| `js/games.js` | 20 mini oyun + 300 saniyelik oturum motoru |
| `firestore.rules` | Firebase Firestore güvenlik kuralları |
| `KULLANIM-KILAVUZU.md` | Yazılım bilmeyen biri için sistemin anlatımı |

## Yerel deneme

```bash
cd site
python3 -m http.server 8000
# tarayıcı: http://localhost:8000
```

Dosyayı çift tıklayıp `file://` ile açmak da çoğu ekranı çalıştırır; ancak `firestore.rules`
görüntüleme (`fetch`) ve bazı tarayıcı izinleri (mikrofon/kamera) yalnızca `http(s)` üzerinde çalışır.

## GitHub Pages'e yayınlama (2 yol)

### Yol A — Hızlı (gh-pages dalına yükleme)
1. GitHub'da `NEH-site/dalinileyikanirim12345-dot.github.io` deposunu aç.
2. Sağ üstteki dal listesinden **gh-pages** dalına geç.
3. **Add file → Upload files** ile bu klasörün içindekileri (index.html, 404.html, chat.html, css, js, img, firestore.rules) sürükle-bırak.
4. Commit mesajı yaz → **Commit changes**. 1–2 dakika içinde site yayında olur.
5. **Önemli:** `main` dalına yapılan her push, `Deploy GitHub Pages` iş akışını çalıştırır ve gh-pages'i
   eski React derlemesiyle yeniden yazar. Kalıcı olması için Yol B'yi kullan ya da Actions sekmesinden
   `Deploy GitHub Pages` iş akışını devre dışı bırak.

### Yol B — Kalıcı (main dalında `site/` klasörü + yeni iş akışı)
1. `main` dalında depo köküne `site` adlı klasör oluşturup bu klasörün içeriğini yükle.
2. `.github/workflows/deploy-pages.yml` dosyasını bu paketteki `deploy-pages.yml` ile değiştir
   (artık `pnpm build` yapmaz; doğrudan `site/` klasörünü gh-pages'e yayınlar).
3. Settings → Pages → Source: **Deploy from a branch → gh-pages / (root)** olarak kalsın.
4. `main`'e push sonrası Actions → Deploy GitHub Pages çalışır ve site yayınlanır.

## Firebase (eklendi — Auth + Firestore)

Firebase projesi (`hersey-dahil-ba45c`) siteye bağlandı:

- `js/firebase-config.js` → yapılandırma (bu değerler tarayıcıya açık kimliklerdir, gizli değildir).
- `js/firebase.js` → modül olarak yüklenir; SDK **11.10.0** gstatic CDN'den gelir. İnternet yoksa
  uygulama sessizce `localStorage` ile çalışmaya devam eder (site çökmez).
- **Rütbeler & Giriş → “Bulut Hesabı (Firebase)”** kartından **Google ile Giriş Yap** ya da
  **e-posta bağlantısı** (şifresiz) ile girilir. Sol menünün altında `Bulut: …` durumu görünür.
- Giriş yapılınca `users/{uid}` belgesi oluşturulur/eşitlenir: puan, kredi, günlük kredi, gün,
  günlük çalışma saniyesi, günlük oyun saniyesi (en fazla 1800 = 6 oturum × 300 sn) ve ad.
  **Rütbe ve ceza buluttan gelir, kullanıcı değiştiremez.** Eşitleme, kural sınırlarına uymak için
  parça parça yazılır (tek yazımda +25 puan, +1 kredi).
- Şikâyet (kırmızı R) gönderilince aynı kayıt oturum açıksa `complaints` koleksiyonuna da yazılır.

### Firebase Console'da yapılacaklar (bir kez)
1. Firebase Console → `hersey-dahil-ba45c` → **Firestore Database → Rules** → `firestore.rules`
   içeriğini yapıştır (ya da `firebase deploy --only firestore:rules`).
2. **Authentication → Sign-in method**: Google'ı aç; Email/Password altında
   “Email link (passwordless sign-in)” seçeneğini aç.
3. **Authentication → Settings → Authorized domains**: `neh-site.github.io` ekle
   (yoksa Google girişi `auth/unauthorized-domain` hatası verir).

### Kuralların garantileri
4. Kurallar şunları garanti eder:
   - kullanıcı kendi `role`, `bannedUntil`, `points` alanını serbestçe değiştiremez;
   - tek yazımda en fazla +25 puan, +1 kredi; günde en fazla 6 kredi, toplam en fazla 10 kredi;
   - `gameSecondsToday` ve `gameSessions.seconds` **300 saniyeyi geçemez**;
   - `dershane` odasında iki mesaj arası **en az 5 saniye**; diğer odalarda 2 saniye;
   - rütbe dağıtımı yalnızca Yüksek Yetki/Admin; `yuksekYetki` yalnızca Yüksek Yetki tarafından verilir;
   - diğer tüm yollar varsayılan olarak kapalıdır.

## Yerel (statik) sürümün dürüst sınırları

- Tüm veriler **yalnızca bu tarayıcıda** (`localStorage`) tutulur; başka cihazla paylaşılmaz.
- Sohbet, duyuru, canlı ders odası: bu sürümde mesajlar cihaz içinde; canlı ders mikrofon/kamera/ekran
  paylaşımı gerçek tarayıcı iznine bağlıdır ama karşı tarafa iletilmez (sunucu yok).
- “Hafif AI (Mini-Algoritma Lite)” indirmesi **simülasyondur** (14 MB, % ve kalan süre gösterilir);
  sohbet yanıtları `js/knowledge.js` içindeki kural tabanlı bilgi tabanından gelir. Gerçek bir dil
  modeli (LLM) değildir; yanıtlar 30 saniye bellekte kalır ve sonra silinir.
- Yetkili Girişi demo kodu: `NEH-YETKI` (yalnızca paneli denemek içindir; gerçek kimlik doğrulaması
  Firebase Authentication ile yapılmalıdır).
- EXE Paketleri (900 MB+) listesi yalnızca bilgi amaçlıdır; bu sürümde indirme yapılmaz.

## Lisans ve içerik

Soru motoru ve bilgi tabanı 8. sınıf MEB müfredatına göre hazırlanmış özgün içeriktir.
Logo ve ikonlar projenin kendi varlıklarıdır.


## Sesli / Görüntülü Odalar ve Liderlik Tablosu

- **Topluluk → Sesli & Görüntülü Odalar** (`js/media-rooms.js`)
  - **Arkadaş Odaları**: özel oda, davet kodu, ses + kamera.
  - **Toplum Sesli Toplu Sohbet**: herkese açık, sesli (kamera yok).
  - Oda açma rütbeleri: arkadaş odası → herkes; toplum sesli oda → en az **Sıradan Öğrenci (100 puan)** ya da öğretmen/yetkili; **Görüntülü Dershane** → öğretmen, idare, yetkili, admin.
  - Oda içinde: 🎤 mikrofon, 📷 kamera, 🖥️ ekran paylaşımı (dershane), ✋ el kaldır, **Ayrıl** (seni çıkarır, mikrofon/kamerayı kapatır), **Bitir** (odanın kurucusu ya da yetkili odayı herkes için kapatır), katılımcı listesi ve her katılımcı için kırmızı **R** (şikâyet).
- Ses/görüntü **WebRTC** ile tarayıcılar arasında doğrudan akar (STUN: Google STUN). Sinyal aynı cihazdaki pencerelerde `BroadcastChannel`, giriş yapılmışsa Firestore `rooms/{roomId}/signal` üzerinden taşınır. **TURN sunucusu yoktur**: okul ağı gibi sıkı güvenlik duvarı olan ağlarda ses/görüntü kurulamayabilir.
- **Rütbeler & Giriş → Liderlik Tablosu** (`js/leaderboard.js`): giriş varsa Firestore `users` koleksiyonundan ilk 25; giriş yoksa bu cihazdaki puan + örnek sınıf listesi.
