/* ============================================================
   ÖĞRENCİ HAYATI — Topluluk: duyuru, yazılı/sesli alan, tartışma,
   canlı ders odası, arkadaşlar, sohbet dershane, ders alanları,
   etkileşimli 8. sınıf sunumları.
   (Bu sürümde mesajlar cihazda saklanır; Firebase bağlanınca gerçek
   zamanlı çok kullanıcılı hâle gelir.)
   ============================================================ */
(function () {
  'use strict';
  var OH = window.OH;
  var SK = OH.KEYS.social;
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var esc = OH.esc;

  /* ---------------- veri ---------------- */
  function seed() {
    var now = Date.now();
    return {
      announcements: [
        { id: 'a1', title: 'Yeni hafta, yeni hedef!', body: 'Bu hafta her gün en az 20 Matematik sorusu çözmeyi hedefleyin. Cuma günü deneme sınavı var.', by: 'İdare', role: 'idare', at: now - 172800000, pin: true },
        { id: 'a2', title: 'Soru motoru güncellendi', body: 'Yeni Nesil Fen soruları eklendi. Soru Motoru ekranından deneyebilirsiniz.', by: 'Matematik Öğretmeni', role: 'ogretmenM', at: now - 86400000 },
        { id: 'a3', title: 'Oyun molası kuralı', body: 'Oyun süresi günde en fazla 5 dakikalık oturumlarla ve kredi karşılığında açılır. Önce ders!', by: 'Güvenlik', role: 'guvenlik', at: now - 18000000 }
      ],
      feed: [
        { id: 'f1', room: 'genel', name: 'Zeynep', role: 'ogrenci', text: 'Bugünkü 20 matematik sorusunu bitirdim, EBOB soruları çok kolay geldi.', at: now - 3600000 },
        { id: 'f2', room: 'genel', name: 'Mert', role: 'ogrenci', text: 'Fen yeni nesil sorularda basınç konusunda zorlanıyorum, önerisi olan var mı?', at: now - 1800000 },
        { id: 'f3', room: 'genel', name: 'Matematik Öğretmeni', role: 'ogretmenM', text: 'Mert, basınç formülünü (P = F/A) tekrar et, sonra Soru Motoru’ndan 10 soru çöz.', at: now - 900000 },
        { id: 'f4', room: 'arkadas', name: 'Zeynep', role: 'ogrenci', text: 'Yarın birlikte deneme çözelim mi?', at: now - 7200000 },
        { id: 'f5', room: 'ingilizce', name: 'İngilizce Öğretmeni', role: 'ogretmenI', text: 'This week: Simple Present Tense. Her gün 5 cümle yazın.', at: now - 5000000 },
        { id: 'f6', room: 'din', name: 'Din Kültürü Öğretmeni', role: 'ogretmenD', text: 'Zekât ile sadaka arasındaki farkı defterinize not alın.', at: now - 6000000 },
        { id: 'f7', room: 'tarih', name: 'İnkılap Tarihi Öğretmeni', role: 'ogretmenInk', text: 'Kongreler kronolojisi için Etkileşimli Sunumlar bölümünü izleyin.', at: now - 4000000 }
      ],
      topics: [
        { id: 't1', title: 'Yeni nesil sorularda süre nasıl yetişir?', by: 'Elif', at: now - 86400000, posts: [
          { id: 'p1', name: 'Elif', role: 'ogrenci', text: 'Uzun sorularda çok zaman kaybediyorum, tavsiyeniz var mı?', at: now - 86400000 },
          { id: 'p2', name: 'Türkçe Öğretmeni', role: 'ogretmenT', text: 'Önce sorunun sonunu oku, ne istediğini işaretle, sonra paragrafa dön.', at: now - 80000000 }] },
        { id: 't2', title: 'LGS’de hangi derslere daha çok çalışmalı?', by: 'Ali', at: now - 43200000, posts: [
          { id: 'p3', name: 'Ali', role: 'ogrenci', text: 'Matematik mi Fen mi ağırlıklı olmalı?', at: now - 43200000 }] }
      ],
      friends: [{ id: 'fr1', name: 'Zeynep', at: now - 432000000 }],
      lastDershane: 0
    };
  }
  function load() {
    try { var s = JSON.parse(localStorage.getItem(SK) || 'null'); if (s && s.feed) return s; } catch (e) {}
    var sd = seed(); try { localStorage.setItem(SK, JSON.stringify(sd)); } catch (e) {}
    return sd;
  }
  var S = load();
  function save() { try { localStorage.setItem(SK, JSON.stringify(S)); } catch (e) { OH.toast('Topluluk verisi kaydedilemedi.', 'bad'); } }

  /* ---------------- yardımcılar ---------------- */
  var tab = 'duyuru';
  var curTopic = null;
  var media = { mic: null, cam: null, screen: null, hand: false, voice: false, liveJoined: false, dershaneJoined: false };
  function me() { return OH.state.profile; }
  function canWrite() { return me().role !== 'veli' && !OH.isBanned(); }
  function panel() { return document.getElementById('socPanel'); }
  function when(ts) { var d = new Date(ts); return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function rb(role) {
    if (role === 'ogrenci') return '<span class="rb sm mint" title="Öğrenci">Ö</span>';
    var R = OH.ROLE_LIST[role] || OH.ROLE_LIST.misafir;
    return '<span class="rb sm ' + R.tone + '" title="' + esc(R.label) + '">' + esc(R.badge) + '</span>';
  }
  function stopStream(s) { if (s) { try { s.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} } }
  function announceAccess() {
    var r = me().role;
    return ['idare', 'yuksekYetki', 'admin', 'adminYardimcisi', 'yetkili', 'guvenlik'].indexOf(r) >= 0 || r.indexOf('ogretmen') === 0 || r === 'maviDaire';
  }

  function msgItem(m) {
    return '<div class="msg-item">' + rb(m.role) +
      '<div class="body"><div class="meta"><b>' + esc(m.name) + '</b><span>' + when(m.at) + '</span></div><div>' + esc(m.text) + '</div></div>' +
      '<button class="rbtn" type="button" data-report="' + esc(m.name) + '" title="Şikâyet et (R)">R</button></div>';
  }
  function feedHtml(room, limit) {
    var list = S.feed.filter(function (m) { return m.room === room; });
    if (limit) list = list.slice(-limit);
    if (!list.length) return '<div class="empty">Henüz mesaj yok. İlk mesajı sen yaz.</div>';
    return list.map(msgItem).join('');
  }
  function postFeed(room, text) {
    if (!canWrite()) { OH.toast(me().role === 'veli' ? 'Veli hesapları sohbete yazamaz.' : 'Hesabın yasaklı; süre bitince yazabilirsin.', 'bad'); return false; }
    text = String(text || '').trim(); if (!text) return false;
    S.feed.push({ id: OH.uid(), room: room, name: me().name || 'Öğrenci', role: me().role, text: text.slice(0, 400), at: Date.now() });
    while (S.feed.length > 400) S.feed.shift();
    save(); return true;
  }

  /* ---------------- sekmeler ---------------- */
  function renderPanel() {
    var p = panel(); if (!p) return;
    document.querySelectorAll('#socTabs .tab').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-tab') === tab); });
    var html = '';
    switch (tab) {
      case 'duyuru': html = viewDuyuru(); break;
      case 'yazili': html = viewYazili(); break;
      case 'sesli': html = viewSesli(); break;
      case 'tarti': html = curTopic ? viewTopic() : viewTarti(); break;
      case 'canli': html = viewCanli(); break;
      case 'arkadas': html = viewArkadas(); break;
      case 'dershane': html = viewDershane(); break;
      case 'alanlar': html = viewAlanlar(); break;
      case 'sunum': html = viewSunum(); break;
      case 'odalar': html = window.OHRooms ? OHRooms.viewRooms() : '<div class="empty">Oda modülü yüklenemedi.</div>'; break;
      case 'dershanevideo': html = window.OHRooms ? OHRooms.viewClassrooms() : '<div class="empty">Dershane modülü yüklenemedi.</div>'; break;
    }
    p.innerHTML = html;
    bindPanel();
    if (tab === 'sunum' && pres && pres.open) renderPres();
  }

  /* --- Duyuru --- */
  function viewDuyuru() {
    var list = S.announcements.slice().sort(function (a, b) { return (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || b.at - a.at; });
    var h = '<div class="card-head"><h2>Duyuru Alanı</h2><span class="muted small">Duyuruları idare, öğretmenler ve yetkililer yayınlar</span></div><div class="scroll-list">';
    h += list.map(function (a) {
      return '<div class="msg-item">' + rb(a.role) + '<div class="body"><div class="meta"><b>' + esc(a.by) + '</b><span>' + when(a.at) + '</span>' + (a.pin ? '<span class="rb-tag">📌 Sabit</span>' : '') +
        '</div><div style="font-weight:800;margin-bottom:2px">' + esc(a.title) + '</div><div>' + esc(a.body) + '</div></div></div>';
    }).join('') || '<div class="empty">Henüz duyuru yok.</div>';
    h += '</div>';
    if (announceAccess()) {
      h += '<form id="duyuruForm" class="grid-2" style="margin-top:12px;align-items:end" autocomplete="off">' +
        '<label class="field"><span>Duyuru başlığı</span><input type="text" id="duyuruTitle" maxlength="90" placeholder="Ör. Cuma deneme sınavı 15.00’te"></label>' +
        '<label class="field"><span>Duyuru metni</span><input type="text" id="duyuruBody" maxlength="300" placeholder="Kısa açıklama"></label>' +
        '<div style="grid-column:1/-1"><button class="btn btn-primary" type="submit">Duyuruyu yayınla</button></div></form>';
    } else {
      h += '<p class="muted small" style="margin-top:12px">Duyuru yalnızca öğretmen, idare ve yetkililer tarafından yayınlanır. Sen “Tartışma Alanı”nda konu açabilirsin.</p>';
    }
    return h;
  }

  /* --- Yazılı alan --- */
  function viewYazili() {
    var h = '<div class="card-head"><h2>Yazılı Alan</h2><span class="muted small">Genel sohbet · her mesajın yanındaki kırmızı R ile şikâyet edebilirsin</span></div>';
    h += '<div class="scroll-list" id="feedList">' + feedHtml('genel') + '</div>';
    if (canWrite()) h += '<form id="feedForm" class="row chat-form" data-room="genel" autocomplete="off"><input type="text" id="feedInput" maxlength="400" placeholder="Mesajın…" style="flex:1;min-width:180px"><button class="btn btn-primary" type="submit">Gönder</button></form>';
    else h += '<div class="note bad small" style="margin-top:10px">Şu an mesaj yazamazsın (veli hesabı ya da yasaklama).</div>';
    return h;
  }

  /* --- Sesli alan --- */
  function viewSesli() {
    var on = !!media.voice;
    var h = '<div class="card-head"><h2>Sesli Alan</h2><span class="muted small">Sesli sohbet odası · mikrofon izni istenir</span></div>';
    h += '<p class="muted">Katılımcılar: ' + (on ? '<b>Sen</b>, Zeynep, Mert' : '<i>oda sessiz</i>') + '</p>';
    h += '<div class="row"><button class="btn ' + (on ? 'btn-danger' : 'btn-primary') + '" id="voiceJoin" type="button">' + (on ? 'Sesli alandan ayrıl' : 'Sesli alana katıl') + '</button>' +
      '<button class="btn" id="voiceMic" type="button"' + (on ? '' : ' disabled') + '>' + (media.mic ? '🎤 Mikrofonu kapat' : '🎤 Mikrofonu aç') + '</button></div>';
    h += '<p class="muted small" style="margin-top:10px">Bu sürümde ses odası bu cihazda çalışır; diğer öğrencilerle ses ancak Firebase/sunucu bağlanınca paylaşılır. Mikrofon açıldığında tarayıcı izin ister.</p>';
    return h;
  }

  /* --- Tartışma --- */
  function viewTarti() {
    var h = '<div class="card-head"><h2>Tartışma Alanı</h2><span class="muted small">Soru sor, fikir paylaş, ders hakkında konuş</span></div>';
    h += (S.topics.slice().sort(function (a, b) { return b.at - a.at; }).map(function (t) {
      return '<div class="msg-item">' + rb('ogrenci') + '<div class="body"><div class="meta"><b>' + esc(t.title) + '</b><span>' + esc(t.by) + ' · ' + when(t.at) + ' · ' + t.posts.length + ' yanıt</span></div></div>' +
        '<button class="btn btn-sm" type="button" data-topic="' + t.id + '">Aç</button></div>';
    }).join('') || '<div class="empty">Henüz tartışma konusu yok. İlk konuyu aç.</div>');
    if (canWrite()) h += '<form id="topicForm" class="row" style="margin-top:12px" autocomplete="off"><input type="text" id="topicTitle" maxlength="120" placeholder="Yeni tartışma konusu başlığı…" style="flex:1;min-width:200px"><button class="btn btn-primary" type="submit">Konu aç</button></form>';
    return h;
  }
  function viewTopic() {
    var t = S.topics.find(function (x) { return x.id === curTopic; });
    if (!t) { curTopic = null; return viewTarti(); }
    var h = '<div class="card-head"><h2>' + esc(t.title) + '</h2><button class="btn btn-sm" id="topicBack" type="button">← Konulara dön</button></div>';
    h += t.posts.map(msgItem).join('') || '<div class="empty">Henüz yanıt yok.</div>';
    if (canWrite()) h += '<form id="replyForm" class="row chat-form" autocomplete="off"><input type="text" id="replyInput" maxlength="400" placeholder="Yanıtını yaz…" style="flex:1;min-width:180px"><button class="btn btn-primary" type="submit">Yanıtla</button></form>';
    return h;
  }

  /* --- Canlı Ders Odası --- */
  function viewCanli() {
    var j = media.liveJoined;
    var h = '<div class="card-head"><h2>Canlı Ders Odası</h2><span class="muted small">Öğretmenin canlı ders odası</span></div>';
    h += '<div class="note ' + (j ? 'good' : '') + '">' + (j ? '🟢 Derse katıldın. Mikrofon / kamera / ekran paylaşımı senin tarafından yönetilir.' : '⚪ Şu an odada değilsin. Derse katılmak için aşağıdaki düğmeye bas.') + '</div>';
    h += '<div class="row" style="margin:12px 0">' +
      '<button class="btn ' + (j ? 'btn-danger' : 'btn-primary') + '" id="liveJoin" type="button">' + (j ? 'Ayrıl' : 'Derse katıl') + '</button>' +
      '<button class="btn" id="liveMic" type="button"' + (j ? '' : ' disabled') + '>' + (media.mic ? '🎤 Mikrofonu kapat' : '🎤 Mikrofon') + '</button>' +
      '<button class="btn" id="liveCam" type="button"' + (j ? '' : ' disabled') + '>' + (media.cam ? '📷 Kamerayı kapat' : '📷 Kamera') + '</button>' +
      '<button class="btn" id="liveScreen" type="button"' + (j ? '' : ' disabled') + '>' + (media.screen ? '🖥️ Paylaşımı durdur' : '🖥️ Ekran Paylaş') + '</button>' +
      '<button class="btn' + (media.hand ? ' btn-primary' : '') + '" id="liveHand" type="button"' + (j ? '' : ' disabled') + '>' + (media.hand ? '✋ El indir' : '✋ El Kaldır') + '</button>' +
      '</div>';
    if (j) {
      h += '<p class="muted small">Katılımcılar: Öğretmen, Zeynep, Mert, Elif, <b>Sen</b>' + (media.hand ? ' · <b>Elini kaldırdın ✋</b>' : '') + '</p>';
      if (media.cam) h += '<video id="liveCamPreview" muted playsinline style="width:100%;max-width:420px;border-radius:12px;border:1px solid var(--line-2);background:#000"></video>';
    }
    h += '<p class="muted small">Kamera, mikrofon ve ekran paylaşımı tarayıcı iznine bağlıdır; izin verilmezse alan kullanılmaz. Bu sürümde oda cihazında çalışır.</p>';
    return h;
  }

  /* --- Arkadaşlar --- */
  function viewArkadas() {
    var h = '<div class="card-head"><h2>Tanıdıklarım / Arkadaşlar</h2><span class="muted small">Sadece gerçekten tanıdığın kişileri ekle</span></div>';
    h += '<div class="note bad small">⚠️ Dikkat! Gerçekten tanıdıklarını EKLE! Tanımadığın kişileri eklemek güvenliğini riske atar.</div>';
    h += '<div class="row" style="margin:12px 0 6px">' + (S.friends.map(function (f) {
      return '<span class="rb-tag" style="background:var(--bg-2);border:1px solid var(--line);border-radius:999px;padding:5px 8px 5px 10px">' + rb('ogrenci') + esc(f.name) +
        '<button class="rbtn" type="button" data-report="' + esc(f.name) + '" title="Şikâyet et (R)">R</button><button class="icon-btn" type="button" data-unfriend="' + f.id + '" title="Arkadaşlıktan çıkar">✕</button></span>';
    }).join('') || '<span class="muted small">Henüz arkadaş eklenmedi.</span>') + '</div>';
    if (canWrite()) h += '<form id="friendForm" class="row" autocomplete="off"><input type="text" id="friendName" maxlength="40" placeholder="Arkadaşının adı…" style="flex:1;min-width:160px"><button class="btn btn-primary" type="submit">Ekle</button></form>';
    h += '<h3 style="margin:18px 0 8px">Arkadaş Sohbet Alanı</h3><div class="scroll-list">' + feedHtml('arkadas') + '</div>';
    if (canWrite()) h += '<form id="feedForm" class="row chat-form" data-room="arkadas" autocomplete="off"><input type="text" id="feedInput" maxlength="400" placeholder="Arkadaşlarına yaz…" style="flex:1;min-width:180px"><button class="btn btn-primary" type="submit">Gönder</button></form>';
    return h;
  }

  /* --- Sohbet Dershane --- */
  function viewDershane() {
    var waitLeft = Math.max(0, 5000 - (Date.now() - S.lastDershane));
    var h = '<div class="card-head"><h2>Yazılı Sohbet Dershane</h2><span class="muted small" id="dsWait">' + (waitLeft ? 'Sonraki mesaja ' + Math.ceil(waitLeft / 1000) + ' sn' : 'Mesajlar arası 5 saniye bekleme süresi') + '</span></div>';
    h += '<div class="scroll-list">' + feedHtml('dershane') + '</div>';
    if (canWrite()) h += '<form id="feedForm" class="row chat-form" data-room="dershane" data-cooldown="1" autocomplete="off"><input type="text" id="feedInput" maxlength="300" placeholder="Dershane sohbetine yaz… (5 sn bekleme süresi var)" style="flex:1;min-width:180px"><button class="btn btn-primary" type="submit">Gönder</button></form>';
    h += '<p class="muted small">Kural: İki mesaj arasında en az <b>5 saniye</b> beklenir. Acele etmeyin, düşünerek yazın.</p>';
    h += '<h3 style="margin:18px 0 8px">Sesli ve Görüntülü Sohbet Dershane</h3>';
    h += '<div class="row"><button class="btn ' + (media.dershaneJoined ? 'btn-danger' : 'btn-primary') + '" id="dsJoin" type="button">' + (media.dershaneJoined ? 'Görüşmeden ayrıl' : 'Görüşmeye katıl') + '</button>' +
      '<button class="btn" id="dsCam" type="button"' + (media.dershaneJoined ? '' : ' disabled') + '>' + (media.cam ? '📷 Kamerayı kapat' : '📷 Kamera') + '</button>' +
      '<button class="btn" id="dsMic" type="button"' + (media.dershaneJoined ? '' : ' disabled') + '>' + (media.mic ? '🎤 Mikrofonu kapat' : '🎤 Mikrofon') + '</button></div>';
    if (media.dershaneJoined && media.cam) h += '<video id="liveCamPreview" muted playsinline style="width:100%;max-width:360px;margin-top:10px;border-radius:12px;border:1px solid var(--line-2);background:#000"></video>';
    return h;
  }

  /* --- Ders alanları --- */
  function viewAlanlar() {
    var rooms = [['ingilizce', 'İngilizce Alanı', 'ogretmenI'], ['din', 'Din Alanı', 'ogretmenD'], ['tarih', 'Tarih / İnkılap Tarihi / Sosyal Bilgiler Alanı', 'ogretmenInk']];
    return '<div class="card-head"><h2>Ders Alanları</h2><span class="muted small">Her dersin kendi sohbet alanı</span></div>' +
      rooms.map(function (r) {
        return '<div style="margin-bottom:18px"><h3 style="margin-bottom:8px">' + esc(r[1]) + '</h3>' +
          '<div class="scroll-list" style="max-height:180px;margin-bottom:8px">' + feedHtml(r[0]) + '</div>' +
          (canWrite() ? '<form id="feedForm" class="row chat-form" data-room="' + r[0] + '" autocomplete="off"><input type="text" id="feedInput" maxlength="300" placeholder="' + esc(r[1]) + '’na yaz…" style="flex:1;min-width:160px"><button class="btn btn-primary btn-sm" type="submit">Gönder</button></form>' : '') +
          '</div>';
      }).join('');
  }

  /* --- Etkileşimli sunumlar --- */
  var DECKS = [
    { id: 'mevsim', title: 'Mevsimler Nasıl Oluşur?', subject: 'Fen Bilimleri · 8. Sınıf', slides: [
      { t: 'Mevsimlerin İki Nedeni', b: ['Dünya’nın eksen eğikliği (23°27′)', 'Dünya’nın Güneş çevresinde dolanması', 'Bu ikisi olmasa mevsim oluşmazdı'] },
      { t: '21 Haziran', b: ['Kuzey Yarımküre’de yaz başlar', 'Gündüzler en uzundur', 'Güneş ışınları Kuzey Yarımküre’ye daha dik gelir'] },
      { t: '23 Eylül — 21 Mart', b: ['23 Eylül: sonbahar başlar, gece-gündüz eşittir', '21 Mart: ilkbahar başlar, gece-gündüz eşittir', '21 Aralık: Kuzey’de kış, geceler en uzun'] },
      { t: 'Dikkat!', b: ['Güneş ışınları dik geldiğinde gölge kısalır', 'Aynı anda Kuzey’de yaz, Güney’de kış olabilir', 'Mevsimler Güneş’e yakınlıkla açıklanmaz'] } ] },
    { id: 'ebob', title: 'EBOB–EKOK Problemleri', subject: 'Matematik · 8. Sınıf', slides: [
      { t: 'EBOB Nedir?', b: ['İki sayıyı da tam bölen en büyük sayı', '“Eşit parçalara ayır, en büyük parçayı bul”', 'Örnek: EBOB(12, 18) = 6'] },
      { t: 'EKOK Nedir?', b: ['İki sayının birlikte tam katı olan en küçük sayı', '“Aynı anda tekrar eden zaman” sorularında kullanılır', 'Örnek: EKOK(12, 18) = 36'] },
      { t: 'Altın İlişki', b: ['EBOB(a,b) × EKOK(a,b) = a × b', '6 × 36 = 12 × 18 = 216', 'EBOB’dan EKOK kolayca bulunur'] },
      { t: 'Soru Tipi', b: ['12 ve 18 dakikada bir kalkan iki otobüs', '09:00’da birlikte kalktılar', 'Sonraki birlikte kalkış: 09:00 + EKOK = 09:36'] } ] },
    { id: 'kurtulus', title: 'Kurtuluş Savaşı Kronolojisi', subject: 'T.C. İnkılap Tarihi · 8. Sınıf', slides: [
      { t: 'Hazırlık Dönemi', b: ['19 Mayıs 1919: Samsun’a çıkış', '22 Haziran 1919: Amasya Genelgesi', '23 Temmuz 1919: Erzurum Kongresi'] },
      { t: 'Kongreler ve Meclis', b: ['4 Eylül 1919: Sivas Kongresi', '23 Nisan 1920: TBMM açıldı', 'Milli iradeye dayalı yeni yönetim'] },
      { t: 'Cepheler ve Zaferler', b: ['I. ve II. İnönü (1921)', 'Sakarya (23 Ağustos – 13 Eylül 1921)', 'Büyük Taarruz (26 Ağustos 1922) · 9 Eylül 1922 İzmir'] },
      { t: 'Barış ve Cumhuriyet', b: ['11 Ekim 1922: Mudanya Ateşkesi', '1 Kasım 1922: Saltanat kaldırıldı', '24 Temmuz 1923: Lozan Barış Antlaşması', '29 Ekim 1923: Cumhuriyet ilan edildi'] } ] },
    { id: 'tenses', title: 'Simple Present Tense', subject: 'İngilizce · 8. Sınıf', slides: [
      { t: 'When do we use it?', b: ['Every day, usually, always, sometimes', 'She goes to school by bus.', 'He doesn’t like milk.'] },
      { t: 'Questions', b: ['Do / Does + subject + verb?', 'Does she play tennis?', 'Do they live here?'] },
      { t: 'Watch Out!', b: ['He / She / It → verb + s/es', 'I / You / We / They → verb', '“Every day” görürsen geniş zaman ara'] } ] }
  ];
  var pres = { open: false, deck: null, i: 0, playing: false, sound: false, timer: null };

  function viewSunum() {
    if (pres.open && pres.deck) return '<div id="presRoot"></div>';
    return '<div class="card-head"><h2>Etkileşimli Sunumlar</h2><span class="muted small">8. sınıf konuları · adım adım HTML sunumlar</span></div>' +
      '<div class="grid-2">' + DECKS.map(function (d) {
        return '<div class="game-card" style="cursor:default"><span class="gi">📊</span><b>' + esc(d.title) + '</b><span>' + esc(d.subject) + ' · ' + d.slides.length + ' slayt</span>' +
          '<button class="btn btn-sm btn-primary" type="button" data-deck="' + d.id + '">Sunumu aç</button></div>';
      }).join('') + '</div>' +
      '<p class="muted small" style="margin-top:12px">Klavye: ← geri, → ileri, Boşluk oynat/duraklat. Ses düğmesi slaytı Türkçe okur (tarayıcı sesi).</p>';
  }
  function openDeck(id) {
    var d = DECKS.find(function (x) { return x.id === id; }); if (!d) return;
    stopPres();
    pres.open = true; pres.deck = d; pres.i = 0; pres.playing = false; pres.sound = false;
    renderPanel();
  }
  function stopPres() { if (pres.timer) { clearInterval(pres.timer); pres.timer = null; } pres.playing = false; }
  function renderPres() {
    var root = document.getElementById('presRoot'); if (!root || !pres.deck) return;
    var d = pres.deck, s = d.slides[pres.i];
    root.innerHTML = '<div class="card-head"><h2>' + esc(d.title) + '</h2><span class="muted small">' + esc(d.subject) + '</span></div>' +
      '<div class="pres-view"><div class="pnum">SLAYT ' + (pres.i + 1) + ' / ' + d.slides.length + '</div><h3>' + esc(s.t) + '</h3><ul>' + s.b.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="pres-bar"><button class="btn" id="presPrev" type="button">← Geri</button><button class="btn btn-primary" id="presPlay" type="button">' + (pres.playing ? '⏸ Duraklat' : '▶ Oynat') + '</button>' +
      '<button class="btn" id="presNext" type="button">İleri →</button><button class="btn btn-ghost" id="presSound" type="button">' + (pres.sound ? '🔊 Ses açık' : '🔇 Ses kapalı') + '</button>' +
      '<span class="muted small">' + (pres.i + 1) + '/' + d.slides.length + '</span>' +
      '<button class="btn btn-ghost" id="presClose" type="button" style="margin-left:auto">Sunumu kapat</button></div>' +
      '<div class="bar" style="margin-top:10px"><i style="width:' + Math.round((pres.i + 1) / d.slides.length * 100) + '%"></i></div>';
    var q = function (id) { return document.getElementById(id); };
    q('presPrev').addEventListener('click', function () { goSlide(-1); });
    q('presNext').addEventListener('click', function () { goSlide(1); });
    q('presPlay').addEventListener('click', function () { togglePlay(); });
    q('presSound').addEventListener('click', function () { pres.sound = !pres.sound; if (!pres.sound && window.speechSynthesis) { try { speechSynthesis.cancel(); } catch (e) {} } renderPres(); if (pres.sound) speakSlide(); });
    q('presClose').addEventListener('click', function () { stopPres(); pres.open = false; if (window.speechSynthesis) { try { speechSynthesis.cancel(); } catch (e) {} } renderPanel(); });
    if (pres.sound) speakSlide();
  }
  function goSlide(dir) {
    if (!pres.deck) return;
    var n = pres.deck.slides.length;
    pres.i = (pres.i + dir + n) % n;
    renderPres();
  }
  function togglePlay() {
    if (pres.playing) { stopPres(); renderPres(); return; }
    pres.playing = true;
    pres.timer = setInterval(function () { goSlide(1); }, 4200);
    renderPres();
  }
  function speakSlide() {
    if (!pres.sound || !pres.deck || !('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      var s = pres.deck.slides[pres.i];
      var u = new SpeechSynthesisUtterance(s.t + '. ' + s.b.join('. '));
      u.lang = 'tr-TR'; u.rate = 0.95;
      speechSynthesis.speak(u);
    } catch (e) {}
  }

  /* ---------------- olay bağlama ---------------- */
  function bindPanel() {
    var p = panel(); if (!p) return;

    /* sekme içi yönlendirme düğmeleri */
    p.querySelectorAll('[data-goto-tab]').forEach(function (b) {
      b.addEventListener('click', function () { tab = b.getAttribute('data-goto-tab'); curTopic = null; renderPanel(); });
    });

    /* R (şikâyet) düğmeleri */
    p.querySelectorAll('[data-report]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (window.OHReport) window.OHReport.open(b.getAttribute('data-report'));
        else OH.toast('Şikâyet paneli yüklenemedi.', 'bad');
      });
    });

    /* duyuru formu */
    var df = p.querySelector('#duyuruForm');
    if (df) df.addEventListener('submit', function (e) {
      e.preventDefault();
      var t = p.querySelector('#duyuruTitle').value.trim(), b = p.querySelector('#duyuruBody').value.trim();
      if (!t || !b) { OH.toast('Duyuru başlığı ve metni dolu olmalı.', 'warn'); return; }
      addAnnouncement(t, b, me().name || 'Yetkili', me().role);
      OH.toast('Duyuru yayınlandı.', 'good');
      renderPanel();
    });

    /* feed formları */
    p.querySelectorAll('#feedForm').forEach(function (f) {
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var room = f.getAttribute('data-room');
        var input = f.querySelector('#feedInput');
        var text = input.value.trim(); if (!text) return;
        if (f.getAttribute('data-cooldown')) {
          var left = 5000 - (Date.now() - S.lastDershane);
          if (left > 0) { OH.toast('Bekleme süresi: ' + Math.ceil(left / 1000) + ' saniye daha bekle.', 'warn'); return; }
          S.lastDershane = Date.now();
        }
        if (postFeed(room, text)) { input.value = ''; renderPanel(); }
      });
    });

    /* tartışma */
    var tf = p.querySelector('#topicForm');
    if (tf) tf.addEventListener('submit', function (e) {
      e.preventDefault();
      var t = p.querySelector('#topicTitle').value.trim(); if (!t) return;
      if (!canWrite()) { OH.toast('Şu an konu açamazsın.', 'bad'); return; }
      var id = OH.uid();
      S.topics.push({ id: id, title: t.slice(0, 120), by: me().name || 'Öğrenci', at: Date.now(), posts: [] });
      save(); curTopic = id; renderPanel();
    });
    p.querySelectorAll('[data-topic]').forEach(function (b) {
      b.addEventListener('click', function () { curTopic = b.getAttribute('data-topic'); renderPanel(); });
    });
    var tb = p.querySelector('#topicBack'); if (tb) tb.addEventListener('click', function () { curTopic = null; renderPanel(); });
    var rf = p.querySelector('#replyForm');
    if (rf) rf.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = p.querySelector('#replyInput'), text = input.value.trim(); if (!text) return;
      if (!canWrite()) { OH.toast('Şu an yanıt yazamazsın.', 'bad'); return; }
      var t = S.topics.find(function (x) { return x.id === curTopic; }); if (!t) return;
      t.posts.push({ id: OH.uid(), name: me().name || 'Öğrenci', role: me().role, text: text.slice(0, 400), at: Date.now() });
      save(); renderPanel();
    });

    /* arkadaş ekle/çıkar */
    var ff = p.querySelector('#friendForm');
    if (ff) ff.addEventListener('submit', function (e) {
      e.preventDefault();
      var inp = p.querySelector('#friendName'), n = inp.value.trim().slice(0, 40); if (!n) return;
      if (S.friends.some(function (x) { return x.name.toLowerCase() === n.toLowerCase(); })) { OH.toast('Bu kişi zaten arkadaş listende.', 'warn'); return; }
      S.friends.push({ id: OH.uid(), name: n, at: Date.now() }); save(); renderPanel();
      OH.toast(n + ' arkadaş listene eklendi. (Dikkat: yalnızca gerçekten tanıdıklarını ekle.)', 'good');
    });
    p.querySelectorAll('[data-unfriend]').forEach(function (b) {
      b.addEventListener('click', function () {
        S.friends = S.friends.filter(function (x) { return x.id !== b.getAttribute('data-unfriend'); }); save(); renderPanel();
      });
    });

    /* sesli alan */
    var vj = p.querySelector('#voiceJoin');
    if (vj) vj.addEventListener('click', function () {
      media.voice = !media.voice;
      if (!media.voice) { stopStream(media.mic); media.mic = null; }
      renderPanel();
    });
    var vm = p.querySelector('#voiceMic');
    if (vm) vm.addEventListener('click', function () { toggleMic(function () { renderPanel(); }); });

    /* canlı ders */
    var lj = p.querySelector('#liveJoin');
    if (lj) lj.addEventListener('click', function () {
      media.liveJoined = !media.liveJoined;
      if (!media.liveJoined) { stopStream(media.mic); stopStream(media.cam); stopStream(media.screen); media.mic = media.cam = media.screen = null; media.hand = false; }
      renderPanel();
    });
    var lm = p.querySelector('#liveMic'); if (lm) lm.addEventListener('click', function () { toggleMic(function () { renderPanel(); }); });
    var lc = p.querySelector('#liveCam'); if (lc) lc.addEventListener('click', function () { toggleCam(function () { renderPanel(); }, 'liveCamPreview'); });
    var ls = p.querySelector('#liveScreen'); if (ls) ls.addEventListener('click', function () { toggleScreen(); });
    var lh = p.querySelector('#liveHand');
    if (lh) lh.addEventListener('click', function () { media.hand = !media.hand; renderPanel(); OH.toast(media.hand ? 'El kaldırdın ✋ Öğretmen görecek.' : 'Elini indirdin.', 'info'); });

    /* dershane */
    var dj = p.querySelector('#dsJoin');
    if (dj) dj.addEventListener('click', function () {
      media.dershaneJoined = !media.dershaneJoined;
      if (!media.dershaneJoined) { stopStream(media.cam); stopStream(media.mic); media.cam = media.mic = null; }
      renderPanel();
    });
    var dc = p.querySelector('#dsCam'); if (dc) dc.addEventListener('click', function () { toggleCam(function () { renderPanel(); }, 'liveCamPreview'); });
    var dm = p.querySelector('#dsMic'); if (dm) dm.addEventListener('click', function () { toggleMic(function () { renderPanel(); }); });

    /* sunumlar */
    p.querySelectorAll('[data-deck]').forEach(function (b) {
      b.addEventListener('click', function () { openDeck(b.getAttribute('data-deck')); });
    });

    if (window.OHRooms) { try { OHRooms.bind(p); } catch (e) {} }

    attachPreview();
  }

  function attachPreview() {
    var v = document.getElementById('liveCamPreview');
    if (v && media.cam && v.srcObject !== media.cam) { try { v.srcObject = media.cam; v.play(); } catch (e) {} }
  }

  function toggleMic(after) {
    if (media.mic) { stopStream(media.mic); media.mic = null; OH.toast('Mikrofon kapatıldı.', 'info'); after && after(); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { OH.toast('Bu tarayıcı mikrofon erişimini desteklemiyor.', 'bad'); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) {
      media.mic = s; OH.toast('Mikrofon açıldı.', 'good'); after && after();
    }).catch(function () { OH.toast('Mikrofon izni verilmedi ya da cihaz bulunamadı.', 'bad'); });
  }
  function toggleCam(after) {
    if (media.cam) { stopStream(media.cam); media.cam = null; after && after(); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { OH.toast('Bu tarayıcı kamera erişimini desteklemiyor.', 'bad'); return; }
    navigator.mediaDevices.getUserMedia({ video: true }).then(function (s) {
      media.cam = s; after && after();
    }).catch(function () { OH.toast('Kamera izni verilmedi ya da cihaz bulunamadı.', 'bad'); });
  }
  function toggleScreen() {
    if (media.screen) { stopStream(media.screen); media.screen = null; OH.toast('Ekran paylaşımı durduruldu.', 'info'); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) { OH.toast('Bu tarayıcı ekran paylaşımını desteklemiyor.', 'bad'); return; }
    navigator.mediaDevices.getDisplayMedia({ video: true }).then(function (s) {
      media.screen = s; OH.toast('Ekran paylaşımı başladı.', 'good');
      s.getVideoTracks()[0].addEventListener('ended', function () { media.screen = null; renderPanel(); });
    }).catch(function () { OH.toast('Ekran paylaşımı iptal edildi.', 'warn'); });
  }

  /* ---------------- dışa açılan yüzey ---------------- */
  function addAnnouncement(title, body, by, role) {
    S = load();
    S.announcements.push({ id: OH.uid(), title: title, body: body, by: by || 'Yetkili', role: role || 'yetkili', at: Date.now() });
    save();
  }

  function init() {
    var tabs = document.getElementById('socTabs');
    if (tabs && !tabs._bound) {
      tabs._bound = true;
      tabs.addEventListener('click', function (e) {
        var b = e.target.closest('.tab'); if (!b) return;
        tab = b.getAttribute('data-tab'); curTopic = null;
        if (tab !== 'sunum' && pres.playing) stopPres();
        renderPanel();
      });
    }
    if (!document._socKeysBound) {
      document._socKeysBound = true;
      document.addEventListener('keydown', function (e) {
        var scr = document.getElementById('screen-community');
        if (!scr || !scr.classList.contains('active') || tab !== 'sunum' || !pres.open) return;
        if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
        if (e.key === 'ArrowRight') { e.preventDefault(); goSlide(1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); goSlide(-1); }
        else if (e.key === ' ') { e.preventDefault(); togglePlay(); }
      });
    }
    if (window.OHRooms) { try { OHRooms.init(); } catch (e) {} }
    renderPanel();
  }

  window.OHSocial = {
    init: init, render: renderPanel, addAnnouncement: addAnnouncement,
    DECKS: DECKS,
    data: function () { return S; }
  };
})();
