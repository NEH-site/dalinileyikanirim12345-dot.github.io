# Öğrenci Hayatı / NEH — Aşamalı Yol Haritası

## Değişmez ürün ilkesi

Uygulamanın merkezi ders planlama, odaklanma, konu tekrarı ve soru çözme olmalıdır. Oyun, kitap ve topluluk bölümleri çalışmayı desteklemeli; sınırsız dikkat dağıtan özelliklere dönüşmemelidir. Bu geliştirme dalında canlı yayın yapılmaz.

## Tamamlanan ilk dilim

- 50 kitaplık katalog ve IndexedDB tabanlı çevrimdışı okuyucu.
- 20 mini oyun kaydı, 300 saniyelik üst süre ve çalışma kredisi akışı.
- 30 saniyelik geçici sohbet belleği.
- İlk dilim `feature/study-first-library-games` dalında `ea399f4` commit'inde bulunur.

## Şu anki güvenilirlik dilimi

- Duyuru ve soru alanlarındaki arızaları düzeltme.
- Soru bankası seçeneklerinin boş, tek harfli veya yinelenen olmasını engelleme.
- Firestore duyuru, anket, tepki, yorum ve rapor güvenlik kurallarını istemci şemasıyla uyumlu tutma.
- Önce yerel kontroller ve önizleme; kullanıcı ayrıca istemedikçe `main` dalı ve canlı siteye aktarım yoktur.

## Sıradaki küçük geliştirme: sayısal doğruluk

Kullanıcı notlarında LGS puan hesaplayıcısı ve günlük görev/hedef bölümünde sayısal hata olduğu belirtilmiştir. Bu alanlar sonraki ayrı dilimde, ilgili mevcut hesaplama ve sınır durumları test edilerek ele alınacaktır. Bu dilimde henüz LGS puan formülü değiştirilmemiştir.

## Sonraki aşamalar

### Güncelleme / yenilik fikirleri

- Yapay zekâ sohbeti ve entegrasyonu.
- Yazı ve içerik üretme alanı.
- Yapay zekâ laboratuvarı.
- İngilizce alanı.
- Eğitici oyun alanının geliştirilmesi.

### Sürüm 2.0 adayları

- E-kitap ve çevrimdışı okuma; bunun bir başlangıç dilimi mevcut.
- İngilizce ve Din Kültürü içerikleri.
- Fen simülasyonları.
- Testler ve genel/deneme test kitabı.
- 5. sınıf içeriği ve 7. sınıf yaz tatili içeriği.
- Daha iyi ortak duyuru alanı; temel Firestore entegrasyonu bu dalda tamamlanıyor.
- Eğitici oyunlar; oyun kataloğunun bir başlangıç dilimi mevcut.

### Gelecekte değerlendirilecek fikirler

- Başarım/yazılım değerlendirmesi.
- Hikâye alanı ve metin yorumlama.
- Ders/konu sunumları.
- Modlama alanı.

## Mevcut ürün ve kullanıcı notları

- Kullanıcı, seçilen AI modelinin indirilebilmesi ve kullanılabilmesini mevcut bir özellik olarak bildirmiştir.
- Firebase kalıcı hesap/giriş ve Google girişi mevcut olarak bildirilmiştir; duyuru sayfası aynı Firebase oturumunu kullanır.
- Soru alanı kısmen çalışır durumdadır; havuz ve soru üretimi geliştirmeye açıktır.
- SMS, e-posta/şifre ve Google ile giriş; ad-soyad, e-posta, şifre ve robot doğrulamalı kayıt kullanıcı notlarında yer alır.
- Yetkili giriş düğmesi tamamlanmamıştır; yönetici yetkileri istemci UID listesiyle değil güvenilir Firebase custom claim ile sınırlandırılmalıdır.
- Kullanıcının belirttiği üretim araçları: Google Gemini/AI Studio, Manuel AI mobil ve OpenManus PC. Kullanıcı proje dosyalarını ayrıca kendisinin düzenlediğini belirtmiştir.

## Netleştirme gereken girdi

Notlar “2. Hazır Prompt (Kopyala - Yapıştır)” başlığıyla bitiyor ancak prompt metni bu çalışma bağlamında bulunmuyor. Bu metin mevcut olduğunda, kapsamı varsaymadan ayrı bir aşama olarak değerlendirilecektir. “5. sınıf içeriği” ve “7. sınıf yaz tatili” maddeleri de uygulanmadan önce ayrıntılandırılmalıdır.
