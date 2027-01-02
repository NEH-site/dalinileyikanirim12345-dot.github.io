/* ============================================================
   ÖĞRENCİ HAYATI — Öğretmen bilgi tabanı (yerel, rules tabanlı)
   "Mini-Algoritma Lite" modelinin içeriği: anahtar kelime eşleştirmeli
   8. sınıf konu anlatımları. İnternet ya da sunucu gerekmez.
   ============================================================ */
(function () {
  'use strict';

  var ENTRIES = [
    { keys: ['ebob', 'ekok', 'ortak bölen', 'ortak kat'], title: 'EBOB ve EKOK',
      text: 'EBOB (en büyük ortak bölen): iki sayıyı da tam bölen en büyük sayıdır. EKOK (en küçük ortak kat): iki sayının birlikte tam katı olan en küçük sayıdır.\n\nÖrnek: 12 ve 18 için EBOB = 6, EKOK = 36.\nİlişki: EBOB(a,b) × EKOK(a,b) = a × b.\nİpucu: “birlikte, aynı anda tekrar” diyorsa EKOK; “eşit parçalara ayırma, en büyük pay” diyorsa EBOB ara.' },
    { keys: ['üslü', 'uslu', 'kuvvet', 'üs', 'taban'], title: 'Üslü İfadeler',
      text: 'a^n ifadesinde a taban, n üstür; n tane a’nın çarpımıdır.\n\nÇarpma: a^m · a^n = a^(m+n)\nBölme: a^m : a^n = a^(m−n)\nÜssün üssü: (a^m)^n = a^(m·n)\nSıfır üs (a≠0): a^0 = 1\nNegatif üs: a^(−n) = 1 / a^n\n\nÖrnek: 2^3 · 2^4 = 2^7 = 128.' },
    { keys: ['karekök', 'kare kök', 'köklü', 'koklu'], title: 'Kareköklü İfadeler',
      text: '√a, karesi a olan pozitif sayıdır. √36 = 6 çünkü 6² = 36.\n\nSadeleştirme: √(k²·m) = k·√m. Örnek: √72 = √(36·2) = 6√2.\nÇarpma: √a · √b = √(a·b). Bölme: √a / √b = √(a/b).\nToplama-çıkarma yalnızca kökleri aynıysa yapılır: 3√2 + 5√2 = 8√2.\n\nBir kareköklü sayının hangi iki tam sayı arasında olduğunu bulmak için yakınındaki kare sayıları → 7²=49, 8²=64 olduğundan √50, 7 ile 8 arasındadır.' },
    { keys: ['cebirsel', 'özdeşlik', 'ozdeslik', 'çarpanlara ayırma', 'carpana ayirma', 'dağılma'], title: 'Cebirsel İfadeler ve Özdeşlikler',
      text: 'İki parantezli çarpma: (x+a)(x+b) = x² + (a+b)x + a·b.\nÖrnek: (x+2)(x+5) = x² + 7x + 10.\n\nÖzdeşlikler:\n• (a+b)² = a² + 2ab + b²\n• (a−b)² = a² − 2ab + b²\n• a² − b² = (a−b)(a+b)\n\nİki kare farkı, sayıları hızlı çarpmak için de kullanılır: 51·49 = (50+1)(50−1) = 2500 − 1 = 2499.' },
    { keys: ['denklem', 'bilinmeyen', 'doğrusal denklem', 'denklemi çöz'], title: 'Doğrusal Denklemler',
      text: 'Denklemde bilinmeyeni yalnız bırakmak için iki tarafa aynı işlemi uygulanır.\n\nÖrnek: 3x + 4 = 19 → 3x = 19 − 4 → 3x = 15 → x = 5.\nSıra: önce toplama/çıkarma, sonra çarpma/bölme temizlenir.\nKontrol: bulduğun x’i yerine koy, eşitlik sağlanıyor mu bak.' },
    { keys: ['eşitsizlik', 'esitsizlik', '<', '>', 'küçüktür', 'büyüktür'], title: 'Eşitsizlikler',
      text: 'Eşitsizlikte x’i yalnız bırakırken negatif bir sayıyla çarpıp bölersen yön değişir.\n\nÖrnek: 2x + 3 < 11 → 2x < 8 → x < 4. Bunu sağlayan en büyük tam sayı 3’tür (x = 4 sağlamaz).\n\n“En büyük/en küçük tam sayı” sorularında sınır değerini mutlaka dene.' },
    { keys: ['pisagor', 'hipotenüs', 'hipotenus', 'dik üçgen', 'dik ucgen'], title: 'Pisagor Bağıntısı',
      text: 'Dik üçgende dik kenarların kareleri toplamı hipotenüsün karesine eşittir: a² + b² = c².\n\nSık çıkan üçlüler: 3-4-5, 6-8-10, 5-12-13, 9-12-15, 8-15-17.\nÖrnek: dik kenarlar 6 ve 8 ise c² = 36 + 64 = 100 → c = 10.' },
    { keys: ['olasılık', 'olasilik', 'ihtimal', 'şans'], title: 'Olasılık',
      text: 'Olasılık = istenen durumların sayısı / tüm durumların sayısı.\n\nÖrnek: torbada 5 kırmızı, 3 mavi bilye varsa kırmızı çekilme olasılığı 5/8’dir.\nOlasılık 0 ile 1 arasındadır; 0 “imkânsız”, 1 “kesin” demektir.\nKesirler sadeleştirilerek yazılır.' },
    { keys: ['yüzde', 'yuzde', 'indirim', 'zam', 'kar', 'zarar'], title: 'Yüzde Problemleri',
      text: '%20 = 20/100 = 0,2 demektir.\n\nİndirim: yeni fiyat = fiyat × (100 − indirim) / 100\nZam: yeni fiyat = fiyat × (100 + zam) / 100\nÖrnek: 240 TL’ye %25 indirim → 240 × 0,75 = 180 TL.\nBirden fazla indirim varsa sırayla uygulanır; yüzdeler toplanmaz.' },
    { keys: ['basit makine', 'kaldıraç', 'kaldirac', 'makara', 'eğik düzlem', 'egik duzlem', 'rampa', 'çıkrık'], title: 'Basit Makineler',
      text: 'Basit makineler: kaldıraç, makara, eğik düzlem, çıkrık, kama, vida ve dişli çark.\n\nKaldıraç dengesi: F₁ · d₁ = F₂ · d₂. Kuvvet kolu uzadıkça gereken kuvvet azalır.\nSabit makara kuvvetten kazanç sağlamaz, yalnızca yönünü değiştirir. Hareketli makara kuvveti yarıya indirir.\nEğik düzlemde kuvvet = yük × (yükseklik / uzunluk).\nÖrnek: 60 N yükü 4 m uzunluk, 1 m yükseklikteki rampayla çıkarmak için 60 × 1/4 = 15 N.' },
    { keys: ['basınç', 'basinc', 'paskal', 'katı basıncı', 'sıvı basıncı'], title: 'Basınç',
      text: 'Katı basıncı: P = F / A. Birim Paskal’dır (N/m²).\n\nKuvvet artarsa basınç artar; yüzey alanı artarsa basınç azalır.\nÖrnek: 300 N ağırlık 0,5 m² alana etki ederse P = 300 / 0,5 = 600 Pa.\nBuz pateni, balta, çivi gibi örneklerde yüzey alanı küçültülerek basınç artırılır; kar ayakkabısı ve palet ise basıncı azaltır.' },
    { keys: ['sürat', 'surat', 'hız', 'hiz', 'yol', 'hareket'], title: 'Sürat ve Hareket',
      text: 'Sürat = alınan yol / geçen zaman (v = x / t).\n\nÖrnek: 150 km’yi 3 saatte alan aracın sürati 50 km/sa’tir.\nYol = sürat × zaman, zaman = yol / sürat.\nSabit süratli hareket: eşit zaman aralıklarında eşit yol alınır.' },
    { keys: ['ohm', 'direnç', 'direnc', 'gerilim', 'akım', 'akim', 'amper', 'volt', 'elektrik'], title: 'Elektrik: Ohm Yasası',
      text: 'Gerilim (V), akım (I) ve direnç (R) arasında V = I · R ilişkisi vardır.\n\nBirimler: Gerilim volt (V), akım amper (A), direnç ohm (Ω).\nÖrnek: R = 4 Ω, I = 3 A ise V = 4 × 3 = 12 V.\nSıra bağlı dirençlerde toplam direnç artar (Rtoplam = R₁ + R₂); paralel bağlamada azalır.' },
    { keys: ['enerji', 'kinetik', 'potansiyel', 'jul', 'iş', 'is '], title: 'İş ve Enerji',
      text: 'Yapılan iş: W = F · x (jul).\nKinetik enerji (hareket): Ek = ½ · m · v²\nPotansiyel enerji (yükseklik): Ep = m · g · h, g ≈ 10 N/kg.\n\nÖrnek: 2 kg cisim 3 m/s hızla → Ek = 0,5 · 2 · 9 = 9 J.\nEnerji yok olmaz, başka enerji türüne dönüşür (enerjinin korunumu).' },
    { keys: ['dna', 'gen', 'kromozom', 'adenin', 'timin', 'guanin', 'sitozin', 'mutasyon', 'genetik'], title: 'DNA ve Genetik Kod',
      text: 'DNA’nın yapı birimi nükleotiddir; nükleotidin yapısında Baz + Deoksiriboz şekeri + Fosfat bulunur.\n\nBazlar: Adenin (A), Timin (T), Guanin (G), Sitozin (C).\nEşleşme: A–T, G–C. Bu yüzden bir zincirdeki adenin sayısı, karşı şeritteki timin sayısına eşittir.\nGen, DNA üzerinde kalıtsal bilgi taşıyan parçadır; kromozom DNA ve proteinlerden oluşur.' },
    { keys: ['mevsim', 'iklim', 'eksen', '21 haziran', '21 aralık', '21 mart', '23 eylül'], title: 'Mevsimler ve İklim',
      text: 'Mevsimler Dünya’nın eksen eğikliği (23°27′) ve Güneş çevresinde dolanması sonucu oluşur.\n\n21 Haziran: Kuzey Yarımküre’de yaz başlar, gündüzler en uzundur.\n23 Eylül: sonbahar başlar, gece-gündüz eşittir.\n21 Aralık: Kuzey Yarımküre’de kış başlar, geceler en uzundur.\n21 Mart: ilkbahar başlar, gece-gündüz eşittir.\nGüneş ışınları dik geldiğinde gölge boyu kısalır, birim alana düşen enerji artar.' },
    { keys: ['kongre', 'erzurum', 'sivas', 'samsun', '19 mayıs', 'milli mücadele', 'amAsya', 'amasya'], title: 'Kurtuluş Savaşı’nın Hazırlık Dönemi',
      text: '19 Mayıs 1919: Mustafa Kemal Samsun’a çıktı; Milli Mücadele başladı.\n22 Haziran 1919: Amasya Genelgesi yayımlandı (“Milletin istiklâlini yine milletin azim ve kararı kurtaracaktır.”).\n23 Temmuz 1919: Erzurum Kongresi — “Millî sınırlar içinde vatan bütündür, bölünemez.”\n4 Eylül 1919: Sivas Kongresi — tüm millî cemiyetler Anadolu ve Rumeli Müdafaa-i Hukuk Cemiyeti adı altında birleştirildi.\n23 Nisan 1920: TBMM açıldı.' },
    { keys: ['cephe', 'sakarya', 'inönü', 'inonu', 'büyük taarruz', 'türk tarih tezi', 'doğu cephesi', 'batı cephesi', 'güney cephesi'], title: 'Kurtuluş Savaşı Cepheleri',
      text: 'Doğu Cephesi: Ermenilerle savaşıldı; Gümrü Antlaşması (7 Kasım 1920) imzalandı.\nGüney Cephesi: Fransızlara karşı halk kahramanları (Kılıç Ali, Şahin Bey, Sütçü İmam) direniş gösterdi.\nBatı Cephesi: Yunanlılara karşı I. ve II. İnönü (1921), Sakarya (23 Ağustos – 13 Eylül 1921), Büyük Taarruz (26 Ağustos 1922) ve Başkomutanlık Meydan Muharebesi kazanıldı.\n9 Eylül 1922: İzmir kurtarıldı. 11 Ekim 1922: Mudanya Ateşkesi, 24 Temmuz 1923: Lozan Barış Antlaşması.' },
    { keys: ['atatürk ilke', 'ilkeler', 'cumhuriyetçilik', 'laiklik', 'halkçılık', 'milliyetçilik', 'devletçilik', 'inkılapçılık', 'laik'], title: 'Atatürk İlkeleri',
      text: 'Cumhuriyetçilik: Egemenlik millete aittir, halk kendini yönetir.\nMilliyetçilik: Milletin birlik ve beraberliği; “Ne mutlu Türk’üm diyene.”\nHalkçılık: Ayrıcalıklı sınıf yoktur; eşitlik ve sosyal adalet esastır.\nLaiklik: Din ve devlet işleri ayrıdır; vicdan ve inanç özgürlüğü vardır.\nDevletçilik: Ekonomide devlet yatırımlarıyla kalkınma.\nİnkılapçılık: Çağın gereklerine göre yenileşme, eski kurumları değiştirme.' },
    { keys: ['inkılap', 'harf', 'soyadı', 'şapka', 'kadın', 'halifelik', 'saltanat', 'tekke', 'medeni kanun'], title: 'İnkılaplar Kısa Kronoloji',
      text: '1 Kasım 1922: Saltanat kaldırıldı.\n29 Ekim 1923: Cumhuriyet ilan edildi.\n3 Mart 1924: Halifelik kaldırıldı, Tevhid-i Tedrisat Kanunu çıkarıldı.\n17 Şubat 1926: Türk Medeni Kanunu kabul edildi.\n1 Kasım 1928: Yeni Türk harfleri kabul edildi.\n1930: Kadınlara belediye seçimlerinde seçme ve seçilme hakkı.\n21 Haziran 1934: Soyadı Kanunu. 5 Aralık 1934: Kadınlara milletvekili seçme ve seçilme hakkı.' },
    { keys: ['simple present', 'geniş zaman', 'present simple', 'do does', 'every day'], title: 'Simple Present Tense',
      text: 'Sıklıkla yapılan işler için kullanılır: every day, usually, always, sometimes.\n\nHe / She / It öznelerinde fiile -s/-es eklenir: She goes to school.\nOlumsuz: don’t / doesn’t + fiil: He doesn’t like milk.\nSoru: Do / Does + özne + fiil: Does she play tennis?\n“Every day” varsa geniş zaman ara.' },
    { keys: ['past simple', 'simple past', 'geçmiş zaman', 'gecmis zaman', 'yesterday', 'did'], title: 'Simple Past Tense',
      text: 'Geçmişte bitmiş eylemler için kullanılır: yesterday, last week, ago.\n\nDüzenli fiiller -ed alır: play → played, watch → watched.\nDüzensiz fiiller değişir: go → went, buy → bought, do → did, see → saw.\nOlumsuz: didn’t + fiil: I didn’t go.\nSoru: Did + özne + fiil: Did you see him?' },
    { keys: ['kader', 'kaza', 'tevekkül', 'tevekkul', 'rızık', 'rizik', 'emanet'], title: 'Kader ve Kaza',
      text: 'Kader: Allah’ın her şeyi ezelî ilmiyle bilmesi ve takdir etmesidir.\nKaza: Takdir edilen olayın zamanı gelince gerçekleşmesidir.\nTevekkül: Elinden geleni yaptıktan sonra sonucu Allah’a güvenle bırakmaktır.\nİnsanın iradesi vardır; iyi işler yapmaktan sorumludur.' },
    { keys: ['zekât', 'zekat', 'sadaka', 'nisap', 'fıtır'], title: 'Zekât ve Sadaka',
      text: 'Zekât, belirli bir mal varlığına (nisap miktarı) sahip Müslümanların yılda bir kez mallarının belirli bir kısmını ihtiyaç sahiplerine vermesidir; farzdır.\nSadaka, isteğe bağlı olarak yapılan her türlü maddi ve manevi yardımdır.\nZekâtın sözlük anlamı: artmak, çoğalmak, temizlenmek.' },
    { keys: ['hac', 'umre', 'kurban', 'arafat', 'zilhicce'], title: 'Hac ve Kurban',
      text: 'Hac, ömründe bir kez şartları tutan Müslümanlara farzdır; Zilhicce ayında yapılır.\nArafat’ta vakfe yapılır, Kâbe tavaf edilir.\nKurban, Kurban Bayramı günlerinde kesilir ve eti ihtiyaç sahipleriyle paylaşılır.' },
    { keys: ['kuran', 'kur’an', "kur'an", 'sure', 'ayet', 'fatiha', 'alak'], title: 'Kur’an-ı Kerim',
      text: 'Kur’an-ı Kerim, Hz. Muhammed’e Ramazan ayında, Kadir Gecesi’nde indirilmeye başlanmıştır.\nİlk inen âyetler Alak sûresinin ilk âyetleridir.\nKur’an’ın ilk sûresi Fâtiha’dır; en uzun sûresi Bakara’dır.\nKur’an, kendisini “hidayet rehberi” olarak tanımlar.' },
    { keys: ['lgs', 'çalışma programı', 'calisma programi', 'nasıl çalışır', 'nasil calisir', 'verimli çalışma', 'program'], title: 'Verimli Çalışma Planı',
      text: 'Öneri program: her gün 20 Matematik + 15 Fen + 10 Türkçe sorusu, 15 dakika odak sayacı ve günün konu tekrarı.\n\nİpuçları:\n1) Zamanı parçala: 25 dk çalış, 5 dk mola.\n2) Yanlışlarını ayrı bir deftere yaz, hafta sonu sadece onları tekrar et.\n3) En zor dersi en dinç olduğun saate al.\n4) Aynı saatte başla; irade bekleme, alışkanlık kur.\n5) Telefonu başka bir odaya bırak.' },
    { keys: ['motivasyon', 'motivasyonum', 'yoruldum', 'sıkıldım', 'sikildim', 'başaramıyorum', 'basaranmiyorum', 'stres', 'kaygı', 'kaygi'], title: 'Motivasyon ve Stres',
      text: 'Yorulduğunda büyük hedefi değil, bir sonraki küçük adımı düşün: “şu sayfadaki 5 soruyu çözeceğim”.\n\nStres için: derin nefes (4 al, 6 ver), 5 dakikalık mola, su iç.\nKaygı sınavda da olur; kalbe “bu heyecan beni çalıştırıyor” diye düşün.\nRutinleri tamamlamak ve kısa odak oturumları motivasyonu geri getirir.' }
  ];

  function norm(s) {
    return String(s || '').toLowerCase()
      .replace(/î/g, 'i').replace(/ı/g, 'i').replace(/İ/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g')
      .replace(/ç/g, 'c').replace(/ö/g, 'o').replace(/ü/g, 'u')
      .replace(/[’']/g, '').replace(/\s+/g, ' ').trim();
  }

  function answer(q) {
    var nq = norm(q);
    if (!nq) return null;
    var best = null, bestScore = 0;
    for (var i = 0; i < ENTRIES.length; i++) {
      var e = ENTRIES[i], score = 0;
      for (var j = 0; j < e.keys.length; j++) {
        var k = norm(e.keys[j]);
        if (k && nq.indexOf(k) >= 0) score += k.length >= 5 ? 2 : 1;
      }
      if (score > bestScore) { bestScore = score; best = e; }
    }
    return bestScore > 0 ? best : null;
  }

  function fallback(q) {
    return {
      title: 'Bu konuyu bilgi tabanımda bulamadım',
      text: 'Sorunu daha net yazabilirsen (örnek: “EBOB nasıl bulunur?”, “Sakarya Savaşı’nın önemi nedir?”) daha iyi yardımcı olurum.\n\nBilgi tabanım 8. sınıf konularını kapsar: Matematik (çarpanlar, üslü, kareköklü, cebirsel ifadeler, denklemler, eşitsizlikler, olasılık, yüzde), Fen (basit makineler, basınç, sürat, elektrik, enerji, DNA, mevsimler), Türkçe (anlam, deyim, söz sanatları, fiilimsiler, yazım), İnkılap Tarihi (kongreler, cepheler, ilkeler, inkılaplar), İngilizce (tenses, kelime) ve Din Kültürü (kader, zekât, hac, Kur’an).\n\nSoru motorundan ilgili dersten soru çözmen de konuyu pekiştirir.'
    };
  }

  window.OH_KB = { entries: ENTRIES, answer: answer, fallback: fallback, norm: norm };
})();
