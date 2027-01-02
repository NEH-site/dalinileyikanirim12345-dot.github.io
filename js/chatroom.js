/* ============================================================
   ÖĞRENCİ HAYATI — sohbet odası motoru (index + chat.html ortak)
   • Yapay öğretmen yanıtları bellekte 30 saniye kalır, sonra silinir.
   • Açık pencereler arasında BroadcastChannel + storage ile canlı senkron.
   ============================================================ */
window.OHChat = (function () {
  'use strict';

  var KEY = 'oh_chat_v1';
  var AI_KEY = 'oh_ai_v1';
  var TTL = 30000;           // 30 saniye
  var log = [];
  var ui = null;
  var tickTimer = null;
  var ch = null;
  try { ch = new BroadcastChannel('ogrenci_hayati_sync'); } catch (e) { ch = null; }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid() { return 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function modelReady() {
    try { return JSON.parse(localStorage.getItem(AI_KEY) || '{}').downloaded === true; } catch (e) { return false; }
  }

  function load() {
    try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); log = Array.isArray(a) ? a : []; } catch (e) { log = []; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(log)); } catch (e) {} }

  /* süresi dolan yapay öğretmen yanıtlarını sil */
  function prune(notify) {
    var now = Date.now();
    var hadAi = log.some(function (m) { return m.role === 'ai'; });
    var before = log.length;
    log = log.filter(function (m) { return m.role !== 'ai' || !m.exp || m.exp > now; });
    var hasAi = log.some(function (m) { return m.role === 'ai'; });
    var changed = log.length !== before;
    if (hadAi && !hasAi) {
      log = [{ id: uid(), role: 'sys', text: '30 sn bellek süresi doldu, sohbet temizlendi.', at: now }];
      changed = true;
      if (notify && ui && typeof ui.onNotice === 'function') ui.onNotice('30 sn bellek süresi doldu, sohbet temizlendi.');
    }
    if (changed) save();
    return changed;
  }

  function render() {
    if (!ui || !ui.log) return;
    var now = Date.now();
    if (!log.length) {
      ui.log.innerHTML = '<div class="msg sys">Öğretmenine bir soru yaz. Örnek: “EBOB ile EKOK farkı nedir?”</div>';
      return;
    }
    var html = '';
    log.forEach(function (m) {
      if (m.role === 'sys') { html += '<div class="msg sys">' + esc(m.text) + '</div>'; return; }
      if (m.role === 'me') { html += '<div class="msg me">' + esc(m.text) + '</div>'; return; }
      var left = m.exp ? Math.max(0, Math.ceil((m.exp - now) / 1000)) : 0;
      html += '<div class="msg ai"><div class="mwho">🤖 ' + esc(m.who || 'Öğretmen') + '</div>' + esc(m.text) +
        (m.exp ? '<span class="ttl" data-exp="' + m.exp + '">bellekte ' + left + ' sn · sonra silinecek</span>' : '') + '</div>';
    });
    ui.log.innerHTML = html;
    ui.log.scrollTop = ui.log.scrollHeight;
  }

  function tick() {
    var changed = prune(true);
    if (changed) { render(); broadcast(); return; }
    if (!ui || !ui.log) return;
    var now = Date.now();
    var nodes = ui.log.querySelectorAll('[data-exp]');
    for (var i = 0; i < nodes.length; i++) {
      var exp = +nodes[i].getAttribute('data-exp');
      var left = Math.max(0, Math.ceil((exp - now) / 1000));
      var txt = 'bellekte ' + left + ' sn · sonra silinecek';
      if (nodes[i].textContent !== txt) nodes[i].textContent = txt;
    }
  }

  function broadcast() { if (ch) { try { ch.postMessage({ type: 'chat', data: Date.now() }); } catch (e) {} } }

  function reload() { load(); render(); }

  /* kullanıcı mesajı + öğretmen yanıtı */
  function send(text) {
    text = String(text || '').trim();
    if (!text) return false;
    load();
    var ready = modelReady();
    var now = Date.now();
    log.push({ id: uid(), role: 'me', text: text, at: now });

    var ans = (window.OH_KB && window.OH_KB.answer(text)) || (window.OH_KB ? window.OH_KB.fallback(text) : { title: 'Öğretmen', text: 'Bilgi tabanı yüklenemedi.' });
    var body = ans.text;
    if (!ready) body = 'Yerel algoritma (hafif model inene kadar):\n\n' + body;
    var aiMsg = { id: uid(), role: 'ai', who: ans.title, text: body, at: now + 1, exp: now + TTL, mode: ready ? 'ogretmen' : 'yerel' };
    log.push(aiMsg);
    while (log.length > 40) log.shift();
    save();
    render();
    broadcast();
    return true;
  }

  function fillAndSend(input) {
    if (!input) return;
    var v = input.value.trim();
    if (!v) return;
    send(v);
    input.value = '';
    input.focus();
  }

  function init(opts) {
    ui = opts || {};
    load(); prune(false); render();

    if (ui.form && ui.input && !ui.form._chatBound) {
      ui.form._chatBound = true;
      ui.form.addEventListener('submit', function (e) { e.preventDefault(); fillAndSend(ui.input); });
    }
    if (!tickTimer) tickTimer = setInterval(tick, 300);

    if (ch && !ch._chatBound) {
      ch._chatBound = true;
      ch.addEventListener('message', function (e) { if (e.data && e.data.type === 'chat') reload(); });
    }
    if (!window._ohChatStorageBound) {
      window._ohChatStorageBound = true;
      window.addEventListener('storage', function (e) { if (e.key === KEY) reload(); });
    }
  }

  return {
    TTL: TTL,
    init: init, send: send, reload: reload, render: render,
    modelReady: modelReady,
    notice: function (text) { log.push({ id: uid(), role: 'sys', text: text, at: Date.now() }); save(); render(); broadcast(); },
    clear: function () { log = []; save(); render(); broadcast(); }
  };
})();
