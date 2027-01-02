/* ============================================================
   ÖĞRENCİ HAYATI — Rütbe kılavuzu, yetkili giriş akışı,
   şikâyet (kırmızı R) paneli ve demo yetki değiştirme.
   ============================================================ */
(function () {
  'use strict';
  var OH = window.OH;
  var esc = OH.esc;
  var DEMO_CODE = 'NEH-YETKI';   // bu sürümde yetkili girişini denemek için demo kodu

  function $(id) { return document.getElementById(id); }

  /* ---------------- 1) Rütbe kılavuzu ---------------- */
  function renderGuide() {
    var box = $('rankGuide'); if (!box) return;
    var groups = ['Yönetim ve Temel', 'Öğretmen Branşları', 'Ciddi ve Yasaklama Yetkisi (KIRMIZI)', 'Öğrenci', 'Veli'];
    var h = '';
    groups.forEach(function (g) {
      h += '<div class="rank-group"><h3>' + esc(g) + '</h3><div class="rank-grid">';
      if (g === 'Öğrenci') {
        OH.STUDENT_RANKS.slice().reverse().forEach(function (r) {
          h += '<div class="rank-card"><span class="rb ' + r.tone + '">' + esc(r.badge) + '</span><div><b>' + esc(r.label) + '</b><span>' + esc(r.desc) + '</span></div></div>';
        });
        h += '<div class="rank-card"><span class="rb ' + OH.CEZALI.tone + '">' + esc(OH.CEZALI.badge) + '</span><div><b>' + esc(OH.CEZALI.label) + '</b><span>' + esc(OH.CEZALI.desc) + '</span></div></div>';
      } else {
        Object.keys(OH.ROLE_LIST).forEach(function (k) {
          var r = OH.ROLE_LIST[k];
          if (r.group !== g) return;
          h += '<div class="rank-card"><span class="rb ' + r.tone + '">' + esc(r.badge) + '</span><div><b>' + esc(r.label) + '</b><span>' + esc(r.desc) + '</span></div></div>';
        });
      }
      h += '</div></div>';
    });
    h += '<div class="rank-group"><h3>Otomasyon Botları (turuncu)</h3><div class="rank-grid">';
    OH.BOTS.forEach(function (b) {
      h += '<div class="rank-card"><span class="rb orange">' + b.icon + '</span><div><b>' + esc(b.label) + '</b><span>' + esc(b.desc) + '</span></div></div>';
    });
    h += '</div></div>';
    box.innerHTML = h;
  }

  /* ---------------- 2) Yetkili giriş akışı ---------------- */
  var flow = { step: 0, data: { name: '', email: '', pw: '', consent: '', sms: '', face: false, requested: false } };
  var STEPS = [
    { t: 'Öğrenci Hesabı Açın', d: 'Adını yaz; hesabın bu cihazda oluşturulur.' },
    { t: 'E-posta / Google ile Giriş', d: 'E-posta adresini gir ya da Google ile girişi seç (bu sürümde demo).' },
    { t: 'Şifre', d: 'En az 6 karakterli bir şifre belirle.' },
    { t: 'İzin Şifresi', d: 'Tam Hesap İzin Şifresi ve SMS Şifresi alanlarını doldur. Onay 3–5 gün sürebilir.' },
    { t: 'SMS Kodu', d: 'Telefonuna gelen 6 haneli kodu gir (demo kod: 123456).' },
    { t: 'Yüz Doğrulama', d: 'Yüz doğrulamayı başlat (bu sürümde demo).' },
    { t: 'İstek Gönder', d: 'Bilgilerini kontrol et ve isteğini gönder.' }
  ];

  function renderFlow() {
    var box = $('loginFlow'); if (!box) return;
    var s = STEPS[flow.step];
    var h = '<div class="card-head"><h2>Yetkili Giriş Akışı</h2><span class="muted small">Adım ' + (flow.step + 1) + ' / ' + STEPS.length + '</span></div>';
    h += '<div class="steps">' + STEPS.map(function (st, i) {
      var cls = i < flow.step ? 'done' : (i === flow.step ? 'active' : '');
      return '<div class="step ' + cls + '"><span class="num">' + (i < flow.step ? '✓' : (i + 1)) + '</span><div><b>' + esc(st.t) + '</b><span>' + esc(st.d) + '</span></div></div>';
    }).join('') + '</div>';

    h += '<div style="margin-top:10px">';
    if (flow.step === 0) {
      h += '<label class="field"><span>Adın Soyadın</span><input type="text" id="fName" maxlength="30" value="' + esc(flow.data.name) + '" placeholder="Ör. Elif Yılmaz"></label>';
    } else if (flow.step === 1) {
      h += '<label class="field"><span>E-posta</span><input type="email" id="fEmail" maxlength="60" value="' + esc(flow.data.email) + '" placeholder="ornek@eposta.com"></label>' +
        '<button class="btn btn-sm" type="button" id="fGoogle">Google ile Giriş (demo)</button>';
    } else if (flow.step === 2) {
      h += '<label class="field"><span>Şifre (en az 6 karakter)</span><input type="password" id="fPw" maxlength="40" placeholder="••••••"></label>';
    } else if (flow.step === 3) {
      h += '<div class="note warn small">İzin şifresinin onaylanması <b>3–5 gün</b> sürebilir. Bu süre içinde ders çalışmaya devam edebilirsin.</div>' +
        '<label class="field"><span>Tam Hesap İzin Şifresi</span><input type="text" id="fConsent" maxlength="30" value="' + esc(flow.data.consent) + '" placeholder="Öğretmenin verdiği izin şifresi"></label>' +
        '<label class="field"><span>SMS Şifresi</span><input type="text" id="fSmsPw" maxlength="30" placeholder="SMS ile gelen şifre"></label>';
    } else if (flow.step === 4) {
      h += '<label class="field"><span>SMS Kodu (6 hane)</span><input type="text" id="fSms" maxlength="6" inputmode="numeric" placeholder="123456"></label><p class="muted small">Demo kodu: <b>123456</b></p>';
    } else if (flow.step === 5) {
      h += '<p class="muted small">Yüz doğrulama: kameran açılır, yüzün cihazında taranır (demo; görüntü kaydedilmez).</p>' +
        '<button class="btn" type="button" id="fFace">Yüz doğrulamayı başlat (demo)</button><p id="fFaceMsg" class="small muted"></p>';
    } else {
      h += '<div class="note small"><b>Özet:</b> ' + esc(flow.data.name || '—') + ' · ' + esc(flow.data.email || '—') + ' · şifre ' + (flow.data.pw ? 'belirlendi' : '—') + ' · izin şifresi ' + (flow.data.consent ? 'girildi' : '—') + ' · SMS ' + (flow.data.sms ? 'doğrulandı' : '—') + ' · yüz doğrulama ' + (flow.data.face ? 'tamamlandı' : '—') + '</div>' +
        '<p class="muted small">İstek gönderildiğinde hesabın bu cihazda “Öğrenci” olarak etkinleşir; yetkiler cihaz hafızasında tutulur.</p>';
    }
    h += '</div>';

    h += '<div class="row" style="margin-top:12px">' +
      (flow.step > 0 ? '<button class="btn btn-ghost" type="button" id="fPrev">← Geri</button>' : '') +
      '<button class="btn btn-primary" type="button" id="fNext">' + (flow.step === STEPS.length - 1 ? 'İstek Gönder' : 'Devam Et →') + '</button>' +
      (flow.step === 0 ? '<span class="muted small">Zaten hesabın var mı? Aşağıdaki yetkili girişini kullan.</span>' : '') + '</div>';

    /* demo yetki değiştirme */
    h += '<hr style="border:0;border-top:1px solid var(--line);margin:16px 0">' +
      '<h3 style="font-size:14px;margin-bottom:6px">Yetkili Girişi (demo)</h3>' +
      '<p class="muted small">Bu sürümde girişler cihaz içinde simüle edilir. Panel yetkilerini denemek için rütbe seç ve demo kodu gir: <b class="mono">' + DEMO_CODE + '</b> (yalnızca yetkili rütbeler için).</p>' +
      '<div class="row"><select id="roleSel" style="flex:1;min-width:150px" aria-label="Rütbe seç">' +
      ['ogrenci', 'misafir', 'maviDaire', 'ogretmenM', 'ogretmenF', 'ogretmenT', 'ogretmenI', 'ogretmenInk', 'ogretmenD', 'idare', 'veli', 'yetkili', 'yuksekYetki', 'admin', 'adminYardimcisi', 'hakim', 'guvenlik'].map(function (k) {
        var r = OH.ROLE_LIST[k];
        return '<option value="' + k + '"' + (OH.state.profile.role === k ? ' selected' : '') + '>' + esc(r.label) + ' (' + esc(r.badge) + ')</option>';
      }).join('') + '</select></div>' +
      '<div class="row" style="margin-top:8px"><input type="text" id="roleCode" placeholder="Demo kodu" style="flex:1;min-width:150px" aria-label="Demo kodu"><button class="btn" type="button" id="roleApply">Rütbeyi uygula</button>' +
      '<button class="btn btn-ghost" type="button" id="roleReset">Öğrenciye dön</button></div>';

    box.innerHTML = h;
    bindFlow();
  }

  function bindFlow() {
    var box = $('loginFlow'); if (!box) return;
    var nx = box.querySelector('#fNext'), pv = box.querySelector('#fPrev');
    if (pv) pv.addEventListener('click', function () { flow.step = Math.max(0, flow.step - 1); renderFlow(); });
    if (nx) nx.addEventListener('click', nextStep);
    var g = box.querySelector('#fGoogle');
    if (g) g.addEventListener('click', function () { var e = box.querySelector('#fEmail'); if (e && !e.value.trim()) e.value = 'ogrenci@gmail.com'; OH.toast('Google ile giriş demo olarak seçildi.', 'info'); });
    var fb = box.querySelector('#fFace');
    if (fb) fb.addEventListener('click', function () {
      var m = box.querySelector('#fFaceMsg'); if (m) m.textContent = 'Yüz taranıyor…';
      setTimeout(function () { flow.data.face = true; if (m) m.textContent = '✔ Yüz doğrulama tamamlandı.'; }, 1000);
    });
    var apply = box.querySelector('#roleApply');
    if (apply) apply.addEventListener('click', function () {
      var role = box.querySelector('#roleSel').value, code = (box.querySelector('#roleCode').value || '').trim().toUpperCase();
      var privileged = ['yetkili', 'yuksekYetki', 'admin', 'adminYardimcisi', 'hakim', 'guvenlik', 'idare'].indexOf(role) >= 0;
      if (privileged && code !== DEMO_CODE) { OH.toast('Yetkili rütbeler için doğru izin şifresi gerekli.', 'bad'); return; }
      OH.state.profile.role = role; OH.save();
      var lbl = OH.ROLE_LIST[role] ? OH.ROLE_LIST[role].label : role;
      OH.toast('Rütbe değiştirildi: ' + lbl + (privileged ? ' (demo yetkili girişi)' : ''), 'good');
      renderFlow(); if (window.OHApp) OHApp.refresh();
    });
    var reset = box.querySelector('#roleReset');
    if (reset) reset.addEventListener('click', function () { OH.state.profile.role = 'ogrenci'; OH.save(); renderFlow(); OH.toast('Öğrenci rütbesine dönüldü.', 'info'); if (window.OHApp) OHApp.refresh(); });
  }

  function nextStep() {
    var box = $('loginFlow'), d = flow.data;
    var v = function (id) { var e = box.querySelector(id); return e ? e.value.trim() : ''; };
    if (flow.step === 0) { d.name = v('#fName'); if (d.name.length < 2) { OH.toast('Adını yazmalısın (en az 2 harf).', 'warn'); return; } }
    else if (flow.step === 1) { d.email = v('#fEmail'); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) { OH.toast('Geçerli bir e-posta adresi gir.', 'warn'); return; } }
    else if (flow.step === 2) { d.pw = v('#fPw'); if (d.pw.length < 6) { OH.toast('Şifre en az 6 karakter olmalı.', 'warn'); return; } }
    else if (flow.step === 3) { d.consent = v('#fConsent'); if (!d.consent) { OH.toast('Tam Hesap İzin Şifresi alanı boş olamaz.', 'warn'); return; } }
    else if (flow.step === 4) { d.sms = v('#fSms'); if (!/^\d{6}$/.test(d.sms)) { OH.toast('SMS kodu 6 haneli olmalı (demo: 123456).', 'warn'); return; } if (d.sms !== '123456') { OH.toast('Kod hatalı. Demo kodu: 123456', 'bad'); return; } }
    else if (flow.step === 5) { if (!d.face) { OH.toast('Önce yüz doğrulamayı tamamla.', 'warn'); return; } }
    else {
      /* son adım: isteği gönder */
      if (OH.state.profile.role === 'ogrenci' && d.name) { OH.state.profile.name = d.name; }
      OH.save();
      try {
        var list = JSON.parse(localStorage.getItem('oh_requests_v1') || '[]');
        list.push({ name: d.name, email: d.email, at: Date.now(), status: 'İnceleniyor (3–5 gün)' });
        localStorage.setItem('oh_requests_v1', JSON.stringify(list));
      } catch (e) {}
      OH.toast('İstek gönderildi. İzin şifresi 3–5 gün içinde değerlendirilir.', 'good');
      flow = { step: 0, data: { name: '', email: '', pw: '', consent: '', sms: '', face: false, requested: false } };
      renderFlow(); if (window.OHApp) OHApp.refresh();
      return;
    }
    flow.step = Math.min(STEPS.length - 1, flow.step + 1);
    renderFlow();
  }

  /* ---------------- 3) Şikâyet sistemi ---------------- */
  var REASONS = ['Küfür / hakaret', 'Tehdit veya zorbalık', 'Spam / reklam', 'Ders düzenini bozma', 'Uygunsuz içerik', 'Diğer'];

  function openReport(targetName) {
    OH.openModal({
      title: 'Şikâyet Et — ' + (targetName || 'Kullanıcı'),
      bodyHtml:
        '<div class="note bad small">Dikkat! Lüzumsuz yere şikâyet etmek 1 hafta ban sebebidir!</div>' +
        '<label class="field" style="margin-top:12px"><span>Suçlu / Raporlanan Kişi</span><input type="text" id="repTarget" maxlength="40" value="' + esc(targetName || '') + '"></label>' +
        '<label class="field"><span>Sebep</span><select id="repReason">' + REASONS.map(function (r) { return '<option>' + esc(r) + '</option>'; }).join('') + '</select></label>' +
        '<label class="field"><span>Açıklama (isteğe bağlı)</span><textarea id="repNote" maxlength="300" placeholder="Ne oldu? Kısaca yaz."></textarea></label>',
      footHtml: '<button class="btn" data-close type="button">Vazgeç</button><button class="btn btn-danger" id="repSend" type="button">Şikâyet Et</button>',
      onMount: function (m) {
        m.querySelector('#repSend').addEventListener('click', function () {
          var target = m.querySelector('#repTarget').value.trim();
          var reason = m.querySelector('#repReason').value;
          var note = m.querySelector('#repNote').value.trim();
          if (!target) { OH.toast('Raporlanan kişinin adını yaz.', 'warn'); return; }
          var st = OH.state;
          var dayAgo = Date.now() - 86400000;
          var todayCount = (st.complaints || []).filter(function (c) { return c.at > dayAgo; }).length;
          st.complaints = st.complaints || [];
          st.complaints.push({ id: OH.uid(), target: target, reason: reason, note: note, at: Date.now(), status: 'İnceleniyor' });
          if (todayCount + 1 >= 5) {
            st.bannedUntil = Date.now() + 7 * 86400000;
            OH.toast('24 saat içinde 5 şikâyet: lüzumsuz şikâyet nedeniyle 1 hafta ban uygulandı.', 'bad');
          } else {
            OH.toast('Şikâyetin alındı. Yetkililer inceleyecek.', 'good');
          }
          OH.save();
          if (window.OHFirebase && typeof window.OHFirebase.reportComplaint === 'function') {
            window.OHFirebase.reportComplaint({ target: target, reason: reason, note: note });
          }
          OH.closeModal(); renderComplaints();
          if (window.OHApp) OHApp.refresh();
        });
      }
    });
  }

  function renderComplaints() {
    var box = $('complaintBox'); if (!box) return;
    var list = (OH.state.complaints || []).slice().reverse();
    var h = '<div class="card-head"><h2>Şikâyetlerim</h2><button class="btn btn-sm btn-danger" type="button" id="newComplaint">R — Yeni şikâyet</button></div>' +
      '<div class="note bad small">Dikkat! Lüzumsuz yere şikâyet etmek 1 hafta ban sebebidir! Aynı kişiyi sebepsiz yere satır satır şikâyet etme.</div>' +
      '<div class="scroll-list" style="margin-top:10px;max-height:260px">';
    if (!list.length) h += '<div class="empty">Henüz şikâyetin yok. Bir kullanıcının ya da mesajın yanındaki kırmızı <b>R</b> düğmesi ile şikâyet edebilirsin.</div>';
    else list.forEach(function (c) {
      h += '<div class="msg-item"><span class="rb sm red">R</span><div class="body"><div class="meta"><b>' + esc(c.target) + '</b><span>' + esc(c.reason) + '</span><span>' + new Date(c.at).toLocaleString('tr-TR') + '</span></div>' +
        (c.note ? '<div>' + esc(c.note) + '</div>' : '') + '<div class="small muted">Durum: ' + esc(c.status) + '</div></div></div>';
    });
    h += '</div>';
    box.innerHTML = h;
    var nb = box.querySelector('#newComplaint');
    if (nb) nb.addEventListener('click', function () { openReport(''); });
  }

  /* ---------------- dışa açılan ---------------- */
  function init() { renderGuide(); renderFlow(); renderComplaints(); if (window.OHLeaderboard) OHLeaderboard.refresh(); }

  window.OHReport = { open: openReport, REASONS: REASONS };
  window.OHRanks = { init: init, render: function () { renderGuide(); renderFlow(); renderComplaints(); if (window.OHLeaderboard) OHLeaderboard.refresh(); } };
})();
