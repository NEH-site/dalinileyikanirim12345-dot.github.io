/* ============================================================
   ÖĞRENCİ HAYATI — Modlama ve Yetki Paneli (yalnızca yetkililere)
   Sol: 10 öğrenci · Orta: Kullanıcı At/Yasakla, Mods, Özel Duyuru
   Sağ: Yetkilendirme, Yetkililer, Mod Shop · Alt: izole mod testi
   ============================================================ */
(function () {
  'use strict';
  var OH = window.OH;
  var esc = OH.esc;
  var MK = 'oh_mod_v1';

  var NAMES = ['Elif Yılmaz', 'Mert Kaya', 'Zeynep Demir', 'Ali Çelik', 'Fatma Şahin', 'Emre Aydın', 'Nisa Arslan', 'Yusuf Koç', 'Ece Doğan', 'Can Polat'];
  var SHOP = [
    { id: 'm_timer', name: 'Odak Zamanlayıcı Modu', desc: 'Odak sayacına 25 dakikalık uzun tur ekler.', price: 'Ücretsiz' },
    { id: 'm_counter', name: 'Soru Sayacı Modu', desc: 'Ana sayfada günlük soru hedefini gösterir.', price: 'Ücretsiz' },
    { id: 'm_theme', name: 'Gece Teması Modu', desc: 'Ekran parlaklığını azaltan tema.', price: 'Ücretsiz' },
    { id: 'm_coach', name: 'Koç Mesaj Paketi', desc: 'Koçlara 20 yeni motive cümlesi ekler.', price: 'Ücretsiz' }
  ];

  function load() {
    var base;
    try { base = JSON.parse(localStorage.getItem(MK) || 'null'); } catch (e) { base = null; }
    if (!base || !base.students) {
      base = {
        students: NAMES.map(function (n, i) { return { id: 's' + (i + 1), name: n, points: [40, 150, 90, 320, 610, 20, 700, 110, 260, 45][i], role: 'ogrenci', bannedUntil: 0, kicked: false }; }),
        mods: [{ id: 'm_timer', on: true }, { id: 'm_counter', on: true }],
        log: []
      };
      try { localStorage.setItem(MK, JSON.stringify(base)); } catch (e) {}
    }
    return base;
  }
  var M = load();
  function save() { try { localStorage.setItem(MK, JSON.stringify(M)); } catch (e) {} }
  function selected() { return M.students.find(function (s) { return s.id === sel; }); }
  var sel = null;

  function gate() {
    var p = document.getElementById('modGate'); if (!p) return;
    if (!OH.canMod()) {
      p.innerHTML = '<div class="card locked"><div class="big">🔒</div><h2>Bu alan yalnızca yetkililere özeldir</h2>' +
        '<p class="muted">Modlama ve Yetki Paneli; sadece <b>Yüksek Yetkili, Yetkili, Admin (A)</b> ve <b>Admin Yardımcısı (Y)</b> rütbelerine açıktır. Öğrenciler ve misafirler mod indiremez, yükleyemez veya çalıştıramaz.</p>' +
        '<p class="muted small">Şu anki rütben: <b>' + esc(OH.badge().label) + '</b>. Paneli denemek için “Rütbeler &amp; Giriş” ekranındaki <b>Yetkili Girişi (demo)</b> bölümünden yetkili bir rütbe seç.</p>' +
        '<a class="btn btn-primary" href="#/ranks" data-goto="ranks">Rütbeler &amp; Giriş’e git</a></div>';
      return;
    }
    render();
  }

  function statusOf(s) {
    if (s.bannedUntil && s.bannedUntil > Date.now()) return 'Yasaklı';
    if (s.kicked) return 'Atıldı';
    var r = OH.studentRank(s.points);
    return r.label;
  }

  function render() {
    var p = document.getElementById('modGate'); if (!p) return;
    if (!OH.canMod()) return gate();
    if (!sel || !selected()) sel = M.students[0].id;
    var s = selected();

    var left = '<div class="card"><div class="card-head"><h2>Öğrenciler</h2><span class="muted small">10 kişi</span></div><ul class="stud-list">' +
      M.students.map(function (x) {
        var banned = x.bannedUntil && x.bannedUntil > Date.now();
        return '<li class="' + (x.id === sel ? 'sel ' : '') + (banned ? 'banned' : '') + '" data-st="' + x.id + '">' +
          '<span class="rb sm ' + (banned ? 'red' : OH.studentRank(x.points).tone) + '">' + esc(banned ? 'CEZA' : OH.studentRank(x.points).badge) + '</span>' +
          '<span>' + esc(x.name) + '</span><span class="st">' + esc(statusOf(x)) + '</span></li>';
      }).join('') + '</ul></div>';

    var middle = '<div class="card"><div class="card-head"><h2>Seçili: ' + esc(s.name) + '</h2><span class="muted small">' + s.points + ' puan · ' + esc(statusOf(s)) + '</span></div>' +
      '<h3 style="font-size:14px;margin-bottom:6px">Kullanıcı At / Yasakla</h3>' +
      '<div class="row"><button class="btn btn-danger" type="button" id="mKick">Kullanıcı At</button>' +
      '<button class="btn btn-danger" type="button" id="mBan1">1 gün yasakla</button>' +
      '<button class="btn btn-danger" type="button" id="mBan7">1 hafta yasakla</button>' +
      '<button class="btn btn-ghost" type="button" id="mUnban">Yasağı kaldır</button></div>' +

      '<h3 style="font-size:14px;margin:16px 0 6px">Mods</h3>' +
      '<div class="row">' + M.mods.map(function (m) {
        var d = SHOP.find(function (x) { return x.id === m.id; }) || { name: m.id };
        return '<span class="rb-tag" style="background:var(--bg-2);border:1px solid var(--line);border-radius:999px;padding:5px 10px">' + esc(d.name) +
          '<button class="btn btn-sm btn-ghost" type="button" data-modtoggle="' + m.id + '">' + (m.on ? 'Açık' : 'Kapalı') + '</button></span>';
      }).join('') + (M.mods.length ? '' : '<span class="muted small">Mod yüklü değil.</span>') + '</div>' +

      '<h3 style="font-size:14px;margin:16px 0 6px">Özel Duyuru</h3>' +
      '<label class="field"><span>Başlık</span><input type="text" id="mAnnTitle" maxlength="90" placeholder="Ör. Yarın deneme sınavı"></label>' +
      '<label class="field"><span>Metin</span><textarea id="mAnnBody" maxlength="300" placeholder="Duyuru metni"></textarea></label>' +
      '<button class="btn btn-primary" type="button" id="mAnnSend">Duyuruyu yayınla</button>' +

      '<h3 style="font-size:14px;margin:16px 0 6px">Son işlemler</h3>' +
      '<div class="scroll-list" style="max-height:120px;font-size:12px" class="muted">' +
      (M.log.length ? M.log.slice(-8).reverse().map(function (l) { return '<div class="msg-item"><div class="body small">' + esc(l.t) + ' — ' + new Date(l.at).toLocaleString('tr-TR') + '</div></div>'; }).join('') : '<span class="muted small">Henüz işlem yok.</span>') +
      '</div></div>';

    var right = '<div class="card"><div class="card-head"><h2>Yetki ve Modlar</h2></div>' +
      '<h3 style="font-size:14px;margin-bottom:6px">Yetkilendirme</h3>' +
      '<p class="muted small">' + (OH.canAdmin() ? 'Seçili öğrenciye rütbe ver.' : 'Rütbe dağıtma yalnızca Yüksek Yetki ve Admin içindir.') + '</p>' +
      '<div class="row"><select id="mRole" style="flex:1;min-width:130px"' + (OH.canAdmin() ? '' : ' disabled') + '>' +
      ['ogrenci', 'maviDaire', 'ogretmenM', 'ogretmenF', 'ogretmenT', 'idare', 'guvenlik', 'hakim', 'yetkili', 'admin', 'adminYardimcisi', 'yuksekYetki'].map(function (k) {
        return '<option value="' + k + '"' + (s.role === k ? ' selected' : '') + '>' + esc(OH.ROLE_LIST[k].label) + '</option>';
      }).join('') + '</select><button class="btn btn-sm" type="button" id="mGrant"' + (OH.canAdmin() ? '' : ' disabled') + '>Yetki Ver</button></div>' +

      '<h3 style="font-size:14px;margin:16px 0 6px">Bütün Yetkililer</h3><div class="rank-grid" style="grid-template-columns:1fr">' +
      Object.keys(OH.ROLE_LIST).filter(function (k) { return ['yuksekYetki', 'yetkili', 'admin', 'adminYardimcisi', 'hakim', 'guvenlik', 'idare'].indexOf(k) >= 0; }).map(function (k) {
        var r = OH.ROLE_LIST[k];
        return '<div class="rank-card"><span class="rb ' + r.tone + '">' + esc(r.badge) + '</span><div><b>' + esc(r.label) + '</b><span>Yetki: ' + (OH.MOD_ROLES.indexOf(k) >= 0 ? 'Modlama paneli' : 'Denetim') + '</span></div></div>';
      }).join('') + '</div>' +

      '<h3 style="font-size:14px;margin:16px 0 6px">Birincil Yetkililer</h3>' +
      '<p class="muted small">Yüksek Yetki: <b>' + (OH.state.profile.role === 'yuksekYetki' ? esc(OH.state.profile.name) + ' (sen)' : 'atanmamış') + '</b><br>Admin: <b>' + (OH.state.profile.role === 'admin' ? esc(OH.state.profile.name) + ' (sen)' : 'atanmamış') + '</b></p>' +

      '<h3 style="font-size:14px;margin:16px 0 6px">Mod Shop</h3>' +
      SHOP.map(function (x) {
        var has = M.mods.some(function (m) { return m.id === x.id; });
        return '<div class="msg-item"><div class="body"><b class="small">' + esc(x.name) + '</b><div class="tiny muted">' + esc(x.desc) + ' · ' + esc(x.price) + '</div></div>' +
          '<button class="btn btn-sm ' + (has ? 'btn-ghost' : 'btn-primary') + '" type="button" data-shop="' + x.id + '"' + (has ? ' disabled' : '') + '>' + (has ? 'Kurulu' : 'Kur') + '</button></div>';
      }).join('') + '</div>';

    p.innerHTML = '<div class="mod-cols">' + left + middle + right + '</div>' +
      '<div class="card" style="margin-top:16px"><div class="card-head"><h2>Mod Testi (izole)</h2><span class="muted small">Yalnızca .html veya .txt · sandbox içinde çalışır</span></div>' +
      '<p class="muted small">Yetkili, .html veya .txt dosyasını burada yerel ve izole bir çerçevede çalıştırabilir. Çerçeve <span class="mono">sandbox</span> ile kilitlidir: sayfa dışarıya veri gönderemez, ana sayfaya erişemez. Sadece <b>Yüksek Yetkili, Yetkili, Admin (A), Admin Yardımcısı (Y)</b> kullanabilir.</p>' +
      '<div class="row"><input type="file" id="mFile" accept=".html,.htm,.txt,text/html,text/plain" style="max-width:320px"></div>' +
      '<div id="mTestOut" style="margin-top:10px"></div></div>';

    bind();
  }

  function log(text) { M.log.push({ t: text, at: Date.now() }); while (M.log.length > 60) M.log.shift(); save(); }

  function bind() {
    var p = document.getElementById('modGate'); if (!p) return;
    p.querySelectorAll('[data-st]').forEach(function (li) {
      li.addEventListener('click', function () { sel = li.getAttribute('data-st'); render(); });
    });
    var s = selected();
    var q = function (id) { return p.querySelector('#' + id); };
    var kick = q('mKick'); if (kick) kick.addEventListener('click', function () { s.kicked = true; log(s.name + ' adlı kullanıcı odadan atıldı'); save(); render(); OH.toast(s.name + ' atıldı.', 'warn'); });
    var b1 = q('mBan1'); if (b1) b1.addEventListener('click', function () { s.bannedUntil = Date.now() + 86400000; s.kicked = true; log(s.name + ' 1 gün yasaklandı'); save(); render(); OH.toast(s.name + ' 1 gün yasaklandı.', 'bad'); });
    var b7 = q('mBan7'); if (b7) b7.addEventListener('click', function () { s.bannedUntil = Date.now() + 7 * 86400000; s.kicked = true; log(s.name + ' 1 hafta yasaklandı'); save(); render(); OH.toast(s.name + ' 1 hafta yasaklandı.', 'bad'); });
    var ub = q('mUnban'); if (ub) ub.addEventListener('click', function () { s.bannedUntil = 0; s.kicked = false; log(s.name + ' yasağı kaldırıldı'); save(); render(); OH.toast(s.name + ' için yasak kaldırıldı.', 'good'); });
    var grant = q('mGrant');
    if (grant) grant.addEventListener('click', function () {
      if (!OH.canAdmin()) { OH.toast('Yetki dağıtma yalnızca Yüksek Yetki ve Admin içindir.', 'bad'); return; }
      s.role = q('mRole').value; log(s.name + ' için rütbe: ' + OH.ROLE_LIST[s.role].label); save(); render();
      OH.toast(s.name + ' rütbesi değiştirildi: ' + OH.ROLE_LIST[s.role].label, 'good');
    });
    p.querySelectorAll('[data-modtoggle]').forEach(function (b) {
      b.addEventListener('click', function () {
        var m = M.mods.find(function (x) { return x.id === b.getAttribute('data-modtoggle'); }); if (!m) return;
        m.on = !m.on; save(); render();
      });
    });
    p.querySelectorAll('[data-shop]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-shop'); if (M.mods.some(function (m) { return m.id === id; })) return;
        M.mods.push({ id: id, on: true }); log('Mod kuruldu: ' + id); save(); render(); OH.toast('Mod kuruldu.', 'good');
      });
    });
    var ann = q('mAnnSend');
    if (ann) ann.addEventListener('click', function () {
      var t = q('mAnnTitle').value.trim(), body = q('mAnnBody').value.trim();
      if (!t || !body) { OH.toast('Başlık ve metin dolu olmalı.', 'warn'); return; }
      if (window.OHSocial) window.OHSocial.addAnnouncement(t, body, OH.state.profile.name || 'Yetkili', OH.state.profile.role);
      else {
        try {
          var S = JSON.parse(localStorage.getItem(OH.KEYS.social) || '{}');
          S.announcements = S.announcements || [];
          S.announcements.push({ id: OH.uid(), title: t, body: body, by: OH.state.profile.name || 'Yetkili', role: OH.state.profile.role, at: Date.now() });
          localStorage.setItem(OH.KEYS.social, JSON.stringify(S));
        } catch (e) {}
      }
      log('Özel duyuru yayınlandı: ' + t);
      OH.toast('Özel duyuru yayınlandı.', 'good');
      q('mAnnTitle').value = ''; q('mAnnBody').value = '';
    });

    /* izole mod testi */
    var file = q('mFile'), out = q('mTestOut');
    if (file) file.addEventListener('change', function () {
      var f = file.files && file.files[0]; if (!f) return;
      var name = (f.name || '').toLowerCase();
      if (!/\.(html?|txt)$/.test(name)) { OH.toast('Yalnızca .html veya .txt dosyaları çalıştırılabilir.', 'bad'); file.value = ''; return; }
      if (f.size > 200 * 1024) { OH.toast('Dosya çok büyük (en fazla 200 KB).', 'bad'); file.value = ''; return; }
      var r = new FileReader();
      r.onload = function () {
        var content = String(r.result || '');
        out.innerHTML = '';
        var head = OH.el('<div class="row small muted" style="margin-bottom:8px"><b>' + esc(f.name) + '</b><span>' + Math.round(f.size / 1024 * 10) / 10 + ' KB · izole sandbox</span><button class="btn btn-sm btn-ghost" type="button">Çalıştırmayı kapat</button></div>');
        out.appendChild(head);
        var frame;
        if (/\.txt$/.test(name)) {
          frame = OH.el('<pre class="code" style="max-height:300px"></pre>');
          frame.textContent = content;
        } else {
          frame = document.createElement('iframe');
          frame.setAttribute('sandbox', 'allow-scripts');       // izole: ana sayfaya ve ağa erişim yok
          frame.setAttribute('title', 'Mod testi çerçevesi');
          frame.style.cssText = 'width:100%;height:320px;border:1px solid var(--line-2);border-radius:12px;background:#fff';
          frame.srcdoc = content;
        }
        out.appendChild(frame);
        head.querySelector('button').addEventListener('click', function () { out.innerHTML = ''; file.value = ''; });
        log('Mod testi çalıştırıldı: ' + f.name);
      };
      r.readAsText(f);
    });
  }

  window.OHMod = { init: gate, render: gate };
})();
