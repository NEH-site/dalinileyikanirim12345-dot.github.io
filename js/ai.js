/* ============================================================
   ÖĞRENCİ HAYATI — Açılış ekranı, Hafif AI indirme, sohbet paneli
   Mini-Algoritma Lite (14 MB) indirmesi simüle edilir; sohbet yerel
   bilgi tabanıyla (js/knowledge.js) çalışır.
   ============================================================ */
(function () {
  'use strict';
  var OH = window.OH;
  var AI_KEY = OH.KEYS.ai;
  var TOTAL_MB = 14.0;

  var ai = load();
  function load() {
    var base = { downloaded: false, extra: null, exe: null };
    try { Object.assign(base, JSON.parse(localStorage.getItem(AI_KEY) || '{}')); } catch (e) {}
    if (!base.extra) base.extra = [
      { id: OH.uid(), name: 'Öğretmen AI — Mini-Algoritma Lite', type: 'WEB', on: true },
      { id: OH.uid(), name: 'Soru Üretici Motoru', type: 'WEB', on: true },
      { id: OH.uid(), name: 'LGS Deneme Analiz Aracı', type: 'EXE', on: false }
    ];
    if (!base.exe) base.exe = [
      { id: OH.uid(), name: 'Öğrenci Hayatı Masaüstü (Windows)', size: '912 MB' },
      { id: OH.uid(), name: 'Yerel AI Modülü — Qwen paketi', size: '940 MB' }
    ];
    return base;
  }
  function save() { try { localStorage.setItem(AI_KEY, JSON.stringify(ai)); } catch (e) {} }
  save();

  /* ---------------- indirme simülasyonu ---------------- */
  var dl = { running: false, mb: 0, speed: 0.7, timer: null, done: false };

  function $(id) { return document.getElementById(id); }

  function renderIntro() {
    var bar = $('introBar'), pctEl = $('introPct'), etaEl = $('introEta'), st = $('introStatus');
    var title = $('introTitle'), desc = $('introDesc');
    var pct = Math.min(100, Math.round(dl.mb / TOTAL_MB * 100));
    if (bar) bar.style.width = pct + '%';
    if (pctEl) pctEl.textContent = '%' + pct + ' · ' + dl.mb.toFixed(1).replace('.', ',') + ' / ' + TOTAL_MB.toFixed(1).replace('.', ',') + ' MB';
    if (dl.done || ai.downloaded) {
      if (etaEl) etaEl.textContent = 'tamamlandı';
      if (title) title.textContent = 'Hafif AI Hazır';
      if (desc) desc.textContent = 'Mini-Algoritma Lite indirildi. Öğretmen modu açıldı; sohbet artık 8. sınıf öğretmeni gibi yanıt verir.';
      if (st) st.textContent = 'Hafif AI Hazır — Öğretmen Moduna Geçiş';
      setBtn('introSkip', 'Öğretmen Moduna Geç', false);
      setBtn('introPause', 'Duraklat', true);
      setBtn('introResume', 'Devam Et', true);
      setBtn('introRestart', 'Yeniden Başlat', true);
      return;
    }
    if (etaEl) {
      if (dl.running) { var sec = Math.max(1, Math.round((TOTAL_MB - dl.mb) / dl.speed)); etaEl.textContent = 'kalan süre ≈ ' + sec + ' sn'; }
      else etaEl.textContent = 'duraklatıldı';
    }
    if (title) title.textContent = dl.running ? 'Hafif AI indiriliyor' : (dl.mb > 0 ? 'İndirme duraklatıldı' : 'Hafif AI indirilmeye hazır');
    if (desc) desc.textContent = 'Mini-Algoritma Lite (14 MB) öğretmen modu için cihazına indiriliyor. İninceye kadar sohbet yerel algoritmayla çalışır.';
    if (st) st.textContent = dl.running ? 'İndiriliyor…' : (dl.mb > 0 ? 'Duraklatıldı. “Devam Et” ile sürdürebilirsin.' : '');
    setBtn('introPause', 'Duraklat', !dl.running || dl.mb >= TOTAL_MB);
    setBtn('introResume', 'Devam Et', dl.running);
    setBtn('introRestart', 'Yeniden Başlat', false);
    setBtn('introSkip', 'Arayüze Geç', false);
  }
  function setBtn(id, label, disabled) {
    var b = $(id); if (!b) return; b.textContent = label; b.disabled = !!disabled;
  }

  function step() {
    if (!dl.running || dl.done) return;
    dl.speed = OH.clamp(dl.speed + (Math.random() - 0.5) * 0.3, 0.35, 1.1);
    dl.mb = Math.min(TOTAL_MB, dl.mb + dl.speed * 0.25);
    if (dl.mb >= TOTAL_MB) return finishDownload();
    renderIntro();
  }
  function startDownload() {
    if (ai.downloaded || dl.done) return;
    dl.running = true;
    if (!dl.timer) dl.timer = setInterval(step, 250);
    renderIntro();
  }
  function pauseDownload() { dl.running = false; renderIntro(); }
  function resumeDownload() { if (dl.done || ai.downloaded) return; dl.running = true; if (!dl.timer) dl.timer = setInterval(step, 250); renderIntro(); }
  function restartDownload() {
    if (ai.downloaded) { ai.downloaded = false; save(); }
    dl.mb = 0; dl.done = false; dl.running = true;
    if (!dl.timer) dl.timer = setInterval(step, 250);
    renderIntro(); renderStatus();
  }
  function finishDownload() {
    dl.running = false; dl.done = true; dl.mb = TOTAL_MB;
    if (dl.timer) { clearInterval(dl.timer); dl.timer = null; }
    var wasFirst = !ai.downloaded;
    ai.downloaded = true; save();
    renderIntro(); renderStatus();
    if (!wasFirst) return;
    if (window.OHChat) window.OHChat.notice('Hafif AI Hazır — Öğretmen moduna geçildi.');
    var introVisible = $('intro') && !$('intro').hidden;
    if (introVisible) {
      setTimeout(function () { if ($('intro') && !$('intro').hidden) hideIntro(); }, 2600);
    } else {
      OH.toast('Hafif AI Hazır — Öğretmen Moduna Geçiş yapıldı.', 'good');
    }
  }

  /* ---------------- açılış ekranı akışı ---------------- */
  var onIntroDone = null;
  function hideIntro() {
    var intro = $('intro');
    if (intro) intro.hidden = true;
    dl.running = false;
    if (dl.timer && !dl.done && !ai.downloaded) { /* arka planda devam: kullanıcı arayüzde */ }
    if (typeof onIntroDone === 'function') { onIntroDone(); onIntroDone = null; }
  }

  function runIntro(done) {
    onIntroDone = done;
    var intro = $('intro');
    if (!intro) { done(); return; }
    bindIntroButtons();
    if (ai.downloaded) {
      dl.done = true; dl.mb = TOTAL_MB;
      renderIntro();
      intro.hidden = false;
      setTimeout(function () { if (!intro.hidden) hideIntro(); }, 2200);
      return;
    }
    intro.hidden = false;
    dl.mb = 0; dl.done = false;
    startDownload();
  }

  function bindIntroButtons() {
    if (document._introBound) return;
    document._introBound = true;
    var p = $('introPause'), r = $('introResume'), rs = $('introRestart'), sk = $('introSkip');
    if (p) p.addEventListener('click', pauseDownload);
    if (r) r.addEventListener('click', resumeDownload);
    if (rs) rs.addEventListener('click', restartDownload);
    if (sk) sk.addEventListener('click', hideIntro);
  }

  /* ---------------- AI ekranı ---------------- */
  function renderStatus() {
    var box = $('aiStatusBox');
    if (!box) return;
    if (ai.downloaded) {
      box.innerHTML = '<div class="note good"><b>Hafif AI Hazır — Öğretmen Modu</b><br>' +
        '<span class="small">Mini-Algoritma Lite (14 MB) yüklendi. Yanıtlar 8. sınıf öğretmeni bilgi tabanından gelir ve bellekte 30 sn kalır.</span></div>';
    } else {
      var pct = Math.min(100, Math.round(dl.mb / TOTAL_MB * 100));
      box.innerHTML = '<div class="note"><b>Hafif AI iniyor: %' + pct + '</b>' +
        '<div class="bar" style="margin:8px 0"><i style="width:' + pct + '%"></i></div>' +
        '<span class="small">' + dl.mb.toFixed(1).replace('.', ',') + ' / 14,0 MB · inene kadar sohbet yerel algoritmayla çalışır.</span></div>' +
        '<div class="row" style="margin-top:8px"><button class="btn btn-sm" id="aiDlRestart" type="button">İndirmeyi ' + (dl.running ? 'duraklat' : 'başlat') + '</button></div>';
      var b = $('aiDlRestart');
      if (b) b.addEventListener('click', function () { if (dl.running) pauseDownload(); else resumeDownload(); renderStatus(); });
    }
  }

  function renderExtra() {
    var ul = $('aiExtraList');
    if (ul) {
      ul.innerHTML = '';
      ai.extra.forEach(function (x) {
        var li = OH.el('<li class="' + (x.on ? '' : 'off') + '"><span class="typename">' + OH.esc(x.type) + '</span><span class="grow">' + OH.esc(x.name) + '</span>' +
          '<button class="btn btn-sm btn-ghost" type="button" data-act="toggle" title="Seç / bırak">' + (x.on ? 'Seçili' : 'Seç') + '</button>' +
          '<button class="del" type="button" data-act="del" aria-label="Sil" title="Sil">✕</button></li>');
        li.querySelector('[data-act="toggle"]').addEventListener('click', function () { x.on = !x.on; save(); renderExtra(); });
        li.querySelector('[data-act="del"]').addEventListener('click', function () { ai.extra = ai.extra.filter(function (y) { return y.id !== x.id; }); save(); renderExtra(); });
        ul.appendChild(li);
      });
    }
    var ex = $('aiExeList');
    if (ex) {
      ex.innerHTML = '';
      ai.exe.forEach(function (x) {
        var li = OH.el('<li><span class="typename">EXE</span><span class="grow">' + OH.esc(x.name) + '</span><span class="muted tiny nowrap">' + OH.esc(x.size) + '</span></li>');
        ex.appendChild(li);
      });
    }
  }

  function openFull() {
    var w = window.open('chat.html?full=1', 'oh_tam_ekran_sohbet', 'width=920,height=760,menubar=no,toolbar=no');
    if (!w) { OH.toast('Tarayıcı açılır pencereyi engelledi. “chat.html” bağlantısını yeni sekmede açabilirsin.', 'warn'); }
    else if (typeof w.focus === 'function') w.focus();
  }

  function initScreen() {
    renderStatus(); renderExtra();
    var form = $('aiExtraForm');
    if (form && !form._bound) {
      form._bound = true;
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = ($('aiExtraName').value || '').trim(), type = $('aiExtraType').value;
        if (!name) { OH.toast('AI adı yazmalısın.', 'warn'); return; }
        ai.extra.push({ id: OH.uid(), name: name, type: type, on: false });
        $('aiExtraName').value = '';
        save(); renderExtra();
        OH.toast('AI listesine eklendi: ' + name + ' (' + type + ')', 'good');
      });
    }
    var full = $('aiFull');
    if (full && !full._bound) { full._bound = true; full.addEventListener('click', openFull); }

    /* hızlı sorular */
    document.querySelectorAll('#screen-ai .chip-btn').forEach(function (b) {
      if (b._bound) return; b._bound = true;
      b.addEventListener('click', function () {
        var q = b.getAttribute('data-q');
        if (window.OHChat) window.OHChat.send(q);
      });
    });

    if (window.OHChat) {
      window.OHChat.init({
        log: $('chatLog'), form: $('chatForm'), input: $('chatInput'),
        onNotice: function (t) { OH.toast(t, 'warn'); }
      });
    }
  }

  window.OHAI = {
    get data() { return ai; },
    isReady: function () { return !!ai.downloaded; },
    runIntro: runIntro, bindIntroButtons: bindIntroButtons,
    initScreen: initScreen, renderStatus: renderStatus, renderExtra: renderExtra,
    openFull: openFull,
    pause: pauseDownload, resume: resumeDownload, restart: restartDownload
  };
})();
