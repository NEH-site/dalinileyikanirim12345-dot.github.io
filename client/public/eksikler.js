/* ============================================================
   Öğrenci Hayatı — "Eksik kalanlar" paneli (v1)
   Eski React dosyalarına dokunmadan çalışır: sayfanın sağ altına
   bir düğme ekler, tıklanınca panel açılır.

   İçindekiler:
   • Rütbe kılavuzu (roller, branşlar, öğrenci rütbeleri, botlar)
   • Yetkili giriş akışı (3–5 gün izin şifresi, SMS, yüz doğrulama)
   • Şikâyet alanı (kırmızı R) — "1 hafta ban" kuralı
   • Yazılı Sohbet Dershane — 5 saniye bekleme süresi
   • Modlama & Yetki paneli — yalnızca yetkili koduyla (demo: NEH-YETKI)
   Veriler bu cihazda (localStorage) saklanır.
   ============================================================ */
(function () {
  'use strict';
  if (window.__ohEksikPanel) return;
  window.__ohEksikPanel = true;

  var TONE_BG = { black: '#0b0f18', green: '#3fd68f', red: '#ef5350', blue: '#4f8ff7', orange: '#f58a3c', mint: '#2fbf82', gray: '#56637d', slate: '#33415f', gold: '#f5b544', violet: '#9b8ff0' };

  var GROUPS = [
    { title: 'Yönetim ve Temel Yetkiler', items: [
      { b: '●', l: 'Yüksek Yetki (Program Sahibi)', d: 'Siyah dolu daire. Rütbelerin çoğunu program sahibi verir.', t: 'black' },
      { b: '●', l: 'Yetkili', d: 'Yeşil daire. Kısa süreliğine yalnızca program sahibi tarafından verilir.', t: 'green' },
      { b: 'Mi', l: 'Misafir', d: 'Hesap açmadan siteye göz atmak için giren kişi.', t: 'gray' },
      { b: 'İD', l: 'İdare', d: 'Müdür, müdür yardımcısı gibi okul yöneticilerini temsil eder.', t: 'slate' }
    ] },
    { title: 'Öğretmen Branş Sembolleri (mavi)', items: [
      { b: '●', l: 'Öğretmen (branş belirtilmemiş)', d: 'Mavi daire. Genel branş öğretmeni.', t: 'blue' },
      { b: 'M', l: 'Matematik Öğretmeni', d: 'M — Matematik branşı.', t: 'blue' },
      { b: 'F', l: 'Fen Öğretmeni', d: 'F — Fen Bilimleri branşı.', t: 'blue' },
      { b: 'D', l: 'Din Kültürü Öğretmeni', d: 'D — Din Kültürü ve Ahlak Bilgisi branşı.', t: 'blue' },
      { b: 'İ', l: 'İngilizce Öğretmeni', d: 'İ — İngilizce branşı.', t: 'blue' },
      { b: 'İNK.', l: 'İnkılap Tarihi Öğretmeni', d: 'İNK. — T.C. İnkılap Tarihi ve Atatürkçülük branşı.', t: 'blue' },
      { b: 'Ş.Ç.', l: 'Seçmeli Ders Öğretmeni', d: 'Ş.Ç. — Seçmeli ders girişi.', t: 'blue' },
      { b: 'T', l: 'Türkçe Öğretmeni', d: 'T — Türkçe branşı.', t: 'blue' }
    ] },
    { title: 'Ciddi ve Yasaklama Yetkisine Sahip Roller (kırmızı)', items: [
      { b: 'H', l: 'Hâkim', d: 'Şikâyetleri inceler, ceza kararı verir.', t: 'red' },
      { b: 'A', l: 'Admin', d: 'İkinci sahip kişidir; genellikle sistemdeki hataları arar.', t: 'red' },
      { b: 'Y', l: 'Admin Yardımcısı', d: 'Zor hatalarda admin yardımcısı destek olur.', t: 'red' },
      { b: 'G', l: 'Güvenlik', d: 'Güvenlik ihlallerinde müdahale eder.', t: 'red' }
    ] },
    { title: 'Öğrenci Rütbeleri', items: [
      { b: 'YB', l: 'Yeni Başlayan', d: '0–99 puan.', t: 'gray' },
      { b: 'SÖ', l: 'Sıradan Öğrenci', d: '100–299 puan.', t: 'mint' },
      { b: 'YS', l: 'Yüksek Seviyeli Öğrenci', d: '300–599 puan.', t: 'blue' },
      { b: 'Z', l: 'Zeki Öğrenci', d: '600–999 puan.', t: 'violet' },
      { b: 'U', l: 'Usta Öğrenci', d: '1000+ puan.', t: 'gold' },
      { b: 'CEZA', l: 'Cezalı / Erişim Engelli Öğrenci', d: 'Kuralları ihlal ettiğinde sohbet ve sesli odalara erişimi engellenebilir.', t: 'red' }
    ] },
    { title: 'Veli Girişi', items: [{ b: 'V', l: 'Veli Giriş (V)', d: 'Velilerin öğrencilerini takip edebileceği alandır.', t: 'slate' }] },
    { title: 'Otomasyon Botları (turuncu)', items: [
      { b: '✂️', l: 'Sansür Bot', d: 'Kötü veya uygunsuz ifadeleri otomatik sansürler.', t: 'orange' },
      { b: '🛡️', l: 'Güvenlik Bot', d: 'Güvenliği ve kural ihlallerini denetler.', t: 'orange' },
      { b: '🔨', l: 'Baner / Yapay Bot', d: 'Otomatik işlemler ve yanıtlar üretir.', t: 'orange' },
      { b: '👋', l: 'Selam Bot', d: 'Yeni gelenleri karşılar.', t: 'orange' }
    ] }
  ];

  var STEPS = [
    { t: 'Öğrenci Hesabı Açın', d: 'Adını yaz; hesabın bu cihazda oluşturulur.' },
    { t: 'E-posta / Google ile Giriş', d: 'E-posta adresini gir ya da Google ile girişi seç.' },
    { t: 'Şifre', d: 'En az 6 karakterli bir şifre belirle.' },
    { t: 'İzin Şifresi', d: 'Tam Hesap İzin Şifresi ve SMS Şifresi alanlarını doldur. Onay 3–5 gün sürebilir.' },
    { t: 'SMS Kodu', d: 'Telefonuna gelen 6 haneli kodu gir (demo kod: 123456).' },
    { t: 'Yüz Doğrulama', d: 'Yüz doğrulamayı başlat (demo).' },
    { t: 'İstek Gönder', d: 'Bilgilerini kontrol et ve isteğini gönder.' }
  ];

  var REASONS = ['Küfür / hakaret', 'Tehdit veya zorbalık', 'Spam / reklam', 'Ders düzenini bozma', 'Uygunsuz içerik', 'Diğer'];
  var MOD_CODE = 'NEH-YETKI';
  var WARN = 'Dikkat! Lüzumsuz yere şikâyet etmek 1 hafta ban sebebidir!';
  var STUDENTS = ['Zeynep', 'Mert', 'Elif', 'Ali', 'Deniz', 'Ece', 'Kerem', 'Selin', 'Can', 'Burak'];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function readLS(k, d) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : d; } catch (e) { return d; } }
  function writeLS(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function fmtTime(ts) { var d = new Date(ts); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }

  /* ---- küçük bildirim ---- */
  function toast(msg) {
    var box = document.getElementById('eksqToasts');
    if (!box) { box = document.createElement('div'); box.id = 'eksqToasts'; document.body.appendChild(box); }
    var t = document.createElement('div');
    t.className = 'eksq-toast';
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 320); }, 3200);
  }

  /* ---- stil ---- */
  function injectCss() {
    if (document.getElementById('eksqCss')) return;
    var st = document.createElement('style');
    st.id = 'eksqCss';
    st.textContent = [
      '.eksq-launch{position:fixed;right:16px;bottom:16px;z-index:9990;display:inline-flex;align-items:center;gap:8px;padding:11px 16px;border-radius:999px;',
      'border:1px solid #2c3f66;background:linear-gradient(100deg,#4f8ff7,#3fd68f);color:#04121a;font:800 13px system-ui,sans-serif;cursor:pointer;box-shadow:0 10px 30px rgba(0,0,0,.45)}',
      '.eksq-launch:hover{filter:brightness(1.08)}',
      '.eksq-overlay{position:fixed;inset:0;z-index:9999;background:rgba(3,7,14,.78);display:flex;align-items:flex-start;justify-content:center;padding:22px 14px;overflow:auto}',
      '.eksq-modal{width:min(900px,100%);background:#0e1626;border:1px solid #2c3f66;border-radius:18px;padding:16px 18px;color:#e9eef8;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:0 20px 60px rgba(0,0,0,.6)}',
      '.eksq-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}',
      '.eksq-head h3{margin:0;font-size:18px;font-weight:800}',
      '.eksq-x{background:transparent;border:0;color:#93a3c2;font-size:18px;cursor:pointer;padding:4px 9px;border-radius:8px}',
      '.eksq-x:hover{background:#1b2a47;color:#e9eef8}',
      '.eksq-tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}',
      '.eksq-tab{padding:8px 13px;border-radius:999px;border:1px solid #2c3f66;background:#0a1120;color:#93a3c2;font:700 13px system-ui,sans-serif;cursor:pointer}',
      '.eksq-tab.active{background:#1b2a47;color:#e9eef8;border-color:#4f8ff7}',
      '.eksq-note{background:rgba(79,143,247,.10);border:1px solid rgba(79,143,247,.32);border-radius:12px;padding:10px 14px;color:#cfe0ff;font-size:13px;line-height:1.5;margin-bottom:10px}',
      '.eksq-warn{background:rgba(239,83,80,.10);border:1px solid rgba(239,83,80,.45);border-radius:12px;padding:10px 14px;color:#ffc4c2;font-size:13px;font-weight:700;line-height:1.5;margin-bottom:10px}',
      '.eksq-group{margin-bottom:14px}',
      '.eksq-group h4{margin:0 0 8px;font:700 12px system-ui;letter-spacing:.06em;text-transform:uppercase;color:#93a3c2}',
      '.eksq-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}',
      '.eksq-role{display:flex;gap:10px;align-items:flex-start;background:#0a1120;border:1px solid #22314f;border-radius:12px;padding:9px 11px}',
      '.eksq-rb{flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font:800 10px ui-monospace,monospace;color:#06121f}',
      '.eksq-role b{display:block;font-size:13px;color:#e9eef8;font-weight:800}',
      '.eksq-role span{font-size:11.5px;color:#93a3c2;line-height:1.4}',
      '.eksq-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:10px}',
      '.eksq-input{padding:9px 12px;border-radius:10px;border:1px solid #2c3f66;background:#0a1120;color:#e9eef8;font:500 14px system-ui,sans-serif;box-sizing:border-box}',
      '.eksq-input::placeholder{color:#6b7c9c}',
      '.eksq-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:9px 14px;border-radius:10px;border:1px solid #2c3f66;background:#15213a;color:#e9eef8;font:700 13px system-ui,sans-serif;cursor:pointer;white-space:nowrap}',
      '.eksq-btn:hover{background:#1b2a47}',
      '.eksq-btn.primary{background:linear-gradient(100deg,#4f8ff7,#3fd68f);color:#04121a;border-color:transparent}',
      '.eksq-btn.danger{background:rgba(239,83,80,.16);border-color:rgba(239,83,80,.55);color:#ffb3b1}',
      '.eksq-btn:disabled{opacity:.45;cursor:not-allowed}',
      '.eksq-steps{display:flex;flex-direction:column;gap:2px;margin-bottom:8px}',
      '.eksq-step{display:flex;gap:10px;padding:6px 0;opacity:.45;font-size:12.5px}',
      '.eksq-step.active,.eksq-step.done{opacity:1}',
      '.eksq-step .n{width:24px;height:24px;border-radius:50%;background:#1b2a47;display:grid;place-items:center;font:800 11px ui-monospace,monospace;flex:none;color:#e9eef8}',
      '.eksq-step.active .n{background:linear-gradient(100deg,#4f8ff7,#3fd68f);color:#04121a}',
      '.eksq-step.done .n{background:rgba(63,214,143,.2);color:#3fd68f}',
      '.eksq-step b{display:block;font-size:13px;color:#e9eef8}',
      '.eksq-step span{color:#93a3c2;font-size:11.5px}',
      '.eksq-msg{display:flex;gap:8px;padding:8px 2px;border-bottom:1px solid #22314f;font-size:13px;align-items:flex-start}',
      '.eksq-msg:last-child{border-bottom:0}',
      '.eksq-msg .b{flex:1;min-width:0}',
      '.eksq-msg .m{font-size:11.5px;color:#93a3c2;display:flex;gap:6px;flex-wrap:wrap;align-items:center}',
      '.eksq-msg .m b{color:#e9eef8}',
      '.eksq-msg .t{color:#e9eef8;word-break:break-word}',
      '.eksq-r{flex:none;width:26px;height:26px;border-radius:8px;border:1px solid rgba(239,83,80,.6);background:rgba(239,83,80,.14);color:#ff8a87;font:800 12px system-ui;cursor:pointer}',
      '.eksq-r:hover{background:rgba(239,83,80,.3);color:#fff}',
      '.eksq-list{max-height:250px;overflow:auto;padding-right:4px}',
      '.eksq-empty{text-align:center;color:#93a3c2;font-size:13px;padding:16px;border:1px dashed #2c3f66;border-radius:12px}',
      '.eksq-split{display:grid;grid-template-columns:1fr 1fr;gap:12px}',
      '@media (max-width:860px){.eksq-split{grid-template-columns:1fr}}',
      '.eksq-stu{display:flex;align-items:center;gap:8px;background:#0a1120;border:1px solid #22314f;border-radius:10px;padding:7px 10px;font-size:13px;cursor:pointer;margin-bottom:6px}',
      '.eksq-stu.sel{border-color:#4f8ff7;background:rgba(79,143,247,.12)}',
      '#eksqToasts{position:fixed;left:16px;bottom:16px;z-index:10000;display:flex;flex-direction:column;gap:8px}',
      '.eksq-toast{background:#1b2a47;border:1px solid #2c3f66;border-left:4px solid #4f8ff7;border-radius:12px;padding:10px 14px;color:#e9eef8;font:700 13px system-ui,sans-serif;max-width:340px;box-shadow:0 10px 30px rgba(0,0,0,.5);transition:opacity .3s}',
      '.eksq-toast.out{opacity:0}'
    ].join('');
    document.head.appendChild(st);
  }

  /* ---- durum ---- */
  var state = {
    open: false,
    tab: 'ranks',
    step: 0,
    flow: { name: '', email: '', pw: '', consent: '', smsPw: '', sms: '', face: false },
    complaints: readLS('oh_complaints_v1', []),
    msgs: (function () {
      var saved = readLS('oh_dershane_v1', []);
      if (saved.length) return saved;
      var now = Date.now();
      return [
        { id: 'd1', name: 'Zeynep', rank: 'Yüksek Seviyeli Öğrenci', text: 'Selam, ödev var mı?', at: now - 600000 },
        { id: 'd2', name: 'Mert', rank: 'Sıradan Öğrenci', text: 'Fen ünite sonu değerlendirmesi yarın.', at: now - 480000 },
        { id: 'd3', name: 'Elif', rank: 'Zeki Öğrenci', text: 'Matematik 20 soru bitti, üslü ifadeler karışık geliyor.', at: now - 300000 }
      ];
    })(),
    lastSent: 0,
    chatDraft: '',
    rep: { target: '', reason: REASONS[0], note: '' },
    modCode: '',
    modOpen: false,
    selStudent: null,
    studentState: {},
    modText: '',
    modOut: '',
    tone: 'koyu'
  };

  /* ---- görünüm parçaları ---- */
  function ranksHtml() {
    var h = '<div class="eksq-note">Aşağıda platformdaki tüm roller renk, harf ve simgeleriyle listelenir. Rozetler isminin yanında görünür.</div>';
    GROUPS.forEach(function (g) {
      h += '<div class="eksq-group"><h4>' + esc(g.title) + '</h4><div class="eksq-grid">';
      g.items.forEach(function (r) {
        h += '<div class="eksq-role"><span class="eksq-rb" style="background:' + (TONE_BG[r.t] || '#56637d') + '">' + esc(r.b) + '</span><div><b>' + esc(r.l) + '</b><span>' + esc(r.d) + '</span></div></div>';
      });
      h += '</div></div>';
    });
    return h;
  }

  function authHtml() {
    var f = state.flow, s = state.step;
    var h = '<div class="eksq-note">Yetkili girişi adım adım yapılır. İzin şifresinin gelmesi <b>3–5 gün</b> sürebilir; bu sürede ders çalışmaya devam edebilirsin.</div>';
    h += '<div class="eksq-steps">' + STEPS.map(function (st, i) {
      var cls = i < s ? 'done' : (i === s ? 'active' : '');
      return '<div class="eksq-step ' + cls + '"><span class="n">' + (i < s ? '✓' : (i + 1)) + '</span><div><b>' + esc(st.t) + '</b><span>' + esc(st.d) + '</span></div></div>';
    }).join('') + '</div>';

    if (s === 0) h += '<div class="eksq-group"><h4>Adın Soyadın</h4><input class="eksq-input" style="width:100%" id="eksqName" maxlength="30" value="' + esc(f.name) + '" placeholder="Ör. Elif Yılmaz"></div>';
    else if (s === 1) h += '<div class="eksq-group"><h4>E-posta</h4><input class="eksq-input" style="width:100%" id="eksqEmail" type="email" maxlength="60" value="' + esc(f.email) + '" placeholder="ornek@eposta.com"></div>';
    else if (s === 2) h += '<div class="eksq-group"><h4>Şifre (en az 6 karakter)</h4><input class="eksq-input" style="width:100%" id="eksqPw" type="password" maxlength="40" placeholder="••••••"></div>';
    else if (s === 3) h += '<div class="eksq-group"><div class="eksq-note">Tek kullanımlık izin şifresinin onayı <b>3–5 gün</b> sürebilir.</div>' +
      '<h4>Tam Hesap İzin Şifresi</h4><input class="eksq-input" style="width:100%;margin-bottom:8px" id="eksqConsent" maxlength="30" value="' + esc(f.consent) + '" placeholder="Öğretmenin verdiği izin şifresi">' +
      '<h4>SMS Şifresi</h4><input class="eksq-input" style="width:100%" id="eksqSmsPw" maxlength="30" value="' + esc(f.smsPw) + '" placeholder="SMS ile gelen şifre"></div>';
    else if (s === 4) h += '<div class="eksq-group"><h4>SMS Kodu (6 hane)</h4><input class="eksq-input" style="width:100%" id="eksqSms" maxlength="6" inputmode="numeric" placeholder="123456"><div class="eksq-note" style="margin-top:8px">Demo kodu: <b>123456</b></div></div>';
    else if (s === 5) h += '<div class="eksq-group"><h4>Yüz Doğrulama</h4><div class="eksq-row"><button type="button" class="eksq-btn" id="eksqFace">Yüz doğrulamayı başlat (demo)</button><span style="font-size:12.5px;color:#93a3c2">' + (f.face ? '✔ Tamamlandı' : 'Henüz yapılmadı') + '</span></div></div>';
    else h += '<div class="eksq-note"><b>Özet:</b> ' + esc(f.name || '—') + ' · ' + esc(f.email || '—') + ' · şifre ' + (f.pw ? 'belirlendi' : '—') + ' · izin şifresi ' + (f.consent ? 'girildi' : '—') + ' · SMS ' + (f.sms ? 'doğrulandı' : '—') + ' · yüz doğrulama ' + (f.face ? 'tamamlandı' : '—') + '</div>';

    h += '<div class="eksq-row">' + (s > 0 ? '<button type="button" class="eksq-btn" id="eksqBack">← Geri</button>' : '') +
      '<button type="button" class="eksq-btn primary" id="eksqNext">' + (s === STEPS.length - 1 ? 'İstek Gönder' : 'Devam Et →') + '</button></div>';
    return h;
  }

  function reportHtml() {
    var r = state.rep;
    var h = '<div class="eksq-warn">' + WARN + '</div>';
    h += '<form id="eksqRepForm" autocomplete="off"><div class="eksq-split">' +
      '<div class="eksq-group"><h4>Suçlu / Raporlanan Kişi</h4><input class="eksq-input" style="width:100%" id="eksqRepTarget" maxlength="40" value="' + esc(r.target) + '" placeholder="Örn. Ahmet367"></div>' +
      '<div class="eksq-group"><h4>Sebep</h4><select class="eksq-input" style="width:100%" id="eksqRepReason">' + REASONS.map(function (x) { return '<option' + (x === r.reason ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></div>' +
      '</div><div class="eksq-group"><h4>Açıklama (isteğe bağlı)</h4><textarea class="eksq-input" style="width:100%;min-height:70px" id="eksqRepNote" maxlength="300" placeholder="Ne oldu? Kısaca yaz. Örn. küfür etti.">' + esc(r.note) + '</textarea></div>' +
      '<div class="eksq-row"><button type="submit" class="eksq-btn danger">Şikâyet Et</button></div></form>';

    h += '<h4 style="margin:14px 0 6px;font-size:12px;color:#93a3c2;letter-spacing:.06em;text-transform:uppercase">Şikâyetlerim (' + state.complaints.length + ')</h4><div class="eksq-list">';
    if (!state.complaints.length) h += '<div class="eksq-empty">Henüz şikâyetin yok. Bir kullanıcının yanındaki kırmızı R ile şikâyet edebilirsin.</div>';
    else h += state.complaints.map(function (c) {
      return '<div class="eksq-msg"><span class="eksq-rb" style="background:#ef5350">R</span><div class="b"><div class="m"><b>' + esc(c.target) + '</b><span>' + esc(c.reason) + '</span><span>' + new Date(c.at).toLocaleString('tr-TR') + '</span></div>' +
        (c.note ? '<div class="t">' + esc(c.note) + '</div>' : '') + '<div class="m">Durum: ' + esc(c.status) + '</div></div></div>';
    }).join('');
    h += '</div>';
    return h;
  }

  function cooldownLeft() { return Math.max(0, 5 - Math.floor((Date.now() - state.lastSent) / 1000)); }
  function cooling() { return state.lastSent > 0 && Date.now() - state.lastSent < 5000; }

  function dershaneHtml() {
    var cool = cooling(), left = cooldownLeft();
    var h = '<div class="eksq-note">Yazılı Sohbet Dershane: mesajlar arasında <b>5 saniye</b> bekleme süresi vardır. Her mesajın yanındaki kırmızı <b>R</b> ile şikâyet edebilirsin (aynı kural sesli ve görüntülü odalar için de geçerlidir).</div>';
    h += '<div class="eksq-list" style="max-height:260px">' + state.msgs.map(function (m) {
      var c = state.complaints.filter(function (x) { return x.target === m.name; }).length;
      return '<div class="eksq-msg"><div class="b"><div class="m"><b>' + esc(m.name) + '</b><span>· ' + esc(m.rank) + '</span><span>· ' + fmtTime(m.at) + '</span></div>' +
        '<div class="t">' + esc(m.text) + '</div>' + (c ? '<div class="m">Bu kişi için ' + c + ' şikâyetin var</div>' : '') + '</div>' +
        '<button type="button" class="eksq-r" data-report="' + esc(m.name) + '" title="Şikâyet et (R)">R</button></div>';
    }).join('') + '</div>';
    h += '<form class="eksq-row" id="eksqChatForm" autocomplete="off"><input class="eksq-input" style="flex:1;min-width:200px" id="eksqChatInput" maxlength="300" value="' + esc(state.chatDraft) + '" placeholder="' + (cool ? 'Bekleme süresi: ' + left + ' sn' : 'Dershane sohbetine yaz… (5 sn bekleme süresi)') + '">' +
      '<button type="submit" class="eksq-btn primary" id="eksqChatSend"' + (cool ? ' disabled' : '') + '>' + (cool ? 'Bekle ' + left + ' sn' : 'Gönder') + '</button></form>';
    return h;
  }

  function modHtml() {
    var h = '<div class="eksq-warn">Öğrenciler mod indiremez veya yükleyemez. Modlama yalnızca Yüksek Yetki, Yetkili, Admin (A) ve Admin Yardımcısı (Y) içindir; etkisi yalnızca çalıştıran yetkilide görünür.</div>';
    if (!state.modOpen) {
      h += '<div class="eksq-note">Paneli açmak için yetkili kodunu gir. (Demo kod: <b>' + MOD_CODE + '</b>)</div>' +
        '<div class="eksq-row"><input class="eksq-input" id="eksqModCode" maxlength="20" value="' + esc(state.modCode) + '" placeholder="Yetkili kodu"><button type="button" class="eksq-btn primary" id="eksqModUnlock">Yetki panelini aç</button></div>';
      return h;
    }
    h += '<div class="eksq-split"><div><h4 style="font-size:12px;color:#93a3c2;letter-spacing:.06em;text-transform:uppercase">Öğrenci listesi (10)</h4>';
    STUDENTS.forEach(function (n) {
      h += '<div class="eksq-stu' + (state.selStudent === n ? ' sel' : '') + '" data-stu="' + esc(n) + '"><span class="eksq-rb" style="width:22px;height:22px;font-size:9px;background:#2fbf82">Ö</span><span style="flex:1">' + esc(n) + '</span>' +
        (state.studentState[n] ? '<span style="font-size:11px;color:#ffb3b1">' + esc(state.studentState[n]) + '</span>' : '') + '</div>';
    });
    h += '</div><div><h4 style="font-size:12px;color:#93a3c2;letter-spacing:.06em;text-transform:uppercase">İşlemler</h4>' +
      '<div class="eksq-row" style="margin-top:4px"><button type="button" class="eksq-btn" id="eksqKick"' + (state.selStudent ? '' : ' disabled') + '>Kullanıcı At</button>' +
      '<button type="button" class="eksq-btn danger" id="eksqBan"' + (state.selStudent ? '' : ' disabled') + '>Kullanıcı Yasakla</button></div>' +
      '<h4 style="margin-top:12px;font-size:12px;color:#93a3c2;letter-spacing:.06em;text-transform:uppercase">Mod çalıştır (.html / .txt)</h4>' +
      '<textarea class="eksq-input" style="width:100%;min-height:90px" id="eksqModText" placeholder="<p>Merhaba mod</p> veya panel rengini değiştir">' + esc(state.modText) + '</textarea>' +
      '<div class="eksq-row"><button type="button" class="eksq-btn primary" id="eksqModRun">Mod olarak çalıştır</button><button type="button" class="eksq-btn" id="eksqModReset">Sıfırla</button></div>' +
      (state.modOut ? '<div class="eksq-note" style="margin-top:8px">' + esc(state.modOut) + '</div>' : '') +
      '<div class="eksq-note" style="margin-top:8px">Mod Shop: etkileşimli modlar (panel rengi, kısayollar, ses/yazı tipi değiştirici, yeni çevrimdışı soru veya kitap ekleme testleri).</div></div></div>';
    return h;
  }

  /* ---- açma / kapatma ---- */
  var overlay = null;

  function close() {
    state.open = false;
    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
    overlay = null;
  }

  function open() {
    injectCss();
    state.open = true;
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'eksq-overlay';
      overlay.id = 'eksqOverlay';
      document.body.appendChild(overlay);
      overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    }
    render();
  }

  function render() {
    if (!overlay) return;
    var dark = state.tone !== 'acik';
    var tabs = [
      ['ranks', '🎖️ Rütbe kılavuzu'],
      ['authflow', '🔐 Yetkili giriş akışı'],
      ['report', '🚨 Şikâyet (R)'],
      ['dershane', '💬 Yazılı Sohbet Dershane'],
      ['mod', '🛠️ Modlama & Yetki']
    ];
    var body = state.tab === 'ranks' ? ranksHtml()
      : state.tab === 'authflow' ? authHtml()
      : state.tab === 'report' ? reportHtml()
      : state.tab === 'dershane' ? dershaneHtml()
      : modHtml();

    overlay.innerHTML = '<div class="eksq-modal" role="dialog" aria-modal="true" aria-label="Eksik kalanlar" style="' + (dark ? '' : 'background:#f3f7ff;color:#101a2d;border-color:#c4d2ef') + '">' +
      '<div class="eksq-head"><h3>🧩 Eksik kalanlar</h3><button type="button" class="eksq-x" data-close aria-label="Kapat">✕</button></div>' +
      '<div class="eksq-tabs">' + tabs.map(function (t) { return '<button type="button" class="eksq-tab' + (state.tab === t[0] ? ' active' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="eksq-body" id="eksqBody">' + body + '</div></div>';
    bind();
  }

  /* ---- olaylar ---- */
  function bind() {
    if (!overlay) return;
    overlay.querySelectorAll('[data-tab]').forEach(function (b) {
      b.addEventListener('click', function () { state.tab = b.getAttribute('data-tab'); render(); });
    });
    overlay.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', close); });

    /* şikâyet formu */
    var rf = overlay.querySelector('#eksqRepForm');
    if (rf) rf.addEventListener('submit', function (e) {
      e.preventDefault();
      var target = (overlay.querySelector('#eksqRepTarget').value || '').trim();
      var reason = overlay.querySelector('#eksqRepReason').value;
      var note = (overlay.querySelector('#eksqRepNote').value || '').trim();
      if (!target) { toast('Raporlanan kişinin adını yaz (örn. Ahmet367).'); return; }
      var dayAgo = Date.now() - 86400000;
      var today = state.complaints.filter(function (c) { return c.at > dayAgo; }).length;
      state.complaints.unshift({ id: uid(), target: target.slice(0, 40), reason: reason, note: note.slice(0, 300), at: Date.now(), status: 'İnceleniyor' });
      state.complaints = state.complaints.slice(0, 60);
      writeLS('oh_complaints_v1', state.complaints);
      state.rep = { target: '', reason: REASONS[0], note: '' };
      if (today + 1 >= 5) toast('24 saat içinde 5 şikâyet: lüzumsuz şikâyet nedeniyle 1 hafta ban uygulandı.');
      else toast('Şikâyetin alındı. Yetkililer inceleyecek.');
      render();
    });

    /* dershane sohbeti */
    var cf = overlay.querySelector('#eksqChatForm');
    if (cf) {
      var input = overlay.querySelector('#eksqChatInput');
      input.addEventListener('input', function () { state.chatDraft = input.value; });
      cf.addEventListener('submit', function (e) {
        e.preventDefault();
        var text = (input.value || '').trim();
        if (!text) return;
        if (cooling()) { toast('Bekleme süresi: ' + cooldownLeft() + ' saniye daha bekle.'); return; }
        state.msgs.push({ id: uid(), name: 'Sen', rank: 'Öğrenci', text: text.slice(0, 300), at: Date.now() });
        state.msgs = state.msgs.slice(-80);
        writeLS('oh_dershane_v1', state.msgs);
        state.lastSent = Date.now();
        state.chatDraft = '';
        render();
      });
    }
    overlay.querySelectorAll('[data-report]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.rep.target = b.getAttribute('data-report');
        state.tab = 'report';
        render();
        toast('Şikâyet alanı açıldı: ' + state.rep.target);
      });
    });

    /* yetkili giriş akışı */
    var nx = overlay.querySelector('#eksqNext');
    if (nx) nx.addEventListener('click', nextStep);
    var bk = overlay.querySelector('#eksqBack');
    if (bk) bk.addEventListener('click', function () { state.step = Math.max(0, state.step - 1); render(); });
    var fc = overlay.querySelector('#eksqFace');
    if (fc) fc.addEventListener('click', function () { state.flow.face = true; toast('✔ Yüz doğrulama tamamlandı (demo).'); render(); });
    ['eksqName', 'eksqEmail', 'eksqPw', 'eksqConsent', 'eksqSmsPw', 'eksqSms'].forEach(function (id) {
      var el = overlay.querySelector('#' + id);
      if (!el) return;
      el.addEventListener('input', function () {
        var key = id.replace('eksq', ''); key = key.charAt(0).toLowerCase() + key.slice(1);
        state.flow[key] = el.value;
      });
    });

    /* modlama */
    var mc = overlay.querySelector('#eksqModCode');
    if (mc) mc.addEventListener('input', function () { state.modCode = mc.value; });
    var mu = overlay.querySelector('#eksqModUnlock');
    if (mu) mu.addEventListener('click', function () {
      if ((state.modCode || '').trim().toUpperCase() !== MOD_CODE) { toast('Yetkili kodu doğru değil. (Demo: ' + MOD_CODE + ')'); return; }
      state.modOpen = true; toast('Modlama paneli açıldı — yalnızca sende görünür.'); render();
    });
    overlay.querySelectorAll('[data-stu]').forEach(function (el) {
      el.addEventListener('click', function () { state.selStudent = el.getAttribute('data-stu'); render(); });
    });
    var kick = overlay.querySelector('#eksqKick');
    if (kick) kick.addEventListener('click', function () { if (state.selStudent) { state.studentState[state.selStudent] = 'Atıldı'; toast(state.selStudent + ' kullanıcısı odadan atıldı (demo).'); render(); } });
    var ban = overlay.querySelector('#eksqBan');
    if (ban) ban.addEventListener('click', function () { if (state.selStudent) { state.studentState[state.selStudent] = 'Yasaklı'; toast(state.selStudent + ' yasaklandı (demo).'); render(); } });
    var mt = overlay.querySelector('#eksqModText');
    if (mt) mt.addEventListener('input', function () { state.modText = mt.value; });
    var run = overlay.querySelector('#eksqModRun');
    if (run) run.addEventListener('click', function () {
      var txt = (state.modText || '').trim();
      if (!txt) { toast('Test edilecek kodu (.html / .txt) yapıştır.'); return; }
      if (/renk|tema|koyu|açık|acik/i.test(txt)) {
        state.tone = state.tone === 'koyu' ? 'acik' : 'koyu';
        state.modOut = 'Mod çalıştırıldı: panel tonu değiştirildi (yalnızca sende).';
      } else {
        state.modOut = 'Mod çalıştırıldı (izole test). Çıktı: ' + txt.slice(0, 120) + (txt.length > 120 ? '…' : '');
      }
      toast('Mod çalıştırıldı — başka kullanıcılar etkilenmez.');
      render();
    });
    var rst = overlay.querySelector('#eksqModReset');
    if (rst) rst.addEventListener('click', function () { state.tone = 'koyu'; state.modOut = ''; state.modText = ''; render(); });
  }

  function nextStep() {
    var f = state.flow, s = state.step;
    var v = function (x) { return String(x || '').trim(); };
    if (s === 0 && v(f.name).length < 2) { toast('Adını yazmalısın (en az 2 harf).'); return; }
    if (s === 1 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v(f.email))) { toast('Geçerli bir e-posta adresi gir.'); return; }
    if (s === 2 && (f.pw || '').length < 6) { toast('Şifre en az 6 karakter olmalı.'); return; }
    if (s === 3 && (!v(f.consent) || !v(f.smsPw))) { toast('Tam Hesap İzin Şifresi ve SMS Şifresi alanları doldurulmalı.'); return; }
    if (s === 4) {
      if (!/^\d{6}$/.test(v(f.sms))) { toast('SMS kodu 6 haneli olmalı (demo: 123456).'); return; }
      if (v(f.sms) !== '123456') { toast('Kod hatalı. Demo kodu: 123456'); return; }
    }
    if (s === 5 && !f.face) { toast('Önce yüz doğrulamayı tamamla.'); return; }
    if (s === STEPS.length - 1) {
      var list = readLS('oh_requests_v1', []);
      list.push({ name: f.name, email: f.email, at: Date.now(), status: 'İnceleniyor (3–5 gün)' });
      writeLS('oh_requests_v1', list.slice(-30));
      toast('İstek gönderildi. İzin şifresinin onayı 3–5 gün sürebilir.');
      state.step = 0;
      state.flow = { name: '', email: '', pw: '', consent: '', smsPw: '', sms: '', face: false };
      render();
      return;
    }
    state.step = Math.min(STEPS.length - 1, s + 1);
    render();
  }

  /* ---- başlat ---- */
  function start() {
    injectCss();
    if (document.getElementById('eksqLaunch')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'eksqLaunch';
    btn.className = 'eksq-launch';
    btn.textContent = '🧩 Eksik kalanlar';
    btn.addEventListener('click', open);
    document.body.appendChild(btn);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && state.open) close();
    });
    /* dershane cooldown sayacı */
    setInterval(function () {
      if (!state.open || state.tab !== 'dershane') return;
      var send = document.getElementById('eksqChatSend');
      var inp = document.getElementById('eksqChatInput');
      if (!send) return;
      var cool = cooling(), left = cooldownLeft();
      if (cool) {
        send.disabled = true; send.textContent = 'Bekle ' + left + ' sn';
        if (inp) inp.placeholder = 'Bekleme süresi: ' + left + ' sn';
      } else if (send.disabled) {
        send.disabled = false; send.textContent = 'Gönder';
        if (inp) inp.placeholder = 'Dershane sohbetine yaz… (5 sn bekleme süresi)';
      }
    }, 500);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
