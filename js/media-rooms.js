/* ============================================================
   ÖĞRENCİ HAYATI — Sesli / Görüntülü Odalar + Görüntülü Dershane
   • Arkadaş Odaları      : özel oda, davet kodu, ses + kamera
   • Toplum Sesli Sohbet  : herkese açık, sesli toplu sohbet
   • Görüntülü Dershane   : öğretmen / yetkili açar; kamera + ekran
   Ses ve görüntü tarayıcılar arasında doğrudan (WebRTC) akar,
   hiçbir yere kaydedilmez. Sinyal (kimlik/SDP) aynı cihazdaki
   pencereler arasında BroadcastChannel ile, giriş yapılmışsa
   Firestore üzerinden taşınır. Kamera/mikrofon yoksa oda yine
   açılır: katılımcı listesi + "izleyici" modu.
   ============================================================ */
(function () {
  'use strict';
  var OH = window.OH;
  var esc = OH.esc;
  var RK = 'oh_rooms_v1';

  var CAP = { arkadas: 4, toplum: 16, dershane: 30 };
  var TYPES = {
    arkadas: {
      label: 'Arkadaş Odası', icon: '👥', media: 'video',
      note: 'Özel oda: davet koduyla arkadaşların katılır. Ses + kamera.'
    },
    toplum: {
      label: 'Toplum Sesli Sohbet', icon: '🔊', media: 'audio',
      minPoints: 100,
      note: 'Herkese açık sesli toplu sohbet odası (kamera yok).'
    },
    dershane: {
      label: 'Görüntülü Dershane', icon: '🎥', media: 'video', staffOnly: true,
      note: 'Öğretmenin kamerası + ekran paylaşımı; öğrenciler katılır, soru sorar.'
    }
  };
  var SUBJECTS = ['Matematik', 'Fen Bilimleri', 'Türkçe', 'İngilizce', 'T.C. İnkılap Tarihi', 'Din Kültürü', 'Sosyal Bilgiler'];

  /* Örnek (demo) odalar: yalnızca bu cihazda açılır, başka kullanıcıyla eşleşmez */
  var SEED = [
    { id: 'demo_toplum', type: 'toplum', name: '8. Sınıf Sesli Toplu Sohbet', hostName: 'Zeynep', hostRole: 'ogrenci', hostUid: 'seed', code: '', subject: '', createdAt: 0, cap: 16, demo: true },
    { id: 'demo_arkadas', type: 'arkadas', name: 'Deneme Çalışma Odası', hostName: 'Mert', hostRole: 'ogrenci', hostUid: 'seed', code: 'DENEME', subject: '', createdAt: 0, cap: 4, demo: true },
    { id: 'demo_dershane', type: 'dershane', name: 'Matematik Görüntülü Dershane', hostName: 'Matematik Öğretmeni', hostRole: 'ogretmenM', hostUid: 'seed', code: '', subject: 'Matematik', createdAt: 0, cap: 30, demo: true }
  ];

  /* ---------------- kimlik / yetki ---------------- */
  function roleOf() { return (OH.state.profile && OH.state.profile.role) || 'ogrenci'; }
  function meName() { return (OH.state.profile && OH.state.profile.name) || 'Öğrenci'; }
  function isStaff() {
    var r = roleOf();
    return ['idare', 'yuksekYetki', 'admin', 'adminYardimcisi', 'yetkili', 'guvenlik', 'hakim', 'maviDaire'].indexOf(r) >= 0 || r.indexOf('ogretmen') === 0;
  }
  function devId() {
    try {
      var v = localStorage.getItem('oh_device_v1');
      if (!v) { v = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); localStorage.setItem('oh_device_v1', v); }
      return v;
    } catch (e) { return 'c0'; }
  }
  function tabId() {
    try {
      var t = sessionStorage.getItem('oh_tab_id');
      if (!t) { t = devId() + '-' + Math.random().toString(36).slice(2, 6); sessionStorage.setItem('oh_tab_id', t); }
      return t;
    } catch (e) { return devId(); }
  }
  function cloudOn() { return !!(window.OHFirebase && window.OHFirebase.cloud && window.OHFirebase.cloud.enabled()); }
  function myId() { return cloudOn() ? (window.OHFirebase.cloud.myUid() || tabId()) : tabId(); }

  function canOpen(type) {
    var t = TYPES[type]; if (!t) return false;
    if (OH.isBanned()) return false;
    if (roleOf() === 'veli') return false;
    if (t.staffOnly) return isStaff();
    if (t.minPoints) return isStaff() || (OH.state.points || 0) >= t.minPoints;
    return true;
  }
  function whyNo(type) {
    var t = TYPES[type] || {};
    if (OH.isBanned()) return 'Yasaklama süresi boyunca oda açamazsın.';
    if (roleOf() === 'veli') return 'Veli hesapları oda açamaz ve odalara katılamaz.';
    if (t.staffOnly) return 'Görüntülü dershane yalnızca öğretmen, idare ve yetkili rütbeleri tarafından açılır.';
    if (t.minPoints) return 'Toplum sesli oda açmak için en az Sıradan Öğrenci (100 puan) gerekir. Şu an ' + (OH.state.points || 0) + ' puanın var.';
    return 'Bu odayı şu an açamazsın.';
  }
  function isHost(r) { return !!r && (r.hostUid === myId() || (r.hostUid === tabId())); }

  /* ---------------- oda listesi ---------------- */
  var cloudRooms = [];
  var cloudListening = false;

  function loadLocal() {
    try { var a = JSON.parse(localStorage.getItem(RK) || '[]'); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  }
  function saveLocal(list) { try { localStorage.setItem(RK, JSON.stringify(list)); } catch (e) {} }

  function startCloud() {
    if (!cloudOn() || cloudListening) return;
    cloudListening = true;
    try {
      window.OHFirebase.cloud.listenRooms(function (list) {
        cloudRooms = (list || []).filter(function (r) { return r && !r.closed; });
        if (window.OHSocial && document.getElementById('screen-community') && document.getElementById('screen-community').classList.contains('active')) {
          window.OHSocial.render();
        }
      });
    } catch (e) { cloudListening = false; }
  }

  function allOf(type) {
    var list = cloudOn() ? cloudRooms.filter(function (r) { return r.type === type; })
                         : loadLocal().filter(function (r) { return r.type === type; });
    list = list.slice();
    SEED.forEach(function (s) { if (s.type === type) list.push(s); });
    return list;
  }
  function findRoom(id) {
    var all = [].concat(allOf('arkadas'), allOf('toplum'), allOf('dershane'));
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  }

  function createRoom(type, name, subject) {
    if (!canOpen(type)) { OH.toast(whyNo(type), 'warn'); return Promise.resolve(null); }
    var nm = String(name || '').trim().slice(0, 60) || (TYPES[type].label + ' · ' + meName());
    var room = {
      id: 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      type: type, name: nm, subject: type === 'dershane' ? (subject || 'Genel') : '',
      code: type === 'arkadas' ? Math.random().toString(36).slice(2, 7).toUpperCase() : '',
      hostUid: myId(), hostName: meName(), hostRole: roleOf(),
      createdAt: Date.now(), cap: CAP[type] || 8, demo: false
    };
    if (cloudOn()) {
      return window.OHFirebase.cloud.createRoom(room).then(function () { return room; }, function (e) {
        OH.toast('Oda buluta açılamadı (' + String((e && e.code) || 'hata') + '). Bu cihazda açılıyor.', 'warn');
        saveLocal(loadLocal().concat([room]));
        return room;
      });
    }
    saveLocal(loadLocal().concat([room]));
    return Promise.resolve(room);
  }

  function endRoom(room) {
    if (!room) return;
    if (room.demo) { OH.toast('Örnek oda kapatılamaz; sadece senin odanda gezer.', 'info'); return; }
    if (!isHost(room) && !isStaff()) { OH.toast('Odayı yalnızca kuran kişi (ya da yetkili) bitirebilir.', 'warn'); return; }
    if (S.active && S.room && S.room.id === room.id) leaveRoom(true);
    if (cloudOn() && room.id.charAt(0) === 'r') {
      window.OHFirebase.cloud.deleteRoom(room.id).then(function () {
        OH.toast('Oda bitirildi, herkes çıkarıldı.', 'good');
        refreshViews();
      }, function () { OH.toast('Oda kapatılamadı; internetini kontrol et.', 'bad'); });
    } else {
      saveLocal(loadLocal().filter(function (r) { return r.id !== room.id; }));
      OH.toast('Oda bitirildi.', 'good');
      refreshViews();
    }
  }

  function joinByCode(code) {
    code = String(code || '').trim().toUpperCase();
    if (!code) { OH.toast('Davet kodunu yaz.', 'warn'); return; }
    var all = allOf('arkadas');
    for (var i = 0; i < all.length; i++) if ((all[i].code || '').toUpperCase() === code) { joinRoom(all[i]); return; }
    OH.toast('Bu kodla bir oda bulunamadı. Kod yalnızca odanın açıldığı cihazda/bulutta aranır.', 'bad');
  }

  /* ---------------- arayüz parçaları ---------------- */
  function rb(role) {
    if (role === 'ogrenci') return '<span class="rb sm mint" title="Öğrenci">Ö</span>';
    var R = OH.ROLE_LIST[role] || OH.ROLE_LIST.misafir;
    return '<span class="rb sm ' + R.tone + '" title="' + esc(R.label) + '">' + esc(R.badge) + '</span>';
  }

  function roomItem(r) {
    var t = TYPES[r.type] || TYPES.arkadas;
    var live = S.active && S.room && S.room.id === r.id;
    var h = '<div class="room-item">' +
      '<div class="ri-ico">' + t.icon + '</div>' +
      '<div class="ri-body">' +
        '<b>' + esc(r.name) + '</b>' +
        '<span class="muted small">' + esc(t.label) + (r.subject ? ' · ' + esc(r.subject) : '') +
          ' · kurucu ' + rb(r.hostRole) + ' ' + esc(r.hostName || 'Kurucu') +
          (r.code ? ' · davet kodu <b class="mono">' + esc(r.code) + '</b>' : '') +
          (r.demo ? ' · <i>örnek oda</i>' : '') + '</span>' +
      '</div>' +
      '<button class="btn btn-sm btn-primary" type="button" data-room-join="' + esc(r.id) + '"' + (live ? ' disabled' : '') + '>' + (live ? 'İçindesin' : 'Katıl') + '</button>' +
      ((isHost(r) || (isStaff() && !r.demo)) && !r.demo ? '<button class="btn btn-sm btn-danger" type="button" data-room-end="' + esc(r.id) + '">Bitir</button>' : '') +
    '</div>';
    return h;
  }

  function listHtml(type) {
    var list = allOf(type);
    if (!list.length) return '<div class="empty">Henüz oda yok. İlk odayı sen aç.</div>';
    return '<div class="room-list">' + list.map(roomItem).join('') + '</div>';
  }

  function createFormHtml(type) {
    if (!canOpen(type)) return '<span class="muted small">' + esc(whyNo(type)) + '</span>';
    var ph = type === 'arkadas' ? 'Oda adı (örn. Deneme Çalışma Odası)' : 'Oda adı (örn. 8-A Sesli Sohbet)';
    return '<input type="text" data-room-name="' + type + '" maxlength="50" placeholder="' + ph + '" style="max-width:300px" aria-label="Oda adı">' +
      '<button class="btn btn-primary" type="button" data-room-create="' + type + '">' + (type === 'arkadas' ? 'Arkadaş odası aç' : 'Sesli oda aç') + '</button>';
  }
  function classFormHtml() {
    if (!isStaff()) {
      return '<span class="muted small">' + esc(whyNo('dershane')) + ' Rütbe yükseltmek için ders çalışıp puan kazan ya da öğretmeninden yetki iste.</span>';
    }
    return '<input type="text" data-room-name="dershane" maxlength="50" placeholder="Dershane adı (örn. 8-A Matematik)" style="max-width:300px" aria-label="Dershane adı">' +
      '<select data-room-subject style="max-width:180px" aria-label="Ders">' + SUBJECTS.map(function (s) { return '<option>' + esc(s) + '</option>'; }).join('') + '</select>' +
      '<button class="btn btn-primary" type="button" data-room-create="dershane">Dershane aç</button>';
  }

  /* ---------------- görünümler ---------------- */
  function viewRooms() {
    var h = '<div class="card-head"><h2>Sesli &amp; Görüntülü Odalar</h2><span class="muted small">Arkadaş odaları (özel) · Toplum sesli toplu sohbet</span></div>';
    h += '<div class="note small">Ses ve görüntü doğrudan tarayıcılar arasında (WebRTC) kurulur, hiçbir yerde saklanmaz. Başka bir cihazdaki arkadaşınla bağlanmak için <b>iki tarafın da</b> “Rütbeler &amp; Giriş → Bulut Hesabı (Firebase)” ile giriş yapması gerekir; aynı cihazda açılan pencereler de birbirine bağlanır. Kamera yoksa oda “izleyici” modunda açılır.</div>';
    h += '<h3 class="room-h">👥 Arkadaş Odaları <span class="muted small">— sesli + görüntülü, özel (davet kodu)</span></h3>';
    h += listHtml('arkadas');
    h += '<div class="row" style="margin-top:10px">' + createFormHtml('arkadas') + '</div>';
    h += '<div class="row" style="margin-top:10px">' +
      '<input type="text" id="joinCode" maxlength="8" placeholder="Davet kodu (örn. K7M2Q)" style="max-width:200px" aria-label="Davet kodu">' +
      '<button class="btn" type="button" data-room-code="1">Kodla katıl</button></div>';
    h += '<h3 class="room-h">🔊 Toplum Sesli Toplu Sohbet <span class="muted small">— herkese açık, kamera yok</span></h3>';
    h += listHtml('toplum');
    h += '<div class="row" style="margin-top:10px">' + createFormHtml('toplum') + '</div>';
    h += '<p class="muted small">Oda açma rütbeleri: arkadaş odası → herkes; toplum sesli oda → en az <b>Sıradan Öğrenci (100 puan)</b> ya da öğretmen/yetkili; görüntülü dershane → yalnızca <b>öğretmen, idare, yetkili, admin</b>. Dershaneleri “Görüntülü Dershane” sekmesinden aç.</p>';
    return h;
  }

  function viewClassrooms() {
    var h = '<div class="card-head"><h2>Görüntülü Dershane</h2><span class="muted small">Kamera + ekran paylaşımı · öğretmen ve yetkililer açar</span></div>';
    h += '<div class="note small">Dershaneyi <b>öğretmen (branş), idare, yetkili, admin</b> rütbeleri açar. Öğrenciler katılır, mikrofonla soru sorar, ✋ el kaldırır. Kurucunun rütbe rozeti odada ve listede görünür. Öğretmen ekran paylaşınca sınıf aynı ekranı görür.</div>';
    h += listHtml('dershane');
    h += '<div class="row" style="margin-top:10px">' + classFormHtml() + '</div>';
    h += '<p class="muted small">Ses/görüntü tarayıcılar arasında WebRTC ile kurulur. Sinyal için iki taraf da Bulut Hesabı’na giriş yapmış olmalı. Kurum ağlarında (okul Wi-Fi’si) güvenlik duvarı sesi engelleyebilir; bu durumda oda yazışma ve el kaldırma ile çalışır.</p>';
    return h;
  }

  /* ---------------- oturum (WebRTC) ---------------- */
  var S = {
    active: false, room: null, stream: null, peers: {}, bc: null, unsub: null, timer: null,
    hand: false, viewer: false, modal: null, screenTrack: null, cloud: false
  };

  function stageOpen() { return !!S.modal; }
  function refreshViews() {
    try {
      if (window.OHSocial && document.getElementById('screen-community') && document.getElementById('screen-community').classList.contains('active')) window.OHSocial.render();
    } catch (e) {}
  }

  function sendSig(kind, data, to) {
    if (!S.active || !S.room) return;
    var msg = { from: myId(), to: to || '', name: meName(), role: roleOf(), kind: kind, data: data || null };
    if (S.bc) { try { S.bc.postMessage(msg); } catch (e) {} }
    if (S.cloud && window.OHFirebase.cloud.sendSignal) {
      try { window.OHFirebase.cloud.sendSignal(S.room.id, msg); } catch (e) {}
    }
  }

  function handleSig(msg) {
    if (!S.active || !msg || !S.room) return;
    if (!msg.from || msg.from === myId()) return;
    if (msg.to && msg.to !== myId()) return;
    var p = S.peers[msg.from] || addPeer(msg.from, msg);
    if (msg.name) p.name = msg.name;
    if (msg.role) p.role = msg.role;
    p.seen = Date.now();
    if (msg.kind === 'hi') {
      if (myId() < msg.from) makeOffer(p);
    } else if (msg.kind === 'offer') {
      handleOffer(p, msg.data);
    } else if (msg.kind === 'answer') {
      handleAnswer(p, msg.data);
    } else if (msg.kind === 'ice') {
      addIce(p, msg.data);
    } else if (msg.kind === 'bye') {
      dropPeer(p);
      OH.toast(p.name + ' odadan ayrıldı.', 'info');
    }
    renderStage();
  }

  function addPeer(id, info) {
    if (S.peers[id]) return S.peers[id];
    var p = { id: id, name: (info && info.name) || 'Öğrenci', role: (info && info.role) || 'ogrenci', seen: Date.now(), stream: null, pc: null, ice: [], making: false, remoteSet: false };
    if (typeof window.RTCPeerConnection === 'function') {
      try {
        var pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] });
        pc.onicecandidate = function (e) { if (e && e.candidate) sendSig('ice', { candidate: e.candidate }, id); };
        pc.ontrack = function (e) {
          p.stream = (e.streams && e.streams[0]) ? e.streams[0] : new MediaStream([e.track]);
          renderStage();
        };
        p.pc = pc;
        addTracks(p);
      } catch (e) { p.pc = null; }
    }
    S.peers[id] = p;
    return p;
  }

  function addTracks(p) {
    if (!p.pc || !S.stream) return;
    try {
      S.stream.getTracks().forEach(function (t) {
        var have = p.pc.getSenders().some(function (s) { return s.track === t; });
        if (!have) p.pc.addTrack(t, S.stream);
      });
    } catch (e) {}
  }

  function makeOffer(p) {
    if (!p.pc || p.making) return;
    p.making = true;
    p.pc.createOffer().then(function (offer) {
      return p.pc.setLocalDescription(offer);
    }).then(function () {
      sendSig('offer', { sdp: p.pc.localDescription }, p.id);
    }).catch(function () {}).then(function () { p.making = false; });
  }

  function handleOffer(p, data) {
    if (!p.pc || !data || !data.sdp) return;
    try {
      p.pc.setRemoteDescription(new RTCSessionDescription(data.sdp)).then(function () {
        p.remoteSet = true;
        flushIce(p);
        return p.pc.createAnswer();
      }).then(function (ans) {
        return p.pc.setLocalDescription(ans);
      }).then(function () {
        sendSig('answer', { sdp: p.pc.localDescription }, p.id);
      }).catch(function () {});
    } catch (e) {}
  }

  function handleAnswer(p, data) {
    if (!p.pc || !data || !data.sdp) return;
    try {
      p.pc.setRemoteDescription(new RTCSessionDescription(data.sdp)).then(function () {
        p.remoteSet = true;
        flushIce(p);
      }).catch(function () {});
    } catch (e) {}
  }

  function addIce(p, data) {
    if (!data || !data.candidate) return;
    if (!p.pc) return;
    if (!p.remoteSet) { p.ice.push(data.candidate); return; }
    try { p.pc.addIceCandidate(new RTCIceCandidate(data.candidate)).catch(function () {}); } catch (e) {}
  }
  function flushIce(p) {
    if (!p.pc || !p.remoteSet) return;
    p.ice.splice(0).forEach(function (c) { try { p.pc.addIceCandidate(new RTCIceCandidate(c)).catch(function () {}); } catch (e) {} });
  }

  function dropPeer(p) {
    if (!p) return;
    try { if (p.pc) p.pc.close(); } catch (e) {}
    delete S.peers[p.id];
    renderStage();
  }

  function joinRoom(room) {
    if (!room) return;
    if (OH.isBanned()) { OH.toast('Yasaklama süresince odalara girilemez.', 'bad'); return; }
    if (roleOf() === 'veli') { OH.toast('Veli hesapları sesli/görüntülü odalara katılamaz.', 'bad'); return; }
    if (S.active) leaveRoom(true);
    S.active = true; S.room = room; S.peers = {}; S.hand = false; S.cloud = cloudOn(); S.viewer = false;
    try {
      S.bc = new BroadcastChannel('oh_rtc_' + room.id);
      S.bc.onmessage = function (e) { handleSig(e.data); };
    } catch (e) { S.bc = null; }
    if (S.cloud && window.OHFirebase.cloud.listenSignal) {
      try { S.unsub = window.OHFirebase.cloud.listenSignal(room.id, function (msg) { handleSig(msg); }); } catch (e) {}
    }
    openStage();
    startMedia(room);
    S.timer = setInterval(function () {
      sendSig('hi', null);
      var now = Date.now();
      Object.keys(S.peers).forEach(function (id) { if (now - S.peers[id].seen > 9000) dropPeer(S.peers[id]); });
    }, 2500);
    sendSig('hi', null);
    refreshViews();
  }

  function startMedia(room) {
    var wantVideo = (TYPES[room.type] || {}).media === 'video';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      S.viewer = true;
      OH.toast('Bu cihaz mikrofon/kamera erişimini desteklemiyor. Odaya izleyici olarak girdin.', 'warn');
      renderStage();
      return;
    }
    navigator.mediaDevices.getUserMedia(wantVideo ? { audio: true, video: true } : { audio: true }).then(function (stream) {
      S.stream = stream; S.viewer = false;
      Object.keys(S.peers).forEach(function (id) {
        var p = S.peers[id]; addTracks(p);
        if (myId() < p.id) makeOffer(p);
      });
      renderStage();
    }, function () {
      if (!wantVideo) {
        S.viewer = true;
        OH.toast('Mikrofon izni verilmedi. Odaya izleyici olarak girdin.', 'warn');
        renderStage();
        return;
      }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        S.stream = stream; S.viewer = false;
        OH.toast('Kamera açılamadı; yalnızca sesle bağlandın.', 'warn');
        renderStage();
      }, function () {
        S.viewer = true;
        OH.toast('Mikrofon/kamera izni verilmedi. Odaya izleyici olarak girdin.', 'warn');
        renderStage();
      });
    });
  }

  function leaveRoom(silent) {
    if (!S.active) return;
    S.active = false;
    try { sendSig('bye', null); } catch (e) {}
    Object.keys(S.peers).forEach(function (id) { try { if (S.peers[id].pc) S.peers[id].pc.close(); } catch (e) {} });
    S.peers = {};
    if (S.timer) { clearInterval(S.timer); S.timer = null; }
    if (S.bc) { try { S.bc.close(); } catch (e) {} S.bc = null; }
    if (S.unsub) { try { S.unsub(); } catch (e) {} S.unsub = null; }
    if (S.screenTrack) { try { S.screenTrack.stop(); } catch (e) {} S.screenTrack = null; }
    if (S.stream) { try { S.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} S.stream = null; }
    S.hand = false; S.viewer = false; S.room = null;
    var m = S.modal; S.modal = null;
    if (m) { try { OH.closeModal(m); } catch (e) {} }
    if (!silent) OH.toast('Odadan ayrıldın; mikrofon ve kamera kapatıldı.', 'info');
    refreshViews();
  }

  /* ---------------- oda sahnesi (pencere) ---------------- */
  function stageHtml() {
    return '<div class="room-stage">' +
      '<div class="note small" id="roomInfo"></div>' +
      '<div class="room-tiles" id="roomTiles"></div>' +
      '<div class="row room-ctrls" id="roomCtrls">' +
        '<button class="btn btn-sm" id="rmMic" type="button">🎤 Mikrofon</button>' +
        '<button class="btn btn-sm" id="rmCam" type="button">📷 Kamera</button>' +
        '<button class="btn btn-sm" id="rmScreen" type="button">🖥️ Ekran</button>' +
        '<button class="btn btn-sm" id="rmHand" type="button">✋ El Kaldır</button>' +
        '<button class="btn btn-sm btn-danger" id="rmLeave" type="button">Ayrıl</button>' +
        '<button class="btn btn-sm btn-danger" id="rmEnd" type="button" hidden>⛔ Bitir (odayı kapat)</button>' +
      '</div>' +
      '<div id="roomPeople" class="room-people"></div>' +
      '<p class="muted tiny" style="margin:10px 0 0">Ses/görüntü tarayıcılar arasında doğrudan (WebRTC) akar; kaydedilmez. “Ayrıl” mikrofon ve kamerayı kapatır. “Bitir” odayı herkes için kapatır (yalnızca kuran kişi/yetkili).</p>' +
    '</div>';
  }

  function openStage() {
    var room = S.room;
    var t = TYPES[room.type] || TYPES.arkadas;
    S.modal = OH.openModal({
      wide: true,
      title: t.icon + ' ' + room.name,
      bodyHtml: stageHtml(),
      onMount: function (m) { bindStage(m); }
    });
    if (S.modal) {
      S.modal._onClose = function () { S.modal = null; if (S.active) leaveRoom(true); };
      S.modal.addEventListener('click', function (e) {
        var r = e.target.closest('[data-report]');
        if (r) { if (window.OHReport) window.OHReport.open(r.getAttribute('data-report')); else OH.toast('Şikâyet paneli yüklenemedi.', 'bad'); }
      });
    }
    renderStage();
  }

  function toggleTrack(kind) {
    if (!S.stream) { OH.toast('Mikrofon/kamera açık değil (izleyici modu).', 'warn'); return; }
    var track = kind === 'audio' ? S.stream.getAudioTracks()[0] : S.stream.getVideoTracks()[0];
    if (!track) { OH.toast(kind === 'audio' ? 'Bu cihazda mikrofon yok.' : 'Bu cihazda kamera yok.', 'warn'); return; }
    track.enabled = !track.enabled;
    OH.toast((kind === 'audio' ? 'Mikrofon ' : 'Kamera ') + (track.enabled ? 'açıldı.' : 'kapatıldı.'), 'info');
    renderStage();
  }

  function toggleScreen() {
    if (!isStaff() && !isHost(S.room)) { OH.toast('Ekran paylaşımı öğretmen/yetkili içindir.', 'warn'); return; }
    if (S.screenTrack) {
      try { S.screenTrack.stop(); } catch (e) {}
      S.screenTrack = null;
      OH.toast('Ekran paylaşımı durduruldu.', 'info');
      renderStage();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) { OH.toast('Bu tarayıcı ekran paylaşımını desteklemiyor.', 'bad'); return; }
    navigator.mediaDevices.getDisplayMedia({ video: true }).then(function (st) {
      var track = st.getVideoTracks()[0];
      S.screenTrack = track;
      track.addEventListener('ended', function () { S.screenTrack = null; renderStage(); });
      Object.keys(S.peers).forEach(function (id) {
        var p = S.peers[id]; if (!p.pc) return;
        var snd = p.pc.getSenders().filter(function (x) { return x.track && x.track.kind === 'video'; })[0];
        if (snd) { snd.replaceTrack(track).catch(function () {}); }
        else { try { p.pc.addTrack(track, st); } catch (e) {} makeOffer(p); }
      });
      OH.toast('Ekran paylaşımı başladı.', 'good');
      renderStage();
    }, function () { OH.toast('Ekran paylaşımı iptal edildi.', 'warn'); });
  }

  function bindStage(m) {
    var q = function (id) { return document.getElementById(id); };
    var mic = q('rmMic'); if (mic) mic.addEventListener('click', function () { toggleTrack('audio'); });
    var cam = q('rmCam'); if (cam) cam.addEventListener('click', function () { toggleTrack('video'); });
    var scr = q('rmScreen'); if (scr) scr.addEventListener('click', function () { toggleScreen(); });
    var hand = q('rmHand');
    if (hand) hand.addEventListener('click', function () {
      S.hand = !S.hand;
      OH.toast(S.hand ? '✋ El kaldırdın; öğretmen görecek.' : 'Elini indirdin.', 'info');
      renderStage();
    });
    var lv = q('rmLeave'); if (lv) lv.addEventListener('click', function () { leaveRoom(false); });
    var end = q('rmEnd'); if (end) end.addEventListener('click', function () { endRoom(S.room); });
    m.addEventListener('click', function (e) {
      var r = e.target.closest('[data-report]');
      if (r && window.OHReport) window.OHReport.open(r.getAttribute('data-report'));
    });
  }

  function tileHtml(id, name, role, stream, local, status) {
    var cls = local ? 'rt local' : 'rt';
    var label = '<span class="rt-name">' + rb(role) + ' ' + esc(name) + (local ? ' <i>(sen)</i>' : '') + '</span>';
    if (stream) {
      return '<div class="' + cls + '" data-peer="' + esc(id) + '"><video muted playsinline autoplay data-video="' + esc(id) + '"></video>' + label + '</div>';
    }
    var initial = esc(String(name || '?').trim().charAt(0).toUpperCase() || '?');
    return '<div class="' + cls + ' no-video" data-peer="' + esc(id) + '"><div class="rt-avatar">' + initial + '</div>' + label +
      (status ? '<span class="rt-status">' + esc(status) + '</span>' : '') + '</div>';
  }

  function renderStage() {
    if (!S.modal || !S.room) return;
    var info = document.getElementById('roomInfo');
    var tiles = document.getElementById('roomTiles');
    var people = document.getElementById('roomPeople');
    if (!info || !tiles || !people) return;

    var room = S.room;
    var t = TYPES[room.type] || TYPES.arkadas;
    var ids = Object.keys(S.peers);

    /* bilgi satırı */
    var micOn = S.stream && S.stream.getAudioTracks()[0] && S.stream.getAudioTracks()[0].enabled;
    var camOn = S.stream && S.stream.getVideoTracks()[0] && S.stream.getVideoTracks()[0].enabled;
    var durum = S.viewer ? '👁️ İzleyici modundasın (mikrofon/kamera kapalı).' :
      '🟢 Odadasın · Mikrofon: ' + (micOn ? 'açık' : 'kapalı') + (t.media === 'video' ? ' · Kamera: ' + (camOn ? 'açık' : 'kapalı') : '');
    info.innerHTML = durum + ' · Katılımcı: <b>' + (ids.length + 1) + '</b>' +
      (S.hand ? ' · ✋ Elin havada' : '') +
      '<br><span class="muted tiny">' + (S.cloud ? 'Sinyal: bulut (Firebase) + bu cihaz' : 'Sinyal: yalnızca bu cihazdaki pencereler · başka cihazlar için Bulut Hesabı’na giriş yap') + '</span>';

    /* kutucuklar */
    var html = tileHtml(myId(), meName() + (S.hand ? ' ✋' : ''), roleOf(), S.stream, true, S.viewer ? 'izleyici' : '');
    ids.forEach(function (id) {
      var p = S.peers[id];
      html += tileHtml(id, p.name, p.role, p.stream, false, p.pc ? 'bağlanıyor…' : 'sinyal yok');
    });
    tiles.innerHTML = html;

    /* yerel kamerayı bağla */
    var localVideo = tiles.querySelector('video[data-video="' + myId() + '"]');
    if (localVideo && S.stream) { try { localVideo.srcObject = S.stream; localVideo.play && localVideo.play(); } catch (e) {} }
    ids.forEach(function (id) {
      var p = S.peers[id];
      var v = tiles.querySelector('video[data-video="' + id + '"]');
      if (v && p.stream) { try { v.srcObject = p.stream; v.play && v.play(); } catch (e) {} }
    });

    /* katılımcı listesi + R (şikâyet) düğmeleri */
    var ph = '<div class="row" style="margin-top:4px"><span class="muted small">Katılımcılar:</span>' +
      '<span class="rb-tag">' + rb(roleOf()) + esc(meName()) + ' <i>(sen)</i></span>';
    ids.forEach(function (id) {
      var p = S.peers[id];
      ph += '<span class="rb-tag">' + rb(p.role) + esc(p.name) +
        '<button class="rbtn" type="button" data-report="' + esc(p.name) + '" title="Şikâyet et (R)">R</button></span>';
    });
    ph += '</div>';
    people.innerHTML = ph;

    /* düğme durumları */
    var mic = document.getElementById('rmMic'), cam = document.getElementById('rmCam'), scr = document.getElementById('rmScreen'), hand = document.getElementById('rmHand'), end = document.getElementById('rmEnd');
    if (mic) { mic.textContent = (!S.stream ? '🎤 Mikrofon' : (micOn ? '🎤 Mikrofonu kapat' : '🎤 Mikrofonu aç')); mic.disabled = !S.stream; }
    if (cam) {
      cam.hidden = t.media !== 'video';
      cam.textContent = (!S.stream ? '📷 Kamera' : (camOn ? '📷 Kamerayı kapat' : '📷 Kamerayı aç'));
      cam.disabled = !S.stream;
    }
    if (scr) {
      scr.hidden = !(room.type === 'dershane' && (isStaff() || isHost(room)));
      scr.textContent = S.screenTrack ? '🖥️ Paylaşımı durdur' : '🖥️ Ekran paylaş';
    }
    if (hand) hand.textContent = S.hand ? '✋ El indir' : '✋ El kaldır';
    if (end) {
      end.hidden = !(isHost(room) || isStaff()) || room.demo;
      end.textContent = '⛔ Bitir (odayı kapat)';
    }
  }

  /* ---------------- bağlama (topluluk paneli) ---------------- */
  function bind(root) {
    if (!root) return;
    root.querySelectorAll('[data-room-join]').forEach(function (b) {
      b.addEventListener('click', function () {
        var r = findRoom(b.getAttribute('data-room-join'));
        if (r) joinRoom(r); else OH.toast('Oda bulunamadı.', 'bad');
      });
    });
    root.querySelectorAll('[data-room-end]').forEach(function (b) {
      b.addEventListener('click', function () {
        var r = findRoom(b.getAttribute('data-room-end'));
        if (r) endRoom(r);
      });
    });
    root.querySelectorAll('[data-room-create]').forEach(function (b) {
      b.addEventListener('click', function () {
        var type = b.getAttribute('data-room-create');
        var row = b.closest('.row') || root;
        var inp = row.querySelector('[data-room-name="' + type + '"]');
        var subj = row.querySelector('[data-room-subject]');
        if (!canOpen(type)) { OH.toast(whyNo(type), 'warn'); return; }
        createRoom(type, inp ? inp.value : '', subj ? subj.value : '').then(function (room) {
          if (!room) return;
          OH.toast(type === 'dershane' ? 'Görüntülü dershane açıldı.' : 'Oda açıldı.' + (room.code ? ' Davet kodu: ' + room.code : ''), 'good');
          refreshViews();
          joinRoom(room);
        });
      });
    });
    root.querySelectorAll('[data-room-code]').forEach(function (b) {
      b.addEventListener('click', function () {
        var inp = root.querySelector('#joinCode');
        joinByCode(inp ? inp.value : '');
      });
    });
  }

  function init() {
    startCloud();
    try { document.addEventListener('oh:cloud', function () { cloudListening = false; startCloud(); }); } catch (e) {}
  }

  window.OHRooms = {
    init: init, bind: bind, viewRooms: viewRooms, viewClassrooms: viewClassrooms,
    TYPES: TYPES, CAP: CAP, SEED: SEED,
    active: function () { return S.active ? { room: S.room, peers: Object.keys(S.peers).length } : null; },
    joinRoom: joinRoom, leaveRoom: leaveRoom, endRoom: endRoom, createRoom: createRoom
  };
})();
