/* ============================================================
   ÖĞRENCİ HAYATI — çekirdek katman
   Durum (localStorage), puan/kredi ekonomisi, rütbeler,
   bildirim (toast), pencere (modal) ve sekmeler arası senkron.
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'oh_state_v1';
  var DAILY_CREDIT_CAP = 6;   // günde en fazla kazanılabilen Oyun Mola Kredisi
  var MAX_CREDITS = 10;       // elde tutulabilecek en fazla kredi

  /* ---------- küçük yardımcılar ---------- */
  function pad(n) { return String(n).padStart(2, '0'); }
  function todayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function dayOffset(n) { var d = new Date(); d.setDate(d.getDate() + n); return d; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function el(html) {
    var t = document.createElement('template');
    t.innerHTML = String(html).trim();
    return t.content.firstElementChild;
  }
  function ri(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }       // a..b dahil
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  /* ---------- rütbeler ---------- */
  var ROLES = {
    yuksekYetki:    { label: 'Yüksek Yetki', badge: '●', tone: 'black', group: 'Yönetim ve Temel', desc: 'Siyah dolu daire. En üst düzey yönetici; modlama panelini açar, yetki verir, yasaklama uygular.' },
    yetkili:        { label: 'Yetkili', badge: '●', tone: 'green', group: 'Yönetim ve Temel', desc: 'Yeşil daire. Modlama panelini kullanır, şikâyetleri inceler, sohbeti düzenler.' },
    misafir:        { label: 'Misafir', badge: 'Mi', tone: 'gray', group: 'Yönetim ve Temel', desc: 'Giriş yapmamış ziyaretçi. Soru çözebilir; puan yazamaz, sohbete mesaj gönderemez.' },
    idare:          { label: 'İdare', badge: 'İD', tone: 'slate', group: 'Yönetim ve Temel', desc: 'Okul idaresi. Duyuru yayınlar, öğretmenleri görevlendirir.' },

    maviDaire:      { label: 'Öğretmen (Mavi Daire)', badge: '●', tone: 'blue', group: 'Öğretmen Branşları', desc: 'Genel branş öğretmeni. Mor-mavi daire rozeti taşır; özel duyuru yayınlayabilir.' },
    ogretmenM:      { label: 'Matematik Öğretmeni', badge: 'M', tone: 'blue', group: 'Öğretmen Branşları', desc: 'Matematik branşı. Soru çözümü paylaşır, tartışma açar.' },
    ogretmenF:      { label: 'Fen Bilimleri Öğretmeni', badge: 'F', tone: 'blue', group: 'Öğretmen Branşları', desc: 'Fen bilimleri branşı.' },
    ogretmenD:      { label: 'Din Kültürü Öğretmeni', badge: 'D', tone: 'blue', group: 'Öğretmen Branşları', desc: 'Din kültürü ve ahlak bilgisi branşı.' },
    ogretmenI:      { label: 'İngilizce Öğretmeni', badge: 'İ', tone: 'blue', group: 'Öğretmen Branşları', desc: 'İngilizce branşı.' },
    ogretmenInk:    { label: 'İnkılap Tarihi Öğretmeni', badge: 'İNK.', tone: 'blue', group: 'Öğretmen Branşları', desc: 'T.C. inkılap tarihi ve Atatürkçülük branşı.' },
    ogretmenSc:     { label: 'Sosyal Bilgiler Öğretmeni', badge: 'Ş.Ç.', tone: 'blue', group: 'Öğretmen Branşları', desc: 'Sosyal bilgiler / coğrafya branşı (Ş.Ç.).' },
    ogretmenT:      { label: 'Türkçe Öğretmeni', badge: 'T', tone: 'blue', group: 'Öğretmen Branşları', desc: 'Türkçe branşı.' },

    hakim:          { label: 'Hâkim', badge: 'H', tone: 'red', group: 'Ciddi ve Yasaklama Yetkisi (KIRMIZI)', desc: 'Şikâyetleri yargılar, ceza kararı verir. Kırmızı rozet.' },
    admin:          { label: 'Admin', badge: 'A', tone: 'red', group: 'Ciddi ve Yasaklama Yetkisi (KIRMIZI)', desc: 'Kırmızı işaretli yönetici. Yasaklama, kullanıcı atma ve yetki işlemlerini yapar.' },
    adminYardimcisi:{ label: 'Admin Yardımcısı', badge: 'Y', tone: 'red', group: 'Ciddi ve Yasaklama Yetkisi (KIRMIZI)', desc: 'Kırmızı işaretli yardımcı yönetici. Admin adına işlem yapar; yetki dağıtamaz.' },
    guvenlik:       { label: 'Güvenlik', badge: 'G', tone: 'red', group: 'Ciddi ve Yasaklama Yetkisi (KIRMIZI)', desc: 'Kural ihlallerini denetler, geçici uzaklaştırma uygular, şikâyet açar.' },

    veli:           { label: 'Veli Girişi', badge: 'V', tone: 'slate', group: 'Veli', desc: 'Veli hesabı. Çocuğunun çalışma raporunu görür; sohbete yazamaz, puan kazanamaz.' },
    ogrenci:        { label: 'Öğrenci', badge: 'Ö', tone: 'mint', group: 'Öğrenci', desc: 'Ders çalışan öğrenci. Rütbesi Çalışma Puanı arttıkça yükselir.' }
  };

  var STUDENT_RANKS = [
    { min: 1000, key: 'usta',    label: 'Usta Öğrenci',                 badge: 'U',  tone: 'gold',   desc: '1000+ puan. Düzenli çalışmanın karşılığı.' },
    { min: 600,  key: 'zeki',    label: 'Zeki Öğrenci',                 badge: 'Z',  tone: 'violet', desc: '600–999 puan. Konuları pekiştirmiş öğrenci.' },
    { min: 300,  key: 'yuksek',  label: 'Yüksek Seviyeli Öğrenci',      badge: 'YS', tone: 'blue',   desc: '300–599 puan. Yeni nesil sorularda hızlanıyor.' },
    { min: 100,  key: 'siradan', label: 'Sıradan Öğrenci',              badge: 'SÖ', tone: 'mint',   desc: '100–299 puan. Rutinleri düzenli tamamlamaya başladı.' },
    { min: 0,    key: 'yeni',    label: 'Yeni Başlayan',                badge: 'YB', tone: 'gray',   desc: '0–99 puan. İlk rutinini tamamlayınca buradan yükselir.' }
  ];
  var CEZALI = { key: 'cezali', label: 'Cezalı / Erişim Engelli Öğrenci', badge: 'CEZA', tone: 'red', desc: 'Yasaklama süresi boyunca oyun ve sohbet kapalı; ders çalışma açık kalır.' };

  var BOTS = [
    { id: 'banner',   label: 'Banner Bot',   icon: '🔨', tone: 'orange', desc: 'Kırmızı-fosfor turuncu ban çekici. Kural ihlal edenlere yasaklama (ban) uygular.' },
    { id: 'sansur',   label: 'Sansür Bot',   icon: '✂️', tone: 'orange', desc: 'Sansür işaretiyle uygunsuz kelimeleri maskeler.' },
    { id: 'selam',    label: 'Selam Bot',    icon: '👋', tone: 'orange', desc: 'El sallama simgesiyle yeni katılanlara selam verir.' },
    { id: 'guvenlikb',label: 'Güvenlik Bot', icon: '🛡️', tone: 'orange', desc: 'Güvenlik ve kural ihlali denetimi yapar; şüpheli durumu yetkililere bildirir.' }
  ];

  var MOD_ROLES = ['yuksekYetki', 'yetkili', 'admin', 'adminYardimcisi'];
  var ADMIN_ROLES = ['yuksekYetki', 'admin'];

  /* ---------- durum ---------- */
  function defaultRoutines() {
    return [
      { id: 'r_mat20',  title: '20 Matematik Sorusu Çöz',         done: false, builtin: true },
      { id: 'r_fen15',  title: '15 Fen Yeni Nesil Soru',          done: false, builtin: true },
      { id: 'r_tekrar', title: 'Günün Konu Tekrarını Yap',        done: false, builtin: true }
    ];
  }
  function freshState() {
    return {
      v: 1,
      profile: { name: 'Öğrenci', role: 'ogrenci', createdAt: Date.now() },
      points: 0, todayPoints: 0,
      credits: 0, earnedCreditsToday: 0,
      day: todayKey(),
      streak: 0, lastStudyDay: '',
      daily: {},                    // { 'YYYY-MM-DD': puan }
      routines: defaultRoutines(),
      answered: 0, todayAnswered: 0,
      correct: 0, todayCorrect: 0,
      correctSinceCredit: 0,
      focusMinutes: 0, todayMinutes: 0, focusSessions: 0,
      gameSecondsToday: 0,
      coach: 'motive',
      bySubject: {},                // { matematik: { answered, correct } }
      history: [],                  // son 200 soru kimliği
      complaints: [],
      bannedUntil: 0
    };
  }

  var state = load();
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var s = JSON.parse(raw);
        var base = freshState();
        for (var k in base) if (!(k in s)) s[k] = base[k];
        s.profile = Object.assign({}, base.profile, s.profile || {});
        return s;
      }
    } catch (e) { /* bozuk veri: sıfırdan başla */ }
    return freshState();
  }

  var subs = [];
  function onChange(cb) { subs.push(cb); }
  function emit() {
    try { document.dispatchEvent(new CustomEvent('oh:change')); } catch (e) {}
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { toast('Tarayıcı hafızası dolu ya da kapalı; ilerleme kaydedilemiyor.', 'bad'); }
    for (var i = 0; i < subs.length; i++) { try { subs[i](state); } catch (e) {} }
    if (window.OHFirebase && typeof window.OHFirebase.queueSync === 'function') { try { window.OHFirebase.queueSync(); } catch (e) {} }
    emit();
  }

  /* ---------- gün değişimi ---------- */
  function rollover() {
    var t = todayKey();
    if (state.day === t) return false;
    state.day = t;
    state.todayPoints = 0;
    state.todayAnswered = 0;
    state.todayCorrect = 0;
    state.todayMinutes = 0;
    state.earnedCreditsToday = 0;
    state.gameSecondsToday = 0;
    state.routines.forEach(function (r) { if (r.builtin || r.daily !== false) r.done = false; });
    save();
    return true;
  }

  /* ---------- puan ve kredi ---------- */
  function addPoints(n, reason) {
    n = Number(n) || 0;
    if (n <= 0) return;
    rollover();
    var t = todayKey();
    if (state.lastStudyDay !== t) {
      state.streak = (state.lastStudyDay === todayKey(dayOffset(-1))) ? state.streak + 1 : 1;
      state.lastStudyDay = t;
    }
    state.points += n;
    state.todayPoints += n;
    state.daily[t] = (state.daily[t] || 0) + n;
    save();
    toast('+' + n + ' Çalışma Puanı' + (reason ? ' · ' + reason : ''), 'good');
  }

  function addCredit(n, reason) {
    n = n || 1;
    rollover();
    if (state.earnedCreditsToday + n > DAILY_CREDIT_CAP) {
      toast('Günlük kredi hakkı doldu (' + DAILY_CREDIT_CAP + '/gün). Yarın yeniden kredi kazanabilirsin.', 'warn');
      return false;
    }
    var before = state.credits;
    state.credits = clamp(state.credits + n, 0, MAX_CREDITS);
    state.earnedCreditsToday += n;
    save();
    if (state.credits === before) {
      toast('Kredi çantan dolu (' + MAX_CREDITS + '). Önce mevcut kredini kullan.', 'warn');
      return false;
    }
    toast('+' + n + ' Oyun Mola Kredisi' + (reason ? ' · ' + reason : '') + ' (bugün ' + state.earnedCreditsToday + '/' + DAILY_CREDIT_CAP + ')', 'good');
    return true;
  }

  function spendCredit() {
    rollover();
    if (state.credits < 1) return false;
    state.credits -= 1;
    save();
    return true;
  }

  /* ---------- rütbe hesabı ---------- */
  function studentRank(points) {
    for (var i = 0; i < STUDENT_RANKS.length; i++) if (points >= STUDENT_RANKS[i].min) return STUDENT_RANKS[i];
    return STUDENT_RANKS[STUDENT_RANKS.length - 1];
  }
  function isBanned() { return state.bannedUntil && state.bannedUntil > Date.now(); }
  function badge() {
    var role = state.profile.role;
    if (role === 'ogrenci') {
      if (isBanned()) return CEZALI;
      return studentRank(state.points);
    }
    var r = ROLES[role] || ROLES.misafir;
    return { key: role, label: r.label, badge: r.badge, tone: r.tone, desc: r.desc };
  }
  function badgeHtml(cls) {
    var b = badge();
    return '<span class="rb ' + b.tone + (cls ? ' ' + cls : '') + '" title="' + esc(b.label) + '">' + esc(b.badge) + '</span>';
  }
  function canMod() { return MOD_ROLES.indexOf(state.profile.role) >= 0; }
  function canAdmin() { return ADMIN_ROLES.indexOf(state.profile.role) >= 0; }

  /* ---------- başarımlar ---------- */
  function markRoutine(id) {
    var r = state.routines.find(function (x) { return x.id === id; });
    if (!r) return;
    rollover();
    r.done = !r.done;
    save();
    if (r.done) {
      addPoints(10, 'rutin: ' + r.title);
      addCredit(1, 'rutin tamamlandı');
    }
  }
  function addRoutine(title) {
    title = String(title || '').trim().slice(0, 70);
    if (!title) return false;
    state.routines.push({ id: 'r_' + uid(), title: title, done: false });
    save();
    return true;
  }
  function removeRoutine(id) {
    state.routines = state.routines.filter(function (r) { return r.id !== id; });
    save();
  }
  function resetRoutines() {
    state.routines.forEach(function (r) { r.done = false; });
    save();
  }
  function routineProgress() {
    var total = state.routines.length, done = state.routines.filter(function (r) { return r.done; }).length;
    return { done: done, total: total, pct: total ? Math.round(done / total * 100) : 0 };
  }

  /* ---------- günlük soru sayacı ---------- */
  function countAnswer(subject, correct) {
    rollover();
    state.answered += 1; state.todayAnswered += 1;
    if (correct) { state.correct += 1; state.todayCorrect += 1; }
    if (subject) {
      var b = state.bySubject[subject] || (state.bySubject[subject] = { answered: 0, correct: 0 });
      b.answered += 1; if (correct) b.correct += 1;
    }
    save();
  }

  /* ---------- bildirim ---------- */
  function toast(msg, tone) {
    var box = document.getElementById('toasts');
    if (!box) { console.log('[toast]', msg); return; }
    var t = document.createElement('div');
    t.className = 'toast' + (tone ? ' ' + tone : '');
    t.setAttribute('role', 'status');
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 320); }, 3600);
  }

  /* ---------- pencere (modal) ---------- */
  var modalStack = [];
  function openModal(o) {
    o = o || {};
    var root = document.getElementById('modalRoot');
    if (!root) return null;
    var back = el(
      '<div class="modal-back">' +
        '<div class="modal' + (o.wide ? ' wide' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.title || 'Pencere') + '">' +
          '<div class="modal-head"><h3>' + esc(o.title || '') + '</h3><button class="icon-btn" data-close aria-label="Kapat">✕</button></div>' +
          '<div class="modal-body">' + (o.bodyHtml || '') + '</div>' +
          (o.footHtml ? '<div class="modal-foot">' + o.footHtml + '</div>' : '') +
        '</div>' +
      '</div>'
    );
    back.addEventListener('click', function (e) {
      if (e.target === back || e.target.closest('[data-close]')) closeModal(back);
    });
    root.appendChild(back);
    modalStack.push(back);
    if (typeof o.onMount === 'function') o.onMount(back);
    return back;
  }
  function closeModal(which) {
    var m = which || modalStack[modalStack.length - 1];
    if (!m) return;
    modalStack = modalStack.filter(function (x) { return x !== m; });
    if (m.parentNode) m.parentNode.removeChild(m);
    if (typeof m._onClose === 'function') m._onClose();
  }
  function closeAllModals() { modalStack.slice().forEach(closeModal); }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modalStack.length) closeModal();
  });

  /* ---------- sekmeler arası senkron ---------- */
  var ch = null, handlers = {};
  try { ch = new BroadcastChannel('ogrenci_hayati_sync'); } catch (e) { ch = null; }
  function broadcast(type, data) {
    if (ch) { try { ch.postMessage({ type: type, data: data || null }); } catch (e) {} }
  }
  function onSync(type, cb) { (handlers[type] = handlers[type] || []).push(cb); }
  if (ch) {
    ch.onmessage = function (e) {
      var h = e.data && handlers[e.data.type];
      if (h) h.forEach(function (fn) { try { fn(e.data.data || {}); } catch (err) {} });
    };
  }

  /* ---------- dışa açılan yüzey ---------- */
  var OH = {
    KEYS: { state: KEY, chat: 'oh_chat_v1', ai: 'oh_ai_v1', social: 'oh_social_v1', games: 'oh_games_v1' },
    DAILY_CREDIT_CAP: DAILY_CREDIT_CAP,
    ROLE_LIST: ROLES, STUDENT_RANKS: STUDENT_RANKS, CEZALI: CEZALI, BOTS: BOTS,
    MOD_ROLES: MOD_ROLES,
    get state() { return state; },
    save: save, onChange: onChange, rollover: rollover,
    addPoints: addPoints, addCredit: addCredit, spendCredit: spendCredit,
    studentRank: studentRank, badge: badge, badgeHtml: badgeHtml, isBanned: isBanned,
    canMod: canMod, canAdmin: canAdmin,
    markRoutine: markRoutine, addRoutine: addRoutine, removeRoutine: removeRoutine,
    resetRoutines: resetRoutines, routineProgress: routineProgress,
    countAnswer: countAnswer,
    toast: toast, openModal: openModal, closeModal: closeModal, closeAllModals: closeAllModals,
    broadcast: broadcast, onSync: onSync,
    todayKey: todayKey, dayOffset: dayOffset, fmtDay: function (d) { return todayKey(d); },
    esc: esc, el: el, ri: ri, pick: pick, shuffle: shuffle, uid: uid, clamp: clamp,
    resetAll: function () { state = freshState(); save(); }
  };
  window.OH = OH;

  /* Her açılışta gün devrini kontrol et */
  try { OH.rollover(); } catch (e) {}
})();
