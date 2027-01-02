/* ============================================================
   ÖĞRENCİ HAYATI — 8. Sınıf sınırsız soru motoru
   Her soru anlık üretilir: hesaplamalı üreticiler + doğrulanmış
   kavram bankaları. Son 200 soru kimliği hatırlanır.
   ============================================================ */
(function () {
  'use strict';
  var OH = window.OH;

  var SUBJECTS = [
    { id: 'matematik', label: 'Matematik' },
    { id: 'fen',       label: 'Fen Bilimleri' },
    { id: 'turkce',    label: 'Türkçe' },
    { id: 'inkilap',   label: 'T.C. İnkılap Tarihi' },
    { id: 'ingilizce', label: 'İngilizce' },
    { id: 'din',       label: 'Din Kültürü' }
  ];
  var DIFFS = [
    { id: 'temel', label: 'Temel' },
    { id: 'orta',  label: 'Orta' },
    { id: 'yeni',  label: 'Yeni Nesil' }
  ];
  var POINTS = { temel: 5, orta: 8, yeni: 12 };
  var HISTORY_MAX = 200;

  /* ---------------- yardımcılar ---------------- */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a; }
  function lcm(a, b) { return Math.abs(a * b) / gcd(a, b); }
  function frac(n, d) { var g = gcd(n, d); return (n / g) + '/' + (d / g); }
  function numWrongs(c, extra) {
    c = Number(c);
    var d = Math.max(1, Math.round(Math.abs(c) * 0.2));
    var cand = [c + d, c - d, c + 2 * d, c - 2 * d, c + 1, c - 1];
    if (extra) cand = extra.concat(cand);
    var out = [];
    for (var i = 0; i < cand.length && out.length < 3; i++) {
      var v = cand[i];
      if (!(v > 0) || v === c) continue;
      if (out.indexOf(v) >= 0) continue;
      out.push(v);
    }
    // negatif/0 çıkarsa sayısal komşuluklarla tamamla
    var k = 3;
    while (out.length < 3) { if (c + k !== c && out.indexOf(c + k) < 0) out.push(c + k); k++; }
    return out.map(String);
  }
  function withUnit(arr, unit) { return arr.map(function (x) { return x + (unit ? ' ' + unit : ''); }); }
  function numOpts(c, unit, extra) { return { correct: c + (unit ? ' ' + unit : ''), wrongs: withUnit(numWrongs(c, extra), unit) }; }
  function timeAdd(hhmm, minutes) {
    var p = hhmm.split(':'); var t = (+p[0]) * 60 + (+p[1]) + minutes;
    var h = Math.floor(t / 60) % 24, m = t % 60;
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  }

  /* ============================================================
     MATEMATİK
     ============================================================ */
  var COPRIME = [[2, 3], [3, 4], [4, 5], [2, 5], [3, 5], [5, 6], [2, 7], [3, 7], [4, 7]];
  var MAT = {
    temel: [
      function () { // EBOB
        var g = OH.ri(2, 12), pr = OH.pick(COPRIME), a = g * pr[0], b = g * pr[1], ans = gcd(a, b);
        var o = numOpts(ans, '', [a + b]);
        return { topic: 'Çarpanlar ve Katlar', q: a + ' ve ' + b + ' sayılarının EBOB’u (en büyük ortak böleni) kaçtır?', correct: o.correct, wrongs: o.wrongs,
          hint: 'İki sayıyı da tam bölen sayıları listele, en büyüğünü al.', sol: 'EBOB(' + a + ', ' + b + ') = ' + ans + '. Çünkü ' + a + ' = ' + ans + '·' + (a / ans) + ' ve ' + b + ' = ' + ans + '·' + (b / ans) + '; ' + (a / ans) + ' ile ' + (b / ans) + ' aralarında asaldır.' };
      },
      function () { // Üslü çarpma
        var base = OH.ri(2, 4), m = OH.ri(2, 3), n = OH.ri(1, 3), ans = Math.pow(base, m + n);
        var o = numOpts(ans, '', [Math.pow(base, m) + Math.pow(base, n), Math.pow(base, m * n)]);
        return { topic: 'Üslü İfadeler', q: base + '⁵ gibi değil: ' + base + '^' + m + ' · ' + base + '^' + n + ' işleminin sonucu kaçtır?', correct: o.correct, wrongs: o.wrongs,
          hint: 'Tabanlar aynıysa çarparken üsler toplanır.', sol: base + '^' + m + ' · ' + base + '^' + n + ' = ' + base + '^(' + m + '+' + n + ') = ' + base + '^' + (m + n) + ' = ' + ans + '.' };
      },
      function () { // Basit denklem
        var a = OH.ri(2, 6), x = OH.ri(1, 12), b = OH.ri(1, 20), c = a * x + b;
        var o = numOpts(x);
        return { topic: 'Doğrusal Denklemler', q: a + 'x + ' + b + ' = ' + c + ' denkleminde x kaçtır?', correct: o.correct, wrongs: o.wrongs,
          hint: 'Önce eşitliğin iki tarafından ' + b + ' çıkar, sonra ' + a + '’a böl.', sol: a + 'x = ' + c + ' − ' + b + ' = ' + (c - b) + ', x = ' + (c - b) + ' / ' + a + ' = ' + x + '.' };
      },
      function () { // Yüzde
        var base = OH.ri(1, 20) * 20, pct = OH.pick([10, 20, 25, 50]), ans = base * pct / 100;
        var o = numOpts(ans, '', [base - ans, base + ans]);
        return { topic: 'Yüzde Problemleri', q: base + ' sayısının %' + pct + '’i kaçtır?', correct: o.correct, wrongs: o.wrongs,
          hint: '%' + pct + ' = ' + (pct / 100) + ' demektir; çarp.', sol: base + ' × ' + (pct / 100) + ' = ' + ans + '.' };
      },
      function () { // Ortalama
        var mean = OH.ri(5, 20), nums = [], sum = 0, i;
        for (i = 0; i < 4; i++) { var v = OH.ri(1, 30); nums.push(v); sum += v; }
        var last = 5 * mean - sum;
        if (last < 1 || last > 40) { nums = [mean - 2, mean - 1, mean, mean + 1]; last = mean + 2; }
        nums.push(last);
        var sorted = nums.slice().sort(function (a, b) { return a - b; });
        var o = numOpts(mean);
        return { topic: 'Veri Analizi', q: sorted.join(', ') + ' sayılarının aritmetik ortalaması kaçtır?', correct: o.correct, wrongs: o.wrongs,
          hint: 'Sayıları topla, kaç tane olduklarına böl.', sol: 'Toplam = ' + sorted.reduce(function (a, b) { return a + b; }, 0) + ', ' + sorted.length + ' sayı var → ortalama = ' + sorted.reduce(function (a, b) { return a + b; }, 0) + ' / ' + sorted.length + ' = ' + mean + '.' };
      },
      function () { // Karekök
        var k = OH.ri(2, 15), n = k * k, o = numOpts(k, '', [k + 1, n / 2]);
        return { topic: 'Kareköklü İfadeler', q: '√' + n + ' işleminin sonucu kaçtır?', correct: o.correct, wrongs: o.wrongs,
          hint: 'Hangi sayının karesi ' + n + ' eder?', sol: k + '² = ' + n + ' olduğu için √' + n + ' = ' + k + '.' };
      }
    ],
    orta: [
      function () { // EKOK
        var g = OH.ri(2, 9), pr = OH.pick(COPRIME), a = g * pr[0], b = g * pr[1], ans = lcm(a, b);
        var o = numOpts(ans, '', [a * b, a + b]);
        return { topic: 'Çarpanlar ve Katlar', q: a + ' ve ' + b + ' sayılarının EKOK’u (en küçük ortak katı) kaçtır?', correct: o.correct, wrongs: o.wrongs,
          hint: 'EKOK = sayıların çarpımı / EBOB.', sol: 'EBOB = ' + gcd(a, b) + ' olduğundan EKOK = (' + a + '·' + b + ') / ' + gcd(a, b) + ' = ' + ans + '.' };
      },
      function () { // Kareköklü sadeleştirme
        var m = OH.pick([2, 3, 5, 6, 7]), k = OH.ri(2, 6), n = k * k * m;
        var correct = k + '√' + m;
        var wrongs = [(k + 1) + '√' + m, k + '√' + (m + 1), (k * 2) + '√' + m, Math.round(Math.sqrt(n)) + ''];
        return { topic: 'Kareköklü İfadeler', q: '√' + n + ' ifadesinin en sade hâli aşağıdakilerden hangisidir?', correct: correct, wrongs: wrongs,
          hint: n + '’i kare sayı ile ' + m + '’nin çarpımı olarak yaz.', sol: n + ' = ' + (k * k) + '·' + m + ' = ' + k + '²·' + m + ' olduğundan √' + n + ' = ' + correct + '.' };
      },
      function () { // Özdeşlik katsayı
        var a = OH.ri(1, 8), b = OH.ri(2, 9); if (a === b) b = a + 1;
        var o = numOpts(a + b, '', [a * b, a + b + 2]);
        return { topic: 'Cebirsel İfadeler', q: '(x + ' + a + ')(x + ' + b + ') çarpımı açıldığında x’in katsayısı kaç olur?', correct: o.correct, wrongs: o.wrongs,
          hint: 'Dağıtma işlemi: x·x + x·' + b + ' + ' + a + '·x + ' + a + '·' + b + '.', sol: '(x + ' + a + ')(x + ' + b + ') = x² + (' + a + ' + ' + b + ')x + ' + (a * b) + ' = x² + ' + (a + b) + 'x + ' + (a * b) + '. x’in katsayısı ' + (a + b) + '.' };
      },
      function () { // Eşitsizlik
        var a = OH.ri(2, 5), x0 = OH.ri(2, 9), b = OH.ri(1, 15), c = a * x0 + b, ans = x0 - 1;
        var o = numOpts(ans, '', [x0, x0 + 1]);
        return { topic: 'Eşitsizlikler', q: a + 'x + ' + b + ' < ' + c + ' eşitsizliğini sağlayan en büyük tam sayı kaçtır?', correct: o.correct, wrongs: o.wrongs,
          hint: 'x’i yalnız bırak: ' + a + 'x < ' + (c - b) + '.', sol: a + 'x < ' + (c - b) + ' → x < ' + x0 + '. x < ' + x0 + ' koşulunu sağlayan en büyük tam sayı ' + ans + '’dir.' };
      },
      function () { // Pisagor
        var k = OH.ri(2, 6), a = 3 * k, b = 4 * k, c = 5 * k, o = numOpts(c, '', [a + b, 7 * k]);
        return { topic: 'Üçgenler (Pisagor)', q: 'Dik kenar uzunlukları ' + a + ' cm ve ' + b + ' cm olan dik üçgenin hipotenüsü kaç cm’dir?', correct: o.correct, wrongs: o.wrongs,
          hint: 'a² + b² = c².', sol: a + '² + ' + b + '² = ' + (a * a) + ' + ' + (b * b) + ' = ' + (c * c) + ', √' + (c * c) + ' = ' + c + ' cm.' };
      },
      function () { // Olasılık
        var r = OH.ri(2, 8), b = OH.ri(2, 8), ans = frac(r, r + b), total = r + b;
        var wrongs = [frac(r, b), frac(b, total), frac(r + 1, total), frac(r, total + 1), frac(r + 2, total), frac(b + 1, total)];
        return { topic: 'Olasılık', q: 'Bir torbada ' + r + ' kırmızı, ' + b + ' mavi bilye vardır. Rastgele çekilen bilyenin kırmızı olma olasılığı kaçtır?', correct: ans, wrongs: wrongs,
          hint: 'İstenen durum / tüm durumlar.', sol: 'Kırmızı sayısı ' + r + ', toplam ' + r + ' + ' + b + ' = ' + total + '. Olasılık = ' + r + '/' + total + ' = ' + ans + '.' };
      },
      function () { // Oran
        var pr = OH.pick([[3, 5], [2, 3], [1, 4], [4, 5], [3, 4]]), k = OH.ri(2, 8), total = (pr[0] + pr[1]) * k;
        var o = numOpts(pr[1] * k, '', [pr[0] * k, total / 2]);
        return { topic: 'Oran–Orantı', q: 'Bir sınıfta kızların erkeklere oranı ' + pr[0] + '/' + pr[1] + '’dir. Mevcudun tamamı ' + total + ' öğrenci ise erkek öğrenci sayısı kaçtır?', correct: o.correct, wrongs: o.wrongs,
          hint: 'Toplam pay sayısı ' + (pr[0] + pr[1]) + '’dir.', sol: pr[0] + '+' + pr[1] + ' = ' + (pr[0] + pr[1]) + ' pay, ' + total + '/' + (pr[0] + pr[1]) + ' = ' + k + ' kat. Erkekler ' + pr[1] + '·' + k + ' = ' + (pr[1] * k) + '.' };
      }
    ],
    yeni: [
      function () { // EKOK kelime problemi
        var a = OH.pick([10, 12, 15]), b = OH.pick([18, 20, 24]), start = OH.pick(['08:30', '09:00', '10:15']), d = lcm(a, b);
        var correct = timeAdd(start, d);
        var wrongs = [timeAdd(start, a + b), timeAdd(start, Math.min(a, b) * 2), timeAdd(start, d + 6), timeAdd(start, d + 9), timeAdd(start, Math.max(a, b) + 3)];
        return { topic: 'Çarpanlar ve Katlar', q: 'İki otobüs sırasıyla ' + a + ' ve ' + b + ' dakikada bir kalkmaktadır. Saat ' + start + '’da birlikte kalkan otobüsler bir sonraki kez saat kaçta birlikte kalkar?', correct: correct, wrongs: wrongs,
          hint: 'Birlikte kalkma aralığı EKOK’tur.', sol: 'EKOK(' + a + ', ' + b + ') = ' + d + ' dakika. ' + start + ' + ' + d + ' dk = ' + correct + '.' };
      },
      function () { // indirim
        var price = OH.ri(6, 15) * 40, disc = OH.pick([10, 20, 25]), extra = OH.pick([10, 20, 30]);
        var after = price * (100 - disc) / 100, ans = after - extra, o = numOpts(ans, 'TL', [price - disc, after]);
        return { topic: 'Yüzde Problemleri', q: 'Etiket fiyatı ' + price + ' TL olan bir ayakkabıya önce %' + disc + ' indirim yapılıyor, ardından kasada ' + extra + ' TL daha düşülüyor. Ayakkabı kaç TL’ye alınır?', correct: o.correct, wrongs: o.wrongs,
          hint: 'Önce indirimli fiyatı hesapla, sonra ' + extra + ' TL düş.', sol: price + ' · ' + ((100 - disc) / 100) + ' = ' + after + ' TL. ' + after + ' − ' + extra + ' = ' + ans + ' TL.' };
      },
      function () { // bakteri
        var first = OH.ri(3, 9), h = OH.ri(3, 5), ans = first * Math.pow(2, h), o = numOpts(ans, '', [first * h * 2, first * Math.pow(2, h - 1)]);
        return { topic: 'Üslü İfadeler', q: 'Bir deney tüpünde başlangıçta ' + first + ' bakteri vardır. Bakteriler her saat iki katına çıktığına göre ' + h + ' saat sonra tüpte kaç bakteri olur?', correct: o.correct, wrongs: o.wrongs,
          hint: 'Her saat ×2: ' + first + ' · 2^' + h, sol: first + ' · 2^' + h + ' = ' + first + ' · ' + Math.pow(2, h) + ' = ' + ans + '.' };
      },
      function () { // denklem kelime
        var x = OH.ri(4, 18), a = OH.ri(3, 6), b = OH.ri(5, 25), c = a * x - b, o = numOpts(x);
        return { topic: 'Doğrusal Denklemler', q: 'Bir sayının ' + a + ' katının ' + b + ' eksiği ' + c + ' ise bu sayı kaçtır?', correct: o.correct, wrongs: o.wrongs,
          hint: 'Denklem: ' + a + 'x − ' + b + ' = ' + c, sol: a + 'x = ' + c + ' + ' + b + ' = ' + (a * x) + ' → x = ' + x + '.' };
      },
      function () { // karekök aralık
        var n = OH.pick([50, 72, 20, 30, 45, 80, 99, 125, 60, 90]);
        var lo = Math.floor(Math.sqrt(n)), hi = lo + 1;
        var correct = lo + ' ile ' + hi + ' arasında';
        var wrongs = [(hi) + ' ile ' + (hi + 1) + ' arasında', (lo - 1) + ' ile ' + lo + ' arasında', (lo + 2) + ' ile ' + (lo + 3) + ' arasında'];
        return { topic: 'Kareköklü İfadeler', q: 'Alanı ' + n + ' m² olan kare şeklindeki bir bahçenin bir kenarının uzunluğu hangi iki tam sayı arasındadır?', correct: correct, wrongs: wrongs,
          hint: 'Kenar = √' + n + '; hangi kareler ' + n + '’i sınırlar?', sol: lo + '² = ' + (lo * lo) + ', ' + hi + '² = ' + (hi * hi) + '. ' + n + ' bu iki sayı arasında olduğu için √' + n + ' , ' + lo + ' ile ' + hi + ' arasındadır.' };
      },
      function () { // olasılık
        var total = OH.pick([24, 30, 32, 36, 40]), girls = OH.ri(8, total / 2 - 2), boys = total - girls, ans = frac(boys, total);
        var wrongs = [frac(girls, total), frac(boys, girls), frac(girls, boys)];
        return { topic: 'Olasılık', q: total + ' kişilik bir sınıfta ' + girls + ' kız öğrenci vardır. Rastgele seçilen bir öğrencinin erkek olma olasılığı kaçtır?', correct: ans, wrongs: wrongs,
          hint: 'Erkek sayısı = ' + total + ' − ' + girls + '.', sol: 'Erkek = ' + boys + ', toplam = ' + total + ' → ' + boys + '/' + total + ' = ' + ans + '.' };
      },
      function () { // zam
        var price = OH.ri(4, 12) * 50, pct = OH.pick([10, 15, 20, 25]), ans = price * (100 + pct) / 100, o = numOpts(ans, 'TL', [price + pct, price]);
        return { topic: 'Yüzde Problemleri', q: 'Fiyatı ' + price + ' TL olan bir ürüne %' + pct + ' zam yapılırsa yeni fiyatı kaç TL olur?', correct: o.correct, wrongs: o.wrongs,
          hint: 'Yeni fiyat = eski fiyat · (1 + %' + pct + ').', sol: price + ' · ' + ((100 + pct) / 100) + ' = ' + ans + ' TL.' };
      }
    ]
  };

  /* ============================================================
     FEN BİLİMLERİ
     ============================================================ */
  var FEN = {
    temel: [
      function () { // sürat
        var t = OH.ri(2, 5), v = OH.ri(3, 12) * 10, y = v * t, o = numOpts(v, 'km/sa', [y * t, v + t]);
        return { topic: 'Hareket', q: 'Sabit süratle giden bir araç ' + y + ' km yolu ' + t + ' saatte alıyor. Aracın sürati kaç km/sa’tir?', correct: o.correct, wrongs: o.wrongs,
          hint: 'Sürat = yol / zaman', sol: 'Sürat = ' + y + ' / ' + t + ' = ' + v + ' km/sa' };
      },
      function () { // basınç
        var f = OH.ri(2, 12) * 100, a = OH.pick([0.5, 1, 2, 4]), p = f / a, o = numOpts(p, 'Pa', [f * a, f / (a * 2)]);
        return { topic: 'Basınç', q: 'Ağırlığı ' + f + ' N olan bir cisim, ' + String(a).replace('.', ',') + ' m² alana sahip yüzeyi üzerinde duruyor. Yüzeye uyguladığı basınç kaç Paskal’dır?', correct: o.correct, wrongs: o.wrongs,
          hint: 'Basınç = Kuvvet / Yüzey alanı', sol: 'P = F / A = ' + f + ' / ' + a + ' = ' + p + ' Pa' };
      },
      function () { // kaldıraç momenti
        var d = OH.ri(1, 6), f = OH.ri(2, 12) * 10, m = f * d, o = numOpts(m, 'N·m', [f + d, m / 2]);
        return { topic: 'Basit Makineler', q: 'Destek noktasından ' + d + ' m uzaktaki bir kaldıraç koluna ' + f + ' N kuvvet uygulanıyor. Oluşan moment (tork) kaç N·m’dir?', correct: o.correct, wrongs: o.wrongs,
          hint: 'Moment = Kuvvet × Kuvvet kolu', sol: 'Moment = ' + f + ' N × ' + d + ' m = ' + m + ' N·m' };
      },
      function () { // Ohm
        var r = OH.ri(2, 12), i = OH.ri(1, 5), v = r * i, o = numOpts(v, 'V', [r + i, v * 2]);
        return { topic: 'Elektrik', q: 'Direnci ' + r + ' Ω olan bir iletkenin üzerinden ' + i + ' A akım geçiyor. İletkenin uçları arasındaki gerilim kaç volttur?', correct: o.correct, wrongs: o.wrongs,
          hint: 'V = I × R', sol: 'V = ' + i + ' A × ' + r + ' Ω = ' + v + ' V' };
      },
      function () { // kinetik enerji
        var m = OH.ri(1, 5) * 2, v = OH.ri(2, 6), e = 0.5 * m * v * v, o = numOpts(e, 'J', [m * v, m * v * v]);
        return { topic: 'Enerji', q: 'Kütlesi ' + m + ' kg olan bir cisim ' + v + ' m/s hızla hareket ediyor. Cismin kinetik enerjisi kaç juldür?', correct: o.correct, wrongs: o.wrongs,
          hint: 'Eş = ½ · m · v²', sol: 'Eş = 0,5 × ' + m + ' × ' + v + '² = ' + e + ' J' };
      }
    ],
    orta: [
      function () { // kaldıraç denge
        var d1 = OH.ri(1, 4), f1 = OH.ri(3, 12) * 10, d2 = d1 * OH.pick([2, 3, 4]), f2 = f1 * d1 / d2, o = numOpts(f2, 'N', [f1 * d2 / d1, f1]);
        return { topic: 'Basit Makineler', q: 'Bir kaldıraçta destekten ' + d1 + ' m uzaklığa ' + f1 + ' N’luk yük konuyor. Kaldıracın dengede kalması için diğer koldaki ' + d2 + ' m uzaklığa kaç N’luk kuvvet uygulanmalıdır?', correct: o.correct, wrongs: o.wrongs,
          hint: 'F₁·d₁ = F₂·d₂', sol: f1 + '·' + d1 + ' = F₂·' + d2 + ' → F₂ = ' + f2 + ' N' };
      },
      function () { // iş
        var f = OH.ri(2, 10) * 10, x = OH.ri(2, 8), w = f * x, o = numOpts(w, 'J', [f + x, w / 2]);
        return { topic: 'İş ve Enerji', q: 'Bir cisme hareket doğrultusunda ' + f + ' N kuvvet uygulanarak cisim ' + x + ' m yol aldırılıyor. Yapılan iş kaç juldür?', correct: o.correct, wrongs: o.wrongs,
          hint: 'İş = Kuvvet × Yol', sol: 'W = ' + f + ' N × ' + x + ' m = ' + w + ' J' };
      },
      function () { // potansiyel
        var m = OH.ri(1, 6), h = OH.ri(2, 8), e = m * 10 * h, o = numOpts(e, 'J', [m * h, e / 2]);
        return { topic: 'İş ve Enerji', q: 'Kütlesi ' + m + ' kg olan bir cisim yerden ' + h + ' m yüksekliğe çıkarılıyor. Cismin kazandığı potansiyel enerji kaç juldür? (g = 10 N/kg)', correct: o.correct, wrongs: o.wrongs,
          hint: 'Ep = m · g · h', sol: 'Ep = ' + m + ' × 10 × ' + h + ' = ' + e + ' J' };
      },
      function () { // DNA eşleşme
        var a = OH.ri(2, 20) * 10, o = numOpts(a, 'tane', [a / 2, a * 2]);
        return { topic: 'DNA ve Genetik Kod', q: 'Bir DNA molekülünün bir zincirinde ' + a + ' adenin bazı bulunmaktadır. Bu DNA parçasındaki timin bazı sayısı kaçtır?', correct: o.correct, wrongs: o.wrongs,
          hint: 'Adenin karşısına hangi baz gelir?', sol: 'DNA’da adenin (A) ile timin (T) eşleşir. A = T olduğundan timin sayısı ' + a + '’dir.' };
      },
      function () { // sabit makara
        var f = OH.ri(2, 12) * 10, o = numOpts(f, 'N', [f / 2, f * 2]);
        return { topic: 'Basit Makineler', q: 'Sürtünmelerin önemsiz olduğu bir sistemde, sabit makarayla ' + f + ' N’luk bir yük dengede tutuluyor. Uygulanması gereken kuvvet kaç newtondur?', correct: o.correct, wrongs: o.wrongs,
          hint: 'Sabit makara kuvvetten kazanç sağlar mı?', sol: 'Sabit makara yalnızca kuvvetin yönünü değiştirir; kuvvetten kazanç sağlamaz. F = ' + f + ' N.' };
      },
      function () { // sürat
        var t = OH.ri(2, 6), v = OH.ri(4, 15) * 10, y = v * t, o = numOpts(v, 'km/sa', [y, v * 2]);
        return { topic: 'Hareket', q: 'Bir kamyon ' + y + ' km’lik yolu ' + t + ' saatte alıyor. Kamyonun ortalama sürati kaç km/sa’tir?', correct: o.correct, wrongs: o.wrongs,
          hint: 'Sürat = toplam yol / toplam zaman', sol: 'v = ' + y + ' / ' + t + ' = ' + v + ' km/sa' };
      }
    ],
    yeni: [
      function () { // LGS tarzı: rampa
        var h = OH.pick([1, 2]), len = h * OH.pick([3, 4, 5]), g = OH.ri(2, 8) * 20, f = g * h / len, o = numOpts(f, 'N', [g, g * len / h]);
        return { topic: 'Basit Makineler', q: 'Uzunluğu ' + len + ' m, yüksekliği ' + h + ' m olan sürtünmesiz bir rampa ile ' + g + ' N’luk bir yük yukarı çıkarılıyor. Gereken kuvvet kaç newtondur?', correct: o.correct, wrongs: o.wrongs,
          hint: 'Kuvvetten kazanç = rampa uzunluğu / yükseklik', sol: 'Kuvvet = yük × (yükseklik / uzunluk) = ' + g + ' × ' + h + '/' + len + ' = ' + f + ' N.' };
      },
      function () { // yol
        var v = OH.ri(4, 12) * 10, t = OH.pick([1.5, 2, 2.5, 3]), y = v * t, o = numOpts(y, 'km', [v + t, y * 2]);
        return { topic: 'Hareket', q: 'Sürati ' + v + ' km/sa olan bir otobüs ' + String(t).replace('.', ',') + ' saat yol alıyor. Otobüsün aldığı yol kaç km’dir?', correct: o.correct, wrongs: o.wrongs,
          hint: 'Yol = Sürat × Zaman', sol: 'Yol = ' + v + ' km/sa × ' + t + ' sa = ' + y + ' km.' };
      },
      function () { // kaldıraç yeni
        var f2 = OH.ri(3, 10) * 50, d2 = OH.pick([1, 2]), d1 = d2 * OH.pick([3, 4]), f1 = f2 * d2 / d1, o = numOpts(f1, 'N', [f2, f2 / (d1 / d2)]);
        return { topic: 'Basit Makineler', q: 'Bir el arabasında yük, destek noktasından ' + d2 + ' m uzakta ve ' + f2 + ' N ağırlığındadır. Sap (kuvvet kolu) destekten ' + d1 + ' m uzaktaysa yükü kaldırmak için kaç newton kuvvet gerekir?', correct: o.correct, wrongs: o.wrongs,
          hint: 'F₁·d₁ = F₂·d₂', sol: 'F₁ = ' + f2 + '·' + d2 + ' / ' + d1 + ' = ' + f1 + ' N.' };
      },
      function () { // kinetik
        var m = OH.ri(2, 8), v = OH.ri(3, 10), e = 0.5 * m * v * v, o = numOpts(e, 'J', [m * v, m * v * v]);
        return { topic: 'Enerji', q: 'Kütlesi ' + m + ' kg olan bir top ' + v + ' m/s süratle yuvarlanıyor. Topun kinetik enerjisi kaç juldür?', correct: o.correct, wrongs: o.wrongs,
          hint: 'Eş = ½·m·v²', sol: 'Eş = 0,5 × ' + m + ' × ' + v + '² = ' + e + ' J.' };
      },
      function () { // elektrik
        var r = OH.ri(3, 15), i = OH.ri(2, 6), v = r * i, o = numOpts(v, 'V', [r + i, v / 2]);
        return { topic: 'Elektrik', q: 'Bir devrede direnci ' + r + ' Ω olan ampulden ' + i + ' A akım geçiyor. Ampulün uçları arasındaki gerilim kaç volttur?', correct: o.correct, wrongs: o.wrongs,
          hint: 'V = I·R', sol: 'V = ' + i + ' × ' + r + ' = ' + v + ' V.' };
      }
    ]
  };

  /* Fen kavramsal banka (mevsimler / iklim) */
  var FEN_BANK = [
    { diff: 'temel', topic: 'Mevsimler ve İklim', q: 'Dünya’nın Güneş çevresinde dolanması ve eksen eğikliği sonucunda oluşan olay aşağıdakilerden hangisidir?', correct: 'Mevsimler', wrongs: ['Gece ile gündüzün oluşması', 'Gelgit olayı', 'Deprem'], hint: 'Yıl içinde sıcaklık ve gündüz süreleri değişir.', sol: 'Eksen eğikliği ve dolanma hareketi birlikte mevsimleri oluşturur.' },
    { diff: 'temel', topic: 'Mevsimler ve İklim', q: 'Kuzey Yarımküre’de yaz mevsiminin başlangıcı olarak kabul edilen tarih hangisidir?', correct: '21 Haziran', wrongs: ['21 Aralık', '21 Mart', '23 Eylül'], hint: 'Bu tarihte Kuzey Yarımküre’ye Güneş ışınları en dik gelir.', sol: '21 Haziran’da Kuzey Yarımküre’de yaz başlar; gündüzler en uzundur.' },
    { diff: 'orta', topic: 'Mevsimler ve İklim', q: 'Bir bölgeye Güneş ışınları dik açıyla geliyorsa aşağıdakilerden hangisi söylenebilir?', correct: 'Gölge boyu kısalır.', wrongs: ['Gece süresi gündüzden uzundur.', 'Bölgede kış mevsimi yaşanır.', 'Güneş ışınları eğik geldiği için hava soğuktur.'], hint: 'Dik gelen ışın daha küçük bir alana daha çok enerji bırakır.', sol: 'Işınlar dik geldikçe birim alana düşen enerji artar, gölge boyu kısalır ve hava ısınır.' },
    { diff: 'orta', topic: 'Mevsimler ve İklim', q: 'Dünya’nın eksen eğikliği olmasaydı aşağıdakilerden hangisi gerçekleşmezdi?', correct: 'Mevsimler', wrongs: ['Gece ve gündüz', 'Dünya’nın günlük hareketi', 'Yer çekimi'], hint: 'Eksen eğikliği doğrudan hangi olayla ilişkilidir?', sol: 'Eksen eğikliği olmasaydı Güneş ışınları hep aynı enlemden dik gelirdi ve mevsimler oluşmazdı.' },
    { diff: 'orta', topic: 'Mevsimler ve İklim', q: '23 Eylül’de Kuzey Yarımküre’de hangi mevsim başlar?', correct: 'Sonbahar', wrongs: ['İlkbahar', 'Yaz', 'Kış'], hint: 'Bu tarihte gece ve gündüz süreleri eşittir.', sol: '21 Mart’ta ilkbahar, 23 Eylül’de sonbahar başlar.' },
    { diff: 'yeni', topic: 'Mevsimler ve İklim', q: 'Aynı anda Kuzey Yarımküre’de yaz, Güney Yarımküre’de kış yaşanmasının nedeni aşağıdakilerden hangisidir?', correct: 'Dünya’nın eksen eğikliği ile birlikte Güneş çevresinde dolanması', wrongs: ['Dünya’nın kendi ekseni çevresinde dönmesi', 'Güneş’in Dünya’ya yakınlaşması', 'Ay’ın Dünya çevresinde dolanması'], hint: 'Yarımküreler aynı anda farklı mevsim yaşıyorsa ışınların geliş açısı farklıdır.', sol: 'Eksen eğikliği nedeniyle Güneş ışınları bir yarımküreye dik, diğerine eğik gelir; bu yüzden mevsimler zıt olur.' }
  ];

  /* ============================================================
     TÜRKÇE
     ============================================================ */
  var ES_ANLAM = [
    ['öğretmen', 'muallim'], ['öğrenci', 'talebe'], ['konut', 'mesken'], ['yürek', 'kalp'], ['önder', 'lider'],
    ['yanıt', 'cevap'], ['sözcük', 'kelime'], ['kent', 'şehir'], ['öykü', 'hikâye'], ['yöntem', 'usul'],
    ['zengin', 'varlıklı'], ['cesur', 'yürekli'], ['süratli', 'hızlı'], ['amaç', 'maksat'], ['özlem', 'hasret'],
    ['bellek', 'hafıza'], ['doğa', 'tabiat'], ['konuk', 'misafir'], ['armağan', 'hediye'], ['yüzyıl', 'asır']
  ];
  var ZIT_ANLAM = [
    ['cesur', 'korkak'], ['cömert', 'cimri'], ['doğru', 'yanlış'], ['güzel', 'çirkin'], ['geniş', 'dar'],
    ['uzak', 'yakın'], ['ağır', 'hafif'], ['bilgili', 'cahil'], ['düzenli', 'dağınık'], ['ucuz', 'pahalı'],
    ['kolay', 'zor'], ['erken', 'geç'], ['açık', 'kapalı'], ['sıcak', 'soğuk'], ['temiz', 'kirli'],
    ['ileri', 'geri'], ['büyük', 'küçük'], ['yaşlı', 'genç'], ['zengin', 'fakir'], ['aydınlık', 'karanlık']
  ];
  var DEYIM = [
    ['Gözü kara olmak', 'Cesur, korkusuz olmak'], ['Eli açık olmak', 'Cömert olmak'],
    ['Dili tutulmak', 'Heyecandan konuşamaz duruma gelmek'], ['Pabucu dama atılmak', 'Eskisi kadar değer görmemek'],
    ['Kulak kesilmek', 'Çok dikkatli dinlemek'], ['Ateş pahasına', 'Çok yüksek fiyata'],
    ['Göz atmak', 'Kısa bir süre bakmak, incelemek'], ['Burun kıvırmak', 'Beğenmemek, küçümsemek'],
    ['Diken üstünde oturmak', 'Çok tedirgin olmak'], ['Yüreği ağzına gelmek', 'Çok korkmak'],
    ['Ağzından baklayı çıkarmak', 'Düşündüğünü sonunda söylemek'], ['Su yüzüne çıkmak', 'Ortaya çıkmak, anlaşılmak'],
    ['İki ayağını bir pabuca sokmak', 'Birini çok sıkıştırmak, zorlamak'], ['Etekleri zil çalmak', 'Çok sevinmek'],
    ['Taşı gediğine koymak', 'Tam yerinde ve etkili söz söylemek']
  ];
  var SOZ_SANATI = [
    ['Rüzgâr pencereme usulca fısıldadı.', 'Kişileştirme'],
    ['Çocuğun gözleri deniz gibi maviydi.', 'Benzetme'],
    ['Sana bu soruyu bin kez söyledim, hâlâ anlamadın.', 'Abartma'],
    ['Kalem, “Beni yalnız bırakma.” diye yalvardı.', 'Konuşturma'],
    ['Yapraklar sonbaharda sararıp dökülürken hüzünlendi.', 'Kişileştirme'],
    ['Kömür gibi simsiyah saçları vardı.', 'Benzetme'],
    ['Gözyaşları sel olup aktı.', 'Abartma'],
    ['Kitap bana “Beni oku.” diye seslendi.', 'Konuşturma']
  ];
  var FIILIMSI = [
    ['Yüzmeyi çok seviyorum.', 'yüzmeyi', 'İsim-fiil'],
    ['Koşan çocuk çabucak yoruldu.', 'koşan', 'Sıfat-fiil'],
    ['Okuldan gelince ödevine başladı.', 'gelince', 'Zarf-fiil'],
    ['Okumak en güzel alışkanlıktır.', 'okumak', 'İsim-fiil'],
    ['Yazdığı mektubu dün postaya verdi.', 'yazdığı', 'Sıfat-fiil'],
    ['Gülerek kapıyı açtı.', 'gülerek', 'Zarf-fiil'],
    ['Ders çalışmayı ihmal etmemelisin.', 'çalışmayı', 'İsim-fiil'],
    ['Bahçede oynayan çocuklar gülüyordu.', 'oynayan', 'Sıfat-fiil'],
    ['Düşünmeden konuşmak yanlış anlaşılmalara yol açar.', 'düşünmeden', 'Zarf-fiil'],
    ['Dinlemeyi öğrenmek zaman ister.', 'dinlemeyi', 'İsim-fiil']
  ];
  var YAZIM = [
    ['her şey', 'herşey'], ['bir şey', 'birşey'], ['birçok', 'bir çok'], ['hiçbir', 'hiç bir'],
    ['herhangi biri', 'herhangibiri'], ['pek çok', 'pekçok'], ['hiç kimse', 'hiçkimse'], ['her zaman', 'herzaman'],
    ['bu yüzden', 'buyüzden'], ['ne yazık ki', 'neyazıkki']
  ];
  var TURKCE_YENI = [
    { topic: 'Paragrafta Ana Fikir', q: 'Kitap okumak yalnızca bilgi edinmek değildir; aynı zamanda insanın kendini tanımasına yardım eder. Romanlardaki kahramanların yaşadıkları, bizim duygularımıza ayna tutar. Bu yüzden düzenli okuyan biri, çevresindekileri daha iyi anlar.\n\nBu parçanın ana fikri aşağıdakilerden hangisidir?', correct: 'Kitap okumak hem bilgi hem de kendini tanıma sağlar.', wrongs: ['Roman okumak diğer kitaplardan daha faydalıdır.', 'Kitap okumak yalnızca ders başarısını artırır.', 'Çevresindekileri tanımak için çok konuşmak gerekir.'], hint: 'Yazarın asıl anlatmak istediği cümleye bak.', sol: 'Parçada okumanın bilgi yanında kendini tanıma ve insanları anlama sağladığı vurgulanıyor.' },
    { topic: 'Paragrafta Ana Fikir', q: 'Başarı yalnızca çok çalışmakla değil, doğru çalışmakla gelir. Gün boyu masada oturan ama ne çalışacağını bilmeyen öğrenci, iki saat planlı çalışan arkadaşının gerisinde kalır.\n\nBu parçada asıl anlatılmak istenen nedir?', correct: 'Planlı çalışmak, uzun süre çalışmaktan daha verimlidir.', wrongs: ['Masada uzun süre oturmak başarıyı garantiler.', 'İki saatten fazla çalışmak zararlıdır.', 'Başarı tamamen şansa bağlıdır.'], hint: 'İki öğrencinin karşılaştırıldığı cümleye dikkat et.', sol: 'Yazar, süreyi değil planlı ve verimli çalışmayı öne çıkarıyor.' },
    { topic: 'Paragrafta Ana Fikir', q: 'Teknoloji hayatımızı kolaylaştırıyor; ancak ekran başında geçen süre arttıkça ailemizle geçirdiğimiz zaman azalıyor. Telefonu bir kenara bırakmak, sevdiklerimize ayırdığımız zamanı çoğaltır.\n\nBu parçadan çıkarılabilecek en doğru sonuç hangisidir?', correct: 'Teknoloji, aileye ayrılan zamanı azaltabilir.', wrongs: ['Teknoloji hayatımızı hiç kolaylaştırmaz.', 'Telefon kullanmak tamamen yasaklanmalıdır.', 'Aile ile vakit geçirmek için teknoloji şarttır.'], hint: '“Ancak” bağlacından sonra gelen bilgiye bak.', sol: 'Parçada teknolojinin yararı kabul edilirken aile zamanını azalttığı vurgulanıyor.' },
    { topic: 'Paragrafta Ana Fikir', q: 'Bir soruyu yanlış çözmek kötü değildir; aynı soruyu neden yanlış çözdüğünü öğrenmemek kötüdür. Hatalarını inceleyen öğrenci, bir sonraki denemede aynı tuzağa düşmez.\n\nBu parçanın ana fikri hangisidir?', correct: 'Yanlışlardan ders çıkarmak gelişmenin anahtarıdır.', wrongs: ['Hiç yanlış yapmamak için soru çözmemek gerekir.', 'Deneme sınavları gereksizdir.', 'Soru çözerken hız her şeyden önemlidir.'], hint: 'İkinci cümlede ne söyleniyor?', sol: 'Parça, yanlışları incelemenin öğrenmeyi sağladığını anlatıyor.' },
    { topic: 'Paragrafta Ana Fikir', q: 'Bir işi yapmaya karar vermek işin yarısıdır. Kararın ardından küçük bir ilk adım atmak ise geri kalanını kolaylaştırır.\n\nBu parçada vurgulanan düşünce hangisidir?', correct: 'Başlamak, işin en önemli adımıdır.', wrongs: ['Zor işlere hiç başlamamak gerekir.', 'Karar vermek işin tamamıdır.', 'Küçük adımlar başarıyı engeller.'], hint: '“Karar vermek” ve “ilk adım” üzerine düşün.', sol: 'Yazar, karar vermenin ve ilk adımın işi kolaylaştırdığını söylüyor.' }
  ];

  function wrongsFrom(pool, correct, n) {
    var out = [], copy = OH.shuffle(pool);
    for (var i = 0; i < copy.length && out.length < n; i++) {
      if (copy[i] !== correct && out.indexOf(copy[i]) < 0) out.push(copy[i]);
    }
    return out;
  }

  var TURKCE = {
    temel: [
      function () { // eş anlam
        var pr = OH.pick(ES_ANLAM), syns = ES_ANLAM.map(function (x) { return x[1]; });
        return { topic: 'Sözcükte Anlam', q: '“' + pr[0] + '” kelimesinin eş anlamlısı aşağıdakilerden hangisidir?', correct: pr[1], wrongs: wrongsFrom(syns, pr[1], 3),
          hint: 'Eş anlamlı kelime, aynı anlamı taşıyan başka bir kelimedir.', sol: '“' + pr[0] + '” ile “' + pr[1] + '” aynı anlamı taşır.' };
      },
      function () { // zıt anlam
        var pr = OH.pick(ZIT_ANLAM), all = ZIT_ANLAM.map(function (x) { return x[1]; });
        return { topic: 'Sözcükte Anlam', q: '“' + pr[0] + '” sözcüğünün zıt (karşıt) anlamlısı aşağıdakilerden hangisidir?', correct: pr[1], wrongs: wrongsFrom(all, pr[1], 3),
          hint: 'Zıt anlamlı kelime, anlamca karşıt olandır.', sol: '“' + pr[0] + '” kelimesinin karşıtı “' + pr[1] + '” olur.' };
      },
      function () { // yazım
        var pr = OH.pick(YAZIM), all = YAZIM.map(function (x) { return x[1]; });
        return { topic: 'Yazım Kuralları', q: 'Aşağıdaki seçeneklerden hangisinde yazım doğrudur?', correct: pr[0], wrongs: wrongsFrom(all, pr[0], 3),
          hint: 'İki sözcük ayrı mı bitişik mi yazılmalı?', sol: 'Doğru yazım “' + pr[0] + '” şeklindedir; “' + pr[1] + '” yanlıştır.' };
      }
    ],
    orta: [
      function () { // deyim
        var d = OH.pick(DEYIM), all = DEYIM.map(function (x) { return x[1]; });
        return { topic: 'Deyimler', q: '“' + d[0] + '” deyiminin anlamı aşağıdakilerden hangisidir?', correct: d[1], wrongs: wrongsFrom(all, d[1], 3),
          hint: 'Deyimler mecaz anlam taşır.', sol: '“' + d[0] + '” deyimi “' + d[1] + '” anlamına gelir.' };
      },
      function () { // söz sanatı
        var s = OH.pick(SOZ_SANATI);
        return { topic: 'Söz Sanatları', q: '“' + s[0] + '” cümlesinde aşağıdaki söz sanatlarından hangisi vardır?', correct: s[1], wrongs: wrongsFrom(['Kişileştirme', 'Benzetme', 'Abartma', 'Konuşturma'], s[1], 3),
          hint: 'İnsana özgü özellik mi verilmiş, “gibi” ile mi karşılaştırılmış, yoksa olanaksız mı anlatılmış?', sol: 'Bu cümlede ' + s[1].toLowerCase() + ' sanatı vardır.' };
      },
      function () { // fiilimsi
        var f = OH.pick(FIILIMSI);
        return { topic: 'Fiilimsiler', q: '“' + f[0] + '” cümlesinde “' + f[1] + '” sözcüğü hangi fiilimsidir?', correct: f[2], wrongs: wrongsFrom(['İsim-fiil', 'Sıfat-fiil', 'Zarf-fiil'], f[2], 2),
          hint: 'İsim-fiil -ma/-mak/-ış; sıfat-fiil -an/-ası/-dık/-acak/-mış; zarf-fiil -ınca/-arak/-meden eklerini alır.', sol: '“' + f[1] + '” sözcüğü ' + f[2].toLowerCase() + 'dir.' };
      }
    ],
    yeni: function () { return TURKCE_YENI; }
  };
  // Fiilimsi sorusunda 4 seçenek için: doğru tür + diğer iki tür + "Fiilimsi değil"
  function fiilimsiFix() {
    var f = OH.pick(FIILIMSI), others = ['İsim-fiil', 'Sıfat-fiil', 'Zarf-fiil'].filter(function (x) { return x !== f[2]; });
    return { topic: 'Fiilimsiler', q: '“' + f[0] + '” cümlesinde “' + f[1] + '” sözcüğü hangi fiilimsidir?', correct: f[2], wrongs: others.concat(['Fiilimsi değil']),
      hint: 'İsim-fiil -ma/-mak/-ış; sıfat-fiil -an/-ası/-dık/-acak/-mış; zarf-fiil -ınca/-arak/-meden eklerini alır.', sol: '“' + f[1] + '” sözcüğü ' + f[2].toLowerCase() + 'dir.' };
  }

  /* ============================================================
     T.C. İNKILAP TARİHİ
     ============================================================ */
  var OLAYLAR = [
    ['19 Mayıs 1919', 'Mustafa Kemal’in Samsun’a çıkışı'],
    ['23 Temmuz 1919', 'Erzurum Kongresi’nin toplanması'],
    ['4 Eylül 1919', 'Sivas Kongresi’nin toplanması'],
    ['23 Nisan 1920', 'TBMM’nin açılması'],
    ['11 Ekim 1922', 'Mudanya Ateşkes Antlaşması’nın imzalanması'],
    ['1 Kasım 1922', 'Saltanatın kaldırılması'],
    ['24 Temmuz 1923', 'Lozan Barış Antlaşması’nın imzalanması'],
    ['29 Ekim 1923', 'Cumhuriyet’in ilan edilmesi'],
    ['3 Mart 1924', 'Halifeliğin kaldırılması'],
    ['1 Kasım 1928', 'Yeni Türk harflerinin kabulü'],
    ['26 Ağustos 1922', 'Büyük Taarruz’un başlaması'],
    ['9 Eylül 1922', 'İzmir’in düşman işgalinden kurtuluşu']
  ];
  var INKILAP_BANK = [
    { diff: 'temel', topic: 'Atatürk İlkeleri', q: '“Halkın kendi kendini yönetmesi” esasına dayanan Atatürk ilkesi hangisidir?', correct: 'Cumhuriyetçilik', wrongs: ['Laiklik', 'Devletçilik', 'İnkılapçılık'], hint: 'Yönetim şekliyle ilgili ilkedir.', sol: 'Cumhuriyetçilik, milletin egemenliği elinde tuttuğu yönetim biçimini savunur.' },
    { diff: 'temel', topic: 'Atatürk İlkeleri', q: 'Din ve devlet işlerinin ayrılmasını savunan Atatürk ilkesi hangisidir?', correct: 'Laiklik', wrongs: ['Cumhuriyetçilik', 'Halkçılık', 'Milliyetçilik'], hint: 'Vicdan ve inanç özgürlüğünü de kapsar.', sol: 'Laiklik, din ve devlet işlerinin ayrı yürütülmesini, herkesin inanç özgürlüğünü güvence altına alır.' },
    { diff: 'temel', topic: 'İnkılaplar', q: 'Aşağıdakilerden hangisi Atatürk döneminde yapılan inkılaplardan biri değildir?', correct: 'İstanbul’un fethi', wrongs: ['Saltanatın kaldırılması', 'Harf inkılabı', 'Soyadı Kanunu'], hint: 'Biri Osmanlı Devleti’nin kuruluş dönemine aittir.', sol: 'İstanbul’un fethi 1453’te Osmanlı döneminde gerçekleşti; diğerleri Türkiye Cumhuriyeti inkılaplarıdır.' },
    { diff: 'orta', topic: 'İnkılaplar', q: 'Türk kadınlarına milletvekili seçme ve seçilme hakkı hangi yıl verilmiştir?', correct: '1934', wrongs: ['1926', '1930', '1923'], hint: 'Belediye seçimlerinden dört yıl sonradır.', sol: 'Kadınlara milletvekili seçme ve seçilme hakkı 5 Aralık 1934’te verildi.' },
    { diff: 'orta', topic: 'Atatürk İlkeleri', q: 'Aşağıdakilerden hangisi Halkçılık ilkesiyle doğrudan ilgilidir?', correct: 'Toplumda ayrıcalıklı sınıfların bulunmaması', wrongs: ['Devletin ekonomik yatırımlar yapması', 'Din ve devlet işlerinin ayrılması', 'Dış politikada bağımsızlık'], hint: '“Halk” kelimesinden yola çık.', sol: 'Halkçılık; eşitlik, sosyal adalet ve ayrıcalıksız bir toplum anlayışını savunur.' },
    { diff: 'yeni', topic: 'Milli Mücadele', q: 'TBMM’nin açılmasıyla birlikte Milli Mücadele’nin hangi aşamaya geçtiği söylenebilir?', correct: 'Halkın iradesine dayanan yeni bir yönetimin oluşturulması', wrongs: ['Osmanlı Devleti’nin topraklarının genişlemesi', 'Çok uluslu bir imparatorluğun güçlenmesi', 'Saltanatın yetkilerinin artması'], hint: 'Padişahın yanında ikinci bir meclis açıldı.', sol: '23 Nisan 1920’de açılan TBMM, millet iradesine dayanan yeni Türk Devleti’nin temelini attı.' },
    { diff: 'orta', topic: 'Milli Mücadele', q: 'Kurtuluş Savaşı’nda TBMM’nin ilk askeri başarısı olarak kabul edilen I. İnönü Zaferi hangi yıl kazanılmıştır?', correct: '1921', wrongs: ['1919', '1920', '1922'], hint: 'Sakarya’dan önce, TBMM’nin açılışından sonradır.', sol: 'I. İnönü Zaferi Ocak 1921’de kazanıldı.' }
  ];
  var INKILAP = {
    temel: [function () {
      var ev = OH.pick(OLAYLAR), all = OLAYLAR.map(function (x) { return x[1]; });
      return { topic: 'Milli Mücadele Kronolojisi', q: '“' + ev[1] + '” hangi tarihte gerçekleşmiştir?', correct: ev[0], wrongs: wrongsFrom(OLAYLAR.map(function (x) { return x[0]; }), ev[0], 3),
        hint: 'Tarihleri büyükten küçüğe sıralayarak düşün.', sol: ev[1] + ' → ' + ev[0] + '.' };
    }],
    orta: [function () {
      var ev = OH.pick(OLAYLAR), all = OLAYLAR.map(function (x) { return x[1]; });
      return { topic: 'Milli Mücadele Kronolojisi', q: ev[0] + ' tarihinde aşağıdaki olaylardan hangisi gerçekleşmiştir?', correct: ev[1], wrongs: wrongsFrom(all, ev[1], 3),
        hint: 'Bu tarih Kurtuluş Savaşı ya da Cumhuriyet’in ilk yıllarına aittir.', sol: ev[0] + ' → ' + ev[1] + '.' };
    }]
  };

  /* ============================================================
     İNGİLİZCE
     ============================================================ */
  var VOCAB = [
    ['improve', 'geliştirmek'], ['decide', 'karar vermek'], ['invite', 'davet etmek'], ['forget', 'unutmak'],
    ['borrow', 'ödünç almak'], ['lend', 'ödünç vermek'], ['environment', 'çevre'], ['pollution', 'kirlilik'],
    ['recycle', 'geri dönüştürmek'], ['earthquake', 'deprem'], ['drought', 'kuraklık'], ['flood', 'sel'],
    ['research', 'araştırma'], ['invent', 'icat etmek'], ['discover', 'keşfetmek'], ['scientist', 'bilim insanı'],
    ['experiment', 'deney'], ['journey', 'yolculuk'], ['destination', 'gidilecek yer'], ['sightseeing', 'gezi'],
    ['accommodation', 'konaklama'], ['reservation', 'rezervasyon'], ['equipment', 'ekipman'], ['responsible', 'sorumlu'],
    ['chore', 'ev işi'], ['duty', 'görev'], ['share', 'paylaşmak'], ['respect', 'saygı duymak'],
    ['honest', 'dürüst'], ['proud', 'gururlu'], ['nervous', 'gergin'], ['excited', 'heyecanlı'],
    ['cheap', 'ucuz'], ['expensive', 'pahalı'], ['delicious', 'lezzetli'], ['recipe', 'tarif'],
    ['ingredient', 'malzeme'], ['boil', 'kaynatmak'], ['fry', 'kızartmak'], ['bake', 'fırında pişirmek'],
    ['tradition', 'gelenek'], ['celebrate', 'kutlamak'], ['festival', 'festival'], ['believe', 'inanmak']
  ];
  var ENG_GRAMMAR = [
    { diff: 'temel', topic: 'Simple Present Tense', q: 'She ____ to school by bus every day.', correct: 'goes', wrongs: ['go', 'going', 'gone'], hint: 'Öznesi “he/she/it” olan cümlelerde fiile -s/-es gelir.', sol: '“She” öznesiyle simple present kullanılır: goes.' },
    { diff: 'temel', topic: 'Simple Past Tense', q: 'I ____ my homework yesterday.', correct: 'did', wrongs: ['do', 'does', 'doing'], hint: '“Yesterday” geçmiş zamanı gösterir.', sol: 'do fiilinin geçmiş hâli “did”dir.' },
    { diff: 'temel', topic: 'There is / There are', q: 'There ____ many students in the classroom.', correct: 'are', wrongs: ['is', 'was', 'be'], hint: '“Students” çoğuldur.', sol: 'Çoğul özneden sonra “there are” kullanılır.' },
    { diff: 'orta', topic: 'Comparatives', q: 'An elephant is ____ than a mouse.', correct: 'bigger', wrongs: ['big', 'biggest', 'more big'], hint: 'Kısa sıfatlara “-er” eki getirilir.', sol: 'big → bigger (çift ünsüz + er).' },
    { diff: 'orta', topic: 'Conditionals', q: 'If it rains tomorrow, we ____ at home.', correct: 'will stay', wrongs: ['stay', 'stayed', 'staying'], hint: '“If + geniş zaman, will + fiil” yapısı.', sol: 'Type 1 conditional: If it rains, we will stay.' },
    { diff: 'orta', topic: 'Simple Past Tense', q: 'My brother ____ a new bike last week.', correct: 'bought', wrongs: ['buy', 'buys', 'buying'], hint: 'buy fiilinin geçmiş hâlini hatırla.', sol: 'buy → bought (düzensiz fiil).' }
  ];
  var INGILIZCE = {
    temel: [function () {
      var v = OH.pick(VOCAB), all = VOCAB.map(function (x) { return x[1]; });
      return { topic: 'Kelime Bilgisi', q: '“' + v[0] + '” kelimesinin Türkçe karşılığı aşağıdakilerden hangisidir?', correct: v[1], wrongs: wrongsFrom(all, v[1], 3),
        hint: 'Kelimeyi 8. sınıf ünitelerinden birinde görmüş olabilirsin.', sol: '“' + v[0] + '” = ' + v[1] + '.' };
    }],
    orta: [function () {
      var v = OH.pick(VOCAB), all = VOCAB.map(function (x) { return x[0]; });
      return { topic: 'Kelime Bilgisi', q: '“' + v[1] + '” kelimesinin İngilizce karşılığı aşağıdakilerden hangisidir?', correct: v[0], wrongs: wrongsFrom(all, v[0], 3),
        hint: 'Türkçeden İngilizceye çeviri yap.', sol: v[1] + ' = “' + v[0] + '”.' };
    }]
  };

  /* ============================================================
     DİN KÜLTÜRÜ
     ============================================================ */
  var DIN_BANK = [
    { diff: 'temel', topic: 'Kader ve Kaza', q: 'Kaderde takdir edilen bir olayın zamanı gelince meydana gelmesine ne denir?', correct: 'Kaza', wrongs: ['Kader', 'Tevekkül', 'Sadaka'], hint: 'Kader plan, … ise gerçekleşmedir.', sol: 'Kader Allah’ın ezelî ilmiyle her şeyi takdir etmesi, kaza ise takdir edilenin zamanı gelince gerçekleşmesidir.' },
    { diff: 'temel', topic: 'Zekât', q: 'Zekât kelimesinin sözlük anlamı aşağıdakilerden hangisidir?', correct: 'Artmak, çoğalmak, temizlenmek', wrongs: ['Yardım etmek', 'Oruç tutmak', 'Hac yapmak'], hint: 'Kelime “artma ve arınma” anlamındadır.', sol: 'Zekât; artmak, çoğalmak ve temizlenmek anlamlarına gelir. Verenin malını ve gönlünü temizler.' },
    { diff: 'temel', topic: 'Hac', q: 'Hac ibadeti hangi ay içinde yerine getirilir?', correct: 'Zilhicce', wrongs: ['Ramazan', 'Şevval', 'Muharrem'], hint: 'Kurban Bayramı da bu ayda kutlanır.', sol: 'Hac, hicri takvime göre Zilhicce ayında, Arafat’ta vakfeyle yerine getirilir.' },
    { diff: 'temel', topic: 'Kurban', q: 'Kurban ibadeti hangi bayramda yerine getirilir?', correct: 'Kurban Bayramı', wrongs: ['Ramazan Bayramı', 'Aşure Günü', 'Mevlid Kandili'], hint: 'Bu bayramda et paylaşılır.', sol: 'Kurban, Kurban Bayramı günlerinde kesilir ve paylaşılır.' },
    { diff: 'orta', topic: 'Ahlak', q: 'Aşağıdakilerden hangisi İslam’ın öngördüğü güzel ahlak ilkelerinden biri değildir?', correct: 'Gıybet etmek', wrongs: ['Doğruluk', 'Yardımseverlik', 'Cömertlik'], hint: 'Biri başkasının arkasından konuşmaktır.', sol: 'Gıybet (dedikodu) İslam’da yasaklanmıştır; diğerleri güzel ahlak ilkeleridir.' },
    { diff: 'orta', topic: 'Kur’an-ı Kerim', q: 'Kur’an-ı Kerim hangi ayda indirilmeye başlanmıştır?', correct: 'Ramazan', wrongs: ['Muharrem', 'Zilhicce', 'Safer'], hint: 'Oruç ayıdır.', sol: 'Kur’an, Kadir Gecesi’nde Ramazan ayında indirilmeye başlanmıştır.' },
    { diff: 'orta', topic: 'Kur’an-ı Kerim', q: 'Kur’an-ı Kerim’in ilk sûresi aşağıdakilerden hangisidir?', correct: 'Fâtiha', wrongs: ['Alak', 'Bakara', 'İhlâs'], hint: 'Her namazın her rekâtında okunur.', sol: 'Kur’an’ın ilk sûresi Fâtiha’dır; Alak ise ilk inen sûredir.' },
    { diff: 'orta', topic: 'Hz. Muhammed', q: 'Hz. Muhammed’e verilen “el-Emin” sıfatı ne anlama gelir?', correct: 'Güvenilir, doğru sözlü', wrongs: ['Cesur, kahraman', 'Çok cömert', 'Çok sabırlı'], hint: 'İnsanlar ona canlarını ve mallarını emanet ederdi.', sol: '“El-Emin”, güvenilen, kendisine emanet edilen her şeye sadık kalan demektir.' },
    { diff: 'yeni', topic: 'Zekât ve Sadaka', q: 'Zekât ve sadaka ile ilgili aşağıdakilerden hangisi doğrudur?', correct: 'Zekât belirli mal ve miktarlar için farz, sadaka ise gönüllü bir yardımdır.', wrongs: ['Zekât her Müslümanın günlük olarak verdiği miktardır.', 'Sadaka yalnızca para ile verilir.', 'Zekât sadece bir kez ömür boyu verilir.'], hint: 'Zekâtın hükmü (farz) ile sadakanın hükmü farklıdır.', sol: 'Zekât nisap miktarı mala sahip olanlara farzdır; sadaka ise isteğe bağlı, maddi veya manevi her türlü yardımdır.' },
    { diff: 'yeni', topic: 'Kader ve Kaza', q: '“Bir insanın elinden geleni yaptıktan sonra sonucu Allah’a bırakması” aşağıdaki kavramlardan hangisiyle ifade edilir?', correct: 'Tevekkül', wrongs: ['Kader', 'Kaza', 'Rızık'], hint: 'Çalışıp çabaladıktan sonra güvenmek demektir.', sol: 'Tevekkül, sebeplere tutunup çalıştıktan sonra sonucu Allah’a güvenle bırakmaktır.' }
  ];

  /* Banka sorularını zorluk seviyesine göre süzen sarmalayıcı: banka seviyesi eşleşmezse en yakın seviyeyi kullan */
  function bankGen(bank, wantDiff) {
    var list = bank.filter(function (b) { return b.diff === wantDiff; });
    if (!list.length) list = bank;
    return function () { var b = OH.pick(list); return b; };
  }

  /* ---------------- üretici tabloları ---------------- */
  var GENS = {
    matematik: MAT,
    fen: {
      temel: FEN.temel.concat([bankGen(FEN_BANK, 'temel')]),
      orta: FEN.orta.concat([bankGen(FEN_BANK, 'orta')]),
      yeni: FEN.yeni.concat([bankGen(FEN_BANK, 'yeni')])
    },
    turkce: {
      temel: TURKCE.temel,
      orta: [function () { var f = OH.pick(DEYIM), all = DEYIM.map(function (x) { return x[1]; }); return { topic: 'Deyimler', q: '“' + f[0] + '” deyiminin anlamı aşağıdakilerden hangisidir?', correct: f[1], wrongs: wrongsFrom(all, f[1], 3), hint: 'Deyimler mecaz anlam taşır.', sol: '“' + f[0] + '” deyimi “' + f[1] + '” anlamına gelir.' }; }, function () { var s = OH.pick(SOZ_SANATI); return { topic: 'Söz Sanatları', q: '“' + s[0] + '” cümlesinde aşağıdaki söz sanatlarından hangisi vardır?', correct: s[1], wrongs: wrongsFrom(['Kişileştirme', 'Benzetme', 'Abartma', 'Konuşturma'], s[1], 3), hint: 'İnsana özgü özellik mi verilmiş, “gibi” ile mi karşılaştırılmış, yoksa olması imkânsız bir şey mi anlatılmış?', sol: 'Bu cümlede ' + s[1].toLowerCase() + ' sanatı vardır.' }; }, fiilimsiFix],
      yeni: [function () { return OH.pick(TURKCE_YENI); }]
    },
    inkilap: {
      temel: INKILAP.temel.concat([bankGen(INKILAP_BANK, 'temel')]),
      orta: INKILAP.orta.concat([bankGen(INKILAP_BANK, 'orta')]),
      yeni: [bankGen(INKILAP_BANK, 'yeni')]
    },
    ingilizce: {
      temel: INGILIZCE.temel.concat([bankGen(ENG_GRAMMAR, 'temel')]),
      orta: INGILIZCE.orta.concat([bankGen(ENG_GRAMMAR, 'orta')]),
      yeni: [bankGen(ENG_GRAMMAR, 'orta'), function () { var v = OH.pick(VOCAB), all = VOCAB.map(function (x) { return x[0]; }); return { topic: 'Kelime Bilgisi', q: '“' + v[1] + '” kelimesinin İngilizce karşılığı aşağıdakilerden hangisidir?', correct: v[0], wrongs: wrongsFrom(all, v[0], 3), hint: 'Türkçeden İngilizceye çeviri yap.', sol: v[1] + ' = “' + v[0] + '”.' }; }]
    },
    din: {
      temel: [bankGen(DIN_BANK, 'temel')],
      orta: [bankGen(DIN_BANK, 'orta')],
      yeni: [bankGen(DIN_BANK, 'yeni')]
    }
  };

  /* ---------------- soru derleyici ---------------- */
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; } return (h >>> 0).toString(36); }
  function make(subject, diff, raw) {
    var correct = String(raw.correct);
    var opts = [correct];
    (raw.wrongs || []).forEach(function (w) {
      w = String(w);
      if (opts.indexOf(w) < 0) opts.push(w);
    });
    if (opts.length < 4) {
      // istisnai durum: güvenli yedek seçenekler
      var fill = ['Yukarıdakilerin hepsi', 'Hiçbiri', 'Belirtilmemiş'];
      for (var i = 0; i < fill.length && opts.length < 4; i++) if (opts.indexOf(fill[i]) < 0) opts.push(fill[i]);
    }
    opts = opts.slice(0, 4);
    opts = OH.shuffle(opts);
    var ans = opts.indexOf(correct);
    if (ans < 0) { opts[0] = correct; ans = 0; }
    return {
      id: subject + ':' + diff + ':' + hash(raw.q),
      subject: subject, diff: diff, topic: raw.topic || '',
      q: raw.q, opts: opts, ans: ans,
      hint: raw.hint || '', sol: raw.sol || ''
    };
  }

  function next(subject, diff) {
    var t0 = (window.performance && performance.now) ? performance.now() : Date.now();
    subject = GENS[subject] ? subject : 'matematik';
    diff = GENS[subject][diff] ? diff : 'temel';
    var gens = GENS[subject][diff];
    var st = OH.state;
    var q = null, attempts = 0;
    while (attempts < 25) {
      attempts++;
      var raw = gens[Math.floor(Math.random() * gens.length)]();
      q = make(subject, diff, raw);
      if (st.history.indexOf(q.id) < 0) break;
    }
    q.ms = Math.round(((window.performance && performance.now) ? performance.now() : Date.now()) - t0);
    q.attempts = attempts;
    st.history.push(q.id);
    while (st.history.length > HISTORY_MAX) st.history.shift();
    OH.save();
    return q;
  }

  /* ---------------- arayüz ---------------- */
  var cur = { subject: 'matematik', diff: 'temel', q: null, answered: false, hintUsed: false, count: 0 };

  function $(id) { return document.getElementById(id); }

  function buildFilters() {
    var subj = $('qSubjects'), diff = $('qDiffs');
    if (subj) {
      subj.innerHTML = '';
      SUBJECTS.forEach(function (s) {
        var b = OH.el('<button type="button" class="pill' + (cur.subject === s.id ? ' active' : '') + '" data-subject="' + s.id + '">' + OH.esc(s.label) + '</button>');
        b.addEventListener('click', function () { cur.subject = s.id; buildFilters(); resetQuestion('Ders değiştirildi: ' + s.label + '. Yeni soru üret.'); });
        subj.appendChild(b);
      });
    }
    if (diff) {
      diff.innerHTML = '';
      DIFFS.forEach(function (d) {
        var b = OH.el('<button type="button" class="pill' + (cur.diff === d.id ? ' active' : '') + '" data-diff="' + d.id + '">' + OH.esc(d.label) + '</button>');
        b.addEventListener('click', function () { cur.diff = d.id; buildFilters(); resetQuestion('Zorluk değiştirildi: ' + d.label + '. Yeni soru üret.'); });
        diff.appendChild(b);
      });
    }
  }

  function resetQuestion(msg) {
    cur.q = null; cur.answered = false; cur.hintUsed = false;
    var body = $('qBody'), empty = $('qEmpty');
    if (body) body.hidden = true;
    if (empty) { empty.hidden = false; empty.innerHTML = OH.esc(msg || 'Yeni bir soru üretmek için “Yeni Soru Üret” düğmesine bas.'); }
  }

  function renderStats() {
    var st = OH.state, el = $('qStats');
    if (!el) return;
    var acc = st.answered ? Math.round(st.correct / st.answered * 100) : 0;
    el.innerHTML =
      '<div class="stat amber"><b>' + st.todayCorrect + '</b><span>bugün doğru</span></div>' +
      '<div class="stat blue"><b>' + st.todayAnswered + '</b><span>bugün çözülen</span></div>' +
      '<div class="stat mint"><b>%' + acc + '</b><span>genel isabet</span></div>' +
      '<div class="stat"><b>' + st.history.length + '/' + HISTORY_MAX + '</b><span>kimlik havuzu</span></div>' +
      '<div class="stat"><b>' + (st.correctSinceCredit % 3) + '/3</b><span>krediye kalan doğru</span></div>';
    var gi = $('qGenInfo');
    if (gi) gi.textContent = 'Son ' + HISTORY_MAX + ' soru kimliği hatırlanır · havuz: ' + st.history.length + '/' + HISTORY_MAX;
  }

  function subjectLabel(id) { var s = SUBJECTS.find(function (x) { return x.id === id; }); return s ? s.label : id; }
  function diffLabel(id) { var d = DIFFS.find(function (x) { return x.id === id; }); return d ? d.label : id; }

  function showQuestion(q) {
    cur.q = q; cur.answered = false; cur.hintUsed = false;
    var empty = $('qEmpty'), body = $('qBody');
    if (empty) empty.hidden = true;
    if (!body) return;
    body.hidden = false;
    $('qTopic').textContent = subjectLabel(q.subject) + ' · ' + diffLabel(q.diff) + ' · ' + q.topic;
    $('qNo').textContent = 'üretim ' + q.ms + ' ms' + (q.attempts > 1 ? ' · ' + q.attempts + ' deneme' : '');
    $('qText').textContent = q.q;
    var fb = $('qFeedback'); fb.hidden = true; fb.className = 'feedback';
    var sol = $('qSolution'); sol.hidden = true;
    var nextBtn = $('qNext'); nextBtn.disabled = true;
    $('qHint').disabled = false; $('qSolve').disabled = false;

    var box = $('qOpts'); box.innerHTML = '';
    q.opts.forEach(function (opt, i) {
      var b = OH.el('<button type="button" class="opt"><span class="k">' + 'ABCD'[i] + '</span><span>' + OH.esc(opt) + '</span></button>');
      b.addEventListener('click', function () { answer(i, b); });
      box.appendChild(b);
    });
    var meta = $('qMeta');
    if (meta) meta.textContent = 'Puan: ' + (cur.hintUsed ? Math.floor(POINTS[q.diff] / 2) : POINTS[q.diff]) + ' · Her 3 doğruda +1 kredi';
    renderStats();
  }

  function answer(i, btn) {
    var q = cur.q; if (!q || cur.answered) return;
    cur.answered = true;
    var correct = i === q.ans;
    var opts = document.querySelectorAll('#qOpts .opt');
    opts.forEach(function (o, k) {
      o.disabled = true;
      if (k === q.ans) o.classList.add('correct');
      if (k === i && !correct) o.classList.add('wrong');
    });
    var fb = $('qFeedback'); fb.hidden = false;
    var base = POINTS[q.diff], gain = cur.hintUsed ? Math.floor(base / 2) : base;
    if (correct) {
      OH.countAnswer(q.subject, true);
      OH.addPoints(gain, subjectLabel(q.subject) + ' · ' + diffLabel(q.diff));
      var st = OH.state;
      st.correctSinceCredit = (st.correctSinceCredit || 0) + 1;
      if (st.correctSinceCredit >= 3) { st.correctSinceCredit = 0; OH.addCredit(1, '3 doğru cevap'); }
      else OH.save();
      fb.className = 'feedback good';
      fb.innerHTML = '✔ Doğru! +' + gain + ' Çalışma Puanı' + (cur.hintUsed ? ' (ipucu kullandığın için yarım)' : '') + '. Her 3 doğru cevap +1 Oyun Mola Kredisi kazandırır.';
    } else {
      OH.countAnswer(q.subject, false);
      OH.save();
      fb.className = 'feedback bad';
      fb.innerHTML = '✘ Yanlış. Doğru cevap: <b>' + OH.esc(q.opts[q.ans]) + '</b>. Çözüm mantığını görmek için “Çözüm Mantığını Gör”e bas.';
    }
    $('qSolution').hidden = false;
    $('qSolution').innerHTML = '<b>Çözüm mantığı:</b> ' + OH.esc(q.sol);
    $('qNext').disabled = false;
    $('qHint').disabled = true;
    $('qSolve').disabled = true;
    renderStats();
  }

  function init() {
    buildFilters();
    renderStats();
    var nb = $('qNew'), nx = $('qNext'), hint = $('qHint'), solve = $('qSolve');
    if (nb && !nb._bound) { nb._bound = true; nb.addEventListener('click', function () { showQuestion(next(cur.subject, cur.diff)); }); }
    if (nx && !nx._bound) { nx._bound = true; nx.addEventListener('click', function () { showQuestion(next(cur.subject, cur.diff)); }); }
    if (hint && !hint._bound) {
      hint._bound = true;
      hint.addEventListener('click', function () {
        if (!cur.q) return;
        cur.hintUsed = true;
        var fb = $('qFeedback'); fb.hidden = false; fb.className = 'feedback';
        fb.innerHTML = '💡 İpucu: ' + OH.esc(cur.q.hint) + ' <span class="muted small">(İpucu kullanınca bu sorudan kazanılacak puan yarıya iner.)</span>';
        hint.disabled = true;
        var meta = $('qMeta'); if (meta) meta.textContent = 'Puan: ' + Math.floor(POINTS[cur.q.diff] / 2) + ' (ipucu kullanıldı)';
      });
    }
    if (solve && !solve._bound) {
      solve._bound = true;
      solve.addEventListener('click', function () {
        if (!cur.q) return;
        cur.hintUsed = true;
        var sol = $('qSolution'); sol.hidden = false;
        sol.innerHTML = '<b>Çözüm mantığı:</b> ' + OH.esc(cur.q.sol);
        solve.disabled = true;
      });
    }
  }

  window.OHQ = {
    SUBJECTS: SUBJECTS, DIFFS: DIFFS, POINTS: POINTS, HISTORY_MAX: HISTORY_MAX,
    next: next, init: init, renderStats: renderStats, reset: resetQuestion
  };
})();
