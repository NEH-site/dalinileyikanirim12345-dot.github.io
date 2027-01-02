/* ============================================================
   ÖĞRENCİ HAYATI — Firebase katmanı (Auth + Firestore)
   • Google ile giriş, e-posta bağlantısıyla (şifresiz) giriş
   • users/{uid} belgesine puan / kredi / süre / ad eşitleme.
     Kural: tek yazımda en fazla +25 puan ve +1 kredi, günde en fazla
     6 kredi; rütbe (role) ve ceza (bannedUntil) kullanıcı tarafından
     DEĞİŞTİRİLEMEZ — buluttaki değerler esas alınır.
   • complaints koleksiyonuna şikâyet yazma
   Internet yoksa ya da SDK gelmezse uygulama localStorage ile çalışır.
   ============================================================ */
(async function () {
  'use strict';

  var api = (window.OHFirebase = window.OHFirebase || {});
  var SDK_VERSION = '11.10.0';
  var BASE = 'https://www.gstatic.com/firebasejs/' + SDK_VERSION + '/';

  api.state = 'loading';        // loading | ready | off | error
  api.user = null;
  api.syncing = false;
  api.lastSync = 0;
  api.lastError = '';
  api.ready = false;

  var listeners = [];
  var sdk = null, app = null, auth = null, db = null, ref = null;
  var synced = null;            // buluttaki son değerler
  var syncTimer = null, syncBusy = false;
  var DAY_LIMIT_SECONDS = 1800; // 6 oturum × 300 sn

  /* ---------- yardımcılar ---------- */
  function S() { return window.OH ? window.OH.state : null; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(msg, tone) {
    try { if (window.OH && window.OH.toast) window.OH.toast(msg, tone); } catch (e) {}
  }
  function emit() {
    listeners.forEach(function (fn) { try { fn(api); } catch (e) {} });
    try { document.dispatchEvent(new CustomEvent('oh:cloud', { detail: api })); } catch (e) {}
  }

  function authErrorText(e) {
    var c = (e && e.code) || '';
    if (c === 'auth/popup-closed-by-user') return 'Giriş penceresi kapatıldı.';
    if (c === 'auth/popup-blocked') return 'Tarayıcı açılır pencereyi engelledi; izin verip tekrar dene.';
    if (c === 'auth/cancelled-popup-request') return 'Giriş isteği iptal edildi.';
    if (c === 'auth/unauthorized-domain') return 'Bu alan adı Firebase yetkili alan adlarında yok: Firebase Console → Authentication → Settings → Authorized domains listesine neh-site.github.io eklenmeli.';
    if (c === 'auth/operation-not-allowed') return 'Bu giriş yöntemi Firebase Console’da açık değil (Authentication → Sign-in method).';
    if (c === 'auth/invalid-email') return 'E-posta adresi geçersiz.';
    if (c === 'auth/network-request-failed') return 'Ağ hatası: internet bağlantını kontrol et.';
    if (c === 'auth/too-many-requests') return 'Çok fazla deneme yapıldı; biraz sonra tekrar dene.';
    return 'Giriş yapılamadı' + (c ? ' (' + c + ')' : '') + '.';
  }
  function syncErrorText(e) {
    var code = (e && (e.code || e.message)) || '';
    if (/permission-denied/i.test(code)) return 'Bulut yazımı kural gereği reddedildi (rütbe/ceza değiştirilemez ya da sınır aşıldı).';
    if (/unavailable|offline|network|failed to fetch/i.test(code)) return 'İnternet yok: eşitleme ertelendi, veriler bu cihazda güvende.';
    return 'Bulut eşitleme hatası: ' + String(code).slice(0, 120);
  }

  /* ---------- yapılandırma ---------- */
  var cfg = window.OH_FIREBASE_CONFIG;
  if (!cfg || !cfg.projectId || !cfg.apiKey) {
    api.state = 'off';
    render(); emit();
    return;
  }

  /* ---------- SDK (gstatic CDN, yalnızca gerektiğinde indirilir) ---------- */
  try {
    var appMod = await import(BASE + 'firebase-app.js');
    var authMod = await import(BASE + 'firebase-auth.js');
    var fsMod = await import(BASE + 'firebase-firestore.js');
    sdk = { appMod: appMod, authMod: authMod, fsMod: fsMod };
    app = appMod.initializeApp(cfg);
    auth = authMod.getAuth(app);
    db = fsMod.getFirestore(app);
  } catch (e) {
    api.state = 'error';
    api.lastError = 'Firebase SDK yüklenemedi (internet erişimi olmayabilir). Uygulama bu cihazda çalışmaya devam eder.';
    render(); emit();
    return;
  }

  /* Analytics isteğe bağlı; desteklenmiyorsa sessizce atlanır */
  (async function () {
    try {
      if (!cfg.measurementId) return;
      var anMod = await import(BASE + 'firebase-analytics.js');
      if (await anMod.isSupported()) anMod.getAnalytics(app);
    } catch (e) { /* ölçümleme yoksa sorun değil */ }
  })();

  /* ---------- hedef durum (yerel → bulut) ---------- */
  function targetState() {
    var st = S();
    if (!st) return null;
    return {
      points: Math.max(0, st.points || 0),
      credits: Math.min(10, Math.max(0, st.credits || 0)),
      dailyCredits: Math.min(6, Math.max(0, st.earnedCreditsToday || 0)),
      dailyDate: st.day || '',
      studySecondsToday: Math.min(86400, Math.max(0, Math.round((st.todayMinutes || 0) * 60))),
      gameSecondsToday: Math.min(DAY_LIMIT_SECONDS, Math.max(0, Math.round(st.gameSecondsToday || 0))),
      name: String((st.profile && st.profile.name) || 'Öğrenci').slice(0, 40)
    };
  }

  /* Kurallara uyacak biçimde bir sonraki adımı hesapla (null = fark yok) */
  function stepToward(cur, t) {
    var n = {
      points: cur.points, credits: cur.credits, dailyCredits: cur.dailyCredits, dailyDate: cur.dailyDate,
      studySecondsToday: cur.studySecondsToday, gameSecondsToday: cur.gameSecondsToday,
      name: cur.name, role: cur.role, bannedUntil: cur.bannedUntil, lastMessageAt: cur.lastMessageAt
    };
    var moved = false;
    if (t.name && t.name !== n.name) { n.name = t.name; moved = true; }
    if (t.studySecondsToday !== n.studySecondsToday) { n.studySecondsToday = t.studySecondsToday; moved = true; }
    if (t.gameSecondsToday !== n.gameSecondsToday) { n.gameSecondsToday = t.gameSecondsToday; moved = true; }

    var newDay = t.dailyDate && t.dailyDate !== n.dailyDate;
    if (newDay) {
      n.dailyDate = t.dailyDate;
      n.dailyCredits = Math.min(1, t.dailyCredits); // yeni güne geçişte kural en fazla 1 krediye izin verir
      moved = true;
    } else if (t.dailyCredits > n.dailyCredits) {
      n.dailyCredits = Math.min(6, t.dailyCredits);
      moved = true;
    }
    if (t.credits > n.credits) { n.credits = Math.min(10, t.credits, n.credits + 1); moved = true; }
    if (t.points > n.points) { n.points = Math.min(t.points, n.points + 25); moved = true; }
    return moved ? n : null;
  }

  function payloadOf(n) {
    return {
      points: n.points, credits: n.credits, dailyCredits: n.dailyCredits, dailyDate: n.dailyDate,
      studySecondsToday: n.studySecondsToday, gameSecondsToday: n.gameSecondsToday,
      name: n.name, role: n.role, bannedUntil: n.bannedUntil, lastMessageAt: n.lastMessageAt,
      updatedAt: sdk.fsMod.serverTimestamp()
    };
  }

  /* ---------- bulut → yerel birleştirme ---------- */
  function mergeCloud(d) {
    var st = S();
    if (!st) return;
    var cloudPoints = Number(d.points) || 0;
    var cloudCredits = Number(d.credits) || 0;
    st.points = Math.max(st.points || 0, cloudPoints);
    st.credits = Math.min(10, Math.max(st.credits || 0, cloudCredits));
    if (d.dailyDate === st.day) {
      st.earnedCreditsToday = Math.max(st.earnedCreditsToday || 0, Math.min(6, Number(d.dailyCredits) || 0));
    }
    st.gameSecondsToday = Math.min(DAY_LIMIT_SECONDS, Math.max(st.gameSecondsToday || 0, Number(d.gameSecondsToday) || 0));
    if (d.role) st.profile.role = d.role;                       // rütbe buluttan gelir
    if (d.name) st.profile.name = String(d.name).slice(0, 40);
    st.bannedUntil = Number(d.bannedUntil) || 0;
    try { window.OH.save(); } catch (e) {}
  }

  /* ---------- eşitleme ---------- */
  function queueSync() {
    if (!api.ready || !api.user || !ref || syncBusy) return;
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(function () { syncTimer = null; api.sync(); }, 1200);
  }

  api.queueSync = queueSync;

  api.sync = async function () {
    if (!api.ready || !api.user || !sdk || !ref || syncBusy || !synced) return;
    var t = targetState();
    if (!t) return;
    syncBusy = true; api.syncing = true; render();
    try {
      var guard = 0;
      while (guard < 120) {
        guard++;
        var next = stepToward(synced, t);
        if (!next) break;
        await sdk.fsMod.updateDoc(ref, payloadOf(next));
        synced = next;
      }
      api.lastSync = Date.now();
      api.lastError = '';
    } catch (e) {
      api.lastError = syncErrorText(e);
    } finally {
      syncBusy = false; api.syncing = false; render(); emit();
    }
  };

  /* ---------- giriş / çıkış ---------- */
  api.signInGoogle = async function () {
    api.lastError = '';
    try {
      var provider = new sdk.authMod.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await sdk.authMod.signInWithPopup(auth, provider);
    } catch (e) {
      api.lastError = authErrorText(e);
      toast(api.lastError, 'bad');
      render(); emit();
    }
  };

  api.sendEmailLink = async function (email) {
    email = String(email || '').trim();
    api.lastError = '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast('Geçerli bir e-posta adresi gir.', 'warn'); return; }
    try {
      await sdk.authMod.sendSignInLinkToEmail(auth, email, {
        url: location.origin + location.pathname,
        handleCodeInApp: true
      });
      try { localStorage.setItem('oh_email_for_link', email); } catch (e) {}
      toast('Giriş bağlantısı gönderildi: ' + email + '. E-postandaki bağlantıya tıkla.', 'good');
    } catch (e) {
      api.lastError = authErrorText(e);
      toast(api.lastError, 'bad');
    }
    render(); emit();
  };

  api.signOut = async function () {
    try { await sdk.authMod.signOut(auth); } catch (e) {}
    toast('Bulut hesabından çıkıldı. Veriler bu cihazda kaldı.', 'info');
  };

  /* ---------- giriş yapılınca ---------- */
  async function onSignedIn() {
    if (!api.user) return;
    try {
      ref = sdk.fsMod.doc(db, 'users', api.user.uid);
      var snap = await sdk.fsMod.getDoc(ref);
      var day = (S() && S().day) || '';
      if (!snap.exists()) {
        var nm = (S() && S().profile && S().profile.name) ? String(S().profile.name).slice(0, 40) : 'Öğrenci';
        await sdk.fsMod.setDoc(ref, {
          uid: api.user.uid, email: api.user.email || '', name: nm, role: 'ogrenci',
          points: 0, credits: 0, dailyCredits: 0, dailyDate: day,
          studySecondsToday: 0, gameSecondsToday: 0, bannedUntil: 0,
          lastMessageAt: null, updatedAt: sdk.fsMod.serverTimestamp()
        });
        synced = {
          points: 0, credits: 0, dailyCredits: 0, dailyDate: day, studySecondsToday: 0,
          gameSecondsToday: 0, name: nm, role: 'ogrenci', bannedUntil: 0, lastMessageAt: null
        };
        api.lastError = '';
        api.sync();                       // yerel ilerlemeyi adım adım buluta taşı
      } else {
        var d = snap.data() || {};
        synced = {
          points: Number(d.points) || 0, credits: Number(d.credits) || 0,
          dailyCredits: Number(d.dailyCredits) || 0, dailyDate: d.dailyDate || '',
          studySecondsToday: Number(d.studySecondsToday) || 0,
          gameSecondsToday: Number(d.gameSecondsToday) || 0,
          name: d.name || '', role: d.role || 'ogrenci',
          bannedUntil: Number(d.bannedUntil) || 0,
          lastMessageAt: (d.lastMessageAt === undefined ? null : d.lastMessageAt)
        };
        mergeCloud(d);
        api.lastSync = Date.now();
        api.sync();
      }
    } catch (e) {
      api.lastError = syncErrorText(e);
    }
    render(); emit();
  }

  /* ---------- şikâyeti buluta yaz ---------- */
  api.reportComplaint = async function (c) {
    if (!api.ready || !api.user) return false;
    try {
      await sdk.fsMod.addDoc(sdk.fsMod.collection(db, 'complaints'), {
        by: api.user.uid,
        target: String((c && c.target) || '').slice(0, 40),
        reason: String((c && c.reason) || 'Diğer'),
        note: String((c && c.note) || '').slice(0, 300),
        status: 'İnceleniyor',
        at: sdk.fsMod.serverTimestamp()
      });
      return true;
    } catch (e) {
      api.lastError = 'Şikâyet buluta yazılamadı (' + String((e && e.code) || 'hata') + ')';
      return false;
    }
  };

  /* ---------- auth durumu ---------- */
  sdk.authMod.onAuthStateChanged(auth, function (u) {
    api.ready = true;
    api.state = 'ready';
    if (u) {
      api.user = { uid: u.uid, email: u.email || '', name: u.displayName || '', photo: u.photoURL || '' };
      onSignedIn();
    } else {
      api.user = null; synced = null; ref = null;
      api.lastError = '';
    }
    render(); emit();
  });

  /* ---------- e-posta bağlantısıyla girişi tamamla ---------- */
  (function completeEmailLink() {
    try {
      if (!sdk.authMod.isSignInWithEmailLink(auth, location.href)) return;
      var saved = '';
      try { saved = localStorage.getItem('oh_email_for_link') || ''; } catch (e) {}
      var mail = saved || (window.prompt('E-postanı yaz (giriş bağlantısını tamamlamak için):') || '');
      if (!mail) return;
      sdk.authMod.signInWithEmailLink(auth, mail, location.href).then(function () {
        try { localStorage.removeItem('oh_email_for_link'); } catch (e) {}
        try { history.replaceState(null, '', location.pathname + '#/ranks'); } catch (e) {}
        toast('E-posta bağlantısıyla giriş yapıldı.', 'good');
      }).catch(function (e) {
        api.lastError = authErrorText(e);
        toast(api.lastError, 'bad');
        render(); emit();
      });
    } catch (e) {}
  })();

  /* ---------- arayüz ---------- */
  function bind() {
    var g = document.getElementById('fbGoogle');
    if (g) g.addEventListener('click', function () { api.signInGoogle(); });
    var e = document.getElementById('fbEmailSend');
    if (e) e.addEventListener('click', function () {
      var inp = document.getElementById('fbEmail');
      api.sendEmailLink(inp ? inp.value : '');
    });
    var s = document.getElementById('fbSync');
    if (s) s.addEventListener('click', function () { api.sync(); });
    var o = document.getElementById('fbOut');
    if (o) o.addEventListener('click', function () { api.signOut(); });
  }

  function render() {
    var side = document.getElementById('cloudStatus');
    if (side) {
      if (api.state === 'ready') side.textContent = api.user ? 'Bulut: ' + (api.user.email || api.user.name || 'giriş açık') : 'Bulut: giriş yapılmadı';
      else if (api.state === 'loading') side.textContent = 'Bulut: bağlanıyor…';
      else if (api.state === 'error') side.textContent = 'Bulut: bağlantı yok';
      else side.textContent = 'Bulut: kapalı';
    }
    var box = document.getElementById('cloudBox');
    if (!box) return;

    if (api.state === 'loading') {
      box.innerHTML = '<div class="card-head"><h2>Bulut Hesabı (Firebase)</h2></div><div class="note small">Firebase bağlantısı kuruluyor…</div>';
      return;
    }
    if (api.state === 'error' || api.state === 'off') {
      box.innerHTML = '<div class="card-head"><h2>Bulut Hesabı (Firebase)</h2></div>' +
        '<div class="note warn small">' + esc(api.lastError || 'Firebase yapılandırması bulunamadı.') +
        ' Uygulama bu cihazda çalışmaya devam eder; puan ve rutinler kaybolmaz.</div>';
      return;
    }
    if (!api.user) {
      box.innerHTML =
        '<div class="card-head"><h2>Bulut Hesabı (Firebase)</h2><span class="muted small">puanın, kredin ve rütben cihazlar arasında eşitlenir</span></div>' +
        '<p class="muted small" style="margin-bottom:10px">Google ile ya da e-postana gelecek bağlantıyla (şifresiz) giriş yapabilirsin. Giriş yapmasan da her şey bu cihazda çalışmaya devam eder.</p>' +
        '<div class="row"><button class="btn btn-primary" type="button" id="fbGoogle">Google ile Giriş Yap</button></div>' +
        '<div class="row" style="margin-top:10px"><input type="email" id="fbEmail" placeholder="ornek@eposta.com" style="flex:1;min-width:200px" aria-label="E-posta adresi"><button class="btn" type="button" id="fbEmailSend">E-posta Bağlantısı Gönder</button></div>' +
        '<p class="muted tiny" style="margin-top:8px">Google girişi için Firebase Console → Authentication → Settings → Authorized domains listesinde <span class="mono">neh-site.github.io</span> bulunmalıdır. E-posta bağlantısı için Authentication → Sign-in method → Email/Password → “Email link (passwordless sign-in)” açık olmalıdır.</p>' +
        (api.lastError ? '<div class="note bad small" style="margin-top:8px">' + esc(api.lastError) + '</div>' : '');
      bind();
      return;
    }
    box.innerHTML =
      '<div class="card-head"><h2>Bulut Hesabı (Firebase)</h2><span class="muted small">' + esc(api.user.email || '') + '</span></div>' +
      '<div class="note good small">Giriş yapıldı: <b>' + esc(api.user.name || api.user.email || 'Kullanıcı') + '</b>' + (api.user.email ? ' · ' + esc(api.user.email) : '') + '</div>' +
      '<p class="muted small" style="margin-top:8px">Son eşitleme: ' + (api.lastSync ? new Date(api.lastSync).toLocaleTimeString('tr-TR') : 'henüz yok') + (api.syncing ? ' · eşitleniyor…' : '') + '</p>' +
      (api.lastError ? '<div class="note warn small" style="margin-top:6px">' + esc(api.lastError) + '</div>' : '') +
      '<div class="row" style="margin-top:8px"><button class="btn btn-sm btn-primary" type="button" id="fbSync"' + (api.syncing ? ' disabled' : '') + '>Şimdi eşitle</button>' +
      '<button class="btn btn-sm btn-ghost" type="button" id="fbOut">Çıkış yap</button></div>';
    bind();
  }

  /* ---------- odalar (sesli/görüntülü) + sinyalleşme + liderlik ---------- */
  api.cloud = {
    enabled: function () { return !!(api.ready && api.user && db && sdk && sdk.fsMod); },
    myUid: function () { return api.user ? api.user.uid : ''; },
    listenRooms: function (cb) {
      var F = sdk.fsMod;
      var q = F.query(F.collection(db, 'rooms'), F.limit(40));
      return F.onSnapshot(q, function (snap) {
        var list = [];
        snap.forEach(function (d) { var v = d.data() || {}; v.id = d.id; list.push(v); });
        list.sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
        cb(list);
      }, function () { cb([]); });
    },
    createRoom: async function (room) {
      var F = sdk.fsMod;
      await F.setDoc(F.doc(db, 'rooms', room.id), {
        type: room.type, name: String(room.name || '').slice(0, 60), subject: String(room.subject || '').slice(0, 40),
        code: String(room.code || '').slice(0, 8), hostUid: api.user.uid, hostName: String(room.hostName || 'Kurucu').slice(0, 40),
        hostRole: room.hostRole || 'ogrenci', cap: Number(room.cap) || 16, createdAt: Date.now(), closed: false
      });
    },
    deleteRoom: async function (id) {
      var F = sdk.fsMod;
      await F.deleteDoc(F.doc(db, 'rooms', id));
    },
    sendSignal: async function (roomId, msg) {
      var F = sdk.fsMod;
      await F.addDoc(F.collection(db, 'rooms', roomId, 'signal'), {
        from: api.user.uid, to: String(msg.to || ''), name: String(msg.name || '').slice(0, 30), role: String(msg.role || 'ogrenci'),
        kind: String(msg.kind || ''), data: msg.data || null, at: F.serverTimestamp()
      });
    },
    listenSignal: function (roomId, cb) {
      var F = sdk.fsMod;
      var seen = {};
      var q = F.query(F.collection(db, 'rooms', roomId, 'signal'), F.orderBy('at', 'desc'), F.limit(30));
      return F.onSnapshot(q, function (snap) {
        snap.docChanges().forEach(function (ch) {
          var id = ch.doc.id;
          if (seen[id]) return;
          var d = ch.doc.data() || {};
          if (!d.at) return;                       // sunucu zaman damgası henüz gelmedi
          seen[id] = true;
          if (d.from === api.user.uid) return;     // kendi mesajını işleme
          cb({ from: d.from, to: d.to, name: d.name, role: d.role, kind: d.kind, data: d.data });
        });
      }, function () {});
    }
  };

  /* Liderlik tablosu: buluttaki ilk 25 kullanıcı (puan sırasıyla) */
  api.topUsers = async function () {
    if (!api.ready || !api.user || !db) return null;
    try {
      var F = sdk.fsMod;
      var q = F.query(F.collection(db, 'users'), F.orderBy('points', 'desc'), F.limit(25));
      var snap = await F.getDocs(q);
      var out = [];
      snap.forEach(function (d) { var v = d.data() || {}; out.push({ name: v.name, points: Number(v.points) || 0, role: v.role || 'ogrenci' }); });
      return out;
    } catch (e) { return null; }
  };

  api.render = render;
  api.onChange = function (fn) { if (typeof fn === 'function') listeners.push(fn); };

  render();
  emit();
})();
