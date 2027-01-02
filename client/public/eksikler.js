/* ============================================================
   Öğrenci Hayatı — eklenti katmanı (eksik kalanlar) v2
   Eski React dosyalarına dokunmaz. Sade, resmî görünüm.

   • Rütbe kılavuzu
   • Yetkili giriş (Yüksek Yetki şifresi: aşağıdaki KONFIG.SAHIP_SIFRESI)
   • Şikâyet (kırmızı R) — "1 hafta ban" kuralı
   • Yazılı sohbet dershane — 5 saniye bekleme
   • Botlar — küfür/uygunsuzluk algılama açık, ceza varsayılan açık
   • Duyurular — herkesin gördüğü pano (Firestore) + ana menü şeridi + "+"
   • Modlama & yetki (yalnız Yüksek Yetki)
   ============================================================ */
(function () {
  'use strict';
  if (window.__ohEksikPanel) return;
  window.__ohEksikPanel = true;

  /* ==================== AYARLAR ==================== */
  var KONFIG = {
    /* Yüksek Yetki (program sahibi) kişisel şifresi. İstediğin zaman bu satırı değiştir. */
    SAHIP_SIFRESI: 'Nadi_26634703578',
    KUFUR_CEZASI_GUN: 7,   /* küfürde varsayılan ceza: 1 hafta */
    SPAM_CEZASI_GUN: 3,    /* reklam/spam cezası */
    FB_PROJE: 'hersey-dahil-ba45c',
    FB_KEY: 'AIzaSyDw8ZEgoMtJluo6-7b0XucwQ6_-_HCLJ7g', /* herkese açık web anahtarı (site paketinde de var) */
    DUYURU_CAT: ['Genel', 'Matematik', 'Türkçe', 'Fen', 'Sosyal', 'İngilizce', 'Etkinlik', 'Soru-Cevap']
  };

  var C = {
    bg: '#12161d', bg2: '#171c25', line: '#2a3240', text: '#e6e9ef', mute: '#98a2b3',
    blue: '#2f6fed', green: '#1f8f5f', red: '#c9312a', amber: '#a86a12'
  };

  /* ==================== KÜFÜR SÖZLÜĞÜ ==================== */
  var KUFUR = ['amk', 'aq', 'oc', 'orospu', 'orospucocugu', 'sik', 'siktir', 'sikik', 'sikis', 'yavsak', 'serefsiz',
    'gerizekali', 'salak', 'aptal', 'hain', 'kahpe', 'pic', 'gavat', 'ibne', 'pezevenk', 'surtuk', 'kaltak',
    'amina', 'aminakoyim', 'anani', 'avradini', 'gotveren', 'yarrak', 'yarak', 'tasak', 'sg', 'yavru'];

  function norm(s) {
    return String(s || '').toLowerCase()
      .replace(/ı/g, 'i').replace(/İ/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g')
      .replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c')
      .replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's')
      .replace(/@/g, 'a').replace(/\$/g, 's');
  }
  function kufurBul(text) {
    var toks = norm(text).split(/[^a-z]+/).filter(Boolean);
    for (var i = 0; i < toks.length; i++) if (KUFUR.indexOf(toks[i]) !== -1) return toks[i];
    return '';
  }
  function linkBul(text) {
    return /(https?:\/\/|www\.|[a-z0-9-]+\.(com|net|org|ru|xyz|tk|info)(\/|\b))/i.test(text);
  }

  /* ==================== KÜÇÜK YARDIMCILAR ==================== */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function lsGet(k, d) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function saat(ts) { var d = new Date(ts); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function tarih(ts) { try { return new Date(ts).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
  function kalanSure(ms) {
    if (ms <= 0) return '';
    var h = Math.floor(ms / 3600000), g = Math.floor(h / 24); h = h % 24;
    return (g ? g + ' gün ' : '') + (h ? h + ' saat' : '');
  }

  /* ==================== DURUM ==================== */
  var state = {
    open: false,
    tab: 'ranks',
    step: 0,
    flow: { name: '', email: '', pw: '', consent: '', smsPw: '', sms: '', face: false },
    complaints: lsGet('oh_complaints_v1', []),
    msgs: (function () {
      var saved = lsGet('oh_dershane_v1', []);
      if (saved.length) return saved;
      return [
        { id: 'd1', name: 'Zeynep', rank: 'Yüksek Seviyeli Öğrenci', text: 'Selam, ödev var mı?', at: Date.now() - 600000 },
        { id: 'd2', name: 'Mert', rank: 'Sıradan Öğrenci', text: 'Fen ünite sonu değerlendirmesi yarın.', at: Date.now() - 480000 }
      ];
    })(),
    lastSent: 0,
    chatDraft: '',
    rep: { target: '', reason: '', note: '' },
    yetki: lsGet('oh_yetki_v1', ''),
    modOpen: false,
    selStudent: null,
    studentState: {},
    modText: '',
    modOut: '',
    bots: {
      sansur: lsGet('oh_bot_sansur_v1', true),
      guvenlik: lsGet('oh_bot_guvenlik_v1', true),
      baner: lsGet('oh_bot_baner_v1', true),
      selam: lsGet('oh_bot_selam_v1', true)
    },
    botLog: lsGet('oh_bot_log_v1', []),
    ceza: lsGet('oh_ceza_v1', null),
    duyurular: lsGet('oh_duyurular_v1', []),
    duyuruBusy: false,
    duyuruMsg: '',
    duyuruDraft: { text: '', cat: 'Genel', urgent: false },
    auth: lsGet('oh_anon_v1', null)
  };

  function sahipSifre() { return lsGet('oh_sahip_sifre_v1', KONFIG.SAHIP_SIFRESI); }
  function sahipMi() { return state.yetki === 'sahip'; }

  /* ==================== BİLDİRİM ==================== */
  function toast(msg) {
    var box = document.getElementById('ohToasts');
    if (!box) { box = document.createElement('div'); box.id = 'ohToasts'; document.body.appendChild(box); }
    var t = document.createElement('div');
    t.className = 'oh-toast';
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { t.remove(); }, 300); }, 3200);
  }

  /* ==================== GÖRÜNÜM (CSS) ==================== */
  function injectCss() {
    if (document.getElementById('ohCss')) return;
    var st = document.createElement('style');
    st.id = 'ohCss';
    st.textContent = [
      '#ohFab{position:fixed;right:16px;bottom:16px;z-index:9990;display:flex;gap:8px;align-items:center}',
      '.oh-fab{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:42px;padding:0 14px;border-radius:10px;border:1px solid #2a3240;background:#12161d;color:#e6e9ef;font:600 13px/1 system-ui,sans-serif;cursor:pointer}',
      '.oh-fab:hover{background:#1a2029}',
      '.oh-fab.artı,.oh-fab.plus{width:42px;padding:0;font-size:19px;font-weight:500;background:#2f6fed;border-color:#2f6fed;color:#fff}',
      '.oh-fab.plus:hover{background:#265ed0}',
      '.oh-overlay{position:fixed;inset:0;z-index:9999;background:rgba(8,11,16,.78);display:flex;align-items:flex-start;justify-content:center;padding:24px 14px;overflow:auto}',
      '.oh-modal{width:min(900px,100%);background:#12161d;border:1px solid #2a3240;border-radius:12px;padding:18px 20px;color:#e6e9ef;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}',
      '.oh-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-bottom:10px;border-bottom:1px solid #2a3240}',
      '.oh-head h3{margin:0;font-size:16px;font-weight:700}',
      '.oh-x{background:transparent;border:0;color:#98a2b3;font-size:17px;cursor:pointer;padding:4px 8px;border-radius:8px}',
      '.oh-x:hover{background:#1a2029;color:#e6e9ef}',
      '.oh-tabs{display:flex;gap:2px;flex-wrap:wrap;border-bottom:1px solid #2a3240;margin:0 0 14px}',
      '.oh-tab{background:transparent;border:0;border-bottom:2px solid transparent;padding:10px 12px;color:#98a2b3;font:600 13px system-ui,sans-serif;cursor:pointer}',
      '.oh-tab:hover{color:#e6e9ef}',
      '.oh-tab.active{color:#e6e9ef;border-bottom-color:#2f6fed}',
      '.oh-note{background:#171c25;border:1px solid #2a3240;border-radius:8px;padding:10px 12px;color:#b6c0d0;font-size:13px;line-height:1.55;margin-bottom:12px}',
      '.oh-warn{background:rgba(201,49,42,.10);border:1px solid rgba(201,49,42,.45);border-radius:8px;padding:10px 12px;color:#f7b4af;font-size:13px;font-weight:600;line-height:1.5;margin-bottom:12px}',
      '.oh-ok{background:rgba(31,143,95,.12);border:1px solid rgba(31,143,95,.5);border-radius:8px;padding:10px 12px;color:#9fe3c2;font-size:13px;margin-bottom:12px}',
      '.oh-group{margin-bottom:16px}',
      '.oh-group h4{margin:0 0 8px;font:600 12px system-ui;letter-spacing:.04em;text-transform:uppercase;color:#98a2b3}',
      '.oh-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px}',
      '.oh-role{display:flex;gap:10px;align-items:flex-start;background:#171c25;border:1px solid #2a3240;border-radius:8px;padding:9px 11px}',
      '.oh-rb{flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font:700 10px ui-monospace,monospace;color:#0d1117}',
      '.oh-role b{display:block;font-size:13px;color:#e6e9ef;font-weight:600}',
      '.oh-role span{font-size:11.5px;color:#98a2b3;line-height:1.45}',
      '.oh-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px}',
      '.oh-input{padding:9px 11px;border-radius:8px;border:1px solid #2a3240;background:#171c25;color:#e6e9ef;font:400 14px system-ui,sans-serif;box-sizing:border-box}',
      '.oh-input:focus{outline:none;border-color:#2f6fed}',
      '.oh-input::placeholder{color:#6b7688}',
      '.oh-btn{display:inline-flex;align-items:center;justify-content:center;padding:9px 14px;border-radius:8px;border:1px solid #2a3240;background:#171c25;color:#e6e9ef;font:600 13px system-ui,sans-serif;cursor:pointer;white-space:nowrap}',
      '.oh-btn:hover{background:#1f2630}',
      '.oh-btn.primary{background:#2f6fed;border-color:#2f6fed;color:#fff}',
      '.oh-btn.primary:hover{background:#265ed0}',
      '.oh-btn.danger{background:rgba(201,49,42,.14);border-color:rgba(201,49,42,.55);color:#f7b4af}',
      '.oh-btn:disabled{opacity:.45;cursor:not-allowed}',
      '.oh-steps{display:flex;flex-direction:column;gap:2px;margin-bottom:12px}',
      '.oh-step{display:flex;gap:10px;padding:6px 0;opacity:.42;font-size:12.5px}',
      '.oh-step.active,.oh-step.done{opacity:1}',
      '.oh-step .n{width:22px;height:22px;border-radius:50%;background:#1f2630;display:grid;place-items:center;font:700 11px ui-monospace,monospace;flex:none;color:#e6e9ef}',
      '.oh-step.active .n{background:#2f6fed;color:#fff}',
      '.oh-step.done .n{background:rgba(31,143,95,.25);color:#9fe3c2}',
      '.oh-step b{display:block;font-size:13px;color:#e6e9ef;font-weight:600}',
      '.oh-step span{color:#98a2b3;font-size:11.5px}',
      '.oh-msg{display:flex;gap:10px;padding:9px 2px;border-bottom:1px solid #222a35;font-size:13px;align-items:flex-start}',
      '.oh-msg:last-child{border-bottom:0}',
      '.oh-msg .b{flex:1;min-width:0}',
      '.oh-msg .m{font-size:11.5px;color:#98a2b3;display:flex;gap:6px;flex-wrap:wrap;align-items:center}',
      '.oh-msg .m b{color:#e6e9ef;font-weight:600}',
      '.oh-msg .t{color:#e6e9ef;word-break:break-word;line-height:1.5}',
      '.oh-r{flex:none;width:26px;height:26px;border-radius:6px;border:1px solid rgba(201,49,42,.6);background:rgba(201,49,42,.14);color:#f7b4af;font:700 12px system-ui;cursor:pointer}',
      '.oh-r:hover{background:#c9312a;color:#fff}',
      '.oh-list{max-height:260px;overflow:auto;padding-right:4px}',
      '.oh-empty{text-align:center;color:#98a2b3;font-size:13px;padding:16px;border:1px dashed #2a3240;border-radius:8px}',
      '.oh-split{display:grid;grid-template-columns:1fr 1fr;gap:14px}',
      '@media (max-width:820px){.oh-split{grid-template-columns:1fr}}',
      '.oh-stu{display:flex;align-items:center;gap:8px;background:#171c25;border:1px solid #2a3240;border-radius:8px;padding:7px 10px;font-size:13px;cursor:pointer;margin-bottom:6px}',
      '.oh-stu.sel{border-color:#2f6fed;background:rgba(47,111,237,.14)}',
      '.oh-pill{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;border:1px solid #2a3240;font-size:12px;color:#98a2b3}',
      '.oh-pill.on{border-color:rgba(31,143,95,.5);color:#9fe3c2;background:rgba(31,143,95,.10)}',
      '.oh-switch{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;border:1px solid #2a3240;border-radius:8px;background:#171c25;margin-bottom:8px}',
      '.oh-switch b{font-size:13px;font-weight:600;display:block}',
      '.oh-switch span{font-size:11.5px;color:#98a2b3}',
      '.oh-toggle{appearance:none;width:40px;height:22px;border-radius:11px;background:#2a3240;position:relative;cursor:pointer;border:0;flex:none}',
      '.oh-toggle:after{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#98a2b3;transition:all .15s}',
      '.oh-toggle:checked{background:#1f8f5f}',
      '.oh-toggle:checked:after{left:21px;background:#fff}',
      '.oh-toggle:disabled{opacity:.5;cursor:not-allowed}',
      '.oh-log{font:400 12px/1.6 ui-monospace,monospace;color:#b6c0d0;max-height:200px;overflow:auto;background:#171c25;border:1px solid #2a3240;border-radius:8px;padding:10px}',
      '#ohToasts{position:fixed;left:16px;bottom:16px;z-index:10000;display:flex;flex-direction:column;gap:8px}',
      '.oh-toast{background:#171c25;border:1px solid #2a3240;border-left:3px solid #2f6fed;border-radius:8px;padding:10px 13px;color:#e6e9ef;font:500 13px system-ui,sans-serif;max-width:340px;transition:opacity .3s}',
      '.oh-toast.out{opacity:0}',
      /* ana menü duyuru şeridi */
      '#ohDuyuruStrip{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;margin:0 0 14px;padding:9px 12px;background:#12161d;border:1px solid #2a3240;border-radius:10px;color:#e6e9ef;font:400 13px system-ui,sans-serif}',
      '#ohDuyuruStrip .oh-ds-tag{flex:none;font:700 10.5px system-ui;letter-spacing:.08em;color:#9fe3c2;border:1px solid rgba(31,143,95,.5);border-radius:4px;padding:3px 6px}',
      '#ohDuyuruStrip .oh-ds-text{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#e6e9ef}',
      '#ohDuyuruStrip .oh-ds-meta{flex:none;color:#98a2b3;font-size:11.5px}',
      '#ohDuyuruStrip .oh-ds-btn{flex:none;background:transparent;border:1px solid #2a3240;border-radius:7px;color:#c8d0dc;font:600 12px system-ui;padding:5px 9px;cursor:pointer}',
      '#ohDuyuruStrip .oh-ds-btn:hover{background:#1a2029;color:#fff}',
      '#ohDuyuruStrip .oh-ds-plus{flex:none;width:28px;height:28px;border:0;border-radius:7px;background:#2f6fed;color:#fff;font-size:17px;line-height:1;cursor:pointer}',
      '.oh-urgent{display:inline-block;font:700 10.5px system-ui;color:#f7b4af;margin-right:6px}'
    ].join('');
    document.head.appendChild(st);
  }

  /* ==================== FIREBASE REST ==================== */
  function httpJson(url, opts, cb) {
    fetch(url, opts).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (d) { cb(null, r.status, d); });
    }).catch(function (e) { cb(e); });
  }

  function anonGiris(cb) {
    httpJson('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + KONFIG.FB_KEY, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ returnSecureToken: true })
    }, function (err, status, d) {
      if (err || !d || !d.idToken) return cb('Kimlik açılamadı');
      state.auth = { idToken: d.idToken, refreshToken: d.refreshToken, uid: d.localId, exp: Date.now() + (+d.expiresIn || 3600) * 1000 };
      lsSet('oh_anon_v1', state.auth);
      cb(null, state.auth.idToken);
    });
  }

  function tokenAl(cb) {
    if (state.auth && state.auth.idToken && state.auth.exp > Date.now() + 60000) return cb(null, state.auth.idToken);
    if (state.auth && state.auth.refreshToken) {
      return httpJson('https://securetoken.googleapis.com/v1/token?key=' + KONFIG.FB_KEY, {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(state.auth.refreshToken)
      }, function (err, status, d) {
        if (!err && d && d.id_token) {
          state.auth = { idToken: d.id_token, refreshToken: d.refresh_token || state.auth.refreshToken, uid: d.user_id || state.auth.uid, exp: Date.now() + (+d.expires_in || 3600) * 1000 };
          lsSet('oh_anon_v1', state.auth);
          return cb(null, state.auth.idToken);
        }
        anonGiris(cb);
      });
    }
    anonGiris(cb);
  }

  function fsDeger(v) {
    if (!v) return '';
    if (v.stringValue != null) return v.stringValue;
    if (v.timestampValue) return Date.parse(v.timestampValue);
    if (v.booleanValue != null) return v.booleanValue;
    if (v.integerValue != null) return Number(v.integerValue);
    if (v.arrayValue) return (v.arrayValue.values || []).map(fsDeger);
    return '';
  }

  function duyuruOku(cb) {
    tokenAl(function (err, tok) {
      if (err) return cb && cb('Kimlik açılamadı');
      var url = 'https://firestore.googleapis.com/v1/projects/' + KONFIG.FB_PROJE + '/databases/(default)/documents:runQuery';
      httpJson(url, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok },
        body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'announcements' }], orderBy: [{ field: { fieldPath: 'createdAt' }, direction: 'DESCENDING' }], limit: 15 } })
      }, function (e2, status, data) {
        if (e2 || !Array.isArray(data)) return cb && cb('Duyurular alınamadı');
        var list = [];
        data.forEach(function (row) {
          if (!row || !row.document) return;
          var f = row.document.fields || {};
          list.push({
            id: row.document.name.split('/').pop(),
            text: fsDeger(f.text) || '',
            author: fsDeger(f.authorName) || 'Öğrenci',
            cat: fsDeger(f.cat) || 'Genel',
            urgent: !!fsDeger(f.urgent),
            at: fsDeger(f.createdAt) || Date.now()
          });
        });
        state.duyurular = list;
        lsSet('oh_duyurular_v1', list.slice(0, 15));
        seritCiz();
        if (state.open && state.tab === 'duyuru') render();
        cb && cb(null);
      });
    });
  }

  function duyuruGonder(text, cat, urgent, cb) {
    tokenAl(function (err, tok) {
      if (err || !state.auth) return cb('auth');
      var doc = 'projects/' + KONFIG.FB_PROJE + '/databases/(default)/documents/announcements/' + 'oh' + uid().replace(/[^a-z0-9]/gi, '');
      var yazar = sahipMi() ? 'Nadi (Yüksek Yetki)' : 'Öğrenci';
      var body = { writes: [{
        update: { name: doc, fields: {
          text: { stringValue: text }, image: { stringValue: '' }, authorId: { stringValue: state.auth.uid },
          authorName: { stringValue: yazar }, cat: { stringValue: cat }, pinned: { booleanValue: false },
          poll: { arrayValue: { values: [] } }, eventDate: { stringValue: '' }, urgent: { booleanValue: !!urgent }
        } },
        updateTransforms: [{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }],
        currentDocument: { exists: false }
      }] };
      httpJson('https://firestore.googleapis.com/v1/projects/' + KONFIG.FB_PROJE + '/databases/(default)/documents:commit', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok },
        body: JSON.stringify(body)
      }, function (e2, status, d) {
        if (e2 || status !== 200) return cb(status === 403 ? 'denied' : 'hata');
        state.duyurular.unshift({ id: doc.split('/').pop(), text: text, author: yazar, cat: cat, urgent: !!urgent, at: Date.now() });
        state.duyurular = state.duyurular.slice(0, 15);
        lsSet('oh_duyurular_v1', state.duyurular);
        seritCiz();
        cb(null);
      });
    });
  }

  /* ==================== BOTLAR ==================== */
  function botLogEkle(bot, msg) {
    state.botLog.unshift({ at: Date.now(), bot: bot, msg: msg });
    state.botLog = state.botLog.slice(0, 40);
    lsSet('oh_bot_log_v1', state.botLog);
  }

  function cezaVar() { return !!(state.ceza && state.ceza.until > Date.now()); }
  function cezaUygula(gun, neden, kim) {
    state.ceza = { until: Date.now() + gun * 86400000, gun: gun, neden: neden, kim: kim || 'Sen' };
    lsSet('oh_ceza_v1', state.ceza);
  }
  function cezaKaldir() { state.ceza = null; lsSet('oh_ceza_v1', null); }

  /*Mesajı botlara denetlet: {ok:boolean, neden:string, ceza:number}*/
  function botDenetle(text) {
    if (state.bots.sansur) {
      var k = kufurBul(text);
      if (k) return { ok: false, neden: 'Küfür / hakaret', ceza: KONFIG.KUFUR_CEZASI_GUN, bot: 'Sansür Bot' };
    }
    if (state.bots.guvenlik) {
      if (linkBul(text)) return { ok: false, neden: 'Reklam / dış bağlantı', ceza: KONFIG.SPAM_CEZASI_GUN, bot: 'Güvenlik Bot' };
      if (text.length > 12 && text === text.toLocaleUpperCase('tr-TR') && /[A-ZÇĞİÖŞÜ]/.test(text)) return { ok: false, neden: 'Bağırma (tamamı büyük harf)', ceza: 0, bot: 'Güvenlik Bot' };
    }
    return { ok: true };
  }

  function cezaBannerHtml() {
    if (!cezaVar()) return '';
    return '<div class="oh-warn">Hesabın cezalı: <b>' + esc(state.ceza.neden) + '</b> · kalan süre: <b>' + kalanSure(state.ceza.until - Date.now()) + '</b> (' + esc(state.ceza.kim) + '). Sohbete yazamazsın; ders çalışmaya devam edebilirsin.</div>';
  }

  /* ==================== RÜTBE KILAVUZU ==================== */
  var TONE = { black: '#1b1f27', green: '#1f8f5f', red: '#c9312a', blue: '#2f6fed', orange: '#b26a12', mint: '#1f8f5f', gray: '#3a4453', slate: '#33415f', gold: '#b58a1f', violet: '#6b5bd6' };
  var RANKS = [
    { g: 'Yönetim ve temel yetkiler', i: [
      { b: '●', l: 'Yüksek Yetki (Program Sahibi)', d: 'Siyah. Rütbelerin çoğunu program sahibi verir.', t: 'black' },
      { b: '●', l: 'Yetkili', d: 'Yeşil. Kısa süreliğine yalnızca program sahibi verir.', t: 'green' },
      { b: 'Mi', l: 'Misafir', d: 'Hesap açmadan siteye göz atan kişi.', t: 'gray' },
      { b: 'İD', l: 'İdare', d: 'Müdür, müdür yardımcısı gibi okul yöneticileri.', t: 'slate' }
    ] },
    { g: 'Öğretmen branş sembolleri (mavi)', i: [
      { b: '●', l: 'Öğretmen', d: 'Mavi. Genel branş öğretmeni.', t: 'blue' },
      { b: 'M', l: 'Matematik Öğretmeni', d: 'M — Matematik branşı.', t: 'blue' },
      { b: 'F', l: 'Fen Öğretmeni', d: 'F — Fen Bilimleri branşı.', t: 'blue' },
      { b: 'D', l: 'Din Kültürü Öğretmeni', d: 'D — Din Kültürü ve Ahlak Bilgisi.', t: 'blue' },
      { b: 'İ', l: 'İngilizce Öğretmeni', d: 'İ — İngilizce branşı.', t: 'blue' },
      { b: 'İNK.', l: 'İnkılap Tarihi Öğretmeni', d: 'İNK. — T.C. İnkılap Tarihi ve Atatürkçülük.', t: 'blue' },
      { b: 'Ş.Ç.', l: 'Seçmeli Ders Öğretmeni', d: 'Ş.Ç. — Seçmeli ders girişi.', t: 'blue' },
      { b: 'T', l: 'Türkçe Öğretmeni', d: 'T — Türkçe branşı.', t: 'blue' }
    ] },
    { g: 'Ciddi ve yasaklama yetkisine sahip roller (kırmızı)', i: [
      { b: 'H', l: 'Hâkim', d: 'Şikâyetleri inceler, ceza kararı verir.', t: 'red' },
      { b: 'A', l: 'Admin', d: 'İkinci sahip; sistemdeki hataları arar.', t: 'red' },
      { b: 'Y', l: 'Admin Yardımcısı', d: 'Zor hatalarda admine destek olur.', t: 'red' },
      { b: 'G', l: 'Güvenlik', d: 'Güvenlik ihlallerinde müdahale eder.', t: 'red' }
    ] },
    { g: 'Öğrenci rütbeleri', i: [
      { b: 'YB', l: 'Yeni Başlayan', d: '0–99 puan.', t: 'gray' },
      { b: 'SÖ', l: 'Sıradan Öğrenci', d: '100–299 puan.', t: 'mint' },
      { b: 'YS', l: 'Yüksek Seviyeli Öğrenci', d: '300–599 puan.', t: 'blue' },
      { b: 'Z', l: 'Zeki Öğrenci', d: '600–999 puan.', t: 'violet' },
      { b: 'U', l: 'Usta Öğrenci', d: '1000+ puan.', t: 'gold' },
      { b: 'CEZA', l: 'Cezalı / Erişim Engelli', d: 'Kural ihlalinde sohbet ve sesli odalara erişim kapanır.', t: 'red' }
    ] },
    { g: 'Veli girişi', i: [{ b: 'V', l: 'Veli Girişi', d: 'Velilerin öğrencisini takip ettiği alan.', t: 'slate' }] },
    { g: 'Otomasyon botları', i: [
      { b: 'SN', l: 'Sansür Bot', d: 'Küfür/uygunsuzluğu algılar, mesajı engeller. Varsayılan: açık.', t: 'orange' },
      { b: 'GB', l: 'Güvenlik Bot', d: 'Bağlantı, reklam, bağırma ve spam kontrolü. Varsayılan: açık.', t: 'orange' },
      { b: 'BAN', l: 'Baner Bot', d: 'Kural ihlalinde cezayı uygular. Varsayılan: açık.', t: 'orange' },
      { b: 'SL', l: 'Selam Bot', d: 'Odaya yeni geleni karşılar. Varsayılan: açık.', t: 'orange' }
    ] }
  ];

  function ranksHtml() {
    var h = '<div class="oh-note">Platformdaki tüm roller renk, harf ve simgeleriyle listelenir. Rozetler isminin yanında görünür.</div>';
    RANKS.forEach(function (g) {
      h += '<div class="oh-group"><h4>' + esc(g.g) + '</h4><div class="oh-grid">';
      g.i.forEach(function (r) {
        h += '<div class="oh-role"><span class="oh-rb" style="background:' + (TONE[r.t] || '#3a4453') + '">' + esc(r.b) + '</span><div><b>' + esc(r.l) + '</b><span>' + esc(r.d) + '</span></div></div>';
      });
      h += '</div></div>';
    });
    return h;
  }

  /* ==================== YETKİLİ GİRİŞ ==================== */
  var STEPS = [
    { t: 'Öğrenci hesabı açın', d: 'Adını yaz; hesap bu cihazda oluşur.' },
    { t: 'E-posta / Google ile giriş', d: 'E-posta adresini gir.' },
    { t: 'Şifre', d: 'En az 6 karakter.' },
    { t: 'İzin şifresi', d: 'Tam Hesap İzin Şifresi ve SMS Şifresi' },
    { t: 'SMS kodu', d: '6 haneli kod (demo: 123456)' },
    { t: 'Yüz doğrulama', d: 'Yüz doğrulamayı başlat (demo).' },
    { t: 'İstek gönder', d: 'Bilgilerini kontrol et ve gönder.' }
  ];

  function yetkiHtml() {
    var h = '';
    if (sahipMi()) {
      h += '<div class="oh-ok"><b>Yüksek Yetki ile giriş yapıldı.</b> Modlama, duyuru ve bot denetimi açık. (' + esc(KONFIG.SAHIP_SIFRESI === sahipSifre() ? 'kod içindeki şifre' : 'bu cihazda değiştirilmiş şifre') + ')</div>';
      h += '<div class="oh-row" style="margin-bottom:14px"><button type="button" class="oh-btn" id="ohYetkiCik">Çıkış yap</button></div>';
    } else {
      h += '<div class="oh-note">Yüksek Yetki girişi yalnızca program sahibi içindir. Şifre yanlış girilirse hiçbir yetki açılmaz.</div>';
      h += '<div class="oh-row" style="margin-top:0"><input type="password" class="oh-input" id="ohSahip" style="flex:1;min-width:220px" placeholder="Yüksek Yetki şifresi"><button type="button" class="oh-btn primary" id="ohSahipGiris">Giriş yap</button></div>';
    }
    h += '<div class="oh-group" style="margin-top:16px"><h4>Yüksek Yetki şifresini değiştir</h4>' +
      '<div class="oh-row" style="margin-top:0"><input type="password" class="oh-input" id="ohSahipYeni" style="flex:1;min-width:220px" placeholder="Yeni şifre (en az 8 karakter)"><button type="button" class="oh-btn" id="ohSahipKaydet">Kaydet</button></div>' +
      '<div class="oh-note" style="margin-top:8px">Şifre bu cihazda saklanır. Tüm cihazlarda geçerli olması için <code>eksikler.js</code> içindeki <code>KONFIG.SAHIP_SIFRESI</code> satırını da güncelle.</div></div>';

    /* yeni hesap açma akışı */
    var f = state.flow, s = state.step;
    h += '<h4 style="margin:18px 0 8px;font-size:12px;color:#98a2b3;letter-spacing:.04em;text-transform:uppercase">Yeni hesap / yetkili başvurusu (onay 3–5 gün)</h4>';
    h += '<div class="oh-steps">' + STEPS.map(function (st, i) {
      var cls = i < s ? 'done' : (i === s ? 'active' : '');
      return '<div class="oh-step ' + cls + '"><span class="n">' + (i < s ? '✓' : (i + 1)) + '</span><div><b>' + esc(st.t) + '</b><span>' + esc(st.d) + '</span></div></div>';
    }).join('') + '</div>';

    if (s === 0) h += '<div class="oh-group"><h4>Adın Soyadın</h4><input class="oh-input" style="width:100%" id="ohName" maxlength="30" value="' + esc(f.name) + '" placeholder="Ör. Elif Yılmaz"></div>';
    else if (s === 1) h += '<div class="oh-group"><h4>E-posta</h4><input class="oh-input" style="width:100%" id="ohEmail" type="email" maxlength="60" value="' + esc(f.email) + '" placeholder="ornek@eposta.com"></div>';
    else if (s === 2) h += '<div class="oh-group"><h4>Şifre (en az 6 karakter)</h4><input class="oh-input" style="width:100%" id="ohPw" type="password" maxlength="40" placeholder="••••••"></div>';
    else if (s === 3) h += '<div class="oh-group"><h4>Tam Hesap İzin Şifresi</h4><input class="oh-input" style="width:100%;margin-bottom:8px" id="ohConsent" maxlength="30" value="' + esc(f.consent) + '" placeholder="Öğretmenin verdiği izin şifresi">' +
      '<h4>SMS Şifresi</h4><input class="oh-input" style="width:100%" id="ohSmsPw" maxlength="30" value="' + esc(f.smsPw) + '" placeholder="SMS ile gelen şifre"><div class="oh-note" style="margin-top:8px">Onay süreci <b>3–5 gün</b> sürebilir.</div></div>';
    else if (s === 4) h += '<div class="oh-group"><h4>SMS Kodu (6 hane)</h4><input class="oh-input" style="width:100%" id="ohSms" maxlength="6" inputmode="numeric" placeholder="123456"><div class="oh-note" style="margin-top:8px">Demo kodu: <b>123456</b></div></div>';
    else if (s === 5) h += '<div class="oh-group"><h4>Yüz Doğrulama</h4><div class="oh-row" style="margin-top:0"><button type="button" class="oh-btn" id="ohFace">Yüz doğrulamayı başlat (demo)</button><span style="font-size:12.5px;color:#98a2b3">' + (f.face ? 'Tamamlandı' : 'Henüz yapılmadı') + '</span></div></div>';
    else h += '<div class="oh-note"><b>Özet:</b> ' + esc(f.name || '—') + ' · ' + esc(f.email || '—') + ' · şifre ' + (f.pw ? 'belirlendi' : '—') + ' · izin şifresi ' + (f.consent ? 'girildi' : '—') + ' · SMS ' + (f.sms ? 'doğrulandı' : '—') + ' · yüz doğrulama ' + (f.face ? 'tamamlandı' : '—') + '</div>';

    h += '<div class="oh-row">' + (s > 0 ? '<button type="button" class="oh-btn" id="ohBack">Geri</button>' : '') +
      '<button type="button" class="oh-btn primary" id="ohNext">' + (s === STEPS.length - 1 ? 'İstek Gönder' : 'Devam Et') + '</button></div>';
    return h;
  }

  /* ==================== ŞİKÂYET ==================== */
  var REASONS = ['Küfür / hakaret', 'Tehdit veya zorbalık', 'Spam / reklam', 'Ders düzenini bozma', 'Uygunsuz içerik', 'Diğer'];
  var WARN = 'Dikkat! Lüzumsuz yere şikâyet etmek 1 hafta ban sebebidir!';

  function reportHtml() {
    var r = state.rep;
    if (!r.reason) r.reason = REASONS[0];
    var h = '<div class="oh-warn">' + WARN + '</div>';
    h += '<form id="ohRepForm" autocomplete="off"><div class="oh-split">' +
      '<div class="oh-group"><h4>Şikâyet edilen kişi</h4><input class="oh-input" style="width:100%" id="ohRepTarget" maxlength="40" value="' + esc(r.target) + '" placeholder="Örn. Ahmet367"></div>' +
      '<div class="oh-group"><h4>Sebep</h4><select class="oh-input" style="width:100%" id="ohRepReason">' + REASONS.map(function (x) { return '<option' + (x === r.reason ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></div>' +
      '</div><div class="oh-group"><h4>Açıklama (isteğe bağlı)</h4><textarea class="oh-input" style="width:100%;min-height:70px" id="ohRepNote" maxlength="300" placeholder="Ne oldu? Kısaca yaz.">' + esc(r.note) + '</textarea></div>' +
      '<div class="oh-row"><button type="submit" class="oh-btn danger">Şikâyet Et</button></div></form>';

    h += '<h4 style="margin:16px 0 8px;font-size:12px;color:#98a2b3;letter-spacing:.04em;text-transform:uppercase">Şikâyetlerim (' + state.complaints.length + ')</h4><div class="oh-list">';
    if (!state.complaints.length) h += '<div class="oh-empty">Henüz şikâyetin yok. Bir kullanıcının yanındaki kırmızı R ile şikâyet edebilirsin.</div>';
    else h += state.complaints.map(function (c) {
      return '<div class="oh-msg"><span class="oh-rb" style="background:#c9312a">R</span><div class="b"><div class="m"><b>' + esc(c.target) + '</b><span>' + esc(c.reason) + '</span><span>' + tarih(c.at) + '</span></div>' +
        (c.note ? '<div class="t">' + esc(c.note) + '</div>' : '') + '<div class="m">Durum: ' + esc(c.status) + '</div></div></div>';
    }).join('');
    h += '</div>';
    return h;
  }

  /* ==================== YAZILI SOHBET ==================== */
  function beklemeVar() { return state.lastSent > 0 && Date.now() - state.lastSent < 5000; }
  function beklemeKalan() { return Math.max(0, 5 - Math.floor((Date.now() - state.lastSent) / 1000)); }

  function dershaneHtml() {
    var bekle = beklemeVar(), kalan = beklemeKalan(), cezali = cezaVar();
    var h = cezaBannerHtml();
    h += '<div class="oh-note">Yazılı Sohbet Dershane: mesajlar arasında <b>5 saniye</b> bekleme süresi vardır. Botlar varsayılan olarak açık: küfür/uygunsuzluk algılanırsa mesaj engellenir ve <b>' + KONFIG.KUFUR_CEZASI_GUN + ' gün</b> ceza uygulanır. Şikâyet için mesajın yanındaki kırmızı <b>R</b>.</div>';
    h += '<div class="oh-list" style="max-height:260px">' + state.msgs.map(function (m) {
      var c = state.complaints.filter(function (x) { return x.target === m.name; }).length;
      var bot = m.name.indexOf('Bot') !== -1;
      return '<div class="oh-msg"><div class="b"><div class="m"><b>' + esc(m.name) + '</b>' + (m.rank ? '<span>· ' + esc(m.rank) + '</span>' : '') + '<span>· ' + saat(m.at) + '</span></div>' +
        '<div class="t">' + esc(m.text) + '</div>' + (c ? '<div class="m">Bu kişi için ' + c + ' şikâyetin var</div>' : '') + '</div>' +
        (bot ? '' : '<button type="button" class="oh-r" data-report="' + esc(m.name) + '" title="Şikâyet et (R)">R</button>') + '</div>';
    }).join('') + '</div>';
    h += '<form class="oh-row" id="ohChatForm" autocomplete="off"><input class="oh-input" style="flex:1;min-width:200px" id="ohChatInput" maxlength="300" value="' + esc(state.chatDraft) + '" ' + (cezali ? 'disabled' : '') + ' placeholder="' +
      (cezali ? 'Ceza nedeniyle yazamazsın' : (bekle ? 'Bekleme süresi: ' + kalan + ' sn' : 'Dershane sohbetine yaz… (5 sn bekleme süresi)')) + '">' +
      '<button type="submit" class="oh-btn primary" id="ohChatSend"' + (bekle || cezali ? ' disabled' : '') + '>' + (cezali ? 'Cezalı' : (bekle ? 'Bekle ' + kalan + ' sn' : 'Gönder')) + '</button></form>';
    return h;
  }

  /* ==================== BOTLAR SEKMESİ ==================== */
  function botlarHtml() {
    var h = '<div class="oh-note">Botlar <b>varsayılan olarak açıktır</b>. Küfür/uygunsuzluk algılandığında mesaj engellenir ve ceza uygulanır.</div>';
    var liste = [
      ['sansur', 'Sansür Bot', 'Küfür ve uygunsuz ifadeyi algılar, mesajı engeller.'],
      ['guvenlik', 'Güvenlik Bot', 'Reklam, dış bağlantı, bağırma ve spam denetimi.'],
      ['baner', 'Baner Bot', 'Kural ihlalinde cezayı (ban) uygular.'],
      ['selam', 'Selam Bot', 'Odaya geleni karşılar.']
    ];
    liste.forEach(function (b) {
      h += '<div class="oh-switch"><div><b>' + esc(b[1]) + ' <span class="oh-pill ' + (state.bots[b[0]] ? 'on' : '') + '">' + (state.bots[b[0]] ? 'Açık' : 'Kapalı') + '</span></b><span>' + esc(b[2]) + '</span></div>' +
        '<input type="checkbox" class="oh-toggle" data-bot="' + b[0] + '"' + (state.bots[b[0]] ? ' checked' : '') + (sahipMi() ? '' : ' disabled') + '></div>';
    });
    if (!sahipMi()) h += '<div class="oh-note">Bot ayarlarını değiştirmek için Yetkili Giriş sekmesinden Yüksek Yetki ile giriş yap.</div>';

    h += '<div class="oh-group" style="margin-top:14px"><h4>Kural özeti</h4><div class="oh-note" style="margin:0">' +
      'Küfür / hakaret → mesaj engellenir, <b>' + KONFIG.KUFUR_CEZASI_GUN + ' gün</b> ceza<br>' +
      'Reklam / dış bağlantı → mesaj engellenir, <b>' + KONFIG.SPAM_CEZASI_GUN + ' gün</b> ceza<br>' +
      'Tamamı büyük harf → mesaj engellenir (ceza yok)</div></div>';

    if (cezaVar()) h += '<div class="oh-row"><button type="button" class="oh-btn" id="ohCezaKaldir">' + (sahipMi() ? 'Cezayı kaldır (Yüksek Yetki)' : 'Cezayı kaldır') + '</button></div>';

    h += '<div class="oh-group" style="margin-top:14px"><h4>Bot kayıtları</h4>';
    if (!state.botLog.length) h += '<div class="oh-empty">Henüz bot kaydı yok.</div>';
    else h += '<div class="oh-log">' + state.botLog.map(function (l) {
      return '<div>[' + saat(l.at) + '] <b>' + esc(l.bot) + '</b> · ' + esc(l.msg) + '</div>';
    }).join('') + '</div></div>';
    return h;
  }

  /* ==================== DUYURULAR ==================== */
  function duyuruHtml() {
    var d = state.duyuruDraft;
    var h = '';
    if (state.duyuruMsg) h += '<div class="' + (state.duyuruMsg.indexOf('ok:') === 0 ? 'oh-ok' : 'oh-warn') + '">' + esc(state.duyuruMsg.replace(/^(ok|hata):/, '')) + '</div>';
    h += '<div class="oh-note">Duyurular ortak panodadır; herkes görür. Yayınlanan duyurular ana menüdeki <b>DUYURU</b> şeridinde de çıkar.</div>';
    h += '<h4 style="margin:0 0 8px;font-size:12px;color:#98a2b3;letter-spacing:.04em;text-transform:uppercase">Yeni duyuru</h4>' +
      '<textarea class="oh-input" style="width:100%;min-height:90px" id="ohDuyuruText" maxlength="1000" placeholder="Duyuru metni (en fazla 1000 karakter)">' + esc(d.text) + '</textarea>' +
      '<div class="oh-row"><select class="oh-input" id="ohDuyuruCat">' + KONFIG.DUYURU_CAT.map(function (c) { return '<option' + (c === d.cat ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select>' +
      '<label style="display:inline-flex;align-items:center;gap:6px;font:400 13px system-ui;color:#b6c0d0"><input type="checkbox" id="ohDuyuruUrgent"' + (d.urgent ? ' checked' : '') + '> Acil</label>' +
      '<span style="flex:1"></span><button type="button" class="oh-btn primary" id="ohDuyuruGonder"' + (state.duyuruBusy ? ' disabled' : '') + '>' + (state.duyuruBusy ? 'Gönderiliyor…' : 'Duyuruyu yayınla') + '</button></div>';

    h += '<div class="oh-row"><button type="button" class="oh-btn" id="ohDuyuruYenile">Yenile</button><button type="button" class="oh-btn" id="ohPanoAc">Duyuru panosunu aç</button></div>';

    h += '<h4 style="margin:16px 0 8px;font-size:12px;color:#98a2b3;letter-spacing:.04em;text-transform:uppercase">Son duyurular (' + state.duyurular.length + ')</h4><div class="oh-list">';
    if (!state.duyurular.length) h += '<div class="oh-empty">Henüz duyuru yok. İlk duyuruyu sen yayınla.</div>';
    else h += state.duyurular.map(function (x) {
      return '<div class="oh-msg"><div class="b"><div class="m">' + (x.urgent ? '<span class="oh-urgent">ACİL</span>' : '') + '<b>' + esc(x.author) + '</b><span>· ' + esc(x.cat) + '</span><span>· ' + tarih(x.at) + '</span></div>' +
        '<div class="t">' + esc(x.text || '(görsel/paylaşım)') + '</div></div></div>';
    }).join('') + '</div>';
    return h;
  }

  /* ==================== MODLAMA ==================== */
  var MOD_STUDENTS = ['Zeynep', 'Mert', 'Elif', 'Ali', 'Deniz', 'Ece', 'Kerem', 'Selin', 'Can', 'Burak'];

  function modHtml() {
    if (!sahipMi()) {
      return '<div class="oh-warn">Modlama yalnızca <b>Yüksek Yetki</b> (program sahibi), Admin ve Admin Yardımcısı içindir. Öğrenciler mod indiremez veya yükleyemez.</div>' +
        '<div class="oh-note">Paneli açmak için Yetkili Giriş sekmesinden Yüksek Yetki şifresiyle giriş yap.</div>';
    }
    var h = '<div class="oh-warn">Modlama yalnızca Yüksek Yetki içindir. Çalıştırılan modun etkisi yalnızca sende görünür; başka kullanıcılar etkilenmez.</div>';
    h += '<div class="oh-split"><div><h4 style="font-size:12px;color:#98a2b3;letter-spacing:.04em;text-transform:uppercase">Öğrenci listesi</h4>';
    MOD_STUDENTS.forEach(function (n) {
      h += '<div class="oh-stu' + (state.selStudent === n ? ' sel' : '') + '" data-stu="' + esc(n) + '"><span class="oh-rb" style="width:22px;height:22px;font-size:9px;background:#1f8f5f">Ö</span><span style="flex:1">' + esc(n) + '</span>' +
        (state.studentState[n] ? '<span style="font-size:11px;color:#f7b4af">' + esc(state.studentState[n]) + '</span>' : '') + '</div>';
    });
    h += '</div><div><h4 style="font-size:12px;color:#98a2b3;letter-spacing:.04em;text-transform:uppercase">İşlemler</h4>' +
      '<div class="oh-row" style="margin-top:4px"><button type="button" class="oh-btn" id="ohKick"' + (state.selStudent ? '' : ' disabled') + '>Odadan at</button>' +
      '<button type="button" class="oh-btn danger" id="ohBan"' + (state.selStudent ? '' : ' disabled') + '>Yasakla</button></div>' +
      '<h4 style="margin-top:14px;font-size:12px;color:#98a2b3;letter-spacing:.04em;text-transform:uppercase">Mod çalıştır (.html / .txt)</h4>' +
      '<textarea class="oh-input" style="width:100%;min-height:90px" id="ohModText" placeholder="<p>Merhaba mod</p> veya: temayı değiştir">' + esc(state.modText) + '</textarea>' +
      '<div class="oh-row"><button type="button" class="oh-btn primary" id="ohModRun">Mod olarak çalıştır</button><button type="button" class="oh-btn" id="ohModReset">Sıfırla</button></div>' +
      (state.modOut ? '<div class="oh-note" style="margin-top:8px">' + esc(state.modOut) + '</div>' : '') +
      '<div class="oh-note" style="margin-top:8px">Mod Shop: panel tonu, kısayollar, ses/yazı tipi değiştirici, çevrimdışı soru veya kitap ekleme testleri.</div></div></div>';
    return h;
  }

  /* ==================== PANEL ==================== */
  var overlay = null;
  var TABS = [
    ['ranks', 'Rütbe kılavuzu'],
    ['yetki', 'Yetkili giriş'],
    ['report', 'Şikâyet (R)'],
    ['dershane', 'Yazılı sohbet'],
    ['botlar', 'Botlar'],
    ['duyuru', 'Duyurular'],
    ['mod', 'Modlama']
  ];

  function kapat() {
    state.open = false;
    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
    overlay = null;
  }

  function ac(tab) {
    injectCss();
    state.open = true;
    if (tab) state.tab = tab;
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'oh-overlay';
      overlay.id = 'ohOverlay';
      document.body.appendChild(overlay);
      overlay.addEventListener('click', function (e) { if (e.target === overlay) kapat(); });
    }
    render();
  }

  function render() {
    if (!overlay) return;
    var body = state.tab === 'ranks' ? ranksHtml()
      : state.tab === 'yetki' ? yetkiHtml()
      : state.tab === 'report' ? reportHtml()
      : state.tab === 'dershane' ? dershaneHtml()
      : state.tab === 'botlar' ? botlarHtml()
      : state.tab === 'duyuru' ? duyuruHtml()
      : modHtml();

    overlay.innerHTML = '<div class="oh-modal" role="dialog" aria-modal="true" aria-label="Öğrenci Hayatı paneli">' +
      '<div class="oh-head"><h3>Öğrenci Hayatı · Panel' + (sahipMi() ? ' <span class="oh-pill on">Yüksek Yetki</span>' : '') + '</h3><button type="button" class="oh-x" data-close aria-label="Kapat">✕</button></div>' +
      '<div class="oh-tabs">' + TABS.map(function (t) { return '<button type="button" class="oh-tab' + (state.tab === t[0] ? ' active' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div id="ohBody">' + body + '</div></div>';
    bagla();
  }

  function bagla() {
    if (!overlay) return;
    overlay.querySelectorAll('[data-tab]').forEach(function (b) {
      b.addEventListener('click', function () { state.tab = b.getAttribute('data-tab'); render(); });
    });
    overlay.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', kapat); });

    /* --- rütbe kılavuzu: yok --- */

    /* --- yetkili giriş --- */
    var sg = overlay.querySelector('#ohSahipGiris');
    if (sg) sg.addEventListener('click', function () {
      var v = (overlay.querySelector('#ohSahip').value || '').trim();
      if (!v) { toast('Şifreyi gir.'); return; }
      if (v !== sahipSifre()) { toast('Şifre hatalı.'); return; }
      state.yetki = 'sahip'; lsSet('oh_yetki_v1', 'sahip');
      toast('Yüksek Yetki ile giriş yapıldı.');
      render();
    });
    var cy = overlay.querySelector('#ohYetkiCik');
    if (cy) cy.addEventListener('click', function () { state.yetki = ''; lsSet('oh_yetki_v1', ''); toast('Yetki kapatıldı.'); render(); });
    var sk = overlay.querySelector('#ohSahipKaydet');
    if (sk) sk.addEventListener('click', function () {
      var y = (overlay.querySelector('#ohSahipYeni').value || '').trim();
      if (y.length < 8) { toast('Yeni şifre en az 8 karakter olmalı.'); return; }
      lsSet('oh_sahip_sifre_v1', y);
      toast('Şifre bu cihazda değiştirildi.');
      render();
    });
    var nx = overlay.querySelector('#ohNext');
    if (nx) nx.addEventListener('click', sonrakiAdim);
    var bk = overlay.querySelector('#ohBack');
    if (bk) bk.addEventListener('click', function () { state.step = Math.max(0, state.step - 1); render(); });
    var fc = overlay.querySelector('#ohFace');
    if (fc) fc.addEventListener('click', function () { state.flow.face = true; toast('Yüz doğrulama tamamlandı (demo).'); render(); });
    [['ohName', 'name'], ['ohEmail', 'email'], ['ohPw', 'pw'], ['ohConsent', 'consent'], ['ohSmsPw', 'smsPw'], ['ohSms', 'sms']].forEach(function (p) {
      var el = overlay.querySelector('#' + p[0]);
      if (el) el.addEventListener('input', function () { state.flow[p[1]] = el.value; });
    });

    /* --- şikâyet --- */
    var rf = overlay.querySelector('#ohRepForm');
    if (rf) rf.addEventListener('submit', function (e) {
      e.preventDefault();
      var target = (overlay.querySelector('#ohRepTarget').value || '').trim();
      var reason = overlay.querySelector('#ohRepReason').value;
      var note = (overlay.querySelector('#ohRepNote').value || '').trim();
      if (!target) { toast('Şikâyet edilen kişinin adını yaz.'); return; }
      var gunOnce = Date.now() - 86400000;
      var bugun = state.complaints.filter(function (c) { return c.at > gunOnce; }).length;
      state.complaints.unshift({ id: uid(), target: target.slice(0, 40), reason: reason, note: note.slice(0, 300), at: Date.now(), status: 'İnceleniyor' });
      state.complaints = state.complaints.slice(0, 60);
      lsSet('oh_complaints_v1', state.complaints);
      state.rep = { target: '', reason: REASONS[0], note: '' };
      if (bugun + 1 >= 5) toast('24 saat içinde 5 şikâyet: 1 hafta ban uygulandı.');
      else toast('Şikâyetin alındı. Yetkililer inceleyecek.');
      render();
    });

    /* --- yazılı sohbet --- */
    var cf = overlay.querySelector('#ohChatForm');
    if (cf) {
      var input = overlay.querySelector('#ohChatInput');
      if (input) input.addEventListener('input', function () { state.chatDraft = input.value; });
      cf.addEventListener('submit', function (e) {
        e.preventDefault();
        var text = ((input && input.value) || '').trim();
        if (!text) return;
        if (cezaVar()) { toast('Ceza nedeniyle yazamazsın.'); return; }
        if (beklemeVar()) { toast('Bekleme süresi: ' + beklemeKalan() + ' saniye.'); return; }

        var sonuc = botDenetle(text);
        if (!sonuc.ok) {
          botLogEkle(sonuc.bot, '“' + text.slice(0, 40) + '” engellendi — ' + sonuc.neden);
          if (sonuc.ceza > 0 && state.bots.baner) {
            cezaUygula(sonuc.ceza, sonuc.neden, 'Sen');
            botLogEkle('Baner Bot', sonuc.ceza + ' gün ceza uygulandı.');
            toast(sonuc.bot + ': ' + sonuc.neden + ' — ' + sonuc.ceza + ' gün ceza.');
          } else {
            toast(sonuc.bot + ': mesaj engellendi — ' + sonuc.neden + '.');
          }
          render();
          return;
        }
        state.msgs.push({ id: uid(), name: 'Sen', rank: 'Öğrenci', text: text.slice(0, 300), at: Date.now() });
        state.msgs = state.msgs.slice(-80);
        lsSet('oh_dershane_v1', state.msgs);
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

    /* --- botlar --- */
    overlay.querySelectorAll('[data-bot]').forEach(function (t) {
      t.addEventListener('change', function () {
        if (!sahipMi()) return;
        var k = t.getAttribute('data-bot');
        state.bots[k] = t.checked;
        lsSet('oh_bot_' + k + '_v1', t.checked);
        botLogEkle('Sistem', (t.checked ? 'Açıldı: ' : 'Kapatıldı: ') + k);
        render();
      });
    });
    var ck = overlay.querySelector('#ohCezaKaldir');
    if (ck) ck.addEventListener('click', function () { cezaKaldir(); toast('Ceza kaldırıldı.'); render(); });

    /* --- duyurular --- */
    var dt = overlay.querySelector('#ohDuyuruText');
    if (dt) dt.addEventListener('input', function () { state.duyuruDraft.text = dt.value; });
    var dc = overlay.querySelector('#ohDuyuruCat');
    if (dc) dc.addEventListener('change', function () { state.duyuruDraft.cat = dc.value; });
    var du = overlay.querySelector('#ohDuyuruUrgent');
    if (du) du.addEventListener('change', function () { state.duyuruDraft.urgent = du.checked; });
    var dg = overlay.querySelector('#ohDuyuruGonder');
    if (dg) dg.addEventListener('click', function () {
      var text = (state.duyuruDraft.text || '').trim();
      if (text.length < 3) { toast('Duyuru metni en az 3 karakter olmalı.'); return; }
      state.duyuruBusy = true; state.duyuruMsg = ''; render();
      duyuruGonder(text, state.duyuruDraft.cat || 'Genel', state.duyuruDraft.urgent, function (err) {
        state.duyuruBusy = false;
        if (!err) {
          state.duyuruMsg = 'ok:Duyuru yayınlandı. Herkes ana menüdeki şeritte görecek.';
          state.duyuruDraft = { text: '', cat: state.duyuruDraft.cat, urgent: false };
          toast('Duyuru yayınlandı.');
        } else if (err === 'denied') {
          state.duyuruMsg = 'hata:Sunucu güvenlik kuralı bu cihazdan duyuru yazmayı reddetti. Duyuruyu yayınlamak için “Duyuru panosunu aç” düğmesini kullan ya da Firestore kurallarını (firestore.rules) yayınla.';
        } else {
          state.duyuruMsg = 'hata:Duyuru gönderilemedi. Bağlantını kontrol et.';
        }
        render();
      });
    });
    var dy = overlay.querySelector('#ohDuyuruYenile');
    if (dy) dy.addEventListener('click', function () { duyuruOku(function () { toast('Duyurular yenilendi.'); }); });
    var dp = overlay.querySelector('#ohPanoAc');
    if (dp) dp.addEventListener('click', panoAc);

    /* --- modlama --- */
    overlay.querySelectorAll('[data-stu]').forEach(function (el) {
      el.addEventListener('click', function () { state.selStudent = el.getAttribute('data-stu'); render(); });
    });
    var kick = overlay.querySelector('#ohKick');
    if (kick) kick.addEventListener('click', function () { if (state.selStudent) { state.studentState[state.selStudent] = 'Atıldı'; toast(state.selStudent + ' odadan atıldı.'); render(); } });
    var ban = overlay.querySelector('#ohBan');
    if (ban) ban.addEventListener('click', function () { if (state.selStudent) { state.studentState[state.selStudent] = 'Yasaklı'; toast(state.selStudent + ' yasaklandı.'); render(); } });
    var mt = overlay.querySelector('#ohModText');
    if (mt) mt.addEventListener('input', function () { state.modText = mt.value; });
    var run = overlay.querySelector('#ohModRun');
    if (run) run.addEventListener('click', function () {
      var txt = (state.modText || '').trim();
      if (!txt) { toast('Çalıştırılacak modu yapıştır.'); return; }
      state.modOut = /renk|tema|koyu|açık|acik/i.test(txt)
        ? 'Mod çalıştırıldı: panel tonu değiştirildi (yalnızca sende).'
        : 'Mod çalıştırıldı (izole test). Çıktı: ' + txt.slice(0, 120) + (txt.length > 120 ? '…' : '');
      toast('Mod çalıştırıldı.');
      render();
    });
    var rst = overlay.querySelector('#ohModReset');
    if (rst) rst.addEventListener('click', function () { state.modOut = ''; state.modText = ''; render(); });
  }

  function sonrakiAdim() {
    var f = state.flow, s = state.step;
    var v = function (x) { return String(x || '').trim(); };
    if (s === 0 && v(f.name).length < 2) { toast('Adını yazmalısın.'); return; }
    if (s === 1 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v(f.email))) { toast('Geçerli bir e-posta gir.'); return; }
    if (s === 2 && (f.pw || '').length < 6) { toast('Şifre en az 6 karakter olmalı.'); return; }
    if (s === 3 && (!v(f.consent) || !v(f.smsPw))) { toast('İzin şifresi ve SMS şifresi doldurulmalı.'); return; }
    if (s === 4) {
      if (!/^\d{6}$/.test(v(f.sms))) { toast('SMS kodu 6 haneli olmalı (demo: 123456).'); return; }
      if (v(f.sms) !== '123456') { toast('Kod hatalı. Demo kodu: 123456'); return; }
    }
    if (s === 5 && !f.face) { toast('Önce yüz doğrulamayı tamamla.'); return; }
    if (s === STEPS.length - 1) {
      var list = lsGet('oh_requests_v1', []);
      list.push({ name: f.name, email: f.email, at: Date.now(), status: 'İnceleniyor (3–5 gün)' });
      lsSet('oh_requests_v1', list.slice(-30));
      toast('İstek gönderildi. Onay 3–5 gün sürebilir.');
      state.step = 0;
      state.flow = { name: '', email: '', pw: '', consent: '', smsPw: '', sms: '', face: false };
      render();
      return;
    }
    state.step = Math.min(STEPS.length - 1, s + 1);
    render();
  }

  /* ==================== DUYURU PANOSUNA GEÇ ==================== */
  function panoAc() {
    kapat();
    var btn = null;
    document.querySelectorAll('nav.main-nav button').forEach(function (b) {
      if (!btn && /duyuru/i.test(b.textContent || '')) btn = b;
    });
    if (btn) { btn.click(); return; }
    window.open('duyurular.html', '_blank', 'noopener');
  }

  /* ==================== ANA MENÜ DUYURU ŞERİDİ ==================== */
  var stripYok = false;
  function seritCiz() {
    var main = document.querySelector('main.main-content');
    var mevcut = document.getElementById('ohDuyuruStrip');
    if (!main) return;
    var crumb = main.querySelector('.crumbs strong');
    var anaMenu = crumb && crumb.textContent.trim() === 'BUGÜN';
    if (!anaMenu) { if (mevcut) mevcut.remove(); return; }

    var enUst = state.duyurular[0];
    var html = '<span class="oh-ds-tag">DUYURU</span>' +
      '<span class="oh-ds-text">' + (enUst ? (enUst.urgent ? '<span class="oh-urgent">ACİL</span>' : '') + esc(enUst.text || '(görsel paylaşım)') : 'Henüz duyuru yok.') + '</span>' +
      '<span class="oh-ds-meta">' + (enUst ? tarih(enUst.at) : '') + '</span>' +
      '<button type="button" class="oh-ds-btn" data-oh-duyuru>' + (state.duyurular.length > 1 ? 'Tümü (' + state.duyurular.length + ')' : 'Duyurular') + '</button>' +
      '<button type="button" class="oh-ds-plus" data-oh-plus title="Duyuru yaz" aria-label="Duyuru yaz">+</button>';

    if (mevcut) {
      if (mevcut.getAttribute('data-imza') !== html) { mevcut.innerHTML = html; mevcut.setAttribute('data-imza', html); }
      if (mevcut.parentNode !== main || main.firstChild !== mevcut) main.insertBefore(mevcut, main.firstChild);
      return;
    }
    var el = document.createElement('div');
    el.id = 'ohDuyuruStrip';
    el.innerHTML = html;
    el.setAttribute('data-imza', html);
    main.insertBefore(el, main.firstChild);
    el.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.getAttribute && t.getAttribute('data-oh-plus') !== null) { ac('duyuru'); setTimeout(function () { var i = document.getElementById('ohDuyuruText'); if (i) i.focus(); }, 60); return; }
      if (t && t.closest && t.closest('[data-oh-duyuru]')) { ac('duyuru'); }
    });
  }

  /* ==================== BAŞLAT ==================== */
  function baslat() {
    injectCss();

    /* bot: başlangıçta tohum mesajları denetle */
    state.msgs.forEach(function (m) {
      if (m.name === 'Sen') return;
      if (state.bots.sansur && kufurBul(m.text)) {
        m.text = m.text.replace(/\S+/g, function (w) { return kufurBul(w) ? '∗∗∗' : w; });
        state.studentState[m.name] = 'Cezalı';
        botLogEkle('Sansür Bot', m.name + ' mesajı sansürlendi.');
      }
    });

    if (!document.getElementById('ohFab')) {
      var fab = document.createElement('div');
      fab.id = 'ohFab';
      fab.innerHTML = '<button type="button" class="oh-fab" id="ohMenuBtn">Panel</button>' +
        '<button type="button" class="oh-fab plus" id="ohPlusBtn" title="Duyuru yaz" aria-label="Duyuru yaz">+</button>';
      document.body.appendChild(fab);
      fab.querySelector('#ohMenuBtn').addEventListener('click', function () { ac(); });
      fab.querySelector('#ohPlusBtn').addEventListener('click', function () {
        ac('duyuru');
        setTimeout(function () { var i = document.getElementById('ohDuyuruText'); if (i) i.focus(); }, 60);
      });
    }

    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && state.open) kapat(); });

    /* duyuruları çek + şeridi yönet */
    duyuruOku(function () { seritCiz(); });
    setInterval(function () { seritCiz(); }, 1500);
    setInterval(function () { if (!state.open) duyuruOku(); }, 60000);

    /* sohbet bekleme sayacı */
    setInterval(function () {
      if (!state.open || state.tab !== 'dershane') return;
      var send = document.getElementById('ohChatSend');
      var inp = document.getElementById('ohChatInput');
      if (!send) return;
      var cezali = cezaVar();
      var bekle = beklemeVar(), kalan = beklemeKalan();
      if (cezali) {
        if (send.textContent !== 'Cezalı') { send.textContent = 'Cezalı'; send.disabled = true; if (inp) { inp.disabled = true; inp.placeholder = 'Ceza nedeniyle yazamazsın'; } }
      } else if (bekle) {
        send.disabled = true; send.textContent = 'Bekle ' + kalan + ' sn';
        if (inp) inp.placeholder = 'Bekleme süresi: ' + kalan + ' sn';
      } else if (send.disabled) {
        send.disabled = false; send.textContent = 'Gönder';
        if (inp) { inp.disabled = false; inp.placeholder = 'Dershane sohbetine yaz… (5 sn bekleme süresi)'; }
      }
    }, 500);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', baslat);
  else baslat();
})();
