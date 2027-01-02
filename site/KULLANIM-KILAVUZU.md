# ÖĞRENCİ HAYATI — KULLANIM KILAVUZU
*(Yazılım bilmeyen biri için tek sayfalık anlatım)*

---

## 1. KISA SİSTEM ÖZETİ (bir bakışta)

**Öğrenci Hayatı**, 8. sınıf öğrencilerinin **ders çalışmasını** düzenleyen bir çalışma merkezidir.
Adres: **https://neh-site.github.io/dalinileyikanirim12345-dot.github.io/**

Sitenin tek amacı ders çalıştırmaktır. Açtığında önce şu üç sorunun cevabını görürsün:

1. **Bugün ne çalışacağım?** → “Günlük rutinler” listesi
2. **Kaç soru çözeceğim?** → “Soru Motoru” ve bugünkü soru sayacı
3. **Günlük hedeflerim ne durumda?** → “Gün Halkası” (%0–%100 ilerleme), puan ve kredi

Site 9 ekrandan oluşur (sol menüde sırayla):

| # | Ekran | Ne işe yarar? |
|---|---|---|
| 1 | **Bugün** | Rutinler, ilerleme, günlük özet, son 7 gün |
| 2 | **Odak & Koç** | 15 dakikalık odak sayacı + 4 koçluk modu |
| 3 | **Soru Motoru** | 8. sınıf sınırsız soru üretir, ipucu/çözüm verir |
| 4 | **Öğretmen AI** | Öğretmen sohbeti, hafif AI durumu, ek AI listesi |
| 5 | **Topluluk** | Duyuru, sohbet alanları, canlı ders, arkadaşlar, sunumlar |
| 6 | **Rütbeler & Giriş** | Rütbe kılavuzu, yetkili giriş akışı, şikâyetler |
| 7 | **Modlama & Yetki** | Yalnızca yetkililere özel panel (öğrenciye kilitli) |
| 8 | **Oyun Alanı** | 20 mini oyun, en fazla 5 dakika, kredi karşılığı |
| 9 | **Kurallar & Güvenlik** | Tüm kuralların özeti + Firestore güvenlik kuralları |

Ders–oyun dengesi şöyle kurulur: **puan, kredi ve oyun molası ancak ders çalışarak kazanılır.**
Hiç ders çalışmadan sınırsız oyun, haksız puan veya haksız ödül yoktur.

---

## 2. SİTEYE GİRİNCE İLK 60 SANİYE (açılış ekranı)

1. **Açılış ekranı** logoyla açılır. “Mini-Algoritma Lite (14 MB)” hafif AI modeli otomatik inmeye başlar.
2. Ekranda **indirme yüzdesi** (%0–%100), **kaç MB indiği**, **kalan süre** görünür.
3. Düğmeler:
   - **Duraklat** → indirmeyi durdurur.
   - **Devam Et** → duran indirmeyi sürdürür.
   - **Yeniden Başlat** → indirmeyi baştan başlatır.
   - **Arayüze Geç** → indirmeyi beklemeden uygulamaya girer (indirme arka planda sürer).
4. İndirme bitince şu mesaj çıkar: **“Hafif AI Hazır — Öğretmen Moduna Geçiş”** ve uygulamaya geçilir.
5. İndirme bitene kadar sohbet **yerel algoritma** ile çalışır; bitince **öğretmen moduna** geçer.

Sonraki açılışlarda model zaten indirilmişse açılış ekranı kısa süre “Hafif AI Hazır” der ve kendiliğinden kapanır.

---

## 3. EKRAN EKRAN: NE VAR, HANGİ DÜĞME NE YAPAR?

### 3.1 Bugün (ana sayfa)

- **Gün Halkası**: günlük rutinlerin yüzdesi. %0 boş, %100 hepsi tamam.
- **Günlük rutinler** (başlangıçta 3 tanedir):
  - `20 Matematik Sorusu Çöz`
  - `15 Fen Yeni Nesil Soru`
  - `Günün Konu Tekrarını Yap`
- Bir rutine **tıklayınca** işaretlenir: üstü çizilir, kutu yeşil olur, ilerleme çubuğu artar,
  **+10 Çalışma Puanı** ve **+1 Oyun Mola Kredisi** kazanırsın. Tekrar tıklarsan işaret kalkar.
- **Yeni rutin ekle**: kutuya rutin adını yaz (ör. “10 İngilizce kelime tekrarı”) → **Ekle**.
- Kendi eklediğin rutinlerin sağında **✕** vardır → o rutini siler.
- **Rutinleri sıfırla** → onay penceresi çıkar; onaylarsan bugünkü işaretler kalkar (puan/kredi silinmez).
- **Bugünün özeti**: bugünkü puan, çözülen soru, doğru cevap, isabet oranı ve “sıradaki adım” önerisi.
- **Son 7 gün**: her günün puanını sütun grafiği olarak gösterir.
- Üst çubuktaki üç bilgi her ekranda görünür: **Çalışma Puanı**, **Oyun Molası Kredisi**, **rütbe rozetin**.

### 3.2 Odak & Koç

- **Odak sayacı 15:00**'dan geri sayar. **Başlat** ile başlar, **Duraklat** ile durur, **Vazgeç** ile sıfırlanır.
- Sayaç çalışırken **başka sekmeye geçersen** sayaç duraklar ve koç “derse dön” der.
- 15 dakika biterse: **+20 Çalışma Puanı** ve **+1 Oyun Mola Kredisi**. Yarıda bırakırsan puan yok.
- **Koçluk modları** (birini seçersin, seçili olan yeşil çerçeveli olur):
  - Motive Edici Koç — cesaretlendirir
  - Disiplinli Koç — kuralı hatırlatır, bahane kabul etmez
  - Planlayıcı Koç — günü sıraya koyar
  - LGS Sınav Koçu — sınav odaklı çalıştırır
- **Yeni koç mesajı** → koçtan yeni bir cümle gelir.

### 3.3 Soru Motoru (8. Sınıf)

- **Sınıf**: `8. Sınıf` aktif. `7. Sınıf — Yarın / Yakında` pasif (tıklanamaz).
- **Ders** (6): Matematik, Fen Bilimleri, Türkçe, T.C. İnkılap Tarihi, İngilizce, Din Kültürü.
- **Zorluk** (3): Temel, Orta, Yeni Nesil. Puanlar: Temel **+5**, Orta **+8**, Yeni Nesil **+12**.
- **Yeni Soru Üret** → o ders ve zorlukta yeni bir soru üretir. Aynı soru kolay kolay tekrar gelmez:
  son **200** soru kimliği hatırlanır (sayaç: “kimlik havuzu X/200”).
- Sorunun üstünde **üretim süresi (ms)** yazar (ör. “üretim 3 ms”).
- **Seçenekler**: A–D. Birine basınca:
  - doğruysa yeşil olur, **“✔ Doğru! +X Çalışma Puanı”** yazar;
  - yanlışsa kırmızı olur, doğru cevap yeşil gösterilir ve **çözüm mantığı** açılır.
- **İpucu İste** → yol gösteren bir ipucu verir; bu sorudan kazanılacak puan **yarıya iner**.
- **Çözüm Mantığını Gör** → adım adım çözümü açar (aynı şekilde puanı yarıya indirir).
- **Her 3 doğru cevap → +1 Oyun Mola Kredisi** (sayaç: “krediye kalan doğru 0/3, 1/3, 2/3”).
- **Sonraki Soru** → yeni soru getirir.
- Alt istatistikler: bugün doğru, bugün çözülen, genel isabet, kimlik havuzu, krediye kalan doğru.

### 3.4 Öğretmen AI

**Sol panel**
- **Hafif AI durumu**: model indi mi, inmemişse yüzde kaçta.
- **EXTRA GERÇEK ÇALIŞAN AI** listesi: kendi AI araçlarını listelersin.
  - Kutuya ad yaz, türü seç (**WEB / EXE / APK / ZIP**), **Ekle**.
  - Listede **Seçili / Seç** ile aracı etkinleştirir veya bırakırsın; **✕** ile silersin.
- **EXE Paketleri (900 MB+)** bölümü: masaüstü paketleri boyutlarıyla listelenir (bu sürümde indirme yoktur).

**Sohbet paneli**
- Kutuya sorunu yaz → **Gönder** (veya Enter).
- **Hızlı sorular**: EBOB–EKOK, Üslü ifadeler, Basit makineler, Kongreler, Mevsimler.
- Öğretmen yanıtının yanında **geri sayım** vardır: “bellekte 14 sn · sonra silinecek”.
  Sayım **30 saniyede** biter, yanıt silinir ve şu uyarı gelir:
  **“30 sn bellek süresi doldu, sohbet temizlendi.”**
- **Tam Ekran Sohbet** → sohbeti ayrı bir pencerede açar (`chat.html`). O pencerede yazdığın
  an buradaki sohbete, burada yazdığın an oraya yansır (canlı senkron). Pencereyi **Esc** ile kapatırsın.
- **chat.html** düğmesi aynı sohbeti yeni sekmede açar.

### 3.5 Topluluk (9 sekme)

| Sekme | Ne var? | Not |
|---|---|---|
| **Duyuru Alanı** | İdare/öğretmen/yetkili duyuruları; sabitlenenler 📌 | Öğrenci duyuru yazamaz |
| **Yazılı Alan** | Genel sohbet; her mesajın yanında kırmızı **R** | R = şikâyet |
| **Sesli Alan** | **Sesli alana katıl / ayrıl**, **Mikrofonu aç/kapat** | Tarayıcı izin ister |
| **Tartışma Alanı** | Konu başlıkları, **Konu aç**, konuya gir → **Yanıtla** | Ders hakkında tartışma |
| **Canlı Ders Odası** | **Derse katıl / Ayrıl**, **Mikrofon**, **Kamera**, **Ekran Paylaş**, **El Kaldır** | Kamera açıksa kendi görüntün görünür |
| **Tanıdıklarım / Arkadaşlar** | Uyarı: “Dikkat! Gerçekten tanıdıklarını EKLE!”, arkadaş ekle, **✕** çıkar, R butonları, **Arkadaş Sohbet Alanı** | Tanımadığını ekleme |
| **Sohbet Dershane** | **Yazılı Sohbet Dershane** (mesajlar arası **5 saniye** bekleme) + **Sesli ve Görüntülü Sohbet Dershane** | Erken yazarsan “X saniye daha bekle” uyarısı |
| **Ders Alanları** | İngilizce Alanı, Din Alanı, Tarih / İnkılap Tarihi / Sosyal Bilgiler Alanı | Her dersin kendi sohbeti |
| **Etkileşimli Sunumlar** | 4 sunum: Mevsimler, EBOB–EKOK, Kurtuluş Savaşı Kronolojisi, Simple Present Tense | Aşağıya bak |

**Etkileşimli sunum düğmeleri**: **Sunumu aç** → **← Geri**, **▶ Oynat / ⏸ Duraklat**, **İleri →**,
**🔇 Ses kapalı / 🔊 Ses açık** (slaytı Türkçe okur), **Sunumu kapat**.
Klavye: **←** geri, **→** ileri, **Boşluk** oynat/duraklat.

### 3.6 Rütbeler & Giriş

- **Rütbe kılavuzu**: bütün rütbeler rozeti ve açıklamasıyla gruplar hâlinde listelenir
  (Yönetim, Öğretmen branşları, Ciddi/yasaklama, Öğrenci rütbeleri, Veli, Botlar).
- **Yetkili Giriş Akışı** (7 adım, her adımda **Devam Et →**, geri dönmek için **← Geri**):
  1. **Öğrenci Hesabı Açın** — adını yaz
  2. **E-posta / Google ile Giriş** — e-posta yaz ya da “Google ile Giriş (demo)”
  3. **Şifre** — en az 6 karakter
  4. **İzin Şifresi** — **Tam Hesap İzin Şifresi** ve **SMS Şifresi** alanları.
     Uyarı: *İzin şifresinin onaylanması 3–5 gün sürebilir.*
  5. **SMS Kodu** — 6 hane (demo kod: `123456`)
  6. **Yüz Doğrulama** — “Yüz doğrulamayı başlat (demo)”
  7. **İstek Gönder** — özeti görürsün, gönderince hesabın etkinleşir
- **Yetkili Girişi (demo)**: rütbe seç + demo kodu `NEH-YETKI` yaz → **Rütbeyi uygula**.
  “Öğrenciye dön” ile tekrar öğrenci olursun. (Bu, paneli denemek içindir.)
- **Şikâyetlerim**: gönderdiğin şikâyetler, durumları (“İnceleniyor”) ve **R — Yeni şikâyet** düğmesi.

### 3.7 Modlama & Yetki (yalnızca yetkililer)

Öğrenci girerse kilit ekranı görür: “🔒 Bu alan yalnızca yetkililere özeldir.”
Yetkili (Yüksek Yetki, Yetkili, Admin, Admin Yardımcısı) girerse 3 sütun görür:

- **Sol — Öğrenciler**: 10 kişilik liste. Birine tıkla → orta sütunda seçilir.
- **Orta**:
  - **Kullanıcı At** → kullanıcıyı odadan atar
  - **1 gün yasakla / 1 hafta yasakla / Yasağı kaldır**
  - **Mods** → kurulu modlar, **Açık / Kapalı**
  - **Özel Duyuru** → başlık + metin → **Duyuruyu yayınla** (Topluluk → Duyuru Alanı’na düşer)
  - **Son işlemler** → son 8 işlem
- **Sağ**:
  - **Yetkilendirme** → rütbe seç → **Yetki Ver** (yalnızca Yüksek Yetki ve Admin)
  - **Bütün Yetkililer** ve **Birincil Yetkililer** listeleri
  - **Mod Shop** → mod kartlarında **Kur**
- **Mod Testi (izole)**: `.html` veya `.txt` dosyası seç → dosya **sandbox** içinde çalışır.
  İzole çerçeve dışarıya veri gönderemez, ana sayfaya erişemez. **Çalıştırmayı kapat** ile kapanır.
  Öğrenciler mod indiremez/yükleyemez.

### 3.8 Oyun Alanı

- Üstte **05:00** sayacı, **kredi bilgisi** ve **Oturumu Başlat (1 kredi)** düğmesi.
- 20 oyun kartı; birine basınca **1 kredi harcanır** ve oturum başlar. Kredi yoksa uyarı gelir.
- Oyun penceresinde: oyun adı, **kalan süre**, **skor**, oyun alanı, **Oyun Değiştir** (süre içinde başka oyuna geç),
  **Bitir**. **Esc** oturumu kapatır (kalan süre yanar).
- Süre bitince pencere kapanır, **“⏰ Süre doldu!”** penceresi çıkar ve **“Ders çalışmaya başla →”** düğmesi
  seni Soru Motoru’na götürür.
- 20 oyun: Hızlı Zihin Matrisi, Kelime Zinciri Sprint, Refleks Hedef Avı, Stroop, Hafıza Kartları,
  60 sn Mini Sudoku, Yön ve Ok Refleksi, Sayı Sıralama, Görsel Fark Avcısı, Ritim Tuşu, Kule Dengeleme,
  Labirent, Mantık Kilidi, Meteor Kaçış, Harf Yağmuru, Dizi Tamamlama, Toplama-Çıkarma Düellosu,
  Odak Çemberi, Nokta Birleştirme, Günün Bilmecesi.

### 3.9 Kurallar & Güvenlik

- 10 kural kartı (aşağıdaki 8. bölümle aynı) + `firestore.rules` kodunun tamamı.
- **Kopyala** → kuralları panoya kopyalar. **İndir** → dosyayı indirir.

---

## 4. PUAN VE KREDİ EKONOMİSİ

| Ne yaptın? | Çalışma Puanı | Oyun Mola Kredisi |
|---|---|---|
| Bir rutini tamamladın | **+10** | **+1** |
| Doğru soru (Temel / Orta / Yeni Nesil) | **+5 / +8 / +12** | her **3** doğruda **+1** |
| İpucu veya çözüm açtıysan doğru soru | yarım puan | (sayılır) |
| 15 dakikalık odak oturumu | **+20** | **+1** |
| Günlük kredi tavanı | — | günde en fazla **6** kredi kazanılır |
| Elde tutulabilecek kredi | — | en fazla **10** |
| Oyun oturumu | — | **−1 kredi**, en fazla **300 saniye** |

---

## 5. RÜTBELER

**Yönetim ve Temel**
- **Yüksek Yetki** — siyah dolu daire; en üst yönetici
- **Yetkili** — yeşil daire; modlama panelini kullanır
- **Misafir** — rozet “Mi”; giriş yapmamış ziyaretçi
- **İdare** — okul idaresi; duyuru yayınlar

**Öğretmen Branşları (mavi)**: Mavi daire (genel), **M** Matematik, **F** Fen, **D** Din,
**İ** İngilizce, **İNK.** İnkılap Tarihi, **Ş.Ç.** Sosyal Bilgiler, **T** Türkçe

**Ciddi ve Yasaklama Yetkisi (KIRMIZI)**: **Hâkim (H)**, **Admin (A)**, **Admin Yardımcısı (Y)**, **Güvenlik (G)**

**Öğrenci Rütbeleri** (Çalışma Puanı ile yükselir):
| Rütbe | Puan | Rozet |
|---|---|---|
| Yeni Başlayan | 0–99 | YB |
| Sıradan Öğrenci | 100–299 | SÖ |
| Yüksek Seviyeli Öğrenci | 300–599 | YS |
| Zeki Öğrenci | 600–999 | Z |
| Usta Öğrenci | 1000+ | U |
| Cezalı / Erişim Engelli Öğrenci | yasaklama süresi boyunca | CEZA |

**Veli Girişi** — rozet **V**; çalışma raporunu görür, sohbete yazamaz.

**Otomasyon Botları (turuncu)**: Banner Bot (kırmızı-fosfor turuncu ban çekici), Sansür Bot,
Selam Bot (el sallama), Güvenlik Bot (kural ihlali denetimi).

---

## 6. ŞİKÂYET (KIRMIZI R) KURALLARI

1. Her kullanıcının ve her mesajın yanında kırmızı **R** düğmesi vardır.
2. R’ye basınca pencere açılır: **Suçlu / Raporlanan Kişi**, **Sebep** (Küfür/hakaret, Tehdit veya zorbalık,
   Spam/reklam, Ders düzenini bozma, Uygunsuz içerik, Diğer), **Açıklama** → **Şikâyet Et**.
3. Pencere içinde ve Şikâyetlerim bölümünde şu uyarı yazar:
   **“Dikkat! Lüzumsuz yere şikâyet etmek 1 hafta ban sebebidir!”**
4. 24 saat içinde 5 şikâyet gönderirsen sistem seni 1 hafta yasaklar.

---

## 7. GÜVENLİK VE GÜNLÜK KULLANIM KURALLARI (özet)

1. Site **ders çalışma merkezidir**; oyun ve sohbet dersin önüne geçmez.
2. **Ders–oyun bağlantısı**: oyun kredisi ancak rutin, doğru soru ve odakla kazanılır.
3. **Oyun sınırı 5 dakika (300 sn)**: süre bitince oyun kapanır, derse yönlendirir.
4. **Yazılı Sohbet Dershane’de 5 saniye bekleme** vardır.
5. **AI belleği 30 saniye**: öğretmen yanıtları 30 sn sonra silinir, uyarı çıkar.
6. **Modlama yalnızca yetkililere**: Yüksek Yetkili, Yetkili, Admin (A), Admin Yardımcısı (Y).
7. **Şikâyet kuralı**: lüzumsuz şikâyet = 1 hafta ban.
8. **Arkadaş kuralı**: “Dikkat! Gerçekten tanıdıklarını EKLE!”
9. **Rütbe/puan/ceza kullanıcı tarafından değiştirilemez** (Firestore kuralları bunu engeller).
10. **Yetkili girişi**: izin şifresinin onayı 3–5 gün sürebilir.

---

## 8. FIREBASE GÜVENLİK KURALLARI NE YAPAR? (sade dille)

`firestore.rules` dosyası, veritabanına yazma yetkisini sınırlar:

- **Rütbe ve ceza kilitli**: Bir kullanıcı kendi belgesini güncellerken `role` (rütbe) ve `bannedUntil`
  (yasak süresi) alanlarını **değiştiremez**; denerse istek reddedilir.
- **Puan sınırlı**: tek yazımda **en fazla +25 puan**, **en fazla +1 kredi**; toplam kredi 10’u,
  günlük kredi 6’yı geçemez. Puan azaltılamaz.
- **Oyun süresi 300 saniye**: `gameSecondsToday` ve `gameSessions.seconds` alanları 300’ü aşamaz;
  oturum süresi yalnızca artabilir (geri alınamaz).
- **Sohbet bekleme süresi**: `dershane` odasında iki mesaj arası en az 5 saniye, diğer odalarda 2 saniye.
- **Yetki dağıtımı**: rütbe değişimi yalnızca Yüksek Yetki/Admin tarafından, puan ve krediye dokunmadan
  yapılabilir; `yuksekYetki` rütbesini yalnızca Yüksek Yetki verebilir.
- **Yasaklı kullanıcı**: yasak süresi boyunca mesaj yazamaz, oyun açamaz, şikâyet gönderemez.
- **Duyuru**: yalnızca öğretmen, idare, güvenlik ve yetkililer yayınlayabilir.
- **Varsayılan kapalı**: listede olmayan tüm yollar reddedilir.

Kuralları yüklemek için: Firebase Console → **Firestore Database → Rules** → yapıştır → **Publish**
(veya `firebase deploy --only firestore:rules`).

---

## 9. VERİLER NEREDE SAKLANIR?

- Rutinler, puan, kredi, sohbet, duyurular, arkadaşlar, oyun rekorları → **tarayıcının hafızası (localStorage)**.
- Giriş yapmazsan veriler **bu cihazda** kalır; başka bir bilgisayarda/telefonda görünmez.
- Tarayıcı verilerini temizlersen ilerleme sıfırlanır.
- **Bulut Hesabı (Firebase)** ile giriş yaparsan puan, kredi, günlük süre ve rütben `users/{uid}` belgesine
  eşitlenir (bkz. bölüm 12).

---

## 10. BU SÜRÜMÜN DÜRÜST SINIRLARI

- **Hafif AI** bir simülasyondur: 14 MB indirme, yüzde ve süre gösterilir; sohbet yanıtları
  `js/knowledge.js` içindeki **kural tabanlı bilgi tabanından** gelir (gerçek dil modeli değildir).
- **Sohbet ve canlı ders** bu sürümde cihaz içinde çalışır; karşı tarafa ses/görüntü iletilmez.
  Mikrofon/kamera/ekran paylaşımı gerçek tarayıcı iznine bağlıdır.
- **Yetkili Girişi** demo kodludur (`NEH-YETKI`); gerçek kimlik doğrulama Firebase ile yapılır.
- **EXE Paketleri (900 MB+)** listesi bilgi amaçlıdır; indirme yapılmaz.

---

## 11. SIK SORULANLAR

**Oyun açamıyorum, neden?** Oyun Mola Kredin yoktur. Bir rutin tamamla, 3 doğru soru çöz veya
15 dakikalık odak oturumu yap → kredi kazan.

**Kredi kazandım ama puan gelmedi?** Günlük kredi tavanı 6’dır; tavandan sonra kredi gelmez,
puan gelmeye devam eder. Kredi çantan doluysa (10) da yeni kredi eklenmez.

**Öğretmen yanıtı kayboldu.** 30 saniye dolduğu için silinmiştir. Lütfen yeni soru sor.

**Modlama panelini göremiyorum.** Öğrenci rütbesindesin. Rütbeler & Giriş → Yetkili Girişi (demo) →
`yetkili` veya `admin` seç, kodu `NEH-YETKI` yaz.

**Sohbet Dershane’ye yazamıyorum.** Son mesajından 5 saniye geçmesini bekle; ekranda kalan saniye yazar.

**İlerlememi başka cihazda göremiyorum.** Giriş yapmadıysan veriler yalnızca kullandığın cihazda saklanır.
“Rütbeler & Giriş → Bulut Hesabı (Firebase)” bölümünden Google ile giriş yaparsan puanın ve kredin hesabına eşitlenir.

---

## 12. BULUT HESABI (FIREBASE)

**Nerede?** Sol menü → **Rütbeler & Giriş** ekranının en altındaki **“Bulut Hesabı (Firebase)”** kartı.

**Kartta ne var?**
- **Google ile Giriş Yap** → Google hesabınla giriş yapar (tarayıcı bir pencere açar).
- **E-posta kutusu + “E-posta Bağlantısı Gönder”** → yazdığın adrese şifresiz giriş bağlantısı yollar;
  e-postandaki bağlantıya tıklayınca giriş yapılmış olur.
- Giriş yapınca kart şunu gösterir: **“Giriş yapıldı: adın · e-postan”**, **“Son eşitleme: saat”**,
  **“Şimdi eşitle”** ve **“Çıkış yap”** düğmeleri.

**Ne eşitlenir?** Puan, kredi, günlük kredi hakkı, gün, günlük çalışma süresi, günlük oyun süresi (en fazla
1800 saniye = 6 oturum) ve adın. **Rütbe ve ceza buluttan gelir; kullanıcı bunları değiştiremez.**

**Şikâyet:** Kırmızı R ile gönderdiğin şikâyet, giriş yaptıysan `complaints` koleksiyonuna da yazılır.

**Giriş yapmazsam?** Hiçbir şey değişmez; site eskisi gibi bu cihazda çalışır.

**Çalışmazsa:** Kartta kırmızı bir uyarı çıkar. En sık nedeni: Firebase Console → Authentication →
Settings → **Authorized domains** listesinde `neh-site.github.io` olmamasıdır (Google girişi için şart).


---

## 13. SESLİ / GÖRÜNTÜLÜ ODALAR, GÖRÜNTÜLÜ DERSHANE VE LİDERLİK TABLOSU

**Arkadaş odası (sesli + görüntülü):** Topluluk → **Sesli & Görüntülü Odalar** → “Arkadaş odası aç”.
Oda açılınca 5 harfli bir **davet kodu** oluşur; arkadaşın “Davet kodu” kutusuna yazıp **Kodla katıl** der.
Oda en fazla 4 kişiliktir ve özeldir.

**Toplum sesli toplu sohbet:** aynı sekmedeki “Toplum Sesli Toplu Sohbet” bölümü; herkese açıktır,
kamera yoktur, sesli konuşulur. Oda açmak için en az **Sıradan Öğrenci (100 puan)** gerekir.

**Görüntülü Dershane:** Topluluk → **Görüntülü Dershane**. Öğretmen (branş), idare, yetkili ve admin
dershane açar; öğrenciler **Katıl** der. Öğretmen **🖥️ Ekran paylaş** ile ekranını gösterebilir; öğrenciler
**✋ El kaldır** ile söz ister. Herkes birbirinin kamerasını görür.

**Odadayken düğmeler:** 🎤 Mikrofon · 📷 Kamera · 🖥️ Ekran (öğretmen) · ✋ El kaldır ·
**Ayrıl** (seni çıkarır, mikrofon/kamerayı kapatır) · **⛔ Bitir** (yalnızca odayı kuran ya da yetkili;
odayı herkes için kapatır). Katılımcıların yanındaki kırmızı **R** ile şikâyet edebilirsin.

**Kamera/mikrofon izni:** tarayıcı ilk seferde izin sorar. İzin vermezsen oda **izleyici** modunda açılır;
katılımcıları görürsün, senin sesin/kameran gitmez.

**Başka cihazla bağlanmak:** iki tarafın da “Rütbeler & Giriş → Bulut Hesabı (Firebase)” ile giriş yapması
gerekir. Giriş yoksa yalnızca aynı cihazdaki pencereler birbirini görür. Okul ağı gibi güvenlik duvarı olan
ağlarda ses kurulamayabilir; bu durumda katılımcı listesi ve el kaldırma çalışır.

**Liderlik Tablosu:** Rütbeler & Giriş ekranında, rütbe kılavuzunun hemen altındadır. Sıralama **Çalışma
Puanı**’na göre yapılır; oyun skoru tabloyu etkilemez. Giriş yapıldıysa buluttaki ilk 25, yapılmadıysa
bu cihazdaki puanın ve örnek sınıf listesi görünür. Senin satırın yeşil çerçevelidir.
