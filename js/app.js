/* ============================================================
   ÖĞRENCİ HAYATI — uygulama kabuğu: yönlendirme, üst bar, açılış
   ============================================================ */
(function () {
  'use strict';
  var OH = window.OH;

  var TITLES = {
    home: 'Bugün', focus: 'Odak & Koç', questions: 'Soru Motoru', ai: 'Öğretmen AI',
    community: 'Topluluk', ranks: 'Rütbeler & Giriş', mod: 'Modlama & Yetki',
    games: 'Oyun Alanı', rules: 'Kurallar & Güvenlik'
  };
  var screens = ['home', 'focus', 'questions', 'ai', 'community', 'ranks', 'mod', 'games', 'rules'];
  var current = 'home';

  function $(id) { return document.getElementById(id); }

  function updateChips() {
    var st = OH.state;
    var p = $('chipPoints'), c = $('chipCredits'), r = $('chipRank');
    if (p) p.textContent = st.points;
    if (c) c.textContent = st.credits;
    if (r) r.innerHTML = OH.badgeHtml('sm') + '<span>' + OH.esc(OH.badge().label) + '</span>';
    var sn = $('sideName'), sr = $('sideRole'), sb = $('sideBadge');
    if (sn) sn.textContent = st.profile.name || 'Öğrenci';
    if (sb) sb.innerHTML = OH.badgeHtml('sm');
    if (sr) sr.textContent = OH.badge().label + ' · ' + st.points + ' puan';
    var lock = $('modLock'); if (lock) lock.style.display = OH.canMod() ? 'none' : '';
    if (typeof OHHome !== 'undefined') { try { OHHome.renderHome(); } catch (e) {} }
  }

  function refresh() {
    updateChips();
    route(current, true);
  }

  function route(name, force) {
    if (screens.indexOf(name) < 0) name = 'home';
    current = name;
    screens.forEach(function (s) {
      var el = $('screen-' + s);
      if (el) el.classList.toggle('active', s === name);
    });
    document.querySelectorAll('#nav a[data-screen]').forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('data-screen') === name);
    });
    var t = $('pageTitle'); if (t) t.textContent = TITLES[name] || '';
    var sb = $('sidebar'); if (sb) sb.classList.remove('open');

    try {
      if (name === 'home' && window.OHHome) OHHome.renderHome();
      if (name === 'focus' && window.OHHome) { OHHome.renderFocus(); }
      if (name === 'questions' && window.OHQ) OHQ.renderStats();
      if (name === 'ai' && window.OHAI) { OHAI.renderStatus(); OHAI.renderExtra(); }
      if (name === 'community' && window.OHSocial) OHSocial.render();
      if (name === 'ranks' && window.OHRanks) OHRanks.render();
      if (name === 'ranks' && window.OHFirebase && window.OHFirebase.render) window.OHFirebase.render();
      if (name === 'mod' && window.OHMod) OHMod.render();
      if (name === 'games' && window.OHGames) OHGames.render();
      if (name === 'rules') renderRules();
    } catch (e) { console.error('Ekran hatası:', name, e); OH.toast('Bu ekran yüklenirken bir sorun oluştu.', 'bad'); }
    window.scrollTo(0, 0);
  }

  function go(name) {
    if (location.hash !== '#/' + name) location.hash = '#/' + name;
    else route(name);
  }

  /* ---------------- kurallar ekranı ---------------- */
  var RULE_CARDS = [
    ['🎯', 'Site bir ders çalışma merkezidir', 'Oyun, sohbet ve duyurular ders çalışmanın önüne geçmez. Oyun molası ancak ders çalışarak kazanılan krediyle açılır.'],
    ['🔁', 'Ders–oyun ödül bağlantısı', 'Rutin tamamlamak +10 puan ve +1 kredi; doğru soru +5/+8/+12 puan; her 3 doğruda +1 kredi; 15 dk odak +20 puan ve +1 kredi. Günde en fazla 6 kredi kazanılır.'],
    ['⏱️', 'Oyun sınırı: 5 dakika', 'Her oyun oturumu en fazla 05:00 sürer. Oturum 1 kredi karşılığı açılır, süre bitince kapanır ve ders çalışmaya yönlendirir.'],
    ['💬', 'Sohbet bekleme süresi: 5 saniye', 'Yazılı Sohbet Dershane’de iki mesaj arasında en az 5 saniye beklenir; ardı ardına mesaj gönderilemez.'],
    ['🧠', 'AI belleği: 30 saniye', 'Yapay öğretmen yanıtları bellekte 30 saniye kalır; geri sayım dolunca silinir ve “30 sn bellek süresi doldu, sohbet temizlendi.” uyarısı çıkar.'],
    ['🛠️', 'Modlama yalnızca yetkililere', 'Öğrenci mod indiremez/yükleyemez. Sadece Yüksek Yetkili, Yetkili, Admin (A), Admin Yardımcısı (Y) .html/.txt dosyalarını izole testte çalıştırabilir.'],
    ['🚨', 'Şikâyet kuralı (R)', 'Her kullanıcı ve mesaj yanında kırmızı R düğmesi vardır: Suçlu/Raporlanan Kişi, Sebep, Şikâyet Et. Dikkat! Lüzumsuz yere şikâyet etmek 1 hafta ban sebebidir!'],
    ['👥', 'Arkadaş ekleme güvenliği', 'Dikkat! Gerçekten tanıdıklarını EKLE! Tanımadığın kişileri eklemek güvenliğini riske atar.'],
    ['🎖️', 'Rütbe ve yetki kuralları', 'Kullanıcı kendi rütbesini, cezasını ya da puanını serbestçe değiştiremez. Yetki yükseltme yalnızca Yüksek Yetki/Admin işidir.'],
    ['🔐', 'Yetkili girişi', 'Öğrenci hesabı aç → e-posta/Google → şifre → izin şifresi → SMS kodu → yüz doğrulama → istek gönder. İzin şifresinin onayı 3–5 gün sürebilir.']
  ];

  var rulesLoaded = false;
  function renderRules() {
    var cards = $('rulesCards');
    if (cards && !cards.dataset.ready) {
      cards.dataset.ready = '1';
      cards.innerHTML = RULE_CARDS.map(function (c) {
        return '<div class="rule-card"><span class="ri">' + c[0] + '</span><div><b>' + OH.esc(c[1]) + '</b><span>' + OH.esc(c[2]) + '</span></div></div>';
      }).join('');
    }
    var pre = $('rulesCode');
    if (pre && !rulesLoaded) {
      rulesLoaded = true;
      fetch('firestore.rules').then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (t) { pre.textContent = t; })
        .catch(function () { pre.textContent = 'firestore.rules dosyası bu önizlemede okunamadı. Sağdaki “İndir” düğmesiyle dosyayı indirip Firebase Console → Firestore Database → Rules bölümüne yapıştırabilirsin.'; });
    }
    var cp = $('rulesCopy');
    if (cp && !cp._bound) {
      cp._bound = true;
      cp.addEventListener('click', function () {
        var txt = pre ? pre.textContent : '';
        if (navigator.clipboard && txt) navigator.clipboard.writeText(txt).then(function () { OH.toast('Kurallar kopyalandı.', 'good'); }, function () { OH.toast('Kopyalama izni yok. Kuralları elle seçebilirsin.', 'warn'); });
        else OH.toast('Kopyalama bu tarayıcıda desteklenmiyor.', 'warn');
      });
    }
  }

  /* ---------------- açılış ---------------- */
  function enter() {
    var app = $('app'); if (app) app.hidden = false;
    var hash = (location.hash || '#/home').replace('#/', '');
    route(screens.indexOf(hash) >= 0 ? hash : 'home');
    updateChips();
  }

  function boot() {
    /* menü */
    var mb = $('menuBtn'), sb = $('sidebar');
    if (mb && !mb._bound) { mb._bound = true; mb.addEventListener('click', function () { if (sb) sb.classList.toggle('open'); }); }
    document.addEventListener('click', function (e) {
      var g = e.target.closest('[data-goto]');
      if (g) { e.preventDefault(); go(g.getAttribute('data-goto')); return; }
      var a = e.target.closest('#nav a[data-screen]');
      if (a) { e.preventDefault(); go(a.getAttribute('data-screen')); }
    });
    window.addEventListener('hashchange', function () {
      var name = (location.hash || '#/home').replace('#/', '');
      route(screens.indexOf(name) >= 0 ? name : 'home');
    });

    /* modüller */
    try { if (window.OHHome) OHHome.init(); } catch (e) { console.error(e); }
    try { if (window.OHQ) OHQ.init(); } catch (e) { console.error(e); }
    try { if (window.OHAI) OHAI.initScreen(); } catch (e) { console.error(e); }
    try { if (window.OHSocial) OHSocial.init(); } catch (e) { console.error(e); }
    try { if (window.OHRanks) OHRanks.init(); } catch (e) { console.error(e); }
    try { if (window.OHMod) OHMod.init(); } catch (e) { console.error(e); }
    try { if (window.OHGames) OHGames.init(); } catch (e) { console.error(e); }

    OH.onChange(function () { updateChips(); });

    /* açılış ekranı + indirme */
    if (window.OHAI && typeof OHAI.runIntro === 'function') {
      try { OHAI.runIntro(enter); } catch (e) { console.error(e); enter(); }
    } else {
      var intro = $('intro'); if (intro) intro.hidden = true;
      enter();
    }
  }

  window.OHApp = { boot: boot, go: go, route: route, refresh: refresh, ready: true };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
